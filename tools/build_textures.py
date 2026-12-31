"""Gera assets/textures.js a partir das fotos em tools/fotos (Poly Haven, CC0): cor + normal + altura.
Uso: blender --background --factory-startup --python tools/build_textures.py"""
import base64, json, os, tempfile
import bpy
import numpy as np

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOTOS = os.path.join(HERE, "tools", "fotos")
S = 1024
# material do jogo: (foto, quanto uniformizar manchas grandes, forca do relevo, saturacao)
SRC = {
    "dirt": ("stony_dirt_path", .75, 1.0, 0.7), "grass": ("leafy_grass", .7, 1.0, 0.75), "rock": ("rock_face_03", .5, 1.0, 0.75), "gravel": ("rocky_gravel", .75, 1.0, 0.3),
    "litter": ("forest_leaves_03", .7, 1.0, 0.9), "wood": ("weathered_brown_planks", .2, 1.0, 0.85), "roof": ("roof_09", .3, 1.0, 1), "bark": ("japanese_hackberry_bark", .5, 1.0, 0.45),
}
fy, fx = np.meshgrid(np.fft.fftfreq(S) * S, np.fft.rfftfreq(S) * S, indexing="ij")


def blur(a, r):
    """desfoque que respeita a repeticao da textura"""
    return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * r / S) ** 2 * (fx ** 2 + fy ** 2)), s=(S, S)).astype(np.float32)


def read(name):
    """linha 0 = topo da foto"""
    im = bpy.data.images.load(os.path.join(FOTOS, name), check_existing=False)
    assert tuple(im.size) == (S, S), (name, tuple(im.size))
    px = np.empty(S * S * 4, np.float32); im.pixels.foreach_get(px); bpy.data.images.remove(im)
    return px.reshape(S, S, 4)[::-1, :, :3].copy()


def jpeg(a, path, q, bw):
    h, w = a.shape[:2]; im = bpy.data.images.new("t", w, h)
    im.colorspace_settings.name = "Non-Color" if bw else "sRGB"; px = np.ones((h, w, 4), np.float32)
    px[..., :3] = a[..., None] if a.ndim == 2 else a; im.pixels.foreach_set(np.clip(px[::-1], 0, 1).ravel()); im.update()
    s = bpy.context.scene; s.render.image_settings.file_format = "JPEG"; s.render.image_settings.quality = q; s.render.image_settings.color_mode = "BW" if bw else "RGB"
    s.view_settings.view_transform = "Raw" if bw else "Standard"
    im.filepath_raw = path; im.file_format = "JPEG"
    im.save_render(path, scene=s) if bw else im.save(filepath=path, quality=q)
    return base64.b64encode(open(path, "rb").read()).decode()


def build(name, tmp):
    foto, even, k, sat = SRC[name]
    C, N, H = read(foto + "_diff_1k.jpg"), read(foto + "_nor_gl_1k.jpg"), read(foto + "_disp_1k.jpg")[..., 0]
    l = C.mean(-1); C = np.clip(C * ((l.mean() / np.maximum(blur(l, 110), .02)) ** even)[..., None], 0, 1)  # tira manchas que denunciam a repeticao
    l = C @ np.array([.3, .6, .1], np.float32); C = np.clip(l[..., None] + (C - l[..., None]) * sat, 0, 1)  # o jogo divide pela cor media: cor forte demais viraria azul nas pedras
    # na foto o eixo Y da normal aponta para cima; no jogo v cresce para baixo
    nx, ny = N[..., 0] * 2 - 1, 1 - N[..., 1] * 2
    nx, ny = (nx - nx.mean()) * k, (ny - ny.mean()) * k
    gy, gx = np.gradient(blur(H, 1.5)); f = lambda a, b: float(np.corrcoef(a.ravel(), b.ravel())[0, 1])
    print("TEX %s relevo x normal: x %.2f y %.2f (positivo = certo) | desvio normal %.3f" % (name, f(nx, -gx), f(ny, -gy), float(np.hypot(nx, ny).mean())), flush=True)
    H = H - blur(H, 140); lo, hi = np.percentile(H, (1, 99)); H = np.clip((H - lo) / (hi - lo), 0, 1)
    lin = np.where(C <= .04045, C / 12.92, ((C + .055) / 1.055) ** 2.4)
    p = os.path.join(tmp, name)
    return [float(x) for x in lin.reshape(-1, 3).mean(0)], jpeg(C, p + "_c.jpg", 84, False), jpeg(np.concatenate([.5 + .5 * nx, .5 + .5 * ny, H]), p + "_n.jpg", 72, True)


with tempfile.TemporaryDirectory() as tmp:
    R = [build(n, tmp) for n in SRC]
d = {"names": list(SRC), "mean": [r[0] for r in R], "c": [r[1] for r in R], "n": [r[2] for r in R]}
p = os.path.join(HERE, "assets", "textures.js")
open(p, "w").write("// Gerado por tools/build_textures.py - nao editar\nwindow.RALI=window.RALI||{};RALI.TEX=" + json.dumps(d) + ";\n")
print("PACK", os.path.getsize(p) // 1024, "KB", [[round(x, 3) for x in m] for m in d["mean"]])
