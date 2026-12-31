// Montagem dos carros: tres carrocerias a partir do mesmo modelo, pinturas e farois.
(() => {
  const { clamp, smooth } = RALI.U, V = RALI.CAR;
  const PAINTS = [['#1c1614', '#ff5a10', 'Carvão e brasa'], ['#c4150f', '#f4efe2', 'Vermelho e branco'], ['#eceae2', '#0f8a4a', 'Branco e verde'], ['#0f5c38', '#f2c21a', 'Verde e amarelo'], ['#0b3fa8', '#f5c518', 'Azul e amarelo'], ['#e86a0c', '#17324f', 'Laranja e azul'], ['#5a1020', '#eadfc8', 'Vinho e creme'], ['#8f979c', '#c4150f', 'Prata e vermelho'], ['#e9b90c', '#141414', 'Amarelo e preto'], ['#0d7f8c', '#f4efe2', 'Turquesa e branco']];
  const SHORT = ['EQUIPE', 'M. DUARTE', 'T. KALLAS', 'I. BRANDÃO', 'L. SORENSEN', 'C. PRATES'], NUMS = [7, 12, 23, 4, 31, 18], RIVAL = [0, 1, 0, 2, 1, 0];
  // cada carro tem o seu modelo; as pecas internas so mudam de lugar. O espaco padrao (o do hatch) vem em uv1/uv2 e guia pintura e danos
  const SHIFT = [[0, 0], [0, -.29], [.085, 0]];

  RALI.PAINTS = PAINTS;
  RALI.makeGarage = (THREE, scene, W, M, flora) => {
    const cache = new Map(), PARTS = {}; // geometria por material nos tres carros
    ['car', 'car1', 'car2'].forEach((nm, k) => M[nm].traverse(o => { if (o.isMesh) (PARTS[o.material.name] ||= [])[k] = o.geometry; }));
    const shape = (g, k, mat) => {
      const id = g.uuid + k; if (cache.has(id)) return cache.get(id); const own = PARTS[mat]?.includes(g); let n;
      if (own) {
        const q = PARTS[mat][k]; if (!q) { n = g.clone(); n.setIndex([]); n.setAttribute('aO', n.attributes.position); n.setAttribute('aPt', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count), 1)); cache.set(id, n); return n; }
        n = q.clone(); const A = n.attributes.uv1, B = n.attributes.uv2, c = A.count, O = new Float32Array(c * 3), T = new Float32Array(c); // o glTF guarda v invertido
        for (let i = 0; i < c; i++) { O[i * 3] = A.getX(i); O[i * 3 + 1] = 1 - A.getY(i); O[i * 3 + 2] = B.getX(i); T[i] = Math.round(1 - B.getY(i)); }
        n.setAttribute('aO', new THREE.BufferAttribute(O, 3)); n.setAttribute('aPt', new THREE.BufferAttribute(T, 1)); n.deleteAttribute('uv1'); n.deleteAttribute('uv2');
      } else { n = g.clone(); n.setAttribute('aO', n.attributes.position.clone()); n.setAttribute('aPt', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count), 1)); n.computeBoundingBox(); const [y, z] = SHIFT[k]; n.translate(0, y, n.boundingBox.min.z < 0 ? z : 0); }
      n.computeBoundingSphere(); n.computeBoundingBox(); cache.set(id, n); return n;
    };
    // feixes de farol: cones de luz no ar
    const LIT = RALI.LIGHT, coneG = new THREE.CylinderGeometry(.10, 2.3, 15, 28, 12, true); coneG.translate(0, -7.5, 0); coneG.rotateX(-Math.PI / 2);
    const coneM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uNoise: W.uni.uNoise, uTime: W.uni.uTime },
      vertexShader: 'varying float vT;varying vec3 vN,vV,vP;void main(){vT=position.z/15.;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying float vT;varying vec3 vN,vV,vP;uniform sampler2D uNoise;uniform float uTime;void main(){float e=pow(clamp(abs(dot(normalize(vN),normalize(vV))),1e-4,1.),2.2);float n=texture2D(uNoise,vP.xz*.05+vec2(uTime*.02,vP.y*.1)).r;gl_FragColor=vec4(vec3(1.,.86,.62)*e*pow(clamp(1.-vT,0.,1.),2.2)*(.35+1.1*n)*${LIT.night ? '.10' : LIT.id === 'neblina' ? '.30' : '.20'},1.);}` });
    const beams = g => [.62, -.62].map(x => { const m = new THREE.Mesh(coneG, coneM); m.position.set(x, .06, 2.0); m.rotation.x = .045; m.renderOrder = 4; g.add(m); return m; });

    const makeCar = (i, ghost, name) => {
      const g = new THREE.Group(), body = M.car.clone(true), ms = {}, dirt = { value: 0 }, dents = ghost ? null : RALI.makeDents(THREE), pu = { uAcc: { value: new THREE.Color() }, uTr: { value: new THREE.Color('#e7e5e0') }, uPat: { value: 0 }, uFin: { value: new THREE.Vector2() }, uGra: { value: null }, uBrk: { value: 0 }, uLamp: { value: LIT.lamps ? 1 : 0 }, uArt: { value: null } }; body.position.y = -V.COM; g.add(body);
      const rims = [], own = (o, wheel) => {
        const n = wheel && o.material.name === 'Rim' ? 'RimW' : o.material.name; if (n === 'RimW') rims.push([o, o.geometry]);
        if (!ms[n]) {
          const m = ms[n] = RALI.carMaterial(THREE, o.material, n, ghost); if (n === 'Glass') m.envMapIntensity = 1.6; if (n === 'LightF') { m.emissive.set('#fff2d0'); m.emissiveIntensity = LIT.lamps ? 3.2 : .25; } if (/^Rim/.test(n)) { m.color.set('#b9bcc0'); m.metalness = .75; m.roughness = .32; } if (n === 'Tire') m.roughness = .85;
          if (!ghost && /Paint|Accent|Glass|Black|Rim|LightF|Tire/.test(n)) RALI.muddy(m, dirt, W, n === 'Paint' && pu);
          if (n === 'Paint' && !ghost) { // a pintura e desenhada no espaco do carro original
            const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.vertexShader = s.vertexShader.replace('vO=position;', 'vO=aO;').replace('#include <common>', '#include <common>\nattribute vec3 aO;'); };
          }
          if (!ghost && !/Tire|Disc/.test(n)) RALI.dentable(m, dents, n === 'RimW' ? 'Rim' : n);
          if (ghost) { m.transparent = true; m.opacity = .28; m.depthWrite = false; }
        }
        o.material = ms[n]; if (ghost) o.castShadow = false;
      };
      const parts = [], shade = ghost ? null : RALI.dentShadow(THREE, dents); body.traverse(o => { if (o.isMesh) { own(o); if (shade) o.customDepthMaterial = shade; parts.push([o, o.geometry, o.material.name]); } });
      const wheels = V.WPOS.map(([x, z]) => { const h = new THREE.Group(), s = new THREE.Group(), m = M.wheel.clone(true); m.position.set(0, 0, 0); if (x < 0) m.rotation.y = Math.PI; m.traverse(o => o.isMesh && own(o, true)); s.add(m); h.add(s); h.position.set(x, 0, z); g.add(h); return { h, s }; });
      // so do utilitario: estepe e barra de luz no teto
      const roof = new THREE.Group(); { const w = M.wheel.clone(true); w.position.set(0, 1.735, -.98); w.rotation.set(0, 0, Math.PI / 2); w.scale.setScalar(.94); w.traverse(o => o.isMesh && own(o, true)); roof.add(w); const bar = new THREE.Mesh(new THREE.BoxGeometry(.98, .075, .06), ms.Black), led = new THREE.Mesh(new THREE.BoxGeometry(.92, .045, .02), ms.LightF); bar.position.set(0, 1.625, .22); led.position.set(0, 1.625, .255); bar.castShadow = true; for (const m of [bar, led]) for (const at of ['aO']) m.geometry.setAttribute(at, m.geometry.attributes.position.clone()); roof.add(bar, led); } body.add(roof);
      const art = num => { if (!ghost) { pu.uArt.value?.dispose(); pu.uArt.value = RALI.liveryArt(flora.canvasTex, num, SHORT[i]); } };
      const setModel = k => { parts.forEach(([o, base, n]) => { o.geometry = shape(base, k, n); }); roof.visible = k === 2; c.model = k; };
      // veste o carro: cores, acabamento, desenho, rodas e adesivos. So redesenha o que mudou
      const FIN = [[.34, .22, 1, 1.15], [.36, .72, 1, 1.25], [.60, .04, .03, .85], [.30, .42, 1, 1.25]]; let last = '';
      const style = (L, frase) => {
        const key = JSON.stringify([L, frase]); if (key === last) return; last = key; c.hue = L.base; ms.Paint.color.set(L.base); ms.Accent.color.set(L.acc); { const g = RALI.rimGeo(THREE, L.rim), q = RALI.RIMC[L.rimc]; rims.forEach(([o, b]) => o.geometry = g || b); ms.RimW.color.set(q[0]); ms.RimW.metalness = q[2]; ms.RimW.roughness = .24 + .16 * (1 - q[2]); } if (ghost) return;
        pu.uAcc.value.copy(ms.Accent.color); pu.uTr.value.set(L.trim); pu.uPat.value = L.pat; pu.uFin.value.set(L.fin === 1 ? 1 : L.fin === 3 ? .5 : 0, L.fin === 3 ? 1 : 0); for (const m of [ms.Paint, ms.Accent]) [m.roughness, m.metalness, m.clearcoat, m.envMapIntensity] = FIN[L.fin];
        const k = i ? .5 : 1, t = pu.uGra.value; if (!t) pu.uGra.value = flora.canvasTex(2048 * k, 1280 * k, (x, w, h) => RALI.drawLook(x, w, h, L, frase)); else { RALI.drawLook(t.image.getContext('2d'), t.image.width, t.image.height, L, frase); t.needsUpdate = true; }
      };
      const c = ghost ? {} : RALI.makeVehicle(THREE, W, flora); Object.assign(c, { g, body, style, art, setModel, name, id: i }); setModel(RIVAL[i]); art(NUMS[i]); scene.add(g);
      if (!ghost) {
        c.dirt = dirt; c.dents = dents; RALI.makeParts(THREE, scene, c, parts, ms, shape); dents.replayed = e => RALI.onDent?.(c, e); let cones = []; c.injure = e => RALI.injury(c, e); { const cut = dents.cut; dents.cut = n => { cut(n); c.injure(); }; } c.mend = () => { dents.clear(); c.debris(); c.base = null; c.injure(); c.boost = c.draft = 0; }; if (LIT.lamps) cones = beams(g); c.pp = new THREE.Vector3(); c.pq = new THREE.Quaternion(); c.snap = () => { c.pp.copy(c.pos); c.pq.copy(c.q); };
        c.draw = a => {
          if (c.pp.distanceToSquared(c.pos) > 25) c.snap(); g.position.lerpVectors(c.pp, c.pos, a); g.quaternion.slerpQuaternions(c.pq, c.q, a);
          wheels.forEach((w, k) => { w.h.position.y = V.ATT - c.wheels[k].len; w.h.rotation.y = k < 2 ? c.steer + (Math.sign(c.pull || 0) === (k ? -1 : 1) ? (c.pull || 0) * 1.6 : 0) : (c.crab || 0) * 1.6; w.s.rotation.x = c.wheels[k].spin % 6.28318; const L = V.WPOS[k][0] > 0, q = dents.s[(k < 2 ? 'F' : 'B') + (L ? 'L' : 'R')] + dents.s[L ? 'L' : 'R'] * .5; w.h.rotation.z = q > .55 ? (L ? 1 : -1) * Math.min((q - .45) * .16, .15) : 0; /* roda torta */ }); const lb = dents.u.uLb.value; cones.forEach((m, k) => m.visible = !(k ? lb.y : lb.x)); c.debris(); pu.uBrk.value = c.brk ? 1 : 0;
        };
      } else wheels.forEach(w => { w.h.position.y = V.ATT - .32; });
      return c;
    };
    return { makeCar, NUMS };
  };
})();
