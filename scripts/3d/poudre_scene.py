"""
« Le pot éclate » — le plan 3D de la vidéo longue (2026-12-17 : « une scène hyper motion avec le pot qui s'ouvre et
de la poudre rose qui éclate en slow motion »).

Le décor est la salle du film du casier (scripts/3d/casier_scene.py, validée : le banc, la cage, les haltères, le néon
FOOLS en vrais tubes, la brume) : ce script exécute sa construction telle quelle, puis ajoute ce qui est propre au plan.
  - le pot de la fiche produit, sur le banc ; son couvercle est un objet à part : il saute et tourne en l'air ;
  - la poudre : ~300 000 grains (un nuage de points) et un nuage fin (les mêmes points, plus gros, changés en volume),
    calculés ici image par image — départ en doigts, frein de l'air, pesanteur ;
  - le temps : la détonation à vitesse presque réelle, puis un ralenti extrême pendant que l'appareil, lui, continue
    de tourner autour du pot à sa vitesse ; à la fin le temps repart.
Le bouffon 3D de la salle n'est pas rendu (il a l'ancienne tête) ; les clés non plus.

  Blender --background --python scripts/3d/poudre_scene.py -- <dossier des images> [images : « 1,40,120 »]

`PREVIEW=1` : demi-taille, peu d'échantillons, quatre fois moins de grains. `GRAINS=…` : le nombre de grains.
"""
import math
import os
import sys

import bpy
import mathutils
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
PREVIEW = os.environ.get("PREVIEW") == "1"
os.environ.setdefault("FORMAT", "portrait")
os.environ.setdefault("TAILLE", "1080x1920")
# La salle du casier est claire ; ici elle est sombre : les néons et la poudre font la lumière.
os.environ.setdefault("PLAFOND", "1.2")
os.environ.setdefault("LAMPE", "70")
os.environ.setdefault("EXPO", "-0.6")
os.environ.setdefault("BRUME", "0.0025")
SALLE = os.path.join(HERE, "casier_scene.py")
src = open(SALLE, encoding="utf-8").read().split("# ---------------------------------------------------------------- l'appareil et le mouvement")[0]
G = {"__file__": SALLE, "__name__": "casier_scene"}
exec(compile(src, SALLE, "exec"), G)

scene, V, light = G["scene"], mathutils.Vector, G["light"]
OUT, ONLY = G["OUT"], G["ONLY"]
POT_X, POT_Y, TOP, YIN = G["POT_X"], G["POT_Y"], G["TOP"], G["YIN"]
pot_root, pot_m = G["pot_root"], G["pot_m"]
FRAMES, F0 = 168, 30                                     # F0 : l'image de la détonation
for o in list(G["fou"]) + [G["fou_root"]] + list(G["cles"]):
    o.hide_render = True

# ---------------------------------------------------------------- le pot ouvert
base = V((POT_X, POT_Y, TOP))
bpy.context.view_layer.update()


def mat(name, color, roughness=0.9, emission=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = color
    b.inputs["Roughness"].default_value = roughness
    if emission:
        b.inputs["Emission Color"].default_value = color
        b.inputs["Emission Strength"].default_value = emission
    return m


ROSE_P = (1.0, 0.045, 0.33, 1)
POUDRE = mat("poudre", ROSE_P, 0.95, emission=float(os.environ.get("LUEUR", 0.05)))
DEDANS = mat("pot-dedans", (0.006, 0.006, 0.007, 1), 0.55)
# La poudre dans le pot (une galette bosselée sous le goulot) et la paroi intérieure, noire.
bpy.ops.mesh.primitive_cylinder_add(radius=0.0396, depth=0.004, vertices=96, location=base + V((0, 0, 0.108)))
galette = bpy.context.object
galette.data.materials.append(POUDRE)
bpy.ops.object.shade_smooth()
bpy.ops.mesh.primitive_cylinder_add(radius=0.0398, depth=0.0135, vertices=96, end_fill_type="NOTHING", location=base + V((0, 0, 0.1145)))
paroi = bpy.context.object
paroi.data.materials.append(DEDANS)
# Le couvercle et ses tirets : un seul bloc, autour d'un pivot en son centre.
lid = [o for o in pot_m if o.name.startswith(("POT_couvercle", "POT_tirets"))]
assert lid, [o.name for o in pot_m]
pivot = bpy.data.objects.new("couvercle-pivot", None)
scene.collection.objects.link(pivot)
LID0 = base + V((0, 0, 0.130))
pivot.location = LID0
bpy.context.view_layer.update()
for o in lid:
    world = o.matrix_world.copy()
    o.parent = pivot
    o.matrix_parent_inverse = pivot.matrix_world.inverted()
    o.matrix_world = world
POT_ROT0 = tuple(pot_root.rotation_euler)

# ---------------------------------------------------------------- la poudre
rng = np.random.default_rng(int(os.environ.get("GRAINE", 7)))
N = int(os.environ.get("GRAINS", 70_000 if PREVIEW else 300_000))
NV = 9000 if PREVIEW else 26000                            # les points du nuage fin
g_vec = np.array([0.0, 0.0, -9.81])
mouth = np.array([POT_X, POT_Y, TOP + 0.119])


def tirage(n, part_brume):
    """Les vitesses de départ, les freins et les retards de n grains. Les grains partent en « doigts » : chaque doigt a
    sa direction et sa vitesse, ses grains s'étalent le long (les plus lents restent près du pot, plus freinés)."""
    J = 110
    crown = rng.random(J) < 0.42
    phi = rng.random(J) * 2 * math.pi
    theta = np.where(crown, np.radians(rng.uniform(34, 74, J)), np.abs(rng.normal(0, np.radians(15), J)))
    speed = np.where(crown, rng.uniform(1.4, 3.2, J), rng.uniform(2.0, 4.7, J))
    d = np.stack([np.sin(theta) * np.cos(phi), np.sin(theta) * np.sin(phi), np.cos(theta)], axis=1)
    j = rng.integers(0, J, n)
    u = rng.random(n) ** 0.7
    jitter = rng.normal(0, 1, (n, 3)) * (0.085 * (1.25 - u))[:, None]
    dirs = d[j] + jitter
    dirs /= np.linalg.norm(dirs, axis=1)[:, None]
    v = dirs * (speed[j] * (0.12 + 0.88 * u))[:, None]
    k = rng.uniform(5.0, 8.5, n) + 6.5 * (1 - u)
    # La brume : dans toutes les directions du haut, lente et très freinée — le cœur du nuage.
    b = rng.random(n) < part_brume
    nb = int(b.sum())
    bd = rng.normal(0, 1, (nb, 3))
    bd[:, 2] = np.abs(bd[:, 2]) + 0.35
    bd /= np.linalg.norm(bd, axis=1)[:, None]
    v[b] = bd * rng.uniform(0.35, 2.3, nb)[:, None]
    k[b] = rng.uniform(9, 16, nb)
    delay = rng.uniform(0, 0.010, n) * (1 - 0.8 * u)
    r = np.sqrt(rng.random(n)) * 0.035
    a = rng.random(n) * 2 * math.pi
    p0 = mouth + np.stack([r * np.cos(a), r * np.sin(a), rng.uniform(-0.004, 0.002, n)], axis=1)
    twist = rng.normal(0, 0.22, n)
    return p0, v, k, delay, twist


def positions(state, tau):
    """Où sont les grains au temps `tau` (secondes depuis la détonation) : dv/dt = −k·v + g, résolu exactement."""
    p0, v, k, delay, twist = state
    t = np.clip(tau - delay, 0, None)[:, None]
    kk = k[:, None]
    e = 1 - np.exp(-kk * t)
    p = p0 + v * e / kk + g_vec * (t / kk - e / kk ** 2)
    # un peu de vrille autour de l'axe du pot, qui grandit avec le chemin parcouru
    ang = (twist[:, None] * e)[:, 0]
    dx, dy = p[:, 0] - POT_X, p[:, 1] - POT_Y
    p[:, 0] = POT_X + dx * np.cos(ang) - dy * np.sin(ang)
    p[:, 1] = POT_Y + dx * np.sin(ang) + dy * np.cos(ang)
    # avant le départ : au fond du pot ; ce qui retombe hors du pot se pose sur le banc
    started = (tau - delay) > 0
    p[~started] = p0[~started] - np.array([0, 0, 0.02])
    out = (dx ** 2 + dy ** 2) > 0.046 ** 2
    p[out, 2] = np.maximum(p[out, 2], TOP + 0.001)
    return p, e[:, 0]


grains = tirage(N, 0.22)
nuage = tirage(NV, 0.6)
rad_g = np.clip(rng.lognormal(math.log(0.00042), 0.42, N), 0.00018, 0.0012)
rad_v0 = rng.uniform(0.006, 0.013, NV)


def cloud(name, n):
    me = bpy.data.meshes.new(name)
    me.vertices.add(n)
    me.attributes.new("rad", "FLOAT", "POINT")
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob


def tree(name, build):
    ng = bpy.data.node_groups.new(name, "GeometryNodeTree")
    ng.interface.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    ng.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    n_in, n_out = ng.nodes.new("NodeGroupInput"), ng.nodes.new("NodeGroupOutput")
    rad = ng.nodes.new("GeometryNodeInputNamedAttribute")
    rad.data_type = "FLOAT"
    rad.inputs["Name"].default_value = "rad"
    pts = ng.nodes.new("GeometryNodeMeshToPoints")
    ng.links.new(n_in.outputs[0], pts.inputs["Mesh"])
    ng.links.new(rad.outputs[0], pts.inputs["Radius"])
    last = build(ng, pts, rad)
    ng.links.new(last, n_out.inputs[0])
    return ng


def set_material(ng, geo, material):
    sm = ng.nodes.new("GeometryNodeSetMaterial")
    sm.inputs["Material"].default_value = material
    ng.links.new(geo, sm.inputs["Geometry"])
    return sm.outputs["Geometry"]


ob_g = cloud("poudre-grains", N)
ob_g.modifiers.new("points", "NODES").node_group = tree("grains", lambda ng, pts, rad: set_material(ng, pts.outputs["Points"], POUDRE))
ob_g.data.attributes["rad"].data.foreach_set("value", rad_g)

# Le nuage fin : les points deviennent un volume, éclairé comme une vraie poussière.
vol = bpy.data.materials.new("poudre-nuage")
vol.use_nodes = True
vol.node_tree.nodes.clear()
v_out, v_pv = vol.node_tree.nodes.new("ShaderNodeOutputMaterial"), vol.node_tree.nodes.new("ShaderNodeVolumePrincipled")
v_pv.inputs["Color"].default_value = (1.0, 0.06, 0.36, 1)
v_pv.inputs["Density"].default_value = float(os.environ.get("NUAGE", 30))
v_pv.inputs["Anisotropy"].default_value = 0.35
vol.node_tree.links.new(v_pv.outputs[0], v_out.inputs["Volume"])


def to_volume(ng, pts, rad):
    pv = ng.nodes.new("GeometryNodePointsToVolume")
    for key, value in (("resolution_mode", "VOXEL_SIZE"),):
        try:
            setattr(pv, key, value)
        except Exception:
            pass
    names = [s.name for s in pv.inputs]
    print("POINTS_TO_VOLUME", names)
    if "Resolution Mode" in names:
        try:
            pv.inputs["Resolution Mode"].default_value = "Size"
        except Exception as error:
            print("MODE", error)
    if "Voxel Size" in names:
        pv.inputs["Voxel Size"].default_value = 0.006 if PREVIEW else 0.0035
    pv.inputs["Density"].default_value = 1.0
    ng.links.new(pts.outputs["Points"], pv.inputs["Points"])
    ng.links.new(rad.outputs[0], pv.inputs["Radius"])
    return set_material(ng, pv.outputs[0], vol)


ob_v = cloud("poudre-nuage", NV)
ob_v.modifiers.new("volume", "NODES").node_group = tree("nuage", to_volume)

# ---------------------------------------------------------------- la lumière du plan
# Un contre-jour dur derrière le pot (c'est lui qui allume le nuage et dessine les doigts), une face douce pour
# l'étiquette et le haut du panache.
light("poudre-contre", "SPOT", (POT_X + 0.42, POT_Y + 0.95, TOP + 0.95), (POT_X, POT_Y, TOP + 0.30), float(os.environ.get("CONTRE", 170)), 0.05, spot=46, color=(1.0, 0.86, 0.92))
light("poudre-contre-g", "SPOT", (POT_X - 0.6, POT_Y + 0.7, TOP + 0.55), (POT_X, POT_Y, TOP + 0.25), float(os.environ.get("CONTRE_G", 90)), 0.05, spot=50, color=(1.0, 0.25, 0.55))
light("poudre-face", "AREA", (POT_X - 0.45, POT_Y - 0.55, TOP + 0.62), (POT_X, POT_Y, TOP + 0.28), float(os.environ.get("FACE", 7)), 0.7)

# ---------------------------------------------------------------- le temps, le couvercle, l'appareil
smooth = lambda t: t * t * (3 - 2 * t)
clamp = lambda t: max(0.0, min(1.0, t))
lerp = lambda a, b, t: a + (b - a) * t
vec = lambda a, b, t: V(a).lerp(V(b), t)
HOLD_END = FRAMES - 16                                     # le temps repart sur les seize dernières images


def dt(n):
    """La durée réelle (en secondes) de l'image n après la détonation : presque vraie, puis un ralenti extrême."""
    if n < 3:
        return 1 / 110
    slow = lerp(1 / 110, 1 / 950, smooth(clamp((n - 3) / 11)))
    if F0 + n > HOLD_END:
        return lerp(slow, 1 / 70, smooth(clamp((F0 + n - HOLD_END) / 14)))
    return slow


TAU = {}
acc = 0.0
for f in range(1, FRAMES + 1):
    if f > F0:
        acc += dt(f - F0 - 1)
    TAU[f] = acc
print("TEMPS", {f: round(TAU[f], 4) for f in (F0, F0 + 4, F0 + 14, F0 + 60, HOLD_END, FRAMES)})

LID_V, LID_K = np.array([0.30, -0.22, 2.35]), 1.1
LID_SPIN = (11.0, 4.5, 2.6)                                # radians par seconde, autour de x, y, z

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
scene.collection.objects.link(cam)
scene.camera = cam
cam.data.clip_start = 0.02
cam.data.dof.use_dof = True
cam.data.dof.aperture_fstop = float(os.environ.get("OUVERTURE", 3.2))
CAM_A, AIM_A = (POT_X + 0.03, POT_Y - 0.36, TOP + 0.085), (POT_X, POT_Y, TOP + 0.072)
CAM_A2 = (POT_X + 0.02, POT_Y - 0.30, TOP + 0.08)
CAM_B, AIM_B = (POT_X - 0.17, POT_Y - 0.60, TOP + 0.20), (POT_X, POT_Y, TOP + 0.285)
CAM_C, AIM_C = (POT_X + 0.31, POT_Y - 0.55, TOP + 0.30), (POT_X + 0.01, POT_Y, TOP + 0.31)


def pose(f):
    if f <= F0:
        t = (f - 1) / (F0 - 1)
        return vec(CAM_A, CAM_A2, smooth(t)), V(AIM_A), 38.0
    back = 1 - (1 - clamp((f - F0) / 12)) ** 3               # le recul, sec, au moment où ça part
    orbit = smooth(clamp((f - F0 - 6) / (FRAMES - F0 - 6)))  # puis le tour, pendant le ralenti
    loc = vec(vec(CAM_A2, CAM_B, back), CAM_C, orbit)
    aim = vec(vec(AIM_A, AIM_B, back), AIM_C, orbit)
    return loc, aim, lerp(38.0, 25.0, back)


def rattle(f):
    """Avant de sauter, le pot tremble de plus en plus."""
    a = clamp((f - (F0 - 14)) / 14) ** 2 if f <= F0 else 0.0
    return a * math.radians(1.6) * math.sin(f * 2.9), a * math.radians(1.3) * math.sin(f * 3.7 + 1.0)


frames = ONLY or range(1, FRAMES + 1)
for f in frames:
    scene.frame_set(f)
    tau = TAU[f]
    rx, ry = rattle(f)
    pot_root.rotation_euler = (POT_ROT0[0] + rx, POT_ROT0[1] + ry, POT_ROT0[2])
    if f <= F0:
        pivot.location, pivot.rotation_euler = LID0, (rx, ry, 0)
    else:
        e = 1 - math.exp(-LID_K * tau)
        p = np.array(LID0) + LID_V * e / LID_K + g_vec * (tau / LID_K - e / LID_K ** 2)
        pivot.location = tuple(p)
        pivot.rotation_euler = tuple(w * tau for w in LID_SPIN)
    pg, _ = positions(grains, tau)
    ob_g.data.vertices.foreach_set("co", pg.astype(np.float32).ravel())
    ob_g.data.update()
    pv, ev = positions(nuage, tau)
    ob_v.data.vertices.foreach_set("co", pv.astype(np.float32).ravel())
    ob_v.data.attributes["rad"].data.foreach_set("value", (rad_v0 * (0.3 + 0.7 * ev)).astype(np.float32))
    ob_v.data.update()
    ob_g.hide_render = ob_v.hide_render = f <= F0
    loc, aim, lens = pose(f)
    cam.location = loc
    cam.rotation_euler = (aim - loc).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = lens
    cam.data.dof.focus_distance = (V((POT_X, POT_Y, TOP + 0.08)) - loc).length
    scene.render.filepath = os.path.join(OUT, f"f{f:04d}.png")
    bpy.ops.render.render(write_still=True)
print("POUDRE_OK", len(list(frames)))
