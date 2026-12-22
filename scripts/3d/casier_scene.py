"""
Le film du casier, entièrement en 3D (2026-12-07 : « j'avais demandé une scène entièrement en 3D »).

Deuxième construction. La première (scripts/3d/casier_video.py) était faite de formes simples : refusée — « pas assez
détaillé, les LED sont flat, pas de vrai jeu de lumière, les éléments autour ne sont pas travaillés, la mascotte est
rigide et sans vie, le pot est trop clair ». Ici tout est de la vraie 3D, mais chaque élément est travaillé :

  - le matériel (banc, râtelier d'haltères, cage à squat et sa barre, kettlebell, lampe) : des modèles 3D détaillés
    avec leurs matières, fabriqués d'après des images de référence (docs/3d/casier/elements/*.glb, Meshy 7) ;
  - le bouffon : un modèle 3D articulé (squelette) et animé — il respire et bouge (elements/bouffon.glb) ;
  - le pot : le modèle de la fiche produit (docs/3d/bouffon/pot-scult.blend), sous sa propre lumière ;
  - la salle blanche, les casiers, le carrelage : modelés ici, avec des textures photo (elements/textures/) en
    couleur et en relief, un sol brillant, des fentes d'aération en vraies lames ;
  - le néon FOOLS : des tubes qui suivent le contour exact des lettres de l'ancien logo en rectangles
    (elements/logo-rectangles.svg ; depuis le 2026-12-22 le logo du site est le mot du pot, public/brand/logo.svg) ;
  - la lumière : les tubes éclairent vraiment, une brume légère fait le halo, la lampe dure fait les ombres.

Le film : devant les casiers, la clé du 001 tourne, la porte s'ouvre, l'appareil entre par le casier dans la salle et
vient se poser devant le pot. Deux cadrages (`FORMAT=paysage|portrait`).

  Blender --background --python scripts/3d/casier_scene.py -- <dossier des images> [images : « 1,60,168 »]

`PREVIEW=1` : demi-taille, peu d'échantillons. `TAILLE=2688x1520` : une image fixe plus grande.
Le film est monté par scripts/3d/casier-rendu.mjs.
"""
import math
import os
import re
import sys

import bpy
import mathutils

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(argv[0])
ONLY = [int(x) for x in argv[1].split(",")] if len(argv) > 1 else None
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
EL = os.path.join(ROOT, "docs/3d/casier/elements")
TEX = os.path.join(EL, "textures")
POT_HD = os.path.join(ROOT, "docs/3d/bouffon/pot-scult.blend")
LOGO = os.path.join(EL, "logo-rectangles.svg")
os.makedirs(OUT, exist_ok=True)
PREVIEW = os.environ.get("PREVIEW") == "1"
FORMAT = os.environ.get("FORMAT", "paysage")
assert FORMAT in ("paysage", "portrait"), FORMAT
FRAMES = 168
V = mathutils.Vector
Matrix = mathutils.Matrix

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 24
scene.render.engine = "CYCLES"
scene.cycles.samples = 16 if PREVIEW else int(os.environ.get("SAMPLES", 48))
scene.cycles.use_denoising = True
scene.cycles.volume_step_rate = 4.0
scene.cycles.volume_max_steps = 64
scene.cycles.max_bounces = 6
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
if os.environ.get("TAILLE"):
    scene.render.resolution_x, scene.render.resolution_y = (int(v) for v in os.environ["TAILLE"].split("x"))
scene.render.resolution_percentage = 50 if PREVIEW else 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.view_settings.view_transform = "Standard"
scene.view_settings.exposure = float(os.environ.get("EXPO", -0.7))
world = bpy.data.worlds.new("noir")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.0, 0.0, 0.0, 1)

ROSE = (1.0, 0.03, 0.30, 1)
ROSE_L = (1.0, 0.07, 0.36)


# ---------------------------------------------------------------- les matières
def principled(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes["Principled BSDF"]


def plain(name, color, metallic=0.0, roughness=0.5, emission=0.0):
    m, nt, b = principled(name)
    b.inputs["Base Color"].default_value = color
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = roughness
    if emission:
        b.inputs["Emission Color"].default_value = color
        b.inputs["Emission Strength"].default_value = emission
    return m


def textured(name, file, size, roughness, bump=0.25, gain=1.0, gloss_noise=None, metallic=0.0):
    """Une texture photo plaquée en boîte (pas de dépliage) : `size` mètres par motif. Sa clarté sert aussi de relief.
    `gloss_noise` = (échelle, rugosité basse, rugosité haute) : des plaques plus ou moins brillantes (un sol mouillé)."""
    m, nt, b = principled(name)
    co, mp = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeMapping")
    img = nt.nodes.new("ShaderNodeTexImage")
    img.image = bpy.data.images.load(os.path.join(TEX, file))
    img.projection, img.projection_blend = "BOX", 0.15
    mp.inputs["Scale"].default_value = (1 / size,) * 3
    nt.links.new(co.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], img.inputs["Vector"])
    mul = nt.nodes.new("ShaderNodeMixRGB")
    mul.blend_type, mul.inputs[0].default_value = "MULTIPLY", 1.0
    mul.inputs[2].default_value = (gain, gain, gain, 1)
    nt.links.new(img.outputs["Color"], mul.inputs[1])
    nt.links.new(mul.outputs["Color"], b.inputs["Base Color"])
    bw, bp = nt.nodes.new("ShaderNodeRGBToBW"), nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = bump, 0.004
    nt.links.new(img.outputs["Color"], bw.inputs["Color"])
    nt.links.new(bw.outputs["Val"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Metallic"].default_value = metallic
    if gloss_noise:
        noise, ramp = nt.nodes.new("ShaderNodeTexNoise"), nt.nodes.new("ShaderNodeMapRange")
        noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = gloss_noise[0], 6.0
        nt.links.new(co.outputs["Object"], noise.inputs["Vector"])
        ramp.inputs["From Min"].default_value, ramp.inputs["From Max"].default_value = 0.35, 0.65
        ramp.inputs["To Min"].default_value, ramp.inputs["To Max"].default_value = gloss_noise[1], gloss_noise[2]
        nt.links.new(noise.outputs["Fac"], ramp.inputs["Value"])
        nt.links.new(ramp.outputs["Result"], b.inputs["Roughness"])
    else:
        b.inputs["Roughness"].default_value = roughness
    return m


MUR = textured("mur-blanc", "mur.jpg", 2.2, 0.82, bump=0.35, gain=0.92)
SOL = textured("sol-salle", "sol.jpg", 2.4, 0.2, bump=0.08, gain=0.6, gloss_noise=(1.1, 0.02, 0.16))
TOLE = textured("tole", "tole.jpg", 1.1, 0.42, bump=0.3, gain=1.05)
TOLE_INT = textured("tole-dedans", "tole.jpg", 1.1, 0.5, bump=0.3, gain=0.35)
CARRELAGE = textured("carrelage", "carrelage.jpg", 0.8, 0.14, bump=0.5, gain=0.95)
SOL_VEST = textured("sol-vestiaire", "sol-vestiaire.jpg", 1.2, 0.1, bump=0.4, gain=0.9, gloss_noise=(2.2, 0.03, 0.2))
SOMBRE = plain("sombre", (0.008, 0.008, 0.01, 1), 0.0, 0.6)
ACIER = plain("acier", (0.55, 0.55, 0.57, 1), 1.0, 0.28)
NOIR_MAT = plain("noir-mat", (0.01, 0.01, 0.012, 1), 0.3, 0.5)
PLAQUE = plain("plaque-rose", ROSE, 0.0, 0.28, emission=0.12)
ETIQUETTE = plain("etiquette-rose", ROSE, 0.0, 0.18, emission=0.25)
NEON = plain("neon", ROSE, 0.0, 0.2, emission=float(os.environ.get("NEON", 2.3)))
LUEUR = plain("lueur-rose", ROSE, 0.0, 0.3, emission=14.0)
TUBE_BLANC = plain("tube-blanc", (1, 1, 1, 1), 0.0, 0.3, emission=14.0)


# ---------------------------------------------------------------- les formes
def box(name, size, loc, mat, bevel=0.0, parent=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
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


def cyl(name, radius, depth, loc, rot, mat, parent=None, verts=24):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, vertices=verts, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    if parent:
        o.parent = parent
        o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o


def ball(name, radius, loc, mat, parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=loc, segments=20, ring_count=10)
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


def light(name, kind, loc, target, energy, size, spot=None, color=(1, 1, 1), size_y=None):
    data = bpy.data.lights.new(name, kind)
    data.energy, data.color = energy, color
    if kind == "AREA":
        data.size = size
        if size_y:
            data.shape, data.size_y = "RECTANGLE", size_y
    else:
        data.shadow_soft_size = size
        data.spot_size, data.spot_blend = math.radians(spot), 0.3
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = (V(target) - obj.location).to_track_quat("-Z", "Y").to_euler()
    return obj


def bounds(objs):
    pts = [o.matrix_world @ V(c) for o in objs for c in o.bound_box]
    return (V((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))), V((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts))))


def asset(file, loc, yaw=0.0, height=None, length=None):
    """Un modèle 3D du dossier des éléments, posé au sol à `loc`, tourné de `yaw` degrés, mis à l'échelle sur sa
    hauteur ou sur sa plus grande longueur. Rend sa racine et ses maillages."""
    before = set(scene.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(EL, file))
    new = [o for o in scene.objects if o not in before]
    root = empty("EL_" + file.split(".")[0], (0, 0, 0))
    for o in new:
        if o.parent is None:
            o.parent = root
    bpy.context.view_layer.update()
    meshes = [o for o in new if o.type == "MESH"]
    lo, hi = bounds(meshes)
    k = (height / (hi.z - lo.z)) if height else (length / max(hi.x - lo.x, hi.y - lo.y))
    root.scale = (k,) * 3
    root.rotation_euler = (0, 0, math.radians(yaw))
    bpy.context.view_layer.update()
    lo, hi = bounds(meshes)
    root.location = (loc[0] - (lo.x + hi.x) / 2, loc[1] - (lo.y + hi.y) / 2, loc[2] - lo.z)
    bpy.context.view_layer.update()
    return root, meshes


# ---------------------------------------------------------------- les repères
# Le bouffon est à l'origine et regarde vers -Y ; le banc part de ses pieds vers l'appareil, le pot au bout.
X0, X1, YB, ZC = -2.5, 2.5, 1.9, 3.4          # la salle
POT_Y = -1.42
YW = POT_Y - 1.15                             # le devant des casiers
DEEP = 0.45                                   # la profondeur d'un casier
YIN = YW + DEEP                               # le mur de la salle, côté casiers
LW, LH, LZ, PITCH = 0.40, 1.80, 0.08, 0.43    # une porte : largeur, hauteur, bas ; le pas entre deux portes

# ---------------------------------------------------------------- la salle blanche
box("salle-sol", (X1 - X0, YB - YIN, 0.04), ((X0 + X1) / 2, (YB + YIN) / 2, -0.02), SOL)
box("salle-fond", (X1 - X0, 0.08, ZC), ((X0 + X1) / 2, YB + 0.04, ZC / 2), MUR)
for x in (X0 - 0.04, X1 + 0.04):
    box("salle-cote", (0.08, YB - YIN, ZC), (x, (YB + YIN) / 2, ZC / 2), MUR)
box("salle-plafond", (X1 - X0, YB - YIN, 0.08), ((X0 + X1) / 2, (YB + YIN) / 2, ZC + 0.04), MUR)
# Des tuyaux peints en blanc au plafond, et une plinthe.
for x, r in ((-1.9, 0.045), (-1.72, 0.03), (2.05, 0.04)):
    cyl("tuyau", r, YB - YIN, (x, (YB + YIN) / 2, ZC - 0.12), (math.pi / 2, 0, 0), MUR)
cyl("tuyau-fond", 0.035, X1 - X0, (0, YB - 0.1, ZC - 0.3), (0, math.pi / 2, 0), MUR)
box("plinthe", (X1 - X0, 0.015, 0.09), (0, YB - 0.008, 0.045), MUR)

# Le néon FOOLS : des tubes le long du contour exact des lettres du logo (ses rectangles réunis).
# Il est centré sur le vide entre le râtelier et la cage : centré sur la pièce, son « S » passait derrière un montant.
LOGO_W, LOGO_TOP, TUBE, LOGO_X = 2.5, 3.02, 0.017, -0.5
svg = open(LOGO, encoding="utf-8").read()
vb = [float(v) for v in re.search(r'viewBox="([^"]+)"', svg).group(1).split()]
rects = [tuple(float(v) for v in m) for m in re.findall(r'<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"', svg)]
G = 4  # le pas de la grille du logo
cols, rows = int(vb[2] / G), int(vb[3] / G)
full = [[False] * cols for _ in range(rows)]
for x, y, w, h in rects:
    for j in range(int(y / G), int((y + h) / G)):
        for i in range(int(x / G), int((x + w) / G)):
            full[j][i] = True
cell = lambda i, j: 0 <= i < cols and 0 <= j < rows and full[j][i]
k = LOGO_W / vb[2]
to3d = lambda gx, gy: V((LOGO_X + (gx * G - vb[2] / 2) * k, YB - 0.05, LOGO_TOP - gy * G * k))
# Les arêtes entre une case pleine et une case vide, fusionnées en segments droits.
segs = []
for j in range(rows + 1):          # arêtes horizontales
    start = None
    for i in range(cols + 1):
        on = i < cols and (cell(i, j - 1) != cell(i, j))
        if on and start is None:
            start = i
        if not on and start is not None:
            segs.append((to3d(start, j), to3d(i, j)))
            start = None
for i in range(cols + 1):          # arêtes verticales
    start = None
    for j in range(rows + 1):
        on = j < rows and (cell(i - 1, j) != cell(i, j))
        if on and start is None:
            start = j
        if not on and start is not None:
            segs.append((to3d(i, start), to3d(i, j)))
            start = None
for a, b in segs:
    d = b - a
    cyl("neon-tube", TUBE, d.length, (a + b) / 2, d.to_track_quat("Z", "Y").to_euler(), NEON, verts=12)
    ball("neon-coude", TUBE, a, NEON)
    ball("neon-coude", TUBE, b, NEON)
# Ses attaches noires et son câble, puis deux tubes debout et un filet rose au ras du sol.
for gx in range(0, cols + 1, 14):
    box("neon-attache", (0.02, 0.05, 0.02), (to3d(gx, 0).x, YB - 0.025, LOGO_TOP + 0.02), NOIR_MAT)
cyl("neon-cable", 0.006, 1.2, (LOGO_X + LOGO_W / 2 + 0.25, YB - 0.012, LOGO_TOP - 0.55), (0, 0, 0), NOIR_MAT, verts=8)
box("neon-boitier", (0.14, 0.06, 0.2), (LOGO_X + LOGO_W / 2 + 0.25, YB - 0.03, LOGO_TOP - 1.2), MUR, bevel=0.008)
for x in (-1.95, 1.95):
    cyl("neon-debout", TUBE * 1.3, 1.9, (x, YB - 0.05, 1.3), (0, 0, 0), NEON, verts=12)
    for z in (0.4, 1.3, 2.2):
        box("neon-attache", (0.03, 0.05, 0.02), (x, YB - 0.025, z), NOIR_MAT)
cyl("neon-sol", 0.01, X1 - X0 - 0.2, (0, YB - 0.03, 0.03), (0, math.pi / 2, 0), NEON, verts=8)
# Les tubes éclairent ; trois nappes roses, à leur place, portent cette lumière plus proprement.
light("neon-nappe", "AREA", (LOGO_X, YB - 0.12, LOGO_TOP - 0.3), (LOGO_X * 0.5, -1.0, 0.8), 9, LOGO_W, color=ROSE_L, size_y=0.6)
for x in (-1.95, 1.95):
    light("neon-nappe-debout", "AREA", (x, YB - 0.12, 1.3), (x * 0.4, -1.0, 1.0), 3, 0.12, color=ROSE_L, size_y=1.9)
light("neon-nappe-sol", "AREA", (0, YB - 0.1, 0.06), (0, -1.5, 0.0), 3, X1 - X0 - 0.4, color=ROSE_L, size_y=0.06)

# Le matériel.
banc, banc_m = asset("banc.glb", (0, (POT_Y - 0.12 - 0.42) / 2 - 0.02, 0), yaw=90, length=1.32)
b_lo, b_hi = bounds(banc_m)
# L'assise est bombée et plus étroite que les pieds : on sonde son dessus (un rayon tous les 5 mm autour du pot)
# pour que le pot et les clés reposent vraiment dessus — posés à la hauteur de la boîte englobante, ils flottaient.
bpy.context.view_layer.update()
_dg = bpy.context.evaluated_depsgraph_get()
STEP = 0.005
SURF = {}
for i in range(-56, 57):
    for j in range(-50, 51):
        hit, p, *_ = scene.ray_cast(_dg, V((i * STEP, POT_Y + j * STEP, 1.2)), V((0, 0, -1)))
        SURF[(i, j)] = p.z if hit else 0.0
surf = lambda x, y: SURF.get((round(x / STEP), round((y - POT_Y) / STEP)), 0.0)
pad = [i * STEP for i in range(-56, 57) if SURF[(i, 0)] > b_hi.z - 0.07]
POT_R = 0.05
POT_X = (pad[0] + pad[-1]) / 2 - 0.035        # un peu à gauche du milieu de l'assise : les clés tiennent à sa droite
TOP = max(surf(POT_X + POT_R * 0.8 * math.cos(a), POT_Y + POT_R * 0.8 * math.sin(a)) for a in [k * math.pi / 6 for k in range(12)] ) - 0.001
TOP = max(TOP, surf(POT_X, POT_Y) - 0.002)     # le pot s'enfonce d'un rien dans le rembourrage
print("BANC assise", round(pad[0], 3), round(pad[-1], 3), "pot", round(POT_X, 3), round(TOP, 3))
asset("halteres.glb", (X0 + 0.62, 0.25, 0), yaw=90, length=1.75)
asset("cage.glb", (1.45, 1.0, 0), yaw=0, height=2.3)
for x, y, h, yaw in ((-1.05, -0.75, 0.31, 20), (-0.72, -0.28, 0.26, -35), (-1.32, -0.2, 0.22, 70)):
    asset("kettlebell.glb", (x, y, 0), yaw=yaw, height=h)
lampe, lampe_m = asset("lampe.glb", (0.1, -0.45, 0), yaw=0, length=0.52)
l_lo, l_hi = bounds(lampe_m)
lampe.location.z += ZC - l_hi.z
bpy.context.view_layer.update()
l_lo, l_hi = bounds(lampe_m)

# Le bouffon : le modèle articulé et son animation (il respire, il bouge), répétée pendant tout le film.
before = set(scene.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(EL, "bouffon.glb"))
fou = [o for o in scene.objects if o not in before]
for o in [o for o in fou if o.name.startswith("Icosphere")]:   # un repère laissé par l'outil de squelette
    fou.remove(o)
    bpy.data.objects.remove(o, do_unlink=True)
fou_m = [o for o in fou if o.type == "MESH"]
fou_root = empty("EL_bouffon", (0, 0, 0))
for o in fou:
    if o.parent is None:
        o.parent = fou_root
bpy.context.view_layer.update()
f_lo, f_hi = bounds(fou_m)
fou_root.scale = (1.88 / (f_hi.z - f_lo.z),) * 3
bpy.context.view_layer.update()
f_lo, f_hi = bounds(fou_m)
fou_root.location = (-(f_lo.x + f_hi.x) / 2, 0.02 - (f_lo.y + f_hi.y) / 2, -f_lo.z)
for arm in (o for o in fou if o.type == "ARMATURE"):
    ad = arm.animation_data
    if ad and ad.action:
        act, ad.action = ad.action, None
        strip = ad.nla_tracks.new().strips.new("vie", 1, act)
        strip.repeat = 12
        strip.scale = float(os.environ.get("LENT", 1.25))   # un peu ralentie : posée, pas agitée
print("BOUFFON", [(o.name, o.type) for o in fou][:6], [a.name for a in bpy.data.actions])

# Le pot de la fiche produit, debout au bout du banc ; les clés à l'étiquette rose à côté de lui.
with bpy.data.libraries.load(POT_HD, link=False) as (src, dst):
    dst.objects = [n for n in src.objects if n.startswith("POT_")]
for o in dst.objects:
    scene.collection.objects.link(o)
ptex = os.path.join(os.path.dirname(POT_HD), "textures")
for img in bpy.data.images:
    f = os.path.join(ptex, os.path.basename(img.filepath))
    if img.source == "FILE" and os.path.exists(f) and "elements" not in img.filepath:
        img.filepath = f
        img.reload()
pot_root = next(o for o in dst.objects if o.type == "EMPTY")
pot_m = [o for o in dst.objects if o.type == "MESH"]
pot_root.location = (POT_X, POT_Y, TOP)
pot_root.rotation_euler = (0, 0, math.radians(8))
bpy.context.view_layer.update()
base = V((POT_X, POT_Y, TOP))
for n, loc, e, s in (("pot-cle", (-0.45, -0.55, 0.5), 9, 0.7), ("pot-contre", (0.35, 0.55, 0.4), 5, 0.5), ("pot-debouche", (0.6, -0.45, 0.2), 2.5, 0.9)):
    light(n, "AREA", base + V(loc), base + V((0, 0, 0.07)), e, s)
reg = light("pot-reglette", "AREA", base + V((0.0, -0.5, -0.10)), base + V((0, 0, 0.03)), 3.0, 1.2, size_y=0.15)
# Le trousseau : celui de la scène du tirage (scripts/3d/scene_tirage.py : deux clés à l'ancienne, l'anneau,
# l'étiquette rose, appuyés contre le pot), repris tel quel et remis à la même place par rapport au pot.
before = set(scene.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "public/models/scene-tirage-fools.glb"))
old = [o for o in scene.objects if o not in before]
bpy.context.view_layer.update()
old_pot = [o for o in old if o.type == "MESH" and any(sl.material and sl.material.name.startswith("POT_") for sl in o.material_slots)]
o_lo, o_hi = bounds(old_pot)
delta = V((POT_X - (o_lo.x + o_hi.x) / 2 + 0.03, POT_Y - (o_lo.y + o_hi.y) / 2, TOP - o_lo.z))
cles = [o for o in old if o.name.startswith("CLES_")]
for o in cles:
    world_m = o.matrix_world.copy()
    o.parent = None
    o.matrix_world = world_m
    o.location = o.location + delta
for o in [o for o in old if o not in cles]:
    bpy.data.objects.remove(o, do_unlink=True)
# Dans la scène du tirage il tient debout contre un autre pot ; ici on le penche contre celui-ci (l'anneau touche
# son flanc droit) et on le descend jusqu'à l'assise : debout tout seul, il flottait.
bpy.context.view_layer.update()
cle_pts = lambda: [o.matrix_world @ v.co for o in cles if o.type == "MESH" for v in o.data.vertices]
pts = cle_pts()
piv = V((sum(p.x for p in pts) / len(pts), sum(p.y for p in pts) / len(pts), min(p.z for p in pts)))
lean = Matrix.Translation(piv) @ Matrix.Rotation(-math.radians(float(os.environ.get("PENCHE", 24))), 4, "Y") @ Matrix.Translation(-piv)
for o in cles:
    o.matrix_world = lean @ o.matrix_world
bpy.context.view_layer.update()
p_lo, p_hi = bounds(pot_m)
pot_r = (p_hi.x - p_lo.x) / 2
flank = lambda p: POT_X + math.sqrt(max(0.0, pot_r ** 2 - (p.y - POT_Y) ** 2))
gap = min(p.x - flank(p) for p in cle_pts() if abs(p.y - POT_Y) < pot_r and p.z < p_hi.z)
for o in cles:
    o.matrix_world = Matrix.Translation((0.0008 - gap, 0, 0)) @ o.matrix_world
bpy.context.view_layer.update()
lift = max(surf(p.x, p.y) - p.z for p in cle_pts())
for o in cles:
    o.matrix_world = Matrix.Translation((0, 0, lift + 0.0005)) @ o.matrix_world
bpy.context.view_layer.update()
print("CLES", round(gap, 4), round(lift, 4), [tuple(round(c, 3) for c in v) for v in bounds([o for o in cles if o.type == "MESH"])])

# La lumière de la salle : des nappes blanches au plafond (la pièce est claire), la lampe dure au-dessus du bouffon
# (elle taille ses muscles et pose son ombre sur le mur), deux contre-jours roses sur ses épaules.
for x, y in ((-1.2, -0.9), (1.2, -0.9), (0.0, 0.9)):
    light("plafonnier", "AREA", (x, y, ZC - 0.1), (x, y, 0), float(os.environ.get("PLAFOND", 58)), 1.4)
light("lampe", "SPOT", (0.1, -0.45, l_lo.z + 0.12), (0.03, -0.1, 1.0), float(os.environ.get("LAMPE", 560)), 0.06, spot=84)
light("rose-g", "AREA", (-1.6, 1.3, 1.6), (0, 0, 1.3), 9, 0.7, color=ROSE_L)
light("rose-d", "AREA", (1.6, 1.3, 1.8), (0, 0, 1.3), 9, 0.7, color=ROSE_L)
# Une brume légère dans la salle : c'est elle qui fait le halo des néons et le cône de la lampe.
bpy.ops.mesh.primitive_cube_add(size=1, location=((X0 + X1) / 2, (YB + YIN) / 2, ZC / 2))
fog = bpy.context.object
fog.scale = (X1 - X0 - 0.02, YB - YIN - 0.02, ZC - 0.02)
vm = bpy.data.materials.new("brume")
vm.use_nodes = True
vm.node_tree.nodes.clear()
vo, vs = vm.node_tree.nodes.new("ShaderNodeOutputMaterial"), vm.node_tree.nodes.new("ShaderNodeVolumeScatter")
vs.inputs["Density"].default_value = float(os.environ.get("BRUME", 0.004))
vs.inputs["Anisotropy"].default_value = 0.3
vm.node_tree.links.new(vs.outputs[0], vo.inputs["Volume"])
fog.data.materials.append(vm)

# ---------------------------------------------------------------- le vestiaire
box("vest-sol", (9, 4.4, 0.04), (0, YW - 2.2 + 0.2, -0.02), SOL_VEST)
box("vest-plafond", (9, 4.4, 0.08), (0, YW - 2.0, ZC + 0.04), MUR)
# Le mur carrelé où sont encastrés les casiers, avec le trou du casier du milieu (quatre morceaux autour de lui).
half = LW / 2 + 0.014
ROW = 2.5 * PITCH + 0.03                       # la demi-largeur du bloc de cinq casiers
box("mur-g", (4.5 - half, DEEP, ZC), (-(4.5 + half) / 2, YW + DEEP / 2, ZC / 2), CARRELAGE)
box("mur-d", (4.5 - half, DEEP, ZC), ((4.5 + half) / 2, YW + DEEP / 2, ZC / 2), CARRELAGE)
box("mur-haut", (2 * half, DEEP, ZC - (LZ + LH + 0.014)), (0, YW + DEEP / 2, (ZC + LZ + LH + 0.014) / 2), CARRELAGE)
box("mur-bas", (2 * half, DEEP, LZ - 0.014), (0, YW + DEEP / 2, (LZ - 0.014) / 2), CARRELAGE)
for sx in (-1, 1):
    box("casier-flanc", (0.006, DEEP, LH + 0.02), (sx * (half - 0.004), YW + DEEP / 2, LZ + LH / 2), TOLE_INT)
box("casier-dessus", (2 * half, DEEP, 0.006), (0, YW + DEEP / 2, LZ + LH + 0.01), TOLE_INT)
box("casier-dessous", (2 * half, DEEP, 0.006), (0, YW + DEEP / 2, LZ - 0.01), TOLE_INT)
# Le bâti des casiers : un cadre de tôle en saillie, des montants entre les portes, un socle.
box("bati-haut", (2 * ROW, 0.05, 0.07), (0, YW - 0.025, LZ + LH + 0.05), TOLE, bevel=0.004)
box("bati-bas", (2 * ROW, 0.05, LZ - 0.005), (0, YW - 0.025, (LZ - 0.005) / 2), TOLE, bevel=0.004)
for i in range(-2, 4):
    box("bati-montant", (0.028, 0.045, LH + 0.02), ((i - 0.5) * PITCH, YW - 0.022, LZ + LH / 2), TOLE, bevel=0.003)


def door(i, hinge):
    """Une porte : la tôle et son rebord, les lames de l'aération dans leur ouverture, la plaque rivetée, la serrure,
    les charnières. `hinge` : le repère de sa charnière (la porte du milieu tourne)."""
    x, y = i * PITCH, YW - 0.03
    box("porte", (LW, 0.02, LH), (x, y, LZ + LH / 2), TOLE, bevel=0.004, parent=hinge)
    for sx in (-1, 1):       # le rebord embouti
        box("porte-rebord", (0.012, 0.008, LH - 0.06), (x + sx * (LW / 2 - 0.022), y - 0.012, LZ + LH / 2), TOLE, bevel=0.003, parent=hinge)
    for z in (LZ + 0.03, LZ + LH - 0.03):
        box("porte-rebord", (LW - 0.032, 0.008, 0.012), (x, y - 0.012, z), TOLE, bevel=0.003, parent=hinge)
    # L'aération : une ouverture sombre (rose pour le 001 : la salle luit derrière) et cinq lames inclinées.
    vz = LZ + LH - 0.24
    box("aeration-fond", (0.27, 0.006, 0.15), (x, y - 0.006, vz), LUEUR if i == 0 else SOMBRE, parent=hinge)
    for n in range(5):
        box("aeration-lame", (0.28, 0.016, 0.004), (x, y - 0.016, vz - 0.058 + n * 0.029), TOLE, bevel=0.001, parent=hinge, rot=(math.radians(52), 0, 0))
    box("plaque", (0.105, 0.005, 0.05), (x, y - 0.013, 1.5), PLAQUE if i == 0 else ACIER, bevel=0.002, parent=hinge)
    for sx in (-1, 1):
        ball("rivet", 0.004, (x + sx * 0.044, y - 0.016, 1.5), ACIER, parent=hinge)
    cyl("serrure", 0.024, 0.016, (x + 0.145, y - 0.018, 1.0), (math.pi / 2, 0, 0), ACIER, parent=hinge)
    if i != 0:
        ball("bouton", 0.022, (x + 0.145, y - 0.04, 1.0), ACIER, parent=hinge)
    for z in (LZ + 0.22, LZ + LH - 0.22):
        cyl("charniere", 0.009, 0.09, (x - LW / 2 - 0.004, y - 0.012, z), (0, 0, 0), ACIER, parent=hinge, verts=12)


for i in (-2, -1, 1, 2):
    door(i, None)
hinge = empty("charniere-001", (-LW / 2 - 0.004, YW - 0.03, LZ + LH / 2))
door(0, hinge)
# Avant qu'elle s'ouvre, la lumière de la salle filtre autour de la porte du 001.
for sx in (-1, 1):
    box("filet-rose", (0.004, 0.004, LH), (sx * (LW / 2 + 0.006), YW - 0.018, LZ + LH / 2), LUEUR)
box("filet-rose", (LW, 0.004, 0.004), (0, YW - 0.018, LZ - 0.004), LUEUR)
# … et déborde sur les portes voisines et sur le sol (la tôle ne laisse pas passer la lumière : deux nappes roses,
# au ras de la porte, font ce débord tant qu'elle est fermée — elles s'éteignent quand elle s'ouvre).
halo_a = light("halo-001", "AREA", (0, YW - 0.16, 1.55), (0, YW, 1.3), 5, 0.3, color=ROSE_L, size_y=0.9)
halo_b = light("halo-001-sol", "AREA", (0, YW - 0.1, 0.25), (0, YW - 0.6, 0.0), 6, 0.36, color=ROSE_L, size_y=0.1)
# La clé dans la serrure (elle tourne), son anneau et l'étiquette rose qui pend.
turn = empty("cle-axe", (0.145, YW - 0.05, 1.0), parent=hinge)
cyl("cle-tige", 0.0045, 0.045, (0.145, YW - 0.068, 1.0), (math.pi / 2, 0, 0), ACIER, parent=turn, verts=12)
bpy.ops.mesh.primitive_torus_add(major_radius=0.017, minor_radius=0.0045, location=(0.145, YW - 0.104, 1.0), rotation=(0, math.pi / 2, 0))
head = bpy.context.object
bpy.ops.object.shade_smooth()
head.data.materials.append(ACIER)
head.parent = turn
head.matrix_parent_inverse = turn.matrix_world.inverted()
bpy.ops.mesh.primitive_torus_add(major_radius=0.016, minor_radius=0.0016, location=(0.145, YW - 0.108, 0.978), rotation=(math.pi / 2, 0, 0))
r2 = bpy.context.object
r2.data.materials.append(ACIER)
r2.parent = hinge
r2.matrix_parent_inverse = hinge.matrix_world.inverted()
box("etiquette", (0.036, 0.006, 0.078), (0.145, YW - 0.11, 0.922), ETIQUETTE, bevel=0.003, parent=hinge)
# « 001 » sur la plaque rose.
bpy.ops.object.text_add(location=(0, YW - 0.0465, 1.486), rotation=(math.pi / 2, 0, 0))
txt = bpy.context.object
txt.data.body, txt.data.size, txt.data.align_x = "001", 0.034, "CENTER"
bpy.ops.object.convert(target="MESH")
txt = bpy.context.object
txt.data.materials.append(SOMBRE)
txt.parent = hinge
txt.matrix_parent_inverse = hinge.matrix_world.inverted()
# Le tube fluorescent au-dessus des casiers, dans sa réglette, et sa lumière froide.
box("reglette", (1.3, 0.09, 0.05), (0, YW - 0.35, ZC - 0.4), ACIER, bevel=0.006)
cyl("tube-fluo", 0.016, 1.2, (0, YW - 0.35, ZC - 0.44), (0, math.pi / 2, 0), TUBE_BLANC, verts=12)
light("fluo", "AREA", (0, YW - 0.35, ZC - 0.5), (0, YW - 0.1, 0.9), float(os.environ.get("FLUO", 190)), 1.2, size_y=0.08)
light("vest-debouche", "AREA", (-1.6, YW - 2.4, 1.2), (0, YW, 1.0), 22, 2.4)

# ---------------------------------------------------------------- l'appareil et le mouvement
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
scene.collection.objects.link(cam)
scene.camera = cam
cam.data.clip_start = 0.02
cam.data.dof.use_dof = False

smooth = lambda t: t * t * (3 - 2 * t)
clamp = lambda t: max(0.0, min(1.0, t))
lerp = lambda a, b, t: a + (b - a) * t
vec = lambda a, b, t: V(a).lerp(V(b), t)
if FORMAT == "paysage":
    CAM_A, AIM_A = (0.0, YW - 1.55, 1.12), (0.0, YW, 1.1)
    CAM_B, AIM_B = (0.03, YW - 1.2, 1.08), (0.04, YW, 1.06)
    CAM_C, axis, LENS, SHIFT = (POT_X + 0.05, POT_Y - 0.43, TOP + 0.135), math.radians(10.5), (24, 14.5), (-0.15, 0.0)
else:
    CAM_A, AIM_A = (0.03, YW - 1.35, 1.1), (0.05, YW, 1.08)
    CAM_B, AIM_B = (0.04, YW - 1.1, 1.07), (0.05, YW, 1.05)
    CAM_C, axis, LENS, SHIFT = (POT_X + 0.04, POT_Y - 0.37, TOP + 0.105), math.radians(15), (32, 21), (0.0, -0.125)
AIM_C = tuple(V(CAM_C) + V((0, math.cos(axis), math.sin(axis))))


def pose(f):
    key_turn = smooth(clamp((f - 4) / 20))            # la clé : un quart de tour
    door_open = smooth(clamp((f - 22) / 46))          # la porte : 110° vers l'appareil
    push = smooth(clamp((f - 1) / 60))                # l'appareil s'approche de la porte
    enter = smooth(clamp((f - 58) / 76))              # puis il entre
    loc = vec(vec(CAM_A, CAM_B, push), CAM_C, enter)
    aim = vec(vec(AIM_A, AIM_B, push), AIM_C, enter)
    drift = clamp((f - 134) / 34) * 0.02              # à la fin, il avance encore un peu
    return key_turn, door_open, loc + V((0, drift, 0)), aim + V((0, drift, 0)), lerp(LENS[0], LENS[1], enter), enter


frames = ONLY or range(1, FRAMES + 1)
for f in frames:
    key_turn, door_open, loc, aim, lens, enter = pose(f)
    scene.frame_set(f)                                # l'animation du bouffon
    turn.rotation_euler = (0, math.radians(90) * key_turn, 0)
    hinge.rotation_euler = (0, 0, -math.radians(110) * door_open)
    halo_a.data.energy, halo_b.data.energy = 5 * (1 - door_open), 6 * (1 - door_open)
    cam.location = loc
    cam.rotation_euler = (aim - loc).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = lens
    cam.data.shift_x, cam.data.shift_y = SHIFT[0] * enter, SHIFT[1] * enter
    scene.render.filepath = os.path.join(OUT, f"f{f:04d}.png")
    bpy.ops.render.render(write_still=True)
print("SCENE_OK", len(list(frames)))
