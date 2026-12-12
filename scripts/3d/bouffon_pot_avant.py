"""
Le pot tendu vers l'objectif (demandé le 2026-12-04 : « le pot doit être le vrai modèle 3D et doit être mis en avant
avec de la profondeur »). Le pot est celui de la fiche produit (docs/3d/bouffon/pot-scult.blend, étiquette en pleine
définition), au premier plan, net ; le bouffon est derrière, flou. Grand-angle, pour que le pot paraisse plus gros
que lui.

Deux images par plan, même caméra :
  <nom>-corps.png   le bouffon seul, flou (la mise au point est sur le pot) ;
  <nom>-pot.png     le pot seul, sans fond, net, dans la lumière de la fiche produit.
scripts/3d/bouffon-pot-pose.mjs les réunit en un guide pour la finition photo, puis repose ce même pot sur la photo
finie : l'étiquette reste celle du modèle, au pixel près.

  Blender --background --python scripts/3d/bouffon_pot_avant.py -- <bouffon.glb> <pot-scult.blend> <dossier de sortie>

Le modèle du bouffon est une statue : son bras ne se tend pas. Le guide montre où est le pot, la finition dessine le bras.
"""
import math
import os
import sys

import bpy
import mathutils

argv = sys.argv[sys.argv.index("--") + 1:]
BOUFFON, POT, OUT = (os.path.abspath(a) for a in argv[:3])
ONLY = set(argv[3].split(",")) if len(argv) > 3 else None
os.makedirs(OUT, exist_ok=True)
POT_H = 0.15  # hauteur réelle du pot, en mètres (≈ 10 × 15 cm)
PREVIEW = os.environ.get("PREVIEW") == "1"

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=BOUFFON)
scene = bpy.context.scene
body = [o for o in scene.objects if o.type == "MESH"]
verts = [o.matrix_world @ v.co for o in body for v in o.data.vertices]
lo = mathutils.Vector((min(v.x for v in verts), min(v.y for v in verts), min(v.z for v in verts)))
hi = mathutils.Vector((max(v.x for v in verts), max(v.y for v in verts), max(v.z for v in verts)))
H = hi.z - lo.z
centre = (lo + hi) / 2
# Le modèle sort du générateur sans échelle : on le met à la taille d'un homme, pour que le pot de 15 cm soit juste.
TAILLE = 1.88
k = TAILLE / H
for o in scene.objects:
    if o.parent is None:
        o.scale = [s * k for s in o.scale]
        o.location = [c * k for c in o.location]
bpy.context.view_layer.update()
verts = [o.matrix_world @ v.co for o in body for v in o.data.vertices]
lo = mathutils.Vector((min(v.x for v in verts), min(v.y for v in verts), min(v.z for v in verts)))
hi = mathutils.Vector((max(v.x for v in verts), max(v.y for v in verts), max(v.z for v in verts)))
H = hi.z - lo.z
centre = (lo + hi) / 2
# Le devant du torse, à hauteur de poitrine (le bouffon regarde vers -Y).
chest = [v for v in verts if lo.z + 0.66 * H < v.z < lo.z + 0.78 * H and abs(v.x - centre.x) < 0.12]
chest_y = min(v.y for v in chest)
print("CORPS", [round(x, 3) for x in lo], [round(x, 3) for x in hi], "H", round(H, 3), "torse y", round(chest_y, 3))

# Le pot de la fiche produit, avec ses matières et son étiquette en pleine définition.
with bpy.data.libraries.load(POT, link=False) as (src, dst):
    dst.objects = [n for n in src.objects if n.startswith("POT_")]
for o in dst.objects:
    scene.collection.objects.link(o)
tex = os.path.join(os.path.dirname(POT), "textures")
for img in bpy.data.images:
    f = os.path.join(tex, os.path.basename(img.filepath))
    if img.source == "FILE" and os.path.exists(f):
        img.filepath = f
        img.reload()
pot = bpy.data.objects["POT_SCULT"]
pot_meshes = [o for o in dst.objects if o.type == "MESH"]
bpy.context.view_layer.update()
pv = [o.matrix_world @ v.co for o in pot_meshes for v in o.data.vertices]
pot_h0 = max(v.z for v in pv) - min(v.z for v in pv)
pot.scale = (POT_H / pot_h0,) * 3
pot.rotation_mode = "XYZ"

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
scene.render.resolution_percentage = 40 if PREVIEW else 100

world = bpy.data.worlds.new("noir")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.004, 0.004, 0.005, 1)
bpy.ops.mesh.primitive_plane_add(size=40, location=(centre.x, centre.y, lo.z))
sol = bpy.context.object
mat = bpy.data.materials.new("beton")
mat.use_nodes = True
mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.02, 0.02, 0.021, 1)
mat.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.82
sol.data.materials.append(mat)


def light(name, kind, loc, target, energy, size, size_y=None, spot=None):
    data = bpy.data.lights.new(name, kind)
    data.energy = energy
    if kind == "AREA":
        data.size = size
        if size_y:
            data.shape, data.size_y = "RECTANGLE", size_y
    else:
        data.shadow_soft_size = size
        data.spot_size, data.spot_blend = math.radians(spot), 0.35
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = (mathutils.Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()
    return obj


# Le corps : la lampe dure du sous-sol au-dessus de lui, un contre-jour.
torse = mathutils.Vector((centre.x, centre.y, lo.z + 0.68 * H))
body_lights = [
    light("lampe", "SPOT", torse + mathutils.Vector((-0.2, -1.1, 1.55)), torse, 950, 0.09, spot=62),
    light("contre", "AREA", torse + mathutils.Vector((1.6, 2.0, 0.4)), torse, 520, 0.9),
    light("debouche", "AREA", torse + mathutils.Vector((-2.2, -3.0, -0.9)), torse, 45, 3.6),
]
bg = world.node_tree.nodes["Background"]

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
scene.collection.objects.link(cam)
scene.camera = cam
pot_lights = []


def shot(name, w, h, lens, pot_at, tilt, cam_off, aim_off, shift_x=0.0, shift_y=0.0, fstop=2.8):
    """`pot_at` : la base du pot, depuis le devant du torse ; `cam_off` : la caméra, depuis le milieu du pot."""
    if ONLY and name not in ONLY:
        return
    for o in pot_lights:
        bpy.data.objects.remove(o, do_unlink=True)
    pot_lights.clear()
    base = mathutils.Vector((centre.x + pot_at[0], chest_y + pot_at[1], lo.z + pot_at[2] * H))
    mid = base + mathutils.Vector((0, 0, POT_H / 2))
    cam.location = mid + mathutils.Vector(cam_off)
    # L'étiquette (face -Y du pot) tournée vers la caméra, puis le pot penché.
    to_cam = cam.location - mid
    yaw = math.atan2(to_cam.x, -to_cam.y)
    pot.location = base
    pot.rotation_euler = (math.radians(tilt[0]), math.radians(tilt[1]), yaw + math.radians(tilt[2]))
    aim = mid + mathutils.Vector(aim_off)
    cam.rotation_euler = (aim - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens, cam.data.shift_x, cam.data.shift_y = lens, shift_x, shift_y
    cam.data.dof.focus_distance = to_cam.length
    cam.data.dof.aperture_fstop = fstop
    # La lumière du pot : celle de la fiche produit (pot-scult.blend), tournée avec lui — une boîte douce en haut à
    # gauche, un contre-jour, un débouchage. C'est elle qui garde le noir noir et le rose à sa teinte.
    rot = mathutils.Matrix.Rotation(yaw, 3, "Z")
    for nom, loc, energy, size in (("pot-cle", (-0.45, -0.55, 0.5), 11, 0.7), ("pot-contre", (0.35, 0.55, 0.4), 6, 0.5), ("pot-debouche", (0.6, -0.45, 0.2), 3.5, 0.9)):
        pot_lights.append(light(nom, "AREA", base + rot @ mathutils.Vector(loc), base + mathutils.Vector((0, 0, 0.07)), energy, size))
    scene.render.resolution_x, scene.render.resolution_y = w, h

    # 1. Le corps seul, flou : la mise au point est sur le pot.
    for o in body + [sol] + body_lights:
        o.hide_render = False
    for o in pot_meshes + pot_lights:
        o.hide_render = True
    bg.inputs[0].default_value, bg.inputs[1].default_value = (0.004, 0.004, 0.005, 1), 1.0
    scene.view_settings.view_transform = VIEW_CORPS
    scene.render.film_transparent = False
    scene.render.image_settings.color_mode = "RGB"
    cam.data.dof.use_dof = True
    scene.render.filepath = os.path.join(OUT, f"{name}-corps.png")
    bpy.ops.render.render(write_still=True)
    # 2. Le pot seul, sans fond, net, dans sa lumière.
    for o in body + [sol] + body_lights:
        o.hide_render = True
    for o in pot_meshes + pot_lights:
        o.hide_render = False
    bg.inputs[0].default_value, bg.inputs[1].default_value = (0.6, 0.6, 0.62, 1), 0.12
    scene.view_settings.view_transform = "Standard"
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = "RGBA"
    cam.data.dof.use_dof = False
    scene.render.filepath = os.path.join(OUT, f"{name}-pot.png")
    bpy.ops.render.render(write_still=True)
    print("CREA_OK", name)


# 1. Plan serré 4:5 : le pot en bas au centre, tendu vers l'objectif ; le masque au-dessus, en contre-plongée.
shot("pot-avant-serre", 1792, 2240, 24, pot_at=(-0.12, -0.52, 0.63), tilt=(-10, 5, 0), cam_off=(0.04, -0.25, -0.08), aim_off=(0.0, 0.0, -0.01))
# 2. Bannière : le pot au premier plan, le bouffon derrière lui à droite, la gauche libre pour un titre.
shot("pot-avant-banniere", 2688, 1520, 24, pot_at=(-0.34, -0.55, 0.60), tilt=(-8, -5, 0), cam_off=(-0.06, -0.36, -0.06), aim_off=(0.0, 0.0, 0.05), shift_x=-0.08)
# 3 et 4. La bannière du tirage au sort « 1 an de salle » (hero de l'accueil, deux formats) : même pot au premier
# plan, tenu de la main droite ; la finition photo ajoute les clés de la salle dans l'autre main.
# Ordinateur : le texte occupe la gauche, le pot est un peu plus à droite que dans la bannière d'essai.
shot("tirage-desktop", 2688, 1520, 24, pot_at=(-0.34, -0.55, 0.60), tilt=(-8, -5, 0), cam_off=(-0.06, -0.36, -0.06), aim_off=(0.0, 0.0, 0.05), shift_x=-0.11)
# Téléphone : le bonnet sous l'en-tête, le pot au milieu, le bas laissé au titre et au bouton.
shot("tirage-mobile", 1520, 2688, 24, pot_at=(-0.08, -0.52, 0.58), tilt=(-9, 4, 0), cam_off=(0.02, -0.29, -0.05), aim_off=(0.0, 0.0, 0.03))
# 5 et 6. La première affiche du hero (« T'as cru quoi ? »), refaite le 2026-12-04 avec le vrai pot : le pot poussé
# vers l'objectif à deux mains, vu un peu de dessus (on voit le couvercle), le masque juste au-dessus. Même place
# dans le cadre que l'affiche d'avant, pour que le titre et le bouton tombent au même endroit.
shot("hero-desktop", 2688, 1520, 24, pot_at=(0.13, -0.50, 0.78), tilt=(6, -4, 0), cam_off=(0.0, -0.38, 0.10), aim_off=(0.0, 0.0, 0.023), shift_x=-0.22)
# Téléphone : le bas du pot s'arrête à 70 % de l'image — plus bas, le titre posé en bas de l'écran recouvre « Pre-Workout 400 g ».
# Recadré le 2026-12-05 (« sur mobile la première image du hero n'est pas une scène 3D ») : le premier cadrage, vu de
# dessus avec un petit pot, ressemblait à l'affiche d'avant. Maintenant comme la slide du tirage : contre-plongée, le pot
# gros devant (36 % → 70 % de la hauteur), le bouffon plus petit derrière, le masque juste au-dessus du couvercle.
shot("hero-mobile", 1520, 2688, 24, pot_at=(0.0, -0.52, 0.60), tilt=(-9, 0, 0), cam_off=(0.0, -0.32, -0.05), aim_off=(0.0, 0.0, 0.016))
