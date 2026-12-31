# Desenha a letra do jogo ("Boleia") e grava em assets/fonte.css. Uso: python tools/build_font.py
# Letra de carroceria de caminhao: condensada, cantos cortados e um bico de losango no meio das hastes.
import struct, base64, os
H, S, T, W, SB = 700, 132, 112, 430, 30      # altura, haste, barra, largura, folga lateral
CO, CI, SP = 96, 34, 26                      # corte de fora, corte de dentro, bico
M = H // 2; G = {}

def area(p): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))
def cw(p): return p if area(p) < 0 else p[::-1]
def ccw(p): return cw(p)[::-1]
class Box:  # moldura de cantos cortados; k: quais cantos cortar (tl,tr,br,bl)
    def __init__(s, x0, x1, y0, y1, k=(1, 1, 1, 1), co=CO, ci=CI, st=S, t=T):
        def pts(x0, x1, y0, y1, c):
            a, b, d, e = [c * v for v in k]
            return dict(TL1=(x0, y1 - a), TL2=(x0 + a, y1), TR1=(x1 - b, y1), TR2=(x1, y1 - b), BR1=(x1, y0 + d), BR2=(x1 - d, y0), BL1=(x0 + e, y0), BL2=(x0, y0 + e))
        s.o = pts(x0, x1, y0, y1, co); s.i = pts(x0 + st, x1 - st, y0 + t, y1 - t, ci); s.st = st; s.x0, s.x1, s.y0, s.y1 = x0, x1, y0, y1
    ORD = ['TL1', 'TL2', 'TR1', 'TR2', 'BR1', 'BR2', 'BL1', 'BL2']
    def ring(s): return [cw([s.o[k] for k in s.ORD]), ccw([s.i[k] for k in s.ORD])]
    def arc(s, a, b, start, end):  # traco de a ate b no sentido do relogio; start/end: pares (fora, dentro)
        i, j = s.ORD.index(a), s.ORD.index(b); n = [s.ORD[(i + k) % 8] for k in range((j - i) % 8 + 1)]
        return [cw([start[0]] + [s.o[k] for k in n] + [end[0], end[1]] + [s.i[k] for k in n[::-1]] + [start[1]])]
def rect(x0, y0, x1, y1): return [cw([(x0, y0), (x0, y1), (x1, y1), (x1, y0)])]
def poly(*p): return [cw(list(p))]
def spur(x, d, y=M, h=46): return poly((x - d * 6, y + h), (x + d * SP, y), (x - d * 6, y - h))
def foot(x, y, up, w=S, l=1, r=1, f=20, h=64):  # ponta da haste que abre
    s = 1 if up else -1; return poly((x - f * l, y), (x + w + f * r, y), (x + w, y + s * h), (x, y + s * h))
def stem(x, y0=0, y1=H, b=1, t=1, sl=1, sr=0, w=S):
    g = rect(x, y0, x + w, y1)
    if b: g += foot(x, y0, 1, w)
    if t: g += foot(x, y1, 0, w)
    if sl: g += spur(x, -1)
    if sr: g += spur(x + w, 1)
    return g
def term(x, y, s, w=S, f=22, h=56):  # final de traco, virado para cima (s=1) ou para baixo (-1)
    return poly((x - f * .4, y), (x + w + f * .4, y), (x + w, y - s * h), (x, y - s * h))
def shift(g, dx, dy=0): return [[(x + dx, y + dy) for x, y in c] for c in g]
def turn(g, w=W, h=H): return [[(w - x, h - y) for x, y in c] for c in g]
def put(ch, g, w=W, l=SB, r=SB):
    for c in ch: G[c] = (shift(g, l), w + l + r)

def O(w=W): return Box(0, w, 0, H).ring() + spur(0, -1) + spur(w, 1)
def C(w=W, a=462, b=238):
    B = Box(0, w, 0, H); return B.arc('BR1', 'TR2', ((w, b), (w - S, b)), ((w, a), (w - S, a))) + spur(0, -1) + term(w - S, b, 1) + term(w - S, a, -1)
put('O', O()); put('0', O())
put('Q', O() + poly((210, 190), (300, 190), (470, -84), (340, -84)))
put('C', C())
put('G', C() + rect(W - S, 90, W, 330) + rect(222, 232, W + 14, 340))
A = Box(0, W, 0, H + 200, co=150, ci=70)
A = Box(0, W, -400, H, co=132, ci=56)
arch = A.arc('TL1', 'TR2', ((0, 0), (S, 0)), ((W, 0), (W - S, 0)))
put('A', arch + foot(0, 0, 1) + foot(W - S, 0, 1) + rect(60, 168, W - 60, 268) + spur(0, -1) + spur(W, 1))
put('B', Box(0, W - 18, M - T // 2, H, (0, 1, 1, 0)).ring() + Box(0, W, 0, M + T // 2, (0, 1, 1, 0)).ring() + rect(-20, 0, 40, 64) + rect(-20, H - 64, 40, H) + spur(0, -1), W)
put('D', Box(0, W, 0, H, (0, 1, 1, 0)).ring() + poly((-24, 0), (60, 0), (60, 74), (0, 74)) + poly((-24, H), (60, H), (60, H - 74), (0, H - 74)) + spur(0, -1) + spur(W, 1), W, SB + 10)
def serif(x, y, up, d=1): s = 1 if up else -1; return poly((x - 46, y), (x + 12, y), (x + 12, y + s * (T + 46)), (x - 26, y + s * T), (x - 46, y + s * T))
E3 = stem(0) + rect(0, H - T, 366, H) + serif(366, H, 0) + rect(0, M - 50, 300, M + 50) + poly((262, M + 78), (306, M + 78), (306, M - 78), (262, M - 78), (240, M - 40), (240, M + 40))
put('F', E3, 372, SB + 10, 16); put('E', E3 + rect(0, 0, 376, T) + serif(378, 0, 1), 386, SB + 10, 18)
put('H', stem(0, sr=0) + stem(W - S, sl=0, sr=1) + rect(60, M - 52, W - 60, M + 52), W, SB + 10, SB + 10)
put('I', stem(0, sr=1), S, SB + 12, SB + 12)
def Uu(w=W): B = Box(0, w, 0, H + 400); return B.arc('BR1', 'BL2', ((w, H), (w - S, H)), ((0, H), (S, H)))
put('U', Uu() + foot(0, H, 0) + foot(W - S, H, 0) + spur(0, -1) + spur(W, 1), W, SB + 8, SB + 8)
Jj = Box(0, 390, 0, H + 400); put('J', Jj.arc('BR1', 'BL2', ((390, H), (390 - S, H)), ((0, 224), (S, 224))) + term(0, 224, 1) + foot(390 - S, H, 0) + spur(390, 1), 390, 18, SB + 8)
put('K', stem(0) + poly((100, 262), (W - 146, H), (W + 14, H), (W + 14, H - 40), (212, 330), (100, 300)) + poly((150, 400), (250, 440), (W + 24, 34), (W + 24, 0), (W - 126, 0)), W, SB + 10, 14)
put('L', stem(0) + rect(0, 0, 360, T) + serif(364, 0, 1), 372, SB + 10, 14)
MW = 590
put('M', stem(0, t=0) + stem(MW - S, t=0, sl=0, sr=1) + poly((-20, H), (150, H), (MW / 2, 372), (MW - 150, H), (MW + 20, H), (MW + 20, H - 40), (MW - S, H - 90), (MW - S, H - 180), (MW / 2 + 40, 150), (MW / 2 - 40, 150), (S, H - 180), (S, H - 90), (-20, H - 40)), MW, SB + 10, SB + 10)
put('W', turn(G['M'][0], G['M'][1]), G['M'][1], 0, 0)
put('N', stem(0, t=0) + stem(W - S, b=0, sl=0, sr=1) + poly((-20, H), (S + 14, H), (W - 60, 210), (W, 0), (W - S - 10, 0), (60, 470), (-20, H - 40)), W, SB + 10, SB + 10)
Pp = stem(0) + Box(0, W, 262, H, (0, 1, 1, 0)).ring()
put('P', Pp, W, SB + 10, 22)
put('R', Pp + poly((170, 330), (300, 330), (W + 24, 30), (W + 24, 0), (W - 132, 0)), W, SB + 10, 18)
def half(w=W, y0=M - 52, y1=H, a=476):  # metade de cima do S: do final a direita, por cima, ate a barra do meio
    B = Box(0, w, y0, y1, t=104, co=92); return B.arc('BL2', 'TR2', ((w - 90, y0), (w - 90, y0 + 104)), ((w, a), (w - S, a)))
def Ss():
    B = Box(0, W, M - 52, H, t=T - 8, co=92); up = [cw([(W, 480), B.o['TR2'], B.o['TR1'], B.o['TL2'], B.o['TL1'], B.o['BL2'], B.o['BL1'], (W - 90, M - 52), (W - 90, M + 52), B.i['BL1'], B.i['BL2'], B.i['TL1'], B.i['TL2'], B.i['TR1'], B.i['TR2'], (W - S, 480)])] + term(W - S, 480, -1)
    return up + turn(up)
put('S', Ss())
put('T', stem(149, t=0, sl=1, sr=1) + rect(0, H - T, W, H) + poly((-10, H), (40, H), (40, H - T), (20, H - T), (-10, H - T - 50)) + poly((W + 10, H), (W - 40, H), (W - 40, H - T), (W - 20, H - T), (W + 10, H - T - 50)), W, 14, 14)
V = poly((-22, H), (S + 22, H), (S + 14, H - 50), (W / 2, 210), (W - S - 14, H - 50), (W - S - 22, H), (W + 22, H), (W + 6, H - 60), (W / 2 + 66, 0), (W / 2 - 66, 0), (-6, H - 60))
put('V', V, W, 18, 18)
put('X', poly((-16, H), (S + 14, H), (W + 16, 0), (W - S - 14, 0)) + poly((W + 16, H), (W - S - 14, H), (-16, 0), (S + 14, 0)) + spur(110, -1) + spur(W - 110, 1), W, 18, 18)
put('Y', stem(149, 0, 330, t=0, sl=0) + poly((-20, H), (S + 14, H), (W / 2, 420), (W - S - 14, H), (W + 20, H), (W + 8, H - 50), (149 + S, 270), (149, 270), (-8, H - 50)), W, 14, 14)
put('Z', rect(0, H - T, W, H) + rect(0, 0, W, T) + poly((W, H - 40), (W, H - T - 30), (152, 60), (0, 40), (0, T + 30), (W - 152, H - 60)) + poly((-6, H), (60, H), (60, H - T), (26, H - T), (-6, H - T - 48)) + poly((W + 6, 0), (W - 60, 0), (W - 60, T), (W - 26, T), (W + 6, T + 48)), W, 24, 24)
# algarismos: todos da mesma largura
put('1', stem(166, t=0, sl=0, sr=1) + poly((166, H), (298, H), (298, H - 90), (180, H - 190), (56, H - 190), (56, H - 120), (110, H - 96)) + rect(70, 0, 394, 92))
B2 = Box(0, W, 250, H, co=92); put('2', [cw([(0, 476), B2.o['TL1'], B2.o['TL2'], B2.o['TR1'], B2.o['TR2'], (W, 392), (182, T), (W, T), (W, 0), (0, 0), (0, 128), (W - S, 440), B2.i['TR2'], B2.i['TR1'], B2.i['TL2'], B2.i['TL1'], (S, 476)])] + term(0, 476, -1) + poly((W + 8, 0), (W - 60, 0), (W - 60, T), (W - 26, T), (W + 8, T + 44)))
B3 = Box(0, W, M - 52, H, t=T - 8, co=92); t3 = [cw([(0, 490), B3.o['TL1'], B3.o['TL2'], B3.o['TR1'], B3.o['TR2'], (W, M + 40), (W - 40, M), (W - 60, M - 52), (130, M - 52), (130, M + 52), B3.i['BR2'], B3.i['BR1'], B3.i['TR2'], B3.i['TR1'], B3.i['TL2'], B3.i['TL1'], (S, 490)])]
put('3', t3 + [[(x, H - y) for x, y in c][::-1] for c in t3] + term(0, 490, -1) + term(0, 210, 1))
put('4', rect(238, 0, 238 + S, H) + foot(238, 0, 1) + rect(0, 150, W + 6, 150 + T) + poly((238, H), (320, H), (320, H - 60), (140, 240), (0, 240), (0, 262)))
B5 = Box(0, W, 0, 452); put('5', rect(0, 330, S, H) + rect(0, H - T, 392, H) + serif(392, H, 0) + [cw([(20, 452), B5.o['TR1'], B5.o['TR2'], B5.o['BR1'], B5.o['BR2'], B5.o['BL1'], B5.o['BL2'], (0, 214), (S, 214), B5.i['BL2'], B5.i['BL1'], B5.i['BR2'], B5.i['BR1'], B5.i['TR2'], B5.i['TR1'], (20, 340)])] + term(0, 214, 1))
six = Box(0, W, 0, 436).ring() + Box(0, W, 0, H).arc('BL2', 'TR2', ((0, 90), (S, 90)), ((W, 500), (W - S, 500))) + term(W - S, 500, -1) + spur(0, -1)
put('6', six); put('9', turn(six))
put('7', rect(0, H - T, W, H) + poly((W, H), (W, H - T - 20), (250, 0), (104, 0), (W - 160, H - 90)) + poly((-6, H), (60, H), (60, H - T), (26, H - T), (-6, H - T - 56)))
put('8', Box(14, W - 14, M - 48, H, co=88).ring() + Box(0, W, 0, M + 56, co=92).ring())
# sinais
D = 66
def dia(x, y, r=D): return poly((x - r, y), (x, y + r), (x + r, y), (x, y - r))
put(' ', [], 170, 0, 0); put('\u00a0', [], 170, 0, 0)
put('.', dia(D, D), 2 * D, 18, 18); put('·', dia(D, M), 2 * D, 24, 24); put('•◆', dia(110, M, 110), 220, 40, 40)
comma = dia(D, D) + poly((40, 60), (D * 2, D), (60, -110), (10, -110)); put(',', comma, 2 * D, 18, 18)
put(':', dia(D, D + 40) + dia(D, 480), 2 * D, 18, 18); put(';', comma + dia(D, 480), 2 * D, 18, 18); put('…', dia(D, D) + dia(D + 170, D) + dia(D + 340, D), 340 + 2 * D, 18, 18)
put('!', poly((0, H), (S + 8, H), (104, 220), (36, 220)) + dia(70, D), 140, 26, 26)
q = [cw([(0, 490), (0, H - CO), (CO, H), (W - 40 - CO, H), (W - 40, H - CO), (W - 40, 400), (261, 290), (261, 220), (129, 220), (129, 340), (W - 40 - S, 450), (W - 40 - S, H - T - 34), (W - 74 - S, H - T), (S + 34, H - T), (S, H - T - 34), (S, 490)])]; put('?', q + dia(195, D) + term(0, 490, -1), W - 40, 20, 20)
put('-', rect(0, M - 52, 210, M + 52), 210, 24, 24); put('\u2013\u2212', rect(0, M - 50, W, M + 50)); put('—', rect(0, M - 46, 640, M + 46), 640)
put('+', rect(20, M - 52, W - 20, M + 52) + rect(W / 2 - 56, M - 195, W / 2 + 56, M + 195)); put('/', poly((0, -40), (110, -40), (330, H + 40), (220, H + 40)), 330, 6, 6)
par = poly((190, H + 60), (60, H + 60), (0, H - 60), (0, 60), (60, -60), (190, -60), (120, 80), (120, H - 80)); put('(', par, 190, 24, 6); put(')', turn(par, 190), 190, 6, 24)
ap = poly((0, H), (120, H), (90, H - 220), (30, H - 220)); put("'’‘", ap, 120, 14, 14); put('"“”', ap + shift(ap, 150), 270, 14, 14)
def small(g, k=.52, y=330): return [[(x * k, y + v * k) for x, v in c] for c in g]
put('º', small(Box(0, W, 0, H, st=150, t=130).ring()) + rect(0, 222, 224, 284), 224, 16, 16); put('ª', small(arch + rect(60, 168, W - 60, 288)) + rect(0, 222, 224, 284), 224, 16, 16)
put('°', Box(0, 220, 480, H, co=60, ci=20, st=70, t=66).ring(), 220, 16, 16)
pc = Box(0, 236, 380, H, co=60, ci=20, st=78, t=74).ring(); put('%', pc + shift(pc, 324, -380) + poly((110, 0), (210, 0), (450, H), (350, H)), 560)
put('&', Box(30, 360, 330, H, co=84, st=110, t=96).ring() + Box(0, 390, 0, 420, co=92, st=126, t=106).ring() + poly((250, 260), (360, 260), (520, 0), (390, 0)), 500, 22, 10)
put('×', poly((40, 520), (112, 592), (W - 40, 272), (W - 112, 200)) + poly((40, 272), (112, 200), (W - 40, 520), (W - 112, 592)))
ar = poly((330, 610), (430, 610), (600, M), (430, 90), (330, 90), (440, M - 60), (440, M + 60)) + rect(0, M - 56, 480, M + 56); put('→', ar, 600); put('←', turn(ar, 600), 600)
chv = poly((0, 610), (120, 610), (280, M), (120, 90), (0, 90), (150, M)); put('›', chv, 280); put('‹', turn(chv, 280), 280)
va = poly((M - 60, 0), (M + 60, 0), (M + 60, 420), (M - 60, 420)) + poly((90, 340), (90, 440), (M, H), (H - 90, 440), (H - 90, 340), (M + 60, 460), (M - 60, 460)); put('↑', shift(va, -90), 520); put('↓', shift([[(x, H - y) for x, y in c][::-1] for c in va], -90), 520)
# acentos, centrados na letra
ACC = {'´': poly((-20, 750), (60, 750), (130, 880), (0, 880)), '`': poly((20, 750), (-60, 750), (-130, 880), (0, 880)), '^': poly((-140, 750), (-50, 750), (0, 806), (50, 750), (140, 750), (44, 884), (-44, 884)), '~': poly((-150, 760), (-150, 830), (-90, 878), (-30, 878), (50, 826), (90, 826), (150, 880), (150, 806), (90, 756), (30, 756), (-50, 808), (-90, 808)), '¨': dia(-84, 816, 58) + dia(84, 816, 58), 'ç': poly((-40, 40), (50, 40), (50, -34), (110, -76), (110, -140), (50, -190), (-90, -190), (-90, -120), (0, -120), (20, -100), (-40, -60))}
for base, k, out in [('A', '´', 'Á'), ('A', '`', 'À'), ('A', '^', 'Â'), ('A', '~', 'Ã'), ('E', '´', 'É'), ('E', '^', 'Ê'), ('I', '´', 'Í'), ('O', '´', 'Ó'), ('O', '^', 'Ô'), ('O', '~', 'Õ'), ('U', '´', 'Ú'), ('U', '¨', 'Ü'), ('C', 'ç', 'Ç')]:
    g, w = G[base]; G[out] = (g + shift(ACC[k], w / 2 + (12 if base == 'E' else 0)), w)
for c in list(G):
    if c.isalpha() and c.lower() != c and len(c.lower()) == 1: G[c.lower()] = G[c]
G['.notdef'] = (Box(0, 300, 0, H).ring(), 360)

# ---------------------------------------------------------------- arquivo TrueType
names = ['.notdef'] + sorted(c for c in G if c != '.notdef'); glyf, loca, hm, box = b'', [0], [], [9e9, 9e9, -9e9, -9e9]; mxp = mxc = 0; tot = 0
for n in names:
    g, adv = G[n]; g = [[(round(x), round(y)) for x, y in c] for c in g]; g = [[p for i, p in enumerate(c) if p != c[i - 1]] for c in g]; lsb = 0
    if g:
        X = [p[0] for c in g for p in c]; Y = [p[1] for c in g for p in c]; b = (min(X), min(Y), max(X), max(Y)); lsb = b[0]; box = [min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3])]
        d = struct.pack('>hhhhh', len(g), *b); e = -1; fl = xs = ys = b''; px = py = 0
        for c in g: e += len(c); d += struct.pack('>H', e)
        for i, (x, y) in enumerate(p for c in g for p in c): fl += bytes([0x41 if i == 0 else 1]); xs += struct.pack('>h', x - px); ys += struct.pack('>h', y - py); px, py = x, y
        d += struct.pack('>H', 0) + fl + xs + ys; d += b'\0' * (-len(d) % 4); glyf += d; mxp = max(mxp, len(X)); mxc = max(mxc, len(g))
    loca.append(len(glyf)); hm.append((round(adv), lsb)); tot += adv
n = len(names); cps = [(ord(c), i) for i, c in enumerate(names) if i]; seg = []
for c, i in cps:
    if seg and c == seg[-1][1] + 1 and i - c == seg[-1][2]: seg[-1][1] = c
    else: seg.append([c, c, i - c])
seg.append([0xffff, 0xffff, 1]); k = len(seg); p2 = 1; sel = 0
while p2 * 2 <= k: p2 *= 2; sel += 1
sub = struct.pack('>HHHHHHH', 4, 16 + 8 * k, 0, 2 * k, 2 * p2, sel, 2 * k - 2 * p2) + b''.join(struct.pack('>H', s[1]) for s in seg) + b'\0\0' + b''.join(struct.pack('>H', s[0]) for s in seg) + b''.join(struct.pack('>H', s[2] & 0xffff) for s in seg) + b'\0\0' * k
cmap = struct.pack('>HHHHLHHL', 0, 2, 0, 3, 20, 3, 1, 20) + sub
ASC, DESC = 900, -200; av = max(a for a, _ in hm)
name = b''; rec = []; 
for i, s in [(1, 'Boleia'), (2, 'Regular'), (3, 'Boleia Rali Vale Verde'), (4, 'Boleia'), (5, 'Version 1.0'), (6, 'Boleia')]: b = s.encode('utf-16-be'); rec.append(struct.pack('>HHHHHH', 3, 1, 0x409, i, len(b), len(name))); name += b
TB = {
    'OS/2': struct.pack('>HhHHHhhhhhhhhhhh10sLLLL4sHHHhhhHHLLhhHHH', 4, round(tot / n), 900, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0, bytes(10), 7, 0, 0, 0, b'VALE', 0x40, 32, min(0xffff, cps[-1][0]), ASC, DESC, 0, ASC, -DESC, 1, 0, H, H, 0, 32, 1),
    'cmap': cmap, 'glyf': glyf, 'head': struct.pack('>LLLLHHQQhhhhHHhhh', 0x10000, 0x10000, 0, 0x5F0F3CF5, 3, 1000, 3800000000, 3800000000, *box, 0, 8, 2, 1, 0),
    'hhea': struct.pack('>LhhhHhhhhhhhhhhhH', 0x10000, ASC, DESC, 0, av, 0, 0, box[2], 1, 0, 0, 0, 0, 0, 0, 0, n), 'hmtx': b''.join(struct.pack('>Hh', *h) for h in hm),
    'loca': b''.join(struct.pack('>L', v) for v in loca), 'maxp': struct.pack('>LHHHHHHHHHHHHHH', 0x10000, n, mxp, mxc, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0),
    'name': struct.pack('>HHH', 0, len(rec), 6 + 12 * len(rec)) + b''.join(rec) + name, 'post': struct.pack('>LLhhLLLLL', 0x30000, 0, -100, 50, 0, 0, 0, 0, 0)}
def chk(b): b += b'\0' * (-len(b) % 4); return sum(struct.unpack('>%dL' % (len(b) // 4), b)) & 0xffffffff
tg = sorted(TB); p2 = 1; sel = 0
while p2 * 2 <= len(tg): p2 *= 2; sel += 1
off = 12 + 16 * len(tg); hdr = struct.pack('>LHHHH', 0x10000, len(tg), p2 * 16, sel, len(tg) * 16 - p2 * 16); body = b''
for t in tg: b = TB[t]; hdr += struct.pack('>4sLLL', t.encode(), chk(b), off + len(body), len(b)); body += b + b'\0' * (-len(b) % 4)
f = bytearray(hdr + body); adj = (0xB1B0AFBA - chk(bytes(f))) & 0xffffffff; i = struct.unpack('>L', hdr[12 + 16 * tg.index('head') + 8:][:4])[0]; f[i + 8:i + 12] = struct.pack('>L', adj)
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
open(os.path.join(here, 'assets', 'fonte.css'), 'w').write("/* gerado por tools/build_font.py */\n@font-face{font-family:Boleia;src:url(data:font/ttf;base64," + base64.b64encode(bytes(f)).decode() + ") format('truetype');font-display:block}\n")
print(n, 'letras,', len(f), 'bytes')
