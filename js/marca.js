// Marca do jogo: cores de brasa, emblema da chama, guara (adesivo), filetes de carroceria, logotipo e frases de para-choque.
(() => {
  const C = RALI.COR = { verde: '#241613', mata: '#120b09', creme: '#fff0dc', sol: '#ffa21c', barro: '#d22a0e', ceu: '#1f56a8', preto: '#14110e' };
  // lobo-guara dentro do losango das placas de curva. Medidas: centro em 0,0 e raio 100
  const LOBO = [
    ['M0 -100L100 0L0 100L-100 0Z', C.preto], ['M0 -93L93 0L0 93L-93 0Z', C.sol], ['M0 -82L82 0L0 82L-82 0Z', C.verde],
    ['M-39 -47L-7 -20L-31 2Z', C.preto], ['M39 -47L7 -20L31 2Z', C.preto], ['M-35 -39L-12 -19L-28 -5Z', '#f3c9a0'], ['M35 -39L12 -19L28 -5Z', '#f3c9a0'],
    ['M-9 -21L0 -17L9 -21L31 1L26 17L10 40L0 50L-10 40L-26 17L-31 1Z', '#e5722c'], ['M-31 1L-26 17L-10 40L-7 22L-14 14Z', C.creme], ['M31 1L26 17L10 40L7 22L14 14Z', C.creme],
    ['M0 -17L9 -21L16 -14L6 6L0 10L-6 6L-16 -14L-9 -21Z', '#c4531a'], ['M-6 8L6 8L9 33L5 46L0 50L-5 46L-9 33Z', C.preto], ['M-22 1L-8 9L-11 13L-20 8Z', C.preto], ['M22 1L8 9L11 13L20 8Z', C.preto], ['M-17 5L-11 8.500L-12.500 10.500L-16 8Z', C.sol], ['M17 5L11 8.500L12.500 10.500L16 8Z', C.sol], ['M-5 38L5 38L3 43L-3 43Z', '#5a5048']
  ];
  // brasa: chama sobre carvoes partidos, dentro do losango
  const BRASA = [
    ['M0 -100L100 0L0 100L-100 0Z', '#0f0a08'], ['M0 -93L93 0L0 93L-93 0Z', C.sol], ['M0 -82L82 0L0 82L-82 0Z', '#1c110e'],
    ['M2 -70C10 -46 46 -26 42 12C40 38 20 50 0 50C-22 50 -42 36 -42 10C-42 -10 -28 -20 -26 -40C-15 -34 -10 -24 -10 -14C2 -28 5 -50 2 -70Z', '#e2380f'],
    ['M4 -36C8 -16 28 -6 27 18C26 38 13 48 0 48C-15 48 -28 38 -28 20C-28 6 -17 0 -15 -13C-5 -8 -2 2 -2 8C5 -4 7 -20 4 -36Z', '#ff8a14'], ['M1 4C5 16 15 20 14 32C13 43 7 47 0 47C-8 47 -14 42 -14 33C-14 23 -3 18 1 4Z', '#ffe08a'],
    ['M-42 38L-22 30L-2 42L-8 60L-28 53Z', '#3a221a'], ['M42 38L24 31L4 42L10 60L28 53Z', '#3a221a'], ['M-14 62L2 48L16 62L0 80Z', '#4a2a1e'], ['M-42 38L-22 30L-2 42L-22 38Z', '#ff5a14'], ['M42 38L24 31L4 42L23 38Z', '#ff5a14'], ['M-14 62L2 48L16 62L2 56Z', '#ff7a1c']
  ];
  RALI.LOBO = LOBO; RALI.emblem = (c, x, y, r) => { c.save(); c.translate(x, y); c.scale(r / 100, r / 100); for (const [d, f] of BRASA) { c.fillStyle = f; c.fill(new Path2D(d)); } c.restore(); };
  RALI.emblemSVG = (cls = '') => `<svg class="lobo ${cls}" viewBox="-101 -101 202 202" aria-hidden="true">${BRASA.map(([d, f]) => `<path d="${d}" fill="${f}"/>`).join('')}</svg>`;

  // filete: voluta com folhas, espelhada dos dois lados de um losango
  const VOL = 'M14 0C30 -17 62 -19 78 -5C90 6 82 19 70 16C61 13 63 3 71 5M34 -11C46 -4 60 6 98 3C122 1 138 -4 160 0', LEAF = 'M52 -15C58 -27 72 -29 84 -24C76 -17 64 -13 52 -15ZM92 4C104 -6 118 -9 130 -5C120 2 106 6 92 4ZM40 -3C44 8 54 14 64 13';
  RALI.filete = () => `<svg class="filete" viewBox="-166 -32 332 64" aria-hidden="true"><path d="M0 -11L11 0L0 11L-11 0Z" fill="${C.barro}" stroke="${C.creme}" stroke-width="2"/>${[1, -1].map(s => `<g transform="scale(${s} 1)"><path d="${VOL}" fill="none" stroke="${C.sol}" stroke-width="4.500" stroke-linecap="round"/><path d="${LEAF}" fill="${C.creme}" stroke="none"/></g>`).join('')}</svg>`;

  // logotipo: tabua pintada, letra com sombra em bloco e o emblema na emenda
  RALI.logo = () => {
    const t = (x, y, s, a, w) => { const deep = []; for (let i = 9; i > 0; i--) deep.push(`<text x="${x + i}" y="${y + i}" font-size="${s}" text-anchor="${a}" textLength="${w}" lengthAdjust="spacingAndGlyphs" fill="${i > 7 ? C.preto : C.barro}" ${i > 7 ? `stroke="${C.preto}" stroke-width="7" stroke-linejoin="round"` : ''}>VV</text>`); return deep.join(''); };
    const word = (txt, x, y, s, w) => (t(x, y, s, 'start', w)).replaceAll('>VV<', `>${txt}<`) + `<text x="${x}" y="${y}" font-size="${s}" textLength="${w}" lengthAdjust="spacingAndGlyphs" fill="${C.creme}" stroke="${C.preto}" stroke-width="7" paint-order="stroke" stroke-linejoin="round">${txt}</text><text x="${x}" y="${y}" font-size="${s}" textLength="${w}" lengthAdjust="spacingAndGlyphs" fill="url(#lg)">${txt}</text>`;
    return `<svg class="marca" viewBox="0 0 660 392" role="img" aria-label="Rally da Brasa" font-family="Boleia"><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d8"/><stop offset=".34" stop-color="#ffc23a"/><stop offset=".62" stop-color="#ff7a14"/><stop offset="1" stop-color="#c8220a"/></linearGradient><filter id="lf" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="13"/></filter></defs>
      <g transform="translate(104 88)">${BRASA.map(([d, f]) => `<path transform="scale(.82)" d="${d}" fill="${f}"/>`).join('')}</g>
      <g transform="translate(206 50)"><path d="M0 0H296L330 34L296 68H0L-34 34Z" fill="${C.preto}"/><path d="M2 6H293L321 34L293 62H2L-26 34Z" fill="${C.barro}"/><path d="M4 11H291L314 34L291 57H4L-19 34Z" fill="none" stroke="${C.creme}" stroke-width="2"/><text x="146" y="52" font-size="52" text-anchor="middle" textLength="250" fill="${C.creme}">RALLY DA</text></g>
      <g filter="url(#lf)" opacity=".75"><text x="24" y="348" font-size="236" textLength="600" lengthAdjust="spacingAndGlyphs" fill="#ff5a14">BRASA</text></g>${word('BRASA', 22, 346, 236, 604)}</svg>`;
  };

  const FRASES = RALI.FRASES = ['Quem corre na brasa não esfria o motor', 'Meu carro não anda, pega fogo', 'Encostou, queimou', 'Poeira é elogio de quem vem atrás', 'Lama não suja, assina', 'Reta é descanso, curva é conversa', 'Se me viu no espelho, já passei', 'Carro limpo não tem história', 'Estou de lado, mas é por querer', 'Quem tem freio volta para contar', 'Devagar eu vou na volta', 'Curva boa deixa saudade', 'Não me siga, também estou perdido'];
  RALI.frase = (r = Math.random()) => FRASES[r * FRASES.length | 0];
  // pequenos desenhos das placas, em preto sobre o losango amarelo
  const ICO = {
    taca: 'M-20 -26H20V-8C20 6 11 12 5 14V22H14V30H-14V22H-5V14C-11 12 -20 6 -20 -8ZM-20 -20H-31C-32 -6 -26 2 -17 3L-19 -4C-23 -6 -25 -9 -25 -14H-20ZM20 -20H31C32 -6 26 2 17 3L19 -4C23 -6 25 -9 25 -14H20Z', curva: 'M-14 32V4C-14 -10 -6 -17 6 -17V-30L30 -10L6 10V-3C2 -3 0 -1 0 5V32Z', relogio: 'M-5 -32H5V-25C18 -22 26 -12 26 2A26 26 0 1 1 -5 -24ZM0 -13A15 15 0 1 0 0 17A15 15 0 1 0 0 -13ZM-3 -10H3V0L10 7L6 11L-3 3Z', dia: 'M-26 -22H-15V-30H-7V-22H7V-30H15V-22H26V28H-26ZM-18 -8V20H18V-8ZM-4 -4H7V16H0V3H-6Z', chave: 'M-30 20L-2 -8C-6 -20 4 -33 17 -30L7 -20L11 -10L21 -6L31 -16C34 -3 21 7 9 3L-19 31C-28 35 -35 27 -30 20Z'
  };
  RALI.placa = k => `<svg class="placa" viewBox="-60 -60 120 120" aria-hidden="true"><path d="M0 -58L58 0L0 58L-58 0Z" fill="${C.preto}"/><path d="M0 -53L53 0L0 53L-53 0Z" fill="${C.sol}"/><path d="M0 -48L48 0L0 48L-48 0Z" fill="none" stroke="${C.preto}" stroke-width="2.500"/><path transform="scale(.74)" fill-rule="evenodd" d="${ICO[k]}" fill="${C.preto}"/></svg>`;
})();
