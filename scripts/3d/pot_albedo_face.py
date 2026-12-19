# Vue de face du vrai pot « à plat » : éclairage uniforme blanc, sans lampe, pour obtenir sa couleur propre (le métal
# rose apparaît dans sa teinte). Caméra orthographique : les colonnes de l'image suivent sin(angle) sur le cylindre.
import bpy, os, sys, math
OUT = sys.argv[sys.argv.index("--") + 1]
ROOT = "/Users/user1/Scult/.claude/worktrees/refonte-bouffon"
POT = os.path.join(ROOT, "docs/3d/bouffon/pot-scult.blend")
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
with bpy.data.libraries.load(POT, link=False) as (src, dst):
    dst.objects = [n for n in src.objects if n.startswith("POT_")]
for o in dst.objects:
    sc.collection.objects.link(o)
for img in bpy.data.images:
    f = os.path.join(ROOT, "docs/3d/bouffon/textures", os.path.basename(img.filepath))
    if img.source == "FILE" and os.path.exists(f):
        img.filepath = f; img.reload()
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = "ORTHO"; cam.data.ortho_scale = 0.1425
cam.location = (0, -1.0, 0.07); cam.rotation_euler = (math.radians(90), 0, 0)
w = bpy.data.worlds.new("blanc"); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1.0
sc.render.engine = "CYCLES"; sc.cycles.samples = 64; sc.cycles.use_denoising = True
try:
    p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices()
    for d in p.devices: d.use = True
    sc.cycles.device = "GPU"
except Exception: pass
sc.render.resolution_x, sc.render.resolution_y = 880, 1425
sc.render.film_transparent = True
sc.view_settings.view_transform = "Standard"
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print("ALBEDO_OK")
