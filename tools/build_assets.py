"""Gera todos os modelos 3D do jogo.

Uso:  blender --background --factory-startup --python tools/build_assets.py [-- --preview pasta]
Saida: assets/models.js (GLB em base64, para o jogo abrir direto do disco) e assets/models.blend
"""
import base64
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Vector, noise

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets")
os.makedirs(OUT, exist_ok=True)

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)

MATS = {}


def mat(name, rgb=(0.8, 0.8, 0.8), rough=0.6, metal=0.0):
    if name not in MATS:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        m.diffuse_color = (*rgb, 1)
        b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        b.inputs["Base Color"].default_value = (*rgb, 1)
        b.inputs["Roughness"].default_value = rough
        b.inputs["Metallic"].default_value = metal
        MATS[name] = m
    return MATS[name]


PAINT = mat("Paint", (0.02, 0.12, 0.55), 0.3)
ACCENT = mat("Accent", (0.95, 0.75, 0.05), 0.35)
GLASS = mat("Glass", (0.02, 0.025, 0.03), 0.08)
BLACK = mat("Black", (0.018, 0.018, 0.02), 0.65)
RIM = mat("Rim", (0.85, 0.85, 0.82), 0.35, 0.3)
TIRE = mat("Tire", (0.02, 0.019, 0.018), 0.9)
LF = mat("LightF", (1, 0.97, 0.85), 0.2)
LR = mat("LightR", (0.8, 0.02, 0.02), 0.3)
DECAL = mat("Decal", (1, 1, 1), 0.4)
AMBER = mat("Amber", (0.9, 0.32, 0.02), 0.3)
TOW = mat("Tow", (0.8, 0.04, 0.02), 0.5)
DISC = mat("Disc", (0.35, 0.35, 0.37), 0.4, 0.8)


class Builder:
    """Acumula geometria com material, UV, normal e cor por vertice."""

    def __init__(self):
        self.v, self.f, self.m, self.uv = [], [], [], []
        self.n, self.c = [], []
        self.mats = []

    def mi(self, m):
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def poly(self, pts, m, uvs=None, normals=None, color=(1, 1, 1)):
        b = len(self.v)
        self.v += [tuple(p) for p in pts]
        self.f.append(tuple(range(b, b + len(pts))))
        self.m.append(self.mi(m))
        self.uv.append(uvs or [(0, 0)] * len(pts))
        self.n += [tuple(x) for x in normals] if normals else [None] * len(pts)
        self.c += [color] * len(pts) if not isinstance(color, list) else color

    def box(self, c, s, m, rot=None, taper=1.0):
        R = rot or Matrix.Identity(3)
        p = []
        for z in (-1, 1):
            k = taper if z > 0 else 1.0
            for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                p.append(Vector(c) + R @ Vector((x * s[0] / 2 * k, y * s[1] / 2 * k, z * s[2] / 2)))
        for q in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
            self.poly([p[i] for i in q], m)

    def tube(self, a, b, r0, r1, seg, m, uvs=None, caps=False, color=(1, 1, 1), smooth=True):
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        u = d.orthogonal().normalized()
        w = d.cross(u)
        ring = [(math.cos(2 * math.pi * i / seg), math.sin(2 * math.pi * i / seg)) for i in range(seg + 1)]
        for i in range(seg):
            n0 = u * ring[i][0] + w * ring[i][1]
            n1 = u * ring[i + 1][0] + w * ring[i + 1][1]
            uvq = None
            if uvs:
                (u0, v0, u1, v1) = uvs
                f0, f1 = u0 + (u1 - u0) * i / seg, u0 + (u1 - u0) * (i + 1) / seg
                uvq = [(f0, v0), (f1, v0), (f1, v1), (f0, v1)]
            self.poly([a + n0 * r0, a + n1 * r0, b + n1 * r1, b + n0 * r1], m, uvq,
                      [n0, n1, n1, n0] if smooth else None, color)
        if caps:
            self.poly([a + (u * c + w * s) * r0 for c, s in reversed(ring[:-1])], m, color=color)
            self.poly([b + (u * c + w * s) * r1 for c, s in ring[:-1]], m, color=color)

    def lathe(self, prof, seg, m, axis="X", origin=(0, 0, 0)):
        """prof: lista (raio, eixo). m: material ou funcao(faixa, segmento)."""
        def P(r, h, i):
            t = 2 * math.pi * i / seg
            c, s = r * math.cos(t), r * math.sin(t)
            return Vector(origin) + (Vector((h, c, s)) if axis == "X" else Vector((c, s, h)))
        for k in range(len(prof) - 1):
            (r0, h0), (r1, h1) = prof[k], prof[k + 1]
            for i in range(seg):
                mm = m(k, i) if callable(m) else m
                q = [P(r0, h0, i), P(r0, h0, i + 1), P(r1, h1, i + 1), P(r1, h1, i)]
                if r0 < 1e-6:
                    q = [q[0], q[2], q[3]]
                elif r1 < 1e-6:
                    q = q[:3]
                self.poly(q, mm)

    def make(self, name, merge=0.0, sharp=None):
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.v, [], self.f)
        for m in self.mats:
            me.materials.append(m)
        me.polygons.foreach_set("material_index", self.m)
        ul = me.uv_layers.new(name="UVMap")
        flat = [c for face in self.uv for uv in face for c in uv]
        ul.data.foreach_set("uv", flat)
        if any(c != (1, 1, 1) for c in self.c):
            ca = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
            ca.data.foreach_set("color", [x for c in self.c for x in (*c, 1)])
            me.color_attributes.active_color = ca
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        if any(n is not None for n in self.n):
            me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
            me.update()
            me.normals_split_custom_set_from_vertices([n if n else (0, 0, 0) for n in self.n])
        if merge:
            finish(ob, merge, sharp)
        return ob


def finish(ob, merge=0.0005, sharp=35, recalc=True):
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=merge)
    if recalc:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    if sharp:
        ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))
        ob.data.set_sharp_from_angle(angle=math.radians(sharp))


def apply_mods(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear()
    ob.data = me


# --------------------------------------------------------------------------- carro
# Frente do carro = -Y no Blender, que vira +Z no jogo. A carroceria fica em carro.py
exec(compile(open(os.path.join(ROOT, "tools", "carro.py"), encoding="utf-8").read(), "carro.py", "exec"))


def build_wheel():
    b = Builder()
    w, r = 0.115, WR
    b.lathe([(0.222, -w + .012), (.236, -w), (.275, -w - .006), (r - .022, -w + .008), (r - .004, -w + .030), (r, -w + .055), (r, w - .055), (r - .004, w - .030), (r - .022, w - .008), (.275, w + .006), (.236, w), (.222, w - .012)], 48, TIRE)
    b.lathe([(.228, w - .012), (.232, w - .002), (.222, w + .002), (.208, w - .010), (.200, w - .035), (.192, -w + .03), (.225, -w + .010)], 48, RIM)
    b.lathe([(0.0, -0.02), (0.158, -0.02), (0.158, 0.006), (.085, .006), (.08, .02), (0.0, 0.02)], 32, DISC)
    b.lathe([(0, w - .030), (.026, w - .030), (.032, w - .042), (.060, w - .046), (.068, w - .070), (0, w - .075)], 24, RIM)
    for i in range(7):  # raios duplos, conicos
        for q in (-1, 1):
            R = Matrix.Rotation(2 * math.pi * i / 7 + q * .13, 3, "X")
            R2 = Matrix.Rotation(2 * math.pi * i / 7 + q * .045, 3, "X")
            a, c = R2 @ Vector((w - .060, 0, .050)), R @ Vector((w - .030, 0, .207))
            d = (c - a).normalized()
            sd = d.cross(Vector((1, 0, 0))).normalized()
            fx = Vector((1, 0, 0))
            pa = [a - sd * .012 - fx * .018, a + sd * .012 - fx * .018, a + sd * .008 + fx * .010, a - sd * .008 + fx * .010]
            pc = [c - sd * .013 - fx * .022, c + sd * .013 - fx * .022, c + sd * .008 + fx * .008, c - sd * .008 + fx * .008]
            for k in range(4):
                j = (k + 1) % 4
                b.poly([pa[k], pa[j], pc[j], pc[k]], RIM)
        t = 2 * math.pi * (i + .5) / 7
        b.tube((w - .062, .040 * math.cos(t), .040 * math.sin(t)), (w - .034, .040 * math.cos(t), .040 * math.sin(t)), .006, .005, 6, DISC, caps=True)
    b.box((-.005, .115, .085), (.055, .055, .13), TOW, Matrix.Rotation(-.93, 3, "X"))  # pinca de freio
    for i in range(36):  # cravos em V
        R = Matrix.Rotation(2 * math.pi * i / 36, 3, "X")
        for q in (-1, 1):
            b.box(R @ Vector((q * .055, q * .006, r + .002)), (.088, .034, .018), TIRE, R @ Matrix.Rotation(q * .35, 3, "Z"))
    return b.make("wheel", 0.0004, 32)


# --------------------------------------------------------------------------- flora
# Atlas (feito no jogo): folhas (0-.5,.5-1), pinheiro (.5-1,.5-1), samambaia (0-.5,0-.5), casca (.5-1,0-.5)
FLORA = mat("Flora", (0.2, 0.4, 0.1), 0.9)
E = 0.008
LEAF = (E, 0.5 + E, 0.5 - E, 1 - E)
PINE = (0.5 + E, 0.5 + E, 1 - E, 1 - E)
FERN = (E, E, 0.5 - E, 0.5 - E)
BARK = (0.52, 0.02, 0.98, 0.48)


def card(b, c, ux, uy, uvr, nf, col):
    pts = [c - ux - uy, c + ux - uy, c + ux + uy, c - ux + uy]
    u0, v0, u1, v1 = uvr
    b.poly(pts, FLORA, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], [nf(p) for p in pts], [col(p) for p in pts])


def rnd_dir(rng):
    while True:
        v = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1)))
        if 0.05 < v.length < 1:
            return v.normalized()


def spray(b, p, d, L, w, droop, rng, nf, col, parts=2):
    """ramo com folhas: nasce em p, cresce na direcao d e cai na ponta. A base do desenho fica no galho"""
    side = d.cross(rnd_dir(rng))
    side = (side if side.length > .05 else d.orthogonal()).normalized()
    u0, v0, u1, v1 = LEAF
    if rng.random() < .5:
        u0, u1 = u1, u0
    rows = [(p, .0)]
    q, e = p, d.copy()
    for k in range(parts):
        e = (e + Vector((0, 0, -droop / parts * (k + .6)))).normalized()
        q = q + e * L / parts
        rows.append((q, (k + 1) / parts))
    for (a, ta), (c, tc) in zip(rows, rows[1:]):
        P = [a - side * w, a + side * w, c + side * w, c - side * w]
        va, vc = mix(v0, v1, ta), mix(v0, v1, tc)
        b.poly(P, FLORA, [(u0, va), (u1, va), (u1, vc), (u0, vc)], [nf(x) for x in P], [col(x) for x in P])


def broadleaf(name, seed, height, spread, base, limbs, size, per, lod=False):
    """arvore ramificada: tronco torto, galhos, ramos e, na ponta de cada um, ramos com folhas e vaos entre eles"""
    rng = random.Random(seed)
    b = Builder()
    tips = []
    gold = 2.39996

    def branch(p, d, L, r, level, seg):
        n = 4 if level == 0 else 3 if level == 1 else 2
        pts = [(p, r)]
        for k in range(n):
            bend = .16 if level == 0 else .34
            d = (d + rnd_dir(rng) * bend + Vector((0, 0, .10 if level else .05))).normalized()
            p = p + d * (L / n)
            pts.append((p, r * (1 - .62 * (k + 1) / n)))
        for (p0, r0), (p1, r1) in zip(pts, pts[1:]):
            if not lod or level < 2:
                sh = (.85, .72, .6)[min(level, 2)]
                b.tube(p0, p1, r0, r1, seg, FLORA, BARK, color=(sh,) * 3)
        return pts, d

    trunk, top = branch(Vector((0, 0, -.5)), Vector((rng.uniform(-.08, .08), rng.uniform(-.08, .08), 1)).normalized(), height * .74, .27 * height / 10, 0, 6 if lod else 10)
    b.tube((0, 0, -.6), (0, 0, .7), .46 * height / 10, .26 * height / 10, 6 if lod else 10, FLORA, BARK, color=(.75,) * 3)
    def on(t):
        f = t * (len(trunk) - 1)
        i = min(int(f), len(trunk) - 2)
        return trunk[i][0].lerp(trunk[i + 1][0], f - i)
    phase = rng.uniform(0, 6.28)
    for i in range(limbs):
        t = base + (1 - base) * (i + .5) / limbs
        k0 = (t - base) / (1 - base)
        a = phase + i * gold + rng.uniform(-.3, .3)
        up = .10 + 1.15 * k0 + rng.uniform(-.15, .22)
        d = Vector((math.cos(a), math.sin(a), up)).normalized()
        L = spread * math.sin(math.pi * min(1, .30 + .62 * k0)) ** .7 * rng.uniform(.78, 1.16)
        pts, dd = branch(on(t), d, L, .095 * height / 10, 1, 4 if lod else 6)
        for k in range(1, len(pts)):
            q = pts[k][0]
            for j in range(2 if k < len(pts) - 1 else 3):
                sd = (dd + rnd_dir(rng) * 1.15 + Vector((0, 0, .12))).normalized()
                tw, td = branch(q, sd, L * rng.uniform(.26, .44), .030, 2, 4)
                tips.append((tw[1][0], td, .85))
                tips.append((tw[-1][0], td, 1.0))
    tips.append((trunk[-1][0], top, 1))
    zs = [p.z for p, _, _ in tips]
    zlo, zhi = min(zs), max(zs)
    mid = sum((p for p, _, _ in tips), Vector()) / len(tips)
    R = max((p - mid).length for p, _, _ in tips)
    if lod:
        tips = tips[::2]
    for c, d, w in tips:
        for i in range(per):
            out = (c - mid).normalized()
            g = (d * .55 + out * .45 + rnd_dir(rng) * .85 + Vector((0, 0, .12))).normalized()
            L = size * w * rng.uniform(.75, 1.25)
            tone = rng.uniform(.84, 1.12)
            lean = rnd_dir(rng) * .38   # cada ramo pega a luz de um jeito

            def col(p, tone=tone):
                k = .70 + .30 * max(0, min(1, (p.z - zlo) / (zhi - zlo)))
                k *= .50 + .50 * smooth(.25, .95, (p - mid).length / R)
                return (k * tone,) * 3

            def nf(p, c=c, lean=lean):
                return ((p - c) * .45 / size + (p - mid) / R * .85 + Vector((0, 0, .40)) + lean).normalized()
            spray(b, c - g * L * .12, g, L, L * .46, rng.uniform(.25, .75), rng, nf, col, 1 if lod else 2)
    return b.make(name)


def pine(name, seed, layers, per, height, lod=False):
    rng = random.Random(seed)
    b = Builder()
    b.tube((0, 0, -0.6), (0, 0, height * 0.88), 0.27, 0.05, 5 if lod else 7, FLORA, BARK, color=(.6, .6, .6))
    for i in range(layers):
        t = i / (layers - 1)
        z = height * (0.17 + 0.77 * t)
        L = height * (0.255 * (1 - t) ** 0.85 + 0.035) * rng.uniform(0.78, 1.16)
        k = max(4, round(per * (1 - 0.45 * t)))
        for j in range(k):
            a = 2 * math.pi * (j + rng.uniform(-.2, .2)) / k + i * 0.7
            droop = -0.42 + 0.45 * t + rng.uniform(-.20, .20)
            out = Vector((math.cos(a), math.sin(a), droop)).normalized()
            side = Vector((-math.sin(a), math.cos(a), 0))
            side = (Matrix.Rotation(rng.uniform(-.75, .75), 3, out) @ side)
            w = L * (0.92 if not lod else 1.25)
            c = Vector((0, 0, z)) + out * L * 0.5

            def nf(p, z=z): return (Vector((p.x, p.y, 0)).normalized() * 0.75 + Vector((0, 0, 0.75))).normalized() if p.x or p.y else Vector((0, 0, 1))

            def col(p):
                q = (0.55 + 0.45 * min(1, math.hypot(p.x, p.y) / (L + 1e-6))) * (0.72 + 0.28 * t)
                return (q, q, q)
            card(b, c, side * w * 0.5, out * L * 0.5 * rng.uniform(.72, 1.15), PINE, nf, col)
    for s in (Vector((0.24, 0, 0)), Vector((0, 0.24, 0))):
        card(b, Vector((0, 0, height * 0.96)), s, Vector((0, 0, height * 0.07)), PINE, lambda p: Vector((p.x, p.y, 0.6)).normalized(), lambda p: (1, 1, 1))
    return b.make(name)


def fern(name, seed, n, L):
    rng = random.Random(seed)
    b = Builder()
    for i in range(n):
        a = 2 * math.pi * (i + rng.uniform(-.3, .3)) / n
        el = rng.uniform(0.35, 0.95)
        h = Vector((math.cos(a), math.sin(a), 0))
        side = Vector((-math.sin(a), math.cos(a), 0)) * L * 0.27
        p0 = Vector((0, 0, -0.05))
        p1 = p0 + (h * math.cos(el) + Vector((0, 0, math.sin(el)))) * L * 0.55
        p2 = p1 + (h * math.cos(el - 0.75) + Vector((0, 0, math.sin(el - 0.75)))) * L * 0.5
        u0, v0, u1, v1 = FERN
        vm = (v0 + v1) / 2
        N = [(h * 0.3 + Vector((0, 0, 1))).normalized()] * 4
        b.poly([p0 - side, p0 + side, p1 + side, p1 - side], FLORA, [(u0, v0), (u1, v0), (u1, vm), (u0, vm)], N, [(.4,) * 3, (.4,) * 3, (.8,) * 3, (.8,) * 3])
        b.poly([p1 - side, p1 + side, p2 + side, p2 - side], FLORA, [(u0, vm), (u1, vm), (u1, v1), (u0, v1)], N, [(.8,) * 3, (.8,) * 3, (1,) * 3, (.999,) * 3])
    return b.make(name)


def bush(name, seed):
    """moita: varas que saem do chao, com ramos folhados para fora e para cima"""
    rng = random.Random(seed)
    b = Builder()
    o = Vector((0, 0, .15))
    for i in range(46):
        a = i * 2.39996 + rng.uniform(-.3, .3)
        el = rng.uniform(.15, 1.45)
        d = Vector((math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el)))
        p = o + d * rng.uniform(.05, .72)
        p.z = max(p.z, .02)
        L = rng.uniform(.48, .80)
        tone, lean = rng.uniform(.80, 1.12), rnd_dir(rng) * .35
        spray(b, p, d, L, L * .44, rng.uniform(.3, .9), rng, lambda q, lean=lean: ((q - o).normalized() + Vector((0, 0, .5)) + lean).normalized(),
              lambda q, tone=tone: (tone * max(.42, min(1, .45 + .42 * (q - o).length + .15 * q.z)),) * 3)
    return b.make(name)


# --------------------------------------------------------------------------- cenario
def rock(name, seed):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1)
    o = bpy.context.active_object
    o.name = name
    off = Vector((seed * 7.3, seed * 3.1, seed))
    for v in o.data.vertices:
        p = v.co.copy()
        k = 1 + 0.55 * noise.noise(p * 0.9 + off) + 0.16 * noise.noise(p * 2.7 + off)
        q = p * k
        for a in range(7):  # facetas
            rng = random.Random(seed * 100 + a)
            n = rnd_dir(rng)
            lim = rng.uniform(.62, .85)
            dd = q.dot(n)
            if dd > lim:
                q -= n * (dd - lim) * 0.85
        v.co = Vector((q.x, q.y, q.z * 0.72))
    o.data.materials.append(mat("Rock", (0.36, 0.34, 0.31), 0.95))
    o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
    o.data.set_sharp_from_angle(angle=math.radians(28))
    return o


# --------------------------------------------------------------------------- torcedores
# Uma pessoa em pe, bracos soltos, frente = -Y, 1,76 m. O movimento e as roupas sao feitos em js/crowd.js,
# que reconhece cada peca pelo UV: u = zona (pele, camisa, calca...), v = membro (0 tronco, 1/2 bracos, 3/4 pernas, 5 cabeca).
def person(name, hi):
    cloth = mat("Person", (1, 1, 1), 0.8)
    b = Builder()

    def ring(c, rx, ry, n, seg, axis="Z", e=2.0):
        out = []
        for i in range(seg):
            t = 2 * math.pi * i / seg
            ct, st = math.cos(t), math.sin(t)
            x = math.copysign(abs(ct) ** (2 / e), ct) * rx
            y = math.copysign(abs(st) ** (2 / e), st) * ry
            out.append(Vector(c) + (Vector((x, y, 0)) if axis == "Z" else Vector((x, 0, y))))
        return out

    def skin_rings(rings, zone, part):
        uv = (zone, 1 - part)
        seg = len(rings[0])
        for a, c in zip(rings, rings[1:]):
            for i in range(seg):
                j = (i + 1) % seg
                b.poly([a[i], a[j], c[j], c[i]], cloth, [uv] * 4)
        for r in (rings[0], rings[-1]):
            m = sum(r, Vector()) / seg
            for i in range(seg):
                b.poly([r[i], r[(i + 1) % seg], m], cloth, [uv] * 3)

    def loft(keys, zs, seg, zone, part, axis="Z", e=2.0):
        """keys: (posicao, rx, ry, cx, cy) em ordem crescente"""
        def f(k, z):
            return curve([(q[0], q[k]) for q in keys], z)
        rs = []
        for z in zs:
            c = (f(3, z), f(4, z), z) if axis == "Z" else (f(3, z), z, f(4, z))
            rs.append(ring(c, f(1, z), f(2, z), 0, seg, axis, e))
        skin_rings(rs, zone, part)

    def span(a, c, n):
        return [a + (c - a) * i / n for i in range(n + 1)]

    def ball(c, r, nu, nv, zone, part, fn=None, front=0.0):
        rows = []
        for k in range(1, nv):
            th = math.pi * k / nv
            row = []
            for i in range(nu):
                u = 2 * math.pi * i / nu
                ph = u - front * math.sin(u)  # concentra pontos no rosto
                d = Vector((math.sin(th) * math.sin(ph), -math.sin(th) * math.cos(ph), math.cos(th)))
                p = Vector((c[0] + d.x * r[0], c[1] + d.y * r[1], c[2] + d.z * r[2]))
                row.append(fn(p, d) if fn else p)
            rows.append(row)
        skin_rings(rows, zone, part)

    def g(x, w):
        return math.exp(-(x / w) ** 2)

    # tronco (camisa)
    torso = [(.850, .150, .100, 0, 0), (.858, .186, .130, 0, 0), (.95, .180, .124, 0, 0), (1.06, .168, .114, 0, -.004), (1.18, .176, .119, 0, -.006),
             (1.30, .190, .124, 0, -.004), (1.38, .198, .112, 0, .002), (1.42, .192, .096, 0, .006), (1.445, .160, .082, 0, .008), (1.468, .112, .072, 0, .010), (1.490, .072, .066, 0, .010), (1.500, .062, .057, 0, .010)]
    zs = [.850, .858] + (span(.90, 1.38, 12) if hi else [.95, 1.06, 1.18, 1.30, 1.38]) + ([1.40, 1.42, 1.433, 1.445, 1.457, 1.468, 1.479, 1.490, 1.500] if hi else [1.42, 1.450, 1.495])
    loft(torso, zs, 24 if hi else 10, 1, 0, e=2.25)
    # quadril e pernas (calca)
    loft([(.775, .075, .060, 0, .005), (.82, .150, .108, 0, .006), (.90, .174, .121, 0, .006), (.99, .160, .106, 0, 0)], [.775, .80, .82, .86, .90, .95, .99] if hi else [.775, .82, .90, .97],
         20 if hi else 8, 4, 0)
    leg = [(.055, .050, .058, .0, .012), (.07, .056, .066, .0, .010), (.16, .055, .063, .0, .012), (.30, .061, .069, .0, .014), (.40, .063, .070, .0, .006), (.48, .062, .068, .0, -.004),
           (.62, .077, .084, .0, 0), (.80, .090, .102, .0, .004), (.90, .080, .095, .0, .004)]
    for s, part in ((1, 3), (-1, 4)):
        k = [(q[0], q[1], q[2], s * (.092 + .010 * (1 - q[0] / .9)), q[4]) for q in leg]
        loft(k, [.055, .07] + (span(.10, .90, 20) if hi else [.16, .33, .46, .50, .65, .80, .90]), 14 if hi else 6, 3, part)
        # sapato: aneis ao longo do pe
        cx = s * .106
        foot = [(-.196, .012, .010, cx + s * .004, .020), (-.188, .030, .020, cx + s * .004, .024), (-.16, .044, .027, cx + s * .003, .029), (-.10, .048, .036, cx, .037), (-.04, .043, .047, cx, .048),
                (.02, .040, .054, cx, .055), (.065, .037, .050, cx, .052), (.084, .024, .034, cx, .044)]
        loft(foot, [q[0] for q in foot] if hi else [-.19, -.12, -.03, .08], 14 if hi else 6, 5, part, "Y", 2.6)
    # bracos e maos
    arm = [(.872, .024, .029, 0, 0), (.90, .0265, .031, 0, 0), (.98, .034, .037, 0, 0), (1.07, .043, .046, 0, 0), (1.14, .041, .045, 0, .003), (1.24, .049, .053, 0, .002), (1.34, .054, .061, 0, 0),
           (1.395, .054, .062, 0, .002), (1.425, .044, .052, 0, .003), (1.443, .022, .028, 0, .004)]
    for s, part in ((1, 1), (-1, 2)):
        x = s * .205
        loft([(q[0], q[1], q[2], x - s * (.004 if q[0] < 1.39 else .012 if q[0] < 1.42 else .022 if q[0] < 1.44 else .032), q[4]) for q in arm],
             (span(.872, 1.395, 20) + [1.412, 1.425, 1.436, 1.443]) if hi else [.872, .98, 1.08, 1.16, 1.24, 1.34, 1.40, 1.436], 14 if hi else 6, 2, part)
        if hi:
            loft([(.785, .010, .036, x, -.002), (.80, .0145, .041, x, -.002), (.84, .0165, .040, x, -.002), (.87, .018, .031, x, 0), (.895, .021, .026, x, 0)], [.785, .80, .82, .84, .87, .895], 12, 0, part)
            for i, (y, l) in enumerate(((-.033, .072), (-.012, .080), (.009, .074), (.029, .060))):
                q = [Vector((x, y, .803)), Vector((x - s * .004, y * 1.05, .803 - l * .5)), Vector((x - s * .016, y * 1.05, .803 - l * .92)), Vector((x - s * .019, y * 1.05, .803 - l))]
                skin_rings([ring(c, r, r, 0, 6) for c, r in zip(q, (.0095, .0090, .0070, .003))], 0, part)
            q = [Vector((x, -.022, .868)), Vector((x - s * .006, -.046, .838)), Vector((x - s * .010, -.056, .800)), Vector((x - s * .011, -.057, .790))]
            skin_rings([ring(c, r, r, 0, 6) for c, r in zip(q, (.013, .012, .009, .003))], 0, part)
        else:
            loft([(.735, .010, .024, x - s * .01, 0), (.80, .016, .040, x, 0), (.89, .021, .026, x, 0)], [.735, .80, .89], 6, 0, part)
    # pescoco e cabeca
    loft([(1.44, .062, .062, 0, .014), (1.50, .054, .057, 0, .010), (1.60, .052, .056, 0, .006)], [1.44, 1.48, 1.51, 1.55, 1.60] if hi else [1.44, 1.60], 14 if hi else 6, 0, 5)
    C = (0, .004, 1.645)

    def shape(p, d):
        """formato do cranio: queixo estreito, nuca recuada"""
        lo = max(0.0, -d.z)
        full = max(.2, math.sqrt(max(0, 1 - d.z * d.z))) ** -.24 if lo else 1  # queixo mais cheio que uma esfera
        x = p.x * (1 - .27 * lo ** 1.6) * full
        y = C[1] + (p.y - C[1]) * full
        if d.y > 0:
            y = C[1] + (y - C[1]) * (1 - .42 * lo)
        return Vector((x, y, p.z))

    def face(p, d):
        q = shape(p, d)
        f = max(0.0, -d.y) ** .6
        x, z, ax = q.x, q.z, abs(q.x)
        o = 0
        if hi:
            t = (1.676 - z) / .052  # 0 na raiz do nariz, 1 na ponta
            if 0 < t:
                o += g(x, .0105 + .004 * min(t, 1)) * .027 * (min(t, 1) ** 1.3 if t < 1 else max(0, 1 - (t - 1) / .28))
            o += .007 * g(ax - .011, .008) * g(z - 1.621, .008)
            o -= .011 * g(ax - .032, .017) * g(z - 1.660, .013)
            o += .005 * g(ax - .028, .022) * g(z - 1.683, .009)
            o += .005 * g(ax - .046, .018) * g(z - 1.632, .018)
            o += .006 * g(x, .022) * g(z - 1.587, .012) - .003 * g(x, .020) * g(z - 1.571, .006)
            o += .009 * g(x, .022) * g(z - 1.549, .015)
        else:
            o += .020 * g(x, .016) * g(z - 1.630, .022)
        return Vector((q.x, q.y - o * f, q.z))
    ball(C, (.0745, .0965, .119), 30 if hi else 10, 26 if hi else 8, 0, 5, face, .45 if hi else .3)
    if hi:
        for s in (-1, 1):
            ball((s * .074, .010, 1.640), (.010, .019, .031), 8, 7, 0, 5)

    # cabelo: casca fechada que afunda na cabeca abaixo da linha do cabelo
    def hairline(d, back, frontz):
        t = max(0.0, min(1.0, (d.y + .72) / 1.0))
        t = t * t * (3 - 2 * t)
        return frontz + (back - frontz) * t

    def short(p, d):
        q = shape(p, d)
        h = q.z - (hairline(d, 1.572, 1.722) + .004 * math.sin(d.x * 23) )
        k = max(0.0, min(1.0, h / .022 + .35))
        n = noise.noise(Vector((d.x * 6, d.y * 6, d.z * 3))) * .005 if hi else 0
        r = 1 + (k * (.285 + .05 * max(0, d.z)) - .21) + n / .1 * k
        return Vector((C[0] + (q.x - C[0]) * r, C[1] + (q.y - C[1]) * r, C[2] + (q.z - C[2]) * (1 + (r - 1) * .75)))
    ball(C, (.0745, .0965, .119), 24 if hi else 9, 18 if hi else 7, 6, 5, short)
    # cabelo comprido (cai pelas costas) e rabo de cavalo
    loft([(1.355, .040, .012, 0, .104), (1.38, .070, .020, 0, .104), (1.47, .084, .030, 0, .085), (1.56, .086, .050, 0, .062), (1.64, .086, .074, 0, .040), (1.70, .070, .060, 0, .035)],
         span(1.355, 1.70, 10) if hi else [1.355, 1.47, 1.60, 1.70], 16 if hi else 7, 7, 5)
    loft([(1.40, .006, .006, 0, .158), (1.44, .020, .020, 0, .160), (1.55, .030, .027, 0, .158), (1.63, .027, .025, 0, .140), (1.68, .016, .018, 0, .108)], span(1.40, 1.68, 8) if hi else [1.40, 1.54, 1.68], 9 if hi else 5, 14, 5)

    # bone e chapeu de palha
    def dome(p, d):
        z = max(p.z, 1.690 + .012 * d.y)
        return Vector((p.x, p.y, z))
    ball((0, .006, 1.668), (.092, .114, .116), 20 if hi else 9, 12 if hi else 6, 8, 5, dome)
    n = 8 if hi else 4
    rows = []
    for k, (y0, w, th) in enumerate(((-.060, .078, .005), (-.115, .076, .005), (-.155, .062, .004), (-.186, .034, .003))):
        up, dn = [], []
        for i in range(n + 1):
            u = -1 + 2 * i / n
            z = 1.698 - .010 * k ** 1.2 - .020 * u * u
            y = y0 + .030 * u * u * (k > 0)
            up.append(Vector((u * w, y, z + th)))
            dn.append(Vector((u * w, y, z - th)))
        rows.append(up + dn[::-1])
    skin_rings(rows, 8, 5)
    ball((0, .004, 1.680), (.090, .112, .112), 18 if hi else 8, 10 if hi else 5, 13, 5, dome)
    rows = []
    for r, z in ((.080, 1.703), (.13, 1.704), (.185, 1.694), (.215, 1.700), (.215, 1.695), (.185, 1.688), (.13, 1.697), (.080, 1.696)):
        rows.append(ring((0, .004, z), r, r * 1.08, 0, 20 if hi else 9))
    skin_rings(rows, 13, 5)
    # oculos escuros
    for s in (-1, 1):
        ball((s * .033, -.090, 1.659), (.026, .010, .019), 10 if hi else 5, 6 if hi else 4, 9, 5)
        if hi:
            skin_rings([ring((s * x, y, 1.664), .0025, .004, 0, 4, "Y") for x, y in ((.056, -.088), (.079, -.055), (.081, .012))], 9, 5)
    # capuz do moletom nas costas
    loft([(1.38, .040, .020, 0, .100), (1.41, .090, .045, 0, .088), (1.46, .104, .062, 0, .062), (1.500, .088, .060, 0, .050), (1.515, .060, .040, 0, .052)], [1.38, 1.40, 1.43, 1.46, 1.49, 1.507, 1.515] if hi else [1.38, 1.45, 1.51],
         16 if hi else 7, 15, 0)

    def block(c, s, zone, part):
        k = [Vector((x * s[0] / 2, y * s[1] / 2, 0)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        skin_rings([[Vector(c) + q + Vector((0, 0, z * s[2] / 2)) for q in k] for z in (-1, 1)], zone, part)
    block((-.196, -.030, .742), (.010, .074, .150), 10, 2)
    # bandeira: haste atravessada na mao direita e pano com ondulacao no shader
    hx, hz = -.198, .795
    skin_rings([ring((hx, y, hz), .010, .010, 0, 6 if hi else 4, "Y") for y in (.28, -1.18)], 12, 2)
    nx, ny = (12, 4) if hi else (5, 2)
    skin_rings([[Vector((hx - .85 * i / nx, -1.16 + .56 * j / ny, hz + .002)) for j in range(ny + 1)]
                + [Vector((hx - .85 * i / nx, -1.16 + .56 * j / ny, hz - .002)) for j in range(ny, -1, -1)] for i in range(nx + 1)], 11, 2)
    b.make(name, 0.0002, 62)


def build_props():
    white = mat("White", (0.85, 0.85, 0.85), 0.6)
    red = mat("Red", (0.75, 0.05, 0.03), 0.5)
    wood = mat("Wood", (0.30, 0.17, 0.08), 0.85)
    wood2 = mat("WoodLight", (0.52, 0.34, 0.18), 0.85)
    roof = mat("Roof", (0.42, 0.10, 0.05), 0.8)
    stone = mat("Stone", (0.42, 0.40, 0.37), 0.95)
    win = mat("Window", (0.9, 0.65, 0.3), 0.3)
    shirt = mat("Shirt", (1, 1, 1), 0.8)

    b = Builder()  # chale
    b.box((0, 0, 0.1), (7.6, 6.2, 1.4), stone)
    for i in range(9):
        b.box((0, 0, 0.95 + i * 0.3), (7.0 + (i % 2) * .08, 5.6 + (i % 2) * .08, 0.3), wood2)
    for s in (-1, 1):
        for i in range(6):
            h, w = 3.5 + i * 0.36, 5.6 * (1 - i / 6) - 0.45
            b.box((s * 3.35, 0, h + .18), (0.25, w, 0.38), wood2)
        R = Matrix.Rotation(-s * 0.70, 3, "X")
        b.box((0, s * 1.75, 4.55), (8.4, 4.7, 0.2), roof, R)
        for x in (-2.1, 2.1):
            b.box((x, s * 2.85, 2.2), (1.25, 0.12, 1.2), white)
            b.box((x, s * 2.90, 2.2), (1.0, 0.10, 0.95), win)
    b.box((0, -2.88, 1.85), (1.1, 0.12, 2.1), wood)
    b.box((2.2, 1.0, 5.6), (0.8, 0.8, 2.4), stone)
    b.box((0, -4.0, 0.65), (7.0, 2.2, 0.18), wood)
    for x in (-3.3, 0, 3.3):
        b.box((x, -4.95, 1.2), (0.12, 0.12, 1.0), wood)
    b.box((0, -4.95, 1.7), (6.8, 0.12, 0.1), wood)
    b.make("cabin")

    cols = [mat("BalA", (0.85, 0.08, 0.05), .7), mat("BalB", (0.98, 0.70, 0.05), .7), mat("BalC", (0.95, 0.93, 0.88), .7)]
    b = Builder()  # balao
    prof = [(1.0, 0), (2.4, 2.2), (4.6, 5), (6.3, 8), (6.9, 11), (6.3, 14), (4.6, 16.2), (2.4, 17.4), (0, 17.8)]
    b.lathe([(r, h + 3.2) for r, h in prof], 24, lambda k, i: cols[(i // 2) % 3], axis="Z")
    b.box((0, 0, 0.6), (1.5, 1.5, 1.2), wood2)
    for x in (-.7, .7):
        for y in (-.7, .7):
            b.tube((x, y, 1.1), (x * 1.0, y * 1.0, 3.3), .03, .03, 4, BLACK)
    b.make("balloon", 0.001, 60)

    b = Builder()  # fardo de feno
    b.lathe([(0, -.6), (.6, -.6), (.62, 0), (.6, .6), (0, .6)], 18, mat("Hay", (0.62, 0.45, 0.16), 1), origin=(0, 0, .55))
    b.make("hay", 0.001, 40)


for m in MODELS:
    build_car(m)
build_wheel()
broadleaf("oak_hi", 3, 10.5, 3.9, .36, 15, .92, 5)
broadleaf("oak_lo", 3, 10.5, 3.9, .36, 15, 1.36, 3, True)
broadleaf("oakb_hi", 11, 13.0, 3.1, .42, 17, .88, 5)
broadleaf("oakb_lo", 11, 13.0, 3.1, .42, 17, 1.30, 3, True)
fern("fern", 2, 9, 1.15)
bush("bush", 4)
rock("rock_a", 1)
rock("rock_b", 4)
build_props()
person("fan_hi", True)
person("fan_lo", False)

stats = {}
for o in bpy.data.objects:
    o.data.calc_loop_triangles()
    stats[o.name] = len(o.data.loop_triangles)
print("TRIS", stats)

if "--preview" in sys.argv:
    folder = sys.argv[sys.argv.index("--preview") + 1]
    os.makedirs(folder, exist_ok=True)
    sc = bpy.context.scene
    for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            sc.render.engine = eng
            break
        except TypeError:
            pass
    sc.render.resolution_x, sc.render.resolution_y = 900, 560
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value = (.6, .72, .9, 1)
    sc.world = w
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy, sun.rotation_euler = 3.5, (.8, .2, .6)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(sun)
    sc.collection.objects.link(cam)
    sc.camera = cam
    car, wh = bpy.data.objects["car"], bpy.data.objects["wheel"]
    show = [car]
    for l, x in WHEELS:
        for s in (-1, 1):
            o = bpy.data.objects.new("w_", wh.data)
            o.location = (s * x, -l, WR)
            o.rotation_euler = (0, 0, 0 if s > 0 else math.pi)
            sc.collection.objects.link(o)
            show.append(o)
    for o in bpy.data.objects:
        if o.type == "MESH" and o not in show:
            o.hide_render = True
    for i, p in enumerate([(-3.8, -5.2, 2.0), (4.2, 5.0, 2.2)]):
        cam.location = p
        cam.rotation_euler = (Vector((0, 0, .65)) - Vector(p)).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = os.path.join(folder, "car%d.png" % i)
        bpy.ops.render.render(write_still=True)
    for o in show[1:]:
        bpy.data.objects.remove(o)
    for o in (sun, cam):
        bpy.data.objects.remove(o)
    for o in bpy.data.objects:
        o.hide_render = False

glb = os.path.join(OUT, "models.glb")
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", export_yup=True, export_apply=False,
                          export_vertex_color="ACTIVE", export_animations=False)
with open(glb, "rb") as fh:
    data = fh.read()
with open(os.path.join(OUT, "models.js"), "w") as fh:
    fh.write('// Gerado por tools/build_assets.py - nao editar\nwindow.RALI=window.RALI||{};RALI.MODELS="' + base64.b64encode(data).decode() + '";\n')
os.remove(glb)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "models.blend"), compress=True)
print("GLB", len(data) // 1024, "KB")
