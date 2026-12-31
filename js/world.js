// Relevo, chao, ceu, agua e luz.
(() => {
  const { clamp, lerp, smooth, fbm, ridge, noise } = RALI.U;
  const SIZE = 2048, CELL = 2, G = SIZE / CELL + 1, HALF = SIZE / 2;
  const LIGHT = RALI.LIGHT, STAGE = RALI.STAGE, SUN = LIGHT.sun = LIGHT.sun.map((v, _, a) => v / Math.hypot(...a));
  const LAKES = STAGE.lakes, PEAKS = STAGE.peaks, OX = STAGE.off[0], OZ = STAGE.off[1];
  // chapadas: degraus de topo plano com paredes quase verticais
  const terrace = (h, st, k) => { const q = h / st, f = Math.floor(q); return lerp(h, (f + smooth(.30, .62, q - f)) * st, k); };

  // litoral: distancia ate a linha do mar (positiva em terra), com enseadas e pontas
  const SEA = STAGE.sea, land = (x, z) => SEA ? SEA.d - x * SEA.n[0] - z * SEA.n[1] - 78 * fbm(x / 250, z / 250, 3, 111) - 26 * fbm(x / 70, z / 70, 2, 113) : 1e3;
  // campos de duna: cristas com um lado comprido e outro ingreme
  const DUNES = STAGE.dunes || [], REL = STAGE.rel, duneAt = (x, z) => { let m = 0; for (const d of DUNES) m = Math.max(m, 1 - smooth(d[2] * .72, d[2] * 1.12, Math.hypot(x - d[0], z - d[1]) + 55 * fbm(x / 110, z / 110, 3, 131))); return m; };
  const DL = STAGE.duneL || 62, DH = STAGE.duneH || 1, dune = (x, z) => { const q = (x * .82 + z * .57) / DL + 1.1 * fbm(x / 190, z / 190, 2, 133), f = q - Math.floor(q), s = f < .70 ? smooth(0, .70, f) : 1 - smooth(.70, 1, f); return 2 + 11.5 * DH * s * (.62 + .7 * fbm(x / 130, z / 130, 2, 137)); };
  const natural = (x, z) => {
    const r = Math.hypot(x, z);
    let h = (STAGE.base || 15) + REL[0] * fbm(x / 430 + OX, z / 430 + OZ, 4, 1) + 6 * fbm(x / 120 + OX, z / 120 + OZ, 3, 7);
    h = 6 + Math.log(1 + Math.exp((h - 6) / 3)) * 3;
    for (const p of PEAKS) {
      const d = Math.hypot(x - p[0], z - p[1]) / p[3];
      if (d > 2.6) continue; if (STAGE.arid) { const e = d + .30 * fbm(x / 110, z / 110, 3, 23), k = 1 - smooth(.62, .80, e), a = 1 - smooth(.72, 1.45, e); h += p[2] * (.60 * k + .40 * a) * (1 + .03 * fbm(x / 40, z / 40, 2, 25)); } // serra de topo plano: parede em cima, saia de entulho embaixo
      else h += p[2] * Math.exp(-d * d) * (REL[1] < .3 ? 1 : .65 + .7 * ridge(x / 75, z / 75, 4, 21));
    }
    const dl = land(x, z), lm = SEA ? smooth(-60, 420, dl) : 1; if (SEA) { // falesia ou praia, conforme o trecho
      const cl = smooth(-.10, .12, fbm(x / 230, z / 230, 2, 117)); h = lerp(-1.6, h + 7 * smooth(20, 160, dl), lerp(smooth(-8, 135, dl), smooth(-5, 17, dl), cl)) - 15 * smooth(0, -170, dl);
      for (const p of STAGE.isles) { const d = Math.hypot(x - p[0], z - p[1]) / p[3]; if (d < 2.4) h += (p[2] + 13) * Math.exp(-d * d * 1.3) * (.72 + .56 * ridge(x / 60, z / 60, 4, 121)); }
    }
    const m = smooth(720, 1700, r) * lm;
    if (m > 0) h += STAGE.arid ? m * 20 + 150 * smooth(.02, .10, fbm(x / 640 + OX, z / 640 + OZ, 3, 31)) * smooth(880, 1100, r) + 4 * fbm(x / 60, z / 60, 3, 41) : REL[1] < .3 ? m * REL[1] * (260 + 620 * fbm(x / 420 + OX, z / 420 + OZ, 3, 31)) : m * REL[1] * (70 + 430 * ridge(x / 760 + OX, z / 760 + OZ, 6, 31)) + 14 * m * fbm(x / 60, z / 60, 3, 41);
    const m2 = STAGE.arid ? 0 : smooth(1150, 1900, r) * lm * REL[2]; // serras quebradas: cristas menores com dobras
    if (m2 > 0) { const wx = x + 120 * fbm(x / 420, z / 420, 3, 71), wz = z + 120 * fbm(x / 420, z / 420, 3, 73); h += m2 * (230 * (ridge(wx / 390, wz / 390, 5, 75) - .35) + 75 * (ridge(wx / 130, wz / 130, 3, 77) - .4)); }
    if (DUNES.length) { const k = duneAt(x, z); if (k > 0) h += k * dune(x, z); }
    for (const l of LAKES) {
      const d0 = Math.hypot(x - l[0], z - l[1]); if (STAGE.sand && d0 < l[2] * 2.3 + 30) { const k = 1 - smooth(1.15, 2.2, (d0 + 20 * fbm(x / 80, z / 80, 2, 53)) / l[2]); h = lerp(h, 1.6 + (h - 1.6) * .10, k); } // a lagoa ocupa a baixada: margem rasa, sem buraco
      if (d0 > l[2] * 1.3 + 40) continue; const d = d0 + 26 * fbm(x / 70, z / 70, 3, 51);
      const f = 1 - smooth(l[2] * .62, l[2] * 1.3, d);
      if (f > 0) h = lerp(h, -9, f);
    }
    return h;
  };

  const glNum = v => v.toFixed(5), glV = a => `vec3(${a.map(glNum).join(',')})`;
  const FOG = LIGHT.fog, SUNTINT = LIGHT.sunTint;
  const GL_FOG = `
    const vec3 SUND=${glV(SUN)};
    vec3 applyFog(vec3 c, vec3 vd, float dist, vec3 fc){
      float f=1.-exp(-pow(dist*${LIGHT.dens},1.35));
      f*=mix(1.,.55,smoothstep(0.,.35,vd.y));
      float s=pow(max(dot(vd,SUND),0.),7.);
      return mix(c, mix(fc,${glV(SUNTINT)},s*.6), f);
    }`;
  const GL_SKY = `
    vec3 skyBase(vec3 d){
      float y=max(d.y,0.);
      vec3 c=mix(${glV(FOG)},${glV(LIGHT.zen)},1.-exp(-y*3.6));
      float s=max(dot(d,SUND),0.);
      c=mix(c,${glV(SUNTINT)},pow(s,${LIGHT.warm ? '4.' : '7.'})*${LIGHT.glow}*(1.-y*.6));
      c+=vec3(1.,.82,.55)*(pow(s,90.)*${glNum(.5 * LIGHT.disc)});
      return c;
    }`;
  const GL_HEIGHT = `
    uniform highp sampler2D uHeight;
    vec2 hr(vec2 xz){ vec2 p=clamp((xz+${glNum(HALF)})/${glNum(CELL)},0.,${glNum(G - 1.01)}); ivec2 i=ivec2(p); vec2 f=fract(p);
      vec2 a=texelFetch(uHeight,i,0).rg,b=texelFetch(uHeight,i+ivec2(1,0),0).rg,c=texelFetch(uHeight,i+ivec2(0,1),0).rg,d=texelFetch(uHeight,i+ivec2(1,1),0).rg;
      return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }`;
  const GL_GRASS = `
    vec3 grassTint(vec2 p){
      float a=texture2D(uNoise,p*.0021).r, b=texture2D(uNoise,p*.013+.3).a;
      vec3 c=mix(${RALI.gl3(STAGE.grass[0])},${RALI.gl3(STAGE.grass[1])},smoothstep(.36,.66,a));
      c=mix(c,${RALI.gl3(STAGE.grass[2])},smoothstep(.50,.78,b)*.65);
      ${STAGE.farm ? `{vec2 q=mat2(.83,.56,-.56,.83)*p+vec2(60.)*(texture2D(uNoise,p*.0011+.7).r-.5);q/=vec2(150.,82.);q.x+=.37*mod(floor(q.y),3.);vec2 f=fract(q);float r=fract(sin(dot(floor(q),vec2(12.99,78.23)))*43758.5),e=min(min(f.x,1.-f.x)*150.,min(f.y,1.-f.y)*82.);
       vec3 l=r<.26?vec3(.075,.135,.022):r<.44?vec3(.330,.245,.075):r<.58?vec3(.235,.098,.045):r<.70?vec3(.120,.170,.034):c;c=mix(c,l*(.86+.28*b),smoothstep(1.5,4.,e)*step(.0,.70-r));}` : ''}
      return c;
    }`;
  RALI.GL = { GL_FOG, GL_SKY, GL_HEIGHT, GL_GRASS };

  RALI.patchFog = THREE => {
    const C = THREE.ShaderChunk;
    // sombra macia: nitida perto do objeto, difusa longe dele
    C.lights_fragment_begin = C.lights_fragment_begin.replace('getShadow( directionalShadowMap', 'softShadow( directionalShadowMap');
    C.shadowmap_pars_fragment += `
    #ifdef USE_SHADOWMAP
    vec2 vog(int i,float n,float a){float r=sqrt((float(i)+.5)/n),t=float(i)*2.39996+a;return vec2(cos(t),sin(t))*r;}
    float softShadow(sampler2D m,vec2 sz,float k,float bias,float rad,vec4 co){
      vec3 c=co.xyz/co.w;c.z+=bias;vec2 e=min(c.xy,1.-c.xy);float ed=smoothstep(0.,.06,min(e.x,e.y));if(ed<=0.||c.z>1.)return 1.;
      if(k<.9)return mix(1.,step(c.z,unpackRGBAToDepth(textureLod(m,c.xy,0.))),ed); // no reflexo basta uma leitura
      float a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),b=0.,n=0.;
      for(int i=0;i<8;i++){float d=unpackRGBAToDepth(textureLod(m,c.xy+vog(i,8.,a)*12./sz,0.));if(d<c.z){b+=d;n+=1.;}}
      if(n<.5)return 1.;
      float p=clamp((c.z-b/n)*300.,1.3,11.),s=0.;
      for(int i=0;i<16;i++)s+=step(c.z,unpackRGBAToDepth(textureLod(m,c.xy+vog(i,16.,a)*p/sz,0.)));
      return mix(1.,s/16.,k*ed);}
    #endif`;
    // farol: o facho nasce fraco e so chega a forca total alguns metros a frente, como a lente faz de verdade (sem mancha branca no chao)
    C.lights_pars_begin = C.lights_pars_begin.replace('getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay )', '(getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay )*pow(min(lightDistance/16.,1.),1.55))');
    C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogV;\n#endif';
    C.fog_vertex = '#ifdef USE_FOG\nvFogV=mvPosition.xyz;\n#endif';
    C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;varying vec3 vFogV;\n#ifdef FOG_EXP2\nuniform float fogDensity;\n#else\nuniform float fogNear;uniform float fogFar;\n#endif\n' + GL_FOG + '\n#endif';
    C.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb=applyFog(gl_FragColor.rgb,normalize((vec4(vFogV,0.)*viewMatrix).xyz),length(vFogV),fogColor);\n#endif';
  };

  RALI.buildWorld = (THREE, renderer, scene) => {
    const track = RALI.buildTrack(natural);
    // --- mapa de altura
    const H = new Float32Array(G * G), D = new Float32Array(G * G).fill(1e6), WS = new Float32Array(G * G), YS = new Float32Array(G * G), IX = new Int32Array(G * G).fill(-1);
    const R = 30; // celulas
    for (let i = 0; i < track.N; i++) {
      const cx = Math.round((track.x[i] + HALF) / CELL), cz = Math.round((track.z[i] + HALF) / CELL);
      for (let b = Math.max(0, cz - R); b <= Math.min(G - 1, cz + R); b++) for (let a = Math.max(0, cx - R); a <= Math.min(G - 1, cx + R); a++) {
        const dx = a * CELL - HALF - track.x[i], dz = b * CELL - HALF - track.z[i], d2 = dx * dx + dz * dz, q = b * G + a;
        const w = 1 / (d2 + 1.5), w3 = w * w * w; WS[q] += w3; YS[q] += w3 * track.y[i];
        if (d2 < D[q]) { D[q] = d2; IX[q] = i; }
      }
    }
    const tex = new Float32Array(G * G * 2), road = new Float32Array(G * G), side = new Float32Array(G * G).fill(1);
    for (let b = 0; b < G; b++) for (let a = 0; a < G; a++) {
      const q = b * G + a, x = a * CELL - HALF, z = b * CELL - HALF, nat = natural(x, z);
      let h = nat, lat = 60;
      if (IX[q] >= 0) {
        const i = IX[q], d = Math.min(60, Math.sqrt(D[q]));
        lat = (x - track.x[i]) * track.tz[i] - (z - track.z[i]) * track.tx[i]; side[q] = lat < 0 ? -1 : 1; lat = Math.abs(lat);
        lat = d > 12 ? d : Math.min(d, lat);
        const w = smooth(8.5, 48, lat), yr = YS[q] / WS[q];
        const e0 = STAGE.tar ? 7.3 : 5, ditch = lat > e0 && lat < e0 + 5 ? -.38 * Math.sin((lat - e0) / 5 * Math.PI) : 0; // no asfalto a valeta comeca depois do acostamento, senao a faixa branca ondula
        h = lerp(yr + ditch, nat, w);
        if (STAGE.bank && lat > 7.4) { const s = i * track.ds, sg = side[q], st = Math.min(s, track.L - s); h += STAGE.bank * smooth(.02, .22, fbm(s / 95, sg * 7.3, 2, 141)) * smooth(110, 170, st) * smooth(8.3, 11.6, lat) * (1 - smooth(12.5, 38, lat)) * (.85 + .3 * noise(x / 7, z / 7, 143)); } // barranco
        if (lat > 9) h += .35 * noise(x / 9, z / 9, 61) * smooth(9, 16, lat);
      } else h += .5 * noise(x / 9, z / 9, 61) + .3 * noise(x / 4, z / 4, 62);
      H[q] = h; road[q] = lat; tex[q * 2] = h; tex[q * 2 + 1] = lat;
    }
    const at = (a, b) => H[clamp(b, 0, G - 1) * G + clamp(a, 0, G - 1)];
    // mesma triangulacao usada na malha: diagonal (a+1,b)-(a,b+1)
    const height = (x, z) => {
      const u = clamp((x + HALF) / CELL, 0, G - 1.001), v = clamp((z + HALF) / CELL, 0, G - 1.001);
      const a = u | 0, b = v | 0, f = u - a, g = v - b, q = b * G + a;
      const h10 = H[q + 1], h01 = H[q + G];
      return f + g <= 1 ? H[q] + (h10 - H[q]) * f + (h01 - H[q]) * g
        : H[q + G + 1] + (h01 - H[q + G + 1]) * (1 - f) + (h10 - H[q + G + 1]) * (1 - g);
    };
    const normal = (x, z, o) => {
      const e = 1, hx = height(x - e, z) - height(x + e, z), hz = height(x, z - e) - height(x, z + e), l = Math.hypot(hx, 2 * e, hz);
      o.x = hx / l; o.y = 2 * e / l; o.z = hz / l; return o;
    };
    const roadDist = (x, z) => road[clamp(Math.round((z + HALF) / CELL), 0, G - 1) * G + clamp(Math.round((x + HALF) / CELL), 0, G - 1)];

    // --- texturas
    const NS = 256, nd = new Uint8Array(NS * NS * 4);
    for (let j = 0; j < NS; j++) for (let i = 0; i < NS; i++) {
      const u = i / NS, v = j / NS, q = (j * NS + i) * 4;
      nd[q] = 127.5 + 150 * fbm(u * 4, v * 4, 6, 1, 4); nd[q + 1] = 127.5 + 150 * fbm(u * 24, v * 24, 3, 11, 24);
      nd[q + 2] = 127.5 + 127 * fbm(u * 80, v * 80, 2, 21, 80); nd[q + 3] = 127.5 + 150 * fbm(u * 9, v * 9, 5, 31, 9);
    }
    const nt = new THREE.DataTexture(nd, NS, NS); nt.wrapS = nt.wrapT = THREE.RepeatWrapping;
    nt.minFilter = THREE.LinearMipmapLinearFilter; nt.magFilter = THREE.LinearFilter; nt.generateMipmaps = true; nt.anisotropy = 8; nt.needsUpdate = true;
    const ht = new THREE.DataTexture(tex, G, G, THREE.RGFormat, THREE.FloatType); ht.needsUpdate = true;
    const uni = { uNoise: { value: nt }, uHeight: { value: ht }, uTime: { value: 0 }, uCar: { value: new THREE.Vector3() } };

    // --- chao
    const SNOW = STAGE.snow, ARID = STAGE.arid, WET = LIGHT.wet, PUD = STAGE.pud + (LIGHT.rain && !ARID ? .010 : 0);
    const near2 = () => RALI.HIGH && !LIGHT.night && LIGHT.disc > .1 ? `vec2(${glNum(SUN[0])},${glNum(SUN[2])})*${glNum(Math.min(.055, .030 / SUN[1]))}*step(dst,30.)` : 'vec2(0.)'; // passo, em metros, da micro-sombra do sol
    const tmat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    tmat.onBeforeCompile = s => {
      Object.assign(s.uniforms, uni, RALI.TX.uni);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aRoad;varying vec2 vRd;varying vec3 vW;varying vec3 vWN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRd=aRoad;vW=position;vWN=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D uNoise;varying vec2 vRd;varying vec3 vW;varying vec3 vWN;float gR;vec3 gV;float gH,gP=0.,gMs=1.;vec2 gC=vec2(1.,0.);${ARID ? 'uniform sampler2D tC;' : ''}
        ${RALI.TX.glsl}${GL_GRASS}`)
        .replace('#include <color_fragment>', `
        // distancia ao centro da pista: com sinal perto dele (sem bicos na malha), sem sinal longe, onde o lado troca entre dois trechos
        float vRoad=mix(abs(vRd.x),vRd.y,smoothstep(${STAGE.tar ? '6.,9.' : '3.,5.'},vRd.y));
        vec2 p=vW.xz; vec3 N=normalize(vWN); float dst=length(vViewPosition);
        vec3 Px=dFdx(vW),Py=dFdy(vW);vec4 ta,tb;vec2 tn,tm;vec3 t3;
        float n1=texture2D(uNoise,p*.0063).r,n2=texture2D(uNoise,p*.041).g,n3=texture2D(uNoise,p*.17).b,n4=texture2D(uNoise,p*.021).a,tk=texture2D(uNoise,p*.027+.2).r;
        bool near=dst<300.; float fd=1.-smoothstep(180.,300.,dst);
        gR=.95; gH=0.; gV=vec3(0.);vec2 qa,qb,Lu=${near2()};float ma,mb;
        float slope=1.-N.y+(n2-.5)*.22+(n4-.5)*.16,rk=smoothstep(.24,.36,slope);
        float e=vRoad+(n2-.5)*2.6+(n3-.5)*1.1,rd=${STAGE.tar ? '1.-smoothstep(4.86,5.02,vRoad+(n3-.5)*.34+(n2-.5)*.20)' : '1.-smoothstep(4.7,6.1,e)'};
        float berm=smoothstep(4.2,5.4,e)*(1.-smoothstep(5.8,8.4,e));
        float sd=1.-smoothstep(1.,2.8,vW.y+(n2-.5)*2.);
        // mato rasteiro e, perto das florestas, folhas secas
        float fm=${ARID ? '0.' : 'smoothstep(14.,34.,vRoad)*smoothstep(.40,.58,n1)'},h=.5;
        vec3 c=grassTint(p)*(.75+.5*n2);
        if(near&&rk<1.&&rd<1.){
          ${ARID ? `// terra vermelha rachada; o capim seco so cobre as manchas onde nascem as folhas
          float ga=smoothstep(.47,.60,texture2D(uNoise,p*.011).a+(n2-.5)*.12);
          if(ga>.02)texVar(1.,p*.42,Px.xz*.42,Py.xz*.42,tk,ta,tn);else{ta=vec4(1.,1.,1.,.5);tn=vec2(0.);gQ=vec2(1.,0.);}qa=gQ;
          if(ga<.98){
            gS=Lu*.30;texVar(0.,p*.30,Px.xz*.30,Py.xz*.30,tk,tb,tm);gS=vec2(0.);qb=gQ;mb=gM;vec4 ck=texture2D(tC,p*.115);
            float cm=smoothstep(.46,.62,n1+(n4-.5)*.6+(n2-.5)*.2)*(1.-rk),cl=ck.r*cm*smoothstep(.22,.62,n4*.7+n3*.3);
            vec3 ec=mix(${RALI.gl3(STAGE.dirt[0])},${RALI.gl3(STAGE.dirt[1])},smoothstep(.25,.75,n4*.6+n2*.4))*vec3(.80,.86,.92);
            tb.rgb=mix(tb.rgb,vec3(dot(tb.rgb,vec3(.333))),.4);ec*=mix(vec3(1.),tb.rgb,fd*mix(.85,.45,cm))*(1.+(ck.g-.5)*.34*cm)*(1.-.42*cl);
            float gk=hMix(tb.a,ta.a,ga);c=mix(ec,c,gk);ta=mix(vec4(1.,1.,1.,tb.a),ta,gk);tn=mix(tm*mix(1.,.45,cm)+(ck.ba*2.-1.)*1.5*cm*fd,tn,gk);qa=mix(vec2(qb.x*(1.-.25*cl),qb.y),qa,gk);gMs=mix(mb,1.,gk);
          }` : 'texVar(1.,p*.42,Px.xz*.42,Py.xz*.42,tk,ta,tn);qa=gQ;'}
          vec3 g=mix(vec3(1.),ta.rgb,fd);float lk=clamp(fm*.8+(n4-.45)*1.6*fm,0.,1.);h=ta.a;
          c*=g;gV=vec3(tn.x,0.,tn.y)*.9*fd;gC=mix(vec2(1.,0.),qa,fd);
          if(lk>.02){texVar(4.,p*.36,Px.xz*.36,Py.xz*.36,tk,tb,tm);float k=hMix(ta.a,tb.a,lk)*.85;c=mix(c,vec3(.120,.085,.036)*mix(vec3(1.),tb.rgb,fd),k);gV=mix(gV,vec3(tm.x,0.,tm.y)*fd,k);h=mix(h,tb.a,k);gC=mix(gC,gQ,k*fd);}
        }
        c*=mix(1.,.76,fm);
        ${DUNES.length ? `float du=0.;${DUNES.map(d => `du=max(du,1.-smoothstep(${(d[2] * .76).toFixed(1)},${(d[2] * 1.08).toFixed(1)},length(p-vec2(${d[0].toFixed(1)},${d[1].toFixed(1)}))+(n4-.5)*60.));`).join('')}
        if(du>0.){vec2 rp=p+vec2(1.6)*(n2-.5);float rw=sin((rp.x*.82+rp.y*.57)*5.2+n4*4.),rf=(1.-smoothstep(18.,70.,dst));vec3 sc=${STAGE.arid ? 'mix(vec3(.62,.300,.110),vec3(.80,.440,.185),n1*.6+n3*.4)' : STAGE.sand ? 'mix(vec3(.60,.530,.415),vec3(.74,.675,.560),n1*.6+n3*.4)' : 'mix(vec3(.66,.545,.390),vec3(.82,.730,.580),n1*.6+n3*.4)'}*(1.+.07*rw*rf);
         c=mix(c,sc,du);gV=mix(gV,vec3(.82,0.,.57)*cos((rp.x*.82+rp.y*.57)*5.2+n4*4.)*.16*rf,du);gR=mix(gR,.88,du);gC=mix(gC,vec2(1.,0.),du);gMs=mix(gMs,1.,du);h=mix(h,.5,du);rk*=1.-du;}` : ''}
        // rocha nas encostas
        if(rk>0.){
          float st=texture2D(uNoise,vec2(p.x*.006+p.y*.004,vW.y*.045)).r;
          vec3 rc=mix(${RALI.gl3(STAGE.rock[0])},${RALI.gl3(STAGE.rock[1])},smoothstep(.3,.7,st));
          ${ARID ? `{float sy=vW.y+(n4-.5)*1.1+(n1-.5)*6.;vec2 sb=vec2(texture2D(uNoise,vec2(.37+p.x*.0004,sy*.020)).g,texture2D(uNoise,vec2(.71+p.y*.0004,sy*.052)).g);
            float b1=smoothstep(.47,.53,sb.x),b2=smoothstep(.60,.66,sb.y);rc=mix(rc*vec3(.80,.72,.70),rc*vec3(1.12,1.20,1.25),b1);rc=mix(rc,rc*.45+vec3(.33,.20,.125),b2*.60);rc*=1.-.42*smoothstep(.40,.34,sb.y);}` : ''}
          vec3 rn=vec3(0.);float rh=.5;qa=vec2(1.,0.);
          if(dst<900.){float f=1.-smoothstep(600.,900.,dst);texTri(2.,vW*.045,N,Px*.045,Py*.045,ta,t3);rc*=mix(vec3(1.),ta.rgb,.8*f);rn=t3*1.1*f;qa=mix(vec2(1.,0.),gQ,f*.7);
            if(dst<220.){float q=1.-smoothstep(120.,220.,dst);texTri(2.,vW*.17,N,Px*.17,Py*.17,ta,t3);rc*=mix(vec3(1.),ta.rgb,q);rn+=t3*1.1*q;rh=ta.a;qa.x*=mix(1.,gQ.x,q);}}
          rc=mix(rc,${ARID ? 'vec3(.34,.15,.075)' : 'vec3(.07,.12,.025)'}*(.6+.8*rh),smoothstep(.55,.7,n4)*smoothstep(.45,.75,N.y)*.7);
          float k=hMix(h,rh,rk);c=mix(c,rc,k);gV=mix(gV,rn,k);gC=mix(gC,qa,k);gMs=mix(gMs,1.,k);gR=mix(gR,.92-.26*smoothstep(.45,.85,rh),k);
        }
        // neve
        if(vW.y>45.&&dst>250.&&${STAGE.arid ? 'false' : 'true'}){ // ao longe: mata nas encostas, paredoes e dobras do relevo
          vec2 q=p*.0021,r=p*.0087;const vec2 e=vec2(1./256.,0.);float kf=smoothstep(250.,700.,dst);
          vec2 dg=vec2(texture2D(uNoise,q+e).r-texture2D(uNoise,q-e).r,texture2D(uNoise,q+e.yx).r-texture2D(uNoise,q-e.yx).r)*5.+vec2(texture2D(uNoise,r+e).a-texture2D(uNoise,r-e).a,texture2D(uNoise,r+e.yx).a-texture2D(uNoise,r-e.yx).a)*2.6;
          gV-=vec3(dg.x,0.,dg.y)*kf*smoothstep(45.,140.,vW.y);N=normalize(N-vec3(dg.x,0.,dg.y)*kf*.8);
          float ft=smoothstep(.44,.54,n1+(n2-.5)*.35)*smoothstep(.70,.80,N.y)*(1.-smoothstep(150.,215.,vW.y+(n4-.5)*80.))*kf;c=mix(c,vec3(.026,.046,.018)*(.7+.6*n3),ft*.9);
          c=mix(c,mix(vec3(.12,.112,.105),vec3(.24,.225,.205),n2),smoothstep(.80,.66,N.y)*kf*.85);}
        float sn=${STAGE.snow ? 'smoothstep(.62,.80,N.y+(n2-.5)*.16)' : '0.'};
        ${SNOW ? `// neve fofa: dunas do vento, tom azulado nas baixadas e brilho de cristais perto da camera
        float ws=texture2D(uNoise,vec2(p.x*.062+p.y*.024,p.y*.017-p.x*.0065)).a;
        {vec3 sc=mix(vec3(.545,.610,.720),vec3(.715,.735,.765),smoothstep(.30,.66,n4*.45+ws*.55));sc*=.95+.10*n3;
         if(dst<22.){vec2 q=floor(p*70.);float r=fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);vec3 vd=normalize(vViewPosition);
          sc+=step(.970,r)*smoothstep(.80,1.,sin(r*9000.+dot(vd,vec3(47.,61.,53.))))*(1.-smoothstep(8.,22.,dst))*1.6;}
         c=mix(c,sc,sn);gV*=1.-.72*sn;gR=mix(gR,.80,sn);gH+=sn*(ws*.28+n4*.30);h=mix(h,.5,sn);gC=mix(gC,vec2(1.,0.),sn);gMs=mix(gMs,1.,sn);}` : 'c=mix(c,vec3(.66,.70,.76),sn); gV*=1.-.45*sn;gC=mix(gC,vec2(1.,0.),sn);'}
        // cascalho: praia e beira da estrada
        vec4 gr=vec4(1.,1.,1.,.5);vec2 gn=vec2(0.);qb=vec2(1.,0.);mb=1.;
        if(near&&(sd>0.||berm>0.||rd>0.)){gS=Lu*.52;texVar(3.,p*.52,Px.xz*.52,Py.xz*.52,tk,gr,gn);gS=vec2(0.);qb=mix(vec2(1.,0.),gQ,fd);mb=gM;gr=mix(vec4(1.,1.,1.,.5),gr,fd);gn*=fd;}
        if(sd>0.){float k=sd*(1.-rk);c=mix(c,${STAGE.sand ? 'vec3(.60,.52,.38)' : 'vec3(.36,.29,.18)'}*mix(vec3(.85+.3*n3),gr.rgb,smoothstep(.35,.75,n4+.12)*.9),k);gV=mix(gV,vec3(gn.x,0.,gn.y)*.8,k);gC=mix(gC,qb,k);gMs=mix(gMs,mb,k);gR=mix(gR,.55,k*(1.-smoothstep(-.2,.5,vW.y)));}
        c*=mix(.42,1.,smoothstep(-.5,.7,vW.y));
        if(berm>0.){${SNOW ? `// banco de neve empurrada pelos carros
          vec2 q=p*.041,nd=vec2(texture2D(uNoise,q+vec2(.006,0.)).g,texture2D(uNoise,q+vec2(0.,.006)).g)-n2;float k=berm*(1.-rk),bl=n2*.75+gr.a*.25;c=mix(c,mix(vec3(.50,.55,.63),vec3(.74,.76,.79),smoothstep(.25,.65,bl))*(1.-.10*n3),k);gV=mix(gV,vec3(gn.x,0.,gn.y)*.42-vec3(nd.x,0.,nd.y)*2.2,k);h=mix(h,.5+.3*n2,k);` : `float k=hMix(h,gr.a,berm*(.55+.5*n4))*(1.-rk);c=mix(c,${RALI.gl3(STAGE.dirt[0].map((v, i) => (v + STAGE.dirt[1][i]) * (STAGE.tar ? .42 : .40)))}*mix(gr.rgb,vec3(dot(gr.rgb,vec3(.333))),.6),k);gV=mix(gV,vec3(gn.x,0.,gn.y),k);h=mix(h,gr.a,k);gC=mix(gC,qb,k);gMs=mix(gMs,mb,k);gR=mix(gR,.95-.25*smoothstep(.45,.8,gr.a),k);`}}
        // estrada de terra
        if(rd>0.){
          vec3 dc=mix(${RALI.gl3(STAGE.dirt[0])},${RALI.gl3(STAGE.dirt[1])},smoothstep(.3,.72,n1*.5+n2*.5)),dn=vec3(0.);float dh=.5;
          qa=vec2(1.,0.);ma=1.;
          if(near${STAGE.tar ? '&&dst<0.' : ''}){gS=Lu*.46;texVar(0.,p*.46,Px.xz*.46,Py.xz*.46,tk,ta,tn);gS=vec2(0.);qa=mix(qa,gQ,fd);ma=gM;dc*=mix(vec3(1.),ta.rgb,fd*.82);dn=vec3(tn.x,0.,tn.y)*.9*fd;dh=mix(.5,ta.a,fd);}
          float rut=exp(-pow((vRoad-1.35-(n4-.5)*1.1)/.50,2.))+.6*exp(-pow((vRoad-3.0-(n1-.5)*1.5)/.4,2.));
          dc*=1.-${ARID ? '.20' : '.30'}*min(rut,1.);
          ${SNOW || STAGE.tar ? '' : `float mo=smoothstep(.50,.66,texture2D(uNoise,p*.0047+.6).a);dc*=1.08*mix(vec3(1.),vec3(${ARID ? '.86,.83,.81' : '.72,.69,.67'}),mo);`} // manchas de terra umida em grande escala
          // pedra solta onde os pneus nao passam
          float ls=clamp((n4-.44)*2.2+.45*smoothstep(3.2,4.8,vRoad)-rut*.5,0.,.85),lk=hMix(dh,gr.a,ls);
          dc=mix(dc,${ARID ? 'vec3(.385,.190,.110)*mix(gr.rgb,vec3(dot(gr.rgb,vec3(.333))),.6)' : STAGE.tar || SNOW ? 'vec3(.25,.185,.128)*gr.rgb' : RALI.gl3(STAGE.dirt[0].map((v, i) => (v + STAGE.dirt[1][i]) * .44)) + '*mix(gr.rgb,vec3(dot(gr.rgb,vec3(.333))),.6)'},lk);dn=mix(dn,vec3(gn.x,0.,gn.y),lk);dh=mix(dh,gr.a,lk);qa=mix(qa,qb,lk);ma=mix(ma,mb,lk);
          float dr=.97-.27*smoothstep(.50,.85,dh);${SNOW || STAGE.tar ? '' : 'dr-=.10*mo;'}
          ${STAGE.tar ? 'rut=0.;' : ''}float mid=(1.-smoothstep(.15,.75,vRoad+(n2-.5)*1.2))*smoothstep(.47,.6,n4);
          ${STAGE.sand || ARID ? `{float sm=${STAGE.sand ? '.62' : '.40'}*(1.-.35*min(rut,1.));dc=mix(dc,${RALI.gl3(STAGE.dirt[0].map((v, i) => (v + STAGE.dirt[1][i]) * .52))}*(.86+.28*n3)*(1.-.22*min(rut,1.)),sm);dn*=1.-sm*.7;}` : ''}${SNOW || STAGE.tar || STAGE.sand ? '' : 'dc=mix(dc,grassTint(p)*.9*(.5+dh),mid*.75);'}
          // pocas nos sulcos: o fundo enche primeiro e as pedras altas ficam de fora
          float pn=texture2D(uNoise,p*.0093).a+${glNum(PUD)};
          float wetA=rd*smoothstep(.515,.60,pn+(.5-dh)*.03);
          float pud=rd*smoothstep(.588,.606,pn+.10*exp(-pow(${LIGHT.rain ? 'max(vRoad-1.6,0.)' : '(vRoad-1.6)/1.0'},2.))-.085+(.5-dh)*.030)*smoothstep(3.6,2.9,vRoad);
          ${SNOW ? '' : 'gH=-.075*rut*rd;'}gP=pud;
          float rr=.36+.4*dh;
          ${STAGE.tar ? `// asfalto: brita fina, remendos, emendas de piche, areia na beira e pintura gasta
          {float gl=dot(gr.rgb,vec3(.333)),fa=1.-smoothstep(14.,42.,dst),tp=.5,al=1.;vec2 an=vec2(0.),aq=vec2(1.,0.);ma=1.;
           if(fa>0.){texVar(3.,p*1.7,Px.xz*1.7,Py.xz*1.7,tk,ta,an);aq=mix(vec2(1.,0.),gQ,fa);al=mix(1.,dot(ta.rgb,vec3(.333)),fa);tp=clamp(.5+(al-1.)*.75-(1.-aq.x)*1.2,0.,1.);} // a foto tem ondas largas: a brita sai do brilho e da cavidade, nao da altura
           float pn2=texture2D(uNoise,p*.0071+.37).a+(n3-.5)*.02,pt=smoothstep(.50,.508,pn2),pw=max(fwidth(pn2),.0012),tr2=exp(-pow((vRoad-1.55)/.55,2.)),st=smoothstep(.30,.74,tp);
           // ligante escuro no fundo, pedra gasta e clara no alto; o trilho dos pneus fica mais liso e a faixa do meio guarda oleo
           dc=mix(vec3(.056,.055,.054),vec3(.128,.125,.119)*mix(1.,al,.6),mix(.52,st,fa*.8))*(.80+.40*n2)*(.80+.40*n4)*mix(1.,.82+.18*gl,fd);
           dc*=mix(1.,.58,pt)*(1.+.14*tr2)*(1.-.20*exp(-pow((vRoad-2.55)/.42,2.))*smoothstep(.35,.6,n1));
           rr=mix(.86,.66,st)-.10*tr2-.06*pt;
           float pe=(1.-smoothstep(pw,pw*2.4,abs(pn2-.503)))*fd;dc=mix(dc,vec3(.020),pe*.8);rr=mix(rr,.70,pe*.8);
           float cr=abs(texture2D(uNoise,p*.034+.1).a-.5)+(n3-.5)*.012,cw=max(fwidth(cr),.0022),ck=(1.-smoothstep(cw,cw*2.2,cr))*smoothstep(.50,.62,n1+(n4-.5)*.5)*fd;dc=mix(dc,vec3(.022),ck*.85);rr=mix(rr,.70,ck*.8);aq=mix(aq,vec2(1.,0.),max(ck,pe)*.8);
           // pintura: some primeiro no alto das pedras
           float dw=max(fwidth(vRd.x),.004),wr=smoothstep(.25,.52,n3*.35+n2*.40+n4*.35),yl=smoothstep(.055+dw,.055,abs(abs(vRd.x)-.125)),wl=smoothstep(.065+dw,.065,abs(abs(vRd.x)-4.36)),pc=mix(1.,1.-smoothstep(.35,.75,tp+(.5-wr)*.55),.75);
           dc=mix(dc,vec3(.52,.33,.030)*(.78+.22*al),yl*(.45+.5*wr)*pc*fd);dc=mix(dc,vec3(.52,.51,.47)*(.78+.22*al),wl*(.40+.5*wr)*pc*fd);rr=mix(rr,.58,max(yl,wl)*pc);
           float sa=smoothstep(4.15,5.3,vRoad+(n4-.5)*1.9)*.75;sa=smoothstep(.26,.64,sa+(.5-tp)*.6);dc=mix(dc,vec3(.33,.265,.17)*(.7+.5*gl),sa);
           dn=vec3(an.x,0.,an.y)*.34*(1.-.6*max(ck,pe))*(1.-sa)+vec3(gn.x,0.,gn.y)*(.12+.5*sa);qa=vec2(mix(1.,aq.x,.8),aq.y*.12);qa=mix(qa,qb,sa);dh=.5;rr=mix(rr,.94,sa);}` : ''}
          ${SNOW ? `// neve compactada: sulcos polidos, terra so onde o pneu raspou, pocas viram gelo
          {float ex=smoothstep(.56,.80,min(rut,1.)*.42+(n4-.5)*1.0+(n2-.5)*.6+(dh-.5)*.30+.30)*.88;
           vec3 ps=mix(vec3(.345,.375,.425),vec3(.555,.580,.620),smoothstep(.28,.66,ws*.6+n2*.4))*(.80+.40*dh);ps*=1.-.32*min(rut,1.);ps=mix(ps,vec3(.29,.255,.22),.38*smoothstep(.42,.66,n1*.3+n4*.5+n2*.2));
           dc=mix(ps,dc*.80,ex);ma=mix(1.,ma,ex);qa=vec2(mix(1.,qa.x,.2+.8*ex),qa.y*ex);dn*=mix(.34,1.,ex);rr=mix(mix(.72,.40,min(rut,1.)),.90,ex);dn.xz+=gn*.25*(1.-ex);
           float fr=smoothstep(.02,.5,pud)*(1.-smoothstep(.5,.98,pud)),cr=smoothstep(.035,.0,abs(ws-.5))*.5+smoothstep(.02,0.,abs(n2-.52))*.4;
           vec3 ic=mix(vec3(.115,.175,.225),vec3(.300,.385,.450),smoothstep(.35,.68,n2*.5+n4*.5));dc=mix(dc,mix(ic,vec3(.60,.67,.73),min(cr,1.)*.55),pud);dc=mix(dc,vec3(.70,.74,.79),fr*.7);
           wetA=max(wetA*.0,min(1.,1.-ex*.5));}` : WET ? `// barro molhado: escuro, liso nos sulcos, com lamina de agua em volta das pocas
          {float wm=${glNum(WET)},sk=clamp(${ARID ? '.56+rut*.40' : '.52+rut*.50'}+wetA,0.,1.);vec3 mu=dc*${STAGE.tar ? 'vec3(.50)' : STAGE.sand ? 'vec3(.72,.69,.64)' : 'vec3(.50,.445,.40)'};${STAGE.tar ? '/*' : ''}mu=mix(mu,${ARID ? 'vec3(.150,.055,.026)' : STAGE.sand ? 'vec3(.300,.235,.160)' : 'vec3(.082,.050,.028)'}*(.70+.6*dh),.72*sk);${STAGE.tar ? '*/' : ''}
           dc=mix(dc*(1.-.50*wetA),mu,wm);dn*=1.-.50*sk*wm;qa=mix(qa,vec2(1.,0.),.85*sk*wm);rr=mix(rr,mix(.52+.22*dh,.15+.20*dh,sk),wm);wetA=mix(wetA,1.,wm);dc=mix(dc,${ARID ? 'vec3(.110,.045,.022)' : STAGE.tar ? 'vec3(.020,.021,.022)' : STAGE.sand ? 'vec3(.165,.185,.160)' : 'vec3(.052,.036,.023)'},pud);}` : 'dc*=1.-.50*wetA;dc=mix(dc,vec3(.035,.024,.015),pud);'}
          float k=hMix(h,dh,rd);
          gR=mix(gR,${STAGE.tar || SNOW ? 'rr' : 'dr'},k);gC=mix(gC,mix(qa,vec2(1.,0.),pud),k);gMs=mix(gMs,mix(ma,1.,pud),k);c=mix(c,dc,k);gV=mix(gV,dn*(1.-pud*.985),k);gR=mix(gR,mix(rr,${SNOW ? '.09' : '.03'},pud),max(wetA*.9,pud)${SNOW || WET ? '*k' : ''});
        }
        ${SNOW ? `{float eb=vRoad+(n4-.5)*2.,rs=1.-smoothstep(4.2,6.,vRoad);gH+=smoothstep(4.2,5.9,eb)*(1.-smoothstep(6.1,8.8,eb))*.24;if(rs>0.)gH=mix(gH,ws*.10-.075*(exp(-pow((vRoad-1.35-(n4-.5)*1.1)/.50,2.))+.6*exp(-pow((vRoad-3.0-(n1-.5)*1.5)/.4,2.))),rs);} // relevo continuo da pista ao banco` : ''}
        ${WET && !SNOW ? `{float wk=${glNum(WET)}*(1.-sn*.8)*(1.-rd);c=max(mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.+.28*wk),0.)*(1.-.34*wk);gR=mix(gR,min(gR,mix(.74,.42+.25*h,max(rk*.6,max(berm,sd)))),wk);}` : ''}
        diffuseColor.rgb=c;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(sqrt(sqrt(gR*gR*gR*gR+gC.y*.8)),.03,1.);')
        .replace('#include <normal_fragment_maps>', `vec3 nG=normal;normal=normalize(normal+(viewMatrix*vec4(gV,0.)).xyz);
        {float dv=length(vViewPosition);if(dv<120.){vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition);sx=-sx;sy=-sy;vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);
          vec3 g=sign(dt)*(dFdx(gH)*r1+dFdy(gH)*r2)*(1.-smoothstep(50.,120.,dv))*1.8*(1.-gP);vec3 nn=abs(dt)*normal-g;float nl=length(nn);if(nl>1e-12&&nl<1e12)normal=nn/nl;}}`)
        .replace('#include <lights_fragment_end>', RALI.TX.occl('gC.x', 'nG', 'gMs'));
    };
    const CH = 64, idx = new Uint16Array(CH * CH * 6);
    for (let b = 0, k = 0; b < CH; b++) for (let a = 0; a < CH; a++) {
      const q = b * (CH + 1) + a, r = q + CH + 1; idx.set([q, r, q + 1, q + 1, r, r + 1], k); k += 6;
    }
    const ib = new THREE.BufferAttribute(idx, 1), ground = new THREE.Group();
    for (let cb = 0; cb < (G - 1) / CH; cb++) for (let ca = 0; ca < (G - 1) / CH; ca++) {
      const n = (CH + 1) ** 2, P = new Float32Array(n * 3), Nn = new Float32Array(n * 3), Rr = new Float32Array(n * 2);
      for (let b = 0, k = 0; b <= CH; b++) for (let a = 0; a <= CH; a++, k++) {
        const A = ca * CH + a, B = cb * CH + b;
        P[k * 3] = A * CELL - HALF; P[k * 3 + 1] = H[B * G + A]; P[k * 3 + 2] = B * CELL - HALF; Rr[k * 2 + 1] = road[B * G + A]; Rr[k * 2] = road[B * G + A] * side[B * G + A];
        const hx = at(A - 1, B) - at(A + 1, B), hz = at(A, B - 1) - at(A, B + 1), l = Math.hypot(hx, 4, hz);
        Nn[k * 3] = hx / l; Nn[k * 3 + 1] = 4 / l; Nn[k * 3 + 2] = hz / l;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); g.setAttribute('aRoad', new THREE.BufferAttribute(Rr, 2));
      g.setIndex(ib); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, tmat); m.receiveShadow = true; m.matrixAutoUpdate = false; ground.add(m);
    }
    { // montanhas distantes
      const OC = 32, ON = 289, O = -(ON - 1) / 2 * OC, P = new Float32Array(ON * ON * 3), I = [], Rr = new Float32Array(ON * ON * 2).fill(60);
      for (let b = 0, k = 0; b < ON; b++) for (let a = 0; a < ON; a++, k++) {
        const x = O + a * OC, z = O + b * OC, inside = Math.max(Math.abs(x), Math.abs(z));
        P.set([x, natural(x, z) - (inside < HALF ? 40 : inside === HALF ? 1 : 0), z], k * 3);
        if (a < ON - 1 && b < ON - 1) {
          const c = Math.max(Math.abs(x + OC / 2), Math.abs(z + OC / 2));
          if (c > HALF - OC) I.push(k, k + ON, k + 1, k + 1, k + ON, k + ON + 1);
        }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aRoad', new THREE.BufferAttribute(Rr, 2));
      g.setIndex(I); g.computeVertexNormals(); ground.add(new THREE.Mesh(g, tmat));
    }
    scene.add(ground);

    // --- ceu
// nuvens volumetricas: calculadas uma vez, com luz do sol atravessando, e guardadas num panorama
    const SW = renderer.capabilities.maxTextureSize >= 4096 && RALI.HIGH ? 4096 : 2048, SH = SW / 4, pano = new THREE.WebGLRenderTarget(SW, SH, { type: THREE.HalfFloatType, depthBuffer: false });
    pano.texture.wrapS = THREE.RepeatWrapping; pano.texture.minFilter = pano.texture.magFilter = THREE.LinearFilter;
    {
      const bake = new THREE.ShaderMaterial({
        depthTest: false, depthWrite: false, toneMapped: false, uniforms: uni, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: `uniform sampler2D uNoise;varying vec2 vU;${GL_FOG}${GL_SKY}
        const float H0=1100.,H1=2500.;
        float T(vec2 p){return textureLod(uNoise,p,0.).r;}float Ta(vec2 p){return textureLod(uNoise,p,0.).a;}
        float n3(vec3 p){float z=floor(p.y),f=p.y-z;f=f*f*(3.-2.*f);return mix(Ta(p.xz+fract(vec2(.371,.717)*z)),Ta(p.xz+fract(vec2(.371,.717)*(z+1.))),f);}
        float dens(vec3 p,bool fine){float h=(p.y-H0)/(H1-H0);if(h<0.||h>1.)return 0.;
          float c=T(p.xz*.0000415+.13)*.68+Ta(p.xz*.000071+.4)*.32;c=smoothstep(${LIGHT.cover.map(glNum).join(',')},c);
          float top=.22+.78*c;float pr=smoothstep(0.,.10,h)*(1.-smoothstep(top*.55,top,h));c*=smoothstep(.04,.30,c);float d=c*pr;if(d<=.01)return 0.;
          float e=n3(p*vec3(.000135,.0022,.000135));if(fine)e=e*.40+.27*n3(p*vec3(.00052,.0075,.00052)+3.)+.20*n3(p*vec3(.0019,.019,.0019)+7.)+.13*n3(p*vec3(.0061,.047,.0061)+1.);
          float q=clamp(d*1.5-(1.-smoothstep(.26,.72,e))*1.02*(1.-.35*d),0.,1.);return q*mix(.12,1.,smoothstep(.0,.42,q))*.021;}
        float hg(float m,float g){return (1.-g*g)/pow(1.+g*g-2.*g*m,1.5)*.0796;}
        void main(){float az=vU.x*6.2831853,el=vU.y*vU.y*1.5707963;vec3 d=vec3(cos(el)*sin(az),sin(el),cos(el)*cos(az));
          vec3 sky=skyBase(d),c=vec3(0.);float tr=1.,mu=dot(d,SUND);
          // cirros altos e finos
          {vec2 q=d.xz/(d.y+.10);float w=T(q*.05+.2);float a=smoothstep(.50,.80,Ta(q*vec2(.05,.17)+w*.22))*smoothstep(.45,.65,T(q*.031+.6))*smoothstep(.03,.25,d.y)*.34;sky=mix(sky,${glV(LIGHT.cl)}*.85,a);}
          float r=6.4e5,b=r*d.y,t0=-b+sqrt(b*b+2.*r*H0),t1=-b+sqrt(b*b+2.*r*H1);float n=112.,st=(t1-t0)/n;
          float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),first=0.;
          float ph=mix(hg(mu,.72),hg(mu,-.15),.45)*7.+.35;
          for(float i=0.;i<112.;i++){float t=t0+(i+j)*st;vec3 p=d*t;p.y+=dot(p.xz,p.xz)/(2.*r);float k=dens(p,true);
            if(k>0.){if(first==0.)first=t;float od=0.;for(float s=1.;s<7.;s++)od+=dens(p+SUND*s*s*17.,s<4.)*(2.*s-1.)*17.;
              float h=(p.y-H0)/(H1-H0),li=max(exp(-od*.85),.30*exp(-od*.16))*(1.-.6*exp(-k*110.));
              vec3 L=${glV(LIGHT.light)}*${glNum(LIGHT.cloud)}*li*ph+mix(${glV(LIGHT.cd)}*.62,${glV(LIGHT.zen)}*.8+${glNum(LIGHT.night ? .012 : LIGHT.rain ? .12 : .30)},h)*.85;
              float a=exp(-k*min(st,160.));c+=tr*(1.-a)*L;tr*=a;if(tr<.012)break;}}
          float far=1.-exp(-first*.000052);vec3 cc=c+tr*sky;cc=mix(cc,sky,far*far);tr=mix(tr,1.,far*far);
          gl_FragColor=vec4(mix(sky,cc,smoothstep(.0,.035,d.y)),tr);}` });
      const bs = new THREE.Scene(), bc = new THREE.Camera(), tone = renderer.toneMapping; bs.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bake)); bs.children[0].frustumCulled = false;
      pano.scissorTest = true; renderer.toneMapping = THREE.NoToneMapping; const auto = renderer.autoClear; renderer.autoClear = false;
      for (let i = 0; i < 32; i++) { pano.scissor.set(i % 16 * SW / 16, (i >> 4) * SH / 2, SW / 16, SH / 2); renderer.setRenderTarget(pano); renderer.render(bs, bc); } // em pedacos, para nao travar a placa de video
      renderer.setRenderTarget(null); renderer.autoClear = auto; renderer.toneMapping = tone; bake.dispose();
    }
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uPano: { value: pano.texture }, uTime: uni.uTime },
      vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `uniform sampler2D uPano;uniform float uTime;varying vec3 vD;float hh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}const vec3 SUND=${glV(SUN)};
        void main(){vec3 d=normalize(vD);vec4 c=texture2D(uPano,vec2(atan(d.x,d.z)/6.2831853,sqrt(max(asin(clamp(d.y,0.,1.))/1.5707963,0.))));
          c.rgb+=${LIGHT.night ? 'vec3(1.5,1.65,1.9)' : `vec3(14.,11.,7.)*${glNum(LIGHT.disc)}`}*smoothstep(${LIGHT.night ? '.99978,.99984' : '.99955,.99985'},dot(d,SUND))*c.a*c.a;
          ${LIGHT.stars ? `{vec3 q=d*190.,g=floor(q),f=fract(q)-.5;float r=hh(g);if(r>.985){vec3 o=vec3(hh(g+3.),hh(g+7.),hh(g+11.))*.5-.25;float s=1.-smoothstep(.02,.17,length(f-o));c.rgb+=mix(vec3(.6,.75,1.),vec3(1.,.85,.65),hh(g+5.))*s*pow(fract(r*917.),4.)*2.2*c.a*c.a*smoothstep(.02,.22,d.y)*(.75+.25*sin(uTime*3.+r*999.));}}` : ''}gl_FragColor=vec4(c.rgb,1.);}`
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
    { // reflexos do ambiente
      const es = new THREE.Scene(); es.add(new THREE.Mesh(sky.geometry, skyMat));
      const gm = new THREE.Mesh(new THREE.CircleGeometry(60, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(...(STAGE.snow ? [.55, .58, .64] : STAGE.arid ? [.26, .14, .07] : [.10, .14, .045])).multiplyScalar(LIGHT.wat) })); gm.rotation.x = -Math.PI / 2; gm.position.y = -1.5; es.add(gm);
      const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0, .1, 100).texture; scene.environmentIntensity = LIGHT.env;
    }
    scene.fog = new THREE.Fog(new THREE.Color(...FOG), 1, 1000);

    // --- agua
    const mir = { uMir: { value: null }, uMM: { value: new THREE.Matrix4() }, uMK: { value: 0 } };
    const wmat = new THREE.ShaderMaterial({
      transparent: true, uniforms: { ...uni, ...mir },
      vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
      fragmentShader: `uniform sampler2D uNoise,uMir;uniform mat4 uMM;uniform float uMK;uniform float uTime;varying vec3 vW;${GL_FOG}${GL_SKY}${GL_HEIGHT}
        void main(){float dep=-hr(vW.xz).x; if(dep<-.12)discard;
          vec3 V=vW-cameraPosition;float dist=length(V);V/=dist;
          vec2 p=vW.xz;float t=uTime;vec2 e=vec2(1./256.,0.);
          vec2 g=vec2(0.);
          vec2 a=p*.021+t*vec2(.006,.004),b=p*.058-t*vec2(.011,-.007),c=p*.19+t*vec2(-.02,.015);
          g+=vec2(texture2D(uNoise,a+e).a-texture2D(uNoise,a-e).a,texture2D(uNoise,a+e.yx).a-texture2D(uNoise,a-e.yx).a)*.8;
          g+=vec2(texture2D(uNoise,b+e).a-texture2D(uNoise,b-e).a,texture2D(uNoise,b+e.yx).a-texture2D(uNoise,b-e.yx).a)*.7;
          g+=vec2(texture2D(uNoise,c+e).a-texture2D(uNoise,c-e).a,texture2D(uNoise,c+e.yx).a-texture2D(uNoise,c-e.yx).a)*.5*exp(-dist*.012);
          ${SEA ? 'vec2 sw=p*.0072+t*vec2(-.0035,.0042);g+=vec2(texture2D(uNoise,sw+e).a-texture2D(uNoise,sw-e).a,texture2D(uNoise,sw+e.yx).a-texture2D(uNoise,sw-e.yx).a)*1.6;' : ''}g/=1.+dist*${SEA ? '.0075' : '.014'};vec3 N=normalize(vec3(-g.x,1.,-g.y));
          vec3 R=reflect(V,N);R.y=abs(R.y)+.01;
          float fr=.03+.97*pow(1.-max(dot(-V,N),0.),5.);
          vec3 sk=skyBase(normalize(R));
          // reflexo sugerido da mata nas margens
          float bank=${SEA ? '0.*' : ''}smoothstep(.16,.02,R.y+(texture2D(uNoise,vec2(atan(R.x,R.z)*1.3,.5)).a-.5)*.25);
          sk=mix(sk,${RALI.gl3((STAGE.snow ? [.30, .34, .38] : STAGE.arid ? [.24, .12, .06] : STAGE.sand ? [.42, .37, .28] : [.05, .11, .035]).map(v => v * LIGHT.wat))},bank*.75);
          if(uMK>.5){vec4 mc=uMM*vec4(vW,1.);vec2 mu=mc.xy/mc.w+N.xz*vec2(.35,.55)*(.25+.75*min(1.,dist*.02));sk=texture2D(uMir,clamp(mu,.002,.998)).rgb;fr=max(fr,.10);}
          vec3 w=mix(${STAGE.arid ? 'vec3(.20,.20,.12)' : SEA || STAGE.sand ? 'vec3(.085,.42,.38)' : 'vec3(.055,.30,.25)'},${SEA ? 'vec3(.004,.085,.150),smoothstep(0.,8.5,dep)' : 'vec3(.006,.070,.095),smoothstep(0.,5.,dep)'})*${glNum(LIGHT.wat)};
          vec3 col=mix(w,sk,fr);
          col+=vec3(1.,.85,.6)*pow(max(dot(normalize(R),SUND),0.),420.)*${glNum((LIGHT.warm ? 10 : 7) * LIGHT.disc)};
          float fo=smoothstep(.55,.0,dep+(texture2D(uNoise,p*.08+t*.01).g-.5)*.7+.10*sin(t*1.1+p.x*.3));
          ${SEA ? `{float nn=texture2D(uNoise,p*.011).a*2.2+texture2D(uNoise,p*.05).g*.9,ph=dep*2.1-t*-.75+nn*3.,cr=smoothstep(.62,1.,sin(ph))*smoothstep(3.4,.7,dep)*smoothstep(.30,.62,texture2D(uNoise,p*.14+t*.013).g+.25*sin(ph));fo=max(fo,cr*1.15);float wc=smoothstep(.735,.80,texture2D(uNoise,p*.017+t*vec2(.004,.003)).a)*smoothstep(.5,.75,texture2D(uNoise,p*.11).g)*step(4.,dep);fo=max(fo,wc*.55*exp(-dist*.0012));}` : ''}
          col=mix(col,vec3(.75,.82,.82)*${glNum(LIGHT.wat)},fo*.55);
          col=applyFog(col,V,dist,${glV(FOG)});
          gl_FragColor=vec4(col,smoothstep(-.12,.10,dep)*mix(.72,.97,smoothstep(0.,2.5,dep)));}`
    });
    const wg = SEA ? new THREE.PlaneGeometry(18000, 18000, 60, 60) : new THREE.PlaneGeometry(2044, 2044); wg.rotateX(-Math.PI / 2);
    const water = new THREE.Mesh(wg, wmat);  water.renderOrder = 2; scene.add(water);

    // --- luz
    const sun = new THREE.DirectionalLight(new THREE.Color(...LIGHT.light), LIGHT.power);
    sun.castShadow = true; const SR = 95;
    Object.assign(sun.shadow.camera, { left: -SR, right: SR, top: SR, bottom: -SR, near: 1, far: 420 });
    sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0005; sun.shadow.normalBias = LIGHT.bias;
    scene.add(sun, sun.target, new THREE.HemisphereLight(new THREE.Color(...LIGHT.sky), new THREE.Color(...LIGHT.gnd), LIGHT.hemi));
    const sv = new THREE.Vector3(...SUN), q = new THREE.Quaternion(), v = new THREE.Vector3();
    q.setFromRotationMatrix(new THREE.Matrix4().lookAt(sv, new THREE.Vector3(), new THREE.Vector3(0, 1, 0))); const qi = q.clone().invert();
    const update = (t, focus) => {
      uni.uTime.value = t; uni.uCar.value.copy(focus);
      const tx = 2 * SR / sun.shadow.mapSize.x; v.copy(focus).applyQuaternion(qi); v.x = Math.round(v.x / tx) * tx; v.y = Math.round(v.y / tx) * tx; v.applyQuaternion(q);
      sun.target.position.copy(v); sun.position.copy(v).addScaledVector(sv, 210);
    };
    // reflexo planar: a cena vista por uma camera espelhada no nivel da agua (y = 0)
    const mrt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }), mc = new THREE.PerspectiveCamera(), fr = new THREE.Frustum(), pv = new THREE.Matrix4(), sph = new THREE.Sphere(), fl = new THREE.Matrix4().makeScale(1, -1, 1), pl = new THREE.Plane(), cp = new THREE.Vector4(), q4 = new THREE.Vector4();
    // a agua aparece mesmo na tela? testa pontos do lago contra o relevo
    const seen = new THREE.Vector3(), pts = LAKES.map(l => { const a = []; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const x = l[0] + i / 6 * l[2] * 1.15, z = l[1] + j / 6 * l[2] * 1.15; if (height(x, z) < -.15) a.push([x, z]); } return a; });
    const lakeSeen = (p, k) => pts[k].some(([x, z]) => {
      if (!fr.containsPoint(seen.set(x, 0, z))) return false;
      for (let i = 1; i < 24; i++) { const t = (i / 24) ** 1.5; if (height(lerp(p.x, x, t), lerp(p.z, z, t)) > p.y * (1 - t) + .4) return false; }
      return true;
    });
    // a placa de video avisa (um ou dois quadros depois) se algum pixel de agua apareceu
    const gl = renderer.getContext(); let hold = 0, qry = null, wait = false, shown = true, main = false;
    water.onBeforeRender = () => { if (main && !wait) { qry ||= gl.createQuery(); gl.beginQuery(gl.ANY_SAMPLES_PASSED, qry); } };
    water.onAfterRender = () => { if (main && !wait) { gl.endQuery(gl.ANY_SAMPLES_PASSED); wait = true; } main = false; };
    const mirror = (cam, hide, lite) => {
      pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pv);
      const vis0 = cam.position.y > .3 && LAKES.some((l, k) => { sph.center.set(l[0], 0, l[1]); sph.radius = l[2] * 1.15; return sph.distanceToPoint(cam.position) < 420 && fr.intersectsSphere(sph) && lakeSeen(cam.position, k); });
      if (wait && gl.getQueryParameter(qry, gl.QUERY_RESULT_AVAILABLE)) { shown = !!gl.getQueryParameter(qry, gl.QUERY_RESULT); wait = false; }
      main = true; hold = vis0 && shown ? 20 : hold - 1; const see = cam.position.y > .3 && hold > 0; // evita piscar
      mir.uMK.value = see ? 1 : 0; if (!see) return false;
      const d = renderer.getDrawingBufferSize(new THREE.Vector2()), w = Math.round(d.x * .4), h = Math.round(d.y * .4); if (mrt.width !== w || mrt.height !== h) mrt.setSize(w, h);
      const e = cam.matrixWorld.elements, p = cam.position, f = v.set(-e[8], -e[9], -e[10]); mc.up.set(e[4], -e[5], e[6]); mc.position.set(p.x, -p.y, p.z); mc.lookAt(p.x + f.x, -p.y - f.y, p.z + f.z);
      mc.projectionMatrix.copy(cam.projectionMatrix); mc.near = cam.near; mc.far = cam.far; mc.updateMatrixWorld(); mc.matrixWorldInverse.copy(mc.matrixWorld).invert();
      mir.uMM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
      // corta tudo que esta abaixo da agua (plano de recorte obliquo)
      pl.set(new THREE.Vector3(0, 1, 0), .08).applyMatrix4(mc.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
      const m = mc.projectionMatrix.elements; q4.set((Math.sign(cp.x) + m[8]) / m[0], (Math.sign(cp.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]); cp.multiplyScalar(2 / cp.dot(q4)); m[2] = cp.x; m[6] = cp.y; m[10] = cp.z + 1; m[14] = cp.w; mc.projectionMatrixInverse.copy(mc.projectionMatrix).invert();
      const vis = hide.map(o => o.visible); hide.forEach(o => o.visible = false); lite(true); water.visible = false; mir.uMir.value = null;
      sun.shadow.intensity = .5; scene.matrixWorldAutoUpdate = false;
      renderer.setRenderTarget(mrt); renderer.render(scene, mc); renderer.setRenderTarget(null);
      sun.shadow.intensity = 1; scene.matrixWorldAutoUpdate = true;
      hide.forEach((o, i) => o.visible = vis[i]); lite(false); water.visible = true; mir.uMir.value = mrt.texture; return true;
    };
    // mesma conta de poca do shader, para a fisica e os respingos
    const nz = (x, z) => { const u = x * NS - .5, w = z * NS - .5, i = Math.floor(u), j = Math.floor(w), f = u - i, g = w - j, t = (a, b) => nd[(((b % NS) + NS) % NS * NS + ((a % NS) + NS) % NS) * 4 + 3] / 255; return lerp(lerp(t(i, j), t(i + 1, j), f), lerp(t(i, j + 1), t(i + 1, j + 1), f), g); };
    const puddle = (x, z) => { const r = roadDist(x, z); return r < 3.3 && nz(x * .0093, z * .0093) + PUD + .10 * Math.exp(-((LIGHT.rain ? Math.max(r - 1.6, 0) : r - 1.6) ** 2)) - .085 > .597; };
    return { track, height, normal, roadDist, duneAt, uni, sun, update, natural, sunDir: sv, HALF, lakes: LAKES, land, mirror, puddle };
  };
})();
