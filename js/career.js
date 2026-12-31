// Perfil do jogador: configuracoes, carros, pecas, campeonatos, recordes e premios.
(() => {
  const { clamp } = RALI.U;
  const read = (k, d) => { try { return JSON.parse(localStorage['rali_' + k]) ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage['rali_' + k] = JSON.stringify(v); } catch { } };

  // ficha de 0 a 10 para mostrar; spec e o que a fisica usa
  const CARS = [
    { name: 'Brisa R5', kind: 'Hatch de rali', price: 0, text: 'Curto e obediente. Perdoa erros e muda de direção rápido.', bars: [6, 7, 8, 6], spec: { power: 1, grip: 1, brake: .95, loose: 1, turn: 1.12, slide: 1, rear: .52 } },
    { name: 'Serrana GT', kind: 'Sedã de rali', price: 12000, text: 'Mais motor e traseira longa. Voa nas retas, pede calma nas curvas.', bars: [9, 6, 6, 7], spec: { power: 1.17, grip: 1.022, brake: .97, loose: .98, turn: .94, slide: 2.6, rear: .68 } },
    { name: 'Tatu 4x4', kind: 'Utilitário de rali', price: 16000, text: 'Alto e pesado. Agarra na neve, na lama e fora da pista.', bars: [7, 9, 6, 8], spec: { power: 1.03, grip: 1.03, brake: .98, loose: 1.12, turn: .84, slide: .6, rear: .5 } }
  ];
  const BARS = ['Motor', 'Aderência', 'Agilidade', 'Freios'];
  const PARTS = [
    { id: 'motor', name: 'Motor', text: 'Mais força nas retas e nas saídas de curva.', price: [1800, 3600, 6500], bar: 0 },
    { id: 'pneus', name: 'Pneus', text: 'Mais aderência em qualquer piso.', price: [1500, 3200, 6000], bar: 1 },
    { id: 'susp', name: 'Suspensão', text: 'Mais controle fora da pista e nos saltos.', price: [1200, 2600, 4800], bar: 2 },
    { id: 'freios', name: 'Freios', text: 'Freia mais tarde e com mais firmeza.', price: [1000, 2200, 4200], bar: 3 },
    { id: 'cambio', name: 'Câmbio', text: 'Troca de marcha mais rápida, sem perder embalo.', price: [1400, 2800, 5000], bar: -1, plus: 0 },
    { id: 'peso', name: 'Alívio de peso', text: 'Carro mais leve: acelera, vira e freia melhor.', price: [2000, 4000, 7200], bar: -1, plus: 2 }
  ];
  const DRIVERS = ['Marina Duarte', 'Teo Kallas', 'Ivo Brandão', 'Lia Sorensen', 'Caio Prates'];
  // jeito de cada rival. err: erros por minuto; wave: oscilacao do ritmo; like: onde anda melhor
  const STYLE = [null, { err: .7, wave: .012, like: () => .010, tag: 'Regular, erra pouco' }, { err: 1.5, wave: .025, like: (s, w) => s === 2 ? .030 : 0, tag: 'Voa na areia' }, { err: 1.1, wave: .02, like: s => s === 1 ? .034 : -.004, tag: 'Criado na neve' }, { err: 1.0, wave: .02, like: (s, w) => w > 1 ? .034 : -.004, tag: 'Cresce na chuva e à noite' }, { err: 2.4, wave: .04, like: () => .012, tag: 'Arrisca tudo' }];
  // ordem de forca do dia: gosto pelo lugar mais um tanto de sorte. O rival mais forte recebe o ritmo mais alto
  const LADDER = [1.04, 1.015, .99, .965, .94];
  const form = (n, stage, weather) => { const s = Array.from({ length: n }, (_, i) => [i + 1, STYLE[i + 1].like(stage, weather) + Math.random() * .04]).sort((a, b) => b[1] - a[1]), out = []; s.forEach(([d], k) => out[d] = LADDER[k]); return out; };
  // etapa, clima, sentido invertido, voltas, largada em intervalos
  const CUPS = [
    { name: 'Copa Regional', text: 'Cinco etapas para aprender o ofício.', level: 0, prize: 1, rounds: [[0, 0, 0, 1], [2, 0, 0, 1], [3, 0, 0, 1, 1], [1, 0, 0, 2], [4, 0, 0, 1]] },
    { name: 'Campeonato Nacional', text: 'Chuva, noite e rivais que não esperam.', level: 1, prize: 1.7, rounds: [[2, 1, 0, 1], [0, 2, 0, 2], [1, 1, 1, 1, 1], [3, 1, 1, 1, 1], [0, 3, 0, 2], [4, 1, 1, 2]] },
    { name: 'Copa dos Campeões', text: 'Noite, nevasca e os pilotos no limite.', level: 2, prize: 2.6, rounds: [[1, 2, 0, 1, 1], [2, 3, 0, 2], [0, 4, 1, 1, 1], [3, 2, 1, 2], [1, 3, 1, 2, 1], [0, 1, 0, 3], [4, 3, 1, 2]] }
  ];
  const POINTS = [10, 8, 6, 4, 3, 2], PRIZE = [2400, 1800, 1400, 1000, 800, 650];

  const DEF = {
    name: 'Você', credits: 1500, car: 0, owned: [0], paint: [0, 3, 5], num: 7, parts: [{}, {}, {}], cup: 0, open: 0, cups: [null, null, null], trophies: [0, 0, 0], best: {}, medal: {}, races: 0, wins: 0, km: 0, seen: false, st: {}, ach: {}, daily: {}, look: [{}, {}, {}], items: {}, frase: 'Se me viu no espelho, já passei'
  };
  const p = { ...DEF, ...read('perfil', {}) }; const save = () => write('perfil', p);
  if (p.mapa !== 2) { if (Object.keys(p.best).length) p.bestAntigo = p.best; p.best = {}; p.mapa = 2; } // percursos novos: os tempos antigos ficam guardados a parte
  const cfgDef = { units: 0, fov: 0, shake: 1, blur: 1, scale: 100, auto: true, fps: false, map: true, board: true, abs: true, stab: true, help: true, manual: false, rumble: true, sens: 100, cam: 0, level: 1, damage: 1, line: false };
  const cfg = { ...cfgDef, ...read('cfg', {}) }, saveCfg = () => write('cfg', cfg);

  const lvl = (car, id) => p.parts[car]?.[id] || 0;
  const spec = car => {
    const s = { ...CARS[car].spec }; s.power *= 1 + .045 * lvl(car, 'motor'); s.grip *= 1 + .016 * lvl(car, 'pneus'); s.loose *= 1 + .035 * lvl(car, 'susp'); s.susp = lvl(car, 'susp') / 3; s.brake *= 1 + .035 * lvl(car, 'freios'); s.shift = 1 - .22 * lvl(car, 'cambio'); { const k = lvl(car, 'peso'); s.power *= 1 + .018 * k; s.turn *= 1 + .012 * k; s.brake *= 1 + .012 * k; } return s;
  };
  const bars = car => CARS[car].bars.map((b, i) => { const q = PARTS.find(x => x.bar === i); return clamp(b + lvl(car, q.id) * .8 + PARTS.reduce((a, x) => a + (x.plus === i ? lvl(car, x.id) * .3 : 0), 0), 0, 12) / 12; });
  const buyCar = i => { if (p.owned.includes(i) || p.credits < CARS[i].price) return false; p.credits -= CARS[i].price; p.owned.push(i); p.car = i; save(); return true; };
  const buyPart = (car, id) => { const q = PARTS.find(x => x.id === id), l = lvl(car, id); if (l > 2 || p.credits < q.price[l] || !p.owned.includes(car)) return false; p.credits -= q.price[l]; p.parts[car] = { ...p.parts[car], [id]: l + 1 }; save(); return true; };

  // campeonato: { round, pts: [voce, rivais...], res: [posicao em cada etapa] }
  const cupStart = i => { p.cup = i;  p.cups[i] = { round: 0, pts: [0, 0, 0, 0, 0, 0], res: [] }; save(); };
  const cupState = i => p.cups[i];
  const table = st => ['Você', ...DRIVERS].map((n, i) => ({ n, i, p: st ? st.pts[i] : 0 })).sort((a, b) => b.p - a.p || a.i - b.i);
  // order: indices dos pilotos (0 = voce) na ordem de chegada
  const cupResult = (i, order, keep) => {
    const c = CUPS[i], st = p.cups[i]; order.forEach((d, k) => { st.pts[d] += POINTS[k]; }); const pos = order.indexOf(0) + 1; st.res.push(pos); st.round++;
    const over = st.round >= c.rounds.length; if (over) delete st.dmg; else keep?.(); const out = { over, pos, final: 0, unlocked: -1, bonus: 0 };
    if (over) {
      out.final = table(st).findIndex(d => d.i === 0) + 1; const b = [6000, 3500, 2000][out.final - 1] || 0; out.bonus = Math.round(b * c.prize / 100) * 100; p.credits += out.bonus;
      if (out.final <= 3) { const t = 4 - out.final; if (t > p.trophies[i]) p.trophies[i] = t; if (i === p.open && i < CUPS.length - 1) { p.open = i + 1; out.unlocked = i + 1; } }
    }
    save(); return out;
  };
  // ------------------------------------------------------------ oficina: o dano passa de uma etapa para a outra da copa
  // 45 minutos de servico gratis entre as etapas; o que passar disso e hora extra, paga em creditos
  const FREE = 45, EXTRA = 30, r3 = v => Math.round(v * 1e3) / 1e3, wreck = {
    save: (c, i, car) => { const st = p.cups[i]; if (!st) return; const ev = c.dents.ev.slice().sort((a, b) => b.v - a.v).slice(0, 40).map(e => ['x', 'y', 'z', 'nx', 'ny', 'nz', 'd', 'r', 'v'].map(k => r3(e[k] || 0))), s = c.dents.s; (st.dmg ||= {})[car] = { ev, body: r3(s.F + s.B + s.L + s.R + s.T), weak: r3(c.weak || 0), pull: r3(c.pull || 0), loose: r3(c.loose || 0), crab: r3(c.crab || 0), lockL: r3(c.lockL || 0), lockR: r3(c.lockR || 0) }; },
    load: (c, i, car) => { const d = p.cups[i]?.dmg?.[car]; if (!d || !cfg.damage) return; for (const e of d.ev) { const [x, y, z, nx, ny, nz, dd, r, v] = e; c.dents.ev.push({ x, y, z, nx, ny, nz, d: dd, r, v, t: -1, lost: [], drop: false, glass: false, wx: 0, wz: 0 }); } const f = cfg.damage > 1 ? 1 : 0; c.base = { weak: d.weak * f, loose: d.loose * f, pull: d.pull, crab: d.crab, lockL: d.lockL, lockR: d.lockR }; c.dents.cut(1e9); c.injure(); },
    jobs: (i, car) => { const d = p.cups[i]?.dmg?.[car]; if (!d || !cfg.damage) return []; const m = (v, a, b) => Math.round((a + b * clamp(v, 0, 1)) / 5) * 5, out = [], pc = v => Math.max(1, Math.round(v * 100)) + '%';
      if (cfg.damage > 1) { if (d.weak > .004) out.push({ id: 'weak', name: 'Motor', text: `${pc(d.weak)} mais fraco`, min: m(d.weak / .3, 10, 35) }); if (d.loose > .004) out.push({ id: 'loose', name: 'Suspensão', text: `${pc(d.loose)} menos aderência`, min: m(d.loose / .12, 10, 25) }); }
      { const t = d.pull - (d.crab || 0), k = Math.max(d.lockL || 0, d.lockR || 0), v = Math.max(Math.abs(t) / .08, k / .42); if (v > .06) out.push({ id: 'pull', name: 'Direção', text: Math.abs(t) > .006 ? 'Puxa para a ' + (t > 0 ? 'esquerda' : 'direita') : 'O volante vira menos', min: m(v, 5, 15) }); }
      if (d.ev.length && d.body > .05) out.push({ id: 'body', name: 'Lataria', text: 'Amassados, vidros e faróis', min: m(d.body / 4, 10, 40) }); return out; },
    cost: (i, car, ids) => Math.max(0, wreck.jobs(i, car).filter(j => ids.includes(j.id)).reduce((a, j) => a + j.min, 0) - FREE) * EXTRA,
    // escolha sugerida: a mecanica primeiro, ate acabar o tempo gratis
    plan: (i, car) => { let t = FREE; return wreck.jobs(i, car).filter(j => j.min <= t && (t -= j.min, true)).map(j => j.id); },
    fix: (i, car, ids) => { const n = wreck.cost(i, car, ids), d = p.cups[i]?.dmg?.[car]; if (!d || n > p.credits) return false; p.credits -= n; for (const k of ids) if (k === 'body') { d.ev = []; d.body = 0; } else if (k === 'pull') d.pull = d.crab = d.lockL = d.lockR = 0; else d[k] = 0; save(); return true; }, FREE
  };
  const key = (stage, weather, rev) => stage + '-' + weather + (rev ? 'r' : '');
  // premio de uma corrida: posicao, volta limpa e dificuldade
  const pay = (pos, mult, clean, laps) => { const base = Math.round(PRIZE[pos - 1] * mult * (.6 + .2 * laps) / 10) * 10, cl = clean ? Math.round(400 * mult / 10) * 10 : 0; p.credits += base + cl; p.races++; if (pos === 1) p.wins++; save(); return { base, clean: cl }; };
  // ------------------------------------------------------------ desafio do dia: igual para todos, sorteado pela data
  const dayId = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), DAILY = [2500, 1600, 900, 500];
  const daily = () => { const id = dayId(), r = RALI.U.rng(id * 7 + 13); r(); r(); const stage = r() * 5 | 0, weather = r() * 5 | 0, rev = r() < .5, car = r() * 3 | 0, gap = r() < .5, s = p.daily, today = s.day === id; return { id, stage, weather, rev, car, gap, laps: 1, rivals: 5, level: 1, pos: today ? s.pos : 0, streak: s.streak || 0 }; };
  const tier = pos => pos ? DAILY[Math.min(pos, 4) - 1] : 0;
  // paga so a diferenca para o melhor resultado do dia; o prazo vale pela data em que a corrida comecou
  const dailyDone = (id, pos) => { const s = p.daily, was = s.day === id ? s.pos : 0, best = was ? Math.min(was, pos) : pos, add = tier(best) - tier(was); if (s.day !== id) { const y = new Date(id / 10000 | 0, (id / 100 | 0) % 100 - 1, id % 100 - 1); s.streak = s.day === dayId(y) ? (s.streak || 0) + 1 : 1; p.st.daily = (p.st.daily || 0) + 1; p.st.streak = Math.max(p.st.streak || 0, s.streak); } s.day = id; s.pos = best; p.credits += add; save(); return add; };

  // ------------------------------------------------------------ conquistas: [id, nome, o que fazer, quanto falta (feito, meta)]
  const golds = () => Object.keys(p.best).filter(k => { const m = /^(\d)-(\d)(r?)$/.exec(k); return m && p.best[k].t <= RALI.medals(+m[1], +m[2], !!m[3])[3]; }), PAYA = 500;
  const ACH = [
    ['fim', 'Bandeirada', 'Termine uma corrida', () => [p.races, 1]], ['win', 'Lugar mais alto', 'Vença uma corrida', () => [p.wins, 1]], ['win10', 'Colecionador', 'Vença 10 corridas', () => [p.wins, 10]], ['lenda', 'Lendário', 'Vença na dificuldade Lendário', () => [p.st.legend || 0, 1]],
    ['rally', 'Contra todos os relógios', 'Vença uma largada em intervalos', () => [p.st.rally || 0, 1]], ['limpa', 'Sem um arranhão', 'Faça 5 provas limpas', () => [p.st.clean || 0, 5]], ['lado', 'De lado', 'Segure uma derrapagem por 3 segundos', () => [p.st.driftMax || 0, 3]], ['ar', 'Asas para quê', 'Fique 1 segundo no ar', () => [p.st.jumpMax || 0, 1]],
    ['passa', 'Dá licença', 'Ultrapasse 50 vezes', () => [p.st.over || 0, 50]], ['larga', 'Pé no tempo', 'Acerte 10 largadas perfeitas', () => [p.st.perfect || 0, 10]], ['quebra', 'Vendaval', 'Derrube 100 objetos', () => [p.st.breaks || 0, 100]], ['neve', 'Urso-branco', 'Vença numa nevasca', () => [p.st.storm || 0, 1]],
    ['noite', 'Coruja', 'Vença 3 corridas à noite', () => [p.st.night || 0, 3]], ['ouro', 'Relojoeiro', 'Ganhe ouro em três lugares contra o relógio', () => [new Set(golds().map(k => k[0])).size, 3]], ['pintor', 'Do seu jeito', 'Compre 5 pinturas, rodas ou adesivos', () => [Object.keys(p.items).length, 5]], ['copas', 'Dono do pódio', 'Seja campeão das três copas', () => [p.trophies.filter(t => t === 3).length, 3]], ['garagem', 'Garagem cheia', 'Tenha os três carros', () => [p.owned.length, 3]],
    ['tudo', 'No talo', 'Leve um carro ao máximo em todas as peças', () => [Math.max(...p.owned.map(c => PARTS.reduce((a, q) => a + lvl(c, q.id), 0))), PARTS.length * 3]], ['dia7', 'Pontual', 'Corra o desafio do dia por 7 dias seguidos', () => [p.st.streak || 0, 7]]
  ];
  const award = () => { const out = ACH.filter(a => { if (p.ach[a[0]]) return false; const [v, m] = a[3](); return v >= m; }); out.forEach(a => { p.ach[a[0]] = 1; p.credits += PAYA; }); if (out.length) save(); return out; };

  RALI.P = { wreck, STYLE, form, daily, dailyDone, DAILY, ACH, PAYA, award, golds, stock: car => ({ ...CARS[car].spec, susp: 0 }), p, save, cfg, saveCfg, cfgDef, read, write, CARS, BARS, PARTS, CUPS, DRIVERS, POINTS, lvl, spec, bars, buyCar, buyPart, cupStart, cupState, cupResult, table, key, pay, reset: () => { try { Object.keys(localStorage).filter(k => k.startsWith('rali_')).forEach(k => delete localStorage[k]); } catch { } } };
})();
// tempos das medalhas: volta de referencia por etapa, corrigida pela aderencia do clima
(() => {
  const REF = [227, 228, 194, 158, 193], K = { dia: 1, tarde: 1, chuva: 1.08, noite: 1.01, neblina: 1.03 };
  RALI.medals = (s, w, rev) => { const r = REF[s] * (s === 1 && w === 2 ? 1.055 : K[RALI.WEATHER[w].id]); return [0, Math.round(r * 1.14), Math.round(r * 1.04), Math.round(r * .975)]; };
})();
