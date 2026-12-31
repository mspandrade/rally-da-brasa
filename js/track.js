// Tracado: spline fechada, curvatura, perfil e notas de navegacao.
(() => {
  const { clamp, smooth } = RALI.U;
  const CTRL = RALI.STAGE.ctrl;
  const STEP = 2;

  RALI.buildTrack = natural => {
    const n = CTRL.length, dense = [];
    for (let i = 0; i < n; i++) {
      const p = [-1, 0, 1, 2].map(k => CTRL[(i + k + n) % n]);
      const d = (a, b) => Math.pow(Math.hypot(a[0] - b[0], a[1] - b[1]), .5); // Catmull-Rom centripeta
      const t0 = 0, t1 = d(p[0], p[1]), t2 = t1 + d(p[1], p[2]), t3 = t2 + d(p[2], p[3]);
      for (let j = 0; j < 200; j++) {
        const t = t1 + (t2 - t1) * j / 200, q = [];
        for (let c = 0; c < 2; c++) {
          const A1 = ((t1 - t) * p[0][c] + (t - t0) * p[1][c]) / (t1 - t0), A2 = ((t2 - t) * p[1][c] + (t - t1) * p[2][c]) / (t2 - t1);
          const A3 = ((t3 - t) * p[2][c] + (t - t2) * p[3][c]) / (t3 - t2);
          const B1 = ((t2 - t) * A1 + (t - t0) * A2) / (t2 - t0), B2 = ((t3 - t) * A2 + (t - t1) * A3) / (t3 - t1);
          q.push(((t2 - t) * B1 + (t - t1) * B2) / (t2 - t1));
        }
        dense.push(q);
      }
    }
    let L = 0; const acc = [0];
    for (let i = 1; i <= dense.length; i++) { const a = dense[i - 1], b = dense[i % dense.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); acc.push(L); }
    const N = Math.round(L / STEP), ds = L / N;
    const x = new Float32Array(N), z = new Float32Array(N), y = new Float32Array(N), tx = new Float32Array(N), tz = new Float32Array(N), k = new Float32Array(N);
    for (let i = 0, j = 0; i < N; i++) {
      const s = i * ds; while (acc[j + 1] < s) j++;
      const f = (s - acc[j]) / (acc[j + 1] - acc[j]), a = dense[j], b = dense[(j + 1) % dense.length];
      x[i] = a[0] + (b[0] - a[0]) * f; z[i] = a[1] + (b[1] - a[1]) * f;
    }
    const W = i => ((i % N) + N) % N;
    const blur = (a, r) => {
      const o = new Float32Array(N); let w = 0; const g = [];
      for (let j = -r; j <= r; j++) { const v = Math.exp(-4.5 * j * j / (r * r)); g.push(v); w += v; }
      for (let i = 0; i < N; i++) { let v = 0; for (let j = -r; j <= r; j++) v += a[W(i + j)] * g[j + r]; o[i] = v / w; }
      return o;
    };
    for (let i = 0; i < N; i++) {
      const a = W(i - 1), b = W(i + 1), l = Math.hypot(x[b] - x[a], z[b] - z[a]);
      tx[i] = (x[b] - x[a]) / l; tz[i] = (z[b] - z[a]) / l;
    }
    for (let i = 0; i < N; i++) { // k > 0: curva para a esquerda (sentido de +X local)
      const a = W(i - 1), b = W(i + 1);
      k[i] = (tz[a] * tx[b] - tx[a] * tz[b]) / (2 * ds);
    }
    const ks = blur(k, 8), kw = blur(k, 22);
    // altura: terreno natural suavizado + ondulacoes + lombadas de salto nas retas
    let h = new Float32Array(N);
    for (let i = 0; i < N; i++) h[i] = Math.max(4.5, natural(x[i], z[i]));
    h = blur(h, 60);
    const ka = blur(ks.map(Math.abs), 45), jumps = [];
    [...ka.keys()].sort((a, b) => ka[a] - ka[b]).forEach(i => {
      if (jumps.length < 7 && i > 90 && i < N - 60 && jumps.every(j => Math.min(W(i - j), W(j - i)) * ds > 380)) jumps.push(i);
    });
    for (let i = 0; i < N; i++) {
      const s = i * ds; let v = h[i];
      v += (RALI.STAGE.tar ? .35 : 1) * (.13 * Math.sin(s * 2 * Math.PI / (L / Math.round(L / 27))) + .025 * Math.sin(s * 2 * Math.PI / (L / Math.round(L / 11))));
      for (const j of jumps) { let d = W(i - j); if (d > N / 2) d -= N; d *= ds; v += 1.3 * Math.exp(-(d * d) / (d < 0 ? 210 : 130)); }
      y[i] = v;
    }
    // notas do navegador
    const notes = []; let i0 = -1;
    for (let i = 0; i <= N; i++) {
      const on = i < N && Math.abs(ks[i]) > .0075 && (i0 < 0 || Math.sign(ks[i]) === Math.sign(ks[i0]));
      if (on && i0 < 0) i0 = i;
      if (!on && i0 >= 0) {
        let mx = 0, ang = 0;
        for (let j = i0; j < i; j++) { mx = Math.max(mx, Math.abs(ks[j])); ang += ks[j] * ds; }
        if (Math.abs(ang) > .22) {
          const R = 1 / mx, sev = R < 26 ? 1 : R < 36 ? 2 : R < 50 ? 3 : R < 72 ? 4 : R < 105 ? 5 : 6;
          notes.push({ i: i0, end: i, dir: Math.sign(ang), sev, long: (i - i0) * ds > 110 });
        }
        i0 = -1; if (i < N && Math.abs(ks[i]) > .0075) i0 = i;
      }
    }
    for (const j of jumps) notes.push({ i: W(j - 6), end: j, jump: true });
    notes.sort((a, b) => a.i - b.i);

    const T = { N, ds, L, x, y, z, tx, tz, k: ks, kw, jumps, notes, W, HALF: 5 };
    // projeta (px,pz) perto do indice hint. devolve indice, posicao fracionaria e desvio lateral (+ = esquerda)
    T.locate = (px, pz, hint, out = {}) => {
      let best = 1e18, bi = 0;
      if (hint == null) { for (let i = 0; i < N; i += 4) { const d = (x[i] - px) ** 2 + (z[i] - pz) ** 2; if (d < best) { best = d; bi = i; } } hint = bi; best = 1e18; }
      for (let j = -14; j <= 14; j++) { const i = W(hint + j), d = (x[i] - px) ** 2 + (z[i] - pz) ** 2; if (d < best) { best = d; bi = i; } }
      const dx = px - x[bi], dz = pz - z[bi];
      out.i = bi; out.s = (bi + clamp((dx * tx[bi] + dz * tz[bi]) / ds, -.6, .6)) * ds;
      out.lat = dx * tz[bi] - dz * tx[bi]; out.dist = Math.sqrt(best);
      return out;
    };
    // ponto na pista: s em metros, lat para a esquerda
    T.at = (s, lat = 0) => {
      const f = ((s / ds) % N + N) % N, i = Math.floor(f) % N, j = (i + 1) % N, u = f - Math.floor(f);
      const X = x[i] + (x[j] - x[i]) * u, Z = z[i] + (z[j] - z[i]) * u;
      return { x: X + tz[i] * lat, z: Z - tx[i] * lat, y: y[i] + (y[j] - y[i]) * u, yaw: Math.atan2(tx[i], tz[i]), i };
    };
    return T;
  };
})();
