// Matematica, aleatoriedade e ruido.
window.RALI = window.RALI || {};
(() => {
  const U = RALI.U = {};
  U.clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.smooth = (a, b, x) => { const t = U.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  U.angDiff = (a, b) => { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
  U.rng = seed => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const hash = (x, y, s) => {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 974634777) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  // ruido de valor em [-1,1]; per = periodo opcional para texturas que se repetem
  U.noise = (x, y, s = 0, per = 0) => {
    let xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    let x1 = xi + 1, y1 = yi + 1;
    if (per) { xi = ((xi % per) + per) % per; x1 = ((x1 % per) + per) % per; yi = ((yi % per) + per) % per; y1 = ((y1 % per) + per) % per; }
    const a = hash(xi, yi, s), b = hash(x1, yi, s), c = hash(xi, y1, s), d = hash(x1, y1, s);
    return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
  };
  U.fbm = (x, y, oct, s = 0, per = 0) => {
    let a = .5, r = 0, n = 0;
    for (let i = 0; i < oct; i++) { r += a * U.noise(x, y, s + i, per); n += a; a *= .5; x *= 2; y *= 2; per *= 2; }
    return r / n;
  };
  U.ridge = (x, y, oct, s = 0) => {
    let a = .5, r = 0, n = 0, w = 1;
    for (let i = 0; i < oct; i++) {
      let v = 1 - Math.abs(U.noise(x, y, s + i)); v *= v * w; w = U.clamp(v * 1.6, 0, 1);
      r += a * v; n += a; a *= .5; x *= 2.03; y *= 2.03;
    }
    return r / n;
  };
  U.time = t => {
    if (t == null || !isFinite(t)) return '--:--.--';
    const m = Math.floor(t / 60), s = t - m * 60;
    return m + ':' + s.toFixed(2).padStart(5, '0');
  };
})();
