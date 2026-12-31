// Customizacao: catalogo de pinturas, rodas e adesivos, desenhos da lataria e rodas feitas por codigo.
(() => {
  const P = RALI.P, p = P.p, { rng } = RALI.U;
  // cada grupo: itens [nome, preco]. Comprou uma vez, vale para os tres carros
  const G = {
    fin: { name: 'Acabamento', items: [['Brilhante', 0], ['Metálico', 1200], ['Fosco', 1500], ['Perolado', 2500]] },
    pat: { name: 'Desenho', items: [['Da equipe', 0], ['Lisa', 0], ['Faixas duplas', 800], ['Losangos', 1200], ['Carroceria', 2000], ['Lascas', 1500], ['Xadrez', 1000], ['Guará', 0, 'Suba ao pódio do Campeonato Nacional', () => p.trophies[1] > 0]] },
    rim: { name: 'Rodas', items: [['Sete raios', 0], ['Seis raios', 1000], ['Estrela', 1300], ['Cascalho', 1000], ['Caminhão', 1500]] },
    stk: { name: 'Adesivo', items: [['Nenhum', 0], ['Brasa', 0], ['Torrão', 0], ['Serra Azul', 0], ['Ferraço', 300], ['Café Ladeira', 300], ['Óleo Bruma', 300], ['Rádio Estrada', 300], ['Losango', 400], ['Estrela', 500], ['Raio', 600], ['Chamas', 900], ['Caveira de boi', 1200], ['Campeão', 0, 'Vença uma copa', () => p.trophies.some(t => t === 3)]] }
  };
  const CORES = [['#0b3fa8', 'Azul'], ['#17324f', 'Azul-marinho'], ['#4aa3d8', 'Azul-claro'], ['#0d7f8c', 'Turquesa'], ['#0f5c38', 'Verde'], ['#0f8a4a', 'Verde-bandeira'], ['#8db63c', 'Verde-limão'], ['#f5c518', 'Amarelo'], ['#e9b90c', 'Ouro'], ['#e86a0c', 'Laranja'], ['#c4150f', 'Vermelho'], ['#5a1020', 'Vinho'], ['#d6428a', 'Rosa'], ['#5b2d8e', 'Roxo'], ['#5b3a22', 'Marrom'], ['#b9a888', 'Areia'], ['#eceae2', 'Branco'], ['#8f979c', 'Prata'], ['#4a4f54', 'Grafite'], ['#141416', 'Preto']];
  const RIMC = [['#b9bcc0', 'Prata', .75], ['#17181a', 'Preto', .3], ['#eceae2', 'Branco', .15], ['#c8932a', 'Dourado', .8], ['#b5220f', 'Vermelho', .3], ['#e86a0c', 'Laranja', .3], ['#1f56a8', 'Azul', .35], ['#0f8a4a', 'Verde', .3]];
  // lugares de adesivo na lataria
  const SLOTS = [['hood', 'Capô'], ['fender', 'Para-lama'], ['door', 'Porta de trás'], ['roof', 'Teto']];

  // ------------------------------------------------------------ o que o jogador escolheu
  const base = car => { const q = RALI.PAINTS[p.paint[car]] || RALI.PAINTS[0]; return { base: q[0], acc: q[1], trim: '#e7e5e0', fin: 0, pat: 0, rim: 0, rimc: 0, hood: 0, fender: 3, door: 2, roof: 1 }; };
  P.look = car => ({ ...base(car), ...p.look[car] });
  P.setLook = (car, k, v) => { p.look[car] = { ...p.look[car], [k]: v }; P.save(); };
  P.owns = (g, i) => { const q = G[g].items[i]; return q[3] ? q[3]() : !q[1] || !!p.items[g + i]; };
  P.buyItem = (g, i) => { const n = G[g].items[i][1]; if (P.owns(g, i) || G[g].items[i][3] || p.credits < n) return false; p.credits -= n; p.items[g + i] = 1; P.save(); return true; };

  Object.assign(RALI, { ESTILO: G, CORES, RIMC, SLOTS });

  // rivais: cada piloto tem a sua cara. A cor muda so se ficar parecida demais com a do jogador
  const RIV = [null,
    { base: '#c4150f', acc: '#f4efe2', trim: '#14110e', pat: 2, rim: 2, rimc: 2, door: 6, hood: 10, frase: 'Reta é descanso, curva é conversa' }, { base: '#eceae2', acc: '#0f8a4a', trim: '#0f5c38', pat: 0, rim: 3, rimc: 1, door: 5, frase: 'Carro limpo não tem história' },
    { base: '#0f5c38', acc: '#f2c21a', trim: '#e7e5e0', pat: 4, rim: 4, rimc: 3, door: 7, hood: 12, frase: 'Devagar eu vou na volta' }, { base: '#1b1c20', acc: '#ff5a1a', trim: '#8f979c', pat: 5, rim: 1, rimc: 5, fin: 2, door: 4, hood: 9, frase: 'Não me siga, também estou perdido' }, { base: '#e86a0c', acc: '#17324f', trim: '#f4efe2', pat: 6, rim: 0, rimc: 2, door: 2, roof: 11, frase: 'Quem tem freio volta para contar' }], SPARE = [['#0d7f8c', '#f4efe2'], ['#5a1020', '#eadfc8'], ['#e9b90c', '#141414']];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), near = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])) < 95;
  RALI.rivalLook = (i, mine) => { const r = { ...base(0), ...RIV[i] }; if (near(r.base, mine)) { const q = SPARE.find(s => !near(s[0], mine) && !RIV.some(o => o && near(o.base, s[0]))) || SPARE[i % 3]; r.base = q[0]; r.acc = q[1]; } return r; };

  // ------------------------------------------------------------ desenhos: metade de cima e a lateral, metade de baixo o teto e o capo, e uma tira para a frase
  // lateral em (comprimento, altura); de cima em (comprimento, distancia do meio). Medidas em metros
  const VOL = 'M14 0C30 -17 62 -19 78 -5C90 6 82 19 70 16C61 13 63 3 71 5M34 -11C46 -4 60 6 98 3C122 1 138 -4 160 0', LEAF = 'M52 -15C58 -27 72 -29 84 -24C76 -17 64 -13 52 -15ZM92 4C104 -6 118 -9 130 -5C120 2 106 6 92 4ZM40 -3C44 8 54 14 64 13';
  const dia = (c, x, y, a, b) => { c.beginPath(); c.moveTo(x - a, y); c.lineTo(x, y - b); c.lineTo(x + a, y); c.lineTo(x, y + b); c.closePath(); };
  const ART = [() => { }, () => { },
    (c, L, top) => { const st = (a, b, q) => { c.fillStyle = q; c.fillRect(-2.2, a, 4.4, b - a); }; if (top) { st(.075, .37, L.trim); st(.095, .35, L.acc); } else { st(.30, .475, L.trim); st(.30, .455, L.acc); } },
    (c, L, top) => { for (let i = -4; i < 5; i++) { const x = i * .56 + .1, y = top ? 0 : .60, a = .27, b = top ? .30 : .25; dia(c, x, y, a, b); c.fillStyle = L.trim; c.fill(); dia(c, x, y, a * .88, b * .88); c.fillStyle = L.acc; c.fill(); dia(c, x, y, a * .42, b * .42); c.fillStyle = L.base; c.fill(); dia(c, x + .28, y, .045, .05); c.fillStyle = L.acc; c.fill(); if (top) { dia(c, x + .28, .33, .14, .15); c.fill(); } } },
    (c, L, top) => { // filetes de carroceria de caminhao e a faixa refletiva na soleira
      const vol = (x, y, k, f, r = 0) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(k * f, top ? k : -k); c.lineCap = 'round'; c.strokeStyle = L.acc; c.lineWidth = 6; c.stroke(new Path2D(VOL)); c.fillStyle = L.trim; c.fill(new Path2D(LEAF)); c.restore(); }, ln = (y, h, q, a = -2.2, b = 2.2) => { c.fillStyle = q; c.fillRect(a, y, b - a, h); };
      if (top) { vol(1.42, .055, .0036, 1, Math.PI / 2); dia(c, 1.42, 0, .085, .085); c.fillStyle = L.acc; c.fill(); dia(c, 1.42, 0, .045, .045); c.fillStyle = L.trim; c.fill(); vol(-.35, .055, .0036, 1, Math.PI / 2); ln(.66, .016, L.acc, .9, 1.9); }
      else { ln(.895, .012, L.acc); ln(.872, .006, L.trim); for (let i = -12; i < 13; i++) { c.fillStyle = i & 1 ? '#c4150f' : '#efeadd'; c.fillRect(i * .18, .345, .18, .055); } ln(.412, .010, L.acc); vol(-.98, .80, .0036, -1); vol(.86, .80, .0036, 1); } },
    (c, L, top) => { const r = rng(top ? 91 : 37); for (let i = 0; i < 17; i++) { const x = -2.1 + i * .25 + r() * .1, w = .16 + r() * .34, y0 = top ? -.05 : .1, y1 = top ? 1.05 : 1.05, k = .25 + r() * .5, a = r(), up = i & 1; c.fillStyle = a < .55 ? L.acc : a < .8 ? L.trim : '#101113'; c.beginPath(); c.moveTo(x, up ? y0 : y1); c.lineTo(x + w, up ? y0 : y1); c.lineTo(x - .30 + r() * .2, up ? y0 + (y1 - y0) * k : y1 - (y1 - y0) * k); c.fill(); } },
    (c, L, top) => { const s = .115; for (let i = 0; i < 40; i++) for (let j = 0; j < 10; j++) { if ((i + j) & 1) continue; const x = -2.15 + i * s, k = Math.min(1, Math.max(0, (.62 - x) / 1.5)); if (k <= .05) continue; const q = s * Math.min(1, k * 1.25), y = (top ? 0 : .10) + j * s; c.fillStyle = L.acc; c.fillRect(x + (s - q) / 2, y + (s - q) / 2, q, q); } },
    (c, L, top) => { // guara: patas pretas, garras e a cara no capo
      if (top) { c.save(); c.translate(1.40, 0); c.rotate(Math.PI / 2); c.scale(.0046, -.0046); for (const [d, f] of RALI.LOBO) { c.fillStyle = f; c.fill(new Path2D(d)); } c.restore(); }
      else { const r = rng(12); c.fillStyle = '#0d0c0b'; c.beginPath(); c.moveTo(-2.2, 0); c.lineTo(-2.2, .50); for (let x = -2.2; x < 2.2; x += .11) { c.lineTo(x + .045, .52 + r() * .09); c.lineTo(x + .11, .42 + r() * .03); } c.lineTo(2.2, 0); c.fill(); }
      c.fillStyle = L.acc; for (let i = 0; i < 4; i++) { const x = -1.98 + i * .23, y = top ? .30 : .98, h = top ? .60 : -.42; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + .20, y + h * .4, x + .34, y + h); c.quadraticCurveTo(x + .09, y + h * .55, x, y); c.fill(); } }
  ];
  // adesivos: 512 x 256, com contorno escuro de recorte
  const TXT = 'Boleia,Bahnschrift,sans-serif', pill = (c, bg, fg, a, b, sz = 104) => { c.fillStyle = '#100e0c'; c.beginPath(); c.roundRect(10, 30, 492, 196, 30); c.fill(); c.fillStyle = bg; c.beginPath(); c.roundRect(20, 40, 472, 176, 22); c.fill(); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${sz}px ${TXT}`; c.fillText(a, 256, b ? 112 : 136, 430); if (b) { c.font = `600 38px Bahnschrift,sans-serif`; c.fillText(b, 256, 184, 430); } };
  const cutout = (c, path, fill, w = 18) => { c.lineJoin = 'round'; c.strokeStyle = '#100e0c'; c.lineWidth = w; c.stroke(path); c.fillStyle = fill; c.fill(path); };
  const STK = [() => { }, c => RALI.emblem(c, 256, 128, 122), c => pill(c, '#c8201a', '#f4efe2', 'TORRÃO', 'pneus de terra'), c => pill(c, '#1b4f9c', '#ffffff', 'Serra Azul', 'água mineral', 88), c => pill(c, '#f2c21a', '#16181b', 'ferraço', 'ferramentas'), c => pill(c, '#3a2115', '#f0d9b0', 'Café Ladeira', 'torrado no fogo', 78), c => pill(c, '#e8681a', '#ffffff', 'ÓLEO BRUMA', 'motores limpos', 84), c => pill(c, '#0f8a4a', '#ffffff', 'Rádio Estrada', '98,7 FM', 74),
    c => { for (const [x, r, q] of [[256, 118, '#100e0c'], [256, 106, '#ffbf1f'], [256, 84, '#100e0c'], [256, 74, '#d4301c']]) { dia(c, x, 128, r, r); c.fillStyle = q; c.fill(); } c.fillStyle = '#fff4da'; c.font = '76px ' + TXT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('RB', 256, 135); for (const x of [92, 420]) { dia(c, x, 128, 52, 52); c.fillStyle = '#100e0c'; c.fill(); dia(c, x, 128, 40, 40); c.fillStyle = '#ffbf1f'; c.fill(); } },
    c => { const a = new Path2D(); for (let i = 0; i < 10; i++) { const r = i & 1 ? 46 : 112, t = i / 10 * 6.2832 - 1.5708; a.lineTo(256 + Math.cos(t) * r, 134 + Math.sin(t) * r); } a.closePath(); cutout(c, a, '#ffbf1f'); const b = new Path2D(); for (let i = 0; i < 10; i++) { const r = i & 1 ? 24 : 60, t = i / 10 * 6.2832 - 1.5708; b.lineTo(256 + Math.cos(t) * r, 134 + Math.sin(t) * r); } b.closePath(); c.fillStyle = '#d4301c'; c.fill(b); for (const [x, w] of [[20, 110], [382, 110]]) for (let k = 0; k < 3; k++) { c.fillStyle = '#100e0c'; c.fillRect(x, 86 + k * 34, w, 20); c.fillStyle = k & 1 ? '#d4301c' : '#fff4da'; c.fillRect(x + 4, 90 + k * 34, w - 8, 12); } },
    c => { cutout(c, new Path2D('M500 40L250 74L300 112L150 118L196 150L12 214L262 184L222 150L352 142L312 108Z'), '#ffbf1f'); c.fillStyle = '#fff4da'; c.fill(new Path2D('M452 54L286 82L330 108L196 126L232 146L96 190L250 170L206 144L322 134L290 102Z')); },
    c => { const f = (k, q) => { const g = new Path2D('M506 40C420 30 380 66 330 52C356 82 330 96 276 84C300 112 262 124 196 108C224 132 180 146 92 134C132 158 90 172 8 170C110 196 180 184 230 198C300 216 420 226 506 218Z'); c.save(); c.translate(506, 130); c.scale(k, k * .94); c.translate(-506, -130); if (k === 1) cutout(c, g, q); else { c.fillStyle = q; c.fill(g); } c.restore(); }; f(1, '#d4301c'); f(.78, '#f0761a'); f(.52, '#ffbf1f'); },
    c => { cutout(c, new Path2D('M256 60C226 60 206 66 194 78C150 76 112 60 92 18C70 62 100 112 176 116C182 134 196 142 204 152L222 214C228 240 284 240 290 214L308 152C316 142 330 134 336 116C412 112 442 62 420 18C400 60 362 76 318 78C306 66 286 60 256 60Z'), '#f0e6d0', 16); c.fillStyle = '#100e0c'; for (const s of [1, -1]) { c.beginPath(); c.ellipse(256 + s * 32, 124, 15, 19, s * .5, 0, 7); c.fill(); c.beginPath(); c.ellipse(256 + s * 11, 206, 5, 13, s * -.25, 0, 7); c.fill(); } dia(c, 256, 92, 11, 17); c.fillStyle = '#d4301c'; c.fill(); },
    c => { c.fillStyle = '#100e0c'; c.beginPath(); c.roundRect(10, 44, 492, 168, 84); c.fill(); c.fillStyle = '#ffbf1f'; c.beginPath(); c.roundRect(20, 54, 472, 148, 74); c.fill(); c.fillStyle = '#0b5d3f'; c.beginPath(); c.roundRect(32, 66, 448, 124, 62); c.fill(); c.fillStyle = '#ffbf1f'; c.font = '86px ' + TXT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CAMPEÃO', 256, 136, 390); }
  ];
  RALI.stkThumb = i => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const c = cv.getContext('2d'); c.scale(.25, .25); STK[i](c); return cv; };
  const EXT = 4.3, OFF = 2.15;
  RALI.drawLook = (c, w, h, L, frase) => {
    const k = w / 2048, sx = w / EXT; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = L.base; c.fillRect(0, 0, w, h);
    c.save(); c.beginPath(); c.rect(0, 0, w, 448 * k); c.clip(); c.setTransform(sx, 0, 0, -448 * k / .85, OFF * sx, 448 * k / .85); ART[L.pat](c, L, false); c.restore();
    c.save(); c.beginPath(); c.rect(0, 448 * k, w, 448 * k); c.clip(); c.setTransform(sx, 0, 0, 430 * k, OFF * sx, (448 + 13) * k); ART[L.pat](c, L, true); c.restore();
    c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 896, 2048, 128); const t = (frase || '').toUpperCase(); if (t) { c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '100px Boleia,Bahnschrift,sans-serif'; const m = c.measureText(t).width, f = Math.min(1.36, 1940 / m); c.setTransform(k * f, 0, 0, k * Math.min(1, f * 1.5), 1024 * k, 966 * k); c.fillText(t, 0, 0); }
    c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 1024, 2048, 256); SLOTS.forEach(([id], i) => { c.save(); c.beginPath(); c.rect(i * 512, 1024, 512, 256); c.clip(); c.translate(i * 512 + 6, 1027); c.scale(.977, .977); STK[L[id]]?.(c); c.restore(); }); c.setTransform(1, 0, 0, 1, 0, 0);
  };
  // miniatura do desenho para o botao: o carro visto de lado, so a pintura
  RALI.patThumb = L => { const cv = document.createElement('canvas'); cv.width = 176; cv.height = 72; const c = cv.getContext('2d'); c.fillStyle = L.base; c.fillRect(0, 0, 176, 72); c.setTransform(41, 0, 0, -84, 88, 84); if (L.pat) { c.save(); ART[L.pat](c, L, false); c.restore(); } else { c.fillStyle = L.trim; const e = (d, q) => { c.fillStyle = q; c.beginPath(); c.moveTo(-2.2, .82 + d); c.bezierCurveTo(-1, .8 + d, -.4, .40 + d, 2.2, .34 + d); c.lineTo(2.2, 0); c.lineTo(-2.2, 0); c.fill(); }; e(.03, L.trim); e(0, L.acc); } return cv; };

  // ------------------------------------------------------------ geometria: junta caixas, tornos e recortes numa malha so
  RALI.merge = (THREE, list) => {
    let n = 0; const A = list.map(g => g.index ? g.toNonIndexed() : g); A.forEach(g => n += g.attributes.position.count); const P3 = new Float32Array(n * 3), N3 = new Float32Array(n * 3), U = new Float32Array(n * 2), I = new Uint32Array(n); let o = 0;
    for (const g of A) { P3.set(g.attributes.position.array, o * 3); N3.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; } for (let i = 0; i < n; i++) I[i] = i;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P3, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N3, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
  };
  const rims = {};
  RALI.rimGeo = (THREE, style) => {
    if (!style) return null; if (rims[style]) return rims[style]; const w = .115, V2 = THREE.Vector2, TAU = Math.PI * 2, out = [];
    const lathe = (pts, n) => { const g = new THREE.LatheGeometry(pts.map(q => new V2(q[0], q[1])), n); g.rotateZ(-Math.PI / 2); return g; }; // o eixo Y do torno vira +X
    const barrel = lathe([[.225, -w + .010], [.192, -w + .03], [.200, w - .035], [.208, w - .010], [.222, w + .002], [.232, w - .002], [.228, w - .012]], 40); out.push(barrel);
    const s = new THREE.Shape(); s.absarc(0, 0, .211, 0, TAU, false); const hole = pts => { const q = new THREE.Path(); q.setFromPoints(pts.map(a => new V2(a[0], a[1]))); s.holes.push(q); };
    // janela entre dois raios: arcos por dentro e por fora, com folga dos lados
    const win = (a, r0, r1, half0, half1) => { const q = []; for (let i = 0; i <= 6; i++) { const t = a - half1 + i / 6 * half1 * 2; q.push([Math.cos(t) * r1, Math.sin(t) * r1]); } for (let i = 0; i <= 4; i++) { const t = a + half0 - i / 4 * half0 * 2; q.push([Math.cos(t) * r0, Math.sin(t) * r0]); } hole(q); }, round = (a, r, q) => { const o = []; for (let i = 0; i < 14; i++) { const t = i / 14 * TAU; o.push([Math.cos(a) * r + Math.cos(t) * q, Math.sin(a) * r + Math.sin(t) * q]); } hole(o); };
    const n = [0, 6, 5, 12, 8][style]; for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU; if (style === 1) win(a, .082, .190, .20, .40); else if (style === 2) win(a, .066, .192, .10, .50); else if (style === 3) win(a, .148, .182, .15, .17); else round(a, .138, .031); }
    const face = new THREE.ExtrudeGeometry(s, { depth: .014, bevelEnabled: true, bevelThickness: .006, bevelSize: .005, bevelSegments: 2, curveSegments: 36 }), Q = face.attributes.position, dish = [0, .20, .24, .10, .34][style];
    for (let i = 0; i < Q.count; i++) { const r = Math.min(Math.hypot(Q.getX(i), Q.getY(i)) / .211, 1); Q.setZ(i, Q.getZ(i) + (style === 4 ? .030 * (Math.exp(-(((r - .42) / .20) ** 2))) - .045 + .030 * r ** 4 : -dish * .16 * (1 - r) ** 1.3)); } face.computeVertexNormals(); face.rotateY(Math.PI / 2); face.translate(w - .034, 0, 0); out.push(face);
    const hub = lathe(style === 4 ? [[0, w - .012], [.030, w - .014], [.040, w - .024], [.044, w - .072]] : [[0, w - .030], [.024, w - .031], [.032, w - .040], [.036, w - .078]], 20); out.push(hub);
    const m = style === 4 ? 8 : 5; for (let i = 0; i < m; i++) { const a = i / m * TAU, r = style === 4 ? .068 : .052, b = new THREE.CylinderGeometry(.0065, .0075, .034, 6); b.rotateZ(-Math.PI / 2); b.translate(w - .044, Math.cos(a) * r, Math.sin(a) * r); out.push(b); }
    return rims[style] = RALI.merge(THREE, out);
  };
})();
