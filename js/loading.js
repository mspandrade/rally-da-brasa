// Tela de carregamento: aparece antes dos arquivos pesados.
(() => {
  const $ = id => document.getElementById(id), S = RALI.STAGE, P = RALI.P; let go = null; try { go = JSON.parse(sessionStorage.rali_go || 'null'); delete sessionStorage.rali_go; } catch { }
  RALI.pending = go;
  const TIPS = ['O número da nota é a força da curva: 1 é quase um retorno, 6 é quase reta.', 'Solte o acelerador antes da curva e volte a acelerar na metade dela.', 'O freio de mão gira a traseira. Um toque curto basta.', 'Poça segura o carro. Passe entre elas quando der.', 'Fora da pista a aderência cai. A suspensão nova ajuda.', 'No replay, a tecla C troca a câmera.', 'Corrida sem voltar à pista rende um bônus de prova limpa.', 'Bateu feio? Volte 4 segundos no tempo, até três vezes por corrida.', 'Acelere junto com o “Já!” para uma largada perfeita.', 'Colado atrás de outro carro, o ar segura menos. Use o vácuo para passar.', 'Na neve, freie mais cedo e gire o volante devagar.', 'Contra o relógio, o carro transparente é a sua melhor volta.', 'No asfalto o carro agarra mais, mas derrapar custa mais tempo.', 'De dentro do carro, os retrovisores mostram quem vem atrás.'];
  $('lhead').innerHTML = go ? `<h1>${S.name}</h1>${RALI.filete()}<p id="lsub"></p>` : RALI.logo(); $('lfrase').textContent = RALI.frase();
  if (go) { const k = go.kind === 'cup' ? P.CUPS[go.cup].name + ', ' : ''; $('lsub').textContent = k + RALI.weatherName(S.index, RALI.LIGHT.index) + (S.rev ? ', sentido invertido' : '') + (go.gap ? ', largada em intervalos' : ''); }
  $('lmap').innerHTML = RALI.mapSVG(S.index, S.rev).svg; const tip = TIPS[Math.random() * TIPS.length | 0]; $('ltext').textContent = tip;
  RALI.progress = f => { $('lbar').firstChild.style.setProperty('--p', f); return new Promise(r => setTimeout(r, 24)); }; RALI.progress(.04);
})();
