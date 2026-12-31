# Rally da Brasa

Abra `index.html` com dois cliques (Chrome, Edge ou Firefox). Precisa de internet: o motor Three.js é baixado do jsDelivr ao abrir.

## Como jogar

- **Campeonato**: três copas (5, 6 e 7 etapas). Terminar uma copa entre os três primeiros abre a próxima. O prêmio compra carros, pintura, rodas, adesivos e peças na **Garagem**.
- **Oficina**: na copa, o dano do carro passa de uma etapa para a outra. A equipe tem 45 minutos grátis para consertar; o que passar disso é hora extra, paga em créditos.
- **Batidas mudam a direção**: bater um canto da frente entorta a roda (o carro puxa para aquele lado e vira menos); bater a traseira entorta o eixo de trás. Em **Opções, Danos** dá para escolher Desligados, Leves ou Completos. Voltar no tempo desfaz.
- **Corrida rápida**: escolha lugar (Erechim, Ushuaia, Jalapão, Costa Potiguar, Lençóis), clima, sentido, voltas, rivais e dificuldade.
- **Desafio do dia**: uma prova sorteada pela data, com carro emprestado e prêmio pelo melhor resultado.
- **Largada em intervalos**: um carro sai a cada 7 segundos e vale o menor tempo, como no rali de verdade.
- **Contra o relógio**: medalhas por tempo e um fantasma da sua melhor volta.
- No fim da corrida há **replay**, e na pausa há **modo foto**.

As pistas são inspiradas nas regiões; o traçado é próprio do jogo, não é cópia de uma etapa real.

| Ação | Teclado | Controle |
|---|---|---|
| Acelerar, frear | ↑ ↓ ou W S | gatilhos |
| Virar | ← → ou A D | analógico |
| Freio de mão | Espaço | A |
| Câmera (próxima, distante, cabine, capô, para-choque) / olhar para trás | C / B | Y |
| Voltar à pista | R | Select |
| Voltar 4 segundos no tempo (3 por corrida) | T | direcional para baixo |
| Marchas (câmbio manual) | E e Q | B e X |
| Pausa | Esc | Start |

As teclas podem ser trocadas em **Opções, Teclas**. Trocar de lugar, clima ou qualidade gráfica recarrega a página. O progresso fica salvo no navegador: limpar os dados do navegador apaga a campanha.

## Arquivos

- `js/marca.js`, `assets/fonte.css`: cores, emblema, logotipo, frases e a letra do jogo
- `js/stages.js`: lugares, climas e luz
- `js/track.js`, `js/world.js`: traçado, relevo, chão, nuvens e água
- `js/regiao.js`: o que só existe em cada região (araucária, buriti, bananeira, igreja, casas, placas, cataventos)
- `js/mata.js`: árvores em três distâncias (modelo cheio, simples e imagem), escolhidas uma a uma
- `js/largada.js`: arco, semáforo, tendas, barreiras, tambores de brasa e placas de percurso
- `js/estilo.js`: desenhos, adesivos, rodas e cores da personalização
- `js/fagulha.js`: fagulhas das telas
- `js/flora.js`, `js/crowd.js`, `js/trackside.js`: vegetação, público, placas, fitas e barracas
- `js/beira.js`: cercas, postes, defensas, vila e farol
- `js/cockpit.js`, `assets/cabin.js`: interior do carro, luvas, telas e espelhos
- `js/textures.js`, `js/garage.js`: materiais, pintura e modelos dos carros
- `js/car.js`: física e rivais
- `js/damage.js`: danos do carro (amassados, peças que caem, vidros, faróis e fumaça)
- `js/skill.js`, `js/assist.js`: bônus de pilotagem e linha de freada
- `js/breakables.js`: placas, fenos, bandeiras e barracas que quebram na batida
- `js/career.js`: copas, preços, peças, medalhas e progresso salvo
- `js/fx.js`, `js/weather.js`, `js/post.js`: poeira, chuva, neve e tratamento da imagem
- `js/audio.js`: motor, ambiente e efeitos, tudo gerado por código
- `js/banda.js`: as onze músicas de rock (guitarras, baixo e bateria), originais e tocadas na hora
- `js/hud.js`, `js/ui.js`, `js/loading.js`, `style.css`: painel, menus e carregamento
- `js/replay.js`: gravação e câmeras do replay
- `js/main.js`: junta tudo e conduz a corrida
- `tools/carro.py`: forma dos três carros (hatch, sedã e utilitário)
- `tools/build_assets.py`: gera os modelos no Blender (`assets/models.blend` e `assets/models.js`)

Para refazer os modelos: `blender --background --factory-startup --python tools/build_assets.py`

Para refazer o interior: `blender --background --factory-startup --python tools/build_cabin.py`. Para refazer a letra: `python tools/build_font.py`

Para refazer as texturas (`assets/textures.js`, a partir das fotos em `tools/fotos/`): `blender --background --factory-startup --python tools/build_textures.py`

## Créditos

As texturas de chão, rocha, casca, madeira e telha vêm de fotos do [Poly Haven](https://polyhaven.com), com licença CC0 (uso livre): `stony_dirt_path`, `rocky_gravel`, `leafy_grass`, `forest_leaves_03`, `rock_face_03`, `japanese_hackberry_bark`, `weathered_brown_planks` e `roof_09`. O jogo já leva tudo embutido; a pasta `tools/fotos/` só é usada para refazer o arquivo.
