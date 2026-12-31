"""Carroceria dos tres carros. Executado por build_assets.py (usa Builder, mat, etc. de la).

Coordenadas: x = lado, l = frente positiva, z = altura. No Blender a frente e -Y.
Todos os pontos nascem no "espaco padrao" (o do hatch); warp() leva para a forma de cada carro.
O espaco padrao vai junto em C1/C2, e o jogo desenha pintura, farois e danos nele.
UV: u = zona, v = altura na zona. Zonas: 1 lateral, 2 capo/teto/tampa, 3 coluna, 4 borracha, 5 para-brisa, 6 vidro de tras, 7 vidro lateral
"""
WHEELS = [(1.28, 0.8), (-1.27, 0.8)]
WR = 0.33
AR, AZ = .392, WR + .045   # caixa de roda
PART = dict(mirL=1, mirR=2, wing=3, split=4, pod=5, skirtL=9, skirtR=10, front=11, rear=12)


def curve(keys, x):
    """interpolacao suave (Hermite monotona) de uma tabela [(x, y), ...] em ordem crescente"""
    if x <= keys[0][0]:
        return keys[0][1]
    if x >= keys[-1][0]:
        return keys[-1][1]
    n = len(keys)
    i = next(k for k in range(n - 1) if keys[k + 1][0] >= x)
    d = lambda k: (keys[k + 1][1] - keys[k][1]) / (keys[k + 1][0] - keys[k][0])
    def slope(k):
        if k <= 0:
            return d(0)
        if k >= n - 1:
            return d(n - 2)
        a, b = d(k - 1), d(k)
        return 0.0 if a * b <= 0 else 2 * a * b / (a + b)
    (x0, y0), (x1, y1) = keys[i], keys[i + 1]
    h, t = x1 - x0, (x - x0) / (x1 - x0)
    return (y0 * (1 + 2 * t) * (1 - t) ** 2 + slope(i) * h * t * (1 - t) ** 2 + y1 * t * t * (3 - 2 * t) - slope(i + 1) * h * t * t * (1 - t))


def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a + (b - a) * t


# ---------------------------------------------------------------- forma padrao
F0, R0, W0, DF, DR, PF, PR = 2.02, -1.98, .872, .56, .34, 3.5, 4.4
RAIL = [(-2.0, .985), (-1.5, .975), (-.9, .950), (-.2, .930), (.6, .915), (1.0, .905), (1.4, .880), (1.75, .822), (2.03, .752)]
BOT = [(-2.0, .300), (-1.75, .225), (-1.2, .195), (1.5, .195), (2.03, .190)]
# quanto a superficie recua em cada altura
FACE_F = [(.18, .085), (.215, .030), (.25, .004), (.30, .0), (.480, .008), (.495, .012), (.508, .034), (.53, .038), (.62, .040), (.70, .050), (.78, .078), (.90, .13)]
FACE_R = [(.20, .11), (.27, .030), (.34, .006), (.50, .0), (.548, .002), (.560, .030), (.585, .036), (.72, .040), (.850, .030), (.868, .032), (.885, .052), (1.0, .085)]
SIDE = [(.19, .060), (.225, .030), (.27, .022), (.34, .046), (.46, .050), (.62, .030), (.762, .004), (.778, .0), (.790, .010), (.86, .020), (.94, .034), (1.0, .046)]
ROLL = .034


def rail(l):
    return curve(RAIL, l)


def outline(a, F, R, W, df, dr, pf, pr, side=None):
    """contorno visto de cima: a de 0 (meio da traseira) a 3 (meio da frente)"""
    if a <= 1:
        t = a * math.pi / 2
        return W * math.sin(t) ** (2 / pr), R + dr - dr * max(0, math.cos(t)) ** (2 / pr)
    if a >= 2:
        t = (3 - a) * math.pi / 2
        return W * math.sin(t) ** (2 / pf), F - df + df * max(0, math.cos(t)) ** (2 / pf)
    return W, side(a - 1) if side else mix(R + dr, F - df, a - 1)


def arc_columns(o, step_end, step_side, n=3000):
    """valores de a com passo quase igual ao longo do contorno"""
    P = [(3 * i / n, *o(3 * i / n)) for i in range(n + 1)]
    out, acc = [0.0], 0
    for p, q in zip(P, P[1:]):
        acc += math.hypot(q[1] - p[1], q[2] - p[2])
        if acc >= (step_side if 1 < q[0] < 2 else step_end):
            out.append(q[0])
            acc = 0
    if 3 - out[-1] < .02:
        out.pop()
    return out + [3.0]


def body_at(a, z, off=0.0, rl=None):
    """ponto da carroceria de baixo no contorno a e altura z"""
    x0, l0 = outline(a, F0, R0, W0, DF, DR, PF, PR)
    f, r = smooth(1.75, 2.45, a), 1 - smooth(.50, 1.15, a)
    zz = z + .020 * l0 * smooth(.45, .75, z)   # o vinco da lateral sobe para tras
    s = curve(SIDE, zz)
    haunch = sum(math.exp(-((l0 - w) / .40) ** 2) for w, _ in WHEELS) * smooth(.30, .55, z) * (1 - .45 * smooth(.82, .95, z))
    s = s * (1 - .55 * min(1, haunch)) - .022 * haunch
    df, dr = curve(FACE_F, z) + off, curve(FACE_R, z) + off
    ds = mix(mix(s, .5 * s + .35 * df, f), .5 * s + .35 * dr, r) + off
    x, l = outline(a, F0 - df, R0 + dr, W0 - ds, DF, DR, PF, PR)
    barrel = 1 - .030 * (l0 / 2) ** 2 - .012 * smooth(1.2, 2, l0)
    return x * barrel, l


def hood_z(x, l, xr):
    """altura do capo, da faixa ao lado da cabine e da tampa"""
    u = min(1, abs(x) / max(xr, 1e-4))
    k = min(1, xr / .70) ** 2
    z = rail(l) + ROLL * .0 + k * curve([(-2, .020), (-1, .030), (.95, .048), (1.6, .040), (2.03, .020)], l) * (1 - u ** 2.4)
    if l > .8:   # capo: ressalto central com vinco e calha junto do para-lama
        m = k * (1 - smooth(1.72, 1.93, l))
        e = mix(.40, .25, smooth(1.0, 1.9, l))
        z += m * (.014 * (1 - smooth(e - .030, e + .010, abs(x))) - .007 * math.exp(-((abs(x) - .665) / .020) ** 2))
    return z


# ---------------------------------------------------------------- cada carro
MODELS = [
    dict(name="car", rear=0, lift=0, rise=1, wing="hatch", pod=True,
         F=(1.02, .30), R=(-1.90, -1.56), W=(.762, .580), zr=[(-1.7, 1.285), (-1.1, 1.348), (-.45, 1.368), (.0, 1.355), (.35, 1.322)], win=(-.29, -.35)),
    dict(name="car1", rear=-.30, lift=0, rise=1, wing="sedan", pod=False,
         F=(1.02, .30), R=(-1.60, -1.02), W=(.762, .572), zr=[(-1.2, 1.300), (-.8, 1.345), (-.35, 1.362), (.0, 1.348), (.35, 1.315)], win=(-.28, -.34)),
    dict(name="car2", rear=-.02, lift=.085, rise=1.10, wing=None, pod=True,
         F=(1.02, .34), R=(-1.92, -1.76), W=(.775, .625), zr=[(-1.85, 1.500), (-1.1, 1.545), (-.45, 1.555), (.0, 1.540), (.40, 1.505)], win=(-.26, -.32)),
]


def warp(m, x, l, z):
    """espaco padrao -> carro m"""
    k = smooth(-1.05, -1.95, l)
    return x, l + m["rear"] * k, .195 + m["lift"] + (z - .195) * m["rise"]


def unwarp_z(m, z):
    return (z - .195 - m["lift"]) / m["rise"] + .195


class CarB(Builder):
    """Builder que tambem guarda o espaco padrao e o numero da peca"""
    def __init__(self, model, part=0):
        super().__init__()
        self.model, self.part, self.c0 = model, part, []

    def quad(self, pts, m, zone, vs):
        """pts no espaco padrao (x, l, z)"""
        w = [warp(self.model, *p) for p in pts]
        self.raw(w, pts, m, zone, vs)

    def raw(self, w, pts, m, zone, vs):
        super().poly([(p[0], -p[1], p[2]) for p in w], m, [((zone + .5) / 10, v) for v in vs])
        self.c0.append([(p[0], p[2], p[1]) for p in pts])

    def poly(self, pts, m, uvs=None, normals=None, color=(1, 1, 1)):
        super().poly(pts, m, uvs, None, color)
        self.c0.append([(p[0], unwarp_z(self.model, p[2]), -p[1]) for p in pts])

    def make(self, name, merge=0.0004, sharp=None):
        c0 = self.c0
        ob = super().make(name)
        me = ob.data
        a, b = me.uv_layers.new(name="C1"), me.uv_layers.new(name="C2")
        a.data.foreach_set("uv", [v for f in c0 for p in f for v in (p[0], p[1])])
        b.data.foreach_set("uv", [v for f in c0 for p in f for v in (p[2], self.part)])
        if merge:
            finish(ob, merge, sharp)
        return ob


def mirror_quads(b, grid, m, zone, v, flip=False):
    """grade [linha][coluna] de pontos no espaco padrao, dos dois lados do carro"""
    for r0, r1, v0, v1 in zip(grid, grid[1:], v, v[1:]):
        for i in range(len(r0) - 1):
            q = [r0[i], r0[i + 1], r1[i + 1], r1[i]]
            for s in (1, -1):
                p = [(s * a[0], a[1], a[2]) for a in q]
                vs = [v0, v0, v1, v1]
                mm, zz = (m(i), zone(i)) if callable(m) else (m, zone)
                b.quad(p if (s > 0) != flip else p[::-1], mm, zz, vs if (s > 0) != flip else vs[::-1])


# ---------------------------------------------------------------- cabine
def cabin_fn(m):
    """superficie da cabine no espaco do proprio carro; h de 0 (base) a 1 (canto do teto)"""
    (fb, ft), (rb, rt), (wb, wt), (bb, bt) = m["F"], m["R"], m["W"], m["win"]
    def at(a, h, inset=0.0, th=0.0):
        F = mix(fb, ft, h) + .030 * math.sin(math.pi * h) - inset
        R = mix(rb, rt, h ** 1.15) - .020 * math.sin(math.pi * h) + inset
        W = mix(wb, wt, h) + .026 * math.sin(math.pi * h) - inset
        rr = .038
        F, R, W = F - rr * 1.6 * (1 - math.cos(th)), R + rr * 1.3 * (1 - math.cos(th)), W - rr * (1 - math.cos(th))
        df, dr = mix(.34, .20, h), mix(.26, .16, h)
        side = lambda t: mix(R + dr, mix(bb, bt, h), t / BP) if t < BP else mix(mix(bb, bt, h), F - df, (t - BP) / (1 - BP))
        x, l = outline(a, F, R, W, df, dr, 2.9, 3.4, side)
        x *= 1 - .035 * smooth(0, 1.6, abs(l + .3)) ** 2
        return x, l, rr * math.sin(th)
    return at


BP = .55
#      vidro de tras        coluna C        janela de tras        coluna B         janela da frente      coluna A        para-brisa
WINS = [(0, .74, 6), (1.13, 1 + BP - .030, 7), (1 + BP + .030, 1.985, 7), (2.40, 3.0, 5)]


def build_cabin_shell(m):
    b = CarB(m)
    at = cabin_fn(m)
    G, FR, DEEP = .0012, .020, .013      # vao, borracha, profundidade do vidro
    base = {}
    def cz(x, l):   # altura da base: acompanha o capo
        l0 = l - m["rear"] * smooth(-1.05, -1.95, l)
        xr = max(rail_x(l0), abs(x) + 1e-3)
        return warp(m, x, l0, hood_z(x, l0, xr))[2] - .010
    def P(a, h, inset=0, th=0):
        x, l, dz = at(a, h, inset, th)
        x0, l0, _ = at(a, 0)
        z = mix(cz(x0, l0), curve(m["zr"], l), h) + dz
        return x, l, z
    # colunas: cada janela tem borda dupla (pintura | borracha | vidro)
    cols = []   # (a, tipo da faixa a direita)
    def span(a0, a1, n, kind):
        for i in range(n):
            cols.append((mix(a0, a1, i / n), kind))
    prev = 0
    for w0, w1, zone in WINS:
        if w0 > prev:
            span(prev, w0, 5, 0)
        fr0, fr1 = (0 if w0 == 0 else .024), (0 if w1 == 3 else .024)
        if fr0:
            cols.append((w0, ("f", zone)))
        span(w0 + fr0, w1 - fr1, 18 if zone != 7 else 12, zone)
        if fr1:
            cols.append((w1 - fr1, ("f", zone)))
        prev = w1
    cols.append((3.0, None))
    H0, H1 = .075, .945
    hs = [0, .04, H0, H0 + .035] + [mix(H0 + .035, H1 - .030, i / 8) for i in range(1, 9)] + [H1, 1]
    kind_r = ["p", "p", "f"] + ["g"] * 8 + ["f", "p"]
    def cell(c, r):
        k = cols[c][1]
        if k == 0 or kind_r[r] == "p":
            return 3
        if isinstance(k, tuple) or kind_r[r] == "f":
            return 4
        return k
    zone_of_win = lambda c: cols[c][1][1] if isinstance(cols[c][1], tuple) else cols[c][1]
    NC, NR = len(cols) - 1, len(hs) - 1
    def V(c, r, z):
        a, h = cols[c][0], hs[r]
        return P(a, h, DEEP if z >= 5 else .004 if z == 4 else 0)
    def put(q, z, vs):
        for s in (1, -1):
            p = [(s * v[0], v[1], v[2]) for v in q]
            c0 = [(x, l - m["rear"] * smooth(-1.05, -1.95, l), unwarp_z(m, zz)) for x, l, zz in p]
            if s < 0:
                p, c0, v2 = p[::-1], c0[::-1], vs[::-1]
            else:
                v2 = vs
            b.raw(p, c0, PAINT, z, v2)
    for c in range(NC):
        for r in range(NR):
            z = cell(c, r)
            q = [V(c, r, z), V(c + 1, r, z), V(c + 1, r + 1, z), V(c, r + 1, z)]
            put(q, z, [hs[r], hs[r], hs[r + 1], hs[r + 1]])
            # degraus entre pintura, borracha e vidro
            if c + 1 < NC and cell(c + 1, r) != z:
                z2 = cell(c + 1, r)
                put([V(c + 1, r, z), V(c + 1, r, z2), V(c + 1, r + 1, z2), V(c + 1, r + 1, z)], 4, [0] * 4)
            if r + 1 < NR and cell(c, r + 1) != z:
                z2 = cell(c, r + 1)
                put([V(c, r + 1, z), V(c + 1, r + 1, z), V(c + 1, r + 1, z2), V(c, r + 1, z2)], 4, [0] * 4)
    # canto arredondado e teto
    ths = [math.radians(t) for t in (0, 16, 32, 48, 64)]
    rows = [[P(a, 1, 0, t) for a, _ in cols] for t in ths]
    for r0, r1 in zip(rows, rows[1:]):
        for c in range(NC):
            put([r0[c], r0[c + 1], r1[c + 1], r1[c]], 2, [1] * 4)
    top = rows[-1]
    fs = [1, .94, .86, .74, .58, .40, .20, 0]
    def roof(i, f):
        x, l, z = top[i]
        k = min(1, x / .45) ** 2
        u = f
        dz = .026 * k * (1 - u ** 2.6) + .020 * x * (1 - f) * k
        dz += .006 * k * (smooth(.05, .30, 1 - f) * (.5 + .5 * math.cos(min(1, abs(x * f - .30) / .05) * math.pi)))
        return x * f, l, z + dz
    for f0, f1 in zip(fs, fs[1:]):
        for c in range(NC):
            put([roof(c, f0), roof(c + 1, f0), roof(c + 1, f1), roof(c, f1)], 2, [1] * 4)
    ob = b.make(m["name"] + "_cab", 0.0003, 28)
    base = [at(a, 0) for a in [3 * i / 600 for i in range(601)]]
    return ob, P, base


RAILX = []


def rail_x(l):
    """meia largura do topo da carroceria em l"""
    if not RAILX:
        for i in range(1201):
            a = 3 * i / 1200
            _, l0 = outline(a, F0, R0, W0, DF, DR, PF, PR)
            RAILX.append(body_at(a, rail(l0), ROLL * .9)[::-1])
    if l <= RAILX[0][0] or l >= RAILX[-1][0]:
        return 0.0
    import bisect
    i = bisect.bisect_left(RAILX, (l, 0))
    (l0, x0), (l1, x1) = RAILX[max(0, i - 1)], RAILX[i]
    return mix(x0, x1, (l - l0) / max(1e-9, l1 - l0))


HIDE = mat("Hide", (1, 0, 1))


def build_lower(m, base):
    """para-choques, laterais, capo, tampa e assoalho: fechada, para os recortes sairem limpos"""
    b = CarB(m)
    cols = arc_columns(lambda a: outline(a, F0, R0, W0, DF, DR, PF, PR), .034, .040)
    rows, vs = [], []
    NZ = 50
    for j in range(NZ + 1):
        rows.append([])
        for a in cols:
            _, l0 = outline(a, F0, R0, W0, DF, DR, PF, PR)
            z0, z1 = curve(BOT, l0), rail(l0) - ROLL
            z = mix(z0, z1, j / NZ)
            x, l = body_at(a, z)
            rows[-1].append((x, l, z))
        vs.append(j / NZ * .9)
    for k in range(1, 7):
        t = k / 6 * math.radians(80)
        rows.append([])
        for a in cols:
            _, l0 = outline(a, F0, R0, W0, DF, DR, PF, PR)
            z = rail(l0) - ROLL + ROLL * math.sin(t)
            x, l = body_at(a, rail(l0) - ROLL + (ROLL * math.sin(t)) * .3, ROLL * (1 - math.cos(t)))
            rows[-1].append((x, l, z))
        vs.append(.9 + .1 * k / 6)
    mirror_quads(b, rows, PAINT, 1, vs)
    # tampo: linhas de l constante, da borda ate o meio. A parte debaixo da cabine sai depois
    top = rows[-1]
    def base_x(l):   # meia largura da cabine nesse ponto (espaco do carro)
        lm = warp(m, 0, l, 0)[1]
        if lm <= base[0][1] or lm >= base[-1][1]:
            return 0.0
        i = next(k for k in range(1, len(base)) if base[k][1] >= lm)
        (xa, la, _), (xb, lb, _) = base[i - 1], base[i]
        return mix(xa, xb, (lm - la) / max(1e-9, lb - la))
    fo, fi = [0, .05, .12, .20, .29, .38, .47, .55, .63, .71, .79, .86, .93, 1], [0, .5, 1]
    inner = [max(0, min(base_x(p[1] + d) for d in (-.025, 0, .025)) - .012) for p in top]
    def cap(i, f, g):
        x, l, z = top[i]
        xi = min(inner[i], x)
        xx = mix(x, xi, f) * (1 - g)
        return xx, l, hood_z(xx, l, x) - (hood_z(x, l, x) - z)
    for f0, f1 in zip(fo, fo[1:]):
        mirror_quads(b, [[cap(i, f0, 0) for i in range(len(top))], [cap(i, f1, 0) for i in range(len(top))]], PAINT, 2, [1, 1])
    for g0, g1 in zip(fi, fi[1:]):
        g = [[cap(i, 1, q) for i in range(len(top))] for q in (g0, g1)]
        mirror_quads(b, g, HIDE, 2, [1, 1])
    bot = rows[0]
    fl = lambda f: [(p[0] * f, p[1], p[2] - .0) for p in bot]
    mirror_quads(b, [fl(1), fl(.5), fl(0)], BLACK, 0, [0, 0, 0], True)
    return b.make(m["name"], 0.0004, None)


def boolean(body, cut):
    md = body.modifiers.new("b", "BOOLEAN")
    md.operation, md.object, md.solver = "DIFFERENCE", cut, "EXACT"
    apply_mods(body)
    bpy.data.objects.remove(cut)


def disc(b, c, r, d, m, seg=24, axis=(0, -1, 0), rim=.0):
    a = Vector(axis).normalized()
    b.tube(c, Vector(c) + a * d, r, r - rim, seg, m, caps=True, smooth=False)


def wing(b, z, l, chord, thick, half, m, tilt=.12, n=12, ny=10):
    """perfil de asa com leve curva para cima no centro"""
    prof = []
    for i in range(n + 1):
        t = i / n
        prof.append((t, thick * 2.6 * (math.sqrt(t) - t) * .9 - .10 * chord * t * (1 - t)))
    prof += [(t, -.12 * thick - .10 * chord * t * (1 - t) - .35 * thick * math.sin(math.pi * t)) for t in [1 - i / n for i in range(1, n)]]
    ct, sn = math.cos(tilt), math.sin(tilt)
    def P(x, p):
        a, h = p[0] * chord, p[1]
        return Vector((x, -(l - a * ct - h * sn), z + a * sn + h * ct + .012 * (1 - (x / half) ** 2)))
    xs = [half * (2 * i / ny - 1) for i in range(ny + 1)]
    for x0, x1 in zip(xs, xs[1:]):
        for i in range(len(prof)):
            j = (i + 1) % len(prof)
            b.poly([P(x0, prof[i]), P(x1, prof[i]), P(x1, prof[j]), P(x0, prof[j])], m)
    for x in (-half, half):
        b.poly([P(x, p) for p in prof], m)


def plate(b, pts, x, t, m):
    """chapa recortada no plano lateral: pts = [(l, z), ...]"""
    A = [Vector((x - t / 2, -l, z)) for l, z in pts]
    B = [Vector((x + t / 2, -l, z)) for l, z in pts]
    b.poly(A, m)
    b.poly(B[::-1], m)
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        b.poly([A[i], B[i], B[j], A[j]], m)


def blob(model, part, c, s, m, power=2.6, shape=None):
    """superelipsoide: caixas arredondadas (retrovisor, entrada de ar)"""
    b = CarB(model, part)
    nu, nv = 20, 12
    e = 2 / power
    f = lambda v: math.copysign(abs(v) ** e, v)
    def P(i, j):
        u, v = 2 * math.pi * i / nu, math.pi * (j / nv - .5)
        q = Vector((s[0] * f(math.cos(v)) * f(math.cos(u)), s[1] * f(math.cos(v)) * f(math.sin(u)), s[2] * f(math.sin(v))))
        return Vector(c) + (shape(q) if shape else q)
    for i in range(nu):
        for j in range(nv):
            b.poly([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], m)
    return b.make("blob", 0.0004, 50)


def build_car(m):
    parts = []
    cab, CP, base = build_cabin_shell(m)
    body = build_lower(m, base)
    Z = lambda z: warp(m, 0, 0, z)[2]       # altura padrao -> carro
    RL = lambda l: warp(m, 0, l, 0)[1]
    # caixas de roda
    cb = CarB(m)
    for l, x in WHEELS:
        for s in (-1, 1):
            cb.tube((s * .56, -l, AZ), (s * 1.3, -l, AZ), AR, AR, 56, BLACK, caps=True, smooth=False)
    boolean(body, cb.make("cut", .0005))
    # tomadas de ar: contornos de cantos redondos
    cb = CarB(m)
    def pocket(pts, y0, y1, r=.022):
        o, n = [], len(pts)
        for i in range(n):
            p, a, c = Vector(pts[i]), Vector(pts[i - 1]), Vector(pts[(i + 1) % n])
            u, w = (a - p).normalized(), (c - p).normalized()
            for k in range(5):
                t = k / 4
                o.append((p + u * r) * (1 - t) ** 2 + p * 2 * t * (1 - t) + (p + w * r) * t * t)
        A, B = [Vector((q.x, y0, Z(q.y))) for q in o], [Vector((q.x, y1, Z(q.y))) for q in o]
        cb.poly(A, BLACK)
        cb.poly(B[::-1], BLACK)
        for i in range(len(o)):
            j = (i + 1) % len(o)
            cb.poly([A[i], B[i], B[j], A[j]], BLACK)
    pocket([(-.44, .275), (.44, .275), (.53, .455), (-.53, .455)], -2.3, -1.86, .035)
    pocket([(-.33, .575), (.33, .575), (.37, .655), (-.37, .655)], -2.3, -1.89, .020)
    for s in (-1, 1):
        q = [(s * .60, .275), (s * .735, .30), (s * .755, .445), (s * .655, .455)]
        pocket(q if s > 0 else q[::-1], -2.3, -1.66, .022)
        q = [(s * .52, .375), (s * .70, .375), (s * .72, .465), (s * .52, .465)]
        pocket(q if s > 0 else q[::-1], -RL(-1.86), 2.6, .018)
    boolean(body, cb.make("cut2", .0005))
    import bmesh
    names = [q.name for q in body.data.materials]
    bm = bmesh.new()
    bm.from_mesh(body.data)
    hi = names.index("Hide")
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index == hi], context="FACES")
    bm.to_mesh(body.data)
    bm.free()
    body.data.polygons.foreach_set("use_smooth", [True] * len(body.data.polygons))
    body.data.set_sharp_from_angle(angle=math.radians(32))
    parts += [body, cab]
    bpy.context.view_layer.update()
    def hit(o, d):
        best = None
        for ob in (body, cab):
            ok, p, n, _ = ob.ray_cast(Vector(o), Vector(d))
            if ok and (best is None or (p - Vector(o)).length < (best - Vector(o)).length):
                best = p
        return best if best else Vector(o)
    side = lambda s, l, z: hit((s * 2, -l, z), (-s, 0, 0))
    down = lambda x, l: hit((x, -l, 2.4), (0, 0, -1))
    front = lambda x, z: hit((x, -3, z), (0, 1, 0))
    back = lambda x, z: hit((x, 3, z), (0, -1, 0))

    b = CarB(m)
    # retrovisores
    mz, ml = Z(1.0) + .02, .60
    for s, id in ((1, "mirL"), (-1, "mirR")):
        parts.append(blob(m, PART[id], (s * .925, -ml, mz), (.100, .050, .056), PAINT, 4.2, lambda q: Vector((q.x, q.y + .20 * abs(q.x), q.z * (1 - .9 * (q.x * s + .1))))))
        e = CarB(m, PART[id])
        e.box((s * .925, -ml + .060, mz), (.155, .006, .080), GLASS)
        e.tube((s * .735, -ml + .02, mz - .075), (s * .86, -ml + .01, mz - .030), .018, .014, 8, BLACK)
        parts.append(e.make("mirx", .0004, 32))
    # entrada de ar do teto
    q = down(0, .02)
    parts.append(blob(m, 0, (0, .06, q.z + .018), (.150, .200, .050), PAINT, 3.2, lambda v: Vector((v.x * (1 - .8 * max(0, v.y)), v.y, v.z * (1 - 2.2 * max(0, v.y))))))
    b.box((0, -.138, q.z + .026), (.235, .014, .048), BLACK)
    # para-lamas: aba larga que nasce da lataria
    fb = CarB(m)
    for s in (-1, 1):
        for lw, _ in WHEELS:
            N, rows = 56, []
            zlow = Z(.215)
            for i in range(N + 1):
                a = math.radians(-24 + 228 * i / N)
                def at(r): return lw + r * math.cos(a), max(AZ + r * math.sin(a), zlow)
                def bx(r):
                    v = abs(side(s, *at(r)).x)
                    return v if .6 < v < 1.2 else .84
                up = max(0, math.sin(a))
                R = .468 + .018 * up
                b0 = bx(R)
                rows.append([(s * x, *at(r)) for r, x in [(R + .012, b0 - .010), (R, b0 + .004), (R - .010, b0 + .016), (.440, max(b0 + .022, .914)), (.424, .926), (AR + .010, .931), (AR, .927), (AR - .004, .915), (AR - .002, .70)]])
            for r0, r1 in zip(rows, rows[1:]):
                for k in range(len(r0) - 1):
                    q = [r0[k], r0[k + 1], r1[k + 1], r1[k]]
                    q = q if s < 0 else q[::-1]
                    fb.raw(q, [(p[0], p[1], unwarp_z(m, p[2])) for p in q], PAINT if k < 6 else BLACK, 1, [.5] * 4)
    parts.append(fb.make("flare", .0004, 38))
    for s in (-1, 1):
        # soleira
        e = CarB(m, PART["skirtL" if s > 0 else "skirtR"])
        plate(e, [(.84, Z(.165)), (.84, Z(.235)), (-.83, Z(.235)), (-.83, Z(.165))], s * .862, .05, BLACK)
        e.box((s * .895, 0, Z(.172)), (.09, 1.64, .012), BLACK)
        parts.append(e.make("skirt", .0004, 32))
        for l, _ in WHEELS:   # para-barros
            b.box((s * .815, -(l - .475), Z(.245)), (.22, .010, .25), BLACK, Matrix.Rotation(-.10, 3, "X"))
        for x in (.12, .30, .48):   # difusor
            plate(b, [(RL(-1.70), Z(.20)), (RL(-1.99), Z(.215)), (RL(-2.0), Z(.315)), (RL(-1.83), Z(.33))], s * x, .012, BLACK)
        q = down(s * .44, 1.72)   # travas do capo
        disc(b, q - Vector((0, 0, .003)), .020, .014, RIM, 14, (0, 0, 1))
        # limpadores, deitados no vidro
        w0, w1 = down(s * .16 - .30, .985), down(s * .16 + .16, .80)
        b.tube(w0 + Vector((0, 0, .010)), w1 + Vector((0, 0, .012)), .008, .005, 6, BLACK)
        # saidas de ar do capo
        V = [(.33, 1.30), (.335, 1.10), (.50, 1.06), (.61, 1.13), (.57, 1.26)]
        P = [down(s * x, l) + Vector((0, 0, .003)) for x, l in V]
        b.poly(P if s > 0 else P[::-1], BLACK)
        for i in range(5):
            b.tube(P[i] + Vector((0, 0, .002)), P[(i + 1) % 5] + Vector((0, 0, .002)), .007, .007, 6, BLACK)
        for k in range(3):
            l = 1.245 - k * .050
            a, c = down(s * .345, l), down(s * (.575 - .010 * k), l - .02)
            w = c - a
            b.box((a + c) / 2 + Vector((0, 0, .013)), (abs(w.x) * .96, .032, .005), BLACK, Matrix.Rotation(s * -math.atan2(w.z, abs(w.x)), 3, "Y") @ Matrix.Rotation(.50, 3, "X"))
        for k in range(5):   # respiro atras da roda da frente
            p = side(s, .735, Z(.43 + k * .046))
            b.box(p + Vector((s * .002, 0, 0)), (.022, .095 - .010 * k, .010), BLACK, Matrix.Rotation(.30, 3, "X"))
        # macanetas
        for l in (-.17, -.72):
            p = side(s, l, Z(.845))
            b.box(p + Vector((s * .006, 0, 0)), (.022, .150, .020), BLACK)
        # laminas na ponta do para-choque
        e = CarB(m, PART["front"])
        for i in range(6):
            l0, l1 = 1.68 + i * .042, 1.68 + (i + 1) * .042
            zf = lambda l: Z(.485 - .45 * (l - 1.66))
            pa, pb = side(s, l0, zf(l0)), side(s, l1, zf(l1))
            wd = lambda l: .010 + .055 * math.sin(math.pi * min(1, max(0, (l - 1.66) / .30))) ** .7
            Q = [Vector((pa.x - s * .01, -l0, zf(l0))), Vector((pa.x + s * wd(l0), -l0, zf(l0) + .010)), Vector((pb.x + s * wd(l1), -l1, zf(l1) + .010)), Vector((pb.x - s * .01, -l1, zf(l1)))]
            Q2 = [v - Vector((0, 0, .007)) for v in Q]
            e.poly(Q, BLACK)
            e.poly(Q2[::-1], BLACK)
            e.poly([Q[1], Q2[1], Q2[2], Q[2]], BLACK)
        for k in range(3):
            e.box((s * .685, -1.70, Z(.325 + k * .040)), (.13, .02, .007), BLACK, Matrix.Rotation(.35, 3, "X"))
        parts.append(e.make("can", .0004, 32))
    # grades
    e = CarB(m, PART["front"])
    for k in range(4):
        e.box((0, -1.885, Z(.305 + k * .040)), (1.04, .022, .008), BLACK, Matrix.Rotation(.35, 3, "X"))
    for i in range(13):
        e.box((-.48 + i * .08, -1.875, Z(.365)), (.007, .016, .17), BLACK)
    parts.append(e.make("grade", .0004, 32))
    for i in range(23):
        x = -.341 + i * .031
        b.box((x, -1.915, Z(.615)), (.008, .026, .078), BLACK, Matrix.Rotation(-.25 * (1 if x > 0 else -1), 3, "Z"))
    # farois auxiliares
    if m["pod"]:
        for x, k in ((.375, 0), (.125, 1), (-.125, 2), (-.375, 3)):
            e = CarB(m, PART["pod"] + k)
            g = down(x, 1.68)
            c = Vector((x, -1.70, g.z + .092))
            e.tube(c + Vector((0, .115, 0)), c + Vector((0, .045, 0)), .045, .090, 28, BLACK, caps=True)
            e.tube(c + Vector((0, .045, 0)), c + Vector((0, -.022, 0)), .090, .096, 28, BLACK)
            e.tube(c + Vector((0, -.022, 0)), c + Vector((0, -.030, 0)), .096, .086, 28, RIM)
            e.tube(c + Vector((0, -.020, 0)), c + Vector((0, -.032, 0)), .086, .050, 28, LF, caps=True)
            e.box((x, -1.68, g.z + .006), (.030, .030, .020), BLACK)
            parts.append(e.make("pod", .0004, 32))
    # asa
    e = CarB(m, PART["wing"])
    if m["wing"] == "hatch":
        r = m["R"][1]
        for s in (-1, 1):
            g = down(s * .34, r + .16)
            plate(e, [(r + .22, g.z - .01), (r + .02, g.z + .110), (r - .12, g.z + .110), (r - .03, g.z - .10)], s * .34, .014, BLACK)
            plate(e, [(r + .06, 1.385), (r + .07, 1.480), (r - .02, 1.520), (r - .32, 1.545), (r - .33, 1.45), (r - .22, 1.340), (r - .02, 1.335)], s * .742, .012, BLACK)
        wing(e, 1.455, r + .04, .34, .036, .737, ACCENT, .14)
        wing(e, 1.350, r - .02, .19, .026, .737, BLACK, .26)
    elif m["wing"] == "sedan":
        for s in (-1, 1):
            g = down(s * .46, -1.95)
            plate(e, [(-1.84, g.z - .01), (-1.96, g.z + .235), (-2.12, g.z + .235), (-2.02, g.z - .01)], s * .46, .016, BLACK)
            plate(e, [(-1.86, g.z + .16), (-1.88, g.z + .27), (-2.24, g.z + .33), (-2.25, g.z + .18)], s * .742, .012, BLACK)
        wing(e, g.z + .235, -1.90, .32, .036, .737, ACCENT, .13)
    else:   # utilitario: aerofolio curto no fim do teto
        g = down(0, -1.62)
        wing(e, g.z - .030, -1.62, .24, .026, .56, PAINT, .02)
    parts.append(e.make("wing", .0004, 32))
    # divisor de ar da frente
    e = CarB(m, PART["split"])
    n = 20
    f = lambda x: outline(3 - 0, F0, R0, W0, DF, DR, PF, PR)[1] + .035 - DF * (1 - (1 - min(1, abs(x) / .872) ** PF) ** (1 / PF))
    for i in range(n):
        x0, x1 = -.82 + 1.64 * i / n, -.82 + 1.64 * (i + 1) / n
        up = [(x0, -f(x0), Z(.183)), (x1, -f(x1), Z(.183)), (x1, -1.55, Z(.193)), (x0, -1.55, Z(.193))]
        lo = [(p[0], p[1], p[2] - .012) for p in up]
        e.poly(up, BLACK)
        e.poly(lo[::-1], BLACK)
        e.poly([lo[0], lo[1], up[1], up[0]], BLACK)
    parts.append(e.make("split", .0004, 32))
    # escape, ganchos e antenas
    e = CarB(m, PART["rear"])
    ye = -RL(-1.97)
    e.tube((.30, ye - .15, Z(.262)), (.30, ye + .03, Z(.262)), .046, .046, 20, RIM)
    e.tube((.30, ye + .03, Z(.262)), (.30, ye - .06, Z(.262)), .041, .036, 20, BLACK, caps=True)
    def hook(e, yy, x, z):
        for i in range(18):
            t0, t1 = 2 * math.pi * i / 18, 2 * math.pi * (i + 1) / 18
            e.tube((x + .036 * math.cos(t0), yy, z + .036 * math.sin(t0)), (x + .036 * math.cos(t1), yy, z + .036 * math.sin(t1)), .008, .008, 6, TOW)
    hook(e, back(-.40, Z(.36)).y + .006, -.40, Z(.36))
    parts.append(e.make("esc", .0004, 32))
    e = CarB(m, PART["front"])
    hook(e, front(.575, Z(.36)).y - .006, .575, Z(.36))
    parts.append(e.make("hk", .0004, 32))
    g = down(.30, -.62)
    b.tube(g, g + Vector((.015, .16, .34)), .006, .0025, 6, BLACK)
    g = down(-.24, -.72)
    b.tube(g, g + Vector((0, .03, .08)), .009, .004, 6, BLACK)
    parts.append(b.make("extras", .0004, 32))

    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    car = bpy.context.view_layer.objects.active
    car.name = m["name"]
    return car
