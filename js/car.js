// Fisica do carro (corpo rigido + 4 suspensoes + pneus) e piloto automatico dos rivais.
(() => {
  const { clamp, lerp, angDiff } = RALI.U;
  const MASS = 1230, G = 9.81, COM = .55, WR = .33, LMAX = .45, ATT = .10, KS = 23200, CC = 2700, CR = 3300, POWER = 235000, BASE = 2.55;
  const IX = 1900, IY = 2000, IZ = 750;
  const TOPS = [0, 13, 21, 30, 39.5, 49, 62];
  const WPOS = [[.8, 1.28], [-.8, 1.28], [.8, -1.27], [-.8, -1.27]]; // DE, DD, TE, TD (+X = esquerda)

  RALI.CAR = { COM, WR, WPOS, ATT };
  // Acerto de direcao: angulos de derrapagem (rad) que o carro busca conforme volante, acelerador e freios.
  const H = RALI.HANDLING = { base: .13, gas: .05, trail: .05, hand: .85, k: 3.5, gain: 8, loose: 3.5, help: .62, back: .6, k0: 2.8, k1: 3.3, entry: .5 };
  // Volante de teclado: entra progressivo em alta, cruza o centro depressa e volta sozinho ao soltar.
  RALI.keySteer = (ks, t, dt, sens, c) => {
    const v = Math.max(c.vl, 0), turn = c.spec.turn || 1, into = (H.k0 + H.k1 / (1 + (v / 17) ** 2)) * sens * turn, back = 7.5;
    const rate = t && ks * t < 0 ? back + into : t ? into * (1.25 - .5 * Math.abs(ks)) : back; return ks + clamp(t - ks, -dt * rate, dt * rate);
  };
  RALI.makeVehicle = (THREE, W, flora) => {
    const V3 = THREE.Vector3, tr = W.track;
    const up = new V3(), f = new V3(), l = new V3(), P = new V3(), r = new V3(), v = new V3(), n = new V3(), fd = new V3(), sd = new V3(), F = new V3(), FT = new V3(), T = new V3(), t = new V3(), qi = new THREE.Quaternion(), dq = new THREE.Quaternion();
    const CORNERS = []; for (const x of [-.85, .85]) for (const y of [-.30, .75]) for (const z of [-1.9, 1.95]) CORNERS.push(new V3(y > 0 ? x * .75 : x, y, y > 0 ? z * .55 : z));
    const c = {
      pos: new V3(), q: new THREE.Quaternion(), vel: new V3(), w: new V3(), steer: 0, speed: 0, vl: 0, rpm: 900, gear: 1, slip: 0, air: 0, ground: 4, hit: 0, land: 0, flip: 0,
      inp: { steer: 0, throttle: 0, brake: 0, hand: 0 }, wheels: WPOS.map(() => ({ len: .3, spin: 0, slip: 0, on: false, surf: 0, x: 0, y: 0, z: 0 })), loc: { i: 0, s: 0, lat: 0, dist: 0 }, prog: 0, power: 1, wet: 0, shift: 0, want: 0,
      ay: 0, spec: { power: 1, grip: 1, brake: 1, loose: 1, susp: 0, turn: 1, slide: 1, rear: .58 }, aid: { abs: true, stab: true, help: true, manual: false }
    };
    const surf = d => d < 5.4 ? 0 : 1;

    c.place = (s, lat = 0) => {
      const p = tr.at(s, lat), a = tr.at(s + 1.5), b = tr.at(s - 1.5);
      c.pos.set(p.x, W.height(p.x, p.z) + COM + .06, p.z); c.vel.set(0, 0, 0); c.w.set(0, 0, 0); c.steer = c.ay = 0; c.gear = 1; c.flip = 0;
      const pitch = -Math.atan2(W.height(a.x, a.z) - W.height(b.x, b.z), 3);
      c.q.setFromEuler(new THREE.Euler(pitch, p.yaw, 0, 'YXZ')); tr.locate(p.x, p.z, p.i, c.loc); c.stuck = 0;
    };
    c.yaw = () => { f.set(0, 0, 1).applyQuaternion(c.q); return Math.atan2(f.x, f.z); };

    c.step = dt => {
      const I = c.inp, SP = c.spec, AID = c.aid; up.set(0, 1, 0).applyQuaternion(c.q); f.set(0, 0, 1).applyQuaternion(c.q); l.set(1, 0, 0).applyQuaternion(c.q);
      if (c.boost > 0) c.boost -= dt; const vf = c.vel.dot(f), vs = c.vel.dot(l), sp = c.vel.length(), av = Math.abs(vf);
      // direcao: limite cai com a velocidade e ha contra-esterco automatico
      const max = .15 + .43 / (1 + (av / 11) ** 2), beta = vf > 4 ? Math.atan2(vs, vf) : 0;
      const crab = c.crab || 0, turnIn = I.steer * (1 - ((I.steer > 0 ? c.lockL : c.lockR) || 0)), target = clamp(turnIn * max + (c.pull || 0) + clamp(beta, -.6, .6) * (AID.help ? H.help : .42), -.62, .62);
      c.steer += clamp(target - c.steer, -3.6 * dt, 3.6 * dt);
      // re: freio com o carro parado
      let thr = I.throttle, brk = I.brake, rev = false;
      if (vf < 1.5 && brk > .1 && thr < .1 && !c.hold) { rev = true; thr = brk; brk = 0; } else if (vf < -1 && thr > .1) { brk = thr; thr = 0; }
      let gf = 0;
      if (rev) { gf = vf > -11 ? -5200 * thr : 0; c.gear = 0; }
      else {
        if (c.gear < 1) c.gear = 1;
        if (c.shift > 0) c.shift -= dt;
        else if (AID.manual) { if (c.want) { const g = clamp(c.gear + c.want, 1, 6); if (g !== c.gear && av < TOPS[g] * 1.08) { c.shift = (g > c.gear ? .12 : .08) * (SP.shift ?? 1); c.gear = g; } c.want = 0; } }
        else if (c.gear < 6 && av > TOPS[c.gear] * .97) { c.gear++; c.shift = .14 * (SP.shift ?? 1); }
        else if (c.gear > 1 && av < TOPS[c.gear - 1] * .80) { c.gear--; c.shift = .08 * (SP.shift ?? 1); }
        gf = thr * Math.min(MASS * 8.2 * (c.boost > 0 ? 1.16 : 1), POWER * c.power * SP.power * (1 - (c.weak || 0)) / Math.max(av, 5)) * (c.shift > 0 ? .25 : 1);
        if (AID.manual) { const u = av / TOPS[c.gear]; gf *= u > 1 ? 0 : c.gear > 1 && u < .55 ? .35 + u : 1; }
      }
      const lo = c.gear > 1 ? TOPS[c.gear - 1] * .55 : 0, tgt = c.gear === 0 ? 2500 + av * 350 : 1000 + 6600 * clamp(c.gear === 1 ? av / TOPS[1] : (av - lo) / (TOPS[c.gear] - lo) * .62 + .38, 0, 1.02);
      c.rpm += ((c.hold ? 1200 + I.throttle * 4800 : Math.max(tgt + c.slip * thr * 700, 950)) - c.rpm) * Math.min(1, dt * 11);
      if (c.hold) { gf = 0; brk = 1; }

      const RB = (SP.rear ?? .58) / 2, FB = .5 - RB;
      F.set(0, -MASS * G, 0); T.set(0, 0, 0);
      let on = 0, slipSum = 0; const wasAir = c.air;
      for (let i = 0; i < 4; i++) {
        const w = c.wheels[i], front = i < 2;
        P.set(WPOS[i][0], ATT, WPOS[i][1]).applyQuaternion(c.q).add(c.pos);
        const hg = W.height(P.x, P.z); W.normal(P.x, P.z, n); const cs = up.dot(n);
        const d = cs > .3 ? (P.y - hg) * n.y / cs : 9, len = d - WR; w.on = false;
        if (len < LMAX && cs > .3) {
          on++; w.on = true;
          r.copy(P).addScaledVector(up, -d).sub(c.pos); v.crossVectors(c.w, r).add(c.vel);
          const ve = v.dot(n); let N = KS * (LMAX - len) - (ve > 0 ? CR : CC) * ve; if (len < .15) N += (.15 - len) * 130000 - Math.min(ve, 0) * 3500;
          N = clamp(N, 0, 26000);
          FT.copy(n).multiplyScalar(N);
          const a = front ? c.steer : crab; fd.copy(f).multiplyScalar(Math.cos(a)).addScaledVector(l, Math.sin(a)); fd.addScaledVector(n, -fd.dot(n)).normalize(); sd.crossVectors(n, fd);
          const vl = v.dot(fd), vt = v.dot(sd), wx = c.pos.x + r.x, wz = c.pos.z + r.z; w.x = wx; w.y = c.pos.y + r.y; w.z = wz;
          w.surf = surf(W.roadDist(wx, wz)); const wet = hg < 0, pud = !w.surf && W.puddle(wx, wz); w.pud = pud;
          const mu = RALI.STAGE.mu * SP.grip * (1 - (c.loose || 0)) * (w.surf ? Math.min(.80 * SP.loose, 1) : 1.04) * (wet ? .75 : pud ? .84 : 1) * (front ? 1 : .97), lim = mu * N;
          let fx = gf * (front ? FB : RB);
          const stop = Math.min(1, Math.abs(vl) * MASS / 4 / dt * .4 / Math.max(lim, 1));
          if (brk > 0) fx -= Math.sign(vl) * brk * lim * Math.min(.92 * SP.brake, .96) * stop * (front ? 1 : .8);
          let lat = 1, sl = 0; if (!AID.abs && brk > .8 && av > 4) { lat = front ? .55 : .7; sl = .8; fx *= .86; } // roda travada
          if (I.hand && !front) { fx = -Math.sign(vl) * lim * .55 * stop; lat = .38; sl = Math.min(1, Math.abs(vl) / 8); }
          if (gf === 0) fx -= Math.sign(vl) * Math.min(1, Math.abs(vl) / 3) * N * .035;
          fx -= vl * (w.surf ? 13 : 4) + (wet ? vl * 90 : pud ? vl * 22 : 0);
          const over = Math.abs(gf * (front ? FB : RB)) / Math.max(lim, 1); if (over > .9) sl = Math.max(sl, clamp((over - .9) * 1.5, 0, 1));
          fx = clamp(fx, -lim * .96, lim * .96);
          const sa = Math.atan2(vt, Math.abs(vl) + .8); let fy = -lim * lat * Math.sin(1.42 * Math.atan(8.5 * sa)) * Math.sqrt(1 - .82 * (fx / Math.max(lim, 1)) ** 2);
          const cap = Math.abs(vt) * MASS / 4 / dt * .35; fy = clamp(fy, -cap, cap);
          sl = Math.max(sl, clamp((Math.abs(sa) - .13) * 3.2, 0, 1) * clamp(sp / 6, 0, 1)); w.slip = sl; slipSum += sl;
          FT.addScaledVector(fd, fx).addScaledVector(sd, fy); F.add(FT);
          // forcas do pneu aplicadas um pouco acima do solo: menos capotamento
          const nr = r.clone ? t.copy(r) : t; T.add(v.crossVectors(nr, F2.copy(n).multiplyScalar(N)));
          nr.addScaledVector(up, .30); T.add(v.crossVectors(nr, F2.copy(fd).multiplyScalar(fx).addScaledVector(sd, fy)));
          w.len += (Math.max(len, .06) - w.len) * Math.min(1, dt * 40);
          w.spin += (I.hand && !front ? 0 : vl / WR + sl * thr * 14 * (rev ? -1 : 1)) * dt;
        } else { w.len += (LMAX - w.len) * Math.min(1, dt * 14); w.slip = 0; w.spin += (vf / WR + thr * 20) * dt; }
      }
      c.slip = slipSum / 4; c.ground = on;
      if (on) { if (wasAir > .28 && c.vel.y < -1.5) c.land = Math.max(c.land, Math.min(1, -c.vel.y / 9)); c.air = 0; } else c.air += dt;
      // arrasto e pressao aerodinamica
      F.addScaledVector(c.vel, -sp * .78 * (1 - .42 * (c.draft || 0))); F.addScaledVector(up, -sp * sp * .9 * (on ? 1 : 0));
      // carroceria no chao
      for (const k of CORNERS) {
        r.copy(k).applyQuaternion(c.q); P.copy(r).add(c.pos); const pen = W.height(P.x, P.z) - P.y;
        if (pen > 0) { v.crossVectors(c.w, r).add(c.vel); W.normal(P.x, P.z, n); const vn = v.dot(n), N = clamp(pen * 90000 - vn * 5000, 0, 60000); F2.copy(n).multiplyScalar(N); v.addScaledVector(n, -vn); const s = v.length(); if (s > .05) F2.addScaledVector(v, -Math.min(N * .45, s * 1500) / s); F.add(F2); T.add(t.crossVectors(r, F2)); }
      }
      // estabilidade de guinada
      const wy = c.w.dot(up);
      if (on > 2 && av > 3) {
        const lim = 9.8 / Math.max(av, 4), geo = clamp(vf * Math.tan(c.steer - crab) / BASE, -lim, lim) * 1.05, fast = vf > 0 ? clamp((av - 5) / 6, 0, 1) : 0, turn = SP.turn || 1, slide = SP.slide || 1;
        // aceleracao lateral real: diz quanto a trajetoria ja esta girando
        t.crossVectors(up, c.vel); c.ay += (F.dot(t) / (MASS * Math.max(sp, 3)) - c.ay) * Math.min(1, dt * 22);
        const s = clamp(turnIn + (c.pull || 0) * 3.6 - crab * 9, -1, 1), free = brk > .1 || thr < .1 ? 1 : 0, want = -s * (H.base * turn + (I.hand ? H.hand * clamp(av / 14, .4, 1) : (thr * thr * H.gas * slide + free * H.trail * (turn + slide) / 2) * clamp(24 / av, .45, 1)));
        let fix = (want - clamp(beta, -1.2, 1.2)) * H.k * turn; if (!I.hand && Math.abs(beta) > .25 && fix * beta < 0) fix = clamp(fix, -H.back, H.back); // derrapagem grande: segura o giro e deixa o motor puxar
        if (!I.hand && fix * want > 0 && beta * want >= 0) { const m = H.entry * lim; fix = clamp(fix, -m, m); } // entrada de curva sem tranco em alta
        const goal = c.ay / Math.max(av, 5) - fix, g = I.hand ? H.gain : AID.stab ? H.gain : H.loose;
        T.addScaledVector(up, IY * lerp((geo - wy) * 1.7, (goal - wy) * g, fast));
      } else c.ay = 0;
      c.vel.addScaledVector(F, dt / MASS);
      qi.copy(c.q).invert(); T.applyQuaternion(qi); T.x /= IX; T.y /= IY; T.z /= IZ; T.applyQuaternion(c.q); c.w.addScaledVector(T, dt);
      if (!on) { // no ar o carro tende a se nivelar com a trajetoria
        c.w.multiplyScalar(1 - .9 * dt); t.crossVectors(up, n.set(0, 1, 0)); c.w.addScaledVector(t, (2.2 + 1.2 * SP.susp) * dt);
      }
      if (c.hold) { c.vel.x *= .9; c.vel.z *= .9; }
      const wl = c.w.length(); if (wl > 7) c.w.multiplyScalar(7 / wl);
      c.pos.addScaledVector(c.vel, dt);
      dq.set(c.w.x * dt / 2, c.w.y * dt / 2, c.w.z * dt / 2, 0).multiply(c.q); c.q.x += dq.x; c.q.y += dq.y; c.q.z += dq.z; c.q.w += dq.w; c.q.normalize();
      const gh = W.height(c.pos.x, c.pos.z); if (c.pos.y < gh + .12) { c.pos.y = gh + .12; if (c.vel.y < 0) c.vel.y *= -.1; }
      const B = W.HALF - 40; c.pos.x = clamp(c.pos.x, -B, B); c.pos.z = clamp(c.pos.z, -B, B);
      c.wet = gh < -.2 ? -gh : 0;
      // capotagem: o teto amassa
      c.roofT = (c.roofT || 0) - dt; if (up.y < .25 && c.pos.y < gh + .95 && c.roofT < 0) { const v = Math.abs(c.vel.y) * .7 + sp * .45; if (v > 3.4) { c.roofT = .45; RALI.dent(c, c.pos.x, c.pos.z, 0, 0, Math.min(v, 13), true); c.hit = Math.max(c.hit, .5); } }
      // arvores, pedras e placas
      if (sp > .3) for (const o of [1.05, -1.05]) {
        const cx = c.pos.x + f.x * o, cz = c.pos.z + f.z * o;
        flora.near(cx, cz, s => {
          if (s.b) { // placa, feno, bandeira...: quebra, voa e quase nao segura o carro
            if (s.b.broken || c.hold || Math.hypot(cx - s.x, cz - s.z) >= s.r + .92) return; const loss = RALI.brk.hit(s.b, c); c.vel.multiplyScalar(1 - loss); c.bump = Math.max(c.bump || 0, Math.min(1, loss * 22) * clamp(sp / 20, .2, 1)); return;
          }
          const dx = cx - s.x, dz = cz - s.z, d = Math.hypot(dx, dz), R = s.r + .92; if (d >= R || d < 1e-4) return;
          const nx = dx / d, nz = dz / d; c.pos.x += nx * (R - d); c.pos.z += nz * (R - d);
          const vn = c.vel.x * nx + c.vel.z * nz; if (vn < 0) { RALI.dent(c, cx - nx * .92, cz - nz * .92, nx, nz, -vn); c.vel.x -= 1.25 * vn * nx; c.vel.z -= 1.25 * vn * nz; c.vel.multiplyScalar(.985); c.w.y += clamp((f.z * nx - f.x * nz) * o * -vn * .10, -2, 2); c.hit = Math.max(c.hit, Math.min(1, -vn / 14)); }
        });
      }
      c.speed = sp; c.vl = vf; c.side = vs; c.brk = brk > .05 || I.hand;
      c.flip = up.y < .25 && sp < 4 ? c.flip + dt : 0;
      const s0 = c.loc.s; tr.locate(c.pos.x, c.pos.z, c.loc.i, c.loc); let ds = c.loc.s - s0; if (ds > tr.L / 2) ds -= tr.L; if (ds < -tr.L / 2) ds += tr.L; c.prog += ds;
    };
    const F2 = new V3();
    return c;
  };

  // vacuo: quem anda colado atras de outro carro sofre menos com o ar
  const vacuum = (A, B) => {
    if (Math.abs(A.prog - B.prog) > 34) return; const [f, r] = A.prog > B.prog ? [A, B] : [B, A], g = f.prog - r.prog; if (r.speed < 18 || f.speed < 14) return;
    r.draft = Math.max(r.draft, clamp((34 - g) / 22, 0, 1) * clamp(1.5 - Math.abs(f.loc.lat - r.loc.lat) / 1.6, 0, 1));
  };

  RALI.collideCars = cars => {
    for (const c of cars) c.draft = 0;
    for (let a = 0; a < cars.length; a++) for (let b = a + 1; b < cars.length; b++) {
      const A = cars[a], B = cars[b]; vacuum(A, B); if ((A.pos.x - B.pos.x) ** 2 + (A.pos.z - B.pos.z) ** 2 > 25 || Math.abs(A.pos.y - B.pos.y) > 1.6) continue;
      const ya = A.yaw(), yb = B.yaw();
      for (const i of [1.05, -1.05]) for (const j of [1.05, -1.05]) {
        const dx = A.pos.x + Math.sin(ya) * i - B.pos.x - Math.sin(yb) * j, dz = A.pos.z + Math.cos(ya) * i - B.pos.z - Math.cos(yb) * j, d = Math.hypot(dx, dz);
        if (d >= 1.86 || d < 1e-4) continue;
        const nx = dx / d, nz = dz / d, p = (1.86 - d) / 2; A.pos.x += nx * p; A.pos.z += nz * p; B.pos.x -= nx * p; B.pos.z -= nz * p;
        const vn = (A.vel.x - B.vel.x) * nx + (A.vel.z - B.vel.z) * nz;
        if (vn < 0) { RALI.dent(A, A.pos.x + Math.sin(ya) * i - nx * .93, A.pos.z + Math.cos(ya) * i - nz * .93, nx, nz, -vn * .7); RALI.dent(B, B.pos.x + Math.sin(yb) * j + nx * .93, B.pos.z + Math.cos(yb) * j + nz * .93, -nx, -nz, -vn * .7); const J = -vn * .62; A.vel.x += nx * J; A.vel.z += nz * J; B.vel.x -= nx * J; B.vel.z -= nz * J; const h = Math.min(1, -vn / 10); A.hit = Math.max(A.hit, h); B.hit = Math.max(B.hit, h); }
      }
    }
  };

  // style: { err: erros por minuto, wave: quanto o ritmo oscila }. Sem style o piloto e constante.
  RALI.makeDriver = (W, car, skill, seed, style) => {
    const tr = W.track, d = { skill, off: 0, t: seed * 7, slip: null, slipT: 0, rest: 8 + Math.random() * 14 }, S = style || { err: 0, wave: 0 }, ph = Math.random() * 6.28;
    d.save = () => [d.off, d.t, d.slip, d.slipT, d.rest]; d.load = a => { [d.off, d.t, d.slip, d.slipT, d.rest] = a; };
    d.think = (dt, cars, boost = 0) => {
      const I = car.inp, v = Math.max(car.vl, 0); d.t += dt;
      // erro humano de vez em quando: freia tarde, abre a curva ou alivia o pe
      if (d.slipT > 0) { if ((d.slipT -= dt) <= 0) d.slip = null; } else if (S.err && v > 16 && (d.rest -= dt * S.err) < 0) { const u = Math.random(); d.slip = u < .5 ? 'late' : u < .8 ? 'wide' : 'lift'; d.slipT = d.slip === 'late' ? 3.4 : d.slip === 'wide' ? 1.7 : 1; d.rest = 22 + Math.random() * 60; }
      const pace = d.skill + S.wave * Math.sin(d.t * .16 + ph) + (d.slip === 'late' ? .30 : 0);
      // desvio para ultrapassar ou evitar quem esta na frente
      let want = Math.sin(d.t * .23 + seed) * .7;
      for (const o of cars) if (o !== car) { const g = o.prog - car.prog; if (g > 0 && g < 9 + v * .45 && Math.abs(o.loc.lat - car.loc.lat) < 2.3 && o.speed < car.speed + 2) want = o.loc.lat > 0 ? o.loc.lat - 3.3 : o.loc.lat + 3.3; }
      // lado a lado: abre espaco em vez de encostar
      let hold = 99; for (const o of cars) if (o !== car) { const g = o.prog - car.prog, l = car.loc.lat - o.loc.lat; if (Math.abs(g) < 5.5 && Math.abs(l) < 2.9) want = clamp(o.loc.lat + (l >= 0 ? 3 : -3), -4.2, 4.2); else if (g > 0 && g < 14 && Math.abs(l) < 1.9) hold = Math.min(hold, o.speed + Math.max(g - 6, -3) * .8); }
      if (d.slip === 'wide') want += seed % 2 ? 3.2 : -3.2; d.off += clamp(want - d.off, -3 * dt, 3 * dt);
      const la = 6 + v * .48, s = car.loc.s, k = tr.kw[tr.W(car.loc.i + Math.round(la / tr.ds))];
      const p = tr.at(s + la, clamp(clamp(k * 130, -2.4, 2.4) + d.off, -4, 4));
      const e = angDiff(Math.atan2(p.x - car.pos.x, p.z - car.pos.z), car.yaw());
      const max = .15 + .43 / (1 + (v / 11) ** 2);
      I.steer = clamp(Math.atan(2 * 2.55 * Math.sin(e) / la) * 2.6 / max, -1, 1);
      const GRIP = RALI.STAGE.mu, acc = 7.6 * GRIP * GRIP * (pace + boost); let vt = 60;
      for (let x = 0; x < 10 + v * v / 11; x += 4) { const kk = Math.abs(tr.k[tr.W(car.loc.i + Math.round(x / tr.ds))]); if (kk > .002) vt = Math.min(vt, Math.sqrt(acc / kk + 2 * 5.6 * GRIP * Math.max(0, x - 4))); }
      vt = Math.min(vt, 47 * (pace + boost) * (1 + .10 * (car.draft || 0))); vt = Math.min(vt, Math.max(hold, 6)); if (d.slip === 'lift') vt = Math.min(vt, v * .8); if (Math.abs(car.loc.lat) > 6) vt = Math.min(vt, 17); if (Math.abs(e) > .7) vt = Math.min(vt, 9);
      const dv = vt - v; I.throttle = clamp(dv * .6 + .25, 0, 1); I.brake = dv < -1 ? clamp(-dv * .28, 0, 1) : 0; I.hand = 0;
      if (car.speed < 1.8 && !car.hold) { car.stuck = (car.stuck || 0) + dt; } else car.stuck = 0;
      if (car.stuck > 2.5 || car.flip > 1.5 || car.loc.dist > 26 || car.wet > .5) { const pr = car.prog; car.place(car.loc.s); car.prog = pr; }
    };
    return d;
  };
})();
