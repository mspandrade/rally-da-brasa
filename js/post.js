// Imagem final: oclusao de ambiente, luz volumetrica, desfoque de movimento, brilho e cor de filme.
(() => {
  RALI.makePost = (THREE, FullScreenQuad, UnrealBloomPass, renderer, W, cam, high) => {
    const L = RALI.LIGHT, HF = THREE.HalfFloatType, M4 = THREE.Matrix4, V2 = THREE.Vector2, MAXC = 6;
    const main = new THREE.WebGLRenderTarget(4, 4, { type: HF, samples: high ? 4 : 2 });
    let half, a, b, bloom, bounce, dofA = 0, dofF = 5; const uni = {};
    const vs = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
    const quad = (fs, uniforms, extra) => { const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false, ...extra }); return { q: new FullScreenQuad(m), u: uniforms }; };
    const to = (rt, p) => { renderer.setRenderTarget(rt); p.q.render(renderer); };
    if (high) {
      main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
      half = new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false }); a = new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false }); b = a.clone(); bounce = new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false });
      bloom = new UnrealBloomPass(new V2(256, 256), L.bloom, .6, 1.0);
    }
    Object.assign(uni, { tD: { value: main.depthTexture }, uPI: { value: new M4() }, uVI: { value: new M4() }, uP: { value: new M4() }, uRes: { value: new V2() } });
    const DEPTH = `uniform sampler2D tD;uniform mat4 uPI,uVI,uP;uniform vec2 uRes;varying vec2 vUv;
      vec3 vp(vec2 u){vec4 p=uPI*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);return p.xyz/p.w;}`;
    // meia resolucao: r=oclusao, g=feixes de sol entre as arvores, b=profundidade, a=raios a partir do sol
    const amb = high && quad(`${DEPTH}
      #include <packing>
      uniform sampler2D tS,uNoise;uniform mat4 uSM;uniform vec3 uSun,uSunS;uniform float uTime;
      float bayer(vec2 p){ivec2 i=ivec2(mod(p,4.));int k=i.x+i.y*4;int t[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(t[k])+.5)/16.;}
      void main(){
        float d=texture2D(tD,vUv).r;vec3 P=vp(vUv);float j=bayer(gl_FragCoord.xy),ao=1.,sh=0.,ray=0.;
        if(d<1.&&P.z>-160.){
          vec2 e=1./uRes;vec3 r=vp(vUv+vec2(e.x,0.))-P,l=P-vp(vUv-vec2(e.x,0.)),t=vp(vUv+vec2(0.,e.y))-P,o=P-vp(vUv-vec2(0.,e.y));
          vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(o.z)?t:o));
          float R=.35+.035*-P.z,px=clamp(R*uP[1][1]*.5/-P.z,.004,.14),oc=0.;
          for(int i=0;i<12;i++){float f=(float(i)+j)/12.,g=float(i)*2.39996+j*6.2832;
            vec3 v=vp(vUv+vec2(cos(g)*uRes.y/uRes.x,sin(g))*px*f)-P;float q=length(v)+1e-4;oc+=max(dot(v,N)/q-.12,0.)*(1.-smoothstep(R*.6,R*1.5,q));}
          ao=clamp(1.-oc*.21,0.,1.);ao=mix(ao,1.,smoothstep(70.,160.,-P.z));}
        vec3 w=(uVI*vec4(P,1.)).xyz,c=uVI[3].xyz,D=w-c;float len=min(length(D),85.);D=normalize(D);
        for(int i=0;i<16;i++){float s=len*(float(i)+j)/16.;vec3 p=c+D*s;vec4 k=uSM*vec4(p,1.);
          float v=k.x>0.&&k.x<1.&&k.y>0.&&k.y<1.?step(k.z-.0008,unpackRGBAToDepth(texture2D(tS,k.xy))):.8;
          sh+=v*(.45+1.1*texture2D(uNoise,p.xz*.013+vec2(uTime*.006,p.y*.03)).r);}
        float mu=max(dot(D,uSun),0.);sh=sh/16.*(1.-exp(-len*.016))*(.012+.22*pow(mu,5.)+.50*pow(mu,28.));
        if(uSunS.z>0.){vec2 dl=(uSunS.xy-vUv)/18.;vec2 u=vUv+dl*j;float f=1.;
          for(int i=0;i<18;i++){if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec2 q=(u-uSunS.xy)*vec2(uRes.x/uRes.y,1.);ray+=step(1.,texture2D(tD,u).r)*f*exp(-dot(q,q)*9.);}f*=.94;u+=dl;}
          ray=ray/18.*uSunS.z;}
        gl_FragColor=vec4(ao,sh,min(-P.z,3000.),ray);}`,
      { ...uni, tS: { value: null }, uNoise: W.uni.uNoise, uSM: { value: new M4() }, uSun: { value: W.sunDir }, uSunS: { value: new THREE.Vector3() }, uTime: W.uni.uTime });
    // luz rebatida: cada ponto recolhe a cor das superficies vizinhas que olham para ele (iluminacao global aproximada, em 1/4 da resolucao)
    const gi = high && quad(`${DEPTH}uniform sampler2D tC;
      void main(){float d=texture2D(tD,vUv).r;vec3 P=vp(vUv),s=vec3(0.);if(d<1.&&P.z>-70.){
        vec2 e=2./uRes;vec3 r=vp(vUv+vec2(e.x,0.))-P,l=P-vp(vUv-vec2(e.x,0.)),t=vp(vUv+vec2(0.,e.y))-P,o=P-vp(vUv-vec2(0.,e.y));
        vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(o.z)?t:o));float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),R=1.5+.02*-P.z,px=clamp(R*uP[1][1]*.5/-P.z,.01,.28);
        for(int i=0;i<12;i++){float f=sqrt((float(i)+j)/12.),g=float(i)*2.39996+j*6.2832;vec2 u=vUv+vec2(cos(g)*uRes.y/uRes.x,sin(g))*px*f;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||texture2D(tD,u).r>=1.)continue;
          vec3 v=vp(u)-P;float q=length(v)+1e-4;s+=min(texture2D(tC,u).rgb,vec3(4.))*max(dot(v,N)/q-.05,0.)*(1.-smoothstep(R*.5,R*1.6,q));}
        s*=(1.-smoothstep(45.,70.,-P.z))/12.;}
        gl_FragColor=vec4(s,min(-P.z,3000.));}`, { ...uni, tC: { value: main.texture } });
    // foco de camera, so no replay, na foto e nas cenas de apresentacao
    const dof = high && quad(`${DEPTH}uniform sampler2D tC;uniform float uF,uA;
      float coc(float z){return clamp(uA*max(abs(z-uF)-2.6,0.)/z,0.,1.);}
      void main(){float z=min(-vp(vUv).z,3000.),c=coc(z);vec3 s=texture2D(tC,vUv).rgb;float n=1.,j=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        for(int i=0;i<30;i++){float r=sqrt((float(i)+.5)/30.),t=float(i)*2.39996+j;vec2 u=vUv+vec2(cos(t)*uRes.y/uRes.x,sin(t))*r*.013;float y=min(-vp(u).z,3000.),k=coc(y);if(y>z)k=min(k,c);float w=smoothstep(r-.12,r+.02,k);s+=min(texture2D(tC,u).rgb,vec3(12.))*w;n+=w;}
        gl_FragColor=vec4(s/n,1.);}`, { ...uni, tC: { value: null }, uF: { value: 5 }, uA: { value: 0 } });
    const mix = high && quad(`${DEPTH}uniform sampler2D tC,tH,tG;uniform vec3 uSunC;uniform vec2 uHR;
      void main(){vec3 c=texture2D(tC,vUv).rgb;if(!(dot(c,vec3(1.))<1e4&&dot(c,vec3(1.))>=0.))c=vec3(.2);c=min(c,40.);float z=min(-vp(vUv).z,3000.),ao=0.,wa=1e-4;vec2 vr=vec2(0.);
        for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec4 h=texture2D(tH,vUv+(vec2(x,y)-1.5)*uHR);float w=1./(.02+abs(h.b-z)/(z*.05+.1));ao+=h.r*w;wa+=w;vr+=h.ga;}
        ao/=wa;vr/=16.;float l=dot(c,vec3(.3,.6,.1));
        c*=mix(vec3(ao),vec3(1.),clamp(l*.35,0.,.6)*vec3(1.,.9,.8));
        if(z<70.){vec3 g=vec3(0.);float wg=1e-4;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec4 h=texture2D(tG,vUv+vec2(x,y)*uHR*2.);float w=1./(.02+abs(h.a-z)/(z*.05+.1));g+=h.rgb*w;wg+=w;}g/=wg;vec3 al=clamp(c/(l+.12),0.,1.6);c+=g*al*.55;}
        gl_FragColor=vec4(c+uSunC*(vr.x+vr.y*.30),1.);}`,
      { ...uni, tC: { value: main.texture }, tH: { value: half.texture }, tG: { value: bounce.texture }, uSunC: { value: new THREE.Color(...L.sunTint).multiplyScalar(L.vol) }, uHR: { value: new V2() } });
    // desfoque: cada pixel volta para onde estava no quadro anterior; carros usam o proprio movimento
    const arr = () => Array.from({ length: MAXC }, () => new M4());
    const blur = high && quad(`${DEPTH}uniform sampler2D tC;uniform mat4 uPV,uInv[${MAXC}],uPM[${MAXC}];uniform int uN;uniform float uK;
      bool box(vec3 p){return abs(p.x)<1.12&&p.y>-.43&&p.y<1.35&&abs(p.z)<2.35;}
      vec3 wpos(vec2 u){return (uVI*vec4(vp(u),1.)).xyz;}
      void main(){vec3 w=wpos(vUv);vec4 q=vec4(w,1.);bool me=false;
        for(int i=0;i<${MAXC};i++){if(i>=uN)break;vec3 l=(uInv[i]*vec4(w,1.)).xyz;if(box(l)){q=uPM[i]*vec4(l,1.);me=i==0;break;}}
        vec4 c=uPV*q;vec2 v=(vUv-(c.xy/c.w*.5+.5))*uK;float m=length(v*vec2(uRes.x/uRes.y,1.));v*=min(1.,.045/max(m,1e-5));
        vec3 s=texture2D(tC,vUv).rgb;float n=1.;
        if(m>.0008&&!me){float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
          for(int i=0;i<10;i++){vec2 u=vUv+v*((float(i)+.5+j)/10.-.5);if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)continue;if(uN>0&&box((uInv[0]*vec4(wpos(u),1.)).xyz))continue;s+=texture2D(tC,u).rgb;n+=1.;}}
        gl_FragColor=vec4(s/n,1.);}`,
      { ...uni, tC: { value: a.texture }, uPV: { value: new M4() }, uInv: { value: arr() }, uPM: { value: arr() }, uN: { value: 0 }, uK: { value: 0 } });
    const grade = quad(`uniform sampler2D tC;uniform float uTime,uV;uniform vec2 uRes;varying vec2 vUv;
      void main(){vec2 q=vUv-.5;vec2 ca=q*dot(q,q)*.0042;vec3 h=texture2D(tC,vUv).rgb;h.r=texture2D(tC,vUv-ca).r;h.b=texture2D(tC,vUv+ca).b;float hs=dot(h,vec3(1.));if(!(hs>=0.))h=vec3(.5);gl_FragColor=vec4(min(h,vec3(50.)),1.);
        #include <tonemapping_fragment>
        vec3 c=gl_FragColor.rgb;float l=dot(c,vec3(.2126,.7152,.0722));
        c=mix(vec3(l),c,${L.sat.toFixed(3)});
        c*=mix(vec3(${L.shadow}),vec3(${L.high}),smoothstep(.0,.55,l));
        c=max(c-.012,0.)*1.05;c=mix(c,c*c*(3.-2.*c),.80);
        c*=1.-dot(q,q)*(.55+.35*uV);
        c+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*91.,vec2(12.9898,78.233)))*43758.5453)-.5)*.012*(.3+sqrt(l));
        gl_FragColor=vec4(max(c,0.),1.);
        #include <colorspace_fragment>
      }`, { tC: { value: main.texture }, uTime: W.uni.uTime, uV: { value: 0 }, uRes: uni.uRes }, { toneMapped: true });

    const pv = new M4(), pm = arr(), v = new THREE.Vector3(), f = new THREE.Vector3(); let reset = true;
    const setSize = (w, h) => {
      const r = renderer.getPixelRatio(), x = Math.floor(w * r), y = Math.floor(h * r); main.setSize(x, y); uni.uRes.value.set(x, y);
      if (high) { half.setSize(x >> 1, y >> 1); bounce.setSize(x >> 2, y >> 2); a.setSize(x, y); b.setSize(x, y); bloom.setSize(x, y); mix.u.uHR.value.set(1 / (x >> 1), 1 / (y >> 1)); } reset = true;
    };
    const render = (scene, dt, cars, speed) => {
      renderer.setRenderTarget(main); renderer.render(scene, cam);
      grade.u.uV.value = Math.min(speed / 50, 1);
      if (high) {
        uni.uPI.value.copy(cam.projectionMatrixInverse); uni.uVI.value.copy(cam.matrixWorld); uni.uP.value.copy(cam.projectionMatrix);
        amb.u.tS.value = W.sun.shadow.map.texture; amb.u.uSM.value.copy(W.sun.shadow.matrix);
        cam.getWorldDirection(f); const k = f.dot(W.sunDir); v.copy(cam.position).addScaledVector(W.sunDir, 1000).project(cam); amb.u.uSunS.value.set(v.x * .5 + .5, v.y * .5 + .5, THREE.MathUtils.smoothstep(k, .25, .7));
        to(half, amb); to(bounce, gi); to(a, mix);
        blur.u.uN.value = Math.min(cars.length, MAXC); cars.slice(0, MAXC).forEach((c, i) => { blur.u.uInv.value[i].copy(c.matrixWorld).invert(); blur.u.uPM.value[i].copy(reset ? c.matrixWorld : pm[i]); });
        pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (reset) blur.u.uPV.value.copy(pv);
        blur.u.uK.value = dt > 0 ? .40 * Math.min(1 / 60 / dt, 1.6) : 0; to(b, blur);
        blur.u.uPV.value.copy(pv); cars.slice(0, MAXC).forEach((c, i) => pm[i].copy(c.matrixWorld));
        renderer.autoClear = false; let out = b; if (dofA > .01) { dof.u.tC.value = b.texture; dof.u.uF.value = dofF; dof.u.uA.value = dofA; to(a, dof); out = a; } bloom.render(renderer, null, out, dt, false); renderer.autoClear = true; grade.u.tC.value = out.texture;
      }
      reset = false; to(null, grade);
    };
    return { main, render, setSize, focus: (f, k) => { dofF = f; dofA = k; }, reset: () => { reset = true; } };
  };
})();
