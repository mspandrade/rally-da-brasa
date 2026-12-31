// Jogo: ligacao entre mundo, corrida, cameras, replay e menus.
(async () => {
  const $ = id => document.getElementById(id), { clamp, lerp, time, angDiff } = RALI.U, P = RALI.P, { p: prof, cfg } = P, ST = RALI.STAGE, LIT = RALI.LIGHT;
  const fail = t => { $('ltext').textContent = t; $('lbar').hidden = true; };
  let THREE, GLTFLoader, FullScreenQuad, UnrealBloomPass;
  try {
    THREE = await import('three');
    [{ GLTFLoader }, { FullScreenQuad }, { UnrealBloomPass }] = await Promise.all(['loaders/GLTFLoader', 'postprocessing/Pass', 'postprocessing/UnrealBloomPass'].map(p => import(`three/addons/${p}.js`)));
  } catch (e) { return fail('Não consegui baixar o motor 3D (Three.js). Confira a internet e recarregue a página.'); }
  await document.fonts.load('40px Boleia', 'RALI Á').catch(() => { }); await RALI.progress(.12);
  const high = P.read('gfx', 1) === 1; let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' }); } catch (e) { return fail('Este navegador não abriu o WebGL 2, necessário para o jogo.'); }
  let sc = 1; const ratio = () => Math.min(Math.min(devicePixelRatio, high ? 1.5 : 1) * cfg.scale / 100, 2) * sc;
  renderer.setPixelRatio(ratio()); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = LIT.expo;
  RALI.HIGH = high; RALI.patchFog(THREE);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .25, 9000);
  const bin = Uint8Array.from(atob(RALI.MODELS), c => c.charCodeAt(0)), gltf = await new GLTFLoader().parseAsync(bin.buffer, ''), M = {}; RALI.MODELS = null;
  gltf.scene.children.slice().forEach(o => { M[o.name] = o; o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); });
  await RALI.progress(.2); await RALI.loadTextures(THREE, renderer); await RALI.progress(.34);
  const W = RALI.buildWorld(THREE, renderer, scene), tr = W.track; await RALI.progress(.58); const flora = RALI.buildFlora(THREE, scene, W, M, high, renderer); await RALI.progress(.74); RALI.buildTrackside(THREE, scene, W, flora, M); RALI.buildRoadside(THREE, scene, W, flora, high); RALI.buildStart(THREE, scene, W, flora); RALI.buildRegion(THREE, scene, W, flora);
  const fx = RALI.makeFX(THREE, scene, W), sky = RALI.makeWeather(THREE, scene, W, high), audio = RALI.makeAudio(), rep = RALI.makeReplay(THREE, W, flora), hud = RALI.makeHUD(tr, cfg), flash = hud.flash, skill = RALI.makeSkill(P), line = RALI.makeLine(THREE, scene, W), cabin = RALI.makeCockpit(THREE, W, flora.canvasTex, cfg);
  if (!high) W.sun.shadow.mapSize.set(2048, 2048);
  const post = RALI.makePost(THREE, FullScreenQuad, UnrealBloomPass, renderer, W, cam, high);

  // ------------------------------------------------------------ carros
  const garage = RALI.makeGarage(THREE, scene, W, M, flora), cars = ['Você', ...P.DRIVERS].map((n, i) => garage.makeCar(i, false, n)), me = cars[0], ghost = garage.makeCar(0, true, ''); me.aid = P.cfg; ghost.g.visible = false; await RALI.progress(.84);
  let dressed = -1; const dress = (k = prof.car, L = P.look(k)) => { me.setModel(k); me.style(L, prof.frase); if (dressed !== prof.num) me.art(dressed = prof.num); ghost.setModel(k); ghost.style(L); cars.slice(1).forEach((c, i) => { const r = RALI.rivalLook(i + 1, L.base); c.style(r, r.frase); }); }; dress();
  let lamp2 = null, fill = null;
  if (LIT.lamps) { const mk = (v, far, ang) => new THREE.SpotLight(new THREE.Color(1, .86, .64), v, far, ang, .8, LIT.night ? 1.45 : 1.7), lamp = mk(LIT.night ? 1500 : 330, LIT.night ? 190 : 70, LIT.night ? .62 : .46); lamp.position.set(0, LIT.night ? .95 : .55, 1.9); lamp.target.position.set(0, LIT.night ? -.75 : -1.1, 18); me.g.add(lamp, lamp.target); me.lamp = lamp; lamp.full = lamp.intensity; if (LIT.night) { lamp2 = mk(700, 90, .5); scene.add(lamp2, lamp2.target); fill = new THREE.PointLight('#cfdcff', 0, 22, 1.5); scene.add(fill); } }
  const LEVELS = [.74, .86, .97, 1.05];

  // ------------------------------------------------------------ entrada
  const ACTIONS = [['up', 'Acelerar'], ['down', 'Frear e ré'], ['left', 'Esquerda'], ['right', 'Direita'], ['hand', 'Freio de mão'], ['reset', 'Voltar à pista'], ['rew', 'Voltar no tempo'], ['cam', 'Câmera'], ['back', 'Olhar para trás'], ['gup', 'Subir marcha'], ['gdn', 'Baixar marcha']];
  const KEYS = { up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], hand: ['Space'], reset: ['KeyR'], rew: ['KeyT'], cam: ['KeyC'], back: ['KeyB'], gup: ['KeyE'], gdn: ['KeyQ'] };
  const kmap = () => ({ ...KEYS, ...cfg.keys }), isKey = (id, c) => (cfg.keys?.[id] || KEYS[id]).includes(c), keys = new Set(), padPrev = {};
  let mode = 'menu', paused = false, camMode = cfg.cam || 0, photo = null, ks = 0, waiting = false; const has = id => (cfg.keys?.[id] || KEYS[id]).some(c => keys.has(c)) ? 1 : 0;
  const CAMS = [0, 1, 4, 2, 3], nextCam = () => { if (mode === 'replay') { rcam = (rcam + 1) % 6; camSnap = true; repBar(); return; } camMode = CAMS[(CAMS.indexOf(camMode) + 1) % 5]; cfg.cam = camMode; P.saveCfg(); camSnap = true; flash(['Câmera próxima', 'Câmera distante', 'Capô', 'Para-choque', 'Dentro do carro'][camMode], 1.1); };
  const anyKey = () => { audio.start(); if (waiting) { waiting = false; $('ready').hidden = true; introT = 0; return true; } if (mode === 'intro') { toCount(); return true; } return false; };
  addEventListener('pointerdown', () => { audio.start(); if (!ui.busy()) anyKey(); });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; audio.start(); if (photo) { photoKey(e); return; } if (ui.key(e)) return; if (e.repeat) { if (/^(Arrow|Space)/.test(c)) e.preventDefault(); return; }
    if (/^(Arrow|Space|Tab)/.test(c)) e.preventDefault(); if (anyKey()) return; keys.add(c);
    if (/^(Equal|Minus|NumpadAdd|NumpadSubtract)$/.test(c)) { audio.setVol('geral', Math.round((audio.vol.geral + (/Add|Equal/.test(c) ? .1 : -.1)) * 10) / 10); flash('Volume ' + Math.round(audio.vol.geral * 100) + '%', 1.2); }
    if (c === 'KeyM') { audio.mute(); flash(audio.muted ? 'Som desligado' : 'Som ligado'); } if (c === 'KeyN') { audio.toggleVoice(); flash(audio.voice ? 'Navegador ligado' : 'Navegador desligado'); }
    if (mode === 'replay') { repKey(c); return; }
    if (mode === 'run' || mode === 'count') { if (isKey('cam', c)) nextCam(); if (isKey('reset', c)) respawn(true); if (isKey('rew', c)) rewind(); if (isKey('gup', c)) me.want = 1; if (isKey('gdn', c)) me.want = -1; if (c === 'Escape' || c === 'KeyP') setPause(true); }
  });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); if (mode === 'run' && !paused && !RALI.testing) setPause(true); });
  let rumT = 0; const input = dt => {
    const I = me.inp, t = has('left') - has('right'), sens = cfg.sens / 100; ks = RALI.keySteer(ks, t, dt, sens, me); I.steer = ks; I.throttle = has('up'); I.brake = has('down'); I.hand = has('hand');
    const gp = navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.mapping === 'standard');
    if (gp) {
      const x = gp.axes[0], b = k => gp.buttons[k]?.value || 0; if (Math.abs(x) > .12) I.steer = clamp(-Math.sign(x) * ((Math.abs(x) - .12) / .88) ** 1.4 * cfg.sens / 100, -1, 1);
      I.throttle = Math.max(I.throttle, b(7)); I.brake = Math.max(I.brake, b(6)); I.hand = Math.max(I.hand, b(0) > .5 ? 1 : 0);
      const edge = (k, f) => { const d = b(k) > .5; if (d && !padPrev[k]) f(); padPrev[k] = d; }; edge(3, nextCam); edge(8, () => respawn(true)); edge(9, () => setPause(true)); edge(13, rewind); edge(2, () => me.want = -1); edge(1, () => me.want = 1); edge(4, () => me.want = -1); edge(5, () => me.want = 1);
      if (cfg.rumble && (rumT -= dt) < 0 && gp.vibrationActuator?.playEffect) { rumT = .1; const s = clamp(me.hit * 1.2 + me.land * .8 + (me.bump || 0) * .7, 0, 1), w = clamp(me.slip * .35 + (me.wheels.some(q => q.surf && q.on) ? me.speed / 160 : 0), 0, .5); if (s + w > .05) gp.vibrationActuator.playEffect('dual-rumble', { duration: 110, strongMagnitude: s, weakMagnitude: w }).catch(() => { }); }
    }
  };

  // ------------------------------------------------------------ corrida
  let kind = 'race', laps = 2, opts = null, field = cars, drivers = [], T = 0, lapT0 = 0, cd = 0, nextNote = 0, rec = [], order = cars, off = 0, resAt = -9, resets = 0, dirtyT = 0, introT = 0, endT = 0, spl = [], pass = [], shownRes = null, lapsDone = [], hintN = 0, top = 0, recorded = false, gapped = false, pre = null, snaps = [], snapT = 0, rewN = 0, rew = null, press = null, gotRew = false; const REWS = 3;
  const RK = P.key(ST.index, LIT.index, ST.rev); { const b = P.read('best', null); if (b && !prof.best['0-1']) prof.best['0-1'] = { t: b, s: [] }; } let gdata = P.read('gh2_' + RK, null); const best = () => prof.best[RK]?.t;
  const respawn = own => { if (mode !== 'run' || rew || T - resAt < 1.5) return; resAt = T; resets++; const p = me.prog; me.place(me.loc.s); me.prog = p; me.snap(); camSnap = true; };
  const race = o => {
    if (o.stage !== ST.index || o.weather !== LIT.index || !!o.rev !== ST.rev) { P.write('sel', { stage: o.stage, weather: o.weather, rev: !!o.rev }); try { sessionStorage.rali_go = JSON.stringify(o); } catch { } $('load').classList.remove('off'); setTimeout(() => location.reload(), 60); return; }
    begin(o);
  };
  const begin = (o, fast) => {
    opts = o; kind = o.kind; laps = o.laps; field = kind === 'trial' ? [me] : cars.slice(0, o.rivals + 1); shownRes = null; brk.reset(); ui.close(); gapped = !!o.gap && kind !== 'trial'; dress(o.car ?? prof.car); me.spec = o.car == null ? P.spec(prof.car) : P.stock(o.car); snaps = []; snapT = rewN = 0; rew = press = null; gotRew = false; document.body.classList.remove('rew'); skill.begin(kind !== 'trial');
    cars.forEach(c => { c.g.visible = field.includes(c); c.done = null; c.lap = 0; c.bestLap = null; c.t0 = 0; c.mend(); });
    if (kind === 'cup') P.wreck.load(me, o.cup, prof.car); // o que a oficina nao consertou continua no carro
    const lad = P.form(field.length - 1, ST.index, LIT.index), grid = field.slice(1).map((c, i) => [i, Math.random()]).sort((a, b) => a[1] - b[1]).reduce((a, [i], k) => (a[i] = k, a), []); // a ordem de largada muda a cada corrida
    field.forEach((c, i) => { const slot = kind === 'trial' || gapped ? 0 : i === 0 ? field.length - 1 : grid[i - 1], s = -7 - slot * 6.5; c.place(s, kind === 'trial' || gapped ? 0 : slot % 2 ? -2.1 : 2.1); c.prog = s; c.hold = true; c.dirt.value = 0; c.inp = { steer: 0, throttle: 0, brake: 0, hand: 0 }; c.shift = 0; settle(c); });
    const lv = LEVELS[o.level]; drivers = field.slice(1).map((c, i) => { c.power = clamp(lerp(.80, 1, (lv - .74) / .23), .8, 1.08); return RALI.makeDriver(W, c, lv * lad[i + 1] + (Math.random() - .5) * .012, i + 1, P.STYLE[i + 1]); });
    order = field.slice().sort((a, b) => b.prog - a.prog); T = lapT0 = nextNote = ks = off = resets = dirtyT = endT = hintN = top = 0; cd = 3.6; rec = []; spl = []; lapsDone = []; pass = cars.map(() => []); resAt = -9; recorded = false; me.want = 0; keys.clear(); fx.clear(); hud.clear(); camSnap = true; paused = false; photo = null; ghost.g.visible = false; $('foto').hidden = $('rep').hidden = true; $('count').textContent = ''; $('split').className = '';
    order = rank(); pre = null; if (gapped) { const seq = field.slice(1).sort((a, b) => grid[a.id - 1] - grid[b.id - 1]); seq.forEach((c, i) => { c.t0 = -(seq.length - i) * GAPT; c.g.visible = false; }); pre = { t: seq[0].t0, seq, on: [] }; }
    rep.begin(field); tr.notes.forEach(n => n.said = -1); document.activeElement?.blur(); audio.duck(false); audio.music('race');
    if (fast) { mode = 'intro'; toCount(); } else { mode = 'intro'; introT = 0; $('hud').hidden = true; $('bars').className = 'on'; const c = $('card'); c.children[0].textContent = ST.name; c.children[1].textContent = stageLine(); c.hidden = false; }
  };
  const stageLine = () => `${RALI.weatherName(ST.index, LIT.index)}${ST.rev ? ', sentido invertido' : ''}, ${(tr.L / 1000).toFixed(1).replace('.', ',')} km${kind === 'trial' || !opts ? '' : `, ${laps} ${laps > 1 ? 'voltas' : 'volta'}`}${kind !== 'trial' && opts && gapped ? ', largada em intervalos' : ''}`;
  // largada em intervalos: os rivais saem antes, um a cada GAPT segundos, e cada um corre contra o proprio relogio
  const GAPT = 7, ahead = n => { if (!pre) return; for (; n-- > 0;) { if (pre.t >= -3) { /* os 3 segundos finais correm junto com a contagem */ pre.on.forEach(c => { c.snap(); c.g.visible = true; }); pre = null; return; } for (const c of pre.seq) if (c.hold && pre.t >= c.t0 - 1e-6) { c.hold = false; pre.on.push(c); } brk.step(STEP); pre.on.forEach(c => drivers[c.id - 1].think(STEP, pre.on, 0)); pre.on.forEach(c => { c.snap(); c.step(STEP); mark(c, pre.t); }); RALI.collideCars(pre.on); pre.t += STEP; } };
  const mark = (c, t) => { const k = Math.floor(c.prog / 40), a = pass[c.id]; if (k >= 0 && a[k] == null) a[k] = t - c.t0; };
  // vantagem em segundos sobre voce no ultimo ponto por onde os dois passaram (negativo: ele esta na frente)
  const lead = c => { if (c.done && me.done) return c.done - me.done; const k = Math.floor(Math.min(c.prog, me.prog) / 40), a = pass[c.id][k], b = pass[0][k]; return a == null || b == null ? null : a - b; };
  const rank = () => gapped ? field.map(c => [c, c === me ? 0 : lead(c) ?? -1e-3]).sort((a, b) => a[1] - b[1]).map(a => a[0]) : field.slice().sort((a, b) => a.done && b.done ? a.done - b.done : a.done ? -1 : b.done ? 1 : b.prog - a.prog);
  const toCount = () => { ahead(1e6); mode = 'count'; $('card').hidden = true; $('bars').className = ''; $('hud').hidden = false; camSnap = true; };
  // assenta o carro na suspensao antes de aparecer
  const settle = c => { for (let i = 0; i < 150; i++) c.step(1 / 120); c.vel.set(0, 0, 0); c.w.set(0, 0, 0); c.hit = c.land = 0; c.snap(); c.draw(1); };
  const menu = screen => {
    mode = 'menu'; paused = false; photo = rew = pre = null; gapped = false; skill.begin(false); document.body.classList.remove('rew'); $('hud').hidden = $('rep').hidden = $('foto').hidden = $('card').hidden = true; $('bars').className = ''; $('count').textContent = ''; field = cars; dress();
    brk.reset(); cars.forEach((c, i) => { c.g.visible = true; c.place(-7 - i * 6.5, i % 2 ? -2.1 : 2.1); c.hold = true; c.dirt.value = i ? .3 : .12; c.brk = false; c.mend(); settle(c); }); ghost.g.visible = false; fx.clear(); window.speechSynthesis?.cancel(); audio.duck(false); audio.music('menu'); ui.close(); ui.open('home'); if (screen) ui.open(screen);
  };
  const setPause = v => { if (v && mode !== 'run' && mode !== 'count') return; paused = v; audio.duck(v); if (v) { ui.open('pause', false); window.speechSynthesis?.cancel(); } else { ui.close(); keys.clear(); document.activeElement?.blur(); last = performance.now(); } };
  // diferenca em segundos para outro carro, medida quando os dois passam no mesmo ponto
  const gap = c => { if (gapped) { const d = lead(c); return d == null ? '' : (d < 0 ? '−' : '+') + Math.abs(d).toFixed(1); } const ahead = c.prog > me.prog || c.done && !me.done, a = ahead ? c : me, b = ahead ? me : c, k = Math.floor(b.prog / 40), t = pass[a.id][k], now = pass[b.id][k]; return t == null || now == null ? '' : (ahead ? '−' : '+') + Math.max(0, now - t).toFixed(1); };
  const results = () => {
    if (shownRes) { ui.results(shownRes); return; } const r = { kind, replay: rep.n > 40, facts: [] }; mode = 'end'; paused = false; $('hud').hidden = true;
    if (kind === 'trial') {
      const m = RALI.medals(ST.index, LIT.index, ST.rev), b = best(), q = b ? [3, 2, 1].find(k => b <= m[k]) || 0 : 0; r.line = ST.name + ', ' + stageLine().toLowerCase(); r.facts = [['Voltas completas', String(lapsDone.length)], ['Melhor volta de hoje', time(me.bestLap)], ['Recorde', time(b)], ['Medalha', ['Nenhuma ainda', 'Bronze', 'Prata', 'Ouro'][q]]]; if (recorded) r.news = 'Novo recorde nesta etapa!';
    } else {
      const avg = me.done / (laps * tr.L), end = new Map(field.map(c => [c, c.done || Math.max(gapped ? 0 : me.done + .4, T - c.t0) + Math.max(0, laps * tr.L - c.prog) * avg * 1.03])); if (gapped) order = field.slice().sort((a, b) => end.get(a) - end.get(b));
      const pos = order.indexOf(me) + 1, clean = resets === 0 && rewN === 0 && dirtyT < 4, mult = kind === 'cup' ? P.CUPS[opts.cup].prize : [.6, .8, 1, 1.3][opts.level] * (.4 + .12 * opts.rivals); r.pos = pos; r.win = pos === 1; r.line = ST.name + ', ' + stageLine().toLowerCase();
      r.rows = order.map((c, i) => ({ pos: i + 1, name: c.name, me: c === me, time: time(end.get(c)), pts: P.POINTS[i] }));
      const st = prof.st, inc = (k, v = 1) => st[k] = (st[k] || 0) + v, bonus = skill.commit(), pay = P.pay(pos, mult, clean, laps); if (clean) inc('clean'); inc('breaks', brk.events.filter(e => e.me).length); st.top = Math.max(st.top || 0, top); if (pos <= 3) inc('podium'); if (pos === 1) { if (gapped) inc('rally'); if (LIT.night) inc('night'); if (LIT.snowfall) inc('storm'); if (kind !== 'cup' && opts.level === 3) inc('legend'); } r.facts = [['Prêmio', '+' + pay.base.toLocaleString('pt-BR') + ' cr'], ...(clean ? [['Prova limpa', '+' + pay.clean.toLocaleString('pt-BR') + ' cr']] : []), ...(bonus ? [['Pilotagem', '+' + bonus.toLocaleString('pt-BR') + ' cr']] : []), ['Sua melhor volta', time(me.bestLap)], ['Velocidade máxima', Math.round(top * (cfg.units ? 2.23694 : 3.6)) + (cfg.units ? ' mph' : ' km/h')]];
      if (opts.daily) { const add = P.dailyDone(opts.daily, pos), d = P.daily(); r.facts.push(['Desafio do dia', add ? '+' + add.toLocaleString('pt-BR') + ' cr' : 'Já recebido']); if (add) r.news = pos === 1 ? 'Desafio do dia vencido!' : 'Melhor resultado de hoje no desafio. Dá para tentar de novo.'; if (d.streak > 1) r.facts.push(['Dias seguidos', String(d.streak)]); }
      if (kind === 'cup') {
        const c = opts.cup, o = P.cupResult(c, order.map(x => x.id), () => P.wreck.save(me, c, prof.car)), C = P.CUPS[c]; if (!o.over && P.wreck.jobs(c, prof.car).length) r.news = 'O carro voltou machucado. Passe na oficina antes da próxima etapa.'; if (o.over) { r.news = o.final === 1 ? `Você é campeão da ${C.name.replace('Campeonato', 'temporada do Campeonato')}!` : `Copa encerrada: ${o.final}º na classificação.`; if (o.bonus) r.facts.push(['Bônus da copa', '+' + o.bonus.toLocaleString('pt-BR') + ' cr']); if (o.unlocked > 0) r.news += ` Nova copa aberta: ${P.CUPS[o.unlocked].name}.`; } else { const t = P.table(P.cupState(c)), k = t.findIndex(d => d.i === 0); r.facts.push(['Na classificação', `${k + 1}º, ${t[k].p} pontos`]); }
        r.next = ['Continuar', () => { ui.cup(o.unlocked > 0 ? o.unlocked : c); menu('champ'); }];
      }
      if (recorded) r.facts.push(['Recorde da etapa', 'Novo!']);
    }
    prof.seen = true; prof.km += Math.max(0, me.prog) / 1000; P.save(); r.ach = P.award(); shownRes = r; ui.results(r); audio.music('end');
  };
  const finish = () => { mode = 'end'; endT = 0; camSnap = true; ghost.g.visible = false; $('hud').hidden = true; $('bars').className = 'on'; audio.music(null); audio.fanfare(order.indexOf(me) === 0); };
  const lapDone = () => {
    snaps = []; const t = T - lapT0; lapT0 = T; me.bestLap = Math.min(me.bestLap ?? 1e9, t); lapsDone.push(t); const b = best(), isBest = !b || t < b; if (b) hud.split(t - b);
    if (isBest) { prof.best[RK] = { t, s: spl.slice() }; recorded = true; P.save(); gdata = rec; if (rec.length < 40000) P.write('gh2_' + RK, rec); } rec = []; spl = []; nextNote = 0;
    if (kind === 'trial' || me.lap < laps) flash((isBest ? 'Melhor volta! ' : 'Volta ') + time(t) + (kind !== 'trial' && me.lap === laps - 1 && laps > 1 ? '\nÚltima volta' : ''), 3);
  };
  const SEV = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis'];
  const callNotes = () => {
    const n = tr.notes[nextNote]; if (!n) return; const s = ((me.prog % tr.L) + tr.L) % tr.L, d = n.i * tr.ds - s; if (me.prog < 0) return;
    if (n.said !== me.lap && d < Math.max(55, me.speed * 3.1)) { n.said = me.lap; 
      // curvas coladas saem numa frase so, para uma nao cortar a outra
      const word = q => q.jump ? 'salto' : `${q.dir > 0 ? 'esquerda' : 'direita'} ${SEV[q.sev]}${q.long ? ' longa' : ''}`; let txt = word(n), p = n; for (let j = nextNote + 1; j < nextNote + 3 && tr.notes[j]; j++) { const q = tr.notes[j]; if ((q.i - p.end) * tr.ds > Math.max(40, me.speed * 1.8)) break; txt += (j === nextNote + 1 ? ', depois ' : ', ') + word(q); q.said = me.lap; p = q; } audio.say(txt); }
    if (n.end * tr.ds < s && s - n.end * tr.ds < tr.L / 2) nextNote++;
  };
  const sectors = () => { const s = me.prog - me.lap * tr.L, i = spl.length; if (i < 2 && me.prog > 0 && s > tr.L * (i + 1) / 3 && s < tr.L * .99) { const t = T - lapT0, b = prof.best[RK]?.s?.[i]; spl.push(t); if (b) hud.split(t - b); } };
  const HINTS = [[.6, () => `${kn('up')} acelera, ${kn('down')} freia`], [6, () => `${kn('left')} e ${kn('right')} viram o volante`], [13, () => 'O papel no alto da tela avisa a próxima curva.\nQuanto menor o número, mais fechada'], [22, () => `${kn('hand')} puxa o freio de mão`], [32, () => `${kn('reset')} põe o carro de volta na pista.\n${kn('rew')} volta 4 segundos no tempo`]], kn = id => ({ ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Espaço' })[kmap()[id][0]] || kmap()[id][0].replace('Key', '');
  const brk = RALI.brk; brk.onBreak = ev => { if (rew) return; const d = Math.hypot(ev.x - cam.position.x, ev.z - cam.position.z), v = clamp(1.15 - d / 70, 0, 1) * clamp(ev.sp / 16, .35, 1); if (d < 160) fx.burst(ev); if (v > .03) audio.crack(ev.b.K.snd, v); };
  RALI.onSteer = (a, b) => { if (mode !== 'replay') flash(a + ': ' + b, 2.6); };
  RALI.onDent = (c, e) => {
    if (rew) return; const d = c.pos.distanceTo(cam.position), k = clamp(1.15 - d / 70, 0, 1), v = clamp(e.v / 13, .1, 1) * k; if (d < 60) { const col = new THREE.Color(c.hue || '#888'); fx.chips(e.wx, c.pos.y + .1, e.wz, e.v < 3.2 ? 1 : Math.min(e.v, 14), [col.r, col.g, col.b]); if (e.glass) fx.shards(e.wx, c.pos.y + .4, e.wz, c.vel.x, c.vel.z); }
    if (k > .03 && e.v > 5) audio.crunch(v); if (k > .03 && e.glass) audio.glass(k); if (k > .03 && (e.lost.length || e.drop)) audio.clank(k); if (c === me && mode === 'run') hud.damage(me.dents);
  };
  const launch = () => { if (kind === 'trial') return; me.boost = 2.2; skill.launch(); };
  const sub = dt => {
    if (mode === 'run' && T < .22 && press !== 'x') { if (me.inp.throttle > .5) { if (press == null) launch(); press = 'x'; } }
    brk.step(dt);
    if (mode === 'count') { cd -= dt; if (me.inp.throttle > .5) press ??= cd - .6; else press = null; const c = Math.ceil(cd - .6), txt = c > 0 && c <= 3 ? String(c) : '', el = $('count'); if (txt !== el.textContent) { el.innerHTML = txt && `<i>${txt}</i>`; if (txt) audio.beep(440, .16); } if (cd <= .6) { mode = 'run'; field.forEach(c => c.hold = false); if (press != null && press < .45) launch(); el.innerHTML = '<i class="ja">Já!</i>'; audio.beep(880, .5); setTimeout(() => { if (mode !== 'count') el.textContent = ''; }, 800); } }
    if (mode === 'run' || mode === 'end') T += dt;
    drivers.forEach((d, i) => { const c = field[i + 1], g = gapped ? (lead(c) ?? 0) * 30 : me.prog - c.prog; d.think(dt, field, c.done ? -.35 : clamp(g / 1400, -.07, .06)); });
    if (mode === 'end') endDriver.think(dt, field, -.3);
    field.forEach(c => { c.snap(); c.step(dt); mark(c, mode === 'count' ? .6 - cd : T); }); if (field.length > 1) RALI.collideCars(field);
    if (mode === 'run') {
      top = Math.max(top, me.speed); if (Math.abs(me.loc.lat) > 7.5) dirtyT += dt; sectors();
      field.forEach(c => { const lp = Math.floor(c.prog / tr.L); if (lp > c.lap) { c.lap = lp; if (c === me) lapDone(); if (kind !== 'trial' && lp >= laps && !c.done) c.done = T - c.t0; } });
      record(); order = rank();
      if (me.done) finish(); if (me.flip > 1.6 || me.wet > 1.1) respawn();
    } else if (mode === 'end') field.forEach(c => { if (!c.done && c.prog >= laps * tr.L) c.done = T - c.t0; });
  };
  const endDriver = RALI.makeDriver(W, me, .7, 3);
  const record = () => { const k = Math.floor((T - lapT0) * 10); if (rec.length === k * 7) { const p = me.pos, q = me.q; rec.push(+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +q.x.toFixed(3), +q.y.toFixed(3), +q.z.toFixed(3), +q.w.toFixed(3)); } else while (rec.length < k * 7) rec.push(...(rec.length ? rec.slice(-7) : [me.pos.x, me.pos.y, me.pos.z, 0, 0, 0, 1])); };
  // ------------------------------------------------------------ voltar no tempo: fotografa a corrida 4 vezes por segundo
  const WS = ['len', 'spin', 'slip', 'on', 'surf', 'pud', 'x', 'y', 'z'], CS = ['steer', 'rpm', 'gear', 'slip', 'air', 'ground', 'prog', 'ay', 'shift', 'lap', 'done', 'bestLap', 'speed', 'vl', 'side', 'wet', 'flip', 'stuck', 'weak', 'pull', 'loose', 'boost'];
  const take = () => ({ T, lapT0, nextNote, spl: spl.slice(), rec: rec.length, rep: rep.n, live: brk.live, top, dirtyT, resets, resAt, said: tr.notes.map(n => n.said), sk: skill.save(), drv: drivers.map(d => d.save()), pass: pass.map(a => a.length), cars: field.map(c => ({ v: [c.pos, c.q, c.vel, c.w].map(q => q.toArray()), s: CS.map(k => c[k]), w: c.wheels.map(w => WS.map(k => w[k])), loc: { ...c.loc }, dirt: c.dirt.value, dents: c.dents.ev.length })) });
  const restore = s => {
    ({ T, lapT0, nextNote, top, dirtyT, resets, resAt } = s); spl = s.spl.slice(); rec.length = s.rec; rep.cut(s.rep); brk.rewind(s.live); tr.notes.forEach((n, i) => n.said = s.said[i]); skill.load(s.sk); drivers.forEach((d, i) => d.load(s.drv[i])); pass.forEach((a, i) => a.length = s.pass[i]);
    field.forEach((c, i) => { const q = s.cars[i]; [c.pos, c.q, c.vel, c.w].forEach((o, k) => o.fromArray(q.v[k])); CS.forEach((k, j) => c[k] = q.s[j]); c.wheels.forEach((w, k) => WS.forEach((n, j) => w[n] = q.w[k][j])); Object.assign(c.loc, q.loc); c.dirt.value = q.dirt; c.dents.cut(q.dents); c.hit = c.land = c.bump = 0; c.snap(); }); order = rank(); acc = 0; me.want = 0;
  };
  const rewind = () => {
    if (mode !== 'run' || paused || rew) return; if (kind === 'trial') { flash('Contra o relógio não dá para voltar no tempo', 1.6); return; } if (rewN >= REWS) { flash('Suas voltas no tempo acabaram', 1.6); return; }
    let i = snaps.length - 1; while (i > 0 && T - snaps[i].T < 4) i--; const s = snaps[i]; if (!s || T - s.T < .8) return; rewN++; gotRew = prof.st.rew = 1; rew = { u: 0, s, a: rep.dur(), b: Math.max(0, (s.rep - 1) / 20) }; snaps.length = i; fx.clear(); audio.blow(.30, 900, .8, 'bandpass'); window.speechSynthesis?.cancel(); $('count').innerHTML = ''; document.body.classList.add('rew');
  };
  const rewStep = dt => { rew.u += dt / .95; const u = clamp(rew.u, 0, 1); rep.apply(lerp(rew.a, rew.b, u * u * (3 - 2 * u)), 0); field.forEach(c => c.draw(1)); if (u >= 1) { restore(rew.s); rew = null; keys.delete('KeyT'); document.body.classList.remove('rew'); field.forEach(c => c.draw(1)); const n = REWS - rewN; flash(n ? `Restam ${n} ${n > 1 ? 'voltas' : 'volta'} no tempo` : 'Era a última volta no tempo', 1.6); } };
  const G4 = new THREE.Quaternion(), showGhost = () => {
    const f = (T - lapT0) * 10, i = Math.floor(f) * 7, on = kind === 'trial' && mode === 'run' && gdata && i + 14 <= gdata.length; ghost.g.visible = !!on; if (!on) return;
    const u = f - Math.floor(f), g = ghost.g; g.position.set(lerp(gdata[i], gdata[i + 7], u), lerp(gdata[i + 1], gdata[i + 8], u), lerp(gdata[i + 2], gdata[i + 9], u)); g.quaternion.set(gdata[i + 3], gdata[i + 4], gdata[i + 5], gdata[i + 6]).slerp(G4.set(gdata[i + 10], gdata[i + 11], gdata[i + 12], gdata[i + 13]), u).normalize();
  };

  // ------------------------------------------------------------ cameras
  const cp = new THREE.Vector3(), look = new THREE.Vector3(), tmp = new THREE.Vector3(), fw = new THREE.Vector3(); let camSnap = true, cyaw = 0, shake = 0, fov = 62, pull = 0, vPrev = 0, roll = 0, bob = 0, gaze = 0, spot = null, lastSpot = null;
  const above = (v, h) => { v.y = Math.max(v.y, W.height(v.x, v.z) + h, .5); return v; };
  const chase = (c, m, dt, back) => {
    const p = c.g.position; fw.set(0, 0, 1).applyQuaternion(c.g.quaternion); const sp = c.speed, yaw = Math.atan2(fw.x, fw.z), vy = sp > 5 && c.vl > 0 ? Math.atan2(c.vel.x, c.vel.z) : yaw, want = yaw + clamp(angDiff(vy, yaw), -.8, .8) * .6 + clamp((c.steer || 0) * sp / 60, -.09, .09); // olha um pouco para dentro da curva
    if (dt > 0) { pull += (clamp((sp - vPrev) / dt, -14, 12) - pull) * (1 - Math.exp(-dt * 3)); vPrev = sp; roll += (clamp(c.w ? c.w.y * sp : 0, -9, 9) - roll) * (1 - Math.exp(-dt * 4)); }
    if (m < 2) {
      const D = (m ? 8.2 : 5.6) + pull * .045, H = m ? 2.9 : 1.85; if (camSnap) cyaw = want; cyaw += angDiff(want, cyaw) * (1 - Math.exp(-dt * 6.5)); const a = back ? cyaw + Math.PI : cyaw;
      tmp.set(p.x - Math.sin(a) * D, p.y + H, p.z - Math.cos(a) * D); if (camSnap) cp.copy(tmp); cp.x = tmp.x; cp.z = tmp.z; cp.y += (tmp.y - cp.y) * (1 - Math.exp(-dt * 9)); above(cp, .8);
      look.set(p.x + Math.sin(a) * 4, lerp(p.y, cp.y - H, .35) + .75, p.z + Math.cos(a) * 4); cam.up.set(0, 1, 0); cam.position.copy(cp); cam.lookAt(look); cam.rotateZ(roll * .0035);
    } else if (m === 4 && !back) { // cabine: a cabeca balanca com as forcas e fica mais firme que o carro
      cabin.eye(c, tmp); tmp.x += clamp(roll * .0050, -.045, .045); tmp.z -= clamp(pull * .0035, -.04, .05); bob += (clamp(-c.vel.y * .012 + (c.vyP ?? c.vel.y) * .012, -.05, .05) - bob) * (1 - Math.exp(-dt * 14)); c.vyP = (c.vyP ?? c.vel.y) + (c.vel.y - (c.vyP ?? c.vel.y)) * (1 - Math.exp(-dt * 6)); tmp.y += bob;
      cam.position.copy(tmp).applyQuaternion(c.g.quaternion).add(p); gaze += (clamp((c.steer || 0) * .55 + clamp(angDiff(vy, yaw), -.6, .6) * .30, -.34, .34) - gaze) * (camSnap ? 1 : 1 - Math.exp(-dt * 5)); look.set(Math.sin(gaze) * 12, -.95, Math.cos(gaze) * 12).applyQuaternion(c.g.quaternion).add(cam.position); cam.up.set(0, 1, 0).applyQuaternion(c.g.quaternion); cam.up.y += .55; cam.up.normalize(); cam.lookAt(look); cam.up.set(0, 1, 0);
      return 56 + cfg.fov + clamp(sp / 50, 0, 1) * 9;
    } else { const z = back ? -1 : 1; if (m === 4) m = 2; cam.position.set(0, m === 2 ? .82 : .02, m === 2 ? 1.15 * z : 2.12 * z).applyQuaternion(c.g.quaternion).add(p); look.set(0, m === 2 ? .30 : .10, 12 * z).applyQuaternion(c.g.quaternion).add(p); cam.up.set(0, 1, 0).applyQuaternion(c.g.quaternion); cam.lookAt(look); cam.up.set(0, 1, 0); }
    return m === 4 ? 60 + cfg.fov + clamp(sp / 50, 0, 1) * 5 : 60 + cfg.fov + clamp(sp / 50, 0, 1) * 19;
  };
  const orbit = (p, a, d, h, dt, fast = 4) => { tmp.set(p.x + Math.sin(a) * d, p.y + h, p.z + Math.cos(a) * d); above(tmp, 1); if (camSnap) cp.copy(tmp); else cp.lerp(tmp, 1 - Math.exp(-dt * fast)); cam.position.copy(cp); cam.lookAt(p.x, p.y + .4, p.z); };
  const tv = (c, prog) => { // camera parada na beira da pista, com zoom
    const p = c.g.position, s = rep.spot(prog); if (!s || Math.hypot(s.x - p.x, s.z - p.z) > 170) { orbit(p, me.yaw() + 2.6, 9, 3, 0); return 50; } if (s !== lastSpot) { lastSpot = s; post.reset(); }
    cam.position.set(s.x, s.y, s.z); const d = cam.position.distanceTo(p); cam.up.set(0, 1, 0); cam.lookAt(p.x + c.vel.x * .06, p.y + .2, p.z + c.vel.z * .06); return clamp(2 * Math.atan(6.2 / d) * 57.3, 8, 58);
  };
  let gCam = null, gKey = '', gTurn = 0, drag = null; // garagem: arrastar gira o carro
  addEventListener('pointerdown', e => { if (ui.screen() === 'garage' && !e.target.closest('.garage,.top,button')) drag = e.clientX; }); addEventListener('pointerup', () => { drag = null; }); addEventListener('pointermove', e => { if (drag == null) return; gTurn -= (e.clientX - drag) * .008; drag = e.clientX; });
  const camera = (dt, t) => {
    let c = me, p = c.g.position, F = 62, hard = false;
    if (mode === 'menu') {
      const k = ui.screen() === 'garage' ? 0 : Math.floor(t / 12) % 5, u = (t % 12) / 12, g = ui.screen() === 'garage';
      if (k === 0) {
        const s = g ? ui.spot() : null, y = me.yaw(); if (g) { if (String(s) !== gKey) { gKey = String(s); gTurn = 0; if (!gCam || k !== spot) gCam = s.slice(); } const e = 1 - Math.exp(-dt * 5); s.forEach((v, i) => gCam[i] += (v - gCam[i]) * e); } else gCam = null, gKey = '';
        const a = y + (g ? gCam[0] + gTurn + (gTurn ? 0 : Math.sin(t * .3) * .12) : .55 + u * .5), D = g ? gCam[1] : 7.5, f = g ? gCam[3] : 0; cp.set(p.x + Math.sin(a) * D + Math.sin(y) * f, 0, p.z + Math.cos(a) * D + Math.cos(y) * f); cp.y = Math.max(W.height(cp.x, cp.z) + .35, g ? p.y - .35 + gCam[2] : W.height(cp.x, cp.z) + 1.5);
        const o = (g ? -.265 * D : -1.5) * Math.min(1, cam.aspect / 1.7); look.set(p.x + Math.cos(a) * o + Math.sin(y) * f, p.y + (g ? gCam[4] : .7), p.z - Math.sin(a) * o + Math.cos(y) * f); F = 48;
      }
      else { const s = ST.shots[k - 1], dx = s[3] - s[0], dz = s[5] - s[2], l = Math.hypot(dx, dz); cp.set(s[0] + dz / l * (u - .5) * 46, 0, s[2] - dx / l * (u - .5) * 46); cp.y = Math.max(W.height(cp.x, cp.z), 0) + s[1]; look.set(s[3], s[4], s[5]); F = 55; }
      if (k !== spot) { spot = k; hard = true; } cam.up.set(0, 1, 0); cam.position.copy(cp); cam.lookAt(look);
    } else if (mode === 'intro') { // apresentacao da largada
      const a = me.yaw(), one = introT < 3.1, k = one ? 0 : 1, u = one ? introT / 3.1 : (introT - 3.1) / 2.6; if (k !== spot) { spot = k; hard = true; }
      if (one) { const q = tr.at(34 - u * 12, -4 + u * 5), l = tr.at(-18, 0); cp.set(q.x, W.height(q.x, q.z) + 5.4 - u * 2.2, q.z); look.set(l.x, l.y + 1.2, l.z); F = 46; } else { const b = a + 2.2 - u * 1.5; cp.set(p.x + Math.sin(b) * 4.6, 0, p.z + Math.cos(b) * 4.6); cp.y = W.height(cp.x, cp.z) + .55 + u * .5; look.set(p.x, p.y + .15, p.z); F = 44; }
      cam.up.set(0, 1, 0); cam.position.copy(cp); cam.lookAt(look);
    } else if (mode === 'end') { orbit(p, t * .25, 7.5, 1.7, dt, 40); F = 50; }
    else if (mode === 'replay') {
      c = rep.cars[rcar] || me; p = c.g.position;
      if (rcam === 0) { F = tv(c, c.prog); fov = F; } else if (rcam === 1) F = chase(c, 0, dt); else if (rcam === 2) { orbit(p, t * .12, 26, 17, dt, 3); F = 42; } else if (rcam === 3) { cam.position.set(1.32, -.18, .1).applyQuaternion(c.g.quaternion).add(p); look.set(.9, -.25, 6).applyQuaternion(c.g.quaternion).add(p); cam.up.set(0, 1, 0).applyQuaternion(c.g.quaternion); cam.lookAt(look); cam.up.set(0, 1, 0); F = 74; } else F = chase(c, rcam === 5 ? 4 : 2, dt);
    } else {
      F = chase(c, camMode, dt, has('back')); const sp = c.speed; shake = Math.max(shake * Math.exp(-dt * 5), c.hit * .9, c.land * .8, (c.bump || 0) * .45); const q = (shake * .10 + (c.ground ? clamp(sp / 45, 0, 1) * .012 : 0)) * cfg.shake * (camMode === 4 ? .28 : 1); cam.position.x += (Math.random() - .5) * q; cam.position.y += (Math.random() - .5) * q; cam.rotateZ((Math.random() - .5) * q * .12);
    }
    { const v = mode === 'replay' ? [0, 0, 0, 0, 2, 4][rcam] : mode === 'run' || mode === 'count' ? camMode : 0, back = mode !== 'replay' && has('back'), inn = v === 4 && !back; cabin.show(inn && c); if (inn) cabin.update(c, dt, t);
      const bare = v === 2 || v === 4; for (const q of cars) { const h = q.dents.u.uHid.value, on = bare && q === c && !back; h[0] = inn && q === c ? 1 : 0; for (let i = 5; i < 9; i++) h[i] = on || q.dents.st[i] ? 1 : 0; } } // de dentro e do capo, os farois extras nao tampam a pista
    c.g.visible = true; fov = camSnap || hard ? F : fov + (F - fov) * (1 - Math.exp(-dt * 4)); cam.fov = fov; cam.near = cabin.on ? .10 : .25; cam.updateProjectionMatrix(); if (camSnap || hard) post.reset(); camSnap = false;
  };

  // ------------------------------------------------------------ replay
  let rt = 0, rv = 1, rplay = true, rcam = 0, rcar = 0; const RCAM = ['TV', 'Perseguição', 'Helicóptero', 'Roda', 'Capô', 'Cabine'];
  const repOpen = () => { ui.close(); mode = 'replay'; rt = 0; rv = 1; rplay = true; rcam = 0; rcar = 0; field = rep.cars; $('rep').hidden = false; $('bars').className = ''; $('hud').hidden = true; fx.clear(); camSnap = true; lastSpot = null; audio.music(null); repBar(); };
  const repClose = () => { $('rep').hidden = true; mode = 'end'; fx.clear(); camSnap = true; ui.results(shownRes); audio.music('end'); };
  const seek = t => { rt = clamp(t, 0, rep.dur()); fx.clear(); camSnap = true; };
  const repBar = () => { const b = $('rbtn'), mk = (t, f, on) => { const e = document.createElement('button'); e.textContent = t; e.onclick = () => { f(); e.blur(); repBar(); }; if (on != null) e.setAttribute('aria-pressed', on); return e; }; b.replaceChildren(mk(rplay ? 'Pausar' : 'Tocar', () => rplay = !rplay), mk('−5 s', () => seek(rt - 5)), mk('+5 s', () => seek(rt + 5)), mk('Lento', () => rv = rv === .25 ? 1 : .25, rv === .25), mk('Câmera: ' + RCAM[rcam], nextCam), mk('Piloto: ' + (rep.cars[rcar] || me).name, () => { rcar = (rcar + 1) % rep.cars.length; camSnap = true; }), mk('Foto', photoOpen), mk('Sair', repClose)); };
  const repKey = c => { if (c === 'Escape') repClose(); else if (c === 'Space' || c === 'KeyP') { rplay = !rplay; repBar(); } else if (c === 'ArrowLeft') seek(rt - 5); else if (c === 'ArrowRight') seek(rt + 5); else if (c === 'ArrowDown') { rv = rv === .25 ? 1 : .25; repBar(); } else if (isKey('cam', c)) nextCam(); else if (c === 'Tab' || c === 'ArrowUp') { rcar = (rcar + 1) % rep.cars.length; camSnap = true; repBar(); } else if (c === 'KeyF') photoOpen(); };
  $('rpos').oninput = e => seek(e.target.value / 1000 * rep.dur()); $('rpos').onchange = e => e.target.blur();

  // ------------------------------------------------------------ modo foto
  const photoOpen = () => { const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'); photo = { p: cam.position.clone(), yaw: e.y, pitch: e.x, roll: 0, fov: cam.fov, from: mode === 'replay' ? 'replay' : 'pause', hide: false, blur: 1 }; ui.close(); $('rep').hidden = $('hud').hidden = true; $('foto').hidden = false; keys.clear(); photoBar(); };
  const photoClose = () => { const f = photo.from; photo = null; $('foto').hidden = true; camSnap = true; if (f === 'replay') { $('rep').hidden = false; rplay = false; repBar(); } else { $('hud').hidden = false; ui.open('pause', false); } };
  const photoSave = () => { render(0); renderer.domElement.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `rali-${ST.id}-${Date.now() % 1e6}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/png'); audio.ui('ok'); };
  const photoBar = () => { const b = $('fbar'), mk = (t, f, c) => { const e = document.createElement('button'); e.textContent = t; if (c) e.className = c; e.onclick = () => { f(); e.blur(); }; return e; }, p = document.createElement('p'); p.textContent = 'Arraste para olhar. W A S D anda, Q e E descem e sobem, roda do mouse dá zoom, H esconde esta barra.'; b.replaceChildren(p, mk('Salvar foto', photoSave, 'save'), mk('Inclinar −', () => photo.roll -= .05), mk('Inclinar +', () => photo.roll += .05), ...(high ? [mk('Desfoque: ' + ['não', 'leve', 'forte'][photo.blur | 0], () => { photo.blur = (photo.blur + 1) % 3; photoBar(); })] : []), mk('Voltar', photoClose)); };
  const photoKey = e => { const c = e.code; if (c === 'Escape') { e.preventDefault(); photoClose(); return; } if (c === 'KeyH' && !e.repeat) { photo.hide = !photo.hide; $('fbar').hidden = photo.hide; } else if (c === 'Enter' && !e.repeat && document.activeElement?.tagName !== 'BUTTON') photoSave(); else keys.add(c); if (/^Arrow|Space/.test(c)) e.preventDefault(); };
  addEventListener('pointermove', e => { if (!photo || !(e.buttons & 1)) return; const k = photo.fov / 62 * .0032; photo.yaw += e.movementX * k; photo.pitch = clamp(photo.pitch + e.movementY * k, -1.4, 1.4); });
  addEventListener('wheel', e => { if (photo) photo.fov = clamp(photo.fov * (e.deltaY > 0 ? 1.07 : .935), 9, 95); }, { passive: true });
  const photoCam = dt => {
    const k = n => keys.has(n) ? 1 : 0, s = (k('ShiftLeft') ? 14 : 4.5) * dt; $('fbar').hidden = photo.hide; cam.rotation.set(photo.pitch, photo.yaw, photo.roll, 'YXZ'); tmp.set(k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft'), 0, k('KeyS') + k('ArrowDown') - k('KeyW') - k('ArrowUp')).applyQuaternion(cam.quaternion).multiplyScalar(s); tmp.y += (k('KeyE') - k('KeyQ')) * s; photo.p.add(tmp);
    const c = (photo.from === 'replay' ? rep.cars[rcar] : me).g.position, d = photo.p.distanceTo(c); if (d > 70) photo.p.sub(c).multiplyScalar(70 / d).add(c); above(photo.p, .25); cam.position.copy(photo.p); cam.fov = photo.fov; cam.updateProjectionMatrix();
  };

  // ------------------------------------------------------------ laco principal
  const fans = flora.people.fans; let crowdN = 0, crowdK = 0, enc = 0, fpsT = 0, fpsN = 0;
  const render = dt => {
    cam.updateMatrixWorld(); renderer.shadowMap.autoUpdate = false; if (high) W.mirror(cam, flora.grasses, flora.forMirror); if (cabin.on) cabin.mirror(renderer, scene, mode === 'replay' ? rep.cars[rcar] || me : me, flora.grasses, flora.forMirror); renderer.shadowMap.autoUpdate = true; // o reflexo reaproveita as sombras do quadro anterior
    { const c = mode === 'replay' ? rep.cars[rcar] || me : me, shot = photo ? photo.blur : mode === 'replay' && (rcam === 0 || rcam === 2) ? .8 : mode === 'end' || mode === 'intro' && introT > 3.1 || mode === 'menu' && (spot === 0 || ui.screen() === 'garage') ? .8 : 0, f = shot ? c.g.position.distanceTo(cam.position) : 5; post.focus(f, shot * clamp((30 / cam.fov) ** 1.2 * 7 / f, .12, 1.1)); }
    const live = mode !== 'menu' && !photo; post.render(scene, cfg.blur ? dt : 0, live ? field.map(c => c.g) : [], live && mode === 'run' ? me.speed : 0);
  };
  const STEP = 1 / 120; let last = performance.now(), acc = 0, clock = 0, hid = false;
  const advance = dt => { if (mode !== 'end') input(dt); acc += dt; let n = 0; while (acc >= STEP && n++ < 14) { sub(STEP); acc -= STEP; } if (n > 14) acc = 0; if (mode === 'run') { skill.step(dt, me, order, !gapped); if ((snapT -= dt) < 0) { snapT = .25; snaps.push(take()); if (snaps.length > 40) snaps.shift(); } if ((me.hit > .55 || me.flip > .5) && !gotRew && !prof.st.rew && kind !== 'trial') { gotRew = true; flash(`Bateu? ${kn('rew')} volta 4 segundos no tempo`, 3); } callNotes(); if (!prof.seen && hintN < HINTS.length && T > HINTS[hintN][0] && hud.quiet()) flash(HINTS[hintN++][1](), 4.2); } if (mode === 'run' || mode === 'end' && endT < 6) rep.record(dt); };
  const soil = (c, dt) => { const p = c.wheels[2].pud || c.wheels[3].pud, D = c.dirt; D.value = c.wet > .15 ? Math.max(0, D.value - dt * .5) : Math.min(ST.soil.max, D.value + (dt * c.speed / 40 * (p ? .03 : .0026) + dt * c.slip * .006) * (LIT.wet ? 1.8 : 1)); };
  const frame = dt => {
    RALI.region.update(clock); RALI.start.set(mode === 'count' && cd <= 3.6 ? Math.max(1, Math.ceil(cd - .6)) : mode === 'run' && T < 5 && lapsDone.length === 0 ? 0 : -1); clock += dt; const live = !paused && !photo, play = live && (mode === 'count' || mode === 'run' || mode === 'end'); let focus = me;
    if (mode === 'intro' && !waiting && live) { introT += dt; if (introT > 5.7) toCount(); }
    if (mode === 'intro' && pre && live) ahead(Math.min(24, 10 + pre.on.length * 2));
    if (rew && live) rewStep(dt); else if (play) {
      advance(dt); const a = clamp(acc / STEP, 0, 1); field.forEach(c => { c.draw(a); soil(c, dt); }); showGhost(); fx.marks(me); field.forEach(c => fx.dust(c, dt, c.pos.distanceTo(cam.position)));
      if (me.hit > .12) audio.hit(me.hit); if (me.land > .2) audio.hit(me.land * .6); if (mode === 'end' && !shownRes && (endT += dt) > 4.2) results();
    } else if (mode === 'replay') {
      focus = rep.cars[rcar] || me; const d = rplay && live ? dt * rv : 0; rt += d; if (rt >= rep.dur()) { rt = rep.dur(); if (rplay) { rplay = false; repBar(); } } rep.apply(rt, d); field.forEach(c => c.draw(1)); if (d) { fx.marks(focus); field.forEach(c => fx.dust(c, d, c.pos.distanceTo(cam.position))); } if (document.activeElement !== $('rpos')) $('rpos').value = rt / Math.max(rep.dur(), .1) * 1000; $('rpos').style.setProperty('--v', $('rpos').value / 10 + '%');
    }
    if (photo) photoCam(dt); else if (!paused) camera(dt, clock);
    let near = null, nd = 1e9; if (mode !== 'menu') for (const c of field) if (c !== focus) { const d = c.pos.distanceTo(cam.position); if (d < nd) { nd = d; near = c; } }
    if (!(crowdK++ % 12)) { let n = 0; for (const f of fans) { const d = Math.hypot(f.x - cam.position.x, f.z - cam.position.z); if (d < 55) n += 1 - d / 55; } crowdN = clamp(n / 9, 0, 1); if (mode !== 'menu') { const p = focus.pos, y = focus.yaw(); let w = 0, t = 0; for (const s of [-1, 1]) for (const d of [22, 45]) w += clamp((W.height(p.x + Math.cos(y) * d * s, p.z - Math.sin(y) * d * s) - p.y) / d * 1.6, 0, 1); flora.near(p.x, p.z, o => { if (!o.b && Math.hypot(o.x - p.x, o.z - p.z) < 16) t++; }); enc = clamp(w * .4 + t * .06, 0, 1); } } // encostas e arvores por perto: mais eco
    const on = mode === 'replay' ? rplay && !photo : live && mode !== 'menu'; fw.set(1, 0, 0).applyQuaternion(cam.quaternion); const pan = near && nd < 200 ? tmp.copy(near.pos).sub(cam.position).normalize().dot(fw) : 0;
    audio.update(mode === 'menu' ? null : focus, near, nd, on, { inside: cabin.on, crowd: crowdN * (mode === 'intro' ? .8 : 1), pan, enc, far: mode === 'replay' && rcam !== 1 && rcam < 3 || mode === 'end' ? focus.pos.distanceTo(cam.position) : 0 }); field.forEach(c => { c.hit = c.land = c.bump = 0; }); brk.update();
    fw.set(0, 0, -1).applyQuaternion(cam.quaternion); const fd = mode === 'replay' ? (rplay && !photo ? dt * rv : 0) : live ? dt : 0; if (fd > 0 || mode === 'replay') fx.update(fd, renderer.domElement.height, Math.max(0, fw.dot(W.sunDir)) ** 3); sky.update(clock, photo ? 0 : fd || (mode === 'menu' ? dt : 0), cam, audio.thunder);
    fw.set(0, 0, -1).applyQuaternion(cam.quaternion); tmp.copy(cam.position).addScaledVector(fw, 38); tmp.y = Math.max(tmp.y * .3 + W.height(tmp.x, tmp.z) * .7, -1); if (mode === 'replay' && rcam === 0 || photo) tmp.lerp(focus.g.position, .85);
    W.update(clock, tmp); W.uni.uCar.value.copy(focus.g.position); flora.update(clock, cam.position, field);
    if (me.lamp) { const b = me.dents.u.uLb.value; me.lamp.intensity = me.lamp.full * (1 - .25 * (b.x + b.y)); }
    if (lamp2) { const c = near && mode !== 'menu' ? near : cars[1], g = c.g; lamp2.intensity = 700 * (c.prog < me.prog ? clamp((g.position.distanceTo(me.g.position) - 4) / 40, .06, 1) : 1); /* farol colado na traseira nao pode estourar a imagem */ lamp2.position.set(0, .25, 1.9).applyQuaternion(g.quaternion).add(g.position); lamp2.target.position.set(0, -.8, 18).applyQuaternion(g.quaternion).add(g.position); fill.intensity = mode === 'menu' || mode === 'intro' || mode === 'end' ? 26 : 0; fill.position.copy(cam.position); fill.position.y += 1.6; }
    if (mode === 'count' || mode === 'run') { if (!paused) { hud.update(dt, { me, kind, field, order, laps, T, lapT: T - lapT0, best: best(), note: tr.notes[nextNote], next: tr.notes[nextNote + 1], gap, run: true });
      if (mode === 'run' && hud.quiet()) { const wrong = !rew && Math.cos(me.yaw() - tr.at(me.loc.s).yaw) < -.3 && me.vl > 4; off = me.loc.dist > 40 || wrong ? off + dt : 0; if (off > 1) flash(wrong ? 'Sentido contrário' : `Fora da pista. Aperte ${kn('reset')} para voltar`, .4); } } }
    const hide = live && (mode === 'run' || mode === 'count'); line.update(cfg.line && hide && !rew, me); if (hide !== hid) { hid = hide; document.body.classList.toggle('driving', hide); } render(dt);
  };
  // se o computador nao acompanha, baixa a resolucao aos poucos; se nao adiantar, volta
  const resize = () => { const w = innerWidth, h = innerHeight; if (!w || !h) return; renderer.setPixelRatio(ratio()); renderer.setSize(w, h, false); post.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }; addEventListener('resize', resize); resize();
  let sum = 0, cnt = 0, prev = 0, fixed = false; const setScale = v => { sc = v; resize(); }, video = () => { sum = cnt = prev = 0; fixed = false; setScale(1); };
  const tune = dt => {
    if (!cfg.auto || fixed || mode !== 'run' || paused || dt > .08) return; sum += dt; if (++cnt < 100) return; const avg = sum / cnt; sum = cnt = 0;
    if (prev && avg > prev * .95) { setScale(sc / .85); fixed = true; return; } if (avg < .0195) { prev = 0; return; } if (sc < .65) { fixed = true; return; } prev = avg; setScale(sc * .85);
  };
  const loop = now => {
    requestAnimationFrame(loop); const raw = (now - last) / 1000, dt = Math.min(raw, .1); last = now; if (RALI.testing) return;
    const gp = navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.mapping === 'standard'); if (gp) { if (ui.busy()) ui.gamepad(gp); else { const any = [0, 1, 9].some(i => gp.buttons[i]?.pressed); if (any && !padPrev.any) anyKey(); padPrev.any = any; } }
    frame(dt); tune(dt); $('fps').hidden = !cfg.fps; if (cfg.fps) { fpsT += raw; if (++fpsN >= 30) { $('fps').textContent = Math.round(fpsN / fpsT) + ' q/s'; fpsT = fpsN = 0; } }
  };

  // ------------------------------------------------------------ menus
  const quit = () => { if (kind === 'trial' && mode !== 'end' && lapsDone.length) { results(); return; } const k = kind; menu(k === 'cup' ? 'champ' : k === 'trial' ? 'trial' : 'quick'); };
  const ui = RALI.makeUI({
    P, audio, high, PAINTS: RALI.PAINTS, ACTIONS, race, keys: kmap, video, stageLine, quit, photo: photoOpen, replay: repOpen, resume: () => setPause(false), again: () => begin(opts), daily: P.daily, kind: () => kind, racing: () => mode !== 'menu',
    setKey: (id, c) => { const k = kmap(); for (const o in k) if (o !== id && k[o].includes(c)) k[o] = k[o].filter(x => x !== c).length ? k[o].filter(x => x !== c) : k[id].filter(x => x !== c).slice(0, 1); k[id] = [c]; cfg.keys = k; P.saveCfg(); }, resetKeys: () => { delete cfg.keys; P.saveCfg(); },
    garage: dress, turn: v => { gTurn -= v; }, reload: () => { $('load').classList.remove('off'); setTimeout(() => location.reload(), 60); },
    onScreen: (s, k) => { if (mode !== 'menu') return; const g = s === 'garage'; if (!g) dress(); cars.slice(1).forEach(c => c.g.visible = !g); }
  });
  await RALI.progress(.9);
  cabin.attach(me); { renderer.setRenderTarget(post.main); await renderer.compileAsync(scene, cam); renderer.setRenderTarget(null); } // prepara todos os shaders de uma vez, em paralelo
  { // desenha a cabine uma vez atras da tela de carregamento: a primeira troca para a primeira pessoa nao pode travar
    const p = cam.position.clone(), q = cam.quaternion.clone(), n = cam.near; cabin.show(me); cabin.update(me, 0, 0); cabin.eye(me, tmp); cam.near = .1; cam.updateProjectionMatrix(); me.g.updateMatrixWorld(true); cam.position.copy(me.g.localToWorld(tmp)); tmp.set(0, .3, 8); cam.lookAt(me.g.localToWorld(tmp));
    render(0); render(0); cabin.show(null); cam.position.copy(p); cam.quaternion.copy(q); cam.near = n; cam.updateProjectionMatrix(); post.reset();
  }
  await RALI.progress(1);
  const go = RALI.pending; if (go && go.stage === ST.index && go.weather === LIT.index) { begin(go); waiting = true; $('ready').hidden = false; } else menu();
  RALI.game = { tune, audio, setPause, start: k => begin({ kind: k, stage: ST.index, weather: LIT.index, rev: ST.rev, laps: k === 'trial' ? 99 : 2, rivals: 5, level: cfg.level }, true), begin, race, menu, frame, sub, cars, me, W, tr, cam, scene, renderer, post, flora, ui, rep, hud, prof, cfg, results, repOpen, rewind, skill, line, info: () => ({ snaps: snaps.length, rewN, rew: !!rew, gapped, pre: !!pre, opts }), gap, launch, photoOpen, anyKey, drivers: () => drivers, state: () => ({ mode, paused, T, lap: me.lap, prog: me.prog, order: order.map(c => c.name) }), auto: () => endDriver, setCam: k => { camMode = k; camSnap = true; }, rep_: { set: (t, c, k) => { seek(t); rcam = c; rcar = k || 0; } } };
  frame(.016); $('load').classList.add('off'); requestAnimationFrame(t => { last = t; loop(t); });
})();
