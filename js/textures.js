// Materiais detalhados: carrega assets/textures.js e oferece os trechos de shader que os usam.
(() => {
  const L = { dirt: 0, grass: 1, rock: 2, gravel: 3, litter: 4, wood: 5, roof: 6, bark: 7 };
  const uni = { tA: { value: null }, tB: { value: null }, uMean: { value: [] } };
  // a.rgb = cor dividida pela media do material (vale 1 em media); a.a = altura; n = inclinacao da superficie
  // gQ: x = cavidade (1 = aberta), y = variacao do relevo que o mipmap apagou (vira aspereza). gS/gM: micro-sombra do sol entre as pedras
  const glsl = () => `
    vec2 gQ=vec2(1.,0.),gS=vec2(0.);float gM=1.;
    uniform sampler2DArray tA,tB;uniform vec3 uMean[8];
    void texAt(float l,vec2 uv,vec2 dx,vec2 dy,out vec4 a,out vec2 n){
      a=textureGrad(tA,vec3(uv,l),dx,dy);a.rgb/=uMean[int(l+.5)];vec4 q=textureGrad(tB,vec3(uv,l),dx,dy);n=q.rg*2.-1.;gQ=vec2(q.b,max(q.a-dot(n,n),0.));}
    // mistura dois recortes da mesma textura para o padrao nao se repetir a vista
    ${RALI.HIGH ? `// ladrilhos hexagonais girados ao acaso (Mikkelsen, JCGT 2022): a mistura favorece a pedra mais alta e a inclinacao gira junto
    void texVar(float l,vec2 uv,vec2 dx,vec2 dy,float k,out vec4 a,out vec2 n){
      vec2 g=mat2(1.,0.,-.57735027,1.15470054)*(uv*3.4641016),b=floor(g);vec3 t=vec3(g-b,0.);t.z=1.-t.x-t.y;float s=step(0.,-t.z),s2=2.*s-1.;
      vec3 w=vec3(-t.z*s2,s-t.y*s2,s-t.x*s2),e=w*w*w;e*=e*w;e/=e.x+e.y+e.z;a=vec4(0.);n=vec2(0.);float ws=0.,sh=0.;vec2 q=vec2(0.);
      for(int i=0;i<3;i++){float wi=e[i];if(wi<.035)continue;
        vec2 v=b+(i==0?vec2(s):i==1?vec2(s,1.-s):vec2(1.-s,s)),h=fract(sin(vec2(dot(v,vec2(127.1,311.7)),dot(v,vec2(269.5,183.3))))*43758.5453);
        float an=6.2831853*fract(h.x*7.31+h.y*3.17),c=cos(an),d=sin(an);mat2 R=mat2(c,d,-d,c);vec2 u=R*uv+h;vec4 p;vec2 m;texAt(l,u,R*dx,R*dy,p,m);
        float o=1.;if(gS.x+gS.y!=0.&&wi>.45){float z=textureGrad(tA,vec3(u+R*gS,l),R*dx,R*dy).a-p.a;o=1.-.8*smoothstep(.08,.55,z)*smoothstep(.45,.62,wi);}
        wi=(wi-.035)*(.35+p.a);a+=p*wi;n+=(m*R)*wi;q+=gQ*wi;sh+=o*wi;ws+=wi;}
      ws=1./max(ws,1e-5);a*=ws;n*=ws;gQ=q*ws;gM=sh*ws;}` : `void texVar(float l,vec2 uv,vec2 dx,vec2 dy,float k,out vec4 a,out vec2 n){
      k*=8.;float i=floor(k),f=k-i;vec2 o1=fract(sin(vec2(3.,7.)*i)*43.7),o2=fract(sin(vec2(3.,7.)*(i+1.))*43.7);vec4 b;vec2 m;
      texAt(l,uv+o1,dx,dy,a,n);if(f>.2){texAt(l,uv+o2,dx,dy,b,m);float t=smoothstep(.2,.8,f+(b.a-a.a)*.25);a=mix(a,b,t);n=mix(n,m,t);}}`}
    // projecao pelos tres lados, para encostas e pedras; n sai como vetor 3D
    void texTri(float l,vec3 P,vec3 N,vec3 dx,vec3 dy,out vec4 a,out vec3 n){
      vec3 w=pow(abs(N),vec3(5.));w=max(w/(w.x+w.y+w.z)-.06,0.);w/=w.x+w.y+w.z;a=vec4(0.);n=vec3(0.);vec4 c;vec2 m,q=vec2(0.);
      if(w.x>0.){texAt(l,P.zy,dx.zy,dy.zy,c,m);a+=c*w.x;n+=vec3(0.,m.y,m.x)*w.x;q+=gQ*w.x;}
      if(w.y>0.){texAt(l,P.xz,dx.xz,dy.xz,c,m);a+=c*w.y;n+=vec3(m.x,0.,m.y)*w.y;q+=gQ*w.y;}
      if(w.z>0.){texAt(l,P.xy,dx.xy,dy.xy,c,m);a+=c*w.z;n+=vec3(m.x,m.y,0.)*w.z;q+=gQ*w.z;}gQ=q;}
    float hMix(float ha,float hb,float k){return smoothstep(.3,.7,k+(hb-ha)*1.4*k*(1.-k)*2.);}`;
  // luz que chega ao fundo do relevo: k.x cavidade, k.y micro-sombra do sol. Ng = normal da malha (o reflexo que apontaria para dentro do chao e cortado)
  const occl = (k, Ng, sun = '1.') => `#include <lights_fragment_end>
    {float ao=clamp(${k},0.,1.),dn=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
     #if NUM_DIR_LIGHTS>0
     float ms=clamp(abs(dot(directionalLights[0].direction,normal))+2.*ao*ao-1.,0.,1.)*${sun};ms=mix(1.,ms,${RALI.LIGHT.night ? '.4' : '1.'});reflectedLight.directDiffuse*=ms;reflectedLight.directSpecular*=ms;
     #endif
     float hz=min(1.+dot(reflect(-normalize(vViewPosition),normal),${Ng}),1.);
     reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=hz*hz*clamp(pow(dn+ao,exp2(-16.*material.roughness-1.))-1.+ao,0.,1.);}`;
  RALI.TX = { L, uni, get glsl() { return glsl(); }, occl, img: {} };

  // terra rachada (canion): r = rachadura, g = tom de cada placa, b/a = inclinacao da borda
  const cracks = THREE => {
    const S = 512, K = 11, d = new Uint8Array(S * S * 4), H = new Float32Array(S * S), rn = (i, j, k) => { const v = Math.sin(((i + K) % K) * 127.1 + ((j + K) % K) * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S * K, v = y / S * K, a = Math.floor(u), b = Math.floor(v); let f1 = 9, f2 = 9, id = 0; // bordas irregulares: o proprio ponto treme
      const wu = u + .10 * RALI.U.fbm(u * 16 / K, v * 16 / K, 3, 5, 16), wv = v + .10 * RALI.U.fbm(u * 16 / K, v * 16 / K, 3, 9, 16);
      for (let j = b - 1; j <= b + 1; j++) for (let i = a - 1; i <= a + 1; i++) { const q = Math.hypot(i + .1 + .8 * rn(i, j, 1) - wu, j + .1 + .8 * rn(i, j, 2) - wv); if (q < f1) { f2 = f1; f1 = q; id = rn(i, j, 3); } else if (q < f2) f2 = q; }
      const o = y * S + x; H[o] = Math.min(1, (f2 - f1) / (.05 + .09 * id)); d[o * 4] = 255 * (1 - H[o]); d[o * 4 + 1] = id * 255;
    }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = y * S + x, h = (i, j) => H[((y + j + S) % S) * S + (x + i + S) % S]; d[o * 4 + 2] = 127.5 + 127 * (h(-1, 0) - h(1, 0)) / 2; d[o * 4 + 3] = 127.5 + 127 * (h(0, -1) - h(0, 1)) / 2; }
    const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
  };

  RALI.loadTextures = async (THREE, renderer) => {
    if (RALI.STAGE.arid) uni.tC = { value: cracks(THREE) };
    const T = RALI.TEX, n = T.names.length, S = RALI.LOWTEX ? 512 : 1024, A = new Uint8Array(S * S * 4 * n), B = new Uint8Array(S * S * 4 * n);
    const cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true });
    const load = b => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('textura')); i.src = 'data:image/jpeg;base64,' + b; });
    // cavidade: quanto cada ponto esta abaixo da vizinhanca, em duas escalas (media movel que respeita a repeticao)
    const blur = (h, r) => { let s = h; for (const st of [1, S]) { const o = new Float32Array(S * S), k = 1 / (2 * r + 1); for (let j = 0; j < S; j++) { const b = st === 1 ? j * S : j; let m = 0; for (let i = -r; i <= r; i++) m += s[b + ((i + S) % S) * st]; for (let i = 0; i < S; i++) { o[b + i * st] = m * k; m += s[b + ((i + r + 1) % S) * st] - s[b + ((i - r + S) % S) * st]; } } s = o; } return s; };
    const [C, N] = await Promise.all([Promise.all(T.c.map(load)), Promise.all(T.n.map(load))]);
    for (let k = 0; k < n; k++) {
      cv.width = S; cv.height = S; c.drawImage(C[k], 0, 0, S, S); const a = c.getImageData(0, 0, S, S).data, o = k * S * S * 4;
      cv.height = S * 3; c.drawImage(N[k], 0, 0, S, S * 3); const b = c.getImageData(0, 0, S, S * 3).data, q = S * S * 4;
      for (let i = 0; i < q; i += 4) { A[o + i] = a[i]; A[o + i + 1] = a[i + 1]; A[o + i + 2] = a[i + 2]; A[o + i + 3] = b[2 * q + i]; B[o + i] = b[i]; B[o + i + 1] = b[q + i]; const x = b[i] / 127.5 - 1, y = b[q + i] / 127.5 - 1; B[o + i + 3] = 255 * Math.min(1, x * x + y * y) + .5; }
      const h = new Float32Array(S * S); for (let i = 0; i < S * S; i++) h[i] = b[2 * q + i * 4] / 255; const h1 = blur(h, S >> 8), h2 = blur(h, S >> 5);
      for (let i = 0; i < S * S; i++) B[o + i * 4 + 2] = 255 * Math.max(.25, 1 - 1.5 * Math.max(0, h1[i] - h[i]) - .85 * Math.max(0, h2[i] - h[i]));
    }
    const mk = (d, srgb) => { const t = new THREE.DataArrayTexture(d, S, S, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
    uni.tA.value = mk(A, true); uni.tB.value = mk(B); uni.uMean.value = T.mean.map(m => new THREE.Vector3(...m)); RALI.TX.img.bark = C[L.bark]; RALI.TEX = null; // libera o texto
  };

  // objetos (madeira, telha, pedra, feno): textura colada no espaco do proprio objeto
  const PROPS = { Wood: [L.wood, .40, 1.6], WoodLight: [L.wood, .256, 1.6], Roof: [L.roof, .42, 1.1], Stone: [L.rock, .5, 1.1], Hay: [L.grass, 1.1, 1.2] }, done = new Map();
  const TINT = { WoodLight: '#80694f', Wood: '#614a38', Roof: '#8a6251', Stone: '#8f8a80', Hay: '#c9a75a' };
  RALI.propMaterial = m => {
    if (m.name === 'Window') { if (!done.has(m)) { const o = m.clone(); done.set(m, o); o.color.set('#141a20'); o.roughness = .07; o.metalness = .2; o.envMapIntensity = 1.7; if (RALI.LIGHT.lamps) { o.emissive.set('#ff9a3c'); o.emissiveIntensity = .035; } } return done.get(m); }
    if (m.name === 'White') { if (!done.has(m)) { const o = m.clone(); o.color.set('#c9c3b4'); done.set(m, o); } return done.get(m); }
    const d = PROPS[m.name]; if (!d) return m; if (done.has(m)) return done.get(m);
    const o = m.clone(); done.set(m, o); o.color.set(TINT[m.name]); o.customProgramCacheKey = () => 'objeto' + d;
    o.onBeforeCompile = s => {
      Object.assign(s.uniforms, uni);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vON;varying mat3 vOM;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vO=position;vON=normal;vOM=normalMatrix;
        #ifdef USE_INSTANCING
        vOM=vOM*mat3(instanceMatrix);
        #endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vON;varying mat3 vOM;vec3 gV;vec2 gO;${glsl()}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          {vec4 a;vec3 P=vO*${d[1].toFixed(3)},Nn=normalize(vON);
          ${d[0] === L.roof ? `float rs=sqrt(max(1.-Nn.y*Nn.y,.05));bool sx=abs(Nn.x)>abs(Nn.z);vec2 u=vec2(sx?P.z:P.x,-P.y/rs),m;texAt(${d[0]}.,u,dFdx(u),dFdy(u),a,m);gV=sx?vec3(0.,-m.y,m.x):vec3(m.x,-m.y,0.);`
          : `texTri(${d[0]}.,P,Nn,dFdx(P),dFdy(P),a,gV);`}
          diffuseColor.rgb*=a.rgb;gO=vec2(a.a,gQ.x);}`)
        .replace('#include <normal_fragment_maps>', `vec3 nG=normal;normal=normalize(normal+vOM*gV*${d[2].toFixed(2)});`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(1.18-.42*smoothstep(.35,.85,gO.x)),.05,1.);').replace('#include <lights_fragment_end>', occl('gO.y', 'nG'));
    };
    return o;
  };

  // carroceria: vidros, vincos, grades, farois e adesivos desenhados no espaco do carro (sempre nitidos, sem textura)
  const LIVERY = `
    uniform vec3 uAcc,uTr;uniform float uBrk,uLamp,uPat;uniform sampler2D uArt,uGra;varying vec2 vP;float gGl=0.,gMt=0.,gSk=0.;vec3 gE=vec3(0.);
    float rb(vec2 p,vec2 c,vec2 h,float r){vec2 q=abs(p-c)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
    float cv(float d,float w){return 1.-smoothstep(-w,w,d);}
    float ln(float d,float w){float a=max(w,.0028);return (1.-smoothstep(0.,a*1.3,abs(d)))*min(1.,.0036/a+.12);}
    float mesh(vec2 p,float w){vec2 q=p/vec2(.030,.018);q.x+=.5*mod(floor(q.y),2.);q=abs(fract(q)-.5);float m=smoothstep(.34,.44,max(q.x,q.y));return mix(m,.35,smoothstep(.006,.02,w));}
    // farol e lanterna: centro e tamanho, usados tambem pelo farol quebrado
    const vec2 HLH=vec2(.185,.048),TLH=vec2(.150,.050);
    vec2 HL(vec2 p){float d=p.x-.615;return vec2(d,p.y-.688-d*.24);}
    vec2 TL(vec2 p){return vec2(p.x-.665,p.y-.775);}
    void livery(inout vec3 c){
      if(vP.x<.001)return;
      float l=vO.z,y=vO.y,x=abs(vO.x),hh=1.-vP.y,w=max(fwidth(l)+fwidth(y)*.7+fwidth(x)*.3,.0006)*.75;
      int zn=int(vP.x*10.);bool tip=zn==1&&abs(l)>1.62&&x<.50&&y>(l>0.?.50:.56),sd=(zn==1||zn==3)&&!tip;vec3 ac=uAcc,wh=uTr,bk=vec3(.012);
      // faixas da equipe
      if(uPat>.5){float u=(l+2.15)/4.3;vec2 a=vec2(u,(1.-y)/.85*.35),b=vec2(u,(461.+x*430.)/1280.);c=textureGrad(uGra,sd?a:b,sd?dFdx(a):dFdx(b),sd?dFdy(a):dFdy(b)).rgb;}
      else if(sd){float e=y-mix(.34,.80,smoothstep(.55,-1.75,l));e-=.05*sin(l*2.2);c=mix(c,wh,cv(e-.028,w));c=mix(c,ac,cv(e,w));}
      else {float e=x-.25-.10*smoothstep(1.2,2.,l);c=mix(c,wh,cv(e-.022,w));c=mix(c,ac,cv(e,w));}
      // adesivos: capo, para-lama, porta de tras e teto. Lidos no sentido certo dos dois lados
      {float s=vO.x>0.?1.:-1.;vec3 gx=dFdx(vO),gy=dFdy(vO);int k=-1;vec2 u,m;
       if(zn==2&&l>1.40&&l<1.98){k=0;m=vec2(1./.60,1./.30);u=vec2(.5+vO.x*m.x,(l-1.49)*m.y);}
       else if(sd&&l>.35&&l<.76){k=1;m=vec2(-s/.38,-1./.19);u=vec2(.5+(l-.555)*m.x,.5+(y-.58)*m.y);}
       else if(sd&&l<-.35&&l>-.82){k=2;m=vec2(-s/.44,-1./.22);u=vec2(.5+(l+.575)*m.x,.5+(y-.66)*m.y);}
       else if(zn==2&&l<-.5&&l>-1.12){k=3;m=vec2(-1./.92,-1./.46);m.y=-m.y;u=vec2(.5+vO.x*m.x,.5+(l+.80)*m.y);}
       if(k>=0&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec2 z=vec2(.25,.2),dx=(k==0||k==3?gx.xz:gx.zy)*m*z,dy=(k==0||k==3?gy.xz:gy.zy)*m*z;vec4 a=textureGrad(uGra,vec2((float(k)+u.x)*.25,.8+u.y*.2),dx,dy);c=mix(c,a.rgb/max(a.a,.01)*min(a.a*1.02,1.),smoothstep(.3,.7,a.a));gSk=max(gSk,a.a);}}
      // numero e nomes na porta
      if(zn==1&&l>-.80&&l<.68&&y>.42&&y<.86){vec2 u=vec2(vO.x>0.?(.68-l)/1.48:(l+.80)/1.48,(.86-y)/.44*.75);vec4 a=texture2D(uArt,u);c=mix(c,a.rgb,a.a);}
      // vincos: portas, capo, tampa
      float g=0.;
      if(zn==1&&abs(l)<1.72){float in1=cv(.300-y,w)*cv(y-.965,w);g=max(ln(l-.700-(y-.6)*.12,w),max(ln(l+.305+(y-.6)*.03,w),ln(l+.845+max(y-.70,0.)*1.25,w)*step(-1.2,l)))*in1;if(l<.67&&l>-.845)g=max(g,ln(y-.300,w));}
      if(zn==1&&l>1.62)g=max(g,ln(y-.498,w));
      if(zn==1&&l<-1.62)g=max(g,ln(y-.553,w));
      if(zn==1&&abs(l)<1.72&&l<-1.12&&l>-1.34){float f=rb(vec2(l,y),vec2(-1.23,.865),vec2(.065,.055),.02);if(vO.x<0.)g=max(g,ln(f,w));}
      if(zn==2&&l>.9){g=max(g,ln(x-.690-.03*(1.4-l),w)*step(l,1.80));g=max(g,ln(l-1.865+.22*x*x*x,w)*step(x,.70));}
      if(l<-1.72&&y>.553&&y<1.02&&zn<3)g=max(g,ln(x-.705+.12*(y-.55),w));
      c*=1.-.93*g;gMt=max(gMt,g*.8);
      // vidros e borrachas ja vem prontos do modelo
      if(zn==4){c=bk;gMt=.55;}
      if(zn>=5){gGl=1.;c=vec3(.010,.014,.016)+vec3(.016,.022,.022)*smoothstep(.25,.95,hh);float e=zn==7?smoothstep(.13,.115,hh)+smoothstep(.895,.91,hh):smoothstep(.17,.13,hh)+smoothstep(.87,.905,hh);
        if(zn==5){float s=cv(.795-hh,max(fwidth(hh),.001));c=mix(c,ac,s);gGl*=1.-s;}
        else{c=mix(c,vec3(.004),clamp(e,0.,1.));}
        if(zn==6){float s=smoothstep(.36,.5,abs(fract(hh*15.)-.5))*step(.16,hh)*step(hh,.86);c+=.022*s*step(w,.008);}}
      // frente
      if(l>1.20&&zn==1){vec2 p=vec2(x,y),q=HL(p);float h=rb(q,vec2(0.),HLH,.030),k=cv(h,w);
        {float a=rb(p,vec2(0.,.615),vec2(.375,.052),.03),b=rb(vec2(x-max(0.,y-.275)*.5,y),vec2(0.,.365),vec2(.462,.106),.04);float r=max(cv(a,w),cv(b,w));c=mix(c,bk,r);gMt=max(gMt,r*.8);} // moldura preta das grades
        if(k>0.){float r1=length(q-vec2(-.085,.004)),r2=length(q-vec2(.020,.004));vec3 b=vec3(.02,.022,.025)+vec3(.10)*smoothstep(.4,.5,abs(fract(q.x*60.)-.5))*step(w,.004);
          float o=max(cv(r1-.034,w),cv(r2-.034,w)),dr=cv(abs(q.y+.037)-.005,w)*cv(abs(q.x)-.16,w)+cv(abs(q.x-.150)-.005,w)*cv(abs(q.y)-.037,w);b=mix(b,vec3(.7),max(cv(abs(r1-.037)-.004,w),cv(abs(r2-.037)-.004,w)));
          b=mix(b,vec3(.55,.60,.65),o);c=mix(c,b,k);gMt*=1.-k;gE+=vec3(1.,.93,.80)*k*(o*uLamp*4.+min(dr,1.)*(.9+uLamp*1.6));}c=mix(c,vec3(.004),cv(abs(h)-.004,w)*.85);}
      // traseira
      if(l<-1.40&&zn==1){vec2 p=vec2(x,y);
        float bp=l<-1.7?cv(y-.345,w):0.;c=mix(c,bk,bp);gMt=max(gMt,bp*.9);
        vec2 q=TL(p);float h=rb(q,vec2(0.),TLH,.022),k=cv(h,w);
        if(k>0.){vec2 r=abs(q)-vec2(.128,.031);float led=cv(abs(max(r.x,r.y))-.0065,w),in2=cv(abs(q.y)-.006,w)*step(abs(q.x),.105);
          c=mix(c,vec3(.10,.004,.004)+vec3(.05,0.,0.)*step(.5,fract(q.x*70.)),k);gMt*=1.-k;gE+=vec3(1.,.035,.02)*k*(max(led,0.)*(.55+uLamp*1.1+uBrk*3.)+in2*uBrk*5.+.05*uBrk);
          c=mix(c,vec3(.55,.20,.02),k*cv(rb(q,vec2(.095,0.),vec2(.020,.016),.004),w));}
        c=mix(c,vec3(.004),cv(abs(h)-.004,w)*.85);
        // tabua com a frase de para-choque
        {float b=l<-1.7?cv(rb(p,vec2(0.,.497),vec2(.480,.040),.006),w):0.;if(b>0.){vec2 f=vec2((.470-vO.x)/.94,.7+(.537-y)/.080*.1);float m=sqrt(textureGrad(uGra,f,dFdx(f),dFdy(f)).r)*step(abs(f.x-.5),.5);c=mix(c,mix(vec3(.010,.009,.008),vec3(1.,.90,.68),m),b);gMt=max(gMt,b*.45);}}
        if(l<-1.85&&x<.24&&y>.60&&y<.70){float pl=cv(rb(p,vec2(0.,.65),vec2(.215,.044),.008),w);vec4 a4=texture2D(uArt,vec2(.5-vO.x/.43,.75+(.694-y)/.088*.25));c=mix(c,a4.rgb,pl);gMt=max(gMt,pl*.6);}}
    }`;
  RALI.liveryArt = (T, num, name) => T(1024, 512, (c, w, h) => {
    const F = 'Boleia,Bahnschrift,"Arial Narrow",sans-serif', B = 'Bahnschrift,"Arial Narrow",sans-serif', y0 = h * .75; c.clearRect(0, 0, w, h);
    c.fillStyle = '#f1eee4'; c.beginPath(); c.roundRect(250, 26, 430, 300, 16); c.fill(); c.strokeStyle = '#17191c'; c.lineWidth = 6; c.stroke();
    c.fillStyle = '#17191c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '228px ' + F; c.fillText(num, 465, 172); RALI.emblem(c, 300, 78, 40);
    c.fillStyle = '#d8340c'; c.fillRect(253, 272, 424, 48); c.fillStyle = '#fff4da'; c.font = '36px ' + F; c.fillText('RALLY DA BRASA', 465, 299);
    c.fillStyle = '#f1eee4'; c.textAlign = 'center'; c.font = '34px ' + F; c.fillText(name, 118, 70, 214);
    c.fillStyle = '#efeee8'; c.fillRect(0, y0, w, h * .25); c.fillStyle = '#1b3f8f'; c.fillRect(0, y0, w, 26); c.fillStyle = '#15171a'; c.font = '88px ' + F; c.fillText('RDB 0' + String(num).padStart(2, '0'), w / 2, y0 + 80, 940);
  });

  // pintura com verniz: reflexo nitido por cima da cor
  RALI.carMaterial = (THREE, m, name, ghost) => {
    if (ghost || !/Paint|Accent/.test(name)) return m.clone();
    return new THREE.MeshPhysicalMaterial({ name: m.name, color: m.color, roughness: .34, metalness: .22, clearcoat: 1, clearcoatRoughness: .06, side: m.side, envMapIntensity: 1.15 });
  };
  // sujeira que se acumula na lataria, na cor do chao da etapa: barro em placas de baixo para cima, ou po seco assentado embaixo e no que olha para cima
  RALI.muddy = (m, dirt, W, paint) => {
    if (paint) m.customProgramCacheKey = () => 'carroceria';
    m.onBeforeCompile = s => {
      s.uniforms.uDirt = dirt; s.uniforms.uNoise = W.uni.uNoise; Object.assign(s.uniforms, uni);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vON=normal;');
      if (paint) { Object.assign(s.uniforms, paint); s.vertexShader = s.vertexShader.replace('varying vec3 vO,vON;', 'varying vec3 vO,vON;varying vec2 vP;').replace('vO=position;', 'vP=uv;vO=position;'); }
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uDirt;uniform sampler2D uNoise;varying vec3 vO,vON;float gD,gSm=0.;vec3 gV;${glsl()}${paint ? 'uniform vec2 uFin;' + LIVERY : ''}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          ${paint ? 'livery(diffuseColor.rgb);{float k=(1.-gMt)*(1.-gGl)*(1.-gSk),f=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));if(uFin.x>0.){float s=texture2D(uNoise,vO.zy*23.+vO.x*17.).a;diffuseColor.rgb*=1.+uFin.x*k*(s-.5)*.9;}if(uFin.y>0.){vec3 q=diffuseColor.rgb;q=mix(q,q.gbr*1.25+vec3(.05,.03,.09),smoothstep(.10,.85,f));diffuseColor.rgb=mix(diffuseColor.rgb,q,uFin.y*k*.85);}}' : ''}
          {vec2 a=vO.zy*vec2(.16,.2)+vO.x*.09,b=vO.zx*.9+vO.y*.7;float n=texture2D(uNoise,a).a*.65+texture2D(uNoise,b).g*.35;vec4 t;vec3 P=vO*.9;
           texTri(0.,P,normalize(vON),dFdx(P),dFdy(P),t,gV);
           float lv=uDirt*(1.18-vO.y*.72+smoothstep(1.2,-2.2,vO.z)*.30)+(t.a-.5)*.04*uDirt;gD=smoothstep(.0,.07,lv+n-1.06)*.95;gD=max(gD,uDirt*.28*(1.-smoothstep(.2,1.5,vO.y)));${RALI.STAGE.soil.film ? 'gD=clamp(uDirt*(.85*(1.-smoothstep(.10,.85,vO.y))+.34*smoothstep(.35,.95,normalize(vON).y)+.22*smoothstep(-1.,-2.1,vO.z)+.10)*(.45+1.1*n),0.,.62);' : ''}
           ${paint ? '{float ch=texture2D(uNoise,vO.zy*vec2(5.1,6.3)+vO.x*4.3).a,ar=exp(-pow((abs(vO.z)-1.28)/.42,2.))*smoothstep(.95,.35,vO.y)+smoothstep(1.35,2.05,vO.z)*smoothstep(1.0,.45,vO.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.13,.135),smoothstep(.75,.79,ch+ar*.06)*clamp(ar*1.6,0.,1.)*.8);}' : ''}
           diffuseColor.rgb=mix(diffuseColor.rgb,${RALI.gl3(RALI.STAGE.soil.col)}*mix(vec3(1.),t.rgb,.3)*(.7+.6*n),gD);}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (paint ? 'roughnessFactor=mix(mix(roughnessFactor,.55,gMt),.05,gGl);' : '') + '{float sm=texture2D(uNoise,vO.zy*vec2(.55,.8)+vO.x*.31).r,sp=texture2D(uNoise,vO.zx*1.9+vO.y).a;roughnessFactor=clamp(roughnessFactor*(.72+.62*sm)+.10*smoothstep(.58,.80,sp),.05,1.);gSm=sm*.55+sp*.45;}' + 'roughnessFactor=mix(roughnessFactor,.95,gD);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-gD;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+normalMatrix*gV*gD*' + (RALI.STAGE.soil.film ? '.04' : '.35') + ');')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-gD;material.clearcoatRoughness=clamp(material.clearcoatRoughness+.20*smoothstep(.42,.78,gSm),.03,1.);' + (paint ? 'material.clearcoat*=1.-gMt;' : '') + '\n#endif')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (paint ? 'totalEmissiveRadiance+=gE;' : '') + 'totalEmissiveRadiance*=1.-gD*.7;')
        .replace('uniform float uDirt;', 'uniform float uDirt;uniform mat3 normalMatrix;');
    };
  };
})();
