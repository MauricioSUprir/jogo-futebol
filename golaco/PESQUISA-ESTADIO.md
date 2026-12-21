# GOLAÇO — pesquisa do estádio: rede que balança, efeito de gol, torcida e som

Pedido do dono (10/10): "quero um efeito de rede, efeito de gol, quando a rede balança, quando sai gol, isso que eu
quero, que tenha torcida no estádio, e com barulho de torcida". Esta é a primeira versão (a Etapa 6 completa traz
torcida cantando alto, pré-jogo, replay e comemoração). Tudo aqui é DESENHO e SOM: a lógica do jogo e o hash não
mudam (`tools/hash-igual.mjs` IGUAL, `tools/hash-partida.mjs` IGUAL à publicada) — menos a seção 6 (rede véu de noiva,
11/10), que muda a FORMA da rede também na física da bola atrás da linha.

## 1. Rede que balança (`js/render/rede-onda.js`, `js/render/campo.js`)

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| Patente EA US 8.000.947, "Particle-based cloth simulation using Verlet integration with fixed and stiff-spring constraints supporting collision detection and reaction with projectiles in sports video games" | Rede de jogo de esporte como malha de partículas com molas, pontos presos na armação, reação localizada à bola e propagação pelo tecido; antes disso os jogos usavam animação ou corpos rígidos | Os três sinais visuais: bolsa NO PONTO da batida, onda que corre pelo pano e borda presa na armação (`fixo()`: 0 na trave, travessão e barras). Sem simular partículas: a resposta é analítica no vertex shader (sem estado na GPU, igual em todo quadro, barata no celular) |
| Daniel Holden, "Spring-It-On: The Game Developer's Spring-Roll-Call" (a mesma referência da mola da câmera) | Mola amortecida exata; subamortecida passa do ponto e volta | A bolsa é a resposta de um oscilador subamortecido a um impulso: e^(−ζωτ)·sin(ω_d τ), 2 Hz, ζ = 0,3 — pico em 0,106 s, volta passando do ponto (−37%) e para em ~1,1 s (janela até 1,6 s) |
| Ondaleta de Ricker ("chapéu mexicano", sismologia) | Pulso que se propaga com um lóbulo positivo e dois negativos | A onda que corre pelo pano a 6,5 m/s a partir da batida (o "balanço") |
| three.js r170 — `Material.onBeforeCompile`, `customProgramCacheKey`, uniforms de vetor (`uniform4fv` com Float32Array) | Injetar código no shader de um material pronto, sem perder luz, névoa e mapa | A rede continua um `MeshLambertMaterial` com a mesma textura; o vertex shader ganha `redeDesloc` (REDE_GLSL gerado das MESMAS constantes da conta em JS) e até 4 batidas em `uRedeA/uRedeB` |
| Física da bola do projeto (`bola.js`: rede devolve 2% da velocidade) | A bola "morre" no plano da rede | A bola DESENHADA entra na bolsa e volta com ela (`empurraoBola`): a bola encostada vai junto quando a rede estufa e a rede que volta nunca passa por dentro dela (teste: ≤ 1 cm) — o ponto da física (e o hash) fica igual |

Números escolhidos (testados em `tools/teste-rede.mjs` com a física de verdade): bolsa = 0,7·(1 − e^(−v/14)) m (25 m/s →
0,58 m; 5 m/s → 0,21 m; abaixo de 0,8 m/s nada), raio 0,75 m, borda presa de 0,6 m (0,25 m na barra do chão — o chute
rasteiro também estufa), centro da bolsa a ≥ 0,55 m da armação (batida no canto faz a bolsa na parte solta, não uma dobra
na trave), 30% da batida chega aos outros panos do mesmo gol. Batidas achadas comparando a bola antes/depois de cada passo
(encostada no plano e perdendo ≥ metade da velocidade normal): por dentro estufa para fora; por fora (lateral, teto, fundo
por trás) afunda para dentro; trave, travessão, bola por cima e para fora não contam.

## 2. Efeito de gol (`js/hud.js`, `css/estilo.css`, `js/render/camera.js`)

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| Squirrel Eiserloh, "Math for Game Programmers: Juicing Your Cameras With Math" (GDC 2016) | Tremor de câmera por "trauma" que decai, com ruído suave (não aleatório quadro a quadro), translação + rotação pequenas | Tremor que decai em 0,3 s, soma de senos lentos (6–9,5 Hz, determinístico), ≤ 12 cm (a 44 m do foco: ~0,15°), metade dele no "olhar"; zoom de 9% que entra em 0,35 s e sai até 2,4 s; o foco puxa 30% para a boca do gol |
| MDN `prefers-reduced-motion` | Quem pede menos movimento no sistema | Sem tremor, metade do zoom e o "GOL!" sem a animação de batida |
| Transmissões de TV / EA FC (o "GOL" gráfico) | O gráfico entra logo depois do lance, sem tampar a jogada | "GOL!" entra 0,3 s depois (a rede estufa primeiro, sem nada na frente), no terço de CIMA, por cima da torcida (depois da contraprova: na câmera do gol a boca do gol fica do meio para baixo; no celular, compacto entre o analógico e os botões — seção 5); o autor e o minuto saíram na integração (dono, 10/10: "não quero narração em cima"); placar pulsando (só brilho, sem mudar de tamanho: nada encosta no minimapa); some em 2,4 s, antes da saída de bola (2,5 s, `PARTIDA.golPausa`), e não pega toque nem clique |

## 3. Torcida no estádio (`js/render/torcida-dados.js`, `js/render/torcida.js`)

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| NVIDIA GPU Gems 3, cap. 2 "Animated Crowd Rendering" (B. Dudash) | Milhares de personagens numa chamada (instancing), animação na GPU, nível de detalhe para quem está longe | Os torcedores em 3 malhas instanciadas, uma por arquibancada (≤ 3 chamadas de desenho; corte por caixa contra o frustum da câmera: com a câmera de TV no meio-campo os dois fundos — 60% da torcida — nem vão para a GPU), pose/pulo/balanço no vertex shader por uniforms de ânimo, nada por quadro na CPU além do corte; quantidade por qualidade (Baixa 38% das cadeiras e sem animação, Média 62%, Alta 90%) |
| Akenine-Möller et al., "Real-Time Rendering", billboards axiais | Objeto simétrico em volta do eixo vertical (árvore, pessoa) pode ser um quadro que gira só em y | Cada torcedor é um quadro virado para a câmera girando em y (de longe, gente; sem tombar de cima) |
| Ben Golus, "Anti-aliased Alpha Test: The Esoteric Alpha To Coverage"; Ignacio Castaño, "Computing Alpha Mipmaps" | O mipmap tira opacidade das partes finas e a figura "some" de longe; corrigir o alfa pelo nível do mipmap | `a · (1 + 0,22·nível)` no fragment shader: braços e cabeças não somem de longe |
| Atlas por máscaras (técnica comum de impostores coloridos por instância) | Uma figura em tons de região + cor por instância | Atlas de 8 poses desenhado por código (SDF de cápsulas/círculos), canais = pesos de camisa, pele, cabelo/calça e o resto = acento (cachecol): cada torcedor tem camisa, pele e cabelo próprios sem textura nova; os pesos já vêm vezes a cobertura (o mipmap médio continua certo) |
| Regulamentos de estádio (UEFA, segregação de torcidas) e o costume dos estádios | Torcida visitante num setor separado por cadeiras vazias | Golaço FC (mandante) em quase tudo (87,6% na Alta), organizada no fundo +x (sempre em pé, pulando no ritmo, cachecóis), setor visitante (Ventania FC, branco e cinza) no fundo −x com 4 m de cadeiras vazias de cada lado, alguns visitantes espalhados |
| Mosaicos de torcida (coreografia) | O desenho na arquibancada feito pelas pessoas | As cadeiras do "GOLAÇO" do lado de lá viram camisas verdes: o nome continua lendo com a torcida sentada em cima |

Ânimo (`js/render/emocao.js`, o mesmo para a torcida 3D e o som): murmúrio pela bola no terço final de qualquer lado; a
torcida do time que ataca levanta; gol = explosão (todo mundo em pé, braços para cima, pulando; segura 2,6 s e cai em ~3,5 s)
e a outra torcida põe a mão na cabeça; chute perigoso perdido (defesa, trave, para fora rente à trave) = "uuuh" e mãos na
cabeça; a outra torcida aplaude a defesa; apitos na saída, no intervalo e no fim. A regra da pose é a mesma no shader e em
`poseDoTorcedor` (testada em Node).

## 4. Som da torcida (`js/render/som.js`, `assets/sons/`)

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| MDN, "Autoplay guide for media and Web Audio APIs"; Chrome, "Autoplay policy" | O AudioContext só toca depois de um gesto; criar/retomar (`resume`) dentro dele | O contexto só é CRIADO no primeiro toque, clique ou tecla (nada antes, sem aviso no console); página escondida suspende |
| Sound Particles, "How Paul Boechler Created Live Stadium Crowds From FIFA Recordings" (o sistema de torcida do FIFA usado nas transmissões de 2020) | Uma base de torcida "de fundo" de gravações reais + camadas disparadas pelo jogo (gol, quem marcou, lance) com os melhores momentos destacados | Base: murmúrio do estádio em laço; camada "agitada" que sobe com a bola no terço final; canto ao fundo indo e voltando; reações disparadas pelos eventos (explosão do gol, "uuuh", palmas); tudo gravação real de estádio/torcida |
| MDN `AudioBufferSourceNode.loopStart/loopEnd`; atraso/enchimento do codificador MP3 (LAME) | Laço por pontos; o MP3 pode ganhar silêncio no começo/fim | Laços com cruzamento de potência igual e 0,25 s de margem periódica dos dois lados: o jogo toca de 0,25 s até 0,25 s + período — sem buraco nem estalo mesmo se o decodificador não cortar o atraso (conferido: emenda abaixo do passo típico do sinal) |
| MDN `BiquadFilterNode`, `DynamicsCompressorNode`, `AudioParam.setTargetAtTime` | Filtros, compressor, rampas suaves | Pausa abaixa e abafa a torcida (passa-baixas 900 Hz); compressor no fim (gol + laços não estouram); ganhos mudam com rampa (0,35 s) e só quando o alvo muda |
| Gravações livres | — | Work With Sounds / Torsten Nilsson, "Football Austria vs. Sweden" (Ernst Happel, CC BY 4.0): murmúrio, agitado, canto e "uuuh"; Gregor Quendel, "Free Crowd Cheering Sounds" (CC BY 4.0): explosão do gol e palmas; SpliceSound, apito do árbitro (CC0). Créditos em `assets/sons/CREDITOS.md` |

Sem gravação livre boa: o "chuá" da bola na rede e a batida do chute são feitos por código (ruído filtrado com envelope
curto; grave que cai). O "uuuh" é um trecho real da gravação do estádio (reação a um lance), não um "uuuh" de estúdio.

## 5. Correções depois da contraprova (fonte → o que aproveitamos)

A contraprova adversarial achou 1 bloqueante (B1), 5 importantes (I1–I5) e 10 menores (M1–M10). O que foi pesquisado
para cada correção:

| Achado | Fonte | O que aproveitamos |
|---|---|---|
| I2 rede que quase não se via; I3 torcida fora do quadro no celular | Gramática de transmissão de TV (o diretor CORTA para o plano fechado depois do gol; o eixo de 180°: a câmera fica do mesmo lado para esquerda e direita não inverterem) | No gol da partida a transmissão corta para a câmera do gol (`camera.js CAMERA_GOL`): do lado da câmera de TV, baixa (2,6 m) e ~60° fora do eixo do gol — a rede de fundo estufa de PERFIL (a bolsa anda ~37 px na tela; na câmera de TV andava ~13 px) e a arquibancada atrás do gol (a organizada explodindo) enche ~29% do quadro, no PC e no celular. Volta com outro corte na saída de bola. Intervalo e fim: plano geral do estádio |
| idem (enjoo) | Guias de conforto de câmera em jogos e realidade virtual (Meta/Oculus, "locomotion": aceleração contínua da câmera enjoa; corte instantâneo não) e Eiserloh (GDC 2016) | Nada de travelling rápido até o gol: só cortes; dentro do plano, aproximação lenta (o fov fecha 7% em 2,5 s) e um tranco de 3,5 cm que morre em 0,22 s; com "reduzir movimento" do sistema, sem aproximar nem tremer |
| I2 (luz) | GPU Gems 1, cap. 1 (Finch, "Effective Water Simulation from Physical Models"): a normal da superfície deslocada no vertex shader sai da derivada do deslocamento; three.js r170 `beginnormal_vertex`/`objectNormal` | O shader da rede refaz a normal pela inclinação da bolsa (diferença finita a 10 cm nos dois eixos do pano, com `redeFixo`): a luz muda na dobra |
| M1 bola furando a rede nos cantos | Müller et al., "Position Based Dynamics" (2007): restrições resolvidas por projeção, em passadas (Gauss-Seidel) | `empurraoBola` termina projetando a bola desenhada contra CADA pano deformado em que a física encosta, em 3 passadas: em 14 partidas, quadros com furo > 1 cm 284 → 0 (pior 6,7 → 0,1 cm) |
| I1 grito do gol atrasado | Vroomen e Keetels (2010), "Perception of intersensory synchrony: a tutorial review": som atrasado mais que ~0,1–0,2 s deixa de "pertencer" ao lance | O recorte do grito começa na subida (5,3 s da gravação): já sai a ~6 dB do pico (antes, −34 dB nos primeiros 2,5 s; só ficava alto aos 4–5 s, depois da saída de bola) |
| I4 a casa rugia no gol do visitante | Sound Particles sobre a torcida do FIFA (reações por time: festa de um lado, lamento do outro) | O barulho geral só vai ao máximo no gol da casa; no gol do visitante cai para ~0,06 em 0,5 s e só toca a festa do setor visitante, baixa e abafada |
| I5 apito do início | MDN e Chrome, política de reprodução automática (o som só começa num gesto) | O apito da saída do começo fica PENDENTE e toca quando o som é liberado, se em até 6 s; o "Reiniciar partida" também apita |
| M7 som desligado ligava o Web Audio | MDN `AudioContext.suspend()` (libera o hardware de áudio: menos CPU e bateria) | Desligado, o gesto não cria contexto e nada baixa; desligar com o contexto rodando abaixa e SUSPENDE |
| M3 custo por pixel da torcida | Guias de GPU de celular (Arm Mali Best Practices e Apple Metal Best Practices: geometria com alpha test custa por pixel; desenhar da frente para trás; quadros justos); Persson (Humus), "Particle trimming" (polígono justo em volta do sprite corta a sobreposição) | Quadro de cada torcedor na medida da pose (`CAIXA_POSE`: sentado 38% do quadro cheio, média 58%) e torcedores da fileira da frente para cima (o teste de profundidade descarta cedo os de trás) |
| M4 trocar a qualidade remontava a torcida | three.js `InstancedBufferGeometry.instanceCount` | Todos os torcedores montados uma vez e as qualidades são prefixos (o mesmo sorteio por cadeira): trocar = quantos desenhar e um uniform (0,9 ms com a CPU 4× mais lenta; antes ~300 ms) |
| M5 autor do gol errado | Critérios de súmula para gol contra (Premier League e UEFA, "goal accreditation": chute no alvo desviado conta para quem chutou; o último toque de verdade de outro jogador do adversário é gol contra) | `autor-gol.js`: último toque pelos eventos (a condução e o domínio contam); desvio/defesa do adversário depois do chute → gol de quem chutou |
| M9 contas do shader e do JS escritas à mão duas vezes | WebGL2 + `EXT_color_buffer_float` (ler de volta, em float, o que o shader calculou) | A pose (`POSE_GLSL`) sai das mesmas constantes do JS (`POSE_REGRA`), e o `teste-estadio` avalia a pose e a rede NO SHADER de verdade (4096 casos cada) e compara com o JS |
| B1 teste preso à semente 6 | — | Gol roteirizado no `teste-estadio` (`tools/lib/gol-roteirizado.mjs`: a física da bola com velocidade conhecida, defensores e goleiro fora do caminho) e gol de verdade achado em Node para os prints (`tools/lib/acha-gol.mjs`); conferido com a lógica do PR 1 e do PR 3 por cima desta branch |
| M2 "GOL!" embaixo dos botões | Layout medido nos celulares (568×320, 667×375, 844×390) | No celular, o "GOL!" fica compacto logo abaixo da barra de cima e no meio, entre o analógico e o arco de botões; no PC, no terço de cima (na câmera do gol a boca do gol fica do meio para baixo) |

## 6. Estádio cheio e som da torcida durante o jogo (pedido de 11/10)

Pedido do dono: "Coloca mais torcida no estádio, bandeirões, sinalizadores, e bota som de torcida também, pra durante o
jogo". Medido antes: o murmúrio do jogo saía a −26,9 dBFS (o apito 14,6 dB acima, e no celular a torcida "sumia"), o
canto só se ouvia em 35% do tempo e havia 1 canto só (laço de 14 s); no iPhone com a chave de silencioso o jogo ficava
mudo e, depois de bloquear a tela, o som não voltava. Na imagem, as fileiras da frente (as que a câmera de TV mostra)
estavam 37/62/88% ocupadas (Baixa/Média/Alta), o lado de cá não existia (embaixo da câmera, só o verso preto das
placas) e não havia faixa, bandeira nem sinalizador.

### 6.1 Som (`js/render/som.js`, `mixagem.js`, `festa.js`, `assets/sons/`)

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| WebKit Bugzilla 237322 (Web Audio mudo com a chave de silencioso do iPhone) | O Web Audio sai pelo canal da campainha (sessão 'ambient') e a chave de silencioso cala; a saída da Apple é `navigator.audioSession.type = 'playback'` (iOS 16.4/17+), antes de criar ou retomar o contexto | Com o som ligado, `'playback'` antes de criar/retomar; desligado, volta a `'auto'` (`teste-som-jogo` M6) |
| MDN, `AudioSession.type` | 'playback' é exclusivo (pausa a música de outro app); 'ambient' mistura | Escolhido 'playback': o jogo tem som mesmo no silencioso (o custo é pausar a música de outro app) |
| WebKit Bugzilla 264473 | Os tipos 'transient'/'transient-solo' tocam sem som no iOS 17/18 | Nunca usar 'transient' |
| WebKit Bugzilla 276016 e fórum PlayCanvas (iOS: áudio que não volta depois de minimizar) | Depois de minimizar/bloquear, o contexto fica 'interrupted' e não volta sozinho | `statechange` + `visibilitychange`/`pageshow` tentam retomar; se não voltar a 'running', os ouvintes de gesto ficam armados e o próximo toque retoma; `estado` sempre o do contexto (M7: suspensão vinda de fora + 1 toque → 'running') |
| Chrome Developers, "Autoplay policy" / "Web Audio autoplay" | Retomar em click/touchend/pointerup; o pointerdown de toque não vale como gesto | Mantido (o som.js já ouvia touchend e pointerup; medido: 'running' no 1º toque, M1) |
| Audiokinetic, "Mastering a Game with Wwise, Part 1" (metas da PlayStation); Designing Sound, entrevista com Garry Taylor (Sony) | −23 LUFS no console e −18 LUFS (±2 LU) no portátil, pico real ≤ −1 dBTP | Cada gravação medida em LUFS (EBU R128) e nivelada para um alvo único (`MIXAGEM.alvoLufs` −16: celular, alto-falante pequeno, estádio) e limitador no fim da cadeia com pico ≤ −1 dBFS (M10) |
| Rob Bridgett, "Mobile loudness: an adaptive approach" | No celular (ambiente barulhento) vale compressão em tempo real puxando para o alvo | Limitador (`DynamicsCompressorNode` razão 20, ataque 2 ms) no master; as reações abaixam o leito e os cantos ~4 dB (`MIXAGEM.reacao`) em vez de somar por cima |
| TV Technology sobre o FIFA 10 (torcida gravada com Holophone) | Base de torcida gravada no estádio + reações disparadas por lance ("ohhs", "ahhs") + cantos isolados numa camada própria | Três camadas: leito (murmúrio + agito), cantos numa agenda própria (`festa.js`: ~2/3 do tempo calmo cantando, 4 cantos (2 gerais — o 1º também é o do setor visitante, abafado —, incentivo e festa), troca sem repetir) e reações disparadas (gol, "uuuh" ×2, palmas, vaia) |
| Sound Particles, Paul Boechler sobre a torcida do FIFA nas transmissões de 2020 | Operação "tipo DJ": um botão por tipo de lance e um fader de intensidade | O fader é o ânimo (`emocao.js`) e os botões são os eventos: incentivo com a casa atacando, festa depois do gol, vaia com a posse longa do visitante (§6.3), canto do setor visitante depois do gol deles (abafado, à esquerda) |
| Freesound (licenças conferidas uma a uma; créditos em `assets/sons/CREDITOS.md`) | — | Cantos: duas gravações de organizada brasileira (Bruna32U, CC0; três trechos) — a do clássico de Milão no San Siro (neilraouf, CC0) saiu antes da publicação, porque a torcida podia cantar o nome de um clube de verdade (os times daqui são fictícios); batucada (reinsamba, CC BY 4.0; 153,6 batidas/min — o pulo da organizada vai no tempo dela por `relogioBatida`); 2º "uuuh" de 60 mil pessoas no Brasil (felix.blume, CC0); vaia (Julien_Matthey, CC0). Transcritas com faster-whisper: nenhuma narração nem fala inteligível. Descartados: BBC Sound Effects (licença RemArc só pessoal/educacional) e o pacote Sonniss (proíbe redistribuir o som solto) |

### 6.2 Torcida cheia, lado de cá, festa (`torcida-dados.js`, `torcida.js`, `campo.js`, `bandeiras*.js`, `sinalizadores.js`, `fumaca.js`, `luz-falsa.js`)

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| Dobbyn et al. (2005), "Geopostors" (multidões por impostores + geometria) | Nível de detalhe pela distância: o gasto vai para quem aparece grande | As 9 fileiras da frente (as que a TV mostra) quase cheias em toda qualidade (85/97/98%) e as de cima mais vazias na Baixa; lado de cá com sorteio próprio (os outros setores não mudam) |
| Gramática de TV (a câmera principal fica no lado das cabines, na arquibancada de cá) | A câmera de TV está DENTRO da arquibancada do lado de cá | A arquibancada de cá (espelho da de lá, com o túnel dos times e os bancos de reservas na frente) sai do desenho com a câmera dentro dela (`cameraNoLadoDeCa`, a mesma conta para a torcida e a arquibancada) e aparece nos planos do outro lado, no geral e na câmera do gol; o verso das placas do lado de cá virou painel verde (a faixa preta embaixo da imagem sumiu) |
| godotshaders, "3D simple animated flag shader" e "Waving flag" | Bandeira no vertex shader: `sin(k·u − ω·t)·amp·u` (a borda do mastro parada) + ruído | `BANDEIRA_GLSL`/`pontoBandeira` (a MESMA conta, GPU = JS em 4096 pontos no `teste-estadio`), com balanço do mastro; bandeirões com onda própria (`BANDEIRAO_GLSL`) que abrem na saída de cada tempo e no gol da casa; faixas com nomes FICTÍCIOS; tudo numa chamada de desenho |
| mein-mmo sobre a pirotecnia do FIFA 17; ESPN sobre as festas da torcida do Eintracht Frankfurt | Pirotecnia em jogo de futebol só em momento marcado (entrada, gol), não com a bola rolando; a referência visual de faixas, bandeirão e "muro" de sinalizadores | Sinalizadores só na saída do 1º e do 2º tempo, no gol (5 da casa na organizada e quinas, 2 no setor visitante) e na vitória; 22–28 s acesos, no máximo 8 |
| Fórum three.js: "Smoke Effect - InstancedMesh2" e "Creating 3D smoke particles" | Fumaça em quadros instanciados, sem escrever profundidade, textura de ruído | Núcleo + halo + fumaça numa malha instanciada (1 chamada, só com fogo/fumaça), o caminho de cada partícula calculado no shader (`FUMACA_GLSL`, zero CPU por quadro), o vento leva a fumaça para FORA do campo (testado em Node) |
| Arm, Mali Best Practices e fórum sobre translucidez | Translúcido não escreve profundidade nem tem descarte precoce: cada camada custa um pixel inteiro | Poucas partículas (Baixa 0, Média 10, Alta 14 por sinalizador), alfa ≤ 0,4, halo de 6 m; overdraw medido no pico do gol (passada de depuração aditiva): 0,2 tela (meta ≤ 0,5); bandeiras e bandeirões opacos, desenhados antes da torcida |
| three.js r170, `WebGLPrograms` (a chave do programa inclui `numPointLights`) | Acender uma luz real muda a chave e recompila todos os materiais iluminados | A luz vermelha do sinalizador vai por uniform (`vec4[8]`, `LUZ_FALSA_GLSL`) no shader da torcida, das arquibancadas e das bandeiras — nunca `PointLight` |
| Farkas, Helbing e Vicsek, "Mexican waves in an excitable medium", Nature 419:131 (2002) | A ola corre a ~12 m/s (≈ 20 cadeiras/s), 6–12 m de largura, quase sempre no sentido horário, e começa com a torcida calma | Ola na volta do estádio pelo shader da torcida (`OLA_GLSL`, a mesma conta de `olaPeso`), disparada com o agito baixo por 40 s, no máximo 1 a cada 3 min |
| three.js `InstancedBufferGeometry.instanceCount` / `WebGLRenderer` (um desenho com 0 instâncias não vira chamada, mas a geometria e o programa sobem) | — | Pré-carga: no 1º quadro os grupos da torcida fora do quadro, o lado de cá e os sinalizadores vão para a GPU sem desenhar nada — o 1º corte de câmera e o 1º sinalizador não engasgam e a memória da GPU não cresce no meio do jogo |

Medido depois (mesmas ferramentas): murmúrio −26,9 → −19,0 dBFS, apito − leito 14,6 → 6,0 dB, canto audível 35% →
70% do tempo, 1 → 3 cantos em 60 s, pico ≤ −1 dBFS no grito do gol, memória do áudio ~26 MiB, 1,37 MB de som no
total (nada baixa antes da página pronta); torcedores 7.939/12.704/18.067 → 13.989/19.971/25.571 (Baixa/Média/Alta),
fileiras da frente 37/62/88% → 85/97/98%, lado de cá 0 → 5.274 torcedores na Média; chamadas de desenho no jogo
(câmera de TV no PC Alta, 20 instantes, semente 4; medida refeita na contraprova com a mesma ferramenta nas duas versões)
26–27 na publicada → 28–29 logo depois da saída (sinalizadores acesos) e 28 sem eles: +1 das faixas/bandeiras sempre e
+1 dos sinalizadores só quando acesos; overdraw da fumaça no pico do gol 0,2 tela;
`hash-igual` IGUAL (o som ligado, desligado ou sem Web Audio não muda o jogo).

### 6.3 Contraprova (12/10): o que estava errado e o que mudou

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| BBC Sport, "What is tifo, why are they common and how are they made?"; ESPN, "Behind the banner: How a World Cup-themed USA tifo was born"; Hibernian FC ("supporters are encouraged to hold up the material") | O bandeirão/tifo é SEGURADO pelas mãos da torcida e "sobe por cima dela e ondula pela arquibancada" | Debaixo do pano aberto ninguém fura: os torcedores seguram o pano (braços em V, sem pular) e as bandeiras de mastro abaixam (`sobBandeirao`/`SOB_GLSL`, GPU = JS); o pano subiu para 2,3 m pela normal e a onda caiu para 0,25 m (o vão livre nunca fica abaixo das mãos). Medido no gol (Alta, 4 s pulando): 1.134 torcedores e 15 das 32 bandeiras furavam o pano → 0 e 0 (`teste-torcida`). O bandeirão da organizada virou listras verdes e pretas (a metade preta inteira virava uma mancha escura no canto da câmera do gol) |
| Dear Sports Fan, "Why do soccer fans whistle?"; Reddit r/worldcup sobre a torcida do Marrocos assobiando a cada posse da França (Copa de 2022) | Assobio/vaia é desagrado; a torcida da casa assobia o adversário quando ele fica com a bola — e fazer isso o tempo todo é exceção | A regra antiga (o visitante 15 s perto da área da casa) nunca disparava: 0 vaias em 4 partidas IA × IA inteiras (acúmulo máximo 8,7 s), porque o visitante quase nunca fica 15 s rondando a área. Agora conta a posse do visitante (1 s por s no campo todo, 2 s por s a ≤ 32 m do gol da casa) e vaia aos 35: 0–4 por partida de 2 × 4 min (média 2 em 6 partidas) — nunca "o tempo todo" |
| (medida própria: `festa.js` em partidas inteiras) | Gol da casa e, 20 s depois, gol do visitante: a casa voltava a cantar a FESTA por cima do gol deles (o `festaAte` do 1º gol continuava valendo) | O gol de um lado cancela a festa agendada do outro; teste "dois gols em 20 s" no `teste-torcida` |
| (medida própria: `teste-som-jogo` M10) | Com o limiar do limitador em −5,5 dBFS o pico no grito do gol saiu a −1,1/−1,3/−1,4 dBFS: a 0,1–0,4 dB da meta (≤ −1), o CI reprovaria por sorteio | Limiar −6,5 (a compensação automática do nó sobe de +3,1 para +3,7 dB): pico −1,7 dBFS em 2 rodadas, leito −18,1/−18,5 dBFS e apito − leito 6,2/6,4 dB (as outras metas seguem passando) |
| (medida própria: `main.js`) | Com o celular em pé a tela "Gire o celular" cobre tudo e nenhum quadro é desenhado — a pré-carga do 1º quadro era gasta num quadro que não ia para a GPU | A pré-carga espera o 1º quadro desenhado de verdade (`desenha`/`renderizar`) |
### 6.4 A torcida reage em onda no gol e na chance (item 47 da FILA, categoria I; `js/render/emocao.js`, `onda-reacao.js`, `torcedor-pose.js`, `torcida.js`, `torcedor3d.js`)

Antes, o ânimo (excita, tensão, lamento, palmas) chegava ao time inteiro no MESMO quadro: no gol da casa os 3.271
torcedores da amostra (1 em cada 7 das cadeiras da Alta) levantavam os braços no quadro do gol (100% num quadro só); no
chute de 16 m defendido, as mãos na cabeça também. Agora a reação NASCE no lance (a bola no gol, a defesa, a trave, o chute
de perto, o escanteio, o pênalti) e anda pelo estádio: cada torcedor reage com o SEU atraso = o tempo de reação (pela
semente) + a distância no chão até o lance / 100 m/s.

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| Thompson et al., citado em Jain et al. (2015), "A comparative study of visual and auditory reaction times…" (PMC4456887) e BioNumbers BNID 110800 | Tempo de reação simples: ~180–200 ms ao estímulo visual, ~140–160 ms ao sonoro; com decisão, mais | O tempo de reação de cada torcedor sai da semente entre 0,18 s (quem vê e reage na hora) e 0,4 s (quem precisa confirmar o lance) — sem ligação com as sementes que decidem quem levanta e o gesto; o vizinho nunca reage no mesmo quadro (o maior pedaço da casa que levanta num quadro: 100% → 2,7%) |
| Velocidade do som (343 m/s) e o envelope do grito do gol medido nas nossas gravações (`teste-estadio` 3: ≤ 0,3 s até −6 dB do pico) | O grito de quem está perto do gol chega ao outro lado do estádio (~140 m) em ~0,4 s; a gravação sobe quase toda em 0,3 s | A reação de um GOL é estímulo direto (a vista e o grito), muito mais rápida que a ola; mas quem está longe não tem certeza na hora (a bola de 22 cm a 140 m, a rede, os jogadores): a velocidade "de certeza" escolhida é 100 m/s — a arquibancada de lá inteira em ~0,8 s na TV, o Estádio Golaço todo em ~2,0 s (dentro da explosão do gol: `golSegura` 2,6 s + a queda) |
| Farkas, Helbing e Vicsek, "Mexican waves in an excitable medium", Nature 419:131 (2002) e o material de apoio da ETH ("22 ± 3 cadeiras/s") | A OLA corre a ~12 m/s (~20 cadeiras/s): cada um levanta quando o VIZINHO levanta (meio excitável, tempo de reação por pessoa); começa com a torcida calma | Não usamos os 12 m/s na reação ao gol (a ola é combinada, vizinho a vizinho: 13 s para cruzar o estádio, a explosão já teria acabado); a ola de antes (`festa.js`, a torcida calma) continua igual. Do modelo deles vem a ideia do tempo de reação individual e da frente irregular |
| GPU Gems 3, cap. 2, "Animated Crowd Rendering" (Dudash, NVIDIA) e Gosselin, Sander e Mitchell, "Drawing a Crowd" (ShaderX3) | A multidão instanciada anima cada instância no vertex shader com dados de baixa frequência em constantes (o que muda devagar e vale para muitos), cada uma com a sua animação numa chamada só | O lance vai em UNIFORMS (`uOndaO`: a origem, a idade e se está ativa, de até 3 lances em andamento; `uOndaA`: os níveis de antes de cada um) e o atraso de cada torcedor sai no vertex shader pela posição e pelas sementes que ele já tem — nada por torcedor na CPU, nenhum atributo novo, nenhuma chamada de desenho a mais. A MESMA conta no quadro, no ramo do impostor e no torcedor 3D (o `ESTADO_GLSL` de sempre: `torcidaOnda` antes da regra da pose) |
| (medida própria: o relógio do estádio na comemoração; `teste-torcida` I8) | O laço segura a simulação no gol + 149 passos (2,48 s) enquanto a cena da comemoração roda, e o relógio do estádio para junto: quem a onda ainda não alcançou ficaria sentado a cena inteira. Com a 1ª calibragem (70 m/s, a reação até 0,5 s) ficavam 909 de 50.860 lugares do Estádio Golaço (os dois gols), 22% do Maracanã e 32% do Olympiastadion | A onda inteira cabe antes disso: 100 m/s e a reação até 0,4 s — o lugar mais longe do gol no Golaço (160 m) aos 1,98 s, no Maracanã (185 m) aos 2,25 s e no Olympiastadion (206 m, o mais longe dos 104 estádios de forma genérica) aos 2,46 s; 0 lugares depois do limite nos três. A poda das ondas (`ONDA_COMPLETA` 2,50 s) espera o mais longe |
| (medida própria: a reação chegando atrasada) | Com o atraso puro, quem está longe via os níveis de AGORA, que já tinham caído (o lamento cai com τ = 1,8 s): no chute de 16 m defendido, o decil mais longe fazia as mãos na cabeça em 8% (o mais perto em 57%; com 70 m/s, 0% e 45%) | Quem a reação acabou de alcançar vê o lance "como se fosse agora": os níveis que só caem (excita depois de segurar, lamento, palmas: e^(−t/τ) do `emocao.js`) voltam e^(atraso/τ) — exato para a queda exponencial; a tensão (que sobe e desce pela bola) fica a de agora. Depois de chegar, o atraso some em 3 s (o relógio dele anda um pouco mais depressa até alcançar o de todos: sem pulo). Perto e longe: 100% e 100% |

Contas (puras, em Node, `teste-torcida` I; a GPU = JS no `teste-estadio` 9b com 3 lances em andamento):

| Medida (amostra da Alta, 1 em cada 7) | Antes | Depois |
|---|---|---|
| Gol da casa: o decil mais perto do gol (~26 m) levanta os braços aos | 0,00 s | 0,52 s |
| … o decil mais longe (~141 m) aos | 0,00 s | 1,72 s |
| … correlação distância × tempo | 0 | 0,96 |
| … o maior pedaço da casa que levanta num quadro | 100% | 2,7% |
| … quem explode até 4,5 s | 100% | 100% |
| Chute de 16 m defendido: as mãos na cabeça, perto (~39 m) / longe (~140 m) | 0,00 s (100%) / 0,00 s (100%) | 0,67 s (100%) / 1,70 s (100%) |
| … o maior pedaço que levanta ou senta num quadro | 4,0% | 1,7% |
| Quem sofreu o gol com os braços para cima | 0 | 0 |
| Debaixo do bandeirão aberto, fora da pose de segurar o pano (no meio da onda do gol) | 0 | 0 |

O que fica igual: a ola (a torcida calma), o bandeirão, a regra da pose, as cenas (o fim do jogo, o cartão, a substituição:
no mesmo instante para todos, como antes — não são um lance no campo), o som (o grito, o "uuuh" e as palmas tocam no
instante do lance: a mixagem lê o agito, não a onda). Custo: nenhuma chamada nem atributo a mais (TV do celular Média 25
chamadas e 80.840 triângulos, do PC Alta 25 e 167.692, iguais à main); CPU +~0,06 µs por quadro (os uniforms) e +~0,04 µs
por lance (a foto dos níveis), e a CPU do quadro pareada com a main (`teste-graficos-pagina` P, CPU 4×) +0,70 ms com a
tolerância de 1,0 (a main contra ela mesma já deu +0,70); no vertex shader, por vértice, uma `fract`, 1–3 distâncias e até 3
`exp` (só para quem a onda mais nova já alcançou) — o desenho da torcida no SwiftShader com 3 lances em andamento, o quadro
com × sem a torcida, intercalado com a main: celular 112/93 ms (main) × 91/103 ms, PC 117/176 × 134/148 ms (dentro do ruído:
o quadro da torcida é limitado pelos pixels, não pelos vértices). Download inicial +~14 KB (folga 442 → 428 KB). Só desenho:
`fecho-hash` 0, `hash-igual --ref origin/main` e `hash-partida` IGUAIS.

## 7. Tela limpa (11/10): HUD mínimo e linha de impedimento só no apito (`css/estilo.css`, `js/hud.js`, `js/entrada.js`, `js/render/*`)

Pedido do dono (11/10): "quero menos informação na tela", "tem muita coisa na tela", "não quero a linha de impedimento
durante o jogo; quando o jogo parar por impedimento, aí no replay vai mostrar a linha". Medido na versão publicada
(`tools/teste-hud-minimo.mjs`): no celular deitado o HUD cobria 18–24% da tela (9–10 peças, 46 caracteres de texto,
CHUTE de 104 px a 80% de opacidade, analógico visível em repouso), escondia 31–34% da torcida que a câmera do celular (#459)
passou a mostrar, e a linha de impedimento viva ficava na tela em ~30% do tempo com a bola rolando (42–47% da partida).
Nenhum teste media isso: os de antes só conferiam que nada encosta e que os botões têm ≥ 48 px.

| Fonte | O que aproveitamos |
|---|---|
| EA SPORTS FC 26, recursos de acessibilidade (EA, oficial: https://www.ea.com/able/resources/ea-sports-fc/fc-26) | O FC deixa desligar cada camada ("Score Clock", indicador do próximo da troca, tamanho do indicador do jogador, radar 2D/3D). Daí: minimapa como OPÇÃO da pausa, indicador do controlado menor (triângulo 2,6% → 2,2% e sem a seta no chão) e o anel do próximo da troca mantido (no FC é ligado por padrão) |
| FC 25, configurações do jogo (FIFPlay: https://www.fifplay.com/fc-25-game-settings/) | "Time/Score Display" e "Radar Off/2D/3D": o padrão da TV é só placar e relógio, o resto é opcional. Daí: na partida o topo é só o placar compacto e o menu; minimapa desligado no celular por padrão |
| FC Mobile 24, guia de controles (FIFAMobileGuide: https://www.fifamobileguide.com/gameplay-controls; FIFAuteam: https://fifauteam.com/fc-mobile-24-controls/) | O FC Mobile tem tamanho dos botões, analógico flutuante e "Gestures Only"; na defesa, "Sprint & Tackle": SEGURAR perto do condutor = marca/acompanha, TOCAR = bote em pé (nenhum dos dois guias dá o tempo do toque × segurar). Daí: botões menores por padrão (80%), analógico discreto e a DIVIDIDA de dois sentidos (tocar = bote, segurar = CONTER) — a defesa cai para 5 botões, todos no 1º anel. Limiar escolhido: 0,25 s (um toque curto dura ~0,07–0,15 s; o "long press" do Android/iOS é 0,4–0,5 s, longo demais para a defesa) e o CONTER começa no 1º quadro do aperto, sem esperar o limiar |
| eFootball, manual de controles (Konami: https://www.konami.com/efootball/en/page/mobile_controller) | A página só tem uma imagem: sem número oficial de tamanho ou transparência dos botões. Lacuna registrada, sem números inventados |
| "Designing the Modern Scorebug" (SportsVideo.org, 2026: https://www.sportsvideo.org/2026/06/09/designing-the-modern-scorebug-how-broadcast-graphics-teams-are-rethinking-the-most-important-element-on-screen/) | Placar e relógio primeiro, o resto em camadas que só aparecem quando precisa; placares mais limpos, sem enfeite; "não deixe grande demais". Daí: placar de 30 px (34 no PC), sem a marca e sem caixinhas nos gols, e o "1º T" só no intervalo, no fim e nos acréscimos ("1º T +4", como na TV) |
| Score bug (Wikipédia: https://en.wikipedia.org/wiki/Score_bug) | O placar fica num canto de cima, fora da ação. Mantido no canto de cima à esquerda |
| Finger-Friendly Design (Smashing Magazine: https://www.smashingmagazine.com/2012/02/finger-friendly-design-ideal-mobile-touchscreen-target-sizes/) | 44×44 pt (Apple) e 48 dp (Material), polegar de 9–11 mm. O piso de 48 px dos botões do jogo continua (no menor celular, 568×320, o menor botão fica com 48 px) e o menu passa a 44 px |
| "Toward Minimalist HUDs?" (Universidade de Bonn, 2026: https://bonndoc.ulb.uni-bonn.de/xmlui/handle/20.500.11811/14207) | 59 jogadores: HUD mais minimalista teve mais imersão e mais preferência; a clareza dependeu da familiaridade. Daí: botões só com o ícone e a opção "Nomes nos botões" (e a Ajuda, com o desenho de cada ícone) para quem está aprendendo |
| "Removing the HUD" (CHI PLAY 2015, Open University: https://oro.open.ac.uk/46759) | Tirar o que está fora do mundo do jogo aumentou a imersão de quem já joga. Daí: a linha viva sai (fica a do lance, no apito), o rótulo da barra de força sai e a marca de queda fica só para a bola alta do próprio time |

Resultado (`teste-hud-minimo` na versão final, mesma amostra na base e agora; conferido na contraprova): HUD no celular
23,5% → 10,1% no pior caso (844×390: 18,2/19,3% → 7,3/7,3%), texto fora do placar 46 → 0 caracteres, torcida atrás do HUD
31–34% → 13–14% (varia ±1,5 ponto entre rodadas), linha viva 29,7% → 0 (a do lance continua no apito), PC 3,8% → 1,8%
depois que a dica de teclas some (8,6 s de animação); chamadas de desenho no print do
celular 28 → 24. O analógico, com o dedo na tela, ficou igual ao de antes (mesmo raio: `entrada.js escalaAnalogico`), e o
mundo recebe as mesmas máscaras (hash do treino e da partida iguais). "Minimapa" e "Nomes nos botões" ficaram como botões de
liga/desliga na barra da pausa: na lista de opções sobravam 3 px em 844×390 e uma linha a mais fazia a pausa rolar 62 px.
Retorno do dono (12/10): "coloca o nome da função do botão de novo" — os nomes voltaram por padrão (a opção continua na
pausa para quem quiser só o ícone); o resto da tela limpa fica como está (`teste-hud-minimo` H9).
Depois (itens 59 e 60, dono 23/10): o minimapa ligado saiu do alto do celular para baixo no meio, entre o analógico e o
arco, e o nome do jogador com a bola saiu de cima dele para os cantos de baixo, pelo lado do time no placar — o topo da
partida ficou só placar e menu, como no "Time/Score Display" do FC. Fontes, decisões e medidas no §7.2.
Depois (item 58, dono 23/10): a pausa ficou a do FC 24 (a lista à esquerda e o campinho do meu time no canto direito) e o
Minimapa e os Nomes nos botões saíram da barra de cima para as Opções dela. Fontes, decisões e medidas no §7.4.
### 7.1 Placar no formato da referência, menor e com a cara do GOLAÇO (12/10; `index.html`, `css/estilo.css`, `js/hud.js`)

Pedido do dono (12/10), com uma imagem de referência: "quero o placar assim, tem que ser algo menor e mais com a nossa
cara". A referência é uma barra de TV no canto de cima à esquerda: marca do jogo | escudo + sigla da casa | "1 - 0" |
sigla + escudo do visitante | relógio num bloco verde; fundo escuro translúcido, cantos arredondados, caixa alta. Medida
na própria imagem (2532×1170 = 844×390 com 3 px por px): **248×29 px = 7192 px² (2,2% da tela)**, números de ~14 px,
siglas e relógio de ~11 px. O placar publicado antes: 30 px de altura no celular (34 no PC), sem marca e sem escudos.

| Fonte | O que aproveitamos |
|---|---|
| Placares de TV (Premier League, Champions League, Brasileirão na TV aberta, EA SPORTS FC) — a forma comum das transmissões (nenhuma publica medidas: lacuna registrada, sem números inventados) | Uma barra só no canto de cima à esquerda; a marca da competição abre a barra; sigla de 3 letras com a cor do time numa faixa; o placar no meio; o relógio num bloco separado no fim. Daí: a ordem da referência, a faixa de cor de cima a baixo na borda de fora de cada time (casa verde logo depois da marca, visitante branca logo antes do relógio, como na referência) e o relógio no bloco verde da marca |
| "Designing the Modern Scorebug" (SportsVideo.org, 2026, já citado no §7) | Logos dos times no lugar das siglas (a Fox trocou as letras por logos em 2025) e "um placar menor pode ser mais legível que um maior se a tipografia e o espaço forem precisos" (contraste, espaço, hierarquia). Daí: escudo + sigla, números MAIORES numa barra MENOR (16 px numa barra de 24 px; na referência ~14 px em 29 px) e o contraste do relógio conferido no teste |
| Apple Human Interface Guidelines, Typography (https://developer.apple.com/design/human-interface-guidelines/typography) | Mínimo de 11 pt no iOS (padrão 17). Daí: siglas de 11 px no celular (12 no PC) — o placar antes também tinha 11 — e nada abaixo de 10 px (o "1º T +4"/"Intervalo" estava em 9 px e subiu para 10) |
| Material Design 3, escala de tipos (https://m3.material.io/styles/typography/type-scale-tokens) | Label Small = 11, Title Small = 14, Title Medium = 16. Daí: números (placar e relógio) ≥ 14 px — o relógio subiu de 12 para 14 px (15 no PC) — e os gols com 16 px (17 no PC) |
| WCAG 2.x, contraste mínimo 4,5:1 | Relógio preto (#07090a) no verde da marca (#19e07a): ~11:1; conferido no teste (≥ 4,5:1) |

Identidade (a "nossa cara"): preto e verde da interface (`--preto`, `--verde`, `--texto`), a mesma fonte (`--fonte`), o
símbolo do GOLAÇO (o paralelogramo verde do favicon e da placa do estádio) no lugar da marca da referência e escudos
desenhados aqui, fictícios: Golaço FC = escudo preto com o G verde do bandeirão da organizada; Ventania FC = escudo branco
com o vento. Nada licenciado e nenhum texto novo na tela (escudos e marca são só desenho; o nome do time fica só no
`aria-label`).

Resultado (`teste-hud-minimo` H10, mesma ferramenta na base com `--raiz`; largura × altura no jogo "34'" / acréscimos
"45+2' 1º T +4" / intervalo):

| Medida (`teste-hud-minimo` H10) | Antes (placar compacto) | Depois | Referência do dono | Meta |
|---|---|---|---|---|
| Celular (844×390, 667×375 e 568×320, com entalhe): jogo "34'" | 169×30 = 5084 px² | 197×24 = 4732 px² | 248×29 = 7192 px² | altura ≤ 24 px; altura e área < antes e < referência |
| Celular: acréscimos "45+2' 1º T +4" | 225×30 = 6743 px² | 254×24 = 6086 px² | | idem |
| Celular: intervalo | 232×30 = 6949 px² | 259×24 = 6226 px² | | idem |
| PC 1280×720: jogo / acréscimos / intervalo | 182×34 = 6176 / 238×34 = 8101 / 244×34 = 8290 px² | 209×26 = 5421 / 266×26 = 6922 / 271×26 = 7040 px² | | altura ≤ 26 px; área < antes e < referência |
| Peças (marca, 2 escudos, 2 siglas, placar, relógio no bloco verde, nessa ordem) | faltam a marca e os 2 escudos; relógio sem bloco | todas, na ordem; relógio preto no verde (~11:1) | todas | todas; contraste ≥ 4,5:1 |
| Números (gols / relógio), siglas, "1º T +4" no celular | 15 / 12 px, 11 px, 9 px | 16 / 14 px, 11 px, 10 px | ~14 px, ~11 px | ≥ 14, ≥ 11, ≥ 10 px |
| Com o minimapa ligado (acréscimos) | nada encosta, mas em 568 px o "1º T +4" some e o 10-9 passa 1,6 px por cima do minimapa (main 48b24933; na 1ª versão deste placar, em 667 e 568) | nada encosta nas 3 telas, com o "1º T +4" na tela e também com 10-9 (em 667 e 568 os espaços apertam, `topo-c4`, e o minimapa encosta à direita do placar; contraprova de 13/10) | | folga ≥ 4 px com o minimapa e o menu; "1º T +4" na tela |
| Treino de ataque com o minimapa e o painel | a marca não existia | (contraprova de 13/10) a marca saía em 667 e 568 px com 40–90 px livres; agora fica e nada encosta | | marca na tela, folga ≥ 4 px |
| Leitor de tela (árvore de acessibilidade) | "GLÇ 0 0 VNT" | (contraprova de 13/10) "Golaço FC 0 0 Ventania FC" (`role="img"` com o nome) | | nome dos dois times |

A base REPROVA o H10 nos 12 casos (3 telas do celular + PC × 3 estados: sem marca e sem escudos, 30/34 px de altura, relógio de 12–13 px, "1º T" de 9 px) e a
versão nova passa. O placar ficou um pouco mais LARGO que o de antes (a marca e os escudos ocupam ~30 px), mas mais baixo
(24 × 30 px) e com área menor em todos os estados e telas; a tela limpa continua no orçamento (H1: 7,2–10,0% no celular,
≤ 11%; H5: 1,7% no PC, ≤ 2,5%). Nos treinos o placar é o mesmo, sem o relógio (159×24 px no celular, 168×26 no PC; nada
encosta no painel nem no menu nas 3 telas e no PC — conferido à parte).
Depois (item 32, dono 17/10, POSTERIOR a este pedido e o que vale: "o placar com mais a cara do Total Match, um pouco MAIOR
e o relógio com os SEGUNDOS além dos minutos"): a mesma barra cresceu para 28 px no celular (26 nas telas baixas, 30 no PC),
na altura da referência do dono (29 px), com o relógio em MM:SS, o "+N" dentro do bloco nos acréscimos (sai o "1º T") e,
com `?tm`, a fonte, as cores e o símbolo do TM. Fontes, decisões e medidas no §7.3.

### 7.2 A faixa de baixo: o minimapa embaixo no meio e o nome do jogador com a bola nos cantos (itens 59 e 60, dono 23/10; `js/entrada.js`, `js/hud.js`, `js/main.js`, `css/estilo.css`)
Pedidos: "o campinho que está lá em cima tem que ficar lá embaixo" e "o nome do jogador com a bola fica tapando e
atrapalhando o jogo" — o nome nos cantos de baixo pelo time do placar, "a faixa de baixo simétrica". Contrato "Faixa de
baixo" no `CONTRATOS.md`.

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| Konami, manual oficial do PES 2019 (PS4), "The match screen" — https://dds.konami.com/games/manual/pes2019/PS4/en/screen.html (imagem `img/screen_01.png`, conferida) | Placar e tempo no alto à esquerda; **Radar (6) embaixo no meio**; **Player Box (7)** de cada lado: "7 V. BIGGS" embaixo à ESQUERDA (escudo por fora, número e nome) e "A. LEAR 17" embaixo à DIREITA (nome, número e escudo por fora), espelhados; "When taking Set Pieces, the Power Gauge is displayed above the Radar". Medido na imagem (área de jogo ~900×505): radar ≈ 124×73, a ~5% da borda de baixo; Player Box ≈ 185 × 14 px | A faixa de baixo inteira: [nome da casa] … [minimapa] … [nome de fora], o lado pelo time e o espelho (a cor do time por fora, o número junto dela). Na mira da bola parada o minimapa some (como antes) |
| EA, acessibilidade do FIFA 22, "game settings" — https://www.ea.com/able/resources/fifa/fifa-22/ps5/game-settings | "Select whether you want the player name bar, the indicator or both"; o indicador mostra nome ou número (Default/Small/Large); Radar ON/OFF, 2D/3D | Radar e nome são camadas pequenas e opcionais: o minimapa continua opção da pausa (desligado no celular) e o nome fica no menor tamanho legível |
| EA FC 26, guia da "Player Name Bar" (terceiro) — https://www.magicgameworld.com/?p=128868 | A barra fica "at the bottom of the screen", com o nome e a estamina; Off / Enabled / Enabled with Overhead | No console o nome do jogador fica EMBAIXO, não em cima dele: confirma o pedido |
| FC 25, configurações (FIFPlay) — https://www.fifplay.com/fc-25-game-settings/ (já no §7) | "Radar Off/2D/3D", "Time/Score Display" | O padrão da TV é só placar e relógio; o resto é opcional |
| FC Mobile, guia de configurações (terceiro, FC Mobile 24) — https://gamingonphone.com/guides/fc-mobile-best-settings-guide-and-tips | O radar é "a mini-pitch map in the middle of the screen", liga e desliga | No celular o radar fica no meio. Alto ou baixo não está escrito (sem fonte oficial) |
| Fórum da EA (FC Mobile: diminuir o minimapa — https://forums.ea.com/discussions/fc-mobile-general-discussion-en/request-option-to-reduce-minimap-size/13539206; FC 26 Clubs: minimapa transparente demais — https://forums.ea.com/discussions/fc-26-feedback-en/please-improve-mini-map-visibility-and-customization-in-clubs/13697620) — 403 na leitura, só o resumo da busca | Reclamam do tamanho do minimapa no celular e de transparência demais | O menor tamanho legível (92×60, até 76×50) sem baixar a opacidade de 0,8; sem lugar, ele some em vez de tapar os controles |
| Konami, notas da versão 1.1.4 do eFootball 2022 (Mobile) — https://www.konami.com/efootball/es/page/2022/season2_patch-notes_v1-1-4 — e guia do eFootball (terceiro) — https://gamingonphone.com/guides/efootball-guide-to-the-best-gameplay-and-game-plan-settings-for-a-smooth-experience/ | "Mostrar radar" em Opções > Tela da partida; "Display Radar: Toggle ON" | O radar é opção da tela da partida (como aqui); a posição no celular não está escrita |
| Apple HIG / Material 3 (os do placar, §7.1) | Mínimo de 11 pt (Label Small 11) | O nome tem 11 px no celular e 12 no PC |

Limite: não há texto OFICIAL da EA, do FC Mobile nem do eFootball Mobile com a posição do radar no celular; a evidência mais
forte da faixa de baixo é a tela oficial do PES 2019.

**Decisões** (medidas na base 643e2a87 com o Chromium do `tools/lib/navegador.mjs`):
- **A faixa de baixo de 22 px** (`entrada.js FAIXA_BAIXO` = 3 de margem + 15 do nome + 4 de folga): embaixo do arco sobravam
  12–14 px (o nome do canto direito teria 15–24 px de largura); o arco sobe 8–10 px de 70 a 100% e nada a 120% ou mais; o
  analógico em repouso já ficava a 22 px. `teste-entrada` E-faixa: 12,0 → 22,0 px (6 telas × 4 tamanhos × 3 áreas seguras).
- **O minimapa** (92×60 a `sa-b + 3`, ≥ 8 px do analógico e de todas as vagas, até 12% de W para o lado do vão, depois 84×55 e
  76×50; senão some): no padrão de 80% cabe 92×60 nas 6 telas do `teste-hud-minimo` (em 568×320 com entalhe, centrado cabiam
  52 px: fica 20 px para a esquerda). A 100% some em 568×320 com entalhe; a 140%, em 667×375 e 568×320. Torcida atrás do
  minimapa ligado (844×390, os 8 instantes do H3): 5,4% no alto → 0,0% embaixo. Some com a faixa do fim de jogo (a de 202 px
  chega a 261 em 568×320, e a do TM em 844×390 a 334) e com a "Você foi expulso" quando ela chega a ele (em 568×320 e no TM
  em 667×375; na base, no alto, ela já ficava a 1 px dele em 568×320).
- **O nome**: `[faixa | número | nome]` à esquerda e espelhado à direita; 15 px e letra de 11 no celular, sem caixa alta
  (os 46 nomes de camisa do elenco medem 52–87 px sem caixa alta e 58–99 com: com caixa alta ~10% ganhariam reticências nos
  88 px de 568×320). Com a bola solta fica apagado (num passe ou chute a viagem inteira até 3 s, no resto 0,8 s) e,
  escondido, só volta depois de 0,8 s: em 2 min de jogo (844×390, semente 11) as voltas depois de < 0,8 s escondido foram de
  19 para 0 (o nome visível 43% → 95% do tempo) e as escritas no DOM de 2913 para 207.
- **O orçamento** (H1): contado, o nome de 88 px estoura os 11% em 568×320 na defesa com a régua de antes (11,77%; sem o nome, 10,98%). A régua
  passou a medir pelo que se vê a caixa sem fundo, sem borda e sem sombra (o ≡ da partida: alvo de 44×44 transparente,
  ícone de 22×22): base 10,16% → PR 10,95% (folga de 0,05 ponto, sem depender da fonte: o pior caso é o `max-width`).
  Planos B se o dono não aceitar a régua: o nome sem o número até 600 px de largura; 12% só nessa tela; o nome só do meu time.

### 7.3 Placar maior, com a cara do TM, e o relógio em MM:SS (item 32, dono 17/10; `js/relogio-placar.js`, `js/hud.js`, `js/main.js`, `index.html`, `css/estilo.css`, `css/tm.css`)
Pedido (17/10, POSTERIOR ao "menor" de 12/10 do §7.1, e o que vale): "o placar com mais a cara do Total Match, um pouco MAIOR
e o relógio com os SEGUNDOS além dos minutos". Contrato "Placar (17/10)" no `CONTRATOS.md`.

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| Konami, manual oficial do PES 2019 (PS4), "The match screen" — https://dds.konami.com/games/manual/pes2019/PS4/en/screen.html (imagem `img/screen_01.png`, baixada e conferida) | Item 2, "TIME ELAPSED", em MM:SS: **"45:20" com o relógio passando dos 45:00**; item 3, uma caixa separada com o acréscimo, **"+0"**; a barra tem ~225×20 px numa área de jogo de ~900×505 (~4% da altura) | MM:SS que **continua andando nos acréscimos**, com o "+N" à parte; no PC, 30/720 = 4,2% da altura, a mesma ordem do PES |
| DFL/Bundesliga, "DFL announce change to added time in stadiums" (05/12/2025) — https://www.bundesliga.com/en/bundesliga/news/dfl-announce-change-to-added-time-in-stadiums-35064 | Até 2025 "the clock itself inside the stadium stops at 45 and 90 minutes played"; desde 1º/1/2026 "the added time will be displayed as it progresses, right up until the final whistle" | A tendência é o relógio correndo nos acréscimos; o congelado em 45:00 está saindo |
| Crystal Palace FC, mudanças da Premier League 2023/24 (fonte de clube, não da liga) — https://www.cpfc.co.uk/news/information/whats-new-2023-2024-premier-league-rule-changes-schedules-teams/ | "you won't see stadium clocks stop at 45:00 and 90:00, but instead run on" | Idem |
| UEFA, regulamento da EURO 2022–24, art. 36 (Clocks) — https://documents.uefa.com/r/Regulations-of-the-UEFA-European-Football-Championship-2022-24/Article-36-Clocks-Online (só o resumo da busca; a página não foi lida) | Os relógios do estádio param no fim do tempo normal | A convenção oposta, registrada como alternativa (FILA "Depende do dono" 15) |
| Fórum da EA (só o resumo da busca; as páginas dão 403): FC Mobile — https://forums.ea.com/discussions/fc-mobile-bug-reports-en/too-much-extra-time/13702077; FC 25 — https://forums.ea.com/discussions/fc-25-general-discussion-en/when-90-minutes-is-up-/11979766 | O FC mostra MM:SS, passa dos 45:00/90:00 e põe o "+N" ao lado ("red +1, +2"; o relógio chegando ao minuto 94 com "+1") | Idem; **não há texto oficial da EA** sobre o formato dos acréscimos |
| EA SPORTS FC 26, acessibilidade (https://www.ea.com/able/resources/ea-sports-fc/fc-26) e FIFPlay, configurações do FC 25 (https://www.fifplay.com/fc-25-game-settings/), já citados no §7 | "Score Clock" e "Time/Score Display" são camadas da tela | O topo da partida continua só com o placar e o menu (nenhuma peça nova no topo: o relógio MM:SS fica dentro do bloco de sempre) |
| SportsVideo.org, "Designing the Modern Scorebug" (2026; §7 e §7.1) | Placar e relógio primeiro; "um placar menor pode ser mais legível que um maior se a tipografia e o espaço forem precisos" | "Um pouco maior" no limite da área (H1): os números crescem mais que a barra (18/16 px numa barra de 28) |
| Score bug (Wikipédia) — https://en.wikipedia.org/wiki/Score_bug | Os do futebol ficam "in the top-left corner", minimalistas, com "indicators for stoppage time" | O canto de cima à esquerda continua; o "+N" é o indicador |
| Máquina do Esporte (27/03/2025), o pacote gráfico do Brasileirão 2025 na Globo — https://maquinadoesporte.com.br/midia/globo-estende-pre-jogo-e-anuncia-nova-vinheta-pacote-grafico-para-brasileirao-2025 | O placar "será customizado com as cores dos times" | A faixa de cor de cada time passa de 2 para 3 px (a cor do time do TM já vinha, `--cor-time`) |
| NSC Total (só o resumo da busca; a página dá 403) — https://www.nsctotal.com.br/?p=2476065 | SporTV e Premiere testaram uma linha do tempo no lugar do cronômetro e voltaram ao cronômetro | Para o público brasileiro, o relógio em MM:SS é o esperado |
| A tela de partida do próprio TM: `legacy-total-match/js/matchview.js` e `legacy-total-match/css/styles.css` (`.broadcast`, `.live-score`, `.live-min`) e as `--tm-*` do `css/tm.css` | Placar de 34 px em Inter 900 com `tabular-nums`; o minuto numa pílula verde de 14 px 800; cartão em degradê de 160° com borda `rgba(34,197,94,.25)` | Com `?tm`: gols em Inter 900 `tabular-nums` no `--tm-verde-cl`, relógio em Inter 800 `tabular-nums`, o fundo no degradê do cartão do TM, o bloco do relógio no `--tm-botao` |
| Apple HIG e Material 3 (§7.1) | Mínimo de 11 pt; Label Small 11; Title Medium 16 | Gols de 18 px (20 no PC), relógio de 16 (17), siglas de 12 (11 em 568×320), "+N" de 11, "Intervalo"/"Fim" de 13 |

Limites: nenhuma emissora publica a altura do placar (a proporção fica pelo PES, ~4% da altura, e pela referência do dono,
7,4% em 844×390); sem texto oficial da EA sobre os acréscimos.

**Decisões** (medidas no Chromium do `tools/lib/navegador.mjs` com a DejaVu Sans, a fonte do CI, a mais larga das medidas):
- **O relógio** (`relogio-placar.js`, puro e fora do fecho): o minuto pela MESMA conta float do `minutoDeJogo` e os segundos
  pela fração — conferido em todos os ticks de 17 durações (0,25 a 45 min por tempo): 0 discordâncias e 0 voltas (a conta
  inteira pura discordava em 34 de 537.402). Anda 11,25 segundos de jogo por segundo real (4 min por tempo).
- **Acréscimos**: o relógio continua ("47:13") com o "+4" no bloco (PES, FC, Premier League, Bundesliga 2026); aqui os +10 do
  2º tempo duram 53 s reais e um "45:00" parado por quase um minuto pareceria jogo travado; o contador separado "+1:23" (a
  convenção da UEFA e da DFL até 2025) custaria ~0,3 ponto de H1 em 568×320. **Intervalo e fim**: "Intervalo"/"Fim" no lugar
  do relógio, no bloco parado (o "HT"/"FT" da TV); sai o "1º T".
- **Escrita no DOM**: ~11 por segundo; `textContent` + o layout forçado custam 0,033 ms por escrita (Chromium headless num PC;
  o layout sozinho 0,0006 ms; `nodeValue` 0,037 ms, sem ganho) — ~0,006 ms por quadro; num celular 5–10× mais lento a
  estimativa (não medida) fica abaixo de 0,06 ms por quadro. Os dígitos com `tabular-nums`: o topo só se refaz na troca de
  formato (H14a: largura constante em 600 quadros).
- **O tamanho (o desenho "R3")**: 28 px no celular (a referência do dono: 29), 26 em 568×320 e 30 no PC; os espaços de dentro
  1–2 px mais justos; a marca só na partida a partir de 701 px de largura (em 667×375 ela custava 0,22 ponto de H1).

**Antes → depois** (b3041818 → item 32; `teste-hud-minimo` com `--raiz` na base):

| Medida | 12/10 (b3041818) | Item 32 | Meta |
|---|---|---|---|
| Caixa no jogo, 844×390 ("34'" → "34:12") | 202×24 = 4847 px² | 240×28 = 6719 px² (TM 234×28) | 28 ± 0,5 px; ≤ 1,5 × a de 12/10; ≤ 7192 px² (referência) |
| Caixa no jogo, 667×375 / 568×320 | 202×24 / 202×24 | 220×28 / 213×26 (TM 210 / 202) | 28 / 26 px |
| Caixa no jogo, PC 1280×720 | 206×26 = 5349 px² | 256×30 = 7691 px² (TM 254×30) | 30 px; ≤ 1,5 × |
| Caixa nos acréscimos "+10" ("90+7' 2º T +10" → "97:13 +10"), 844×390 / PC | 276×24 / 279×26 | 268×28 / 286×30 | — |
| Gols / relógio / siglas, celular (PC) | 16 / 14 / 11 px (17 / 15 / 12) | 18 / 16 / 12 px (20 / 17 / 13); 11 nas siglas de 568×320 | ≥ 18 / 16 / 12 (PC 20 / 17 / 12) |
| H1 pior caso 844×390 / 667×375 / 568×320 (4 estados do relógio, defesa, o nome de 88 px) | 8,66 / 10,84 / **12,06%** (TM 8,58 / 10,74 / 11,93) | 8,91 / 10,95 / 11,85% (TM 8,82 / 10,79 / 11,62) | ≤ 11 / 11 / **12%** |
| H1 como medido até a b3041818 (o relógio em "0'") | 8,04 / 10,03 / 10,95% | — | — |
| H3 torcida atrás do HUD (844×390) | 7,3% | 9,4% | ≤ 15% |
| H5 PC (o placar mais largo e o nome de 200 px) | 2,04% (TM 2,03) | 2,21% (TM 2,20) | ≤ 2,5% |
| H14a o relógio em 10 s reais | "0'" → "1'" | "00:01" → "01:54" (113 s), 113 escritas para 114 textos | MM:SS, 112 ± 2 s, escritas ≤ textos + 1 |

**568×320 não cabe nos 11%** com MM:SS, escudos e siglas: as outras peças somam 8,39 pontos e sobram 2,61 para o placar (a
28 px, ≤ 169 px de barra; a 26 px, ≤ 182; a 24 px, ≤ 197); só os dois times com escudo e sigla mais o placar medem ~150 px e o
relógio MM:SS ~61 (78 com o "+N" de 1 dígito, 89 com o "+10"). O placar de 12/10 já passava dali com o relógio de verdade.
Aplicada a recomendada (≤ 12% só nessa tela); as alternativas medidas estão na FILA ("Depende do dono" 15): (a) sem os escudos
e a 24 px ali — 10,77% no jogo e 11,14% nos +10 (ainda passa dos 11%; fecharia só com o nome do condutor ≤ 64 px até 600 px
de largura); (b) a marca também em 667×375 (11,17%); (c) o relógio congelado em "45:00" com o "+4" (a mesma largura) ou com
o contador "+1:23" (~+0,3 ponto); (d) "45:00 INT" no intervalo (a mesma largura, menos legível); (e) a Inter também sem `?tm`
(+48 KB no download inicial, contra a regra do `tm.css`); (f) só o MM:SS, sem crescer (11,35% em 568×320, não atende o
"maior").

**Revisão do item 32 (R1).** (1) Os estados mais largos ficavam fora do H1 e passavam do orçamento: gols de 2 dígitos com o
"+10" (667×375 11,10%, 568×320 12,02%), o relógio de 3 dígitos "100:18 +10" (só na pausa de um gol depois dos +10: 11,08% e
11,99%) e os dois juntos com 10-10 (11,35% e 12,37%). O `hud.js ajustarTopo` passou a apertar o placar no celular, na partida,
por dígito a mais que o de todo dia (gols de 1 dígito e "97:13 +10"), pelos mesmos passos do aperto: com um, os espaços
(`topo-c4`, ~15 px); com dois ou mais, também o "+N" (`topo-c3`). As fontes não mudam. Depois: os largos ficam em até 10,92%
(667×375), 11,79% (568×320) e 10,88% (640×360). O pior de cada tela continua sendo o "97:13 +10" de todo dia. (2) A 640×360 (o
Android de 360 dp deitado) estava fora do H1 e passava dos 11% com 28 px: 11,21% com o "+10" e 11,09% no intervalo; a base
de 12/10 já ia a 11,09%. Ela ganhou o placar das telas baixas (26 px, até 700 × 360) e ficou em 10,93% no pior caso (com o TM,
10,75%). De 720×360 para cima o placar continua com 28 px (10,18% no pior caso). (3) O "Simular o resto" do TM só reescrevia o
relógio quando mudava o minuto da faixa, e os segundos ficavam parados. Agora o relógio vem antes da saída antecipada
(`teste-tm-tela` 3b: 161/219 → 280/280 leituras iguais à conta).

### 7.4 A pausa no estilo do FC 24, com o campinho do meu time no canto direito (item 58, dono 23/10; `index.html`, `css/estilo.css`, `css/tm.css`, `css/pausa.css`, `js/hud.js`, `js/entrada.js`, `js/main.js`, `js/pausa-tela.js`, `js/livre-pagina.js`, `js/online-pagina.js`)
Pedido: "não quero ele assim, quero ele igual ao do FIFA" (a pausa do EA FC 24) e "só quero que tenha que aparecer o campinho
do time no canto direito". Contrato "Pausa (item 58)" no `CONTRATOS.md`. Pesquisa de 02/11 com capturas reais medidas (Pillow)
no quadro de 16:9; as imagens ficaram fora do repositório.

| Fonte | O que diz / o que se mediu | O que foi aproveitado |
|---|---|---|
| EA FC 24, Kick Off, pausa completa (captura no r/FifaCareers, "FIFA 15 vs FC 24 Menus" — https://www.reddit.com/r/FifaCareers/comments/196r3j5/ ; imagem https://i.redd.it/v3j3e5pl5hcc1.jpg, 1280×720) | LISTA VERTICAL de texto puro à esquerda, sem caixas nem ícones, sobre uma faixa escura que some para a direita. Texto em x 5,2%; marca + modo ("KO Classic Match") em y 4,3–8,5%; 1º item em 19,3% da altura; passo 6,67%; letra ~2,7% da altura e o item com o foco em NEGRITO, ~1,36× maior e branco 100% (os outros ~85–94%); "✕ Select ◯ Resume" embaixo à esquerda. Ordem: Resume Match · Team Management · Match Facts · Performance · Instant Replay · Settings · Accessibility · Trainer (+ sair) | O desenho inteiro: a lista de texto na faixa em degradê, as proporções no PC (5,2vw, 4,3vh, 19,3vh, 6,67vh, 2,65vh/3,6vh), o foco em 800 e 1,36×, a linha dos comandos e a ordem (Voltar ao jogo · Editar time · Estatísticas · Replay · Opções · …, os de saída por último) |
| EA FC 24, UT Division Rivals (YouTube Shorts "THE PAUSE MENU IN EA FC 24 IS…" — https://www.youtube.com/shorts/nondP8ptfq8) | A pausa online: a mesma lista, sem o replay, "Leave Match" por último, o contador da pausa embaixo | O online: Pausar logo depois do Voltar e o Sair por último; sem o Replay (já era assim) |
| EA FC 25, Kick Off (quadro de https://www.youtube.com/watch?v=v44TUUL8Bk0) | A pílula do placar em cima à direita ("42:56 \| time 14 - 0 time") | A pílula do placar no canto de cima à direita, espelho do placar do HUD (que sai com a pausa aberta) |
| FIFA 23, pausa em blocos COM o campinho (r/EASportsFC — https://www.reddit.com/r/EASportsFC/comments/18cdlq7/) e FIFA 19 (eFootballer — https://www.efootballer.com/how-to-turn-off-the-trainer-in-fifa/) | O campinho não está na pausa do FC 24/25 (mora no "Team Management"); ESTAVA na pausa do FIFA 19–23: o nome do time, a formação ("4-1-3-2"), o MEU MEIO CAMPO visto de cima, camisa na cor do uniforme + nota + fôlego + sobrenome cortado sem reticências, o "C" do capitão e a etiqueta da mentalidade; o bloco do time ERA o botão do Team Management | O cartão do canto direito: o meu meio campo em pé (o ataque para cima), o disco na cor do uniforme com o número, o nome de camisa com "…" (o corte sem reticências do FIFA 23 é feio), a formação e a mentalidade no cabeçalho, e tocar no cartão abre o Editar time. Fôlego e capitão ficaram de fora: o jogo não tem o dado |
| "Team Management" do FC 26 (r/FifaCareers — https://www.reddit.com/r/FifaCareers/comments/1xdn5jn/) e o guia de fôlego da FUTeam (https://fifauteam.com/fc-24-fitness-guide/) | Cada jogador numa ficha, a barra de energia e o nome; "Select · Back · …" embaixo | A ficha compacta (disco + nome) e a linha dos comandos com Selecionar/Voltar |
| PES 2019, "Game Plan" pela pausa (manual Konami — https://dds.konami.com/games/manual/pes2019/PS4/en/plan.html) | Ícones de cartão amarelo, vermelho e lesão nas fichas | O cartãozinho amarelo na ficha e o expulso como vaga VAZIA (tracejada, com o vermelho: a expulsão do jogo já é "buraco na vaga") e o ↑ de quem entra na próxima parada |
| EA FC 24, Matchday Menus (RealSport101 — https://realsport101.com/article/ea-fc-24-matchday-experience-everything-you-need-to-know ; The SixthAxis — https://www.thesixthaxis.com/2023/08/04/deep-dive-trailer-explains-how-ea-sports-fc-24-will-look-better-than-fifa-23/) | O fundo da pausa do FC 24/25 é uma câmera de "bastidores" (close de um jogador com o fundo desfocado), não o jogo da TV; nada de desfoque de tela inteira | O jogo CONGELADO à vista (o que a FILA pede) + a faixa escura, sem `backdrop-filter` (não é do FC e custa recomposição no celular); a câmera de bastidores fica para depois (render) |
| FIFPlay, controles e câmera do FC 24 (https://www.fifplay.com/fc-24-tactics/ ; https://www.fifplay.com/fc-24-camera-settings/) | Câmera, "Display", áudio etc. moram em Settings (abas); LB/RB trocam as abas dentro do Team Management | As opções de antes (qualidade, câmera, minimapa, replays, horário, tela cheia, som, volume, nomes nos botões, tamanho, transparência) num submenu Opções |
| FIFA Mobile (FIFAMobileGuide — https://www.fifamobileguide.com/gameplay-controls) e eFootball no celular (tutorial do Game Plan — https://www.youtube.com/watch?v=4f200xLXxaI) | No toque: poucos itens, botões grandes e um ✕ no canto de cima à direita; o eFootball põe o campinho EM PÉ no meio, com a formação ao lado | O X no lugar exato do ≡ (abre e fecha no mesmo ponto); o campinho em pé |
| Apple HIG (https://developer.apple.com/design/human-interface-guidelines/accessibility), Material 3 (https://m3.material.io/foundations/designing/structure), WCAG 2.2 2.5.8 (https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) | Alvo 44 pt (mínimo 28), 48 dp, ≥ 24 px; texto mínimo 11 pt | Linhas de 28–44 px no celular (28 em 568×320, a linha na largura toda da faixa), alvos ≥ 44 × 32 nas Opções, letra ≥ 11 (o campinho ≥ 10 em 568×320); no PC as proporções do FC (≥ 42 px) |
| Xbox Accessibility Guideline 101 (https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101) | Corpo do texto: PC 18 px a 1080p, celular ~29 px CSS (o "texto grande") | No PC o texto do FC (2,65vh = 19 px a 720p) passa; no celular 15 px (17 no foco) — o de 29 px não cabe numa lista de 8 itens em 320 px de altura |
| WAI-ARIA APG, diálogo modal (https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) e WCAG 2.4.13 (https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html) | `role="dialog"`, `aria-modal`, `aria-labelledby`; o foco entra no 1º item, o Tab dá a volta dentro, Esc fecha; o indicador de foco com ≥ 2 px e 3:1 | O diálogo "Pausa: <competição>", o foco no Voltar ao jogo, o Tab preso, o fundo `inert`, o Esc que volta um nível (como o ◯ Back do FC) e a barra verde de 3 px no item com o foco (7,1:1 contra a faixa), além do negrito |
| Game Accessibility Guidelines (https://gameaccessibilityguidelines.com/ensure-that-all-areas-of-the-user-interface-can-be-accessed-using-the-same-input-method-as-the-gameplay/) | O menu tem de ir com a mesma entrada do jogo | Todo comando da pausa pelos 3 meios: toque, teclado só com setas + Enter e controle (navegação espacial, como o direcional do FC) |
| MDN `env()` (https://developer.mozilla.org/en-US/docs/Web/CSS/env) | `safe-area-inset-*` com `viewport-fit=cover` | A lista e o cartão a partir das áreas seguras (`--sa-l/r/t/b`); o teste mede com o entalhe simulado |
| FC 25 e FC 26 no online (r/EASportsFC: UT Division Rivals do FC 25 — https://www.reddit.com/r/EASportsFC/comments/1gkit3u/ ; UT Champions do FC 26 — https://www.reddit.com/r/EASportsFC/comments/1oypxmt/) e o guia de replay da FUTeam (https://fifauteam.com/fc-26-replay-match-highlights/) | O FC 25 manteve o desenho do 24 ("Highlighter Replay" no lugar do "Instant Replay"; a review que diz "too similar" veio só pelo resumo da busca, sem confirmar qual); o FC 26 passou a CAIXA ALTA e fonte larga; no online não há replay na pausa (só no jogo solo) | A referência do dono (o FC 24) continua a atual; a caixa alta do FC 26 NÃO (a Inter da cara do TM, sem caixa alta); o online sem o Replay, como já era |
| A troca dos blocos pela lista (The Outer Haven — https://www.theouterhaven.net/2023/09/ea-sports-fc-24-review/ ; Outnow — https://outnow.ch/en/Games/2023/EASportsFC24/Review/, 403 para leitura direta, citado pelo resumo da busca) e o bloco do time do FIFA 21 (r/EASportsFC — https://www.reddit.com/r/EASportsFC/comments/ounf46/) | Até o FIFA 23 a pausa era em BLOCOS, com o bloco grande do time (a formação dentro); o FC 24 "volta ao menu vertical", e houve quem achasse a lista simples demais ("the well-known tiles have been replaced by a simple list") | O que a lista do FC 24 tirou volta no canto direito: o cartão do time com a formação, que o pedido do dono descreve |
| A aba "Formations" do FC 24 antes do jogo (GamesRadar — https://www.gamesradar.com/fc-24-formations/) e um CONCEITO de fã (ArtStation, Pedro Esteban Durán — https://www.artstation.com/artwork/EvdN9K; não é o jogo) | Campo plano escuro de linhas finas, camisas com a posição e o nome da formação no canto de cima ("4-4-2" grande, "FLAT" pequeno); no conceito, camisa ~70 px e nome ~22 px a 1080p | O campinho escuro de linhas finas do `campinho.js` (o do editor), a formação no cabeçalho do cartão; o conceito só como régua de leitura (o campinho dele no MEIO da tela não: o dono pediu o canto direito) |
| FC Mobile e eFootball hoje (grupo do FC Mobile — https://www.facebook.com/groups/eafcmobile/posts/3791914604279146/ ; fórum da EA — https://forums.ea.com/discussions/fc-mobile-general-discussion-en/suggestion/13761921 ; eFootball 2025 — https://www.youtube.com/watch?v=svjQQsd8zmo ; controles do eFootball, FIFPlay — https://www.fifplay.com/efootball-2027-controls/) | No H2H do FC Mobile não há pausa, e o pedido dos jogadores é justamente a pausa para trocar o plano e substituir; no eFootball a substituição e o "Game Plan" saem da pausa | O Editar time logo depois do Voltar ao jogo e o cartão do time como atalho dele (tocar abre o editor) |
| A pausa no online, quantas por jogador (fórum da EA — https://forums.ea.com/discussions/fc-24-technical-issues-en/rivals-opponent-pausing-3-times-loosing-ability-to-pause-game/7945249; só relato, sem confirmação oficial) | "O adversário pausou 3 vezes e eu perdi as minhas"; o contador ("27") embaixo, perto do centro | Nada novo: a pausa combinada do online (3 × 60 s) já existia; o contador dentro da pausa ficou para depois (FILA item 98) |
| WCAG 2.2 2.5.5 (https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html; não lido, citado ao lado do 2.5.8) e Game Accessibility Guidelines, alvos no toque (https://gameaccessibilityguidelines.com/ensure-interactive-elements-virtual-controls-are-large-and-well-spaced-particularly-on-small-or-touch-screens/) | 44 × 44 px no nível AAA; no celular 0,96 cm como piso, e botões juntos devem ser maiores | A régua do P6 e a decisão F7 da revisão: as linhas de 28–44 px no celular ficam abaixo dos 44 (a conta de 8 linhas em 299–322 px não fecha) — escolha do dono (FILA "Depende do dono" 18, item 99) |

**Decisões** (medidas na base a5abaa4e e no PR com o `teste-pausa-tela`; as alternativas na especificação do item):
- **A lista + o cartão do FIFA 23** (nenhum jogo da EA faz exatamente isso: é a combinação dos dois que o pedido descreve). O
  meu meio campo EM PÉ cabe no canto quase quadrado do celular (o campo inteiro deitado deixava as filas a 31 px em 568×320).
- **As opções num submenu** (o "Settings" do FC, o plano da FILA): no celular a faixa vira a tela inteira no submenu, com as
  opções em 2 colunas; a lista do 1º nível fica com 5–8 itens e cabe sem rolar até 568×320 (8 linhas de 28,6 px).
- **Celular em px, PC em proporções**: as do FC dariam 10,5 px de letra e 26 px de linha em 390 px de altura (abaixo do mínimo
  da Apple); no celular 15/17 px e linhas de 28–44 px, no PC as proporções medidas.
- **A Inter TM sem `?tm`** (a cara do TM pedida também fora do TM): os 3 pesos (~72 KB) baixam com a pausa (pré-carga), fora
  do download inicial.
- **Esc num submenu volta um nível** (o B do controle e o "◯ Back" do FC); P e Start fecham tudo.
- **O jogo à vista** (P3, a luminância com a pausa ≥ 60% da sem ela): 10,7–12,9% → 20,7–30,2% no celular e 6,2 → 44,6% no PC.
  O placar em cima à direita (a pílula) custa ~2–3 pontos disso; sem ele, a pausa ficaria sem o placar (o do HUD sai).
- **Revisão (F1–F7)**: as proporções do FC foram medidas só no 16:9. No PC 4:3, 5:4 e 16:10 a letra crescia pela altura e a
  lista pela largura, e o item com o foco era cortado; agora a faixa cresce pela altura até 30vw e a letra fica limitada pela
  faixa (no 16:9 nada muda). No PC baixo (481–640 px de altura) as Opções vão em 2 colunas, como no celular. O toque que troca
  de nível deixa o foco no que o nível escolhe (o FC sempre tem um item em destaque, até no toque). O selo "Conexão instável" do
  online sai de cena com a pausa aberta e o aviso fica fora do `inert`, por cima da pausa (o leitor de tela anuncia). F7, os
  alvos de toque de 28–44 px abaixo dos 44 da Apple: em 844×390 com o entalhe sobram 299 px para 8 linhas (35,6 px cada) e 44
  px pediriam 366 — decisão do dono (FILA "Depende do dono" 18).
- **Dúvidas que ficaram em aberto**: a pausa atual do FC Mobile contra a IA; a lista exata da pausa do eFootball de hoje; o que
  o "View Player List" do FC 24 abre; se a lista do FC dá a volta no fim (a nossa dá, nas setas e no controle); a pílula do
  placar no FC 24 Kick Off (a captura tem uma marca d'água em cima; vista no FC 25 e cortada no FC 24 UT).

### 7.4.1 A pausa: os alvos de 44 px, as setas nos ciclos e a câmera de bastidores (itens 99, 117 e 95, dono 13/12: "vai"; `css/estilo.css`, `js/hud.js`, `js/livre-pagina.js`, `js/main.js`, `js/render/bastidores.js`, `js/prepartida.js`, `index.html`)
Os três itens da pausa que esperavam o aval (FILA "Depende do dono" 18, a F7 e o fundo; "Depende do dono" 22, as revisões A2, A3 e
A7 do item 33). Contrato "A pausa: os alvos de 44 px, as setas nos ciclos e os bastidores (itens 99, 117 e 95)" no `CONTRATOS.md`.

| Fonte | O que diz / o que se mediu | O que foi aproveitado |
|---|---|---|
| Apple HIG, acessibilidade (https://developer.apple.com/design/human-interface-guidelines/accessibility) e WCAG 2.2 2.5.5 (https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) — as mesmas da §7.4 | Alvo de 44 × 44 pt (mínimo 28); 44 × 44 px no nível AAA | Item 99, a opção (b) da F7: 44 × 44 onde a tela comporta — as Opções a partir de 386 px de altura (844×390 e acima) e TODOS os níveis a partir de 405 px (932×430 e 915×412). A conta: 8 linhas de 44 + 7 vãos de 2 = 366 px; em 932×430 com a área segura de baixo (21) sobram 409 px, em 915×412 sem ela, 412 — cabe com o topo da faixa mais justo (9 + 22 + 8 px) e a lista até 2 px da área segura (6 px da borda sem ela). Em 844×390 o 1º nível continua com 35,6 px (299 px para 8 linhas: a conta não fecha sem tirar item ou o topo — a (c), que fica como alternativa) |
| Medida desta máquina (Chromium, a TM Cond carregada, a pausa aberta com o foco no item e o estado com o valor mais longo) | "10 MIN · DIFÍCIL" mede 71 px; a sobra no item com o foco: "Modo de jogo" 29 px em 844, 10 em 740, −2,8 em 667, −5 em 568; "Partida e cenas" (o TM) 9,4 em 844, 3,7 em 812, −9,3 em 740 | Item 117 (revisão A2): a duração no item do 1º nível ("4 min · Normal") também no celular, de 720 px de largura em diante (no TM, de 812); abaixo, só o nível, como antes. Um `<span>` que o CSS tira (nada medido em JS) |
| WAI-ARIA APG, o padrão do controle deslizante (https://www.w3.org/WAI/ARIA/apg/patterns/slider/) e o "Match Settings" do EA FC (as linhas ‹ valor ›; FIFPlay, https://www.fifplay.com/fc-24-camera-settings/, citado na §7.4) | Com o foco no controle de valor, ← e → mudam o valor; as linhas de opção do FC mudam pelas setas laterais | Item 117 (revisão A3): ← → MUDAM a duração e a dificuldade com o foco no botão (no teclado e no controle); como a linha dos dois é horizontal, ↑ ↓ passam de um ao outro (e quem chega à linha por cima cai na Duração, por baixo na Dificuldade), como duas linhas do "Match Settings" uma embaixo da outra. Travados pelo pedido do TM (sem as setas ‹ ›), as setas movem o foco como no resto |
| Revisão A7 do item 33 (o "Normal" sozinho na linha de informação do celular) | "2 × 4 min \| Normal" não diz do que é o "Normal" | Item 117: "Dif. Normal" (a curta; o PC continua "Dificuldade: Normal") |
| EA FC 24, Matchday Menus (RealSport101 — https://realsport101.com/article/ea-fc-24-matchday-experience-everything-you-need-to-know ; The SixthAxis — https://www.thesixthaxis.com/2023/08/04/deep-dive-trailer-explains-how-ea-sports-fc-24-will-look-better-than-fifa-23/) — as da §7.4 | O fundo da pausa é uma câmera de "bastidores": um close de um jogador com o estádio atrás, sem desfoque de tela inteira | Item 95: com a pausa aberta (fora do online), o fundo é um plano de lente longa no CONTROLADO; ao fechar, a TV de volta por corte |
| Photography Life, "What is lens compression" (https://photographylife.com/what-is-lens-compression) e Tamron, "compression effect" (https://www.tamron.com/global/consumer/sp/impression/detail/article-compression-effect-telephoto-lens-guide.html) | Com a teleobjetiva e a lente mais longe, o fundo parece maior e mais perto do assunto ("compressão"); para retrato, 85–135 mm equilibram o rosto natural e o fundo comprimido | A lente: 14° na vertical (≈ 98 mm no full frame) a 9,8 m dele, na altura do peito (1,25 m), no três-quartos da frente (35°): o corpo inteiro com um palmo de gramado e a arquibancada de lá enchendo o fundo, grande e macia (os torcedores são impostores ampliados) — o "desfocado pela distância" sem passada a mais (o MSAA do celular não aceita render target depois da principal: item 45) e sem `backdrop-filter`; as cadeiras 3D de perto (item 69) ficam de fora, como na TV (a escolha delas pelos px pedia os blocos do fundo ampliado) |
| Item 96 (a pausa com o 3D parado) | Com a pausa aberta fora do online o laço só desenha os 2 quadros da abertura e os de cada comando | O close é estático (o mundo está parado): custa só esses quadros; o `teste-desempenho-celular` mede o quadro da abertura com e sem ele |

**Decisões** (as alternativas no "Depende do dono" do PR):
- **Alvos (99)**: a (b) — 44 onde há lugar; abaixo de 386/405 px de altura, como estava. Alternativa: a (c), 44 em toda tela tirando
  um item do 1º nível (a Ajuda para dentro das Opções) ou o topo da faixa.
- **Setas (117)**: ← → nos ciclos e ↑ ↓ entre eles; a duração no item onde cabe; "Dif. Normal". Alternativa: a linha "Duração |
  Dificuldade" em duas linhas (uma embaixo da outra) também no celular — não cabe em 568×320 sem rolar.
- **Bastidores (95)**: o controlado (assistindo ou com o travado expulso, o mais perto da bola), a lente no três-quartos da frente
  (o 1º dos 13 rumos em que a lente e os raios até o peito e os joelhos não atravessam nada e ninguém fica no caminho), o meio dele
  no meio da janela entre a faixa e o cartão; nas cenas, no replay, na disputa, no plano geral, na câmera do gol, no pré-jogo e na
  tela antes do jogo fica o plano que já estava (já é cinema); no Livre, no submenu Câmera, a câmera dele (lá se escolhe vendo). De
  667 px de largura para baixo a faixa encosta no cartão: o close fica atrás do degradê, como o jogo de antes. Alternativas: só onde
  há janela (a TV parada no resto); um movimento lento da lente (pede desenhar todo quadro: desfaz o item 96).

### 7.5 A tela antes do jogo no nível do EA FC, com a cara do TM (item 64, dono 23/10; `js/prepartida.js`, `js/prepartida-tela.js`, `css/prepartida.css`, `js/main.js`, `js/hud.js`, `js/prejogo-tela.js`, `js/render/prejogo.js`, `js/editor-time.js`, `js/online-pagina.js`)
Pedido: "quero que fique NESSE NÍVEL; só altere para o Total Match com cores e etc, mas é do mesmo nível" (com o print de uma
pré-partida do FC). Contrato "Tela antes do jogo (item 64)" no `CONTRATOS.md`. Pesquisa de 04/11 com 25 capturas medidas
(Pillow, em % do quadro 16:9; as imagens ficaram fora do repositório) e uma MAQUETE em DOM medida em 11 telas × 6 formações × 2
elencos antes do código.

| Fonte | O que diz / o que se mediu | O que foi aproveitado |
|---|---|---|
| A pré-partida da CARREIRA do FC 24 (r/FifaCareers, "New Pre-Match screen, doesn't show other team anymore", ago/2023 — https://www.reddit.com/r/FifaCareers/comments/15nh42b/ ; imagem https://i.redd.it/rfdnbyfn7bhb1.jpg; foto de monitor, ±3–4 pontos) | É a tela do print do dono: barra com quem controla + uniforme + escudo · HORÁRIO · escudo + uniforme (16–22% da altura); duas linhas de informação (estádio · data · árbitro / dificuldade · duração · clima, 25–28%); o campinho em perspectiva (34–76%) com o RECORTE do rosto, a nota e o nome de cada titular; "Team Management" logo abaixo; 4 abas de 22,2% × 7,4% (Play Match · Tactical View · Play Highlights · provável Sim Match, 83,5–90,8%) | O desenho inteiro de cima para baixo, nas proporções medidas (no PC ±1,5 ponto, `teste-prepartida-tela` E20); o Team Management virou a aba Personalizar; a 4ª aba "Simular partida" só no TM |
| FC 24 Kick Off, "Match Preview" (YouTube OGX5lhCQo7w, 1280×720) e o Matchday Hub da carreira (r/FifaCareers, post 16qxv2s, 1920×1080) | A aba com o foco BRANCA com texto escuro, as outras escuras translúcidas; o fundo escuro (L 14–74 de 255); o selo da Tactical Vision embaixo do nome do time; a linha dos comandos a 96% | O foco das abas em degradê VERDE (a cara do TM no lugar do branco), o selo da tática (`seloTatica`: 7 selos pelo que o jogo tem) e a linha dos comandos do PC a 95,4% |
| EA, Pitch Notes — Career Deep Dive do FC 24 (https://www.ea.com/en-au/games/ea-sports-fc/pitch-notes/news/fc-24-career-deep-dive) e as chaves da carreira do FC 26 (YouTube l54b3Wr2NAs, mCSytCUz_LE) | "Tactical View" do FC é ASSISTIR a partida como técnico (câmeras de transmissão, trocar a tática sem pausar), e Sim Match / Play Highlights são jeitos de jogar a partida | A nossa "Visão tática" NÃO é isso (mudaria o jogo e o resultado do TM): é a vista com/sem a bola, só leitura; assistir como técnico ficou como escolha do dono |
| EA, FC 25 FC IQ Deep Dive (imagens oficiais "With Ball / Without Ball") | A formação vista com a bola e sem a bola no Team Management (RS troca) | A Visão tática: Escalação → Sem a bola → Com a bola, os pontos pela `posicaoTatica` (a mesma função da IA), discos com o número e o nome do disco em foco (com os nomes, 12–18 de 24 casos encostavam; só números, 3, corrigidos pela separação de ≤ 4 px) |
| FC 26 Kick Off "Match Preview" (YouTube 8Duva17t7fI, 480×360) e a interface do UT do FC 26 (RealSport101 — https://realsport101.com/article/fc-26s-new-ui-a-deep-dive-into-the-redesigned-ultimate-team-menu) | O desenho da pré-partida mudou pouco; a tipografia nova em caixa alta, letra larga; nada sobre a pré-partida | O nome de camisa em caixa alta na TM Cond (a letra da carta do TM) |
| eFootball no celular, "Game Plan" (YouTube 4f200xLXxaI) e FC Mobile, "My Team" (https://backup.mrbelieverhub.com/head-to-head-guide/, 917×423) | eFootball: campo de cima, cartas SEM nome; FC Mobile: cartas inteiras de 78 × 75 px (17,7% da altura), nome com ~9–10 px, os reservas cortados (rola) | Escalados para 320 px de altura dariam 44–57 px por carta: a carta inteira do TM não cabe com nome ≥ 10 px; a FICHA do FC 24 (busto + nota + nome) com a moldura chanfrada e o filete da raridade da carta do TM cabe (40 px por fileira em 568×320) |
| Fórum da EA, FC 24 "pre-match" (https://forums.ea.com/discussions/fc-24-technical-issues-en/pre-match-fc-24/7846726; só pelo resumo da busca) e o próprio post do print ("doesn't show other team anymore") | A queixa: a pré-partida do FC 24 não mostra o time adversário | O adversário à vista (o botão do time, Q/E, LB/RB), escolha do dono |
| Apple HIG, Material 3, WCAG 2.2 2.5.8 e 2.5.5, Xbox Accessibility Guideline 101 e Valve (Steam Deck: "o menor caractere não abaixo de 9 px a 1280×800" — https://partner.steamgames.com/doc/steamdeck/compat) | Alvo 44 pt (mínimo 28), 48 dp, ≥ 24 px; texto mínimo 11 pt; o caractere de ~1 mm de altura | No celular em PX (a mesma regra da pausa, §7.4): nome ≥ 10 px em 568×320 e ≥ 11 nos outros, info ≥ 11, abas ≥ 13 de letra e 40–44 px de altura; no PC as proporções do FC (nome ≥ 13) |
| WAI-ARIA APG: diálogo modal e barra de ferramentas (https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/ ; https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/) | `role="dialog"`, `aria-modal`, o Tab preso; a toolbar com UMA parada no Tab e as setas dentro (tabindex itinerante) | O diálogo "Antes do jogo: …", as abas como toolbar, o Tab preso em 4 paradas, a lista com a nota para o leitor de tela |
| MDN, Autoplay guide (https://developer.mozilla.org/en-US/docs/Web/Media/Autoplay_guide) e os relatos do controle que não conta como ativação (Construct; WebKit 217675) | O áudio da Web só começa num gesto do usuário; o botão do controle pode não contar | O "Jogar partida" é o gesto (o mesmo papel do "Toque para começar"); pelo controle, o aviso discreto para ligar o som se o contexto não estiver `running` |
| Barlow Condensed (Google Fonts, OFL; a "TM Cond" da carta do TM em `legacy-total-match/assets/fontes`) | — | Os nomes, as notas e as posições das fichas na letra da carta do TM (a tabela de avanços da fonte no `prepartida.js` deixa a conta independente da fonte chegar) |
| CBF, quadro de árbitros FIFA 2026, e a lista do ge com 72 árbitros (fontes em `tools/dados/arbitros-reais.txt`) | Os nomes reais | Os 32 árbitros FICTÍCIOS conferidos contra eles (nenhum nome igual; `teste-prepartida` L4) |

**Outras fontes lidas** (o que se viu e se entrou ou não; as capturas ficaram fora do repositório):

| Fonte | O que mostra | Aproveitado? |
|---|---|---|
| FC 24 carreira, a "Central" (https://i.redd.it/5l0kmebxhftb1.jpg, 3840×2160) e o Kick Off, a escolha do tipo de partida (https://fifauteam.com/images/fc24/kickoff/1.webp, na página https://fifauteam.com/fc-26-kick-off/) | O fundo é o estádio 3D vazio e ESCURECIDO; blocos de abas com a selecionada branca e uma linha verde de enfeite; o Kick Off do 26 "quase igual" ao do 25, com as estatísticas do confronto antes de começar | O fundo 3D escurecido (o nosso véu sobre a abertura ou o jogo parado); o estádio por dentro e a vinheta ficaram como escolha (item 102: a vinheta e o buffer menor entraram, §7.5.1; o estádio por dentro segue como alternativa); o H2H não (o jogo não guarda confrontos) |
| FIFA 23, a escalação da pré-partida (https://i.redd.it/r4hub527wwca1.jpg, foto) | O "antes" do FC 24: abas Squad/Formations, camisas com a nota e o nome | A nota e o nome em cada ficha; o nome cortado com "…" só sem a fonte |
| FC 25 carreira: os menus em cartões grandes (r/FifaCareers 1emf5b4; https://i.redd.it/h0z062mji9hd1.jpg) e a escolha de uniforme num estúdio 3D (r/FifaCareers 1hxep2d); FC 25 Rush (https://www.charlieintel.com/ea-sports-fc/ea-fc-25-rush-mode-explained-332932/) | "Tactical Preset", "Team Management" com o mini campo e o fôlego; um jogador 3D de corpo inteiro de cada lado; as cartas na seleção antes da partida | O selo da tática (o "Tactical Preset" pelo que o jogo tem); os jogadores 3D de corpo inteiro ficaram fora (pedem o corpo novo; como o item 95 da pausa) |
| Reviews do FC 25 — TechRadar (https://www.techradar.com/gaming/ea-sports-fc-25-review) e Operation Sports (https://operationsports.com/ea-sports-fc-25-presentation-breakdown), só pelo resumo da busca | As intros do pré-jogo, tiradas no FC 24, voltaram no FC 25 | A tela vem ANTES do pré-jogo cinematográfico, não no lugar dele (o "Jogar" começa o pré-jogo escolhido) |
| FC 26 carreira e UT: o Team Management (Dexerto, https://www.dexerto.com/wikis/ea-fc-26-guides-walkthrough-tips/best-tactics-to-use-in-career-mode/), a escalação de TV em perspectiva (r/FifaCareers 1ujq5di) e as cartas no campo em perspectiva com o painel do time (r/fut 1q5gejy) | Carta ~9% da altura em 4 fileiras em ~60% da altura; o painel com o escudo, "Rating 85" e a química | O campinho em perspectiva com as fichas e o GERAL do time (`elenco.js notaTime`, pela mesma `notaExibida` das fichas); a química não (não existe no 3D) |
| Konami, "Mobile gameplay setting" do eFootball (Facebook, só pelo resumo) | O celular passou a escolher o estádio e ver os uniformes antes da partida | Só confirma o lugar da tela no celular; nada copiado |
| Fórum do Construct (https://www.construct.net/en/forum/construct-3/general-discussion-7/gamepad-input-not-unlock-audio-187396) e WebKit 217675 (https://bugs.webkit.org/show_bug.cgi?id=217675) | O botão do controle pode não contar como "ativação do usuário" para o áudio (no Chrome, `getGamepads()` com botão > 50% contaria; não confirmado em documento oficial) | O aviso discreto "Toque ou aperte uma tecla para ligar o som" quando o contexto não está `running` 0,3 s depois do Jogar pelo controle |

**Decisões** (as alternativas na especificação do item e na FILA "Depende do dono" 19):
- **O fundo é a abertura de hoje** (o aéreo de fora, o som abafado) ou o jogo parado, atrás de um véu: 0 código 3D novo, 0
  chamada a mais (40/96 mil no 844×390 Média, o teto do `teste-prejogo`), 30 qps. O estádio por dentro numa câmera nova (mais
  perto do Kick Off do FC 24) arriscava um tranco no "Jogar" (o lado de fora compilaria nesse instante).
- **A ficha**: a carta de campo (moldura chanfrada, busto VESTIDO na cor do uniforme, nota, posição e nome na TM Cond) com o
  filete CHEIO na cor da raridade — a barrinha verde do FC 24 não tem dado nosso (inventaria uma "forma").
- **O Personalizar recria o mundo do tick 0** (`criarPartida({times})`): pelo caminho do Editar time da pausa a troca viraria
  substituição pendente no 1º passo (conferido no `escalacao.js`).
- **O online pelo byte de estado do pacote** (bits da página): contínuo, sem recado perdido, e o `online.js` (entrada do fecho)
  intocado. Sem Personalizar no online (v1).
- **Da revisão (04/11; 7 achados de comportamento e 18 visuais — os confirmados corrigidos com teste)**: nada sai cortado pelo
  CSS (a info mede o separador como ele é desenhado e confere no DOM; a vista e o Simular armado têm rótulos curtos — "Sem
  bola", "Simular?" —; a competição do celular quebra em 2 linhas em vez do "…"); o ícone das abas decidido para a barra inteira
  (com 4 abas nas telas pequenas, nenhuma aba tem ícone: antes umas tinham e outras não); a pausa, a Ajuda e o editor ficam
  SOZINHOS sobre o 3D (a tela some atrás deles, só o véu); o Ⓐ do Jogar não pula mais as cenas do pré-jogo; nos Pênaltis do TM
  o [<] volta sem simular a disputa (`tm3d:sair`); os discos da Visão tática com papel e nome para o leitor de tela e as áreas
  desenhadas; no toque, sem anel de foco; a aba do foco com um indicador só; a camisa escura aparece no busto e na barra; o
  clássico sem repetir "Clássico"; a letra do resto ≥ 11/12 px também no VOCÊ (que subiu para cima do filete), na ordem dos
  cobradores, nas teclas e na competição. Ficaram (decisão do dono ou maiores; FILA itens 100–107): as fotos nas fichas (feitas
  no item 31: §10.1), o fundo desfocado e sem o 3D competindo (item 102 — feito: §7.5.1), o nome embaixo de cada disco (item 103), o selo
  grande da competição no PC (item 104), a moldura mais fina (gosto: "Depende do dono" 19) e o editor com a cara da tela (item 105).
- **Antes → depois** (base 30ce999f × o item 64; `teste-prepartida-tela`, `teste-carga`, os hashes; na base o teste novo passa 7
  de 18 medidas e reprova 11):

  | Medida | Base | Item 64 |
  |---|---|---|
  | A tela antes do jogo | não existe | partida, TM, Rumo ao Estrelato, Livre, Pênaltis e online; não nos treinos, nem com webdriver, prints e demo |
  | Toques até o jogo: partida com o pré-jogo / desligado / Pênaltis | 2 (toque para começar + Pular) / 0 / 0 (a disputa andava sozinha no 1º quadro) | 2 (Jogar + Pular) / 1 / 1 |
  | A simulação com a tela aberta (10 s de relógio) | — | tick 0, 0 passos, hash = Node; 30 desenhos 3D/s |
  | O som depois do gesto | o toque para começar | o Jogar: o contexto `running` em 0,03 s; o apito só depois |
  | Personalizar antes do jogo | o Editar time da pausa: a troca vira substituição pendente no 1º passo (1 de 5) | a escalação: 0 substituições, ninguém "saiu", hash = Node `criarPartida({times})`; o reserva conta no resultado do TM |
  | Sem rolar / nada encosta | — | 0 px e 0 encostos em 4 telas de celular e 6 de PC × as 3 vistas × os dois times, também sem as fontes; os Pênaltis, o TM pro com o clássico e nomes longos (4 abas, as duas vistas, o Simular armado) e o Rumo ao Estrelato também no regime mínimo (640×304, 568×280) e no PC sem nada cortado pelo CSS (antes da revisão: 34, 106 e 24 problemas; os cantos atravessavam a borda do campinho em 11–15 px) |
  | A letra (menor) | — | nome 10 px em 568×320, 11–12 nos outros celulares, 15 no PC 1280×720; info ≥ 11; abas ≥ 14; o resto ≥ 11 no celular e ≥ 12 no PC (antes da revisão: o VOCÊ e a ordem dos Pênaltis a 9 px, as teclas a 11,6 px no PC, a competição a 10 px no regime mínimo) |
  | Os alvos de toque | — | abas 177 × 40 (568×320) a 241 × 44 (844×390); o ≡ 34–40; os times 64 × 30 a 75 × 36 |
  | O desenho com a tela (844×390 Média) | — | 40 chamadas, 96 mil triângulos (o teto do pré-jogo) |
  | Contraste atrás do texto (mediana) | — | 10–29 de 255 (≤ 50), de dia e de noite |
  | Online: a saída conjunta do Pronto | — | 12–19 ms (esperando o quadro seguinte: 900 ms no Chromium sem GPU); com 20% dos pacotes perdidos, 12–19 ms |
  | Online: o aviso com o outro no pré-jogo e pacotes chegando | "A conexão parou. Se não voltar, vocês podem encerrar." | "{nome} ainda está no pré-jogo." (em 4,2 s com quadros de ~1 s) |
  | Download inicial (até +2,5 s) | 2673 KB, folga 747 KB | 2701 KB, folga 720 KB (o `main.js` +24 KB; o `hud.js`, a `prejogo-tela.js` e o `render/prejogo.js` +1 KB cada; depois da revisão) |
  | Com a tela, a mais (sob demanda) | — | +99 KB transferidos (+160 KB crus): os 2 módulos, o CSS, a Inter TM 600/800 e a TM Cond |
  | hash-igual / hash-partida / fecho | — | IGUAL / IGUAL (104 hashes) / 0 módulos do fecho mexidos |
  | O teste final na versão de antes da revisão (31620135) | — | 12 de 32 metas reprovavam (`--so telas,pad,tm`); depois das correções, 73 de 73 em todas as seções (573 s) |
- **Dúvidas em aberto**: em qual versão (24/25/26) o dono tirou o print; a pré-partida do FC 25 e a da carreira do FC 26 (não
  achadas); o que mede a barrinha verde embaixo de cada rosto no FC 24 (forma? condição?) e qual é a 4ª aba (provável "Sim
  Match"); a animação de saída da tela no FC; se o botão do controle libera o som no Safari de hoje; os comentários do post do
  Reddit e o texto inteiro das reviews do FC 25 (só o resumo da busca); nenhuma pré-partida de jogo de celular medida em 568×320
  exatos; nada medido em celular de verdade (só o Chromium sem GPU); o regime mínimo (a barra do navegador antes da tela cheia)
  medido só no Chromium.

### 7.5.1 O fundo escuro e macio (item 102, dono 13/12: "vai" / "faz o f"; `js/render/cena.js`, `js/main.js`, `js/prepartida-tela.js`, `css/prepartida.css`)
A revisão visual do item 64 (V7/V8) achou o fundo da tela antes do jogo nítido e poluído atrás do campinho: de dia a cidade com as
janelas, os carros e os torcedores em pontinhos; à noite o fundo do jogo com as placas de LED escritas ("GALERA GOLAÇO", "VERDEX")
legíveis entre a info e o campinho, o gramado aceso e os jogadores. A opção (a) do "Depende do dono" 19 (a categoria F aprovada
inteira em 13/12). Contrato "Tela antes do jogo (item 64)", parte "O fundo escuro e macio (item 102)", no `CONTRATOS.md`.

| Fonte | O que diz / o que se mediu | O que foi aproveitado |
|---|---|---|
| FC 24, a "Central" da carreira e o Kick Off (as capturas da §7.5) | O fundo das telas é o estádio 3D vazio e ESCURECIDO; nada de texto nem de detalhe atrás dos cartões | O fundo continua 3D (a abertura calada ou o jogo parado), só que escuro e macio; o estádio por dentro numa câmera nova (a (b)) fica como alternativa |
| MDN, "WebGL best practices" (https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices): "Consider rendering to a smaller back buffer" e, no `ResizeObserver`, "changing the size of a canvas clears it" | O jeito mais barato de trocar qualidade por velocidade é o buffer menor ampliado pelo navegador (`canvas.width`/`height` menores, o tamanho CSS igual); redimensionar o canvas o deixa LIMPO — o redimensionar vem antes do desenho do mesmo quadro | O 3D atrás da tela num buffer de pixel ratio 0,5 (o navegador amplia com o filtro dele: o "desfoque" de graça, sem passada nem render target — o MSAA do celular não aceita render target depois da principal, item 45); a troca SEMPRE antes do desenho do mesmo quadro (`escalaFundo` antes dos 30 qps, `ppDesenho` zerado): o E28b conta os quadros que terminam com o buffer limpo |
| MDN, `image-rendering` (https://developer.mozilla.org/en-US/docs/Web/CSS/image-rendering) | `auto`: o algoritmo é do navegador (bilinear no Gecko); `smooth` cita a interpolação bilinear | O padrão do canvas fica (`auto`: suave no Chromium e no WebKit); 2 px CSS por px do buffer = um borrão de ~2 px, as janelas e as letras das placas somem, as formas ficam |
| PlayCanvas, "Runtime Device Pixel Ratio" (https://developer.playcanvas.com/user-manual/optimization/runtime-devicepixelratio/) e o fórum do three.js, "Low fps on iOS mobile with pixel ratio set as window.devicePixelRatio" (https://discourse.threejs.org/t/low-fps-on-ios-mobile-with-pixel-ration-set-as-window-devicepixelratio/4963) | O pixel ratio cheio "comes at a performance cost as now there are more pixels to fill" (o limite de preenchimento do celular); no iPhone/iPad, o pixel ratio do aparelho segurava a cena vazia em ~40 qps (60 sem ele) | O custo da tela vem quase todo do preenchimento: com o teto 0,5 o buffer do celular Média (dpr 2, o pixel ratio 1,5) cai a 11% dos px e o do PC Alta (dpr 1) a 25%; medido no Chromium sem GPU (abaixo). Nada medido num iPhone: fica com o dono (`?perf=1`) |
| Apple Developer Forums, "Resizing on-screen WebGL canvas in iOS Safari causes memory leak" (https://developer.apple.com/forums/thread/668999; WebKit 219780 → 217212) | Redimensionar o canvas WebGL a cada quadro vazava memória no Safari do iOS até o processo morrer (o autor diz que o iOS 14.3 resolveu); menos redimensionamentos sumiam com o problema | O buffer só muda nas TROCAS (abrir/fechar a tela, a pausa ou o editor por cima, o Jogar): 2 a 6 vezes por partida, nunca por quadro; a chave do tamanho (`cena.js chaveTam`) segura os repetidos |
| Vinheta: Adobe, "What is vignette in photography" (https://www.adobe.com/uk/creativecloud/photography/discover/what-is-vignette-in-photography.html) e Wikipedia, "Vignetting" (https://en.wikipedia.org/wiki/Vignetting) | As bordas escurecidas levam o olho para o meio do quadro; o efeito é posto de propósito "to draw attention to the center of the frame", sutil o bastante para não parecer artificial | A vinheta do véu ABRAÇA o campinho (a elipse no meio do bloco dele, com a meia base e a meia altura de cada tela): clara dentro, 0,5 na borda do campinho, 0,9 longe — o olho fica no campinho em qualquer proporção (no PC o campinho é estreito: uma elipse fixa deixava os lados dele claros) |

**Decisões** (as alternativas no "Depende do dono" 77):
- **O teto 0,5** (o limite de baixo da faixa 0,5–0,75 da linha 102): com 0,75 o fundo fica com 27% mais detalhe (1,33 × 1,05) e
  as letras das placas de LED ainda se adivinham à noite. Mais baixo (0,33: `?fundoPr=0.33`) borra um pouco mais (0,87) e custa
  menos (57 ms × 74), com os degraus da ampliação bilinear de 3× nas bordas claras (o teto do estádio) — fica com o dono.
- **Só com a tela À VISTA**: com a pausa, a Ajuda, o editor (o Personalizar) ou um submenu do Livre por cima, o pixel ratio da
  qualidade volta (como a pausa no jogo, o 3D nítido atrás dela) e a vinheta sai (o véu de antes); de volta à tela, o baixo. O fundo
  2D da tela cedo também conta (o 3D nasce no buffer menor atrás dele: nenhuma troca quando ele aparece).
- **A troca do Jogar** é no 1º quadro do pré-jogo (o buffer refeito antes do desenho dele): um custo de uma vez — no Chromium sem
  GPU o 1º quadro desenhado depois do toque sai em 38–46 ms (a base 22–34 ms; a meta do E8 é ≤ 350 ms); esperando a rasterização
  (`readPixels` a cada quadro), 319–453 ms contra 223–435 na base (os quadros seguintes, 220–680 ms nos dois: a máquina dividida).
  Num celular de verdade a realocação de ~0,7 MP com MSAA custa poucos ms; conferir com o `?perf=1` (fica com o dono).
- **Fora**: a (b), o estádio por dentro, vazio e escuro, numa câmera nova (mais perto do Kick Off do FC 24; o lado de fora montado
  no ocioso e o risco de tranco no Jogar), e a (c), um fundo 2D (o degradê do TM e o escudo do mandante). Um desfoque de verdade (uma
  passada de blur ou o `filter: blur()` no canvas) não entrou: a passada pede render target (o MSAA do celular) e o filtro do
  compositor custa a cada quadro no celular.
- **Antes → depois** (base 3bf5e668 × o item 102; Chromium sem GPU, a máquina dividida com outros dois processos de medida; os
  lados do campinho = entre a info e as abas, fora do trapézio; o "detalhe" = a variação total média da luminância por px CSS; nada
  num celular de verdade):

  | Medida | Base | Item 102 |
  |---|---|---|
  | O pixel ratio do 3D com a tela à vista | celular 844×390 Média dpr 2: 1,5 (1266×585, 0,74 MP); PC 1280×720 Alta dpr 1: 1 (0,92 MP) | 0,5: 422×195 (11% dos px); 640×360 (25%) |
  | Os lados do campinho, mediana /255 · detalhe: celular, a abertura de dia | 27,3–33,9 · 2,85–2,93 | 13,4–14,2 · 0,69–0,80 |
  | celular, o jogo parado à noite | 44,1 · 0,89 | 20,1 · 0,40 |
  | PC, a abertura de dia | 59,6 · 2,67 | 16,3 · 0,94 |
  | PC, o jogo parado à noite (E28d) | 46,9 · 1,27 | 14,7 · 0,80 |
  | O fundo inteiro só com o véu, mediana · detalhe: celular dia / noite; PC dia / noite | 29,9 · 2,55 / 33,1 · 1,21; 30,9 · 3,03 / 34,3 · 1,40 | 17,2 · 1,05 / 19,2 · 0,49; 12,0 · 0,99 / 12,7 · 0,71 |
  | E17, o contraste atrás da info e da barra (mediana /255): celular, a abertura de dia; o jogo à noite | 26 · 29; 10–29 (o item 64) | 13 · 13; 8 · 10 |
  | E15: chamadas · triângulos (844×390 Média) | 40 · 97 mil | 40 · 97 mil (iguais) |
  | O custo de UM desenho do fundo (a CPU e a rasterização: `readPixels` depois de cada um; a mediana de 24) | celular Média 220 ms; PC Alta 327 ms | 74 ms (−66%); 140 ms (−57%) |
  | Desenhos 3D por segundo com a tela (o teto é 30; no Chromium sem GPU o limite é a rasterização) | E15 4,1; 13–14 (celular) e 9–10 (PC) em 3 s | E15 9,2; 31–36 e 20–21 |
  | E28c (o E8 do item 101): o Jogar → o 1º quadro desenhado do pré-jogo, sem esperar a GPU | 22–34 ms (4 rodadas) | 38–46 ms (4 rodadas) |
  | O 1º quadro do pré-jogo esperando a rasterização (`readPixels` a cada quadro): de dia; à noite | 223–290 ms; 374–435 ms | 319–351 ms; 409–453 ms (os seguintes 220–680 ms nos dois) |
  | Quadros que terminam com o buffer limpo nas trocas (E28b) | — (o buffer não muda) | 0 (a mutação que redimensiona DEPOIS do desenho: 4) |
  | E26a, a tela cedo (3 rodadas alternadas): a tela · a cena 3D · o pronto | 0,63–0,67 · 0,67–0,71 · 2,43–2,84 s | 0,42–0,67 · 0,44–0,71 · 2,13–2,78 s (o ruído da máquina) |
  | E16, o que a tela baixa a mais até +2,5 s | +133,2 KB | +133,7 KB |
  | A folga do download inicial (`teste-carga`) | 150,3 KB | 147,8 KB (o `main.js` +1,7 KB, o `render/cena.js` +0,8 KB) |
  | `hash-igual` · `hash-partida` · `fecho-hash --diff` | — | IGUAL · IGUAL (104 hashes) · 0 |
  | O teto 0,75 / 0,5 / 0,33 (`?fundoPr`): o detalhe do fundo inteiro de dia no celular; o desenho | 2,55 (sem teto); 220 ms | 1,33 / 1,05 / 0,87; 101 / 74 / 57 ms |

### 7.5.2 O Personalizar no online (item 107, dono 20/12: "faz cara, vai fazendo"; `js/online-pagina.js`, `js/main.js`, `js/prepartida-tela.js`, `css/prepartida.css`)
Na v1 da tela antes do jogo (item 64) o online não tinha o Personalizar: a escalação vinha do pedido do TM e a edição no passo ≥ D
viraria substituição. O plano da FILA (linha 107): a edição do MEU time pelo canal confiável junto do Pronto, os dois recriam o mundo
do tick 0 com as duas escalações e conferem o hash dele antes do 1º passo. Contrato "Online 1×1", parte "O Personalizar no online".

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| Terrano e Bettner, "1500 Archers on a 28.8: Network Programming in Age of Empires and Beyond" (GDC 2001; https://www.gamedeveloper.com/programming/1500-archers-on-a-28-8-network-programming-in-age-of-empires-and-beyond) | No lockstep só os comandos viajam; "any simulation that ran differently was tagged as 'out of sync' and the game stopped"; o defeito mais teimoso foi um cervo "slightly out of alignment when the random map was created" — a diferença no ESTADO INICIAL só aparecia minutos depois | O mundo do tick 0 é conferido ANTES do 1º passo (o hash dele nos dois, `hash0`): uma escalação diferente para antes de qualquer passo, não no meio do jogo; o mundo continua nascendo da MESMA conta (`criarPartida({times})`), nunca de um retrato copiado |
| GameDev Superpowers, "Deterministic simulation" (https://gamedevsuperpowers.com/lessons/simulation-determinism/), com Fiedler, "Floating Point Determinism" (https://gafferongames.com/post/floating_point_determinism/) | "Identical initial state and tick inputs produce identical future state"; o hash do estado em ordem estável aponta o 1º passo em que dois discordam; quatro bytes por conferência bastam | O `hashMundo` de sempre (as vagas na ordem da formação, a tática pelas 4 chaves) no tick 0, mandado uma vez (4 bytes no JSON do controle); a escalação vai NORMAL (a mesma ordem e as mesmas chaves nos dois lados) |
| Factorio, Friday Facts #340, "Deep Desyncs" (https://factorio.com/blog/post/fff-340) | Um valor guardado em cache e não salvo quebrou o determinismo: o jogo carregado não batia com os outros | A volta depois de recarregar (item 44) refaz o mundo do pedido: as escalações do acordo vão no LOG da volta (sem elas, quem recarrega nasce com as do pedido e se separa no passo 0) |
| O FC 24/25, a escalação antes da partida online | Não achei fonte que diga se o adversário vê a escalação mudada antes do apito nem se o "pronto" volta atrás (as buscas só trouxeram vídeos de como jogar online) | Nada copiado: a escolha (o outro vê a minha mudança na hora, o Pronto é final) segue a v1 da tela (o Pronto final do item 64) e fica com o dono |

**Decisões** (as alternativas no "Depende do dono" 80):
- **Só na sala do Online 3D**: no par do Modo Leilão a escalação é a que o técnico salvou na sala (a mesma do "Simular partida" e do
  2D; a sala tem a tela de escalação dela) — o Personalizar ali faria o 3D jogar com um time e a sala mostrar outro.
- **O outro vê a minha mudança na hora** (a escalação provisória a cada PRONTO do editor): a Visão tática e as fichas do time dele
  na tela, e um aviso de 2,5 s; a final vai no "Pronto".
- **O Pronto é final**: mudar depois dele não vale (o Personalizar desligado). Tirar o Pronto pediria a fase do pacote descendo (hoje
  só sobe: um pacote velho não desfaz nada) e uma confirmação a mais (o outro pode já ter saído quando o meu "não estou mais pronto"
  chega).
- **A conferência antes do 1º PASSO, não antes da saída**: a saída conjunta espera só as duas escalações finais (a do outro sai antes
  do pacote com o Pronto dele) e o 1º passo espera o hash do tick 0 do outro. Esperar o hash na tela (a 1ª versão) custava um ida e
  volta pelo quadro lento do 3D atrás da tela: a saída conjunta 72 → 229 ms (O2) e 36 → 372 ms (O7, 20% de perda), na base × a 1ª
  versão, no Chromium sem GPU. A diferença das escalações aparece no pré-jogo (por cima dele) ou no 1º quadro do jogo, nenhum passo
  rodado.
- **A página de antes do outro** (o cache do navegador logo depois de um deploy): 5 s sem mensagem do acordo depois de ele estar
  pronto = sem acordo; nada trava, e a escalação mudada vira a dessincronia do passo 0 (o O9f: a saída 5,07–5,18 s depois).

**Medido** (Chromium sem GPU, duas abas pelo BroadcastChannel, `teste-prepartida-tela --so personalizar`; na base b3d79faf o O9a–O9f
reprovam: o online não tinha o Personalizar e a escalação não ia ao outro): o hash do tick 0 com as duas escalações igual nos dois e
ao do Node (5c794723, o do pedido 208d5a5e); a saída conjunta 32–44 ms (O9c; sem o Personalizar, O2 67 e O7 32 ms, a base 72 e
36); 0 de 21–22 hashes diferentes até o passo 1200; a escalação de B alterada no caminho (só a tática) acusada nos DOIS antes do 1º
passo, 0 passos; a página de antes: a saída de A 5,07–5,18 s depois do Pronto de B e a dessincronia no passo 0. `teste-online` O20b:
os dois aparelhos (humano 0 e 1) com as duas escalações, 0 de 20 até o passo 1200.

### 7.6 A letra esportiva, o campinho maior e o cartão do autor no canto de baixo (itens 125 e 126, dono 05/11; `css/estilo.css`, `css/tm.css`, `css/pausa.css`, `css/editor.css`, `css/cenas.css`, `css/prepartida.css`, `css/prejogo.css`, `index.html`, `js/main.js`, `js/hud.js`, `js/tm-cara.js`, `js/pausa-tela.js`, `js/editor-time.js`, `js/prepartida-tela.js`, `js/disputa-tela.js`, `assets/tm/fontes/`)
Pedidos (05/11, com o print da pausa no PC 1917×1010 com `?tm`): "fontes tem que ser mais legais, o campinho um pouco maior,
tem que ser mais legal, e não é só aí" (item 125) e "a foto com o nome tem que ser mais embaixo e menor, tem que ser no canto
inferior" (item 126). Contratos "Sistema tipográfico (item 125)", "Pausa (item 58)" (os blocos do item 125) e "Comemoração do
gol" (o cartão do autor, item 126) no `CONTRATOS.md`. Pesquisa de 06/11: capturas de referência medidas (Pillow, ±1 px nos JPEGs
de 720p; as imagens ficaram fora do repositório), 25 famílias OFL baixadas da API css2 do Google Fonts e medidas com fontTools
(bytes, x-height, altura da maiúscula, largura média, `tnum`, acentos) e desenhadas em 11–14 px; depois um PROTÓTIPO na página de
verdade (a cópia da base 29d67bad com 4 variantes por parâmetro) medido em 6 telas antes do código.

| Fonte | O que diz / o que se mediu | O que foi aproveitado |
|---|---|---|
| F37, a família do EA SPORTS FC (https://f37.com/custom-fonts/eafc) | Encomendada pela Uncommon: uma sem serifa de LARGURA NORMAL em 6 pesos (reta, inclinada para trás e itálica) + uma monoespaçada; espaços afinados "for in gameplay"; cortes triangulares; a serifa "Marta" para títulos e momentos especiais. Nenhuma largura condensada | A "cara esportiva" do FC vem do PESO, da escala e do movimento, não de uma condensada em tudo: a lista da pausa fica em caixa NORMAL (como o FC 24), e a condensada vai nos títulos, nomes, números e siglas |
| Fonts In Use (https://fontsinuse.com/uses/63122/ea-sports-fc24) e Typeroom (https://typeroom.eu/uncommon-ea-sports-fc-logo-branding-bespoke-type) | A família se chama Cruyff Sans, exclusiva da EA, usada "in brand communications, marketing and UI"; hastes nos 60° do giro de Cruyff | Não dá para usar (exclusiva); confirma que a UI do FC é uma grotesca: a Inter (a do TM) fica no texto corrido |
| Design Week, Creative Boom e It's Nice That (lançamento da marca, 04/2023: https://www.designweek.co.uk/issues/10-april-14-april-2023/ea-sports-fc-identity-uncommon/ ; https://creativeboom.com/news/uncommon-creates-triangle-based-identity-for-ea-sports-fc ; https://www.itsnicethat.com/news/uncommon-creative-studio-ea-sports-fc-graphic-design-130423) | Confirmam a Uncommon, a F37, as duas famílias e o triângulo como motivo | Só contexto (o triângulo do TM já está na carta) |
| BUCK, o sistema de movimento do FC 24 (https://buck.co/work/ea-sports-fc-24) | "Trajectory, Formation, Momentum, Match Cuts"; 1.028 composições, com "transitions, lower thirds, end slates, animated typography" | O movimento é parte da identidade: o foco da pausa que cresce e anda 6 px, a cascata curta ao abrir e o cartão do autor que "corre" da borda direita como um lower third |
| A pausa do FC 24 medida (r/FifaCareers 196r3j5, captura 1280×720 — https://www.reddit.com/r/FifaCareers/comments/196r3j5/ ; Charlie Intel, https://www.charlieintel.com/ea-sports-fc/ea-fc-24-new-matchday-features-264853/ ; YouTube Shorts nondP8ptfq8) | Item ~2,7% da altura (≈ 19–20 px a 720p), foco ~3,3% e em negrito (~1,22×), linhas de 6,7%, margem de 5,2% da largura | **Correção da pesquisa**: no PC a nossa lista JÁ tinha a escala do FC (26,8/36,4 px em 1010, a `--item-f` do item 58); só o celular estava em 15/17 px fixos. O que deixava a pausa "sem graça" no PC era a FAMÍLIA (a Inter, neutra) → a TM Cond nos itens; no celular 18/20 px |
| O menu do FC 25 (r/EASportsFC 1jlse8h, 2000×1000 — https://www.reddit.com/r/EASportsFC/comments/1jlse8h/) | A mesma hierarquia; o foco ~1,36×; o botão principal é uma pílula VERDE com brilho | O foco 1,25–1,3× (31/39 px em 1010; 18/20 no celular) e o brilho verde na barra do foco |
| O "Team Management" do FC (r/FifaCareers 1xdn5jn, NOVO × ANTIGO — https://www.reddit.com/r/FifaCareers/comments/1xdn5jn/ ; 1hmn286 — https://www.reddit.com/r/FifaCareers/comments/1hmn286/) e a tela de formação do FC 24 (GamesRadar — https://www.gamesradar.com/fc-24-formations/) | NOME EM CAIXA ALTA, negrito e estreito, numa faixa escura embaixo da foto; o jogador SELECIONADO com a pílula BRANCA; o campo com faixas de corte; a formação GRANDE no canto ("4-4-2" com "FLAT" pequeno embaixo) | As fichas da pausa: o nome em caixa alta na TM Cond 800 numa plaquinha escura e "você" com a plaquinha BRANCA; o campo com 11 faixas de corte sutis; a formação grande e a mentalidade em caixa alta DENTRO do campo |
| eFootball, "Game Plan" (r/eFootball 1dxjwrj — https://www.reddit.com/r/eFootball/comments/1dxjwrj/) e Football Manager 24 (The Athletic — https://www.nytimes.com/athletic/5002823/2023/11/08/football-manager-2024-best-tactics-formation-fm24/) | eFootball: "4-2-3-1" embaixo à ESQUERDA do campo e o estilo ao lado, em negrito estreito; FM: camisa com o número e a pílula do nome | A formação + a mentalidade no canto de baixo à esquerda do MEU meio campo (livre em toda formação: a fila do goleiro só tem o goleiro); o disco na cor da camisa com o número |
| Fórum da EA, "Goal scorer card not fully on screen" (FC 24 UT, 23/09/2023 — https://forums.ea.com/discussions/fc-24-ultimate-team-en/goal-scorer-card-not-fully-on-screen/11489495) | "Only the very top of the scorers card visible at bottom of the screen. Used to be bang in the middle of the screen" | Reforça o pedido do dono: no FC o cartão do autor mora na metade de BAIXO. NÃO confirmado por imagem (posição, tamanho e duração oficiais) |
| A linha do tempo dos gols do FC recente (r/FifaCareers 1xlhbt6 — https://www.reddit.com/r/FifaCareers/comments/1xlhbt6/) | Cartões de evento arredondados: foto recortada, pílula "Goal", nome, minuto, placar em ladrilhos | A estrutura que já tínhamos ([foto \| pílula escudo, sigla e número / NOME], sem minuto) cabe MENOR sem perder nada |
| ITU-R BT.1848-1 (https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.1848-1-201510-I!!PDF-E.pdf) e EBU R 95 (https://tech.ebu.ch/publications/r095) | Margem de ação 3,5% e de grafismo seguro 5% em cada lado (16:9) | O cartão na margem do HUD (`--m` + a área segura do aparelho), a mesma do placar: a tela do aparelho não corta a imagem como a TV, então os 5% não se aplicam ao pé da letra (registrado como dúvida) |
| Premier League 2023/24, foto da TV (r/PremierLeague 15p64cq — https://www.reddit.com/r/PremierLeague/comments/15p64cq/) | Placar em cima à esquerda; o lower third numa pílula embaixo à ESQUERDA, ~5% da altura, ~1/3 da largura | O cartão pequeno e baixo (9–10% da altura no PC com a foto; sem foto, a altura do placar). O canto de baixo à ESQUERDA foi MEDIDO e descartado: no celular cobre o autor em 73–78% dos quadros (o `ajustarCelular` põe o autor no terço esquerdo), no PC 2–3% dos outros |
| Pacote da Premier League 2016–23 (recriação de fã — https://www.youtube.com/watch?v=GKH40DrbM-8; não é oficial) | O autor numa aba pequena com o nome e a faixa da cor; a substituição "20 Jota ▶ / 11 Salah ◀" | A versão sem foto: uma linha só, da altura do placar |
| Monotype, Premier Sans (https://enterprise.monotype.com/resources/case-studies/premier-league), footyheadlines (https://www.footyheadlines.com/2023/08/premier-league-broadcast-design-launched.html), Stash/DixonBaxi (https://www.stashmedia.tv/dixonbaxi-takes-premier-league/) e Design Museum (https://designmuseum.org/exhibitions/beazley-designs-of-the-year/digital/premier-league-on-air-branding) | "One core brand typeface in two key weights"; o placar com as cores dos uniformes; o lower third sem medidas publicadas | DOIS pesos de uma família só (a TM Cond 600 e 800) e a cor de cada time no grafismo: a borda de cima do cartão do time na pausa e a barrinha da posse dividida nas cores dos dois |
| Guias de lower third: keepthescore (https://keepthescore.com/blog/posts/lower-thirds/) e School of Motion (https://schoolofmotion.com/blog/sports-lower-thirds) | 3–7 s na tela, ~2 s para ser lido, entrada e saída curtas; caber nomes, números e acentos de tamanhos diferentes | O tempo do cartão (3,5 s; 2,6 na curta) não mudou; a entrada 280 ms e a saída 200 ms; o nome de 19 letras e os acentos conferidos nos testes |
| Material Design 3, tokens de movimento (https://m3.material.io/styles/motion/easing-and-duration/tokens-specs; os valores pela listagem https://docs.rs/crate/hydrolysis-m3/latest/source/src/theme/motion/tokens.rs, porque a página oficial não renderizou) | `short3` 150 ms e `short4` 200 ms para estado; `medium` 250–400 ms para entrar e sair; "emphasized decelerate" `cubic-bezier(0.05, 0.7, 0.1, 1)` | O foco da pausa em 160 ms, a cascata ≤ 200 ms, a entrada do cartão em 280 ms, todos com essa curva; com "reduzir movimento", só a troca de estado (o cartão só na opacidade) |
| Google Fonts (API css2) + `METADATA.pb` do repositório google/fonts + fontTools, 25 famílias OFL | Bytes por peso, x-height, maiúscula, largura média, `tnum`, acentos e º/ª (tabela completa na especificação do item); desenho em 11–14 px pelo FreeType | **Barlow Condensed**: já no jogo (o 800 da carta do TM e da `letra-cond.js`), com `tnum` (o relógio MM:SS não treme), º/ª e os acentos, 22 KB por peso no latin. Descartadas: Saira (Semi) Condensed, Oswald, Teko, Big Shoulders, Anton, Antonio, Kanit, Chakra Petch (sem `tnum`), Rajdhani (sem º nem ª: quebra "1º T"), Bebas (1 peso, só maiúsculas), Fjalla (45 KB), Sofia Sans Condensed (x-height 0,487, fraca em 11–12 px), Archivo Narrow e Roboto Condensed (corretas, sem personalidade); a Barlow Semi Condensed foi testada no protótipo (variante c) e ficou perto demais da Inter. Em 11–12 px a Inter é a mais legível (x-height 0,546): condensada só a partir de ~14 px ou em caixa alta |
| Barlow (https://github.com/jpt/barlow) | "Slightly rounded, low-contrast grotesk … car plates, highway signs, busses, and trains"; 9 pesos e itálico verdadeiro | A cara de placa e de estádio; a mesma família da carta do Ultimate do TM: o 3D e o TM falam a mesma letra nos números e nomes |
| MDN, `unicode-range` (https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/unicode-range) e web.dev, "Best practices for fonts" (https://web.dev/articles/font-best-practices) | O arquivo só baixa se a página usar um caractere do intervalo; `swap` para marca e elementos de destaque; o `preload` ignora o `unicode-range`; `size-adjust` na reserva reduz o pulo; só WOFF2 | latin e latin-ext separados (o ext só com č/ł/ğ); `swap` em tudo; com `?tm` o `preload` só do 800 latin (o do placar no 1º quadro); as reservas com `size-adjust` (do item 29) passaram a valer também para o 600 |
| WCAG 2.2, 1.4.3 (https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) e Apple HIG / Xbox Accessibility Guideline 101 (§7.4) | 4,5:1 no texto, 3:1 no grande (≥ 18,5 px em negrito); texto mínimo de 11 pt | P8 (texto 11,2:1, a barra do foco 7,1:1); o número do disco preto ou branco pelo contraste; nenhuma letra < 11 px (≥ 10 só nas fichas da pausa em 568×320): o Editar time tinha 10 px em 4 lugares e nomes encolhendo até 8,5 |

**O canto do cartão do autor** (o protótipo, o gol roteirizado na página de verdade com `?tm` pro, 6 gols × 5 telas, quadro a
quadro depois do 1º corte, 1.911 quadros por tela; a caixa do autor e dos outros pela pose desenhada; candidato de 330×92 no PC e
230×60 no celular): embaixo à DIREITA 0% de autor e 0% de outros no PC (1280×720 e 1920×1010); embaixo à esquerda 0% / 3,3% e 0% /
2,0% no PC, mas 73,2% / 28,5% (844), 73,3% / 27,8% (667) e 77,8% / 27,7% (568) no celular; embaixo no meio 7–49%; em cima à
direita (o de antes) 0% / 0%; no celular, ACIMA do "Pular" 0% / 0% (y 229–289 em 844×390) e à esquerda dele 34–50% em 667 e 568.
O autor vai no máximo a 59,5% da largura no PC e a 44% no celular. Depois da revisão (R3: o "Pular" fixo no canto do replay e o
cartão acima dele), o `teste-comemoracao-tela` H15 dá 0 quadros sobre os outros nos gols roteirizados (a base cobria os outros em
56–79 quadros em 2 de 6 gols no celular) e 20/222 no gol natural (um colega colado na lente no abraço, 0,33 s).

**Decisões** (medidas no protótipo e no PR com o `teste-pausa-tela`, o `teste-comemoracao-tela`, o `teste-editor-tela`, o
`teste-hud-minimo` e o `teste-carga`; as alternativas no "Depende do dono" 25):
- **O par TM Cond (Barlow Condensed) + Inter TM**, dois pesos da TM Cond (600 + 800): +22.308 B de arquivo novo (o 600 latin; o
  latin-ext de 14.516 B só com č/ł/ğ). Sem `?tm` o download inicial não cresce (a pré-carga ociosa traz a fonte; folga até os 4
  MB 647,4 → 636,6 KB pelo CSS/JS); a exceção é o modo Pênaltis (~44 KB no começo: o painel aparece no 1º quadro).
- **Os itens da pausa em caixa NORMAL** (a 600; o foco na 800), como o FC 24; nomes, siglas, rótulos curtos e títulos em CAIXA
  ALTA. A TM Cond em caixa normal SEM espaçamento extra (com 0,01–0,04 em os botões pequenos saíam "Per sonalizar", "Simul ar").
- **O campinho da pausa**: o cartão a 36vw no PC (até 400 px no celular, ajustado ao campo), o campo 1,54–1,58× no PC, 1,32× em
  844×390 e 1,18× em 667×375; o jogo à vista (P3) em 1280×720 44,6 → 42,9% (meta ≥ 40): a faixa da lista ficou mais estreita
  com a letra condensada e pagou o cartão maior. Corrigiu o campo que vazava 9 px do cartão em 568×320.
- **O cartão do autor embaixo à DIREITA** no PC e no celular, ~4× menor no PC (a altura 20,6 → 9,0% da janela) e ~2× no celular
  (27,2 → 14,6–15,6%); com toque logo ACIMA do "Pular", que fica no canto de sempre (o mesmo lugar do replay).
- **O placar com `?tm` na TM Cond** (letras maiores, a barra igual ou mais estreita) e o **Editar time maior no PC** (até
  1400×860, as cartas junto até 1,3×).
- **Correções da revisão** (06/11): o item desabilitado da pausa voltou a aparecer apagado (a cascata com `both`); o cartão do time
  não pula mais na volta de um submenu (o ResizeObserver); os acentos das maiúsculas inteiros no Editar time; a seta do "ATAQUE" em
  SVG (a TM Cond não tem →); as abas da tela antes do jogo medidas na letra do desenho; a mentalidade e os botões da faixa no papel
  certo; a fonte da disputa pedida na importação; a sombra do cartão do autor (o `clip-path` final).
- **Dúvidas em aberto**: a fonte oficial da pausa e do Team Management do FC (identificada pela aparência; pode ser a própria
  Cruyff Sans em negrito, sem condensar); a posição, o tamanho e a duração oficiais do cartão do autor no FC (só o relato do
  fórum); o lower third oficial do autor do gol na Premier League, na Champions, na Copa e na Globo (não achado); os 3–7 s vêm de
  guias genéricos; as medidas das capturas com ±1 px ou ~10% (fotos de TV); os tokens do Material 3 por listagens secundárias; a
  legibilidade conferida no Chromium daqui (sem GPU, sem posição subpixel do texto), não num celular de verdade — o espaçamento da
  TM Cond pequena em caixa normal ("Per sonalizar") pode ser do rasterizador; a margem de 5% da TV × a margem do HUD.

### 7.7 O sinal da conexão no HUD do online (item 42, 02/12; `js/online-pagina.js`, `js/main.js`)
- **EA SPORTS FC, "Connection monitoring"** (help.ea.com/en/articles/ea-sports-fc/connection-monitoring/): os ícones de ping alto,
  perda de pacote e *jitter* ("uma mudança súbita e grande do ping numa janela curta") aparecem na partida quando um limiar é
  passado; laranja = "alguma perda na qualidade", vermelho = "perda maior"; a opção "Ping only" mostra o RTT em ms atualizado a cada
  segundo. **Aproveitado**: duas réguas — a latência de sempre (a MEDIANA) e os picos da janela curta (o P95, o "jitter") —, as cores
  de alerta (âmbar e vermelho) e a atualização curta (aqui 2 vezes por segundo, como o plano pedia). **Não aproveitado**: o número em
  ms na tela (texto: a "tela limpa" do dono) e os ícones que só aparecem no problema (as barras ficam sempre, como o plano do item
  42; a alternativa está no "Depende do dono" 52).
- **Brawl Stars** (relatos: pingpackettest.com/game/brawl-stars, lagx.app/blog/brawl-stars-fix-lag/): o ícone de Wi-Fi do jogo
  muda de verde para vermelho pela rota até o servidor, não pelo sinal do rádio ("full Wi-Fi bars can still mean a poor match").
  **Aproveitado**: as barras medem o RTT do canal do jogo (o eco dos pacotes do lockstep), nunca a rede do aparelho.
- **O próprio Total Match**: a linha "Conexão boa / razoável / lenta (N ms)" do lobby do Online 3D, com 3 barras de 5/9/13 px
  (`online3d.js faixa`: ≤ 80 / ≤ 160 ms) — as mesmas faixas na mediana, a mesma forma, para a pessoa ler igual antes e durante o jogo;
  e o atraso D do lockstep (`online.js atrasoPorRtt`) para o p95: até 160 ms o D fica em ≤ 6 passos, até 300 o teto D 10 ainda
  esconde a rede, acima disso o jogo para esperando.
- **Status bar dos celulares** (as barras de sinal): 3 barras crescendo da esquerda para a direita, as que faltam apagadas — a
  leitura que todo mundo já tem; o "piscando" do instável a 1 Hz (WCAG 2.3.1: bem abaixo de 3 por segundo), parado com "reduzir
  movimento".
- **Medido** (`teste-online` O18 e `teste-online-tela` P12): nas redes de mentira do O2, 15±10 ms → 3 barras em 100% das leituras,
  40±20 → 2, 80±40 → 1, o degrau 20 → 120 → 20 ms → 3 → 1 → 3 sem nenhum "instável", a ausência de 20 s → "instável" em 1,0 s; no
  Chromium daqui com duas abas o RTT do BroadcastChannel fica em ~300–700 ms (o desenho por software segura as mensagens no fio da
  página): 1 barra, e a rede de mentira dele (`?atrasoRede`) move a mediana como devia.

### 7.8 A marca do TM em WebP e o download com `?tm` (item 136 e T1/T2 do "Depende do dono" 44, 20/12; `assets/tm/`, `css/tm.css`, `js/render/identidade-pagina.js`, `js/tm-cara.js`, `tools/marca-tm-webp.py`)
- **O que pesava**: o `logo.png` (480 × 341, 114 KB) e o `simbolo.png` (200 × 109, 21 KB) vieram de uma fonte com perda — o branco e
  o verde têm um ruído de ±1–2 em cada canal (6.025 cores no logo, quase todas o mesmo branco 254,254,254 e o mesmo verde 0,186,43).
  O PNG guarda esse ruído; tirado só nos pixels OPACOS (a até 2/255 das duas cores da marca), o WebP sem perda cai a 32 KB e 7 KB.
  Testado e não entrou: o WebP sem perda sem limpar (55 KB e 11 KB), o WebP com perda (24 KB e 6 KB, mas ±39/255 nas bordas
  verde/branco pela crominância 4:2:0), a paleta de 256 cores (8 KB e 2 KB, mas o alfa das bordas ±30) e limpar também as bordas
  suavizadas (4 bytes a menos: desenhada pré-multiplicada e lida de volta — o atlas do Estádio TM, o mipmap da GPU —, uma diferença
  de ±2 num pixel de alfa baixo vira ±255/alfa: no aéreo do teto, ±19 em 22 pixels). SVG não houve: o repositório não tem a fonte
  vetorial (o `legacy-total-match/assets/logo.png` é PNG 841 × 841).
- **A reserva** (MDN `image-set()`; caniuse "CSS image-set"; Mochify, "CSS background image WebP fallback"): o `type()` do
  `image-set()` vale no Chrome/Edge 113, no Firefox 89 e no Safari 17; o Safari 14–16.x e o Firefox 88 entendem o `image-set()` sem o
  `type()` e o Chrome 89–112 só o `-webkit-image-set()`. **Aproveitado**: as variáveis começam no PNG e um `@supports` com o
  `type()` as troca pelo `image-set(webp, png)` — o navegador sem o `type()` nem entra e fica com o PNG (o golaco precisa do
  importmap: Chrome 89, Firefox 108, Safari 16.4; todos decodificam WebP, mas o Safari 16.4–16.x e o Chrome 89–112 ficam no PNG); o
  3D (`carregarMarca`) e o ícone pedem a mesma imagem que o CSS pelo `CSS.supports` (uma marca baixada só uma vez) e o 3D cai no PNG
  se o WebP não carregar. **Achado no teste**: o `url()` de uma variável é resolvido a partir da folha que USA o `var()` — trocar
  `--tm-logo` pelo estilo do `<html>` com `url('assets/…')` pedia `css/assets/…` (404): fora do `tm.css`, o endereço absoluto.
- **Igual na tela** (`teste-marca-tm`): o arquivo decodificado pelo Chromium ±2/255 com o alfa igual; o CSS (o carregamento, o "Gire
  o celular", a abertura do pré-jogo, o placar, o rótulo da escalação) em DPR 1, 2 e 3 ±2/255 (0 pixel acima de 3; o mesmo tamanho
  em px, a mesma nitidez: em DPR 3 o carregamento continua ampliando o logo 1,44×, como antes); o atlas do Estádio TM ±3 no que vai à
  GPU (0 de 428 mil texels acima de 3; o atlas da CARGA de cada versão); o quadro com o telão e o anel do teto e o aéreo, de dia e de noite, 0–22 pixels acima de
  3/255 (0–0,16% dos pixels da marca; a luz do LED à noite multiplica a cor: máx ±5).
- **O filtro de redução abaixo de 0,5× (os dois CIs do #699)**: no Chromium 141 do CI, a WebP da página, minutos depois da carga,
  saiu ±75/255 do PNG novo quando redesenhada no atlas (só a faixa, o anel e o telão: a marca a 0,28–0,48×; o teto a 0,88× não) e
  ±36 em 254 px no CSS em DPR 1 (o carregamento a 0,48×; num dos dois CIs). Uma WebP nova deu ±2, o atlas da carga também. O código do
  Chromium 141 (`third_party/blink/renderer/platform/image-decoders`): só o JPEG sobrescreve `GetSupportedDecodeSizes` — o WebP não é
  decodificado em escala; a cópia reduzida é o nível de mipmap do cache de decodificação para a imagem "preguiçosa". Aqui (Chromium
  143) o MESMO PNG desenhado como `createImageBitmap` (um bitmap já decodificado, sem o mipmap) dá ±83 nas mesmas regiões e 0 a ≥ 0,5×:
  é o estado da imagem que escolhe o filtro (mipmap × bilinear direta), não o arquivo. Medido (o teste-marca-tm, INFO do M3): a
  redução por metades a partir de uma cópia 1:1 (determinística) ficaria ±56–62 da do navegador — mudaria a marca de hoje no atlas;
  como o atlas é desenhado uma vez, na carga (o M7 guarda), ela não entrou.
- **O download com `?tm` até o 3D pronto** (o `teste-prepartida-tela`, crus, nosso servidor + o CDN, como o `teste-carga`):

  | | #670 (01/12, quando o dono escolheu) | b3d79faf (antes) | PR |
  |---|---|---|---|
  | pública | 4,16 MB | 4,632 MB | 4,540 MB |
  | sem `?tm` (a mesma tela) | — | 4,091 MB | 4,092 MB |
  | o custo do TM (pública − sem `?tm`) | — | 0,541 MB | 0,448 MB |
  | pro (a versão de teste) | 4,96 MB | 6,32 MB | 6,23 MB |
  | a marca (logo + símbolo) | 135,6 KB | 135,6 KB | 39,1 KB |

  De 01/12 para cá a pública cresceu 0,47 MB: o Estádio TM (02/12; `estadio-generico.js` 118 KB, `render/estadio-generico.js` 75,
  `estadio-tm.js` 22, `render/estadio-tm.js` 19, `render/fachada-estilos.js` 20, `render/traco-tm.js` 9: ~0,28 MB) e o código de
  todos os modos (~0,20 MB: `main.js` +39 KB, `defesa.js` +23, `config.js` +20, `carrinho.js` +18…). Os 4,0 MB da escolha de 01/12
  não cabem mais: nem a página sem `?tm` com a tela (4,09 MB) cabe neles. O E16c cobra o que é só do TM (≤ 0,5 MB: a cara ~0,2 e o
  Estádio TM ~0,25); o download comum é do `teste-carga` (≤ 4 MB sem a tela; folga 124 KB). A escolha volta ao dono ("Depende do
  dono" 79).
- **A CPU da comemoração no celular (T1)** — a meta POR FASE (a escolha recomendada; nada muda para quem joga; contrato do
  `teste-desempenho-celular`): a cena sozinha (a simulação segurada) com média ≤ a do jogo e p95 ≤ o do jogo + 1 ms; os 149 passos
  até a saída com p95 ≤ o do jogo + 1 ms + o da cena sozinha (a média informada: numa rodada ela passou 0,2 ms da soma — o 1º quadro
  da cena e o lance guardado no gol pesam nela). Três rodadas (CPU 4×, a máquina dividida com outra frente), o mesmo código de jogo:

  | rodada | jogo méd · p95 | a cena sozinha méd · p95 | os 149 passos p95 × a régua | a régua de antes: o quadro todo p95 × jogo + 1 |
  |---|---|---|---|---|
  | base | 4,04 · 7,50 | 3,06 · 6,20 | 11,3 × 14,7 | 9,2 × 8,5 (reprovava) |
  | 1 | 3,34 · 7,80 | 2,65 · 7,30 | 14,0 × 16,1 | 10,1 × 8,8 (reprovava) |
  | 2 | 3,50 · 6,50 | 1,93 · 4,30 | 9,9 × 11,8 | 7,5 × 7,5 |

## 8. Rede véu de noiva e branca (pedido de 11/10; `js/rede-forma.js`, `js/bola.js`, `js/render/rede-onda.js`, `js/render/campo.js`)

Pedido do dono: "as redes têm que ser brancas, e ter uma movimentação na rede quando a bola toca nela, quero que seja
em véu de noiva". Diagnóstico da versão publicada (medido): a rede era uma CAIXA de 2 m ("caixote", com teto plano e
armação cinza atrás), cinza-esverdeada (fio de perto L* 79 de dia e 50 à noite, puxado para o azul), ESCURECIA o gol
na câmera de TV (ΔL* −7 a −10) e quase não mexia na tela (0,8–3,1% dos pixels do gol na câmera do gol, 0% na TV):
a textura de losango de 128 px cobre ~7% do pano e vira uma névoa escura com o mipmap, o material não tinha luz
própria (a face que a câmera vê fica de costas para o sol) e o shader ainda escurecia a bolsa em até 45%.

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| Super Rádio Tupi (08/03/2022), "Próximo da reabertura, Maracanã confirma retorno das redes véu de noiva" (https://www.tupi.fm/sentinelas/proximo-da-reabertura-maracana-confirma-retorno-das-redes-veu-de-noiva-confira/) + a foto da rede nova | A rede véu de noiva "estufa a costura e vai morrer no fundo do gol"; contraste com o "padrão Fifa, formato retangular" de 2013–2014. A foto mostra a trama colmeia branca, sem caixa nem suportes atrás, a lateral com a borda em curva do canto de cima até o chão bem atrás do gol | A forma (faixa de cima curta e a curva longa até o chão, sem teto), a trama COLMEIA branca e a física "morre no fundo": por dentro o véu segura a bola e ela escorrega até a cunha do fundo |
| GloboEsporte (29/07/2013), "Concessionária do Maracanã estuda voltar com modelo tradicional da rede" (https://m.globoesporte.globo.com/futebol/noticia/2013/07/concessionaria-do-maracana-estuda-voltar-com-modelo-tradicional-da-rede.html; reproduzida pelo NETFLU: https://www.netflu.com.br/concessionaria-estuda-retornar-com-redes-antigas-do-maracana/) | "As antigas tinham uma haste nos cantos superiores, de aproximadamente 40 cm, que apoiava a rede e fazia com que ela caísse na diagonal e estufasse na hora do gol" | Hastes de 0,45 m nos cantos de cima (`CAMPO.gol.veu.haste`) e nada atrás do gol; a armação desenhada é só postes, travessão, as duas hastes e as cordas do chão |
| Agência Brasil (03/2022), reabertura do Maracanã (https://agenciabrasil.ebc.com.br/esportes/noticia/2022-03/com-novo-gramado-maracana-reabre-sabado-com-flamengo-x-bangu) | "A volta da famosa rede véu da noiva, que estufa quando os jogadores acertam a bola no alvo" | O que importa é a bolsa no gol: o véu é mais solto que a caixa (1,6 Hz, ζ 0,24, bolsa até 0,85 m, dura 1,9 s) |
| gov.br, Relatório da dispensa 19/2023 (especificação de redes de campo, item "Fio 4mm Tipo Véu"; https://www.gov.br/casacivil/pt-br/acesso-a-informacao/licitacoes-e-contratos/secretaria-de-administracao/contratacoes-diretas/2023/relatorio-da-dispensa-19-2023.pdf) | Rede 7,50 × 2,50 m, recuo superior 0,60 m e inferior 2,00 m, malha 15 × 15 cm, fio 4 mm, cor BRANCA | Confirma o recuo de cima curto e o de baixo longo; o véu do Maracanã é mais fundo embaixo (2,8 m: `fundo`); malha ~15 cm na malha do desenho |
| Listagens do mercado brasileiro ("Rede Oficial de Futebol Modelo México (Caixote) Trama Colmeia", Bondfaro: https://www.bondfaro.com.br/rede-tenis) | "Caixote" = rede em caixa; "trama colmeia" = malha hexagonal | Vocabulário: o jogo tinha o caixote; o véu usa a trama colmeia |
| nets4you, redes "continental" (https://www.nets4you.com/products/single-full-size-continental-football-goal-nets-3mm-diameter) | Estilo europeu: topo ~0,8 m, base ~2 m, malha 120 mm, fio 3–4 mm | Célula de 12 cm; o fio de 6 mm é exagerado de propósito para aparecer na TV |
| Ben Golus, "The Best Darn Grid Shader (Yet)" (https://bgolus.medium.com/the-best-darn-grid-shader-yet-727f9278b9d8; versão do LÖVR em https://lovr.org/docs/v0.19.0/Environment/Grid_(Smooth)) | Linha com largura mínima de ~1 px pela derivada de tela ("phone-wire AA") e, quando a célula fica menor que um pixel, troca pela média (sem moiré) | Fio que nunca afina abaixo de ~1 px (só fica até 15% mais transparente: `opacMin` 0,85) e, longe (célula < ~2 px), véu branco uniforme de opacidade 0,32 (`longe`) — ao longe a rede CLAREIA o gol em vez de escurecer |
| Evan Wallace, "Anti-Aliased Grid Shader" (https://www.madebyevan.com/shaders/grid/) | fwidth = \|dFdx\| + \|dFdy\| para a largura e a borda da linha em pixels | Largura e borda do fio da colmeia em pixels (derivadas de tela no fragment shader) |
| "Hexagon rendering" (https://gameutility.bearblog.dev/hexagon-rendering/) | Grade hexagonal no shader: a célula mais perto entre duas grades deslocadas e a distância até a borda | `redeHexBorda` no fragment shader: a trama colmeia sem textura (sai a `texRede` de 128² com mipmaps, ~87 KB na GPU) |
| Patente EA US 8.000.947 e Müller et al. 2007 (Position Based Dynamics), seções 1 e 5 | Bolsa no ponto, onda pelo tecido, armação presa; restrição por projeção | Os mesmos sinais, agora contra o perfil do véu: a deformação vira um CAMPO VETORIAL (cada batida empurra pela normal do véu no ponto da batida), então o véu e as laterais mexem juntos sem rasgar na emenda; a bola desenhada continua presa ao véu deformado (furo ≤ 0,1 cm) |

Forma escolhida (uma só, em `rede-forma.js`, para a física, a regra do gol e o desenho): faixa de cima de 0,45 m e a
parábola tangente ao chão até 2,8 m — a profundidade cai com a altura (y 0,11 → 2,30 m · 0,5 → 1,74 · 1,0 → 1,30 · 1,5 →
0,96 · 2,0 → 0,67 · 2,44 → 0,45); inclinação de 61° perto do topo, 47° a 0,64 m e 19° perto do chão; perfil de 3,99 m;
a bola parada no chão para na cunha com o centro a 2,06 m. A parábola (corrente com carga uniforme na horizontal) é
quase a catenária e só usa + − × ÷ e raiz: igual bit a bit em todo motor JS (`teste-determinismo`, Node = Chromium).

Por que a física muda junto: com o véu desenhado e a física da caixa, um chute a 1 m de altura pararia 0,59 m ATRÁS da
rede desenhada (e a bola por cima do travessão ficava no teto a 2,55 m para sempre). Agora a bola encosta onde a rede
está (medido pela física: y 0,11 → 2,06 m · 0,84 → 1,28 · 1,40 → 0,89 · 1,97 → 0,56 · 2,28 → 0,41 m) e morre no fundo
em ≤ 3 s; 0/600 bolas de dentro escapam e 0/600 de fora entram (Monte Carlo do `teste-rede-veu`). O gol continua sendo a
bola passar a linha; a bola atrás do véu não conta.

Antes → depois (mesmas ferramentas; `teste-rede-tela` = navegador, rede montada numa tela à parte, sem IA nem semente):

| Medida | Antes (caixote) | Depois (véu) | Meta |
|---|---|---|---|
| Forma da malha (gol +x): fundo no chão / no alto / vértices de teto | 2,00 / 2,00 m / 466 | 2,80 / 0,45 m / 0 (2,80 → 1,45 → 0,86 → 0,52 m por faixa de altura) | ≥ 2,4 / ≤ 0,6 / 0 |
| Física: onde a bola encosta (y 0,11 → 2,28 m) | 1,89 m em toda altura | 2,06 → 0,41 m | rasteiro ≥ 1,8, alto ≤ 0,9 |
| Fio de perto (L*, percentil 90), PC dia / noite | 78,9 / 49,8 (sat 0,19 à noite) | 87,2 / 89,7 (sat ≤ 0,03) | ≥ 85 / ≥ 80, sat ≤ 0,08 |
| Fio de perto, celular dia / noite | 78,5 / 50,1 | 86,9 / 89,7 | ≥ 85 / ≥ 80 |
| TV: a rede clareia o gol (ΔL*), 4 configurações | −7,1 a −9,5 (escurece) | +17,0 a +19,1 | ≥ +5 |
| Câmera do gol: ΔL* | −1,1 a +7,4 | +30,8 a +36,0 | ≥ +12 |
| Mexe no pico da bolsa: pixels do gol que mudam > 20 (câmera do gol / TV / perfil) | 0,8–3,1% / 0,0% / 0,2–0,5% | 5,5–5,7% / 2,2–2,5% / 4,5–4,7% | ≥ 4% / ≥ 1% |
| Custo (as duas redes) | 4.052 vértices, 7.348 triângulos, 2 chamadas, textura 128² | 4.160 (+2,7%), 7.724 (+5,1%), 2 chamadas, sem textura | ≤ +10%, mesmas chamadas |
| Painel de equilíbrio, gols por partida (288 partidas IA × IA, sementes 1001–1144 e 2001–2144, `--base`) | 1,98 | 1,98 (diferença pareada +0,00 ± 0,20) | não cair |
| Painel, chutes por partida (as mesmas 288) | 9,42 | 9,22 (−0,21 ± 0,53: dentro do ruído) | não cair |

O gol continua sendo a bola passar a linha: o véu só muda o que acontece DEPOIS dela (e as previsões da bola que passam
da linha), então a partida diverge no 1º chute ao gol e as duas amostras de 144 andam para lados opostos (1ª: gols 2,13
→ 1,99, chutes 9,58 → 9,15; 2ª: gols 1,82 → 1,97, chutes 9,27 → 9,28) — ruído de amostra, não efeito da rede.

Luz própria (`LUZ_GOL` em `campo.js`): rede 0xaaadab de dia e de noite (de dia 0xa0a3a1 deixava o fio a 86,2, só 1 ponto
acima da meta; 0xaaadab dá 87,2 sem estourar: 0% em 255), armação 0x2a2c2b / 0x5a5c5b. Sai o escurecimento de 45% da
bolsa: a dobra aparece pela normal refeita. A bolsa começa no FIM do passo da batida (a bola desenhada, interpolada do
começo ao fim do passo, só encosta na rede no fim; com meio passo antes ela andava +40% no quadro da batida).

## 9. Replay (`js/render/replay-anel.js`, `replay-roteiro.js`, `replay.js`; pedidos do dono de 11/10)

"O replay não funciona" e "quando o jogo parar por impedimento, aí no replay vai mostrar a linha". O diagnóstico mostrou
que não havia replay nenhum: depois do gol a câmera do gol ficava 2,5 s parada na rede (sem jogadores) até a saída de
bola — o dono via isso como um replay que não funciona. A linha de impedimento aparecia em ~87% do jogo ao vivo e, no
apito, a linha do passe ficava parada sobre os jogadores do instante do apito (1,45 s depois do passe). Agora: um anel com
os últimos 10 s do que foi DESENHADO e um diretor de replay; a simulação espera parada, como na pausa (hash igual).

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| EA SPORTS FC 25 — "Visuals & Audio Deep Dive" (ea.com/ea-studios/ea-sports/news/visuals-audio-deep-dive) | Replays de gol durante e depois da partida, com câmeras próprias de replay; no pós-jogo, "uma sequência de 3 ângulos" | No jogo, 2 planos (TV 1× e atrás do gol 0,5×); o 3º (lateral baixa 0,35×) só no golaço (chute de ≥ 20 m) |
| EA SPORTS FC 25 — Highlighter (ea.com/games/ea-sports-fc/fc-25/news/fc-25-highlighter) | Instant Replay aberto pela pausa | "Replay" no menu de pausa com os últimos 10 s (TV 1×, sem atravessar o último corte) |
| fifauteam — FC 27 Highlighter Replay (guia) | No Instant Replay o jogador controla a linha do tempo, a câmera e a velocidade | Fica para uma 2ª fase (pausar, voltar 2 s, 1×/0,5×/0,25×, trocar de câmera); a base (anel + relógio fracionário) já permite |
| GGRecon — "EA FC 24: how to skip celebrations"; fórum EA FC 26 ("pular a comemoração sem pular o replay") | Replay e comemoração saem com um aperto; há ajuste para não mostrar; jogadores reclamam que pular a comemoração pula o replay | Qualquer tecla, botão, clique ou toque pula, sem combinação; ajuste "Replays automáticos" na pausa; o gancho `posGol()` deixa a comemoração (outra frente) ANTES do replay — cada um com o seu pulo |
| Premier League — "How offsides are determined by VAR" (premierleague.com/en/news/1488423) | Câmeras calibradas; a linha sai na imagem CONGELADA do lance; o público vê só a imagem final | Replay do impedimento com a câmera ALINHADA com a linha (no x dela, alta, do lado da TV: a linha fica em pé no quadro), congelado 1,6 s no quadro do passe com a linha entrando em 0,25 s; nenhum texto |
| Unreal Engine — Replay System (dev.epicgames.com, "Using the Replay System"): Memory Streamer, checkpoints | Replay instantâneo da memória; checkpoints + mudanças para andar no tempo | Anel na memória para o replay instantâneo (10 s); checkpoint de mundo + entradas fica para melhores momentos da partida inteira, se um dia vier |
| Glenn Fiedler — "Snapshot Interpolation" (gafferongames.com) | Desenhar estados gravados interpolando dois vizinhos, sem re-simular | `lerQuadro` interpola dois passos do anel como o desenho ao vivo (pose por junta, rumo pelo caminho curto, bola por nlerp); passo de corte não interpola |
| Philip Orwig, GDC 2017 — "Replay Technology in Overwatch: Kill Cam, Gameplay, and Highlights" | Kill cam interrompível, feita ao lado do modelo do jogo | O replay só lê o anel e pode ser interrompido em qualquer quadro sem tocar no mundo (o pulo só desliga o diretor) |
| bugnet — "How to build a replay system" | Gravar entradas e re-simular (exige determinismo, custa CPU no replay) × gravar estado (custa memória, não diverge) | Estado desenhado: 3,36 MB fixos; o quadro do replay custa ~0,13 ms de CPU contra ~1,1 ms do quadro ao vivo (re-simular custaria a simulação inteira por passo) |
| Transmissões de TV (Wikipedia "Instant replay"; Creative COW, transições de replay das emissoras; Fiveable, "instant replays") | A emissora "anuncia" o replay com uma vinheta que cruza a tela (o logo voa e puxa o replay), e o replay mistura ângulos e câmera lenta | A faixa verde (a da identidade, como a do "GOL!") cruza a tela em 0,4 s na entrada e na saída do replay — o espectador sabe que é replay sem texto; com "reduzir movimento", não passa |
| O próprio jogo (relógio do estádio gravado) | A rede balança pelo relógio do estádio (`rede-onda.js`, impactos com `t0`) | O anel grava o relógio do estádio por passo: no replay a rede re-balança com o tempo gravado, sem mudar `rede-onda.js` |

**O lance lento (28/10; `replay-roteiro.js montarGol`/`planosExtrasGol`, contrato "Replay").** Com o goleiro realista, a bola
que sobe da perna no bloqueio fica livre e às vezes quica, bate na trave e entra 2–3 s depois do chute. Os pisos do roteiro
(a TV até 1,5 s antes do chute; o de trás do gol até 0,3 s antes dele, a 0,5×) davam a base ≥ 4,9 + 3Δ s (Δ = gol − chute; +
3,14 s da lateral no golaço) e o replay passava do teto (semente 102: 16,94 s contra 14). A ordem de corte segue as fontes
que já guiavam o replay: a SoccerNet-v2 (`PESQUISA-CENAS-TV.md` §0.2: 1 a 3 ângulos por lance, 6,8 s por plano) e a LaLiga
(§4: "se dá para resolver em dois ângulos, melhor que em três") — a TV a 1× fica com o chute e o desvio inteiros (o lance
que se lê); o de trás do gol é o plano "mais fechado e mais lento" (patente US7657836, §3/§4) e mostra o GOL, então é ele que
começa mais perto do gol (até 1 s antes dele: 4 s de plano no mínimo); se ainda passar, sai o 3º ângulo (a lateral do
golaço); por último, só fora do golaço e com Δ ≳ 5,7 s, o de trás do gol. Nos extras, a 1ª pessoa sai quando não cabe (já
era a regra) e o treinador volta ao plano dele; com Δ ≳ 4,9 s, a parte 1 dele começa até 0,8 s antes do gol. Medido: 14 gols
lentos sintéticos (`teste-replay-anel` G3b) e as partidas das sementes do CI, 101–128 e 201–240 (G3 agora com a base).

### 9.1 Análise semiautomática do impedimento e posição legal (pedido do dono de 12/10)

"No impedimento, quero que seja marcado o impedimento, tenha cena de impedimento, tipo aquelas cenas de replay do
impedimento semiautomático" e "pode colocar o selo IMPEDIMENTO sim, e em um replay qualquer, aparece uma cena de quando NÃO
foi impedimento também". Antes, o jogo "marcava" o impedimento só com o apito (som) e o replay da linha congelado 1,6 s,
sem nenhuma decisão na tela. Agora: o replay do impedimento ganha a análise semiautomática (P2 'saot') e o replay do gol
— e o "Replay" da pausa — ganha a checagem de POSIÇÃO LEGAL quando o passe foi apertado.

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| The FA — explicação do SAOT na FA Cup (27/02/2025, thefa.com) e Premier League — "Semi-automated offside technology: What you need to know" (premierleague.com/en/news/4256036) | Replay virtual 3D só dos jogadores do lance, com o uniforme do time; a linha é uma PAREDE branca vertical com um "pulso" na parte do corpo do defensor; a parte impedida do atacante atravessa a parede e fica em vermelho; "an offside decision will be shown with a red line and onside with a green line"; o quadro final fica "on an angle, off-centre" e nele o pulso some; o replay CORTA para a cena, sem sobrepor a imagem da TV | O plano 'saot': corte seco, só o impedido, o defensor da linha, quem passou e a bola; parede branco-gelo no defensor, pulsos (anéis) no quadril, plano do atacante que fica vermelho (impedimento) ou parede/plano/linha verdes (legal); quadro final oblíquo e fora do centro (16/22°, 12/20° fora do eixo) e sem pulsos |
| FIFA — Semi-automated offside technology (inside.fifa.com, Copa 2022) | 12 câmeras, até 29 pontos por jogador a 50 Hz e a bola a 500 Hz para o "kick point"; a animação 3D sai dos MESMOS dados, mostra os membros no instante do passe "from the best possible perspectives" e vai ao ar na parada seguinte à decisão | A cena sai do anel do replay (os mesmos dados da simulação, 60 Hz exatos; o "kick point" é o `tickFoto` da Regra 11); no gol, a checagem entra no fim do replay, antes da saída (a parada seguinte) |
| ESPN (Dale Johnson), "Premier League semi-automated VAR offside: All you need to know" (2025) e "Will semi-automated offside be the big VAR fix…" (2023, com Collina e Holzmüller) | O VAR só aciona o sistema nos lances que mudam o jogo (gol, pênalti, vermelho); a animação da PL não fica "directly in line with the two players as they can appear over the top of each other"; a da UEFA demora por ser sobreposta à TV, a da PL é "standalone"; meta média da FIFA de 70 → 25 s | A checagem de posição legal só no lance que acaba em gol (ou, na pausa, em chute/gol); a câmera nunca termina alinhada (sobreposição ≤ 30% medida em `teste-saot` S4); a cena é curta e própria (3,4–3,6 s), pulável |
| Premier League — "How offsides are determined by VAR" (premierleague.com/en/news/1488423) | Linha 2D rápida nos lances claros; o processo completo só nos apertados; o público vê só a imagem final da decisão | Sem cena nos lances claros (margem > 1,0 m) nem com a linha na bola/meio-campo |
| Goal.com — PSG × Liverpool (12/03/2025) | Barcola "just played onside" antes do gol de Dembélé; o gráfico foi mostrado pela Amazon no INTERVALO | Respaldo para "em um replay qualquer": a análise legal também no fim do "Replay" da pausa, não só no gol |
| FIFA, Copa 2026 (Catar × Suíça; Yahoo Sports) | "a brief technical outage prevented the onside animation graphic from being generated" | A TV mostra a POSIÇÃO LEGAL num lance decisivo — o selo "POSIÇÃO LEGAL" (par do "IMPEDIMENTO") |
| Inside World Football (03/06/2026) | Na Copa 2026 o alerta ao assistente dispara a partir de 10 cm; no Mundial de Clubes 2025 e no Intercontinental, só acima de 50 cm | Faixa de "apertado": até 0,5 m é sempre apertado (a faixa antiga sem alerta automático) |
| Universidade de Bath (Soltani, ISBS 2022); Helsen, Gilis e Weston, Journal of Sports Sciences 24(5), 2006 | O chute é percebido 132 ms depois de acontecer; na Copa 2002, 26,2% de erro dos assistentes (86,6% bandeira levantada sem impedimento: "flash-lag") | Limite de 1,0 m: 132 ms × 5–8 m/s de velocidade relativa = 0,66–1,06 m — a faixa em que o olho erra (inferência nossa; nenhuma fonte dá um número em metros para quando a TV desenha) |
| IFAB — Regra 11 e Protocolo do VAR (theifab.com) | Contam cabeça, corpo e pés; mãos e braços não (o limite é a axila); vale o 1º contato da jogada; o VAR revê o gol com impedimento na construção | `parteMaisAvancada`: pelve, lombar, peito, pescoço, cabeça, quadris, joelhos, tornozelos e pontas, com o raio da cápsula; a cena legal só aparece se também for legal por elas (critério v) |

Escolhas (e por quê):
- **Selo "POSIÇÃO LEGAL", não "GOL VALIDADO"**: forma par com o "IMPEDIMENTO" aprovado (os dois falam da posição no passe —
  "offside/onside" da PL; "onside or offside position", Collina); serve em qualquer replay (pausa, intervalo), que foi o
  que o dono pediu; "GOL VALIDADO" contaria o lance em texto e afirmaria uma checagem do gol inteiro (falta, mão) que o jogo
  não faz.
- **O ponto que vale é o quadril**: a simulação decide pelo centro do corpo (`impedimento.js`, tolerância 0,1 m). A parede
  e o plano ficam nele, então o desenho nunca contradiz a decisão; na tela o pé pode atravessar a parede (a contradição
  centro × partes é medida no `medir-saot`). Passar a regra para as partes do corpo muda o hash, a IA e o árbitro do
  `teste-impedimento`: decisão do dono, num PR à parte.
- **Cores**: impedimento vermelho (#ff3b30) e legal verde (#19e07a, o `--verde` do jogo), a convenção da PL; o âmbar da
  linha do chão fica só no P1; parede branco-gelo; o pulso azul-claro (a "medição", como o pulso da PL).
- **Câmera longe na largura**: com o atacante e o defensor a mais de ~30 m um do outro na largura do campo, olhando pela
  linha um fica perto e o outro longe da câmera: o quadro de 16/22° a ≤ 30 m não cabe os dois. A câmera recua até 45 m no
  mesmo ângulo (ainda 12–24°) e, só com ~60 m (canto a canto), sobe e abre (até 62°); o `teste-saot` S4 prova por busca que
  nenhum quadro de 12–24° cabe os dois nesses casos antes de aceitar o nível "extra".
- **Frequência medida** (`medir-saot`, PARCIAL: 40 das 144 partidas, sementes 1001–1040 — com a máquina a carga ~120 em 4
  núcleos a varredura passou do limite de tempo): 67 gols; a cena de POSIÇÃO LEGAL em 6 (9,0%; com 0,5 m seriam 4 = 6,0%),
  dentro da faixa 5–30% — o limite fica em 1,0 m; margens dos 6: −0,05 (mesma linha), 0,05, 0,43, 0,48, 0,59, 0,91 m; a
  espera extra nesses gols é a análise (3,4 s); por partida, 1,30 impedimento e 0,15 cena legal. Das 132 cadeias de passe
  dos gols, 61% passam de 5 m e só 6% ficam até 1,0 m. Contradição centro × partes: 2 dos 52 impedimentos marcados pelo
  centro seriam legais pelas partes do corpo (3,8%; a cena mostra o quadril, coerente com a decisão) e 0 dos 6 legais.

Correções sobre a pesquisa inicial: os "skeletons flying above the ground" da MIT Technology Review (23/06/2026) são erro
de dado num TESTE de laboratório, não algo que o torcedor viu (mesmo assim o `teste-saot` S8 confere a pose da análise: a
gravada, nenhuma junta abaixo de −2 cm); não há fonte para "Decision upheld. Goal disallowed.", "ghostly" ou "frozen in
space" (não estão na MIT nem na TNT); "legal só pela tolerância mostra só a linha do defensor em verde" não está na ESPN
(a cena "mesma linha" é escolha nossa: sem o plano do atacante, o pulso dele encostado na parede).

**A próxima peça da arbitragem em campo (Etapa 6, fora deste PR): assistentes com bandeira.** A marcação de TV ao vivo é o
assistente levantando a bandeira no apito. Metas propostas: (A) dois assistentes na lateral, cada um numa metade, no x do
penúltimo defensor (IFAB Practical Guidelines for Match Officials: "keep in line with the second-last defender"); (B)
corrida lateral de 1–6 m/s com passos de lado e de frente (Krustrup, Helsen e Bangsbo 2009: ~7 km por jogo, 35% de lado);
(C) bandeira levantada no apito do impedimento por ~1,5 s, apontando a altura do lance; (D) sem patinar (o mesmo
`teste-patinacao`). Custo medido na proposta: +5 a 11 mil triângulos no celular, o anel do replay em 24 de 24 vagas e um
estado novo no laço do `main.js` — por isso fica para a Etapa 6.

## 10. Comemoração do gol (`js/comemoracao.js`, `main.js`, `render/camera.js`; pedido do dono de 11/10)

"Não tem cena de comemoração!!!". O diagnóstico (versão publicada antes desta entrega) mostrou: depois do gol, 2,48 s de
câmera do gol PARADA na rede (o autor fora do quadro em 75 de 75 quadros) e corte para a saída de bola; nesses 2,48 s a IA
levava o autor de volta 15,7 m a 6,9 m/s, nenhum colega chegava perto (o mais perto a 16–24 m), nenhuma mão acima da
cabeça, nenhum joelho no chão — não havia pose de comemoração nenhuma. Agora: uma cena de 6–8,5 s (curta, ~4,5 s, no gol da
IA contra o humano), pulável depois de 0,5 s, que anda num mundo À PARTE (cópias dos 22, com a MESMA locomoção do jogo e
gestos/golpes por IK por cima); a simulação só espera no passo antes da saída (hash igual) e o replay vem depois.

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| EA Help — "How to celebrate in EA SPORTS FC" (help.ea.com/en/articles/ea-sports-fc/how-to-celebrate/) | Comemoração assinada ou aleatória pela combinação de botões; cancelar "ends the celebration sequence early so the match can move toward the restart" | A finalização sai sozinha (hash do lance, nunca a mesma duas vezes seguidas) e a cena sempre pode ser pulada; escolher a finalização pelos botões fica para depois (a interface papel/fase/gesto já permite) |
| EA Forums FC 26 — "Skip goal celebrations without skipping replays"; FIFPlay — "FC 25: How to skip your goal celebration & replay" (L1 + R1 pula os dois) | No FC um aperto pula a comemoração E o replay; os jogadores pedem para separar | Dois apertos separados: o 1º acaba a comemoração, o 2º o replay — o mesmo botão ainda segurado não pula o replay (a entrada é solta no pulo, como no replay) |
| GGRecon — "How to skip goal celebrations & replays in EA FC 24" | A comemoração do adversário não se pula direto; há "Celebration Camera Focus: User Controlled Team" | Gol da IA contra o humano: cena CURTA (alvo a ≤ 13 m, finalização de 0,9 s, sem abraço) e o último plano é a reação do time do humano |
| Red Bull — "FIFA 21 celebrations guide"; FIFPlay — "FIFA 17 Celebrations" | A comemoração tem duas partes: "running celebrations" (Arms Out, Aeroplane) e "finishing moves" (Knee Slide...) | Fase CORRIDA com o gesto dela (braços abertos, punho cerrado, mão no peito) + fase FINALIZAÇÃO (de joelhos, pulo com soco, céu, braços em V, giro no ar) |
| Xsens — "FIFA 22 motion capture"; T3 — FIFA 14 (comemorações capturadas de atletas) | No EA as comemorações são clipes de captura (milhares de animações) | Com o manequim de 19 juntas (Etapa 4), gestos por IK sobre a locomoção: o protótipo e o teste mostram 0 NaN, ossos a ≤ 1,4 mm, pé plantado parado. A interface (papel, fase, gesto, tempo) fica pronta para trocar por clipes na Etapa 5 (mocap) |
| Mirror / Reddit r/soccer (maio de 2025) — "Premier League: cinegrafistas com Steadicam no gramado para as comemorações em 2025/26"; Insider Sport | A transmissão passa a ter Steadicam no gramado depois do gol para pegar a comemoração de perto | O plano principal: STEADICAM à frente e de lado do autor (6,5 m e 2,4 m do lado da câmera de TV, 1,6 m de altura, fov 32) — o autor dentro do quadro em 100% dos quadros da corrida e da finalização (antes 0/75) |
| TVBEurope (LaLiga: câmera de cinema na beira do campo, estabilizador) | O visual "cinema" da comemoração: plano próximo e estável, fundo cheio | CONTRAPLANO no gramado atrás do grupo (7,5 m) olhando a arquibancada atrás do alvo: a torcida enche 43% do quadro; desfoque de verdade fica de fora (caro no celular) |
| Squirrel Eiserloh, GDC 2016 — "Juicing Your Cameras With Math" (já em §2) | Corte não enjoa; travelling rápido sim; suavizar sem atraso | Câmera por CORTES entre os planos; dentro do plano, sem mola (uma mola crítica atrasava a steadicam ~2,7 m a 8 m/s): a suavidade é a média do autor em 0,3 s mais a velocidade média × meia janela (sem atraso andando reto); "reduzir movimento": a câmera fica onde o plano começou |
| CMU Graphics Lab Motion Capture Database | Captura livre com saltos e gestos | Para a Etapa 5; aqui os números vêm da física: pulo balístico de 0,5 m (voo de 0,64 s, pés ≥ 0,2 m do chão por 0,53 s), deslize de joelhos desacelerando até parar no alvo (2,5–7 m/s²) |
| three.js — `AnimationAction.crossFadeTo` / `SkinnedMesh` | Misturar clipes com ossos | Etapa 5: os gestos viram clipes misturados por crossFade; hoje o manequim é por juntas e a mistura é a do alvo da mão (um gesto para o outro em 0,3 s, a mão nunca salta) |
| O próprio jogo | `jogador.js` passoCorpo/passoPassada/passoPeDesenhado, `anim.js` pose/alturaQuadril/ik/ikBraco, `goleiro.js` passoMergulho, `teste-patinacao` | A cena usa a MESMA locomoção e a MESMA régua de pé plantado/pé no ar; o goleiro que voava termina a defesa desenhada; separação de corpos como o colisaoCorpos (0,5 m; quem sofreu cede pouco — quem corre para o abraço desvia) |

Medidas (Node, `tools/teste-comemoracao.mjs`, 5 gols naturais + 3 roteirizados; navegador, `teste-comemoracao-tela.mjs`):
autor a ≤ 3 m do alvo em 1,5–3,5 s; 2 colegas no abraço em 3,6–5,1 s (antes: o mais perto a 16,3 m); mãos acima da cabeça
≥ 3,6 s (antes: 0); joelhos a 6,7 cm do chão parado e ≥ 5,6 cm no deslize; pés ≥ 0,2 m do chão por 0,53 s no pulo e no giro;
pelves a ≥ 0,47 m; pé plantado 0,000 m/s, pé no ar ≤ 0,90 do limite; quem sofreu: 100% com gesto, ≤ 1,4 m/s; 0,09–0,23 ms
por tick (22 atores; a simulação custa ~0,6 ms por passo); hash do mundo igual antes e depois; a saída no mesmo tick (gol +
150) com o mesmo hash que sem a cena.

### 10.1 O cartão do autor do gol: a foto, o número e o nome (item 31, dono 17/10; `js/autor-cartao.js`, `js/tm-fotos.js`, `hud.js`, `main.js`, `css/estilo.css`, `css/tm.css`, `js/prepartida-tela.js`, `css/prepartida.css`, `legacy-total-match/js/tm3d.js`)

"Na cena de comemoração, a FOTO do autor com o número e o nome; a foto vem do pedido do TM." O cartão entra 0,4 s depois do
1º corte da cena (o "GOL!" sai nele: um texto por vez), fica 3,5 s (a cena curta, 2,6 s) e sai pelo menos 0,5 s antes do
replay, no canto de cima à direita, na linha do placar. Foto só da edição pro do TM (as fotos reais de licença livre que o TM
já mostra, ou a importada pela carreira própria); sem foto, o número e o nome numa linha — nada desenhado no lugar.

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| EA SPORTS FC Mobile 27 (captura da partida na Google Play) | Durante a comemoração, a carta do autor com a FOTO e uma barra com o escudo e o NOME (e o minuto) | Foto + escudo + nome dentro da cena. Não: o minuto (narração) nem o tamanho (52% da altura: aqui 27% no celular e 21% no PC) |
| Premier League Productions 23/24–26/27 (MediaSpy, fórum "International sports presentation" #483; footyheadlines, os 20 flashes de 26/27) | O flash do gol ~3 s; o autor no placar, quase nunca com foto | O tempo de leitura (3,5 s); o "GOL!" só no flash e o cartão depois |
| Copa do Mundo 2026 (footyheadlines; SVG Europe sobre os gráficos da Moov) e o guia de marca da EURO 2024 | A identificação do jogador é NÚMERO + NOME, cor do time; o número numa caixinha pequena e o NOME grande ("11 THEMBA ZWANE") | Número + nome como a identificação; o chip do time na cor dele; sem minuto. Na revisão (V3) o nome virou a linha principal e o número foi para a pílula do time, junto da sigla |
| LIGR Systems — "Lower thirds explained"; Wasp3D — "Sports lower thirds" | Entrada em décimos de segundo, saída mais rápida que a entrada, "hold" de 4–7 s para nome + função; entender em ~2 s | Entra 0,3 s, sai 0,2 s, 3,5 s na tela (2 palavras + a foto) |
| SVG (sportsvideo.org, 06/2026) — "Designing the modern scorebug" | O grafismo não pode brigar com o placar nem tapar a jogada | O canto livre medido (abaixo): nunca sobre o autor nem sobre o placar |
| EA (portrait 160 px com transparência, ~11 KB; medido) | O recorte do jogador sem fundo | O TM tem bustos 220 × 220 COM o fundo: a foto inteira numa moldura, o leve aproximar 1,12× (o rosto em x 0,50 / y 0,44, 39% da largura) — nada recortado |
| Apple HIG (Typography) e EBU R 95 | Mínimo de 11 pt; área segura de grafismo de 5% | Nome 18–20 px e número 15,6 px no celular com foto (sem foto, 15,6/14,3 px em 568×320, a barra na altura do placar); o cartão na linha do placar (`--m` + a área segura, como todo o HUD) |
| caniuse (WebP) e a medida das miniaturas (PIL, 200 fotos) | WebP de 96 px q80 = 1,97 KB (p95 2,62) | Não entrou: a JPG de 220 px que o TM já publica (~13 KB, a maioria já no cache do TM) — nenhum binário novo no repositório |

**Onde** (o mapa, 7 casos × 2 telas × todos os planos): o canto de baixo à esquerda (o das tarjas) cobre o autor em 51–99% dos
quadros no celular, porque a steadicam do celular põe o autor no terço esquerdo de propósito (o "Pular" fica à direita); o canto
de cima à direita foi o único com 0% de autor, 0% de outros e 0% de HUD em todos os planos, no PC e no celular. **Quanto tempo**:
nos 22 gols naturais medidos a steadicam dura 1,85–3,95 s na cena normal e 1,12–2,32 s na curta — só nela o cartão ficaria
curto demais; a cena dura fixo 6,3 s (normal) e 3,3–3,7 s (curta) depois do 1º corte, então o cartão atravessa o corte para o
abraço/reação (o canto continua livre neles). Medido (`teste-comemoracao-tela` H): entra em 1,60 s, fica 3,50 s (curta 2,60),
some 2,2 s antes do replay (curta 0,48 s), 0 quadros sobre o autor (PC, 844×390 com o entalhe, 568×320 e o gol natural), a foto
no 1º quadro do cartão (a <img> já decodificada da pré-carga), 92 px no celular deitado.

**A revisão (05/11)**: (R1) o "Replay" da pausa pedido no meio da cena tocava com o cartão congelado por cima da jogada e da marca
REPLAY (203 de 203 quadros) — agora escondido (0 de 203) e de volta depois; (V1) no celular o nome de camisa do `tm-times` cortava
o último nome em 10 letras sem reticências ("Evangelist", e no nome composto só o fim) — agora o nome completo em todas as telas
(cabe: "Lucas Evangelista" a 18 px em 568×320 deixa ~75 px de folga até o placar); (V3) o número era maior que o nome (31,7 ×
21,6 px no PC) e a coluna ficava colada embaixo — agora o nome é a linha principal (28,8 px em 720 p, 20 px em 844×390), o
número vai na pílula (17,8 / 15,6 px) e a coluna fica no meio da foto; (V4) sem foto, a barra tinha 35–47 px ao lado de um placar
de 26–30 — agora a mesma altura; (V2) a camisa de outro clube na foto (Samuel Lino com a do Atlético de Madrid): o pé da foto
escurece até o fundo do cartão (luminância das linhas a 80/90/97% da altura: 38/28/21); enquadrar foto a foto pela caixa do rosto
fica com o dono (item 112). Também da revisão: sem espaço no localStorage o TM grava o pedido sem as fotos (R2: o 3D abre) e o
selo "Conexão instável" do online espera a cena (R3).

O que ficou sem confirmar: nenhum vídeo medido quadro a quadro (o YouTube pediu verificação de robô); Champions, LaLiga,
Bundesliga, Globo, Premiere, CazéTV e eFootball sem captura do grafismo do autor. Ficaram para depois (FILA): a foto nas cartas
da escalação do pré-jogo (item 110: no celular não cabe sem refazer o item 29), os tempos do CI (item 111), o enquadramento foto a
foto (item 112) e o que não rodou — o online com edições diferentes, o Livre e os Pênaltis com as fotos, a foto ao lado do boneco
fora dos rostos reais (revisão V5, item 113); a foto chegando pela rede de um celular de verdade só o dono confere.

**Item 126 (05/11) — o canto e o tamanho mudaram.** O dono pediu o cartão "mais embaixo e menor, no canto inferior". A medida
nova (§7.6: os 4 cantos com um candidato do tamanho NOVO, 330×92 no PC e 230×60 no celular, 6 gols × 5 telas) mostra que o canto
de baixo à DIREITA também é livre — 0% de autor e 0% de outros no PC, e no celular logo ACIMA do "Pular" (y 229–289 em 844×390) —;
o "único lugar livre" desta seção valia para o cartão GRANDE de antes, e o de baixo à esquerda continua descartado (73–78% sobre o
autor no celular). Desde o item 126: embaixo à direita no PC e no celular (com toque, o "Pular" fica no canto do replay e o
cartão logo acima dele), a foto 182 → 73 px no PC 1920×1010 e 92 → 47 px no 844×390, a altura 20,6 → 9,0% e 27,2 → 14,6% da
janela, o nome em caixa alta na TM Cond 800 (inteiro também em 568×320, onde antes saía "Eduardo Pa…"), a entrada de 280 ms
pela borda da direita. Os tempos (`autor-cartao.js`) não mudaram. Contrato "Comemoração do gol".

**Item 112 (13/12) — a foto enquadrada FOTO A FOTO pela caixa do rosto** (a revisão V2: a camisa de outro clube abaixo do queixo; o
aproximar único maior, 1,42×, cortava a cabeça de umas fotos e não tirava a camisa de outras). Medido aqui, nas fotos do TM:

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| A FILA (a pesquisa do item 31) e as cartas da EA (o retrato "cabeça e pescoço") | O rosto ~50–55% da largura (a caixa do Haar do OpenCV) e o queixo a ~70% da altura | O alvo, levado à régua do detector usado (abaixo): o rosto a 0,40 da caixa do YuNet (≈ 50% no Haar) e o queixo a 0,72 |
| Wu, Peng e Yu 2023, "YuNet: A Tiny Millisecond-level Face Detector" (Machine Intelligence Research 20:656) — o `face_detection_yunet_2023mar.onnx` do OpenCV Zoo (MIT) | Detector leve com a caixa e 5 pontos; o mesmo que os rostos reais já usam (`tools/rostos-reais/README.md`) | A caixa de cada foto, fora do jogo: 5.017 fotos em ~12 s; 5.000 com rosto de confiança ≥ 0,8 |
| MediaPipe Face Landmarker (Apache 2.0; o queixo é o ponto 152) e o Haar `frontalface_default` (Viola e Jones 2001) | Os marcos do rosto e a caixa da régua da FILA | A régua do YuNet medida em 300 fotos: o fundo da caixa fica no queixo do MediaPipe (mediana 1,00 da altura dela; p5–p95 0,94–1,04); a largura é 0,94 da do MediaPipe (as bochechas) e 1/1,24 da do Haar (233 fotos com os dois) |
| MDN, `object-fit`/`object-position` e `transform` | O recorte de uma imagem num quadro e o aproximar por uma origem | A conta da página põe a `<img>` absoluta pelo `left/top/width/height` em % (o mesmo resultado, exato para o cartão 1:1 e o miolo 0,89 da ficha, sem a origem do aproximar por foto) |

**As escolhas medidas** (folhas de contato de 48 fotos lado a lado; `teste-foto-quadro` nas 5.000): com o rosto a 0,42 e o queixo a
0,70 o alto do cabelo saía do quadro na maioria; 0,40 / 0,72 deixa a cabeça e tira a camisa (o degradê do pé começa em 0,74, abaixo
do queixo). A foto sempre COBRE o quadro: no close (o rosto já maior que o alvo) fica a foto inteira; no rosto baixo na foto (no cartão, o queixo
abaixo de 0,75 em 16,9% das fotos; o close, a foto inteira, em 14,8%) o queixo fica mais baixo — não há camisa abaixo dele para
tirar —; no rosto alto na foto (9,6%) ele cresce até 0,52 da largura para o queixo descer ao alvo. Abaixo de 0,8 de confiança o YuNet acha nucas, perfis cortados e o rosto de
outro de costas (13 fotos): ficam com o CSS de antes, como as 4 sem rosto. **Antes → depois** (o CSS de antes medido pela mesma
régua; o cartão / a ficha): o queixo a 0,72 ± 0,05 em 34,6 / 34,2% → 84,6 / 83,8% das fotos; ≥ 0,40 da altura abaixo do queixo (muita
camisa) 23,4 / 23,4% → 0,1 / 0,1%; o rosto p50 0,338 / 0,372 → 0,400 / 0,409 da largura. Na tela (`teste-comemoracao-tela` J, a foto
do autor de 56 px no PC e 47 no 844×390): o queixo 0,738 → 0,720 e o rosto 0,356 → 0,400 na mesma foto; nas fichas (`E22e`, as 20
fotos dos dois times) o queixo 0,58–0,79 → 0,72–0,75 e o rosto 0,28–0,43 → 0,40–0,46. Custo: os índices só na pro, depois do pronto,
das ligas das fotos do pedido (1–11 KB crus cada, ~1–6 KB com gzip); 136 KB no repositório; nenhuma foto nova. Ficou de fora: a foto
nas cartas da escalação do pré-jogo no PC (item 110) segue com o CSS dela.

### 10.2 Os cortes da torcida e do treinador no gol (item 7 da FILA, categoria A; pedido do dono de 12/10: "quando sai gol, pode ter cenas de torcida e treinador comemorando"; `js/comemoracao.js`, `js/comemoracao-cortes.js`, `main.js`, `autor-cartao.js`)

Antes: depois do abraço a câmera ia direto à reação de quem sofreu; a torcida só aparecia no fundo do contraplano e o treinador
nunca era o assunto de um plano da comemoração (só da 4ª câmera do replay, §13). O pedido estava só na branch `golaco/cenas-jogo`
(20d2e906, com um treinador falso e enquadramentos de torcida digitados para o Estádio Golaço); veio para a main com o gancho dos
treinadores de verdade e os trilhos de torcida de cada estádio.

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| UEFA, European Qualifiers Broadcast Partner Production Manual 2024–26 (o trecho do MRO do fim de jogo) | O pacote depois do lance mostra as comemorações dos times, os planos de torcida e os ângulos isolados das câmeras | A ordem da transmissão: o time comemorando primeiro, a torcida e o técnico depois, o replay por último (a fila de sempre: comemoração → replay → saída) |
| Torcedores reclamando da transmissão (X, 2026: "I HATE when the camera cuts away after a goal to random fans in the crowd. Show the full celebration and the players first") | O corte para a torcida no meio da comemoração irrita: primeiro os jogadores | O corte da torcida só no FIM do abraço, depois da corrida, da finalização e de ≥ 1,0 s do abraço no contraplano (`COMEMORACAO.torcida.depoisFinal`); nunca na corrida nem na finalização; sem espaço (o abraço < 1,8 s: ~9% dos gols em 32 cenas naturais), sem corte |
| Transmissão da UEFA: câmera baixa na lateral dos bancos; Steadicam no gramado depois do gol (§12, §13) | O técnico aparece num plano próximo e estável, com o banco e a torcida atrás | O plano do treinador: a câmera parada no gramado, de frente para ele (até 40° fora da frente), a 5,6–7,4 m, na altura do peito, com o banco, as placas e a arquibancada de cá atrás; o "push-in" lento de 0,4 m |
| Os trilhos de torcida do pré-jogo (`prejogo-roteiro.js`: organizada, arquibancada de lá, setor visitante) e as plantas dos estádios de forma própria (`ajustarPlano`) | Já conferidos fora dos sólidos de todo estádio (`teste-prejogo-roteiro`) e usados pela cena do cartão e pelo pós-jogo | O corte da torcida anda no MESMO trilho do estádio da partida (o mandante: a organizada ou a arquibancada de lá, sem repetir a do gol anterior; o visitante: o setor dele), na velocidade do pré-jogo; a página manda as amostras no plano (o `comemoracao.js` é do fecho e não importa o pré-jogo). Os enquadramentos digitados da branch velha (a 10–15 m da arquibancada do Estádio Golaço) erravam nos estádios de forma própria |
| Os treinadores vivos (`tecnicos.js`: o estado 'comemora' com socos, pulinhos e punho; dura 4–6 s a partir de 0,2 s do gol, depois palmas) | No fim do abraço (≥ 6,5 s) o vivo já passou da comemoração (palmas ou de volta a observar) e, em 2 das 3 variantes, está de costas para o campo, virado para o banco | A cópia do gancho (`treinadorDoTime`: onde o vivo está no gol) faz a comemoração no plano dele, de frente para o campo, com os gestos dos vivos (socos, braços em V com pulinhos, punhos para o céu) sem repetir o do gol anterior; o vivo segue andando, escondido só nesse plano, e volta no corte seguinte — nenhum quadro tem os dois |
| John Nesky, GDC 2014, "50 Game Camera Mistakes" (já em §13) | Não mudar o campo de visão dentro de um plano | O avanço do plano do treinador é de posição (0,4 m), com o fov fixo; no celular o quadro de 2,16:1 já é mais baixo que o de 16:9: o plano do treinador NÃO fecha o fov (os outros planos fecham 12%) — fechado, cortava os pés |

Medidas (Node: `teste-comemoracao` 16–18 nos 8 gols, `teste-cenas` D nos 8 estádios; navegador: `teste-comemoracao-tela` I):
o corte da torcida em 7 dos 8 gols (o outro sem espaço no abraço: 1,20 s), 1,02–1,50 s, depois de 1,00–2,02 s de contraplano; a
câmera a ≤ 0,04 m da curva do trilho de cada estádio (24/24 trilhos iguais nas amostras, 21 com o trilho próprio da planta), a
lente a ≥ 3,7 m de todo ator; a torcida enche 57–58% do quadro no PC (o contraplano, ≥ 30%); o treinador no quadro em 90/90
quadros no PC e no celular, com 65–66% da altura da tela, a câmera a ≤ 25° da frente dele; os atores tick a tick e o fim da cena
IGUAIS com a torcida (3630 ticks), e com o treinador iguais até o fim de antes + 1,5 s; a saída no gol + 150 com o mesmo hash;
o cartão do autor sai antes do 1º corte (fica 3,4–3,7 s); a CPU do quadro da cena p95 1,10 × 1,20 ms (com × sem os cortes) e a
cena 0,19 × 0,22 ms/tick no navegador (Node: 0,07 ms/tick nos dois).

## 11. Cena de substituição e faixa ENTRA/SAI (`js/substituicao.js`, `render/placa-subst.js`, `main.js`, `hud.js`; pedido do dono de 12/10)

"Quando tiver substituição, quero que tenha a cena de substituição, só jogador saindo e entrando, e embaixo, no modelo, a
informação de quem entra e quem sai". O diagnóstico (versão antes desta entrega, `teste-substituicao` "antes"): na
simulação o reserva SURGIA a 0,03 m de onde o titular estava, no mesmo tick, ninguém cruzava a linha, cena 0 s; na tela, só
um aviso de texto ("sai Diego, entra Wallace", sem número nem time). Agora: uma cena de 5,0 s (1 par) ou 6,4 s (2 ou mais;
teto 6,5), pulável depois de 0,5 s, num mundo À PARTE (cópias, a MESMA locomoção do jogo) — a simulação só espera depois
do passo das trocas (hash igual) — e a faixa de TV embaixo com sigla, ▲ ENTRA número nome, ▼ SAI número nome.

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| IFAB, Regras do Jogo, Regra 3.3 (procedimento de substituição; theifab.com; thefa.com "Law 3 – The Players") | Quem é substituído sai pelo ponto mais perto da linha do contorno (salvo indicação do árbitro); o substituto entra só depois de ele sair, pela linha do meio-campo, com o sinal do árbitro, numa paralisação | `pontoDeSaida` (lateral ou linha de fundo, o mais perto; erro máx 0,19 m em 146 saídas); o reserva cruza com \|x\| ≤ 1 m só depois do par dele (`teste-substituicao` S2) |
| IFAB, "Changes to the Laws of the Game 2026/27" e o protocolo de substituição com tempo (Circular 34; Irish FA, julho de 2026) | A partir de 1/7/2026 quem sai tem 10 s depois da placa; passou disso, o substituto só entra na 1ª parada depois de 1 min; o motivo é o tempo perdido e o ritmo do jogo | Quem sai anda FIRME (2,2 m/s), já no 1º quadro do plano, a 3,0–3,6 m da linha: cruza em ~1,5 s; a cena inteira cabe em 5–6,5 s e o relógio da partida não perde nada (a cena é só desenho) |
| Premier League (19/07/2019, as mudanças da Regra 3 para 2019/20) | A saída pelo ponto mais perto começou para cortar a "caminhada até o banco" | O goleiro e quem está perto da linha de fundo saem por ela (nunca pela boca do gol: \|z\| ≥ 4,75 m) — o print `pc-subst-sai-goleiro` |
| IFAB Regra 6.2 / guia da FA para o quarto árbitro | O quarto árbitro ajuda no procedimento: confere o equipamento e mostra a placa no meio-campo | O quarto árbitro (id 203, kit dos árbitros) em (0; 35,6), com a placa no alto nas duas mãos (IK: `G_PLACA`), ao lado dos reservas que esperam na grama do lado de cá |
| Fabricantes de placas eletrônicas (Stramatel "Substitution player board"; Referee Store, placas UCL e Major League; Favero) | "RED = OUT, GREEN = IN": 2 dígitos de LED vermelhos para quem sai e 2 verdes para quem entra, legíveis de longe | A placa: caixa 0,58 × 0,38 m, dígitos de 7 segmentos (os apagados em cinza, como no LED), ▲ verde entra e ▼ vermelho sai; com vários pares troca a cada 0,8 s, o do humano primeiro (S8; no celular ≥ 40 px no plano ENTRA — `teste-substituicao-tela` T10) |
| Transmissão de TV (posições de câmera do futebol: câmeras de ala na beira do campo e a do banco) | O close de quem sai é feito da beira do campo; o banco e o quarto árbitro por uma câmera baixa | Plano SAI: câmera de ala FORA da linha, no rosto de quem sai (lente ≥ 2,5 m de todo ator, ninguém grande no quadro, nunca dentro de sólido); plano ENTRA: câmera baixa no gramado do lado de cá, pan do quarto árbitro para o reserva |
| Lower thirds (School of Motion, "Sports lower thirds"; Epidemic Sound; Riverside; Vimeo) | 3–6 (até 7) s na tela para dar tempo de ler; informação mínima, no terço de baixo, dentro da área segura | A faixa fica ≥ 4,0 s (também com a cena pulada aos 0,6 s), 2,5 s por par (1,8 com ≥ 4), teto 10 s; só sigla, ▲/▼, ENTRA/SAI, número e nome (a exceção do dono à regra "sem narração"); PC embaixo à esquerda, celular dentro da área segura, nada encosta no HUD (T8) |
| EA Forums, FC 26 ("Stupid substitution animation"; o fio do botão das substituições rápidas que é o mesmo do pular replay) | A animação de substituição "toma o lugar" do replay e os jogadores pedem um jeito de desligar; o mesmo botão que pula uma coisa dispara outra | Fila ÚNICA: gol → comemoração → replay INTEIRO → substituição → recomeço (a cena nunca rouba o replay, T5); pular só com um aperto NOVO depois de 0,5 s, e esse aperto nunca vira jogada (T4); opção "Substituição: ligada / só a faixa" no "Modo de jogo" |
| Squirrel Eiserloh, GDC 2016 — "Juicing Your Cameras With Math" (já em §2 e §10) | Corte não enjoa; travelling rápido sim | Câmera por CORTES entre os planos (SAI, SAI2, ENTRA) e corte SECO para a TV no fim; dentro do plano só o pan e o zoom do enquadramento |
| Craig Reynolds, GDC 1999 — "Steering Behaviors For Autonomous Characters" | Separação e desvio de obstáculos olhando à frente | `desviar()` para quem anda (reservas e quem sai) e separação a 0,55 m: nenhum par de corpos a < 0,5 m nas 49 paradas do canhão (S4) |
| O próprio jogo | `jogador.js` passoCorpo/passoPassada/passoPeDesenhado, `anim.js` pose, `comemoracao.js` criarAtor/gesto/maoEm, `estadio-forma.js` solidoEm, a régua do `teste-patinacao` | A cena usa a MESMA locomoção e a MESMA régua de pé plantado/pé no ar; os gestos (palmas de quem sai, troca de peso de quem espera, a placa no alto) por IK |

Medidas (Node, `tools/teste-substituicao.mjs`, canhão de 49 paradas — 8 sementes × lateral, escanteio, tiro de meta, tiro
livre, pênalti e gol + uma de 5 + 5): duração 5,00 s (1 par) e 6,40 s (2 a 10 pares); quem sai cruza a ≤ 0,19 m do ponto
mais perto, entre 1,40 e 3,67 s, nunca pela boca do gol, no 1º quadro a 2,20 m/s e 3,01–3,51 m da linha; reservas cruzam
com |x| ≤ 0,60 m, nunca antes do par; 0 NaN, ossos ±1,4 mm, pé plantado 0,000 m/s, pé no ar ≤ 0,90 do limite; corpos ≥
0,55 m; ninguém nas placas nem no gol; hash e rng iguais; 0 chamadas ao Math.random; 0,10 ms por tick de cena (CPU) e 1,8
ms para criar a cena; lente ≥ 2,79 m; o ator no quadro em 100% dos quadros (PC e celular) e os pés acima da faixa no
celular.

## 12. Área técnica e treinadores (`js/tecnicos.js`, `estadio-forma.js`, `render/campo.js`; pedido do dono de 12/10)

"Quero a área técnica e o treinador." Antes: nenhum técnico no estádio, nenhuma marcação na beira do campo. Agora: as duas
áreas técnicas desenhadas na malha das linhas (+0 chamadas) e os dois treinadores FICTÍCIOS (terno no mandante, agasalho
no visitante) andando com a MESMA locomoção do jogo num mundo à parte, só lendo a partida (o hash não muda).

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| IFAB, Leis do Jogo, Regra 1 ("The Technical Area") | A área vai 1 m além de cada lado dos assentos e, para a frente, até 1 m da linha lateral; demarcada; o técnico dá instruções de dentro dela, uma pessoa por vez | `ESTADIO.areaTecnica` derivada dos bancos (x ±4 a ±18) e do campo (frente a 1 m da lateral, fundo nas placas), linha de 0,12 m nos 3 lados abertos; o treinador nunca sai dela (`teste-tecnicos` T1, T2) |
| Bundesliga (fotos de transmissão: retângulo de giz) | A marcação é uma linha contínua, da largura das outras | Linha contínua, para dentro da área (como as linhas do campo) |
| Smith & Cushion (2006), "An investigation of the in-game behaviours of professional, top-level youth soccer coaches", J. Sports Sciences 24(4) | O silêncio (observar) é a maior categoria (~40% do jogo); instrução, elogio e incentivo vêm em rajadas curtas | 55–85% do tempo observando (posturas: braços cruzados, mãos na cintura, mão no queixo, mãos atrás, agachado raro); incentivo na bola recuperada e numa sequência de passes (T8) |
| Análise dos técnicos na Copa do Mundo de 2022 (contagem por minuto de jogo televisionado) | ~2 gestos táticos por minuto e ~0,7 emocionais | 1–2,5 instruções por minuto de bola rolando; reclamar/lamentar raros; nunca o mesmo (gesto, variante) duas vezes seguidas (T8) |
| Transmissões (Premier League, LaLiga): câmera principal alta do lado dos bancos | O banco fica embaixo da câmera principal; o técnico aparece quando a jogada vem para a lateral de cá | Recuo quando a bola vem para a linha de cá (z 39,2) e esquiva da bola e dos jogadores: ninguém tapa a TV (T11–T13); visíveis na TV do celular com o banco no quadro (`teste-tecnicos-tela` V1) |
| O próprio jogo | `jogador.js` passoCorpo/passoPassada/passoPeDesenhado, `anim.js` pose/ikBraco, gestos da comemoração (`comemoracao.js` maoEm) | Pé plantado sem patinar (T4), gestos por IK com os ossos do tamanho certo (T5), a troca de gesto comum com a mão ≤ 6,5 m/s no pico (`TECNICOS.maoPico`: a mistura cresce com a distância) e, quando a linha reta da mão passaria pela cabeça (das costas para as palmas no alto), um arco de 0,25 m pela frente (`TECNICOS.arcoMao`; antes a mão empurrada para fora da cabeça dava a volta nela de uma vez: 0,158 m num passo) |

Medidas (Node, `tools/teste-tecnicos.mjs`, 24 partidas de 2 × 4 min; navegador, `tools/teste-tecnicos-tela.mjs`, celular
844×390 Média): 0 passos fora da área em 1,5 milhão; pé plantado 0,0000 m/s; a mão ≤ 0,15 m por passo; olhando a bola com
mediana de 1°; reação ao gol em 0,27–0,38 s (mão acima da cabeça) e às mãos na cabeça em ≤ 0,42 s; 83% observando e 2,0
instruções por minuto; nunca entre a TV e a bola (0 passos); 8,9 µs por passo; a mão ≤ 0,142 m por passo (antes 0,158); visíveis em 20/20 instantes com o banco no
quadro; chamadas de desenho iguais com e sem eles (+2 bonecos de triângulos); CPU do quadro sem recuo.

## 13. 3ª e 4ª câmeras do replay do gol: 1ª pessoa do autor e visão do treinador (`js/render/replay-olhos.js`, `replay-roteiro.js`, `replay.js`; pedidos do dono de 12/10)

"Quero que tenha uma 3ª e uma 4ª câmera de replay, onde uma é a visão em 1ª pessoa do jogador fazendo o gol." "A 4ª pode ser
a visão do treinador, quero a área técnica e o treinador." O replay do gol fica: TV 1× → atrás do gol 0,5× → [lateral do
golaço] → 1ª PESSOA do autor 0,6× → VISÃO DO TREINADOR do time que marcou (o que ele vê → corte → ele reagindo) → [checagem
de posição legal]. Os planos de antes não mudam (orçamento próprio de ≤ 7 s; total ≤ 19 s, golaço 21).

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| Pozzo, Berthoz & Lefort (1990/1991), estabilização da cabeça e do olhar na locomoção humana (Exp. Brain Research) | Andando e correndo a cabeça sobe e desce 2–9 cm, mas o olhar fica estável: o cérebro compensa | O olho da 1ª pessoa SEM balanço: a altura é a média de um passo (0,33 s) e uma gaussiana de 0,22 s; o manequim balança até ±9 cm correndo e o olho fica ≤ 0,8 cm do próprio movimento lento (`teste-replay-anel` G6) |
| John Nesky (thatgamecompany), GDC 2014, "50 Game Camera Mistakes" (#41, #42, #44) | Nada de balançar a câmera na passada; não mudar o campo de visão dentro de um plano; o conforto é dado em graus horizontais | Campo de visão HORIZONTAL de 90° fixo na 1ª pessoa; teleobjetiva fixa na visão do treinador (o quadro de 30 m na distância do gol); sem zoom dentro do plano |
| Oculus/Meta, "VR Best Practices" (locomoção e conforto) | "Do not use head bobbing"; giros de câmera lentos e previsíveis; o horizonte nivelado | Rolagem sempre 0; o giro com LIMITE de 85°/s no tempo do replay (`limitarGiro`: ida e volta, a média — sem atraso — e gaussiana de 0,05 s): p95 ~80°/s, máximo ≤ 90°/s (antes do limite: p95 192°/s e picos de 1936°/s quando a bola passava embaixo do olho) |
| arXiv 1611.06292 (conforto em rotações de câmera virtual) | O que incomoda é a DURAÇÃO da mudança rápida, não o tamanho total | Giros curtos e lentos: o olhar desce para a bola de chute − 0,3 s a chute + 0,2 s e volta para o gol |
| Transmissão da UEFA: câmera 3 baixa (atrás dos bancos) | Teleobjetiva baixa na lateral do banco que pega a área inteira do gol | Parte 1 da visão do treinador: o olho na cabeça gravada dele, o olhar a meio caminho da bola e da boca do gol, a bola sempre no quadro (100%) e o giro ≤ 14°/s |
| Steadicam no gramado depois do gol (Premier League 2025/26; já em §10) | O plano de reação próximo e estável, com o banco e a torcida atrás | Parte 2: corte seco para uma câmera parada no gramado, ele INTEIRO no terço esquerdo (agora com os pés e o alto da cabeça da pose gravada: correndo, o pé da frente saía por baixo em 2% dos quadros), ninguém na frente, a lente fora dos sólidos |

Decisões medidas (antes → depois, `teste-replay-anel`: 14 partidas antes, 28 depois): a boca do gol no quadro 0,5 s antes do chute
0/18 → 34/34 (o olhar antes do chute ia na bola, 30° para baixo: no celular deitado o gol ficava acima do quadro; agora a
bola puxada 60% para o gol e no máximo 18° para baixo); a bola no quadro do chute ao gol 94% → 96,5%; o giro p95 196 → 80°/s
(máximo 1936 → 86°/s); o olho a ≤ 0,148 m do centro da cabeça (antes 0,25 m) e a ≤ 0,057 m do olho bruto na horizontal
(antes 0,215 m); a parte 2 do treinador com ele inteiro no quadro 98,4% → 100%; o pênalti com o goleiro no quadro. Uma meta mudou de forma: "≤ 6 cm do olho bruto"
vale na HORIZONTAL — com a passada de agora a cabeça oscila ±9 cm e um olho a ≤ 6 cm dela na vertical também balançaria;
a vertical fica presa pela cabeça (≤ 0,15 m) e pelo balanço (≤ 1 cm).

## 14. Cadeiras e degraus em 3D (item 69 da FILA, PR 1 de 4: a cadeira e o degrau; `js/render/cadeiras-dados.js`, `render/cadeiras3d.js`, `render/campo.js`, `render/estadio-real.js`, `render/estadio-generico.js`, `estadio-planta.js`, `estadio-generico.js`, `render/torcida-dados.js`)

Pedido do dono (29/10): "cadeiras parecidas com as reais e torcida 3D, em todos os estádios". Antes deste PR a cadeira
não tinha geometria em estádio nenhum: no Estádio Golaço a arquibancada era UMA rampa lisa com as cadeiras pintadas; no
Maracanã e nas 104 genéricas, a textura nas faixas do perfil, sem degrau. O PR 1 faz a CADEIRA e o DEGRAU; o torcedor 3D
(PR 2), o impostor/LOD da torcida (PR 3) e a calibração dos 523 estádios (PR 4) vêm depois.

**Fontes e o que foi aproveitado de cada uma**
- **FIFA Football Stadiums Guidelines (2022), §5.2 "Seating and standing areas"** (publications.fifa.com): "tread depths
  of the terracing should be 800mm (minimum), with seat centres at 500mm (minimum)"; passagem livre (clearway) mínima de
  400 mm na frente da cadeira; "a figure in the range of 28 seats between gangways is accepted as good practice
  internationally" (14 com uma escada só). → `CADEIRA.largura` 0,5 m, `CADEIRA.fileira` 0,8 m, `CADEIRA.entreEscadas` 28,
  `CADEIRA.passagem` 0,4 m; a fileira de cada planta curva sai da profundidade média ÷ 0,8 m e as cadeiras por gomo de
  floor(comprimento ÷ 0,5 m) (nunca mais de 28).
- **Guide to Safety at Sports Grounds ("Green Guide", 6ª ed., 2018; SGSA)**: largura recomendada de 500 mm (460 mínima),
  fileira recomendada de 800 mm (§12.12; 700 mínima), o caimento de uma arquibancada de cadeiras não passa de 34°
  (o valor citado nos manuais de estádio a partir dele); **SGSA SG02**: escada radial de 1,2 m. → `CADEIRA.caimentoMax` 34°
  (o Golaço tem 31–32°, o Maracanã ≤ 26°; nas genéricas a forma da pesquisa às vezes passa — o PR 4 calibra) e a escada:
  o Golaço tem 1,0 m (2 células de 0,5 m: mudar mexeria na textura e na torcida inteiras), a genérica 1,2 m, o Maracanã a
  da textura aprovada nas rodadas da prévia (8% do gomo: 0,59 m na 1ª fileira, ~1,1 m na última) — anotado para o PR 4.
- **UEFA Stadium Infrastructure Regulations / CAF Stadium Regulations**: as cadeiras individuais, fixas no piso, com
  encosto de no mínimo 30 cm medido a partir do assento. → `CADEIRA.assento.encosto` 0,36 m e o teste C7 (≥ 0,30 m).
- **OMSI, "How to choose stadium seating" (fabricante, 2026)**: assento de 45–50 cm de largura, 38–40 cm de fundo, encosto
  de 35–40 cm, distância entre encostos ≥ 80–85 cm, mecanismo rebatível por mola em quase toda cadeira moderna. →
  `CADEIRA.assento` {largura 0,46, fundo 0,40, altura 0,43, encosto 0,36}: a concha do assento (as bordas de lado mais altas
  que o meio), o lábio da frente, o encosto em concha (as bordas 3 cm para a frente) e inclinado para trás, o pé no meio —
  18 triângulos (`geometriaCadeira`); o centro do assento a 64% do piso (o encosto encostado no espelho de trás, a passagem
  de 0,33 m na frente do assento rebaixado).
- **three.js 0.170 — InstancedMesh** (docs): `count`, `setMatrixAt`/`instanceColor` com `needsUpdate`, e "the engine
  automatically computes the bounding sphere when needed ... you may need to recompute it if an instance is transformed".
  → uma malha instanciada só (1 chamada de desenho) com as matrizes e as cores escritas SÓ quando a escolha dos blocos
  muda; `frustumCulled = false` (a escolha já é pelo cone da câmera: a esfera não precisa ser refeita).
- **three.js 0.170 — LOD** (docs): `addLevel(object, distance, hysteresis)` — "threshold used to avoid flickering at LOD
  boundaries, as a fraction of distance". → a MESMA ideia na escolha dos blocos (entra com a cadeira ≥ 10 px, sai abaixo
  de 7,5 px) e no degrau das plantas curvas (a malha em escada entra a < 42 m da caixa do setor e sai além de 50 m), sem
  o objeto LOD (a escolha é por bloco e pelos px na tela, não pela distância ao centro do objeto).
- **GPU Gems 3, cap. 2 "Animated Crowd Rendering"** (NVIDIA) e **Millán & Rudomín, "Impostors, pseudo-instancing and image
  maps for GPU crowd rendering"**: multidão com instâncias e nível de detalhe pela distância (geometria perto, imagem
  longe). → a cadeira em geometria só nos blocos perto da câmera e, longe, a TEXTURA da mesma grade (o "impostor" da
  arquibancada). O impostor do torcedor fica para o PR 3.

**O que mudou (decisões)**
- **A grade é a fonte única** (`cadeiras-dados.js`, puro): do Estádio Golaço (`gradeGolaco`: as 36 × 250 células de 0,5 m
  de antes, a escada a cada 26 — a capacidade continua 29,6 mil) e das plantas curvas (`criarGradeAnel`: fileiras de ~0,8 m
  pela profundidade média, cadeiras de ≥ 0,5 m em cada metade de ladrilho da textura; no Maracanã o u da textura passou a
  ser o ARCO no meio da profundidade, não o ângulo — por ângulo a cadeira da frente dos lados tinha 0,36 m e a dos fundos
  0,77 m; agora p1–p99 0,43–0,59 m, e as 60 escadas ficam a distâncias iguais na volta). A textura pinta CADA fileira da
  grade em duas faixas — o PISO (o assento visto de cima) e o ESPELHO (o encosto visto de frente) —, as duas na cor da
  cadeira: de longe a fração de cor é a mesma de qualquer ângulo (na TV do celular a média de cor da arquibancada de lá
  mudou < 2 níveis de 255).
- **O degrau em geometria**: no Golaço as arquibancadas são retas e cada fileira vira um piso e um espelho (~1 mil
  triângulos a mais nas 4); nas curvas cada setor tem DUAS malhas — a lisa de antes (agora passando pelos assentos, para o
  torcedor sentado no piso ficar em cima dela) e a em escada (com as colunas da curva: ~11–16 mil triângulos por setor) —
  e a em escada só entra perto da câmera (a < 42 m, a mesma distância máxima da cadeira 3D: com 52 m o pré-jogo do San
  Siro passava da meta de 130 mil triângulos no celular) e nunca na câmera de jogo (a TV fica sempre na lisa: com a bola
  perto de um gol ela chegava perto do fundo e o San Siro pagava +13 mil triângulos na TV do celular; o plano aéreo e a
  fachada do pré-jogo ficam na lisa pela distância).
- **A torcida senta na grade**: cada torcedor é uma cadeira da grade (o piso do degrau, o centro do assento; um por
  cadeira); no Golaço os mesmos sorteios e a mesma quantidade de antes (só o lugar mudou: ~0,26 m mais baixo, no piso);
  no Maracanã o lado de baixo em todas as fileiras e o de cima em uma sim, uma não (o torcedor maior vale 2).
- **A cadeira 3D de perto** (`cadeiras3d.js`, SOB DEMANDA): por BLOCO (a faixa entre duas escadas × 4 fileiras), pelos px
  da cadeira na tela (0,5 m · altura da tela ÷ (2 · d · tan(fov/2))), com histerese, até `CADEIRAS3D.teto` cadeiras (Baixa
  0, Média 320, Alta 3.072) e 20 blocos; dentro de um bloco em 3D o material das arquibancadas troca a pintura pelo
  concreto do degrau (uma caixa orientada por bloco no shader: `UNIFORMS_PERTO`), e o lado de cá sai junto com a câmera
  de TV dentro dele.

## 15. O torcedor 3D (item 69 da FILA, PR 2 de 4; `js/render/torcedor-pose.js`, `torcedor-dados.js`, `torcedor3d.js`, `torcida.js`, `cadeiras3d.js`; `tools/torcedor/`)

Pedido do dono (29/10): "torcida 3D, em todos os estádios"; aval de 31/10 ("68, 69 é 70 faz") com as recomendações do
"Depende do dono" 11: a Baixa sem bonecos 3D, a Média só perto da câmera, a Alta mais longe. Até aqui o torcedor era só um
QUADRO de 2 triângulos virado para a câmera (um atlas SDF de 8 poses); o PR 1 sentou cada um numa cadeira da grade e pôs a
cadeira 3D nos blocos de perto. Este PR põe um CORPO 3D nessas cadeiras de perto, com a mesma pose do quadro.

**Fontes e o que foi aproveitado de cada uma**
- **SideFX Labs, "Vertex Animation Textures" 3.0/3.1 (Houdini)** (sidefx.com/docs/houdini/nodes/out/labs--vertex_animation_
  textures-3.0): no modo de corpo mole o exportador grava a POSIÇÃO de cada vértice em cada quadro numa textura e a rotação
  (ou a normal, comprimida no alfa) noutra, com opção de 16/32 bits em ponto flutuante ("HDR") e o conselho de não fazer
  texturas compridas e baixas demais. → a VAT daqui (`vatDados`) é uma textura RGBA float (32 bits: a GPU lê com
  `texelFetch`, sem filtro, e o JS faz a mesma conta bit a bit) com a posição e a normal de cada vértice em duas linhas por
  pose; são só 8 "quadros" (as 8 poses) e 4 malhas: 235 × 64 texels (~235 KB na GPU).
- **Epic, "AnimToTexture" (Unreal 5.1, a multidão do City Sample)** (dev.epicgames.com, "Baking out vertex animation in
  editor with AnimToTexture"): o modo VÉRTICE grava a posição de cada vértice e capta qualquer deformação, ao preço de mais
  textura e de cada malha ser assada à parte; o modo OSSO guarda os ossos (menos memória, reaproveitável); a malha animada
  vai numa Instanced Static Mesh com dados por instância (`PerInstanceCustomData`) para cada um se mexer diferente. → o modo
  vértice (as poses são poucas e as malhas pequenas: 55 KB no arquivo) e os dados por instância (as cores, as sementes e a
  cadeira de cada torcedor) numa `InstancedBufferGeometry` por malha.
- **NVIDIA, GPU Gems 3, cap. 2 "Animated Crowd Rendering"** (Dudash): a multidão inteira por instâncias com a animação lida
  de textura no vertex shader, variação por instância (cor, animação) e nível de detalhe por malhas diferentes. → as cores
  do torcedor (camisa, pele, cabelo — as do quadro) e a semente por instância, a REGIÃO de cor por vértice (camisa, pele,
  cabelo, calça, sapato, acento) e dois níveis (~300 e ~125 triângulos) em malhas separadas.
- **Millán & Rudomín, "Impostors, pseudo-instancing and image maps for GPU crowd rendering"** e a discussão da Unity
  "How to treat huge amount of Stadium Crowds" (discussions.unity.com): geometria perto, impostor (imagem) longe, escolhidos
  por um mapa de nível de detalhe; o **PopcornFX "Stadium Crowd using Skeletal Mesh particles"**: a troca pela distância vai
  das malhas 3D até impostores 2D. → o torcedor 3D só nas fileiras de perto (pelos px da cadeira na tela) e o QUADRO de hoje
  como o impostor no resto; o impostor octaédrico assado na carga é o PR 3.
- **Gonzalez-Franco et al., "The Rocketbox Library and the Utility of Freely Available Rigged Avatars" (Frontiers in
  Virtual Reality, 2020)** e o repositório microsoft/Microsoft-Rocketbox (MIT): 115 avatares com o esqueleto do Biped e as
  texturas. → `Adults/Male_Adult_16` e `Adults/Female_Adult_17` (camiseta e jeans: a camiseta vira a camisa do time) pela
  mesma cadeia do corpo dos jogadores (`tools/humano`: os 22 ossos do jogo, os pesos somados no ancestral).
- **Blender 4.5, modificador Decimate (Collapse)** (docs.blender.org): redução por colapso de arestas, simetria em x e um
  grupo de vértices que diz onde reduzir (invertido: protege). → o nível 0 direto da malha original e o nível 1 a partir do
  nível 0 com o joelho e o cotovelo protegidos (da original, o anel do joelho tinha dezenas de vértices e o Decimate parava
  em ~250 triângulos; sem proteção a perna do nível 1 virava um tubo reto que não dobrava no sentado).
- **three.js 0.170** (docs): `InstancedBufferGeometry`/`InstancedBufferAttribute` (`instanceCount`, `setUsage(Dynamic
  DrawUsage)`, `addUpdateRange` — sobe só o pedaço escrito), `DataTexture` com `FloatType` e `NearestFilter`, `ShaderMaterial`
  em GLSL ES 3.0 (`gl_VertexID`, `texelFetch`) com `UniformsLib.fog`. → uma malha por (variação, nível), o vértice achado pelo
  `gl_VertexID` (sem um 2º UV), os uniforms do ânimo COMPARTILHADOS com o material da torcida (os mesmos objetos).
- **FIFA/Green Guide/OMSI** (§14): o assento a 0,43 m, a fileira de 0,8 m, a passagem livre ≥ 0,4 m na frente. → sentado,
  as nádegas no assento, as costas na frente do encosto e os pés no piso da fileira; de pé, os pés na passagem (entre o lábio
  do assento e o bico do degrau).

**O que mudou (decisões)**
- **A mesma pose no quadro e no 3D**: a conta da pose saiu do vertex shader da torcida para `torcedor-pose.js ESTADO_GLSL`
  (a regra `POSE_REGRA`, a ola, o bandeirão aberto, o pulo e o balanço) e os DOIS shaders a incluem, com o mesmo lugar e as
  mesmas sementes; o 3D usa os mesmos uniforms da torcida. `estadoTorcedor()` é a conta em JS; a GPU = JS no `teste-estadio`
  9 (4096 torcedores com a ola e os dois bandeirões; a VAT em 4 malhas × 4096 vértices nas 8 poses).
- **As 8 poses** postas por cinemática (direta na coluna, inversa de 2 ossos nos braços e pernas, alvos pelas juntas do
  próprio avatar) e assadas por mistura linear dos pesos: sentado com as mãos nas coxas ou batendo palmas; de pé com os
  braços soltos, batendo palmas, em V, um braço erguido, o cachecol aberto acima da cabeça (a faixa entre as mãos, na cor
  do time; fechada num ponto nas outras poses) e as mãos na cabeça. Quem está sentado não pula (o quadro sobe junto da ola;
  o 3D sairia do assento); a escala do quadro (até 2 no anel de cima do Maracanã) fica entre 0,94 e 1,06 e escala em volta
  do assento (sentado) ou do piso (de pé).
- **A unidade é a FILEIRA do bloco**: o bloco inteiro (24 cadeiras × 4 fileiras, ~93 torcedores na frente) não cabia nos
  9 mil triângulos da Média nem no nível 1; por fileira, a Média mostra 1–3 fileiras (as de mais px) e a Alta até ~1.200
  torcedores. Teto em TRIÂNGULOS (o orçamento do celular é em triângulos), histerese na entrada e no nível 0.
- **O quadro de quem está em 3D sai** por um byte por instância (`aOculto`), escrito só quando a escolha muda.
- **Custo** (tools/medir-cadeiras.mjs, antes = a base do PR 1, depois = este PR, padrão, Maracanã, Aflitos e San Siro): na
  TV nada muda (celular 29 chamadas e 99,8 mil triângulos no padrão, igual; nenhum torcedor 3D em 20 instantes do jogo no
  `teste-estadio`); o pior plano do pré-jogo no celular fica IGUAL nos 4 estádios (padrão 40/127,8 mil, Maracanã 38/125,3
  mil, Aflitos 37/99,8 mil, San Siro 37/123,6 mil: são os planos aéreos, sem 3D) — o 3D aparece no plano do lado de lá
  (24–58 torcedores, 20–26 chamadas, ≤ 113 mil) e no alto (Aflitos e San Siro, ≤ 33 chamadas, ≤ 104 mil); nas câmeras de
  perto do celular, +2 a +4 chamadas e +2 a +9 mil triângulos (17–70 torcedores); no PC Alta, até ~1.250 torcedores com
  +2 a +4 chamadas e até +160 mil triângulos (o padrão de perto passa de ~225 para ~383 mil). Baixa: nada (o modelo nem é
  baixado). O que baixa sob demanda: o modelo 55 KB + os módulos 26 KB.

**O orçamento de triângulos por quadro do 3D de perto** (31/10, depois do PR 2 juntar a main com o PR 1: o
`teste-cenas-tela` F8 reprovou — o plano do placar do pós-jogo no celular Média com 30 chamadas e 137 mil triângulos, meta
≤ 130 mil; antes do item 69 eram 27/122 mil, com o PR 1 28/128 mil). Os tetos FIXOS por qualidade (o PR 1 baixou o das
cadeiras da Média de 480 para 320 por causa do mesmo plano) só valem para um plano: o resto do quadro (jogadores, a torcida
em quadros, o estádio, o corpo novo) muda de plano para plano e de estádio para estádio. Pedido: um orçamento por quadro
que garanta o teto do celular em QUALQUER plano e estádio.
- **Funkhouser & Séquin, "Adaptive Display Algorithm for Interactive Frame Rates During Visualization of Complex Virtual
  Environments" (SIGGRAPH 1993)**: a cada quadro escolhe o nível de detalhe de cada objeto por custo × benefício dentro de
  um orçamento; o algoritmo PREDITIVO (o custo do quadro estimado antes de desenhar) não oscila como o REATIVO (que só olha
  o quadro anterior). → a parte do 3D de perto é preditiva (os triângulos dele se sabem antes de desenhar: 18 por cadeira,
  ~306/~128 por torcedor nos níveis 0/1) e só o RESTO do quadro, que ele não controla, vem do desenho anterior
  (`renderer.info.render.triangles` menos o que o próprio 3D de perto pôs nele); o benefício são os px na tela.
- **Epic, Animation Budget Allocator (plugin do Unreal Engine 4.24+)**: um orçamento fixo por plataforma (ms do game
  thread) e, quando não cabe tudo, o corte pela SIGNIFICÂNCIA — os mais perto e importantes na taxa cheia, os outros
  reduzidos —, com o gasto do quadro anterior informado ao alocador. → o alvo por qualidade (Baixa 0, Média 127,5 mil, Alta
  400 mil) e a ordem pela importância: as PESSOAS antes das cadeiras (com o torcedor sentado, a cadeira de baixo dele quase
  não aparece) e, entre elas, as fileiras de mais px; quando não cabe, o nível 1 antes de tirar a fileira.
- **Luebke et al., "Level of Detail for 3D Graphics" (Morgan Kaufmann, 2003)**, a histerese na troca de nível de detalhe
  (um limiar só faz o objeto piscar na borda) → só DESCE quando o que está desenhado passa do orçamento; SOBE só abaixo do
  orçamento − 2 mil e uma unidade inteira por quadro (a fileira, o nível 0 ou o bloco).
- **Smith & Henderson, "Edit Blindness: The relationship between attention and global change blindness in dynamic scenes"
  (Journal of Eye Movement Research, 2008)** e **Shimamura et al., "How Attention Is Driven by Film Edits: A Multimodal
  Experience" (Psychology of Aesthetics, Creativity, and the Arts, 2015**, sobre como o corte conduz a atenção): um quarto dos
  cortes entre dois pontos de vista da mesma cena passa sem ser notado (um terço com movimento junto). → no CORTE
  de câmera o resto de antes não vale: o quadro do corte vai sem 3D de perto (o resto da câmera nova é medido nele) e o
  seguinte faz a escolha inteira de uma vez, sem histerese — a troca fica colada no corte, onde a imagem inteira já muda.
- **Como ficou** (`render/cadeiras-dados.js` `ORCAMENTO3D`, `corteDeCamera`, `orcamentoPerto`, `criarOrcamento3D` — puros;
  `render/cadeiras3d.js` aplica; `torcedor3d.js` diz o que QUER e desenha o que o orçamento der): alvo − resto por quadro;
  as fileiras do torcedor 3D com o bloco de cadeiras delas, as de mais px primeiro (no nível 1 se o 0 não couber), depois os
  blocos sem ninguém; desce só estourando, sobe 1 unidade por quadro com 2 mil de folga; o corte (outra câmera, a TV, pulo
  > 2,5 m, giro > 25°, zoom > 20%) com 1 quadro sem 3D de perto; a troca de qualidade espera a medida da nova; o modelo do
  torcedor que chega replaneja tudo (senão as cadeiras que já ocupam o orçamento não dariam lugar às pessoas). A Média ficou
  em 127,5 mil (130 menos a variação do resto de um quadro para o outro); a Alta em 400 mil, o que o PC já desenha (o pior
  medido: 390 mil no pré-jogo do padrão, 384 mil de perto) — ela não corta nada nos planos medidos e só segura um caso pior.
- **Medido** (antes = o PR 2 sem o orçamento, depois = com ele; `teste-cenas-tela`, `teste-prejogo`, `tools/medir-cadeiras.mjs`
  com o padrão, o Maracanã, os Aflitos e o San Siro): o plano do PLACAR do pós-jogo (F8, celular Média) 137 → 125 mil
  triângulos (30 chamadas nos dois) — o 3D de perto de 288 cadeiras + 69 torcedores para 96 + 9 (o resto do plano é ~123
  mil: sobram ~2,9 mil para o 3D). O resto não mudou: o cartão (C8) no pior plano 115 mil (282 cadeiras + 65 torcedores, o
  túnel do vermelho), o corpo novo (F9) 106 mil, o pré-jogo do celular 127,8 mil no padrão (planos sem 3D), 125,3 no
  Maracanã, 99,8 nos Aflitos, 123,6 no San Siro; as 24 câmeras de perto do celular com o mesmo 3D (o resto delas fica entre
  53 e 109 mil e o orçamento entre 18 e 75 mil: sobra para todo o 3D que os tetos deixam, até 15 mil; só o San Siro atrás
  muda de 297 para 300 cadeiras, pela ordem da escolha de uma vez depois do corte); no PC o pré-jogo dos 4 estádios
  igual e as câmeras de perto iguais menos 3 com a mesma diferença da escolha de uma vez (padrão atrás 1.920 → 1.872
  cadeiras, Aflitos atrás 696 + 378 → 704 + 408, San Siro atrás 508 + 154 → 516 + 153); o pior do PC, 390 mil, com até
  1.920 cadeiras + 1.249 torcedores. Na TV de jogo, nenhum 3D de perto (gasto 0 em 20 instantes, `teste-estadio` 14c).
  O pré-jogo completo do padrão QUADRO A QUADRO no celular Média (2.448 quadros a 30 qps): o pior 128,0 mil (o geral, sem
  3D), com 3D de perto em 401 quadros e o pior deles 110,6 mil (a entrada), 0 quadro acima de 130 mil. A maior subida do
  resto de um quadro para o outro sem corte foi 4,7 mil (a organizada, com 20 mil de folga): a folga de um quadro é a do
  alvo (2,5 mil) mais a da subida (2 mil) — com o resto colado no alvo e um salto maior que 4,5 mil, um quadro pode passar
  dos 130 mil até a descida do quadro seguinte (não visto nas cenas medidas).

## 16. O impostor octaédrico da torcida e a densidade real perto (item 69 da FILA, PR 3 de 4; `js/render/impostor-dados.js`, `impostor.js`, `torcida.js`, `torcedor3d.js`, `cadeiras3d.js`)

Pedido do dono (29/10): "cadeiras parecidas com as reais e torcida 3D, em todos os estádios"; plano do PR 3 na FILA: "LOD:
impostor octaédrico assado NA CARGA a partir do 3D, no lugar do atlas SDF; a escolha é por bloco, pelos px na tela, com
histerese e teto; perto da câmera, densidade real (1 por cadeira)". Até aqui o torcedor que não era 3D era um QUADRO tirado
de um atlas SDF desenhado por código: 3 cores chapadas (camisa, pele, cabelo/calça), a luz do setor inteiro e sempre virado
para a lente (de lado, todos olhavam a câmera, não o campo). Perto, nos genéricos grandes, um quadro valia até 3,5 lugares
e as cadeiras 3D mostravam os vazios.

**Fontes e o que foi aproveitado de cada uma**
- **Ryan Brucks, "Octahedral Impostors" (shaderbits.com, 18/03/2018; o Impostor Baker do Fortnite)**: as fotos do objeto
  tiradas dos VÉRTICES de uma grade virtual sobre um octaedro ("each vertex on the grid will become a rendered frame"); o
  HEMI-octaedro dobra a resolução quando a vista nunca vem de baixo; a foto mais perto num sprite "gira loucamente" e estala
  — a mistura das 3 fotos do triângulo da grade (o quadrado em que a direção cai e a diagonal que troca o vizinho da direita
  pelo de baixo; na foto exata ela pesa 1) tira o estalo; a "projeção virtual" das 3 fotos é feita no VERTEX shader (o
  sprite comum, sem UV); 8 × 8 fotos para as árvores pequenas do Fortnite, 12 × 12 para as grandes; no celular, atlas de
  1024; o recorte do sprite pela união do alfa de todas as fotos. → `impostor-dados.js` (`codificar`/`decodificar`,
  `quadros` com os mesmos pesos, `reprojetar`, `IMPOSTOR_GLSL`; tudo no vertex shader: o fragment shader só lê 3 fotos e
  mistura); 6 × 6 fotos na Média (o celular: atlas de 480 × 768) e 8 × 8 na Alta (896 × 1408); o quadro do torcedor é o
  RETÂNGULO da união da figura em todas as fotos (mais 1,5 texel de margem), não o círculo da esfera. Não aproveitado: a
  profundidade (o "pixel depth offset" e o paralaxe — caros no celular e o próprio autor diz que só ficam bons com muito
  mais fotos); no lugar dela o canal guarda a ALTURA do pixel (a sombra da fileira da frente nas pernas).
- **O polo inclinado (decisão nossa a partir do hemi-octaedro do Brucks)**: o hemisfério de cima (o das árvores) deixa de
  fora as câmeras que olham a torcida DE BAIXO — a do gol (−22° nas fileiras de cima atrás dele), as de perto da beira do
  campo (até ~−40°). A torcida nunca é vista de baixo E de trás (seria de dentro da arquibancada), então o polo do mapa vai
  inclinado 45° da vertical para a frente (`IMPOSTOR.inclinacao`): de frente o mapa vai de 45° abaixo até em cima, de lado
  do horizonte para cima, por trás de 45° para cima (o aéreo do pré-jogo); fora dele, a borda (o horizonte inclinado).
  `teste-torcida` H2 confere as 6 câmeras do jogo dentro do mapa; com o polo para cima (mutação M1) a do gol cai fora.
- **Dobbyn, Hamill, O'Conor & O'Sullivan, "Geopostors: a real-time geometry/impostor crowd rendering system" (ACM I3D 2005 /
  TOG)**: a multidão híbrida — o corpo 3D perto, o impostor longe — trocando quando o PIXEL do impostor fica do tamanho do
  TEXEL (1:1: mais perto, o impostor estica e borra); a imagem de cada foto guarda a NORMAL "with respect to the camera"
  (a luz dinâmica) e um ID de MATERIAL no alfa (a cor de cada um por região: roupa, pele, cabelo); 17 × 8 vistas; as
  posições dos vértices de cada quadro pré-calculadas (o que a nossa VAT do PR 2 faz). → cada foto guarda os PESOS das
  regiões (camisa, pele, cabelo, calça; o resto é o tênis ou o cachecol — pesos, não IDs: a média do mipmap continua
  certa) e a normal no espaço da foto, e o fragment shader faz a MESMA luz do torcedor 3D (0,6 + 0,44·N·L do sol de dia;
  0,33 + 0,17·(0,5 + 0,5·n.y) dos refletores à noite; a fileira da frente escurecendo as pernas; a luz falsa dos
  sinalizadores) com as cores de cada torcedor (as do quadro; a calça e o tênis pela semente, como no 3D). A troca 1:1
  vale na Alta (a foto tem ~27 px/m sentado e o 3D entra com a cadeira a 10 px = 20 px/m); na Média a foto é menor (18–20
  px/m, o atlas do celular) e o 3D só entra a 14 px (28 px/m, o orçamento de triângulos manda): o impostor estica até ~1,5×
  nas fileiras logo antes do 3D (anotado).
- **three.js forum, "A forest of octahedral impostors" (agargaro, 2025; a biblioteca octahedral-impostor com o
  InstancedMesh2) e as respostas de Usnul (o Meep Engine)**: o hemi-octaedro como opção (`useHemiOctahedron`), os 3 sprites
  escolhidos no vertex shader, o recorte pelo alfa (`alphaClamp` 0,45) e, para o mipmap, as MARGENS em volta de cada foto
  ("margins to support mipmaps without bleeding"); um polígono justo em volta das fotos tira ~30% dos pixels. → a margem de
  1,5 texel, o mipmap só até o nível 1 e feito DENTRO de cada foto (a média 2 × 2: as fotos têm lado par; o nível 2
  misturaria fotos vizinhas) — a textura imutável com 2 níveis (`mipmaps` com 2 entradas: o three.js 0.170 cria o
  `texStorage2D` com `mipmaps.length` níveis, conferido no código dele); o recorte em 0,5 (o do quadro SDF); o retângulo
  justo da figura (não o polígono: 2 triângulos, o mesmo quadro de hoje).
- **Unity, Industry Toolkit "Bake Impostor"** (docs.unity3d.com): o hemi-octaedro "when users can't view the model from
  below". → o mesmo motivo, com o polo inclinado.
- **Funkhouser & Séquin (1993), Luebke et al. (2003)** (já no §15): a histerese na troca e o custo × benefício por
  orçamento. → a escolha por BLOCO entra com a cadeira a ≥ `pxEntra` e sai abaixo de `pxSai`; o teto de torcedores em
  impostor por qualidade (o custo é por PIXEL: 6 leituras de textura contra 1 do quadro — os triângulos não mudam); quem já
  estava vale 20% mais no teto.

**O que mudou (decisões)**
- **Assado na carga, na CPU**: o atlas é o torcedor 3D do PR 2 (o nível 0, ~300 triângulos, as 8 poses da VAT; homem e
  mulher = 16 objetos) rasterizado em JS (2 × 2 amostras por pixel, teste de profundidade, a normal interpolada e virada
  para a câmera) — o mesmo resultado bit a bit no Node e no navegador, testável no `teste-torcida` sem GPU, sem estado do
  WebGL nem leitura de volta. Em fatias de até ~15 ms no tempo ocioso (`requestIdleCallback`; o 1º quadro não espera):
  ~120–150 ms de CPU na Média e ~300 ms na Alta (Node, esta máquina). Fora do download inicial (vem com as cadeiras 3D,
  sob demanda) e só depois do modelo do torcedor (que já não baixa na Baixa).
- **O mesmo quadro, o mesmo grupo, a mesma pose**: o impostor é um ramo do programa da torcida (`torcida.js shaders(imp)`):
  cada torcedor tem um byte `aLod` (0 o quadro SDF, 1 o impostor) e o rumo da cadeira (`aRumo`, 2 bytes); o grupo
  (o lado de lá, os fundos, o lado de cá) só troca para o programa de dois ramos com alguém em impostor — sem ninguém, o
  programa de hoje (na TV do celular, sempre). A pose, o pulo, o balanço, a ola e o bandeirão são o MESMO `ESTADO_GLSL`.
  Nenhum triângulo nem chamada a mais (o mesmo `instanceCount`).
- **A escolha por bloco**: os blocos da grade das cadeiras (o mesmo bloco das cadeiras 3D); cada torcedor no bloco da sua
  cadeira pela caixa do bloco (`blocosDosTorcedores`; o rumo também vem dele). Baixa: nada (o atlas nem é assado). Média:
  impostor com a cadeira a ≥ 6 px (sai a 5), até 6 mil torcedores, só FORA da TV de jogo (replays, comemoração, cartão,
  pré-jogo, cenas). Alta: ≥ 4 px (sai a 3,3), até 60 mil, também na TV.
- **A densidade real perto** (`preencherBloco`): nos blocos das cadeiras 3D do quadro (os do orçamento do PR 2) cada cadeira
  ocupada tem gente — a ocupação é o público do pedido do TM × 96%; entram primeiro os torcedores da própria torcida de nível
  acima da qualidade sentados nas cadeiras vazias e, se faltar, gente nova só nas cadeiras com alguém a até 1–4 cadeiras na
  fileira dela ou nas vizinhas (os vazios de propósito — a divisa da visitante, as fileiras debaixo da cobertura, os
  vomitórios, as manchas do Maracanã — ficam vazios), com o time, o setor e a organizada do vizinho e as cores de outros do
  bloco. As fileiras em 3D desenham essas pessoas em 3D; as outras fileiras dos blocos vão para a malha PERTO da torcida (o
  impostor, ou o quadro sem ele, na escala de verdade: 0,94–1,06); os desenhados desses blocos saem do quadro (o `aOculto`
  do PR 2). O orçamento de triângulos do PR 2 conta 2 triângulos por pessoa da malha perto (`gasto.perto`; a cadeira do
  plano custa 18 + 2).
- **Cair sempre para o que funciona**: a Baixa, sem o modelo (a rede), o assamento que falhou e o programa que não compila
  (a torcida confere os programas do renderizador no quadro seguinte à pré-carga: `diagnostics.runnable` falso) = o quadro
  SDF de hoje, para sempre naquela página (`teste-estadio` 14e e 15).
- **Medido** (antes = a main 5e2ecd16, depois = este PR; `tools/medir-cadeiras.mjs --tm`, a mesma página, a mesma semente;
  `teste-prejogo`; o tempo por plano com `desenhar` + a leitura de 1 px, no Chromium sem GPU — o SwiftShader desenha na CPU,
  então o custo por PIXEL do impostor aparece, exagerado: a leitura de textura dele é cara):
  - **TV de jogo**: celular Média IGUAL nos 4 estádios (padrão 29 chamadas / 99,8 mil triângulos, Maracanã 28/78,4, Aflitos
    27/67,9, San Siro 28/77,4; nenhum torcedor em impostor, o programa de hoje; ~255–290 ms no SwiftShader nos dois); PC Alta
    igual em chamadas e triângulos (29/192,0 mil no padrão) com ~5,9 mil torcedores em impostor (SwiftShader 412–434 → 460–504 ms).
  - **Pior plano do pré-jogo no celular Média**: IGUAL (padrão 40/127,8 mil, Maracanã 38/125,3, Aflitos 37/99,8, San Siro
    37/123,6 — os planos aéreos, sem 3D nem impostor); o impostor aparece na entrada, na organizada, no lado de lá e nos
    visitantes (até ~2,7 mil torcedores no padrão), sem triângulo nem chamada a mais.
  - **Câmeras de perto do celular**: +1 chamada (a malha perto, só com alguém nela) e +0,4 a +2,1 mil triângulos (as pessoas da
    densidade real: 2 por pessoa na malha perto e mais gente nas fileiras em 3D — no San Siro do lado 56 → 70 em 3D), dentro do
    orçamento de cada quadro (padrão: gol 20/92,0 → 21/92,6 mil, atrás 25/111,6 → 26/112,1, lado 24/110,3 → 25/110,8, frente
    23/101,8 → 24/102,3); 1,8–2,9 mil torcedores em impostor no padrão, 0,3–1 mil no Maracanã e nos genéricos. No SwiftShader
    esses planos ficam +30 a +80% mais lentos (gol 292 → 383 ms, frente 389 → 708; o recorte pela cobertura antes da 2ª
    textura e o peso mínimo de 0,04 tiraram ~13% disso).
  - **Câmeras de perto do PC**: +1 chamada e, com a densidade real, mais gente em 3D nos genéricos e no Maracanã (San Siro de
    frente 104 → 387 torcedores 3D, 122,0 → 205,6 mil triângulos; Maracanã de frente 385 → 826, 173,2 → 257,3 mil), sempre
    abaixo do alvo de 400 mil; no padrão +0,2 a +1,5 mil (gol 367,1 → 368,6, atrás 382,0 → 382,1).
  - **O assamento**: Média 6 × 6 fotos de 20 × 32 em ~130 ms de CPU, Alta 8 × 8 de 28 × 44 em ~330 ms (no navegador desta
    máquina, em fatias no tempo ocioso; pronto ~1 s depois do modelo); na GPU ~3,5 MB (Média) e ~12 MB (Alta); fora do
    download inicial (folga do `teste-carga` 1014,7 KB).

## 17. Os 523 estádios: escadas, caimento, fileiras, capacidade e a torcida (item 69 da FILA, PR 4 de 4; `js/estadio-generico.js`, `render/cadeiras-dados.js`, `render/estadio-generico.js`, `render/campo.js`, `render/torcida-dados.js`, `render/torcida.js`, `identidade.js`, `estadio-planta.js`, `tools/estadios/gerar-formas.mjs`, `assets/tm/estadios.json`)

Pedido do dono (29/10): "cadeiras parecidas com as reais e torcida 3D, em todos os estádios"; aval de 31/10 ("68, 69 é 70 faz").
Os PRs 1–3 fizeram a cadeira e o degrau (a grade), o torcedor 3D e o impostor com a densidade real perto; o PR 4 calibra isso
nos 523 estádios da base (105 com `forma`: 104 pela planta genérica e o Maracanã; 418 na geometria do Estádio Golaço) e no
padrão. Primeiro a AUDITORIA (`tools/auditar-cadeiras.mjs`: as mesmas funções puras do jogo, por estádio e por lado/anel),
depois a pesquisa das normas e dos dados que faltavam, e só então a mudança — na FONTE (a planta e a grade), nunca estádio
por estádio. Não repete o §14–§16 (cadeira de 0,5 m, fileira de 0,8 m, 28 entre escadas, a cadeira OMSI, o impostor).

**Fontes e o que foi aproveitado de cada uma**
- **Guide to Safety at Sports Grounds ("Green Guide"), 5ª ed. (DCMS/FLA, 2008; PDF livre em jesip.org.uk)** — a 6ª ed.
  (SGSA, 2018) é paga e mudou a numeração, então os NÚMEROS são do texto da 5ª, conferidos linha a linha: §12.9b (escada em
  área de cadeiras ≥ 1,1 m, 1,2 m em obra nova), §8.5 (máximo 1,8 m; acima de 2,2 m, canais), §12.11 (o caimento das radiais
  "should not exceed … 34°"; os espelhos crescem para trás, as facetas), §11 (34° com cadeira, 25° em pé), §12.13 (fileira ≥
  700 mm, 800 recomendada; cadeira ≥ 460, 500 recomendada), §12.16 (≤ 14 cadeiras com escada numa ponta, ≤ 28 com escada nas
  duas), §2.6 (a capacidade de um setor de cadeiras não é o número de cadeiras). → as metas E1–E4 do `teste-cadeiras-estadios`
  (1,1–1,8 m, ≤ 28/≤ 14, ≤ 34°, ≥ 0,7 m) e o teto do perfil.
- **SGSA, "Worked Example A: Football/Rugby" (2018)** — a capacidade final é a menor entre lugares × (P)/(S), entrada, saída e
  emergência; 4 vomitórios de 1,5 m para 1.848 lugares. → por que a grade não precisa bater 1:1 com a capacidade oficial.
- **FIFA Football Stadiums Guidelines (2022)**: §5.2 (já no §14) e "Stadium Bowl" (C-value 60 mínimo, 90 preferido, 120 ótimo;
  "when increasing the C-value of a tier, its rake increases together with its overall height"). → os ALVOS do perfil por
  anel (o de cima mais em pé) e a regra "o que passa do teto vai para a face dos camarotes, não para a fileira".
- **CBMGO, NT 12/2023** (a regra brasileira de fato): 4.3 (radial ≥ 1,20 m), 6.2.2 (fileira de até 20 m com acesso nas duas
  pontas), 6.3.1 (caimento máximo 37°, recomendado < 32°, guarda-corpo por fila acima de 32°), 8.1.4.1 (lotação = cadeiras
  demarcadas). → o 1,2 m da escada e o "no Brasil até 40 cadeiras entre escadas" (anotado; o jogo segue o FIFA/Green Guide).
- **Caimentos reais**: Südtribüne 37° e Tottenham 34° (NSS), BMO Stadium 34° (Sightline), Independência 40° com grade (ALMG,
  2012), Arena da Baixada com guarda-corpo no anel de cima (Gazeta Esportiva, 2015), Maracanã 2013 mais inclinado e mais perto.
  → os anéis de cima reais ficam em 34–37°; os 40–51° da base não saem de C nenhum entre 60 e 120 nessas posições.
- **Capacidade e lotação**: StadiumDB (o Bernabéu com 3–4 "capacidades": 78–84 mil), Premier League 2024/25 97,9%, Bundesliga
  95,9/96,1%, Brasileirão 2025 de 37 a 86% por clube (tmc.com.br; média 57,6%). → o "público × 0,96" do PR 3 é o teto de um
  jogo esgotado (fica); o Brasileirão típico vem do `publico` do pedido.
- **ANSUR II (U.S. Army, 2012; contas próprias)**: altura sentada 918/857 mm, estatura com p5/p95 a 0,94/1,065 da mediana. →
  a escala 0,94–1,06 do 3D e da malha perto é a variação natural; o 1,3–1,5 das genéricas não é gente (o PR 4 limita a 1,15
  com o sorteio de ± 8% dentro de 1,25, a do impostor).
- **Jogos**: Madden NFL 10 (GDC 2010: 60 mil personagens, 27 em alta), Geopostors (I3D 2005: 9.900 impostores + 100 em
  geometria), HITMAN 2 (Intel/GDC 2019: LOD com teto de CONTAGEM por nível), Forza Motorsport (2023), o fórum da Unreal (VAT
  instanciado) e o modding de FIFA/PES (a torcida POR LUGAR, a lotação por probabilidade de cada cadeira; ninguém estica o
  torcedor). → mais gente nos grandes no lugar de esticar (o teto 25,5 → 30 mil) e a lotação dos sem forma por cadeira.
- **Padrões de cor** (Trondheim, Brentford, Tóquio, San Jose, CSKA, Maracanã 2013, Regina): o misto para disfarçar vazios, as
  faixas por anel, o mosaico com letras; nenhuma fonte publica a PROPORÇÃO das cores. → a fonte das cores passa a ser UMA (a
  forma revista contra as fotos), e o 'liso' com 2ª cor vira 'misto'.

**Medido na base (a f1b59c19, o PR 3: `tools/auditar-cadeiras.mjs`, 525 estádios; e o `teste-cadeiras-estadios`)**

| O quê | Antes | Depois | Por quê |
|---|---|---|---|
| Cadeiras acima de 34° (as 105 plantas) | 1,41 milhão de 4,13 (34%); o anel de cima com mediana de 40° (p90 44,6°), até 85,7° nas cunhas | 0 de 3,83 milhões; o anel de cima 32° (p90 32,6°) | o perfil com o teto e os alvos por anel; o fundo sem cunha; nenhuma cadeira onde a fileira passa de 34° |
| Fileira menor que 0,7 m (Green Guide: o mínimo) | 1,10 milhão (27%; 0,05 m a mais fina) | 0,7% (todas ≥ 0,6 m), fora o Maracanã | as fileiras por metro (0,8 m pela perpendicular) |
| Cadeiras 3D sobrepostas | 39.231 em 18 estádios | 0 | as fileiras por metro, a largura pela menor meia largura e o giro ≤ 6° |
| Escada das genéricas | 0,66 m na frente a 2,15 m atrás (p1 0,80; 71% entre 1,1 e 1,8 m) | p1 1,15, p50 1,30, p99 1,52 m (99,5% entre 1,1 e 1,8) | 1,3 m em cada fileira (a fração da metade do ladrilho muda) |
| Cadeiras entre escadas | o Golaço com 23 do túnel até a escada (um lado só) | ≤ 14 com um lado, ≤ 24 com os dois, em todos | as escadas ao lado da boca do túnel |
| Cadeira dentro de um sólido | o poste do refletor do Golaço (4 + 4 encostadas), o arco do Dragão (227 no tubo, 373 com a folga) | 0 | a escada do poste; o sólido no `existe` |
| Escala do torcedor (Alta) | até 1,52; 29 estádios acima de 1,25 (o impostor encolhia até 18% na troca) | 0,90–1,24 em todos | `TORCEDOR_ESC` [0,98, 1,15] e o Maracanã 1,3 → 1,15 |
| Cores da cadeira × a base | 89 genéricas diferentes, 4 'liso' com 2ª cor, o Maracanã ΔE 10,5 | 0 | uma fonte só (a forma) |
| Os sem forma: a Alta com mais gente que os lugares | 250 de 418 (2.500 lugares: 25,6 mil torcedores) | só as fileiras da frente do lado de lá (2.500 lugares: 4,3 mil, o teto 4,5 mil) | a lotação pela capacidade |
| Homônimo sem a forma | o Centenario do Montevideo City Torque | 0 | o gerador copia a forma |
| Capacidade da grade ÷ a oficial (p50) | tigela 0,76, arena 0,95, inglesa 0,94, pista 0,97, pequeno 1,43 | tigela 0,86, arena 0,81, inglesa 0,91, pista 0,98, pequeno 1,37 (mediana das 105 plantas 0,88; p10 0,69, p90 1,30) | as cunhas preenchidas (+), a fileira de 0,8 m e a escada de 1,3 m (−) |
| A carga de uma genérica no Node (os lugares; a main medida na mesma rodada) | 100 ms de média, 160–188 no pior | 105 ms de média, 181–224 no pior (no mesmo processo, alternando: 1,09× a main na média e 0,97× no pior) | a conta exata de cada cadeira (a perpendicular, a corda, o giro, o sólido perto) pagou-se com o sólido em coluna (as contas que só dependem de x, z uma vez por ponto), só os itens que alcançam o ponto e as contas repetidas no mesmo ângulo guardadas — a saída igual bit a bit (1765 impressões digitais) |

**O que o PR 4 fez (na FONTE; só desenho)**
- **As fileiras POR METRO** (genéricas): cada fileira de cada faixa tem 0,8 m pela perpendicular em todo ângulo; onde a faixa é mais
  rasa as de trás não existem e a última fica com o que sobra (0,6–1,4 m). Antes, um número de fileiras para a volta inteira
  pela profundidade MÉDIA: o lado raso com fileiras de 0,6 m e o fundo com 1,5 m (a razão de profundidade entre os lados de
  um estádio vai a 3,75 na base; p50 1,19, p90 2,27). A textura dá a cada faixa fileiras de altura igual; na malha em escada o
  degrau que não existe cai no fim da faixa (área zero, fora da malha); a lisa pega o v da fileira de cada coluna.
- **O caimento**: os alvos por anel do C constante (FIFA "Stadium Bowl": o C maior pede mais caimento atrás) e o teto do Green
  Guide; o que sobra da altura da pesquisa vai para as FACES dos camarotes (o real: o anel de cima começa mais alto), nunca para
  a fileira. Fora dos cantos o anel de cima foi de 40° de mediana para 32°.
- **O fundo sem cunha**: a profundidade nunca abaixo da do lado (o máximo suave com a superelipse de antes). As derivadas das
  tabelas por ±0,01 rad: com 1e-3 elas viam as quinas das tabelas de 0,1° e a fileira por metro saía com quinas de até 60°.
- **A escada de 1,2 m** em cada fileira (o alvo 1,3 m: a curva a faz variar pela volta). As duas escadas por ladrilho de 12 m (~9
  cadeiras entre escadas) ficam — o real tem 24–28 (14 m); com uma escada por ladrilho a capacidade subiria ~10% e a escada
  do lado do túnel e as pontas dos lados abertos passariam de 14 com um lado só (decisão do dono).
- **Onde não há cadeira**: fileira < 0,6 m, caimento > 34°, cadeira < 0,42 m, a fileira virando > 6° numa cadeira (a quina da
  1ª fileira dos cantos: o raio de ~2,5 m da superelipse), um sólido do assento ao pulo (o arco, as colunas, a cobertura).
- **O Golaço**: as escadas do lado do túnel e a do poste (as cadeiras tiradas guardam os sorteios: o resto da torcida igual).
  A escada de 1,0 m fica (3 células mudariam a textura e a torcida inteiras: decisão do dono).
- **A torcida**: o torcedor até 1,15 (o sorteio ± 8% por cima ≤ 1,242, dentro do impostor) e o teto de 25,5 → 30 mil nos grandes
  (0,6 → 0,75 da capacidade). A escala de gente (o ANSUR: 0,94–1,06) pediria ~1,7 vez mais torcedores nos grandes: decisão do
  dono (o custo no celular). Nos sem forma, a LOTAÇÃO: a gente de verdade do estádio na geometria do Golaço.
- **As cores**: o `gerar-formas.mjs` regrava `cadeiras_cor/cor2/padrao` da forma (a revista contra as fotos) e copia a forma ao
  homônimo da mesma cidade; o 'liso' com 2ª cor vira 'misto'; o Maracanã com as cores da textura aprovada.

**Medido no navegador** (`tools/medir-cadeiras.mjs --tm --estadios …`, antes = a f1b59c19 na mesma máquina, celular Média
844 × 390; o padrão, o Maracanã, 2 tigelas — Aflitos, Camp Nou —, 2 arenas — San Siro, Allianz Arena —, 2 inglesas — Anfield,
Vila Belmiro —, 2 pistas — Nilton Santos, Almeidão — e 1 sem forma — Zubieta, 2.500 lugares):
- **TV de jogo**: igual ou menos (padrão 29 chamadas, 99,8 → 100,2 mil triângulos — as escadas novas do Golaço; Maracanã 28/78,4
  igual; Aflitos 67,9 → 68,4; Camp Nou 73,7 → 72,2; San Siro 78,1 → 78,0; Allianz 77,8 → 76,0; Anfield 78,0 → 78,1; Vila Belmiro
  68,1 → 67,8; Nilton Santos 85,0 → 86,2; Almeidão 79,2 → 79,7; Zubieta 75,6 → 66,5 — a lotação).
- **Pior plano do pré-jogo** (meta ≤ 40 / ≤ 130 mil): padrão 40/127,8 → 40/128,1 mil; Maracanã 38/125,3 igual; Aflitos 37/99,8 →
  104,3; Camp Nou 113,0 → 110,7; San Siro 123,6 → 123,8; Allianz 117,7 → 116,3; Anfield 120,3 → 122,1; Vila Belmiro 98,2 → 100,5;
  Nilton Santos 117,2 → 119,6; Almeidão 115,3 → 116,9; Zubieta 106,7 → 87,8. (Antes de tirar os degraus de área zero da malha em escada,
  Anfield ia a 131,4 mil: o degrau de perto pagava as fileiras do lado mais fundo em toda a volta.)
- **Câmeras de perto do celular** (dentro do orçamento de cada quadro): padrão gol 92,7 → 93,1, lado 111,0 → 111,4, frente 102,5
  → 103,0; San Siro gol 104,9 → 96,2, frente 86,5 → 82,3; Anfield gol 101,0 → 92,9; Zubieta frente 64,4 → 60,3.
- **Câmeras de perto do PC** (meta ≤ 400 mil; as 6 de cada estádio): o padrão no pior plano 28/384,5 → 28/384,8 mil (as escadas
  novas); o Maracanã igual (pior 257,6); Aflitos 181,0 → 182,3; San Siro 205,8 → 159,9; Anfield 201,5 → 164,0 — os 20 blocos
  mais perto têm menos cadeiras (a escada de 1,3 m e a fileira de 0,8 m: a frente do San Siro com 544 → 436 cadeiras 3D).

## 18. A câmera de TV que acompanha a bola e mostra a área (item 66 da FILA, PR #600; `js/render/enquadramento.js`, `render/camera.js`, `render/plano-bola-parada.js`, `render/camera-livre.js`, `main.js`, `render/replay.js`)
Pedido do dono (23/10, com o print de um escanteio do time dele): "a câmera não acompanha a bola e não dá pra ver a área
completamente, e isso acontece durante todo o jogo ... tem que afastar muito pouco mais e centralizar mais". Contrato
"Câmera de TV (item 66)" no `CONTRATOS.md`.

**O que o pedido queria dizer, medido na 79bbfbc2.** (a) "Não acompanha" é ATRASO, não a bola sumindo: a bola saía do quadro
em 0,14–0,35% dos instantes, mas a mola crítica (ω 3,2/s em x, 2,56/s em z) fica 2v/ω = 0,62 s × v atrás de um alvo a v
(9,5 m no p90 com a bola a ≥ 8 m/s; 11,8 m com o humano 'passivo') e 55% do foco era o controlado. (b) "Não dá pra ver a
área": com a bola NA área, a área inteira (4 cantos + o alto das 2 traves) em 15,9% (celular) / 25,5% (PC) — o foco preso em
x ±38,5 e a lente andando em z com o foco jogavam o canto de cá da linha de fundo para fora; no escanteio da pessoa a área
era uma tira de 7,7% da altura da tela com jogadores de 15 px no celular. (c) "Afastar muito pouco": a TV de verdade fica
em 26–48 m de largura no foco (p10–p90, mediana ~35 m), o piso é o jogador (≥ 34 px no celular).

**Fontes e o que se aproveitou de cada uma.**

| Fonte | O que se aproveitou |
|---|---|
| UEFA, Regulamento da Champions 2025/26, Anexo E.2.1 (câmeras principais: 12° a ~15° até o centro; a página dá 404, o texto veio pelo resumo da busca) e Free TV Australia OP-32 (2015, §2.2: 12–16° até o centro) | O ângulo fica (15° no celular, 24,6° no PC): afastar sem mudar o ângulo — altura, distância e largura × 1,06 juntas |
| Magera et al., BroadTrack (2024); Chen & Little (CVPRW 2019); Theiner & Ewerth, TVCalib (WACV 2023) | A câmera real fica no meio-campo e GIRA (pan grande, tilt quase fixo). Aqui ela não gira (o rumo do analógico, `yawEntrada`, ficaria à deriva — o que o Livre já evita): só o foco anda e a área entra pelo deslocamento (decisão D5) |
| Kato et al. (NHK; ITE 1995/1996; SMPTE 1997), cinegrafistas de futebol | Espaço à frente que cresce com a velocidade; correção em ~0,3 s (a parada brusca assenta em 0,30 s); aceleração do pan ≤ ~200°/s² no ar (teto de 150 m/s² ≈ 170–184°/s² a 47–50 m da lente); frear antes da chegada (a previsão do voo para na queda) |
| Owens (via Chen & Carr 2015), UNIC 2026, Videomaker 2012 | "Lead room" no movimento e nada de zoom que respira: o fov da TV é fixo |
| EA FC 26 (FIFPlay; AllThingsHow — guias de fã) | Ball Tracking Speed, Far Side Focus e Penalty Area Zoom são coisas separadas (aqui: a previsão, o limite da bola e a área); os competitivos usam a câmera que não recentra a cada toque (a zona morta de 2 m) |
| EA FC Mobile, "Visuals & Audio Deep Dive" (oficial): o escanteio "focus on the kick taker's perspective. The elevated angle ensures it is still Tap to Pass-friendly"; MagicGameWorld (FC 26): a câmera baixa do escanteio "doesn't give you a great look at the box" | O escanteio da pessoa atrás do cobrador e ALTO (13 m atrás, 8 m de altura) |
| Goal.com (FIFA 21 GameCam) e Aftermath (Copa América 2024: o plano alto demais rejeitado) | Abrir só um pouco (+6%) |
| Nesky, GDC 2014, "50 Camera Mistakes" (#16, #40, #42, #46, #47) | O atraso com teto na tela (o limite duro), frear suave nos limites (pela velocidade, com a freada antes da borda), distância/altura/fov juntos, corte em vez de travelling longo (a bola teletransportada corta; o escanteio de lá volta por corte) |
| Keren, GDC 2015, "Scroll Back" | Camera-window (zona morta), dual forward focus com limiar (o espaço à frente com histerese de 0,5 s), projected focus (o ponto do voo), zoom-to-fit (a área) |
| Unity Cinemachine 3.1 (Position/Rotation Composer) | Dead Zone, Soft Zone e Hard Limits; Lookahead Smoothing (só a velocidade do alvo filtrada, 0,12 s: filtrar a posição atrasaria) e o aviso de que a antecipação amplifica o ruído (no pé, o condutor — o corpo — e não a bola, que oscila entre os toques: com P na bola o vai e volta ia de 18,6 a 30,8/min no protótipo) |
| Eiserloh, GDC 2016 | Corte não enjoa, travelling rápido sim (a volta do escanteio de lá) |
| Chen & Carr (WACV 2015), Chen et al. (CVPR 2016), Carr et al. (ACM MM 2013), Chen & Carr (survey, AAAI 2014) | O foco pela bola; filtrar = atrasar, então prever (a mola com a velocidade do alvo); medir as mudanças de direção (o vai e volta, M10) e a histerese de Schmitt; o tamanho pelo que tem de caber (a área) |
| Pixellot ("How to properly film soccer") | Largura útil de 1/3 a 1/2 do campo: 42 m (celular) e 47,7 m (PC) |
| StatsBomb Open Data 360 (66.524 quadros de TV de 22 jogos da Copa 2022 e da Euro 2024; `tools/pesquisa/sb_quadro.py`) | As réguas: no meio-campo a bola fica um pouco atrás do centro (u mediano 0,37; 74% com mais quadro à frente), no último terço centrada (0,50), quase nunca nos 10% das bordas (2,2%); a TV mostra ~93% da área com a bola a < 16 m da linha mas a área INTEIRA só em 33–42% — o dono pede mais que a TV (decisão D4) |

De Kato et al. (ITE 1995; SMPTE 1997) NÃO entrou a frenagem do pan ~60% mais longa que a arrancada: a mola é crítica e
simétrica, e só a chegada à borda do campo freia mais devagar (√(2·A·d); desde 02/12 pela posição do fim do quadro, com o eixo
que freia na frente do outro no teto: o contrato "Câmera de TV (item 66)"). Lidas, com pouco ou nada aproveitado: os guias Dexerto,
Realsport101, Mein-MMO e 90min (o Tele Broadcast com zoom 0 quase unânime entre os competitivos) — reforçam o "afastar" (D1);
os de eFootball (pesmodding; FIFPlay, PES 2020: a "Dynamic Wide" anda de lado atrás da bola) e Shapiro (Game Developer, 2012)
— o padrão da câmera lateral que persegue a bola, sem número; "The World Cup Camera Angles Edition" (Why Is This Interesting,
2022) — a "master view" gira do meio-campo (o porquê de a área real aparecer com o plano fechado; aqui o D5); Ariki et al.
(IEEE ISM 2006) e Gans et al. (2009, pelo survey de Chen & Carr) — o plano pela situação (a bola parada na TV com a área,
`paradaComArea`) e o centro pela média com o tamanho pelo que tem de caber (aqui pelo deslocamento: a TV não respira o zoom);
Golovkin et al. (CVPRW 2025, o campo de visão do SoccerNet) — só em figura, sem números extraídos.

Não confirmado: o limite de cima de 15° da UEFA (o trecho não traz o número; a OP-32 dá 12–16°); nenhum manual público de
enquadramento da Premier League, da HBS ou da UEFA; o Tele Broadcast do FC só por guias de fã; o livro do Haigh-Hutchinson
não foi lido. A StatsBomb só tem TOQUES (a bola em voo não é amostrada) e o polígono é recortado nas linhas do campo.

**A conta do atraso.** Mola crítica perseguindo um alvo a v: e = 2v/ω (0,62 s × v com ω 3,2). Com a mola alimentada por
metade da velocidade do alvo (e = x − (r − 0,5·r'·dt), ė = v − 0,5·r'), ω 4,5: 0,22 s × v (teste-camera S1, rampas de 7,
15 e 20 m/s). Com o avanço inteiro o vai e volta subia (o protótipo: 30,8/min).

**Antes → depois** (a MESMA régua: o `teste-camera` roda o foco de hoje — a cópia exata, conferida com a `camera.js` da
79bbfbc2 com three: 0 m de diferença nas sementes 1 e 2, TV e aproximada — e o novo lado a lado nas mesmas partidas; demo
sementes 1–6, humano 'passivo' 1–4; celular / PC):

| Medida | Antes | Depois | Meta |
|---|---|---|---|
| Bola no miolo 50% × 50% (demo) | 94,5 / 95,8% | 98,3 / 98,4% | ≥ 96% |
| Idem, 'passivo' | 89,7 / 92,5% | 97,1 / 96,7% | ≥ 95% |
| Bola fora do quadro, até a altura que cabe (10,0 m no celular, 14,4 no PC; demo; 'passivo') | 0,09 / 0,05%; 0,28 / 0,07% | 0,00 / 0,00%; 0,00 / 0,00% | ≤ 0,05% |
| O chão debaixo da bola fora do quadro (demo; 'passivo') | 0,06 / 0,04%; 0,21 / 0,07% | 0,00 / 0,00%; 0,00 / 0,00% | 0 |
| \|NDC x\| p90 (demo; 'passivo') | 0,34 / 0,30; 0,46 / 0,41 | 0,28 / 0,24; 0,26 / 0,22 | ≤ 0,30; ≤ 0,32 |
| Meio-campo, bola no pé: u mediano; mais quadro à frente | 0,52; 38,9% | 0,46; 81–84% ('passivo' 0,48; 70–74%) | 0,40–0,48; ≥ 65% |
| Bola na área: a área inteira (demo; 'passivo') | 15,9 / 25,5%; 12,5 / 24,2% | 96,7 / 99,0%; 97,9 / 98,9% | ≥ 90% |
| Bola a ≤ 25 m do gol: a área inteira | 11,0 / 18,2% | 74,7 / 78,4% | ≥ 70% |
| Bola na área: a área no quadro p10; as 2 traves | 69%; 76 / 88% | 100%; 99,6 / 100% | ≥ 95%; ≥ 97% |
| Atraso p90 com a bola a ≥ 8 m/s (demo; 'passivo') | 9,5; 11,8 m | 5,7; 6,6 m | ≤ 7,0; ≤ 7,5 m |
| Vai e volta (inversões > 1 m por minuto; demo; 'passivo') | 18,8; 10,2 | 17,2; 10,6 | ≤ o legado + 1 |
| Aceleração do olhar fora dos cortes: p99,9; máximo (celular) | 149; 199°/s² | 170; 173°/s² | ≤ 200; ≤ 400 |
| Controlado no celular, mediana (p10) | 37,4 (33,1) px | 35,2 (31,3) px | ≥ 34 px |
| Controlado no PC, mediana | 47,4 px | 44,4 px | ≥ 43 px |
| Largura vista no foco | 39,6 / 45 m | 42,0 / 47,7 m | 41,5–43,5 / 47–49 |

Na página (`teste-camera-tela`, sementes 4 e 11, 40 instantes por tela): a câmera da página × a do Node nos mesmos ticks
0,000 m de mediana (pior 0,006 m no celular, 0,037 m no PC; o desenho a meio passo, alfa 0,5); a torcida em pixels 40/40
instantes, mediana 8,6 → 9,2%; a bola atrás do HUD 0/40; o custo da TV no celular Média igual ao da base (28 chamadas, 101
mil triângulos no p95); com a bola a ≤ 25 m do gol, a área no quadro 73,9 → 100% e inteira 0/7 → 6/7 (à vista, fora do
HUD, 97,6%). A bola presa em 12 pontos das áreas: a área inteira 3/12 → 12/12. O escanteio da pessoa: a faixa da área 7,7
→ 23,6% da altura, os jogadores na área 15,0 → 20,0 px no celular e 27,6 → 36,9 px no PC, o cobrador com a cabeça a 70% e
os pés a 87% da altura, 29–32 chamadas e 110–121 mil triângulos no pior quadro (≤ 40 e ≤ 130 mil); os 3 s depois do
cruzamento com a bola no quadro e a área inteira com a bola nela em 100% (o de lá: 81% antes do corte da volta). G5 (Node,
106 estádios × 4 cantos × corrida de 0, 2 e 4 m): nenhuma lente em sólido, a faixa ≥ 15% em 100% (mediana 24,2%; no Golaço
≥ 21,8%), o jogador na marca ≥ 18 px em 93,1% (no Golaço ≥ 19,0 px; o pior, 14,0 px, num estádio de arquibancada encostada,
onde a lente sobe e olha mais de cima).

**A bola alta (revisão R1, R4).** A TV não inclina: anda. Acima de uma altura não há foco que mostre a bola e o chão debaixo
dela (a conta fechada `alturaQueCabe`: 9,5 m no celular e 13,6 no PC com a caixa do alvo; 10,0 e 14,4 com a dura). A 1ª
versão limitava a bola pela altura dela: atrás de um balão de 15 m do lado de cá o foco andava de 18 a 37 m para a frente, o
chão (os jogadores, onde ela cai) saía do quadro e a bola continuava fora — na página (demo s11 com as cenas, quadros
6150–6420, a projeção própria conferida com a da página em 0,0003 NDC): o chão fora 0 → 87 quadros, a bola fora 124 → 108. Agora
o limite usa no máximo a altura que cabe e o piso é o chão debaixo da bola: o chão fora 0, a bola fora 110 (sai por cima e
volta quando desce), o foco a z ≥ 10,5 (antes −3,8); com o humano parado (s5, 6000–6300) o chão fora 19 → 0 e a bola fora 125
→ 119; nos 30 mil quadros das duas, o chão fora 87 → 0 e 33 → 2 (os 2 com a bola além da linha de fundo, fora de jogo). O voo
sintético (teste-camera S8, 5 voos × 2 telas × 60 e 30 qps): o chão fora 767 → 0 quadros, a bola fora 674 → 747 (o legado
1.126), o ponto de queda fora 1.224 → 749; o chutão de 13 m leva o foco a −20 (antes −40). Por isso a meta "bola fora ≤ 0,05%"
vale para a bola ATÉ a altura que cabe (M2); acima dela a bola sai por cima de propósito (na página, com a bola rolando: s5
0,90% na base → 0,58%; s11 0,48% → 0,43%; a demo s4 no 844×390, s7 no 667×375 e s9 no 568×320, sem bola acima da altura que
cabe: 0,00 / 0,05 / 0,00% → 0,00%) e o M2b cobra o chão.

**O Rumo ao Estrelato (revisão R2).** Sem troca (`?tm` com a trava: só o meu jogador), o controlado não é quem está perto da
bola, e a TV que segue a bola (o controlado puxa ≤ 25%) o deixava fora do quadro bem mais que a de antes. Agora os pés e a
cabeça dele entram no limite do alvo (`alvo.jCaixa`), com prioridade menor que a bola e maior que a área. teste-camera T
(demo como a página, sementes 3 e 8, o travado zagueiro, atacante, lateral e meia do time 0, a partida inteira; o legado →
a 1ª versão → agora, celular): zagueiro 93,9 → 77,5 → 96,6% e 79,5 → 65,1 → 87,8%; atacante 96,9 → 89,5 → 97,1% e 94,0 →
85,6 → 94,8%; lateral 86,4 → 74,4 → 98,8% e 80,0 → 70,7 → 94,8%; meia 99,9 → 97,3 → 100% e 98,9 → 94,4 → 99,6% (o PC igual
ou melhor). O preço: a área inteira com a bola nela, no Rumo ao Estrelato, 96,4 → 76,1% no celular (98,7 → 75,6% no PC; o
legado 7,3 / 14,2%) — o zagueiro lá atrás com a bola na área de lá não cabe com ela. Dando a vez à área perto do gol (o
travado pesando 1 − wA), a área voltava a 95% mas o atacante e o meia ficavam abaixo do legado (92,1 × 96,9%): o jogador que
a pessoa controla vem antes. Na página (teste-tm-tela 5c, o travado parado, 60 s, a mesma semente): 88,4% (a base) → 75,6% →
91,9%.

**A TV do Modo Livre com a Altura e a Distância (revisão R3).** A câmera do Livre desenha a TV com a altura × fa e a distância
e a largura × fd (0,6–1,5), mas os limites da bola e da área eram feitos com a geometria da TV padrão: com Altura 20 e
Distância 0 (a TV a 34°, 25 m vistos no foco no celular) a bola saía mais que antes. Agora a geometria dos limites é a da pose
que o Livre desenha (`perfilAjustado`) e a lente presa pelo `segurarPose` entra perto do foco de agora (`segurarTV`: a lente
em z ≤ 70 e a caixa da arquibancada de cá). Na página (?modo=livre, 844×390, semente 4, 12 mil quadros, a régua da revisão;
a base → a 1ª versão → agora): Altura 20/Distância 0, a bola fora 0,97 → 1,81 → 0,71%, a bola acima de 3 m fora 34,3 → 61,8
→ 26,6%; no PC (1ª versão → agora) 1,36 → 0,06% e 44,6 → 2,2%; Altura 0/Distância 20, a bola fora 0 → 0 → 0, a área inteira
com a bola nela 61,9 → 100 → 100% (sem o `segurarTV`, 98,0%: a lente presa em z 70 fecha o plano) e a ≤ 25 m do gol 44,7 →
99,9 → 96,3%; 10/10 igual à 1ª versão. teste-camera L (Node, demo 1–3): a bola fora e a bola alta fora ≤ as da TV de antes
do item 66 nas mesmas partidas (Altura 20/Distância 0 no celular: 0,59 e 30,6% antes; 0,63 e 30,6% na 1ª versão — reprova;
0,12 e 7,1% agora). O que sobra fora é o enquadrar do Livre (`camera-livre.js enquadrar`), que põe o controlado e o chão
debaixo da bola no quadro antes da bola alta.

**A volta do escanteio de lá no Modo Livre (revisão R5).** No jogo a volta da câmera do escanteio de lá para a TV é por corte
(os dois olhares apontam para lados opostos); no Livre ela continuava misturando 180° e, com a câmera alta do escanteio do
item 66, a bola saía do quadro de 0,27 a 0,80 s depois do cruzamento (33 de 181 quadros, 81,8% no quadro; antes do item 66,
com a câmera baixa, 0). Agora o Livre corta pelo rumo da câmera dele (as de lado; Atrás e Jogador misturam): 100% no quadro
(teste-camera-tela E8, celular, semente 4).

**O que custou e o que ficou.** O controlado no celular perde 2,2 px (o "afastar" pedido; o p10 vai a 31,3 px). O tiro livre
na TV a 30–35 m da linha não põe a área inteira no celular sem abrir o plano (a bola e o gol sim; 61,9% da grade). A bola
do lado de lá dentro da área sobe no quadro (o preço de mostrar a área). O vai e volta com o 'passivo' subiu 10,2 → 10,6/min
(dentro da meta de +1). O u do meio-campo com o 'passivo' fica em 0,483 (a régua de 2 casas da meta, 0,48). Pendentes: a
mesma TV na câmera aproximada, no retrato e no plano 'fechada' do replay (FILA item 85); a bola alta no `enquadrar` do Livre
com a Altura alta (item 86); o tiro livre a 30–35 m no celular (item 87); para o dono, a TV girando como a real (D5) e as
outras escolhas ("Depende do dono" 16).

**A revisão (R7, A1–A3), sem mudança.** Na página (a régua independente da revisão, 30 mil quadros por tela, a base → agora):
os jogadores encolhem ~6% em toda tela (o controlado, mediana: 844×390 37,2 → 34,6 px, p10 33,1 → 30,8; 667×375 29,6 →
27,8; 568×320 25,1 → 23,5) — o piso de 34 px só é cobrado no 844×390 (teste-estadio 34,9 px, meta ≥ 33; teste-camera R1
35,2, p10 31,3; teste-camera-tela J4 35,1), com 0,6 a 1,3 px de folga. A lente acelera mais vezes (p99 66 → 111 m/s² no
844×390, 64 → 106 no 667, 71 → 116 no 568; p99,9 no teto de 150; a 50 m da lente ~170°/s², abaixo dos ~200 de Kato), sem
tremor visível (passa-alta p99 ~1 px); o vai e volta com histerese de 1 m fica perto da base (s4 19,0 → 16,8/min, s7 18,6
→ 18,6, s9 18,3 → 18,8, s11 18,5 → 19,6) e com 2 m sobe um pouco em todas (14,7 → 15,2 a 15,3 → 17,7). Se o dono achar a
câmera "agitada": o `acelMax` a ~120. O custo no celular (teste-desempenho-celular, informativo; a base reprova nos mesmos
2 itens desta máquina): ~+0,08 ms por quadro com a CPU 4× mais lenta (~0,02 ms de verdade), dentro do ruído; chamadas 28 =
28 e triângulos p95 101,2 mil = base (teste-camera-tela J5). O `fecho-hash --diff` acusa só o `config.js` (o `CAMERA`, que a
simulação não lê): tirar as medidas da TV dele deixaria o `CAMERA` com os valores velhos ao lado dos novos no
enquadramento.js (e os testes de estádio leem o `CAMERA`) — ficou; `hash-igual` e `hash-partida` IGUAIS.

### 18.1 A mesma TV na aproximada, no retrato e no plano 'fechada', e a bola alta no Livre (itens 85 e 86, categoria F)

O que faltava do item 66: a câmera aproximada, a janela em pé do PC e o plano 'fechada' do replay das paradas seguiam no foco
de antes (`alvoLegado`), e o `enquadrar` do Modo Livre, com a Altura alta e a Distância baixa, girava a câmera para baixo até
o controlado e deixava a bola alta sair por cima. Contratos: "Câmera de TV (item 66)", parte "Os planos fechados (item 85)", e
"Modo Livre" (`pontosDoQuadro`).

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| StreamGeeks, "Setting Up for Different Types of Sports – Chapter 11" (streamgeeks.us/setting-up-for-different-types-of-sports-chapter-11/) | A câmera 2 do futebol ("Tight Follow") é um plano de corpo inteiro do jogador com a bola e de 1–2 marcadores; segue o lance como a principal | A aproximada é a MESMA TV fechada: o mesmo foco (a bola pesando, o condutor, a velocidade à frente), não outra regra |
| r/VIDEOENGINEERING, "Best budget setup for streaming 11v11 soccer" (reddit.com/r/VIDEOENGINEERING/comments/1sdafzm/) e Sports Camera Planner (sportscameraplanner.com) | A aberta (câmera 1) mostra de 1/2 a 2/3 do campo; a fechada fica na mesma posição, com outra lente (55° na aberta) | O que depende da lente vira conta da LARGURA VISTA: a área só quando cabe, senão as traves; a zona morta pela largura (2 m na TV, 3 m abaixo de 23 m vistos) |
| §18 acima: Kato (o limite confortável ~200°/s² no giro de câmera), Keren GDC 2015 e Cinemachine (a zona morta) | O desconforto vem da aceleração ANGULAR, e a zona morta segura o vai e volta | O teto de aceleração × min(1, distância / 46 m): o mesmo giro em °/s² perto e longe (a aproximada a 18 m ia a 480°/s² no p99,9; agora ~185); a zona morta maior no plano fechado |
| Reddit r/fut, "Tele broadcast is NOT the best camera angle", e r/EASportsFC, "What camera setting are you using and why" (as discussões das câmeras do FC; só os títulos e resumos da busca) | Quem joga troca a câmera pelo quanto do campo vê; a fechada é escolha de quem quer ver o jogador | Nada da forma; reforça que a aproximada tem de seguir a bola tão bem quanto a TV (é escolha de jogo, não de cena) |

Medido (`teste-camera` P2: 4 partidas da demo e 6 com a pessoa passiva; o foco de antes → o novo, as mesmas partidas):

| | antes | depois | meta |
|---|---|---|---|
| bola fora do quadro, aproximada (celular · PC; demo) | 9,10 · 5,76% | 0,31 · 0,14% | ≤ 2% |
| bola fora, aproximada no PC em pé (demo · passiva) | 10,96 · 14,47% | 0,98 · 1,68% | ≤ 2% |
| bola fora, TV no PC em pé (demo · passiva) | 0,77 · 1,58% | 0,01 · 0,03% | ≤ 0,25% |
| atraso no sentido da bola a ≥ 8 m/s, p90 (aproximada no celular, demo) | 10,0 m | 6,2 m | ≤ 8 m |
| vai e volta do foco (aproximada no celular, demo · passiva) | 18,9 · 10,0/min | 14,7 · 9,6/min | ≤ o de antes + 1 |
| aceleração do olhar, p99,9 da pior partida (aproximada no celular) | 274°/s² | 185°/s² | ≤ 200 |
| as 2 traves no quadro com a bola na área (aproximada no celular; informativo) | 24,5% | 75,5% | — |
| a bola no miolo 50% × 50% (TV no PC em pé; informativo) | 87,5% | 83,8% | — |

A TV larga (deitada) fica bit a bit igual (`teste-camera` P sem mudança). O que NÃO entrou (medido): a zona morta de 2 m na
aproximada (o vai e volta com a pessoa passiva 11,3/11,8 por minuto, acima do de antes + 1) e 2,5 m (10,5/10,9); a mola mais
dura (ômega 3,6), a antecipação de 3 m e o avanço de 0,35 não seguraram o vai e volta. A TV do item 66 sem os ajustes do plano
fechado (a área pelo intervalo vazio e o teto em m/s² fixo) reprovava o M11 (480–559°/s²) nas 8 linhas. No PC em pé a bola sai
um pouco do miolo (87,5 → 83,8%, informativo): a TV nova põe espaço à frente da bola, e a janela estreita tem pouca largura.

**A bola alta no Modo Livre (item 86).** O `enquadrar` recebia só o ponto da bola no gramado: com a Altura 20 e a Distância 0
(a câmera alta e perto), a bola subindo saía por cima. Agora os pontos são os de `pontosDoQuadro`: nas câmeras de lado, a bola
na altura dela até a que cabe nas margens com o chão debaixo dela (`alturaQueCabe`, a mesma régua da TV do §18) e o chão
debaixo dela, os dois com a prioridade (`nBola`: se tudo não cabe, só eles). No Livre de verdade com a pessoa parada (6
partidas de 3 min, `teste-camera` L2): a bola acima de 3 m fora 4,6 → 0,5% no celular (sem o enquadrar, 0,6%) e 1,4 → 0,0% no
PC; o controlado fora 18,0 → 15,2% e 16,4 → 12,5%; nas 3 partidas da demo (`teste-camera` L, a mesma Altura e Distância)
28,6 → 0,0% no celular e 12,5 → 0,0% no PC; na página (?modo=livre no celular, Altura 20 e Distância 0, sementes 4 e 5) a bola
alta fora 3,1 → 0,0% e 7,3 → 0,5%.

### 18.2 O tiro livre longe abre a TV pelo corte (item 87, categoria F)

O que ficava do item 66: no celular (42 m vistos no foco) o tiro livre da IA a 30–35 m da linha não punha a área inteira no
quadro em 38% da grade (a bola e o gol sim; `teste-camera` G3, 61,9%). O tiro livre da pessoa é atrás do cobrador (#490). A
FILA estimava ~46 m no foco; medido aqui, os centrais a 33–35 m pedem até 52 m. Contrato "Câmera de TV (item 66)", parte "Bola
parada na TV".

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| Nesky, GDC 2014, "50 Camera Mistakes" (#42; §18 acima) | A distância, a altura e o fov da câmera mudam juntos e devagar; a lente que "respira" incomoda | A TV abre pela distância, a altura e a largura vista juntas (`perfilAjustado(p, k, k)`: o ângulo e o fov iguais, como o "afastar" × 1,06 do item 66) e nunca de forma contínua |
| Eiserloh, GDC 2016 (§18 acima); Owens via Chen & Carr 2015, Videomaker 2012 | O corte não enjoa, o travelling rápido sim; o fov da TV é fixo dentro do plano | A abertura só muda no CORTE: no quadro da montagem (o cobrador posto) e no do chute (a bola rolou) |
| StreamGeeks, cap. 11 (§18.1) | A câmera 1 do futebol é o plano aberto do jogo; o diretor troca de plano por corte | O plano mais aberto só nessa bola parada, e de volta ao de sempre no chute |
| A régua do item 66 (`teste-camera` G1–G3, R1) | A área com os 4 cantos e o alto das 2 traves a \|NDC\| ≤ 0,94; o controlado ≥ 34 px no 844×390 | O mesmo `alvoTV` no corte decide o menor k que põe a área e a bola (passos de 0,005); os jogadores ≥ 30 px com ela aberta |

**As escolhas medidas** (`teste-camera` G3/G3b, a grade de 252 pontos de 30–35 m, z ±25): com o teto da abertura em 1,15 a área
inteira em 90,5% (os centrais a 33–35 m pedem 1,155–1,235); 1,20 dá 96,8%; 1,25 dá 100% com o jogador de 1,8 m na bola a 30,9 px
(mediana; o mínimo, na bola do lado de lá, 25,4) e na marca do pênalti a 32,2 px. Ficou o 1,25 (52 m vistos no foco no pior
caso). No PC (47,7 m) a área já cabia em 100% de 18 a 35 m na régua do teste; pela régua mais justa da abertura (a bola na caixa
do alvo) 16 pontos abrem um pouco (k ≤ 1,07; o jogador 42,7 px).

Medido (antes → depois; `teste-camera` G3 na grade e P nas partidas, `teste-camera-tela` K na página com o tiro livre da IA a 33 e
34 m pelo `faltaDeTeste`):

| | antes | depois | meta |
|---|---|---|---|
| a área inteira, tiro livre a 30–35 m (celular · PC; grade de 252) | 61,9 · 96,8% | 100 · 100% | ≥ 95% |
| o jogador de 1,8 m na bola, com a TV aberta (celular; mediana · mínimo) | — | 30,9 · 25,4 px | mediana ≥ 30 |
| na página, a falta a 33 m · 34 m (celular): a área | 97,0 · 98,2% | inteira · inteira | inteira |
| … k; o controlado | 1 · 1; 33,6 · 35,5 px | 1,17 · 1,09; 30,3 · 32,4 px | ≥ 30 px |
| … os jogadores no quadro (mediana) e o cobrador (informativos) | 33,6 · 32,2; 32,5 · 34,7 px | 29,4 · 29,6; 29,4 · 31,7 px | — |
| … a torcida em pixels (a régua do `teste-estadio` item 10) | 8,6 · 7,2% | 11,6 · 8,6% | ≥ 1% |
| … a abertura e a volta | — | 2 mudanças, as duas por corte (na montagem e no chute) | só por corte |
| partidas (20 da demo · 10 com a pessoa passiva): aberturas no celular; k; a área inteira aberta; o controlado | — | 3 · 0; 1,04–1,06; 100%; 32,8–33,2 px | — |

Nas 30 partidas a TV abriu 3 vezes no celular (0,15 por partida da demo) e nenhuma no PC; fora desses instantes, nada muda (os
outros M do `teste-camera` P iguais, a câmera da página = a do Node no J1). O preço: com a TV aberta tudo fica ~1/k menor (no pior
caso da grade, ~20%); os 5 jogadores no quadro da falta a 33 m da página ficam a 29,4 px (mediana).

## 19. Gráficos do celular (item 45 da FILA; plano em `PLANO-GRAFICOS.md`; `js/render/cena.js`, `render/campo.js`, `render/texturas.js`, `render/gramado.js`, `render/bandeiras.js`, `render/torcida.js`, `render/impostor.js`, `main.js`, `hud.js`, `tools/lib/cor-aces.mjs`)
Pedido do dono (fila antiga, "Urgente"): "melhora extrema dos gráficos no celular (qualidade baixa/média)"; na FILA (item 45,
categoria I, aprovada): "AA barato na Média, gramado e cor de dia ... teste-graficos-celular no navegador (serrilhado nas
linhas, contraste, chamadas ≤ +2), que reprova hoje, mantendo a CPU p95 ≤ 6 ms. Pedir ao dono 1 minuto com `?perf=1` num
celular de verdade". Esta seção junta as três pesquisas do plano — o antisserrilhado, a cor e o gramado, e a auditoria do
código na main `e41aa791` — e a revisão delas. Nada foi medido em aparelho: os custos de GPU são estimativas tiradas das
fontes, e as cores são contas com os shaders do three r170 e a luz do `cena.js` (`node golaco/tools/lib/cor-aces.mjs --auto`
refaz todas e confere as cópias da luz pelo texto do `cena.js` e do `campo.js`). A tabela antes → depois, medida pelos dois
testes novos (`teste-graficos-celular` e `teste-graficos-pagina`, seção 4 do plano), está na §19.1 (o PR #639), com o que a
medida corrigiu nesta pesquisa.

**O que a auditoria achou** (o celular de referência: 844×390, dpr 2, Média; as linhas são as da main `e41aa791`).
- **Sem antisserrilhado na Média:** o buffer de 1266×585 vai à tela ampliado ×1,333 sem MSAA (`config.js` 412-416:
  `antialias false`, `pixelRatioMax 1.5`). O `config.js` é do fecho do hash: a tabela de AA nova mora no render, e o
  `QUALIDADE.antialias` fica como legado (duas fontes de verdade, escrito no contrato).
- **Finos tracejados:** as peças do gol são uma malha só (`campo.js:189-216`). A ~50 m (30 px/m no foco) as hastes do véu
  (Ø 5,6 cm) ficam com 1,7 px, as cordas (Ø 2,4 e 2,8 cm) com 0,7–0,8 px e o mastro da bandeirinha (Ø 3,6 cm) com 1,1 px; no
  gol de lá 0,5–1,2 px; o mastro do canto de lá 0,55 px. As linhas do campo e a trama da rede já têm a largura mínima.
- **Recortes:** a bandeira corta em 0,5 sem compensar o mip e escreve alfa 1,0 (`bandeiras.js:99`): some aos pedaços de
  longe; a torcida já compensa (`torcida.js:127-134`); os letreiros com `alphaTest` só aparecem no pré-jogo.
- **O gramado:** ΔL OKLab das faixas 0,104 na tela (0,078 no albedo: no meio-tom o ACES dá 0,0024 de L por 1% de radiância,
  contra 0,0018 sem ele, ×1,33); L 0,579, C 0,128, h 134,8° (a textura já é azulada, h 133–135°, e o ACES sobe o croma ~17%,
  0,109 → 0,128); 20 faixas de 5,25 m a partir de x = 0, com a borda a 0,75 m da linha da grande área e a 0,25 m da pequena;
  longe − perto ΔL ≈ 0 (de dia a névoa começa a 150 m e o shader do gramado não tem termo de vista); manchas de 1,2 m por
  pixel com alfa ≤ 20/255 que puxam a matiz; a linha (Lambert `0xf3f6f1`) com pico L 0,908.
- **O resto:** o painel `?qps` só com médias de 0,5 s, escondido atrás da tela antes do jogo e mostrando ~60 quando ela
  desenha 30 (soma o tempo de todos os quadros do navegador); a queda automática Média → Baixa silenciosa, sem gravar e sem
  recriar o renderizador (o `cena.js` passa a guardar `antialias false` com o contexto em MSAA e a próxima troca compara com o
  valor errado); o redimensionar faz até 8 atribuições a `canvas.width/height` por mudança (o `window` e o `visualViewport`,
  e o `setPixelRatio` já chama o `setSize`); a recriação do renderizador perde o `aria-label`, o `inert`, o
  `localClippingEnabled` do vão das placas e a mira aquecida; nenhum ouvinte de perda de contexto; ~~o `compile()` do r170
  só percorre o visível~~ (errado: ele percorre a cena inteira, §19.1); nenhum teto de quadros nos celulares de 90–165 Hz; o
  iPad entra como celular e cairia na Média com MSAA (2049×1536 × 4 amostras, ~100 MB no Safari); nenhum teste mede tom,
  contraste, faixas ou serrilhado.

**Fontes e o que se aproveitou de cada uma: o antisserrilhado.**

| Fonte | O que se aproveitou |
|---|---|
| Chromium, `drawing_buffer.cc` — https://chromium.googlesource.com/chromium/src/+/main/third_party/blink/renderer/platform/graphics/gpu/drawing_buffer.cc | No Chrome Android (Skia Ganesh, o padrão) o MSAA do canvas faz a média das amostras dentro da memória da GPU pelo `EXT_multisampled_render_to_texture`, e a profundidade é descartada no fim do quadro; com o Graphite ("Skia is not using ANGLE … so we can't use implicit resolve"), no Mac e no iOS é uma passada separada; o SwiftShader não é excluído. Daí: MSAA 4× do PRÓPRIO canvas na Média, sem passada extra, e nenhum render target depois da passada principal (forçaria tirar e repor as amostras) |
| Chromium, `web_graphics_context_3d_provider.h` — https://github.com/chromium/chromium/blob/main/third_party/blink/public/platform/web_graphics_context_3d_provider.h — e `webgraphicscontext3d_provider_impl.cc` — https://chromium.googlesource.com/chromium/src/+/main/content/renderer/webgraphicscontext3d_provider_impl.cc | 4 amostras por padrão: o número não se escolhe pelo canvas (Chrome 4×, WebKit min(4, MAX_SAMPLES)) |
| Chromium, `gpu_driver_bug_list.json` — https://github.com/chromium/chromium/blob/main/gpu/config/gpu_driver_bug_list.json | Entrada 268: o Android limitado a 4×; 231: o redimensionar emulado nos Adreno 4xx/5xx; 280: o `readPixels` com o MSAA implícito falha em alguns Adreno (só importa para ferramenta no aparelho) |
| Chromium, `gpu_finch_features.cc` — https://github.com/chromium/chromium/blob/main/gpu/config/gpu_finch_features.cc —, o commit do experimento no Android — https://chromium.googlesource.com/chromium/src/+/0d6f3f0d4a560deded1fa7f4194ea6d3fb408fa1 — e o blog do Google — https://blog.google/chromium/introducing-skia-graphite-chromes/ | O Graphite vem ligado por padrão só no Apple e no Windows; no Android é um experimento desde 06/02/2025, em aparelhos que já usavam Ganesh/Vulkan (Pixel 6/7, S23), de fatia desconhecida: o painel mostra o modo provável |
| Chromium, `webgl_rendering_context_base.cc` — https://chromium.googlesource.com/chromium/src/+/main/third_party/blink/renderer/modules/webgl/webgl_rendering_context_base.cc — e `html_canvas_element.cc` — https://chromium.googlesource.com/chromium/src/+/main/third_party/blink/renderer/core/html/canvas/html_canvas_element.cc | O `Reshape` volta cedo com o mesmo tamanho (linha 2491) e o `getContextAttributes().antialias` devolve o `DrawingBuffer::Multisample()` (3921). Daí: o `cena.js` guarda o AA REAL do contexto (nunca o nome da qualidade) e o redimensionar ganha uma guarda — com o mesmo tamanho o ganho é de JS; numa mudança de verdade cada dimensão realoca (~24 MB com MSAA), inevitável pela API |
| `EXT_multisampled_render_to_texture` — https://skia.googlesource.com/external/github.com/KhronosGroup/OpenGL-Registry/+/85d924a5165e7206f4c73c8c10307658dc2bbe10/extensions/EXT/EXT_multisampled_render_to_texture.txt — e o CL 671643005 do Chromium — https://codereview.chromium.org/671643005/patch/40001/50001 | O resolve implícito: as amostras não saem da memória do tile |
| ANGLE: `renderergl_utils.cpp` — https://chromium.googlesource.com/angle/angle/+/refs/heads/main/src/libANGLE/renderer/gl/renderergl_utils.cpp —, `vk_renderer.cpp` — https://chromium.googlesource.com/angle/angle/+/refs/heads/main/src/libANGLE/renderer/vulkan/vk_renderer.cpp — e `FrameBufferMtl.mm` — https://chromium.googlesource.com/angle/angle/+/refs/heads/main/src/libANGLE/renderer/metal/FrameBufferMtl.mm | No Linux o ANGLE/Vulkan expõe a extensão: no CI (SwiftShader) o modo provável é o implícito EMULADO (a 1ª leitura, pela emulação da média na GPU só em GPU por tiles, `vk_renderer.cpp:6356-6361`, dava passada separada; a revisão, pela extensão exposta, dá o emulado). Como as duas leituras não fecham, a sonda do teste confere `antialias` e `SAMPLES` e reprova como "teste inválido" se não der 4 |
| WebKit, `WebGLDefaultFramebuffer.cpp` — https://github.com/WebKit/WebKit/blob/main/Source/WebCore/html/canvas/WebGLDefaultFramebuffer.cpp — e o `GraphicsContextGLANGLE.cpp` do Safari 17.4 — https://github.com/WebKit/WebKit/blob/releases/Apple/Safari-17.4-macOS-14.4/Source/WebCore/platform/graphics/angle/GraphicsContextGLANGLE.cpp | No Safari do iOS a média sai SEMPRE por `blitFramebuffer` a cada quadro ("FIXME: figure out more efficient solution for iOS"): grava e relê 23,7 MB por quadro, ~1,42 GB/s a 60 qps, ~140 mW pela régua da Arm e +~24 MB de memória real. Daí: o teto de 60, a queda gravada, o teto dos tablets e o `?aa=0` |
| SwiftShader, `VkPhysicalDevice.cpp` — https://swiftshader.googlesource.com/SwiftShader/+/refs/heads/master/src/Vulkan/VkPhysicalDevice.cpp — e `Constants.hpp` — https://swiftshader.googlesource.com/SwiftShader/+/HEAD/src/Pipeline/Constants.hpp | Anuncia 1 e 4 amostras e tem as posições do 4×: o CI consegue medir o MSAA (a Alta já roda com `antialias: true` no `teste-rede-tela` e no `teste-corpo-tela`), com o custo na CPU (rever o `tempos-ci`) |
| Arm, Mali GPU Best Practices — https://armkeil.blob.core.windows.net/developer/Arm%20Developer%20Community/PDF/Arm%20Mali%20GPU%20Best%20Practices.pdf | "Use 4x MSAA if possible; it's not expensive"; "Don't use glBlitFramebuffer() to implement multisample resolve"; ~100 mW por GB/s (a régua da Arm e da Khronos); o alpha-to-coverage é "really just an implicit discard" (a mesma profundidade tardia do `discard`). Daí: o MSAA do canvas, nunca o de um render target do three (a média sai por cópia, `WebGLTextures.js:2016`; o `WEBGL_multisampled_render_to_texture` que o three procura não existe no Chrome) |
| Khronos, Vulkan-Samples, msaa — https://github.com/KhronosGroup/Vulkan-Samples/blob/main/samples/performance/msaa/README.adoc | +3% de banda num Mali-G76 com a média na GPU |
| Qualcomm, Anti-aliasing with Adreno — https://docs.qualcomm.com/bundle/publicresource/80-71528-1/topics/anti_aliasing_with_adreno.md — e Meta, Mobile MSAA analysis — https://developers.meta.com/horizon/documentation/native/android/mobile-msaa-analysis/ | No Adreno, +10–15% de tempo de GPU (0,5–1,5 ms por quadro numa área maior, no Quest); escalando para 740.610 px, ~+0,2–0,7 ms (estimativa) |
| Imagination (PowerVR), MSAA performance — https://docs.imgtec.com/performance-guides/graphics-recommendations/html/topics/msaa-performance.html — e analytical AA — https://docs.imgtec.com/performance-guides/graphics-recommendations/html/topics/preferred-analytical-aa-solution.html | "2x virtually free, 4x noticeable": o PowerVR GE8xxx é candidato à Baixa por padrão, pela GPU lida no `WEBGL_debug_renderer_info` (a medir com o dono) |
| Unity, URP anti-aliasing — https://docs.unity3d.com/6000.1/Documentation/Manual/urp/anti-aliasing.html —, Godot, 3D antialiasing — https://docs.godotengine.org/en/stable/tutorials/3d/3d_antialiasing.html — e NVIDIA, FXAA sample — https://docs.nvidia.com/gameworks/content/gameworkslibrary/graphicssamples/opengl_samples/fxaa.htm | Onde as fontes divergem: Unity e Godot recomendam FXAA no celular porque já desenham num buffer intermediário (lá o MSAA sai por passada separada); o nosso jogo desenha direto no canvas, o único caminho com a média na GPU no Chrome Android. O FXAA custa ~1–3 ms num celular médio (extrapolado dos 0,88 ms a 1080p numa GTX 460), borra a textura, a rede e as linhas de 12 cm e, no r170, a cena num render target perde o tom e o sRGB (`WebGLRenderer.js:1792-1804`). Não entraram o FXAA, o SMAA (3 passadas, +64 KB) nem o TAA |
| three.js r170: `WebGLRenderer.js` — https://github.com/mrdoob/three.js/blob/r170/src/renderers/WebGLRenderer.js —, `WebGLProgram.js` — https://github.com/mrdoob/three.js/blob/r170/src/renderers/webgl/WebGLProgram.js —, `WebGLTextures.js` — https://github.com/mrdoob/three.js/blob/r170/src/renderers/webgl/WebGLTextures.js —, `TAARenderPass.js` — https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/TAARenderPass.js — e `alphatest_fragment` — https://github.com/mrdoob/three.js/blob/r170/src/renderers/shaders/ShaderChunk/alphatest_fragment.glsl.js | O `setSize` usa o pixel ratio ANTIGO (só o `setPixelRatio` o muda): o redimensionar passa a um `setDrawingBufferSize(w, h, pr)` só; o `alphaToCoverage` tira o `#define OPAQUE` e liga o `SAMPLE_ALPHA_TO_COVERAGE` também no ShaderMaterial, com programas separados pelo bit (`WebGLProgram.js:744`, `WebGLPrograms.js:564`); o `alphatest_fragment` já faz `smoothstep(alphaTest, alphaTest + fwidth(a), a)` com A2C (os letreiros); ~~o `compile()` percorre só o visível (`traverseVisible`)~~ o `compile()` percorre TODOS os objetos da cena (os materiais pelo `scene.traverse`, também os escondidos; só as luzes pelo `traverseVisible`: corrigido no C12, §19.1); o `TAARenderPass` só acumula com a cena parada (rastro na bola e nos jogadores) |
| web3dsurvey: MAX_SAMPLES — https://web3dsurvey.com/webgl2/parameters/MAX_SAMPLES —, EXT_disjoint_timer_query_webgl2 — https://web3dsurvey.com/webgl2/extensions/EXT_disjoint_timer_query_webgl2 — e KHR_parallel_shader_compile — https://web3dsurvey.com/webgl2/extensions/KHR_parallel_shader_compile | MAX_SAMPLES 4 em ~98% dos Android e ≥ 4 em 100% dos iOS; o tempo de GPU só em 0,43% dos Android e 0,22% dos iOS (o painel mostra "—" sem ela); a compilação paralela em 0,23% dos Android e 98,6% dos iOS: recriar o contexto TRAVA a tela no Android. Daí: a queda automática não recria (cai o pixel ratio e as sombras, o MSAA fica até a próxima carga) e a troca pela pausa mostra a tela de carregar por cima, sem transição |
| Firefox, bug 1769283 — https://bugzilla.mozilla.org/show_bug.cgi?id=1769283 — e Stack Overflow, o `WEBGL_debug_renderer_info` obsoleto no Firefox — https://stackoverflow.com/questions/69055946/what-does-the-message-webgl-debug-renderer-info-is-deprecated-in-firefox-and-wi | O Firefox usa a preferência `webgl.msaa-samples` (padrão 4; fatia pequena); lá o painel lê a GPU pelo `gl.RENDERER` comum |
| Apple, Choosing a resource storage mode for Apple GPUs — https://developer.apple.com/documentation/metal/choosing-a-resource-storage-mode-for-apple-gpus | O armazenamento sem memória só vale nos MS implícitos do ANGLE/Metal, não no renderbuffer do WebKit: no iPhone o MSAA é memória de verdade |
| Khronos, WEBGL_lose_context — https://registry.khronos.org/webgl/extensions/WEBGL_lose_context/ | A perda de contexto provocada no teste (`loseContext()` → `restoreContext()`): os +24 MB do MSAA no iOS a tornam mais provável, e os ganchos `aoRecriar` (a A2C dos finos, a altura do buffer, a mira) rodam também no `webglcontextrestored` (o three se recupera sozinho, os ganchos não) |

**Fontes e o que se aproveitou de cada uma: alfa, silhuetas e objetos finos.**

| Fonte | O que se aproveitou |
|---|---|
| Golus, "Anti-aliased Alpha Test: The Esoteric Alpha To Coverage" — https://bgolus.medium.com/anti-aliased-alpha-test-the-esoteric-alpha-to-coverage-8b177335ae4f | A fórmula `a = (a − 0,5)/max(fwidth(a), 1e-4) + 0,5` com o `#ifdef ALPHA_TO_COVERAGE` e o `discard` de sempre no `#else`; a compensação do alfa pelo nível do mip (Castaño, que a torcida já tem) também nas bandeiras. Na torcida e nas bandeiras a A2C só entra se o teste medir ganho em dois quadros com a câmera andando: o torcedor de poucos px pode ficar translúcido. O "falls back to alpha test" dele vale no Unity/D3D, não no GLES |
| Khronos, `OES_sample_variables` (o texto do ES 3.0.2 sobre SAMPLE_BUFFERS) — https://skia.googlesource.com/external/github.com/KhronosGroup/OpenGL-Registry/+/master/extensions/OES/OES_sample_variables.txt | Sem MSAA o alpha-to-coverage não faz nada no GLES/WebGL (o fragmento passa sem recorte): a Baixa mantém o `discard` e a A2C liga só com `SAMPLES ≥ 2` no contexto ATUAL (a queda deixa a Baixa com MSAA) |
| Khronos, GLSL ES 3.00 (o qualificador `centroid`) — https://registry.khronos.org/OpenGL/specs/es/3.0/GLSL_ES_Specification_3.00.pdf | Com MSAA o pixel da silhueta é sombreado no centro, mesmo fora do triângulo, e a UV lê o vizinho no atlas (franjas e pixels soltos: um artefato NOVO). Nos shaders próprios a UV da amostra vai num varying `centroid` e a derivada sai da cópia sem ele (as derivadas de entradas `centroid` podem sair imprecisas); nos atlas do three, 2–4 px de sangria se o teste acusar |
| Humus, Phone-wire AA — http://www.humus.name/index.php?page=3D&ID=89 | Largura mínima de ~1 px e o alfa na razão do quanto o fio cresceu ("a very natural looking wire" junto com o MSAA): as linhas do campo e a trama da rede já fazem; vale nas hastes, cordas e mastros (o vértice sai do eixo na direção lateral da tela), com o esmaecimento pela A2C com MSAA e por mistura na Baixa. Com 4 amostras, um fio de menos de ~1/4 de pixel ainda acende e apaga entre quadros |

**Fontes e o que se aproveitou de cada uma: o ritmo de quadros.**

| Fonte | O que se aproveitou |
|---|---|
| WebKit, o teste do rAF no modo de pouca energia — https://webkit.googlesource.com/WebKit/+/2538ba1dc66c1a9ab694bc167c5d56293dae7e8e/LayoutTests/fast/animation/request-animation-frame-throttling-lowPowerMode.html —, Motion, "When browsers throttle requestAnimationFrame" — https://motion.dev/blog/when-browsers-throttle-requestanimationframe — e o fórum da GreenSock — https://greensock.com/forums/topic/26826-any-way-to-keep-gsap-running-at-60fps-while-mobile-device-is-in-low-power-mode/ | O iPhone em pouca energia limita o rAF a ~30 qps (o WebKit testa um intervalo de 30 ms), e o limiar da queda é `qps < 30`: ela dispararia por acaso e, gravada, deixaria o aparelho na Baixa para sempre. Daí: na sessão a queda segue como antes e só GRAVA com a janela lenta de verdade (a mediana dos intervalos); o ritmo preso em 30 com pouco tremor só grava quando o nível de baixo desenha mais rápido (a regra do plano, "duas janelas lentas seguidas", quase nunca gravava: §19.1); nunca com webdriver, `?prints=1` e `?demo=1` |
| iGeeksBlog — https://www.igeeksblog.com/this-hidden-safari-setting-unlocks-120hz-scrolling/ — e Macworld — https://www.macworld.com/article/3040366/enable-faster-scrolling-in-safari-and-more-with-this-hidden-setting.html | O Safari do iPhone já segura o desenho perto de 60 por padrão: o teto de 60 pesa no Android, onde também corta pela metade o custo do MSAA nos 120 Hz. O *n* do teto é max(1, floor(Hz/60 + 0,1)): 90 Hz sem teto (45 regulares ou 60 aos trancos seriam piores), 144 Hz a 72, 165 Hz a 82,5 (o `round` dava 55) |

**Fontes e o que se aproveitou de cada uma: o tom e a cor.**

| Fonte | O que se aproveitou |
|---|---|
| three.js r170, `tonemapping_pars_fragment` — https://github.com/mrdoob/three.js/blob/r170/src/renderers/shaders/ShaderChunk/tonemapping_pars_fragment.glsl.js —, `meshlambert` — https://github.com/mrdoob/three.js/blob/r170/src/renderers/shaders/ShaderLib/meshlambert.glsl.js — e `common` (BRDF_Lambert) — https://github.com/mrdoob/three.js/blob/r170/src/renderers/shaders/ShaderChunk/common.glsl.js | As fórmulas exatas, copiadas para o `cor-aces.mjs` (o `--auto` confere os trechos no three do cache do CDN): Lambert = albedo/π; o hemisfério `mix(chão, céu, 0,5·N·L + 0,5)`; o sol `dotNL·cor·intensidade`; no fim do shader o tom, depois o sRGB, depois a névoa. Com a luz de dia do `cena.js`, E/π no chão = (1,034; 1,029; 1,054) |
| three.js, PRs #19696 (o ×1/0,6 do ACES, 2020) — https://github.com/mrdoob/three.js/pull/19696 —, #27366 (o AgX) — https://github.com/mrdoob/three.js/pull/27366 —, #27668 (o Khronos Neutral, fev/2024) — https://github.com/mrdoob/three.js/pull/27668 — e o fórum sobre o AgX do three × o do Blender — https://discourse.threejs.org/t/is-agx-tonemapping-implemented-correctly/60609 | As versões que o r170 traz (o AgX do r160 com a gama corrigida no r161, #27413), comparadas lado a lado (tabela abaixo) |
| Filament #7236 — https://github.com/google/filament/pull/7236 —, iolite, AgX mínimo — https://iolite-engine.com/blog_posts/minimal_agx_implementation —, model-viewer, tone mapping — https://modelviewer.dev/examples/tone-mapping —, Khronos PBR Neutral — https://github.com/KhronosGroup/ToneMapping/tree/main/PBR_Neutral — e o anúncio da Khronos — https://www.khronos.org/news/press/khronos-pbr-neutral-tone-mapper-released-for-true-to-life-color-rendering-of-3d-products | O AgX acinzenta (o gramado novo sairia com C 0,070 e ΔL 0,037; a linha 0,832); o Neutral satura os verdes escuros (a subtração do deslocamento) e pede exposição 1,40, o que muda a cena inteira (uniformes, torcida, rostos, a rede com L* ≥ 85). Daí (D2): manter o ACES e corrigir no albedo; o Neutral fica no `?tom=neutro` com a exposição × 1,40, só para comparar |
| Hill, o ajuste do ACES citado no código do three (`ltc_blit.fs`) — https://github.com/selfshadow/ltc_code/blob/master/webgl/shaders/ltc/ltc_blit.fs | A curva RRTAndODTFit, invertida EXATAMENTE por canal (a raiz não negativa da quadrática; vale para a saída do ajuste em [−0,00038; 1,0165)): o albedo escolhido pela cor da tela, não por tentativa |
| Ottosson, OKLab — https://bottosson.github.io/posts/oklab/ | A régua de cor de todas as metas (L, C, h) |

**Fontes e o que se aproveitou de cada uma: o gramado.**

| Fonte | O que se aproveitou |
|---|---|
| UEFA Pitch Quality Guidelines 2025, §4.3.1 "Mowing and pitch presentation", pp. 21–22, Fig. 15 — https://www.nzs.si/sites/default/files/media/document/UEFA%20Pitch%20Quality%20Guidelines%20-%202025%20Edition.pdf (conferido no PDF, que passa de 10 MB) | "The first four bands of the pitch should always be exactly 5.5m wide. The five remaining bands in each half should then be of a uniform width, finishing at the halfway line (on 105m pitches these bands will be 6.10m wide …)"; "No other form of grass cutting (diagonal, circles, etc.) is permitted for UEFA matches"; "The final two cuts should be made towards the main camera position". Na Fig. 15 a faixa junto da linha de fundo é clara, a 9ª clara e a 10ª escura (a paridade é GLOBAL). Daí (D5): 18 faixas, as bordas a {0; 5,5; 11; 16,5; 22; 28,1; 34,2; 40,3; 46,4; 52,5} m de cada linha de fundo (a pequena área, a marca do pênalti e a grande área caem em bordas), claro e escuro dos dois lados da linha do meio; atrás das linhas de fundo a alternância continua com 5,5 m |
| Premier League Pitch Standards Framework 2025, K.23 — https://resources.premierleague.pulselive.com/premierleague/document/2025/06/06/6b9e7b0e-e3ac-4510-a055-7217321a819f/Premier-League-Pitch-Standards-Framework-2025-Edition.pdf | O mesmo texto da UEFA, sem padrões circulares nem diagonais |
| LFP, Règlement Championnat des Pelouses BKT 2024/25, art. 15 — https://www.lfp.fr/assets/24_25_Reglement_Championnat_Pelouses_BKT_05_08_2024_52df199c86.pdf —, Ligue 1, "o gramado" — https://www.ligue1.com/Articles/NEWS/2021/09/07/user-s-manual-the-pitch — e Reformsports (secundária) — https://en.reformsports.com/different-specifications-on-football-stadium-construction/ | As mesmas 4 × 5,50 + 5 × 6,10 m por metade na transversal; o desenho oficial da LFP é um XADREZ (na longitudinal 4 × 5,50 + 4 × 6,00 + 4 × 5,50, com 3 tons) e o diretor de TV dá nota a "bandas transversais bem distintas, que respeitam as linhas". O xadrez fica como opção futura por liga; vale a UEFA. Da CBF não se achou norma de faixas |
| NALP, mowing patterns — https://blog.landscapeprofessionals.org/technically-speaking-the-art-of-mowing-patterns/ | A faixa é a lâmina dobrada: a que dobra para longe da vista parece clara, e o contraste inverte no contraplano. Real, mas fica de fora (D4: as faixas sempre iguais, sem confundir) |
| Kimes 1983, Applied Optics 22(9):1364 — https://doi.org/10.1364/AO.22.001364 — e Sandmeier et al. 1998, RSE 66:222 — https://doi.org/10.1016/S0034-4257(98)00060-1 | A refletância de um dossel denso é mínima perto do nadir e sobe com o ângulo (a grama no Sandmeier): a profundidade vem do ângulo de visada, g = (1 − μ)² com μ = V.y/\|V\|, aplicada no albedo (a luz, o ACES e a noite ficam coerentes) e RELATIVA ao foco (D9: com o g absoluto as câmeras baixas clareariam o gramado inteiro em ~+11% e o aéreo do pré-jogo escureceria ~10%) |
| Koschmieder, β = 3,912/V — https://en.wikipedia.org/wiki/Visibility | A névoa real a 100 m mistura só 1–2% (com V de 20 a 40 km; 3,8% com V de 10 km): a profundidade não é névoa, e a névoa global não muda |
| `EXT_texture_filter_anisotropic` — https://registry.khronos.org/OpenGL/extensions/EXT/EXT_texture_filter_anisotropic.txt | λ = log2(Pmax/N), N = min(⌈Pmax/Pmin⌉, aniso): o grão d1 (2,9 cm) no foco fica com λ ≈ 3,2 e o d2 (11 cm) na lateral de lá com λ ≈ 2,6, os dois no limite de Nyquist. Daí (D8): MEDIR o aliasing antes; o desvanecimento pela derivada (a média continua 1) só se o longe passar do perto |
| Commons, Allianz Arena de dia — https://commons.wikimedia.org/wiki/File:Allianz_Arena_Playing_field_panorama.jpg — e à noite — https://commons.wikimedia.org/wiki/File:Allianz_Arena_Bayern_Mnichov_vs_Man.United.jpg | Só a ordem de grandeza (não servem de régua): de dia C 0,103–0,113 e h 126–127°, mais claro ao longe (L 0,52 → 0,63), sem diferença de C nem de h entre as faixas (daí a mesma C e a mesma h nas duas); à noite, foto de celular, C 0,15–0,16 e h 128–130°, +0,08 ao longe |
| Quilez, filtering — https://iquilezles.org/articles/filtering/ — e checkerfiltering — https://iquilezles.org/articles/checkerfiltering/ | Não abriram (404): o filtro de caixa sobre o degrau da faixa, `t = mix(0,5; p; clamp(2·dB/w, 0, 1))` com `w = fwidth(x) + 0,10 m` (a borda macia do corte), foi conferido pela conta |

**As contas** (`tools/lib/cor-aces.mjs`; OKLab da saída, luz de dia, ACES com exposição 1; "novo" = os albedos-alvo abaixo):

| | ACES | AgX | Neutral |
|---|---|---|---|
| Hoje, faixas | ΔL 0,104, L 0,579, C 0,128, h 134,8° | ΔL 0,069, C 0,090, h 130° | ΔL 0,079, C 0,130, L 0,515 |
| Hoje, pico da linha | 0,908 | 0,832 | 0,945 |
| Novo, exposição para L 0,579 | 1,00: ΔL 0,056, C 0,100, h 124° | 1,01: ΔL 0,037, C 0,070 | 1,40: ΔL 0,051, C 0,110; a linha de hoje 0,972 |

- **Os albedos (D1, verde realista):** o alvo é L médio 0,58 (o de hoje), ΔL 0,056 (o da foto do plano perdido), C 0,10 e h
  124 ± 3°, a mesma C e h nas duas faixas. Pela inversa: a faixa clara `#6b7f45` (linear 0,1485; 0,2112; 0,0594; L 0,607), a
  escura `#61723a` (0,1191; 0,1683; 0,0420; L 0,551) e o chão de fora `#47541d` (L 0,404, C 0,09, h 124°; hoje `0x2c5a26`, h
  143,8°, C 0,115). A razão de luminância claro/escuro no albedo cai de 1,53 para 1,26. Com h 122°: 110,126,67 / 99,114,56; com
  h 126°: 105,127,70 / 95,115,59.
- **A linha (D10):** o branco Lambert de ~1,0 sai a 0,77 linear pela curva do ACES; para o pico L 0,952 a linha precisa de ×1,8
  de radiância (×1,7 dá 0,949; ×2,0 dá 0,958). Nada de `toneMapped = false` (dá 0,98 e quebra a noite).
- **A profundidade (D7):** na TV do celular (13,04 m de altura a 48,76 m) μ é 0,66 na lateral de cá, 0,26 no foco e 0,16 na de
  lá; com o fator ≈ 0,22, L 0,554 / 0,579 / 0,588 (no PC, 0,560 / 0,579 / 0,591). O fator é calibrado pelo teste para longe −
  perto = +0,026 ± 0,008 (+11% de radiância, a foto), com |Δh| ≤ 2°; à noite começa com a metade e é medido (lá a névoa começa a
  55 m e o poço de luz do `campo.js` já escurece as bordas).
- **As manchas (D9):** só luminância, `× (1 + k·(n − 0,5))` com k ~0,08–0,12 (±4–6% de albedo); a régua σL em blocos de 8 m
  (a mancha tem 3–10 m e o d2 do grão repete a cada 7,3 m), refeita na foto de referência no passo 0 do plano.
- **O grão (D8), a pegada por pixel** (TV do celular, 6,6·10⁻⁴ rad por pixel): no foco 3,3 cm em x e 12,8 cm em z; na lateral de
  lá 5,5 cm e 35 cm.
- **A memória (Média, 844×390):** o buffer de 740.610 px tem 2,96 MB de cor simples; com o MSAA, 11,85 MB de cor 4× e mais
  11,85 MB de profundidade 4× (a média na GPU do Ganesh descarta a profundidade; no Safari e no Graphite é memória real). O
  gramado no shader deixa a textura de 2048×1024 (~11 MB na GPU com os mips) virar uma de 512×256 (~0,7 MB) só com as manchas e
  o desgaste. O teto dos tablets (D8 do dono: MSAA só com o buffer ≤ ~1,2 MP nos aparelhos de toque) limita o pior celular com
  MSAA a ~38 MB.

**As escolhas que vão ao dono** ("Depende do dono" 30; aplicada a recomendada): D1 o verde realista (h 124°, C 0,10, ΔL
0,056); D2 o ACES com a correção no albedo (AgX e Neutral só em `?tom=`); D3 a Baixa sem MSAA, com o `discard`; D4 as faixas
sempre iguais; D5 a queda automática GRAVADA (escolher a qualidade à mão apaga); D6 o teto de 60, nunca abaixo de 60, só no
celular; D7 o `?gfx=antigo` como volta ao de antes; D8 o MSAA nos tablets só até ~1,2 MP; D9 a profundidade relativa ao foco.

**Não confirmado.** Nada foi medido em celular: o custo do MSAA (Chrome Android/Ganesh: +5–15% de GPU, ~+0,2–0,7 ms;
Safari/Graphite: ~1,4 GB/s a 60 qps) é estimativa das fontes, e o minuto do dono com `?perf=1&aa=0` × `?perf=1&aa=1` (um
Android Adreno ou Mali e um iPhone) é o que fecha. O modo do MSAA no SwiftShader do CI (a sonda decide). A fatia do Graphite
no Android. A citação secundária "3.2 Mowing, p. 70" não bate com a edição de 2025 da UEFA (conferida no PDF). As fotos do
Commons são só ordem de grandeza. Os artigos de Quilez não abriram, e a auditoria correu sem os créditos do Firecrawl (busca
web comum).

### 19.1 O resultado (o PR #639): antes → depois e o que a medida corrigiu nesta pesquisa
Medido com os dois testes novos no Chromium 141 do CI (SwiftShader, MSAA 4× de verdade: a sonda confirmou `antialias` true e
`SAMPLES` 4 com o pedido), a main `e41aa791` pela referência gravada (`tools/dados/graficos-ref.json`) e o item 45 pelas
medidas de cada passo (a seção 6 do `PLANO-GRAFICOS.md`; o CI do `85aa3d20`, já com a main `5b7986a2`, passou com todas). "Forçado"
= a main com o MSAA pedido de fora. Todas as linhas abaixo VALEM no CI (reprovam fora da meta), menos as marcadas "informativa".

**`teste-graficos-celular`** (pelos módulos: o campo numa tela de 1266 × 585, a TV do celular):

| Meta | Main | Item 45 |
|---|---|---|
| S o MSAA: Média / Baixa / `?aa=1` na Baixa (`SAMPLES`) | 0 / 0 / 0 | 4 / 0 / 4 |
| A o serrilhado do campo, razão contra o sem AA ≤ 0,6 (dia: foco / gol de lá; noite: foco / lá) | 1,00 / 1,00; 1,00 / 1,00 | 0,53 / 0,50; 0,46 / 0,46 |
| F os finos, buracos ≤ 5% (Média: foco / lá; Baixa: foco / lá) | 33,3% / 55,0%; 57,1% / 62,5% | 0% / 0%; 0% / 0% |
| F os finos, cintilação ≤ 1,5 × o SSAA, a pior peça (Média: foco / lá; Baixa: foco / lá) | ×12,6 / ×5,84; ×6,49 / ×6,02 | ×1,42 / ×1,31; ×1,17 / ×1,38 |
| F a Baixa da queda (com as 4 amostras), cintilação (foco / lá) | ×1,69 / ×2,56 (forçado) | ×1,12 / ×1,35 |
| F a haste de perto (o gol de lado), cintilação (Média / Baixa / a queda) | ×4,24 / ×4,03 / ×1,17 | ×0,93 / ×0,21 / ×0,26 |
| G1 a cor na faixa do foco: L 0,58 ± 0,02, C 0,10 ± 0,01, h 124 ± 3° | 0,582 / 0,127 / 134,7° | 0,581 / 0,100 / 124,0° |
| G2 o ΔL das faixas 0,056 ± 0,008 | 0,099 | 0,056 |
| G3 as faixas (18) e a pior borda (≤ 0,10 m da UEFA) | 20; 2,59 m | 18; 0,02 m |
| G4 a profundidade, o termo longe − perto +0,026 ± 0,008 (dia / noite / Baixa; o PC pelo ângulo, 0,033) | 0 | 0,0260 / 0,0257 / 0,0260; PC 0,0326 / 0,0324 |
| G4b o foco com − sem o termo ≤ 0,005 nas 16 câmeras (a TV, o replay, as cenas, o pré-jogo, o Livre) | — | o pior −0,0034 (o aéreo) |
| G5 o pico da linha 0,952 ± 0,01 de dia; ≤ 0,97 à noite | 0,909; 0,902 | 0,952; 0,951 |
| G6 as manchas, σL em blocos de 8 m (informativa: a régua da foto não foi refeita; 0,010 ± 0,004 provisória) | 0,0049 | 0,0100 |
| D o grão, longe ÷ perto do foco, E / cintilação (informativa: o filtro só entraria se o longe passasse do perto) | ×0,70 / ×0,32 | ×0,68 / ×0,29 (sem filtro) |

**`teste-graficos-pagina`** (a página inteira, `?prints=1`, celular 844×390 Média):

| Meta | Main | Item 45 |
|---|---|---|
| S2 `SAMPLES`: o celular / o tablet 1366×1024 (o teto de 1,2 MP) / o tablet com `?aa=1` / o PC 1280×720 na Média | 0 / 0 / 0 / 0 | 4 / 0 / 4 / 4 |
| A2 o quadro inteiro (jogadores, bola, torcida, placas), razão ≤ 0,6 contra o SSAA 8×8 (TV na bola / gol no foco) | 1,00 / 1,00 (forçado ×0,53 / ×0,42) | 0,48 / 0,41 |
| K1 as franjas da silhueta com o centro do pixel FORA, ≤ 0,2% (informativa; a guarda ≤ 0,5 × a main com o MSAA forçado, desde as correções do fechamento): a torcida na TV na bola; as bandeiras (bola / foco) | forçado: 1,74%; 13,32% / 4,17% | 0,09% (0,22% na semente 7; 0% no CI); 1,74% / 0,43% |
| K2 a cobertura das bandeiras de mastro ≥ 0,8 do SSAA, a 50 / 100 m (guarda: a main sem AA já cumpria) | 0,966 / 0,935 (forçado 1,006 / 1,004) | 1,006 / 1,011 |
| P as chamadas; os triângulos (≤ ref + 1%) | 31; 91 524 | 31; 92 044 (+0,57%: os finos de 16 lados e as pontas fechadas) |
| P a CPU p95 do quadro PAREADA com a base (a mediana das diferenças ≤ +1,0 ms) | a main contra ela mesma: até +0,70 | +0,00 a +0,50 nos 5 CIs do C15 (+0,20 / +0,30 nos 2 do C14; +0,40 no `85aa3d20`, +0,50 no `187f5acb`); −0,50 a +0,80 na máquina dos testes daqui |
| P2 o painel `?perf` (p95, fase, AA, buffer, GPU, rAF); por cima da tela antes do jogo e da pausa; o qps da tela antes do jogo | não existe; escondido; mostra 60, desenha 30 | existe; por cima nos dois; mostra 30, desenha 30 |
| R a troca Média → Baixa → Média pela pausa (`SAMPLES`); a tela "Ajustando…" | 0 → 0 → 0; nunca | 4 → 0 → 4; à vista e opaca |
| R a Alta → Baixa no pré-jogo: o recorte do vão e o `aria-label` | false; null | true; "Campo 3D" |
| R o contexto perdido e restaurado: os ganchos (a A2C dos finos e da torcida, a mira) | não rodam | rodam |
| R5 a GPU que nunca diz "pronto" (o `KHR_parallel_shader_compile` falso): a carga com a tela cedo chega ao pronto | não em 90 s | 5,2–6,0 s |
| Q a queda gravada: `quedaDeTeste()` e a recarga em Automática | não existe; Média | o mesmo canvas, `SAMPLES` 4; a recarga na Baixa |
| Z as atribuições a `canvas.width/height` (o mesmo tamanho / um tamanho novo) | 8 / 8 | 0 / 2 |
| T os desenhos por segundo no celular a 90 / 120 / 144 / 165 Hz (o PC a 144 Hz) | 90 / 120 / 144 / 165 (144) | 90 / 60 / 72 / 82,5 (144) |

O download inicial (`teste-carga`): 3,45 → 3,57 MB contra a `e41aa791` (o nosso 2859 → 2978 KB, +4 KB deles da junção com o
Leilão; a folga 561,5 → 442,1 KB); contra a main de hoje, a `5b7986a2`, 3,46 → 3,57 MB (o nosso 2864 → 2978 KB, +114 KB; a folga
557,0 → 442,1 KB; a mínima, 120 KB). O medidor do painel (~21 KB) só baixa com o painel.

**O que a medida corrigiu nesta pesquisa:**
- **O `compile()` do r170 percorre a cena INTEIRA** (os materiais pelo `scene.traverse`, também os escondidos; só as luzes pelo
  `traverseVisible`): a troca pela pausa compila junto o que está escondido (a tela "Ajustando…" fica mais tempo: 3–5 s no
  SwiftShader) e nada engasga quando aparece depois.
- **O `compileAsync` do r170 nunca resolve com o contexto perdido** (a sonda do `isReady` continua e joga erro sem dono): a espera
  dos programas é própria, com o prazo de 3 s (`main.js esperarProgramas`). O SwiftShader do CI não tem o
  `KHR_parallel_shader_compile`: o caminho das GPUs de verdade só se testa com a extensão falsa (o R5).
- **A queda gravada pela mediana**, não por "duas janelas lentas seguidas": a 2ª janela já roda no nível de baixo, e exigir que
  ela também fique lenta é exigir que a Baixa NÃO resolva (0 de 20 sementes gravavam com a Média a ~25 qps e a Baixa a ~50). O
  ritmo preso em 30 grava só quando o nível de baixo desenha mais rápido; o 20 (50 ms) saiu dos divisores (nenhuma fonte de
  sistema que limite a 20).
- **Os números calibrados pela página**, não pelo modelo: o `uManchas` ficou 0,17 (a pesquisa dava 0,08–0,12; a calibração foi
  contra a meta provisória da G6, por isso informativa), o `uRasante` 0,41 de dia e de noite (o 0,22 do modelo dava ~+0,014; com
  a metade à noite, ~+0,013, fora da meta) e o pico da linha × 1,8 de dia e × 1,9 à noite.
- **A profundidade se apaga nas câmeras baixas** (`rasanteDaCamera`, de 3 a 8 m de altura): numa câmera baixa o raio do meio da
  tela toca o chão muito além do assunto (a steadicam a 106 m, a câmera do gol a 37 m), e o chão aos pés dele caía no teto de −8%.
- **A A2C entrou na torcida, não nas bandeiras**: na torcida ela ganha (as franjas na TV na bola 1,95 → 0,33%, pela régua do
  bloco 3 — a da tabela acima, com a verdade SSAA, dá 0,09% —; a cintilação da
  silhueta ×1,32 → ×1,28 do SSAA) e custa franjas nas bandeiras na frente dela; nas bandeiras não muda nada medido (ficam com o
  alfa compensado e o `centroid`). Nos letreiros, só nos OPACOS (no transparente a A2C ficava pior que a mistura).
- **O canvas opaco**: o three r170 pede o contexto com `alpha: true` e a A2C escreve no buffer o alfa da cobertura — qualquer cópia
  do canvas saía translúcida (`render/util.js alfaDoCanvas`).
- **Os finos da Baixa da queda na mistura**: com as 4 amostras que a queda deixa, a A2C de 1 px saltava entre 1 e 2 amostras
  (×2,26 o SSAA na corda do fundo); a mistura em todo contexto fechava isso mas apagava a rede atrás da franja no PC (a A ×1,15 da
  main): só a Baixa vai para a mistura.
- **A régua da A2 com o SSAA 8×8**: o 3×3 tem 3 níveis numa borda alinhada com a tela, menos que os 4 do MSAA (a borda de cima das
  placas de lá pesava ×6,46 só por isso).
- **O grão ao longe** não cintila mais que o de perto (o longe ÷ o perto ×0,29 na cintilação): o filtro pela derivada não entrou.

**As fontes que se aproveitaram** (as tabelas acima, por tema): o MSAA do próprio canvas e "nenhum render target depois" (o
`drawing_buffer.cc` do Chromium, o `EXT_multisampled_render_to_texture`, a Arm); o AA real do contexto e a guarda do
redimensionar (o `webgl_rendering_context_base.cc` e o `setDrawingBufferSize` do r170); o teto dos tablets, o teto de quadros, a
queda gravada e o `?aa=0` (o `blitFramebuffer` do WebKit, o modo de pouca energia do WebKit, o Safari perto de 60); a queda sem
recriar e a espera própria dos programas (o web3dsurvey do `KHR_parallel_shader_compile`); o painel sem o tempo de GPU na
maioria (o web3dsurvey do `EXT_disjoint_timer_query_webgl2`); os ganchos do contexto restaurado (o `WEBGL_lose_context`); a A2C só
com amostras e o `discard` na Baixa (o `OES_sample_variables`); o `centroid` com a derivada sem ele (o GLSL ES 3.00); a largura
mínima dos finos (Humus); a A2C da torcida e a compensação do alfa (Golus, Castaño); o ACES com a correção no albedo (os shaders do
r170, o ajuste de Hill, OKLab); as 18 faixas (a UEFA 2025, a Premier League, a LFP); a profundidade pelo ângulo (Kimes 1983,
Sandmeier 1998) e não pela névoa (Koschmieder); medir o grão antes de filtrar (o `EXT_texture_filter_anisotropic`). Não entraram
(com o motivo nas tabelas): o FXAA, o SMAA e o TAA (Unity, Godot, NVIDIA, o `TAARenderPass`), o AgX e o Neutral (só no `?tom=`),
o xadrez da Ligue 1 (opção futura por liga) e as faixas que invertem no contraplano (NALP).

**Ainda não confirmado:** nada foi medido num celular de verdade (o custo do MSAA no Chrome Android e no Safari, o teto num
celular de 120 Hz, o engasgo da queda); o minuto do dono com `?perf=1&aa=0` × `?perf=1&aa=1` num Android e num iPhone, com o print
do painel, é o que fecha ("Depende do dono" 30).

## 20. A sombra do estádio no gramado e nos jogadores, de dia (item 46 da FILA, categoria I; `js/sombra-estadio.js`, `render/sombra-estadio-gpu.js`, `render/cena.js`, `render/campo.js`, `render/jogador3d.js`, `render/humano3d.js`, `render/bola3d.js`, `render/estadio-generico.js`, `render/estadio-real.js`, `estadio-forma.js`)
O pedido (a fila antiga: "sombras/gráficos de dia"; a linha 46 da FILA): "sombra do estádio no gramado e nos jogadores durante o
jogo de dia". Antes, o sol e a sombra dos jogadores existiam (`render/cena.js`: o mapa de sombra justo em volta da jogada, só nos
jogadores e na bola) e a sombra da estrutura só aparecia nas CADEIRAS das plantas (a `luzDoSol` das plantas: 0,66 na cor do
vértice debaixo da cobertura). O gramado, as linhas, os gols, os jogadores e a bola ficavam ao sol em qualquer estádio.

**O que a TV mostra** (LivePictureAI, "Shadows in live sports" e "Mixed lighting and stadium camera exposure", 2026; Talru Sports
Photography, "Shooting in the shadows"; e os prints de jogo de tarde): a cobertura e as arquibancadas tapam o sol de parte do campo
e a sombra é uma borda DURA ("a near-vertical edge between two very different brightness levels"), quase reta, que segue a borda
da cobertura; na sombra o gramado e os jogadores ficam bem mais escuros e azulados (só o céu os ilumina), e a câmera de TV, com uma
exposição só para o quadro inteiro, não segura os dois lados ("expose for the sun, and the shaded half drops into near-black").
Aproveitado: a borda dura (a penumbra só do disco do sol: 0,53° × a distância até a borda, ~0,4 m a 40 m), o escuro pela luz que
some (a luz direta do sol; o céu fica) e NADA de exposição automática por quadro (o jogo é para ser jogado: no meio-termo do
operador de câmera, a sombra escura mas legível — o lado da sombra com ~0,42 do brilho do sol na tela, os jogadores ~0,64; ver
abaixo). O que não entrou: o sol que anda durante a partida (o sol do jogo é fixo: `render/cena.js`).

**A técnica.**
- **Sem mapa de sombra novo.** O mapa de sombra é uma passada a mais do ponto de vista da luz, guardando a profundidade, a cada
  quadro (Williams 1978; Evans 2014, "Variable Penumbra Soft Shadows for Mobile Devices", o custo dele no celular) e, no estádio,
  precisaria de um mapa enorme ou de cascatas para a cobertura a 30–60 m da jogada. O GPU Gems, cap. 12 ("Omnidirectional Shadow
  Mapping"): "the shadow maps can be either precalculated (for static scenes) or re-rendered every frame" — aqui a cena que faz a
  sombra (o estádio) e o sol são PARADOS durante a partida: a sombra deles no chão é uma forma fixa, calculada uma vez por
  estádio em JS e guardada numa textura de dados de 8 bits (nada é desenhado nela: 0 passada, 0 render target, 0 chamada de
  desenho).
- **A forma pela planta, como sólidos convexos projetados.** Cada peça que faz sombra vira um sólido convexo (as fatias de 1° da
  cobertura e das arquibancadas com o perfil de cada uma, as caixas das placas, dos bancos e das peças finas, os cilindros dos
  postes) e a sombra de um sólido convexo no chão é o fecho convexo dos vértices projetados pelo raio do sol (Andrew, a cadeia
  monótona). O ponto P = (x, y, z) vai ao chão em (x, z) + y · k, k = −(sx, sz)/sy (o chão que o raio de P toca). As pontas da
  cobertura parcial e da arquibancada nos cantos abertos são refinadas em 2 × 2 até 1/16 da fatia (o teste de existência da
  própria planta: `cobEm`, `temArquibancada`).
- **A distância com sinal, não a cobertura.** A textura guarda a DISTÂNCIA (m) até a borda da sombra (Green, "Improved
  Alpha-Tested Magnification for Vector Textures and Special Effects", SIGGRAPH 2007, Valve): filtrada em bilinear, a borda fica
  reta e nítida em qualquer distância da câmera (a cobertura filtrada borra a borda num texel inteiro) e a borda macia sai de uma
  smoothstep de largura conhecida (a penumbra + a pegada do pixel, pelo `fwidth` no topo do shader). A distância exata sai da
  grade binária de 0,25 m pela transformada de Felzenszwalb e Huttenlocher ("Distance Transforms of Sampled Functions", Theory of
  Computing 8, 2012: as duas passadas 1D separáveis do envelope inferior de parábolas, O(n)) para os dois lados (o sol e a
  sombra), e o texel de 0,5 m é a média das 4 células em volta do centro dele.
- **Só a luz direta do sol.** No three r170 o `onBeforeCompile` vê os `#include` fechados (a documentação do
  `Material.onBeforeCompile`; o fórum do three, "How to change size of normalMap", e a lição do item 62): o
  `lights_fragment_begin` entra aberto, pelo `THREE.ShaderChunk`, e o fator multiplica o `directLight.color` da luz de índice 0
  (o three põe primeiro a que faz sombra e, sem sombra, a ordem da cena: a do sol vem antes da `extra`) — o mesmo lugar em que
  o `getShadow` do mapa de sombra multiplica. Dentro da sombra do estádio a luz direta já é 0: a sombra do jogador não escurece de
  novo (as duas visibilidades se multiplicam na mesma luz, como os oclusores de verdade). O céu (a `HemisphereLight`) fica. A
  troca que não acha o trecho avisa (o `aplicarTrocas` do item 45).
- **Nos jogadores e na bola**: a mesma leitura, no chão do raio que passa pelo ponto do corpo (exato para tudo que está abaixo do
  que faz sombra: a cobertura está a 20–60 m, os jogadores a ≤ 2,5 m); a posição do mundo no vertex com a instância e o lote (a
  conta do `project_vertex` do three).
- **No tempo ocioso** (`requestIdleCallback`, o prazo de 200 ms e 6 ms por vez quando o jogo não deixa tempo ocioso): a máscara
  sai em ~26–40 fatias (Node: 30–120 ms no total, a maior fatia ≤ 6 ms); até ela chegar, e de noite, o fator é 1 (o desenho de
  antes), e ela entra em 0,8 s.

**O que a medida mostrou** (o `teste-sombra-estadio` em Node e o item 16 do `teste-estadio`; os números do resultado no contrato
"Sombra do estádio (item 46)"):
- o sol do jogo (−0,42; 0,74; 0,52: 48° de altura, de −x e do lado de cá) é ALTO: sem cobertura, as arquibancadas não fazem
  sombra no gramado (o raio sobe 1,42 m por metro de z e 1,76 por metro de x, e o degrau mais íngreme sobe ~0,7) — só a frente em
  pé delas (uma faixa de ~1 m no pé), as placas (0,5–0,9 m) e as peças finas; com cobertura, a sombra entra no campo pelo lado de
  cá e pelo fundo −x: de 0% (o Estádio Golaço: só o painel da torre do canto −x de cá, perto da bandeirinha, 0,4% do campo) a
  77% do campo (o San Siro); nos 29 estádios da amostra do teste, 13 com ≥ 25% do campo na sombra;
- a câmera de TV fica do lado de cá, de costas para o sol: a sombra cai no lado de cá e no fundo −x, ao pé da tela — como nas
  transmissões de tarde em que o sol vem de trás da câmera principal;
- a sombra de cada jogador aponta para (+x, −z), a mesma direção da borda da sombra do estádio (um sol só: o `SOL_DIA` lido pelo
  `render/cena.js` e o mesmo `SOLD` das plantas).

### 20.1 O resultado: antes → depois
Celular 844×390, dpr 2, Média, de dia, a câmera e o tick iguais (semente 7, o relógio parado no passo 90); "antes" = a main
`94fe1412`, "depois" = o item 46; a luminância (0–255) da tela nos mesmos pontos do chão (a grade de 1 m, longe da borda da
máscara: |d| > 1,2 m).

| medida | antes (main) | depois |
|---|---|---|
| Allianz Arena (TV): o gramado que a máscara diz na sombra (1795 pontos) | 120,2 | 50,6 (× 0,421) |
| Allianz Arena: o gramado ao sol (1148 pontos) | 123,1 | 123,1 (× 1,000) |
| Estádio Golaço, canto −x de cá: a sombra do painel da torre | 136,1 | 60,7 (× 0,446) |
| Estádio Golaço: o gramado ao sol em volta | 116,2 | 116,2 (× 1,000) |
| o mesmo quadro com a força 1 ÷ 0 (`teste-estadio` 16b–16d, Allianz): o gramado na sombra / ao sol | 1 / 1 | 0,422 / 1,000 |
| os jogadores (o peito) na sombra / ao sol | 1 / 1 | 0,637 / 1,000 |
| a sombra do jogador DENTRO da do estádio ÷ o chão ao lado (sem a do estádio: 0,500) | 0,50 | 1,11 (não dobra) |
| de noite: a diferença para o quadro sem a sombra | 0 | 0,00 |
| chamadas de desenho / triângulos (Golaço, TV) | 26 / 91 884 | 26 / 91 884 |
| texturas na GPU | 15 | 16 (a máscara, ~110 KB) |
| o quadro no SwiftShader com a leitura de 1 px (o software faz o trabalho da GPU na CPU; `?sombra=0` × o padrão, 2 cargas × 15 quadros, a média das medianas): Golaço / Allianz | 319,7 / 276,3 ms | 332,3 / 300,2 ms (+3,9% / +8,6%; o p10 +0–5%; o ruído entre cargas ±5%) |
| a CPU do quadro (CPU 4×, a demo), pareada com a base (`teste-graficos-pagina` P) | — | −0,70 ms (7,20 × 7,10 ms no p95) |
| a máscara em Node (os 3 mais pesados da amostra, a menor de 3) / a maior fatia | — | 56–117 ms / ≤ 6 ms |
| a máscara na página em fatias no tempo ocioso (SwiftShader, o Golaço, `teste-estadio` 16g) | — | 26 fatias, a maior 13 ms, ~6,5 s do pedido ao fim |
| download inicial (a folga até os 4 MB, `teste-carga`) | 442,1 KB | 392,1 KB (−50 KB: os dois módulos novos) |

O árbitro (o raio até o sol pelo sólido do jogo) contra a máscara: 29 estádios, 26 100 pontos no chão e a 1,0/1,8 m, 0
discordância longe da borda (> 0,3 m) e 97% de concordância de 0,1 a 0,3 m dela. Com o `?sombra=0` o quadro é o da main nos
mesmos pontos (2419 de 2419 no Allianz e 127 de 127 no Golaço com diferença ≤ 1 de 255). O custo que falta medir é o de uma GPU
de celular de verdade: no SwiftShader a leitura a mais no gramado e nos jogadores pesa +4–9% no quadro (uma `textureLod` R8 e ~15
contas por pixel, a mesma em qualquer estádio).

## 21. Os fotógrafos atrás do gol (item 48 da FILA, categoria I; `js/render/fotografos-dados.js`, `render/fotografos.js`, `main.js`, `render/prejogo.js`, `render/enquadramento.js`, `render/replay-roteiro.js`)
O pedido (a fila antiga do dono: "fotógrafos atrás do gol (hoje péssimos)"; a linha 48 da FILA). Antes: nenhum fotógrafo no
`golaco/` (os "péssimos" eram os do `futebol3d/`, que não se lê nem se copia).

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| UEFA, *Regulations of the UEFA Champions League 2025/26*, art. 87 ("Photographer facilities"; documents.uefa.com) | "Photographers may work behind the advertising boards along the goal lines and, if space allows, along the touchline opposite the team benches" | Os fotógrafos ficam ATRÁS das placas do fundo, nas duas pontas; nenhum na lateral dos bancos (a área técnica fica livre) |
| UEFA, *Regulations of the UEFA Conference League 2025/26*, art. 88; *Women's Under-19 2026/27*, art. 78 | "Adequate positions for photographers must be available alongside audiovisual rights-holder cameras behind the advertising boards, in principle behind each goal" | O lugar de cada um é atrás das placas do fundo, ao lado das zonas das câmeras de TV |
| UEFA, *Regulations of the UEFA Champions League 2025/26*, E.2.4 ("Low behind-goal cameras") | As câmeras baixas da TV ficam "in the two areas made available behind each goal, one on the side closest to the main camera and one on the far side of the goal" | A zona da TV no lado de LÁ do gol (z −7 a −23 m nas placas) fica vazia: é a que a câmera do gol do jogo (13 m para o lado da TV, a 60° do eixo) vê PELA boca do gol, com a rede e a torcida atrás dela |
| UEFA, *Stadium Infrastructure Regulations*, art. 5 | "At least 2m of operational space should be available behind any advertising boards to allow for pitchside operations involving ball kids, stewards, photographers, cameras and camera operators" | A pelve a 1,0 m do fundo das placas (o banquinho, o monopé e a lente cabem nos 2 m); nas plantas com a arquibancada encostada, até 0,5 m, e quem não cabe fica de fora |
| Federação de Liechtenstein (LFV), *Photographer Guidelines* (2018; as regras da UEFA nos jogos internacionais) | O colete ("bib") sempre à vista; só nas zonas reservadas atrás das linhas de fundo, nunca nas da TV; "may never work in front of the advertising boards"; espaço para o escanteio; "once the match has begun, photographers must not move from their dedicated seat"; "flash photography during the game is not permitted"; ~10 min antes, a foto do time no meio da lateral | O colete de alta visibilidade em todos; ninguém na frente da face das placas (nem a ponta da lente); cada um sentado no lugar dele o jogo todo (só a mira e a câmera se mexem); o FLASH: a regra o proíbe — fica como a escolha do dono (o plano aprovado da FILA pede o flash de noite: "Depende do dono" 53, `flash.ligado`); a foto do time no meio-campo também (idem) |
| CBF, *Diretriz Técnica Operacional — Competições CBF 2022* (o capítulo 5, Imprensa) | "Fotógrafos e profissionais de comunicação dos clubes poderão se posicionar no gramado (atrás das placas)"; "as posições mais próximas da bandeira de escanteio serão reservadas aos profissionais de fotografia dos clubes e das agências"; a cota de "FOTÓGRAFOS 24"; o supervisor de imprensa distribui e recolhe os coletes | 24 → a Média com 20 (a folga do orçamento do pré-jogo no celular), a Baixa 12, a Alta 28; um grupo perto da bandeira em cada lado (o colete amarelo-limão: clubes e agências) e o grupo perto do gol (o laranja: a imprensa); os coletes FICTÍCIOS, sem marca nem número |
| Canon (*EF 400mm f/2.8L IS III USM*: Ø 163 × 362 mm, 2,84 kg) e Sony (*FE 400mm F2.8 GM OSS*: Ø 158 × 360 mm, 2,9 kg); Canon Europe e Digital Camera World (como fotografar futebol) | A teleobjetiva fixa de 400 mm é a do futebol, num monopé; "sitting on an end line or kneeling on a sideline"; a posição boa é ao longo da linha de fundo, para o lado da bandeira | A lente de 37 cm × 16 cm (branca em 55%, preta no resto; o para-sol escuro) no monopé apoiado no chão; sentado num banquinho baixo (~40 cm) em 70% e de joelhos em 30% |
| ANSUR II (as medidas do corpo sentado) | A altura do olho sentado ~0,79 m acima do assento | O olho a ~1,12 m sentado no banquinho de 0,40 m (a lente passa por cima da placa de 0,9 m) e a ~1,25 m de joelhos |
| EA SPORTS FC 25 (a apresentação; godisageek.com, realsport101.com) | Fotógrafos, câmeras e gruas como elementos vivos do estádio que acompanham o lance | A cabeça e a lente seguem a bola e a câmera SOBE ao olho no lance perto do gol deles; na comemoração os da ponta do gol fotografam o autor |
| O próprio jogo | A luz falsa dos sinalizadores (`render/luz-falsa.js`: um uniform, nunca `PointLight`, que mudaria a chave de programa de todos os materiais do three r170); a pré-carga com 0 instâncias (a torcida, os sinalizadores); o corte por caixa contra a câmera (a torcida); a sombra do estádio (`comSombraEstadio`) | O flash: um brilho aditivo (+1 chamada só enquanto um dispara) e a luz dele num uniform só do material dos fotógrafos, 0,7 m à frente da lente (o flash aponta para o campo: a lente, as mãos e os vizinhos clareiam, a torcida atrás dele não); as malhas como `InstancedBufferGeometry` de 1 instância (0 = nada, nenhuma chamada; a do 1º quadro compila o programa sem desenhar); o corte por fotógrafo (a esfera que envolve o corpo em todas as miras) |

**A técnica.**
- **Uma malha montada na CPU por quadro, só com quem está no quadro**: os vértices de cada fotógrafo saem da pose dele (4 quadros
  rígidos — a base, o tronco, a cabeça e a câmera — e os segmentos dos braços e do monopé entre as juntas: a IK de dois ossos do
  ombro à mão, o monopé do pé no chão ao colar da lente). A mesma conta em JS dá os testes (o `teste-estadio` 17d confere a malha
  da página contra ela) e o desenho; nada de shader próprio para o corpo (o Lambert do three com as cores por vértice, a sombra do
  estádio, a sombra dos jogadores e a luz falsa).
- **Dois níveis pela distância**, com folga: o de perto (~270 triângulos: as pernas, o banquinho, o tronco com o colete, a cabeça
  com o cabelo, os braços, a câmera, a lente, o para-sol e o flash) até 38 m da câmera; o de longe (a LOD baixa, 30 triângulos: o
  bloco das pernas, o tronco, a cabeça e a lente) até 76 m; depois, nada (na TV do celular, a 40–70 m, eles têm 10–25 px). Assim o
  pior plano do pré-jogo, que já estava no limite (128,9 mil triângulos no plano geral e nas escalações), recebe só os de longe.
- **O cone das câmeras de trás do gol** decide onde NÃO ficam: a câmera do gol do jogo (o corte depois do gol) vê pela boca do gol
  o fundo do lado de lá; o plano "atrás do gol" do replay fica 13 m atrás da linha, alto, por cima dos fotógrafos; a "Atrás" do
  Livre nunca passa das placas. A conta da câmera do gol saiu do `render/camera.js` (three) para o `render/enquadramento.js` (puro,
  `poseCameraGol`), e a do plano do replay para o `render/replay-roteiro.js` (`poseAtrasReplay`): o `teste-fotografos` usa as
  MESMAS funções do desenho.

### 21.1 O resultado: antes → depois
Celular 844×390, dpr 2, Média, a main `b22c69f9` × o item 48; os testes `teste-fotografos` (Node) e `teste-estadio` 17 (navegador).

| medida | antes (main) | depois |
|---|---|---|
| fotógrafos no estádio (Baixa / Média / Alta) | 0 | 12 / 20 / 28 (por ponta: o grupo perto do gol e o da bandeira no lado de cá, o da bandeira no de lá) |
| nas 105 plantas (o Maracanã e as genéricas) | — | 20 de 20 em todas (o mínimo 20), nenhum dentro de um sólido, na frente das placas ou na área técnica |
| o cone da câmera do gol pela boca do gol (as duas pontas, a bola do gol, PC e celular; Golaço Alta e as 105 plantas) | — | 0 fotógrafo em 28 poses (contraprova: um fotógrafo na zona da TV, z −12, aparece em 14 de 28) |
| o plano "atrás do gol" do replay (da lente até a bola e até a boca) / a "Atrás" do Livre (da lente até o lance e a boca) | — | 0 em 918 poses / 0 em 21 600 poses, a lente a ≥ 0,6 m de todos |
| os trilhos do pré-jogo (a lente até o fotógrafo mais perto) | — | Golaço 16,9 m (o plano dos visitantes); plantas 2,8 m (o Centenário de Caxias) |
| triângulos por fotógrafo (de perto / de longe) | — | 256–284 / 30 |
| chamadas de desenho na TV da saída | — | +0 (nenhum no quadro) |
| chamadas de perto (atrás das placas) / com o flash de noite | — | +1 / +2 (o brilho só enquanto um dispara) |
| a partida ao vivo na TV do celular (20 instantes) | — | no pior instante +1 chamada |
| o pré-jogo no celular Média, plano a plano (`tools/medir-prejogo-planos.mjs`): o pior plano | 40 chamadas / 128,9 mil triângulos | 40 / 128,9 mil (a organizada e os visitantes +1 chamada e +1,2 mil triângulos, 4 de perto e 3 de longe; o "dentro" e o começo do geral, 1–4 de longe: +1 chamada e +30–120 triângulos; as escalações, a 75–90 m, longe demais: +0) |
| download inicial (`teste-carga`, a folga até os 4 MB) | ~307 KB | 303,2 KB (+4 KB: os ganchos do `main.js`, a câmera do gol e o plano "atrás" puros; os dois módulos novos, 56 KB, sob demanda) |
| a CPU por quadro em Node (a reação, os quadros e os vértices; o pior caso, os 20 de perto) | — | 0,19 ms (4 928 vértices); na TV, ~7 de longe |
| a câmera sobe ao olho / desce | — | 0,30 s / 0,85 s; a mira segue a bola com 7–10 rad/s (erro ≤ 2° em 0,8 s) |
| o flash (só de noite, na câmera no olho e no lance a menos de 15–24 m do gol) | — | de dia 0; de noite ≥ 2 por fotógrafo com flash em 3 s de lance quente, ≥ 0,33 s entre dois, 0,075 s cada |

## 22. O Estádio Total Match — a "Arena icônica TM" (02/12; `js/estadio-tm.js`, `render/estadio-tm.js`, `estadio-generico.js` o telão de canto, `render/identidade-pagina.js`, `render/campo.js`)
O pedido (dono, 02/12): "o estádio do total match podia ser bem mais legal né"; na pergunta, a "Arena icônica TM": forma própria,
como o Maracanã — arena fechada de 2 anéis com camarotes, fachada preta com faixas de LED verde que acendem à noite e pulsam no
gol, o anel do teto com a marca TM, 4 telões nos cantos e uma praça na entrada com a marca, vista no pré-jogo. Antes: o Estádio
Golaço com o nome "Estádio Total Match" e o mosaico "TOTAL MATCH" — o estádio que mais gente vê (toda a edição pública, os jogos
neutros e os clubes sem o estádio na base). A pesquisa foi pela FUNÇÃO de cada peça; o estádio é fictício e original (nada da pele
de almofadas da Allianz Arena, do "halo board" do Mercedes-Benz ou do óculo do SoFi: a cara é a do TM, preto e verde e a marca).
Firecrawl sem créditos: busca e páginas públicas.

| Fonte | O que diz | O que aproveitamos |
|---|---|---|
| Daktronics, *Outdoor Ribbon Board Displays* e *Ribbon Displays* (daktronics.com); Sports Video Group: Kenan Stadium/UNC 2026, Toyota Arena 2023, Bank of America Stadium e Sporting Kansas City 2024 (sportsvideo.org) | As faixas de LED ("ribbon boards") correm na face entre os anéis (o "seating fascia"): 2,5 pés (0,76 m) no Memorial Stadium e na Toyota Arena, 3,5 pés (1,07 m) no S.B. Ballard e no Colorado, ~5 pés (1,5 m) nas faixas do anel de cima e dos camarotes do Bank of America Stadium | A faixa dos camarotes com 1,1 m, no ALTO da face entre os anéis (a testeira do anel de cima: acima das cabeças da última fileira do anel de baixo, os camarotes de vidro embaixo dela), por toda a volta; o conteúdo é a marca e o nome do TM, nada de texto de lance |
| Stadia World, *Digital displays* (e-book; o Hallenstadion de Zurique) | A testeira de 2 m pendurada da cobertura, de construção leve; a linha de visada pede faixas rasas no anel de cima | A faixa do anel do teto com 1,98 m na frente da testeira da cobertura (a da arena genérica, 1,6 m, e a fileira de lâmpadas embaixo dela): fica dentro do sólido da cobertura, que já pendura 2,2 m debaixo da borda de dentro — a câmera e a sombra não mudam |
| Sports Video Group: os 4 telões de canto do Bryant-Denny (Alabama, 2020: > 8 mil pés²), os do M&T Bank Stadium (2018, Prismview), o de canto espelhado do Snapdragon Stadium (SDSU, 2022: 26,5 × 50,5 pés = 8,1 × 15,4 m) | Os telões de canto mostram o que o principal não mostra (estatísticas, replays, patrocínio) e ficam nos 4 cantos, aos pares espelhados | 4 telões de canto de 8,4 × 14,9 m (16:9, o porte do Snapdragon), na diagonal da 1ª fileira, virados para o meio; a tela com a marca do TM, os escudos e as cores dos dois times (sem narração: nada de placar nem de texto de lance; o placar no telão é a alternativa no "Depende do dono") |
| FIFA, *Football Stadiums Guidelines* (2022), "Roof" (publications.fifa.com) | O equipamento pendurado na cobertura (telões, alto-falantes) pode cortar a linha da bola alta; a sombra da cobertura atrapalha a transmissão | Os telões pendurados debaixo da cobertura SOBRE a arquibancada do canto, nunca sobre o campo (o teste T2 confere a caixa inteira atrás da 1ª fileira e ≥ 3,2 m acima do degrau); a sombra do estádio de dia (item 46) passa a contar os 4 |
| ETC, *Minnesota United FC Stadium finds its lighting match* (blog.etcconnect.com, 2019); Signify, *Sports and unforgettable experiences*; AZoM (a fachada da Siemens na Copa) | No gol a fachada da Allianz Field muda para a cor do time com um efeito de fogo, e as "chases" da fachada e do campo disparam juntas; na fachada da Siemens, o gol acende os LEDs "em onda ou em fogos" | O PULSO do gol: nasce na BOLA e anda pelo estádio a 80 m/s (a mesma onda da torcida, item 47: a origem e a idade do lance), piscando a 2,2 Hz e apagando em τ 2,4 s; a amplitude pelo ânimo da torcida (o gol 1; a chance ~0,3–0,45 pela excitação e pela tensão); à noite, na fachada, a "chase" lenta de 3 faixas mais claras dando a volta |
| Manchester City (o escudo no piso da entrada do Etihad; alamy.com); Populous, o plano do Estádio da Luz (Benfica, 2025: a praça de 100 × 40 m na fachada principal, a estátua do Eusébio na entrada) e o Hill Dickinson Stadium (Everton, 2025: a praça de 30 mil m² por onde todos passam) | A marca no piso e o monumento na entrada da praça são o ponto de encontro e de foto de quem chega | A praça da entrada (o lado de cá): o círculo de granito com a marca do TM no piso (26 m, o anel de LED em volta) e o TOTEM preto de 15 m com a marca acesa (no lugar da estátua de um ídolo: o estádio é da marca), fora da lente do plano da fachada e das bancas da praça |
| O próprio jogo | A planta genérica (estadio-generico.js, 105 estádios conferidos: os lugares, os sólidos, os trilhos, a festa, a sombra, os fotógrafos); a luz falsa por uniform (nunca `PointLight`: a chave de programa de todos os materiais do three r170); o gêmeo JS = GLSL (rede-onda.js, onda-reacao.js); a mesma malha com mais peças (o orçamento do pré-jogo do celular no limite) | A forma é uma forma GENÉRICA da família arena com as peças do TM por cima (nada de planta nova: o que já foi conferido nos 105 vale aqui); o LED no vertex shader (a variação é de dezenas de metros: por vértice basta) pelos uniforms da torcida (os MESMOS objetos: nada por quadro); as peças do TM entram na malha 'cobertura-estrutura' da arena (a mesma chamada de desenho) |

**O desenho.**
- **A fachada**: o pano preto (#0b0f0d) com as juntas finas, a base de granito com as portas de vidro, as faixas de LED da base, dos
  dois anéis e da cornija e as LÂMINAS DIAGONAIS — duas a cada 12 m, contínuas de um ladrilho para o outro, na inclinação das letras
  da marca (o "TM" inclinado, ~62°): a assinatura do estádio. De dia o LED apagado (o vidro verde-escuro; o brilho 0,04); à noite
  aceso (0,85) com a chase. A mesma malha e o mesmo programa da fachada genérica (a textura e o LED por `onBeforeCompile`; só os
  texels em que o verde manda são LED: as portas seguem a hora).
- **Dentro**: a faixa dos camarotes e a do anel seguem as MESMAS colunas da arena genérica (a face e a testeira são cordas: nos
  cantos a corda passa até 0,7 m para dentro da curva — a faixa pela curva ficava atrás da face); as duas marcas grandes no teto dos
  lados compridos (o aéreo); a tela dos 4 telões. A face de trás das peças de LED fica escura (o texto não aparece espelhado do
  aéreo). As peças do lado de cá somem com a câmera dentro dele (como a arquibancada de cá: `uSemCa`); a praça e o totem só nos
  planos de fora (`uFora`).
- **As cores**: as cadeiras do anel de baixo verdes (#1e8048) e as de cima grafite (#2a312d; o padrão 'faixas'), a cobertura escura
  (#1d2521) sobre o anel de compressão, o mosaico "TOTAL MATCH" da torcida no lado de lá (como antes).

**Medido** (antes → depois; o celular 844 × 390, Média):
- o pior plano do pré-jogo de dia 40 chamadas / 119,2 mil triângulos → 39 / 126,5 mil; de noite 44 / 119,2 mil → 39 / 125,9 mil;
- a TV do jogo no celular: 28 chamadas (máx) = 28; 89,4 → 91,7 mil triângulos; no PC Alta 28 → 29 chamadas (a torcida de cima do
  lado de cá da arena genérica), 187,4 → 188,7 mil triângulos;
- o LED na GPU = o do JS até 2,8 × 10⁻⁴ (65 mil pontos); no gol, 5 577 pixels acendem no plano geral de noite (o ruído 41).
