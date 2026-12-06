"""
La vidéo « le pot se dévoile » pour TikTok, Reels et Stories (2026-12-06 : « des vidéos pour TikTok, on peut faire quoi
vu qu'on n'a pas encore le produit ? » → le pot 3D qui tourne). C'est un rendu direct du modèle de la fiche produit
(docs/3d/bouffon/pot-scult.blend) : l'étiquette est exacte, rien n'est généré.

Trois plans, 8 secondes, 1080 × 1920, 24 images par seconde :
  1. gros plan sur « FOOLS », le pot tourne doucement ;
  2. gros plan sur « Caféine 520 mg » ;
  3. le pot entier fait un demi-tour, du dos à la face, et s'arrête.
Le pot garde la lumière de la fiche produit (les trois lampes du .blend), plus deux contre-jours roses derrière lui ;
le fond est noir, sans sol.

  Blender --background docs/3d/bouffon/pot-scult.blend --python scripts/3d/pot_video.py -- <dossier des images> [images à rendre : « 30,85,150 »]

Les titres sont posés ensuite, et le film assemblé, par scripts/ads/pot-video.mjs.
"""
import math
import os
import sys

import bpy
import mathutils

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(argv[0])
ONLY = [int(x) for x in argv[1].split(",")] if len(argv) > 1 else None
os.makedirs(OUT, exist_ok=True)
PREVIEW = os.environ.get("PREVIEW") == "1"
FPS, FRAMES = 24, 192

scene = bpy.context.scene
pot = bpy.data.objects["POT_SCULT"]
pot.rotation_mode = "XYZ"
# Le .blend est le studio de la fiche produit : son fond clair et son sol ne servent pas ici (on veut du noir).
for o in scene.objects:
    if o.type == "MESH" and not o.name.startswith("POT_"):
        o.hide_render = True
        print("CACHE", o.name)

scene.render.engine = "CYCLES"
scene.cycles.samples = 16 if PREVIEW else int(os.environ.get("SAMPLES", 48))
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
scene.render.resolution_x, scene.render.resolution_y = 1080, 1920
scene.render.resolution_percentage = 50 if PREVIEW else 100
scene.render.film_transparent = False
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.view_settings.view_transform = "Standard"

# Le fond : noir pour l'appareil, gris sombre pour tout le reste (c'est lui qui débouche le noir du pot).
world = bpy.data.worlds.new("studio")
scene.world = world
world.use_nodes = True
nt = world.node_tree
nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputWorld")
mix = nt.nodes.new("ShaderNodeMixShader")
path = nt.nodes.new("ShaderNodeLightPath")
fill = nt.nodes.new("ShaderNodeBackground")
fill.inputs[0].default_value, fill.inputs[1].default_value = (0.6, 0.6, 0.62, 1), 0.12
black = nt.nodes.new("ShaderNodeBackground")
black.inputs[0].default_value, black.inputs[1].default_value = (0.0015, 0.0015, 0.002, 1), 1.0
nt.links.new(path.outputs["Is Camera Ray"], mix.inputs[0])
nt.links.new(fill.outputs[0], mix.inputs[1])
nt.links.new(black.outputs[0], mix.inputs[2])
nt.links.new(mix.outputs[0], out.inputs[0])

# Pas de sol : un sol brillant reflète les lampes en grandes taches claires, un sol mat ne se voit pas dans le noir.


def light(name, loc, target, energy, size, color):
    data = bpy.data.lights.new(name, "AREA")
    data.energy, data.size, data.color = energy, size, color
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = (mathutils.Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()
    return obj


# Deux contre-jours roses, derrière le pot : ils dessinent ses bords sans toucher la face de l'étiquette.
ROSE = (1.0, 0.13, 0.5)
light("rose-droite", (0.34, 0.42, 0.16), (0, 0, 0.07), 7, 0.35, ROSE)
light("rose-gauche", (-0.36, 0.38, 0.10), (0, 0, 0.07), 4, 0.35, ROSE)

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
scene.collection.objects.link(cam)
scene.camera = cam
cam.data.dof.use_dof = False

ease = lambda t: 1 - (1 - t) ** 3            # arrive en douceur
lerp = lambda a, b, t: a + (b - a) * t
vec = lambda a, b, t: tuple(lerp(x, y, t) for x, y in zip(a, b))


def pose(f):
    """L'image f (1 à 192) : (focale, position de l'appareil, point visé, décalage vertical, angle du pot en degrés)."""
    if f <= 60:      # 1. « FOOLS »
        t = (f - 1) / 59
        return 60, vec((0.012, -0.345, 0.114), (0.0, -0.305, 0.110), t), (0, 0, 0.104), 0.0, lerp(-30, -4, t)
    if f <= 110:     # 2. « Caféine 520 mg »
        t = (f - 61) / 49
        return 85, vec((0.034, -0.235, 0.060), (0.022, -0.212, 0.058), t), (0.017, 0, 0.0575), 0.0, lerp(8, -6, t)
    t = (f - 111) / 81   # 3. le pot entier : un demi-tour, puis il se pose
    turn = min(1, (f - 111) / 58)
    return 60, vec((0, -0.57, 0.086), (0, -0.52, 0.084), ease(t)), (0, 0, 0.07), 0.0, lerp(172, 0, ease(turn)) - 4 * max(0, (f - 169) / 23)


frames = ONLY or range(1, FRAMES + 1)
for f in frames:
    lens, loc, aim, shift_y, yaw = pose(f)
    cam.data.lens, cam.data.shift_y = lens, shift_y
    cam.location = loc
    cam.rotation_euler = (mathutils.Vector(aim) - cam.location).to_track_quat("-Z", "Y").to_euler()
    pot.rotation_euler = (0, 0, math.radians(yaw))
    scene.render.filepath = os.path.join(OUT, f"f{f:04d}.png")
    bpy.ops.render.render(write_still=True)
print("VIDEO_OK", len(list(frames)))
