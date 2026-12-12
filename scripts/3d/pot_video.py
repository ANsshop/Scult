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

Deux plans de plus, pour la version longue (2026-12-07 : « trop courte, j'aimerais qu'on intègre plus d'éléments et
qu'elle soit deux à trois fois plus longue » → scripts/ads/pot-film.mjs) — images 193 à 324, rendues seulement si on
les demande (`SUITE=1`, ou leur numéro) :
  4. gros plan sur « Citrulline 8 g », le pot pivote, gros plan sur « Bêta-alanine 3,2 g » ;
  5. l'appareil part du couvercle, vu de haut, et descend devant le nom ;
  6. images 325 à 420 : le dos du pot, sur le tableau de composition — la ligne « Complexe Focus » (2026-12-07 :
     « dans la vidéo, parle de la DMAE et des autres produits du stack focus »). `ECHELLE=50` : à demi-taille, pour
     les images qui passent sous un voile et un texte.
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
FPS, FRAMES = 24, 420 if os.environ.get("SUITE") == "1" else 192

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
scene.render.resolution_percentage = 50 if PREVIEW else int(os.environ.get("ECHELLE", 100))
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
smooth = lambda t: t * t * (3 - 2 * t)       # part et arrive en douceur
clamp = lambda t: max(0.0, min(1.0, t))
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
    if 193 <= f <= 264:   # 4. « Citrulline 8 g », puis « Bêta-alanine 3,2 g » : le pot pivote entre les deux
        t = (f - 193) / 71
        yaw = lerp(46, 40, clamp(t / 0.36)) if t < 0.36 else lerp(40, -50, smooth(clamp((t - 0.36) / 0.28))) - 4 * clamp((t - 0.64) / 0.36)
        return 85, vec((0.0, -0.245, 0.088), (0.0, -0.232, 0.086), t), (0, 0, 0.083), 0.0, yaw
    if f >= 325:          # 6. le dos : le tableau de composition, la ligne « Complexe Focus » au milieu de l'image
        t = (f - 325) / 95
        return 75, vec((0.0, -0.250, 0.060), (0.0, -0.236, 0.052), smooth(t)), vec((0, 0, 0.054), (0, 0, 0.048), smooth(t)), 0.0, lerp(224, 214, t)
    if f >= 265:          # 5. du couvercle, vu de haut, au nom
        t = smooth((f - 265) / 59)
        return 55, vec((0.0, -0.17, 0.36), (0.0, -0.29, 0.118), t), vec((0, 0, 0.135), (0, 0, 0.104), t), 0.0, lerp(-38, 4, t)
    t = (f - 111) / 81   # 3. le pot entier : un demi-tour, puis il se pose
    turn = min(1, (f - 111) / 58)
    return 60, vec((0, -0.57, 0.086), (0, -0.52, 0.084), ease(t)), (0, 0, 0.07), 0.0, lerp(172, 0, ease(turn)) - 4 * max(0, (f - 169) / 23)


# `POSE="focale;x,y,z;x,y,z;angle"` : un cadrage à l'essai (appareil, point visé, angle du pot), à la place du film.
ESSAI = os.environ.get("POSE")
if ESSAI:
    _l, _c, _a, _y = ESSAI.split(";")
    pose = lambda f: (float(_l), tuple(float(v) for v in _c.split(",")), tuple(float(v) for v in _a.split(",")), 0.0, float(_y))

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
