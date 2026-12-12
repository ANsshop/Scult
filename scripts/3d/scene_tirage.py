"""
La scène 3D du tirage au sort « 1 an de salle » (demandée le 2026-12-04 : « pour la section du tirage au sort
j'aimerais que l'image soit une scène 3D »). Une vraie scène, qu'on fait tourner sur l'accueil
(src/components/site/TirageScene.tsx) : le bouffon debout, un banc de musculation devant lui, et sur le banc, au
premier plan, le pot du site et le trousseau de clés de la salle, étiquette rose. Lecture : un pot = une chance de
gagner les clés.

  Blender --background --python scripts/3d/scene_tirage.py -- <bouffon.glb> <pot.glb> <dossier des cartes métal> <sortie.glb>

Tout est en mètres, le bouffon regarde vers -Y dans Blender (+Z dans la visionneuse). Le bouffon est une statue :
il ne tient rien, le pot et les clés sont posés devant lui. Le banc et les clés sont modélisés ici, à la main.
Le fichier est allégé pour le web : textures du bouffon en 1 024 px, en gris (le rose reste la seule couleur).
"""
import math
import os
import sys

import bpy
import mathutils
import numpy as np

argv = sys.argv[sys.argv.index("--") + 1:]
BOUFFON, POT, METAL, OUT = (os.path.abspath(a) for a in argv[:4])
POT_H = 0.15
ROSE = (1.0, 0.027, 0.292, 1)  # #ff2e93 en linéaire
TEX = int(os.environ.get("TEX", 1024))

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def bounds(objs):
    pts = [o.matrix_world @ v.co for o in objs for v in o.data.vertices]
    lo = mathutils.Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = mathutils.Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return lo, hi


# --- Le bouffon : les pieds au sol, au centre.
bpy.ops.import_scene.gltf(filepath=BOUFFON)
body = [o for o in scene.objects if o.type == "MESH"]
lo, hi = bounds(body)
for o in scene.objects:
    if o.parent is None:
        o.location -= mathutils.Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
bpy.context.view_layer.update()
lo, hi = bounds(body)
H = hi.z
print("BOUFFON", [round(v, 3) for v in lo], [round(v, 3) for v in hi])
# Ses textures : plus petites, et la couleur en gris contrasté.
for img in list(bpy.data.images):
    if img.size[0] == 0:
        continue
    if img.size[0] > TEX:
        img.scale(TEX, TEX)
for mat in bpy.data.materials:
    if not mat.use_nodes:
        continue
    bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    link = bsdf.inputs["Base Color"].links[0] if bsdf and bsdf.inputs["Base Color"].links else None
    img = link.from_node.image if link and link.from_node.type == "TEX_IMAGE" else None
    if img:
        px = np.empty(img.size[0] * img.size[1] * 4, dtype=np.float32)
        img.pixels.foreach_get(px)
        px = px.reshape(-1, 4)
        lum = px[:, 0] * 0.299 + px[:, 1] * 0.587 + px[:, 2] * 0.114
        lum = np.clip((lum - 0.5) * 1.12 + 0.5, 0, 1)
        px[:, 0] = px[:, 1] = px[:, 2] = lum
        img.pixels.foreach_set(px.ravel())
        img.pack()

# --- Les matières faites ici.
def material(name, color, metallic, roughness, emission=0.0):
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


CUIR = material("BANC_cuir", (0.006, 0.006, 0.007, 1), 0.0, 0.72)
ACIER = material("BANC_acier", (0.05, 0.05, 0.055, 1), 1.0, 0.42)
FER = material("CLES_fer", (0.46, 0.45, 0.44, 1), 1.0, 0.4)
ROSE_M = material("CLES_etiquette", ROSE, 0.0, 0.25, emission=0.12)


def box(name, size, loc, mat, bevel=0.0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = o.modifiers.new("bord", "BEVEL")
        mod.width, mod.segments = bevel, 4
        bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.ops.object.shade_smooth()
        try:
            o.data.use_auto_smooth = True
        except Exception:
            pass
    o.data.materials.append(mat)
    return o


# --- Le banc, dans l'axe, devant lui : le bout près de l'appareil porte le pot.
Y0, Y1 = lo.y - 0.10, lo.y - 0.98          # du bouffon vers l'appareil
TOP = 0.47
yc, length = (Y0 + Y1) / 2, abs(Y1 - Y0)
box("BANC_assise", (0.30, length, 0.075), (0, yc, TOP - 0.0375), CUIR, bevel=0.022)
box("BANC_poutre", (0.06, length - 0.12, 0.05), (0, yc, TOP - 0.10), ACIER, bevel=0.006)
for y in (Y0 - 0.10, Y1 + 0.10):
    box("BANC_pied", (0.05, 0.05, TOP - 0.12), (0, y, (TOP - 0.12) / 2), ACIER, bevel=0.006)
    box("BANC_semelle", (0.42, 0.05, 0.04), (0, y, 0.02), ACIER, bevel=0.006)

# --- Le pot, debout au bout du banc, l'étiquette vers l'appareil.
before = set(scene.objects)
bpy.ops.import_scene.gltf(filepath=POT)
pot_objs = [o for o in scene.objects if o not in before]
pot_meshes = [o for o in pot_objs if o.type == "MESH"]
p_lo, p_hi = bounds(pot_meshes)
root = bpy.data.objects.new("POT", None)
scene.collection.objects.link(root)
for o in pot_objs:
    if o.parent is None:
        o.parent = root
k = POT_H / (p_hi.z - p_lo.z)
radius = (p_hi.x - p_lo.x) / 2 * k
root.scale = (k,) * 3
POT_Y = Y1 + 0.17
root.location = (-0.035, POT_Y, TOP - p_lo.z * k)
root.rotation_euler = (0, 0, math.radians(8))
# Le rose métallisé de l'étiquette : la même carte que la visionneuse du pot (vert = rugosité, bleu = métal),
# cette fois rangée dans le fichier. Et un peu de lumière propre, pour que l'étiquette reste lisible dans le noir.
for mat in {s.material for o in pot_meshes for s in o.material_slots if s.material}:
    carte = {"POT_etiquette": "pre-workout-fools-3d-metal-etiquette.jpg", "POT_dessus": "pre-workout-fools-3d-metal-dessus.jpg"}.get(mat.name)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    base = bsdf.inputs["Base Color"].links[0].from_node if bsdf.inputs["Base Color"].links else None
    if base and base.type == "TEX_IMAGE":
        nt.links.new(base.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = 0.3
    if carte and os.path.exists(os.path.join(METAL, carte)):
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(os.path.join(METAL, carte))
        tex.image.colorspace_settings.name = "Non-Color"
        sep = nt.nodes.new("ShaderNodeSeparateColor")
        nt.links.new(tex.outputs["Color"], sep.inputs["Color"])
        nt.links.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
        nt.links.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])
        if base and base.inputs["Vector"].links:
            nt.links.new(base.inputs["Vector"].links[0].from_socket, tex.inputs["Vector"])
    else:
        bsdf.inputs["Roughness"].default_value = 0.42

# --- Les clés de la salle : un trousseau debout, appuyé contre le flanc du pot. Tout est tourné vers l'appareil
# (posé à plat sur le banc, on ne verrait que des traits depuis une vue basse) : deux clés à l'ancienne, l'étiquette
# rose, et l'anneau qui passe dans les trois.
def smooth(o, mat):
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    return o


def torus(name, major, minor, loc, rot, mat):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=40, minor_segments=10, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    return smooth(o, mat)


def join(name, parts):
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = name
    # Le point d'appui de l'objet : son pied (l'origine du monde, autour de laquelle il vient d'être construit).
    scene.cursor.location = (0, 0, 0)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    return o


def lean(o, base, angle, yaw=0.0):
    """Pose l'objet (construit debout, le pied à l'origine) sur le banc en `base`, penché de `angle` vers le pot (-X)."""
    o.rotation_euler = (0, -angle, yaw)
    o.location = base


def key(name, shaft):
    """Une clé à l'ancienne, debout, à plat face à l'appareil : les dents en bas, l'anneau de tête en haut."""
    bpy.ops.mesh.primitive_cylinder_add(radius=0.0031, depth=shaft, vertices=14, location=(0, 0, shaft / 2))
    parts = [smooth(bpy.context.object, FER)]
    parts.append(torus(name + "_tete", 0.0115, 0.0031, (0, 0, shaft + 0.0115), (math.pi / 2, 0, 0), FER))
    for z, w in ((0.006, 0.012), (0.017, 0.008)):
        parts.append(box(name + "_dent", (w, 0.0032, 0.007), (w / 2 + 0.002, 0, z), FER))
    return join(name, parts)


px, py = root.location.x, POT_Y
cle_a, cle_b = key("CLES_a", 0.052), key("CLES_b", 0.046)
tag = box("CLES_etiquette", (0.028, 0.004, 0.058), (0, 0, 0.029), ROSE_M, bevel=0.0018)
oeil = torus("CLES_oeillet", 0.0034, 0.0011, (0, -0.0024, 0.050), (math.pi / 2, 0, 0), FER)
tag = join("CLES_etiquette", [tag, oeil])
# Un peu plus grand que nature (des clés de salle à l'ancienne), pour qu'on les lise de loin. L'étiquette devant.
K = 1.3
# `gap` : l'étiquette est décalée du pot, pour ne pas cacher « 400 g » ; elle s'appuie sur les clés.
for obj, a, length, dy, gap in ((cle_b, 34, 0.069, -0.004, 0.004), (cle_a, 24, 0.075, -0.014, 0.006), (tag, 10, 0.058, -0.026, 0.024)):
    a = math.radians(a)
    wall = math.sqrt(max(1e-6, radius ** 2 - dy ** 2))
    obj.scale = (K,) * 3
    lean(obj, (px + wall + K * length * math.sin(a) + gap, py + dy, TOP), a)
# L'anneau : presque de profil vu de face (il traverse les têtes de clés), il se révèle quand on tourne la scène.
torus("CLES_anneau", 0.019 * K, 0.0016 * K, (px + radius + 0.02, py - 0.014, TOP + 0.067 * K), (0, math.radians(78), math.radians(14)), FER)

# --- Sortie : un seul fichier, textures en JPEG.
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_image_format="JPEG", export_jpeg_quality=int(os.environ.get("JPEG", 84)), export_yup=True, export_apply=True)
print("SCENE_OK", OUT, os.path.getsize(OUT))
