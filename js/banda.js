// A banda do Rally da Brasa: guitarras, baixo e bateria tocados na hora, sem arquivo de som. Todas as musicas sao originais.
// Funciona em qualquer contexto de audio (tambem no que grava em arquivo).
(() => {
  // cada compasso tem 8 ou 16 casas. Guitarra: numero = acorde a tantos semitons do tom; x = abafado; - segura; . silencio
  const D = {
    rock: { k: 'x.....x.x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' }, rockb: { k: 'x..x..x...x..x..', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    punk: { k: 'x.....x.x.....x.', s: '....x.......x...', o: 'x.x.x.x.x.x.x.x.' }, toms: { k: 'x...x...x...x...', t: 'x.xxx.xxx.xxx.xx', h: '....x.......x...' },
    meio: { k: 'x.........x.....', s: '........x.......', o: 'x...x...x...x...' }, calmo: { k: 'x.........x.....', s: '........r.......', h: 'x...x...x...x...' },
    marcha: { k: 'x...x...x...x...', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx' }, vira: { k: 'x.......x.......', s: 'x.xx....x.xxxxxx', t: '....xxxx........' }, so: { h: 'x...x...x...x...' }, nada: {},
    baiao: { k: 'x..x....x..x....', s: '......x.......x.', h: 'x.xxx.xxx.xxx.xx' }, galope: { k: 'x.xxx.xxx.xxx.xx', s: '....x.......x...', o: 'x...x...x...x...' }, blues: { k: 'x.......x.x.....', s: '....x.......x..r', o: 'x...x...x...x...', h: '..x...x...x...x.' },
    pedra: { k: 'x..x......x.....', s: '........x.......', o: 'x...x...x...x...' }, hino: { k: 'x.....x.x.....x.', s: '....x..r....x...', o: 'x...x...x...x...' }, escova: { k: 'x.......x.......', s: '....r.......r..r', h: 'x.x.x.x.x.x.x.x.' }
  };
  const SONGS = {
    // lobby: rock de estrada, em mi
    menu3: { nome: 'Churrasco na Largada', bpm: 116, tom: 40, vol: .84, ordem: 'IAABBAACDDBB', p: {
      I: { d: 'so', g: ['0 . 0 - 3 . 5 - 0 . 0 - 7 - 5 -', '0 . 0 - 3 . 5 - 10 - - - 7 - - -', '0 . 0 - 3 . 5 - 0 . 0 - 7 - 5 -', '3 - - - 5 - - - 7 - - - 7 - 7 -'] },
      A: { d: 'rockb', g: ['0 . 0 - 3 . 5 - 0 . 0 - 7 - 5 -', '0 . 0 - 3 . 5 - 10 - - - 7 - - -', '0 . 0 - 3 . 5 - 0 . 0 - 7 - 5 -', '3 - - - 5 - - - 7 - - - 7 - 7 -'], l: ['. . . . . . . .', '. . . . 14 - 19 -', '. . . . . . . .', '15 - 12 - 11 - 14 -'] },
      B: { d: 'hino', cr: 1, g: ['3 - - 3 - - 3 -', '10 - - 10 - - 10 -', '5 - - 5 - - 5 -', '0 - - 0 - - 0 -'], l: ['19 - - - 15 - 19 -', '22 - - 17 - - 14 -', '17 - - 21 - - 24 -', '19 - - - - - 12 -'] },
      C: { d: 'escova', c: ['0 7 12 15 19 15 12 7', '3 10 15 19 22 19 15 10', '5 12 17 21 24 21 17 12', '7 14 19 22 26 22 19 14'], b: ['12 - - 12 - - 12 -', '3 - - 3 - - 3 -', '5 - - 5 - - 5 -', '7 - - 7 - - 7 -'] },
      D: { d: 'rock', g: ['0 - - 0 - - 0 -', '3 - - 3 - - 3 -', '5 - - 5 - - 5 -', '7 - - 7 - - 7 -'], l: ['12 15 17 19 22 - 19 - 24 - - 22 19 - 15 -', '19 - 22 24 27 - 22 - 19 - 15 - 19 - 22 -', '24 - 21 24 29 - 27 24 21 - 17 - 21 - 24 -', '26 - 22 19 14 - 19 22 26 - - - 31 - - -'] } } },
    // riff pesado em mi, refrao aberto
    r0: { nome: 'Poeira e Brasa', bpm: 148, tom: 40, vol: 1, ordem: 'IAABBAACCDDBB', p: {
      I: { d: 'so', g: ['x0 x0 3 x0 x0 5 - 3', 'x0 x0 3 x0 6 5 3 -', 'x0 x0 3 x0 x0 5 - 3', 'x0 x0 3 x0 10 - 7 -'] },
      A: { d: 'rock', g: ['x0 x0 3 x0 x0 5 - 3', 'x0 x0 3 x0 6 5 3 -', 'x0 x0 3 x0 x0 5 - 3', 'x0 x0 3 x0 10 - 7 -'] },
      B: { d: 'punk', cr: 1, g: ['8 - 8 8 - 8 8 8', '10 - 10 10 - 10 10 10', '0 - 0 0 - 0 3 -', '0 - 0 0 7 - 7 -'], l: ['12 - - 15 - - 19 -', '17 - - 14 - - 10 -', '12 - - - - 10 12 15', '19 - 17 - 15 - 14 -'] },
      C: { d: 'toms', g: ['x0 x0 x0 x0 x0 x0 x0 x0', 'x0 x0 x0 x0 3 - 2 -', 'x0 x0 x0 x0 x0 x0 x0 x0', 'x0 x0 x0 x0 5 - 6 -'] },
      D: { d: 'rockb', g: ['0 - - 0 - - 3 -', '5 - - 5 - - 3 -', '8 - - 8 - - 7 -', '10 - - 10 - - 7 -'], l: ['12 15 17 15 19 17 15 12 15 17 19 22 24 22 19 17', '17 - 20 17 15 17 15 12 10 12 15 - 17 - 15 -', '20 - 19 20 24 - 20 19 15 - 19 15 12 - 15 -', '22 24 22 19 17 19 17 14 12 14 17 19 23 - - -'] } } },
    // punk rapido em la
    r1: { nome: 'Pé no Fundo', bpm: 172, tom: 45, vol: .98, ordem: 'IAABBAADDBBC', p: {
      I: { d: 'toms', g: ['0 - - - - - - -', '0 - - - - - - -', '-4 - - - - - - -', '-2 - - - 7 - 7 7'] },
      A: { d: 'punk', g: ['x0 x0 x0 x0 x0 x0 0 -', 'x-4 x-4 x-4 x-4 x-4 x-4 -4 -', 'x3 x3 x3 x3 x3 x3 3 -', 'x-2 x-2 x-2 x-2 -2 - -2 -'], l: ['. . . . . . . .', '. . . . 12 - 10 -', '7 - - - - - . .', '. . . . 5 7 10 7'] },
      B: { d: 'punk', cr: 1, g: ['-4 - -4 -4 -4 -4 -4 -4', '3 - 3 3 3 3 3 3', '-2 - -2 -2 -2 -2 -2 -2', '0 - 0 0 0 0 0 0'], l: ['15 - - 12 - - 8 -', '10 - - 7 - - 12 -', '14 - 15 - 14 - 10 -', '12 - - - - - - -'] },
      D: { d: 'marcha', g: ['5 - - - 5 - 5 -', '3 - - - 3 - 3 -', '-4 - - - -4 - -4 -', '-5 - - - -5 - -5 -'], l: ['12 17 20 17 12 17 20 17 12 17 20 17 24 - 20 -', '15 19 22 19 15 19 22 19 15 19 22 19 27 - 22 -', '12 15 20 15 12 15 20 15 12 15 20 15 24 - 20 -', '11 14 19 14 11 14 19 14 23 - 19 - 26 - - -'] },
      C: { d: 'meio', g: ['0 - - - - - - -', '3 - - - - - - -', '-2 - - - - - - -', '5 - - - 7 - 7 7'], l: ['12 - - - 15 - - -', '19 - - - 17 - 15 -', '14 - - - 17 - - -', '17 - - - 16 - - -'] } } },
    // groove grave e arrastado em re
    r2: { nome: 'Serra Abaixo', bpm: 126, tom: 38, vol: 1.02, ordem: 'IAABBAACDDBB', p: {
      I: { d: 'nada', g: ['0 . 0 0 . 3 . 0 . 0 5 . 3 . 1 .', '0 . 0 0 . 3 . 0 . 0 6 . 5 . 3 .', '0 . 0 0 . 3 . 0 . 0 5 . 3 . 1 .', '0 . 0 0 . 3 . 0 8 - 7 - 5 - 3 -'] },
      A: { d: 'rockb', g: ['0 . x0 x0 . 3 . 0 . x0 5 . 3 . 1 .', '0 . x0 x0 . 3 . 0 . x0 6 . 5 . 3 .', '0 . x0 x0 . 3 . 0 . x0 5 . 3 . 1 .', '0 . x0 x0 . 3 . 0 8 - 7 - 5 - 3 -'] },
      B: { d: 'rock', cr: 1, g: ['5 - - 5 - - 5 -', '8 - - 8 - - 8 -', '3 - - 3 - - 3 -', '0 - - 0 x0 x0 1 -'], l: ['17 - - - 20 - 17 -', '15 - - - 12 - 15 -', '19 - - 17 - - 15 -', '12 - - - - - - -'] },
      C: { d: 'meio', g: ['0 - - - - - - -', '1 - - - - - - -', '0 - - - - - - -', '-2 - - - 1 - - -'], l: ['. . . . 12 - 13 -', '17 - - - 13 - - -', '12 - - - 7 - 8 -', '10 - - - - - - -'] },
      D: { d: 'rockb', g: ['0 . x0 x0 . 3 . 0 . x0 5 . 3 . 1 .', '0 . x0 x0 . 3 . 0 . x0 6 . 5 . 3 .', '0 . x0 x0 . 3 . 0 . x0 5 . 3 . 1 .', '0 . x0 x0 . 3 . 0 8 - 7 - 5 - 3 -'], l: ['24 - 22 24 20 - 17 20 17 15 17 - 12 - 15 -', '17 15 12 15 17 20 22 - 20 22 18 17 15 - 12 -', '12 15 17 18 17 15 17 - 20 - 22 - 24 - 27 -', '29 - - 27 24 - 22 - 20 - 19 - 17 - 15 -'] } } },
    // baiao com guitarra distorcida, escala nordestina, em re
    r3: { nome: 'Forró de Motor', bpm: 134, tom: 38, vol: 1, ordem: 'IAEBBAECDDBB', p: {
      I: { d: 'baiao', b: ['0 - - 0 - - 7 -', '0 - - 0 - - 10 -'], l: ['12 - 16 19 18 16 14 16', '12 - - - 10 - 7 -', '12 - 16 19 18 16 19 21', '22 - 21 - 19 - 17 -'] },
      A: { d: 'baiao', g: ['0 . . 0 . . 0 . x0 x0 5 . 4 . 2 .', '0 . . 0 . . 0 . 10 - - 10 . . 7 .', '0 . . 0 . . 0 . x0 x0 5 . 4 . 2 .', '0 . . 0 . . 0 . 5 - 7 - 10 - 7 -'] },
      E: { d: 'baiao', cr: 1, g: ['0 . . 0 . . 0 . x0 x0 x0 x0 0 - 0 -', '0 . . 0 . . 0 . 10 - - 10 . . 10 .', '0 . . 0 . . 0 . x0 x0 x0 x0 0 - 0 -', '10 - - 10 - - 10 - 7 - - 7 - - 7 -'], l: ['12 - 16 19 18 16 14 16', '12 - - - 10 - 14 -', '12 - 16 19 18 16 19 21', '22 - 21 17 19 - 14 -'] },
      B: { d: 'punk', cr: 1, g: ['5 - 5 5 - 5 5 -', '0 - 0 0 - 0 0 -', '10 - 10 10 - 10 10 -', '0 - 0 0 5 - 7 -'], l: ['21 - - 17 - - 21 -', '19 - - 16 - - 12 -', '17 - 14 - 17 - 22 -', '19 - - - 17 - 14 -'] },
      C: { d: 'baiao', b: ['0 - - 0 - - 7 -', '10 - - 10 - - 5 -', '5 - - 5 - - 12 -', '7 - - 7 - - 7 -'], c: ['0 7 12 16 14 12 7 16', '10 17 22 14 17 22 14 17', '5 12 17 21 19 17 12 21', '7 14 19 14 21 19 14 21'] },
      D: { d: 'baiao', g: ['0 - - 0 - - 0 -', '0 - - 0 - - 0 -', '10 - - 10 - - 10 -', '7 - - 7 - - 7 -'], l: ['24 - 22 24 21 22 19 21 18 19 16 18 14 16 12 -', '16 - 19 - 16 18 19 21 22 - 21 19 24 - - -', '22 24 26 22 21 22 17 - 14 17 22 26 29 - 26 -', '28 - 26 24 23 - 21 19 21 - 19 - 14 - - -'] } } },
    // pesado e lento, em mi
    r4: { nome: 'Lama no Para-brisa', bpm: 108, tom: 40, vol: 1, ordem: 'IAABAABCDDBB', p: {
      I: { d: 'nada', g: ['0 - - 0 . . 3 - 5 - - 3 - . 0 .', '0 - - 0 . . 3 - 5 - 6 - 5 - 3 -', '0 - - 0 . . 3 - 5 - - 3 - . 0 .', '10 - - - 7 - - - 5 - 3 - 0 - - -'] },
      A: { d: 'pedra', g: ['0 - - 0 . . 3 - 5 - - 3 - . 0 .', '0 - - 0 . . 3 - 5 - 6 - 5 - 3 -', '0 - - 0 . . 3 - 5 - - 3 - . 0 .', '10 - - - 7 - - - 5 - 3 - 0 - - -'] },
      B: { d: 'rock', cr: 1, g: ['5 - - - 5 - 5 -', '3 - - - 3 - 3 -', '0 - - - 0 - 0 -', '10 - - - 7 - 7 -'], l: ['17 - - 20 - - 24 -', '22 - 19 - 15 - 19 -', '12 - - 15 - 17 19 -', '17 - 14 - 14 - - -'] },
      C: { d: 'meio', b: ['0 - - - - - 0 -', '3 - - - - - 3 -', '5 - - - - - 5 -', '3 - - - 2 - - -'], c: ['0 7 12 15 19 15 12 7', '3 10 15 19 22 19 15 10', '5 12 17 20 24 20 17 12', '3 10 15 19 14 9 14 21'] },
      D: { d: 'pedra', g: ['0 - - 0 . . 3 - 5 - - 3 - . 0 .', '0 - - 0 . . 3 - 5 - 6 - 5 - 3 -', '0 - - 0 . . 3 - 5 - - 3 - . 0 .', '10 - - - 7 - - - 5 - 3 - 0 - - -'], l: ['24 - - 22 19 - 15 17 - - 12 15 17 - 12 -', '12 15 17 19 22 - 19 - 24 - 22 - 20 - 19 -', '27 - 24 27 29 - 27 24 22 - 24 22 19 - 15 -', '17 - 14 - 19 - 14 - 17 - 15 - 12 - - -'] } } },
    // galope rapido, frigio, em mi
    r5: { nome: 'Contramão', bpm: 164, tom: 40, vol: .84, ordem: 'IAABBAACDDBB', p: {
      I: { d: 'toms', g: ['x0 . x0 x0 x0 . x0 x0 x0 . x0 x0 1 - 0 -', 'x0 . x0 x0 x0 . x0 x0 3 - 1 - 0 - 1 -'] },
      A: { d: 'galope', g: ['x0 . x0 x0 x0 . x0 x0 x0 . x0 x0 1 - 0 -', 'x0 . x0 x0 x0 . x0 x0 3 - 1 - 0 - 1 -', 'x0 . x0 x0 x0 . x0 x0 x0 . x0 x0 1 - 0 -', 'x0 . x0 x0 5 - 3 - 1 - 3 - 1 - - -'] },
      B: { d: 'punk', cr: 1, g: ['0 - 0 0 0 0 0 0', '8 - 8 8 8 8 8 8', '10 - 10 10 10 10 10 10', '1 - 1 1 1 1 3 -'], l: ['12 - - 15 - - 19 -', '20 - - 15 - - 12 -', '22 - - 17 - - 14 -', '13 - - 17 - 20 19 -'] },
      C: { d: 'meio', g: ['0 - - - - - - -', '1 - - - - - - -', '0 - - - - - - -', '3 - - - 1 - 1 -'], l: ['. . 12 - 15 - 19 -', '20 - - - 17 - 13 -', '. . 12 - 19 - 24 -', '22 - 19 - 20 - 17 -'] },
      D: { d: 'galope', g: ['x0 . x0 x0 x0 . x0 x0 x0 . x0 x0 0 - 0 -', 'x8 . x8 x8 x8 . x8 x8 x8 . x8 x8 8 - 8 -', 'x10 . x10 x10 x10 . x10 x10 x10 . x10 x10 10 - 10 -', 'x1 . x1 x1 x1 . x1 x1 x1 . x1 x1 1 - 3 -'], l: ['12 15 19 15 24 19 15 19 12 15 19 15 24 19 27 -', '12 15 20 15 24 20 15 20 12 15 20 15 24 20 27 -', '14 17 22 17 26 22 17 22 14 17 22 17 26 22 29 -', '13 17 20 17 25 20 17 20 13 17 20 25 29 - 27 -'] } } },
    // hino melodico, em sol menor
    r6: { nome: 'Última Especial', bpm: 142, tom: 43, vol: .96, ordem: 'IABBABBCDDBB', p: {
      I: { d: 'calmo', c: ['0 7 12 15 14 12 7 12', '-4 3 8 12 15 12 8 3', '3 10 15 19 17 15 10 15', '-2 5 10 14 17 14 10 5'], b: ['0 - - - 0 - - 0', '-4 - - - -4 - - -4', '3 - - - 3 - - 3', '-2 - - - -2 - - -2'] },
      A: { d: 'toms', g: ['x0 x0 x0 x0 x0 x0 x0 x0', 'x-4 x-4 x-4 x-4 x-4 x-4 x-4 x-4', 'x3 x3 x3 x3 x3 x3 x3 x3', 'x-2 x-2 x-2 x-2 -2 - -2 -'], l: ['. . 7 - 12 - 14 -', '15 - - 14 12 - 8 -', '. . 10 - 15 - 17 -', '14 - - 12 10 - 5 -'] },
      B: { d: 'hino', cr: 1, g: ['0 - - 0 - - 0 0', '-4 - - -4 - - -4 -4', '3 - - 3 - - 3 3', '-2 - - -2 - - -2 -2'], l: ['19 - - - 15 - 12 -', '20 - - 19 15 - 12 -', '19 - - - 22 - 15 -', '17 - - 15 14 - 10 -'] },
      C: { d: 'marcha', g: ['5 - - - 5 - 5 -', '0 - - - 0 - 0 -', '-4 - - - -4 - -4 -', '-5 - - - -5 - -5 -'], l: ['17 - 20 - 24 - 20 -', '19 - - 15 - - 12 -', '20 - 15 - 12 - 15 -', '14 - - - 11 - 14 -'] },
      D: { d: 'hino', g: ['0 - - 0 - - 0 0', '-4 - - -4 - - -4 -4', '3 - - 3 - - 3 3', '-2 - - -2 - - -2 -2'], l: ['24 - - 22 24 - 19 - 15 17 19 15 12 - - -', '20 - 19 20 24 - 20 - 15 - 12 15 20 - - -', '22 - 19 22 27 - 26 27 22 - 19 - 15 17 19 -', '17 19 22 - 26 - 22 - 17 - 14 17 22 - 26 -'] } } },
    // blues-rock de doze compassos, em la
    r7: { nome: 'Curva Cega', bpm: 146, tom: 45, vol: .98, ordem: 'IABCABCDEFABC', p: {
      I: { d: 'so', g: ['0 . 0 - 3 4 0 -', '0 . 0 - 3 4 0 -', '0 . 0 - 3 4 0 -', '-5 - - - -5 - -5 -'] },
      A: { d: 'blues', cr: 1, g: ['0 . 0 - x0 x0 3 -', '0 . 0 - x0 x0 -2 -', '0 . 0 - x0 x0 3 -', '0 . 0 - 3 - 4 -'] },
      B: { d: 'blues', g: ['5 . 5 - x5 x5 8 -', '5 . 5 - x5 x5 3 -', '0 . 0 - x0 x0 3 -', '0 . 0 - 0 - -2 -'], l: ['. . . . 17 - 15 -', '12 - - 15 17 - 12 -', '. . . . 12 - 15 -', '16 - 12 - 7 - - -'] },
      C: { d: 'rock', g: ['7 . 7 - x7 x7 7 -', '5 . 5 - x5 x5 5 -', '0 . 0 - x0 x0 3 -', '-5 - -5 - -5 - -5 -'], l: ['19 - 14 17 19 - 14 -', '17 - 15 - 12 - 9 -', '12 - 15 16 12 - 7 -', '7 - 11 - 14 - 17 -'] },
      D: { d: 'blues', cr: 1, g: ['0 . 0 - x0 x0 0 -', '0 . 0 - x0 x0 0 -', '0 . 0 - x0 x0 0 -', '0 . 0 - 0 - 0 -'], l: ['24 - - 22 19 - 15 16 12 - - - 7 - 10 -', '12 15 16 19 22 - 19 - 24 - - - 22 - 19 -', '27 28 24 - 27 28 24 - 27 28 24 22 19 - 16 -', '15 16 12 - 10 12 7 - 10 - 12 - 16 - 19 -'] },
      E: { d: 'blues', g: ['5 . 5 - x5 x5 5 -', '5 . 5 - x5 x5 5 -', '0 . 0 - x0 x0 0 -', '0 . 0 - 0 - 0 -'], l: ['29 - 27 29 24 - 21 - 24 21 17 - 15 - 17 -', '20 21 17 - 24 - 21 - 27 - 24 - 21 - 17 -', '19 - 16 19 24 - 22 24 28 - 24 - 19 - 16 -', '12 16 19 24 22 19 16 12 10 - 12 - - - - -'] },
      F: { d: 'rock', g: ['7 . 7 - x7 x7 7 -', '5 . 5 - x5 x5 5 -', '0 . 0 - x0 x0 0 -', '-5 - -5 - -5 - -5 -'], l: ['26 - 23 26 29 - 26 - 23 - 19 - 23 - 26 -', '24 - 21 24 27 - 24 - 21 - 17 - 21 - 24 -', '19 22 24 - 28 - 24 - 22 - 19 - 16 - 12 -', '14 - 11 14 17 - 14 - 19 - 23 - 26 - - -'] } } },
    // segunda musica do menu: violao limpo que cresce, em re menor
    menu2: { nome: 'Noite no Acampamento', bpm: 78, tom: 38, vol: .84, ordem: 'ABCBCD', p: {
      A: { d: 'nada', c: ['0 7 12 15 19 15 12 7', '-2 5 10 14 17 14 10 5', '-4 3 8 12 15 12 8 3', '-5 2 7 11 14 11 7 2'], b: ['12 - - - - - - -', '10 - - - - - - -', '8 - - - - - - -', '7 - - - - - - -'] },
      B: { d: 'escova', c: ['0 7 12 15 19 15 12 7', '-2 5 10 14 17 14 10 5', '-4 3 8 12 15 12 8 3', '3 10 15 19 -2 5 10 14'], b: ['12 - - 12 - - 7 -', '10 - - 10 - - 5 -', '8 - - 8 - - 3 -', '3 - - - 10 - - -'], l: ['12 - - - 15 - 14 -', '10 - - - - - 14 -', '15 - - - 12 - 8 -', '10 - - - 14 - - -'] },
      C: { d: 'meio', cr: 1, g: ['8 - - - - - 8 -', '10 - - - - - 10 -', '0 - - - - - 0 -', '3 - - - 10 - - -'], c: ['8 15 20 24 20 15 20 15', '10 17 22 26 22 17 22 17', '0 7 12 15 19 15 12 7', '3 10 15 19 10 17 22 26'], l: ['20 - - - 24 - 22 -', '22 - - 17 - - 14 -', '19 - - - - - 15 -', '19 - 22 - 17 - - -'] },
      D: { d: 'escova', c: ['5 12 17 20 24 20 17 12', '0 7 12 15 19 15 12 7', '-4 3 8 12 15 12 8 3', '-5 2 7 11 14 11 7 2'], b: ['5 - - 5 - - 5 -', '12 - - 12 - - 7 -', '8 - - 8 - - 8 -', '7 - - - 7 - - -'], l: ['17 - - 20 - - 24 -', '19 - - - - - 12 -', '15 - - 12 - - 8 -', '11 - - - 14 - - -'] } } },
    fim: { nome: 'Bandeirada', bpm: 116, tom: 45, vol: .84, ordem: 'ABAC', p: {
      A: { d: 'rock', g: ['0 - - 0 - - 0 -', '7 - - 7 - - 7 -', '-3 - - -3 - - -3 -', '5 - - 5 - - 5 -'], l: ['16 - - - 12 - 16 -', '19 - - - - - 14 -', '16 - - - 12 - 9 -', '17 - - - 16 - 14 -'] },
      B: { d: 'rockb', cr: 1, g: ['5 - 5 5 - 5 5 -', '7 - 7 7 - 7 7 -', '0 - 0 0 - 0 4 -', '-3 - -3 -3 - -3 -1 -'], l: ['21 - - 17 - - 21 -', '23 - - 19 - - 26 -', '24 - - - 19 - 16 -', '12 - 14 - 16 - 18 -'] },
      C: { d: 'meio', g: ['0 - - - - - - -', '7 - - - - - - -', '5 - - - - - - -', '7 - - - 7 - - -'], c: ['0 7 12 16 19 16 12 7', '7 14 19 23 26 23 19 14', '5 12 17 21 24 21 17 12', '7 14 19 23 26 23 19 14'] } } }
  };
  const RACE = ['r0', 'r3', 'r1', 'r4', 'r6', 'r2', 'r5', 'r7'], MENU = ['menu3', 'menu2'], cells = s => { const t = s.trim().split(/\s+/); return { t, w: 16 / t.length }; }, lens = (t, i) => { let n = 1; while (i + n < t.length && t[i + n] === '-') n++; return n; };

  RALI.BAND = { SONGS, RACE, MENU };
  RALI.makeBand = (ac, dest) => {
    const sr = ac.sampleRate, hz = n => 440 * 2 ** ((n - 69) / 12), gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }, filt = (t, f, q, to, db = 0) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.gain.value = db; b.connect(to); return b; }, pan = (p, to) => { const s = ac.createStereoPanner(); s.pan.value = p; s.connect(to); return s; };
    const buf = (sec, fn) => { const n = Math.round(sr * sec), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0); fn(d, n); let m = 1e-4; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] /= m; return b; };
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1;
    // corda: um sopro de ruido que gira num atraso do tamanho da nota e vai perdendo brilho
    const strings = new Map(), string = (n, kind) => {
      const k = n + kind; if (strings.has(k)) return strings.get(k); const mute = kind === 'x', f = hz(n), P = sr / f, keep = mute ? .945 : kind === 'b' ? .9965 : .9985, br = mute ? .30 : kind === 'c' ? .62 : .50;
      const b = buf(mute ? .34 : kind === 'b' ? 3.2 : 2.6, (d, len) => { const N = Math.floor(P - br), fr = P - br - N, L = new Float32Array(N + 2), pk = Math.max(1, Math.round(N * .16)); let lp = 0; for (let i = 0; i < N + 2; i++) { lp += (rnd() - lp) * (kind === 'b' ? .35 : .75); L[i] = lp; } for (let i = N + 1; i >= pk; i--) L[i] -= L[i - pk] * .8; let p = 0, z = 0, M = N + 2; for (let i = 0; i < len; i++) { const a = L[(p + M - N) % M], c = L[(p + M - N - 1) % M], y = a + (c - a) * fr, v = (y * (1 - br) + z * br) * keep; z = y; L[p] = v; p = (p + 1) % M; d[i] = v * Math.min(1, (len - i) / (sr * .05)); } });
      strings.set(k, b); return b;
    };
    // ---------------- mesa: distorcao, caixa da guitarra, eco e sala
    const g = gain(1, dest), glue = ac.createDynamicsCompressor(); glue.threshold.value = -15; glue.ratio.value = 3; glue.attack.value = .012; glue.release.value = .16; glue.connect(g); const lp = filt('lowpass', 16000, .3, glue);
    const curve = drive => { const c = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1; c[i] = Math.tanh(drive * (x + .06)) - Math.tanh(drive * .06) + .10 * Math.tanh(drive * 3 * x); } return c; };
    const amp = (p, drive, vol, mid, send) => { const o = gain(vol, pan(p, lp)); if (send) { const e = ac.createDelay(1), fb = gain(.30, e), w = gain(.26, pan(-p * .8, lp)); e.delayTime.value = send; e.connect(fb); e.connect(w); o.connect(e); } const c2 = filt('lowpass', 5200, .6, o), c1 = filt('lowpass', 4300, .9, c2), pr = filt('peaking', mid, .9, c1, 5), sc = filt('peaking', 430, 1, pr, -4.5), lo = filt('highpass', 85, .7, sc), sh = ac.createWaveShaper(); sh.curve = curve(drive); sh.oversample = '4x'; sh.connect(lo); return filt('highpass', 130, .5, sh); };
    const L = amp(-.72, 9, .30, 2100), R = amp(.72, 8, .30, 2500), LEAD = amp(.12, 11, .22, 1500, .33), clean = gain(1.25, pan(-.25, lp)), cleanFx = (() => { const e = ac.createDelay(1), fb = gain(.38, e), w = gain(.40, pan(.5, lp)); e.delayTime.value = .34; e.connect(fb); e.connect(w); return e; })(); clean.connect(cleanFx);
    const bassO = gain(.62, lp), bassLp = filt('lowpass', 1500, .6, bassO), bassSh = ac.createWaveShaper(); bassSh.curve = curve(2.2); bassSh.oversample = '2x'; bassSh.connect(bassLp);
    const drums = gain(1, lp), room = ac.createConvolver(); { const n = Math.round(sr * .55), b = ac.createBuffer(2, n, sr); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = rnd() * Math.exp(-7 * i / n) * (i < sr * .008 ? 0 : 1); } room.buffer = b; } room.connect(gain(.20, lp)); const snr = gain(1, drums); snr.connect(room);
    // ---------------- pecas da bateria
    const hp = (d, a) => { let x = 0, y = 0; for (let i = 0; i < d.length; i++) { const v = d[i]; y = a * (y + v - x); x = v; d[i] = y; } }, metal = [205.3, 304.4, 369.6, 522.7, 800.6, 1137.3];
    const KIT = {
      k: buf(.34, (d, n) => { let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += (47 + 150 * Math.exp(-t * 42)) / sr; d[i] = Math.tanh(2.1 * Math.sin(6.2832 * ph) * Math.exp(-t * 11)) + rnd() * .55 * Math.exp(-t * 260); } }),
      s: buf(.32, (d, n) => { let z = 0; for (let i = 0; i < n; i++) { const t = i / sr, w = rnd(); z += (w - z) * .55; d[i] = (w - z * .6) * Math.exp(-t * 19) * .95 + (Math.sin(6.2832 * (186 * t + 2.2 * (1 - Math.exp(-t * 60)))) + .55 * Math.sin(6.2832 * 331 * t)) * Math.exp(-t * 26) * .85; d[i] = Math.tanh(d[i] * 1.6); } }),
      h: buf(.07, d => { for (let i = 0; i < d.length; i++) { const t = i / sr; let m = 0; for (const f of metal) m += Math.sign(Math.sin(6.2832 * f * 7.1 * t)); d[i] = (m / 6 * .5 + rnd() * .6) * Math.exp(-t * 70); } hp(d, .45); }),
      o: buf(.42, d => { for (let i = 0; i < d.length; i++) { const t = i / sr; let m = 0; for (const f of metal) m += Math.sign(Math.sin(6.2832 * f * 6.7 * t)); d[i] = (m / 6 * .45 + rnd() * .7) * Math.exp(-t * 11); } hp(d, .5); }),
      c: buf(1.9, d => { for (let i = 0; i < d.length; i++) { const t = i / sr; let m = 0; for (const f of metal) m += Math.sin(6.2832 * f * 9.3 * t + 3 * Math.sin(6.2832 * f * 2.7 * t)); d[i] = (m / 6 * .35 + rnd() * .8) * (Math.exp(-t * 2.6) * .8 + .5 * Math.exp(-t * 30)); } hp(d, .55); }),
      t: buf(.42, (d, n) => { let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += (92 + 70 * Math.exp(-t * 24)) / sr; d[i] = Math.sin(6.2832 * ph) * Math.exp(-t * 9) + rnd() * .22 * Math.exp(-t * 90); } })
    }; KIT.r = KIT.s;
    const live = new Set(), play = (b, t, v, to, len, rate = 1, slide) => { const s = ac.createBufferSource(), e = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; s.connect(e); e.connect(to); e.gain.setValueAtTime(v, t); const end = Math.min(len, b.duration / rate); e.gain.setValueAtTime(v, t + end * .999); e.gain.linearRampToValueAtTime(0, t + end + .022); if (slide) { s.playbackRate.setValueAtTime(rate, t); for (let k = 1; k < 14 && t + .16 + k * .045 < t + end; k++) s.playbackRate.linearRampToValueAtTime(rate * (1 + (k % 2 ? 1 : -1) * .006), t + .16 + k * .045); } s.start(t); s.stop(t + end + .03); live.add(s); s.onended = () => { live.delete(s); e.disconnect(); }; };
    const hum = (t, a) => t + Math.random() * a, chord = (n, t, len, mute) => { for (const [A, d] of [[L, -1], [R, 1]]) for (const [i, v] of [[0, 1], [7, .8], [12, .55]]) play(string(n + i, mute ? 'x' : 'g'), hum(t, .006), v * (mute ? .52 : .46), A, len, 1 + d * .0014); };
    const line = (o, t) => { const u = cells(o), out = []; u.t.forEach((v, i) => { if (v !== '-' && v !== '.') out.push([i * u.w, +v.replace('x', ''), lens(u.t, i) * u.w, v[0] === 'x']); }); return out; };
    const cache = new Map(), parsed = s => { let v = cache.get(s); if (!v) cache.set(s, v = line(s)); return v; };
    let song = null, plan = [];
    const load = name => { song = SONGS[name]; plan = [...song.ordem].flatMap((q, i, a) => song.p[q].g ? [0, 1, 2, 3].map(b => ({ s: song.p[q], b, first: b === 0, last: b === 3 && a[(i + 1) % a.length] !== q })) : [0, 1, 2, 3].map(b => ({ s: song.p[q], b, first: b === 0 }))); return { sp: 15 / song.bpm, vol: song.vol, steps: plan.length * 16, nome: song.nome }; };
    // i conta semicolcheias desde o comeco da musica
    const step = (i, t) => {
      const sp = 15 / song.bpm, bar = plan[Math.floor(i / 16) % plan.length], k = i % 16, S = bar.s, b = bar.b, K = song.tom;
      const at = (l, f) => { if (l) for (const [q, n, len, x] of parsed(l[b % l.length])) if (q === k) f(n, len * sp, x); };
      at(S.g, (n, len, x) => { chord(K + n, t, x ? .16 : len * .97, x); }); at(S.b || S.g, (n, len, x) => play(string(K + n - 12 < 26 ? K + n : K + n - 12, 'b'), hum(t, .004), x ? .62 : .72, bassSh, x ? sp * 1.8 : len * .95));
      at(S.l, (n, len) => play(string(K + 12 + n, 'g'), hum(t, .005), .85, LEAD, len * .98, 1, len > .3)); at(S.c, (n, len) => { play(string(K + 12 + n, 'c'), hum(t, .006), .55, clean, sp * 7, 1); });
      const P = bar.last ? D.vira : D[S.d], acc = k % 4 === 0 ? 1 : .72; for (const q in P) if (P[q][k] === 'x' || P[q][k] === 'r') { const r = P[q][k] === 'r'; play(KIT[q], hum(t, .003), ({ k: .62, s: .50, h: .13 * acc, o: .12 * acc, t: .46 })[q] * (r ? .35 : 1) * (.94 + Math.random() * .12), q === 's' || q === 't' ? snr : drums, 9, q === 't' ? [1.5, 1.5, 1.2, 1][k >> 2 & 3] : 1); }
      if (bar.first && S.g && S.d !== 'so' && S.d !== 'nada' && k === 0 || S.cr && k === 0 && b % 2 === 0) play(KIT.c, t, .20, drums, 9);
    };
    // guitarras e pecas ficam prontas antes de a musica comecar
    const jobs = name => { const s = SONGS[name], m = new Map(); for (const p of Object.values(s.p)) for (const [q, o, ks] of [['g', [0, 7, 12], 1], ['b', null, 0], ['l', [12], 1], ['c', [12], 2]]) for (const l of p[q] || (q === 'b' ? p.g : 0) || []) for (const [, n, , x] of parsed(l)) for (const a of o || [s.tom + n - 12 < 26 ? 0 : -12]) { const k = ks === 2 ? 'c' : ks ? x ? 'x' : 'g' : 'b', v = s.tom + n + a; if (!strings.has(v + k)) m.set(v + k, () => string(v, k)); } return [...m.values()]; }, warm = name => jobs(name).forEach(f => f());
    const stop = () => { for (const s of live) { try { s.stop(); } catch { } } live.clear(); };
    return { g, lp, load, step, warm, jobs, stop };
  };
})();
