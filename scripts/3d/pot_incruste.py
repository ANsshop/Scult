"""
Le vrai pot FOOLS posé dans une photo (2026-12-18 : les créas « le pot mis en scène », décors photo faits avec Soul ;
l'IA ne dessine jamais le pot). On rend le modèle de la fiche produit (docs/3d/bouffon/pot-scult.blend, étiquette en
pleine définition) À LA TAILLE DE LA PHOTO, film transparent : le pot et son ombre (plan attrape-ombre), déjà à sa
place, vus par un appareil placé comme celui de la photo. scripts/ads/pot-incruste.mjs le pose ensuite sur la photo.

On donne où le pot doit tomber dans la photo (le bas de sa silhouette, sa hauteur en pixels) et la hauteur de
l'appareil au-dessus de la surface d'appui ; le script cherche l'inclinaison de l'appareil et la place du pot qui
donnent exactement ce cadrage. Un appareil bas (2 à 6 cm) voit le pot en contre-plongée, sans le dessus du couvercle ;
plus haut que le pot (15 cm et plus), il voit le couvercle.

  Blender --background --python scripts/3d/pot_incruste.py -- <dossier> '<paramètres JSON>'
  → <dossier>/pot.png (RGBA, taille de la photo) et <dossier>/meta.json

Deux façons de régler la taille :
  - TAILLE RÉELLE (à préférer) : horizon + repere (ou horizon + appareil). L'inclinaison vient de la ligne d'horizon
    de la photo, la distance d'un repère de taille connue à la profondeur du pot : le pot sort à sa vraie taille
    (≈ 10 × 15 cm) dans le décor. Pour un pot plus gros, le poser plus près de l'objectif ou recadrer plus serré.
  - hauteur imposée : le script trouve l'inclinaison qui donne cette hauteur, sans rien savoir du décor (risque d'un
    pot géant, refusé : « pas à la bonne taille »).

Paramètres :
  base [x, y]         le milieu du bas de la silhouette du pot dans la photo, en pixels (obligatoire)
  horizon             ordonnée de la ligne d'horizon dans la photo (là où fuient les lignes du sol), en pixels
  repere              {largeur_px, largeur_m} : un objet horizontal de taille connue, à la profondeur de la base du pot
                      (assise de banc ≈ 0,28 à 0,30 m, casier ≈ 0,30 à 0,38 m, dalle de salle 0,50 ou 1 m, disque 0,45 m)
  hauteur             (autre mode) hauteur du pot dans la photo, couvercle compris, en pixels
  largeur, haut       taille de la photo (1152 × 2048, la sortie 9:16 de Soul)
  focale              mm, en équivalent plein format sur le grand côté de l'image (24)
  appareil            hauteur de l'objectif au-dessus de la surface d'appui, en mètres (0,05)
  lacet               rotation du pot en degrés, 0 = étiquette face à l'appareil, + = vers la gauche de l'image (0)
  flash               force du flash collé à l'objectif, 1 = exposition normale quelle que soit la distance (1) ;
                      sur un décor de nuit, 0,35 à 0,5 garde le noir du pot profond
  flash_taille        taille de la source du flash en mètres (0,012 : reflet petit et dur ; 0,03 : plus doux)
  sol_couleur         [r, g, b] linéaire : la teinte du support, qui renvoie de la lumière sur le pot ([0,03]×3 :
                      vinyle, caoutchouc ; bois clair ≈ [0,25, 0,15, 0,08])
  lampe               {azimut, elevation, distance, taille, force, couleur} : une lampe ; azimut 0 = depuis
                      l'appareil, 90 = depuis la droite de l'image, 180 = derrière le pot ; elevation en degrés
  contre              idem, pour un liseré (souvent azimut 150 à 210) ; couleur [r, g, b] linéaire, rose = [1, 0.03, 0.25]
  remplissage         force d'une grande source douce du côté de l'appareil (0)
  ambiance            force du fond, qui éclaire faiblement le noir (0,02)
  ombre               force de l'ombre au sol, 0 à 1 (1)
  exposition          en IL (0)
  echantillons        (128)
"""
import json
import math
import os
import sys

import bpy
import mathutils
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(argv[0])
P = json.loads(argv[1]) if len(argv) > 1 else {}
os.makedirs(OUT, exist_ok=True)
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
POT = os.path.join(ROOT, "docs", "3d", "bouffon", "pot-scult.blend")

W, H = int(P.get("largeur", 1152)), int(P.get("haut", 2048))
BX, BY = (float(v) for v in P["base"])
HP = float(P.get("hauteur", 0))
FOCALE = float(P.get("focale", 24))
HC = float(P.get("appareil", 0.05))
LACET = math.radians(float(P.get("lacet", 0)))
POT_H = 0.15  # hauteur réelle retenue pour le pot (≈ 10 × 15 cm ; le modèle fait 14 cm, mis à l'échelle comme ailleurs)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = W, H, 100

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
meshes = [o for o in dst.objects if o.type == "MESH"]
pot.scale = (POT_H / 0.14,) * 3
pot.rotation_mode = "XYZ"
bpy.context.view_layer.update()

# Le profil du pot (rayon par tranche de hauteur), pour calculer sa silhouette vite et sans rendu.
local = [pot.matrix_world.inverted() @ (o.matrix_world @ v.co) for o in meshes for v in o.data.vertices]
BANDES = 14
profil = []
for i in range(BANDES + 1):
    z0, z1 = 0.14 * i / BANDES - 0.006, 0.14 * i / BANDES + 0.006
    r = max((math.hypot(v.x, v.y) for v in local if z0 <= v.z <= z1), default=0.0432)
    profil.append((0.14 * i / BANDES * pot.scale[2], r * pot.scale[0]))
RAYON_BASE = profil[0][1]

cam = bpy.data.objects.new("appareil", bpy.data.cameras.new("appareil"))
scene.collection.objects.link(cam)
scene.camera = cam
cam.data.lens, cam.data.sensor_width, cam.data.sensor_fit = FOCALE, 36, "AUTO"
cam.data.clip_start = 0.005
cam.location = (0, 0, HC)


def orienter(p):
    """`p` : inclinaison de l'appareil en degrés, positive vers le bas."""
    d = mathutils.Vector((0, math.cos(math.radians(p)), -math.sin(math.radians(p))))
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    bpy.context.view_layer.update()


def rayon(px, py):
    """La direction (monde) du rayon qui passe par le pixel (px, py) de la photo."""
    c = cam.data.view_frame(scene=scene)
    x0, x1 = min(v.x for v in c), max(v.x for v in c)
    y0, y1 = min(v.y for v in c), max(v.y for v in c)
    loc = mathutils.Vector((x0 + px / W * (x1 - x0), y1 - py / H * (y1 - y0), c[0].z))
    return (cam.matrix_world.to_3x3() @ loc).normalized()


def pixel(co):
    v = world_to_camera_view(scene, cam, co)
    return v.x * W, (1 - v.y) * H, v.z


def placer(centre):
    to_cam = cam.matrix_world.translation - centre
    yaw = math.atan2(to_cam.x, -to_cam.y) + LACET
    pot.location = centre
    pot.rotation_euler = (0, 0, yaw)
    bpy.context.view_layer.update()


TROP_PRES = "trop près"


def silhouette(centre):
    pts = []
    for z, r in profil:
        for k in range(48):
            a = 2 * math.pi * k / 48
            pts.append(pixel(centre + mathutils.Vector((r * math.cos(a), r * math.sin(a), z))))
    if any(p[2] <= 0.01 for p in pts):
        return TROP_PRES  # une partie du pot passe derrière l'objectif
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)


def poser(p):
    """Pour une inclinaison donnée : le pot posé là où le bas de sa silhouette tombe en (BX, BY) ; rend sa silhouette
    (None si le rayon ne touche pas le sol : pot trop petit ; TROP_PRES s'il touche l'appareil : pot trop grand)."""
    orienter(p)
    o = cam.matrix_world.translation
    cible_y = BY
    centre = None
    for _ in range(10):
        d = rayon(BX, cible_y)
        if d.z >= -1e-6:
            return None, None
        avant = o + d * (-o.z / d.z)  # le point du sol vu en (BX, cible_y) : le bord avant de la base
        loin = mathutils.Vector((avant.x - o.x, avant.y - o.y, 0)).normalized()
        centre = avant + loin * RAYON_BASE
        s = silhouette(centre)
        if s == TROP_PRES:
            return centre, TROP_PRES
        ecart = BY - s[3]
        if abs(ecart) < 0.25:
            break
        cible_y += ecart
    return centre, silhouette(centre)


F_PX = FOCALE / 36 * max(W, H)  # la focale en pixels (capteur de 36 mm sur le grand côté)
if HP > 0:
    # Mode « hauteur imposée » : l'inclinaison qui donne cette hauteur. Plus l'appareil penche vers le bas, plus le
    # point visé est proche, plus le pot est grand. Recherche par dichotomie. ⚠ La taille du pot ne dépend alors que de
    # ce qu'on demande : rien ne garantit qu'elle soit juste par rapport au décor (préférer le mode suivant).
    lo_p, hi_p = -40.0, 85.0
    for _ in range(60):
        mid = (lo_p + hi_p) / 2
        c, s = poser(mid)
        h = 0 if s is None else (1e9 if s == TROP_PRES else s[3] - s[1])
        if h < HP:
            lo_p = mid
        else:
            hi_p = mid
    INCLINAISON = (lo_p + hi_p) / 2
else:
    # Mode « taille réelle » : l'inclinaison vient de la ligne d'horizon de la photo, la hauteur de l'appareil d'un repère
    # de taille connue posé à la profondeur du pot (largeur d'un banc, d'un casier, d'une dalle…). Le pot sort alors à
    # sa vraie taille dans le décor.
    INCLINAISON = math.degrees(math.atan((H / 2 - float(P["horizon"])) / F_PX))
    rep = P.get("repere")
    if rep:
        z_c = float(rep["largeur_m"]) * F_PX / float(rep["largeur_px"])  # profondeur (axe de l'appareil) du repère
        y_c = BY - H / 2
        p = math.radians(INCLINAISON)
        HC = (y_c / F_PX * math.cos(p) + math.sin(p)) * z_c
        cam.location = (0, 0, HC)
        bpy.context.view_layer.update()
centre, sil = poser(INCLINAISON)
if sil is None or sil == TROP_PRES or (HP > 0 and abs((sil[3] - sil[1]) - HP) > 2):
    raise SystemExit(f"ÉCHEC : pas d'inclinaison qui pose le pot en {BX, BY} (hauteur {HP} px) pour un appareil à {HC} m (silhouette {sil})")
# Le milieu horizontal : on tourne légèrement l'appareil (lacet) plutôt que de glisser le pot hors de son rayon.
placer(centre)
print(f"POSE inclinaison={INCLINAISON:.2f}° distance={(centre - cam.matrix_world.translation).length:.3f} m silhouette={[round(v, 1) for v in sil]}")

# --- Lumières : le flash collé à l'objectif, une lampe, un liseré, un remplissage doux.
milieu = centre + mathutils.Vector((0, 0, POT_H * 0.5))
dist = (milieu - cam.matrix_world.translation).length


def source(nom, loc, force, taille, couleur=(1, 1, 1)):
    data = bpy.data.lights.new(nom, "AREA")
    data.energy, data.size, data.color = force, taille, couleur
    obj = bpy.data.objects.new(nom, data)
    scene.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = (milieu - obj.location).to_track_quat("-Z", "Y").to_euler()
    return obj


def autour(azimut, elevation, distance):
    """Un point autour du pot : azimut 0 = côté appareil, 90 = droite de l'image, 180 = derrière ; elevation en degrés."""
    vers_cam = mathutils.Vector((cam.matrix_world.translation.x - milieu.x, cam.matrix_world.translation.y - milieu.y, 0)).normalized()
    droite = mathutils.Vector((vers_cam.y, -vers_cam.x, 0))  # la droite de l'image, vue de l'appareil
    a, e = math.radians(azimut), math.radians(elevation)
    horiz = vers_cam * math.cos(a) + droite * math.sin(a)
    return milieu + (horiz * math.cos(e) + mathutils.Vector((0, 0, math.sin(e)))) * distance


flash = float(P.get("flash", 1))
if flash > 0:
    m = cam.matrix_world
    # Le flash d'un téléphone : à 1 ou 2 cm de l'objectif, petit et dur. Sa force suit le carré de la distance, pour
    # que « 1 » expose juste le pot quelle que soit sa distance.
    source("flash", m @ mathutils.Vector((0.012, 0.01, 0)), flash * 16 * dist ** 2, float(P.get("flash_taille", 0.012)))
for cle in ("lampe", "contre"):
    L = P.get(cle)
    if L:
        d = float(L.get("distance", 0.8))
        source(cle, autour(float(L.get("azimut", 0)), float(L.get("elevation", 30)), d),
               float(L.get("force", 1)) * 30 * d ** 2, float(L.get("taille", 0.15)), tuple(L.get("couleur", (1, 1, 1))))
rem = float(P.get("remplissage", 0))
if rem > 0:
    source("remplissage", autour(10, 25, 1.2), rem * 60, 1.4)

world = bpy.data.worlds.new("ambiance")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (1, 1, 1, 1)
bg.inputs[1].default_value = float(P.get("ambiance", 0.02))

# --- Le sol : un attrape-ombre (invisible, il ne garde que l'ombre du pot, en noir semi-transparent).
ombre = float(P.get("ombre", 1))
if ombre > 0:
    bpy.ops.mesh.primitive_plane_add(size=6, location=(centre.x, centre.y, 0))
    sol = bpy.context.object
    sol.is_shadow_catcher = True
    # L'attrape-ombre renvoie quand même la lumière sur le pot : sans matière il est gris clair et blanchit le noir du
    # pot par en dessous. On lui donne la teinte du vrai support (vinyle, caoutchouc : très sombre ; bois : plus clair).
    teinte = P.get("sol_couleur", [0.03, 0.03, 0.03])
    mat_sol = bpy.data.materials.new("support")
    mat_sol.use_nodes = True
    bsdf = mat_sol.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*teinte, 1)
    bsdf.inputs["Roughness"].default_value = 0.7
    sol.data.materials.append(mat_sol)

scene.render.engine = "CYCLES"
scene.cycles.samples = int(P.get("echantillons", 128))
scene.cycles.use_denoising = True
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for dev in prefs.devices:
        dev.use = True
    scene.cycles.device = "GPU"
except Exception:
    pass
scene.render.film_transparent = True
scene.view_settings.view_transform = "Standard"
scene.view_settings.exposure = float(P.get("exposition", 0))
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.filepath = os.path.join(OUT, "pot.png")
bpy.ops.render.render(write_still=True)

with open(os.path.join(OUT, "meta.json"), "w") as f:
    json.dump({"parametres": P, "inclinaison": INCLINAISON, "distance_m": dist, "appareil_m": HC,
               "silhouette": [round(v, 1) for v in sil], "taille": [W, H]}, f, indent=1)
print("POT_OK", os.path.join(OUT, "pot.png"))
