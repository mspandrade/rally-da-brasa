// Poeira, respingos e marcas de pneu.
(() => {
  const { clamp } = RALI.U;
  RALI.makeFX = (THREE, scene, W) => {
    const N = 1400, P = new Float32Array(N * 3), A = new Float32Array(N * 2), C = new Float32Array(N * 3), WA = new Float32Array(N), V = new Float32Array(N * 3), L = new Float32Array(N * 3); let k = 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.BufferAttribute(A, 2)); g.setAttribute('aC', new THREE.BufferAttribute(C, 3)); g.setAttribute('aW', new THREE.BufferAttribute(WA, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uH: { value: 900 }, uNoise: W.uni.uNoise, uL: { value: new THREE.Color(1, 1, 1) } },
      vertexShader: 'attribute vec2 aA;attribute vec3 aC;attribute float aW;varying float vW;varying float vA;varying vec3 vC;varying float vS;uniform float uH;void main(){vW=aW;vA=aA.y;vC=aC;vS=position.x*.37+position.z*.21;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(aA.x*uH*projectionMatrix[1][1]*.5/max(-p.z,.3),700.);if(vA<=1.)vA*=smoothstep(.6,3.,-p.z)*(1.-smoothstep(260.,680.,gl_PointSize));else gl_PointSize=min(gl_PointSize,9.);if(aA.y<=0.)gl_Position=vec4(2.,2.,2.,1.);}',
      fragmentShader: 'varying float vW;varying float vA;varying vec3 vC;varying float vS;uniform sampler2D uNoise;uniform vec3 uL;void main(){vec2 u=gl_PointCoord-.5;float d=length(u)*2.;if(vA>1.){float k=texture2D(uNoise,gl_PointCoord*.06+fract(vS)).a;if(d>.45+(k-.35)*1.3)discard;gl_FragColor=vec4(vC*uL*(.75-u.y*1.1+(k-.5)),1.);return;}if(vW>.5){float m=smoothstep(1.,.25,d),w=m*m*.20;for(float k=0.;k<3.;k++){float z=5.+k*4.;vec2 q=gl_PointCoord*z,c=floor(q),h=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)))+floor(vS)*3.7+k*9.)*43758.5453);float r=.10+.30*h.x*h.y;vec2 o=(fract(q)-.5-(h-.5)*(1.-2.*r))*vec2(1.25,.8);w+=(1.-smoothstep(r*.45,r,length(o)))*step(h.x*.6+h.y*.4,m*.95)*(.95-k*.2);}w=min(w,1.)*vA*1.5;if(w<.004)discard;gl_FragColor=vec4(vC*uL*(1.1-u.y*.4),w);return;}float n=texture2D(uNoise,gl_PointCoord*.22+floor(vS)*.13).r;float a=smoothstep(1.,.15,d+(n-.5)*1.1)*smoothstep(1.,.62,d)*vA;if(a<.004)discard;gl_FragColor=vec4(vC*uL*(1.12-u.y*.5),a);}'
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
    const emit = (x, y, z, vx, vy, vz, size, life, alpha, col, water = 0) => { const i = k = (k + 1) % N; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; V[i * 3] = vx; V[i * 3 + 1] = vy; V[i * 3 + 2] = vz; A[i * 2] = size; WA[i] = water; L[i * 3] = life; L[i * 3 + 1] = life; L[i * 3 + 2] = alpha; C[i * 3] = col[0]; C[i * 3 + 1] = col[1]; C[i * 3 + 2] = col[2]; };
    const DUST = RALI.STAGE.dust, GRASS = RALI.STAGE.snow ? [.88, .92, 1] : RALI.STAGE.sand ? [.86, .78, .64] : RALI.STAGE.arid ? [.60, .36, .20] : [.30, .28, .13], WATER = [.75, .88, .95], CLOD = RALI.STAGE.soil.col.map(v => v * .85), SPLASH = RALI.STAGE.sand || RALI.STAGE.tar ? [.62, .72, .74] : [.30, .28, .27], R = Math.random;
    // marcas de pneu
    const MN = 1600, MP = new Float32Array(MN * 12), MA = new Float32Array(MN * 16), MU = new Float32Array(MN * 8), MO = new Float32Array(MN * 12), mi = new Uint32Array(MN * 6); let mk = 0;
    for (let i = 0; i < MN; i++) mi.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(MP, 3)); for (let i = 1; i < MO.length; i += 3) MO[i] = 1; mg.setAttribute('color', new THREE.BufferAttribute(MA, 4)); mg.setAttribute('uv', new THREE.BufferAttribute(MU, 2)); mg.setAttribute('normal', new THREE.BufferAttribute(MO, 3)); mg.setIndex(new THREE.BufferAttribute(mi, 1));
    // textura do sulco: bordas altas, fundo escuro com desenho dos cravos, e a normal calculada da altura
    const TW = 64, TH = 128, hgt = (x, y) => { const u = ((x + TW) % TW + .5) / TW * 2 - 1, v = ((y + TH) % TH) / TH, e = Math.abs(u); if (e > .97) return 0; const wall = clamp((.86 - e) / .14, 0, 1), rim = Math.exp(-(((e - .9) / .06) ** 2)) * .7, k = Math.sin((v * 4 + Math.abs(u) * .9) * 2 * Math.PI) > .1 && e < .7 && e > .08 ? .5 : 0; return rim - wall * (1 - k); };
    const RUT = RALI.STAGE.soil.col.map(v => 255 * (v * RALI.STAGE.soil.rut) ** .4545 / 60); // sulco na cor do chao da etapa, mais escuro
    const cT = new Uint8Array(TW * TH * 4), nT = new Uint8Array(TW * TH * 4);
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const q = (y * TW + x) * 4, h = hgt(x, y), e = Math.abs((x + .5) / TW * 2 - 1), sh = 60 + h * 26; cT.set([Math.min(255, sh * RUT[0]), Math.min(255, sh * RUT[1]), Math.min(255, sh * RUT[2]), 255 * clamp((1 - e) / .16, 0, 1)], q); const dx = (x > 0 && x < TW - 1 ? hgt(x - 1, y) - hgt(x + 1, y) : 0) * 1.6, dy = (hgt(x, y - 1) - hgt(x, y + 1)) * 1.6, l = Math.hypot(dx, dy, 1); nT.set([127.5 + 127 * dx / l, 127.5 + 127 * dy / l, 127.5 + 127 / l, 255], q); }
    const tx = (d, srgb) => { const t = new THREE.DataTexture(d, TW, TH); t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
    const mm = new THREE.MeshStandardMaterial({ map: tx(cT, true), normalMap: tx(nT), normalScale: new THREE.Vector2(1.1, 1.1), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const mesh = new THREE.Mesh(mg, mm); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.receiveShadow = true; scene.add(mesh);
    const last = [], TAR = RALI.STAGE.tar, tread = w => w.pud ? 0 : TAR && !w.surf ? clamp(w.slip * 1.1 - .12, 0, .75) : .42 + .5 * w.slip; // no asfalto so fica borracha quando o pneu escorrega
    const marks = car => car.wheels.forEach((w, i) => {
      const p = last[i]; if (!w.on) { last[i] = null; return; }
      if (!p) { last[i] = { x: w.x, z: w.z, e: null }; return; }
      const dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz); if (d < .45) return; if (d > 5) { last[i] = null; return; }
      const nx = dz / d * .14, nz = -dx / d * .14, e = [w.x + nx, w.z + nz, w.x - nx, w.z - nz], s = p.e || [p.x + nx, p.z + nz, p.x - nx, p.z - nz], j = mk = (mk + 1) % MN;
      [[s[0], s[1]], [s[2], s[3]], [e[0], e[1]], [e[2], e[3]]].forEach((q, t) => { MP[j * 12 + t * 3] = q[0]; MP[j * 12 + t * 3 + 1] = W.height(q[0], q[1]) + .025; MP[j * 12 + t * 3 + 2] = q[1]; const al = tread(w), c = j * 16 + t * 4; MA[c] = MA[c + 1] = MA[c + 2] = TAR && !w.surf ? .22 : 1; MA[c + 3] = t < 2 ? p.a ?? al : al; MU[j * 8 + t * 2] = t % 2; MU[j * 8 + t * 2 + 1] = (p.v || 0) + (t < 2 ? 0 : d / .55); });
      last[i] = { x: w.x, z: w.z, e, v: ((p.v || 0) + d / .55) % 64, a: tread(w) };
    });
    // vapor do radiador; com batida pior vira fumaca escura
    const smoke = (car, dt) => { const s = car.dents?.smoke || 0; if (!s || R() > (9 + s * 20) * dt) return; const k = .30 + R() * .1, y = car.yaw(), a = R() * .7 - .35, f = 1.45, g = clamp((s - .35) * 1.6, 0, 1), c = .80 - .66 * g; emit(car.pos.x + Math.sin(y) * f + Math.cos(y) * a, car.pos.y + k, car.pos.z + Math.cos(y) * f - Math.sin(y) * a, car.vel.x * .45 + (R() - .5) * .5, 1.5 + R() * .9, car.vel.z * .45 + (R() - .5) * .5, .28, 1.1 + R() * .9, .16 + .22 * s, [c, c, c * 1.02]); };
    const dust = (car, dt, near) => {
      if (near > 260) return; smoke(car, dt); const v = car.speed;
      for (let i = 0; i < 4; i++) {
        const w = car.wheels[i]; if (!w.on) continue;
        const rate = (i > 1 ? 1 : .35) * (clamp((v - 7) / 25, 0, 1) * 20 + w.slip * 42) * (w.surf ? .5 : 1) * (near > 90 ? .5 : 1);
        if (TAR && !w.surf && !w.pud) { if (!RALI.LIGHT.wet && w.slip > .22 && R() < w.slip * 34 * dt) { const q = .80 + R() * .15; emit(w.x, w.y + .12, w.z, car.vel.x * .16 + (R() - .5), .5 + R() * .7, car.vel.z * .16 + (R() - .5), .40 + R() * .25, 1.1 + R() * 1.1, .13 + .20 * w.slip, [q, q, q * 1.02]); } else if (RALI.LIGHT.wet && R() < clamp((v - 9) / 22, 0, 1) * 26 * dt) emit(w.x, w.y + .1, w.z, car.vel.x * .30 + (R() - .5) * 2, .8 + R(), car.vel.z * .30 + (R() - .5) * 2, .45, .55 + R() * .3, .26, WATER, 1); continue; }
        if (R() < rate * dt) {
          const wet = (w.pud && !RALI.STAGE.snow) || W.height(w.x, w.z) < .1, mud = RALI.LIGHT.wet * .8, c = wet ? WATER : w.surf ? GRASS : DUST.map((v, k) => v * (1 - mud) + [.46, .44, .42][k] * mud), q = .85 + R() * .3;
          emit(w.x + (R() - .5) * .3, w.y + .15, w.z + (R() - .5) * .3, car.vel.x * .22 + (R() - .5) * 2, .7 + R() * 1.3 + w.slip, car.vel.z * .22 + (R() - .5) * 2, .45 + R() * .35, wet ? .6 + R() * .3 : 1.6 + R() * 1.8, wet ? .42 : (.17 + .22 * w.slip) * (1 - .6 * RALI.LIGHT.wet), c.map(a => a * q), wet ? 1 : 0);
        }
      }
      if (near < 60) for (let i = 2; i < 4; i++) { // torroes de terra e respingos atirados pelas rodas
        const w = car.wheels[i]; if (!w.on || TAR && !w.surf && !w.pud || R() > (clamp((v - 8) / 30, 0, 1) * 14 + w.slip * 40 + (w.pud && !RALI.STAGE.snow ? 70 : 0)) * dt * (near < 25 ? 1 : .4)) continue;
        for (let q = 0; q < (w.pud ? 5 : 2); q++) emit(w.x, w.y + .12, w.z, car.vel.x * .45 + (R() - .5) * 4, 2 + R() * 3.4, car.vel.z * .45 + (R() - .5) * 4, w.pud ? .012 + R() * .022 : .015 + R() * .036, .5 + R() * .5, 2, w.pud ? SPLASH : w.surf && !RALI.STAGE.sand && !RALI.STAGE.snow ? [.07, .12, .03] : CLOD);
      }
      if (car.land > .15) for (let i = 0; i < 22; i++) { const a = R() * 6.28; emit(car.pos.x + Math.cos(a), car.pos.y - .4, car.pos.z + Math.sin(a), Math.cos(a) * 3 + car.vel.x * .4, .8 + R(), Math.sin(a) * 3 + car.vel.z * .4, .9, 1.6, .3, DUST); }
    };
    // palha, lascas e poeira de um objeto quebrado
    const burst = ev => { const k = ev.b.K, c = k.dust; if (!c) return; const hay = ev.b.kind === 'hay'; for (let i = 0; i < (hay ? 70 : 18); i++) emit(ev.x + (R() - .5) * 1.2, ev.y + (R() - .5) * .7, ev.z + (R() - .5) * 1.2, ev.dx * (.2 + R() * .5) + (R() - .5) * 5, 1 + R() * 4, ev.dz * (.2 + R() * .5) + (R() - .5) * 5, .012 + R() * (hay ? .035 : .02), .7 + R() * .9, 2, c.map(a => a * (.6 + R() * .5))); for (let i = 0; i < (hay ? 7 : 3); i++) emit(ev.x, ev.y, ev.z, ev.dx * .3 + (R() - .5) * 3, .8 + R(), ev.dz * .3 + (R() - .5) * 3, .7, 1.1, hay ? .30 : .16, c); };
    const D0 = RALI.LIGHT.dust, update = (dt, h, glow) => {
      m.uniforms.uH.value = h; m.uniforms.uL.value.setRGB(...D0).multiplyScalar(.82 + glow * .95);
      for (let i = 0; i < N; i++) {
        if (L[i * 3] <= 0) { A[i * 2 + 1] = 0; continue; }
        L[i * 3] -= dt; if (L[i * 3 + 2] > 1) { V[i * 3 + 1] -= 9.8 * dt; for (let j = 0; j < 3; j++) P[i * 3 + j] += V[i * 3 + j] * dt; A[i * 2 + 1] = L[i * 3] > 0 && P[i * 3 + 1] > W.height(P[i * 3], P[i * 3 + 2]) ? 2 : 0; if (!A[i * 2 + 1]) L[i * 3] = 0; continue; }
        const t = clamp(L[i * 3] / L[i * 3 + 1], 0, 1), dr = 1 - 1.7 * dt;
        V[i * 3] = V[i * 3] * dr + .5 * dt; V[i * 3 + 1] *= 1 - 1.2 * dt; V[i * 3 + 2] *= dr;
        for (let j = 0; j < 3; j++) P[i * 3 + j] += V[i * 3 + j] * dt; A[i * 2] += dt * 1.9; A[i * 2 + 1] = L[i * 3 + 2] * t * Math.min(1, (1 - t) * 8);
      }
      for (const a of Object.values(g.attributes)) a.needsUpdate = true; mg.attributes.position.needsUpdate = true; mg.attributes.color.needsUpdate = mg.attributes.uv.needsUpdate = true;
    };
    const clear = () => { L.fill(0); MA.fill(0); last.length = 0; };
    const chips = (x, y, z, v, col) => { for (let i = 0; i < 8 + v * 1.6; i++) emit(x + (R() - .5) * .4, y + (R() - .5) * .4, z + (R() - .5) * .4, (R() - .5) * v * .9, .5 + R() * v * .35, (R() - .5) * v * .9, .008 + R() * .018, .5 + R() * .6, 2, R() < .5 ? col : [.05, .05, .055]); };
    const shards = (x, y, z, vx, vz) => { for (let i = 0; i < 34; i++) emit(x + (R() - .5) * .5, y + (R() - .5) * .3, z + (R() - .5) * .5, vx * .5 + (R() - .5) * 5, .5 + R() * 3, vz * .5 + (R() - .5) * 5, .006 + R() * .013, .6 + R() * .6, 2, [.62, .74, .76]); };
    return { chips, shards, dust, marks, update, clear, burst };
  };
})();
