// Etapas (lugar, tracado, relevo, vegetacao, aderencia) e climas (luz, ceu, chuva).
(() => {
  // cores em espaco linear. grass: escuro, claro, seco. dirt: escuro, claro. rock: escuro, claro.
  // relevo: rel = [altura das ondas de perto, serra longe, serras quebradas]; dunes: [x, z, raio]; bank: altura do barranco cortado na beira da estrada
  const STAGES = [
    { // colonias do norte gaucho: coxilhas, lavoura em faixas, eucalipto, araucaria e terra vermelha
      id: 'vale', name: 'Erechim', place: 'Rio Grande do Sul', surface: 'Terra', off: [0, 0], rel: [25, .20, .10], bank: 2.3, farm: 1,
      ctrl: [[-60, -640], [140, -650], [330, -610], [470, -520], [520, -400], [620, -300], [690, -170], [640, -40], [520, 0], [425, -75], [300, -160], [170, -190], [70, -110], [95, 10], [260, 90], [380, 180], [400, 310], [500, 420], [480, 560], [340, 640], [180, 610], [70, 500], [125, 380], [40, 260], [-90, 230], [-170, 330], [-160, 460], [-240, 580], [-390, 620], [-530, 550], [-600, 430], [-500, 290], [-380, 220], [-340, 100], [-430, 0], [-570, -30], [-680, -130], [-670, -290], [-560, -380], [-420, -350], [-310, -260], [-190, -280], [-150, -390], [-240, -480], [-370, -520], [-390, -610], [-260, -640]],
      lakes: [[250, -20, 52], [-210, 90, 46]],
      peaks: [[250, 330, 26, 120], [-330, 330, 30, 120], [560, 160, 24, 110], [-560, 200, 26, 100], [0, -480, 20, 110], [-520, -190, 18, 100]],
      grass: [[.070, .098, .022], [.150, .165, .040], [.250, .205, .080]], dirt: [[.255, .098, .042], [.43, .195, .090]], rock: [[.20, .070, .032], [.37, .155, .075]],
      snow: 0, arid: 0, pud: -.085, grip: 1, loose: 1, dust: [.80, .47, .27], shots: [[420, 40, -560, 560, 14, -250], [200, 36, 470, 60, 14, 300], [-120, 40, 350, -470, 16, 480], [-420, 38, -200, -640, 14, -200]]
    },
    { // Terra do Fogo: vale da Ruta 3, subida em cotovelos do Paso Garibaldi, mata de lenga sem folhas e lago gelado
      id: 'serra', name: 'Ushuaia', place: 'Terra do Fogo, Argentina', surface: 'Neve', off: [31.7, 12.3], rel: [19, 1.12, 1], bank: 1.2,
      ctrl: [[-440, -610], [-240, -620], [-50, -590], [130, -620], [340, -600], [520, -520], [620, -380], [600, -220], [640, -60], [720, 90], [680, 250], [540, 310], [360, 270], [180, 222], [70, 232], [48, 322], [150, 372], [300, 385], [425, 415], [465, 495], [400, 570], [250, 580], [80, 540], [-80, 510], [-190, 430], [-200, 300], [-110, 190], [0, 90], [50, -30], [-20, -140], [-160, -150], [-270, -60], [-330, 70], [-380, 210], [-400, 360], [-470, 490], [-600, 520], [-700, 420], [-690, 270], [-600, 150], [-560, 10], [-620, -120], [-710, -230], [-720, -390], [-620, -560]],
      lakes: [[290, -330, 118], [-130, -420, 86], [-560, 330, 60]],
      peaks: [[280, 620, 60, 120], [260, 480, 40, 160], [500, 60, 96, 110], [-80, 330, 34, 70], [-520, 160, 40, 60], [-440, -350, 90, 100], [180, 60, 50, 70], [850, 420, 170, 150], [-300, 660, 130, 130], [80, -800, 190, 170], [-420, -820, 170, 160], [830, -330, 190, 170], [-880, 0, 180, 150], [600, 760, 180, 170], [-840, -480, 170, 150]],
      grass: [[.070, .085, .045], [.120, .125, .070], [.180, .160, .100]], dirt: [[.17, .125, .090], [.30, .240, .185]], rock: [[.070, .072, .080], [.20, .205, .22]],
      snow: 1, arid: 0, pud: -.012, grip: .86, loose: .9, dust: [.86, .90, .98], shots: [[420, 30, -480, 260, 4, -330], [430, 60, 300, 260, 24, 480], [-20, 44, 420, -300, 20, 560], [-640, 34, -40, -720, 14, -300]]
    },
    { // cerrado do Tocantins: dunas alaranjadas ao pe da serra de topo plano, veredas de buriti e capim dourado
      id: 'canion', name: 'Jalapão', place: 'Tocantins', surface: 'Areia', off: [-17.2, 44.9], rel: [13, 1, 1], dunes: [[-470, -470, 215], [620, 420, 205], [60, 40, 185], [-560, 190, 120]],
      ctrl: [[0, 700], [-220, 690], [-440, 650], [-620, 540], [-710, 370], [-690, 180], [-560, 50], [-380, 0], [-200, 60], [-40, 160], [130, 190], [270, 100], [280, -60], [160, -170], [-20, -190], [-220, -180], [-420, -210], [-590, -300], [-650, -450], [-550, -590], [-370, -640], [-170, -600], [0, -500], [120, -400], [260, -350], [400, -420], [520, -540], [650, -520], [720, -380], [690, -200], [560, -90], [500, 50], [600, 180], [700, 310], [690, 470], [580, 590], [400, 660], [200, 690]],
      lakes: [[-300, -90, 62], [430, -190, 70], [-150, 420, 74]],
      peaks: [[-460, 340, 105, 150], [420, -30, 60, 62], [-70, -340, 84, 95], [330, 330, 78, 85], [800, 80, 130, 120], [-860, -120, 125, 150], [200, -760, 120, 150], [-120, 920, 130, 160]],
      grass: [[.120, .115, .034], [.255, .185, .058], [.520, .345, .095]], dirt: [[.46, .215, .085], [.68, .375, .165]], rock: [[.235, .115, .065], [.48, .270, .165]],
      snow: 0, arid: 1, pud: -.30, grip: .97, loose: 1.06, dust: [.88, .56, .32], shots: [[-240, 40, -480, -470, 14, -380], [240, 34, 460, 420, 14, 540], [-250, 46, 180, -470, 60, 340], [560, 40, -260, 420, 10, -160]]
    },
    { // litoral do Rio Grande do Norte: falesia vermelha, dunas claras, coqueiral, vila e cataventos
      id: 'litoral', name: 'Costa Potiguar', place: 'Rio Grande do Norte', surface: 'Asfalto', off: [63.4, 8.8], rel: [12, .05, 0], dunes: [[560, 380, 190], [-60, 520, 165], [-560, 60, 190], [250, 235, 120], [-520, -420, 150]],
      ctrl: [[-30, -340], [88, -246], [192, -131], [313, -51], [414, 63], [533, 149], [620, 290], [695, 410], [660, 540], [530, 600], [400, 540], [330, 410], [220, 330], [90, 350], [20, 460], [-20, 590], [-140, 660], [-280, 610], [-320, 480], [-250, 360], [-140, 260], [-90, 140], [-160, 30], [-290, 10], [-400, 90], [-470, 220], [-580, 310], [-700, 260], [-730, 120], [-660, 0], [-560, -90], [-540, -210], [-620, -320], [-600, -450], [-480, -540], [-330, -530], [-180, -410]],
      lakes: [[-330, 190, 60], [130, 460, 50]], sea: { n: [.671, -.741], d: 318 }, isles: [], light: [430, -470],
      peaks: [[-10, 40, 24, 120], [250, 480, 30, 95], [-330, -120, 26, 110], [-560, 480, 34, 130]],
      grass: [[.085, .105, .030], [.170, .165, .060], [.330, .265, .135]], dirt: [[.40, .275, .155], [.60, .445, .285]], rock: [[.36, .100, .045], [.60, .270, .150]],
      snow: 0, arid: 0, coast: 1, tar: 1, pud: -.30, grip: 1.09, loose: .78, dust: [.82, .70, .52], shots: [[330, 34, -190, 60, 10, -210], [430, 36, 20, 320, 14, 230], [40, 34, 560, -110, 14, 420], [-600, 36, -60, -550, 14, 130]]
    },
    { // Lencois Maranhenses: mar de dunas brancas com lagoas azuis nas baixadas; planta so onde a areia guarda agua
      id: 'dunas', name: 'Lençóis', place: 'Maranhão', surface: 'Areia', off: [21.4, -9.7], rel: [5, .02, 0], base: 9, sand: 1, dunes: [[0, 0, 6000]], duneL: 128, duneH: 2.15,
      ctrl: [[0, 650], [-180, 640], [-340, 560], [-430, 420], [-580, 360], [-720, 250], [-730, 80], [-600, -20], [-430, 0], [-290, -90], [-310, -250], [-460, -340], [-560, -480], [-470, -630], [-290, -650], [-150, -540], [-60, -390], [90, -330], [230, -420], [330, -570], [500, -620], [650, -520], [670, -340], [560, -210], [390, -150], [300, -10], [400, 130], [570, 170], [690, 290], [670, 460], [530, 580], [360, 560], [190, 640]],
      lakes: [[-772, -56, 38], [193, -612, 38], [755, -548, 56], [-346, 757, 56], [-326, 169, 50], [336, -727, 44], [737, -233, 64], [-790, 472, 44], [-743, -523, 44], [407, 487, 38], [-555, -740, 44], [55, -154, 38], [786, 227, 64], [-272, -480, 44], [-645, -107, 44], [-77, 819, 56], [310, -299, 44], [-635, 528, 56], [-227, 469, 38], [319, 269, 50], [550, -386, 50], [354, 749, 34]], peaks: [],
      grass: [[.130, .140, .045], [.200, .190, .070], [.300, .250, .110]], dirt: [[.42, .325, .205], [.66, .535, .365]], rock: [[.50, .42, .30], [.70, .60, .45]],
      snow: 0, arid: 0, pud: -.30, grip: .95, loose: 1.12, dust: [.90, .82, .68], shots: [[-120, 46, 480, -520, 12, 300], [-520, 40, -200, -300, 12, -520], [380, 44, -420, 640, 12, -300], [420, 40, 330, 640, 14, 520]]
    }
  ];
  const DAY = { sun: [.58, .50, -.64], fog: [.52, .65, .78], sunTint: [1.0, .86, .66], zen: [.085, .23, .52], glow: .32, dens: .00052, cd: [.42, .50, .62], cl: [1.12, 1.05, .96], light: [1, .87, .68], power: 4.6, sky: [.55, .72, 1], gnd: [.22, .28, .10], hemi: .55, env: .85, expo: 1.14, bloom: .14, sat: 1.12, shadow: '.97,1.,1.04', high: '1.02,1.,.97', dust: [1, 1, 1], lamps: false,
    warm: 0, cover: [.49, .69], cloud: 2.7, disc: 1, vol: 1, wat: 1, wet: 0, rain: 0, stars: 0, grip: 1, bias: .05 };
  const WEATHER = [
    { id: 'dia', name: 'Dia', ...DAY },
    { ...DAY, id: 'tarde', name: 'Entardecer', sun: [.62, .215, -.70], fog: [.56, .49, .47], sunTint: [1.45, .80, .38], zen: [.12, .22, .42], glow: .62, dens: .00066, cd: [.34, .33, .40], cl: [1.55, .98, .62], light: [1, .66, .38], power: 6.2, sky: [.56, .62, .85], gnd: [.26, .20, .10], hemi: .80, env: .95, expo: 1.22, bloom: .20, shadow: '.95,1.,1.07', high: '1.05,1.,.93', dust: [1.0, .74, .55], lamps: true, warm: 1, cover: [.475, .68], cloud: 3.3, bias: .12 },
    { ...DAY, id: 'chuva', name: 'Chuva', sun: [.50, .62, -.60], fog: [.30, .345, .385], sunTint: [.40, .43, .46], zen: [.17, .205, .25], glow: .10, dens: .0017, cd: [.27, .31, .36], cl: [.50, .54, .58], light: [.78, .88, 1], power: 1.0, sky: [.74, .84, 1], gnd: [.18, .20, .13], hemi: 1.15, env: 1.0, expo: 1.30, bloom: .16, sat: 1.04, shadow: '.96,1.,1.05', high: '.99,1.,1.01', dust: [.50, .54, .58], lamps: true, cover: [.24, .46], cloud: 1.0, disc: 0, vol: .25, wat: .55, wet: 1, rain: 1, grip: .87 },
    { ...DAY, id: 'noite', name: 'Noite', sun: [.46, .55, -.62], fog: [.018, .027, .048], sunTint: [.050, .070, .115], zen: [.004, .008, .022], glow: .25, dens: .0010, cd: [.010, .016, .030], cl: [.040, .052, .080], light: [.60, .76, 1], power: .62, sky: [.35, .50, 1], gnd: [.10, .11, .14], hemi: .24, env: .75, expo: 1.95, bloom: .30, sat: 1.05, shadow: '.92,1.,1.14', high: '1.04,1.,.95', dust: [.13, .14, .17], lamps: true, cloud: .13, disc: .12, vol: 1, wat: .055, stars: 1, night: 1, grip: .98 },
    { ...DAY, id: 'neblina', name: 'Neblina', sun: [.60, .34, -.68], fog: [.60, .635, .66], sunTint: [1.12, .96, .76], zen: [.30, .40, .52], glow: .45, dens: .0078, cd: [.45, .48, .53], cl: [.98, .95, .92], light: [1, .87, .70], power: 2.7, sky: [.72, .80, .95], gnd: [.24, .25, .16], hemi: .85, env: .9, expo: 1.10, bloom: .20, sat: 1.0, dust: [.85, .84, .82], lamps: true, cover: [.42, .66], cloud: 2.1, disc: .25, vol: 1.1, wat: .8, wet: .45, grip: .95 }
  ];
  const get = (k, d) => { try { return JSON.parse(localStorage['rali_' + k]) ?? d; } catch { return d; } };
  const sel = get('sel', null) || { stage: 0, weather: get('luz', 1) === 0 ? 0 : 1, rev: false };
  const si = STAGES[sel.stage] ? sel.stage : 0, wi = WEATHER[sel.weather] ? sel.weather : 1;
  const S = RALI.STAGE = { ...STAGES[si], index: si, rev: !!sel.rev }, L = RALI.LIGHT = { ...WEATHER[wi], index: wi };
  if (S.rev) S.ctrl = [S.ctrl[0], ...S.ctrl.slice(1).reverse()];
  if (S.snow) { // a neve clareia tudo e troca chuva por nevasca
    if (L.rain) Object.assign(L, { rain: 0, snowfall: 1, wet: 0, grip: .92, fog: [.52, .56, .61], cd: [.42, .46, .52], cl: [.66, .70, .75], zen: [.32, .37, .43], dens: .0030, expo: 1.08, wat: .8 });
    else if (!L.night) { L.gnd = L.gnd.map((v, i) => v * .4 + [.42, .46, .54][i] * .6); L.expo *= .90; }
  }
  if (S.arid && !L.night && !L.rain) { L.gnd = [.40, .22, .12]; if (L.id === 'dia') Object.assign(L, { fog: [.62, .63, .66], cover: [.56, .74], dens: .00062 }); }
  if (S.sand && !L.night && !L.rain) { L.gnd = [.62, .56, .45]; L.expo *= .90; if (L.id === 'dia') Object.assign(L, { fog: [.62, .74, .86], zen: [.070, .225, .55] }); }
  if (S.coast && !L.night && !L.rain && L.id !== 'neblina') Object.assign(L, L.warm ? { expo: 1.16 } : { fog: [.56, .70, .84], zen: [.070, .235, .56], gnd: [.27, .30, .20] });
  S.pud += L.rain ? (S.arid || S.tar || S.sand ? .29 : .026) : 0; S.mu = S.grip * L.grip;
  { // o que gruda no carro e o que a roda joga: sempre o chao da propria etapa. film = po seco, um veu fino; sem film = barro ou neve suja, em placas
    const m = S.dirt[0].map((v, i) => (v + S.dirt[1][i]) / 2), dry = !L.wet && !S.snow, k = L.wet ? S.sand ? .74 : .50 : S.sand ? 1.05 : S.arid ? .92 : .72;
    S.soil = { col: S.snow ? [.50, .53, .57] : m.map(v => v * k), film: !!S.sand || dry && !!(S.arid || S.tar), rut: S.sand ? .66 : S.arid ? .50 : S.snow ? .60 : .32, max: S.snow ? .35 : S.tar ? .30 : S.sand ? L.wet ? .30 : .50 : .76 };
  }
  RALI.STAGES = STAGES; RALI.WEATHER = WEATHER;
  RALI.weatherName = (stage, w) => STAGES[stage].snow && WEATHER[w].id === 'chuva' ? 'Nevasca' : WEATHER[w].name;
  RALI.gl3 = a => `vec3(${a.map(v => v.toFixed(5)).join(',')})`;
})();
// desenho do tracado para menus e carregamento (vale para etapas que ainda nao foram montadas)
(() => {
  RALI.trackLine = (stage, rev, n = 10) => {
    let c = RALI.STAGES[stage].ctrl; if (rev) c = [c[0], ...c.slice(1).reverse()]; const N = c.length, out = [], d = (a, b) => Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1]));
    for (let i = 0; i < N; i++) { const p = [-1, 0, 1, 2].map(k => c[(i + k + N) % N]), t1 = d(p[0], p[1]), t2 = t1 + d(p[1], p[2]), t3 = t2 + d(p[2], p[3]);
      for (let j = 0; j < n; j++) { const t = t1 + (t2 - t1) * j / n; out.push([0, 1].map(k => { const a = ((t1 - t) * p[0][k] + t * p[1][k]) / t1, b = ((t2 - t) * p[1][k] + (t - t1) * p[2][k]) / (t2 - t1), e = ((t3 - t) * p[2][k] + (t - t2) * p[3][k]) / (t3 - t2), f = ((t2 - t) * a + t * b) / t2, g = ((t3 - t) * b + (t - t1) * e) / (t3 - t1); return ((t2 - t) * f + (t - t1) * g) / (t2 - t1); })); } }
    let len = 0; out.forEach((a, i) => { const b = out[(i + 1) % out.length]; len += Math.hypot(a[0] - b[0], a[1] - b[1]); }); return { pts: out, len };
  };
  RALI.mapSVG = (stage, rev) => {
    const { pts, len } = RALI.trackLine(stage, rev), X = p => (-p[0] * .1).toFixed(1), Y = p => (-p[1] * .1).toFixed(1), a = pts[0], b = pts[3], t = Math.atan2(-(b[1] - a[1]), -(b[0] - a[0])) * 180 / Math.PI;
    return { len, svg: `<svg viewBox="-82 -76 164 152" aria-hidden="true"><path class="tb" d="M${pts.map(p => X(p) + ' ' + Y(p)).join('L')}Z"/><path class="tl" d="M${pts.map(p => X(p) + ' ' + Y(p)).join('L')}Z"/><path class="ts" transform="translate(${X(a)} ${Y(a)}) rotate(${t.toFixed(0)})" d="M-5 -6L7 0L-5 6Z"/></svg>` };
  };
})();
