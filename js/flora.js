// Vegetacao, capim, flores e objetos do cenario.
(() => {
  const { clamp, smooth, rng, fbm } = RALI.U;

  function atlas(THREE) {
    const S = 2048, Z = 2, h = S / 2 / Z, cv = document.createElement('canvas'); cv.width = cv.height = S; // desenha em 1024 logico, com o dobro de pontos
    const c = cv.getContext('2d', { willReadFrequently: true }), r = rng(5), SNOW = RALI.STAGE.snow; c.scale(Z, Z);
    const rgb = (a, g) => `rgb(${a.map(v => Math.min(255, v * g) | 0)})`;
    const leaf = (x, y, a, l, w, col, shade) => {
      const half = s => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * .22, s * w * 1.05, l * .62, s * w * .95, l, 0); c.closePath(); c.fill(); };
      c.save(); c.translate(x, y); c.rotate(a);
      if (shade) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(8,18,2,.42)'; c.translate(-2, 3); half(1); half(-1); c.translate(2, -3); c.globalCompositeOperation = 'source-over'; }
      const lit = r() < .5 ? 1 : -1; c.fillStyle = rgb(col, 1.10); half(lit); c.fillStyle = rgb(col, .84); half(-lit);
      c.strokeStyle = 'rgba(30,50,8,.28)'; c.lineWidth = .55; c.beginPath();
      for (let k = 1; k < 7; k++) { const u = k / 7.5, b = w * .74 * Math.sin(Math.PI * Math.min(1, u + .12)); for (const s of [-1, 1]) { c.moveTo(l * u, 0); c.lineTo(l * (u + .13), s * b); } } c.stroke();
      c.strokeStyle = 'rgba(225,235,160,.40)'; c.lineWidth = .9; c.beginPath(); c.moveTo(0, 0); c.lineTo(l * .93, 0); c.stroke(); c.restore();
    };
    const clip = (x, y, f) => { c.save(); c.beginPath(); c.rect(x, y, h, h); c.clip(); c.translate(x, y); f(); c.restore(); };
    // folhas (canto superior esquerdo do atlas; v do glTF cresce para baixo, igual ao canvas)
    clip(0, 0, () => {
      // um ramo inteiro: haste do pe ate a ponta e raminhos alternados, com vaos entre eles
      const tw = (x, y, a, L, lev, g) => {
        c.strokeStyle = '#5a4a2c'; c.lineWidth = SNOW ? (lev ? 2.2 : 4) : lev ? 1.4 : 2.4; if (SNOW) c.strokeStyle = '#4a4038'; const n = Math.round(L / 10); let px = x, py = y;
        for (let i = 1; i <= n; i++) {
          a += (r() - .5) * .26; const nx = px + Math.cos(a) * 10, ny = py + Math.sin(a) * 10; c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke(); px = nx; py = ny;
          const u = i / n, yl = r() < .05 ? 1 : 0, k = g * (.72 + .36 * r()); if (!lev && u > .25 && i % 4 === 0) tw(px, py, a + (i % 8 ? 1 : -1) * (.6 + r() * .4), L * .42, 1, g);
          if (SNOW) { for (const s of [-1, 1]) { const b = a + s * (.4 + r() * .5), l = 9 + r() * 17; c.lineWidth = 1.5; c.strokeStyle = r() < .42 ? '#c9d2dc' : '#54483e'; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); c.lineTo(px + Math.cos(b + s * .4) * l * 1.6, py + Math.sin(b + s * .4) * l * 1.6); c.stroke(); } if (r() < .35) { c.strokeStyle = '#dfe6ee'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(px, py - 1.5); c.lineTo(px - Math.cos(a) * 9, py - Math.sin(a) * 9 - 1.5); c.stroke(); } }
          else for (const s of [-1, 1]) if (r() < .82) leaf(px, py, a + s * (.55 + r() * .75), 25 + r() * 17, 6.5 + r() * 4, [(100 + r() * 34 + yl * 48) * k, (124 + r() * 36) * k, (50 + r() * 22) * k], true);
        }
        if (!SNOW) leaf(px, py, a, 34, 9, [118 * g, 142 * g, 60 * g], true);
      };
      if (SNOW) { for (let i = 0; i < 9; i++) { const u = (i + .3) / 10, s = i % 2 ? 1 : -1; tw(h * .5, h * (1 - u * .84), -Math.PI / 2 + s * (1.02 - .45 * u), h * (.20 + .26 * Math.sin(Math.PI * Math.min(1, .22 + u * .80))), 1, 1); } tw(h * .5, h - 2, -Math.PI / 2, h * .9, 1, 1); return; }
      // folhas inteiras e separadas, presas aos raminhos: de longe os vaos continuam aparecendo
      const twig = (x, y, a, L, g, w) => {
        const n = Math.max(3, Math.round(L / 27)); let px = x, py = y; const at = [];
        for (let i = 0; i < n; i++) { a += (r() - .5) * .20 + .02 * Math.sign(Math.cos(a)); const nx = px + Math.cos(a) * L / n, ny = py + Math.sin(a) * L / n; c.strokeStyle = '#5b4a2d'; c.lineWidth = w * (1 - .6 * i / n); c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke(); px = nx; py = ny; at.push([px, py, a]); }
        at.forEach(([X, Y, A], i) => { const yl = r() < .06 ? 1 : 0, k = g * (.74 + .42 * r()), col = [(96 + r() * 36 + yl * 50) * k, (124 + r() * 38) * k, (46 + r() * 24) * k], l = (47 + r() * 17) * (1 - .18 * i / n); if (r() < .93) leaf(X, Y, A + (i % 2 ? 1 : -1) * (.62 + r() * .55), l, l * .25, col, g > .9); if (r() < .45) leaf(X, Y, A - (i % 2 ? 1 : -1) * (.7 + r() * .5), l * .8, l * .2, col.map(v => v * .92), g > .9); });
        leaf(px, py, a, 56, 14, [112 * g, 142 * g, 56 * g], g > .9);
      };
      for (const [g, o] of [[.62, .5], [1.05, 0]]) {
        for (let i = 0; i < 6; i++) { const u = (i + .45 + o) / 7, s = (i + (o ? 1 : 0)) % 2 ? 1 : -1; twig(h * .5, h * (1 - u * .80), -Math.PI / 2 + s * (1.08 - .42 * u + (r() - .5) * .22), h * (.17 + .24 * Math.sin(Math.PI * Math.min(1, .25 + u * .75))) * (o ? .8 : 1), g, 2.4); }
        if (!o) twig(h * .5, h - 2, -Math.PI / 2, h * .80, g, 4);
      }
    });
    // galho de pinheiro. na serra: ramos separados, com e sem neve (a versao nevada ocupa o canto da samambaia)
    const fir = snow => {
      const q = rng(31), sq = rng(8), needles = (x, y, a, L, g) => {
        for (let d = 0; d < L; d += 2.1) for (const s of [-1, 1]) {
          const u = d / L, na = a + s * (.50 + q() * .55) * (1 - .45 * u), nl = (9 + q() * 7) * (1 - .25 * u), t = g * (.62 + q() * .62), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
          c.strokeStyle = rgb(SNOW ? [58, 88, 56] : [70, 106, 58], t); c.lineWidth = 1.5; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(na) * nl, py + Math.sin(na) * nl); c.stroke();
        }
        c.strokeStyle = '#3b2f22'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L * .9, y + Math.sin(a) * L * .9); c.stroke();
      };
      const cap = (x, y, a, L, w) => { // tufos: sombra azulada embaixo, branco em cima
        const B = []; for (let d = L * .06; d < L * .90; d += w * .42) { if (sq() < .10) { d += w * .8; continue; } B.push([x + Math.cos(a) * d + (sq() - .5) * w * .5, y + Math.sin(a) * d + (sq() - .5) * w * .5, w * (.55 + sq() * .55) * (1 - .45 * d / L)]); }
        const g = c.createLinearGradient(0, -w, 0, w); g.addColorStop(0, '#eef2f6'); g.addColorStop(.55, '#d3dce7'); g.addColorStop(1, '#93a5bb');
        for (const [bx, by, br] of B) { c.save(); c.translate(bx, by); c.rotate(a); c.scale(1.2, .82); c.fillStyle = g; c.beginPath(); for (let k = 0; k < 11; k++) { const e = k / 11 * 6.283, R = br * (.78 + sq() * .44); c.lineTo(Math.cos(e) * R, Math.sin(e) * R); } c.fill(); c.restore(); }
        for (let i = 0; i < L * w * .10; i++) { const [bx, by, br] = B[sq() * B.length | 0] || [x, y, 1], v = sq(); c.fillStyle = v < .4 ? 'rgba(120,140,165,.45)' : 'rgba(250,252,255,.6)'; c.fillRect(bx + (sq() - .5) * br * 1.7, by + (sq() - .5) * br * 1.2, 1 + sq(), 1); }
        for (let i = 0; i < L / 5; i++) { const d = sq() * L, na = a + (sq() < .5 ? -1 : 1) * (.5 + sq() * .5), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; c.strokeStyle = rgb([58, 88, 56], .6 + sq() * .5); c.lineWidth = 1.3; c.beginPath(); c.moveTo(px + Math.cos(na) * w * .4, py + Math.sin(na) * w * .4); c.lineTo(px + Math.cos(na) * w * 1.5, py + Math.sin(na) * w * 1.5); c.stroke(); } // agulhas que furam a neve
      };
      const N = 11, br = []; for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const t = (i + .15 + q() * .5 + (s > 0 ? .3 : 0)) / (N + .4), A = -(.42 + q() * .30 + t * .35); br.push([h / 2, h * (1 - t * .86) - 2, s > 0 ? A : -Math.PI - A, h * .46 * Math.pow(1 - t, .62) * (.74 + q() * .26) / Math.cos(A) * .92 + 12, .62 + .38 * t]); }
      needles(h / 2, h - 2, -Math.PI / 2, h * .91, .8);
      for (const [x, y, a, L, g] of br) {
        const tw = []; for (let k = 1; k < 7; k++) { const d = L * (k + q() * .5) / 7.4, l = Math.min(L * .30, 46) * (1.1 - k / 9) * (.7 + q() * .5); tw.push([x + Math.cos(a) * d, y + Math.sin(a) * d, a + (k % 2 ? 1 : -1) * (.55 + q() * .25), l]); }
        for (const [X, Y, A, l] of tw) needles(X, Y, A, l, g * .9);
        needles(x, y, a, L, g);
        if (snow) { for (const [X, Y, A, l] of tw) cap(X, Y, A, l, 6.5); cap(x, y, a, L, 10); }
      }
      if (snow) cap(h / 2, h - 2, -Math.PI / 2, h * .88, 11);
    };
    clip(h, 0, () => fir(false)); if (SNOW) clip(0, h, () => fir(true));
    // samambaia
    if (!SNOW) clip(0, h, () => {
      c.strokeStyle = '#58702a'; c.lineWidth = 6; c.beginPath(); c.moveTo(h / 2, h); c.lineTo(h / 2, 12); c.stroke();
      for (let i = 0; i < 34; i++) for (const s of [-1, 1]) {
        const t = i / 34, y = h * (1 - t), L = h * .46 * Math.sin(Math.PI * Math.min(1, t * .85 + .16)), g = .6 + .4 * t;
        leaf(h / 2, y, s > 0 ? -.35 : Math.PI + .35, L, 10, [(84 + r() * 30) * g, (122 + r() * 34) * g, (46 + r() * 20) * g]);
      }
    });
    // casca
    clip(h, h, () => {
      c.drawImage(RALI.TX.img.bark, 0, 0, h, h); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#8f8880'; c.fillRect(0, 0, h, h);
    });
    const im = c.getImageData(0, 0, S, S), d = im.data, out = new Uint8Array(d.length), bg = [SNOW ? [96, 90, 86] : [92, 112, 48], SNOW ? [44, 66, 43] : [52, 80, 44], SNOW ? [150, 165, 178] : [84, 118, 48], [109, 82, 56]];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const q = (y * S + x) * 4, o = q, b = bg[(y < S / 2 ? 0 : 2) + (x < S / 2 ? 0 : 1)], a = d[q + 3];
      for (let k = 0; k < 3; k++) out[o + k] = a < 8 ? b[k] : d[q + k];
      out[o + 3] = a;
    }
    const t = new THREE.DataTexture(out, S, S); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
    return t;
  }

  // coqueiro: tronco curvo com aneis e folhas compridas dobradas em V (usam o desenho da samambaia)
  RALI.palm = (THREE, lite) => {
    const P = [], N = [], U = [], C = [], I = [], r = rng(23), q = new THREE.Vector3(), n = new THREE.Vector3(), H = 7.6, bend = t => .95 * t * t, put = (p, m, u, v, c) => { P.push(p.x, p.y, p.z); N.push(m.x, m.y, m.z); U.push(u, v); C.push(c, c, c); };
    const RN = lite ? 4 : 22, SG = lite ? 5 : 10; for (let j = 0; j <= RN; j++) { const t = j / RN, R = (.155 + .13 * Math.exp(-t * 9) - .045 * t) * (lite ? 1 : 1 + .07 * (j % 2)); for (let k = 0; k <= SG; k++) { const a = k / SG * 6.28318; n.set(Math.cos(a), 0, Math.sin(a)); put(q.set(bend(t) + n.x * R, t * H - .3, n.z * R), n, .52 + .46 * k / SG, .52 + .46 * ((t * 5) % 1), (.95 - .25 * (j % 2)) * (t > .9 ? .6 : 1)); if (j && k) { const b = j * (SG + 1) + k; I.push(b - SG - 2, b - 1, b - SG - 1, b - SG - 1, b - 1, b); } } }
    const top = new THREE.Vector3(bend(1), H - .35, 0), nf = lite ? 14 : 27, S = lite ? 3 : 8, d = new THREE.Vector3(), s = new THREE.Vector3();
    for (let i = 0; i < nf; i++) {
      const a = i * 2.39996 + r() * .3, el = 1.05 - 1.45 * (i / nf) + (r() - .5) * .2, L = 3.4 + r() * 1.0 - (i < 3 ? .8 : 0), w = .44 + r() * .10, b = P.length / 3; d.set(Math.cos(a), 0, Math.sin(a)); s.set(-Math.sin(a), 0, Math.cos(a)); let x = 0, y = 0, e = el; const dr = 1.35 + r() * .7;
      for (let j = 0; j <= S; j++) { const t = j / S; for (const k of [-1, 0, 1]) { q.copy(top).addScaledVector(d, x).addScaledVector(s, k * w); q.y += y - Math.abs(k) * w * (.28 + .42 * t); n.set(0, 1, 0).multiplyScalar(.8).addScaledVector(d, .35).addScaledVector(s, k * .35).normalize(); put(q, n, .25 + k * .243, .995 - .488 * t, (.55 + .45 * Math.min(1, t * 2 + .1)) * (i > nf * .8 ? .72 : 1)); } x += Math.cos(e) * L / S; y += Math.sin(e) * L / S; e -= dr / S; }
      for (let j = 0; j < S; j++) for (const k of [0, 1]) { const o = b + j * 3 + k; I.push(o, o + 1, o + 4, o, o + 4, o + 3); }
    }
    if (!lite) for (let i = 0; i < 6; i++) { const g = new THREE.SphereGeometry(.12, 8, 6), a = i * 1.05, b = P.length / 3; for (let k = 0; k < g.attributes.position.count; k++) { n.fromBufferAttribute(g.attributes.normal, k); q.fromBufferAttribute(g.attributes.position, k).add(top); q.x += Math.cos(a) * .22; q.y -= .16; q.z += Math.sin(a) * .22; put(q, n, .7, .7, .55); } I.push(...[...g.index.array].map(v => v + b)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  };

  RALI.buildFlora = (THREE, scene, W, M, quality, renderer) => {
    const STG = RALI.STAGE, { GL_HEIGHT, GL_GRASS } = RALI.GL, tr = W.track, R = rng(77), map = atlas(THREE), nrm = { x: 0, y: 1, z: 0 };
    const uCam = { value: new THREE.Vector3() }, uNr = { value: 0 };
    const leafMat = close => {
    const fm = new THREE.MeshStandardMaterial({ map, alphaTest: .42, side: THREE.DoubleSide, roughness: .72, vertexColors: true, envMapIntensity: .5 });
    fm.customProgramCacheKey = () => 'folhas' + close; fm.uNr = uNr;
    fm.onBeforeCompile = s => {
      Object.assign(s.uniforms, W.uni, { uCam, uNr });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uNr;uniform vec3 uCam,uCar;uniform sampler2D uNoise;varying float vLeaf,vFd;varying vec3 vBloom;varying float vUp;' + (STG.snow ? 'varying vec3 vT;' : ''))
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vLeaf=(uv.x>.5&&uv.y>.5)?0.:1.;vUp=normal.y;vFd=0.;
          #ifdef USE_INSTANCING
          {vec3 o=instanceMatrix[3].xyz;float f=1.-smoothstep(uNr-3.5,uNr,distance(o+vec3(0.,4.,0.),uCam));vFd=${close ? '1.-f' : '(uv.x>.5&&uv.y<.5)?f:0.'};if(vFd>.995)transformed=vec3(0.);}
          {vec3 o=instanceMatrix[3].xyz;float k=max(position.y,0.);
           // vento em camadas: a mesma rajada que deita o capim balanca o tronco, depois o galho, depois a folha
           float gu=texture2D(uNoise,o.xz*.006+uTime*.022).r-.42,ph=o.x*.31+o.z*.17,g=.55*sin(uTime*1.1+ph)+3.2*gu,out1=length(position.xz);
           transformed.xz+=vec2(.010,.007)*k*g;
           transformed.y+=vLeaf*out1*.022*(sin(uTime*1.9+ph+position.x*.7+position.z*.9)+2.5*gu);
           transformed+=vLeaf*(.026+.07*max(gu,0.))*vec3(sin(uTime*3.1+position.x*4.+o.x),sin(uTime*2.7+position.z*5.),cos(uTime*3.4+position.y*4.+o.z));
           if(distance(o.xz,uCar.xz)<4.5){mat3 im=mat3(instanceMatrix);vec3 wp=(instanceMatrix*vec4(transformed,1.)).xyz;vec2 cd=wp.xz-uCar.xz;float cl=length(cd),bd=smoothstep(2.9,1.1,cl)*smoothstep(3.,.6,wp.y-uCar.y);vec3 mv=vec3(cd/(cl+.01)*bd*.8,-bd*k*.45*length(im[1])).xzy;transformed+=(transpose(im)*mv)/dot(im[0],im[0]);}
           ${STG.snow ? 'vT=(instanceMatrix*vec4(position,1.)).xyz;' : ''}}
          #endif`)
        .replace('#include <color_vertex>', 'vColor=color;vBloom=vec3(-1.);\n#ifdef USE_INSTANCING_COLOR\nif(instanceColor.r>9.)vBloom=instanceColor.rgb-10.;else vColor.rgb*=mix(vec3(1.),instanceColor.rgb,(uv.x>.5&&uv.y>.5)?0.:1.);\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLeaf,vFd;varying vec3 vBloom;varying float vUp;' + (STG.snow ? 'varying vec3 vT;uniform sampler2D uNoise;float gS=0.;vec3 gC=vec3(.72,.77,.84);' : ''))
        .replace('#include <map_fragment>', `
          vec4 tx=texture2D(map,vMapUv);
          vec2 dx=dFdx(vMapUv*2048.),dy=dFdy(vMapUv*2048.);float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));
          tx.a*=1.+max(0.,lod-.5)*(vMapUv.x>.5?.28:.24); if(vBloom.r>=0.&&vLeaf>.5)tx.rgb=vBloom*(.25+dot(tx.rgb,vec3(.3,.6,.1))*4.2);
          if(${close ? 'true' : 'vMapUv.x>.5&&vMapUv.y<.5'}){ // some aos poucos: na troca de malha, visto de lado e colado na camera
            float ds=length(vViewPosition),dn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
            if(${close ? '1.-dn' : 'dn'}<vFd||dn>smoothstep(.30,.65,ds))discard;
            vec3 fc=cross(dFdx(vViewPosition),dFdy(vViewPosition));float fz=length(fc);if(vLeaf>.5&&fz>1e-12)tx.a*=smoothstep(.03,${close ? '.16' : '.20'},abs(dot(fc/fz,vViewPosition/max(ds,1e-4))));}
          ${STG.snow ? `
          // neve em tufos na face de cima dos galhos; agulhas escuras por baixo, nas pontas e perto do tronco
          {vec3 fn=cross(dFdx(vViewPosition),dFdy(vViewPosition));float fl=length(fn),fu=fl>1e-12?(vec4(fn/fl,0.)*viewMatrix).y:0.;
           float nz=texture2D(uNoise,vT.xz*.19+vT.y*vec2(.13,.09)).a,lm=dot(tx.rgb,vec3(1.)),s=0.,dk=1.;
           if(vLeaf<.5)s=smoothstep(.62,.78,nz+vUp*.5)*.7;
           else if(vMapUv.x>.5){ // galho nevado pintado no canto da samambaia, que nao existe nesta etapa
             vec4 sx=texture2D(map,vMapUv+vec2(-.5,.5));float up=smoothstep(-.06,.20,fu),v=1.-vMapUv.y*2.;
             float m=smoothstep(-.05,.07,nz+(v-.5)*.10-mix(.62,.42,up));tx.a/=1.+max(0.,lod-.5)*.28;float bo=1.+max(0.,lod-1.)*.17;tx.a*=bo;sx.a*=bo;tx=mix(tx,sx,m);
             s=smoothstep(.16,.42,tx.b);gC=tx.rgb*1.04;dk=mix(${close ? '.72' : '.38'},1.,smoothstep(0.,.6,v))*mix(.62,1.,up);
           }else{s=smoothstep(.42,.58,vUp*.42+fu*.22+(nz-.5)*1.1+(lm-.6)*.45+.27);dk=.62;gC=mix(vec3(.50,.58,.70),vec3(.80,.84,.89),smoothstep(.3,1.,s));}
           diffuseColor*=tx;diffuseColor.rgb*=dk;gS=s;}` : 'diffuseColor*=tx;'}`)
        .replace('#include <color_fragment>', '#include <color_fragment>' + (STG.snow ? '\ndiffuseColor.rgb=mix(diffuseColor.rgb,gC*min(1.,.45+vColor.g*.75),gS*.96);' : ''))
        // a normal aponta para fora da copa dos dois lados da folha
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif(vLeaf>.5)normal=normalize(vNormal);\nelse if(vViewPosition.z<60.){vec3 sx=-dFdx(vViewPosition),sy=-dFdy(vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float q=dot(texture2D(map,vMapUv,2.).rgb,vec3(.4)),dt=dot(sx,r1);vec3 nn=abs(dt)*normal-sign(dt)*(dFdx(q)*r1+dFdy(q)*r2)*.16;float nl=length(nn);if(nl>1e-12&&nl<1e12)normal=nn/nl;}' + (STG.snow ? '\n{vec3 nu=normal+viewMatrix[1].xyz*gS*.7;float l=length(nu);if(l>1e-4)normal=nu/l;}' : ''))
        // luz do sol atravessando as folhas
        .replace('#include <opaque_fragment>', `
          #if NUM_DIR_LIGHTS>0
          {vec3 L=directionalLights[0].direction;vec3 Vd=normalize(vViewPosition);
           float sh=directLight.color.g/max(directionalLights[0].color.g,1e-4),tl=(pow(max(dot(-Vd,L),0.),4.)*.60+.22*clamp(dot(-normal,L)*.6+.4,0.,1.))*mix(.18,1.,sh);
           outgoingLight+=vLeaf*tl*${STG.snow ? '(1.-gS*.85)*' : ''}diffuseColor.rgb*vec3(1.1,1.25,.45)*directionalLights[0].color*.33*vColor.g;}
          #endif
          #include <opaque_fragment>`);
    };
    return fm; }, fm = leafMat(0);

    // ---------------- distribuicao
    const CS = 128, chunks = new Map(), solids = new Map();
    const WHITE = new THREE.Color(1, 1, 1), put = (kind, x, z, y, s, ry, col, tilt, sy = 1) => {
      const k = Math.floor(x / CS) + ',' + Math.floor(z / CS); let c = chunks.get(k); if (!c) chunks.set(k, c = { x: (Math.floor(x / CS) + .5) * CS, z: (Math.floor(z / CS) + .5) * CS, k: {} });
      (c.k[kind] || (c.k[kind] = [])).push({ x, y, z, s, ry, col, tilt, sy });
    };
    const brk = RALI.brk = RALI.makeBreakables(THREE, W), solid = (x, z, r, b) => { const k = Math.floor(x / 16) + ',' + Math.floor(z / 16); let a = solids.get(k); if (!a) solids.set(k, a = []); a.push({ x, z, r, b }); };
    const blocked = [];
    const free = (x, z, r) => blocked.every(b => Math.hypot(b.x - x, b.z - z) > b.r + r);
    const hsl = (h, s, l) => new THREE.Color().setHSL(h, s, l, THREE.LinearSRGBColorSpace);

    // chales
    const cabins = [];
    if (!STG.coast && !STG.arid && !STG.sand) for (const [s, side, off] of [[.06, 1, 26], [.21, -1, 27], [.335, 1, 25], [.47, -1, 26], [.62, 1, 27], [.80, -1, 26], [.90, 1, 28]]) {
      for (let j = 0; j < 40; j++) { // procura um lugar plano por perto
        const p = tr.at(s * tr.L + j * 12, side * off), y = W.height(p.x, p.z);
        const e = [[5, 5], [5, -5], [-5, 5], [-5, -5]].map(o => W.height(p.x + o[0], p.z + o[1])), v = Math.max(...e) - Math.min(...e);
        if (v < 2.6 && y > 3 && W.roadDist(p.x, p.z) > 20) {
          cabins.push({ x: p.x, z: p.z, y: Math.min(...e) + .5, ry: p.yaw + (side > 0 ? -Math.PI / 2 : Math.PI / 2) + Math.PI, s: 1 });
          blocked.push({ x: p.x, z: p.z, r: 8 }); solid(p.x, p.z, 4.6); break;
        }
      }
    }
    // patio da largada e das vilas: a mata para antes das tendas e das casas
    const open = []; for (let s = -95; s <= 80; s += 9) open.push(tr.at(s)); if (STG.coast) for (const f of [.13, .60]) for (let s = f * tr.L; s < f * tr.L + 425; s += 10) open.push(tr.at(s)); const yard = (x, z) => open.some(p => Math.hypot(p.x - x, p.z - z) < 27);
    RALI.sites = RALI.planRegion(W); for (const o of RALI.sites) if (o) blocked.push({ x: o.x, z: o.z, r: o.r + 3 });
    const EDGE = 1000, LOW = 13.5, DUNE = STG.sand ? (x, z) => W.height(x, z) < LOW && fbm(x / 85, z / 85, 2, 143) > -.02 ? 0 : 1 : W.duneAt, DRY = STG.arid || STG.sand, wetland = (x, z) => W.lakes.some(l => Math.hypot(x - l[0], z - l[1]) < l[2] + 62);
    for (let gz = -EDGE; gz < EDGE; gz += 8.5) for (let gx = -EDGE; gx < EDGE; gx += 8.5) {
      const x = gx + R() * 8.5, z = gz + R() * 8.5, rd = W.roadDist(x, z), a = R(), b = R(), c = R();
      if (rd < 9.5) continue;
      const y = W.height(x, z); if (y < 1.4 || y > 215) continue;
      W.normal(x, z, nrm); if (nrm.y < (STG.arid ? .60 : .72)) continue;
      const f = fbm(x / 170, z / 170, 3, 91) + fbm(x / 45, z / 45, 2, 95) * .4, lake = rd < 62 && W.lakes.some(l => l[2] < 70 && Math.hypot(x - l[0], z - l[1]) < l[2] + 26), dl = STG.coast ? W.land(x, z) : 0; if (DUNE(x, z) > .25) continue;
      // mata fechada nas regioes brasileiras: clareiras existem, mas sao excecao
      let dens = STG.snow ? (smooth(-.20, .22, f) * .85 + .035) * .9 * (rd < 24 ? .55 : 1) : STG.sand ? .42 : STG.arid ? .26 + .50 * smooth(-.30, .20, f) : STG.farm ? .20 + .70 * smooth(-.16, .10, f) : .24 + .56 * smooth(-.25, .20, f);
      if (STG.farm && Math.sin(x * .021 + z * .034) > .78 && rd > 14) dens = .9; if (STG.coast && dl < 60) dens *= .7; if (lake) dens *= .15; if (Math.hypot(x, z) > 850) dens *= .75; if (!STG.snow && rd < 27 && (rd < 11 || yard(x, z))) continue;
      if (a > dens || !free(x, z, 4)) continue;
      const pineP = smooth(18, 60, y + 25 * fbm(x / 210, z / 210, 2, 97));
      if (DRY && (wetland(x, z) ? b < (STG.sand ? .30 : .75) : b < .02)) { const s = .72 + c * .55; put('buriti', x, z, y - .05, s, R() * 6.28, WHITE); if (rd < 60) solid(x, z, .30 * s); }
      else if (STG.coast && b < .22 + .66 * smooth(420, 120, dl)) { const s = .72 + c * .62; put('palm', x, z, y - .05, s, R() * 6.28, hsl(.19 + R() * .06, .38, .75 + R() * .45)); if (rd < 60) solid(x, z, .30 * s); }
      else if (STG.farm && b < .20) { const s = .72 + c * .5; put('arau', x, z, y - .1, s, R() * 6.28, hsl(.29 + R() * .04, .22, .60 + R() * .25)); if (rd < 60) solid(x, z, .40 * s); }
      else {
        const euc = STG.farm && Math.sin(x * .021 + z * .034) > .72, s = (.8 + c * .65) * (STG.sand ? .38 : STG.arid ? .50 : STG.coast ? .58 : euc ? .85 : 1), v = STG.farm || STG.snow || STG.coast || STG.sand ? .5 + R() * .5 : R() * 1.6; let col;
        if (v < .022) col = new THREE.Color(10.92, 10.56, 10.06);        // ipe-amarelo
        else if (v < .036) col = new THREE.Color(10.50, 10.22, 10.58);  // ipe-roxo
        else if (v < .046) col = new THREE.Color(10.80, 10.42, 10.50);
        else col = STG.arid ? hsl(.11 + R() * .07, .34, .62 + R() * .35) : STG.snow ? hsl(.10 + R() * .06, .18, .55 + R() * .3) : hsl(.15 + R() * .11, .32, .50 + R() * .42);
        if (STG.snow && v < .046) col = hsl(.10, .2, .6);
        put(R() < .5 ? 'oak' : 'oakb', x, z, y - .1, s, R() * 6.28, euc ? hsl(.24 + R() * .05, .20, .55 + R() * .3) : col, 0, euc ? 1.75 + R() * .3 : STG.snow ? 1.18 : 1); if (rd < 60) solid(x, z, .5 * s);
      }
    }
    // sub-bosque ao longo da pista
    for (let i = 0; i < tr.N; i++) for (let q = 0; q < (STG.snow ? 7 : 15); q++) {
      const lat = (8.2 + Math.pow(R(), 1.6) * 34) * (R() < .5 ? -1 : 1), p = tr.at((i + R()) * tr.ds, lat), rd = W.roadDist(p.x, p.z);
      if (rd < 7.8 || !free(p.x, p.z, 1) || DUNE(p.x, p.z) > .3) continue;
      if (rd > 9 && W.lakes.some(l => l[2] < 70 && Math.hypot(p.x - l[0], p.z - l[1]) < l[2] + 22) && i % 5) continue;
      const y = W.height(p.x, p.z); if (y < 1.2) continue; W.normal(p.x, p.z, nrm); if (nrm.y < .75) continue;
      const f = fbm(p.x / 28, p.z / 28, 2, 99), v = R();
      if (!STG.snow && rd > 13 && v > .965 && !DUNE(p.x, p.z)) { put(R() < .5 ? 'oak' : 'oakb', p.x, p.z, y - .05, .26 + R() * .22, R() * 6.28, hsl(.17 + R() * .09, .36, .55 + R() * .45), 0, .9 + R() * .4); continue; }
      const shrub = (h, tall) => put('bush', p.x, p.z, y, (rd < 10.6 ? .35 + R() * .3 : .6 + R() * .75), R() * 6.28, h, 0, rd < 10.6 ? 1 : 1 + R() * tall);
      if (rd > 10.6 && rd < 27 && yard(p.x, p.z)) continue;
      if (!STG.snow && (STG.sand ? v < .05 : v < .17) && rd < 24) { put('touca', p.x, p.z, y, rd < 10 ? .45 + R() * .2 : .65 + R() * .6, R() * 6.28, hsl(.16 + R() * .07, .30, .55 + R() * .4), 0, .85 + R() * .4); continue; }
      if (DRY) { if (v > .52 - .25 * smooth(-.2, .3, f)) shrub(hsl(.10 + R() * .09, .36, .55 + R() * .42), .5); else if (v < .14) put('fern', p.x, p.z, y, .5 + R() * .5, R() * 6.28, hsl(.13 + R() * .05, .45, .7 + R() * .5)); }
      else if (STG.snow) { if (v > .93 && rd > 10) put('bush', p.x, p.z, y, .5 + R() * .6, R() * 6.28, hsl(.14 + R() * .06, .2, .5 + R() * .3)); }
      else if ((STG.farm || W.land(p.x, p.z) < 400) && rd > 12 && v > .985 - .05 * smooth(-.1, .3, f)) put('banana', p.x, p.z, y, .9 + R() * .7, R() * 6.28, hsl(.20 + R() * .05, .30, .75 + R() * .35));
      else if (v < .20 + .26 * smooth(-.2, .2, f)) put('fern', p.x, p.z, y, .6 + R() * .55, R() * 6.28, hsl(.22 + R() * .08, .4, .6 + R() * .5));
      else if (v > .60) shrub(hsl(.17 + R() * .1, .32, .42 + R() * .42), .7);
    }
    // pedras
    for (let i = 0; i < (STG.sand ? 0 : STG.arid ? 1300 : STG.farm || STG.coast ? 500 : 1500); i++) {
      const x = (R() * 2 - 1) * 950, z = (R() * 2 - 1) * 950, rd = W.roadDist(x, z), y = W.height(x, z);
      if (rd < 11 || y < -1.5 || !free(x, z, 3) || DUNE(x, z) > .2) continue;
      const s = .35 + Math.pow(R(), 3) * 2.6; put(R() < .5 ? 'rock_a' : 'rock_b', x, z, y + s * .1, s, R() * 6.28, new THREE.Color().setScalar(.75 + R() * .5)); if (s > .6 && rd < 60) solid(x, z, s * .8);
    }

    // ---------------- malhas instanciadas
    const geo = n => { let g; M[n].traverse(o => { if (o.isMesh) g = o.geometry; }); return g; };
    const rm = new THREE.MeshStandardMaterial({ roughness: .95 });
    rm.onBeforeCompile = s => {
      Object.assign(s.uniforms, W.uni, RALI.TX.uni);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vWN;varying float vTop;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_INSTANCING\nvW=(instanceMatrix*vec4(position,1.)).xyz;vWN=mat3(instanceMatrix)*normal;vTop=normalize(mat3(instanceMatrix)*position).y;\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNoise;varying vec3 vW,vWN;varying float vTop;vec3 gV;vec2 gO;' + RALI.TX.glsl)
        .replace('#include <color_fragment>', `#include <color_fragment>
          {float m=texture2D(uNoise,vW.xz*.05+.4).a;vec3 Nn=normalize(vWN),P=vW*.30;vec4 t;texTri(2.,P,Nn,dFdx(P),dFdy(P),t,gV);gO=vec2(gQ.x,t.a);
          diffuseColor.rgb*=${RALI.gl3(STG.arid ? [.44, .20, .11] : [.29, .27, .24])}*t.rgb;vec4 g;vec3 gn;vec3 Q=vW*.55;texTri(1.,Q,Nn,dFdx(Q),dFdy(Q),g,gn);float k=smoothstep(.45,.62,mix(vTop,Nn.y,.35)*.9+(m-.5)*1.3+(g.a-t.a)*.55);
          diffuseColor.rgb=mix(diffuseColor.rgb,${STG.snow ? 'mix(vec3(.56,.63,.74),vec3(.78,.81,.86),smoothstep(.3,1.,k))' : STG.arid ? 'vec3(.42,.20,.10)*g.rgb' : 'vec3(.070,.115,.024)*g.rgb'},k*${STG.arid ? '.35' : '.92'});gV=mix(gV,gn*.7,k);gO=mix(gO,vec2(${STG.snow ? '1.' : 'gQ.x'},.2),k);}`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=.95-.30*smoothstep(.45,.85,gO.y);').replace('#include <lights_fragment_end>', RALI.TX.occl('gO.x', 'nG'))
        .replace('#include <normal_fragment_maps>', 'vec3 nG=normal;normal=normalize(normal+(viewMatrix*vec4(gV,0.)).xyz*1.2);');
    };
    // a arvore detalhada leva junto a versao simples, usada so para desenhar a sombra (muito mais leve)
    const join = (a, b) => {
      const g = new THREE.BufferGeometry(), na = a.attributes.position.count;
      for (const k in a.attributes) { const p = a.attributes[k], q = b.attributes[k], A = new p.array.constructor(p.array.length + q.array.length); A.set(p.array); A.set(q.array, p.array.length); g.setAttribute(k, new THREE.BufferAttribute(A, p.itemSize, p.normalized)); }
      const I = new Uint32Array(a.index.count + b.index.count); I.set(a.index.array); b.index.array.forEach((v, i) => { I[a.index.count + i] = v + na; });
      g.setIndex(new THREE.BufferAttribute(I, 1)); g.setDrawRange(0, a.index.count); g.userData = { full: a.index.count, lite: b.index.count }; g.boundingBox = a.boundingBox; g.boundingSphere = a.boundingSphere; return g;
    };
    const DEF = {
      oak: [join(geo('oak_hi'), geo('oak_lo')), geo('oak_lo'), fm, 75, 1e9], oakb: [join(geo('oakb_hi'), geo('oakb_lo')), geo('oakb_lo'), fm, 75, 1e9],
      fern: [geo('fern'), null, fm, 170, 170], bush: [geo('bush'), null, fm, 260, 260], rock_a: [geo('rock_a'), null, rm, 520, 520], rock_b: [geo('rock_b'), null, rm, 520, 520]
    };
    if (STG.coast) { const lo = RALI.palm(THREE, true); DEF.palm = [join(RALI.palm(THREE), lo), lo, fm, 170, 1e9]; }
    if (STG.farm) { const lo = RALI.araucaria(THREE, true); DEF.arau = [join(RALI.araucaria(THREE), lo), lo, fm, 95, 1e9]; } if (DRY) { const lo = RALI.buriti(THREE, true); DEF.buriti = [join(RALI.buriti(THREE), lo), lo, fm, 120, 1e9]; }
    if (!STG.snow) DEF.touca = [RALI.touceira(THREE), null, fm, 130, 130];
    if (!STG.snow && !DRY) DEF.banana = [RALI.bananeira(THREE), null, fm, 260, 260];
    const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), lods = [];
    let trees = 0; const wood = RALI.makeTrees(THREE, scene, W, { renderer, uCam, leafMat, snow: STG.snow, high: quality });
    for (const c of chunks.values()) for (const kind in c.k) {
      const list = c.k[kind], [hi, lo, mt, , far] = DEF[kind], n = list.length, mats = new Float32Array(n * 16), cols = new Float32Array(n * 3);
      list.forEach((o, i) => { eu.set((R() - .5) * .08, o.ry, (R() - .5) * .08); q4.setFromEuler(eu); p3.set(o.x, o.y, o.z); s3.set(o.s * (o.sy > 1.4 && lo ? .66 : 1), o.s * o.sy, o.s * (o.sy > 1.4 && lo ? .66 : 1)); m4.compose(p3, q4, s3).toArray(mats, i * 16); o.col.toArray(cols, i * 3); });
      if (lo) { trees += n; wood.add(kind, hi, lo, mt, mats, cols, n, c.x, c.z); continue; }
      const a = new THREE.InstancedMesh(hi, mt, n); a.instanceMatrix.array.set(mats); a.instanceColor = new THREE.InstancedBufferAttribute(cols, 3); a.computeBoundingSphere(); a.matrixAutoUpdate = false; a.receiveShadow = true; a.castShadow = kind !== 'fern' && kind !== 'touca'; scene.add(a); lods.push({ x: c.x, z: c.z, a, far: far * (quality ? 1 : .6) });
    }
    wood.finish();
    const forMirror = on => { wood.mirror(on); for (const l of lods) { if (on) { l.va = l.a.visible; l.a.visible = false; } else l.a.visible = l.va; } };
    const updateLOD = p => { wood.update(p); for (const l of lods) l.a.visible = Math.hypot(l.x - p.x, l.z - p.z) - 64 < l.far; };

    // ---------------- capim (segue a camera, tudo na GPU)
    const mkGrass = (count, radius, geo, flower) => {
      const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; g.setAttribute('position', geo.attributes.position); g.setAttribute('normal', geo.attributes.normal);
      const o = new Float32Array(count * 4), r = rng(flower ? 9 : 3); for (let i = 0; i < o.length; i++) o[i] = r();
      g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = count;
      const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8, envMapIntensity: .5 });
      m.onBeforeCompile = s => {
        Object.assign(s.uniforms, W.uni, { uCam: uCam });
        s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
          uniform sampler2D uNoise;uniform float uTime;uniform vec3 uCam;uniform vec3 uCar;attribute vec4 aO;varying vec3 vC;varying float vE;${GL_HEIGHT}${GL_GRASS}`)
          .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);vE=normal.x;')
          .replace('#include <begin_vertex>', `
            float RR=${radius.toFixed(1)};
            vec2 w=uCam.xz+(fract(aO.xy-uCam.xz/(2.*RR))-.5)*2.*RR;
            vec2 h=hr(w);float dc=length(w-uCam.xz)/RR;
            float hx=hr(w+vec2(1.,0.)).x-hr(w-vec2(1.,0.)).x,hz=hr(w+vec2(0.,1.)).x-hr(w-vec2(0.,1.)).x;
            float sl=length(vec2(hx,hz))*.5;
            float n=texture2D(uNoise,w*.011).a,n2=texture2D(uNoise,w*.045).g;
            float k=smoothstep(${flower ? '6.6,8.' : '5.3,8.5'},h.y+(n2-.5)*2.6)*smoothstep(.95,.6,sl)*smoothstep(1.2,2.4,h.x)*smoothstep(1.,.72,dc);
            ${flower ? 'k*=smoothstep(.57,.65,n);' : STG.sand ? 'k*=smoothstep(.40,.60,n)*smoothstep(15.5,12.,h.x);' : STG.arid ? 'k*=.55+.75*smoothstep(.30,.50,n);' : STG.snow ? 'k*=smoothstep(.58,.68,n)*.70;if(aO.w<.35)k=0.;' : 'k*=.80+1.05*n;'}
            ${(STG.sand ? [] : STG.dunes || []).map(d => `k*=smoothstep(${(d[2] * .80).toFixed(1)},${(d[2] * 1.1).toFixed(1)},length(w-vec2(${d[0].toFixed(1)},${d[1].toFixed(1)}))+(n-.5)*50.);`).join('')}
            float sc=k*(${flower ? '.75+.6*aO.z' : '.60+.75*aO.z'});
            float an=aO.w*6.2832;mat2 rot=mat2(cos(an),-sin(an),sin(an),cos(an));
            vec3 transformed=position*sc;transformed.xz=rot*transformed.xz;
            float ph=position.y*position.y;
            float wv=texture2D(uNoise,w*.006+uTime*.022).r-.42;
            transformed.xz+=vec2(.9,.6)*wv*ph*sc*1.5+ph*sc*.06*sin(uTime*4.+aO.zw*30.);
            vec2 cd=w-uCar.xz;float cl=length(cd);transformed.xz+=cd/(cl+.01)*smoothstep(2.6,1.,cl)*position.y*.7;transformed.y*=1.-.6*smoothstep(2.4,1.,cl);
            transformed+=vec3(w.x,h.x-.03,w.y);
            float tip=clamp(position.y*1.7,0.,1.);
            vec3 gt=grassTint(w);
            ${flower ? `vec3 fc=fract(aO.z*7.3)<.3?vec3(.75,.58,.10):fract(aO.z*7.3)<.70?vec3(.72,.72,.68):fract(aO.z*7.3)<.9?vec3(.44,.20,.52):vec3(.62,.14,.08);
              vC=mix(gt*.9,fc,step(.42,position.y));` : 'vC=gt*mix(.42,1.85,tip)*(.75+.5*aO.w);float dry=step(.955-.10*n2,fract(aO.z*17.3));vC=mix(vC,vec3(.30,.27,.075)*mix(.35,1.2,tip),dry*.75);' + (STG.snow ? 'vC=mix(vC*.9,vec3(.70,.75,.82),smoothstep(.55,1.,tip)*.45*step(.45,aO.z));' : '') + (RALI.LIGHT.wet && !STG.snow ? `vC=max(mix(vec3(dot(vC,vec3(.3,.6,.1))),vC,${(1 + .3 * RALI.LIGHT.wet).toFixed(3)}),0.)*${(1 - .26 * RALI.LIGHT.wet).toFixed(3)};` : '')}
            ${STG.farm ? 'if(gt.r>gt.g*1.5)k*=step(.86,aO.z);' : ''}if(k<.04)transformed=vec3(0.,-1e4,0.);`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC;varying float vE;').replace('#include <color_fragment>', flower ? 'diffuseColor.rgb=mix(vC,vec3(.75,.42,.03),smoothstep(.55,.70,vE))*(vE>.001?mix(1.05,.72,vE):1.);' : 'diffuseColor.rgb=vC*(1.12-.34*smoothstep(.05,.5,abs(vE))+.16*step(0.,vE));')
          .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
          .replace('#include <opaque_fragment>', `
            #if NUM_DIR_LIGHTS>0
            {float tl=pow(max(dot(-normalize(vViewPosition),directionalLights[0].direction),0.),3.)*mix(.12,1.,directLight.color.g/max(directionalLights[0].color.g,1e-4));outgoingLight+=tl*diffuseColor.rgb*vec3(1.1,1.2,.5)*directionalLights[0].color*.22;}
            #endif
            #include <opaque_fragment>`);
      };
      m.customProgramCacheKey = () => 'capim' + radius + !!flower; // cada variante precisa do proprio shader
      const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.receiveShadow = true; scene.add(me); grasses.push(me); return me;
    };
    const grasses = [];
    const tuft = far => { if (far) { const P = [], N = [], I = [], r = rng(12); for (let i = 0; i < 6; i++) { const a = r() * 6.28, bx = (r() - .5) * .62, bz = (r() - .5) * .62, h = .32 + r() * .46, w = .021, ln = .06 + r() * .28, ca = Math.cos(a), sa = Math.sin(a), b = P.length / 3; for (const q of [-1, 1]) { P.push(bx - q * w * sa, 0, bz + q * w * ca); N.push(q, 1, 0); } P.push(bx + ln * ca, h, bz + ln * sa); N.push(0, 1, 0); I.push(b, b + 1, b + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
      const P = [], N = [], I = [], r = rng(8);
      for (let i = 0; i < 9; i++) {
        const a = r() * 6.28, bx = (r() - .5) * .50, bz = (r() - .5) * .50, h = .30 + r() * r() * .50, w = .0085 + r() * .0075, ln = .06 + r() * .30, ca = Math.cos(a), sa = Math.sin(a), b = P.length / 3;
        for (const [t, ww] of [[0, 1], [.5, .8]]) for (const s of [-1, 1]) { const o = ln * t * t; P.push(bx + s * w * ww * -sa + o * ca, h * t, bz + s * w * ww * ca + o * sa); N.push(s, 1, 0); }
        P.push(bx + ln * ca, h, bz + ln * sa); N.push(0, 1, 0); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3, b + 2, b + 3, b + 4);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
    };
    const flowerG = () => {
      const P = [], N = [], I = [], cen = [], r = rng(4);
      for (let i = 0; i < 4; i++) {
        const x = (r() - .5) * .5, z = (r() - .5) * .5, h = .43 + r() * .16, b0 = P.length / 3;
        P.push(x - .012, 0, z, x + .012, 0, z, x, .419, z); I.push(b0, b0 + 1, b0 + 2);
        const b = P.length / 3; P.push(x, h - .01 > .42 ? h - .01 : .425, z); for (let k = 0; k < 20; k++) { const a = k / 20 * 6.283, q = .017 + .024 * Math.abs(Math.cos(a * 2.5)) ** .7; P.push(x + Math.cos(a) * q, h + .025, z + Math.sin(a) * q); } cen.push(b);
        for (let k = 0; k < 20; k++) I.push(b, b + 1 + k, b + 1 + (k + 1) % 20);
      }
      for (let i = 0; i < P.length / 3; i++) N.push(cen.includes(i) ? 1 : 0, 1, 0);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
    };
    const tg = tuft();
    mkGrass(quality ? 52000 : 16000, 34, tg); if (quality) mkGrass(70000, 88, tuft(true)); if (!DRY && !STG.snow) mkGrass(quality ? 9000 : 3500, 60, flowerG(), true);

    // ---------------- objetos
    const instance = (name, list, cols, shadow = true, extra = 0) => { // extra: copias escondidas por item, usadas como pedacos
      const out = []; if (!list.length) return out;
      M[name].updateMatrixWorld(true);
      M[name].traverse(o => {
        if (!o.isMesh) return;
        const im = new THREE.InstancedMesh(o.geometry, RALI.propMaterial(o.material), list.length * (1 + extra)); for (let i = list.length; i < im.count; i++) im.setMatrixAt(i, m4.makeScale(0, 0, 0));
        list.forEach((t, i) => { eu.set(0, t.ry, 0); q4.setFromEuler(eu); im.setMatrixAt(i, m4.compose(p3.set(t.x, t.y, t.z), q4, s3.setScalar(t.s || 1))); if (cols && o.material.name === 'Shirt') im.setColorAt(i, cols[i % cols.length]); });
        im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere(); im.boundingSphere.radius += 40; scene.add(im); out.push(im);
      }); return out;
    };
    if (cabins.length) instance('cabin', cabins);
    const canvasTex = (w, h, f) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; f(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; return t; };
    RALI.signModels(THREE, M, canvasTex);
    const signs = [[], [], [], []], fans = [], hay = [], flags = [];
    for (const n of tr.notes) {
      if (n.jump || n.sev > 4) continue;
      const c = (n.dir > 0 ? 0 : 1) + (n.sev <= 2 ? 2 : 0), cnt = clamp(Math.round((n.end - n.i) * tr.ds / 16), 2, 5);
      for (let j = 0; j < cnt; j++) {
        const i = n.i + (n.end - n.i) * (j + .8) / cnt, p = tr.at(i * tr.ds, -n.dir * 8.6); if (W.roadDist(p.x, p.z) < 7.5) continue;
        signs[c].push({ x: p.x, z: p.z, y: W.height(p.x, p.z), ry: p.yaw + Math.PI - n.dir * .42 });
      }
    }
    signs.forEach((l, c) => { const ims = instance('sign' + c, l); l.forEach((o, i) => solid(o.x, o.z, .55, brk.add('sign', ims.map(im => [{ im, i }])))); });
    // publico: largada, saltos e curvas fechadas
    const crowd = (s, side, n, len) => { for (let i = 0; i < n; i++) { const p = tr.at(s + (R() - .5) * len, side * (10.5 + R() * 5)); if (W.roadDist(p.x, p.z) < 9.5 || W.height(p.x, p.z) < 1.5) continue; fans.push({ x: p.x, z: p.z, y: W.height(p.x, p.z), ry: p.yaw + (side > 0 ? -Math.PI / 2 : Math.PI / 2) + (R() - .5), s: .92 + R() * .15 }); } };
    crowd(8, 1, 38, 70); crowd(8, -1, 38, 70);
    tr.jumps.forEach((j, i) => { crowd(j * tr.ds + 14, i % 2 ? 1 : -1, 14, 30); for (const l of [-7.4, 7.4]) { const p = tr.at(j * tr.ds, l); flags.push({ x: p.x, z: p.z, y: W.height(p.x, p.z), ry: R() * 6 }); } });
    tr.notes.filter(n => !n.jump && n.sev <= 2).forEach(n => crowd((n.i + n.end) / 2 * tr.ds, n.dir, 12, 24));
    for (let i = 0; i < 9; i++) for (const l of [-9, 9]) { const p = tr.at(i * 9 - 30, l); flags.push({ x: p.x, z: p.z, y: W.height(p.x, p.z), ry: R() * 6 }); }
    tr.notes.filter(n => !n.jump && n.sev <= 3).forEach(n => { for (let j = 0; j < 3; j++) { const p = tr.at(n.i * tr.ds + 4 + j * 1.6, n.dir * 7.4); if (W.roadDist(p.x, p.z) < 6.6) continue; hay.push({ x: p.x, z: p.z, y: W.height(p.x, p.z), ry: p.yaw }); } });
    const sc = ['#d7261e', '#f2c21a', '#1c7a3e', '#1f55b5', '#f2efe6', '#e8681a', '#7a2c8f'].map(c => new THREE.Color(c));
    const people = RALI.crowd(THREE, scene, W, M, fans, quality); { const ims = instance('hay', hay, null, true, 4); hay.forEach((o, i) => solid(o.x, o.z, .75, brk.add('hay', [ims.map(im => ({ im, i }))], { split: [0, 1, 2, 3].map(k => ims.map(im => ({ im, i: hay.length + i * 4 + k }))) }))); const fl = instance('flag', flags, sc); flags.forEach((o, i) => solid(o.x, o.z, .12, brk.add('flag', [fl.map(im => ({ im, i }))]))); }
    const balloons = [];
    for (const [x, z, y, s] of [[230, 60, 105, 1.3], [-420, 40, 90, 1.1], [60, -420, 120, 1.2], [480, 420, 130, 1.4], [-150, 150, 150, 1]]) { const b = M.balloon.clone(true); b.position.set(x, y, z); b.scale.setScalar(s); b.visible = !RALI.LIGHT.rain && !RALI.LIGHT.snowfall && !RALI.LIGHT.night && RALI.LIGHT.id !== 'neblina' && !STG.snow && !STG.coast && !STG.sand; scene.add(b); balloons.push({ b, y, x }); }
    // passaros
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .35, 0, 0, -.35, 1.1, 0, -.1, 0, 0, .35, -1.1, 0, -.1, 0, 0, -.35], 3));
    const bm = new THREE.MeshBasicMaterial({ color: 0x1c2226, side: THREE.DoubleSide });
    bm.onBeforeCompile = s => { s.uniforms.uTime = W.uni.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y+=abs(position.x)*.7*sin(uTime*9.+float(gl_InstanceID)*1.7);'); };
    const birds = new THREE.InstancedMesh(bg, bm, 60); birds.frustumCulled = false; scene.add(birds);
    const update = (t, cam, cars) => {
      uCam.value.copy(cam); updateLOD(cam); people.update(t, cam, cars);
      balloons.forEach((o, i) => { o.b.position.y = o.y + 4 * Math.sin(t * .15 + i); o.b.position.x = o.x + 12 * Math.sin(t * .03 + i * 2); });
      for (let i = 0; i < 60; i++) {
        const f = i / 20 | 0, a = t * (.10 + f * .02) + f * 2.1 + (i % 20) * .035, rr = [150, 260, 190][f] + (i * 37 % 23), c = [[195, 130], [-300, 100], [300, -250]][f];
        eu.set(0, -a, 0); q4.setFromEuler(eu); birds.setMatrixAt(i, m4.compose(p3.set(c[0] + Math.cos(a) * rr, [38, 75, 85][f] + (i * 13 % 11) + 4 * Math.sin(t * .4 + i), c[1] + Math.sin(a) * rr), q4, s3.setScalar(1)));
      }
      birds.instanceMatrix.needsUpdate = true;
    };
    const near = (x, z, f) => { const a = Math.floor(x / 16), b = Math.floor(z / 16); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = solids.get((a + i) + ',' + (b + j)); if (l) for (const o of l) f(o); } };
    return { update, near, solid, blocked, trees, canvasTex, grasses, forMirror, people };
  };
})();
