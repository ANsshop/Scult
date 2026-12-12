"""
Des créas à partir du modèle 3D de la mascotte (2026-12-04) : le bouffon, toujours le même, sous l'angle et la
lumière qu'on veut. Deux plans d'essai dans l'éclairage de la marque — sous-sol noir, une lampe dure au-dessus,
un contre-jour — rendus en couleurs neutres ; le noir et blanc granuleux se fait ensuite (scripts/3d/bouffon-crea.mjs).

  Blender --background --python scripts/3d/render_bouffon_crea.py -- <modele.glb> <dossier de sortie>

Le modèle est une statue (pas de squelette) : on change le point de vue et la lumière, pas la pose.
"""
import math
import os
import sys

import bpy
import mathutils

argv = sys.argv[sys.argv.index("--") + 1:]
SRC, OUT = os.path.abspath(argv[0]), os.path.abspath(argv[1])
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
lo, hi = mathutils.Vector((1e9,) * 3), mathutils.Vector((-1e9,) * 3)
for m in meshes:
    for c in m.bound_box:
        w = m.matrix_world @ mathutils.Vector(c)
        lo, hi = mathutils.Vector(map(min, lo, w)), mathutils.Vector(map(max, hi, w))
H = hi.z - lo.z
centre = (lo + hi) / 2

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
scene.view_settings.view_transform = "Filmic" if "Filmic" in [v.name for v in bpy.types.ColorManagedViewSettings.bl_rna.properties["view_transform"].enum_items] else scene.view_settings.view_transform
scene.render.image_settings.file_format = "PNG"

# Le sous-sol : presque rien. Un sol de béton sombre qui prend l'ombre, un fond noir.
world = bpy.data.worlds.new("noir")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.004, 0.004, 0.005, 1)
bpy.ops.mesh.primitive_plane_add(size=40, location=(centre.x, centre.y, lo.z))
sol = bpy.context.object
mat = bpy.data.materials.new("beton")
mat.use_nodes = True
bsdf = mat.node_tree.nodes["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (0.02, 0.02, 0.021, 1)
bsdf.inputs["Roughness"].default_value = 0.82
sol.data.materials.append(mat)

def light(name, kind, loc, energy, size, color=(1, 1, 1), spot=None):
    data = bpy.data.lights.new(name, kind)
    data.energy, data.color = energy, color
    if kind == "AREA":
        data.size = size
    else:
        data.shadow_soft_size = size
        if spot:
            data.spot_size, data.spot_blend = math.radians(spot), 0.35
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = centre + mathutils.Vector(loc) * H
    obj.rotation_euler = (centre + mathutils.Vector((0, 0, 0.18 * H)) - obj.location).to_track_quat("-Z", "Y").to_euler()
    return obj

# La lampe du sous-sol, dure, au-dessus et un peu devant ; un contre-jour qui détache les épaules ; un débouchage très faible.
light("lampe", "SPOT", (0.12, -0.55, 1.25), 300 * H * H, 0.05 * H, spot=62)
light("contre", "AREA", (-0.9, 1.1, 0.75), 170 * H * H, 0.5 * H)
light("debouche", "AREA", (1.4, -1.6, 0.2), 9 * H * H, 2.0 * H)

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
scene.collection.objects.link(cam)
scene.camera = cam

def shot(name, w, h, lens, angle, height, dist, look, shift_x=0.0):
    scene.render.resolution_x, scene.render.resolution_y = w, h
    cam.data.lens, cam.data.shift_x = lens, shift_x
    a = math.radians(angle)
    cam.location = (centre.x + dist * H * math.sin(a), centre.y - dist * H * math.cos(a), lo.z + height * H)
    target = mathutils.Vector((centre.x, centre.y, lo.z + look * H))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(OUT, f"{name}.png")
    bpy.ops.render.render(write_still=True)
    print("CREA_OK", scene.render.filepath)

# 1. Contre-plongée, trois-quarts : le bouffon domine. Format 4:5.
shot("bouffon-contre-plongee", 1600, 2000, 50, 24, 0.18, 2.35, 0.58)
# 2. Plan large façon bannière : le bouffon à droite, la gauche noire pour un titre. Format 16:9.
shot("bouffon-banniere", 2400, 1350, 60, -14, 0.5, 2.9, 0.56, shift_x=-0.2)
