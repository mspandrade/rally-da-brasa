// Publico: roupas sorteadas, corpo animado na GPU e reacao aos carros que passam.
(() => {
  const { clamp, smooth, rng, angDiff } = RALI.U;
  // o modelo (tools/build_assets.py, "person") marca cada ponto com uv = (zona, membro)
  // zonas: 0 pele 1 camisa 2 braco 3 perna 4 quadril 5 sapato 6 cabelo 7 cabelo longo 8 bone 9 oculos 10 celular 11 bandeira 12 haste 13 chapeu 14 rabo de cavalo 15 capuz
  const bit = z => 2 ** (z - 6), HAIR = bit(6), LONG = bit(7), CAP = bit(8), GLASS = bit(9), PHONE = bit(10), FLAG = bit(11) + bit(12), STRAW = bit(13), TAIL = bit(14), HOOD = bit(15);
  // acoes: 0 bracos para cima, pulando  1 palmas  2 aceno  3 filmando  4 soco no ar  5 bandeira

  const VERT = `
    uniform float uTime;attribute vec4 iA,iB,iC,iD;
    varying vec3 vR,vRN;varying vec4 vZ;flat varying vec4 vS;flat varying vec3 cSkin,cA,cB,cP,cH;
    vec3 unp(float c){return vec3(floor(c/65536.),floor(mod(c,65536.)/256.),mod(c,256.))/255.;}
    vec3 rx(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,v.y*c+v.z*s,v.z*c-v.y*s);}
    vec3 ry(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x*c+v.z*s,v.y,v.z*c-v.x*s);}
    vec3 rz(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x*c-v.y*s,v.x*s+v.y*c,v.z);}
    // a = (erguer para a frente, abrir para o lado, girar para dentro, dobrar o cotovelo)
    void arm(inout vec3 P,inout vec3 N,float s,vec4 a){
      vec3 o=vec3(s*.200,1.425,0.),q=P-o,e=vec3(0.,-.29,0.);float b=a.w*(1.-smoothstep(-.345,-.235,q.y));
      q=rx(q-e,b)+e;N=rx(N,b);q=ry(q,-s*a.z);N=ry(N,-s*a.z);q=rz(q,s*a.y);N=rz(N,s*a.y);q=rx(q,a.x);N=rx(N,a.x);
      float up=smoothstep(1.1,2.6,a.x+a.y*.5);P=q+o+vec3(-s*.022,.040,0.)*up;}
    void person(inout vec3 P,inout vec3 N){
      float z=floor(uv.x+.5),m=floor(uv.y+.5),ph=iC.z*6.2832,t=uTime*(.92+.16*iC.z)+ph*3.,ex=iD.y,act=iC.y;
      float kind=floor(iC.w/10.),fat=mod(iC.w,10.),fem=kind==1.?1.:0.,kid=kind==2.?1.:0.;
      vZ=vec4(z,m,ex,act);vS=vec4(iB.y,iB.z,iB.w,iC.z);cSkin=unp(iA.x);cA=unp(iA.y);cB=unp(iA.z);cP=unp(iA.w);cH=unp(iB.x);
      cSkin*=cSkin;cA*=cA;cB*=cB;cP*=cP;cH*=cH;cSkin=mix(vec3(dot(cSkin,vec3(.3,.6,.1))),cSkin,.80);vR=P;vRN=N;
      if(z>5.5&&mod(floor(iC.x/exp2(z-6.)),2.)<.5){P=vec3(0.,1.,0.);return;}
      // corpo: mangas e barras folgadas, cintura, busto, barriga
      if(z==2.)P+=N*(P.y>iB.z?.004+.010*(1.-smoothstep(.0,.16,P.y-iB.z))*step(1.,iB.z):-.004);
      if(z==3.)P+=N*(P.y>iB.w?.012*step(.2,iB.w)*(1.-smoothstep(.0,.2,P.y-iB.w)):-.009);
      if(m==0.&&P.y<1.46){
        float w=exp(-pow((P.y-1.08)/.13,2.)),h=exp(-pow((P.y-.90)/.11,2.));
        P.x*=1.+fem*(.05*h-.13*w-.07*smoothstep(1.25,1.4,P.y));P.x*=1.+(fat-1.)*(.35*w+.22*h+.08);
        P.z*=1.+(fat-1.)*(.45*w+.2*h);P.z+=max(P.z,0.)*(fat-1.)*.9*w;
        P.z+=fem*step(0.,P.z)*.030*exp(-pow((P.y-1.275)/.055,2.))*(exp(-pow((abs(P.x)-.075)/.055,2.)));
      }
      if(m==1.||m==2.){P.x-=(m==1.?1.:-1.)*fem*.014;if(z<3.){float c=(m==1.?1.:-1.)*(.200-fem*.014);P.xz=vec2(c,0.)+(P.xz-vec2(c,0.))*(1.-fem*.13-kid*.05+(fat-1.)*.3);}}
      if(m==5.)P.y-=.016*smoothstep(1.46,1.52,P.y);if(m==5.&&P.y>1.50)P=vec3(0.,1.50,0.)+(P-vec3(0.,1.50,0.))*(1.-fem*.03+kid*.30);

      // poses: parado (tres jeitos) e a acao, misturadas pela empolgacao
      float id=floor(iC.z*9.99),k3=mod(id,3.),br=sin(t*1.5)*.02;
      vec4 L=k3==0.?vec4(.06,.10,.25,.22):k3==1.?vec4(.42,.10,.95,1.62):vec4(-.42,.72,.62,1.72),R=k3==0.?vec4(.10,.09,.25,.30):k3==1.?vec4(.36,.12,.98,1.50):vec4(.05,.10,.25,.25);
      float hop=0.,cr=0.,lean=0.,air=0.,b1=sin(t*6.5),b2=sin(t*3.1);
      vec4 L1=L,R1=R;
      if(act==0.){float u=fract(t*1.55);air=u>.32?4.*(u-.32)*(1.-u)/.4624:0.;cr=u<.32?sin(u*9.8175)*.42:.10*air;hop=air*(.10+.16*iC.z);
        L1=vec4(2.62+.18*b1,.30+.10*b2,.25,.50-.25*air);R1=vec4(2.62-.12*b1,.32-.10*b2,.25,.55-.25*air);lean=-.05;}
      else if(act==1.){float c=.5+.5*sin(t*13.);c=c*c;L1=vec4(.86,.04,.34+.30*(1.-c)*-1.+.22,1.28);R1=vec4(.80,.04,.34-.30*(1.-c)+.22,1.34);cr=.05+.05*b2;}
      else if(act==2.){R1=vec4(2.55,.38+.30*b1,.1,.42+.12*b1);cr=.04;lean=.03;}
      else if(act==3.){L1=vec4(1.22+br,.02,.52,1.12);R1=vec4(1.24+br,.02,.36,1.06);}
      else if(act==4.){float p=pow(.5+.5*b1,2.);R1=vec4(1.55+1.05*p,.22,.2,1.75-1.35*p);L1=vec4(.45,.18,.5,1.5);cr=.16*(1.-p);hop=.03*p;lean=.06*(1.-p);}
      else{R1=vec4(1.25+.22*sin(t*3.4+1.),.30+.55*sin(t*3.4),.0,.75);L1=vec4(.12,.12,.2,.35);cr=.06+.05*b2;}
      if(act==3.){L=mix(L,L1,.0);}
      if(act==5.){R=vec4(.45,.28+.10*sin(t*1.1),0.,1.15);}
      float e=smoothstep(0.,1.,ex);L=mix(L,L1,e);R=mix(R,R1,e);hop*=e;cr=.03+cr*e;air*=e;lean=lean*e+.02*sin(t*.9);

      if(z==11.){float d=clamp((-.198-P.x)/.85,0.,1.),q=P.x*8.5+t*7.;P.y+=sin(q)*.085*d;P.z-=.10*d*d;N=normalize(vec3(-cos(q)*.6*d*sign(N.y),N.y,0.));}
      if(m==1.)arm(P,N,1.,L+vec4(br,0.,0.,0.));
      if(m==2.)arm(P,N,-1.,R+vec4(br,0.,0.,0.));
      if(m==5.){float w=smoothstep(1.47,1.56,P.y),a=iD.x*.62*w;if(z==7.||z==14.)a*=smoothstep(1.36,1.6,P.y)*.6+.4;vec3 n=vec3(0.,1.50,.0);
        float nod=.05*sin(t*2.3)*e*w-(act==0.?.10*e*w:0.);P=ry(rx(P-n,-nod),a)+n;N=ry(rx(N,-nod),a);}
      float leg=(m==3.||m==4.)?1.:0.,drop=.815*(1.-cos(cr));
      if(leg>.5){
        float s=m==3.?1.:-1.;vec3 A=vec3(s*.1,.085,0.),K=vec3(s*.095,.48,0.),H=vec3(s*.09,.90,0.);
        float wa=1.-smoothstep(.07,.13,P.y),wk=1.-smoothstep(.41,.55,P.y),wh=1.-smoothstep(.80,.92,P.y),af=(cr-.55*air)*wa;
        P=rx(P-A,af)+A;P=rx(P-K,-2.*cr*wk)+K;P=rx(P-H,cr*wh)+H;N=rx(N,af-2.*cr*wk+cr*wh);
        P.x+=s*(.02+.05*fract(iC.z*7.))*(1.-smoothstep(0.,.95,vR.y));P.z+=s*(fract(iC.z*13.)-.5)*.16*(1.-smoothstep(0.,.9,vR.y));
      }else{
        float w=m==0.?smoothstep(.94,1.36,P.y):1.;vec3 h=vec3(0.,.95,0.);float a=iD.x*.38*w;
        P=ry(rx(P-h,-lean*w),a)+h;N=ry(rx(N,-lean*w),a);
        if(m==0.&&P.y>1.1)P.xz*=1.+br*.4;
      }
      P.y+=hop-drop;P.x+=(sin(t*.8)*.022+sin(t*3.1)*.02*e)*smoothstep(0.,.95,vR.y);
    }`;

  const FRAG = `
    uniform sampler2D uNoise;varying vec3 vR,vRN;varying vec4 vZ;flat varying vec4 vS;flat varying vec3 cSkin,cA,cB,cP,cH;float gRo=.86,gCl=0.;
    float el(vec2 p,vec2 r){return length(p/r);}
    float aa(float e,float v){float w=fwidth(v)+1e-5;return clamp((v-e)/w+.5,0.,1.);}
    vec3 person(){
      vec3 p=vR;float z=floor(vZ.x+.5),m=floor(vZ.y+.5),pat=floor(vS.x+.5),h=vS.w;vec3 skin=cSkin,c=skin;
      float n=texture2D(uNoise,p.xy*1.7+p.z+h*7.).g;gRo=.86;gCl=1.;
      if(z==1.||z==2.||z==15.){
        c=cA;bool body=z==1.;float ax=abs(p.x),fr=step(0.,p.z);
        if(pat==1.)c=mix(cA,cB,step(.5,fract(p.y*(body?9.:9.)+.1)));
        else if(pat==2.){vec2 q=vec2(body?p.x:p.z,p.y)*13.;vec2 f=step(.5,fract(q));c=mix(cA,cB,(f.x+f.y)*.42);c*=1.-.35*step(.90,fract(q.x*.5+.2))-.35*step(.90,fract(q.y*.5+.2));}
        else if(pat==3.){ // camisa de time: gola, punho e numero
          if(!body)c=mix(cA,cB,1.-aa(vS.y+.028,p.y));else{c=mix(cA,cB,aa(1.468,p.y));if(fr>.5){float d=el(p.xy-vec2(.075,1.33),vec2(.022,.026));c=mix(cB,c,aa(1.,d));}
            else{vec2 q=(p.xy-vec2(0.,1.22))/vec2(-.075,.115);float b=max(abs(q.x),abs(q.y));float s=h<.5?step(abs(q.x-.1),.22)*step(abs(q.y),1.):step(b,1.)*(1.-step(max(abs(q.x),abs(abs(q.y)-.46)/.5),.5));c=mix(c,cB,s);}}}
        else if(pat==4.&&body){vec2 q=p.xy-vec2(0.,1.285);float r=length(q),e=h<.5?aa(.058,r)+(1.-aa(.046,r))*aa(.030,r)+(1.-aa(.018,abs(q.x+q.y*.6)))*(1.-aa(.030,r))*0.:1.-(1.-aa(.075,abs(q.x)))*(1.-aa(.009,abs(abs(q.y)-.019)));c=mix(cB,c,mix(1.,clamp(e,0.,1.),fr));}
        else if(pat==5.&&body&&fr>.5){float o=.020+.055*smoothstep(1.0,1.47,p.y);float k=aa(o,ax);c=mix(cB,cA*(1.-.45*step(ax,o+.012)),k);c=mix(c,cA*.55,k*(1.-aa(.010,abs(p.y-1.03+(ax-.10)*.35)))*step(.07,ax)*step(ax,.145));}
        else if(pat==6.){c=vec3(.95,.24,.02);float y=body?p.y:9.;float r=step(abs(y-1.08),.024)+step(abs(ax-.105),.022)*step(1.08,y)*step(y,2.);if(!body)c=cA;c=mix(c,vec3(.80,.82,.80),min(r,1.));if(body&&fr>.5)c*=1.-.6*step(ax,.004);if(r>.5)gRo=.35;}
        if(z==2.){float k=aa(vS.y,p.y);float sm=abs(p.y-vS.y-.012);c*=1.-.25*step(sm,.003);c=mix(skin,c,k);if(k<.5){gCl=0.;gRo=.55;}}
        if(body){c*=1.-.25*step(abs(p.y-.872),.003);c*=mix(.62,1.,smoothstep(.855,.90,p.y));if(pat!=5.)c*=1.-.30*step(1.474,p.y);
          c*=1.-.34*smoothstep(.150,.185,ax)*(1.-smoothstep(1.33,1.40,p.y));}
        if(gCl>.5)c*=.90+.22*n;
      }else if(z==3.||z==4.){
        c=cP;float w=texture2D(uNoise,p.xy*vec2(9.,2.)+p.z*3.).r;c*=.78+.45*w;float thigh=smoothstep(.35,.6,p.y)*(1.-smoothstep(.72,.95,p.y));c*=1.+.35*thigh*smoothstep(.02,.09,p.z);
        c*=1.-.30*step(abs(abs(p.z)-.0),.0025)*step(.08,abs(p.x));c*=mix(.78,1.,smoothstep(.02,.075,abs(p.x)+step(p.y,.45)));
        if(z==3.){float k=aa(vS.z,p.y);if(k<.5||vS.z>.2){vec3 s=mix(skin*(.92+.1*n),h<.6?vec3(.72,.71,.68):vec3(.05),(1.-aa(.17+.1*step(.8,h),p.y)));c=mix(s,c*(1.-.3*step(abs(p.y-vS.z-.014),.003)),k);if(k<.5){gCl=0.;gRo=.6;}}}
      }else if(z==5.){
        vec3 s=h<.3?vec3(.62,.61,.57):h<.65?vec3(.035,.035,.04):h<.85?vec3(.17,.085,.04):vec3(.35,.05,.04);float sole=1.-aa(.022,p.y);
        c=mix(s*(1.-.4*step(.5,fract(p.z*38.))*step(abs(p.x)-.106,.016)*step(-.016,abs(p.x)-.106)*step(.045,p.y)*step(.0,p.z)),h<.85?vec3(.55,.54,.50):vec3(.03),sole);c=mix(c,vec3(.12,.07,.035),.45*(1.-smoothstep(.0,.055,p.y))*n*1.6);gRo=.7;
      }else if(z==6.||z==7.||z==14.){
        float s=texture2D(uNoise,vec2(atan(p.x,p.z)*2.6,p.y*(z==6.?1.6:.5))).g;c=cH*(.55+.95*s);gRo=.52;gCl=0.;
      }else if(z==8.){float v=step(p.y,1.702)*step(.095,p.z);c=mix(cB,cB*.6,v);float a=atan(p.x,p.z);c*=1.-.25*step(.93,abs(cos(a*3.)))*step(1.71,p.y)*step(abs(fract(a*.9549+.5)-.5),.02);if(p.z>.05&&p.y>1.70)c=mix(c,cA,step(el(p.xy-vec2(0.,1.738),vec2(.024,.017)),1.));
      }else if(z==9.){c=vec3(.012);gRo=.10;gCl=0.;}
      else if(z==10.){c=p.x>-.194?vec3(.02):vec3(.05,.06,.08);gRo=.2;gCl=0.;}
      else if(z==11.){vec2 q=vec2((-.198-p.x)/.85,(1.16-p.z)/.56);if(h<.34){vec2 g=step(.5,fract(q*vec2(3.,2.)));c=abs(g.x-g.y)>.5?vec3(.70,.69,.65):vec3(.02);}else if(h<.67)c=q.y<.333?vec3(.02,.28,.07):q.y<.667?vec3(.80,.58,.02):vec3(.02,.09,.40);else c=abs(q.y-.5)<.17?cB:cA;gRo=.8;}
      else if(z==12.){c=vec3(.45,.44,.42);gRo=.5;gCl=0.;}
      else if(z==13.){float r=length(p.xz);c=vec3(.52,.36,.15)*(.7+.5*step(.5,fract(r*70.+p.y*70.))*.6+.25*n);if(p.y>1.70&&p.y<1.728&&r<.112)c=vec3(.06,.025,.015);}
      else{
        gCl=0.;gRo=.52;c*=.90+.18*n;
        if(m==5.){
          float ax=abs(p.x),fr=smoothstep(.02,.05,p.z),y=p.y;c=mix(c,c*vec3(1.04,.84,.80),.5*fr*exp(-pow((ax-.042)/.022,2.)-pow((y-1.622)/.022,2.)));
          c*=1.-.30*fr*exp(-pow((ax-.032)/.020,2.)-pow((y-1.664)/.013,2.));c*=1.-.45*(1.-smoothstep(1.522,1.540,y))*smoothstep(-.02,.05,p.z);c*=1.-.5*step(ax,.011)*step(.003,ax)*fr*(1.-aa(.0035,abs(y-1.6135)))*step(.09,p.z);
          // olhos
          vec2 q=vec2(ax-.0325,y-1.6595);float o=1.-aa(1.,el(q,vec2(.0140,.0062)));vec3 e=vec3(.66,.64,.60);float ir=length(vec2(q.x,q.y));e=mix(h<.8?vec3(.05,.025,.012):vec3(.07,.14,.16),e,aa(.0056,ir));e*=aa(.0025,ir);c=mix(c,e,o*fr);
          c=mix(c,c*.18,fr*(1.-aa(.0014,abs(q.y-.0062+q.x*q.x*30.)))*step(abs(q.x),.0145));
          c=mix(c,cH*.6,.85*fr*(1.-aa(.0032,abs(y-1.6815-.004*sin(ax*48.))))*step(.014,ax)*step(ax,.052));
          // boca: abre quando grita
          float f=vS.x-pat>.2?0.:1.,sh=(vZ.w<.5||vZ.w>3.5?1.:.35)*vZ.z*(.6+.4*sin(h*50.)),op=.0015+.0115*max(sh,0.);vec2 l=vec2(p.x,y-1.587+op*.35);l.y-=p.x*p.x*7.;
          c=mix(mix(c,c*vec3(.88,.60,.58),.65),c,aa(1.,el(l,vec2(.0245,.0060+op)))+(1.-fr)*2.>1.?1.:aa(1.,el(l,vec2(.0245,.0060+op))));
          float mo=(1.-aa(1.,el(l,vec2(.0200,op))))*fr;c=mix(c,l.y>op*.25&&op>.004?vec3(.62,.60,.54):vec3(.045,.010,.008),mo);
          // barba
          if(f<.5){float b=(1.-smoothstep(1.600,1.622,y-.25*max(ax-.045,0.)))*smoothstep(1.528,1.540,y)*smoothstep(-.01,.02,p.z);b*=aa(1.,el(l,vec2(.026,.010+op)));b=max(b,fr*(1.-aa(.0045,abs(y-1.6035)))*step(ax,.027));c=mix(c,cH*(.5+.6*n),b*(.55+.3*step(cH.r,.12)));gRo=.6;}
        }else c*=1.-.12*n;
      }
      return c;}`;

  RALI.crowd = (THREE, scene, W, M, fans, quality) => {
    if (!fans.length) return { update() { } };
    const R = rng(77), pick = a => a[R() * a.length | 0], hex = c => parseInt(c.slice(1), 16);
    const geo = n => { let g; M[n].traverse(o => { if (o.isMesh) g = o.geometry; }); return g; };
    // quem estava em cima do outro ganha espaco
    for (let k = 0; k < 6; k++) for (let i = 0; i < fans.length; i++) for (let j = 0; j < i; j++) {
      const a = fans[i], b = fans[j], dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz); if (d > .85 || d < 1e-4) continue;
      const m = (.85 - d) / 2 / d; for (const [f, s] of [[a, 1], [b, -1]]) { const x = f.x + dx * m * s, z = f.z + dz * m * s; if (W.roadDist(x, z) > 9.3) { f.x = x; f.z = z; } }
    }
    const SKIN = ['#e3b89a', '#d9a783', '#c98f68', '#b87a52', '#9a6240', '#7a4a30', '#5a3524', '#e8c3a8'], HAIRC = ['#1d1512', '#2a1c15', '#3f2a1c', '#5a3d26', '#8a6238', '#b8925a', '#17130f', '#8d8a86'];
    const TOP = ['#e8e4da', '#2b2f36', '#6d7780', '#8d2f2a', '#2f4f7a', '#3f5f47', '#c9b48a', '#a85a35', '#d8d6d0', '#53607a', '#7a4a5e', '#1f2226', '#c98a2e', '#5f7f94'], TEAM = [['#e8c21e', '#1c7a3e'], ['#c4201c', '#f0ece2'], ['#1f4fae', '#f0c81e'], ['#1c6a42', '#f0ece2'], ['#f0ece2', '#1a1a1c'], ['#e8641a', '#17324f']];
    const PANTS = ['#46536a', '#2e384a', '#5d6b80', '#22252b', '#7d6f58', '#8f8468', '#4a4f45', '#33302e'];
    const N = fans.length, A = new Float32Array(N * 4), B = new Float32Array(N * 4), C = new Float32Array(N * 4), st = [];
    fans.forEach((f, i) => {
      const u = R(), kind = u < .13 ? 2 : u < .53 ? 1 : 0, team = R() < .30, marshal = kind !== 2 && R() < .045, age = R(), t = pick(TEAM);
      let c1 = pick(TOP), c2 = pick(TOP), pat = pick([0, 0, 1, 2, 4, 4, 5, 5]), sleeve = R() < .62 ? 1.215 + R() * .03 : .885, leg = R() < .30 ? .50 + R() * .08 : 0;
      if (pat === 5) sleeve = .885; if (kind === 1 && sleeve > 1 && R() < .3) sleeve = 1.40;
      if (team) { [c1, c2] = t; pat = 3; sleeve = 1.21; } if (marshal) { c1 = '#23272e'; pat = 6; sleeve = .885; leg = 0; }
      let mask = 0, act = pick([0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 5]); if (marshal) act = 2; if (kind === 2) act = pick([0, 0, 1, 2]);
      const hat = R(); if (hat < .26 || marshal) mask += CAP; else if (hat < .34) mask += STRAW;
      if (kind === 1) mask += HAIR + (mask & STRAW || R() < .62 ? LONG : TAIL); else if (kind === 2 ? R() < .5 : 0) mask += HAIR + TAIL; else if (R() < .93) mask += HAIR;
      if (R() < .22 && kind !== 2) mask += GLASS; if (act === 3) mask += PHONE; if (act === 5) mask += FLAG; if (pat === 5 && R() < .5 || pat === 0 && sleeve < 1 && R() < .5) mask += HOOD;
      let hair = hex(pick(HAIRC)); const sk = R(), skin = hex(SKIN[sk * 8 | 0]); if (sk > .30 && sk < .875) hair = hex(pick(['#17130f', '#1d1512', '#2a1c15'])); if (age > .86) hair = hex('#a3a09b');
      const beard = kind === 0 && R() < .42 ? .3 : 0, ph = R(), fat = 1 + (kind === 2 ? 0 : (R() ** 2.2) * .62 - .08);
      A.set([skin, hex(c1), hex(c2), hex(pick(PANTS))], i * 4); B.set([hair, pat + beard, sleeve, leg], i * 4); C.set([mask, act, ph, kind * 10 + fat], i * 4);
      f.s = kind === 2 ? .62 + R() * .16 : (kind === 1 ? .90 : .97) + R() * .10; f.y = W.height(f.x, f.z);
      st.push({ ox: 0, oz: 0, y: f.y, yaw: 0, ex: 0, ph, near: 22 + R() * 38, keen: R() });
    });

    const mat = new THREE.MeshStandardMaterial({ roughness: .86, envMapIntensity: .7 }), dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    mat.customProgramCacheKey = () => 'publico'; dep.customProgramCacheKey = () => 'publico-sombra';
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, W.uni);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <beginnormal_vertex>', 'vec3 pP=position,objectNormal=normal;person(pP,objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed=pP;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG).replace('#include <color_fragment>', 'diffuseColor.rgb=person();')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRo;')
        // dobras do tecido
        .replace('#include <normal_fragment_maps>', `if(gCl>.5&&vViewPosition.z<45.){
          vec2 q=vec2(vR.x+vR.z*.8,vR.y);float zz=floor(vZ.x+.5),bend=zz==2.?exp(-pow((vR.y-1.14)/.09,2.)):zz==3.?exp(-pow((vR.y-.48)/.10,2.))+exp(-pow((vR.y-.12)/.08,2.)):exp(-pow((vR.y-.96)/.12,2.))+.35;
          float f=(textureLod(uNoise,vec2(q.x*.30+q.y*.22,q.y*.55-q.x*.35)+vS.w*5.,3.).r*.055+textureLod(uNoise,vec2(q.x*.9-q.y*.5,q.y*1.1+q.x*.6)+vS.w*3.,3.).r*.020)*(.30+bend*.8);
          vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 nn=abs(dt)*normal-sign(dt)*(dFdx(f)*r1+dFdy(f)*r2);float nl=length(nn);if(nl>1e-12&&nl<1e12)normal=nn/nl;}`);
    };
    dep.onBeforeCompile = s => { Object.assign(s.uniforms, W.uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', 'vec3 transformed=position,nD=vec3(0.,1.,0.);person(transformed,nD);'); };

    // duas malhas (perto e longe), preenchidas a cada quadro com quem esta por perto
    const mk = (name, max) => {
      const g = new THREE.InstancedBufferGeometry().copy(geo(name)), at = {}; for (const k of ['iA', 'iB', 'iC', 'iD']) { at[k] = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); at[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at[k]); }
      g.instanceCount = Infinity; const im = new THREE.InstancedMesh(g, mat, max); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.customDepthMaterial = dep; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.count = 0; scene.add(im); return { im, at, max, n: 0 };
    };
    const HI = mk('fan_hi', quality ? 28 : 10), LO = mk('fan_lo', N), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), order = [];
    const push = (b, i) => {
      const f = fans[i], o = st[i], k = b.n++; m4.compose(p3.set(f.x + o.ox, o.y, f.z + o.oz), q4.setFromAxisAngle(UP, f.ry), s3.setScalar(f.s)); m4.toArray(b.im.instanceMatrix.array, k * 16);
      for (let j = 0; j < 4; j++) { b.at.iA.array[k * 4 + j] = A[i * 4 + j]; b.at.iB.array[k * 4 + j] = B[i * 4 + j]; b.at.iC.array[k * 4 + j] = C[i * 4 + j]; } b.at.iD.array[k * 4] = o.yaw; b.at.iD.array[k * 4 + 1] = o.ex;
    };
    let last = null; const FAR = quality ? 420 : 260, NEAR = quality ? 30 : 16;
    const update = (t, cam, cars = []) => {
      const dt = last === null ? 1 : clamp(t - last, 0, .1); last = t; order.length = 0;
      for (let i = 0; i < N; i++) {
        const f = fans[i], o = st[i], d = Math.hypot(f.x - cam.x, f.z - cam.z); if (d > FAR) continue; if (d < NEAR) order.push([d, i]);
        let bd = 1e9, bc = null; for (const c of cars) { const e = Math.hypot(c.pos.x - f.x, c.pos.z - f.z); if (e < bd) { bd = e; bc = c; } }
        const go = bc ? smooth(2, 9, bc.speed) : 0, wave = .5 + .5 * Math.sin(t * (.25 + o.keen * .2) + o.ph * 40), want = bc ? (1 - smooth(o.near, o.near + 22, bd)) * Math.max(go, smooth(.35, .75, wave) * .9) : 0, yw = bc && bd < 130 ? angDiff(Math.atan2(bc.pos.x - f.x, bc.pos.z - f.z), f.ry) : 0;
        o.ex += (want - o.ex) * (1 - Math.exp(-dt * (want > o.ex ? 4 : 1.1))); o.yaw += (clamp(Math.abs(yw) > 2.3 ? 0 : yw, -1.35, 1.35) - o.yaw) * (1 - Math.exp(-dt * 6));
        // sai da frente se um carro vier para cima
        let push = 0; for (const c of cars) {
          if (c.speed < 1.5) continue; const x = f.x + o.ox, z = f.z + o.oz, vx = c.vel.x * .8, vz = c.vel.z * .8, l = vx * vx + vz * vz, rx = x - c.pos.x, rz = z - c.pos.z; if (rx * rx + rz * rz > 2500) continue;
          const u = clamp((rx * vx + rz * vz) / l, 0, 1); let ax = rx - vx * u, az = rz - vz * u, e = Math.hypot(ax, az); if (e > 2.8) continue; push = Math.min(2.8 - e, 7 * dt); if (e < .05) { ax = -vz; az = vx; e = Math.sqrt(l); } o.ox += ax / e * push; o.oz += az / e * push;
        }
        if (!push && bd > 12) { const k = Math.exp(-dt * .7); o.ox *= k; o.oz *= k; } if (o.ox || o.oz) o.y = W.height(f.x + o.ox, f.z + o.oz);
      }
      order.sort((a, b) => a[0] - b[0]); HI.n = LO.n = 0; const near = new Set(); for (const [, i] of order) if (HI.n < HI.max) { push(HI, i); near.add(i); }
      for (let i = 0; i < N; i++) if (!near.has(i) && Math.hypot(fans[i].x - cam.x, fans[i].z - cam.z) < FAR) push(LO, i);
      for (const b of [HI, LO]) { b.im.count = b.n; b.im.visible = b.n > 0; if (b.n) { b.im.instanceMatrix.needsUpdate = true; for (const k in b.at) b.at[k].needsUpdate = true; } }
    };
    return { update, fans, st, HI, LO, C };
  };
})();
