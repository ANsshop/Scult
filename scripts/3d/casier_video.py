"""
L'œuf de Pâques des clés (2026-12-06 : « l'image 2 du hero, les clés : je veux un easter egg qui ouvre un casier, avec
une animation 3D, une salle en 3D et un texte qui s'affiche : un an à gagner »).

Le film : un casier de vestiaire, la clé à l'étiquette rose dans la serrure. La clé tourne, la porte s'ouvre, et au
fond du casier il y a la salle : le banc, le pot et les clés, le bouffon debout derrière, sous la lampe et un néon
rose. L'appareil entre par le casier et vient se poser devant le pot. Le texte (« 1 an de salle à gagner ») est posé
ensuite par la page, pas dans le film.

La salle est la scène 3D du tirage (scripts/3d/scene_tirage.py → public/models/scene-tirage-fools.glb), avec le pot
de la fiche produit à la place du pot allégé ; le casier, les murs et le matériel sont modelés ici.

  Blender --background --python scripts/3d/casier_video.py -- <scene-tirage.glb> <pot-scult.blend> <dossier des images> [images : « 1,40,90 »]

6 secondes, 144 images. Le film passe en plein écran (« la scène doit être en plein écran ») : deux cadrages, choisis
par `FORMAT` — `paysage` (1600 × 900, ordinateur : la salle large, le pot et le bouffon à droite, la gauche laissée au
texte) et `portrait` (900 × 1600, téléphone : le bouffon en haut, le pot au milieu, le bas laissé au texte).
Le film est assemblé par scripts/3d/casier-film.mjs.
"""
import math
import os
import re
import sys

import bpy
import mathutils

argv = sys.argv[sys.argv.index("--") + 1:]
SCENE, POT_HD, OUT = (os.path.abspath(a) for a in argv[:3])
# L'ancien logo en rectangles, gardé pour ce néon (le logo du site est le mot du pot depuis le 2026-12-22)
LOGO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "docs", "3d", "casier", "elements", "logo-rectangles.svg")
ONLY = [int(x) for x in argv[3].split(",")] if len(argv) > 3 else None
os.makedirs(OUT, exist_ok=True)
PREVIEW = os.environ.get("PREVIEW") == "1"
FRAMES = 144
FORMAT = os.environ.get("FORMAT", "paysage")
assert FORMAT in ("paysage", "portrait"), FORMAT
V = mathutils.Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SCENE)
scene = bpy.context.scene
meshes = [o for o in scene.objects if o.type == "MESH"]
is_pot = lambda o: any(s.material and s.material.name.startswith("POT_") for s in o.material_slots)
pot = [o for o in meshes if is_pot(o)]


def bounds(objs):
    pts = [o.matrix_world @ v.co for o in objs for v in o.data.vertices]
    return (V((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))), V((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts))))


bpy.context.view_layer.update()
p_lo, p_hi = bounds(pot)
pot_mid = (p_lo + p_hi) / 2
# Le pot de la fiche produit à la place du pot allégé du site (comme scripts/3d/tirage_image.py).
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
hd_root = next(o for o in dst.objects if o.type == "EMPTY")
hd = [o for o in dst.objects if o.type == "MESH"]
bpy.context.view_layer.update()
h_lo, h_hi = bounds(hd)
hd_root.scale = ((p_hi.z - p_lo.z) / (h_hi.z - h_lo.z),) * 3
hd_root.location = (pot_mid.x, pot_mid.y, p_lo.z)
hd_root.rotation_euler = (0, 0, math.radians(8))
for o in pot:
    o.hide_render = True
# Le trousseau un peu écarté du pot, comme sur l'image de la section.
for o in meshes:
    if o.name.startswith("CLES_"):
        o.location.x += 0.03

scene.render.engine = "CYCLES"
scene.cycles.samples = 12 if PREVIEW else int(os.environ.get("SAMPLES", 40))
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
scene.render.resolution_x, scene.render.resolution_y = (1600, 900) if FORMAT == "paysage" else (900, 1600)
# `TAILLE=2688x1520` : une image fixe plus grande (un guide pour la finition photo). `POT_SEUL=1` : le pot seul, sans
# fond, dans la lumière de la fiche produit — celui que scripts/3d/bouffon-pot-pose.mjs repose sur la photo finie.
if os.environ.get("TAILLE"):
    scene.render.resolution_x, scene.render.resolution_y = (int(v) for v in os.environ["TAILLE"].split("x"))
POT_SEUL = os.environ.get("POT_SEUL") == "1"
scene.render.resolution_percentage = 50 if PREVIEW else 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.film_transparent = False
scene.view_settings.view_transform = "Standard"
world = bpy.data.worlds.new("noir")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.002, 0.002, 0.003, 1)

ROSE = (1.0, 0.03, 0.30, 1)


def material(name, color, metallic=0.0, roughness=0.5, emission=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = color
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = roughness
    if emission:
        b.inputs["Emission Color"].default_value = color
        b.inputs["Emission Strength"].default_value = emission
    return m


TOLE = material("tole", (0.78, 0.78, 0.79, 1), 0.0, 0.38)        # la tôle peinte des casiers
SOMBRE = material("fente", (0.01, 0.01, 0.012, 1), 0.0, 0.6)
TOLE_INT = material("tole-dedans", (0.16, 0.16, 0.17, 1), 0.0, 0.55)   # l'intérieur du casier, plus sombre : pas de reflet blanc au passage
ACIER = material("acier", (0.5, 0.5, 0.52, 1), 1.0, 0.32)
FONTE = material("fonte", (0.02, 0.02, 0.022, 1), 0.6, 0.5)
BLANC = material("mur-blanc", (0.82, 0.82, 0.83, 1), 0.0, 0.8)
SOL_CLAIR = material("sol-clair", (0.42, 0.42, 0.43, 1), 0.0, 0.55)
BETON = material("beton", (0.024, 0.024, 0.026, 1), 0.0, 0.8)
# Le béton des murs a du grain : un bruit en relief, pour que la lumière rose l'accroche.
_nt = BETON.node_tree
_noise, _bump = _nt.nodes.new("ShaderNodeTexNoise"), _nt.nodes.new("ShaderNodeBump")
_noise.inputs["Scale"].default_value, _noise.inputs["Detail"].default_value = 9.0, 10.0
_bump.inputs["Strength"].default_value = 0.55
_nt.links.new(_noise.outputs["Fac"], _bump.inputs["Height"])
_nt.links.new(_bump.outputs["Normal"], _nt.nodes["Principled BSDF"].inputs["Normal"])
# Le sol de la salle : sombre et brillant — il reflète les néons.
SOL_SALLE = material("sol-salle", (0.012, 0.012, 0.014, 1), 0.0, 0.17)
PLAQUE = material("plaque-rose", ROSE, 0.0, 0.3, emission=0.25)
NEON = material("neon", ROSE, 0.0, 0.3, emission=3.5)
FENTE_ROSE = material("fente-rose", ROSE, 0.0, 0.3, emission=2.4)   # les fentes du casier 001 : la salle luit derrière


def box(name, size, loc, mat, bevel=0.0, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = o.modifiers.new("b", "BEVEL")
        mod.width, mod.segments = bevel, 3
    o.data.materials.append(mat)
    if parent:
        o.parent = parent
        o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o


def cyl(name, radius, depth, loc, rot, mat, parent=None, verts=32):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, vertices=verts, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    if parent:
        o.parent = parent
        o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o


def empty(name, loc, parent=None):
    o = bpy.data.objects.new(name, None)
    scene.collection.objects.link(o)
    o.location = loc
    bpy.context.view_layer.update()
    if parent:
        o.parent = parent
        o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o


# --- Les repères. Le bouffon est à l'origine et regarde vers -Y ; le banc part de lui vers l'appareil, le pot au bout.
YW = pot_mid.y - 1.15            # le devant des casiers
DEEP = 0.45                      # la profondeur d'un casier
LW, LH, LZ = 0.40, 1.75, 0.10    # la porte : largeur, hauteur, bas
PITCH = 0.42
X0, X1, YB, ZC = -2.3, 2.3, 1.7, 3.75   # la salle : murs de côté, mur du fond, plafond
YIN = YW + DEEP

# --- La salle : sol, murs et plafond en béton sombre ; un néon rose au mur du fond.
box("salle-sol", (X1 - X0, YB - YIN, 0.02), ((X0 + X1) / 2, (YB + YIN) / 2, -0.01), SOL_SALLE)
box("salle-fond", (X1 - X0, 0.05, ZC), ((X0 + X1) / 2, YB, ZC / 2), BETON)
for x in (X0, X1):
    box("salle-cote", (0.05, YB - YIN, ZC), (x, (YB + YIN) / 2, ZC / 2), BETON)
box("salle-plafond", (X1 - X0, YB - YIN, 0.05), ((X0 + X1) / 2, (YB + YIN) / 2, ZC), BETON)
# Le logo FOOLS en néon rose, sur le mur du fond (« en fond de la salle, le logo FOOLS en néons rose, avec la même
# police que le vrai logo ») : ce sont les rectangles du vrai logo, un tube par rectangle. Grand et haut, pour
# dépasser de part et d'autre du bouffon quand l'appareil est à ses pieds.
LOGO_W, LOGO_Z = 2.7, 3.32                      # largeur du mot, hauteur de son bord haut
svg = open(LOGO, encoding="utf-8").read()
vb = [float(v) for v in re.search(r'viewBox="([^"]+)"', svg).group(1).split()]
k = LOGO_W / vb[2]
for x, y, w, h in ((float(a), float(b), float(c), float(d)) for a, b, c, d in re.findall(r'<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"', svg)):
    box("logo-neon", (w * k, 0.04, h * k), ((x + w / 2 - vb[2] / 2) * k, YB - 0.06, LOGO_Z - (y + h / 2) * k), NEON, bevel=0.012)
# Deux tubes debout de chaque côté, et un filet au ras du sol le long du mur du fond.
for x in (-1.95, 1.95):
    box("neon-debout", (0.035, 0.03, 1.9), (x, YB - 0.05, 1.25), NEON, bevel=0.01)
box("neon-sol", (X1 - X0 - 0.3, 0.02, 0.02), (0, YB - 0.04, 0.03), NEON)

# Du matériel, en silhouettes : un râtelier et sa barre chargée à droite, des kettlebells à gauche.
for x in (1.15, 1.75):
    box("ratelier", (0.06, 0.06, 1.9), (x, 0.9, 0.95), FONTE, bevel=0.006)
cyl("barre", 0.014, 1.7, (1.45, 0.82, 1.32), (0, math.pi / 2, 0), ACIER)
for dx, r in ((-0.62, 0.22), (-0.56, 0.22), (0.56, 0.22), (0.62, 0.22), (-0.50, 0.16), (0.50, 0.16)):
    cyl("disque", r, 0.035, (1.45 + dx, 0.82, 1.32), (0, math.pi / 2, 0), FONTE, verts=48)
for x, y, r in ((-1.2, 0.5, 0.11), (-1.5, 0.75, 0.13), (-0.95, 0.9, 0.09)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, r * 0.92), segments=32, ring_count=16)
    k = bpy.context.object
    bpy.ops.object.shade_smooth()
    k.data.materials.append(FONTE)
    bpy.ops.mesh.primitive_torus_add(major_radius=r * 0.55, minor_radius=r * 0.16, location=(x, y, r * 2.1), rotation=(math.pi / 2, 0, 0))
    bpy.ops.object.shade_smooth()
    bpy.context.object.data.materials.append(FONTE)

# Un râtelier d'haltères contre le mur de gauche.
for z in (0.42, 0.82):
    box("halteres-tablette", (0.34, 1.5, 0.03), (X0 + 0.24, 0.55, z), FONTE, bevel=0.004)
    for j in range(5):
        y = -0.05 + j * 0.3
        cyl("haltere-barre", 0.014, 0.26, (X0 + 0.24, y, z + 0.085), (0, math.pi / 2, 0), ACIER, verts=12)
        for sx in (-0.11, 0.11):
            cyl("haltere-poids", 0.06 + 0.006 * j, 0.07, (X0 + 0.24 + sx, y, z + 0.085), (0, math.pi / 2, 0), FONTE, verts=24)
for z in (0.0,):
    for y in (-0.15, 1.25):
        box("halteres-pied", (0.34, 0.04, 0.86), (X0 + 0.24, y, 0.43), FONTE)

# --- Le vestiaire, côté appareil : un mur blanc, cinq casiers, un sol clair.
box("vest-sol", (8, 4, 0.02), (0, YW - 2.0, -0.01), SOL_CLAIR)
box("vest-plafond", (8, 4, 0.05), (0, YW - 2.0, ZC), BLANC)
# Le mur des casiers, avec le trou du casier du milieu (quatre morceaux autour de lui).
half = LW / 2 + 0.012
box("mur-g", (4 - half, DEEP, ZC), (-(4 + half) / 2, YW + DEEP / 2, ZC / 2), BLANC)
box("mur-d", (4 - half, DEEP, ZC), ((4 + half) / 2, YW + DEEP / 2, ZC / 2), BLANC)
box("mur-haut", (2 * half, DEEP, ZC - (LZ + LH + 0.012)), (0, YW + DEEP / 2, (ZC + LZ + LH + 0.012) / 2), BLANC)
box("mur-bas", (2 * half, DEEP, LZ - 0.012), (0, YW + DEEP / 2, (LZ - 0.012) / 2), BLANC)
# L'intérieur du casier du milieu : de la tôle sur les côtés, le dessus et le dessous ; pas de fond — il donne sur la salle.
for sx in (-1, 1):
    box("casier-flanc", (0.006, DEEP, LH + 0.02), (sx * (half - 0.004), YW + DEEP / 2, LZ + LH / 2), TOLE_INT)
box("casier-dessus", (2 * half, DEEP, 0.006), (0, YW + DEEP / 2, LZ + LH + 0.008), TOLE_INT)
box("casier-dessous", (2 * half, DEEP, 0.006), (0, YW + DEEP / 2, LZ - 0.008), TOLE_INT)


def door(i, hinge):
    """Une porte de casier : la tôle, ses fentes d'aération, sa plaque, sa serrure. `hinge` : le repère de sa charnière."""
    x = i * PITCH
    box("porte", (LW, 0.018, LH), (x, YW - 0.009, LZ + LH / 2), TOLE, bevel=0.004, parent=hinge)
    for z0 in (LZ + LH - 0.20, LZ + 0.12):
        for k in range(5):
            box("fente", (0.24, 0.004, 0.011), (x, YW - 0.019, z0 + k * 0.026), FENTE_ROSE if i == 0 else SOMBRE, parent=hinge)
    box("plaque", (0.10, 0.004, 0.05), (x, YW - 0.020, 1.52), PLAQUE if i == 0 else ACIER, bevel=0.002, parent=hinge)
    return cyl("serrure", 0.021, 0.014, (x + 0.145, YW - 0.024, 1.02), (math.pi / 2, 0, 0), ACIER, parent=hinge)


for i in (-2, -1, 1, 2):
    door(i, None)
# La porte du milieu tourne sur sa charnière (à gauche) ; la clé est dans sa serrure et tourne avec elle.
hinge = empty("charniere", (-LW / 2, YW, LZ + LH / 2))
lock = door(0, hinge)
turn = empty("cle-axe", (0.145, YW - 0.03, 1.02), parent=hinge)
cyl("cle-tige", 0.0045, 0.05, (0.145, YW - 0.050, 1.02), (math.pi / 2, 0, 0), ACIER, parent=turn)
bpy.ops.mesh.primitive_torus_add(major_radius=0.017, minor_radius=0.0045, location=(0.145, YW - 0.085, 1.02), rotation=(0, math.pi / 2, 0))
head = bpy.context.object
bpy.ops.object.shade_smooth()
head.data.materials.append(ACIER)
head.parent = turn
head.matrix_parent_inverse = turn.matrix_world.inverted()
# L'étiquette rose pend de la clé (elle ne tourne pas avec elle : elle reste d'aplomb).
box("etiquette", (0.034, 0.005, 0.072), (0.145, YW - 0.090, 0.955), PLAQUE, bevel=0.002, parent=hinge)
cyl("etiquette-lien", 0.0015, 0.03, (0.145, YW - 0.088, 1.005), (0, 0, 0), ACIER, parent=hinge, verts=10)
# « 001 » sur la plaque rose : le numéro du pot.
bpy.ops.object.text_add(location=(0, YW - 0.0235, 1.505), rotation=(math.pi / 2, 0, 0))
txt = bpy.context.object
txt.data.body, txt.data.size, txt.data.align_x = "001", 0.036, "CENTER"
bpy.ops.object.convert(target="MESH")
txt = bpy.context.object
txt.data.materials.append(SOMBRE)
txt.parent = hinge
txt.matrix_parent_inverse = hinge.matrix_world.inverted()


def light(name, kind, loc, target, energy, size, spot=None, color=(1, 1, 1)):
    data = bpy.data.lights.new(name, kind)
    data.energy, data.color = energy, color
    if kind == "AREA":
        data.size = size
    else:
        data.shadow_soft_size = size
        data.spot_size, data.spot_blend = math.radians(spot), 0.35
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = (V(target) - obj.location).to_track_quat("-Z", "Y").to_euler()
    return obj


# Le vestiaire : une grande lumière douce, de face et d'en haut.
light("vestiaire", "AREA", (0.6, YW - 2.2, 2.3), (0, YW, 1.1), 42, 2.6)
light("vestiaire-bas", "AREA", (-1.2, YW - 1.6, 0.8), (0, YW, 0.9), 7, 2.0)
# La salle : la lampe dure au-dessus du bouffon, un contre-jour, un débouchage (comme l'image de la section).
torse = V((0, 0, 1.28))
light("lampe", "SPOT", torse + V((-0.2, -1.0, 1.4)), torse + V((0, -0.4, -0.3)), 170, 0.09, spot=75)
light("contre", "AREA", torse + V((1.5, 1.4, 0.4)), torse, 85, 0.9)
light("debouche", "AREA", torse + V((-1.6, -1.6, -0.6)), torse, 7, 2.4)
# Deux contre-jours roses derrière le bouffon : ils ourlent ses épaules et ses bras, comme le néon du fond.
ROSE_L = (1.0, 0.08, 0.38)
light("rose-g", "AREA", (-1.5, 1.2, 1.5), torse, 60, 0.7, color=ROSE_L)
light("rose-d", "AREA", (1.5, 1.2, 1.7), torse, 60, 0.7, color=ROSE_L)
light("rose-sol", "AREA", (0.0, 1.3, 0.25), (0, -0.6, 0.0), 14, 1.6, color=ROSE_L)
# Le pot : la lumière de la fiche produit, et la réglette basse pour sa bande rose.
base = V((pot_mid.x, pot_mid.y, p_lo.z))
for n, loc, e, s in (("pot-cle", (-0.45, -0.55, 0.5), 11, 0.7), ("pot-contre", (0.35, 0.55, 0.4), 6, 0.5), ("pot-debouche", (0.6, -0.45, 0.2), 3.5, 0.9)):
    light(n, "AREA", base + V(loc), base + V((0, 0, 0.07)), e, s)
reg = light("pot-reglette", "AREA", base + V((0.0, -0.5, -0.10)), base + V((0, 0, 0.03)), 3.5, 1.2)
reg.data.shape, reg.data.size_y = "RECTANGLE", 0.15

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
scene.collection.objects.link(cam)
scene.camera = cam
cam.data.clip_start = 0.02
cam.data.dof.use_dof = False

smooth = lambda t: t * t * (3 - 2 * t)
clamp = lambda t: max(0.0, min(1.0, t))
lerp = lambda a, b, t: a + (b - a) * t
vec = lambda a, b, t: V(a).lerp(V(b), t)

# L'appareil : d'abord devant la porte, à hauteur de serrure ; puis il entre par le casier et descend se poser devant
# le pot, en bas, au grand-angle. `LENS` : la focale au départ et à l'arrivée ; `SHIFT` : le décentrement à l'arrivée
# (x, y), qui pousse le pot et le bouffon hors du milieu pour laisser sa place au texte.
if FORMAT == "paysage":
    CAM_A, AIM_A = (0.0, YW - 1.45, 1.10), (0.0, YW, 1.08)
    CAM_B, AIM_B = (0.03, YW - 1.15, 1.07), (0.04, YW, 1.05)
    CAM_C, axis, LENS, SHIFT = (0.03, pot_mid.y - 0.40, 0.61), math.radians(12.5), (24, 14), (-0.15, 0.0)
else:
    CAM_A, AIM_A = (0.03, YW - 1.30, 1.08), (0.05, YW, 1.06)
    CAM_B, AIM_B = (0.04, YW - 1.08, 1.06), (0.05, YW, 1.04)
    CAM_C, axis, LENS, SHIFT = (0.03, pot_mid.y - 0.44, 0.58), math.radians(14), (32, 21), (0.0, -0.125)
AIM_C = tuple(V(CAM_C) + V((0, math.cos(axis), math.sin(axis))))


def pose(f):
    key_turn = smooth(clamp((f - 4) / 20))            # la clé : un quart de tour
    door_open = smooth(clamp((f - 22) / 44))          # la porte : 108° vers l'appareil
    push = smooth(clamp((f - 1) / 58))                # l'appareil s'approche de la porte
    enter = smooth(clamp((f - 56) / 74))              # puis il entre
    loc = vec(vec(CAM_A, CAM_B, push), CAM_C, enter)
    aim = vec(vec(AIM_A, AIM_B, push), AIM_C, enter)
    drift = clamp((f - 130) / 14) * 0.012             # à la fin, il avance encore un peu
    return key_turn, door_open, loc + V((0, drift, 0)), aim + V((0, drift, 0)), lerp(LENS[0], LENS[1], enter), enter


if POT_SEUL:
    for o in scene.objects:
        if (o.type == "MESH" and o not in hd) or (o.type == "LIGHT" and not o.name.startswith("pot-")):
            o.hide_render = True
    bgn = world.node_tree.nodes["Background"]
    bgn.inputs[0].default_value, bgn.inputs[1].default_value = (0.6, 0.6, 0.62, 1), 0.12
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = "RGBA"

frames = ONLY or range(1, FRAMES + 1)
for f in frames:
    key_turn, door_open, loc, aim, lens, enter = pose(f)
    turn.rotation_euler = (0, math.radians(90) * key_turn, 0)
    hinge.rotation_euler = (0, 0, -math.radians(108) * door_open)
    cam.location = loc
    cam.rotation_euler = (aim - loc).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = lens
    cam.data.shift_x, cam.data.shift_y = SHIFT[0] * enter, SHIFT[1] * enter
    scene.render.filepath = os.path.join(OUT, f"f{f:04d}{'-pot' if POT_SEUL else ''}.png")
    bpy.ops.render.render(write_still=True)
print("CASIER_OK", len(list(frames)))
