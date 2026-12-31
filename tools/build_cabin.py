"""Esculpe o interior do carro (volante, luvas, mangas, painel, portas, gaiola) e grava assets/cabin.js.

Uso: blender --background --factory-startup --python tools/build_cabin.py
Espaco do jogo: +X esquerda, +Y para cima, +Z frente, metros. Cada vertice leva a luz ambiente calculada (r), o relevo (g) e a segunda cor (b).
"""
import base64, json, math, os, time
import bpy, numpy as np, openvdb
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = np.array; t0 = time.time(); rng = np.random.default_rng(5)
HUB, TILT = A([.355, .799, .330]), .40
ramp = lambda d, w: np.clip(.5 + d / w, 0, 1)  # d > 0 dentro da mancha; transicao em rampa deixa a borda lisa
PARTS, OCC = [], []   # partes exportadas; oclusores so para a luz

# ------------------------------------------------------------ campo de distancia
class F:
    def __init__(s, lo, hi, vox):
        s.lo = A(lo, float); s.vox = vox; n = np.ceil((A(hi) - s.lo) / vox).astype(int) + 1
        g = [s.lo[i] + np.arange(n[i]) * vox for i in range(3)]; s.x, s.y, s.z = np.meshgrid(*g, indexing='ij', sparse=False); s.x, s.y, s.z = [q.astype(np.float32) for q in (s.x, s.y, s.z)]
def smin(a, b, k):
    if a is None: return b
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def cap(f, a, b, r0, r1=None):
    a, b = A(a, float), A(b, float); r1 = r0 if r1 is None else r1; d = b - a; px, py, pz = f.x - a[0], f.y - a[1], f.z - a[2]
    h = np.clip((px * d[0] + py * d[1] + pz * d[2]) / d.dot(d), 0, 1); return np.sqrt((px - d[0] * h) ** 2 + (py - d[1] * h) ** 2 + (pz - d[2] * h) ** 2) - (r0 + (r1 - r0) * h)
def ell(f, c, r):
    x, y, z = (f.x - c[0]) / r[0], (f.y - c[1]) / r[1], (f.z - c[2]) / r[2]; k = np.sqrt(x * x + y * y + z * z); return (k - 1) * min(r)
def box(f, c, h, r=.01, rx=0, ry=0):
    x, y, z = f.x - c[0], f.y - c[1], f.z - c[2]
    if ry: x, z = x * math.cos(ry) - z * math.sin(ry), x * math.sin(ry) + z * math.cos(ry)
    if rx: y, z = y * math.cos(rx) + z * math.sin(rx), -y * math.sin(rx) + z * math.cos(rx)
    q = [np.abs(v) - (e - r) for v, e in zip((x, y, z), h)]; return np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
LAT = rng.random((33, 33, 33), dtype=np.float32)
def vnoise(x, y, z):
    i = [np.floor(v).astype(int) for v in (x, y, z)]; u = [v - a for v, a in zip((x, y, z), i)]; u = [v * v * (3 - 2 * v) for v in u]; o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o + LAT[(i[0] + a) % 32, (i[1] + b) % 32, (i[2] + c) % 32] * (u[0] if a else 1 - u[0]) * (u[1] if b else 1 - u[1]) * (u[2] if c else 1 - u[2])
    return o

def sample(d, f, P):
    q = (P - f.lo) / f.vox; n = A(d.shape) - 2; i = np.clip(np.floor(q).astype(int), 0, n); u = np.clip(q - i, 0, 1); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o + d[i[:, 0] + a, i[:, 1] + b, i[:, 2] + c] * (u[:, 0] if a else 1 - u[:, 0]) * (u[:, 1] if b else 1 - u[:, 1]) * (u[:, 2] if c else 1 - u[:, 2])
    return o
def emit(node, mat, V, N, I, cav=None, mask=None, xf=None, bake=True):
    V, N = np.asarray(V, float), np.asarray(N, float); n = len(V); N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    PARTS.append(dict(node=node, mat=mat, V=V, N=N, I=np.asarray(I, int).reshape(-1, 3), cav=np.full(n, .5) if cav is None else cav, mask=np.zeros(n) if mask is None else mask, xf=xf, bake=bake))
def sculpt(node, mat, f, d, tris, mask=None, xf=None, mirror=False):
    """superficie do campo, simplificada ate 'tris' triangulos, com normais tiradas do proprio campo"""
    g = openvdb.FloatGrid(1.0); g.copyFromArray(np.clip(d / f.vox, -3, 3).astype(np.float32)); pts, tri, quad = g.convertToPolygons(0.0, 0.0)
    me = bpy.data.meshes.new(node); me.from_pydata((pts * f.vox + f.lo).tolist(), [], [list(map(int, q)) for q in quad] + [list(map(int, q)) for q in tri]); ob = bpy.data.objects.new(node, me); bpy.context.collection.objects.link(ob)
    m = ob.modifiers.new('t', 'TRIANGULATE'); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / (len(quad) * 2 + len(tri))); ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    V = np.empty(len(ev.vertices) * 3); ev.vertices.foreach_get('co', V); V = V.reshape(-1, 3); ev.calc_loop_triangles(); I = np.empty(len(ev.loop_triangles) * 3, int); ev.loop_triangles.foreach_get('vertices', I); I = I.reshape(-1, 3)
    e = f.vox; N = np.stack([sample(d, f, V + o) - sample(d, f, V - o) for o in np.eye(3) * e], 1); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    r = f.vox * 2.2; lap = sum(sample(d, f, V + o * r) + sample(d, f, V - o * r) for o in np.eye(3)) / (6 * r); cav = np.clip(.5 + lap * 1.5, 0, 1)  # >.5 aresta, <.5 dobra
    # orientacao das faces igual a da normal
    fn = np.cross(V[I[:, 1]] - V[I[:, 0]], V[I[:, 2]] - V[I[:, 0]]); fl = (fn * N[I].mean(1)).sum(1) < 0; I[fl] = I[fl][:, ::-1]; bpy.data.objects.remove(ob)
    k = mask(V, N) if mask else None; emit(node, mat, V, N, I, cav, k, xf)
    if mirror: M = A([-1, 1, 1]); emit(mirror, mat, V * M, N * M, I[:, ::-1], cav, k, xf)
    print(f'{node:8} {mat:8} {len(V):6} v {len(I):6} t  {time.time() - t0:5.1f}s', flush=True)

# ------------------------------------------------------------ pecas exatas
def rbox(node, mat, c, h, r=.004, R=None, xf=None, n=3, mask=None):
    c, h = A(c, float), A(h, float); r = min(r, min(h) * .98); V, N, I = [], [], []
    for ax in range(3):
        for s in (1, -1):
            u, v = (ax + 1) % 3, (ax + 2) % 3; o = len(V)
            t = np.concatenate([-1 + (r / 1) * 0 + np.linspace(0, 1, n + 1) * 0, []]) if 0 else None
            def grid(e): return np.concatenate([-e + r * np.linspace(0, 1, n), e - r * np.linspace(1, 0, n)])
            gu, gv = grid(h[u]), grid(h[v]); m = len(gu)
            for a in gu:
                for b in gv:
                    p = np.zeros(3); p[ax] = s * h[ax]; p[u] = a; p[v] = b; q = np.clip(p, -(h - r), h - r); w = p - q; w = w / max(np.linalg.norm(w), 1e-9); V.append(q + w * r); N.append(w)
            for i in range(m - 1):
                for j in range(m - 1):
                    a = o + i * m + j; qd = [a, a + m, a + m + 1, a + 1]; qd = qd if s > 0 else qd[::-1]; I += [qd[:3], [qd[0], qd[2], qd[3]]]
    V, N = A(V), A(N)
    if R is not None: V, N = V @ R.T, N @ R.T
    emit(node, mat, V + c, N, I, mask=np.full(len(V), mask) if mask else None, xf=xf)
def rot(x=0, y=0, z=0):
    cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    return A([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ A([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ A([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
def frame(d):
    d = A(d, float); d /= np.linalg.norm(d); a = A([0, 1, 0]) if abs(d[1]) < .9 else A([1, 0, 0]); u = np.cross(a, d); u /= np.linalg.norm(u); return np.stack([u, np.cross(d, u), d], 1)
def lathe(node, mat, c, d, prof, seg=20, xf=None, mask=0):
    """perfil [(raio, altura)] girado em torno de d; cada trecho tem quina viva"""
    B = frame(d); V, N, I = [], [], []
    for (r0, h0), (r1, h1) in zip(prof, prof[1:]):
        o = len(V); nn = A([h1 - h0, r0 - r1]); nn = nn / max(np.linalg.norm(nn), 1e-9)
        for i in range(seg + 1):
            a = i / seg * 2 * math.pi; ca, sa = math.cos(a), math.sin(a)
            for r, h in ((r0, h0), (r1, h1)): V.append(B @ A([ca * r, sa * r, h])); N.append(B @ A([ca * nn[0], sa * nn[0], nn[1]]))
            if i: I += [[o + i * 2 - 2, o + i * 2, o + i * 2 + 1], [o + i * 2 - 2, o + i * 2 + 1, o + i * 2 - 1]]
    emit(node, mat, A(V) + A(c, float), N, I, mask=np.full(len(V), float(mask)), xf=xf)
def knob(node, mat, c, d, r, h, b=.0012, **k): lathe(node, mat, c, d, [(r, 0), (r, h - b), (r - b, h), (0, h)], **k)
def crom(P, n):
    P = [A(p, float) for p in P]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; o = []
    for i in range(1, len(P) - 2):
        for k in range(n): t = k / n; a, b, c, d = P[i - 1:i + 3]; m1, m2 = (c - a) * .5, (d - b) * .5; o.append((2 * t ** 3 - 3 * t * t + 1) * b + (t ** 3 - 2 * t * t + t) * m1 + (-2 * t ** 3 + 3 * t * t) * c + (t ** 3 - t * t) * m2)
    return o + [P[-2]]
def tube(node, mat, P, r, seg=16, n=8, xf=None, sm=True):
    P = crom(P, n) if sm else [A(p, float) for p in P]; V, N, I = [], [], []; u = None
    for i, p in enumerate(P):
        d = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; d /= np.linalg.norm(d); u = frame(d)[:, 0] if u is None else u - d * u.dot(d); u /= np.linalg.norm(u); w = np.cross(d, u); R = r[i] if hasattr(r, '__len__') else r
        for k in range(seg + 1): a = k / seg * 2 * math.pi; q = u * math.cos(a) + w * math.sin(a); V.append(p + q * R); N.append(q)
        if i:
            for k in range(seg): a, b = (i - 1) * (seg + 1) + k, i * (seg + 1) + k; I += [[a, a + 1, b + 1], [a, b + 1, b]]
    emit(node, mat, V, N, I, xf=xf)

# ============================================================ VOLANTE (plano xy, motorista em -z)
WX = lambda P: P @ rot(x=TILT).T + HUB; RW = .152
f = F((-.20, -.17, -.024), (.20, .19, .024), .0021)
ang = np.arctan2(f.y, f.x); yy = np.where(f.y < -.118, -.118 + (f.y + .118) * 6, f.y); rr = np.sqrt(f.x ** 2 + yy ** 2) - RW
rr = np.where(f.y < -.118, np.minimum(np.abs(rr), 9) * np.sign(rr) * .35, rr); rim = np.sqrt((np.sqrt(f.x ** 2 + np.maximum(f.y, -.112) ** 2) - RW) ** 2 + f.z ** 2) - .0155
flat = cap(f, (-.100, -.1145, 0), (.100, -.1145, 0), .0155); up = np.maximum(rim, -.106 - f.y); rim = smin(up, flat, .016)
grip = sum(np.exp(-((ang - a + math.pi) % (2 * math.pi) - math.pi) ** 2 / .05) for a in (.10, math.pi - .10)); rim = rim - .0022 * grip  # apoio de mao mais grosso
s = np.sqrt((np.sqrt(f.x ** 2 + f.y ** 2) - (RW - .0165)) ** 2 + (f.z + .002) ** 2); rim = rim + .0016 * np.exp(-(s / .0022) ** 2) * (f.y > -.10)   # costura por dentro
sculpt('wheel', 'suede', f, rim, 15000, None, WX); tube('wheel', 'byel', [(math.sin(a) * RW, math.cos(a) * RW, 0) for a in np.linspace(-.062, .062, 7)], [.0158] + [.0166] * 5 + [.0158], 22, 1, WX, sm=False)
def spoke(f):
    d = None
    for a, l in ((.10, RW), (math.pi - .10, RW), (-math.pi / 2, .115)):
        c, s = math.cos(a), math.sin(a); u, v = f.x * c + f.y * s, -f.x * s + f.y * c; h = np.clip(u / l, 0, 1); w = .030 - .034 * h + .024 * h * h * 1.2 + (.004 if a < 0 else 0)
        q = np.maximum(np.abs(v) - w, np.maximum(-u, u - l)); hole = np.maximum(np.abs(v) - (w - .0085), np.abs(u - l * .60) - l * .17); d = smin(d, smax(q, -hole, .004), .012)
    return smin(d, np.sqrt(f.x ** 2 + f.y ** 2) - .046, .02)
f = F((-.17, -.13, -.008), (.17, .06, .022), .0017); d = smax(spoke(f), np.abs(f.z - .010) - .0030, .0022); sculpt('wheel', 'alu', f, d, 9000, None, WX)
lathe('wheel', 'black', (0, 0, .006), (0, 0, -1), [(.046, 0), (.046, .010), (.043, .013), (.034, .013), (.032, .010), (0, .010)], 40, WX)
for i in range(6): a = i / 6 * 6.283 + .5; lathe('wheel', 'steel', (math.cos(a) * .0385, math.sin(a) * .0385, -.007), (0, 0, -1), [(.0038, 0), (.0038, .0022), (.0024, .0030), (.0018, .0012), (0, .0012)], 10, WX)
for s in (1, -1):  # placas de botoes de fibra
    f = F((-.115 if s < 0 else .040, -.030, -.016), (-.040 if s < 0 else .115, .042, .012), .0016); sculpt('wheel', 'carbon', f, box(f, (s * .078, .008, -.002), (.030, .024, .0055), .004), 1800, None, WX)
    for i, (x, y, m) in enumerate(((.064, .018, 'bred'), (.088, .020, 'byel'), (.064, -.004, 'bgrn'), (.088, -.003, 'bblu'))):
        lathe('wheel', 'steel', (s * x, y, -.0072), (0, 0, -1), [(.0082, 0), (.0082, .0020), (.0070, .0026), (.0062, .0014)], 18, WX); knob('wheel', m, (s * x, y, -.0080), (0, 0, -1), .0058, .0042, .0014, seg=16, xf=WX)
    f = F((s * .075 - .05, -.01, .016), (s * .075 + .05, .075, .034), .0016); d = smax(box(f, (s * .082, .034, .0255), (.040, .030, .0026), .0022), -(f.y - .012 - (np.abs(f.x) - .05) * .5), .004); sculpt('wheel', 'carbon', f, d, 1500, None, WX)  # borboletas
lathe('column', 'black', (0, 0, .30), (0, 0, -1), [(.050, 0), (.044, .20), (.034, .285), (0, .285)], 28, WX)

# ============================================================ LUVA: aro no eixo y, x para fora, z para longe do motorista
def glove():
    f = F((-.050, -.110, -.120), (.105, .092, .062), .0016); pol = lambda a, r, y: (math.cos(math.radians(a)) * r, y, math.sin(math.radians(a)) * r)
    fing = None; Y = [.040, .0175, -.0055, -.0270]; Rr = [.0104, .0108, .0104, .0092]
    for i, (y, r) in enumerate(zip(Y, Rr)):
        k = 1 - .06 * i; j = [pol(-8, .0415, y), pol(62, .0385, y * .98 + .001), pol(128, .0310, y * .95 + .001), pol(192, .0262 + r - .0104, y * .92 + .002)]
        q = cap(f, j[0], j[1], r * 1.10, r * 1.03); q = smin(q, cap(f, j[1], j[2], r * 1.03, r * .95), .004); q = smin(q, cap(f, j[2], j[3], r * .95, r * .82), .004)
        for p, a in ((j[1], .0010), (j[2], .0008)):  # vincos onde o dedo dobra
            dd = np.sqrt((f.x - p[0]) ** 2 + (f.y - p[1]) ** 2 + (f.z - p[2]) ** 2); q = q + a * np.sin(dd * 1500) * np.exp(-(dd / .011) ** 2)
        fing = smin(fing, q, .0025)
    W = A([.066, -.052, -.078]); palm = None
    for i, y in enumerate(Y):
        a = A(pol(-8, .0400, y)); b = W + A([-.004 + .003 * (i == 0), .022 - .0125 * i, .006]); palm = smin(palm, cap(f, a, b, .0128, .0165), .010)
    th = cap(f, W + A([-.022, .008, .012]), (.0165, .006, -.0405), .0190, .0165); palm = smin(palm, th, .016)
    pad = np.sqrt((f.x - .043) ** 2 / 1.0 + (f.y - .006) ** 2 / 3.2 + (f.z + .036) ** 2) - .020; palm = smin(palm, pad, .014)
    t1, t2, t3 = (.0125, .010, -.0400), (.0010, .041, -.0330), (-.0100, .0650, -.0265)
    tb = smin(cap(f, t1, t2, .0142, .0122), cap(f, t2, t3, .0122, .0102), .004); dd = np.sqrt(sum((a - b) ** 2 for a, b in zip((f.x, f.y, f.z), t2))); tb = tb + .0009 * np.sin(dd * 1400) * np.exp(-(dd / .011) ** 2)
    h = smin(palm, tb, .010); h = smin(h, fing, .005)
    # dobras do couro perto do pulso e da palma, com ruido
    ax = A(W) - A([.030, .012, -.020]); ax = ax / np.linalg.norm(ax); l = (f.x - W[0]) * ax[0] + (f.y - W[1]) * ax[1] + (f.z - W[2]) * ax[2]; nz = vnoise(f.x * 60 + 5, f.y * 60 + 9, f.z * 60 + 7)
    h = h + .0011 * np.sin(l * 620 + nz * 7) * np.exp(-((l + .010) / .020) ** 2) + (nz - .5) * .0016
    # punho: boca larga, elastico e tira de velcro
    c0, c1 = W - ax * .004, W + ax * .046; cuff = cap(f, c0, c1, .0285, .0355); cuff = smax(cuff, l - .040, .006); h = smin(h, cuff, .010); band = np.abs(l - .012) - .0085; rad = cuff - .0016; h = smin(h, smax(rad, band, .002), .0010); h = smax(h, -(cap(f, W + ax * .030, W + ax * .08, .029, .034)), .002)
    # costura do dorso
    n = np.sqrt((f.x - .050) ** 2 + (f.z + .012) ** 2); h = h + .0010 * np.exp(-((f.y - .029 + (f.z + .03) * .25) / .0016) ** 2) * (f.x > .030) * (f.z < .012) + .0010 * np.exp(-((f.y - .006 + (f.z + .03) * .1) / .0016) ** 2) * (f.x > .036) * (f.z < .012)
    def mask(V, N):
        l = (V - W) @ ax; back = np.minimum(np.minimum(V[:, 0] + V[:, 2] * .35 - .0255, .020 - V[:, 2]), -.003 - l); return np.maximum(.5 * ramp(back, .012), np.clip(.75 + (.0085 - np.abs(l - .012)) / .012, 0, 1) * (np.abs(l - .012) < .0175))
    G = lambda s: (lambda P: WX(P + A([s * RW, .014, 0])))
    sculpt('gloveL', 'glove', f, h, 17000, mask); p = PARTS[-1]; p['xf'] = G(1); M = A([-1, 1, 1]); emit('gloveR', 'glove', p['V'] * M, p['N'] * M, p['I'][:, ::-1], p['cav'], p['mask'], G(-1)); return W, ax
W, wax = glove(); print('pulso', W, wax)

# ============================================================ MANGA: pulso na origem, cotovelo em +y
f = F((-.078, -.012, -.078), (.078, .44, .078), .0023); th = np.arctan2(f.z, f.x); y = f.y; rad = np.sqrt(f.x ** 2 + f.z ** 2)
n1 = vnoise(f.x * 28 + 3, y * 22 + 4, f.z * 28 + 8); n2 = vnoise(f.x * 60 + 3, y * 50 + 4, f.z * 60 + 8); R0 = .0365 + .021 * np.clip(y / .30, 0, 1) ** .8 + .004 * np.sin(np.clip(y / .3, 0, 1) * math.pi)
def fold(p): return (1 - np.abs(np.sin(p))) ** 1.6
env = .55 * np.exp(-((y - .045) / .050) ** 2) + .30 + .85 * np.exp(-((y - .30) / .09) ** 2); side = .6 + .4 * np.cos(th - 2.2)
rel = env * (.0078 * fold(y * 46 + 1.25 * np.sin(th + .6) + n1 * 5.2) * side + .0060 * fold(y * 30 - 1.7 * np.sin(th * 1 + 2.2) + n1 * 4.4 + 1) + .0036 * (n1 - .5) * 2 + .0012 * (n2 - .5) * 2)
d = (rad - (R0 + rel - .003)) * .82; d = smax(d, -(y + .004), .006); kn = np.sqrt((np.maximum(rad - .0315, 0)) ** 2 + np.maximum(np.abs(y + .004) - .010, 0) ** 2) - .0022 + .0009 * np.sin(th * 34); d = smin(d, kn, .004); d = smax(d, y - .43, .01)
def stripe(V, N): a = np.arctan2(V[:, 2], V[:, 0]); u = np.abs((a - .25 + math.pi) % (2 * math.pi) - math.pi) * np.hypot(V[:, 0], V[:, 2]); return np.where(V[:, 1] < .008, 0., np.maximum(.5 * ramp(.0115 - u, .010), 0))
sculpt('armL', 'suit', f, d, 15000, stripe); p = PARTS[-1]; M = A([-1, 1, 1]); emit('armR', 'suit', p['V'] * M, p['N'] * M, p['I'][:, ::-1], p['cav'], p['mask'])
def arm(s):  # posicao usada para calcular a luz (a mesma do jogo com o volante reto)
    w = WX((W + wax * .036) * A([s, 1, 1]) + A([s * RW, .014, 0])); e = A([HUB[0] + s * .275, .760, -.10]); B = frame(e - w); R = np.stack([B[:, 0], B[:, 2], -B[:, 1]], 1); return lambda P: P @ R.T + w
PARTS[-2]['xf'], PARTS[-1]['xf'] = arm(1), arm(-1)

# ============================================================ PAINEL
f = F((-.83, .60, .50), (.83, 1.02, 1.12), .0062); bow = .055 * f.x ** 2; f2 = F.__new__(F); f2.x, f2.y, f2.z = f.x, f.y, f.z + bow
d = box(f2, (0, .775, .90), (.86, .140, .30), .055); low = box(f2, (0, .66, .86), (.86, .13, .20), .05); d = smin(d, low, .06)
shelf = box(f2, (-.42, .840, .585), (.235, .036, .085), .020); d = smax(d, -shelf, .012)                                  # porta-luvas aberto do navegador
bz = HUB[0]; hood = box(f2, (bz, .925, .735), (.178, .066, .150), .046); d = smin(d, hood, .050); d = smax(d, -box(f2, (bz, .932, .560), (.146, .0465, .075), .010), .008)  # capela e janela da tela
d = smax(d, -box(f2, (0, 1.02, .77), (.30, .10, .07), .03), .03) if 0 else d
for x in np.arange(-.60, .61, .06): d = smax(d, -box(f2, (x, .925, 1.075), (.018, .03, .010), .006), .004)                      # saidas de ar do vidro
for x in (.66, .17, -.17, -.68): c = (x, .845, .60); rr = np.sqrt((f2.x - c[0]) ** 2 + (f2.y - c[1]) ** 2); d = smax(d, -np.maximum(rr - .036, np.abs(f2.z - .60) - .035), .006)
d = d - (vnoise(f.x * 9, f.y * 9, f.z * 9) - .5) * .004; seam = np.abs(f2.y - (.815 - .02 * np.cos(f.x * 3))); d = d + .0040 * np.exp(-(seam / .006) ** 2) * (f2.z < .68)
sculpt('body', 'flock', f, d, 15000)
Zb = lambda x, z: z - .055 * x * x
for x in (.66, .17, -.17, -.68):  # difusores de ar
    lathe('body', 'alu', (x, .845, Zb(x, .600)), (0, 0, -1), [(.037, -.012), (.0375, .002), (.0350, .005), (.0325, .002), (.0325, -.020)], 28)
    for k in (-1, 0, 1): rbox('body', 'black', (x, .845 + k * .016, Zb(x, .612)), (.031 * (1 - .12 * abs(k)), .0016, .011), .0014, rot(x=.35))
    rbox('body', 'black', (x, .845, Zb(x, .606)), (.0022, .030, .004), .001)
# console central de fibra com chaves
CR = rot(x=-.20); C0 = A([-.010, .758, .545]); cx = lambda P: P @ CR.T + C0
f = F((-.17, -.150, -.030), (.17, .150, .045), .0024); d = box(f, (0, 0, .010), (.150, .132, .022), .012); d = smax(d, -box(f, (0, .080, -.016), (.092, .034, .010), .005), .002); d = smax(d, -box(f, (0, -.012, -.016), (.132, .034, .0075), .005), .002); d = smax(d, -box(f, (0, -.088, -.016), (.132, .030, .0075), .005), .002); sculpt('body', 'carbon', f, d, 7000, None, cx)
for x in (-1, 1):
    for y in (-1, 1): lathe('body', 'steel', (x * .136, y * .118, -.0115), (0, 0, -1), [(.0052, 0), (.0052, .0016), (.0036, .0030), (.0026, .0014), (0, .0014)], 14, cx)
for i in range(6):  # chaves de alavanca com guarda
    x = .112 - i * .0448; lathe('body', 'steel', (x, -.014, -.0095), (0, 0, -1), [(.0085, 0), (.0085, .0030), (.0060, .0042), (.0052, .0075), (.0035, .0085)], 16, cx); on = 1 if i in (0, 1, 3, 4) else -1
    a = A([0, .42 * on, -1.]); a /= np.linalg.norm(a); lathe('body', 'steel', (x, -.014, -.016), a, [(.0024, 0), (.0036, .017), (.0040, .021), (.0028, .0235), (0, .0240)], 12, cx)
    for s in (1, -1): tube('body', 'red' if i == 5 else 'black', [(x + s * .0165, -.036, -.010), (x + s * .0165, -.032, -.026), (x + s * .0165, .004, -.026), (x + s * .0165, .008, -.010)], .0018, 8, 4, cx)
for i, m in enumerate(('bgrn', 'byel', 'bblu', 'bwht', 'bred')):
    x = .104 - i * .052; lathe('body', 'steel', (x, -.090, -.0095), (0, 0, -1), [(.0150, 0), (.0150, .0030), (.0130, .0048), (.0112, .0030)], 24, cx); knob('body', m, (x, -.090, -.0105), (0, 0, -1), .0106, .0080, .0022, seg=22, xf=cx)
# tunel, cambio e freio de mao
f = F((-.20, .30, -.75), (.20, .66, .72), .0085); d = box(f, (0, .42, 0), (.135, .13, .72), .06); sculpt('body', 'flock', f, d - (vnoise(f.x * 12, f.y * 12, f.z * 12) - .5) * .005, 2600)
rbox('body', 'alu', (.045, .562, .27), (.050, .016, .10), .008); lathe('body', 'rubber', (.045, .575, .27), (0, 1, 0), [(.036, 0), (.030, .010), (.033, .016), (.026, .026), (.029, .032), (.021, .043), (.0, .046)], 24)
lathe('lever', 'alu', (0, 0, 0), (0, 1, 0), [(.0085, 0), (.0085, .150), (.0110, .152), (.0110, .160), (.0070, .162), (.0070, .19)], 16); lathe('lever', 'suede', (0, .182, 0), (0, 1, 0), [(.010, 0), (.0175, .012), (.0215, .030), (.0225, .046), (.0195, .060), (.0120, .069), (0, .072)], 24); PARTS[-1]['xf'] = PARTS[-2]['xf'] = lambda P: P + A([.045, .60, .27])
f = F((-.022, -.01, -.022), (.022, .33, .022), .0018); d = cap(f, (0, 0, 0), (0, .20, 0), .0095, .0090); g = cap(f, (0, .205, 0), (0, .295, 0), .0165, .0155) + .0011 * np.maximum(np.sin(f.y * 700), 0); sculpt('hand', 'alu', f, d, 700); sculpt('hand', 'red', f, g, 3200); PARTS[-1]['xf'] = PARTS[-2]['xf'] = lambda P: P + A([-.035, .50, .20])
# chapa de apoio dos pes do navegador
rbox('body', 'alu', (-.40, .44, .62), (.24, .003, .13), .002, rot(x=-.95))
for i in range(5): rbox('body', 'rubber', (-.40, .398 + i * .030, .592 + i * .022), (.21, .004, .006), .002, rot(x=-.95))

# ============================================================ PORTAS, COLUNAS, TETO E GAIOLA
f = F((.735, .36, -1.02), (.90, .975, 1.02), .0085); belt = .925 - .02 * (f.z - .2) ** 2 * (f.z > .2)
d = box(f, (.845, .64, 0), (.050, .29, 1.0), .03); d = smax(d, f.y - belt, .02); d = smax(d, -box(f, (.795, .70, .02), (.022, .10, .42), .030), .02); d = smin(d, box(f, (.800, .565, .05), (.030, .020, .30), .014), .02)
sculpt('body', 'door', f, d, 5200, lambda V, N: ((V[:, 1] > .60) & (V[:, 1] < .80) & (np.abs(V[:, 2] - .02) < .42) & (V[:, 0] < .84)).astype(float), None, 'body')
for s in (1, -1): rbox('body', 'byel', (s * .7745, .805, .02), (.002, .004, .40), .0015); rbox('body', 'byel', (s * .7745, .597, .02), (.002, .004, .40), .0015)
for s in (1, -1):
    tube('body', 'rubber', [(s * .806, .925, .92), (s * .812, .932, .45), (s * .806, .932, -.95)], .012, 10, 6)
    tube('body', 'red', [(s * .775, .735, .30), (s * .750, .725, .22), (s * .748, .722, .12), (s * .772, .730, .04)], .0085, 10, 6)       # puxador de fita
    # coluna A: oval, forrada
    P = crom([(s * .765, .90, .93), (s * .690, 1.10, .640), (s * .600, 1.30, .300), (s * .570, 1.342, .16), (s * .565, 1.36, -.30), (s * .55, 1.35, -1.1)], 8); f = F((-.80 if s < 0 else .50, .86, -1.12), (-.50 if s < 0 else .80, 1.40, .98), .0085); d = None
    for a, b in zip(P, P[1:]): d = smin(d, cap(f, a, b, .034), .01)
    sculpt('body', 'liner', f, d, 2400)
    # gaiola: tubos, chapas de reforco e espuma
    tube('body', 'cage', [(s * .705, .42, .70), (s * .695, .80, .765), (s * .672, .955, .690), (s * .585, 1.238, .275), (s * .552, 1.290, .10), (s * .545, 1.300, -.35), (s * .55, 1.28, -.75)], .0195, 18, 10)
    tube('body', 'cage', [(s * .725, .50, .66), (s * .745, .74, -.66)], .0175, 16, 2, sm=False); tube('body', 'cage', [(s * .725, .80, .66), (s * .745, .46, -.66)], .0175, 16, 2, sm=False); tube('body', 'cage', [(s * .56, 1.28, -.62), (s * .74, .90, -.66), (s * .75, .42, -.66)], .0195, 16, 6)
    tube('body', 'foam', [A([s * .640, 1.062, .533]) * (1 - k) + A([s * .588, 1.230, .287]) * k for k in (0, .002, .03, .5, .97, .998, 1)], [.018, .029, .031, .0315, .031, .029, .018], 20, 1, sm=False)
    g = A([[s * .583, 1.245, .262], [s * .500, 1.258, .278], [s * .612, 1.150, .403]]); nn = np.cross(g[1] - g[0], g[2] - g[0]); nn /= np.linalg.norm(nn); nn = nn if nn[2] < 0 else -nn
    V = np.concatenate([g + nn * .004, g - nn * .004]); emit('body', 'cage', np.concatenate([V, V]), np.concatenate([np.tile(nn, (3, 1)), np.tile(-nn, (3, 1))] * 2), [[0, 1, 2], [2, 1, 0], [3, 4, 5], [5, 4, 3]])
tube('body', 'cage', [(-.578, 1.250, .262), (-.30, 1.262, .276), (0, 1.266, .280), (.30, 1.262, .276), (.578, 1.250, .262)], .0185, 18, 6); tube('body', 'cage', [(-.55, 1.29, -.62), (.55, 1.29, -.62)], .0195, 14, 2, sm=False); tube('body', 'cage', [(-.54, 1.292, .05), (.54, 1.292, -.60)], .0165, 14, 2, sm=False)
# teto com entrada de ar de rali
f = F((-.64, 1.27, -1.12), (.64, 1.42, .37), .0085); top = 1.392 - .050 * f.x ** 2 - .10 * np.maximum(f.z - .02, 0) ** 1.35 - .02 * f.z ** 2 * (f.z < 0); d = np.maximum(np.abs(f.y - top) - .012, np.maximum(np.abs(f.x) - .60, np.maximum(f.z - .335, -1.10 - f.z)))
d = smax(d, -box(f, (0, 1.38, -.22), (.13, .08, .085), .02), .01); d = smin(d, smax(box(f, (0, 1.362, -.22), (.155, .012, .110), .010), -box(f, (0, 1.36, -.22), (.125, .05, .080), .015), .004), .008); sculpt('body', 'liner', f, d + (vnoise(f.x * 14, f.y * 14, f.z * 14) - .5) * .002, 6000)
for k in range(3): rbox('body', 'black', (0, 1.372, -.275 + k * .052), (.122, .0025, .024), .002, rot(x=.55))
for s in (1, -1):  # quebra-sol
    rbox('body', 'liner', (s * .30, 1.296, .285), (.17, .0075, .055), .007, rot(x=.62))
rbox('body', 'liner', (0, 1.330, .318), (.62, .012, .050), .010, rot(x=.75)); rbox('body', 'liner', (0, 1.372, .235), (.60, .010, .085), .008, rot(x=.28)); rbox('body', 'flock', (0, .60, 1.02), (.84, .33, .02), .01); rbox('body', 'flock', (0, .66, .74), (.66, .012, .30), .01);
for s in (1, -1): rbox('body', 'flock', (s * .77, .60, .86), (.09, .33, .24), .03)
for s in (1, -1): rbox('body', 'liner', (s * .585, 1.362, -.40), (.045, .022, .72), .015, rot(z=-s * .55))
0 or rbox('body', 'flock', (0, .352, 0), (.84, .012, 1.0), .005)
# espelho interno
MR = rot(y=-.16, x=.10); mx = lambda P: P @ MR.T + A([0, 1.200, .345]); f = F((-.135, -.045, -.018), (.135, .045, .030), .0020); d = box(f, (0, 0, .006), (.122, .034, .016), .013); d = smax(d, -box(f, (0, 0, -.014), (.113, .0265, .006), .010), .002); sculpt('body', 'black', f, d, 3000, None, mx)
tube('body', 'black', [(0, 1.205, .36), (0, 1.245, .372), (0, 1.290, .345)], .0070, 10, 5)
# seguranca de quem anda do lado: banco concha
f = F((-.64, .38, -.72), (-.08, 1.24, .28), .0085); X = f.x + .36; q = F.__new__(F); q.x, q.y, q.z = X, f.y, f.z
back = box(q, (0, .86, -.40 - 0), (.235, .36, .055), .05, rx=-.18); wing = box(q, (0, 1.08, -.38), (.225, .10, .13), .05, rx=-.18); wing = smax(wing, -box(q, (0, 1.06, -.26), (.165, .30, .16), .06, rx=-.18), .03); seat = box(q, (0, .50, -.10), (.235, .07, .28), .06); bol = smin(box(q, (.225, .56, -.12), (.035, .10, .28), .03), box(q, (-.225, .56, -.12), (.035, .10, .28), .03), .01)
d = smin(smin(smin(back, seat, .06), wing, .05), bol, .05); d = d + .004 * np.cos(np.clip(X, -.16, .16) * 90) * (np.abs(X) < .16); sculpt('body', 'seat', f, d, 5200, lambda V, N: (np.abs(V[:, 0] + .36) < .165).astype(float))
for s in (1, -1): tube('body', 'bred', [(-.36 + s * .075, 1.10, -.375), (-.36 + s * .080, .95, -.310), (-.36 + s * .07, .74, -.240), (-.36 + s * .02, .60, -.190)], .012, 8, 6)

# ------------------------------------------------------------ luz ambiente: raios que saem pelos vidros
def quad(a, b, c, d): o = [Vector(v) for v in (a, b, c, d)]; return o
for q in ((( -.9, .30, -1.6), (.9, .30, -1.6), (.9, .93, -1.45), (-.9, .93, -1.45)), ((-.9, .3, 1.5), (.9, .3, 1.5), (.9, .30, -1.6), (-.9, .30, -1.6)), ((-.9, .3, 1.2), (.9, .3, 1.2), (.9, .905, 1.12), (-.9, .905, 1.12)), ((-.66, 1.40, .30), (.66, 1.40, .30), (.62, 1.40, -1.5), (-.62, 1.40, -1.5)), ((.9, .30, 1.2), (.9, .30, -1.6), (.86, .92, -1.6), (.86, .92, 1.2)), ((-.9, .30, 1.2), (-.9, .30, -1.6), (-.86, .92, -1.6), (-.86, .92, 1.2)), ((.86, .9, -.62), (.86, .9, -.80), (.60, 1.38, -.80), (.60, 1.38, -.62)), ((-.86, .9, -.62), (-.86, .9, -.80), (-.60, 1.38, -.80), (-.60, 1.38, -.62))): OCC.append(quad(*q))
VV, TT = [], []; o = 0
for p in PARTS:
    p['P'] = p['xf'](p['V']) if p['xf'] else p['V']; e = 1e-3; p['Q'] = (p['xf'](p['V'] + p['N'] * e) - p['P']) / e if p['xf'] else p['N']; VV.append(p['P']); TT.append(p['I'] + o); o += len(p['V'])
for q in OCC: VV.append(A([list(v) for v in q])); TT.append(A([[0, 1, 2], [0, 2, 3]]) + o); o += 4
bvh = BVHTree.FromPolygons(np.concatenate(VV).tolist(), np.concatenate(TT).tolist()); NR = 34; k = np.arange(NR) + .5; u = k / NR; a = k * 2.39996; D = np.stack([np.cos(a) * np.sqrt(u), np.sin(a) * np.sqrt(u), np.sqrt(1 - u)], 1)
for p in PARTS:
    n = len(p['V']); L = np.empty(n); up = rng.random(n) * 6.283
    for i in range(n):
        N = p['Q'][i]; B = frame(N); c, s = math.cos(up[i]), math.sin(up[i]); dirs = np.stack([D[:, 0] * c - D[:, 1] * s, D[:, 0] * s + D[:, 1] * c, D[:, 2]], 1) @ B.T; P = Vector(p['P'][i] + N * .0025); t = 0.
        for v in dirs: h = bvh.ray_cast(P, Vector(v), 3.2); t += (1. if v[1] > 0 else .42) if h[0] is None else .10 + .10 * min(h[3], .6)
        L[i] = t / NR
    # alisa o ruido dos raios pela malha
    for _ in range(5):
        S, C = L.copy(), np.ones(n)
        for a_, b_ in ((0, 1), (1, 2), (2, 0)): np.add.at(S, p['I'][:, a_], L[p['I'][:, b_]]); np.add.at(C, p['I'][:, a_], 1); np.add.at(S, p['I'][:, b_], L[p['I'][:, a_]]); np.add.at(C, p['I'][:, b_], 1)
        L = S / C
    p['L'] = L
print('luz pronta', round(time.time() - t0, 1), 's; media', np.mean(np.concatenate([p['L'] for p in PARTS])))

# ------------------------------------------------------------ junta por peca e material e grava
G = {}
for p in PARTS: G.setdefault((p['node'], p['mat']), []).append(p)
buf = bytearray(); meta = []
for (node, m), L in G.items():
    V, N = (np.concatenate([p[k] for p in L]) for k in (('P', 'Q') if node == 'body' else ('V', 'N'))); I = []; o = 0
    for p in L: I.append(p['I'] + o); o += len(p['V'])
    I = np.concatenate(I).ravel(); c = (V.max(0) + V.min(0)) / 2; s = max(1e-6, float((V.max(0) - V.min(0)).max()) / 2); q = np.zeros((len(V), 4), np.int16); q[:, :3] = np.round((V - c) / s * 32767)
    nn = np.zeros((len(V), 4), np.int8); nn[:, :3] = np.round(N * 127); col = np.zeros((len(V), 4), np.uint8); col[:, 0] = np.clip(np.sqrt(np.concatenate([p['L'] for p in L])) * 255, 0, 255); col[:, 1] = np.concatenate([p['cav'] for p in L]) * 255; col[:, 2] = np.concatenate([p['mask'] for p in L]) * 255
    e = dict(n=node, m=m, c=[round(float(x), 6) for x in c], s=round(s, 7), o=len(buf), v=len(V), i=len(I), w=int(len(V) > 65535)); buf += q.tobytes() + nn.tobytes() + col.tobytes() + I.astype(np.uint32 if e['w'] else np.uint16).tobytes(); buf += b'\0' * (-len(buf) % 4); meta.append(e)
out = os.path.join(ROOT, 'assets', 'cabin.js'); open(out, 'w').write('// gerado por tools/build_cabin.py\nRALI.CABIN=' + json.dumps(dict(hub=HUB.tolist(), tilt=TILT, r=RW, wrist=(W + wax * .036).tolist(), con=C0.tolist(), parts=meta), separators=(',', ':')) + ';\nRALI.CABIN.data="' + base64.b64encode(bytes(buf)).decode() + '";\n')
print(sum(e['v'] for e in meta), 'vertices', sum(e['i'] for e in meta) // 3, 'triangulos', os.path.getsize(out) // 1024, 'KB', round(time.time() - t0, 1), 's')
