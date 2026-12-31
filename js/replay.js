// Replay: grava a corrida inteira e reproduz com cameras de TV.
(() => {
  const { clamp, lerp } = RALI.U, HZ = 20, F = 23;
  RALI.makeReplay = (THREE, W, flora) => {
    const tr = W.track, R = { data: [], n: 0, cars: [], t: 0 }; let acc = 0;
    R.begin = cars => { R.cars = cars; R.data = cars.map(() => new Float32Array(F * HZ * 60)); R.tm = []; R.n = 0; acc = 1; };
    R.record = dt => {
      acc += dt * HZ; if (acc < 1) return; acc = Math.min(acc - 1, 1); const o = R.n * F; if (R.n > HZ * 60 * 25) return;
      R.cars.forEach((c, k) => {
        let d = R.data[k]; if (o + F > d.length) { d = new Float32Array(d.length * 2); d.set(R.data[k]); R.data[k] = d; }
        const p = c.pos, q = c.q; d.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w, c.steer, c.rpm, c.slip, c.inp.throttle, (c.brk ? 1 : 0) + (c.gear + 1) * 2, c.dirt.value, c.vl], o);
        c.wheels.forEach((w, i) => { d[o + 14 + i] = w.len; d[o + 18 + i] = (w.on ? 1 : 0) + (w.surf ? 2 : 0) + (w.pud ? 4 : 0); }); d[o + 22] = c.prog;
      }); R.tm[R.n] = RALI.brk.live; R.n++;
    };
    R.cut = n => { R.n = n; acc = 1; };
    R.dur = () => Math.max(0, (R.n - 1) / HZ);
    const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), P = new THREE.Vector3(), POS = RALI.CAR.WPOS;
    R.apply = (t, dt) => {
      const f = clamp(t * HZ, 0, R.n - 1.001), i = Math.floor(f), u = f - i; RALI.brk.t = lerp(R.tm[i], R.tm[i + 1] ?? R.tm[i], u);
      R.cars.forEach((c, k) => {
        c.dents.at(RALI.brk.t); const d = R.data[k], a = i * F, b = a + F, far = Math.hypot(d[b] - d[a], d[b + 2] - d[a + 2]) > 6, v = far ? 0 : u, L = j => lerp(d[a + j], d[b + j], v);
        c.pos.set(L(0), L(1), L(2)); c.vel.set((d[b] - d[a]) * HZ, (d[b + 1] - d[a + 1]) * HZ, (d[b + 2] - d[a + 2]) * HZ); if (far) c.vel.set(0, 0, 0);
        c.q.copy(qa.set(d[a + 3], d[a + 4], d[a + 5], d[a + 6]).slerp(qb.set(d[b + 3], d[b + 4], d[b + 5], d[b + 6]), v)); c.steer = L(7); c.rpm = L(8); c.slip = L(9); c.inp.throttle = d[a + 10]; const e = Math.round(d[a + 11]); c.brk = !!(e & 1); c.gear = (e >> 1) - 1; c.dirt.value = d[a + 12]; c.vl = L(13); c.speed = c.vel.length(); c.prog = L(22); c.ground = 0; c.shift = 0;
        c.wheels.forEach((w, j) => { w.len = L(14 + j); const s = d[a + 18 + j]; const base = Math.floor(s) & 7; w.on = !!(base & 1); w.surf = base & 2 ? 1 : 0; w.pud = !!(base & 4); w.slip = c.slip; if (w.on) c.ground++; w.spin += c.vl / RALI.CAR.WR * dt; P.set(POS[j][0], RALI.CAR.ATT - w.len - RALI.CAR.WR, POS[j][1]).applyQuaternion(c.q).add(c.pos); w.x = P.x; w.y = P.y; w.z = P.z; });
        c.loc.i = tr.W(Math.round(((c.prog % tr.L) + tr.L) % tr.L / tr.ds)); c.snap();
      });
    };
    // cameras de TV ao longo da pista: do lado de fora das curvas, livres de arvores
    // cada candidata recebe nota pelo tanto de arvore entre ela e o trecho que vai filmar
    const spots = [], blockers = (x, z, s) => { let n = 0; for (const d of [-70, -45, -22, 0, 22]) { const q = tr.at(s + d), l = Math.hypot(q.x - x, q.z - z), m = Math.ceil(l / 4); let hit = false; for (let i = 0; i < m && !hit; i++) { const u = i / m, a = x + (q.x - x) * u, b = z + (q.z - z) * u; flora.near(a, b, o => { if (o.b && o.r < .2) return; if (Math.hypot(o.x - a, o.z - b) < o.r + (i < 3 ? 2.6 : 1.5)) hit = true; }); if (W.height(a, b) > lerp(W.height(x, z) + 2, q.y + .8, u)) hit = true; } if (hit) n++; } return n; };
    for (let s0 = 25, k = 0; s0 < tr.L - 30; s0 += 82, k++) {
      const kk = tr.kw[tr.W(Math.round(s0 / tr.ds))], out = Math.abs(kk) > .004 ? -Math.sign(kk) : k % 2 ? 1 : -1, high = [1.2, 3.2, 1.8, 5][k % 4]; let best = null, bn = 99;
      for (const s of [s0, s0 + 12, s0 - 12, s0 + 24]) for (const side of [out, -out]) for (const lat of [9.5, 12, 15]) { if (bn === 0) break; const p = tr.at(s, side * lat); if (W.roadDist(p.x, p.z) < 8 || W.height(p.x, p.z) < .4) continue; const n = blockers(p.x, p.z, s) + (side === out ? 0 : .4); if (n < bn) { bn = n; best = { s, x: p.x, z: p.z, y: W.height(p.x, p.z) + high, n }; } }
      if (best && bn < 2.5) spots.push(best);
    }
    R.spot = prog => { const s = ((prog % tr.L) + tr.L) % tr.L; let b = spots[0], bd = 1e9; for (const p of spots) { let d = p.s - s; if (d > tr.L / 2) d -= tr.L; if (d < -tr.L / 2) d += tr.L; const e = d > -30 ? Math.abs(d - 12) : 500 - d; if (e < bd) { bd = e; b = p; } } return b; };
    R.spots = spots; return R;
  };
})();
