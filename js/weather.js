// Chuva e neve caindo em volta da camera, e relampagos.
(() => {
  RALI.makeWeather = (THREE, scene, W, high) => {
    const L = RALI.LIGHT; if (!L.rain && !L.snowfall && !(RALI.STAGE.snow && L.id !== 'dia')) return { update: () => { }, flash: 0, on: false };
    const rain = !!L.rain, n = Math.round((rain ? 9000 : L.snowfall ? 9000 : 1800) * (high ? 1 : .45)), g = new THREE.InstancedBufferGeometry(), o = new Float32Array(n * 4); for (let i = 0; i < o.length; i++) o[i] = Math.random();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
    const u = { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uV: { value: new THREE.Vector3() }, uOff: { value: new THREE.Vector3() }, uCol: { value: rain ? new THREE.Color(.55, .62, .70) : new THREE.Color(.95, .97, 1).multiplyScalar(L.night ? .25 : 1) }, uA: { value: rain ? .30 : .85 } };
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
      vertexShader: `attribute vec4 aO;uniform vec3 uC,uV,uOff;uniform float uT;varying vec2 vU;varying float vA;
        void main(){const vec3 B=vec3(${rain ? '22.,14.,22.' : '20.,13.,20.'});
          vec3 p=aO.xyz*B*2.${rain ? '' : '+vec3(sin(uT*1.3+aO.w*40.),0.,cos(uT*1.1+aO.w*60.))*.6'}+uOff*(.8+.4*aO.w);
          p=mod(p-uC+B,B*2.)-B;vec3 w=uC+p;float d=length(p);
          vec3 mv=${rain ? 'uV*(.8+.4*aO.w)' : 'vec3(0.)'};
          vec3 dir=${rain ? 'normalize(mv)' : 'vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])'},side=${rain ? 'normalize(cross(dir,p+vec3(.001)))' : 'vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])'};
          float len=${rain ? 'length(mv)*.026' : '.045+.05*aO.w'},wd=${rain ? '.0035+.0009*d' : '.022+.025*aO.w'};
          w+=dir*len*(position.y-.5)+side*position.x*wd;vU=vec2(position.x,position.y*2.-1.);
          vA=smoothstep(.7,2.4,d)*(1.-smoothstep(12.,21.,d));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `varying vec2 vU;varying float vA;uniform vec3 uCol;uniform float uA;void main(){float a=${rain ? '(1.-vU.x*vU.x)*(1.-vU.y*vU.y)' : 'smoothstep(1.,.2,length(vU))'}*vA*uA;if(a<.004)discard;gl_FragColor=vec4(uCol,a);}`
    });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; scene.add(mesh);
    const pv = new THREE.Vector3(), cv = new THREE.Vector3(); let first = true, next = 6 + Math.random() * 14, fl = 0; const fall = new THREE.Vector3(...(rain ? [1.6, -15, 1.1] : L.snowfall ? [3.4, -2.6, 2.2] : [.5, -.9, .3]));
    const hemi = scene.children.find(x => x.isHemisphereLight), H0 = hemi.intensity, api = { on: true, flash: 0, mesh };
    api.update = (t, dt, cam, thunder) => {
      if (first) pv.copy(cam.position); cv.copy(cam.position).sub(pv); if (dt > 0 && cv.length() < 6) cv.multiplyScalar(1 / dt); else cv.set(0, 0, 0); pv.copy(cam.position); first = false;
      u.uT.value = t; u.uC.value.copy(cam.position); u.uOff.value.addScaledVector(fall, dt); u.uV.value.lerp(cv.multiplyScalar(-.75).add(fall), .35);
      if (rain && dt > 0) { next -= dt; if (next < 0) { next = 12 + Math.random() * 22; fl = 1; setTimeout(thunder, 700 + Math.random() * 1500); } fl = Math.max(0, fl - dt * 2.4); const k = fl > 0 ? fl * (.5 + .5 * Math.sin(fl * 30)) : 0; hemi.intensity = H0 * (1 + k * 2.2); }
    };
    return api;
  };
})();
