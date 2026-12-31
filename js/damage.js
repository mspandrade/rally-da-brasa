// Danos: amassados, riscos, pecas que penduram e caem, vidros trincados, farois quebrados e fumaca.
// Tudo sai de uma unica lista de batidas com hora marcada. Por isso o replay e a volta no tempo mostram sempre o estado certo.
(() => {
  const { clamp } = RALI.U, MAX = 12, COM = RALI.CAR.COM, R = Math.random, HZ = 30;
  // pecas que saem do carro: numero de cada uma, o mesmo de tools/carro.py
  const PART = { mirL: 1, mirR: 2, wing: 3, split: 4, pod: 5, skirtL: 9, skirtR: 10, front: 11, rear: 12 }, NP = 13;
  const inFront = (y, z) => z > 1.5 && y < .50, inRear = (y, z) => z < -1.62 && y < .545;

  // soma das batidas por regiao do carro (L e o lado de x positivo)
  const blank = () => ({ F: 0, B: 0, FL: 0, FR: 0, BL: 0, BR: 0, L: 0, R: 0, ML: 0, MR: 0, T: 0, g: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]] });
  const tally = (s, e) => {
    const k = clamp((e.v - 3) / 13, 0, 1.3), ax = Math.abs(e.nx), az = Math.abs(e.nz), side = e.x > 0 ? 'L' : 'R', mark = (i, x, y) => { const g = s.g[i]; if (k > g[2]) { g[0] = x; g[1] = y; g[2] = k; } };
    if (e.ny) { s.T += k; mark(0, e.x, .55); mark(1, e.x, -1.55); return; }
    if (Math.abs(e.z) > .85) { const q = e.z > 0 ? 'F' : 'B', w = k * (az + .25 * ax); s[q] += w; s[q + 'L'] += w * (e.x > -.3 ? 1 : .25); s[q + 'R'] += w * (e.x < .3 ? 1 : .25); mark(e.z > 0 ? 0 : 1, clamp(e.x, -.5, .5), e.z > 0 ? .62 : -1.55); }
    if (ax > .35) { s[side] += k * ax; if (e.z > 0) s['M' + side] += k * ax; mark(e.x > 0 ? 2 : 3, e.z > 0 ? .25 : -.65, 1.12); }
  };
  // 0 inteira, 1 pendurada, 2 caiu
  const status = s => {
    const a = new Array(NP).fill(0), st = (v, h, g) => v > g ? 2 : v > h ? 1 : 0;
    a[PART.mirL] = st(s.ML, 9, .26); a[PART.mirR] = st(s.MR, 9, .26); a[PART.wing] = Math.max(st(s.B, .55, .95), s.T > .3 ? 2 : 0);
    a[PART.front] = st(s.F, .62, 1.05); a[PART.rear] = st(s.B, .68, 1.1); a[PART.split] = a[PART.front] ? a[PART.front] : st(s.F, 9, .34);
    [[s.FL, .55], [s.FL, .95], [s.FR, .95], [s.FR, .55]].forEach(([v, g], i) => a[PART.pod + i] = st(v, 9, g));
    a[PART.skirtL] = st(s.L, 9, .62); a[PART.skirtR] = st(s.R, 9, .62); return a;
  };

  RALI.makeDents = THREE => {
    const vec = n => Array.from({ length: n }, () => new THREE.Vector4()), D = { ev: [], n: 0, s: blank(), st: new Array(NP).fill(0), who: [], u: { uDa: { value: vec(MAX) }, uDb: { value: vec(MAX) }, uDn: { value: 0 }, uCr: { value: 0 }, uHid: { value: new Array(NP).fill(0) }, uLb: { value: new THREE.Vector4() }, uGc: { value: vec(4) } } }, A = D.u.uDa.value, B = D.u.uDb.value;
    const len = v => Math.hypot(v.x, v.y, v.z);
    const put = e => { // perto de um amasso antigo, aprofunda; sem vaga, troca o mais raso
      const ny = e.ny || 0; let k = -1, b = .42; for (let i = 0; i < MAX; i++) if (A[i].w > 0) { const d = Math.hypot(A[i].x - e.x, A[i].z - e.z, (A[i].y - e.y) * .6); if (d < b) { b = d; k = i; } }
      if (k >= 0) { const l = Math.min(len(B[k]) + e.d * .6, .42); B[k].set(e.nx * l, ny * l - (ny ? 0 : l * .12), e.nz * l, Math.min(B[k].w + e.d * 3, 1)); A[k].w = Math.max(A[k].w, e.r); }
      else { let m = 9; for (let i = 0; i < MAX; i++) { const l = A[i].w > 0 ? len(B[i]) : 0; if (l < m) { m = l; k = i; } } A[k].set(e.x, e.y, e.z, e.r); B[k].set(e.nx * e.d, ny * e.d - (ny ? 0 : e.d * .12), e.nz * e.d, Math.min(.25 + e.d * 3, 1)); }
      const was = D.st; tally(D.s, e); D.st = status(D.s); D.st.forEach((v, i) => { if (v !== was[i]) D.who[i] = e; }); D.n++;
    };
    const sync = () => {
      const s = D.s, U = D.u, cr = (v, a) => v > a ? clamp((v - a) / .8 + .3, .3, 1) : 0, on = v => v > .30 ? 1 : 0; let n = 0; for (let i = 0; i < MAX; i++) if (A[i].w > 0) n = i + 1; U.uDn.value = n;
      U.uCr.value = clamp((s.F - .35) / .9, 0, 1); D.st.forEach((v, i) => U.uHid.value[i] = v ? 1 : 0); U.uLb.value.set(on(s.FL), on(s.FR), on(s.BL), on(s.BR));
      const str = [Math.max(cr(s.F, .60), s.T > .15 ? .8 : 0), Math.max(s.B > 1.0 ? 1.3 : cr(s.B, .55), s.T > .5 ? 1.3 : 0), s.L > .95 ? 1.3 : cr(s.L, .38), s.R > .95 ? 1.3 : cr(s.R, .38)]; str.forEach((v, i) => U.uGc.value[i].set(s.g[i][0], s.g[i][1], v, i * 3.7 + s.g[i][2] * 9)); D.crack = str;
      D.smoke = clamp((s.F - .70) / .9, 0, 1);
    };
    const wipe = () => { for (let i = 0; i < MAX; i++) { A[i].set(0, 0, 0, 0); B[i].set(0, 0, 0, 0); } D.n = 0; D.s = blank(); D.st = new Array(NP).fill(0); D.who = []; };
    D.add = e => { const was = D.st, g0 = D.crack.map(v => v > 0 ? v > 1 ? 2 : 1 : 0), l0 = D.u.uLb.value.toArray(); D.ev.push(e); put(e); sync(); e.lost = D.st.map((v, i) => v === 2 && was[i] !== 2 ? i : 0).filter(Boolean); e.drop = D.st.some((v, i) => v === 1 && !was[i]); e.glass = D.crack.some((v, i) => (v > 0 ? v > 1 ? 2 : 1 : 0) > g0[i]) || D.u.uLb.value.toArray().some((v, i) => v > l0[i]); };
    D.at = t => { let n = 0; while (n < D.ev.length && D.ev[n].t <= t) n++; if (n === D.n) return; const fresh = n > D.n && t - D.ev[n - 1].t < .15 ? D.ev[n - 1] : null; if (n < D.n) wipe(); while (D.n < n) put(D.ev[D.n]); sync(); if (fresh) D.replayed?.(fresh); };
    D.cut = n => { if (n >= D.ev.length && D.n === D.ev.length) return; D.ev.length = Math.min(D.ev.length, n); wipe(); D.ev.forEach(put); sync(); };
    D.clear = () => { D.ev.length = 0; wipe(); sync(); }; sync(); return D;
  };

  // ponto (x,z) e direcao (nx,nz) do choque no mundo; v em m/s; roof: batida no teto
  RALI.dent = (c, x, z, nx, nz, v, roof) => {
    if (!c.dents || !RALI.P.cfg.damage) return; const now = RALI.brk.live; let scrape = false;
    if (v < 3.2) { if (v < .9 || c.speed < 9 || Math.abs(now - (c.scrT ?? -9)) < .5) return; c.scrT = now; scrape = true; } // raspao: so risca
    const a = c.yaw(), s = Math.sin(a), k = Math.cos(a), dx = x - c.pos.x, dz = z - c.pos.z, lx = clamp(dx * k - dz * s, -.88, .88), lz = clamp(dx * s + dz * k, -2.05, 2.05);
    const e = { t: now, x: lx, y: COM - .10 + R() * .28, z: lz, nx: nx * k - nz * s, nz: nx * s + nz * k, d: clamp(.03 + v * .0165, .06, .34), r: clamp(.42 + v * .018, .45, .86), v, wx: x, wz: z };
    if (scrape) { e.d = .014; e.r = .5; } if (roof) Object.assign(e, { x: (R() - .5) * 1.0, y: 1.36, z: -.9 + R() * 1.1, nx: 0, ny: -1, nz: 0, d: clamp(v * .014, .05, .16), r: .7 });
    c.dents.add(e); c.shed?.(e); RALI.onDent?.(c, e);
    c.injure?.(e);
  };

  // o que cada batida faz com a direcao. Lado positivo = esquerda. Sai sempre da lista de batidas: voltar no tempo desfaz
  //   canto da frente: a roda recua, o carro puxa para aquele lado e o volante perde curso
  //   traseira: o eixo de tras entorta, o carro anda de lado e a traseira sai mais facil
  //   porta: puxa de leve. Frente em cheio: o volante perde curso dos dois lados e o motor sofre
  const CAP = { pull: .065, crab: .035, lockL: .42, lockR: .42, weak: .30, loose: .13 }, KEYS = Object.keys(CAP);
  RALI.injury = (c, last) => {
    const mode = RALI.P.cfg.damage, was = (c.pull || 0) - (c.crab || 0), wasLock = (c.lockL || 0) + (c.lockR || 0), h = {}; for (const k of KEYS) h[k] = c.base?.[k] || 0;
    if (c.id === 0 && mode) for (const e of c.dents.ev) {
      if (e.t < 0 || e.v < 4) continue; const w = clamp((e.v - 4) / 12, 0, 1), m = mode > 1 ? 1 : .55, full = mode > 1 ? 1 : 0, sd = e.x > 0 ? 1 : -1, corner = clamp((Math.abs(e.x) - .12) / .5, 0, 1), wheel = Math.abs(e.nx) > .6 && Math.abs(e.z) > .8 && Math.abs(e.z) < 1.8 ? 1.4 : 1;
      if (e.ny) h.weak += w * .08 * full;
      else if (e.z > .8) { h.pull += sd * w * .055 * corner * wheel * m; h[sd > 0 ? 'lockL' : 'lockR'] += w * .34 * corner * m; h.lockL += w * .10 * m; h.lockR += w * .10 * m; h.weak += w * .16 * (1 - .5 * corner) * full; }
      else if (e.z < -.8) { h.crab += sd * w * .032 * corner * wheel * m; h.loose += w * .06 * full; }
      else { h.pull += sd * w * .018 * m; h.loose += w * .03 * full; }
      if (e.lost.includes(PART.wing)) h.loose += .04 * full;
    }
    for (const k of KEYS) c[k] = clamp(h[k], -CAP[k], CAP[k]);
    if (last && c.id === 0) { const now = c.pull - c.crab, lk = c.lockL + c.lockR; if (Math.abs(now - was) > .008 && Math.abs(now) > .012) RALI.onSteer?.(last.z < -.8 ? 'Eixo de trás torto' : 'Roda torta', 'puxa para a ' + (now > 0 ? 'esquerda' : 'direita')); else if (lk - wasLock > .08) RALI.onSteer?.('Direção pesada', 'o volante vira menos'); }
  };

  // pecas soltas de um carro: penduradas no proprio carro ou voando pela pista
  RALI.makeParts = (THREE, scene, c, meshes, ms, shape) => {
    const cache = new Map(), V = THREE.Vector3, Q = THREE.Quaternion, qa = new Q(), qb = new Q(), v = new V(), ax = new V(), D = c.dents, body = c.body, neg = new Map(), inner = {};
    const tag = (n, id) => { const k = n + '_' + id; if (!neg.has(k)) neg.set(k, new THREE.BufferAttribute(new Float32Array(n).fill(-id), 1)); return neg.get(k); };
    const get = id => {
      const key = c.model * 100 + id; if (cache.has(key)) return cache.get(key); const g = new THREE.Group(), box = new THREE.Box3();
      for (const [o, , name] of meshes) {
        const twoSided = ms[name].side === THREE.DoubleSide, G = o.geometry, I = G.index.array, P = G.attributes.position, O = G.attributes.aO, T = G.attributes.aPt.array, bump = /Paint/.test(name) && (id === PART.front ? inFront : id === PART.rear ? inRear : null), out = [];
        for (let i = 0; i < I.length; i += 3) { const t = [I[i], I[i + 1], I[i + 2]]; if (bump ? t.some(j => bump(O.getY(j), O.getZ(j))) : t.every(j => T[j] === id)) { out.push(...t); if (bump && !twoSided) out.push(t[0], t[2], t[1]); for (const j of t) if (!bump || bump(O.getY(j), O.getZ(j))) box.expandByPoint(v.fromBufferAttribute(P, j)); } }
        if (!out.length) continue; const n = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(G.attributes)) n.setAttribute(k, a); n.setAttribute('aPt', tag(P.count, id)); n.setIndex(out); const m = new THREE.Mesh(n, ms[name]); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m);
      }
      const p = g.children.length ? { g, c: box.getCenter(new V()), h: box.getSize(new V()).multiplyScalar(.5) } : null; if (p) g.visible = false; cache.set(key, p); return p;
    };
    // o que aparece quando o para-choque sai: barra de impacto, suportes e radiador
    const guts = id => {
      const key = c.model * 100 + id; if (inner[key]) return inner[key]; const g = new THREE.Group(), f = id === PART.front ? 1 : -1, add = (w, h, d, x, y, z, m) => { const b = new THREE.BoxGeometry(w, h, d, 8, 2, 2); b.translate(x, y, z * f); const q = new THREE.Mesh(shape(b, c.model, m), ms[m]); q.castShadow = q.receiveShadow = true; g.add(q); };
      add(1.46, .33, .10, 0, .385, 1.64, 'Black'); add(1.12, .30, .12, 0, .385, 1.70, 'Black'); add(1.16, .07, .05, 0, .42, 1.80, 'Rim'); for (const x of [-.46, .46]) add(.07, .09, .10, x, .42, 1.76, 'Rim'); if (f > 0) for (let i = 0; i < 6; i++) add(.86, .010, .012, 0, .27 + i * .026, 1.767, 'Rim'); else add(.5, .13, .16, -.1, .28, 1.80, 'Rim');
      body.add(g); return inner[key] = g;
    };
    const HZF = (e, id) => e.fl?.[id];
    // calcula de uma vez o voo de cada peca que caiu nesta batida
    c.shed = e => {
      for (const id of e.lost) {
        const p = get(id); if (!p) continue; const w = p.c.clone(); w.y -= COM; w.applyQuaternion(c.q).add(c.pos); w.y = Math.max(w.y, c.pos.y - .3); const k = .45 + R() * .4, out = v.copy(p.c).setY(0).normalize().applyQuaternion(c.q).multiplyScalar(1 + R() * 2);
        const vel = new V(c.vel.x * k + out.x, 1.2 + Math.min(e.v * .16, 3) * (.6 + R() * .7) + Math.max(c.vel.y, 0) * .5, c.vel.z * k + out.z), spin = new V((R() - .5) * 11, (R() - .5) * 9, (R() - .5) * 11); (e.fl ||= {})[id] = RALI.brk.fly({ c: w, q: c.q.clone(), half: p.h }, vel, spin);
      }
    };
    const PIV = { [PART.front]: [.80, .44, 1.68, .13], [PART.split]: [.80, .44, 1.68, .13], [PART.rear]: [.78, .46, -1.68, .13], [PART.wing]: [.34, 1.28, -1.50, .30] };
    let shown = [];
    c.debris = () => {
      if (!D.n) { if (shown.length) { shown.forEach(g => g.visible = false); shown = []; } return; }
      const t = RALI.brk.t, now = [], s = D.s;
      for (const id of [PART.front, PART.rear]) if (D.st[id]) { const g = guts(id); g.visible = true; now.push(g); }
      for (let id = 1; id < NP; id++) {
        const st = D.st[id]; if (!st) continue; const p = get(id); if (!p) continue; const g = p.g;
        if (st === 1) { // pendurada: cai do lado que apanhou e balanca com a velocidade
          const [x, y, z, a] = PIV[id], back = id === PART.rear || id === PART.wing, sg = (back ? s.BL >= s.BR : s.FL >= s.FR) ? -1 : 1, sw = Math.min(c.speed / 30, 1), wob = (Math.sin(t * 23 + id) * .6 + Math.sin(t * 37.3) * .4) * .035 * sw;
          if (g.parent !== body) body.add(g); ax.set(0, 0, 1); g.quaternion.setFromAxisAngle(ax, sg * (a + wob)).multiply(qa.setFromAxisAngle(ax.set(1, 0, 0), (back ? -1 : 1) * (.05 + wob))); v.set(x * sg, y, z); g.position.copy(v).sub(v.applyQuaternion(g.quaternion));
        } else {
          const f = HZF(D.who[id], id); if (!f) continue; if (g.parent !== scene) scene.add(g); const u = clamp((t - D.who[id].t) * HZ, 0, f.N - 1), i = Math.max(Math.min(Math.floor(u), f.N - 2), 0) * 7, k = u - i / 7, F = f.F;
          g.quaternion.copy(qa.set(F[i + 3], F[i + 4], F[i + 5], F[i + 6]).slerp(qb.set(F[i + 10], F[i + 11], F[i + 12], F[i + 13]), k)); g.position.set(F[i] + (F[i + 7] - F[i]) * k, F[i + 1] + (F[i + 8] - F[i + 1]) * k, F[i + 2] + (F[i + 9] - F[i + 2]) * k).sub(v.copy(p.c).applyQuaternion(g.quaternion));
        }
        g.visible = c.g.visible; now.push(g);
      }
      for (const g of shown) if (!now.includes(g)) g.visible = false; shown = now;
    };
  };

  const HIDE = `attribute float aPt;varying float vPt;uniform float uHid[${NP}];`, GONE = 'vPt=aPt;if(aPt>.5&&uHid[int(aPt+.5)]>.5)transformed=vec3(0.);';
  const VS = `${HIDE}uniform vec4 uDa[${MAX}],uDb[${MAX}];uniform int uDn;uniform float uCr;varying float vDm;
    vec3 dentAt(vec3 p,out float m){vec3 o=vec3(0.);m=0.;for(int i=0;i<${MAX};i++){if(i>=uDn)break;float r=uDa[i].w;if(r<=0.)continue;vec3 q=(p-uDa[i].xyz)*vec3(1.,.85,1.);float k=max(0.,1.-dot(q,q)/(r*r));k*=k;
        float a=dot(p,vec3(9.,13.,8.))+float(i)*2.1,f=abs(fract(a*.55+.35*sin(p.y*11.+p.x*7.))-.5)*2.;o+=uDb[i].xyz*k*(.66+.24*sin(dot(p,vec3(19.,23.,17.))+float(i)*2.)+.34*f);m=max(m,k*uDb[i].w);}
      if(uCr>0.&&p.z>.95&&p.y>.68){float k=exp(-pow((p.z-1.40+.10*p.x)/.15,2.))*(1.-smoothstep(.42,.76,abs(p.x)))*smoothstep(.68,.80,p.y);o.y+=uCr*.15*k*(.85+.15*sin(p.x*13.));m=max(m,k*uCr*.45);}
      return o;}`;
  // esconde a peca que caiu tambem na sombra
  RALI.dentShadow = (THREE, dents) => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.customProgramCacheKey = () => 'sombra-amasso'; m.onBeforeCompile = s => { Object.assign(s.uniforms, dents.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VS).replace('#include <begin_vertex>', '#include <begin_vertex>\n{float q;transformed+=dentAt(position,q);}' + GONE); }; return m; };
  const GLASS = `uniform vec4 uGc[4],uLb;
    vec2 crk(vec2 p,vec4 g,float w){ // x: linha da trinca, y: buraco
      vec2 q=p-g.xy;float r=length(q),a=atan(q.y,q.x),s=min(g.z,1.),n=texture2D(uNoise,p*.9+g.w).a-.5,n2=texture2D(uNoise,p*2.3+g.w).g-.5,N=13.,e=a*N/6.28318+g.w+n*1.5,id=floor(e),h=fract(sin(id*12.99+g.w)*4375.5);
      float ray=(1.-smoothstep(.0012,.0030+w,abs(fract(e)-.5)*r*6.28318/N))*step(r,s*(.30+.95*h));
      float rr=r*(15.-6.*s)+n2*1.3+h*.55,ring=(1.-smoothstep(.02,.07+w*14.,abs(fract(rr)-.5)))*step(r,s*(.14+.34*h))*.8;
      return vec2(clamp(ray+ring+(1.-smoothstep(.02,.055+.05*s,r+n*.05))*.9,0.,1.)*min(1.,.0045/w+.25),g.z>1.1?smoothstep(.47,.50,.5+n*.8+n2*.5+.32-r*.38):0.);}
    void smash(inout vec3 c){
      float l=vO.z,y=vO.y,w=max(length(fwidth(vO)),.0006)*.7;int zn=int(vP.x*10.);
      if(gGl>.01){int i=zn==5?0:zn==6?1:vO.x>0.?2:3;vec4 g=uGc[i];if(g.z>0.){vec2 k=crk(i<2?vec2(vO.x,l*1.25):vec2(l,y),i<2?vec4(g.x,g.y*1.25,g.zw):g,w)*gGl;c=mix(c,vec3(.50,.55,.56),k.x*.75);gGl*=1.-k.x*.8;c=mix(c,vec3(.004),k.y);gMt=max(gMt*(1.-k.y),k.y);gGl*=1.-k.y;}}
      if(abs(l)>1.35&&zn==1){float b=l>0.?(vO.x>0.?uLb.x:uLb.y):(vO.x>0.?uLb.z:uLb.w);if(b>.5){vec2 p=vec2(abs(vO.x),y),q=l>0.?HL(p):TL(p);float k=cv(rb(q,vec2(0.),l>0.?HLH:TLH,.02),w),n=texture2D(uNoise,q*3.1+vO.x).a,m=texture2D(uNoise,q*7.+.3).g;
          vec3 d=mix(vec3(.006),l>0.?vec3(.34,.36,.38):vec3(.22,.015,.01),smoothstep(.55,.62,n)*(.4+.6*m));c=mix(c,d,k);gE*=1.-k;gMt=max(gMt,k*.6);}}}`;

  // acrescenta o amasso a um material da carroceria que ja tem o seu proprio ajuste. So esconder: sem amasso (rodas usam o mesmo material)
  RALI.dentable = (m, dents, name) => {
    const f = m.onBeforeCompile, rim = /Rim/.test(name), paint = name === 'Paint', scratch = /Paint|Accent/.test(name), old = m.customProgramCacheKey; const base = name + (old && m.hasOwnProperty('customProgramCacheKey') ? old.call(m) : ''); m.customProgramCacheKey = () => 'amasso-' + base;
    m.onBeforeCompile = (s, r) => {
      f.call(m, s, r); Object.assign(s.uniforms, dents.u); const V = (a, b) => s.vertexShader = s.vertexShader.replace(a, b), F = (a, b) => s.fragmentShader = s.fragmentShader.replace(a, b);
      if (rim) { V('#include <common>', '#include <common>\n' + HIDE); V('#include <begin_vertex>', '#include <begin_vertex>\n' + GONE); return; }
      V('#include <common>', '#include <common>\n' + VS); V('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float dM=0.,dN;vec3 dP=position;if(uDn>0)dP+=dentAt(position,dM);vDm=dM;
        if(dM>0.){vec3 t=normalize(abs(objectNormal.y)<.9?cross(vec3(0.,1.,0.),objectNormal):cross(vec3(1.,0.,0.),objectNormal)),b=cross(objectNormal,t);
          vec3 a1=position+t*.02,a2=position+b*.02,e1=a1+dentAt(a1,dN)-dP,e2=a2+dentAt(a2,dN)-dP,nn=cross(e1,e2);float l=length(nn);if(l>1e-9)objectNormal=nn/l;}`); V('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=dP;' + GONE);
      if (name === 'LightF') { F('#include <common>', '#include <common>\nvarying float vPt;'); F('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vPt<-.5)totalEmissiveRadiance*=.0;'); }
      if (paint) {
        F('void main() {', `${GLASS}\nvoid main() {\nif(vPt<-10.5){if(vPt>-11.5?!(vO.z>1.5&&vO.y<.50):!(vO.z<-1.62&&vO.y<.545))discard;}else if(vPt<.5&&((uHid[11]>.5&&vO.z>1.5&&vO.y<.50)||(uHid[12]>.5&&vO.z<-1.62&&vO.y<.545)))discard;`);
        F('#include <common>', `#include <common>\nvarying float vPt;uniform float uHid[${NP}];`); F('livery(diffuseColor.rgb);', 'livery(diffuseColor.rgb);smash(diffuseColor.rgb);if(!gl_FrontFacing){diffuseColor.rgb=vec3(.022);gGl=0.;gMt=1.;gE=vec3(0.);}');
      }
      // camera na cabine (uHid[0]): a casca da lataria some do lado de dentro, para nao tapar o vidro
      if (!paint) F('#include <common>', `#include <common>\nuniform float uHid[${NP}];`); F('void main() {', 'void main() {\nif(uHid[0]>.5&&(!gl_FrontFacing' + (paint ? '||vO.y>1.36||vP.x>.2' : /Black/.test(name) ? '||(vO.y>.72&&vO.z>.1&&vO.z<1.75&&abs(vO.x)<.7)' : '') + '))discard;');
      if (scratch) { F('#include <common>', '#include <common>\nvarying float vDm;'); F('#include <roughnessmap_fragment>', `float gSc=0.;if(vDm>.02){vec2 q=vO.zy*vec2(.9,4.)+vO.x*.7;float a=texture2D(uNoise,q).a,b=texture2D(uNoise,vO.zy*vec2(3.1,2.7)+vO.x).g,st=texture2D(uNoise,vec2(vO.z*.5+vO.x*.3,vO.y*14.)).a;gSc=smoothstep(.66,.86,vDm*.60+a*.30+b*.16+(st-.5)*.22)*.92;diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.30*vDm),mix(vec3(.25,.25,.26),vec3(.085,.075,.07),smoothstep(.42,.70,b)),gSc);}
        #include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.5,gSc);`); F('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if(vDm>.02){vec2 q=vO.zy*.8+vO.x*.5;float h=texture2D(uNoise,q).a;vec3 g=vec3(0.,texture2D(uNoise,q+vec2(0.,.012)).a-h,texture2D(uNoise,q+vec2(.012,0.)).a-h);normal=normalize(normal-normalMatrix*g*min(vDm,1.)*2.6);}`); F('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-gSc;\n#endif'); }
    };
  };
})();
