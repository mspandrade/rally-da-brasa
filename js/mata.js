// Arvores em tres distancias, escolhidas arvore por arvore: perto o modelo cheio, no meio o simples e, ao longe,
// um cartao com a imagem da propria arvore, fotografada de oito lados ao carregar (cor e relevo, para a luz continuar certa).
(() => {
  const VIEWS = 8, PX = 256;
  RALI.makeTrees = (THREE, scene, W, o) => { // o: { renderer, uCam, leafMat, snow, high }
    const { renderer, uCam, leafMat, high } = o, R1 = high ? 46 : 26, RS = high ? 105 : 60, R2 = high ? 180 : 110, uL = { value: new THREE.Vector3(1e6, 0, 0) }, uR = { value: R2 }, kinds = {}, m4 = new THREE.Matrix4();
    // ---------------- foto da arvore
    const photo = geo => {
      geo.computeBoundingBox(); const b = geo.boundingBox, w = Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) * 1.04, y0 = Math.max(b.min.y, -.6), y1 = b.max.y * 1.02, cam = new THREE.OrthographicCamera(-w, w, y1, y0, .1, 200), sc = new THREE.Scene(), out = {};
      for (const pass of ['cor', 'relevo']) {
        const rt = new THREE.WebGLRenderTarget(PX * VIEWS, PX, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), mt = leafMat(0), was = mt.onBeforeCompile; rt.texture.anisotropy = 4;
        mt.customProgramCacheKey = () => 'foto' + pass; mt.onBeforeCompile = s => { was(s); s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', pass === 'cor' ? 'gl_FragColor=vec4(diffuseColor.rgb,1.);' : 'gl_FragColor=vec4(normal*.5+.5,1.);'); };
        const im = new THREE.InstancedMesh(geo, mt, 1); im.setMatrixAt(0, m4.identity()); im.setColorAt(0, new THREE.Color(1, 1, 1)); im.frustumCulled = false; sc.clear(); sc.add(im);
        const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), rt0 = renderer.getRenderTarget(), ac = renderer.autoClear, sh = renderer.shadowMap.autoUpdate; renderer.setClearColor(0, 0); renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.clear();
        for (let v = 0; v < VIEWS; v++) { const a = v / VIEWS * Math.PI * 2; cam.position.set(Math.sin(a) * 100, 0, Math.cos(a) * 100); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); rt.viewport.set(v * PX, 0, PX, PX); rt.scissor.set(v * PX, 0, PX, PX); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.render(sc, cam); }
        rt.viewport.set(0, 0, PX * VIEWS, PX); rt.scissorTest = false; renderer.setRenderTarget(rt0); renderer.setClearColor(cc, ca); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = sh; im.dispose(); mt.dispose(); out[pass] = rt.texture;
      }
      const g = new THREE.PlaneGeometry(w * 2, y1 - y0); g.translate(0, (y1 + y0) / 2, 0); g.computeBoundingSphere(); g.boundingSphere.radius += 1; return { g, ...out };
    };
    const card = f => {
      const m = new THREE.MeshStandardMaterial({ map: f.cor, side: THREE.DoubleSide, alphaTest: .40, roughness: .80, envMapIntensity: .5 }); m.customProgramCacheKey = () => 'cartao';
      m.onBeforeCompile = s => {
        Object.assign(s.uniforms, { uCam, uL, uR, uNm: { value: f.relevo } });
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uCam,uL;uniform float uR;varying vec3 vA,vB,vBloom;vec3 gP;')
          .replace('#include <uv_vertex>', `#include <uv_vertex>
            vec3 o=instanceMatrix[3].xyz,d=uCam-o;d.y=0.;d=normalize(d+vec3(1e-4,0.,0.));vec3 r=vec3(d.z,0.,-d.x),ax=instanceMatrix[0].xyz;
            float an=atan(d.x,d.z)-atan(-ax.z,ax.x),vw=mod(floor(an/6.2831853*${VIEWS}.+.5),${VIEWS}.);vMapUv=vec2((clamp(uv.x,.004,.996)+vw)/${VIEWS}.,uv.y);vA=r;vB=d;
            gP=o+(r*position.x*length(ax)+vec3(0.,position.y*length(instanceMatrix[1].xyz),0.))*step(uR,distance(o.xz,uL.xz));`)
          .replace('#include <color_vertex>', 'vColor=vec3(1.);vBloom=vec3(-1.);if(instanceColor.r>9.)vBloom=instanceColor.rgb-10.;else vColor=instanceColor.rgb;')
          .replace('#include <project_vertex>', 'vec4 mvPosition=viewMatrix*vec4(gP,1.);gl_Position=projectionMatrix*mvPosition;')
          .replace('#include <worldpos_vertex>', 'vec4 worldPosition=vec4(gP,1.);');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNm;varying vec3 vA,vB,vBloom;')
          .replace('#include <map_fragment>', `vec4 tx=texture2D(map,vMapUv);vec2 dx=dFdx(vMapUv*vec2(${PX * VIEWS}.,${PX}.)),dy=dFdy(vMapUv*vec2(${PX * VIEWS}.,${PX}.));float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));
            tx.rgb/=max(tx.a,.02);tx.a*=1.+.22*lod;if(vBloom.r>=0.)tx.rgb=mix(tx.rgb,vBloom*(.25+dot(tx.rgb,vec3(.3,.6,.1))*4.2),smoothstep(.15,.35,vMapUv.y));diffuseColor*=tx;`)
          .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n{vec4 q=texture2D(uNm,vMapUv);vec3 n=q.rgb/max(q.a,.02)*2.-1.;normal=normalize((viewMatrix*vec4(vA*n.x+vec3(0.,n.y,0.)+vB*n.z,0.)).xyz+vec3(0.,0.,1e-3));}')
          .replace('#include <opaque_fragment>', `
            #if NUM_DIR_LIGHTS>0
            {vec3 L=directionalLights[0].direction,V=normalize(vViewPosition);float tl=pow(max(dot(-V,L),0.),4.)*.45+.18*clamp(dot(-normal,L)*.6+.4,0.,1.);outgoingLight+=tl*${o.snow ? '.25*' : ''}diffuseColor.rgb*vec3(1.1,1.25,.45)*directionalLights[0].color*.33;}
            #endif
            #include <opaque_fragment>`);
      }; return m;
    };
    // ---------------- plantio: um cartao por arvore, em blocos que a camera descarta sozinha
    const add = (kind, hi, lo, mt, mats, cols, n, x, z) => {
      let K = kinds[kind]; if (!K) { const f = photo(hi.userData.solo || lo); K = kinds[kind] = { f, m: card(f), cells: [], pools: null, hi, lo, mt }; }
      const im = new THREE.InstancedMesh(K.f.g, K.m, n); im.instanceMatrix.array.set(mats); im.instanceColor = new THREE.InstancedBufferAttribute(cols.slice(), 3); im.computeBoundingSphere(); im.matrixAutoUpdate = false; scene.add(im); K.cells.push({ x, z, n, mats, cols, im });
    };
    const finish = () => {
      for (const k in kinds) { const K = kinds[k], all = K.cells.reduce((s, c) => s + c.n, 0), cap = r => Math.min(all, Math.ceil(Math.PI * (r + 6) ** 2 / 72 * 1.5));
        K.pools = [[K.hi, R1, true], [K.lo, RS, true], [K.lo, R2, false]].map(([g, r, cast]) => { const im = new THREE.InstancedMesh(g, K.mt, cap(r)); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap(r) * 3), 3); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.instanceColor.setUsage(THREE.DynamicDrawUsage); im.count = 0; im.frustumCulled = false; im.matrixAutoUpdate = false; im.castShadow = cast; im.receiveShadow = true; scene.add(im); return { im, r, cap: cap(r) }; });
        const g = K.pools[0].im, u = g.geometry.userData; if (u.lite) { g.onBeforeShadow = () => g.geometry.setDrawRange(u.full, u.lite); g.onAfterShadow = () => g.geometry.setDrawRange(0, u.full); } }
    };
    const update = p => {
      if (uL.value.distanceToSquared(p) < 9) return; uL.value.copy(p);
      for (const k in kinds) { const K = kinds[k], P = K.pools, n = [0, 0, 0];
        for (const c of K.cells) { if (Math.hypot(c.x - p.x, c.z - p.z) > R2 + 92) continue; const a = c.mats; for (let i = 0; i < c.n; i++) { const e = i * 16, d = Math.hypot(a[e + 12] - p.x, a[e + 14] - p.z); if (d >= R2) continue; let q = d < R1 ? 0 : d < RS ? 1 : 2; while (q < 2 && n[q] >= P[q].cap) q++; if (n[q] >= P[q].cap) continue; const t = P[q].im, w = n[q]++, D = t.instanceMatrix.array, C = t.instanceColor.array; for (let j = 0; j < 16; j++) D[w * 16 + j] = a[e + j]; C[w * 3] = c.cols[i * 3]; C[w * 3 + 1] = c.cols[i * 3 + 1]; C[w * 3 + 2] = c.cols[i * 3 + 2]; } }
        P.forEach((o, q) => { const t = o.im; t.count = n[q]; t.visible = n[q] > 0; for (const [b, s] of [[t.instanceMatrix, 16], [t.instanceColor, 3]]) { b.clearUpdateRanges(); b.addUpdateRange(0, n[q] * s); b.needsUpdate = true; } }); }
    };
    // nos espelhos e no reflexo do lago entram so os cartoes
    const mirror = on => { uR.value = on ? 0 : R2; for (const k in kinds) for (const o of kinds[k].pools) o.im.visible = !on && o.im.count > 0; };
    return { add, finish, update, mirror };
  };
})();
