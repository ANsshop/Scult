"""
Le bouffon 3D avec le pot dans la main (demandé le 2026-12-04) : les deux modèles réunis — la mascotte
(docs/3d/mascotte) et le pot du site (public/models), à son échelle réelle. Le modèle de la mascotte est une statue :
on ne lui ouvre pas la main, on pose le pot contre son poing droit, étiquette vers l'avant. C'est un guide de pose
et de cadrage pour la finition photo, où les doigts se referment sur le pot.

  Blender --background --python scripts/3d/bouffon_pot.py -- <bouffon.glb> <pot.glb> <dossier de sortie>
"""
import math
import os
import sys

import bpy
import mathutils

argv = sys.argv[sys.argv.index("--") + 1:]
BOUFFON, POT, OUT = (os.path.abspath(a) for a in argv[:3])
os.makedirs(OUT, exist_ok=True)
POT_H = 0.15  # hauteur réelle du pot, en mètres (≈ 10 × 15 cm)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=BOUFFON)
body = [o for o in bpy.context.scene.objects if o.type == "MESH"]
verts = [o.matrix_world @ v.co for o in body for v in o.data.vertices]
lo = mathutils.Vector((min(v.x for v in verts), min(v.y for v in verts), min(v.z for v in verts)))
hi = mathutils.Vector((max(v.x for v in verts), max(v.y for v in verts), max(v.z for v in verts)))
H = hi.z - lo.z
centre = (lo + hi) / 2

# Le poing droit du bouffon (côté -X : il regarde vers -Y) : les points les plus écartés du corps, à hauteur de hanche.
fist = [v for v in verts if v.x < lo.x + 0.16 * (hi.x - lo.x) and lo.z + 0.40 * H < v.z < lo.z + 0.58 * H]
f_lo = mathutils.Vector((min(v.x for v in fist), min(v.y for v in fist), min(v.z for v in fist)))
f_hi = mathutils.Vector((max(v.x for v in fist), max(v.y for v in fist), max(v.z for v in fist)))
# Ce relevé prend aussi le bas de l'avant-bras : le poing lui-même, ce sont les 11 cm du bas.
fist = [v for v in fist if v.z < f_lo.z + 0.11]
f_lo = mathutils.Vector((min(v.x for v in fist), min(v.y for v in fist), min(v.z for v in fist)))
f_hi = mathutils.Vector((max(v.x for v in fist), max(v.y for v in fist), max(v.z for v in fist)))
f_c = (f_lo + f_hi) / 2
print("POING", [round(x, 3) for x in f_lo], [round(x, 3) for x in f_hi], "taille", [round(x, 3) for x in (f_hi - f_lo)], "H", round(H, 3))

before = set(bpy.context.scene.objects)
bpy.ops.import_scene.gltf(filepath=POT)
pot_objs = [o for o in bpy.context.scene.objects if o not in before]
pot_meshes = [o for o in pot_objs if o.type == "MESH"]
pv = [o.matrix_world @ v.co for o in pot_meshes for v in o.data.vertices]
p_lo = mathutils.Vector((min(v.x for v in pv), min(v.y for v in pv), min(v.z for v in pv)))
p_hi = mathutils.Vector((max(v.x for v in pv), max(v.y for v in pv), max(v.z for v in pv)))
scale = POT_H / (p_hi.z - p_lo.z)
root = bpy.data.objects.new("pot", None)
bpy.context.scene.collection.objects.link(root)
for o in pot_objs:
    if o.parent is None:
        o.parent = root
root.scale = (scale,) * 3
radius = (p_hi.x - p_lo.x) / 2 * scale
# Le pot debout dans le poing : son axe juste devant les phalanges, un peu vers l'extérieur, le poing à mi-hauteur.
root.location = (f_c.x - 0.005, f_lo.y - radius * 0.35, f_c.z - POT_H * 0.42 - (p_lo.z * scale))
root.rotation_euler = (0, 0, math.radians(-14))
bpy.context.view_layer.update()
print("POT rayon", round(radius, 3), "position", [round(x, 3) for x in root.location])

bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "bouffon-pot.glb"), export_format="GLB", export_image_format="JPEG", export_jpeg_quality=86, export_apply=True)

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = int(os.environ.get("SAMPLES", 160))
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
world = bpy.data.worlds.new("noir")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.004, 0.004, 0.005, 1)
bpy.ops.mesh.primitive_plane_add(size=40, location=(centre.x, centre.y, lo.z))
mat = bpy.data.materials.new("beton")
mat.use_nodes = True
mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.02, 0.02, 0.021, 1)
mat.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.82
bpy.context.object.data.materials.append(mat)

def light(name, kind, loc, energy, size, spot=None):
    data = bpy.data.lights.new(name, kind)
    data.energy = energy
    if kind == "AREA":
        data.size = size
    else:
        data.shadow_soft_size = size
        data.spot_size, data.spot_blend = math.radians(spot), 0.35
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = centre + mathutils.Vector(loc) * H
    obj.rotation_euler = (centre + mathutils.Vector((0, 0, 0.18 * H)) - obj.location).to_track_quat("-Z", "Y").to_euler()

light("lampe", "SPOT", (-0.1, -0.6, 1.25), 300 * H * H, 0.05 * H, spot=62)
light("contre", "AREA", (0.9, 1.1, 0.75), 170 * H * H, 0.5 * H)
light("debouche", "AREA", (-1.2, -1.7, 0.1), 16 * H * H, 2.0 * H)

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
scene.collection.objects.link(cam)
scene.camera = cam

def shot(name, w, h, lens, angle, height, dist, target, shift_x=0.0):
    scene.render.resolution_x, scene.render.resolution_y = w, h
    cam.data.lens, cam.data.shift_x = lens, shift_x
    a = math.radians(angle)
    cam.location = (target.x + dist * H * math.sin(a), target.y - dist * H * math.cos(a), lo.z + height * H)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(OUT, f"{name}.png")
    bpy.ops.render.render(write_still=True)
    print("CREA_OK", scene.render.filepath)

mid = mathutils.Vector((centre.x, centre.y, lo.z + 0.56 * H))
# 1. Plan large façon bannière : le bouffon à droite, le pot du côté du centre de l'image.
shot("bouffon-pot-banniere", 2400, 1350, 60, -16, 0.5, 2.9, mid, shift_x=-0.2)
# 2. Plan serré, du torse aux cuisses, sur la main qui tient le pot.
shot("bouffon-pot-serre", 1600, 2000, 85, -30, 0.5, 1.75, mathutils.Vector((f_c.x + 0.16, f_c.y, f_c.z + 0.16 * H)))
