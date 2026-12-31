// Som: motor montado explosao por explosao, piso, clima, publico, navegador e trilha.
(() => {
  const { clamp, rng } = RALI.U;
  const DEF = { geral: .8, musica: .55, motor: 1, ambiente: 1, efeitos: 1, voz: 1 };
  RALI.makeAudio = () => {
    let ac, S = null; const ls = (k, v) => { try { if (v === undefined) return localStorage['rali_' + k]; localStorage['rali_' + k] = v; } catch { } };
    const vol = { ...DEF }; // volumes de 0 a 1 por canal; 'geral' vale para todos
    try { const v = JSON.parse(ls('som') || '{}'); for (const k in vol) if (Number.isFinite(v[k])) vol[k] = clamp(v[k], 0, 1); } catch { }
    const a = { muted: ls('mute') === '1', voice: ls('voice') !== '0', vol, DEF }, curve = v => v * v, L = RALI.LIGHT, ST = RALI.STAGE;
    const master = () => a.muted ? 0 : curve(vol.geral) * 1.25, set = (p, v, t = .04) => p.setTargetAtTime(v, ac.currentTime, t);

    // um trecho de motor de 4 cilindros girando a 'rpm': cada explosao faz o escape ressoar
    const engineLoop = (rpm, seed) => {
      const sr = ac.sampleRate, cyc = 14, per = sr * 120 / rpm, n = Math.round(per * cyc), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), r = rng(seed);
      const res = [[82, .020, 1], [168, .015, .85], [390, .008, .55], [880, .004, .34], [2100, .0016, .16]], len = Math.round(sr * .085), gain = [1, .86, .95, .80], off = [0, .012, -.008, .010];
      for (let k = 0; k < cyc * 4; k++) {
        const at = Math.round((k + off[k % 4]) * per / 4), g = gain[k % 4] * (.93 + r() * .14), det = .97 + r() * .06;
        for (let i = 0; i < len; i++) { const t = i / sr; let v = 0; for (const [f, tau, q] of res) v += q * Math.exp(-t / tau) * Math.sin(6.28318 * f * det * t); v += (r() * 2 - 1) * .5 * Math.exp(-t / .0035); d[(((at + i) % n) + n) % n] += v * g; }
      }
      let m = 0; for (let i = 0; i < n; i++) { d[i] = Math.tanh(d[i] * .9); m = Math.max(m, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] /= m; return b;
    };

    a.start = () => {
      if (ac) { if (ac.state !== 'running') ac.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC();
      const out = ac.createGain(); out.gain.value = master(); const cmp = ac.createDynamicsCompressor(); cmp.threshold.value = -14; cmp.ratio.value = 5; out.connect(cmp); cmp.connect(ac.destination);
      const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }, filt = (t, f, q, to) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
      const noise = to => { const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; s.connect(to); s.start(0, Math.random() * 1.9); return s; }, osc = (t, to) => { const o = ac.createOscillator(); o.type = t; o.connect(to); o.start(); return o; };
      // eco do lugar: paredoes respondem tarde e longe, a mata devolve curto e abafado, a neve quase nada
      const VERB = ST.arid ? { len: 2.8, cut: 3600, pre: .055, wet: .20, taps: [.19, .33, .52] } : ST.snow ? { len: .9, cut: 1800, pre: .02, wet: .10, taps: [.09] } : { len: 1.5, cut: 2600, pre: .025, wet: .15, taps: [.07, .13] };
      const ir = ac.createBuffer(2, Math.round(ac.sampleRate * VERB.len), ac.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch), sr = ac.sampleRate; for (let i = Math.round(VERB.pre * sr); i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.exp(-6 * i / q.length) * .5; for (const t of VERB.taps) for (let i = 0; i < sr * .02; i++) q[Math.round((t + ch * .007) * sr) + i] += (Math.random() * 2 - 1) * (1 - i / sr / .02) * .9 * Math.exp(-3 * t / VERB.len); }
      const wetG = gain(0, out), cv = ac.createConvolver(); cv.buffer = ir; const cvf = filt('lowpass', VERB.cut, .3, cv); cv.connect(wetG);
      const bus = {}; for (const k of ['musica', 'motor', 'ambiente', 'efeitos']) bus[k] = gain(curve(vol[k]), out); bus.motor.connect(cvf); bus.efeitos.connect(cvf);
      const ANCH = [1500, 3100, 5600], loops = ANCH.map((r, i) => engineLoop(r, 40 + i));
      const engine = lvl => {
        const pan = ac.createStereoPanner(); pan.connect(bus.motor); const g = gain(0, pan), body = filt('peaking', 240, .8, g); body.gain.value = 5; const lp = filt('lowpass', 1200, .6, body);
        const src = loops.map(b => { const v = gain(0, lp), s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.connect(v); s.start(0, Math.random() * b.duration); return { s, v }; });
        const wg = gain(0, pan), whine = osc('sawtooth', filt('bandpass', 1500, 2.5, wg)), tg = gain(0, pan), turbo = osc('sine', tg); return { g, lp, src, lvl, whine, wg, turbo, tg, pan, body, r: 900 };
      };
      const lay = (type, f, q, to) => { const g = gain(0, to), b = filt(type, f, q, g); noise(b); return { g, b }; };
      S = {
        out, wetG, verb: VERB.wet, bus, try: {}, me: engine(.17), ot: engine(.10), gain, filt, noise, osc, nb, bird: 0, thr: 0, stone: 0, gear: 1,
        roll: lay('lowpass', 260, .5, bus.ambiente), grit: lay('bandpass', 1500, .5, bus.ambiente), skid: lay('bandpass', 720, 1.1, bus.ambiente), splash: lay('highpass', 1800, .4, bus.ambiente), wind: lay('lowpass', 520, .4, bus.ambiente),
        sea: lay('lowpass', 780, .3, bus.ambiente), air: lay('bandpass', 2600, .4, bus.ambiente), rain: lay('highpass', 2400, .3, bus.ambiente), rainL: lay('lowpass', 420, .3, bus.ambiente), crowd: lay('bandpass', 900, .9, bus.ambiente), crowd2: lay('bandpass', 1850, 2.2, bus.ambiente)
      };
      set(S.air.g.gain, L.night ? .004 : L.rain ? 0 : .010); set(S.rain.g.gain, L.rain ? .035 : 0, .6); set(S.rainL.g.gain, L.rain ? .10 : 0, .6); if (L.snowfall) set(S.air.g.gain, .03);
      if (want) a.music(want);
    };
    const eng = (e, rpm, on, load, v, whine) => {
      e.r += (rpm - e.r) * .5; const r = e.r, A = [1500, 3100, 5600], x = r < A[1] ? clamp((r - 1700) / 1300, 0, 1) : 1 + clamp((r - 3300) / 1900, 0, 1);
      e.src.forEach((q, i) => { set(q.s.playbackRate, clamp(r / A[i], .3, 2.4) * (1 + (Math.random() - .5) * .006), .025); set(q.v.gain, Math.cos(clamp(Math.abs(x - i), 0, 1) * 1.5708), .03); });
      set(e.lp.frequency, 700 + r * .55 + load * (1500 + r * .95)); set(e.g.gain, on * e.lvl * (.34 + .34 * load + .32 * clamp(r / 7600, 0, 1)));
      set(e.whine.frequency, 90 + v * 34); set(e.wg.gain, on * whine * clamp(v / 40, 0, 1) * (.35 + .65 * load) * .05);
      set(e.turbo.frequency, 2600 + r * .75 + load * 1400, .12); set(e.tg.gain, on * whine * load * clamp((r - 2600) / 4500, 0, 1) * .012, .12);
    };
    // cam: posicao e lado direito da camera; crowd: 0 a 1 conforme a proximidade da torcida
    a.update = (car, other, dist, on, o = {}) => {
      if (!S) return; const v = car ? car.speed : 0, thr = car ? car.inp.throttle : 0, now = ac.currentTime, tm = S.try.motor > now, ta = S.try.ambiente > now, run = on && car;
      eng(S.me, tm ? 3600 : car ? car.rpm : 900, tm || run ? (o.far ? clamp(1.25 - o.far / 120, .03, 1) ** 1.6 : 1) : 0, tm ? .6 : car?.shift > 0 ? 0 : thr, v, o.far ? .15 : 1);
      if (o.inside) { set(S.me.lp.frequency, 420 + (car?.rpm || 900) * .34 + thr * 900); set(S.me.body.gain, 9); } else set(S.me.body.gain, 5);
      eng(S.ot, other ? other.rpm : 900, on && other ? clamp(1.1 - dist / 95, 0, 1) ** 2 : 0, .85, other ? other.speed : 0, .3); if (other && o.pan != null) set(S.ot.pan.pan, clamp(o.pan, -.85, .85), .08);
      set(S.wetG.gain, run ? S.verb * (.35 + 1.1 * (o.enc || 0)) : S.verb * .3, .4); const gnd = run && car.ground ? 1 : 0, u = clamp(v / 38, 0, 1), sl = car ? clamp(car.slip, 0, 1) : 0, wet = car && (car.wet > .1 || car.wheels.some(w => w.on && w.pud)), soft = ST.snow ? .55 : 1;
      set(S.roll.g.gain, ta ? .2 : gnd * u * .26); set(S.roll.b.frequency, 160 + v * 7); set(S.grit.g.gain, ta ? .05 : gnd * u * (ST.snow ? .035 : .085)); set(S.grit.b.frequency, (ST.snow ? 700 : 1100) + v * 26);
      const tar = ST.tar && car && !car.wheels.some(w => w.on && w.surf); if (tar) { set(S.grit.g.gain, ta ? .05 : gnd * u * .028); S.skid.b.Q.value = 5.5; } else S.skid.b.Q.value = 1.1; if (ST.sea) set(S.sea.g.gain, (o.sea || 0) * (.055 + .045 * Math.sin(now * .62) + .02 * Math.sin(now * 1.37)) * (on || !car ? 1 : .4), .3);
      set(S.skid.g.gain, (tar ? .8 : 1) * gnd * sl * clamp(v / 9, 0, 1) * .34 * soft); set(S.skid.b.frequency, tar ? 930 + sl * 240 + v * 3 : 480 + v * 9 + sl * 260); set(S.splash.g.gain, wet && gnd ? clamp(v / 22, 0, 1) * .20 : 0, .05); set(S.wind.g.gain, run ? (v / 52) ** 2 * .26 : L.snowfall ? .05 : 0);
      const cr = on ? o.crowd || 0 : 0, sw = .8 + .2 * Math.sin(now * 5.3) * Math.sin(now * 2.1); set(S.crowd.g.gain, cr * .20 * sw, .15); set(S.crowd2.g.gain, cr * .10 * sw, .15);
      if (run) {
        if (car.gear !== S.gear) { if (car.gear > S.gear && thr > .5 && !o.far) { a.blow(.16, 1500, .07, 'bandpass', 'motor'); a.blow(.10, 180, .10, 'lowpass', 'motor'); } S.gear = car.gear; }
        if (S.thr > .8 && thr < .25 && v > 10 && !o.far) { a.blow(.085, 3600, .24, 'highpass', 'motor'); if (car.rpm > 4800) for (let i = 0; i < 3; i++) setTimeout(() => a.blow(.10 + Math.random() * .14, 500 + Math.random() * 500, .06, 'lowpass', 'motor'), 90 + i * 70 + Math.random() * 50); } S.thr = thr; // valvula e estouros no escape
        if (!ST.snow && !tar && now > S.stone && gnd && v > 9) { S.stone = now + .03 + Math.random() * 3 / v; a.blow(.02 + Math.random() * .06 * u, 1800 + Math.random() * 3600, .025, 'bandpass', 'ambiente'); }
      }
      if (now > S.bird && !L.rain && !L.snowfall) { S.bird = now + 1 + Math.random() * 3.5; if (v < 25) L.night ? cricket() : !ST.snow && chirp(); }
    };
    const chirp = () => { const t0 = ac.currentTime, b = 2300 + Math.random() * 2200, n = 2 + Math.random() * 5 | 0, g = S.gain(0, S.bus.ambiente), o = S.osc('sine', g); for (let i = 0; i < n; i++) { const t = t0 + i * .13; o.frequency.setValueAtTime(b, t); o.frequency.exponentialRampToValueAtTime(b * (1.1 + Math.random() * .5), t + .07); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.022, t + .02); g.gain.linearRampToValueAtTime(0, t + .09); } o.stop(t0 + n * .13 + .1); };
    const cricket = () => { const t0 = ac.currentTime, g = S.gain(0, S.bus.ambiente), o = S.osc('sine', g); o.frequency.value = 4200 + Math.random() * 500; for (let i = 0; i < 18; i++) { const t = t0 + i * .045; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.008, t + .008); g.gain.linearRampToValueAtTime(0, t + .028); } o.stop(t0 + .9); };
    a.blow = (v, f, len, type = 'lowpass', to = 'efeitos') => { if (!S) return; const g = S.gain(0, S.bus[to]), b = S.filt(type, f, .7, g), s = S.noise(b), t = ac.currentTime; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.stop(t + len); s.onended = () => g.disconnect(); };
    a.hit = k => { a.blow(.9 * k, 420, .4); a.blow(.25 * k, 2600, .2, 'bandpass'); if (k > .5) tone(92, .16, .35 * k, 'triangle', 46); };
    // quebra de placa, feno, haste e lona
    // lataria: baque surdo mais chapa rangendo; vidro: estalo agudo; peca: tinido
    a.crunch = v => { a.blow(.75 * v, 300, .30); a.blow(.40 * v, 1500, .22, 'bandpass'); for (const f of [213, 347, 521]) tone(f * (.9 + Math.random() * .2), .14 + Math.random() * .12, .07 * v, 'square', f * .6); };
    a.glass = v => { a.blow(.40 * v, 5200, .16, 'highpass'); for (let i = 0; i < 6; i++) tone(2600 + Math.random() * 3600, .05 + Math.random() * .09, .05 * v, 'sine', 0, 'efeitos', Math.random() * .28); };
    a.clank = v => { for (let i = 0; i < 3; i++) tone(480 + Math.random() * 900, .10, .07 * v / (i + 1), 'triangle', 300, 'efeitos', i * (.12 + Math.random() * .1)); a.blow(.20 * v, 2400, .07, 'bandpass'); };
    a.crack = (k, v) => { if (k === 'hay') { a.blow(.55 * v, 700, .28); a.blow(.22 * v, 3200, .30, 'highpass'); } else if (k === 'cloth') { a.blow(.5 * v, 900, .35); a.blow(.2 * v, 2400, .15, 'bandpass'); } else { a.blow((k === 'pole' ? .3 : .6) * v, 1700, .07, 'bandpass'); a.blow((k === 'pole' ? .15 : .45) * v, 420, .16); if (k === 'wood') { tone(190 + Math.random() * 60, .09, .20 * v, 'triangle', 80); setTimeout(() => a.blow(.18 * v, 2200, .05, 'bandpass'), 60 + Math.random() * 90); } } };
    a.thunder = () => { a.blow(.5, 160, 2.8, 'lowpass', 'ambiente'); setTimeout(() => a.blow(.35, 110, 3.4, 'lowpass', 'ambiente'), 420); };
    const tone = (f, len, v = .1, type = 'sine', to = 0, bus = 'efeitos', when = 0) => { if (!S) return; const g = S.gain(0, S.bus[bus]), o = ac.createOscillator(), t = ac.currentTime + when; o.type = type; o.connect(g); o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0006, t + len); o.start(t); o.stop(t + len + .02); o.onended = () => g.disconnect(); };
    a.beep = (f, len) => { tone(f, len * 1.6, .16, 'triangle'); tone(f * 2, len, .05, 'sine'); };
    a.ui = k => { if (k === 'move') tone(520, .05, .035, 'triangle'); else if (k === 'ok') { tone(420, .07, .07, 'triangle'); tone(840, .10, .05, 'triangle', 0, 'efeitos', .045); } else if (k === 'back') tone(430, .09, .06, 'triangle', 260); else if (k === 'no') { tone(180, .12, .09, 'square'); } else if (k === 'buy') [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, .07, 'triangle', 0, 'efeitos', i * .07)); };
    a.fanfare = win => (win ? [[392, 0], [523, .14], [659, .28], [784, .42], [659, .60], [784, .74], [1047, .90]] : [[392, 0], [494, .16], [587, .32]]).forEach(([f, t]) => { tone(f, .5, .09, 'sawtooth', 0, 'musica', t); tone(f / 2, .5, .08, 'triangle', 0, 'musica', t); });

    // ------------------------------------------------------------ trilha: tocada nota a nota, sem arquivo
    let want = null, seq = null, band = null; const pick = (name, ahead) => { const B = RALI.BAND, L = name === 'race' ? B.RACE : name === 'menu' ? B.MENU : ['fim'], k = 'disco_' + name, n = (+(ls(k) || 0) || 0) % L.length; if (!ahead) ls(k, (n + 1) % L.length); return L[n]; }; // a fila so anda quando a musica comeca
    a.music = name => { // cada largada comeca com outra musica, e quando uma acaba entra a proxima
      if (want === name && seq) return; want = name; if (!S) return; if (seq) { clearInterval(seq.id); const b = band; set(b.g.gain, 0, .12); const old = seq; seq = null; band = null; setTimeout(() => { b.stop(); b.g.disconnect(); old.dead = true; }, 700); } if (!name) return;
      let k = pick(name);
      band = RALI.makeBand(ac, S.bus.musica); const m = band, inf = m.load(k); m.warm(k); m.g.gain.value = 0; set(m.g.gain, inf.vol * MIX, .25); const q = seq = { name, m, vol: inf.vol * MIX, i: 0, t: ac.currentTime + .15, nome: inf.nome, inf, k };
      q.id = setInterval(() => { if (ac.state !== 'running') return;
        if (name !== 'end' && !q.nxt && q.i > 64) { q.nxt = pick(name, true); q.jobs = m.jobs(q.nxt); } q.jobs?.pop()?.(); // prepara a proxima corda por corda, sem travar o quadro
        if (q.nxt && q.i >= q.inf.steps) { pick(name); q.inf = m.load(q.nxt); q.k = q.nxt; q.nxt = null; q.i = 0; q.t += .5; q.nome = q.inf.nome; const d = m.g.gain.value / q.vol; q.vol = q.inf.vol * MIX; set(m.g.gain, q.vol * (d < .6 ? .35 : 1), .1); } if (q.t < ac.currentTime - .5) q.t = ac.currentTime + .05; while (q.t < ac.currentTime + (document.hidden ? 1.4 : .25) && !(q.nxt && q.i >= q.inf.steps)) { if (vol.musica > 0 && !a.muted) m.step(q.i, q.t); q.i++; q.t += q.inf.sp; } }, 60);
    };
    a.song = () => seq?.nome;
    const MIX = .42; a.duck = d => { if (seq) { set(seq.m.g.gain, seq.vol * (d ? .35 : 1), .2); set(seq.m.lp.frequency, d ? 900 : 16000, .2); } };

    a.mute = (m = !a.muted) => { a.muted = m; ls('mute', m ? '1' : '0'); if (S) set(S.out.gain, master()); if (a.muted && window.speechSynthesis) speechSynthesis.cancel(); };
    a.toggleVoice = () => { a.voice = !a.voice; ls('voice', a.voice ? '1' : '0'); };
    a.setVol = (k, v) => {
      vol[k] = clamp(v, 0, 1); ls('som', JSON.stringify(vol)); if (k === 'voz' && !a.voice && v > 0) a.toggleVoice();
      if (a.muted && k === 'geral' && v > 0) a.mute(false); else if (S && k === 'geral') set(S.out.gain, master()); else if (S && S.bus[k]) set(S.bus[k].gain, curve(vol[k]));
    };
    a.reset = () => { if (!a.voice) a.toggleVoice(); a.mute(false); for (const [k, v] of Object.entries(DEF)) a.setVol(k, v); };
    // amostra curta do canal que esta sendo ajustado
    a.sample = k => { a.start(); if (!S) return; if (k === 'voz') a.say('esquerda três'); else if (k === 'efeitos') a.hit(.6); else if (k === 'ambiente') { S.try.ambiente = ac.currentTime + 1.2; chirp(); } else if (k === 'motor') S.try.motor = ac.currentTime + 1.2; };
    a.bus = () => S && S.bus; a.levels = () => S && { out: S.out.gain.value, musica: S.bus.musica.gain.value, motor: S.bus.motor.gain.value, ambiente: S.bus.ambiente.gain.value, efeitos: S.bus.efeitos.gain.value, ctx: ac, node: S.out };
    a.say = txt => { if (!a.voice || a.muted || !vol.voz || !vol.geral || !window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(txt), vs = speechSynthesis.getVoices(); u.lang = 'pt-BR'; u.voice = vs.find(v => /pt[-_]BR/i.test(v.lang)) || null; if (vs.length && !u.voice) return; u.rate = 1.35; u.volume = clamp(vol.geral * 1.25, 0, 1) * vol.voz; speechSynthesis.cancel(); speechSynthesis.speak(u); };
    return a;
  };
})();
