// Menus: telas, opcoes, garagem, resultados e navegacao por teclado, mouse ou controle.
(() => {
  const { clamp, time } = RALI.U;
  RALI.makeUI = api => {
    const { P, audio } = api, { p, cfg, CARS, CUPS, PARTS } = P, $ = id => document.getElementById(id), root = $('menu');
    const h = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const k in o) { const v = o[k]; if (v == null || v === false) continue; if (k === 'on') e.onclick = v; else if (k === 'html') e.innerHTML = v; else if (k === 'cls') e.className = v; else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); } kids.flat(9).forEach(c => c != null && c !== false && e.append(c)); return e; };
    const num = v => Math.round(v).toLocaleString('pt-BR'), cr = v => num(v) + ' cr';
    const go = (label, small, on, cls = '') => h('button', { cls: 'go ' + cls, on: () => { audio.start(); audio.ui('ok'); on(); } }, label, small ? h('small', {}, small) : null);
    const seg = (names, cur, on, label) => h('div', { cls: 'seg', role: 'group', 'aria-label': label }, names.map((n, i) => h('button', { 'aria-pressed': String(i === cur), on: () => { audio.start(); audio.ui('move'); on(i); } }, n)));
    const press = on => () => { audio.start(); audio.ui('ok'); on(); }, phrase = RALI.frase(), small = (t, on) => h('button', { on: press(on) }, t);
    const board = (ico, label, text, on) => { const b = h('button', { on: press(on) }, h('b', {}, label), h('small', {}, text)); b.insertAdjacentHTML('afterbegin', RALI.placa(ico)); return b; };
    const row = (label, ctl, hint) => h('div', { cls: 'row' }, h('div', { cls: 'rl' }, label, hint ? h('small', {}, hint) : null), ctl);
    const medalName = ['', 'Bronze', 'Prata', 'Ouro'];

    // ------------------------------------------------------------ pilha de telas
    let cur = null, stack = [], tab = 0, cupTab = p.cup, sel = { stage: RALI.STAGE.index, weather: RALI.LIGHT.index, rev: RALI.STAGE.rev, laps: 2, rivals: 5, gap: false, ...P.read('quick', {}) }, looking = p.car, bind = null; const SC = {};
    const keepFocus = f => { const list = () => [...root.querySelectorAll('button:not(:disabled),input')], i = list().indexOf(document.activeElement); f(); const l = list(); (l[i] || l[0])?.focus({ preventScroll: true }); };
    const draw = (first = true) => { const f = () => { root.className = 's-' + cur; root.replaceChildren(...[SC[cur]()].flat()); }; if (first) { f(); (root.querySelector('[data-first]') || root.querySelector('.tabs [aria-pressed=true]') || root.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true }); } else keepFocus(f); api.onScreen(cur, looking); };
    const open = (n, push = true) => { if (push && cur && cur !== n) stack.push(cur); cur = n; root.hidden = false; root.scrollTop = 0; draw(); };
    const close = () => { root.hidden = true; stack = []; cur = null; };
    const back = () => { if (bind) { bind = null; draw(false); return; } if (!cur || cur === 'home' || cur === 'results') return; audio.ui('back'); if (cur === 'garage') { looking = p.car; trial = null; spotk = ''; } const n = stack.pop(); if (n) open(n, false); else if (cur === 'pause') api.resume(); else open('home', false); };
    const head = (title, extra) => h('header', { cls: 'top' }, h('button', { cls: 'back', 'aria-label': 'Voltar', on: back, html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4L6 12L14 20M6 12H21"/></svg>' }), h('h2', {}, title), h('span', { html: RALI.filete() }), h('div', { cls: 'purse' }, extra ?? cr(p.credits)));

    SC.home = () => {
      const c = p.cup, st = p.cups[c], cup = CUPS[c], live = st && st.round < cup.rounds.length;
      const D = P.daily();
      return [
        h('header', { cls: 'logo', html: RALI.logo() }),
        h('nav', { cls: 'tail' },
          board('taca', 'Campeonato', live ? `${cup.name}, etapa ${st.round + 1} de ${cup.rounds.length}` : 'Três copas, da regional à dos campeões', () => { cupTab = live ? c : p.open; open('champ'); }),
          board('curva', 'Corrida rápida', 'Escolha o lugar, o clima e os rivais', () => open('quick')),
          board('relogio', 'Contra o relógio', 'Você, a pista e o seu fantasma', () => open('trial')),
          board('dia', 'Desafio do dia', D.pos ? `Melhor de hoje: ${D.pos}º lugar` : `${RALI.STAGES[D.stage].name}, ${RALI.weatherName(D.stage, D.weather).toLowerCase()}`, () => open('daily')),
          board('chave', 'Garagem', CARS[p.car].name + ', ' + cr(p.credits), () => { looking = p.car; open('garage'); })),
        h('footer', { cls: 'choque' }, h('span', { cls: 'hint' }, 'Setas e Enter escolhem. Esc volta. Funciona também com controle.'), h('p', {}, phrase), h('div', {}, small('Perfil', () => open('profile')), small('Opções', () => { tab = 0; open('options'); })))
      ];
    };

    const mapOf = (s, rev) => h('div', { cls: 'map', html: RALI.mapSVG(s, rev).svg });
    const stageCards = () => h('div', { cls: 'cards' }, RALI.STAGES.map((s, i) => h('button', { cls: 'stage st' + i, 'aria-pressed': String(i === sel.stage), 'data-first': i === sel.stage, on: () => { audio.start(); audio.ui('move'); sel.stage = i; keep(); } }, mapOf(i, sel.rev), h('b', {}, s.name), h('span', {}, s.place), h('small', {}, (RALI.trackLine(i).len / 1000).toFixed(1).replace('.', ',') + ' km · ' + s.surface.toLowerCase()))));
    const keep = () => { P.write('quick', sel); draw(false); };
    const common = () => [row('Clima', seg(RALI.WEATHER.map((_, i) => RALI.weatherName(sel.stage, i)), sel.weather, i => { sel.weather = i; keep(); }, 'Clima')), row('Sentido', seg(['Normal', 'Invertido'], sel.rev ? 1 : 0, i => { sel.rev = !!i; keep(); }, 'Sentido'))];
    const LEVELS = ['Fácil', 'Médio', 'Difícil', 'Lendário'];
    SC.quick = () => [head('Corrida rápida'), h('div', { cls: 'body' }, stageCards(), h('div', { cls: 'form' }, common(),
      row('Voltas', seg(['1', '2', '3', '5'], [1, 2, 3, 5].indexOf(sel.laps), i => { sel.laps = [1, 2, 3, 5][i]; keep(); }, 'Voltas')), row('Rivais', seg(['1', '3', '5'], [1, 3, 5].indexOf(sel.rivals), i => { sel.rivals = [1, 3, 5][i]; keep(); }, 'Rivais')),
      row('Largada', seg(['Todos juntos', 'Em intervalos'], sel.gap ? 1 : 0, i => { sel.gap = !!i; keep(); }, 'Largada'), 'Em intervalos, um carro sai a cada 7 segundos e vale o menor tempo.'),
      row('Dificuldade', seg(LEVELS, cfg.level, i => { cfg.level = i; P.saveCfg(); draw(false); }, 'Dificuldade')))), h('div', { cls: 'bar' }, go('Largar', null, () => api.race({ kind: 'race', ...sel, level: cfg.level })))];
    SC.trial = () => {
      const k = P.key(sel.stage, sel.weather, sel.rev), m = RALI.medals(sel.stage, sel.weather, sel.rev), b = p.best[k];
      return [head('Contra o relógio'), h('div', { cls: 'body' }, stageCards(), h('div', { cls: 'form' }, common(), h('div', { cls: 'medals' }, [3, 2, 1].map(q => h('div', { cls: 'medal m' + q + (b && b.t <= m[q] ? ' got' : '') }, h('i'), h('b', {}, medalName[q]), time(m[q]))), h('div', { cls: 'medal rec' }, h('b', {}, 'Seu recorde'), b ? time(b.t) : 'sem tempo')))),
        h('div', { cls: 'bar' }, go('Largar', null, () => api.race({ kind: 'trial', stage: sel.stage, weather: sel.weather, rev: sel.rev, laps: 99, rivals: 0, level: 1 })))];
    };

    SC.daily = () => {
      const d = P.daily(), c = CARS[d.car], tiers = [['1º', 0], ['2º', 1], ['3º', 2], ['Terminar', 3]], got = d.pos ? Math.min(d.pos, 4) - 1 : 9;
      return [head('Desafio do dia'), h('div', { cls: 'body narrow' }, h('p', { cls: 'lead' }, 'Uma prova nova a cada dia, com carro emprestado e sem peças. Tente quantas vezes quiser: vale o melhor resultado.'),
        h('div', { cls: 'day' }, mapOf(d.stage, d.rev), h('div', {}, h('h3', {}, RALI.STAGES[d.stage].name), h('p', {}, `${RALI.weatherName(d.stage, d.weather)}, ${d.rev ? 'sentido invertido' : 'sentido normal'}, 1 volta`), h('p', {}, `Carro: ${c.name}`), h('p', {}, d.gap ? 'Largada em intervalos: vale o menor tempo' : 'Todos largam juntos'))),
        h('div', { cls: 'medals four' }, tiers.map(([n, k]) => h('div', { cls: 'medal' + (k >= got ? ' got' : '') }, h('b', {}, n), cr(P.DAILY[k])))), h('p', { cls: 'lead' }, d.pos ? `Melhor de hoje: ${d.pos}º lugar. Dias seguidos: ${d.streak}.` : 'Você ainda não correu hoje.')),
        h('div', { cls: 'bar' }, go('Largar', null, () => api.race({ kind: 'race', stage: d.stage, weather: d.weather, rev: d.rev, laps: 1, rivals: 5, level: d.level, car: d.car, gap: d.gap, daily: d.id })))];
    };

    const n1 = v => (v || 0).toFixed(1).replace('.', ',');
    SC.profile = () => {
      const s = p.st, k = cfg.units ? 2.23694 : 3.6, n = P.ACH.filter(a => p.ach[a[0]]).length;
      const F = [['Corridas', num(p.races)], ['Vitórias', num(p.wins)], ['Pódios', num(s.podium || 0)], ['Distância', num(p.km) + ' km'], ['Provas limpas', num(s.clean || 0)], ['Ultrapassagens', num(s.over || 0)], ['Maior velocidade', Math.round((s.top || 0) * k) + (cfg.units ? ' mph' : ' km/h')], ['Maior derrapagem', n1(s.driftMax) + ' s'], ['Maior salto', n1(s.jumpMax) + ' s'], ['Objetos derrubados', num(s.breaks || 0)], ['Ouros contra o relógio', num(P.golds().length)], ['Desafios do dia', num(s.daily || 0)]];
      return [head('Perfil'), h('div', { cls: 'body' }, h('dl', { cls: 'nums' }, F.map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b)))), h('h3', {}, `Conquistas: ${n} de ${P.ACH.length}`), h('p', { cls: 'lead' }, `Cada uma rende ${cr(P.PAYA)}.`),
        h('div', { cls: 'achs' }, P.ACH.map(([id, name, text, f]) => { const ok = p.ach[id], [v, m] = f(), sec = id === 'lado' || id === 'ar'; return h('div', { cls: 'ach' + (ok ? ' on' : '') }, h('b', {}, name), h('span', {}, text), ok ? h('em', {}, 'Feita') : h('div', { cls: 'gauge' }, h('i', { style: `width:${Math.round(clamp(v / m, 0, 1) * 100)}%` })), ok ? null : h('small', {}, sec ? `${n1(v)} de ${m} s` : `${num(Math.min(v, m))} de ${m}`)); })))];
    };

    let shop = {};
    SC.champ = () => {
      const i = cupTab, c = CUPS[i], st = p.cups[i], locked = i > p.open, over = st && st.round >= c.rounds.length, r = st ? Math.min(st.round, c.rounds.length - 1) : 0;
      const tabs = h('div', { cls: 'tabs' }, CUPS.map((q, k) => h('button', { 'aria-pressed': String(k === i), cls: k > p.open ? 'lock' : '', on: () => { audio.ui('move'); cupTab = k; draw(false); } }, q.name, p.trophies[k] ? h('i', { cls: 'cupi m' + p.trophies[k], title: medalName[p.trophies[k]] }) : null)));
      const jobs = st && !over && !locked ? P.wreck.jobs(i, p.car) : [], K = i + '-' + (st?.round ?? 0) + '-' + p.car; if (shop.k !== K) shop = { k: K, ids: P.wreck.plan(i, p.car) }; const used = jobs.filter(j => shop.ids.includes(j.id)).reduce((a, j) => a + j.min, 0), extra = P.wreck.cost(i, p.car, shop.ids), poor = extra > p.credits;
      const run = () => { if (jobs.length && shop.ids.length && !P.wreck.fix(i, p.car, shop.ids)) return; if (extra) audio.ui('buy'); if (!st || over) P.cupStart(i); const s = p.cups[i], R = c.rounds[s.round]; p.cup = i; P.save(); api.race({ kind: 'cup', cup: i, stage: R[0], weather: R[1], rev: !!R[2], laps: R[3], gap: !!R[4], rivals: 5, level: c.level }); };
      return [head('Campeonato'), h('div', { cls: 'body' }, tabs, jobs.length ? null : h('p', { cls: 'lead' }, locked ? `Termine a ${CUPS[i - 1].name.replace('Campeonato', 'etapa anterior, o Campeonato')} entre os três primeiros para abrir.` : c.text),
        h('div', { cls: 'split' }, h('ol', { cls: 'rounds' }, c.rounds.map((R, k) => h('li', { cls: !locked && st && k === st.round ? 'now' : st && k < st.round ? 'past' : '' }, mapOf(R[0], !!R[2]), h('div', {}, h('b', {}, RALI.STAGES[R[0]].name), h('span', {}, `${RALI.weatherName(R[0], R[1])}, ${R[3]} ${R[3] > 1 ? 'voltas' : 'volta'}${R[2] ? ', invertido' : ''}${R[4] ? ', em intervalos' : ''}`)), h('strong', {}, st && st.res[k] ? st.res[k] + 'º' : '')))),
          h('table', { cls: 'pts' }, h('caption', {}, 'Classificação'), P.table(st).map((d, k) => h('tr', { cls: d.i === 0 ? 'me' : '' }, h('td', {}, k + 1 + 'º'), h('td', {}, d.n, d.i ? h('small', {}, P.STYLE[d.i].tag) : null), h('td', {}, String(d.p)))))),
        jobs.length ? h('section', { cls: 'shop' }, h('div', { cls: 'shoph' }, h('h3', {}, 'Oficina'), h('p', {}, `${CARS[p.car].name}: escolha o que a equipe conserta antes da largada.`), h('div', { cls: 'clock' + (extra ? ' over' : '') }, h('b', {}, `${used} de ${P.wreck.FREE} min`), h('span', {}, extra ? `Hora extra: ${cr(extra)}` : 'Dentro do tempo grátis'))),
          h('div', { cls: 'jobs' }, jobs.map(j => { const on = shop.ids.includes(j.id); return h('button', { 'aria-pressed': String(on), on: () => { audio.ui('move'); shop.ids = on ? shop.ids.filter(q => q !== j.id) : [...shop.ids, j.id]; draw(false); } }, h('b', {}, j.name), h('span', {}, j.text), h('em', {}, `${on ? 'Consertar' : 'Deixar assim'}, ${j.min} min`)); }))) : null),
        h('div', { cls: 'bar' }, st && !over && st.round > 0 ? h('button', { cls: 'go alt', on: () => { audio.ui('ok'); ask('Recomeçar a copa do zero? Os pontos desta tentativa somem.', 'Recomeçar', () => { P.cupStart(i); draw(); }); } }, 'Recomeçar copa') : null, locked ? h('button', { cls: 'go', disabled: true }, 'Fechado') : Object.assign(go(!st || over ? 'Começar copa' : `Correr etapa ${r + 1}`, poor ? 'Faltam créditos para a hora extra' : null, run), { disabled: poor }))];
    };

    const bar = v => h('div', { cls: 'gauge' }, h('i', { style: `width:${Math.round(v * 100)}%` }));
    // garagem: quatro abas. O que ainda nao foi comprado aparece no carro como prova, com o botao de comprar embaixo
    const E = RALI.ESTILO, ABAS = ['Pintura', 'Rodas', 'Adesivos', 'Peças'], PARTE = [['base', 'Lataria'], ['acc', 'Detalhe'], ['trim', 'Filete']]; let gt = 0, parte = 0, slot = 0, trial = null, spotk = '', late = 0;
    const wear = () => api.garage(looking, trial && p.owned.includes(looking) ? { ...P.look(looking), [trial.k]: trial.i } : P.look(looking)), put = (k, v) => { trial = null; P.setLook(looking, k, v); wear(); };
    const hsl = q => { const [r, g, b] = [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; return [d ? 60 * (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0, d ? d / (1 - Math.abs(2 * l - 1)) * 100 : 0, l * 100]; };
    const hex = (H, S, L) => { S /= 100; L /= 100; const f = n => { const k = (n + H / 30) % 12; return Math.round(255 * (L - S * Math.min(L, 1 - L) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
    const colors = (list, now, on, label) => h('div', { cls: 'paints', role: 'group', 'aria-label': label }, list.map(q => h('button', { 'aria-label': q[1], title: q[1], 'aria-pressed': String(q[0] === now), style: 'background:' + q[0], on: () => { audio.ui('move'); on(q[0]); draw(false); } })));
    const tiles = (g, k, thumb, cols) => { const L = P.look(looking), now = trial?.k === k ? trial.i : L[k]; return h('div', { cls: 'tiles', style: `--n:${cols}`, role: 'group', 'aria-label': E[g].name }, E[g].items.map((q, i) => { const own = P.owns(g, i); return h('button', { 'aria-pressed': String(now === i), cls: own ? '' : 'lock', on: () => { audio.ui('move'); if (own) put(k, i); else { trial = { g, k, i }; wear(); } draw(false); } }, thumb?.(i, L), h('b', {}, q[0]), own ? null : h('small', {}, q[1] ? cr(q[1]) : 'Prêmio')); })); };
    const wheel = (i, L) => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const c = cv.getContext('2d'), T = 6.2832, sp = (n, f) => { for (let k = 0; k < n; k++) { c.save(); c.rotate(k / n * T); f(k); c.restore(); } }, disc = (r, q) => { c.beginPath(); c.arc(0, 0, r, 0, T); c.fillStyle = q; c.fill(); }; c.translate(64, 64); const q = RALI.RIMC[L.rimc][0]; disc(62, '#0b0b0c'); disc(47, q); disc(42, '#1d1f21'); c.fillStyle = q;
      if (i === 0) sp(7, () => c.fillRect(-4, 0, 8, 44)); if (i === 1) sp(6, () => { c.fillRect(-9, 0, 6, 44); c.fillRect(3, 0, 6, 44); }); if (i === 2) sp(5, () => { c.beginPath(); c.moveTo(-13, 6); c.lineTo(-5, 44); c.lineTo(5, 44); c.lineTo(13, 6); c.fill(); }); if (i === 3) { disc(43, q); c.fillStyle = '#1d1f21'; sp(12, () => { c.beginPath(); c.arc(0, 32, 6, 0, T); c.fill(); }); } if (i === 4) { disc(43, q); c.fillStyle = '#1d1f21'; sp(8, () => { c.beginPath(); c.ellipse(0, 30, 6, 9, 0, 0, T); c.fill(); }); c.fillStyle = '#6d7276'; sp(10, () => { c.beginPath(); c.arc(0, 15, 2.6, 0, T); c.fill(); }); } disc(9, '#2c2f32'); disc(6, q); return cv; };
    const PAGE = [
      () => { const L = P.look(looking), k = PARTE[parte][0], v = hsl(L[k]), sl = (i, name, max, g) => { const r = h('input', { type: 'range', 'aria-label': name }); r.min = 0; r.max = max; r.step = max > 100 ? 4 : 2; r.value = v[i]; const pin = () => { r.style.setProperty('--g', g()); }; pin(); r.oninput = () => { v[i] = +r.value; bars.forEach(q => q[1]()); trial = null; cancelAnimationFrame(late); const q = hex(...v), c = looking; late = requestAnimationFrame(() => { P.setLook(c, k, q); wear(); }); }; r.onchange = () => audio.ui('move'); return [h('label', { cls: 'hue' }, h('span', {}, name), r), pin]; };
        const bars = []; bars.push(sl(0, 'Tom', 356, () => `linear-gradient(90deg,${[0, 60, 120, 180, 240, 300, 360].map(a => `hsl(${a} 85% 48%)`)})`), sl(1, 'Força', 100, () => `linear-gradient(90deg,${hex(v[0], 0, v[2])},${hex(v[0], 100, v[2])})`), sl(2, 'Luz', 96, () => `linear-gradient(90deg,#000,${hex(v[0], v[1], 50)},#fff)`));
        return [seg(PARTE.map(q => q[1]), parte, i => { parte = i; draw(false); }, 'Parte do carro'), colors(RALI.CORES, L[k], q => put(k, q), 'Cores'), h('div', { cls: 'hues' }, bars.map(q => q[0])), h('h4', {}, 'Acabamento'), tiles('fin', 'fin', null, 4), h('h4', {}, 'Desenho'), tiles('pat', 'pat', (i, L) => RALI.patThumb({ ...L, pat: i }), 4)]; },
      () => { const L = P.look(looking); return [h('h4', {}, 'Modelo'), tiles('rim', 'rim', wheel, 3), h('h4', {}, 'Cor da roda'), colors(RALI.RIMC, RALI.RIMC[L.rimc][0], q => { const keep = trial; P.setLook(looking, 'rimc', RALI.RIMC.findIndex(a => a[0] === q)); trial = keep; wear(); }, 'Cor da roda')]; },
      () => { const n = d => () => { p.num = (p.num - 1 + d + 99) % 99 + 1; spotk = 'num'; P.save(); audio.ui('move'); wear(); draw(false); }, set = v => { p.frase = v.trim().slice(0, 36); spotk = 'frase'; P.save(); wear(); draw(false); }, box = h('input', { type: 'text', 'aria-label': 'Frase do para-choque', maxLength: 36, spellcheck: false, value: '' }); box.value = p.frase; box.onfocus = () => { spotk = 'frase'; }; box.onchange = () => set(box.value);
        return [seg(RALI.SLOTS.map(q => q[1]), slot, i => { slot = i; trial = null; spotk = ''; wear(); draw(false); }, 'Lugar do adesivo'), tiles('stk', RALI.SLOTS[slot][0], i => RALI.stkThumb(i), 5), h('div', { cls: 'nf' }, h('h4', {}, 'Número'), h('div', { cls: 'number' }, h('button', { cls: 'arrow', 'aria-label': 'Diminuir número', on: n(-1) }, '−'), h('b', {}, String(p.num)), h('button', { cls: 'arrow', 'aria-label': 'Aumentar número', on: n(1) }, '+'))), h('h4', {}, 'Frase do para-choque'), h('div', { cls: 'phrase' }, box, h('button', { cls: 'buy', on: () => { audio.ui('move'); let f; do f = RALI.frase(); while (f === p.frase); set(f); } }, 'Sortear'))]; },
      () => { const B = P.bars(looking); return [h('div', { cls: 'stats' }, P.BARS.map((n, i) => [h('span', {}, n), bar(B[i])])), h('div', {}, PARTS.map(q => { const l = P.lvl(looking, q.id), cost = q.price[l]; return h('div', { cls: 'part' }, h('div', {}, h('b', {}, q.name), h('span', {}, q.text)), h('div', { cls: 'pips', role: 'img', 'aria-label': `Nível ${l} de 3` }, [0, 1, 2].map(k => h('i', { cls: k < l ? 'on' : '' }))), l > 2 ? h('em', {}, 'Máximo') : h('button', { cls: 'buy', 'aria-label': `${q.name} nível ${l + 1}, ${cr(cost)}`, disabled: p.credits < cost, on: () => { if (P.buyPart(looking, q.id)) { audio.ui('buy'); draw(false); } } }, cr(cost))); }))]; }
    ];
    const offer = () => { const q = E[trial.g].items[trial.i], miss = q[1] - p.credits; return h('div', { cls: 'offer' }, h('span', {}, h('b', {}, q[0]), q[3] ? q[2] + ' para ganhar.' : miss > 0 ? `Faltam ${cr(miss)}. Corra para ganhar.` : 'Vale para todos os seus carros.'), q[3] ? null : h('button', { cls: 'go', disabled: miss > 0, on: () => { const t = trial; if (P.buyItem(t.g, t.i)) { audio.ui('buy'); put(t.k, t.i); draw(false); } } }, 'Comprar por ' + cr(q[1]))); };
    SC.garage = () => {
      const c = CARS[looking], own = p.owned.includes(looking), B = P.bars(looking), step = d => { audio.ui('move'); trial = null; looking = (looking + d + CARS.length) % CARS.length; if (p.owned.includes(looking)) { p.car = looking; P.save(); } wear(); draw(false); };
      return [head('Garagem'), h('div', { cls: 'garage' },
        h('div', { cls: 'pick' }, h('button', { cls: 'arrow', 'aria-label': 'Carro anterior', on: () => step(-1) }, '‹'), h('div', {}, h('h3', {}, c.name), h('span', {}, c.kind)), h('button', { cls: 'arrow', 'aria-label': 'Próximo carro', on: () => step(1) }, '›')),
        own ? [h('div', { cls: 'tabs' }, ABAS.map((n, i) => h('button', { 'aria-pressed': String(i === gt), on: () => { audio.ui('move'); gt = i; trial = null; spotk = ''; wear(); draw(false); } }, n))), h('div', { cls: 'page' }, PAGE[gt]()), trial ? offer() : null]
          : [h('p', {}, c.text), h('div', { cls: 'stats' }, P.BARS.map((n, i) => [h('span', {}, n), bar(B[i])])), h('div', { cls: 'bar in' }, h('button', { cls: 'go', disabled: p.credits < c.price, on: () => { if (P.buyCar(looking)) { audio.ui('buy'); wear(); draw(); } } }, `Comprar por ${cr(c.price)}`, p.credits < c.price ? h('small', {}, `Faltam ${cr(c.price - p.credits)}. Corra para ganhar.`) : null))])];
    };
    // de onde a camera olha: angulo, distancia, altura, ponto ao longo do carro e altura do ponto
    const spot = () => !p.owned.includes(looking) || gt === 0 || gt === 3 ? [.75, 6.6, 1.25, 0, .30] : gt === 1 ? [1.15, 4.3, .55, .85, -.05] : spotk === 'num' ? [1.45, 4.6, .9, 0, .25] : spotk === 'frase' ? [2.95, 4.6, .8, -1.4, .2] : [[.30, 5.0, 2.3, .8, .3], [1.25, 3.9, .85, .55, .25], [1.80, 3.9, .85, -.5, .25], [2.75, 5.2, 2.9, -.6, .5]][slot];

    // ------------------------------------------------------------ opcoes
    const tog = (k, hint, label, after) => row(label, seg(['Não', 'Sim'], cfg[k] ? 1 : 0, i => { cfg[k] = !!i; P.saveCfg(); after?.(); draw(false); }, label), hint);
    const slide = (label, min, max, step, get, set, fmt, done) => { const o = h('output', {}, fmt(get())), i = h('input', { type: 'range', min: String(min), max: String(max), step: String(step), 'aria-label': label }); i.value = get(); const v = () => i.style.setProperty('--v', (i.value - min) / (max - min) * 100 + '%'); v(); i.oninput = () => { set(+i.value); o.textContent = fmt(+i.value); v(); }; if (done) i.onchange = done; return row(label, h('div', { cls: 'vol' }, i, o)); };
    const KEYN = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Espaço', ShiftLeft: 'Shift esq.', ShiftRight: 'Shift dir.', ControlLeft: 'Ctrl esq.', ControlRight: 'Ctrl dir.', Enter: 'Enter', Tab: 'Tab', Comma: ',', Period: '.' }, keyName = c => KEYN[c] || c.replace(/^Key|^Digit/, '').replace('Numpad', 'Num ');
    const TABS = ['Vídeo', 'Som', 'Direção', 'Teclas'];
    SC.options = () => {
      const T = [
        () => [row('Gráficos', seg(['Leve', 'Alto'], api.high ? 1 : 0, i => { if ((i === 1) !== api.high) ask('A troca recarrega o jogo' + (api.racing() ? ' e encerra esta corrida.' : '.'), 'Trocar', () => { P.write('gfx', i); api.reload(); }); }, 'Gráficos'), 'Leve desliga reflexos, luz entre as árvores e desfoque.'),
          slide('Resolução', 50, 150, 10, () => cfg.scale, v => { cfg.scale = v; P.saveCfg(); }, v => v + '%', () => api.video()), tog('auto', 'Baixa a resolução se a imagem engasgar.', 'Ajuste automático', api.video), tog('blur', null, 'Desfoque de movimento'),
          slide('Campo de visão', -10, 15, 1, () => cfg.fov, v => { cfg.fov = v; P.saveCfg(); }, v => (v > 0 ? '+' : '') + v + '°'), slide('Tremor da câmera', 0, 1, .1, () => cfg.shake, v => { cfg.shake = v; P.saveCfg(); }, v => Math.round(v * 100) + '%'), row('Tela cheia', seg(['Não', 'Sim'], document.fullscreenElement ? 1 : 0, i => { (i ? document.documentElement.requestFullscreen?.() : document.exitFullscreen?.())?.catch(() => { }); setTimeout(() => cur === 'options' && draw(false), 250); }, 'Tela cheia')), tog('fps', null, 'Mostrar quadros por segundo')],
        () => [...[['geral', 'Geral'], ['musica', 'Música'], ['motor', 'Motor'], ['ambiente', 'Ambiente'], ['efeitos', 'Efeitos'], ['voz', 'Voz do navegador']].map(([k, l]) => slide(l, 0, 100, 5, () => k === 'voz' && !audio.voice ? 0 : Math.round(audio.vol[k] * 100), v => audio.setVol(k, v / 100), v => v + '%', () => audio.sample(k))),
          row('Som', seg(['Desligado', 'Ligado'], audio.muted ? 0 : 1, i => { audio.mute(!i); draw(false); }, 'Som')), row('', h('button', { cls: 'plain', on: () => { audio.reset(); draw(false); } }, 'Restaurar volumes'))],
        () => [row('Câmbio', seg(['Automático', 'Manual'], cfg.manual ? 1 : 0, i => { cfg.manual = !!i; P.saveCfg(); draw(false); }, 'Câmbio')), tog('help', 'Corrige o volante quando a traseira sai.', 'Contraesterço assistido'), tog('stab', 'Segura o carro em linha.', 'Controle de estabilidade'), tog('abs', 'Impede as rodas de travar.', 'Freios ABS'), tog('line', 'Setas no chão: verde acelera, laranja alivia, vermelho freia.', 'Linha de freada'), row('Danos', seg(['Desligados', 'Leves', 'Completos'], cfg.damage, i => { cfg.damage = i; P.saveCfg(); draw(false); }, 'Danos'), 'O carro amassa, perde peças e a direção muda conforme o lugar da batida. Em Completos o efeito dobra e a batida forte também tira motor e aderência.'),
          slide('Sensibilidade da direção', 60, 150, 10, () => cfg.sens, v => { cfg.sens = v; P.saveCfg(); }, v => v + '%'), tog('rumble', null, 'Vibração do controle'), row('Velocidade em', seg(['km/h', 'mph'], cfg.units, i => { cfg.units = i; P.saveCfg(); draw(false); }, 'Unidade')), tog('board', null, 'Mostrar classificação'), tog('map', null, 'Mostrar mapa')],
        () => [h('div', { cls: 'keys' }, api.ACTIONS.map(([id, name]) => [h('span', {}, name), h('button', { cls: 'key' + (bind === id ? ' wait' : ''), on: () => { bind = id; audio.ui('move'); draw(false); } }, bind === id ? 'Aperte uma tecla' : api.keys()[id].map(keyName).join('  ou  '))])), row('', h('button', { cls: 'plain', on: () => { api.resetKeys(); draw(false); } }, 'Restaurar teclas')),
          h('p', { cls: 'lead' }, 'No controle: gatilhos aceleram e freiam, A é o freio de mão, X e B trocam marcha, Y muda a câmera, Select volta à pista e o direcional para baixo volta no tempo.')]
      ];
      return [head('Opções', ''), h('div', { cls: 'body narrow' }, h('div', { cls: 'tabs' }, TABS.map((n, i) => h('button', { 'aria-pressed': String(i === tab), on: () => { audio.start(); audio.ui('move'); tab = i; draw(false); } }, n))), h('div', { cls: 'form' }, T[tab]()), tab === 0 ? h('button', { cls: 'plain warn', on: () => ask('Apagar todo o progresso, carros, recordes e opções? Isso não tem volta.', 'Apagar tudo', () => { P.reset(); api.reload(true); }) }, 'Apagar progresso') : null)];
    };

    // ------------------------------------------------------------ pausa, resultado e perguntas
    SC.pause = () => h('div', { cls: 'sheet' }, h('h2', {}, 'Pausa'), h('span', { cls: 'fl', html: RALI.filete() }), h('p', { cls: 'lead' }, api.stageLine()), go('Continuar', null, api.resume), go('Recomeçar', null, api.again, 'alt'), go('Modo foto', null, api.photo, 'alt'), go('Opções', null, () => open('options'), 'alt'), go(api.kind() === 'trial' ? 'Encerrar' : 'Abandonar', null, api.quit, 'alt'));
    let res = null; const results = r => { res = r; stack = []; cur = 'results'; root.hidden = false; draw(); };
    SC.results = () => {
      const r = res, W = r.win ? 'Vitória!' : r.kind === 'trial' ? 'Fim do treino' : r.pos + 'º lugar';
      return [h('div', { cls: 'wide' }, h('h2', {}, W), h('p', { cls: 'lead' }, r.line),
        r.rows ? h('table', { cls: 'res' }, r.rows.map(q => h('tr', { cls: q.me ? 'me' : '' }, h('td', {}, q.pos + 'º'), h('td', {}, q.name), h('td', {}, q.time), r.kind === 'cup' ? h('td', {}, '+' + q.pts) : null))) : null,
        h('dl', { cls: 'facts' }, r.facts.map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)])),
        r.news ? h('p', { cls: 'news' }, r.news) : null, r.ach?.length ? h('p', { cls: 'news' }, `${r.ach.length > 1 ? 'Conquistas' : 'Conquista'}: ${r.ach.map(a => a[1]).join(', ')} (+${cr(r.ach.length * P.PAYA)})`) : null,
        h('div', { cls: 'btns' }, r.next ? go(r.next[0], null, r.next[1]) : go('Correr de novo', null, api.again), r.replay ? go('Ver replay', null, api.replay, 'alt') : null, r.next && r.kind !== 'cup' ? go('Correr de novo', null, api.again, 'alt') : null, go('Menu', null, api.quit, 'alt'))), h('footer', { cls: 'choque' }, h('span'), h('p', {}, r.say ??= RALI.frase()), h('span'))];
    };
    let askEl = null; const ask = (text, yes, f) => { const was = document.activeElement, end = () => { askEl.remove(); askEl = null; was?.focus?.({ preventScroll: true }); }; askEl = h('div', { cls: 'ask', role: 'dialog', 'aria-label': text }, h('div', { cls: 'sheet' }, h('p', {}, text), h('div', { cls: 'btns' }, h('button', { cls: 'go', on: () => { end(); audio.ui('ok'); f(); } }, yes), h('button', { cls: 'go alt', on: () => { audio.ui('back'); end(); } }, 'Cancelar')))); askEl.end = end; document.body.append(askEl); askEl.querySelectorAll('button')[1].focus(); };

    // ------------------------------------------------------------ navegacao
    const box = () => askEl || (root.hidden ? null : root);
    const move = (dx, dy) => {
      const b = box(); if (!b) return false; const l = [...b.querySelectorAll('button:not(:disabled),input')].filter(e => e.offsetParent !== null), a = document.activeElement; if (!l.includes(a)) { l[0]?.focus(); return true; }
      if (a.type === 'range' && dx) { a.value = +a.value + dx * +a.step; a.dispatchEvent(new Event('input')); a.dispatchEvent(new Event('change')); return true; }
      const r = a.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let best = null, bd = 1e9;
      for (const e of l) { if (e === a) continue; const q = e.getBoundingClientRect(), ox = Math.max(q.left - r.right, r.left - q.right, 0), oy = Math.max(q.top - r.bottom, r.top - q.bottom, 0), gx = q.left + q.width / 2 - cx, gy = q.top + q.height / 2 - cy; const f = dx ? gx * dx : gy * dy; if (f <= 2 || (dx ? oy > 2 : oy <= 0 && Math.abs(gy) < 6)) continue; const d = dx ? Math.max(ox, 0) + Math.abs(gy) * 2 : oy + ox * 2 + Math.abs(gx) * .08; if (d < bd) { bd = d; best = e; } }
      if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); audio.ui('move'); } return true;
    };
    const key = e => { // devolve true quando a tecla foi usada pelo menu
      if (bind && !root.hidden) { e.preventDefault(); if (e.code !== 'Escape') api.setKey(bind, e.code); bind = null; draw(false); return true; }
      if (!box()) return false; { const a = document.activeElement; if (a?.type === 'text' && !/^Arrow(Up|Down)$/.test(e.code)) { if (/Enter|Escape/.test(e.code)) { e.preventDefault(); a.blur(); } return true; } } const D = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code]; if (D) { e.preventDefault(); move(...D); return true; }
      if (e.code === 'Escape' || e.code === 'Backspace') { e.preventDefault(); if (askEl) { askEl.end(); audio.ui('back'); } else back(); return true; } return ['Enter', 'Space', 'Tab'].includes(e.code);
    };
    const pad = {}; const gamepad = gp => { if (!box() || !gp) return; if (cur === 'garage' && Math.abs(gp.axes[2] || 0) > .2) api.turn(gp.axes[2] * .035); const b = i => gp.buttons[i]?.pressed, ax = gp.axes, now = performance.now(), D = { u: b(12) || ax[1] < -.6, d: b(13) || ax[1] > .6, l: b(14) || ax[0] < -.6, r: b(15) || ax[0] > .6 }, V = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
      for (const k in D) { if (!D[k]) pad[k] = 0; else if (!pad[k]) { pad[k] = now + 380; move(...V[k]); } else if (now > pad[k]) { pad[k] = now + 120; move(...V[k]); } }
      if (b(0) && !pad.a) document.activeElement?.click?.(); if (b(1) && !pad.b) askEl ? askEl.end() : back(); pad.a = b(0); pad.b = b(1); };
    root.addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b && !b.contains(e.relatedTarget)) b.classList.contains('go') && audio.ui('move'); });
    return { open, close, back, key, gamepad, results, spot, draw: () => cur && draw(false), screen: () => root.hidden ? null : cur, busy: () => !!box(), hide: v => { root.hidden = v; }, cup: i => { cupTab = i; } };
  };
})();
