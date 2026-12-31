// Cabine: interior esculpido (assets/cabin.js), telas, luvas e mangas que acompanham o volante, limpadores e para-brisa.
// Medidas em metros no espaco do modelo do carro: +X esquerda, +Z frente, y a partir do chao.
(() => {
  const { clamp, lerp } = RALI.U, F = 'Boleia,Bahnschrift,"Arial Narrow",sans-serif', EYE = [.355, 1.168, -.315];
  RALI.makeCockpit = (THREE, W, T, cfg) => {
    const K = RALI.CABIN, L = RALI.LIGHT, ST = RALI.STAGE, V3 = THREE.Vector3, HUB = K.hub, root = new THREE.Group(), api = { root, on: false }, v = (x, y, z) => new V3(x, y, z); root.visible = false; root.position.y = -RALI.CAR.COM;

    // ---------------- relevo fino dos materiais: r,g = inclinacao, b = altura
    const relief = (n, f, amp) => { const h = new Float32Array(n * n), d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = f(i / n, j / n); const at = (i, j) => h[((j + n) % n) * n + (i + n) % n];
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = (j * n + i) * 4; d[q] = clamp(127.5 + (at(i + 1, j) - at(i - 1, j)) * amp, 0, 255); d[q + 1] = clamp(127.5 + (at(i, j + 1) - at(i, j - 1)) * amp, 0, 255); d[q + 2] = h[j * n + i] * 255; d[q + 3] = 255; }
      const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
    const { fbm } = RALI.U, frac = x => x - Math.floor(x), S2 = Math.sin, TAU = 6.28318;
    const D = {
      twill: relief(128, (u, w) => { const a = frac(u * 16 + w * 16), b = frac(u * 16 - w * 16); return clamp(.35 + .5 * S2(a * Math.PI) - .18 * (b < .18) + .12 * fbm(u * 32, w * 32, 2, 7, 32), 0, 1); }, 260),
      grain: relief(256, (u, w) => clamp(.5 + .55 * fbm(u * 48, w * 48, 3, 3, 48) + .25 * fbm(u * 8, w * 8, 2, 5, 8), 0, 1), 330),
      carbon: relief(128, (u, w) => { const x = u * 8, y = w * 8, a = (Math.floor(x) + Math.floor(y)) % 4 < 2; return (a ? .55 + .45 * S2(frac(x) * Math.PI) : .10 + .35 * S2(frac(y) * Math.PI)); }, 120)
    };
    const uni = { uInv: { value: new THREE.Matrix4() }, uSunL: { value: v(0, 1, 0) }, uAmb: { value: L.night ? 3.2 : L.rain ? 5.2 : L.lamps ? 5.4 : 5.0 }, uLcd: { value: new V3(HUB[0], .93, .55) }, uGlow: { value: new THREE.Color(...(L.night ? [.030, .042, .036] : L.lamps ? [.012, .016, .014] : [0, 0, 0])) }, uNoise: W.uni.uNoise };
    // cor, cor do detalhe, terceira cor, aspereza, metal, relevo, repeticoes por metro, forca, brilho de tecido
    const DEF = {
      suede: ['#37383c', 0, 0, .97, 0, 'grain', 11, .55, .5], glove: ['#2f3034', '#efe6d0', '#ffbf1f', .82, 0, 'grain', 12, .7, .25], suit: ['#c4340c', '#f1e7cf', '#ffbf1f', .92, 0, 'twill', 34, .6, .35], flock: ['#45464b', 0, 0, .98, 0, 'grain', 7, .65, .45], door: ['#3a3b40', '#0e5a3e', '#0e5a3e', .86, 0, 'grain', 6, .5, .3], liner: ['#6b6d70', 0, 0, .97, 0, 'grain', 8, .4, .3], seat: ['#26272b', '#a5231a', '#a5231a', .93, 0, 'twill', 26, .5, .3], foam: ['#1f2023', 0, 0, .96, 0, 'grain', 9, .8, .3],
      carbon: ['#565a61', 0, 0, .34, .25, 'carbon', 16, .45, 0], alu: ['#a9adb2', 0, 0, .36, .9, 'grain', 14, .10, 0], steel: ['#c3c7cb', 0, 0, .24, .95, 'grain', 14, .05, 0], cage: ['#d9d5c8', 0, 0, .38, 0, 'grain', 5, .10, 0], black: ['#222326', 0, 0, .52, 0, 'grain', 10, .30, 0], rubber: ['#1b1c1e', 0, 0, .80, 0, 'grain', 9, .35, .1],
      red: ['#c3261b', 0, 0, .42, 0, 'grain', 9, .15, 0], bred: ['#d32a1c', 0, 0, .36, 0, 'grain', 9, .05, 0], byel: ['#f5b712', 0, 0, .36, 0, 'grain', 9, .05, 0], bgrn: ['#1d8a4e', 0, 0, .36, 0, 'grain', 9, .05, 0], bblu: ['#2a62b8', 0, 0, .36, 0, 'grain', 9, .05, 0], bwht: ['#e9e6dc', 0, 0, .36, 0, 'grain', 9, .05, 0]
    };
    const rough = {}, mats = {}, lin = c => { const q = new THREE.Color(c || '#000'); return `vec3(${q.r.toFixed(4)},${q.g.toFixed(4)},${q.b.toFixed(4)})`; };
    // sol: so entra pelos vidros. O carro nao faz sombra em si mesmo (o teste e pela janela), mas arvores e morros fazem
    const GATE = `
      float pane(vec3 P,vec3 S){
        float g=0.;vec3 A=vec3(0.,.905,1.03),n=vec3(0.,.857,.515);float k=dot(n,S);
        if(k>.01){vec3 H=P+S*(dot(n,A-P)/k);float t=(H.y-.905)/.425,w=mix(.700,.540,t);g=smoothstep(.0,.05,t)*smoothstep(.94,.86,t)*smoothstep(w,w-.02,abs(H.x))*step(0.,dot(n,A-P));g*=1.-.85*smoothstep(.020,.006,abs(H.y-1.262))*0.;}
        for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec3 B=vec3(s*.80,.93,0.),m=vec3(s*.874,.486,0.);float q=dot(m,S);if(q>.01){vec3 H=P+S*(dot(m,B-P)/q);float t=(H.y-.93)/.36,z1=mix(.80,.24,t);g=max(g,smoothstep(0.,.05,t)*smoothstep(1.,.93,t)*smoothstep(z1,z1-.03,H.z)*smoothstep(-.60,-.57,H.z)*step(0.,dot(m,B-P)));}}
        return g;}`;
    const mat = name => mats[name] ??= (() => {
      const [c1, c2, c3, r, mt, dt, fq, am, sh] = DEF[name], m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: r, metalness: mt, side: name === 'seat' ? THREE.DoubleSide : THREE.FrontSide }); m.customProgramCacheKey = () => 'cabine-' + name;
      m.onBeforeCompile = s => {
        Object.assign(s.uniforms, uni, { tD: { value: D[dt] } }); const X = (a, b) => s.vertexShader = s.vertexShader.replace(a, b), Y = (a, b) => s.fragmentShader = s.fragmentShader.replace(a, b);
        X('#include <common>', '#include <common>\nattribute vec3 aB;uniform mat4 uInv;varying vec3 vB,vOp,vOn,vC;'); X('#include <begin_vertex>', '#include <begin_vertex>\nvB=aB;vOp=position;vOn=normal;vC=(uInv*(modelMatrix*vec4(position,1.))).xyz;');
        Y('#include <common>', `#include <common>\nvarying vec3 vB,vOp,vOn,vC;uniform sampler2D tD,uNoise;uniform vec3 uSunL,uLcd,uGlow;uniform float uAmb;uniform mat3 normalMatrix;vec3 gN;float gH;${GATE}`);
        Y('#include <shadowmap_pars_fragment>', THREE.ShaderChunk.shadowmap_pars_fragment + '\n#ifdef USE_SHADOWMAP\nfloat cabShadow(sampler2D m,vec2 sz,float k,float bias,float rad,vec4 co){float g=pane(vC,uSunL);if(g<=0.)return 0.;co.z-=2.1/419.*co.w;return g*softShadow(m,sz,k,bias,rad,co);}\n#endif');
        Y('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('softShadow( directionalShadowMap', 'cabShadow( directionalShadowMap'));
        Y('#include <color_fragment>', `{vec3 an=abs(vOn);vec3 p=vOp*${fq.toFixed(1)};vec3 dx=dFdx(p),dy=dFdy(p),t;
          if(an.y>an.x&&an.y>an.z){t=textureGrad(tD,p.xz,dx.xz,dy.xz).rgb;gN=vec3(t.r-.5,0.,t.g-.5);}else if(an.x>an.z){t=textureGrad(tD,p.zy,dx.zy,dy.zy).rgb;gN=vec3(0.,t.g-.5,t.r-.5);}else{t=textureGrad(tD,p.xy,dx.xy,dy.xy).rgb;gN=vec3(t.r-.5,t.g-.5,0.);}
          gH=t.b;gN*=${(am * 2).toFixed(2)};float wear=texture2D(uNoise,vOp.xy*2.3+vOp.z*1.7).a;
          vec3 c=${lin(c1)};${c2 ? `c=mix(c,${lin(c2)},smoothstep(.20,.30,vB.b));c=mix(c,${lin(c3)},smoothstep(.70,.80,vB.b));` : ''}
          ${name === 'carbon' ? 'c*=.35+1.5*gH;' : `c*=.80+.40*gH;c*=.86+.28*wear;`}
          ${sh ? 'float ed=vB.g-.5;c*=clamp(1.+ed*1.5,.35,1.45);' : ''}diffuseColor.rgb=c;}`);
        Y('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(gH-.5)*.22+(texture2D(uNoise,vOp.xz*3.1+vOp.y).a-.5)*.16,.12,1.);`);
        Y('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal-normalMatrix*gN);');
        Y('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
          {float a=vB.r*vB.r*uAmb;irradiance*=a;iblIrradiance*=a;radiance*=min(a*1.1,1.);}`);
        Y('#include <lights_fragment_end>', `#include <lights_fragment_end>
          {vec3 l=uLcd-vC;float d2=dot(l,l);vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz);reflectedLight.indirectDiffuse+=diffuseColor.rgb*uGlow*vB.r*(.35+.65*max(l.z>0.?-normalize(vOn).z*.5+.5:.5,0.))/(d2*6.+.10);
          ${sh ? `float fr=1.-saturate(dot(normal,normalize(vViewPosition)));reflectedLight.indirectDiffuse+=diffuseColor.rgb*irradiance*${sh.toFixed(2)}*fr*fr*fr;` : ''}}`);
      }; return m;
    })();
    // ---------------- pecas esculpidas
    const node = {}; const grp = (n, at = root) => { const g = node[n] = new THREE.Group(); at.add(g); return g; }; grp('body'); const wheel = new THREE.Group(), spin = new THREE.Group(); wheel.position.set(...HUB); wheel.rotation.x = K.tilt; root.add(wheel); wheel.add(spin); grp('wheel', spin); grp('column', wheel); grp('gloveL', spin).position.set(K.r, .014, 0); grp('gloveR', spin).position.set(-K.r, .014, 0); grp('armL'); grp('armR'); grp('lever').position.set(.045, .60, .27); grp('hand').position.set(-.035, .50, .20);
    { const bin = Uint8Array.from(atob(K.data), c => c.charCodeAt(0)).buffer; K.data = null;
      for (const p of K.parts) { let o = p.o; const q = new Int16Array(bin, o, p.v * 4), P = new Float32Array(p.v * 3); for (let i = 0; i < p.v; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = q[i * 4 + k] / 32767 * p.s + p.c[k]; o += p.v * 8;
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(bin, o, p.v * 4), 4), 3, 0, true)); o += p.v * 4; g.setAttribute('aB', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Uint8Array(bin, o, p.v * 4), 4), 3, 0, true)); o += p.v * 4; g.setIndex(new THREE.BufferAttribute(p.w ? new Uint32Array(bin, o, p.i) : new Uint16Array(bin, o, p.i), 1));
        const me = new THREE.Mesh(g, mat(p.m)); me.receiveShadow = true; me.frustumCulled = false; node[p.n].add(me); } }
    const plain = (color, r = .6) => new THREE.MeshStandardMaterial({ color, roughness: r, envMapIntensity: .5 });
    const add = (g, m, p, at = root) => { const q = new THREE.Mesh(g, m); if (p) q.position.set(...p); q.frustumCulled = false; at.add(q); return q; }, box = (w, h, d, m, p, at) => add(new THREE.BoxGeometry(w, h, d), m, p, at), black = plain('#141517');
    const face = (w, h, m, p, at, rx = 0) => { const q = add(new THREE.PlaneGeometry(w, h), m, p, at); q.rotation.set(rx, Math.PI, 0); return q; };

    // retrovisor de verdade: a cena vista para tras, em resolucao baixa e quadro sim, quadro nao. No modo Leve fica so o reflexo escuro
    const rt = RALI.HIGH ? new THREE.WebGLRenderTarget(448, 112, { type: THREE.HalfFloatType, samples: 2 }) : null, mcam = new THREE.PerspectiveCamera(17, 4, .4, 900);
    const glass = (u0, w) => { if (!rt) return new THREE.MeshStandardMaterial({ color: '#5d666c', roughness: .05, metalness: 1 }); return new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 vU;uniform sampler2D t;void main(){vec3 c=texture2D(t,vec2(1.-(${u0.toFixed(2)}+vU.x*${w.toFixed(2)}),vU.y)).rgb;vec2 q=abs(vU-.5)*2.;gl_FragColor=vec4(min(c,vec3(12.))*.82*smoothstep(1.,.95,max(q.x,q.y)),1.);}` }); };
    { const m = new THREE.Group(); m.position.set(0, 1.200, .345); m.rotation.set(.10, -.16, 0, 'XYZ'); root.add(m); face(.224, .051, glass(0, 1), [0, 0, -.0098], m); const g = api.out = add(new THREE.PlaneGeometry(.130, .084), glass(0, .5), [.947, 1.024, .628]); g.rotation.y = Math.PI + .10; }

    // telas: painel, hodometro, letreiros das chaves e emblema do volante
    const glow = new THREE.Color().setScalar(L.night ? .55 : L.lamps ? 1.0 : 1.5), tex2 = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return [cv.getContext('2d'), t]; };
    const [sc, stx] = tex2(768, 236), [tc, ttx] = tex2(384, 142); face(.276, .0848, new THREE.MeshBasicMaterial({ map: stx, color: glow }), [HUB[0], .9335, .6185]);
    const con = new THREE.Group(); con.position.set(...K.con); con.rotation.x = -.20; root.add(con); const trip = face(.178, .0658, new THREE.MeshBasicMaterial({ map: ttx, color: glow }), [0, .080, -.0080], con);
    { const [c, t] = tex2(1024, 900), px = x => 512 - x * 3400, py = y => 450 - y * 3400; c.fillStyle = '#efe6d0'; c.textAlign = 'center'; c.font = '27px ' + F; ['PARTIDA', 'BOMBA', 'LEQUE', 'FARÓIS', 'VIDRO', 'EXTINTOR'].forEach((n, i) => c.fillText(n, px(.112 - i * .0448), py(.0135))); ['1', '2', 'FOTO', 'VOLTA', 'PARA'].forEach((n, i) => c.fillText(n, px(.104 - i * .052), py(-.0655))); c.fillStyle = '#ffbf1f'; c.fillRect(px(.13), py(.0405), 884, 3); c.fillRect(px(.13), py(-.0530), 884, 3); const m = plain('#fff', .7); m.map = t; m.transparent = true; m.polygonOffset = true; m.polygonOffsetFactor = -2; const q = face(1024 / 3400, 900 / 3400, m, [0, 0, -.0124], con); q.renderOrder = 1; m.depthTest = true; }
    { const [c, t] = tex2(256, 256); RALI.emblem ? RALI.emblem(c, 128, 128, 118) : (c.fillStyle = '#c4340c', c.fillRect(0, 0, 256, 256)); const m = plain('#fff', .45); m.map = t; add(new THREE.CircleGeometry(.0315, 40), m, [0, 0, -.0044], spin).rotation.y = Math.PI; }

    // fitinhas no retrovisor: balancam com as forcas do carro
    const rib = [['#ffbf1f', .012], ['#d32a1c', 0], ['#2a62b8', -.012]].map(([c, x], i) => { const g = new THREE.PlaneGeometry(.0085, .115 + i * .012, 1, 10); g.translate(0, -(.115 + i * .012) / 2, 0); const m = plain(c, .8); m.side = THREE.DoubleSide; m.envMapIntensity = .8; const q = add(g, m, [x, 1.168, .338]); q.base = g.attributes.position.array.slice(); q.a = q.b = q.va = q.vb = 0; q.k = 60 + i * 14; return q; });

    // para-brisa: gotas que o limpador varre, neve, barro e trinca
    const GP = [[.735, .905, 1.03], [-.735, .905, 1.03], [-.585, 1.330, .325], [.585, 1.330, .325]], wet = L.rain ? 1 : L.snowfall ? 2 : 0;
    const cu = { uT: { value: 0 }, uK: { value: 0 }, uCrack: { value: new THREE.Vector4() }, uDirt: { value: 0 }, uV: { value: 0 }, uNoise: W.uni.uNoise, uCol: { value: new THREE.Color(...L.fog).lerp(new THREE.Color(1, 1, 1), L.night ? .02 : .25).multiplyScalar(L.night ? 1.6 : .9) } }, WP = [[.10, .02], [-.50, .02]], WL = .56, WA = 1.75, PER = L.rain ? 1.15 : 1.5;
    { const N = 12, P = [], U = [], I = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const a = i / N, b = j / N, x = lerp(lerp(GP[0][0], GP[1][0], a), lerp(GP[3][0], GP[2][0], a), b), y = lerp(.905, 1.330, b), z = lerp(1.03, .325, b) - .10 * (2 * a - 1) ** 2 * (1 - b * .5) + .02; P.push(x, y, z); U.push(x, b * .823); if (i < N && j < N) { const q = j * (N + 1) + i; I.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
      const gm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: cu, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 vU;uniform float uT,uDirt,uV;uniform vec4 uCrack;uniform sampler2D uNoise;uniform vec3 uCol;
          float since(vec2 p,vec2 c){vec2 q=p-c;float r=length(q),a=atan(q.y,q.x)-.06;if(r>${WL.toFixed(2)}||r<.10||a<0.||a>${WA.toFixed(2)})return 9.;float t1=acos(clamp(1.-2.*a/${WA.toFixed(2)},-1.,1.))/6.28318*${PER.toFixed(2)};return min(mod(uT-t1,${PER.toFixed(2)}),mod(uT+t1,${PER.toFixed(2)}));}
          vec4 drops(vec2 p,float z,float k,float s,float grow){vec2 q=p*z;q.y-=0.;vec2 c=floor(q),f=fract(q)-.5;vec4 h=fract(sin(vec4(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)),dot(c,vec2(419.2,371.9)),dot(c,vec2(77.3,157.1)))+k)*43758.5453);
            float life=h.w*grow;if(s<life)return vec4(0.);float r=(.14+.26*h.z*h.z)*min(1.,(s-life)*4.+.35);vec2 o=(h.xy-.5)*(1.-2.*r);float d=length((f-o)*vec2(1.,.86));float a=1.-smoothstep(r*.78,r,d);return vec4((f-o)/r*a,a,a);}
          void main(){vec2 p=vU;vec3 c=uCol;float a=0.;float s=${wet ? 'min(since(p,vec2(.10,.02)),since(p,vec2(-.50,.02)))' : '9.'};
            ${wet === 1 ? `vec4 d=drops(p,46.,1.,s,.9),e=drops(p+.3,92.,5.,s,.8);if(d.a<.01)d=e;float rim=dot(d.xy,d.xy);
            c=uCol*mix(1.9,.35,smoothstep(-.7,.7,d.y))+uCol*smoothstep(.55,.85,-d.y-d.x*.4)*1.4;a=d.a*(.28+.42*rim);a=max(a,(1.-smoothstep(0.,.05,s))*.10);` : ''}
            ${wet === 2 ? `vec4 d=drops(p,60.,1.,s,1.3),e=drops(p+.3,120.,5.,s,1.1);a=max(d.a,e.a)*.80;c=uCol*1.35;if(s>8.){float n=texture2D(uNoise,p*1.7).a;float b=smoothstep(.62,.40,n+min(p.y*2.2,.35));a=max(a,b*.93);}` : ''}
            {float n=texture2D(uNoise,p*vec2(1.1,.8)+.3).a,m=texture2D(uNoise,p*7.).g,k=smoothstep(.62,.80,n*.6+m*.4+uDirt*.32)*uDirt*(s<8.?.25:1.);vec3 dc=${RALI.gl3(ST.snow ? [.55, .60, .66] : ST.dirt[1].map(x => x * .7))}*${L.night ? '.06' : '.8'};c=mix(c,dc,step(a,k));a=max(a,k*${ST.soil.film ? '.34' : '.75'});}
            if(uCrack.z>0.){vec2 q=p-uCrack.xy;float r=length(q),t=atan(q.y,q.x),N=17.,e=t*N/6.28318+uCrack.w+(texture2D(uNoise,p*1.3+uCrack.w).a-.5)*2.2,h=fract(sin(floor(e)*12.99+uCrack.w)*4375.5),w=max(fwidth(e)*r*6.28318/N,.0006);
              float ray=(1.-smoothstep(.0004,.0011+w,abs(fract(e)-.5)*r*6.28318/N))*step(r,uCrack.z*(.18+.55*h)),g=r*34.+(texture2D(uNoise,p*3.).g-.5)*2.4+h,ring=(1.-smoothstep(.03,.09+fwidth(g),abs(fract(g)-.5)))*step(r,uCrack.z*(.07+.13*h));
              float k=clamp(ray*.75+ring*.6+(1.-smoothstep(.006,.022,r)),0.,1.);c=mix(c,uCol*1.7+.02,step(a,k));a=max(a,k*.72);}
            a=max(a,.030*smoothstep(.0,.8,p.y));gl_FragColor=vec4(c,a);}` }); const me = new THREE.Mesh(g, gm); me.renderOrder = 8; me.frustumCulled = false; root.add(me); }
    const wipers = WP.map(([x, y]) => { const g = new THREE.Group(); g.position.set(x, .905 + y * .5, 1.045 - y); const b = new THREE.Matrix4().makeBasis(v(1, 0, 0), v(0, .425, -.705).normalize(), v(0, .705, .425).normalize()); g.quaternion.setFromRotationMatrix(b); const a = new THREE.Group(); g.add(a); const arm = add(new THREE.CylinderGeometry(.0035, .0060, WL * .62, 8), black, [WL * .31, 0, .016], a); arm.rotation.z = -Math.PI / 2; box(WL * .74, .006, .012, black, [WL * .63, 0, .008], a); box(WL * .74, .003, .010, black, [WL * .63, 0, .0], a); add(new THREE.CylinderGeometry(.012, .014, .02, 14).rotateX(Math.PI / 2), black, [0, 0, .010], a); root.add(g); return a; });

    let last = '', lt = 0, st = 0, lv = 0, hb = 0, gear = 1, ax = 0, az = 0; const tmp = v(0, 0, 0), el = v(0, 0, 0), dir = v(0, 0, 0), Y = v(0, 1, 0), pv = v(0, 0, 0), acc = v(0, 0, 0), im = new THREE.Matrix4(), qi = new THREE.Quaternion();
    const arms = [[1, node.gloveL, node.armL], [-1, node.gloveR, node.armR]];
    const screen = c => {
      const g = c.gear ? String(c.gear) : 'R', k = cfg.units ? 2.23694 : 3.6, sp = Math.round(c.speed * k), r = clamp(c.rpm / 7800, 0, 1), n = Math.round(r * 24), hot = c.dents?.smoke > 0, key = [g, sp, n, hot].join(); if (key === last) return; last = key; const cream = '#fff4da', dim = '#8fae9f';
      sc.fillStyle = '#0d0705'; sc.fillRect(0, 0, 768, 236); for (let i = 0; i < 24; i++) { const x = 32 + i * 30.6; sc.fillStyle = i < n ? i > 20 ? '#ff4a2e' : i > 15 ? '#ffbf1f' : '#ffb03a' : '#2a1712'; sc.beginPath(); sc.moveTo(x, 34); sc.lineTo(x + 13, 14); sc.lineTo(x + 26, 34); sc.lineTo(x + 13, 54); sc.fill(); }
      sc.fillStyle = '#123324'; sc.fillRect(300, 70, 3, 150); sc.fillRect(465, 70, 3, 150);
      sc.textBaseline = 'alphabetic'; sc.textAlign = 'center'; sc.fillStyle = r > .93 ? '#ff4a2e' : '#ffbf1f'; sc.font = '168px ' + F; sc.fillText(g, 384, 206); sc.textAlign = 'right'; sc.fillStyle = cream; sc.font = '118px ' + F; sc.fillText(String(sp), 282, 170); sc.font = '30px ' + F; sc.fillStyle = dim; sc.fillText(cfg.units ? 'mph' : 'km/h', 282, 214);
      sc.fillStyle = hot ? '#ff4a2e' : cream; sc.font = '64px ' + F; sc.fillText((hot ? 118 : 88) + '°', 736, 130); sc.font = '30px ' + F; sc.fillStyle = hot ? '#ff4a2e' : dim; sc.fillText(hot ? 'motor quente' : 'água', 736, 170); sc.fillStyle = dim; sc.fillText(Math.round(c.rpm / 100) * 100 + ' rpm', 736, 214); stx.needsUpdate = true;
    };
    const odo = c => { const s = (Math.max(0, c.prog) / 1000).toFixed(2).replace('.', ','); if (s === trip.s) return; trip.s = s; tc.fillStyle = '#0d0705'; tc.fillRect(0, 0, 384, 142); tc.fillStyle = '#ffbf1f'; tc.textAlign = 'right'; tc.font = '104px ' + F; tc.fillText(s, 296, 108); tc.fillStyle = '#8fae9f'; tc.font = '34px ' + F; tc.fillText('km', 364, 108); tc.textAlign = 'left'; tc.font = '24px ' + F; tc.fillText('trecho', 18, 34); ttx.needsUpdate = true; };
    api.update = (c, dt, t) => {
      if (root.parent !== c.g) { c.g.add(root); last = ''; pv.copy(c.vel); } root.position.y = -RALI.CAR.COM + (c.model === 2 ? .155 : 0); api.out.position.set(.925, c.model === 2 ? 1.031 : 1.020, .526);
      st += (clamp(c.steer, -.6, .6) * 3.1 - st) * (dt > 0 ? 1 - Math.exp(-dt * 22) : 0); spin.rotation.z = st;
      if (c.gear !== gear) { gear = c.gear; lv = 1; } lv = Math.max(0, lv - dt * 7); node.lever.rotation.x = -.12 + Math.sin(lv * Math.PI) * .20; const hn = c.inp?.hand ? 1 : 0; hb += (hn - hb) * (1 - Math.exp(-dt * 16)); node.hand.rotation.x = -.06 - hb * .42;
      c.g.updateWorldMatrix(true, false); root.updateMatrixWorld(true); const inv = im.copy(root.matrixWorld).invert(); uni.uInv.value.copy(inv); uni.uSunL.value.set(...RALI.LIGHT.sun || [0, 1, 0]).transformDirection(inv);
      for (const [s, h, a] of arms) { // manga: do pulso ate o cotovelo, que quase nao se mexe
        tmp.set(K.wrist[0] * s, K.wrist[1], K.wrist[2]).applyMatrix4(h.matrixWorld).applyMatrix4(inv); el.set(HUB[0] + s * .275, .760 + st * s * .05, -.10); dir.subVectors(el, tmp).normalize(); a.position.copy(tmp); a.quaternion.setFromUnitVectors(Y, dir);
      }
      if (dt > 0) { acc.subVectors(c.vel, pv).divideScalar(Math.max(dt, .004)); pv.copy(c.vel); qi.copy(c.g.quaternion).invert(); acc.applyQuaternion(qi); ax += (clamp(acc.x, -14, 14) - ax) * Math.min(1, dt * 9); az += (clamp(acc.z, -16, 16) - az) * Math.min(1, dt * 9); const h = Math.min(dt, .03);
        rib.forEach((q, i) => { q.va += (-ax * 4.2 - q.a * q.k - q.va * 3.2 + S2(t * 9 + i * 2) * 1.2) * h; q.vb += (-az * 4.2 - q.b * q.k - q.vb * 3.2 + S2(t * 7.3 + i) * 1.6) * h; q.a = clamp(q.a + q.va * h, -1.1, 1.1); q.b = clamp(q.b + q.vb * h, -1.1, 1.1); const p = q.geometry.attributes.position, B = q.base; for (let j = 0; j < p.count; j++) { const y = B[j * 3 + 1], u = -y / .12, w = u * u * .06; p.array[j * 3] = B[j * 3] + q.a * w * 1.3 + S2(u * 5 + i) * .0015; p.array[j * 3 + 2] = q.b * w * 1.3 + S2(u * 6 + t * 6 + i * 2) * .003 * u; p.array[j * 3 + 1] = y * (1 - (q.a * q.a + q.b * q.b) * .10 * u); } p.needsUpdate = true; q.geometry.computeVertexNormals(); }); }
      cu.uT.value = t % (PER * 1000); cu.uDirt.value = clamp((c.dirt?.value || 0) * 1.1, 0, .9); const cr = c.dents?.crack?.[0] || 0, g = c.dents?.s.g[0]; if (cr > 0) cu.uCrack.value.set(clamp(g[0], -.42, .42), .30, clamp(cr, .35, 1.2) * .95, g[2] * 9 + 2); else cu.uCrack.value.z = 0;
      const a = wet ? .06 + WA * (1 - Math.cos(t % PER / PER * 6.28318)) / 2 : .06; wipers.forEach(w => w.rotation.z = a);
      if ((lt -= dt) <= 0) { lt = .05; screen(c); odo(c); }
    };
    let odd = 0; api.mirror = (renderer, scene, c, hide, lite) => {
      if (!rt || !api.on || odd++ % 2) return; const vis = hide.map(o => o.visible); hide.forEach(o => o.visible = false); lite(true); const g = c.g.visible; c.g.visible = false;
      mcam.position.set(0, .72, -1.2).applyQuaternion(c.g.quaternion).add(c.g.position); tmp.set(0, .35, -14).applyQuaternion(c.g.quaternion).add(c.g.position); mcam.up.set(0, 1, 0).applyQuaternion(c.g.quaternion); mcam.lookAt(tmp); mcam.updateMatrixWorld();
      renderer.setRenderTarget(rt); renderer.render(scene, mcam); renderer.setRenderTarget(null); c.g.visible = g; hide.forEach((o, i) => o.visible = vis[i]); lite(false);
    };
    api.eye = (c, o) => o.set(EYE[0], EYE[1] - RALI.CAR.COM + (c.model === 2 ? .155 : 0), EYE[2]);
    api.attach = c => c.g.add(root); // entra na cena ja no carregamento, para os materiais ficarem prontos
    api.show = c => { const on = !!c; if (on !== api.on) { api.on = on; root.visible = on; } };
    return api;
  };
})();
