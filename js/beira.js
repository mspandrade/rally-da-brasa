// Vida na beira da estrada: cercas, postes de luz, defensas metalicas e, no litoral, a vila e o farol.
(() => {
  const { rng, clamp } = RALI.U;
  RALI.buildRoadside = (THREE, scene, W, flora, quality) => {
    const STG = RALI.STAGE, LIT = RALI.LIGHT, tr = W.track, R = rng(4021), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), brk = RALI.brk, used = [];
    const inst = (g, m, list, col) => { if (!list.length) return null; const im = new THREE.InstancedMesh(g, m, list.length); list.forEach((o, i) => { e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); im.setMatrixAt(i, m4.compose(p3.set(o.x, o.y, o.z), q.setFromEuler(e), s3.set(o.sx || 1, o.sy || 1, o.sz || 1))); if (col) im.setColorAt(i, o.c); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); im.boundingSphere.radius += 40; scene.add(im); return im; };
    const box = (w, h, d, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
    const merge = list => { const P = [], N = [], U = [], I = []; let o = 0; for (const g of list) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); for (const i of g.index.array) I.push(i + o); o += g.attributes.position.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; };
    const busy = (x, z, r) => { let hit = false; flora.near(x, z, o => { if (Math.hypot(o.x - x, o.z - z) < o.r + r) hit = true; }); return hit; };
    const named = (n, c, r = .9) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: r }); m.name = n; return m; };

    // ---------------- cercas: cada lance de 3 m cai sozinho quando o carro passa por cima
    const LEN = 3, wire = STG.arid || STG.snow, posts = [], rails = [], seg = [];
    const fence = (s, side, n, lat) => {
      let a = null; for (let i = 0; i <= n; i++) {
        const p = tr.at(s + i * LEN, side * (lat + .25 * Math.sin(i * .7 + s))), y = W.height(p.x, p.z), okp = W.roadDist(p.x, p.z) > lat - 1.2 && y > 1.6 && !busy(p.x, p.z, .9);
        const b = okp ? { x: p.x, y, z: p.z } : null; if (a && b) { const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), dy = b.y - a.y; if (l > 2 && l < 4 && Math.abs(dy) < 1.3 && !busy(a.x + dx / 2, a.z + dz / 2, 1)) {
          const ry = Math.atan2(dx, dz), rx = -Math.atan2(dy, l), L = Math.hypot(l, dy) / LEN; posts.push({ x: a.x, y: a.y, z: a.z, ry: ry + (R() - .5) * .3, rx: (R() - .5) * .09, rz: (R() - .5) * .09, sy: .92 + R() * .16 }); rails.push({ x: a.x, y: a.y, z: a.z, ry, rx, sz: L }); seg.push([a, b, dx, dz]); } }
        a = b;
      }
    };
    // trechos sorteados fora das curvas fechadas, onde ficam as placas
    const calm = i => { for (let k = -4; k <= 4; k++) if (Math.abs(tr.k[tr.W(i + k * 4)]) > .013) return false; return true; };
    if (!STG.sand) for (let s = 110; s < tr.L - 110;) { const i = tr.W(Math.round(s / tr.ds)); if (!calm(i) || tr.jumps.some(j => Math.abs(j * tr.ds - s) < 40)) { s += 12; continue; } const n = 8 + (R() * 16 | 0), side = R() < .5 ? 1 : -1; fence(s, side, n, 10.6); if (R() < .35) fence(s + 6, -side, n - 4, 10.6); s += n * LEN + 30 + R() * 90; }
    const wood = RALI.propMaterial(named('Wood', '#fff')), metal = new THREE.MeshStandardMaterial({ color: '#8d9396', roughness: .42, metalness: .75 });
    if (seg.length) {
      const pg = box(.13, 1.5, .13, 0, .40, 0), rg = wire ? merge([.36, .66, .96].map(h => box(.012, .012, LEN, 0, h, LEN / 2))) : merge([box(.05, .15, LEN + .12, .085, .48, LEN / 2), box(.05, .15, LEN + .12, .085, .92, LEN / 2)]);
      const A = inst(pg, wood, posts), B = inst(rg, wire ? metal : wood, rails); seg.forEach(([a, , dx, dz], i) => { const b = brk.add('stake', [[{ im: A, i }], [{ im: B, i }]]); if (!wire) b.K = { loss: .010, up: .8, snd: 'wood', dust: [.42, .36, .28] }; for (const u of [0, .33, .66]) flora.solid(a.x + dx * u, a.z + dz * u, .12, b); });
    }

    // ---------------- postes com fios
    const poles = [], wires = [], wv = new THREE.Vector3();
    if (!STG.snow && !STG.sand) for (const [f0, f1, side] of STG.coast ? [[.04, .30, 1], [.52, .80, 1]] : STG.arid ? [] : [[.08, .30, -1], [.56, .78, 1]]) {
      let a = null; for (let s = f0 * tr.L; s < f1 * tr.L; s += 38) {
        let b = null; for (const lat of [14, 16.5, 12.5, 19]) for (const d of [0, 6, -6]) { if (b) break; const p = tr.at(s + d, side * lat); if (W.roadDist(p.x, p.z) < 11.5 || W.height(p.x, p.z) < 1.6 || busy(p.x, p.z, 1.6)) continue; b = { x: p.x, y: W.height(p.x, p.z), z: p.z, ry: p.yaw }; }
        if (b) { poles.push(b); flora.solid(b.x, b.z, .17); } if (a && b && Math.hypot(a.x - b.x, a.z - b.z) < 62) for (const o of [-.75, 0, .75]) { let px, py, pz; for (let k = 0; k <= 10; k++) { const u = k / 10, c = Math.cos(a.ry + (b.ry - a.ry) * u) * o, d = -Math.sin(a.ry + (b.ry - a.ry) * u) * o, x = a.x + (b.x - a.x) * u + c, z = a.z + (b.z - a.z) * u + d, y = a.y + (b.y - a.y) * u + 7.52 - 1.1 * 4 * u * (1 - u); if (k) wires.push(px, py, pz, x, y, z); px = x; py = y; pz = z; } } a = b;
      }
    }
    if (poles.length) { const g = new THREE.CylinderGeometry(.11, .17, 8.4, 9); g.translate(0, 3.6, 0); inst(merge([g, box(1.8, .12, .10, 0, 7.35, .1), ...[-.75, 0, .75].map(x => { const c = new THREE.CylinderGeometry(.035, .05, .14, 7); c.translate(x, 7.47, .1); return c; })]), wood, poles); const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); if (quality) scene.add(new THREE.LineSegments(l, new THREE.LineBasicMaterial({ color: LIT.night ? 0x07080a : 0x23262a, transparent: true, opacity: .55 }))); }
    if (!STG.coast) return;

    // ---------------- litoral: defensa metalica do lado do mar, nas curvas
    { const g = []; const guard = (s, side) => { const a = tr.at(s, side * 7.7), b = tr.at(s + 4, side * 7.7); if (W.roadDist((a.x + b.x) / 2, (a.z + b.z) / 2) < 6.9 || busy((a.x + b.x) / 2, (a.z + b.z) / 2, 1.2) || busy(a.x, a.z, .5)) return; const ya = W.height(a.x, a.z), yb = W.height(b.x, b.z); if (Math.min(ya, yb) < 1) return; const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); g.push({ x: a.x, y: ya, z: a.z, ry: Math.atan2(dx, dz), rx: -Math.atan2(yb - ya, l), sx: side, sz: l / 4, dx, dz }); };
      for (const n of tr.notes) { if (n.jump || n.sev > 5) continue; const s0 = n.i * tr.ds - 8, s1 = n.end * tr.ds + 12, m = tr.at((s0 + s1) / 2), o = -n.dir, a = tr.at((s0 + s1) / 2, o * 60); if (W.land(a.x, a.z) > W.land(m.x, m.z)) continue; for (let s = s0; s < s1; s += 4) guard(s, o); }
      const w = []; [[.46, 0], [.52, .05], [.58, .05], [.62, 0], [.66, .05], [.72, .05], [.78, 0]].forEach(([y, x], i, A) => { if (!i) return; const [y0, x0] = A[i - 1], b = box(.012, Math.hypot(y - y0, x - x0) + .006, 4.06); b.rotateZ(Math.atan2(-(x - x0), y - y0)); b.translate(-(x + x0) / 2, (y + y0) / 2, 2); w.push(b); }); w.push(box(.09, 1.3, .12, .07, .12, 2));
      const mt = metal.clone(); mt.side = THREE.DoubleSide; const im = inst(merge(w), mt, g.map(o => ({ ...o, sx: 1, ry: o.ry }))); g.forEach((o, i) => { const b = brk.add('board', [[{ im, i }]]); b.K = { loss: .055, up: .5, snd: 'pole', dust: null }; for (const u of [.12, .38, .62, .88]) flora.solid(o.x + o.dx * u, o.z + o.dz * u, .15, b); }); }

    // ---------------- vila: casas caiadas com porta e janelas coloridas
    const flat = (x, z, r) => { const h = [[r, r], [r, -r], [-r, r], [-r, -r], [0, 0]].map(o => W.height(x + o[0], z + o[1])); return [Math.min(...h), Math.max(...h) - Math.min(...h)]; }, houses = [];
    for (const [f, n] of [[.13, 9], [.60, 8]]) for (const side of [1, -1]) { let left = n; for (let s = f * tr.L; s < f * tr.L + 420 && left > 0; s += 11.5) { const p = tr.at(s, side * (16.5 + R() * 2.5)); const [y, d] = flat(p.x, p.z, 4.5); if (d > 1.7 || y < 2 || W.roadDist(p.x, p.z) < 14.5 || busy(p.x, p.z, 5.2) || used.some(u => Math.hypot(u.x - p.x, u.z - p.z) < 11)) continue; const o = { x: p.x, y: y - .1, z: p.z, ry: p.yaw + (side > 0 ? Math.PI / 2 : -Math.PI / 2), sx: .92 + R() * .22, sy: .95 + R() * .15, v: houses.length % 3 }; used.push(o); houses.push(o); left--; for (const [a, b] of [[-2.6, -1.6], [2.6, -1.6], [-2.6, 1.6], [2.6, 1.6], [0, 0]]) { const c = Math.cos(o.ry), k = Math.sin(o.ry); flora.solid(p.x + a * c + b * k, p.z - a * k + b * c, 1.9); } } }
    if (houses.length) {
      const PLAIN = ['#f3ead6', '#f0c65a', '#8fc3cf', '#e79a83', '#f3ead6', '#a9c98a'].map(c => new THREE.Color(c)), TRIM = ['#1f56a8', '#0b5d3f', '#d4301c'];
      const face = v => flora.canvasTex(1024, 512, (c, w, h) => { // metade de cima: frente; metade de baixo: lados
        c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); const r = rng(50 + v); for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(90,70,50,${r() * .035})`; const s = 4 + r() * 46; c.fillRect(r() * w, r() * h, s, s * (.3 + r())); }
        for (const y0 of [0, 256]) { const g = c.createLinearGradient(0, y0 + 150, 0, y0 + 256); g.addColorStop(0, 'rgba(110,70,40,0)'); g.addColorStop(1, 'rgba(110,70,40,.42)'); c.fillStyle = g; c.fillRect(0, y0 + 150, w, 106); for (let i = 0; i < 26; i++) { const x = r() * w, l = 20 + r() * 70, k = c.createLinearGradient(0, y0, 0, y0 + l); k.addColorStop(0, 'rgba(60,50,40,.20)'); k.addColorStop(1, 'rgba(60,50,40,0)'); c.fillStyle = k; c.fillRect(x, y0, 2 + r() * 7, l); } c.fillStyle = TRIM[v]; c.fillRect(0, y0 + 222, w, 34); }
        const open = (x, y, a, b, door) => { c.fillStyle = '#f7f1e2'; c.fillRect(x - 9, y - 9, a + 18, b + (door ? 9 : 18)); c.fillStyle = '#120e0a'; c.fillRect(x, y, a, b); const n = 2; for (let i = 0; i < n; i++) { const X = x + i * a / n + 2, A = a / n - 4; c.fillStyle = TRIM[v]; c.fillRect(X, y + 2, A, b - 4); c.fillStyle = 'rgba(0,0,0,.30)'; if (door) { c.fillRect(X + 7, y + 12, A - 14, b * .38); c.fillRect(X + 7, y + b * .52, A - 14, b * .38); } else for (let k = y + 8; k < y + b - 8; k += 7) c.fillRect(X + 5, k, A - 10, 3); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(X, y + 2, 2, b - 4); } };
        open(452, 62, 96, 194, 1); open(130, 74, 130, 96); open(740, 74, 130, 96); open(300, 334, 120, 92); open(640, 334, 120, 92);
      });
      const g = box(7.4, 3.3, 5.4, 0, 1.45, 0), n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const fr = n.getZ(i) < -.5, v = 1 - uv.getY(i); uv.setXY(i, uv.getX(i), Math.abs(n.getY(i)) > .5 ? .02 : fr ? v * .5 : .5 + v * .5); }
      const rg = (() => { const A = 4.15, B = 3.15, y0 = 3.02, y1 = 4.75, C = 1.5, P = [], f = (...v) => v.forEach(a => P.push(...a)), a = [-A, y0, -B], b = [A, y0, -B], c = [A, y0, B], d = [-A, y0, B], r = [-C, y1, 0], s = [C, y1, 0]; f(a, r, s, a, s, b, c, s, r, c, r, d, b, s, c, d, r, a); f(a, b, c, a, c, d); const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.computeVertexNormals(); G.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); return G; })(), roof = named('Roof', '#fff');
      for (let v = 0; v < 3; v++) { const l = houses.filter(o => o.v === v); l.forEach((o, i) => o.c = PLAIN[(i * 2 + v) % 6]); const m = new THREE.MeshStandardMaterial({ map: face(v), roughness: .92 }); if (LIT.lamps) { m.emissive.set('#ffb45e'); m.emissiveIntensity = .02; } inst(g, m, l, true); } inst(rg, RALI.propMaterial(roof), houses);
    }

    // ---------------- farol num ponto alto perto do mar
    { let best = null, bs = -1; for (let i = 0; i < 260; i++) { const p = tr.at(i / 260 * tr.L, (i % 2 ? 1 : -1) * (34 + i * 7 % 60)), [y, d] = flat(p.x, p.z, 4); if (y < 3 || d > 2.4 || W.roadDist(p.x, p.z) < 26) continue; let sea = 0; for (let k = 0; k < 8; k++) if (W.height(p.x + Math.cos(k * .785) * 70, p.z + Math.sin(k * .785) * 70) < 0) sea++; const v = sea * 4 + Math.min(y, 20) - d * 3; if (sea && v > bs) { bs = v; best = { ...p, y }; } }
      if (best) { const t = flora.canvasTex(64, 512, (c, w, h) => { for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#f4eee0' : '#d4301c'; c.fillRect(0, i * h / 6, w, h / 6 + 1); } const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(80,60,40,.05)'); g.addColorStop(1, 'rgba(80,60,40,.30)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), G = new THREE.Group(), add = (g, m, y) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = o.receiveShadow = true; G.add(o); return o; }, dark = new THREE.MeshStandardMaterial({ color: '#1d2224', roughness: .5, metalness: .4 });
        const cg = new THREE.CylinderGeometry(1.7, 2.9, 20, 28); { const uv = cg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); } add(cg, new THREE.MeshStandardMaterial({ map: t, roughness: .75 }), 9.5); add(new THREE.CylinderGeometry(2.5, 2.2, .4, 28), dark, 19.6); const rl = add(new THREE.TorusGeometry(2.4, .045, 6, 32), dark, 20.8); rl.rotation.x = Math.PI / 2; for (let k = 0; k < 14; k++) { const o = add(new THREE.CylinderGeometry(.025, .025, 1.1, 5), dark, 20.3); o.position.x = Math.cos(k * .4488) * 2.4; o.position.z = Math.sin(k * .4488) * 2.4; }
        add(new THREE.CylinderGeometry(1.15, 1.15, 1.9, 16), new THREE.MeshStandardMaterial({ color: '#cfe3e6', roughness: .08, metalness: .1, emissive: '#ffd27a', emissiveIntensity: LIT.night ? 9 : LIT.lamps ? 3 : .25 }), 20.8); add(new THREE.ConeGeometry(1.6, 1.3, 20), new THREE.MeshStandardMaterial({ color: '#b8281a', roughness: .5 }), 22.4); add(new THREE.CylinderGeometry(3.6, 3.9, 1.4, 28), new THREE.MeshStandardMaterial({ color: '#c9c0ae', roughness: .95 }), 0); G.position.set(best.x, best.y, best.z); scene.add(G); flora.solid(best.x, best.z, 3.7); RALI.farol = best; } }
  };
})();
