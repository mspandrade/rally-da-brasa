// Linha de freada: setas no chao que mudam de cor conforme a velocidade certa para a proxima curva.
(() => {
  const { clamp } = RALI.U;
  RALI.makeLine = (THREE, scene, W) => {
    const tr = W.track, N = 40, GAP = 3.6, P = new Float32Array(N * 18), C = new Float32Array(N * 24), I = [], g = new THREE.BufferGeometry();
    for (let i = 0; i < N; i++) { const o = i * 6; I.push(o, o + 1, o + 3, o + 1, o + 4, o + 3, o + 1, o + 2, o + 4, o + 2, o + 5, o + 4); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 4)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, toneMapped: true })); m.frustumCulled = false; m.renderOrder = 2; m.visible = false; scene.add(m);
    const kAt = s => tr.kw[tr.W(Math.round(s / tr.ds))], GO = [.12, 1.5, .45], WARN = [2.6, 1.25, .05], STOP = [2.8, .10, .05];
    // velocidade possivel em cada ponto: curva apertada segura, e a freada se espalha para tras
    const update = (on, me) => {
      m.visible = on; if (!on) return; const mu = RALI.STAGE.mu, acc = 8.0 * mu * mu * me.spec.grip, dec = 6.2 * mu, s0 = me.loc.s, first = Math.ceil((s0 + 5) / GAP), v0 = me.speed; let lim = 99; const V = [];
      for (let i = N + 14; i >= 0; i--) { const k = Math.abs(tr.k[tr.W(Math.round((first + i) * GAP / tr.ds))]); lim = Math.min(Math.sqrt(lim * lim + 2 * dec * GAP), k > .002 ? Math.sqrt(acc / k) : 99); V[i] = lim; }
      for (let i = 0; i < N; i++) {
        const s = (first + i) * GAP, lat = clamp(kAt(s) * 130, -2.4, 2.4), l2 = clamp(kAt(s + 1.5) * 130, -2.4, 2.4), f = v0 - V[i], c = f > 4 ? STOP : f > 0 ? WARN : GO, d = s - s0, a = clamp((d - 4) / 8, 0, 1) * clamp((N * GAP - d) / 45, 0, 1) * (c === GO ? .60 : .88);
        [[.85, 0], [0, 1.1], [-.85, 0], [.85, .75], [0, 1.85], [-.85, .75]].forEach(([w, z], q) => { const p = tr.at(s + z, lat + (l2 - lat) * z / 1.5 + w), o = (i * 6 + q) * 3; P[o] = p.x; P[o + 1] = W.height(p.x, p.z) + .05; P[o + 2] = p.z; C.set([c[0], c[1], c[2], a], (i * 6 + q) * 4); });
      }
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
    };
    return { update, mesh: m };
  };
})();
