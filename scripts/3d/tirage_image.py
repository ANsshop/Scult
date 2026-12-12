"""
L'image de la section du tirage au sort, sur l'accueil (2026-12-04 : « j'attends la scène 3D image de la section du
tirage au sort »). La scène 3D du tirage (scripts/3d/scene_tirage.py : le bouffon debout, le banc, le pot, les clés)
photographiée de près, en bas, au grand-angle : le pot et les clés au premier plan sur le banc, le bouffon derrière.

Deux images, même appareil, comme pour les bannières (scripts/3d/bouffon_pot_avant.py) :
  <nom>-corps.png   tout sauf le pot, le fond flou (la mise au point est sur le pot) ;
  <nom>-pot.png     le pot seul, sans fond, net, dans la lumière de la fiche produit.
scripts/3d/bouffon-pot-pose.mjs repose ensuite ce pot sur la photo finie.

  Blender --background --python scripts/3d/tirage_image.py -- <scene-tirage.glb> <dossier de sortie> [pot-scult.blend]
"""
import math
import os
import sys

import bpy
import mathutils

argv = sys.argv[sys.argv.index("--") + 1:]
SCENE, OUT = os.path.abspath(argv[0]), os.path.abspath(argv[1])
POT_HD = os.path.abspath(argv[2]) if len(argv) > 2 else None
os.makedirs(OUT, exist_ok=True)
PREVIEW = os.environ.get("PREVIEW") == "1"
NAME = "tirage-scene"
W, H_PX = 1792, 2240

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SCENE)
scene = bpy.context.scene
meshes = [o for o in scene.objects if o.type == "MESH"]
is_pot = lambda o: any(s.material and s.material.name.startswith("POT_") for s in o.material_slots)
pot = [o for o in meshes if is_pot(o)]
keys = [o for o in meshes if o.name.startswith("CLES_")]
rest = [o for o in meshes if o not in pot]
old_pot = []
print("OBJETS pot", len(pot), "clés", len(keys), "reste", len(rest))
# Le fichier web donne au pot un peu de lumière propre (pour la visionneuse) : ici c'est la vraie lumière qui l'éclaire.
for m in {s.material for o in pot for s in o.material_slots if s.material}:
    b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if b:
        b.inputs["Emission Strength"].default_value = 0
# Le trousseau un peu écarté du pot : vu de l'appareil, rien ne doit passer devant le pot (on le repose ensuite).
for o in keys:
    o.location.x += 0.03


def bounds(objs):
    pts = [o.matrix_world @ v.co for o in objs for v in o.data.vertices]
    return (mathutils.Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))),
            mathutils.Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts))))


bpy.context.view_layer.update()
p_lo, p_hi = bounds(pot)
pot_mid = (p_lo + p_hi) / 2
print("POT", [round(v, 3) for v in p_lo], [round(v, 3) for v in p_hi])
# Le pot de la scène est celui du site, allégé (étiquette réduite, rose métallisé par une carte) : de si près, ses
# petits textes bavent. On met à sa place exacte le pot de la fiche produit (pot-scult.blend), en pleine définition.
if POT_HD:
    with bpy.data.libraries.load(POT_HD, link=False) as (src, dst):
        dst.objects = [n for n in src.objects if n.startswith("POT_")]
    for o in dst.objects:
        scene.collection.objects.link(o)
    tex = os.path.join(os.path.dirname(POT_HD), "textures")
    for img in bpy.data.images:
        f = os.path.join(tex, os.path.basename(img.filepath))
        if img.source == "FILE" and os.path.exists(f):
            img.filepath = f
            img.reload()
    # La racine du pot ajouté (et pas celle, du même nom, du pot allégé déjà dans la scène).
    hd_root = next(o for o in dst.objects if o.type == "EMPTY")
    hd = [o for o in dst.objects if o.type == "MESH"]
    bpy.context.view_layer.update()
    h_lo, h_hi = bounds(hd)
    hd_root.scale = ((p_hi.z - p_lo.z) / (h_hi.z - h_lo.z),) * 3
    hd_root.location = (pot_mid.x, pot_mid.y, p_lo.z)
    hd_root.rotation_euler = (0, 0, math.radians(8))  # le même quart de tour que dans scene_tirage.py
    for o in pot:
        o.hide_render = True
    old_pot, pot = pot, hd
    bpy.context.view_layer.update()

scene.render.engine = "CYCLES"
scene.cycles.samples = 24 if PREVIEW else int(os.environ.get("SAMPLES", 220))
scene.cycles.use_denoising = True
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = "GPU"
except Exception:
    pass
VIEWS = [v.name for v in bpy.types.ColorManagedViewSettings.bl_rna.properties["view_transform"].enum_items]
VIEW_CORPS = "Filmic" if "Filmic" in VIEWS else scene.view_settings.view_transform
scene.render.image_settings.file_format = "PNG"
scene.render.resolution_x, scene.render.resolution_y = W, H_PX
scene.render.resolution_percentage = 40 if PREVIEW else 100

world = bpy.data.worlds.new("noir")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
sol = bpy.context.object
mat = bpy.data.materials.new("beton")
mat.use_nodes = True
mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.02, 0.02, 0.021, 1)
mat.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.82
sol.data.materials.append(mat)


def light(name, kind, loc, target, energy, size, spot=None):
    data = bpy.data.lights.new(name, kind)
    data.energy = energy
    if kind == "AREA":
        data.size = size
    else:
        data.shadow_soft_size = size
        data.spot_size, data.spot_blend = math.radians(spot), 0.35
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = (mathutils.Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()
    return obj


# Le décor : la lampe dure du sous-sol au-dessus du bouffon, un contre-jour, un débouchage.
torse = mathutils.Vector((0, 0, 1.28))
decor_lights = [
    light("lampe", "SPOT", torse + mathutils.Vector((-0.2, -1.0, 1.5)), torse + mathutils.Vector((0, -0.4, -0.3)), 1100, 0.09, spot=75),
    light("contre", "AREA", torse + mathutils.Vector((1.6, 2.0, 0.4)), torse, 520, 0.9),
    light("debouche", "AREA", torse + mathutils.Vector((-2.2, -3.0, -0.9)), torse, 45, 3.6),
]
# Le pot : la lumière de la fiche produit (pot-scult.blend).
base = mathutils.Vector((pot_mid.x, pot_mid.y, p_lo.z))
pot_lights = [light(n, "AREA", base + mathutils.Vector(loc), base + mathutils.Vector((0, 0, 0.07)), e, s)
              for n, loc, e, s in (("pot-cle", (-0.45, -0.55, 0.5), 11, 0.7), ("pot-contre", (0.35, 0.55, 0.4), 6, 0.5), ("pot-debouche", (0.6, -0.45, 0.2), 3.5, 0.9),
                                   )]
# L'appareil est bas, tout contre le pot : la bande rose du bas, métallisée, ne reflète alors que du noir. Une
# réglette basse, devant, vient s'y refléter — étroite, pour ne pas griser le noir mat du pot.
reglette = light("pot-reglette", "AREA", base + mathutils.Vector((0.0, -0.5, -0.10)), base + mathutils.Vector((0, 0, 0.03)), float(os.environ.get("REGLETTE", 3.5)), 1.2)
reglette.data.shape, reglette.data.size_y = "RECTANGLE", 0.15
pot_lights.append(reglette)

# L'appareil : bas, tout près du pot, un 24 mm ; il vise entre le pot et le masque.
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
scene.collection.objects.link(cam)
scene.camera = cam
cam.data.lens = 24
cam.location = (0.03, pot_mid.y - 0.38, 0.60)
axis = math.radians(float(os.environ.get("AXE", 11)))
cam.rotation_euler = (mathutils.Vector((0, math.cos(axis), math.sin(axis)))).to_track_quat("-Z", "Y").to_euler()
cam.data.dof.focus_distance = 0.36
cam.data.dof.aperture_fstop = 2.8

# 1. Tout sauf le pot. `SANS_BOUFFON=1` : sans la statue non plus — le guide ne montre alors que le banc, le pot et
# les clés, et c'est la finition photo qui installe le bouffon (assis sur le banc : la statue, elle, ne s'assoit pas).
for o in rest + [sol] + decor_lights:
    o.hide_render = False
if os.environ.get("SANS_BOUFFON") == "1":
    for o in rest:
        if not o.name.startswith(("CLES_", "BANC_")):
            o.hide_render = True
for o in pot + pot_lights:
    o.hide_render = True
bg.inputs[0].default_value, bg.inputs[1].default_value = (0.004, 0.004, 0.005, 1), 1.0
scene.view_settings.view_transform = VIEW_CORPS
scene.render.film_transparent = False
scene.render.image_settings.color_mode = "RGB"
cam.data.dof.use_dof = True
scene.render.filepath = os.path.join(OUT, f"{NAME}-corps.png")
bpy.ops.render.render(write_still=True)
# 2. Le pot seul.
for o in rest + [sol] + decor_lights:
    o.hide_render = True
for o in pot + pot_lights:
    o.hide_render = False
for o in old_pot:
    o.hide_render = True
bg.inputs[0].default_value, bg.inputs[1].default_value = (0.6, 0.6, 0.62, 1), 0.12
scene.view_settings.view_transform = "Standard"
scene.render.film_transparent = True
scene.render.image_settings.color_mode = "RGBA"
cam.data.dof.use_dof = False
scene.render.filepath = os.path.join(OUT, f"{NAME}-pot.png")
bpy.ops.render.render(write_still=True)
print("CREA_OK", NAME)
