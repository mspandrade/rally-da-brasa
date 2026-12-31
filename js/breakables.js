// Objetos que quebram na batida: placas, fenos, paineis, bandeiras, fitas, barracas e marcos.
// Cada quebra calcula de uma vez o voo de todos os pedacos; o replay so le esse voo no tempo certo.
(() => {
  const { clamp } = RALI.U, HZ = 30, MAX = HZ * 5, R = Math.random;
  // loss: parte da velocidade que o carro perde; up: quanto sobe; snd: som
  const KIND = {
    sign: { loss: .02, up: 1, snd: 'wood', dust: [.42, .36, .28] }, board: { loss: .018, up: .8, snd: 'wood', dust: [.42, .36, .28] }, hay: { loss: .045, up: .9, snd: 'hay', dust: [.80, .62, .28] },
    barrier: { loss: .022, up: .8, snd: 'pole', dust: null }, flag: { loss: .008, up: .7, snd: 'pole', dust: null }, stake: { loss: .002, up: .8, snd: 'pole', dust: null }, tent: { loss: .05, up: 1.1, snd: 'cloth', dust: null }, km: { loss: .015, up: 1, snd: 'wood', dust: null }
  };
  RALI.makeBreakables = (THREE, W) => {
    const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, ONE = new V3(1, 1, 1), B = { t: 0, live: 0, events: [], list: [], onBreak: null };
    const v = new V3(), w = new V3(), r = new V3(), n = new V3(), j = new V3(), q = new Q4(), q2 = new Q4(), m = new M4(), up = new V3(0, 1, 0), qa = new Q4(), qb = new Q4(), pa = new V3();
    // groups: lista de corpos; cada corpo e uma lista de {im, i} que anda junto. split: vira n pedacos menores (feno)
    B.add = (kind, groups, o = {}) => { const b = { kind, K: KIND[kind], groups, broken: false, ...o }; B.list.push(b); return b; };
    const body = parts => { // caixa que envolve as pecas, no eixo da primeira
      const q0 = new Q4(), s = new V3(), p = new V3(), M = parts.map(a => { const k = new M4(); a.im.getMatrixAt(a.i, k); return k; }); M[0].decompose(p, q0, s); const inv = q0.clone().invert(), box = new THREE.Box3();
      parts.forEach((a, k) => { const g = a.im.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; for (let i = 0; i < 8; i++) box.expandByPoint(v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(M[k]).applyQuaternion(inv)); });
      const c = box.getCenter(new V3()).applyQuaternion(q0), half = box.getSize(new V3()).multiplyScalar(.5), T = new M4().compose(c, q0, ONE).invert(); return { c, q: q0, half, parts: parts.map((a, k) => ({ ...a, M0: M[k], rel: T.clone().multiply(M[k]) })) };
    };
    // voo com quiques: 8 cantos contra o relevo
    const fly = (b, vel, spin) => {
      const p = b.c.clone(), h = b.half, k2 = Math.max((h.x * h.x + h.y * h.y + h.z * h.z) * .55, .012), F = new Float32Array(MAX * 7), H = 1 / (HZ * 3); q.copy(b.q); let calm = 0, i = 0;
      for (; i < MAX; i++) {
        F.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], i * 7); if (calm > 8) { i++; break; }
        for (let s = 0; s < 3; s++) {
          vel.y -= 9.8 * H; vel.multiplyScalar(1 - .12 * H); spin.multiplyScalar(1 - .5 * H); p.addScaledVector(vel, H); q2.set(spin.x * H / 2, spin.y * H / 2, spin.z * H / 2, 0).multiply(q); q.set(q.x + q2.x, q.y + q2.y, q.z + q2.z, q.w + q2.w).normalize();
          let deep = 0;
          for (let c = 0; c < 8; c++) {
            r.set(c & 1 ? h.x : -h.x, c & 2 ? h.y : -h.y, c & 4 ? h.z : -h.z).applyQuaternion(q); const y = W.height(p.x + r.x, p.z + r.z) + .02, d = y - p.y - r.y; if (d <= 0) continue; deep = Math.max(deep, d);
            W.normal(p.x + r.x, p.z + r.z, n); w.crossVectors(spin, r).add(vel); const vn = w.dot(n); if (vn >= 0) continue;
            j.crossVectors(r, n); const J = -vn * (vn < -1.2 ? 1.28 : 1) / (1 + j.lengthSq() / k2); w.addScaledVector(n, -vn); const vt = w.length(), f = vt > 1e-3 ? Math.min(J * .6, vt * .5) / vt : 0;
            j.copy(n).multiplyScalar(J).addScaledVector(w, -f); vel.add(j); spin.addScaledVector(v.crossVectors(r, j), 1 / k2);
          }
          if (deep) { p.y += deep * .7; spin.multiplyScalar(1 - 4 * H); vel.multiplyScalar(1 - 2.2 * H); } const sl = spin.length(); if (sl > 22) spin.multiplyScalar(22 / sl);
        }
        calm = vel.lengthSq() < .06 && spin.lengthSq() < .25 ? calm + 1 : 0;
      }
      return { F, N: i };
    };
    B.fly = fly; const hide = new M4().makeScale(0, 0, 0);
    B.hit = (b, car) => { // quebra e devolve a perda de velocidade
      if (b.broken) return 0; b.broken = true; const K = b.K, sp = Math.hypot(car.vel.x, car.vel.z), ev = { b, me: car.id === 0, t: B.live, on: false, end: false, bodies: [], x: 0, y: 0, z: 0, sp, dx: car.vel.x, dz: car.vel.z };
      const gs = b.groups.map(body); let list = gs;
      if (b.split) { // o feno se desfaz em quatro blocos
        const o = gs[0]; ev.gone = o.parts; list = b.split.map((parts, k) => { const off = new V3(k & 1 ? .5 : -.5, k & 2 ? .5 : -.5, (R() - .5) * .3).multiply(o.half), s = .5 + R() * .08; return { c: off.applyQuaternion(o.q).add(o.c), q: o.q.clone(), half: o.half.clone().multiplyScalar(s), parts: parts.map((a, i) => ({ ...a, M0: hide, rel: new M4().makeScale(s, s, s).multiply(o.parts[i].rel) })) }; });
      }
      for (const g of list) {
        const push = .35 + R() * .45, sx = g.c.x - car.pos.x, sz = g.c.z - car.pos.z, l = Math.hypot(sx, sz) || 1, side = (1 + sp * .10) * (.6 + R() * .8);
        const vel = new V3(car.vel.x * push + sx / l * side, Math.min((1.2 + sp * .16) * K.up * (.7 + R() * .7), 7), car.vel.z * push + sz / l * side), ax = new V3(car.vel.z, 0, -car.vel.x).normalize().multiplyScalar(Math.min(sp * .5, 11) * (R() < .8 ? 1 : -1) * (.5 + R() * .7)); ax.y += (R() - .5) * Math.min(sp * .5, 10);
        ev.bodies.push({ ...g, ...fly(g, vel, ax) }); ev.x += g.c.x / list.length; ev.y += g.c.y / list.length; ev.z += g.c.z / list.length;
      }
      B.events.push(ev); return K.loss;
    };
    const intact = ev => { for (const g of ev.bodies) for (const a of g.parts) { a.im.setMatrixAt(a.i, a.M0); a.im.instanceMatrix.needsUpdate = true; } if (ev.gone) for (const a of ev.gone) { a.im.setMatrixAt(a.i, a.M0); a.im.instanceMatrix.needsUpdate = true; } ev.b.onFall?.(false); };
    B.step = dt => { B.live += dt; B.t = B.live; };
    B.update = () => {
      for (const ev of B.events) {
        const f = (B.t - ev.t) * HZ; if (f < 0) { if (ev.on) { ev.on = ev.end = false; intact(ev); } continue; }
        if (!ev.on) { ev.on = true; if (ev.gone) for (const a of ev.gone) { a.im.setMatrixAt(a.i, hide); a.im.instanceMatrix.needsUpdate = true; } ev.b.onFall?.(true); if (f < HZ * .25) B.onBreak?.(ev); } else if (ev.end && f >= MAX) continue;
        ev.end = f >= MAX;
        for (const g of ev.bodies) { const u = clamp(f, 0, g.N - 1), i = Math.min(Math.floor(u), g.N - 2) * 7, k = u - i / 7, F = g.F; pa.set(F[i] + (F[i + 7] - F[i]) * k, F[i + 1] + (F[i + 8] - F[i + 1]) * k, F[i + 2] + (F[i + 9] - F[i + 2]) * k); qa.set(F[i + 3], F[i + 4], F[i + 5], F[i + 6]).slerp(qb.set(F[i + 10], F[i + 11], F[i + 12], F[i + 13]), k); m.compose(pa, qa, ONE); for (const a of g.parts) { a.im.setMatrixAt(a.i, r4.multiplyMatrices(m, a.rel)); a.im.instanceMatrix.needsUpdate = true; } }
      }
    };
    const r4 = new M4();
    B.rewind = t => { for (let i = B.events.length - 1; i >= 0; i--) { const ev = B.events[i]; if (ev.t <= t) continue; if (ev.on) intact(ev); ev.b.broken = false; B.events.splice(i, 1); } B.t = B.live = t; };
    B.reset = () => { for (const ev of B.events) { intact(ev); ev.b.broken = false; } B.events.length = 0; B.t = B.live = 0; };
    return B;
  };
})();
