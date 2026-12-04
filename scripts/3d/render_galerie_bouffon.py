# Les images produit de la fiche, rendues depuis le pot 3D (docs/3d/bouffon/pot-scult.blend) : le même pot que la
# visionneuse, donc la même étiquette, face et dos — le dos porte la composition, les ingrédients et les conseils.
# Demandé le 2026-12-04 : les anciennes photos (générées) étaient « bizarres » et leur dos était vide.
#
#   /Applications/Blender.app/Contents/MacOS/Blender --background docs/3d/bouffon/pot-scult.blend \
#       --python scripts/3d/render_galerie_bouffon.py -- [dossier de sortie] [vues séparées par des virgules]
#
# Sortie : des PNG sans fond (1600 × 2000) dans docs/3d/bouffon/galerie/. `npm run images:bouffon` les pose ensuite
# sur blanc, avec l'ombre de contact, aux largeurs du site.
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = os.path.abspath(argv[0] if len(argv) > 0 else "docs/3d/bouffon/galerie")
ONLY = set(argv[1].split(",")) if len(argv) > 1 else None
os.makedirs(OUT, exist_ok=True)

scene = bpy.context.scene
root = bpy.data.objects["POT_SCULT"]
fond = bpy.data.objects.get("DECOR_fond")
if fond:
    fond.hide_render = True
scene.render.film_transparent = True
scene.render.resolution_x, scene.render.resolution_y = 1600, 2000
scene.render.resolution_percentage = 100
try:
    scene.render.image_settings.media_type = "IMAGE"
except Exception:
    pass
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.cycles.samples = int(os.environ.get("SAMPLES", 80))
# La carte graphique si elle est là
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = "GPU"
except Exception as err:
    print("GPU_KO", err)

H = 0.14
ELEV = math.radians(13.2)
DIST = 0.90


def camera(name, target, lens, elev=ELEV):
    data = bpy.data.cameras.new(name)
    data.lens = lens
    obj = bpy.data.objects.new(name, data)
    obj.location = (0.0, -DIST * math.cos(elev), target[2] + DIST * math.sin(elev))
    scene.collection.objects.link(obj)
    cible = bpy.data.objects.new(name + "_cible", None)
    cible.location = target
    scene.collection.objects.link(cible)
    con = obj.constraints.new("TRACK_TO")
    con.target, con.track_axis, con.up_axis = cible, "TRACK_NEGATIVE_Z", "UP_Y"
    return obj


cam_pot = bpy.data.objects["CAM_face"]          # le pot entier, comme le packshot
cam_top = bpy.data.objects["CAM_dessus"]        # le couvercle vu du dessus
cam_nom = camera("CAM_nom", (0.0, 0.0, 0.094), 360)        # gros plan : le nom, le cœur, le masque
cam_dos = camera("CAM_dos", (0.0, 0.0, 0.066), 300, math.radians(4))  # gros plan : le texte du dos, presque de face

# nom du fichier : (appareil, rotation du pot en degrés)
VUES = {
    "face": (cam_pot, 0),
    "trois-quarts": (cam_pot, 38),       # le flanc gauche : le cœur N°001
    "trois-quarts-droit": (cam_pot, -38),  # le flanc droit : les dosages
    "dos": (cam_pot, 180),               # le dos : composition, ingrédients, conseils
    "couvercle": (cam_top, 0),
    "detail-nom": (cam_nom, 0),
    "detail-dos": (cam_dos, 180),
}
for name, (cam, angle) in VUES.items():
    if ONLY and name not in ONLY:
        continue
    root.rotation_euler = (0, 0, math.radians(angle))
    scene.camera = cam
    scene.render.filepath = os.path.join(OUT, f"pot-fools-{name}.png")
    bpy.ops.render.render(write_still=True)
    print("VUE_OK", name)
print("GALERIE_OK", OUT)
