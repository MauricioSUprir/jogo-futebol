// GOLAÇO — todas as constantes do jogo num lugar só.
// Unidades SI (metros, segundos, quilos, radianos). Coordenadas: x = comprimento (±52,5),
// z = largura (±34), y para cima. Rumo h → direção (cos h, 0, sin h).
// Nada aqui depende de three.js nem do DOM.

export const VERSAO = '0.1.0';

// Simulação em passo fixo; o desenho é interpolado entre dois passos.
export const PASSO = 1 / 60;
export const SUBPASSOS_BOLA = 2;          // a bola integra a 120 Hz dentro de cada passo
export const MAX_PASSOS_POR_QUADRO = 5;   // limite contra a "espiral da morte"

export const G = 9.81;
export const AR = { densidade: 1.2 };

// Campo oficial (IFAB Lei 1) — 105 × 68 m.
export const CAMPO = {
  comprimento: 105,
  largura: 68,
  meioX: 52.5,
  meioZ: 34,
  linha: 0.12,                // largura das linhas
  raioCirculo: 9.15,
  area: { profundidade: 16.5, largura: 40.32 },
  pequenaArea: { profundidade: 5.5, largura: 18.32 },
  marcaPenalti: 11,
  raioArco: 9.15,
  raioEscanteio: 1,
  // Rede VÉU DE NOIVA (pedido do dono, 11/10; forma em rede-forma.js, a MESMA na física da bola, na regra do gol e no
  // desenho): hastes curtas nos cantos de cima seguram a faixa de cima (haste) e a rede cai em parábola tangente ao
  // chão até as estacas (fundo); segmentos = a polilinha da curva. Sem caixa nem teto. `profundidade` = a maior
  // profundidade da rede (o fundo, no chão) — a forma por altura é rede-forma.js profundidadeVeu(y).
  gol: { largura: 7.32, altura: 2.44, profundidade: 2.8, raioPoste: 0.06, veu: { haste: 0.45, fundo: 2.8, segmentos: 40 } },
  entorno: 6,                 // faixa de grama fora das linhas
};

// Bola (IFAB Lei 2: circunferência 68–70 cm, 410–450 g).
export const BOLA = {
  massa: 0.43,
  raio: 0.11,
  // Arrasto: Cd cai na "crise do arrasto" (Asai & Seo 2013; Passmore et al. 2012): ~0,45
  // até ~9 m/s, rampa até ~0,18 por volta de 15 m/s e patamar depois.
  cdBaixo: 0.45,              // abaixo de vCrise1
  cdAlto: 0.18,               // acima de vCrise2
  vCrise1: 9,
  vCrise2: 15,
  // Magnus: CL = magnusK * S (S = r·|ω|/|v|), limitado em clMax (Passmore 2012: CL 0,135
  // em S 0,2 a 20 m/s; satura em ~0,3–0,35).
  magnusK: 0.75,
  clMax: 0.33,
  // Acréscimo de C_D pelo giro (PESQUISA §1.1: +0,07 a +0,10 em Sp 0,25 e +0,10 a +0,13 em
  // Sp ≥ 0,5 — Goff & Carré 2009; Asai et al. 2007). Usa a ponta de cima da faixa, a mais
  // perto da falta medida em vídeo (Goff & Carré 2009). Rampa de 0 até Sp 0,25, depois até 0,5.
  cdGiro25: 0.10,
  cdGiro50: 0.13,
  giroPorMetro: 0.006,        // 1/m — o giro cai ~10% em 18 m de voo (Tsukada & Sakurai 2008)
  // Contato com a grama.
  restituicao: 0.62,          // coeficiente de restituição vertical no quique
  atritoQuique: 0.55,         // atrito de deslizamento no impacto
  // Restituição horizontal e_x do ponto de contato no quique (Cross 2002; PESQUISA §1.1:
  // +0,1 a +0,4 no seco). Com 0 a bola sai rolando pura (v_x2/v_x1 = 0,60) e o quique oblíquo
  // de 13,9 m/s a 25° devolve 60,4% — acima da faixa do ensaio FIFA (45–60%).
  restituicaoTangencial: 0.2,
  vQuiqueMin: 0.6,            // abaixo disso o quique vira rolagem
  // Rolagem: desaceleração cresce com a velocidade, dec = c·v^n + piso (ensaio FIFA "ball
  // roll" e portões EN 12234 / UEFA-NBI): saindo a 3,2 m/s para em ~7 m; a 2,5 m/s perde
  // ~0,55 m/s no 1º metro. O arrasto do ar entra à parte.
  rolagemC: 0.33,
  rolagemN: 1.35,
  // Teto da resistência do gramado: a lei c·v^1,35 foi ajustada entre ~3 m/s (ensaio FIFA) e
  // ~16 m/s (Pfaff et al. 2022: passe a 16,2 m/s, perda média de 7,93 m/s²); acima disso ela
  // passaria de 20 m/s². A grama não freia a bola rolando mais que o atrito de deslizamento
  // (μ ≈ 0,5–0,6 no seco — Cross 2002/2008), então c·v^n fica limitado a 0,55·g (o corte cai
  // em ~7,9 m/s; abaixo disso nada muda). O arrasto do ar continua à parte.
  rolagemMax: 0.55 * G,
  rolagemPiso: 0.05,          // m/s² (a bola sempre acaba parando)
  atritoDeslize: 0.4,         // atrito cinético quando a bola desliza sem rolar
  giroVerticalDecai: 2.5,     // 1/s, giro em torno do eixo y no chão
  vParada: 0.04,              // abaixo disso a bola para
  // Traves e rede.
  restituicaoPoste: 0.55,
  amortecimentoRede: 0.02,    // fração da velocidade que volta ao bater na rede de fundo
};

// Jogador. Velocidades em m/s; os atributos (0–100) escalam estes valores.
export const JOGADOR = {
  raio: 0.3,                  // raio do corpo para colisão
  altura: 1.8,
  massa: 75,
  coxa: 0.45,
  canela: 0.45,
  alturaTornozelo: 0.08,
  larguraQuadril: 0.18,       // distância entre as articulações do quadril
  // Velocidades sem bola (atributo 75); com bola multiplica por fatorComBola.
  vAndar: 1.6,
  vTrote: 3.2,
  vCorrida: 6.0,
  vArrancada: 8.4,
  vArrancadaMin: 7.4,         // atributo 0
  vArrancadaMax: 9.4,         // atributo 100 (profissionais: 8,9 ± 0,2 m/s — Baumgart 2018)
  // Com a bola (Benhassen 2026: V0 −6%; Carling 2010: pico com bola em jogo ~0,8–0,85 do
  // pico sem bola).
  fatorComBola: { trote: 0.97, corrida: 0.93, arrancada: 0.87 },
  acelComBola: 0.78,          // A0 com a bola (Benhassen 2026: F0 −24%)
  vConducaoCurta: 2.6,        // com o modificador (bola colada)
  // Aceleração: perfil aceleração–velocidade a(v) = A0·(1 − v/S0), medido em jogo por GPS
  // (Alonso-Callejo 2022: A0 8,3–8,7 m/s², S0 9,2–9,5 m/s).
  acel0: 8.5,                 // m/s² partindo do parado (atributo 75)
  acel0Min: 7.0,
  acel0Max: 9.2,
  // Freada: média −4,5 m/s², pico −8,5 num apoio (Harper 2020). O jogo usa um valor entre
  // os dois (resposta) e o pico para inverter o sentido.
  freio: 6.2,                 // desaceleração máxima "normal"
  freioGiro: 8.0,             // desaceleração ao inverter o sentido (giro de 180°)
  latNormal: 6.5,             // aceleração lateral máxima na curva (~25° por passo a 5 m/s)
  latCorte: 11.0,             // no passo do corte (agilidade 75)
  angCorte: 0.75,             // rad — acima disso o pedido é um corte
  angInversao: 1.95,          // rad (~112°) — acima disso freia na linha antes de virar
  angInversaoEixo: 2.3,       // rad (~132°) — invertendo, acima disso também tira a velocidade de
                              // lado em relação ao eixo pedido (analógico que passou pela borda)
  vGiroLivre: 1.2,            // abaixo desta velocidade o corpo vira em qualquer direção
  tauVel: 0.18,               // s — constante de tempo do controle de velocidade
  // Giro do corpo (para onde o tronco aponta).
  giroCorpoParado: 14,        // rad/s máximo parado (a IA sem a bola usa IA.giroParado)
  giroCorpoCorrendo: 6,       // rad/s máximo a 8 m/s
  rigidezGiro: 260,           // mola crítica do rumo (1/s²)
};

// Passada — frequência de PASSOS (Hz) por velocidade e fator de carga (fração da passada
// com o pé no chão). Ciclo completo (passada) = 2 passos.
export const PASSADA = {
  // [velocidade m/s, passos por segundo, fator de carga]
  // Caminhada e transição: Hansen et al. 2017; corrida: Dorn, Schache & Pandy 2012 (tab. 1);
  // sprint de futebolistas: Takai et al. 2025 (4,5–4,7 passos/s, contato ≈ voo).
  tabela: [
    [0.0, 1.6, 0.66],
    [1.47, 1.96, 0.62],
    [2.1, 2.35, 0.48],
    [2.9, 2.7, 0.34],
    [3.5, 2.72, 0.32],
    [5.17, 2.94, 0.28],
    [6.96, 3.5, 0.255],
    [9.0, 4.4, 0.25],
    [9.5, 4.7, 0.245],
  ],
  fatorComBola: 1.08,         // conduzindo, passos um pouco mais curtos e rápidos
  alcancePlantado: 0.62,      // m — além disso o pé de apoio sai do chão (passo antecipado)
  alcanceMax: 0.8,            // m — perto disso (limite da perna) o pé de apoio sai depressa, até ritmoUrgente
  alcanceParado: 0.3,         // m — parado, o corpo que se afasta mais que isso de um pé faz dar um passo
  ajusteParado: 0.15,         // s — em quanto tempo esse pé sai do chão
  afastamentoLateral: 0.09,   // m — pé plantado ao lado do centro do corpo
  folgaEntrePes: 0.12,        // m — andando de lado sem a bola, o pé pousa pelo menos isto do lado dele do outro pé
  ladoMin: 0.3,               // m/s — ...quando a velocidade de lado (em relação ao tronco) passa disto
  ladoMaxV: 3.0,              // m/s — ...e o corpo anda a menos disto (passo lateral é coisa de quem anda/trota)
  ladoEmpurraMax: 0.6,        // m — o pouso anda no máximo isto para o lado...
  ladoOfsMax: 0.7,            // m — ...e nunca fica mais longe que isto do centro do corpo (de lado)
  cruzadoParado: 0.03,        // m — parado sem a bola, pés cruzados mais que isto (em relação ao tronco) dão um passo
  baseMaxParado: 0.5,         // m — parado sem a bola, base mais aberta que isto dá um passo
  alturaPasso: 0.12,          // m — altura do pé no meio do balanço (corrida)
  // A fase da passada nunca salta (o pé no balanço anda pela fase: salto de fase = pé que
  // teletransporta). Quando um pé precisa sair antes, só o RITMO aumenta, com estes limites.
  ritmoAdiantado: 1.6,        // × o ritmo normal — pé de apoio para trás ou torto demais
  ritmoFimPasso: 4,           // passos/s — parado com um pé no ar: termina o passo (sem pousar de uma vez)
  ritmoSaidaToque: 8,         // passos/s — os dois pés no chão e o toque pede um pé livre
  ritmoMinSaida: 0.25,        // × o ritmo normal — piso do ritmo que tira o pé do chão a pedido
  ritmoUrgente: 8,            // passos/s — pé de apoio no limite da perna
  ritmoGestoParado: 0.6,      // passos/s — parado, com o pé no gesto do toque (o passo espera)
  // m/s — com a passada acelerada, o pé no ar anda no máximo [0] + [1] × velocidade do corpo
  // (85% do limite físico do teste de patinação, 3 + 2,5·v; Clark et al. 2023)
  velPeBalanco: [2.5, 2.1],
  // Pé desenhado (jogador.js passoPeDesenhado): segue a trajetória do balanço com a velocidade de
  // um pé humano. Correndo, o pico do pé no balanço é 2,00 ± 0,15 × v (Clark et al. 2023);
  // andando, ~4,6 m/s a ~1,3 m/s (van der Straaten et al. 2020).
  velPeMax: [2.7, 2.25],      // m/s — [0] + [1] × v: 90% de 3 + 2,5·v (folga para o joelho/quadril da pose)
  velPeAterrissa: [0.77, 0.18], // m/s — no quadro do pouso: 95% de 0,81 + 0,19·v (Clark 2023, "GSD")
  velPeVertical: 1.5,         // m/s — subida/descida do pé no balanço curto (a altura do passo encolhe)
  perfilBalanco: 0.7,         // mistura linear/suave do caminho no balanço (1 = suave: pico 1,5× a média)
};

// Gesto do toque na bola (só visual). O peso com que o pé desenhado vai até a bola é
// integrado pela simulação com velocidade limitada (pé de cada jogador, `puxa`), para a pose
// continuar função pura do estado e o pé nunca saltar quando o toque é remarcado.
export const GESTO = {
  janela: 0.25,               // s antes do toque em que o pé começa a ir até a bola
  subida: [0.25, 0.2],        // s para o peso ir de 0 a 1 (o pé chega à bola): parado, a ≥ velRef
  acompanha: 0.05,            // s em que o pé acompanha a bola depois do toque
  descida: 0.25,              // s para o peso voltar a 0 (o pé volta à passada)
  desvio: [0.3, 0.3],         // m — desvio máximo do pé da passada no gesto: parado, a ≥ velRef
  velDesvio: [1.2, 2.4],      // m/s — perto da saída e do pouso o desvio encolhe com o tempo livre do pé
  velRef: 7.5,                // m/s — velocidade do corpo em que o gesto chega aos valores [1]
  recuo: 0.15,                // m — o pé encosta atrás da bola, na direção do corpo até ela
  recuoPerto: 0.4,            // m — bola mais perto do corpo que isso: o recuo diminui junto
  velPonto: [1.5, 1.2],       // m/s — o ponto do gesto anda no máximo a [0] + [1] × velocidade do corpo
  saidaAntes: 0.25,           // s — com os dois pés no chão, o pé do toque sai do chão antes disto
  pedidoSaida: 0.5,           // s antes do toque em que a passada começa a tirar o pé do chão
  esperaSaida: 10,            // ticks que o toque espera o pé sair do chão (depois remarca)
  // (só o desenho) no balanço, a chuteira (cápsula tornozelo–ponta) para na superfície da bola dele (jogador.js
  // passoPeDesenhado: centro a ≥ raio + raio da chuteira + `superficie` m). Com o toque mais frequente da condução curta
  // (12/10) o gesto fica ligado quase o tempo todo: sem isto a chuteira entrava na bola em ~61% dos quadros
  superficie: 0.005,
  velSuperficie: [2.82, 2.35], // m/s — o pé desenhado com esse ajuste anda no máximo [0] + [1] × v (94% do limite do
                              // teste-patinacao, 3 + 2,5·v: Clark et al. 2023)
  superficieV: [1.5, 2.5],    // m/s do corpo: abaixo de [0] sem o ajuste (girando no lugar o pé pousa embaixo da bola),
                              // inteiro a partir de [1]
  superficieVBola: 11,        // m/s — só com a bola dele (posse ou domínio) rolando abaixo disto (o pé acompanha)
};

// Condução (o toque planejado). Ver CONTRATOS.md.
export const CONDUCAO = {
  // a IA com um toque marcado e a bola de lado (conducao.js bolaDeLadoIA; D5): além de `lado` m da linha do corpo, vai para
  // a linha da bola (o ponto dela `antecipa` s à frente), no máximo à velocidade dela + `folga` m/s (null = desliga)
  ladoIA: { lado: 0.45, antecipa: 0.3, folga: 0.5 },
  // Ponto de toque à frente do corpo (centro do quadril projetado), por modo.
  // (arrancada 0,42 → 0,38 com a condução curta de 12/10: a folga p90 da disparada passava do alcance do pé, 0,78)
  ofsFrente: { curta: 0.34, trote: 0.36, corrida: 0.33, arrancada: 0.38 },
  ofsLado: 0.06,              // para o lado do pé que toca
  // Passos entre toques pela velocidade do corpo (condução curta, pedido do dono de 12/10: "condução mais curtinha,
  // com a bola mais no pé"): [m/s, passos por toque]. 1 = um toque a cada passo, 2 = um por passada; no meio, 1 e 2
  // se alternam pela difusão do erro (passosDoToque, sem sorteio). Andando e no trote, um toque a cada passo: o
  // drible fechado de Zago et al. 2016 (2,3–3,0 toques/s, os mais rápidos tocam mais); na corrida, 1,5 passo por toque
  // (Preissler et al. 2023: arrancada reta com bola colada, 2,5–4 m e 1,4–2,3 toques/s); na disparada, um por
  // passada (dados abertos DFL/TRACAB, Bassek et al. 2025: em velocidade alta a bola anda 4–7 m por toque). Ajuste
  // fino para o dono: se o trote ficar "picotado", sobe o 3,5. A condução curta (MOD) e a proteção: 1 passo fixo; o
  // domínio, a inversão, a freada, a curva fora do rumo e o passe/chute carregando: 2 (como antes)
  passosPorToque: [[3.5, 1], [4.5, 1.25], [5.6, 1.5], [6.6, 1.75], [7.4, 2]],
  angRitmo: 0.35,             // rad — analógico além disto do rumo da velocidade: um toque por passada (o giro)
  faseToque: 0.8,             // fração do apoio do pé de apoio em que o outro pé toca
  antecedencia: 0.1,          // s — um toque é sempre marcado com essa antecedência
  alcance: 0.78,              // m — distância máxima bola–corpo para tocar
  folgaMax: 0.8,              // m — a bola não abre mais que isso à frente entre dois toques
  arcoMax: 0.15,              // m — curva fechada: o corpo sairia mais que isso da linha da bola
                              // até o próximo toque → toca a cada passo
  alcanceFrente: -0.15,       // m — a bola pode estar até 15 cm atrás do centro do corpo
  intervaloMin: 0.16,         // s entre dois toques
  angReplanejar: 0.35,        // rad — mudança de rumo pedido que antecipa o toque
  // (condução curta, 12/10) o analógico pulou mais que isto num tick (gesto rápido do polegar pela borda): o toque
  // marcado para esse tick espera 1 tick para ler o analógico já no fim do gesto; se ele ainda pula, sai um toque de
  // FREIO (a bola para onde o corpo para, pela mesma conta da rolagem) — antes, no meio do gesto, a bola saía de lado
  saltoGesto: 0.3,            // rad
  desvioReplanejar: 0.2,      // m — bola prevista longe do pé no próximo toque: antecipa o toque
  horizonte: 1.6,             // s — previsão máxima do caminho do corpo
  meiaVidaGiroPedido: 1.2,    // s — o giro do analógico é extrapolado com esta meia-vida
  angBusca: 0.61,             // rad (~35°) — fora disso o corpo vai buscar a bola
  perdaDist: 2.6,             // m — além disso (sem tocar por perdaTempo) a bola foi perdida
  perdaTempo: 1.2,
  // Erro do toque (desvio-padrão), escalado pelo atributo de drible/controle.
  erroAngBase: 0.007,         // rad com atributo 100
  erroAngRuim: 0.06,          // rad com atributo 0
  erroVelBase: 0.008,
  erroVelRuim: 0.05,
  // Domínio (primeiro toque).
  // σ (× a bola forte e a pressão) = lerp(ruim, bom, controle/100) entre `fraco.ate` e `craque.desde`; acima, em linha
  // reta até craque.ang/vel no 100 (o bom domina mais limpo); abaixo, até fraco.ang/vel no 0 (o fraco espirra a bola)
  dominioErroAng: { bom: 0.05, ruim: 0.28 },
  dominioErroVel: { bom: 0.05, ruim: 0.35 },
  dominioCraque: { desde: 70, ang: 0.03, vel: 0.03 },
  dominioFraco: { ate: 55, ang: 0.45, vel: 0.55 },
  dominioVRef: 12,            // m/s — acima disso o domínio fica mais difícil
  // domínio orientado da recepção assistida (recepcao.js, conducao.js planejarAlvo): a bola sai na direção
  // pedida e entorta no máximo kmax passos de 2,5° (cada um custa como `entorta` m/rad de distância ao pé)
  // para passar a ≤ `lado` m de onde o pé vai estar; sem o ponto do próximo toque à frente, anda `curto` m.
  // Embalado (mais que vLivre m/s), a direção pedida é a do analógico limitada pelo embalo (conducao.js
  // anguloEmbalado): 90° do sentido da corrida a vLado m/s, menos `queda` rad a cada m/s, até angMin (a bola
  // para trás ou de lado fugia do corpo que ainda corre)
  dominioOrientado: { curto: 0.45, lado: 0.25, kmax: 2, entorta: 0.6, vLivre: 3.5, vLado: 4.5, queda: 0.3, angMin: 0.75 },
  dominioPressaoDist: 2.5,    // m — marcador mais perto que isso pressiona
  // domínio da IA embalada (só na partida): acima de vMin m/s o 1º toque é planejado com o corpo seguindo a corrida
  dominioIA: { vMin: 2.0 },
  // Proteção.
  protecaoDist: 5,            // m — marcador a menos disso ativa a proteção (com o modificador)
  protecaoOfs: 0.42,          // m — bola do lado oposto ao marcador
  vProtecao: 1.6,             // m/s máximo protegendo
  protecaoVmax: 4.0,          // m/s — (só na partida) acima disso o MOD é a condução curta, não a proteção
  giroProtecao: 3.5,          // rad/s — giro do corpo (e da bola, com a sola) em volta da bola
                              // protegendo, com agilidade 50 (×0,8–1,2 pela agilidade): um marcador
                              // que contorna mais rápido que isso chega à bola
  // Pedalada.
  pedaladaDuracao: 0.42,      // s
  pedaladaToqueDuplo: 0.3,    // s — dois toques no modificador dentro disso
  // Puxada de sola.
  puxadaVel: 1.6,             // m/s da bola puxada para trás (no chão; o corpo freia junto)
};

// Recepção assistida (pedido do dono, 10/10: "o jogador sai da bola, isso nunca pode acontecer"). Com a
// bola vindo para o jogador do humano (passe dele, ou bola livre sem passe que passa perto e ele alcança
// antes dos companheiros), o CORPO vai ao encontro da bola (o ponto da linha dela a que ele chega primeiro)
// e o analógico só decide para onde vai o 1º toque (domínio orientado, como o "directional first touch" do
// EA FC) e abre o corpo (meia-volta). Ver recepcao.js e PESQUISA-RECEPCAO-GOLEIRO.md.
export const RECEPCAO = {
  horizonte: 2.5,             // s — previsão da bola para achar o ponto de encontro
  ofsFrente: 0.42,            // m — de frente: a bola chega a esta distância à frente do corpo
  ofsCorrida: 0.3,            // m — em corrida: a bola chega um pouco à frente...
  ladoCorrida: 0.22,          // m — ...e deste lado do pé (nem nas pernas, nem longe)
  tLateral: 0.3,              // s — o desvio de lado até a linha da bola é feito com pressa (em até isto)
  corpoAberto: 0.5,           // rad (~29°) — de frente, o tronco abre até isto para o lado do analógico
  aLatCorrida: 6,             // m/s² — em corrida, o encontro em que ele segue reto, corrigindo de lado até isto...
  aRitmoCorrida: 2.5,         // m/s² — ...e o ritmo até isto (para mais ou para menos: sem frear para a bola)...
  tCorrida: 0.8,              // s — ...em até isto (mais longe, recebe como de frente: vai à linha da bola)
  perto: 3.0,                 // m — bola livre (sem passe) liga a assistência se o encontro fica a até isto dele...
  tLivre: 1.6,                // s — ...e acontece em até isto
  folgaCompanheiro: 0.15,     // s — companheiro que chega antes por mais que isto fica com a bola livre
  custoTempo: 1.5,            // m/s — sem pressa, o encontro escolhido é o de menor (metros andados + isto × s)
  janelaMarca: 45,            // ticks — o toque do domínio é marcado com até isto de antecedência
  folgaEncontro: 0.08,        // m — o corpo não precisa pisar no ponto exato do encontro
  bateCorpo: 0.48,            // m — a bola mais perto que isto do centro do corpo bateria nas pernas (0,3 + 0,11 + folga)
  alturaPe: 0.45,             // m — bola até esta altura dá para dominar com o pé (= noAlcance)
  // embalado (> 1,2 m/s), o movimento da recepção pede no máximo angCorteMax (rad) do sentido da corrida — corta
  // freando para o lado (jogador.js passoCorpo: acima de angInversao, 1,95 rad, ele freia na linha sem sair de
  // lado); só o ponto bem para trás (mais que angInverte) pede a inversão
  angCorteMax: 1.5,
  angInverte: 2.6,
  // finalização (chute, colocado, cavadinha, cabeceio) rumo ao gol não é bola livre para receber: mais forte que
  // chuteVForte, ou mais forte que chuteVMin e indo para a boca do gol (até chuteFolgaTrave por fora da trave)
  chuteVMin: 6,
  chuteVForte: 15,
  chuteFolgaTrave: 1.5,
  // bola livre: o adversário que chega antes dele por mais que isto (s) fica com ela — o controlado não é puxado
  folgaAdversario: 0.3,
  // (só na partida) bola até isto (m/s) no pé de alguém: ele domina mesmo com o recebedor só MARCADO (sim.js bolaLivre)
  passeLento: 4.0,
};

// Entrada.
export const ENTRADA = {
  zonaMorta: 0.16,            // radial
  zonaExterna: 0.95,          // acima disso conta como inclinação máxima
  magTrote: 0.55,             // inclinação até aqui = andar→trote; acima = corrida
  // Limiar ÚNICO de direção: abaixo disso (depois da zona morta) o pedido vale zero — o corpo
  // nem anda no rumo antigo nem anda sem virar o tronco (analógico leve no celular).
  magDirecao: 0.1,
  quant: 1024,                // a entrada é quantizada (replay compacto e determinístico)
  // toque (DOM, entrada.js criarToqueOuSegura): DIVIDIDA solta antes disto = bote; segurada = CONTER (como o
  // "Sprint & Tackle" do FC Mobile: segurar perto = marca; tocar = bote em pé). Medido no relógio do jogo.
  toqueCurto: 0.25,           // s
  // mira pela tela (C6, contrato "Mira pela tela"; main.js telaMira): a direção da ação sai da bola quando ela está a até
  // isto do controlado (no pé, na cobrança, nas mãos do goleiro); mais longe (a bola chegando), sai dele
  miraBolaPerto: 2.0,         // m
};

// Botões (máscara de bits). Os da Etapa 2+ já têm número reservado.
export const BOTAO = {
  CORRER: 1,
  MOD: 2,
  PASSE: 4,
  ENFIADA: 8,
  LANCAMENTO: 16,
  CHUTE: 32,
  CONTER: 64,
  DIVIDIDA: 128,
  CARRINHO: 256,
  PRESSAO: 512,
  TROCAR: 1024,
  GOLEIRO: 2048,
  PEGAR: 4096,                // goleiro com a bola no pé, na área: pega com a mão (o "Pick Up Ball" do EA FC)
  EFEITO_E: 8192, EFEITO_D: 16384, // curva da cobrança mirada (mira.js)
  // estilos do pênalti (item 70, P2; ESTILO_PENALTI abaixo): só valem na cobrança do pênalti da pessoa (o online leva os dois
  // no byte das marcas: online.js)
  PARADINHA: 32768, PULINHO: 65536,
};

// Atributos padrão (0–100).
export const ATRIBUTOS_PADRAO = {
  velocidade: 75,
  aceleracao: 75,
  agilidade: 75,
  equilibrio: 75,
  drible: 75,
  controle: 75,
  forca: 70,
  altura: 180,
  passe: 72,                  // passe curto
  passeLongo: 68,             // lançamento e cruzamento
  finalizacao: 70,
  cabeceio: 65,
  impulsao: 65,
  peFraco: 50,                // 0 = só usa um pé; 100 = ambidestro
  pePreferido: 1,             // 0 = esquerdo, 1 = direito
  reflexo: 65,                // goleiro
  posicionamento: 65,
  mergulho: 65,
  // Etapa 3 (elenco da partida): ninguém do treino lê estes, então o treino e o hash não mudam
  marcacao: 65,
  desarme: 65,
  visao: 65,
  folego: 65,
};

// Câmera de TV. O enquadramento é pela LARGURA vista no foco (m), não pelo fov: o fov vertical
// sai da largura e do formato da tela (render/camera.js). Celular deitado (19,5:9) mantém a
// largura de um 16:9 e ganha jogadores maiores; em pé, perfil próprio (mais alto e inclinado,
// sem céu); tela pequena (celular) fecha mais 12%. Item 66 (dono, 23/10: "afastar muito pouco mais"): a TV 6% mais
// aberta — largura, distância e altura juntas (o ângulo e o fov não mudam; jogador controlado ~35 px no celular, o piso é
// 34). Só o desenho lê o CAMERA (o hash não muda); o foco da TV mora em render/enquadramento.js.
export const CAMERA = {
  largura: 47.7,              // m vistos na horizontal, no foco, num 16:9 (fov vertical ~32°; era 45)
  distancia: 42.4,            // do foco até a câmera, no chão (z; era 40)
  altura: 19.4,               // inclinação ~24,6° (era 18,3)
  rigidez: 3.2,               // 1/s — mola crítica que segue o alvo (a aproximada, o retrato e o Livre; a TV: enquadramento.js)
  telaPequena: 0.88,          // celular (menor lado < 520 px CSS): largura × 0,88
  // celular deitado (pedido do dono, 10/10): TV mais baixa e mais longe, a 15° do horizontal — o limite de cima da
  // câmera principal da UEFA (12–15° olhando o centro do campo) — para a torcida aparecer durante o jogo. O plano é
  // pela largura, então os jogadores não diminuem e a arquibancada do outro lado entra no alto do quadro. (item 66: × 1,06,
  // era 46 e 12,3; 42 m vistos no foco)
  celular: { distancia: 48.76, altura: 13.04 },
  aproximada: { largura: 23, distancia: 16, altura: 8 },
  // celular em pé: câmera mais alta e inclinada (~40°), largura menor; nada de céu no quadro
  retrato: { largura: 22, distancia: 25.3, altura: 21.2 },
  retratoAproximada: { largura: 13, distancia: 12, altura: 9.6 },
};

// Qualidade gráfica.
export const QUALIDADE = {
  baixa: { pixelRatioMax: 1, sombras: false, mapaSombra: 0, antialias: false },
  media: { pixelRatioMax: 1.5, sombras: true, mapaSombra: 1024, antialias: false },
  alta: { pixelRatioMax: 2, sombras: true, mapaSombra: 2048, antialias: true },
};

// Treino (Etapa 1): máquina de passes e marcador.
export const TREINO = {
  maquinaDist: [10, 20],      // m
  maquinaVel: [6, 15],        // m/s — velocidade com que a bola CHEGA ao jogador
  marcadorVel: 6.2,
  marcadorAcel: 5.5,
  marcadorAlcance: 0.55,      // m — distância bola–marcador que conta como roubada
  marcadorContorno: 2.0,      // m/s — correndo em volta de quem protege a bola
  marcadorBote: 1.9,          // rad — bola a menos disso do lado dele (em volta do condutor): vai nela
};

// Etapa 2 — ações com bola (passe, enfiada, lançamento, cruzamento, chute). Valores iniciais;
// a calibração vem da pesquisa da Etapa 2 (PESQUISA-ETAPA2.md) e das medidas dos testes.
export const ACOES = {
  cargaCheia: 0.8,            // s segurando para a força máxima
  cargaMax: 1.2,              // s — depois disso solta sozinho
  pedidoValidade: 0.6,        // s — pedido sem toque possível expira
  pedidoPrimeira: 1.6,        // s — esperando a bola chegar para bater de primeira
  primeiraFolga: 0.3,         // s — o humano com o passe vindo (j.recebe): o pedido de primeira vale até a chegada + isto
  toqueDuplo: 0.35,           // s — dois toques no LANÇAMENTO = cruzamento rasteiro; no CHUTE = cavadinha (2º aperto até isso depois de soltar o 1º)
  passe: { cone: 0.55, dMin: 3, dMax: 42, vChegada: [4.5, 8.0], adiante: 0.9, erroBom: 0.012, erroRuim: 0.07 },
  enfiada: { cone: 0.7, dMin: 5, dMax: 48, lead: [4.5, 12], vNoPonto: [3.5, 7], vMax: 26, erroBom: 0.015, erroRuim: 0.08 },
  // lançamento (C4, item 15 da FILA; dono, 15/10: "lançamento mais reto e rápido; hoje vai muito alto"; PESQUISA-ETAPA2.md
  // §2.5a): a elevação vai de elev[0] (18°, a 20 m) a elev[1] (26°, a 60 m) — antes elevAlta, 28,6–41,3°, a do alcance
  // máximo pela física da bola daqui (~42°): a 40 m o ápice ia a 8,0 m e a bola levava 2,48 s até o 1º quique; agora 4,7 m,
  // 28,7 m/s e 1,87 s. O chutador real tira a velocidade com o ângulo (o ótimo para a distância cai a 25–30°: Sakamoto 2026,
  // Linthorne & Everett 2006 no lateral) e o lançamento "tenso" do EA FC é mais baixo e mais rápido. Teto de saída vMax m/s
  // (MIRA.tensa.v[1]; o chute mais forte do jogo, 31 × 1,08 = 33,5; Kellis & Katis 2007: 18–35 m/s): quando a elevação baixa
  // pede mais que isso, ela sobe até a bola cair no ponto com vMax (acoes.js vooLancamento); nem com elevAlta → a de antes
  lancamento: { cone: 0.5, dMin: 16, dMax: 62, elev: [0.314, 0.454], elevAlta: [0.5, 0.72], vMax: 33, erroBom: 1.2, erroRuim: 6 }, // erro em m a 40 m
  // bate-pronto do goleiro (C5, item 16 da FILA; o LANÇAMENTO com a bola nas mãos; PESQUISA-ETAPA4.md §15): a bola solta das
  // mãos, toca o chão e o pé bate logo depois — mais baixo e mais tenso que o chutão (o "Driven Kick" do EA FC 25, R1 + ▢):
  // a mesma conta do lançamento (acoes.js vooLancamento) com a elevação de 11,5° (20 m) a 17° (60 m), subindo só até a do
  // chutão (o elev do lançamento) quando a bola não chega saindo a vMax, e menos giro para trás (o pé bate de chapa no quique)
  batePronto: { elev: [0.2, 0.3], elevAlta: [0.314, 0.454], vMax: 33, giro: 4 },
  // arremesso do goleiro com a mão (C5): quem pode receber (acoes.js escolherAlvo, a mesma nota e o mesmo risco do passe):
  // para a frente e para os lados (o cone em volta da direção pedida — a IA: o ataque), fora da própria área
  reposicaoMao: { cone: 1.35, dMin: 8, dMax: 40 },
  cruzamento: { terco: 17.5, faixa: 20, elevAlto: 0.42, elevTenso: 0.16, vRasteiro: 11, yAlto: 2.0, yTenso: 0.9, setor: 0.44 },
  // chute (pesquisa da Etapa 2): máximo de 30–34 m/s nos melhores (Shinkai 2008; DFL); colocado
  // a ~0,85 do forte e com 30–40 rad/s de efeito (Whiteside 2010); força máxima ×1,15 no erro
  // (Carlsson 2018); pressão só de perto e pouca; de primeira ×1,15 (StatsBomb)
  // penaltiErro: o erro do chute no pênalti (a pressão da cobrança; ~6% para fora — a meta do dono, seção 11)
  // cheia (C2, item 13 da FILA; dono, 15/10: "chute com a barra cheia mais alto, com chance de acertar o ângulo"): acima
  // da força `de` a mira sobe de yAlvo até `y` m NA linha do gol (o travessão fica a 2,44 m; a conta é no voo sem o gol,
  // mira.js saidaNaLinha: de perto a subida é íngreme e a altura medida 0,4 m antes da linha passava nela no travessão) e o
  // canto do analógico vai de meia-boca − zFolgaJogo (até `de`, como antes) a meia-boca − `zFolga` m; a IA chuta com ≤ 0,9
  // e não muda (mira.js alturaMiraChute/zMaxMiraChute; margem estreita: a maior força da IA medida em 10 partidas IA × IA é
  // 0,8958, a cobrança dela com 43 ticks de carga — `de` abaixo de 0,896 liga a barra cheia na IA × IA). Pesquisa: o canto alto é a colocação que mais converte (StatsBomb,
  // "The Enigma of Shot Placement": canto 50–60% × meio 12–13%; Datawrapper, 101 mil chutes do StatsBomb Open Data: "quase
  // indefensável"), e o chute alto é menos preciso que o baixo (Hunter 2018, J Biomech, 8.466 chutes) — o erro
  // (forcaMaxErro) fica como era. Calibrado contra o goleiro do treino, que quase não premia o ângulo (logit cAlt/cLat): com
  // y 2,15 e o canto a 0,35 m da trave o craque fazia 55% → 42% de gols de 18–22 m (a bola alta e aberta sai mais); com
  // y 2,1 e 0,7 m, 55% → 54% (teste-chutes, seção "barra cheia"). Contra o goleiro realista da partida (C1, #558) a perda
  // continuava (grade de 3.240 chutes 69,5 → 65,4%): é a bola que sai por cima e no travessão, não a defesa, e a maior parte
  // vinha do chute com o analógico SOLTO (−6,9; no canto −2,7). Decisão do dono (28/10: "só o chute mirado sobe — com o
  // analógico apontado para um canto, a barra cheia vai no ângulo"): a barra cheia só sobe com a mira do analógico no CANTO,
  // |z| ≥ meia-boca − zCanto (2,76 m, a régua do "no ângulo"; acoes.js chute); solto, para o gol e nas diagonais leves, a
  // curva de antes, bit a bit. Gols contra o realista na grade por direção (15 direções × 1.080 chutes): 65,8 → 63,6%
  // (−2,2 ± 0,5; o meio igual, o canto −3,0 ± 0,6). y 2,1 / zFolga 0,7 ficam: as metas do pedido precisam da margem
  // (CONTRATOS.md, C2)
  chute: { v: [14, 31], yAlvo: [0.35, 1.7], erroBom: 0.016, erroRuim: 0.075, colocadoV: 0.85, colocadoErro: 0.6, giroColocado: 35, forcaMaxErro: 1.15, pressaoErro: 0.2, primeiraErro: 1.15, penaltiErro: 1.8, penaltiCanto: 2.5, yBarreiraMax: 2.1, faltaErro: 2.0, giroFalta: 18,
    cheia: { de: 0.9, y: 2.1, zFolgaJogo: 0.5, zFolga: 0.7, zCanto: 0.9 },
    // o chute da bola rolando na PARTIDA (itens 26 e 27; acoes.js erroChutePartida): o erro × base × (1 + pressao.k × a pressão
    // de quem está a menos de pressao.r[1] m (cheia a pressao.r[0] m) + corpo.k × o corpo de lado (a direção do gol a mais de
    // corpo.ang[0] rad da corrida, cheio em corpo.ang[1], embalado acima de corpo.v m/s) + corrida.k × a corrida (de corrida.v[0]
    // a corrida.v[1] m/s)); null = o de antes
    partida: { base: 1.6, pressao: { r: [1, 3.5], k: 0.3 }, corpo: { v: 3, ang: [0.5, 1.5], k: 0.3 }, corrida: { v: [5, 8], k: 0.2 } } },
  // cavadinha (StatsBomb: 20% de gols, 41,8% no alvo; só funciona com o goleiro adiantado). A da IA sai sozinha com o
  // goleiro adiantado (goleiroFora/distMax); a do humano, com DOIS TOQUES no CHUTE (pedido do dono, 12/10), de qualquer
  // lugar: o 2º aperto antes de o chute do 1º tocar na bola. toqueRapido: 1º toque mais curto que isso pode ser o 1º de
  // dois — o contato espera até `janela` s depois de soltar (um toque duplo normal leva ~0,08–0,18 s entre os toques; o
  // chute carregado não espera). elevPedida: elevação da cavadinha pedida pela força do 2º toque (toque rápido → [0], a
  // mesma da IA; segurado → [1], mais alta). penalti: a Panenka (a pedida na cobrança do pênalti; acoes.js cavadinha) —
  // passa 0,4 m antes da linha a `y` m, descendo, com a elevação de elevPedida[0] (2º toque rápido) até `elevMax`
  // (segurado), erro próprio de força/direção (ruim → bom) e SEM a pressão do pênalti (ACOES.chute.penaltiErro): bola
  // parada a 11 m e sem marcador; Opta/Premier League: 95,7% de gols no alto do meio (PESQUISA-ETAPA2 §2.7a). Força
  // +7% (elevMax) a +9% (rápido) a mais já passa por cima do travessão
  cavadinha: { goleiroFora: 5, distMax: 26, elev: 0.72, alemDaLinha: 0.5, erroForca: [0.3, 0.15], erroDir: [0.14, 0.05],
    toqueRapido: 0.18, janela: 0.15, elevPedida: [0.72, 1.0],
    penalti: { y: 1.3, elevMax: 0.86, erroForca: [0.05, 0.025], erroDir: [0.06, 0.025] } },
  // cabeceio (pesquisa da Etapa 2): a cabeça chega ~0,56 m acima da estatura com corrida (Fílter
  // 2022) — com 1,80 m, centro da bola a ~2,45 m; força própria de 6,4–8,3 m/s (Becker 2021)
  // erroGolBolaParada: o cabeceio PARA O GOL na bola parada (escanteio, falta, lateral) espalha como o real (Opta: ~1/3
  // dos cabeceios a gol no alvo). Na bola rolando fica como antes até a entrega do cabeceio (valendo em todo cabeceio
  // derrubou os gols de bola rolando: painel de 144, 1,78 → 1,67)
  // (entrega "cabeceio na bola rolando", 12/10: o alcance sai da cabeça DESENHADA + o pulo desenhado — cabeceio.js
  // alcanceCabeceio —, alturaPeito[1] 1,7 → 1,55 (a bola na altura do rosto é de cabeça, não de peito) e o erro do
  // cabeceio a gol vale em toda bola (erroGol; antes só na bola parada: com o cabeceio a gol teletransportado para o
  // chão a conta não importava). O da bola parada ficou igual ao da bola rolando: com o cabeceio a gol de verdade, o
  // erroGolBolaParada antigo ([0,3, 0,1] rad) fazia 32% de gols por cabeceio a gol no escanteio (o real: ~13%, Opta PL
  // 23/24: 203 gols de cabeça em ~1.500 cabeceios a gol) e 12,6% dos escanteios virando gol. erroGol [0,55, 0,25] → [0,5,
  // 0,22]: com o goleiro lendo o cruzamento (GOLEIRO.leCruzamento) o cabeceio a gol do canhão de cruzamentos ia 29% no
  // alvo e 6% em gol; [0,45, 0,2] dava 45% e 19% (Opta: ~40% no alvo, 10–13% em gol)
  cabeceio: { alcanceSalto: 2.45, alturaPeito: [0.45, 1.55], v: [6, 17], potencia: [6, 8.5], redirecao: 0.35,
    erroGol: [0.5, 0.22] }, // rad (cabeceio 0 → 100)
  // domínio no peito/coxa: a bola morre com ~5–10% da velocidade (Iga & Nunome 2016: 9,73 → 0,52 m/s)
  dominioAereo: { sobra: [0.12, 0.05] },
  pressaoDist: 2.2,           // m — adversário mais perto que isso pressiona o batedor
  // bote da IA defensora (Etapa 2, enxuto; os botões de defesa e a disputa completa são da Etapa 3):
  // acompanha a ~1,5 m, ataca a bola solta do pé e tenta tirar só com ela ao alcance do pé
  // (bolaSolta e colada × 0,87 com a condução curta de 12/10: a bola–condutor da IA no trote caiu 0,67 → 0,58 m —
  // a mesma régua relativa; sem isso o bote não chegava no condutor que empurra a bola no marcador colado)
  boteIA: { distAcompanha: 1.5, bolaSolta: 0.61, alcance: 0.65, chancePorPasso: 0.08, descanso: 45, vSai: 3.2,
    // (só na partida; pedido do dono, 11/10: "se eu deixo o meu jogador parado, ninguém pega a bola") com o condutor
    // abaixo de vParado m/s e sem tocar na bola há semToque s, a bola parada à frente do pé não está "colada": quem
    // chega ao alcance dela tenta tirar — e ganha pela mesma chance da DIVIDIDA do humano (defesa.js chanceDividida)
    vParado: 2.0, semToque: 0.1,
    // (só na partida; entrega "IA intensa" de 12/10) com o condutor a mais de vLado m/s, a bola tirada sai para o lado do
    // defensor e `tras` (fração) para trás no caminho do condutor — e ele fica DEFESA_HUMANO.dividida.semDominio s sem domínio
    vLado: 3, tras: 0.7,
    // bola a menos disto do condutor: "colada" no pé dele — o bote não alcança (condução curta de 12/10: calibrável
    // aqui sem mexer no código; CONDUCAO.passosPorToque deixa a bola mais perto do pé)
    colada: 0.305,
    // bola a menos de `encostada` m do CORPO do marcador (raio do corpo 0,3 + raio da bola 0,11 + 0,01) com os dois
    // andando juntos (velocidade relativa ≤ `encostadaVrel` m/s): o condutor empurra a bola no marcador — ela não está
    // colada no pé dele, está entre os dois e é disputada. Sem isso, com a condução curta, o condutor que empurrava a
    // bola no marcador colado à frente (toques a cada 0,1 s) nunca perdia: a bola a 0,29 m dele e a 0,31 m do marcador
    // (teste-parado, "andando devagar"). Quem chega correndo numa bola colada continua sem alcançar (a PRESSÃO em
    // disparada fazia faltas de frente: teste-pressao-humano M4); nas costas do condutor não vale (sim.js boteIA)
    encostada: 0.42, encostadaVrel: 1.0 },
  primeiraErro: 1.4,          // multiplica o erro de jogada de primeira
};

// Goleiro (Etapa 2). Pesquisa da Etapa 2 (PESQUISA-ETAPA2.md): reação de 0,19–0,25 s após o
// toque (Higueras-Herbada et al. 2020; Navia 2017); mergulho com o centro de massa a 3,6–4,0 m/s
// no pico e ~1,5 m de deslocamento, e a mão a ~3,5 m do ponto de partida (Monteiro et al. 2022;
// Ibrahim et al. 2019); profundidade no chute 1,2 m (pequena área), 1,8 m (área) e 2,1 m (fora),
// e chance de defesa pela distância lateral (StatsBomb Open Data, logística ajustada).
export const GOLEIRO = {
  // pênalti (Regra 14; goleiro.js lerChute): o goleiro escolhe o lado ANTES do chute (z do mergulho, m, e o peso de
  // cada escolha; o humano escolhe com o analógico na hora da cobrança). Lado certo: ganha `antecipa` s; lado errado
  // (ou ficou no meio e a bola foi no canto, a > `meio` m): não defende; lado certo: chance × `fator`. Meta do dono: ~76% gol, 18% defesa, 6% fora.
  // Panenka (a cavadinha do pênalti, ~1,3–1,6 s até o goleiro): longe do lado escolhido (> `meio` m) entra — ele já
  // mergulhou e fica no chão até ela passar (o mergulho desenhado tem o pico `picoPanenka` s depois do chute, o tempo
  // de um pênalti chegar ao canto); quem ficou no meio pega a que alcança (sem sorteio, como o recuo)
  // `ladoMin`: o humano só escolhe o canto com a componente do analógico AO LONGO da linha do gol (|iz|) ≥ ladoMin × o
  // módulo (0,38 ≈ sen 22,5°: o setor de 45° em volta do horizontal da tela de TV — para o batedor ou para o gol — não
  // escolhe; a diagonal do teclado, 45°, escolhe); abaixo disso, ou solto, fica no meio (partida.js ladoPenaltiHumano)
  // c0Partida: o do pênalti, separado do da bola rolando (logit.c0Partida): o canhão do pênalti (77/18/5%) e o
  // teste-botoes B6d foram calibrados com −0,1; a recalibração da bola rolando (−0,3, rodada do volume de ataque) zerava
  // as defesas de pênalti no painel de 144 (15% → 0%)
  penalti: { palpite: [[-2.2, 0.44], [0, 0.12], [2.2, 0.44]], meio: 1.0, antecipa: 0.08, fator: 0.72, passo: 0.5, ladoMin: 0.38, picoPanenka: 0.5, c0Partida: -0.1 },
  reacao: [0.25, 0.19],       // s depois do toque (ruim → bom)
  alcanceEmPe: 0.9,           // m: mão de lado sem mergulhar
  bracoReflexo: 1.6,          // m: perna/braço esticados no reflexo, sem tirar o corpo do lugar
  tReflexo: 0.15,             // s para o reflexo
  bracoEsticado: 2.0,         // m: braço e corpo esticados no mergulho (somam ao deslocamento)
  tEsticar: 0.6,              // s para esticar por completo
  aMergulho: 9.5,             // m/s² do centro de massa na impulsão
  vMergulho: 3.8,             // m/s: pico do centro de massa
  deslocMax: 1.5,             // m: deslocamento máximo do centro de massa
  folgaAlcance: 0.4,          // m: além do alcance a chance cai a zero nessa faixa
  // logit(defesa) = c0 + cLat·lateral + cDist·distância + cAlt·altura (+ atributos)
  // c0Partida: só na partida (o treino não muda). Com as regras de 11/10 (adversário fora da área no tiro de meta, sem
  // recuo agarrado) saíram gols fáceis de 6 a 16,5 m e as defesas nessa faixa foram a 60,8% (meta 55–60%; painel de 144
  // partidas); −0,1 no logit → 59,0%, total 68,0%, de fora da área 86,8% (todas na meta)
  // cTempo/vRef (partida; entrega "cabeceio na bola rolando", 12/10): a bola mais lenta que dChute / vRef s até o goleiro dá
  // cTempo por s a mais no logit — o cabeceio a gol (~12 m/s) de 8 m era defendido em 6% (o real: ~70% dos no alvo). Só no
  // cabeceio a gol (m.voo.tipo 'cabeceio'): valendo em todo chute, as defesas de 6 a 16,5 m iam de 57,5% a 66,7% (64
  // partidas do painel; meta 55–60%). Com a defesa que corta o passe e acompanha a arrancada (entrega "cabeceio + IA
  // intensa", 12/10) sobram menos chances claras e o goleiro foi a 75–79% (48 partidas): c0Partida −0,35 → 67,6% / 54,2% /
  // 83,6% (48 partidas, sementes 1001–1048; a faixa de 6 a 16,5 m ~1 ponto abaixo da meta, dentro do sorteio da amostra).
  // No painel de 144 do CI (rodada "volume de ataque", 13/10) a faixa de 6 a 16,5 m ficou em 60–61,5% (meta 55–60%) com
  // −0,35/−0,5; com o condutor que entra na área (utilidade.manterPeso) os chutes ficam mais perto e as defesas caem
  // sozinhas: −0,3 deixou a faixa de 6 a 16,5 m em 53,0% no CI → −0,15 → 60,9% (com a troca aérea e a defesa da
  // arrancada a 7,0 m/s) → −0,3 de novo
  // cLongePartida/dLonge (partida; 15/10): −cLongePartida no logit por m de chute além de dLonge m do goleiro — com o
  // condutor que arrisca o passe para a frente os gols de fora da área ficaram em 11,5% (meta 12–18%; Opta/PL: 14,3% em
  // média desde 2003/04, 11,5% em 2024/25, o mínimo) e o goleiro de 16,5 m ou mais em 86,2% (meta ~85%, 80–90%)
  logit: { c0: -0.35, cLat: -1.15, cDist: 0.2186, cAlt: -0.219, attr: 2.0, c0Partida: -0.3, cTempo: 6, vRef: 20, cLongePartida: -0.035, dLonge: 15 },
  // segurar × espalmar (StatsBomb): em pé, de longe ~60%; no mergulho ~25%; de perto ~23%
  segurar: { emPe: 0.6, mergulho: 0.25, perto: 0.23 },
  alturaMax: 2.45,            // m alcançados com a mão no alto
  profundidade: [1.2, 2.1],   // m da linha: bola a 6 m → a 20 m ou mais
  profundidadeLonge: 3.5,     // m com a bola a 40 m ou mais
  // cruzamento do adversário no ar (entrega "cabeceio na bola rolando", 12/10): a bissetriz é a do PONTO onde a bola desce
  // para a cabeça (a y m, nos próximos ticks, a até dist m da linha), não a da bola no ar — no escanteio o goleiro ficava no
  // 1º pau (a bissetriz da bandeira) e a cabeçada no 2º entrava em 56% (o real: ~13% dos cabeceios a gol, Opta)
  leCruzamento: { y: 2.4, ticks: 90, dist: 22 },
  saida1x1Max: 4,            // m: contra quem domina a bola, fecha o ângulo sem passar disso
  vRecuo: 4.2,                // m/s voltando para o gol (bola por cima: cavadinha)
  recuoDefesa: [0.3, 0.75],   // chance de tirar a bola por cima ao chegar (sem folga → com 0,3 s)
  saidaMax: 35,               // m da linha até onde sai com o botão
  esperaHumano: 3.0,          // s com a bola nas mãos do goleiro do humano sem botão de ação: a IA repõe por ele (só no
                              // treino e na demo — na partida o humano repõe quando quiser, com os 8 s da Regra 12.3)
  esperaIA: 1.5,              // s que o goleiro da IA segura antes de repor
  // Regras da mão (IFAB 2025/26 — regras-goleiro.js; pedido do dono, 11/10). Regra 12.3: mais de oitoSegundos s com a
  // bola nas mãos (de pé, bola em jogo) = escanteio para o adversário; o anel no chão conta os últimos `contagem` s.
  oitoSegundos: 8,
  contagem: 5,
  // o goleiro do humano anda com a bola nas mãos (o analógico; CORRER mais depressa) até a borda da área — parede pela
  // locomoção a `margem` m da linha, freando a `freio` m/s²: ele nunca sai da área com a bola na mão
  maoAnda: { v: 3.2, vCorrer: 4.5, margem: 0.6, freio: 3 },
  trocarGoleiro: 0.4,         // s com TROCAR segurado: o controle vai para o goleiro (o "Switch to Goalkeeper")
  pegaPe: 1.0,                // m — PEGAR alcança a bola no pé até isto do corpo
  // PEGAR só na bola no pé ou solta e devagar (até pegaVMax m/s): a bola rápida (chute, passe) é da defesa automática
  // (logística + mão desenhada). Contraprova: martelando PEGAR com o goleiro controlado, todo chute a ≤ 1 m dele virava
  // "pegou" (48/48 chutes de 9 m a 28–36 m/s que eram gol sem o botão)
  pegaVMax: 3,
  soltaLinha: 0.25,           // m — a bola que sai das mãos (reposição, ENFIADA) fica no mínimo isto aquém da linha do gol
  // goleiro da IA com a bola no pé (recuo, bola que ele não pode pegar): passa curto para um companheiro livre a dMin–dMax
  // m depois de `espera` s; com um adversário a menos de `pressao` m, chutão para a frente (nunca conduz sob pressão)
  // (e vai com o pé à bola livre que não pode pegar com a mão — o passe para ele, ou a até `busca` m sendo o 1º do time a
  // chegar e antes dos adversários, ou ela na área dele)
  pe: { espera: 0.5, pressao: 6, dMin: 6, dMax: 35, forcaPasse: 0.45, forcaChutao: 0.9, busca: 16 },
  // a IA de linha só recua para o goleiro rasteiro, com ele livre (nenhum adversário a menos de `livre` m dele nem da
  // linha do passe) e com a bola que erra o goleiro passando longe do gol (|z| na linha do gol ≥ `foraGol` m)
  recuoIA: { livre: 8, foraGol: 6 },
  // bola nas mãos de pé: frente (m à frente do centro) e altura (m), palmas a ±palma m do meio da bola; no fim
  // do encaixe desenhado a bola vai do peito a esse ponto nos últimos tJunta s (sem salto de bola nem de braço);
  // a bola pega solta (ou no chão, no tiro de meta) chega às mãos a vJunta m/s, sem salto
  bolaMao: { frente: 0.32, altura: 1.05, palma: 0.12, tJunta: 0.3, vJunta: 4 },
  // Reposição com a bola nas mãos (C5, item 16 da FILA; PESQUISA-ETAPA4.md §15; só na PARTIDA — o treino segue como era).
  // StatsBomb open data (149 partidas, 1.915 reposições da mão, medido aqui): 56–81% com a mão por competição (68% no
  // total; 96% certas; mediana 19 m, p10–p90 10–36 m; até 25 m 97% rasteiras), 16–41% bate-pronto/chutão (mediana 58 m,
  // 32% certos). A IA arremessa para o companheiro LIVRE que o escolherAlvo('reposicaoMao') acha — nenhum adversário a menos
  // de `livre` m dele e o risco da linha até `riscoMax` —; senão, o chutão. O humano: PASSE = arremesso (rola até rolarMax m
  // ou com a barra até ombroForca; acima, por cima do ombro), LANÇAMENTO = bate-pronto, CHUTE = chutão, ENFIADA = no chão.
  // O gesto (reposicao.js, a bola do estado nas mãos até a soltura; anim.js desenha pela mesma conta): rolar = o corpo desce
  // (agacha m, inclina rad), a bola vai para trás e para baixo e sai rente ao chão (rolarSolta, vyRolar m/s para baixo);
  // ombro = a bola vai para trás da cabeça e sai por cima do ombro a ~1,9 m (ombroSolta) e chega a quem recebe a yOmbro m
  // (descendo, na coxa/peito, como o arremesso curto do lateral); bate-pronto e chutão = as mãos
  // levam a bola à frente do pé que chuta (soltaPe) e a soltam: o chutão bate nela no ar (yChutao m), o bate-pronto no tick
  // depois do quique. Pontos [frente, lado (do braço/pé que arremessa/chuta), altura] do CENTRO da bola, na base do corpo.
  // Velocidade do braço (o teto, pela força e pelo passe longo): rolando vRolar, por cima vOmbro (van den Tillaar & Ettema
  // 2004: 21,5 m/s com bola de 0,41 kg, jogadores de handebol; Gutiérrez-Davila 2012: 24–25 m/s com a de handebol)
  reposicao: {
    livre: 10, riscoMax: 0.2, rolarMax: 30, ombroForca: 0.75, dHumano: [8, 38], virarMax: 1.75,
    vRolar: [13, 17], vOmbro: [19, 24], elevOmbro: [0.26, 0.4], yOmbro: 1.0, erroBom: 0.01, erroRuim: 0.03,
    tRolar: 0.45, tOmbro: 0.42, tSolta: 0.18, seguimento: 0.4, chuteSegue: 0.45,
    agacha: 0.36, inclina: 0.95,
    rolarTras: [-0.05, 0.28, 0.55], rolarBaixo: [0.22, 0.22, 0.12], rolarSolta: [0.6, 0.18, 0.3], vyRolar: -1.2,
    ombroTras: [-0.3, 0.24, 1.66], ombroCima: [0.02, 0.22, 2.02], ombroSolta: [0.3, 0.2, 1.9],
    soltaPe: [0.42, 0.12, 0.95], yChutao: 0.42,
  },
  // m: a bola, no tick da defesa, longe disso do ponto lido (desvio depois da leitura) → não há defesa
  desvioMax: 0.3,
  pegaMergulho: 0.3,          // m da mão desenhada à bola para pegar a bola solta no meio da defesa desenhada
  // s depois de espalmar em que o goleiro não pega a própria espalmada: antes ~metade das espalmadas (publicada e
  // 10/10) voltava para as mãos 1 tick depois (a bola saía da mão a < 9 m/s, a < 1 m dele) — a espalmada virava encaixe
  reagarra: 0.5,
  // espalmada (pedido do dono, 10/10: "nem espalma direito"): a bola sai a fracaoV da velocidade (entre vMin
  // e vMax), por cima do travessão com ela acima de alturaTravessao, pela linha de fundo por fora da trave com
  // o contato a menos de `perto` m da linha, ou bem aberta (|z| ≥ zAberta) mais longe; conferida pela física
  // (até `tentativas` direções, cada uma mais aberta e mais alta): não entra no gol e, depois de tSai s, não
  // fica jogável (abaixo de jogavelAlt m e de jogavelV m/s) na zona perigosa (a menos de zonaX m da linha e
  // |z| < zonaZ) nos tConfere s seguintes. Treinadores de goleiro: "nunca espalmar para a frente; para fora =
  // escanteio" (PESQUISA-RECEPCAO-GOLEIRO.md)
  espalmada: {
    fracaoV: 0.45, vMin: 8, vMax: 13, alturaTravessao: 1.85, perto: 4, zAberta: 10, tentativas: 8,
    tSai: 0.1, tConfere: 2, jogavelAlt: 1.5, jogavelV: 7, zonaX: 11, zonaZ: 9,
  },
  // defesa desenhada (mergulho, salto ou em pé): começa no máximo antecipaMergulho s antes do contato (o
  // mergulho real leva ~0,4–0,6 s do primeiro movimento à bola); antes disso o goleiro anda de lado para a
  // linha da bola (passos de lado, até vLado m/s) — batido, ele para a ~1,2 m dela
  antecipaMergulho: 0.5,
  vLado: 3.5,
  // bola por cima do goleiro adiantado (cavadinha): ele volta correndo e salta para trás até a bola nos
  // últimos antecipaSalto s
  antecipaSalto: 0.5,
  // o corpo do goleiro começa a se mexer isto antes do fim da reação (reacao, acima: a chance de defesa é a
  // mesma): o goleiro lê o corpo do chutador (handebol: goleiros experientes começam o movimento ~0,19 s antes
  // de a bola sair — PMC3590836) e a defesa desenhada tem tempo de chegar à bola sem teletransporte
  leitura: 0.1,
  // limites físicos da defesa desenhada (goleiro.js; pesquisa: PESQUISA-RECEPCAO-GOLEIRO.md — Monteiro 2022,
  // Ibrahim 2019: centro de massa até 3,6–4,0 m/s no mergulho; contraprova de 10/10: sem teto o corpo andava
  // até 64 m/s quando a reação acabava em cima da hora)
  mergulho: {
    vPico: 4.6,       // m/s — o centro de lado (folga do braço curto do boneco sobre os 4,0 da pesquisa)
    vFrente: 2.5,     // m/s — o centro para a frente/para trás
    giro: 7,          // rad/s — o tronco inclinando de lado (o mergulho inteiro deita em ~0,3 s)
    dobra: 9,         // rad/s — o tronco curvando para a frente (defesa em pé, bola baixa)
    sobe: 3.5,        // m/s — o quadril subindo (impulsão: salto de ~0,6 m sai a ~3,4 m/s)
    saltoMax: 0.6,    // m — o quadril sobe no máximo isto acima de em pé no salto (bola alta)
    agacha: 2.5,      // m/s — o quadril descendo na defesa em pé
    vMao: 12,         // m/s — pico da mão em relação ao corpo, da espera até a bola (reflexo de braço)
    maoOk: 0.22,      // m — a defesa sorteada só vale se a mão desenhada chega a isto da bola no contato...
    corpoLado: 0.35,  // m — ...menos a bola no corpo (em pé, a até isto de lado e abaixo de corpoAlto): o corpo
    corpoAlto: 1.7,   //   bloqueia
    margemLinha: 0.35, // m — o centro nunca chega mais perto que isto da linha do gol
    tMinFalha: 0.32,  // s — batido em cima da hora: o mergulho atrasado leva pelo menos isto até o pico
    tGiro: 0.2,       // s — o tronco gira do rumo de antes até ficar de frente para o campo
    tChao: 0.12,      // s deitado depois de cair
    tLevanta: 0.5,    // s para levantar
    recua: 0.3,       // m que o corpo volta de lado ao levantar (sobe por cima dos pés)
    tSaltoPouso: 0.3, // s do contato até os pés pousarem no salto
    tEmPe: 0.45,      // s da defesa em pé (baixa / peito) depois do contato
    tAbraca: 0.25,    // s para trazer a bola encaixada para junto do peito
    tMaoRebote: 0.15, // s para as mãos irem de onde estavam (defesa anterior) às da defesa nova no rebote
    // SÓ DESENHO (anim.js poseMergulho → goleiro.js maoDaEspalmada / maosMergulho com a mão escolhida; a simulação nunca lê;
    // pedido do dono de 17/10: "o goleiro ESPALMA bola alta"): no mergulho que não encaixa a bola a ≥ `y` m (o terço de cima
    // do gol, 2,44 × 2/3 — "a escolha da mão só conta no terço de cima do gol"), UMA mão vai à bola — a de CIMA (a do ombro
    // mais perto do travessão: para a bola à direita do goleiro, a esquerda), a dos treinadores para espalmar por cima ou
    // pela trave; a de baixo só quando a de cima não chega —, a palma no lado da bola que dá para o ombro (atrás e embaixo
    // dela, empurrando-a para fora: `palma` m do centro, o raio da bola) e a outra só acompanha (`outra` do caminho até a
    // bola). Só com a bola a ≥ `lado` m de lado do corpo no começo da defesa: perto do corpo ficam as duas palmas (o salto
    // com as duas mãos acima da cabeça, teste-mergulho B10). StatsBomb open data (728 partidas, medido aqui;
    // PESQUISA-ETAPA4.md §14): nas defesas de mergulho da bola a ≥ 1,9 m e ≥ 1,2 m de lado, uma mão em 61,4% e as duas em
    // 34,1% (44); a < 1,2 m de lado, uma mão 43,5% e as duas 55,3% (246); antes as duas palmas iam sempre à bola
    umaMao: { y: 1.63, lado: 0.8, palma: 0.11, outra: 0.45 },
  },
  // Goleiro realista (pedido do dono, 15/10: "os goleiros se movimentando melhor e as espalmas e as seguradas de bola mais
  // realistas, ele defende mais bolas difíceis do que fáceis"; e a pendência #114: sair no 1×1 e no cruzamento). SÓ NA
  // PARTIDA (m.partida; o treino segue bit a bit igual) e fora do pênalti (que tem a calibração própria, `penalti`).
  // Pesquisa e fontes: PESQUISA-ETAPA4.md §13 (StatsBomb open data, 348 partidas, medido aqui; The FA; Ibrahim 2019);
  // contrato: CONTRATOS.md "Goleiro realista (16/10)".
  realista: {
    // CHANCE DE DEFESA pela FOLGA física: f = (alcance da mão no tempo que sobra depois da reação e do estado dele —
    // goleiro.js alcanceReal e atrasoDoEstado) − (distância lateral da bola no plano dele), em m; logit = c0 + cFolga·f +
    // logit.attr·nível − cAlto·(y − yAlto)·cFolga (bola alta longe do corpo, a mais de `altoLado` m: como se o alcance fosse
    // cAlto·(y − yAlto) m menor — o canto alto é o mais difícil). c0: a chance com a folga zero (a bola na ponta da mão,
    // ~22%). Antes a chance subia com a DISTÂNCIA do
    // chute (sem olhar a velocidade): a bola no corpo de perto entrava 35% e a de 3 m de lado de 25–30 m era defendida
    // 70–85%. Além do alcance a chance cai a zero em GOLEIRO.folgaAlcance (como antes).
    // (itens 26 e 27: c0 −1,4 → −1,15 e erroLonge 0,09 → 0,065 — com os ataques mais rápidos (o goleiro menos "set") e o chute
    // da partida mais espalhado, ACOES.chute.partida, o goleiro caía de 68,6% para 62% dos chutes no alvo, de 61,6% para 53% de
    // 6 a 16,5 m e de 82% para 78% nos de fora da área — painel de 144; com eles e o erro × 1,6 as faixas voltam às metas e o
    // total fica em ~65% pela mistura de distâncias, PESQUISA-ETAPA4.md §20.5; logística(−1,15) = 24%, a folga zero ~22% de cima)
    c0: -1.15, cFolga: 2.0, cAlto: 0.6, yAlto: 1.6, altoLado: 1.2,
    // DE LONGE (a leitura da bola que "mexe" no ar): a chance perde `erroLonge` m de folga por m além de `dLonge` m dele,
    // inteira até `latErro[0]` m de lado e nada a partir de `latErro[1]` (StatsBomb: PESQUISA-ETAPA4.md §13.1)
    erroLonge: 0.065, dLonge: 14, latErro: [2, 3.5],
    // o alcance da mão (m) no tempo depois da reação (goleiro.js alcanceReal): em pé `emPe`; o braço/perna do reflexo
    // chega a `reflexo` em tReflexo s e o corpo esticado a `esticado` em tEsticar s (somam o deslocamento do mergulho)
    alcance: { emPe: 0.8, reflexo: 0.9, tReflexo: 0.4, esticado: 2.3, tEsticar: 0.6 },
    // o cabeceio a gol: a bola lenta cuja direção ele lê no corpo de quem cabeceia — `folgaCabeceio` m a mais de alcance
    // (Opta/StatsBomb: ~70% dos cabeceios no alvo são defendidos; sem isso, 38% e 26% dos gols eram de cabeça). 0,5 → 0,8
    // (27/10): no canhão de escanteios (teste-goleiro-realista E, sementes 1001–1008 e 2001–2008, 476 escanteios, o último
    // cabeceio a gol no alvo) o goleiro defendia 60,5% (76) — a main 64,0% (86) —; com 0,8, 68,0% (75)
    folgaCabeceio: 0.8,
    // batido (o sorteio não deu defesa): o mergulho desenhado leva o ombro só até `corpo` m antes da bola e a mão fica `mao`
    // m curta — o corpo não entra no caminho dela (antes: 0,4 e 0,35 m, e a bola passava por dentro do goleiro desenhado)
    batido: { corpo: 1.0, mao: 0.6 },
    // e se, mesmo assim, o corpo desenhado está no caminho da bola no contato (ou nos `ticks` seguintes: ele vinha
    // embalado para o lado dela): ela bate nele — o tronco do quadril até `tronco[1]` m pelo eixo, raio `tronco[0]`; as
    // pernas até os tornozelos, raio `perna`; de pé, o corpo até `alto` m — e escapa perto (o rebote) ou, em `fora` das vezes,
    // desvia para fora (a espalmada de sempre: por cima ou pela linha de fundo)
    // (27/10: `amostra` m — o caminho da bola em cada passo é testado em pedaços deste tamanho, não só o ponto do começo
    // do passo: o chute forte anda ~0,45 m por passo e atravessava o tronco entre dois deles; goleiro.js corpoNaBola)
    // (C3, revisão de 29/10: o goleiro SEM a defesa desenhada viva — fora da área sem a mão, leitura dizendo fora, passe ou
    // cruzamento sem leitura, o mergulho depois do contato — e na saída no cruzamento que falha bate a bola acima das pernas
    // no corpo DESENHADO: sim.js colisaoCorpoGoleiro, anim.js solidosCorpo; `alcance` m em volta dele cabe o corpo desenhado
    // com a bola: os braços, ~0,74 m do centro, e o raio dela)
    // (31/10: `quadril` m — no mergulho, a pelve é uma esfera deste raio no quadril, além do tronco — um cilindro que SAI do
    // quadril — e das pernas finas: o batido que o embalo levou para cima do caminho da bola deixava a bola rasteira passar
    // rente por baixo da pelve, 1,6 cm fora do tronco e a 0,17 m do centro dele — teste-goleiro-realista A5, semente 1004 do
    // PR #588; só o batido usa: goleiro.js corpoNaBola)
    bloqueio: { tronco: [0.22, 0.8], perna: 0.13, quadril: 0.25, alto: 1.75, ticks: 8, fora: 0.5, amostra: 0.05, alcance: 1.0 },
    // bola NO CORPO (a até `corpo` m de lado e abaixo de `corpoAlto`): o corpo está no caminho — é sempre parada (encaixe
    // ou bloqueio que escapa); nada atravessa o goleiro (antes o sorteio que falhava deixava a bola passar pelo corpo
    // desenhado: 58 gols "pelo corpo" no canhão de 2.535 chutes)
    corpo: 0.45, corpoAlto: 1.75,
    // ESTADO no chute (StatsBomb: "Set" 75,7% × "Moving" 39,3% de defesa): sem base — os dois pés no chão e mais devagar que
    // vParado m/s — a reação demora semBase s a mais; andando para o lado contrário da bola, mais o tempo de frear (v /
    // GOLEIRO.aMergulho)
    semBase: 0.08, vParado: 0.7,
    // SEGURAR × ESPALMAR (StatsBomb, 1.893 defesas: segura 47%; em pé baixa/média/alta 55/52/42%; mergulho 34/22/4%):
    // [rasteira (< 1 m), meia altura, alta (≥ 1,8 m)], × (1 + kV·(vRef − v)) pela velocidade da bola no plano (forte segura
    // menos), entre vMin e vMax; no mergulho, × a folga (f / folgaPlena, até 1, no mínimo minFolga): na ponta dos dedos
    // espalma. A bola NO CORPO segura pela distância do chute ao gol (`corpoDist`, [m, fração], interpolada: StatsBomb, 729
    // defesas a < 0,5 m de lado — < 12 m 32%, 12–16,5 m 40%, 16,5–25 m 59%, ≥ 25 m 79%, no meio de cada faixa; antes 0,92
    // fixo, sem fonte: o chute de perto no corpo era encaixado em 72%)
    // `recuoAlto` [y, fração] (C3, 29/10): a bola a ≥ y m que passa por cima do goleiro adiantado e que ele alcança voltando
    // (goleiro.js recuoBolaAlta) segura com a fração — StatsBomb, 728 partidas, medido aqui: o goleiro a ≥ 2 m da linha no
    // chute e a bola a ≥ 1,9 m na linha, encaixe 14,9% (14 de 94; 18,6% a 2–3 m, 8,6% a ≥ 3 m); antes ia a conta do treino
    // (segurar.emPe 0,6: ~64% das que ele alcançava)
    segura: { emPe: [0.66, 0.6, 0.45], mergulho: [0.4, 0.26, 0.05], corpoDist: [[9, 0.32], [14.25, 0.4], [20.75, 0.59], [28, 0.79]], vRef: 18, kV: 0.035, vMin: 0.55, vMax: 1.3, folgaPlena: 0.9, minFolga: 0.35,
      recuoAlto: [1.8, 0.15] },
    // REBOTE (a bola que não fica nas mãos): vai para FORA (linha de fundo ou travessão) com a fração da StatsBomb pela
    // técnica e altura [< 1, 1–1,8, ≥ 1,8 m] (`foraEmPe`/`foraMergulho`); o resto cai perto, de lado: `fv` da velocidade
    // (entre v[0] e v[1] m/s), a ang[0]–ang[1] rad da frente do gol, subindo vy m/s — nunca para dentro do gol
    rebote: { foraEmPe: [0.26, 0.3, 0.72], foraMergulho: [0.36, 0.52, 0.76], fv: 0.28, v: [3, 7.5], ang: [0.6, 1.25], vy: [0.6, 2.2] },
    // MOVIMENTO (posicionando): parado dentro de `zona` m do ponto (histerese: volta a andar a mais de `zonaSai` m); com o
    // chute armado do adversário (a carga ou o pedido do CHUTE do dono da bola) ele fica "set": freia e só corrige a mais
    // de `setRaio` m, a até vSet m/s; ajustando perto do ponto (a menos de `perto` m) anda a até vAjuste m/s (passos
    // curtos); `base`: m do centro a cada pé andando a menos de vBase m/s (a base larga: Ibrahim 2019, 75% da perna), com o
    // quadril `agacha` m mais baixo e o tronco `inclina` rad para a frente (anim.js, pela velocidade). Com AMEAÇA (o dono
    // adversário com a bola a menos de `ameaca` m do gol): histerese `zonaSaiAmeaca`, ajuste a vAjusteAmeaca m/s e a
    // bissetriz pela bola `antecipa` s à frente. Parado, até `giraSet` rad da bola só olha (não vira o corpo); o cruzamento
    // que chega à cabeça em menos de `setCruz` s também pede o set. Bola perto da linha de fundo: a até `linhaPerto` m da
    // linha (interpolando até a bola a `linhaU` m dela ao longo do campo). ritmoFim: o passo termina mais depressa na base
    mov: { zona: 0.1, zonaSai: 0.22, setRaio: 1.2, vSet: 1.0, perto: 1.2, vAjuste: 2.4, base: 0.17, vBase: 1.5, agacha: 0.07, inclina: 0.18,
      ameaca: 26, zonaSaiAmeaca: 0.45, vAjusteAmeaca: 1.6, giraSet: 0.6, setCruz: 0.35, linhaPerto: 1.5, linhaU: 16, antecipa: 0.35, ritmoFim: 6.5,
      // a pose da base (j.baseF) vai de 0 a 1 em tBase s (sem salto quando a bola entra ou sai da mão); parado na base, o
      // passo de ajuste só sai com o corpo a mais de `alcanceSet` m de um pé (PASSADA.alcanceParado nos outros: 0,3)
      tBase: 0.25, alcanceSet: 0.45,
      // freando set a menos de vSetPes m/s, ele não tira mais um pé do chão (o passo no ar termina depressa, ritmoFim)
      vSetPes: 1.0 },
    // 1×1 (IA): o dono adversário a até `dist` m do gol, sem companheiro de linha a `cobre` m da linha dono → gol nem a
    // `colado` m dele; corre só na bola do toque longo a que chega `chega` s antes do dono (PESQUISA-ETAPA4.md §13.1).
    // `leitura`: na finalização de um 1×1 (a mesma geometria: goleiro.js chuteDeUmXum) com o goleiro set, ele lê o corpo de
    // quem chuta sozinho e a reação da CONTA começa `leitura` s antes (o desenho já começa GOLEIRO.leitura = 0,1 s antes;
    // Gryszczenko 2024: o goleiro decola junto com o apoio do pé do chutador). A conta geral (c0/cFolga, calibrada no
    // agregado) dava ~0,27 à bola fora do corpo no 1×1 do canhão G (set a ~1,8 m da linha, chute de ~12,7 m a ~23 m/s,
    // ~0,5 s até ele, ~1 m de lado): defesa 52–59% (StatsBomb, 1×1 no alvo: 63%; 70,5% com o goleiro a < 2 m da linha)
    umXum: { dist: 20, cobre: 2.2, colado: 1.3, chega: 0.1, leitura: 0.08 },
    // ABAFAR (cair nos pés / pegar a bola do toque longo): a bola baixa (até `y` m) e devagar (até `vMax` m/s) a até `alcance`
    // m dele (+ `saindo` saindo no 1×1), na área com a mão valendo, mais perto dele que do pé do dono (o toque longo); um
    // sorteio por tentativa (`p` pelo reflexo), e depois `descanso` s sem tentar
    abafa: { y: 0.6, vMax: 9, alcance: 0.95, saindo: 0.45, p: [0.55, 0.85], descanso: 0.5 },
    // BOLA SOLTA NA ÁREA (o "Keeper Sweeper" da StatsBomb, ~1 por goleiro por partida; 0,061 por chute na área, medido aqui:
    // 512 em 8.417 chutes): rasteira/baixa, o goleiro vai nela
    // quando chega antes de todo adversário com `folga` s, no máximo a `dist` m da linha, com a mão valendo no ponto (o
    // caminho previsto por `horizonte` passos); indo nela, pega (sim.js bolaLivre) até `vPega` m/s (9 nos outros casos)
    // (vMax, 27/10: a ida à bola solta corre a no máximo 7,6 m/s — 0,127 m por passo; a arrancada vai até 9,4)
    varre: { folga: 0.3, dist: 15, y: 1.2, horizonte: 150, vPega: 12, vMax: 7.6 },
    // SAÍDA NO CRUZAMENTO (StatsBomb, 348 partidas: o goleiro toca em 10,7% dos escanteios longos — soco 62% — e intervém em
    // 8,2% dos cruzamentos na área — encaixe 60%; 92% de sucesso): a bola do adversário no ar; o 1º ponto da trajetória a
    // y[0]–y[1] m de altura, na área com a mão valendo e a até `dist` m da linha (|z| ≤ `largura`), a que ele chega
    // (reação `reacao` s + corrida + `salto` s do pulo desenhado) antes de todo adversário cabecear, com `folga` s; o
    // contestado (adversário chegando até `contesta` s depois) ou a bola rápida (> vSoco m/s) é socado; encaixe/soco dão
    // certo com `p` (o resto: ele sai e a bola passa). Corre a vCorre·arrancada (a conta do tempo × fCorre, chegando
    // `chegaAntes` s antes do pulo; de frente para a bola só a menos de `vira` m), o corpo `atras` m do lado do gol do ponto;
    // a trajetória prevista por `ticks` passos, relida a cada `cada`; desiste se não chega mais (`tolera` s); a mão
    // desenhada tem de estar a até `mao` m da bola
    // (27/10: y[1] 2,2 → 2,5 — a mão do goleiro no pulo alcança a bola acima da cabeça de quem cabeceia, ~2,3–2,4 m:
    // cabeceio.js alcanceCabeceio; o pulo desenhado chega a 2,5 com a corrida — goleiro.js iniciarMergulho, `corre` —; e
    // chegaAntes 0,1 → 0: ele pula da corrida, sem chegar parado antes. No canhão de escanteios do teste-goleiro-realista,
    // pareado — os mesmos 476 escanteios, sementes 1001–1008 e 2001–2008 —, a saída que dá certo foi de 4,6% para 7,8%: E1)
    cruz: { y: [1.2, 2.5], dist: 8.5, largura: 10, reacao: 0.22, salto: 0.45, folga: 0, contesta: 0.3, vSoco: 21, p: 0.93, vCorre: 0.92, ticks: 110, mao: 0.35, cada: 6, atras: 0.3,
      fCorre: 1.08, chegaAntes: 0, vira: 1.2, tolera: 0.08 },
    // SOCO: a bola sai a v m/s, subindo el rad, para longe do gol e para o lado dela (até lado rad da frente do gol)
    soco: { v: [13, 17], el: [0.45, 0.75], lado: [0.35, 1.0] },
  },
};

// IA sem a bola: chegar ao ponto sem tremedeira (dono, 09/10: "o movimento dos jogadores tá meio
// estranho"). Com pressa = bola livre, passe chegando, pressão no condutor, corrida nas costas;
// sem pressa = apoio, marcação e cobertura.
export const IA = {
  chegou: 0.4,                // m: para no ponto
  // Modos de chegar ao ponto (ia.js para): vAlvo = m/s máximos do ponto pedido (salto de alvo vira
  // caminho; null = direto), retoma = m: parado, só volta a andar com o ponto além disto, dist = m:
  // intensidade do analógico d/dist, magMin = piso da intensidade, corre = [liga, desliga] m,
  // freia = pedido que inverte o sentido freia na linha antes de virar
  modos: {
    // (marcação e cobertura usam a calma: um modo "marca" mais urgente fazia o tronco tremer e
    // não aumentava a pressão — medido)
    pressa: { vAlvo: null, retoma: 0.6, dist: 4, magMin: 0.25, corre: [3, 1.5], freia: false },
    calma: { vAlvo: 9, retoma: 1.2, dist: 14, magMin: 0.2, corre: [14, 10], freia: true },
    // sobe com o ataque (IA_ATAQUE.sobeCorrendo; dono, 17/10: "a IA não corre pra atacar"): o ponto filtrado da calma, a
    // corrida firme logo (dist curta) e sem o sprint (o CORRER desligado); freia na linha antes de inverter
    sobe: { vAlvo: 9, retoma: 1.2, dist: 3, magMin: 0.2, corre: [Infinity, Infinity], freia: true },
    // o apoio curto se mexe para receber (IA_PESSOA.apoio; categoria D, dono 24/10: "a IA correr ... pra atacar"; só no time
    // da IA contra a pessoa): o ponto filtrado da calma, a corrida firme a partir de ~6 m do ponto (dist 6; a calma só ia
    // inteira a 14 m e o apoio a ≤ 10 m da bola andava 51% do tempo, Metrica 41%) e o CORRER com o ponto a mais de 10 m
    // (desliga a 7); freia na linha antes de inverter
    apoia: { vAlvo: 9, retoma: 1.2, dist: 6, magMin: 0.2, corre: [10, 7], freia: true },
    // a pressa de quem segue a referência (ia-ataque.js apoioTatico; D5, item 22): a do pressa, com o ponto filtrado e a
    // freada antes de virar (a virada parada)
    firme: { vAlvo: 12, retoma: 0.6, dist: 4, magMin: 0.25, corre: [3, 1.5], freia: true },
  },
  giroParado: 8,              // rad/s: giro máximo do tronco parado da IA sem a bola (o humano: JOGADOR.giroCorpoParado)
  trocaMarcacao: 3,           // m: a marcação só troca de homem se a nova for isto melhor (antes trocava ~18×/min)
  cobreLado: 4,               // m: quem sobra cobre de lado (perpendicular à linha bola–gol), um de cada lado
  // sem a bola, o tronco vira para a bola: até vLivre todo (até de costas); acima, só o que deixa
  // a velocidade de lado em até vLado; some entre vSome − 1 e vSome (m/s; contínuo)
  olhaBola: { vLivre: 1.2, vLado: 1.5, vSome: 6.0 },
  antecipaPressao: 0.7,       // s: quem pressiona mira à frente do condutor pela velocidade dele...
  filtroCondutor: 0.5,        // s: ...filtrada por esta constante...
  antecipaMax: 3,             // m: ...e com avanço de no máximo isto
  saidaGoleiro: 25,           // m: com a bola no goleiro, as vagas do time se medem a partir daqui (do meu gol)
  recuoMin: 12,               // m: com a bola no meu time, jogador de linha não recua mais perto do meu gol que isto
  pressaoArranca: 6,          // m: quem pressiona só aperta CORRER com o ponto além disto
  trocaPressao: 2,            // m: outro só assume a pressão se estiver isto mais perto da bola que quem pressiona
  freiaLinha: [2.5, -0.17],   // acima de 2,5 m/s, pedido a mais de ~100° do movimento: freia na linha antes de virar
  // a virada parada (ia.js para; D5, item 22): nos modos que freiam, pedido a mais de acos(cos) do movimento com o corpo a
  // mais de v m/s: solta o analógico e, abaixo de v, espera s s antes de ir (s 0 = desliga)
  viraParado: { v: 0.8, cos: -0.5, s: 0.5, marca: true },
};

// =====================================================================================================
// Etapa 3 — partida 11×11, tática e IA. Um bloco por parte (cada parte edita só o seu); valores
// iniciais do plano (seções 2.7 e 3.2) e da pesquisa (PESQUISA-ETAPA3.md). Quem calibra é o teste.
// Nada daqui é lido no treino (a lógica nova só liga com m.times).
// =====================================================================================================

// ----------------------------------------------------------------------------- Parte 1: partida
// Partida (plano 3.2): 2 tempos curtos com relógio acelerado (0'–45' e 45'–90'), recomeços
// simplificados (a regra IFAB completa é da Etapa 4) e substituições da Regra 3 (5 em 3 paradas).
export const PARTIDA = {
  minutosPorTempo: 4,         // minutos REAIS por tempo (o relógio mostra 45' por tempo)
  // as durações que a pessoa escolhe (item 33; dono, 17/10: "editar o TEMPO de jogo"): minutos REAIS por tempo, o padrão (4)
  // entre elas. FC 25–27: 3–10, 15, 20 (o 15 e o 20 ficam de fora: o painel nunca foi medido nisso). partida.js mudarDuracao
  duracoes: [3, 4, 5, 6, 8, 10],
  intervalo: 3,               // s de faixa "Intervalo" antes da saída do 2º tempo
  golPausa: 2.5,              // s entre o gol e a saída (os 150 ticks do treino)
  foraEspera: 1.0,            // s com a bola fora antes de montar o recomeço
  montagem: 1.2,              // s de montagem do recomeço (corte de câmera na saída)
  // s de montagem por recomeço, depois da bola morta (o cobrador já no ponto; os outros se ajeitam):
  // a saída e o escanteio esperam o time se posicionar; o lateral é rápido; no tiro de meta os zagueiros abrem
  montagemPor: { saida: 1.2, lateral: 0.3, escanteio: 1.2, tiroDeMeta: 1.0, tiroLivre: 1.0, penalti: 1.25 },
  cobrancaIA: [0.6, 1.4],     // s que a IA espera para cobrar (sorteio pelo m.rng)
  cobrancaHumanoMax: 6,       // s desde a bola morta — depois disso a IA cobra pelo humano
  paradaMax: 8,               // s — nenhuma parada dura mais que isto (trava proibida)
  teleporteCobrador: 8,       // m — o cobrador é levado ao ponto na montagem; o evento do recomeço leva a
                              // distância (`levado`) e o HUD avisa acima disto (andar até lá: Etapa 4)
  raio: { saida: 9.15, lateral: 2, escanteio: 9.15, tiroDeMeta: 'area', tiroLivre: 9.15, penalti: 9.15 }, // m dos adversários ('area' = fora da área; pênalti: todos fora da área e da meia-lua)
  folgaRaio: 0.5,             // m a mais que o raio na restrição (a IA mira fora; a parede segura aqui)
  empurrao: 7,                // m/s — quem está dentro do raio sai andando/correndo a até esta velocidade
  // parede da parada pela locomoção (partida.js paredeParada): o pedido para dentro fica limitado a
  // √(2·freioParede·(distância à borda − margemParede)) — freia antes da borda com metade da freada
  // normal (JOGADOR.freio 6,2); quem está dentro sai a √(2·freioParede·(fundo + margem)), entre
  // saiParede e empurrao; "dentro" = mais de dentroParede m além da borda
  freioParede: 3,             // m/s²
  margemParede: 0.3,          // m
  saiParede: 1.0,             // m/s
  dentroParede: 0.02,         // m
  forcaCobranca: { saida: 0.35, lateral: 0.45, lateralLonga: 0.6, escanteio: 0.65, tiroLivre: 0.45, tiroLivreLongo: 0.65, tiroDeMetaLongo: 0.85 }, // força do botão da IA
  // pênalti da IA (Regra 14): canto sorteado pelo m.rng — z da mira (m do meio do gol) com o peso de cada um; força
  // sorteada na faixa (a dispersão do chute do acoes.js faz o resto: fora e na trave)
  penaltiIA: { mira: [[-2.75, 0.32], [-1.6, 0.12], [0, 0.12], [1.6, 0.12], [2.75, 0.32]], forca: [0.62, 0.9] },
  // tiro livre DIRETO da IA: chuta a gol a até `chuteMax` m (fora disso, passa/lança)
  tiroLivreDireto: { chuteMax: 30, forca: [0.7, 0.9] },
  repeteCobranca: 1.0,        // s — se a cobrança não saiu (pedido expirou), a IA aperta de novo
  livreAte: 1.5,              // s antes de paradaMax: a IA cobra mesmo sem a zona livre (trava proibida)
  subsMax: 5,                 // IFAB Regra 3: 5 substituições...
  paradasMax: 3,              // ...em 3 paradas (o intervalo não conta)
  // Acréscimos (IFAB Regra 7.3: substituições, atendimento, cera, cartões, comemoração...), em minutos DO JOGO,
  // anunciados aos 45' e aos 90'. Premier League (dados oficiais): o jogo dura ~101,7 min em 2023/24 e ~99,9 em
  // 2024/25 (~10–12 min de acréscimo somando os dois tempos, mais no 2º). Base sorteada pelo m.rng + o que parou
  // naquele tempo; arredondado e limitado.
  acrescimos: {
    // (3 e 4: os dois tempos da prorrogação, item 36 — a Regra 7.3 vale em cada tempo; a prorrogação é curta e quase sem
    // parada: base menor e teto menor. Só existem com o mata-mata do pedido: partida.js mataMata)
    base: { 1: [1, 3], 2: [3, 5], 3: [0, 1.5], 4: [0.5, 2] },  // min sorteados (uniforme)
    porGol: 0.5,                      // comemoração (a PL tira os primeiros 30 s desde 2024/25)
    porSubstituicao: 0.25,            // as trocas saem em janelas de 2–3 (IFAB: ~30 s cada janela)
    porImpedimento: 0,                // a parada do impedimento é rápida (tiro livre na hora)
    max: { 1: 5, 2: 10, 3: 3, 4: 4 },
  },
  // Mata-mata (itens 36 e 37 da FILA; IFAB Regras 7, 10 e 3; contrato "Prorrogação e pênaltis no jogo" no CONTRATOS.md). Só com
  // criarPartida({mataMata}) — o pedido do TM nos jogos que não podem acabar empatados. Os tempos 3 e 4 têm 15 minutos DE JOGO
  // cada (Regra 10.2: "two equal periods of extra time not exceeding 15 minutes each"), com o relógio no MESMO ritmo dos 90 (um
  // minuto de jogo = ticksPorTempo/45 ticks): o tempo da prorrogação = 1/3 do tempo normal (partida.js ticksDaProrrogacao; 80 s
  // reais com 4 min por tempo). As pausas (s reais, o mundo parado como no intervalo): antes da prorrogação (Regra 3: as trocas
  // dela não gastam parada), o intervalo dela (Regra 7.2: "a short drinks break ... at the interval of half-time in extra time")
  // e antes dos pênaltis (Regra 10.3; disputa.js iniciarDisputaNoJogo).
  prorrogacao: { antes: 3, meio: 2, antesPenaltis: 3 },
};

// Cobrança mirada da bola parada da pessoa (mira.js; contrato no CONTRATOS.md)
export const MIRA = {
  gira: 0.7, cone: { escanteio: 0.9, tiroLivre: 1.2, tiroDeMeta: 1.3 },
  curvaPasso: 0.25, curvaRepete: 0.15,
  giro: 38, giroAtrib: [0.7, 1],
  alta: { elev: 0.42, v: [14, 31] },
  tensa: { elev: 0.2, v: [17, 33] },
  distChute: 35,
  linhaChute: 4, semBarreira: 11, direcao: 12,
  forcaPadrao: 0.55, erro: 1, maxPontos: 200, // erro: × o do cobrador (0 nos testes)
};

// Bolas paradas da Etapa 4 (lateral.js; partida.js). Lateral (IFAB Regra 15): de frente para o campo, parte de cada pé
// na linha ou fora dela, as duas mãos levando a bola de trás e por cima da cabeça; adversários a 2 m. Arremesso de
// 12–19 m/s entre jogadores homens, solto a ~2,3 m de altura, alcance máximo com ~30° (Linthorne & Everett 2006, que
// citam Messier & Brody 1986, Kollath & Schwirtz 1988 e Bray & Kerwin 2004). O esqueleto daqui é mais baixo (ombro a
// ~1,42 m, braço de 0,55 m: a mão alcança ~1,96 m): a bola fica e sai onde as mãos desenhadas alcançam.
export const LATERAL = {
  tras: 0.1,                  // m — segurando: a bola atrás do meio da cabeça...
  altura: 1.84,               // ...nesta altura (as palmas dos dois lados dela)
  topo: 1.94,                 // m — o arco passa por cima da cabeça nesta altura...
  soltaFrente: 0.24,          // ...e solta à frente do corpo...
  soltaAltura: 1.85,          // ...nesta altura
  tempo: 0.22,                // s do arco (de trás da cabeça até a soltura)
  seguimento: 0.35,           // s — os braços seguem o arremesso depois da soltura (só desenho)
  linha: 0.12,                // m — o centro do cobrador fora da linha (o pé da frente sobre ela)
  vMax: [12, 19],             // m/s — arremesso mais forte, pela força e pelo passe longo (12–19 m/s medidos)
  elevCurto: 0.3,             // rad — arremesso curto: chega ao recebedor na altura yRecebe
  elevLongo: 0.52,            // rad (~30°: o alcance máximo medido)
  yRecebe: 0.9,               // m — o curto chega na coxa/peito de quem recebe
  adiante: 1.5,               // m — no máximo isto à frente de quem recebe (o arremesso no pé)
  erroBom: 0.025,             // rad — dispersão do arremesso (passe 100)...
  erroRuim: 0.07,             // ...e (passe 0)
  dMin: 4, dMax: 28, dIdeal: 11, // m — as opções: companheiros a dMin–dMax m, de preferência a ~dIdeal m
  risco: 20,                  // peso do risco da linha (acoes.js riscoLinha) na nota de cada opção
  frente: 0.1,                // ganho por metro à frente da bola (até 15 m)
  pesos: [0.6, 0.27, 0.13],   // IA: chance de arremessar para a 1ª, 2ª e 3ª opção
  longaNaArea: 0.3,           // IA a ≤ longaDist m da linha de fundo atacada: chance do arremesso longo na área
  longaDist: 25,
  preferirLateral: 8,         // m de vantagem para o lateral/ala do time cobrar (é quem cobra no jogo de verdade)
};

// Tiro de meta (IFAB Regra 16, desde 2019/20): a bola parada em qualquer ponto da pequena área, chutada pelo goleiro; está
// em jogo quando é chutada e se move claramente; adversários fora da área até então, companheiros podem receber dentro
// dela. A saída curta com os zagueiros abertos nos cantos da área virou o padrão (pedido do dono, seção 8).
export const TIRO_DE_META = {
  dentro: 0.3,                // m para dentro da linha da pequena área
  z: 6,                       // m — no máximo isto do meio (do lado em que a bola saiu)
  curta: 0.55,                // IA: chance de sair curto (sorteada na montagem; só com um zagueiro livre)
  curtoLivre: 7,              // m — o zagueiro está livre se nenhum adversário está a menos disto
  esperaMax: 5,               // s da bola morta — na saída curta o goleiro espera os zagueiros abrirem até isto...
  chegou: 3,                  // ...(a esta distância do lugar deles)
  chegaVel: 1.0,              // m/s — com a corrida da cobrança (item 70), quem vem vindo (a esta velocidade ou mais) e chega até o fim dela já conta
  // zagueiros abertos: a ~aberto.u m da própria linha de fundo, a aberto.z m do meio (dentro da área, nos cantos);
  // o volante encosta na meia-lua; os laterais sobem pelos lados
  aberto: { u: 12.5, z: 17 }, volante: { u: 21, z: 0 }, laterais: { u: 30, z: 29 },
};

// Escanteio (pedido do dono, seção 8: "atacantes em zonas — 1º pau, 2º pau, marca do pênalti, entrada da área — e defesa
// mista, zona + individual"; bolas-paradas.js). Kubayi & Larkin 2020 (600 escanteios da Copa de 2018): a defesa mista
// sofreu menos gols (3,7%) que a só por zona (6,0%); os gols saem mais do meio e do 1º pau. Premier League ("which clubs
// are best at defending corners"): a maioria mistura zona e individual, com 4 na zona da pequena área (2 no 1º pau, 1 no
// meio, 1 no 2º pau). Copa de 2022 (570 escanteios): 2,6% viram gol. Montagem com corte de câmera (como a TV): cada um
// no seu lugar; na cobrança os atacantes atacam as zonas (escanteio.corrida s depois do chute, no máximo).
// Pontos em m: u = da linha de fundo atacada para dentro do campo; w = para o lado do escanteio (+) ou o outro (−).
export const ESCANTEIO = {
  // zonas do ataque (as 3 primeiras são as do cruzamento: acoes.js zonasCruzamento) e de onde cada um sai
  zonas: [
    { nome: 'centro', u: 7.5, w: 0, sai: { u: 11.5, w: -1.5 } },
    { nome: 'primeiroPau', u: 5.5, w: 2.2, sai: { u: 10, w: 3 } },
    { nome: 'segundoPau', u: 6.5, w: -3.2, sai: { u: 11, w: -5 } },
    { nome: 'marcaPenalti', u: 11, w: 0, sai: { u: 14, w: 1 } },
    { nome: 'entradaArea', u: 18.5, w: -2, sai: { u: 20.5, w: -3 } },
  ],
  segundaBola: [{ u: 24, w: 10 }, { u: 24, w: -12 }],   // quem sobra do ataque, na frente da área
  ficam: { u: 48, w: 11 },                               // os 2 que ficam atrás (contra o contra-ataque)
  // defesa: zona na pequena área (as 3 primeiras sempre; a 4ª com gente sobrando) e a sobra
  zonasDefesa: [
    { nome: 'meio', u: 4.5, w: -0.5 },
    { nome: 'primeiroPau', u: 2.2, w: 3.0 },
    { nome: 'frentePrimeiroPau', u: 5.5, w: 4.5 },
    { nome: 'segundoPau', u: 4.2, w: -4.2 },
  ],
  marca: 0.9,                 // m — o marcador individual fica do lado do gol do atacante, a esta distância
  borda: { u: 17, w: -1 },    // o da entrada da área (rebote; marca quem está lá)
  frente: { u: 38, w: 4 },    // quem fica lá na frente para o contra-ataque (1, ou 2 com gente sobrando)
  janela: 3,                  // s depois do chute em que os lugares do escanteio ainda valem (até alguém tocar)
  zonaIA: [0.35, 0.35, 0.3],  // IA: chance de cruzar no 1º pau, no 2º pau e na marca do pênalti
};

// Barreira no tiro livre direto (IFAB Regra 13: a 9,15 m da bola; com 3 ou mais na barreira, os atacantes a ≥ 1 m dela;
// bolas-paradas.js). Tamanho pela conta da Plus Magazine (Universidade de Cambridge, "The wall"): a largura que tapa o
// gol visto da bola (2/3 dele, a partir do 1º pau) ÷ ~0,45 m por defensor — no meio a 22 m dá ~4,5 (eles usam 4); perto
// e no meio, 5 ou 6 são comuns; de lado, menos. Opta (The Analyst): faltas no terço final chutadas a gol a ~27,6 m de
// mediana; ~2,4–4,4% dos chutes de falta viram gol nas grandes ligas.
export const BARREIRA = {
  distancia: 9.15,            // m da bola
  espaco: 0.5,                // m entre os centros de dois da barreira (ombro com ombro)
  cobre: 2 / 3,               // fração do gol que a barreira tapa, a partir do 1º pau...
  foraPau: 0.3,               // ...começando um pouco por fora dele (m)
  max: 5, min: 1,             // tamanho
  longe: 33,                  // m do gol — mais longe, sem barreira (ninguém chuta dali)
  deLado: 0.9,                // rad (~52°) — a bola mais longe que isto do eixo do gol (falta de lado, de cruzamento): no máximo 2
  ataque: 1.0,                // m — atacantes longe disto da barreira (Regra 13)
  corpo: 0.3,                 // m — raio do corpo na barreira (o atacante a ataque + corpo do centro de cada um)
  topo: 1.86,                 // m — topo da cabeça em pé
  salto: { altura: 0.4, tempo: 0.6 }, // pulo no chute: sobe até ~altura m (pela impulsão) em tempo/2 s
  restituicao: 0.35,          // a bola que bate na barreira volta com isso da velocidade normal...
  amortece: 0.55,             // ...e perde isso do resto
  alturaPassar: 2.32,         // m — o chute de falta mira para passar com o centro da bola acima disto na barreira
                              // (o topo do pulo fica a ~2,2 m + o raio da bola: o erro para baixo bate nela)
  goleiro: 0.6,               // m — o goleiro fica isto para o lado do 2º pau (a barreira cobre o 1º; mais longe, o chute
                              // por cima dela no canto do 1º pau entrava demais)
  // (item 11) tiro livre INDIRETO com a bola a menos de `distancia` da linha do gol entre as traves (Regra 13.2: "unless
  // they are on their own goal line between the goalposts"): a barreira NA LINHA — o goleiro no meio e `n` defensores
  // espalhados de uma trave à outra, o centro `dentro` m dentro do campo (os pés na linha) e a `trave` m de cada poste; o
  // companheiro mais perto do cobrador espera a `rola` m ao lado da bola (a IA rola curto para ele, que bate)
  linha: { n: 6, dentro: 0.3, trave: 0.3, rola: 2.5, rolaMax: 8 },
};

// Disputa pelo alto (Etapa 4, só na partida; sim.js bolaAltaNoCorpo): no toque aéreo de quem ia na bola (o recebedor
// do cruzamento, do lançamento...), um adversário a ≤ raio m do ponto que também alcança a altura dela disputa: ganha
// pela nota no alto (bolas-paradas.js notaAerea: cabeceio, impulsão, altura), com vantagem para quem está do lado do
// gol. O atacante ganha o 1º contato em ~40–53% dos escanteios (Copa América 2021: 52,6%; Premier League: a defesa
// ganha mais; FIFA Training Centre, Copas femininas 2019/2023). Quem perde não toca; quem ganha cabeceia — o atacante
// pressionado, com erroDisputa × a dispersão.
export const AEREO = {
  raio: 1.3,                  // m do ponto do toque até o adversário que disputa
  yMin: 0.9,                  // m — abaixo disto não é disputa no alto (peito/coxa: o domínio de sempre)
  k: 3.0,                     // ganho da diferença de nota (por 100 pontos) no logit
  ladoGol: 0.35,              // vantagem (logit) de quem está do lado do próprio gol
  erroDisputa: 1.8,           // o cabeceio de quem ganhou a disputa espreme mais (pressão no salto)
  perdeuSalto: 0.6,           // s — quem perdeu a disputa não toca na bola alta por isto (ainda no ar, caindo)
  // JOGO CORRIDO (entrega "cabeceio na bola rolando", 12/10): a disputa vale também fora da bola parada. No toque aéreo
  // marcado (sim.js agendarDisputa), o adversário de linha que chega a até `vai` m do ponto do contato antes de sair do
  // chão (com `folgaT` s de folga) vai disputar: corre para lá (do lado do gol dele) e pula junto. Quem ganha: a nota no
  // alto, quem está mais perto da bola no contato (`kDist` por m de diferença, no logit) e, só a até `ladoGolDist` m do gol
  // de quem defende, o lado do gol (`ladoGolRolando`). Meta: a defesa ganha 30–50% dos cruzamentos disputados
  vai: 1.0, folgaT: 0.1, kDist: 3.0, ladoGolRolando: 0.1, ladoGolDist: 35, iniciativa: 0.5,
  folgaRival: 0.25,           // m — quem pulou para disputar entra na disputa com a cabeça desenhada a até isto a mais da bola
  raspao: { fica: 0.55, desvio: 0.6, sobe: 1.0 }, // ...e, ganhando assim, desvia a bola de raspão (fração da velocidade, rad, m/s)
  // bola parada (escanteio, falta, lateral): quem defende ataca a bola só na SUA zona — o ponto do cabeceio (sim.js
  // pontoDeCabeceio) a até zonaBolaParada m de onde ele está; quem ataca corre para a bola. Com todos indo a qualquer
  // ponto da trajetória a defesa tocava primeiro em 68% dos escanteios (o real: o ataque ganha 52,6% do 1º contato,
  // Copa América 2021; meta do teste-bolas-paradas 35–62%). (Atrasar a leitura da defesa em 0,3–0,5 s não mudou nada:
  // 32,5% e 31,7% — ela já está no caminho da bola)
  zonaBolaParada: 1.0,
  // alguém (companheiro ou adversário) já vai à bola de cabeça chegando até juntoTicks depois de mim: eu não corro para ela
  // também (o adversário disputa pelo agendarDisputa)
  juntoTicks: 6,
  // ...e na disputa da bola parada quem ataca vem na corrida, no tempo da cobrança: + ataqueBolaParada no logit (com a
  // defesa só na zona, o ataque ficava com 36,7% do 1º contato; com zona 0,8 m e +0,4: 42,5%; +0,8: 48,3% e 12,1% dos
  // escanteios em gol; o lado do gol, AEREO.ladoGol, continua valendo)
  ataqueBolaParada: 0.6,
};

// Cabeceio na bola rolando (entrega "cabeceio + IA intensa", 12/10; pedido do dono, 11/10: "os jogadores não cabeceiam
// a bola, de jeito nenhum"; cabeceio.js). O pulo é DESENHADO e a física fica presa ao desenho: o contato só vale com a
// cabeça desenhada (anim.js pose no tick do contato) a até `folga` m da bola, superfície com superfície. Biomecânica
// (PESQUISA-ETAPA4.md §6): no pulo de cabeceio com corrida a cabeça passa ~0,56 m da estatura (Fílter 2022); o último
// apoio dura ~0,2–0,25 s; o tronco arqueia na subida e chicoteia para a frente no contato, no alto do pulo (Shewchenko
// 2005; Bauer 2001).
export const CABECEIO = {
  salto: [0.4, 0.65],         // m — o quadril sobe no máximo isto no pulo, pela impulsão (0 → 100)
  minPulo: 0.04,              // m — precisando subir menos que isto, cabeceia sem pular (o tronco e o pescoço vão à bola)
  margem: 0.06,               // m — o pulo sobe isto a mais que a conta de pé (correndo o quadril fica mais baixo)
  ombro: 0.4,                 // m — na disputa, o rival fica isto de lado da linha da bola...
  recua: 0.15,                // m — ...e isto antes dela (a ~0,6 m de quem ia na bola: ombro com ombro, 2 × raio do corpo)
  conforto: 0.12,             // m — o ponto do cabeceio prefere a bola isto abaixo do alcance do pulo...
  desce: 0.25,                // s — ...esperando no máximo isto depois do 1º ponto que ele alcança
  disputaPerto: 6,            // m — vai antes à bola de cabeça (sem botão, num passe de cabeça) só com um adversário a até isto
  antes: 0.1,                 // s — o corpo chega ao ponto do pulo isto antes de sair do chão
  agacha: [0.12, 0.08],       // s e m — antes de sair do chão o quadril baixa isto (contramovimento) nesse tempo
  amortece: [0.15, 0.07],     // s e m — depois de pousar o quadril baixa isto (amortece a queda) nesse tempo
  peVel: 2.8,                 // m/s — o pé subindo no pulo (teste de patinação: o pé de quem está parado anda até 3 m/s)
  vooMin: 0.37,               // s — o voo dura pelo menos isto (os pés vão de onde saíram ao pouso sem passar do limite)
  vSaida: 3.5,                // m/s — velocidade horizontal máxima na saída do pulo (no ar o corpo segue com ela)
  impulso: 2.5,               // m/s — o último apoio muda a velocidade horizontal em até isto (para o ponto do contato)
  hyPe: 0.943,                // m — quadril de pé, sem a passada (anim.js: 0,985 − 0,03 − 0,012)
  pescoco: 0.65,              // m — do quadril ao centro da cabeça pelo tronco (anim.js: 0,17 + 0,22 + 0,13 + 0,13)
  contato: 0.225,             // m — do centro da bola ao da cabeça encostando (raio da cabeça 0,115 + raio da bola 0,11)
  folga: 0.08,                // m — o contato vale com as superfícies a até isto
  inclina: [0.6, 0.85],       // rad — o tronco inclina até [0] para a cabeça ir à bola (até [1] com a bola abaixo da cabeça)
  arco: 0.22,                 // rad — o tronco arqueia para trás na subida e chicoteia para a frente no contato
  janela: [0.22, 0.25],       // s — sem pulo, o tronco vai à bola nestes tempos antes e depois do contato
  chega: 0.3,                 // m — o corpo vai ao ponto em que a bola chega isto à frente dele (a testa vai nela)
  longe: 1.4,                 // m — mais longe que isto do ponto na hora de sair do chão, não pula (o pulo não alcança)
  alturaPedido: 1.25,         // m — com botão, abaixo disto não sai cabeceio (peito ou voleio)
  // intenção sem botão (cabeceio.js intencaoCabeceio): na área adversária, a gol a até `gol` m do gol; no meu terço,
  // afastar; no resto, passe de cabeça. Bola entre alturaPedido e alturaPeito[1]: de cabeça só para o gol ou para afastar
  gol: 15,
  // afastar: para longe do meu gol e para o lado da bola (nunca para o meio da minha área)
  vAfasta: 16, elAfasta: 0.62, ladoAfasta: 0.55,
  // (partida) o afastamento pela física da testa (acoes.js afastarReal): vira até `giro` rad do corpo, devolve `en` da
  // velocidade normal + `vTesta` m/s; sem ângulo, para cima (`elFuga`). StatsBomb: PESQUISA-ETAPA4.md §13.1
  // (27/10: vTesta 7 → 10 — de frente para a bola do escanteio, ~14,5 m/s, o corte sai a 0,5 × 14,5 + 10 ≈ 17 m/s, perto do
  // `vAfasta` de antes (16); com 7 o corte médio do canhão de escanteios saía a 10,8 m/s, caía a ~11 m, na entrada da área,
  // e a 2ª bola virava gol: 7 escanteios com corte de cabeça viraram gol em 476, contra 1 sem o afastaReal)
  afastaReal: { giro: 1.0, en: 0.5, vTesta: 10, elFuga: 1.05 },
  // a gol: mira a bola baixa na linha do gol (onde o goleiro alcança menos), entre yGol[0] e yGol[1] m, a zGol m do meio,
  // do lado longe do goleiro (sem o analógico)
  yGol: [0.3, 1.1], zGol: 0.8,
};

// BLOQUEIO COM A PERNA (partida; sim.js bloqueioPerna; StatsBomb: 27,4% dos chutes bloqueados, 25,8% deles viram
// escanteio — PESQUISA-ETAPA4.md §13.1; contrato no CONTRATOS.md): o defensor a ≤ `dist` m de quem chutou (ou passou
// baixo a ≤ `fundo` m da linha de fundo dele) e de frente (≤ `frente` rad) bloqueia a bola baixa (≤ `alto` m; o passe a <
// `pertoPasse` m do pé, ≤ `altoPasse`) que passa a < `perna` m dele nos primeiros `ticks` passos, com a chance p (pelo
// alcance; × `kAttr` pelo desarme); a bola reflete na canela (normal sobe `phi`, vira `psi` ± `psiVar` rad; restituição e)
export const BLOQUEIO = {
  perna: 1.0, alto: 0.8, altoPasse: 1.3, pertoPasse: 3, dist: 7, fundo: 16.5, frente: 2.2, ticks: 30, p: [0.95, 0.5], kAttr: 0.5,
  phi: [0, 0.5], psi: [0.1, 0.6], psiVar: 0.3, e: 0.45,
};

// Impedimento (IFAB Regra 11; impedimento.js). Posição de impedimento: no campo adversário (sem a linha do meio) e
// mais perto da linha de fundo que a bola E o penúltimo adversário, no instante em que um companheiro joga ou toca
// a bola; "na mesma linha" não é impedimento. A posição do corpo (o centro) conta — braços e mãos não contam
// (IFAB 2025/26). Infração só se o impedido toca a bola (jogada do companheiro, rebote da trave, do corpo de um
// adversário ou de uma DEFESA do goleiro); jogada deliberada do adversário (domínio, passe, chutão) zera. Não há
// impedimento recebendo direto de tiro de meta, lateral ou escanteio. Recomeço: tiro livre INDIRETO do outro time
// onde ele tocou a bola (PARTIDA.raio.tiroLivre: adversários a 9,15 m).
// Faltas e cartões (IFAB Regra 12; faltas.js). Só na partida (o treino não tem árbitro: o hash dele não muda).
// Imprudente (sem cuidado) = tiro livre direto; temerário (sem ligar para o perigo) = amarelo; força excessiva =
// vermelho. Amarelo também por parar um ataque promissor (SPA); vermelho por tirar uma chance clara de gol (DOGSO: a
// ≤ dogso.dist do gol, indo para ele, com a bola dominada, sem defensor entre ele e o gol além do goleiro) — dentro da
// área, tentando jogar a bola, é amarelo + pênalti. Dois amarelos = vermelho (o expulso sai; o time joga com um a
// menos; não pode ser substituído). Vantagem: o time que sofreu segue com a bola no ataque; se perder em `vantagem` s,
// volta à falta; o cartão sai na próxima parada.
// Partida da Premier League: ~22,8 faltas, 4,3 amarelos, 0,15 vermelho e 0,23 pênalti por jogo. A partida daqui tem ~1/3
// dos lances de um jogo de 90 min (~270 passes × ~900): faixas escaladas no painel.
export const FALTAS = {
  // bote da IA (sim.js boteIA) que chega: chance de ser falta pela chegada ao condutor (frente/lado/trás pelo rumo do
  // condutor), × (1 + porVel · (v − vLivre)⁺) pela velocidade de quem chega, × lerp(desarme 40 → 90: 1,3 → 0,7)
  // (× lento com o condutor parado/lento, abaixo de ACOES.boteIA.vParado: o bote nele chega devagar e de perto — sem
  // isso ~30% das tentativas viravam falta e o humano ganhava tiro livre só por ficar parado)
  // × naArea / naChanceClara: ali o defensor evita entrar no homem; semCorpo/semCorpoV: faltas.js BOTE_SEM_GANHAR
  bote: { frente: 0.2, lado: 0.42, tras: 0.8, porVel: 0.12, vLivre: 4, desarme: [1.3, 0.7], lento: 0.4, naArea: 0.4, naChanceClara: 0.2, semCorpo: 1.0, semCorpoV: 4.8 },
  // força do contato (faltas.js forcaContato/fatorForca; CONTRATOS.md "Faltas com sentido"): até `min` m/s é incidental
  forca: { min: 1.0, cheia: 1.5, porForca: 1.0, janela: 0.33, alcance: 1.2 },
  // DIVIDIDA do humano que não ganha a bola com o pé no condutor (faltas.js chanceFaltaDividida)
  dividida: { perdeu: 1.0, tocou: 0.6 },
  // carga por trás (sim.js colisaoCorpos): o marcador ENTRA no condutor a ≥ vMin m/s (forcaContato); ≥ `temeraria`:
  // amarelo; quem perdeu a bola há < `perdeu` s e tromba no ladrão não é carga
  carga: { vMin: 1.8, chance: 0.5, naChanceClara: 0.2, temeraria: 3.0, perdeu: 0.5 },
  // falta tática (o marcador batido segura o condutor no contra-ataque: SPA → amarelo): chance por passo colado (não
  // na chance clara de gol: seria vermelho, e o defensor sabe); `semSPA`: fora dele segura quem escapa (faltas.js escapando)
  tatica: { dist: 1.4, chancePorPasso: 0.012, semSPA: 0.002, escapa: 3.0, ganhando: 0.5 },
  temerario: 6.0,             // m/s — chegando por trás acima disto: temerário (amarelo)
  excessivo: 7.6,             // m/s — por trás acima disto: força excessiva (sorteio pelo `excessivoP`)
  excessivoP: 0.25,
  dogso: { dist: 30, angulo: 0.8 }, // m do gol; rad entre a corrida e o gol
  spa: { u: 10, vFrente: 3.5, defensores: 2 }, // ataque promissor: a ≥ u m do meio no ataque, indo para a frente a ≥ vFrente m/s, com ≤ defensores de linha à frente
  vantagem: 2.5,              // s
  vantagemVel: 3.0,           // m/s — vantagem só se quem sofreu segue com a bola indo para a frente a pelo menos isto
  queda: 0.7,                 // s — quem sofre a falta perde o equilíbrio (sem domínio, devagar)
  icone: 2.5,                 // s — o cartão em cima do jogador (desenho)
  // CARRINHO (item 34; faltas.js chanceFaltaCarrinho/faltaNoCarrinho, defesa.js contatosHomemCarrinho; contrato "Carrinho
  // (item 34)"): falta só no contato da perna desenhada com o HOMEM. `antes` da bola (ou sem ela; também o tropeço depois da
  // parada) × fatorForca(f) — Regra 12 e USSF 2011 ("not getting the ball first does make the tackle illegal"); `depois` da
  // bola pela chegada × (1 + porVel·(v − vLivre)⁺) × a rampa da força — CALIBRAÇÃO: a ordem trás > lado > frente é a de
  // Fuller et al. 2004 (falta no carrinho: trás 42,5%, lado 30,5%, frente 20,2%) e Tscholl 2007, a razão não (a de Fuller,
  // 2,1 : 1,5 : 1, daria 0,10/0,15/0,21); "the faster ... the more likely" (Ask a Soccer Referee). Vermelho direto (força
  // excessiva, IFAB 12.4: "from the front, from the side or from behind") antes da bola com o CORPO a ≥ excessivoF m/s no
  // homem (a régua do `temerario`) e o sorteio excessivoP (Wyscout: 1,4% das faltas de carrinho, informativo). O amarelo
  // (temerário) sorteado pela chegada — calibração; alvo informativo ~40% das faltas de carrinho (Wyscout 2017/18: 39,9%)
  carrinho: {
    antes: 0.9,
    depois: { frente: 0.10, lado: 0.20, tras: 0.45 },
    porVel: 0.15, vLivre: 4.5,
    excessivoF: 6.0, excessivoP: 0.25,
    amarelo: { frente: 0.30, lado: 0.35, tras: 0.55 },
  },
  // NO ALTO E NO ESCANTEIO (item 28; faltas.js faltaNoAlto/faltaNoEscanteio; sim.js folgaCorpos: os corpos de cima desenhados a
  // ≤ `alto.folga` m — encostando). StatsBomb Open Data (275 jogos; tools/pesquisa/faltas_sb.py): a falta em 2,7–4,0% dos
  // duelos pelo alto; no escanteio, longe da disputa, a de quem ataca em ~1,0% dos escanteios e a de quem defende (o pênalti)
  // em ~0,1%. CALIBRAÇÃO (o painel de 144 e o canhão do teste-faltas-sentido C): `alto.chance` × fatorForca(f) da força de
  // quem entra (× `porTras` nas costas); `escanteio.empurra` (por passo, × fatorForca) e `escanteio.segura` (por passo, com o
  // atacante escapando) com os corpos a ≤ `dist` m. `alto.naArea`: quem defende na própria área (o pênalti) × isto — na
  // StatsBomb, das faltas no alto na área, 4 são de quem defende (todas pênalti) e 71 de quem ataca (1,4% e 24% das 291)
  alto: { chance: 0.06, porTras: 1.5, folga: 0.04, naArea: 0.1 },
  escanteio: { dist: 1.2, empurra: 0.00007, segura: 0.012 },
};

// A RECLAMAÇÃO depois do apito (item 120; faltas.js reclamacaoNaParada; contrato "Cartão sem falta: a reclamação (item 120)";
// PESQUISA-CLASSICO.md §10). O cartão é a Regra 12.3 do IFAB (amarelo por "dissent by word or action" e pela conduta
// antidesportiva: sempre, com o critério de sempre); o que sorteia é a DECISÃO do jogador de reclamar com o árbitro. Na falta
// apitada contra o time dele (o tiro livre direto e o pênalti), `atraso` s depois do apito (a bola morta, antes da montagem, que
// sai em PARTIDA.foraEspera), o jogador do time que fez a falta mais perto do lugar dela (a ≤ `dist` m; guiado pela IA — nunca o
// controlado de uma pessoa: ela não tem o botão de reclamar) reclama com a chance `chance` por apito (× CLASSICO.reclama no
// clássico): o amarelo pela reclamação ('reclamacao') ou, na fração `conduta` delas, pela conduta antidesportiva ('conduta': o
// empurrão, a bola chutada para longe). O sorteio é SEM estado (rng.js hash01 da semente do mundo, do tick e do id): o m.rng não
// anda — a partida em que ninguém reclama fica bit a bit a de antes. Dados reais: StatsBomb Europa 2015/16 (1 517 partidas,
// medição própria) 0,88 cartão sem falta por partida para 28,4 faltas (3,1% por falta); Brasileirão 2026 (até 11/11) 217
// cartões por reclamação e 68 por conduta em 1 517 (14,3% + 4,5%); Premier League 87 por reclamação (2022/23, 0,23 por jogo) e
// 216 (2023/24, 0,57: 13,5% dos amarelos)
export const RECLAMACAO = { chance: 0.034, atraso: 0.5, dist: 12, conduta: 0.24 };

export const IMPEDIMENTO = {
  tolerancia: 0.1,            // m — "na mesma linha": até isto além da linha ainda vale (o benefício da dúvida)
  // (item 57) a faixa em que a PARTE que conta (impedimento.js: cabeça, tronco, ombros, pernas e pés, a superfície da junta da
  // pose do jogo) cai em volta do centro do jogador no sentido do ataque: [centro + antes, centro + alem] m. Medida em 2
  // partidas IA × IA (386 mil amostras, os dois sentidos): mínimo 0,125, p50 0,33, p99,9 0,90, máximo 1,02 m — com folga. O
  // carrinho e o mergulho do goleiro (as pernas e o corpo estendidos): ± `especial`. Só custo: fora da faixa a pose não é
  // calculada; uma faixa estreita demais erraria a decisão (o teste-impedimento C confere com todas as poses)
  faixa: { antes: -0.2, alem: 1.3, especial: 2.5 },
  linhaMostra: 0.3,           // s — a linha desenhada aparece/some em
  linhaCongela: 2.2,          // s — no apito, a linha do lance fica parada (destacada) por este tempo
  // linha VIVA (a da defesa com a bola rolando, desenho): desligada — dono, 11/10: "não quero a linha de impedimento
  // durante o jogo; quando o jogo parar por impedimento, aí no replay vai mostrar a linha". Fica só a do lance no apito.
  linhaViva: false,
};

// ------------------------------------------------------------------------ Parte 2: tática e defesa
// Posição de referência por formação (tatica.js posicaoTatica; plano 2.3). Funções do k: goleiro,
// lateral (LD/LE/ADD/ADE), zagueiro, meioCentral (VOL/MC/MEI), meiaAberto (MD/ME/PD/PE),
// atacante (SA/ATA). k = [bola atrás do meio (t1→t2), bola à frente (t2→t3)], pesquisa §1.2.
export const TATICA = {
  terco: 17.5,                // m — t1: x' < −17,5; t3: x' ≥ 17,5 (referencial do time)
  linhaAltura: [26, 32.5, 40], // m da própria linha de gol, bola no centro, sem bola (Baixa/Média/Alta)
  // fator do z da vaga (Estreita/Normal/Aberta). Sem a bola a Normal é 1,12: a tabela é de posições
  // MÉDIAS, que encolhem a largura (o bloco desliza; pesquisa §1.2) — no instante, a Metrica tem
  // ~37 m no bloco médio (33 / 37 / 41 m na Compacta / Normal / Aberta, pesquisa §8)
  // (com a bola, Normal 1,0 → 1,04 no PR "IA intensa": a largura com a bola medida no jogo ficava em ~43,8 m,
  // abaixo da faixa real 44–54 — Metrica 48,3 —, com o time voltando mais compacto da recomposição)
  largura: { com: [0.9, 1.04, 1.18], sem: [1.0, 1.12, 1.24] },
  // Sem a bola, a altura da linha e a largura do bloco pela posição da bola (u, referencial do time),
  // medidas na Metrica (2 jogos, 33 475 amostras a 5 Hz; scratchpad p2/scripts/forma_por_bola.py):
  // [u da bola, altura da linha (m do gol), largura (m)], faixas de 5 m. A curva não é reta: a linha
  // anda ~0,6 m por metro de bola no meio e quase para nas pontas (o k único de 0,5 deixava a linha
  // ~3 m alta com a bola entrando no meu terço). A tabela entra pela diferença para u = 0 (a altura
  // da tática e a largura da formação continuam valendo com a bola no centro).
  formaPelaBola: [
    [-47.5, 4.9, 28.9], [-42.5, 7.9, 30.4], [-37.5, 10.9, 31.6], [-32.5, 13.3, 32.9], [-27.5, 15.6, 33.5],
    [-22.5, 17.8, 34.5], [-17.5, 21.1, 35.1], [-12.5, 24.2, 35.9], [-7.5, 26.9, 36.7], [-2.5, 30.0, 37.4],
    [2.5, 32.7, 37.1], [7.5, 36.1, 38.2], [12.5, 39.0, 38.6], [17.5, 42.1, 39.4], [22.5, 45.5, 39.7],
    [27.5, 47.0, 39.5], [32.5, 48.7, 39.8], [37.5, 49.5, 39.7], [42.5, 50.2, 38.9], [47.5, 49.9, 37.2],
  ],
  linhasSem: { mei: -1.5, ata: -0.5 }, // m — sem a bola, deslocamento das linhas do meio e da frente (ver tatica.js); com a Parte 3 integrada, −1,5/+2 deixava o meio–ataque em ~16,5 m (Forcher 2024: 13,2) e a frente sobrando à frente da bola (atrás da bola < 8)
  kFrenteSem: 0.85,           // k da frente sem a bola com a bola no campo de lá (o do atacante é 0,66)
  mentalidadeBloco: 3,        // m por nível de mentalidade (−2..+2), bloco inteiro
  lateralSobe: 1,             // m a mais por nível acima de 0, com a bola, para os laterais/alas
  naArea: [2, 2, 3, 4, 5],    // atacantes na área no cruzamento, por mentalidade (−2..+2)
  blocoSegueLinha: 0.8,       // o resto do bloco acompanha 80% da diferença da altura da linha
  linhaPiso: -46.5,           // x' mínimo da linha de defesa (≥ 6 m do gol)
  linhaTeto: 3.5,             // x' máximo (≤ 56 m do gol)
  linhaAtrasDaBola: 2,        // m — sem bola, com a bola atrás da linha: linha ≤ x'bola − 2
  limiteX: 51.5,
  limiteZ: 32.5,
  k: {
    goleiro: { sem: [0.2, 0.23], com: [0.23, 0.23] },
    lateral: { sem: [0.51, 0.6], com: [0.69, 0.54] },
    zagueiro: { sem: [0.51, 0.49], com: [0.57, 0.49] },
    meiaAberto: { sem: [0.6, 0.71], com: [0.66, 0.54] },
    meioCentral: { sem: [0.54, 0.57], com: [0.63, 0.49] },
    atacante: { sem: [0.43, 0.66], com: [0.49, 0.51] },
  },
  kz: {
    sem: { goleiro: 0.1, lateral: 0.3, zagueiro: 0.32, meiaAberto: 0.29, meioCentral: 0.41, atacante: 0.34 },
    com: { goleiro: 0.1, lateral: 0.23, zagueiro: 0.29, meiaAberto: 0.21, meioCentral: 0.35, atacante: 0.27 },
  },
  mistura: 0.8,               // s — ao trocar de fase, as referências com/sem se misturam nesse tempo
  antecipa: 0,                // s — a referência usa a bola onde ela estará (velocidade filtrada de quem a conduz)...
  antecipaDef: 0,             // s — ...a da linha de defesa (que tem de recuar a tempo)...
  antecipaMax: 6,             // m — ...no máximo isto à frente
  // Quem segue a referência (ia-tatica.js alvoCalmo). O alvo passa por um filtro de tau s (e a
  // velocidade dele por um de tauVel s). recuo: com o alvo andando para o meu gol, o ponto vai à
  // frente dele SÓ na profundidade, a velocidade × s s (no máximo max m; subindo, a fração sobeLinha /
  // recuoFrente[1] disso). quieto: parado a menos de [0] m do ponto até ele passar de [1] m. marcha:
  // anda (intensidade [2], ~1 m/s, abaixo da faixa de ~1,2–1,8 m/s em que o tronco treme) a menos de
  // [0] m até passar de [1] m, se o alvo anda a menos de [3] m/s. trote: mais longe, intensidade d / 14
  // no máximo [0] até [1] m e no mínimo [2] (~1,9 m/s, acima da faixa); corre além de corre m. giro:
  // rad/s do rumo pedido andando com a bola atrás do caminho (além de [2] rad), trotando e andando com
  // a bola à frente ([0], [1], [3]); virada além de [4] rad vai de uma vez. ajusta: com o alvo abaixo
  // de vParado m/s há [0] s, vai até ele com intensidade d / dist e fica a [1] m (retoma além de [2]).
  // tauPressa, tauVelPressa: filtros do ponto de quem pressiona e da velocidade dele (s). volta: com o
  // alvo a menos de [0] m do lado de trás do movimento (> 120°), freia e espera [1] s antes de voltar.
  // recomp: com o alvo recuando a mais de [0] m/s, vai à velocidade dele + [1] (no máximo [2] m/s).
  // passinho: quieto perto do alvo, anda até ele com intensidade [0] enquanto estiver a mais de [1] m.
  suave: { tau: 1.2, tauVel: 0.5, volta: [8, 1.0], passinho: [0.1, 0.6], recuo: { s: 3.6, max: 6 }, quieto: [1.5, 2.6], marcha: [3.5, 4.5, 0.18, 1.2],
    trote: [0.45, 12, 0.33], giro: [0.7, 1.4, 2.2, 6, 1.75], vParado: 0.25, ajusta: [0.5, 0.5, 1.0], dist: 6, corre: 12,
    tauPressa: 0.2, tauVelPressa: 0.3 },
  // a linha de defesa recua mais à frente da bola (Metrica: altura da linha por faixa)
  suaveLinha: { tau: 1.2, tauVel: 0.5, volta: [8, 1.0], passinho: [0.1, 0.6], recomp: [2.0, 0.5, 6.0], recuo: { s: 4.5, max: 7 }, quieto: [1.5, 2.6], marcha: [3.5, 4.5, 0.18, 1.2],
    trote: [0.45, 12, 0.33], giro: [0.7, 1.4, 2.2, 6, 1.75], vParado: 0.25, ajusta: [0.5, 0.5, 1.0], dist: 6, corre: 12 },
  // o apoio com a bola pela referência (sem a Parte 3): o mesmo, sem recuo
  suaveApoio: { tau: 1.2, tauVel: 0.5, volta: [8, 1.0], passinho: [0.1, 0.6], recuo: { s: 0, max: 0 }, quieto: [1.5, 2.6], marcha: [3.5, 4.5, 0.18, 1.2],
    trote: [0.45, 12, 0.33], giro: [0.7, 1.4, 2.2, 6, 1.75], vParado: 0.25, ajusta: [0.5, 0.5, 1.0], dist: 6, corre: 12 },
  sobeLinha: 0.5,             // fração do avanço (suave.recuo) da linha de defesa subindo com a bola
  recuoFrente: [0.5, 1],      // frações do recuo da linha da frente sem a bola, recuando e subindo (Forcher 2024: meio–ataque 11–15 m)
  avaliaTicks: 6,             // a IA tática reavalia a cada 6 ticks (10 Hz), escalonada por vagaIdx
  // quem trocou de vaga (Editar time) corre para a nova até chega m da referência dela (no máximo max s)
  reposiciona: { chega: 5, max: 8 },
  // arranque calmo (ia-tatica.js alvoCalmo): quem passou de rapido m/s e parou (< parado m/s) retoma um
  // ajuste de até dMax m trotando devagar (suave.trote[2]) por s s — anda-para-anda (teste-movimento)
  arranque: { rapido: 2.2, parado: 0.5, s: 2.0, dMax: 12 },
  // a espera da volta do ponto calmo (suave*.volta; D5, item 22): começada, vale até volta[0] + folga m e, com quieto,
  // também com o jogador quieto perto do alvo (folga 0 e quieto false = a de antes)
  volta: { folga: 3, quieto: true, bolaPerto: 3 },
  pertoBola: 12,              // m — D5: quem marca a menos disto da bola segue com a espera e a virada de antes
  arco: 2.5,                  // m/s — abaixo disto (e acima de 0,5) a virada grande do ponto calmo vai pelo giro, em arco (0 = de uma vez)
  linhaSobe: true,           // a linha que sobe (alvo à frente) vira na hora, sem a virada parada nem o arco (D6, item 23; false = com elas)
  // a cobertura do volante (D6, item 23): com a bola no meu campo e um defensor fora da linha (o 1º/2º homem ou a mais de `fora`
  // m dela), o meio-campista mais perto da vaga (a até `alcance` m; o de antes com `hist` m de vantagem) vai para ela, `frente` m
  // à frente da linha (null = desliga)
  volanteCobre: { fora: 4, alcance: 20, hist: 2, frente: 1 },
  // olhar da IA sem a bola na partida (ia-tatica.js olhaBolaPartida): velocidade filtrada em tauVel s
  // (o limite do desvio do tronco) e o desvio girando no máximo giro rad/s (o tremor é > 1,5 rad/s)
  // (D5: giro 1,2 → 1,4 — de costas para a bola andando devagar 14,9 → 13,9% em 40 sementes, o tremor igual)
  olhar: { tauVel: 0.5, giro: 1.4 },
  // ---- intensidade e recomposição (PR "IA intensa", dono 10/10: "a IA não corre para trás";
  // PESQUISA-ETAPA3.md, "Intensidade e recomposição")
  // o meio atrás da bola no meu campo (tatica.js): referência do meio ≤ bola − [0] m, mas não a menos de
  // [1] + [2] × (distância natural da vaga até a linha) m à frente da linha de defesa, nem a menos de [3] m
  // do meu gol (a entrada da área)
  meioAtras: [2, 2.5, 0.2, 18],
  // RECOMPOSIÇÃO EM DISPARADA (ia-tatica.js recompor): sem a bola, quem está mais de `liga` m à frente do
  // alvo (a referência; para quem não é da frente, também atrás da bola em `atras` m) volta correndo até
  // ficar a menos de `desliga` m dele — CORRER (sprint) com mais de `corre` m de atraso; a frente que
  // fica para o contra-ataque (vaga com x ≥ 0 sem a bola) volta sem o sprint. Enquanto está à frente da
  // bola, o caminho é pelo lado do gol: o z anda só `lateral` do caminho até a referência. No máximo
  // `max` s seguidos (depois, o ponto calmo de sempre, por `pausa` s).
  // (liga também, nos `janela` s depois da perda, com mais de `ligaBola` m à frente da bola, para quem tem a
  // referência atrás dela)
  // (no jogo organizado, fora da janela, só liga com mais de `ligaOrganizado` m: a bola longa por cima)
  // (`respiro` s depois de uma recomposição acabada, a volta pela linha da bola espera)
  // (sprint só com urgência: bola a menos de `urgente` m do meio para o lado do meu gol, ou vindo para ele a mais
  // de `vUrgente` m/s)
  // (D6, item 23: ligaOrganizado 15 → 8 e corre 11 → 6 — com a bola no meu terço só 3,2 de 10 ficavam atrás dela, Metrica
  // 4,3–5,4 nos 4 times; quem estava à frente era, quase sempre, quem já voltava sem chegar)
  // (voltando, o ponto vai `marca` para o lado do gol do adversário que a zona dele reivindicou: acha o homem)
  recomp: { liga: 8, ligaOrganizado: 8, ligaBola: 1, janela: 6, respiro: 1.5, desliga: 3, atras: 2, corre: 6, urgente: 10, vUrgente: 4, lateral: 0.5, max: 10, pausa: 2, marca: 0.6 },
};

// IA sem a bola (plano 2.4; pesquisa §4). Por nível de pressão: [Baixa, Média, Alta].
export const IA_DEFESA = {
  contencao: [5.5, 2.75, 1.5], // m do condutor — 1º homem fora do gatilho, entre ele e o meu gol
  aperto: [1.5, 1.5, 0.6],    // m da bola — 1º homem no gatilho (e o boteIA do sim.js tenta tirar); na Alta, colado...
  apertoArranca: [6, 6, 2.5], // m — ...e aperta CORRER com o ponto além disto (IA.pressaoArranca = 6)
  engaja: [42, 72, 105],      // m do meu gol: com a bola mais longe que isto o 1º homem não sai do bloco (FM: linha de engajamento); Média 66 (era 60): com a saída de bola guardando a bola, o marcador a ≤ 3 m caía abaixo de 40%; Média 72 (itens 26 e 27, IA × IA; contra a pessoa vale o IA_PESSOA.engaja): mais retomadas no campo de lá e mais posses por partida (com a saída mais direta, 44 → 48 no painel de 144)
  perigo: 30,                 // m do meu gol: bola mais perto que isto, o 1º homem aperta (todos os níveis)
  apertaSempre: [false, false, true], // pressão Alta: o 1º homem aperta sempre que engajado...
  doisApertam: [false, false, true],  // ...e o 2º aperta junto (nas outras, o 2º só aperta com gatilho na Alta)...
  segundoNoGatilho: [false, true, true], // ...e na Média também com gatilho (correções da contraprova: pressão coordenada)
  cobertura: 8.5,             // m — 2º homem (Média e Alta) atrás do 1º, do lado do gol (real: 2º marcador a 9,6 m)...
  coberturaLado: 3,           // m — ...e por dentro (na diagonal)
  desvio: [3, 1.4],           // m — quem segue a referência contorna o condutor adversário a menos de [0] m que está no caminho (a [1] m dele)
  coberturaFundo: 1.5,        // m — quem cobre sendo da linha de defesa fica no máximo isto atrás da própria referência (cobre de lado)
  apertoLado: 2,              // m — na Alta com gatilho o 2º aperta junto, fechando o lado de dentro
  antecipaContem: 0,          // s — a contenção e a contrapressão miram este tanto à frente pela velocidade do condutor (o aperto, IA.antecipaPressao)
  giroPressa: [3, 1.75],      // rad/s do rumo de quem pressiona (bola livre, aperto, contenção); virada além de [1] rad vai de uma vez
  // (partida, pedido do dono de 12/10: "a defesa mal intercepta passe") no passe do adversário no ar vai à bola quem alcança
  // a trajetória dela antes do recebedor: `le` s para ler o passe e `antes` s de folga (ia-tatica.js cortaPasse; o corpo
  // acelera a `acel` m/s² até a arrancada; a bola rasteira ou até `alturaMax` m, nos próximos `horizonte` ticks; decidido,
  // segue até `segue` ticks depois do ponto)
  livre: { histerese: 0.25, margem: 0.2, disputa: null, le: 0.2, antes: 0.1, acel: 7, alturaMax: 1.0, horizonte: 120, segue: 12 }, // s — bola livre: vantagem de quem já ia; no passe deles, chegar isto antes do recebedor; disputa: só arranca (CORRER) com um adversário chegando até isto depois dele — null: arranca em toda bola solta (com 0,6 s o trote na bola solta custava ~0,5 chute por partida e o pedido do dono é jogo MAIS intenso; medido com 32 partidas)
  contemLead: 0.9,            // s — quem contém mira à frente pela velocidade do ponto (tira o atraso do filtro, 0,2 s, e do modo pressa, ~0,7 s: sem isso ele corria ao lado do condutor, a 0,6 m)
  // contrapressão: janela (s), quantos, a ≤ raio m da bola, e só com a perda fora do meu terço (u >
  // campo; ou perto da lateral) e sem estar em inferioridade a ≤ raio m (no máximo `inferioridade` a
  // menos que eles)
  // (a janela hoje: 0 / 3 / 5 s — pressão Baixa / Média / Alta; é a do Normal da dificuldade, CONTRATOS "Tempo de jogo e
  // dificuldade". O PR "IA intensa" de 10/10 tinha posto a Média em 4 s e a Alta em 7 s — FIFA 23 "pressão após perda" —,
  // e isso não vale mais. Com 5 s na Média, como a regra dos 5 s de Bauer & Anzer 2021, o PPDA da Média caía para ~7, o
  // dos times mais intensos da Europa, abaixo da faixa 8–16 da pressão Equilibrada)
  contrapressao: { s: [0, 3, 5], max: [0, 2, 3], raio: 10, campo: -17.5, inferioridade: 1, dist: 1.6 }, // ...e vão a dist m da bola (1,6: a 0,8 m o desarme vinha em < 1 s e a retomada em ≤ 5 s ia a ~45%; Metrica 36,5%)
  zona: { raio: 7, peso: 0.6, frente: 1 }, // adversário a ≤ 7 m da referência, no máximo 1 m à frente dela, puxa 60% para o lado do gol dele
  marcaDist: 1.5,             // m do lado do gol do atacante marcado (individual e puxada da zona)
  // pressão Alta: a zona fecha a linha de passe do condutor para o adversário reivindicado (a até
  // alcance m do condutor), num ponto a `ponto` do caminho; e reivindica também quem está até
  // `frente` m à frente da referência (sobe para pressionar a construção)
  // (pedido do dono de 12/10, "a defesa mal intercepta passe"; FBref/Opta, PL 2023/24: 8,5 interceptações por time por
  // jogo, ~1,8 por 100 passes do adversário; passe certo ~83%, 780 de 941 por jogo) quem marca um adversário — individual
  // ou na zona — fica puxado sombra[pressão] para a linha de passe do condutor para ele, a sombraDist m do homem (o lado da
  // bola, "deny"; com o condutor a mais de sombraMin m dele); no passe, quem alcança a trajetória antes do recebedor corta
  // (livre.le, livre.antes)
  linhaDePasse: { pressao: [false, false, true], alcance: 25, ponto: 0.65, frente: 6, sombra: [0.35, 0.55, 0.7], sombraDist: 1.2, sombraMin: 4 },
  individualArea: 20,         // m do meu gol: dentro disso, marcação individual dos atacantes na área
  frentePaga: 7,              // m a mais na distância ao condutor para ser o 1º homem vindo da frente da bola
  defesaPaga: 8,              // m a mais para quem é da linha de defesa, com a bola à frente da referência dele (D6: 4 → 8)
  defesaPaga2: 6,             // m a mais, o mesmo, para ser o 2º homem (a cobertura; D6, item 23; 0 = como antes)
  // (D6: com a bola no meu campo o 1º homem era um defensor em 46% do tempo e a cobertura em 77% — a linha de 4 abria; o meio
  // aperta e cobre, a linha segura: 1º 46 → 27%, 2º 77 → 67%)
  gatilhos: { janela: 1.5, passeTras: 3, toquePesado: 1.5, costas: 1.92, lateral: 27, alcance: 8, recepcao: true }, // s, m, m, rad (110°), |z|, m do 1º homem ao condutor; recepcao = a recepção de passe é gatilho
  transOf: 3,                 // s de transição ofensiva depois da retomada
  // gatilho de ESTADO "condutor lento" (pedido do dono, 11/10: "se eu deixo o meu jogador parado, ninguém pega a bola"):
  // o condutor adversário de linha com a velocidade filtrada abaixo de v m/s por s[pressão] s (+ longe s fora da linha
  // de engajamento) → o 1º homem sai do bloco e aperta a `aperto` m da bola (ao alcance do bote: com 1,5 m ele parava
  // fora dele) e o 2º cobre, em todos os níveis de pressão. Os gatilhos de BORDA (recepção, costas...) não pegam quem
  // fica parado: a contenção durava para sempre (Sportsessionplanner, 1 × 1: fechar, conter e dar o bote quando o
  // atacante dá a chance)
  lento: { v: 2.0, s: [0.8, 0.5, 0.3], longe: 0.5, aperto: 0.2 },
  // CONDUTOR RÁPIDO (entrega "IA intensa", 12/10; pedido do dono, 11/10: "ninguém do outro time corre, ninguém marca, mas
  // tem que marcar com responsabilidade"; contraprova de 11/10: contra quem arranca com a bola, o 1º homem ficava parado ou
  // subindo no corredor — 3,0 m/s para o próprio gol com o condutor a 3 m —, quem foi batido seguia como 1º homem e o bloco
  // trotava). Com o condutor adversário de linha a mais de `v` m/s (filtrada) vindo para o meu gol (≥ metade da velocidade
  // nessa direção; desliga abaixo de v − hist):
  //  - o 1º homem e o 2º acompanham pela VELOCIDADE (a do condutor + ganho × (ponto − corpo): a conta do CONTER do humano,
  //    defesa.js entradaVelocidade, com o CORRER pela velocidade pedida): o 1º na linha condutor → gol a dist[0] + dist[1]·v m
  //    (entre dist[2] e dist[3]); apertando (gatilho, perigo), a `aperto` m; o 2º na cobertura a cobre[0] + cobre[1]·v m (no
  //    máximo IA_DEFESA.cobertura);
  //  - do lado do gol e a menos de recua[0] m dele, nunca sobe: a velocidade para o meu gol é pelo menos a dele − recua[1]
  //    longe do gol, − recua[2] perto (engaja): recuando quase junto ele atrasa a arrancada (5,8 m/s para o gol com o
  //    condutor a 3 m), mas sem frear perto do gol o condutor entrava na área em 40% das arrancadas contra o bloco armado;
  //  - quem ficou mais de `batido` m atrás do condutor paga `batidoPaga` m para ser o 1º homem (com alguém do lado do gol a
  //    até batidoFrente m dele): o 1º homem passa adiante (Andrienko 2017: o defensor batido pressiona pouco);
  //  - o bloco do lado do gol a até `raio` m do condutor e a até `corredor` m de lado da linha dele acompanha no ritmo de
  //    fBloco × a velocidade dele (sem o teto do trote; CORRER com mais de `correLonge` m de atraso), e a recomposição liga
  //    com `liga` m de atraso (no jogo organizado eram TATICA.recomp.ligaOrganizado);
  //  - ninguém além do 1º e do 2º vai na bola (a forma: Forcher 2024, a compactação dos 5 mais perto da bola); quem está
  //    no caminho dele (a até `caminho` m da linha condutor → gol, do lado do gol, a menos de recua[0] m) recua junto para a
  //    cobertura, pela velocidade — parado no lugar da forma era ultrapassado a ~0 m/s;
  //  - conter não é para sempre: com o condutor a menos de engaja[1] m do meu gol a distância do 1º homem encolhe até
  //    `aperto` (engaja[0] m), ao alcance do bote — longe do gol ele atrasa a arrancada, perto ele tira a bola (1 × 1:
  //    fechar, conter e dar o bote antes da área). Com o contém sem fim, o condutor TROTANDO entrava na área em 53% das
  //    arrancadas do próprio campo (base 4%)
  //  - v = 6,8 m/s: a arrancada de verdade (o humano em disparada com a bola vai a 7,6 m/s; o trote, ~5,6 m/s, fica com a
  //    defesa de sempre, que já o parava: 4% chegavam à área). Com 6,3 m/s (a definição da contraprova de 11/10) o condutor
  //    da IA ainda acelerando já ligava o bloco inteiro e o contra-ataque morria: painel de 48 partidas (sementes
  //    1001–1048), gols 0,90 → 1,50 por partida com 6,8 (sem a defesa da arrancada: 1,60). Rodada "volume de ataque"
  //    (13/10): 7,0 — com 7,2 o roteiro do humano em disparada passava a fazer 1,9 gol por partida (teste-defesa-corrida,
  //    meta ≤ 1,5); com 7,0, 1,33.
  corrida: { v: 7.0, hist: 0.8, dist: [1.5, 0.35, 2, 5], aperto: 1.0, engaja: [30, 45], cobre: [4, 0.6], ganho: 3, recua: [10, 0.5, 1.5],
    batido: 1, batidoPaga: 12, batidoFrente: 15, raio: 25, corredor: 14, fBloco: 0.85, correLonge: 8, liga: 8, caminho: 2.5 },
  // filtro do ponto de quem pressiona (ia-tatica.js alvoPressa): trocando de papel (contém ↔ aperta, 1º ↔ 2º homem) o
  // filtro só recomeça com o ponto novo a mais de `saltoPressa` m (antes recomeçava a cada troca e o avanço de 0,9 s sumia
  // por 0,3–0,5 s: contraprova de 11/10)
  saltoPressa: 3,
  // O CARRINHO DA IA (item 75 da FILA; PESQUISA-ETAPA4.md §21; contrato "Carrinho (item 34)", parte "O carrinho da IA";
  // defesa.js carrinhoIA). O mesmo plano, a mesma perna e a mesma Regra 12 do carrinho da pessoa; aqui só QUANDO a IA desliza:
  // quando o bote em pé (ACOES.boteIA.alcance) não chega, nos três lances da pesquisa ("last resort": o atacante que escapa, a
  // bola entre dois, o bloqueio do chute — coaching da US Soccer/soccer.com/soccerscience; Wyscout 2017/18: 46% no próprio
  // terço, 38% no meio). Comum: a bola a `d` m (entre a perna de pé e o alcance do deslize), o defensor a ≥ `vMin` m/s, a ponta
  // da perna do plano de teste a ≤ `mira` m da bola prevista em ≤ `tMax` s (carrinho.js montarCarrinho: dMira, tMira), o
  // sorteio por passo `chance` do lance; depois do carrinho, o descanso do bote (ACOES.boteIA.descanso). Por lance:
  //  - arrancada (o último homem): o condutor adversário a ≥ `vCond` m/s indo para o meu gol (cos ≥ `rumoGol`) a ≤ `distGol`
  //    m dele, com o toque longo (a bola ≥ `solta` m à frente do pé: colada, nem o carrinho), o defensor ao lado ou atrás
  //    (≤ `frente` m à frente do condutor e fora do caminho dele, a ≥ `noCaminho` m de lado: no caminho é conter) correndo
  //    junto (cos ≥ `junto`), e nenhum companheiro de linha entre o condutor e o gol (no corredor de ±(`cobLado` + 0,35·dist) m);
  //  - livre (a bola entre dois): sem dono, no chão, fora de um passe do meu time; o adversário mais perto (de linha) chega
  //    antes ou junto (a `vEta` m/s: ≤ a minha + `folgaEta` s) a ≤ `dAdv` m dela; a perna chega junto dele (tMira ≤ o dele +
  //    `folgaPerna` s: a dividida de verdade, em que a perna às vezes pega o homem — a falta);
  //  - bloqueio (o chute de perto): o condutor adversário carregando ou com o CHUTE pedido a ≤ `distChute` m do meu gol, o
  //    defensor entre a bola e o gol (≥ `bloqFrente` m à frente da bola nessa linha, a ≤ `bloqLado` m dela).
  // `trasFator`: por trás do condutor (Fuller 2004: 42,5% de falta) a chance × isto (menos no bloqueio, sempre de frente);
  // `naArea`: com o adversário na minha área (o pênalti; "avoid sliding in the penalty box unless absolutely necessary") ×
  // isto, nos três lances. A chance de cada lance pela falta que ele dá (a sonda de 72 partidas da 1ª versão: a bola livre
  // em 9,5% dos carrinhos, a arrancada em 38%, o bloqueio em 50% — a perna que vai à bola do chute pega o pé de quem chuta;
  // 11 dos 16 pênaltis vinham do carrinho, 6 do bloqueio; com `naArea` 0,25 os pênaltis ainda iam de 0,06 a 0,11 por
  // partida nos dois painéis — o real na fração do jogo é ~0,03 — e o 0,1 é o mesmo cuidado da falta no alto, `FALTAS.alto`).
  // Escolhas recomendadas (FILA
  // "Depende do dono" 48): IA × IA nos dois times e a IA contra a pessoa; nunca os companheiros da pessoa (o carrinho é o
  // botão dela) nem no Modo Livre; o mesmo em toda dificuldade. Calibração: a taxa do painel de 144 (Wyscout 5,5 e PL 2–4
  // por time em ~57 min de bola rolando, na fração do jogo) e a falta em ~15–20% (Wyscout 15,8%).
  carrinhoIA: {
    d: [1.0, 4.0], vMin: 3.0, mira: 0.45, tMax: 0.75,
    chance: { arrancada: 0.035, livre: 0.017, bloqueio: 0.04 },
    vCond: 5.0, rumoGol: 0.5, distGol: 40, solta: 0.55, frente: 1.6, noCaminho: 0.8, junto: 0.6, cobLado: 3,
    vEta: 6.0, folgaEta: 0.15, folgaPerna: 0.25, dAdv: 4.0,
    distChute: 22, bloqFrente: 0.6, bloqLado: 1.6,
    trasFator: 0.3, naArea: 0.1,
  },
};

// ----------------------------------------------------------------------------- Parte 3: com bola
// IA com a bola (plano 2.5 e 2.6; pesquisa §5, §9 e §12 — ameaça esperada, xT). ia-ataque.js.
export const IA_ATAQUE = {
  // Apoio curto (Steiner 2018; Buckland 2004): os n mais perto do condutor procuram um ponto em
  // `direcoes` direções × `aneis` m em volta dele, a ≤ raioRef m da própria referência; distância ideal
  // `dist` m; linha livre no cone de Steiner (rad); histerese e compromisso (s) do ponto escolhido.
  apoio: { n: 2, dist: [8, 16], aneis: [12, 16], direcoes: 8, raioRef: 3, cone: 0.209, histerese: 1.3, compromisso: 0.75, antecipa: 0.8, pressa: 1000, colado: 6 },
  // Corridas nas costas (Ju 2023; SkillCorner; Metrica): começam até `folga` m atrás da linha, com
  // campoMin m às costas da defesa, o condutor de frente (< angFrente rad), andando (≥ vCondutor m/s) e sem adversário a
  // < marcadorLivre m, e a linha do passe até o destino com risco ≤ linhaMax; destino = linha + `alem`
  // m; recarga (s) por corredor; no máximo max[mentalidade ≥ +1] ao mesmo tempo; acabam se o condutor
  // não armar a enfiada/o lançamento em `espera` s (o corredor ficava impedido à toa) ou se, passada a linha, o
  // passe não sai em `alemMax` s.
  corridas: { folga: 15, alem: [8, 12], recarga: 8, campoMin: 15, angFrente: 1.05, marcadorLivre: 1.5, vCondutor: 1.5, max: [2, 3], espera: 2.0, linhaMax: 1, alemMax: 1.5 }, // alemMax 1,5 s (era 0,5: a corrida acabava antes do passe e o ataque perdia ~0,5 chute por partida)
  // Condutor: reavalia a cada avaliaTicks (10 Hz), histerese 1,25× e compromisso 0,5 s; chute até
  // chuteMax m (chuteMaxOfensivo com mentalidade ≥ +1); lançamento ≥ lancamentoMin m; transição
  // ofensiva: +transOfBonus nas opções à frente.
  condutor: { avaliaTicks: 6, histerese: 1.25, compromisso: 0.5, chuteMax: 28, chuteMaxOfensivo: 30, lancamentoMin: 30, transOfBonus: 0.2,
    // virada compatível com o embalo logo depois de ganhar a bola (ia-ataque.js viradaComEmbalo)
    virada: { janela: 1.0, vMin: 3.0, curva: 1.0, vFim: 2.0 } },
  // Contra-ataque (ia-ataque.js contraAtaque; correções da contraprova, PR "IA intensa"): retomada em jogo corrido
  // com a bola a mais de `campo` m do meio para o lado de cá (u, referencial de quem retoma) e no máximo `atras`
  // jogadores de linha deles entre a bola e o gol deles → por `s` s o time joga o contra-ataque: transição
  // ofensiva com bônus `bonus` nas opções à frente e sem a posse da retomada (utilidade.posseRetomada).
  // Tenga 2010; Armatas 2022; PESQUISA-ETAPA3.md §16.5.
  // (entrega "cabeceio + IA intensa", 12/10: com a defesa cortando o passe — ~12 interceptações por time por partida — a
  // retomada no meio vira contra-ataque de verdade: bonus 0,5 → 1,0 e s 6 → 8; gols de contra-ataque 16% → 18–26% dos
  // gols no painel de 48)
  contra: { atras: 6, campo: -30, s: 8, bonus: 1.0 },
  // Tabela da IA (ia-ataque.js tabelaIA; rodada "volume de ataque", 13/10 — FIFA Training Centre, third player
  // combinations): o passe de dMin–dMax m (no máximo `tras` m para trás), do campo a partir de uMin m, com `livre` m livres
  // à frente do passador, sai com o modificador (acoes.js tabela: ele arranca para o espaço); no máximo `max` por time
  // DESLIGADA (null) em 14/10: em 16 partidas a IA começava ~17 tabelas por partida e só ~3,6 viravam devolução para quem
  // correu (1,3 chegavam); o passador que sai correndo deixava a vaga, e sem ela o volume SOBE (48 partidas: chutes 7,2 →
  // 8,1, gols 1,73 → 1,83). Com ela, o corredor que recebe a devolução embalado levava o chamado da PRESSÃO do humano a
  // atropelá-lo (teste-pressao-humano M3/M4) e mexia nos lances do TROCAR (teste-botoes B14b). O código fica (ia-ataque.js
  // tabelaIA) para uma tabela que só sai com a devolução provável
  tabela: null,
  // Finalização de primeira (ia-ataque.js primeiraIA): recebendo passe rasteiro na área num ponto com chance de gol
  // ≥ xg, aperta CHUTE com a força `forca` para o pedido nascer `folga` s antes da bola (bola até alturaMax m).
  primeira: { xg: 0.12, forca: 0.6, folga: 0.25, alturaMax: 0.6 },
  // Utilidade do condutor (ia-ataque.js decidir): U = P·(V + posse) − (1 − P)·(C + posse), V = xT do
  // destino, C = xT do adversário onde a bola seria perdida ÷ risco aceito, posse = valor de ter a bola
  // (+ posseMeuCampo com o condutor no próprio campo: cheio até −10 m, zero a partir de +10 m; +
  // posseRetomada[0] nos posseRetomada[1] s depois de o time recuperar a bola).
  //  - passe: velocidade média vPasse (m/s); até passeMax m; longo perde precisão (erroDist por 20 m
  //    além de 20 m); recebedor com adversário a < pressaoRecebe m: −passePress na chance e
  //    −pressaoValor no valor; para impedido vale impedido×;
  //  - enfiada: no ponto da corrida a enfiadaLeads m do corredor (a força sai do ponto): rasteira a
  //    vEnfiada m/s (cortável no caminho) ou alta por cima da linha a vEnfiadaAlta m/s (× enfiadaAltaP);
  //  - lançamento: chance lancamentoP (bola alta disputada);
  //  - cruzamento: chance cruzamentoP[n] com n de linha na área (ou a ≤ cruzamentoRaio m dela, entrando) (15/10: com um só
  //    na área 0,06 → 0,2 — o time quase não cruzava: ~1,3% dos passes, a PL cruza ~3,7%, 34,7 por jogo, 24% certos, The
  //    Analyst; com o cabeceio na bola rolando o cruzamento para um rende gol de cabeça)
  //    e valor cruzamentoV;
  //  - chute: xG = xgA·θ^xgB (θ = ângulo da boca do gol, teto xgMax) × (1 − bloqueio·risco da linha)
  //    × chute (× chuteLonge de fora da área) − chutePosse·posse; mira a miraPoste m do poste longe do
  //    goleiro; força chuteForca (perto → longe); chute 2,5 → 3,0 na entrega "cabeceio + IA intensa" (12/10: com a
  //    defesa que corta o passe e acompanha a arrancada o time finaliza o que tem) e chuteLonge 0,3 → 0,25 (o chute de
  //    fora fica com o peso de antes, 0,75: gols de fora 21–24% → 15%); cruzamentoV 0,25 → 0,35 (o cabeceio na bola
  //    rolando rende gol: o cruzamento vale mais);
  //  - conduzir: 7 direções a passoAngConduz rad, conduzDist m à frente, × conduz (o tempo que leva);
  //    chance de manter pelos adversários a < manterRaio m do caminho (manterPeso; de lado/atrás
  //    manterLado), × manterArea[0] dentro da área e [1] a < manterPerto m do gol (rodada "volume de ataque", 13/10:
  //    no último terço, a partir de manterTerco.u m, peso e lado de manterTerco — o condutor encara o marcador e entra na
  //    área; valendo no campo todo, com 0,85/0,7 os chutes caíam de 7,6 para 4,9 por partida e com 0,55/0,25 subiam para
  //    8,4, mas no meio-campo o condutor ia para cima da PRESSÃO do humano. Só no último terço: no painel de 144 do CI
  //    sem ele os chutes caem de 7,3 para 6,9 por partida (14/10; em 48 partidas pareciam iguais, 7,4 × 7,5), mas com ele
  //    o chamado da PRESSÃO corria menos — teste-pressao-humano M5 72% em 14/10; com a chegada pelo perfil de aceleração
  //    e o desvio dos corpos, 82,1% ± 0,8 em 23/10, meta 80%); quem segura a bola
  //    perde valor (conduzSolta: de [0] s a [1] s, até [2]×); analógico magConduz; CORRER com
  //    correrLivre m livres à frente (transição ou antes de correrAte m), condução curta com < curtaPerto m;
  //  - proteger: adversário a < protegeDist m, chance protegeP, no máximo protegeMax s por posse.
  // Itens 26 e 27 (categoria E, o volume de ataque; PESQUISA-ETAPA4.md §20): passeTerco = a chance do passe que sai do
  // último terço (u ≥ TATICA.terco) × isto — a conta da linha (riscoCaminho) dava ~95% aos passes de lá e chegavam ~75%
  // (cópia instrumentada, 16 partidas, já com o confereLinha); o condutor passa a conduzir ou chutar quando o passe era a
  // perda. CORRER com correrLivre m livres à frente em qualquer lugar até correrAte (era 10 m e só antes de 25 m, fora da
  // transição: no campo de ataque o condutor nunca arrancava com espaço — o tempo até a zona de chute é o que limita o
  // volume: as posses que chegam a ela por partida ficavam ~7 com qualquer peso do chute; Metrica: 8,7% da condução acima de
  // 19,8 km/h). Contra a pessoa, os do IA_PESSOA (correrLivre 14, correrAte 35) por cima, como antes. posseMeuCampo
  // 0,025 → 0,015: a saída de bola mais direta — com o tempo de 2 × 4 min, o volume vem de MAIS POSSES por partida (44 → 48),
  // não do peso do chute (a posse que chega à zona já termina em chute em ~88%; real 36%)
  utilidade: {
    posse: 0, posseMeuCampo: 0.015, posseRetomada: [0.02, 2], vPasse: 12, vEnfiada: 15, vChute: 25, passeMax: 40, erroDist: 0.25, pressaoRecebe: 3.5, pressaoValor: 0.5,
    passePress: 0.2, impedido: 0.3, enfiadaLeads: [6, 10, 14], vEnfiadaAlta: 13, enfiadaAltaP: 0.7, lancamentoP: 0.5, cruzamentoV: 0.35,
    cruzamentoP: [0.02, 0.2, 0.4, 0.45], cruzamentoRaio: 1,
    xgA: 0.4, xgB: 1.6, xgMax: 0.7, chute: 3.0, chuteLonge: 0.25, bloqueio: 0.4, chutePosse: 0.5, miraPoste: 2.6, chuteForca: [0.5, 0.75],
    passoAngConduz: 0.5, conduzDist: 5, conduz: 0.85, conduzSolta: [1.5, 4, 0.35], vConduz: 5.5, magConduz: 0.9,
    manterRaio: 3, manterPeso: 0.7, manterLado: 0.4, manterTerco: { u: 17.5, peso: 0.55, lado: 0.25 }, manterArea: [0.95, 0.7], manterPerto: 9,
    protegeDist: 1.5, protegeP: 0.7, protegeMax: 1.0, correrLivre: 6, correrAte: 52, curtaPerto: 2.5,
    passeTerco: 0.8,
  },
  // (15/10, passe certo e volume de ataque com a defesa que corta o passe: ×1,2 — o time que só tocava para o lado acertava
  // 86,7% e só ~9% dos passes terminavam no último terço; PL 2019/20: 28,7%, o mínimo da série Opta desde 2006/07)
  riscoMentalidade: [0.96, 1.08, 1.2, 1.32, 1.5], // risco de passe aceito, por mentalidade (−2..+2)
  // O passador da IA confere a linha no toque (acoes.js linhaFechadaNoToque; itens 26 e 27): no último terço (a bola a ≥ u m
  // do meio, no campo de ataque), o passe e a enfiada não saem com um adversário de linha a menos de lat m da linha entre s[0]
  // e s[1] m de quem passa — o condutor segue com a bola e decide de novo. null = desligado
  confereLinha: { u: 17.5, s: [0.2, 3], lat: 0.75 },
  // faixa do cruzamento (|z| > zLateral, u > xTerco); o ataque à área começa com a bola em u > xAtiva e
  // |z| > zAtiva (quem vai precisa de tempo para chegar)
  cruzamento: { zLateral: 20.16, xTerco: 30, zAtiva: 15, xAtiva: 17.5 },
  areaCorre: 6,               // m — quem vai à área e está mais longe que isto do ponto vai correndo (pressa)
  // m — com o alvo mais que sobeCorrendo à frente, sobe em corrida firme (IA.modos.sobe) até ficar a menos de sobeSai
  // (histerese; era 1000 = desligado desde a Etapa 3: com a pressa ligando e desligando o tronco tremia e o jogador
  // andava-corria em ciclos). Dono, 17/10: "A IA NÃO CORRE ... NEM PRA ATACAR" (medir-corrida.mjs)
  sobeCorrendo: 6,
  sobeSai: 1.5,
  sobeProgride: 2,            // m/s — só sobe com a bola ou o condutor indo para o gol a isto ou mais
  sobeLonge: 12,              // m — e só quem está a mais que isto do condutor (os de perto não amontoam nele)
  antecipa: 0.9,              // s — as referências usam a bola daqui a isto (o time anda com o passe)...
  antecipaFiltro: 0.5,        // s — ...filtrada (constante de tempo; sem saltos a cada toque)
  pressaMin: 0.6,             // s — quem entra na pressa fica nela por isto (sem trocar de modo a cada tick)
  impedimentoFolga: 1,        // m — fora da corrida, a referência não passa da linha adversária − isto
  naLinha: 5,                 // m — com a bola fora do nosso terço, os centroavantes ficam até isto atrás da linha
  // sobreposição: condutor de lado (|z| > w) no campo adversário → o lateral do lado passa por fora,
  // frente m à frente dele, a linha m da lateral
  sobreposicao: { w: 15, frente: 8, linha: 3 },
  firmeRef: true,             // D5: a pressa da retomada de quem segue a referência vai pelo modo firme (IA.modos.firme)
  oscila: { amp: 0, periodo: 6 }, // m, s — vem e vai do apoio (0 = desliga: com o ponto calmo da Parte 2 ele só fazia o apoio ir e voltar)
  rebote: { raio: 25, frente: 7 }, // chute meu no ar: quem está a < raio m do gol corre para frente m da linha do gol
  empurraRaio: 4,             // m — se quem faz a linha é o marcador (até isto), o atacante a empurra...
  empurraFolga: 0.2,          // m — ...ficando só isto atrás dela
  // desmarque: adversário a ≤ raio m e a menos de cone rad do caminho (alvo a ≥ longe m) → o alvo do
  // momento passa a lado m do lado dele (o lado fica por tempo s)
  contorna: { raio: 2.5, cone: 0.7, longe: 3, lado: 2.2, tempo: 1.0 },
  corredores: [9.16, 20.16],  // |z| — centro, meio-espaço e corredor lateral
  // Ameaça esperada (xT; Karun Singh 2018, grade aberta 12×8, Premier League 2017/18): chance de a
  // posse virar gol a partir da zona. Linha = faixa da largura (8 × 8,5 m, de w = −34 a +34; a grade
  // é simétrica), coluna = faixa do comprimento (12 × 8,75 m, do meu gol ao gol adversário), no
  // referencial do time com a bola: col = floor((u + 52,5) / 8,75), lin = floor((w + 34) / 8,5).
  xT: [
    [0.0064, 0.0078, 0.0084, 0.0098, 0.0113, 0.0125, 0.0147, 0.0175, 0.0212, 0.0276, 0.0349, 0.0379],
    [0.0075, 0.0088, 0.0094, 0.0106, 0.0121, 0.0138, 0.0161, 0.0187, 0.0240, 0.0295, 0.0407, 0.0465],
    [0.0089, 0.0098, 0.0100, 0.0111, 0.0127, 0.0143, 0.0169, 0.0194, 0.0241, 0.0286, 0.0549, 0.0644],
    [0.0094, 0.0108, 0.0102, 0.0113, 0.0126, 0.0148, 0.0169, 0.0200, 0.0239, 0.0351, 0.1081, 0.2575],
    [0.0094, 0.0108, 0.0102, 0.0113, 0.0126, 0.0148, 0.0169, 0.0200, 0.0239, 0.0351, 0.1081, 0.2575],
    [0.0089, 0.0098, 0.0100, 0.0111, 0.0127, 0.0143, 0.0169, 0.0194, 0.0241, 0.0286, 0.0549, 0.0644],
    [0.0075, 0.0088, 0.0094, 0.0106, 0.0121, 0.0138, 0.0161, 0.0187, 0.0240, 0.0295, 0.0407, 0.0465],
    [0.0064, 0.0078, 0.0084, 0.0098, 0.0113, 0.0125, 0.0147, 0.0175, 0.0212, 0.0276, 0.0349, 0.0379],
  ],
};

// ------------------------------------------------------- categoria D: a IA contra a pessoa (D2: ataque)
// Só o que muda no time da IA quando o outro lado é uma pessoa jogando de verdade (tatica.js contraPessoa: a demo, o painel,
// o Simular o resto e o online com dois humanos ficam IGUAIS — hash-partida: demo IGUAL). Dono, 24/10: "a IA correr, tanto
// pra marcar, tanto pra atacar, pq ela não corre". Em VOLUME a IA já corre mais que um time real (188 contra 140 m/min;
// alta intensidade 85 contra 12,6 m/min — Metrica, a mesma conta; Jerome 2024: 128–208 m/min por fase com a bola rolando):
// o plano é REDISTRIBUIR — a corrida para quem tem a bola, para perto dela e para a área; quem está longe da jogada (fora
// da tela do celular) corre menos —, nunca somar (tetos: tools/teste-ia-corre.mjs seção V). Cada objeto daqui é juntado
// por cima do da partida na carga do módulo que o lê (UTIL_P e CORR_P no ia-ataque.js, SUAVE_APOIO_P no ia-tatica.js); a
// escolha é por time, a cada tick. Calibrado com o teste-ia-corre (8 sementes × 3 roteiros; a triagem com --set, PR D2).
// PESQUISA-CATEGORIA-D.md; contrato "A IA contra a pessoa" no CONTRATOS.md.
export const IA_PESSOA = {
  // Condutor (ia-ataque.js decidir e condutorTatico; D2): a condução vale onde ele CHEGA — com ≥ conduzLivre m livres à
  // frente na direção, o ponto avaliado vai a clamp(livre − 2, conduzDist, conduzLonge) m (era sempre 5 m: o passe para quem
  // está mais à frente tinha mais xT e ganhava 79% do tempo com a bola no pé — posse mediana 0,48 s, 7,6 km/h, Metrica 10,0)
  // e pesa `conduz` (0,85 → 1,0: com 0,9 a posse mediana ficava em 0,50 s; a resposta é em degrau entre 0,95 e 1,0); a
  // condução vale menos depois de conduzSolta[0] s (até [2]× em [1] s); conduz a magConduz (~3,3 m/s, trotando com a bola:
  // com 0,9 — ~5 m/s — o condutor ia a 16,5 km/h de mediana, o dobro do real) e com CORRER só com ≥ correrLivre m livres
  // (transição ou antes de correrAte m; com 7 m ele passava 33% do tempo acima de 19,8 km/h, real 8,7%). Squad Battles do
  // FC 26 (EA, Title Update 1.4): a CPU estava "overly passive", com "long periods of low-pressure possession", e ficou
  // "more proactive and attacking"
  // Já conduzindo a mais de viraV m/s, a direção nova fica a até viraMax rad do movimento (um passo de direção do decidir,
  // 0,5 rad, + folga): virando 50–60° de uma vez a 3–4 m/s — o anguloEmbalado deixa até ~110° —, a bola tocada na linha velha
  // ficava atrás do corpo; e sem a condução curta (curtaPerto 0: com o adversário a < 2,5 m à frente o MOD fazia a proteção
  // girar o corpo em volta da bola ainda a ~3 m/s) — teste-nao-passa: os casos dos condutores da IA 11 → 2 em 28 partidas.
  // A chance de manter a bola (ia-ataque.js manter) olha cada adversário onde ele estará em manterAntecipa s (revisão do
  // D2: com a condução valendo mais e o manter só no agora, o condutor conduzia para dentro de quem fechava correndo — as
  // roubadas no pé da IA 2,42 → 3,02 por min; com 0,12 s, 2,33; com 0,4, 1,50, mas o condutor passava antes: posse 0,72 s).
  // 0,12 e não 0,1: no 'dribla' do teste-faltas-sentido (36 partidas) os pênaltis da IA no condutor da pessoa iam a 0,64 por
  // partida com 0,1 (meta ≤ 0,6; main 0,39; 0,12 → 0,50, 0,15 → 0,39, 0,25 → 0,53; sem a antecipação 0,22); com 0,15 e 0,2
  // o teste-nao-passa reprovava por 2 casos do time da PESSOA (o sorteio das sementes fixas: nenhum do condutor da IA)
  // O risco do PASSE e da ENFIADA (ia-ataque.js riscoCaminho) vale também com cada adversário onde ele estará em
  // passeAntecipa s (o maior dos dois; D3): o passe da IA sai depois da carga do botão (acaoIA: 0,3–0,7 s da força), e a
  // roubada da IA desfeita pelo mesmo condutor (teste-defesa-corrida) era quase toda o passe que o ladrão decidia no tick da
  // roubada e soltava ~0,5 s depois — no fim do semDominio da pessoa — na corrida de volta dela (a pessoa a ~0,8 m à frente
  // da bola, a 0,3 m da linha): 6,6% desses passes na main, 14% com a marcação do D3; com 0,5 s, ~10%. O modelo de controle
  // do campo de Spearman (2018; o código do Friends of Tracking, Shaw 2020) faz o mesmo: cada um segue na velocidade dele
  // durante o tempo de reação (0,7 s) antes de ir à bola
  utilidade: { conduz: 1.0, conduzSolta: [2.5, 5, 0.35], conduzLonge: 10, conduzLivre: 7, magConduz: 0.6, correrLivre: 14, correrAte: 35,
    viraMax: 0.6, viraV: 2, curtaPerto: 0, manterAntecipa: 0.12, passeAntecipa: 0.5 },
  // Apoio curto (ia-ataque.js apoioTatico; D2): com o ponto a mais de `liga` m (sai a menos de `desliga`) e o condutor
  // conduzindo — a ≥ vCond m/s (sai abaixo de vCondSai) —, vai pelo modo IA.modos.apoia (corrida firme) em vez da calma
  // (com 3 m e 2 m/s o apoio corria até com o condutor parado de lado: +0,25 no vai e volta e +5 m/min, medido)
  apoio: { liga: 4, desliga: 2.5, vCond: 3, vCondSai: 2.5 },
  // O apoio pela referência (ia-tatica.js alvoCalmo, ramo apoioRef; D2): com o alvo a menos de volta[0] m do lado de trás
  // do movimento, freia e espera volta[1] s antes de voltar (o de sempre: 8 m) — o apoioRef era metade do vai e volta da
  // IA (2,95 de 5,99 por jogador-min; Metrica 0,30) e o ataque mais rápido somava inversões (−0,5 com 12 m, medido). O
  // "parado só a 1 m e sem a marcha" do plano saiu: não mexeu no apoio perto da bola (A6/A7 iguais) e somou inversões
  suaveApoio: { volta: [12, 1.0] },
  // ...e LONGE da jogada (a mais de bola[0] m da bola; volta a menos de bola[1]): parado até o alvo passar de quieto[1] m e
  // na marcha lenta (~1 m/s) até marcha[0] m — trotando atrás da referência que anda com a bola ele fazia 153 m/min a mais
  // de 25 m dela (Metrica: 118 m/min, 60% do tempo andando); é o que paga a corrida de perto da bola (V1/V2)
  suaveApoioLonge: { bola: [25, 20], suave: { quieto: [4, 7], marcha: [10, 12, 0.18, 3] } },
  sobeMax: 20,                // m — a subida com o ataque (IA_ATAQUE.sobeCorrendo) só para quem está a até isto da bola (a
                              //     faixa da tela do celular: 39,6 m de largura no foco); mais longe ela era 22 m/min do volume
  // Corridas nas costas (ia-ataque.js tentarCorrida; D2): só de quem joga na FRENTE (a vaga sem a bola à frente do meio:
  // os centroavantes; os pontas e meias atacam a área no cruzamento), só com a linha deles nos últimos `ultimos` m, e o destino DENTRO
  // da área — entre a marca do pênalti e a pequena área (u em [MX − u[0], MX − u[1]]), do lado oposto à bola (|w| de w[0] a
  // w[1]) — (as corridas à frente da bola chegavam à área em 3%, Metrica 31%; Ju 2023: o centroavante faz 9–10 corridas nas
  // costas por jogo; PLoS One 2024: corrida nas costas 10,9% e entrada na área 7,6% das disparadas, atacantes 24,5% e
  // 17,9%); a corrida espera o passe até `espera` s (era 2: com 2,5 s só 8% chegavam à área) e, passada a linha, até
  // alemMax s (era 1,5). Com `ultimos` 35 (o plano) eram 13–14%; com 45, 20–24%. recarga e max NÃO mudam (mais corridas
  // levaram o vai e volta de 8,3 a 9,8–10,4/min — CLAUDE.md, item 8); só os da frente: 17,4 → ~10 por minuto de posse
  corridas: { alemMax: 2.5, espera: 3.5, ultimos: 45, u: [11, 5.5], w: [2, 8] },
  areaCorre: 3,               // m — quem vai à área corre com o ponto a mais que isto (era IA_ATAQUE.areaCorre 6)
  // ---- D3: a IA MARCA correndo (itens 67-defesa, 19 e 20; dono, 17/10: "A IA NÃO CORRE, NEM PRA DEFENDER, NEM PRA ATACAR,
  // tem que ser mais difícil"). Medido contra o roteiro (teste-ia-corre seção M; o mapa das travas da categoria D): o 1º
  // homem já fica a ~2 m do condutor da pessoa (o real é 5,2 m: ele NÃO aperta mais); quem não corria eram os de trás dele —
  // o teto de trote do ponto calmo (TATICA.suave.trote: ~2,6 m/s até 12 m do ponto) —: o ponto a mais de 5 m e o corpo abaixo
  // de 4 m/s em 31% do tempo marcando. Em VOLUME a IA já corre mais que o real nos 5 s depois da perda (230 m/min; Jerome
  // 2024: 156 ± 9 na transição defensiva, 208 ± 17 na defesa rápida): o que entra aqui é pago longe da bola (redistribuir).
  // Quem marca PERTO da bola (ia-tatica.js alvoCalmo, ramos zona, fechaLinha, linha e cobre, com a bola a até
  // marcaPerto.bola[0] m; sai a mais de bola[1] — a faixa da tela do celular deitado: 39,6 m de largura no foco): sem o teto
  // do trote, a intensidade d / div (era d / 14, a do modo calma: a 5 m do ponto ~4,2 m/s), o sprint além de `corre` m (era
  // 12), sem o arranque calmo (TATICA.arranque: 2 s trotando depois de parar) e, com o ponto a menos de volta[0] m do lado de
  // trás do movimento, freia e espera volta[1] s antes de voltar (era [8, 1,0]: reagindo mais, a linha e a zona somavam
  // inversões — o vai e volta da IA subia de 4,74 a 5,07 por jogador-min; com [12, 1,3], 4,75–4,8). O raio: com 20 m o
  // "longe e devagar" ficava em ~23% (os de 20 a 30 m da bola eram 6 pontos), com 30 m em 18,4% e com 33 m em 16,6%
  marcaPerto: { bola: [33, 37], suave: { trote: [1, 0, 0.33], div: 7, corre: 9, arranque: false, volta: [12, 1.3] } },
  // Linha de engajamento (item 20; blocoDoTime): o 1º homem sai do bloco com a bola a até engaja[pressão] m do meu gol (a
  // Média era 66). Medido contra a pessoa "espelho" (teste-pressao --humano: a pessoa joga com a decisão da IA, sem a marca
  // `ia`), 24 partidas: com 66 e o resto do D3, PPDA 9,2 e a aproximação do 1º homem a 7–12 m em 4,3 km/h (meta ≥ 5); com
  // 68, PPDA 8,3, agressão 75%, aproximação 5,2; com 70, PPDA 7,6 (abaixo do piso 8: aperta mais que o time que mais aperta
  // na Europa — Liverpool 2021/22 8,6, Wyscout; Bournemouth 2024/25 9,9, Opta) e agressão 77%; com 78 (o plano), 86% (o
  // teto real nesta definição é 78%: Metrica 68 ± 10). Na calibração final (48 partidas × 2 conjuntos de sementes, 1–48 e
  // 1001–1048): 66 → 11,4 e 8,9 (o 1º acima do teto 10,5); 67 → 9,4 e 8,5; 68 → 9,7 e 8,0 (o 2º abaixo do piso 8) — o PPDA
  // muda entre conjuntos de sementes mais que entre os valores vizinhos
  // (D4: com os companheiros da pessoa apertando, o PPDA da IA contra o espelho foi a 11,0 com 67 — o espelho passa a atacar
  // de outro jeito —; 69 → 9,4, agressão 73,7%, retomada 37,6%; 70 → 10,6: entre valores vizinhos ele varia ±1, a amostra)
  engaja: [42, 69, 105],
  // Encurtar (semBola, o ponto da zona; o plano D3: "quando a pessoa recebe, além do marcador colado, o 2º e o 3º fecham
  // correndo; quem está entre 4 e 12 m sai do lugar para encurtar"): quem guarda a zona do MEIO ou da FRENTE a até encurta[0]
  // m do condutor da pessoa — a linha de defesa fica na linha (FC 27, Closed Beta: os zagueiros "step towards their marked
  // players" mas apertam menos que meias e atacantes) — vai encurta[2] do caminho até o ponto a encurta[1] m do condutor, do
  // lado do meu gol; só com o condutor abaixo de encurta[3] m/s (a velocidade dele agora) e, com encurta[4], só na janela de
  // um GATILHO de pressão (a recepção, de costas, o toque pesado, a lateral, o passe para trás, a perda: IA_DEFESA.gatilhos —
  // FM e FIFA 21: pressão no toque ruim e na recepção). A 4–12 m o 1º homem ia na direção do condutor a 2,4 km/h (o real é
  // 7,4–7,5: Metrica, a mesma conta) — era um da zona parado na forma; com o encurtar, 7,5. Sempre ligado (sem o gatilho),
  // subindo no condutor que arrancava, o da zona era passado indo na direção dele (teste-defesa-corrida: as faltas da IA no
  // humano 1,96 → 2,67 por partida e a roubada desfeita 8%); com 0,35, a agressão contra o espelho ia a 77,9% (o teto real
  // nesta definição é 78%)
  encurta: [12, 4, 0.3, 4, true],
  // Recomposição (ia-tatica.js recompor, RECOMP_P): a virada em ARCO — com o pedido a mais de arco[0] rad do movimento e o
  // corpo a mais de arco[1] m/s, pede o rumo a arco[2] rad do movimento pelo lado do alvo (alvo quase atrás — a menos de 0,2
  // rad de 180° —: pelo lado do meu gol), com o CORRER. Acima de JOGADOR.angInversao (112°) o passoCorpo freia na linha até
  // PARAR e só então vira (~0,6 s parado vindo a 5 m/s); na curva ele vira pela aceleração lateral do corte
  // (JOGADOR.latCorte) sem parar — a física é a mesma. E, longe da bola (a mais de longe[0] m; quem ficou à frente dela, a
  // mais de longe[2] m), volta a longe[1] de intensidade (~4,5 m/s) e sem o sprint: é o que paga o volume de perto da bola
  // (V7; só na transição — TATICA.recomp.janela s depois da perda —: no jogo organizado volta com o sprint de antes) — salvo,
  // com longe[3], o MEIO que ficou à frente da bola (nem a linha de defesa nem a frente), que volta sempre a
  // todo vapor: com o longe valendo para ele, o recuo do meio no teste-transicao --humano caía de 6,1 para 4,0–5,5 m/s (meta
  // ≥ 5,5: é o lance de que o dono reclama, o meio que volta trotando depois da roubada). Com 20 m e o meio poupado, a perda
  // ia a 234–237 m/min; com 16 m, 232 (dentro do ± da base 229,7); com 0,65 de intensidade, a marcação devagar (M5) ia a 23%.
  // O sprint mais cedo do plano (corre 11 → 8, urgente 10 → 20, vUrgente 4 → 3) e a frente sprintando nos 2 s da perda só
  // somavam volume: o "longe e devagar" da recomposição é a ACELERAÇÃO do começo de cada uma (95% dele nos primeiros 0,75 s;
  // mediana de 2,4 m/s no começo), não a falta de sprint
  recomp: { arco: [1.75, 3, 0.95], longe: [16, 0.75, 16, true] },
  // Condutor rápido no meu corredor (item 19; acompanhaCorredor e o liga do recompor): o bloco do corredor sprinta com mais
  // de `correLonge` m de atraso (era IA_DEFESA.corrida.correLonge 8). Medido e fora: quem o condutor rápido já passou
  // recompor na hora, em disparada (atrás dele, a até 15 m) — o defensor do corredor ia de 3,8 a 2,6 m/s nas duas
  // calibrações em que foi medido (teste-defesa-corrida: quem volta correndo fica de novo na frente da arrancada e é passado
  // virando), sem mudar a chegada à área além do ±. O limiar do condutor rápido (IA_DEFESA.corrida.v 7,0) NÃO muda: com 6,3
  // só contra a pessoa o defensor do corredor ia a 4,1 m/s (meta 5, pendente), mas o vai e volta da IA subia a 4,90 e as
  // roubadas sofridas a 2,82/min (teste-ia-corre V3 e V5 reprovavam)
  corrida: { correLonge: 4 },
  // Chegar na bola solta LENTA (ia-tatica.js chegarNaBola): a menos de `longe` m de uma bola no chão (≤ alturaMax m) a até
  // vbMax m/s, a velocidade pedida é a da bola + folga + k × (a distância − perto), sem o sprint. Com a marcação do D3 a IA
  // chega à bola solta vinda da pressão a 6–8 m/s; sem isso passava da bola a 2,5 m/s (teste-nao-passa meta 3)
  livreChega: { perto: 1, longe: 5, folga: 1.5, k: 2, vbMax: 5, alturaMax: 0.5 },
  // ---- D4: os COMPANHEIROS da pessoa apertam o condutor da IA (item 17; dono, 17/10: "A IA NÃO CORRE ... tem que ser mais
  // difícil" e, ao escolher a categoria D, "bote só na hora certa"). Só no time da pessoa jogando CONTRA a IA
  // (tatica.js contraPessoa(m, 1 − t); o online com duas pessoas não muda). Medido (teste-ia-corre C, depois do D3): o 1º
  // companheiro fica a 6,9 m do condutor da IA (o real é 5,2) e a ≤ 5 m dele 36% do tempo (o real 48%): o 1º homem do bloco
  // era quase sempre o CONTROLADO (o mais perto), que só faz o que a pessoa manda — ninguém mais continha —, e a trava de
  // atropelar (DEFESA_HUMANO.semAtropelar, freio 3 m/s²) freava o time inteiro desde longe (a 3 m do condutor no máximo
  // ~4,4 m/s). Aqui: o controlado sai da escolha do 1º e do 2º homem (blocoDoTime) — o companheiro mais perto contém e
  // o seguinte cobre a `cobertura` m (era IA_DEFESA.cobertura 8,5), com a linha de engajamento `engaja` (a Média era
  // IA_DEFESA.engaja 66) — e os companheiros (não o controlado: a carga por trás do teste-faltas-sentido B2) chegam na curva
  // de freada de `freio` m/s² (JOGADOR.freio é 6,2). O BOTE continua só nos gatilhos de sempre (toque pesado, de costas,
  // condutor lento, recepção; apertaProprio)
  // (a linha de engajamento dos companheiros: com 67, o 1º a 6,5 m e 39% a ≤ 5 m; com 72, 5,9 m e 43%; com 76 e 80, igual
  // nisso, mas a retomada da IA contra o espelho caía a 33% — teste-pressao --humano, faixa 34–54%: a pessoa que rouba a bola
  // com os companheiros perto não a perde mais — e o apoio da IA andando passava do teto do D2, A6/A6b)
  companheiros: { cobertura: 5, freio: 5, engaja: [42, 72, 105] },
};

// Dificuldade (item 33; dono, 17/10: "editar ... a DIFICULDADE"; contrato "Tempo de jogo e dificuldade" no CONTRATOS.md, pesquisa e
// calibração em PESQUISA-DIFICULDADE.md): os 4 níveis do Total Match (Fácil ≈ Amador/Semi-Pro do EA FC, Normal = o jogo de hoje BIT
// A BIT — objeto vazio —, Difícil ≈ Lendário, Lenda ≈ Ultimate). Vale SÓ no time da IA contra a pessoa (tatica.js nivelContra). Cada
// chave cobre UMA constante de hoje com o mesmo significado (teste-dificuldade D0): a vontade, a decisão e a reação da IA — nada de
// atributo, física, alcance, chance da dividida nem árbitro.
//   boteIA: ACOES.boteIA (sim.js) · engaja: m somados a IA_PESSOA.engaja (teto 105) · encurta: IA_PESSOA.encurta[2] ·
//   contencao: m somados a IA_DEFESA.contencao (o 1º homem; ≥ 1,25) · contrapressao {s, max}: IA_DEFESA.contrapressao (ia-tatica.js)
//   utilidade {chute, chuteLonge, passeAntecipa}: por cima do UTIL_P (ia-ataque.js; a execução do chute não muda)
//   le: IA_DEFESA.livre.le (só mais lento) · erroChute: multiplica o erro do chute (só ≥ 1, só no Fácil; acoes.js)
//   retomada: o ataque RÁPIDO depois da bola recuperada (ia-ataque.js estadoAtaque, A.rapido; só no Difícil e no Lenda): a retomada
//   em jogo corrido com a bola a partir de `campo` m (u, do meio para o gol da pessoa) abre uma janela de `s` s em que valem, por
//   cima: contra (IA_ATAQUE.contra: quantos defensores ainda deixam a retomada ser contra-ataque), utilidade (UTIL_P: a posse não é
//   segurada primeiro, o condutor conduz mais depressa e arranca com menos campo — abaixo dos números da IA × IA) e corridas
//   (IA_PESSOA.corridas: os da frente atacam as costas também com a linha perto do gol e, no Lenda, mais vezes e até 3 de uma vez)
// Calibrada pelo RESULTADO (revisão do item 33; os gols da IA 0,64 / 0,89 / 1,08 / 1,22 por partida contra os 4 roteiros): a
// vontade de chutar não passa de 4,2 e nos níveis de cima o peso relativo do chute de fora (chuteLonge) nunca passa o do Normal
// (subir os dois trocava a chance boa pelo chute de longe: mais chutes, menos gols); no Fácil a IA perde a vontade de chutar de
// DENTRO, chuta mais de longe, erra mais o chute e quase não faz contrapressão.
// Item 116 (a distância entre os níveis vizinhos; PESQUISA-DIFICULDADE.md §13): depois do #670 o Difícil e o Lenda criavam MENOS
// chances que o Normal (xG da IA 0,86 / 0,74 / 0,82 em 128 partidas) — a bola roubada a mais era no meio-campo e a vontade de
// chutar acima da do Normal trocava a chance boa pelo chute de onde a bola estava. Agora o Difícil e o Lenda recuperam a bola MAIS
// ALTO (engaja +10 e +16: a Média a 79 e 85 m do gol, a linha que sai no zagueiro de quem sai jogando; a contrapressão mais longa e
// com mais gente) e chutam com a vontade do Normal (o chute de fora do Lenda ainda abaixo dela: chuteLonge 0,18): xG 0,86 / 0,85 /
// 1,10, gols da IA 0,98 / 1,27 / 1,25 e saldo da pessoa −0,79 / −1,00 / −1,05 (antes −0,79 / −0,64 / −0,81).
// Item 116, 2ª parte (o Normal e o Difícil ainda empatavam nas chances; PESQUISA-DIFICULDADE.md §14): o que a IA faz com a bola
// recuperada — a chave `retomada`. A IA segurava a bola 2 s (posseRetomada), o condutor trotava e ninguém atacava as costas com a
// linha da pessoa a menos de 15 m do gol. Cada peça sozinha dava +5 a +13% de xG por retomada; juntas, +28 a +39%.
// Agora, em 256 partidas (as sementes 1–64), xG da IA 0,80 / 1,15 / 1,48 no Normal, no Difícil e no Lenda (Fácil 0,52), gols 0,93 /
// 1,57 / 2,11 e saldo da pessoa −0,71 / −1,32 / −1,83, com os chutes dela iguais aos do Normal (0,99× e 0,98×).
export const DIFICULDADE = {
  niveis: ['facil', 'normal', 'dificil', 'lenda'],
  facil: { boteIA: { chancePorPasso: 0.025, descanso: 110 }, engaja: -8, encurta: 0.10, contencao: 1.0,
    contrapressao: { s: [0, 1, 3], max: [0, 1, 2] }, utilidade: { chute: 2.0, chuteLonge: 0.6, passeAntecipa: 0.2 }, le: 0.35, erroChute: 1.5 },
  normal: {},
  dificil: { boteIA: { chancePorPasso: 0.12, descanso: 34 }, engaja: 10, encurta: 0.38, contencao: -0.4,
    contrapressao: { s: [0, 5, 7], max: [0, 3, 3] }, utilidade: { passeAntecipa: 0.6 },
    retomada: { campo: -10, s: 8, contra: { atras: 8 },
      utilidade: { posseRetomada: [0, 2], magConduz: 0.85, correrLivre: 8 }, corridas: { campoMin: 8 } } },
  lenda: { boteIA: { chancePorPasso: 0.22, descanso: 20 }, engaja: 16, encurta: 0.50, contencao: -0.6,
    contrapressao: { s: [0, 7, 9], max: [0, 4, 4] }, utilidade: { chuteLonge: 0.18, passeAntecipa: 0.7 },
    retomada: { campo: -35, s: 10, contra: { atras: 8 },
      utilidade: { posseRetomada: [0, 2], magConduz: 0.85, correrLivre: 8 },
      corridas: { campoMin: 8, recarga: 3, max: [3, 3], vCondutor: 0.5 } } },
};

// O clássico (item 35; dono, 17/10: "clássico mais PEGADO: mais faltas pela AGRESSIVIDADE dos jogadores (bote mais forte, mais
// contato), não pelo árbitro"; contrato "Clássico pegado (item 35)" no CONTRATOS.md, pesquisa e calibração em PESQUISA-CLASSICO.md).
// Vale com m.classico (o pedido do TM, partida.classico; ?classico=1) para TODO jogador guiado pela IA dos DOIS times — a IA × IA,
// a IA contra a pessoa e os companheiros da pessoa —, nunca o controlado (o bote dele é o botão). Só a VONTADE e o contato perto da
// bola; nada de volume de pressão, física, alcance nem árbitro (FALTAS e a régua do faltas.js iguais: as faltas sobem porque há
// mais contato). Cada chave cobre UMA constante de hoje e nunca repete o nome dela (teste-classico K0):
//   vontade (a IA × IA: a demo, o Simular o resto) e vontadePessoa (o jogo COM uma pessoa: a IA contra ela, com o nível da
//   DIFICULDADE por baixo, e os companheiros dela; também o online): ACOES.boteIA.chancePorPasso como TAXA, 1 − (1 − p)^vontade
//   (≤ boteTeto, nunca abaixo do p do nível), e o descanso ÷ vontade (≥ descansoMin, nunca acima do do nível) — sim.js cfgBote ·
//   segura (a IA × IA, os dois times) e seguraPessoa (só a IA contra a pessoa; os companheiros dela 1: a falta tática deles é
//   amarelo e suspensão que ela não escolheu): × a decisão do batido de segurar (FALTAS.tatica.chancePorPasso/semSPA no faltas.js
//   faltaTatica, fora da própria área; o apito e o cartão iguais) — sim.js seguraClassico
// O teto e o piso do bote são o envelope já jogado no item 33 (a rodada 7 da calibração da dificuldade: 0,26/16). A vontade satura
// (o bote mais cedo fecha a janela: com 2,6 as oportunidades caem ~40% e os botes sobem ~27%) e substitui a falta do batido — por
// isso o `segura`. Revisão (PESQUISA-CLASSICO.md §7): contra a pessoa a vontade alta virava a dificuldade de cima (com 2,6 ela
// chutava 34% menos e perdia mais no bote) e batia o Difícil e o Lenda no mesmo teto — lá a vontade é menor (1,6: Difícil+C
// 0,185/21 < Lenda+C 0,26/16) e as faltas vêm mais do segurar; na IA × IA, 2,2 e o segura 1,5 (com 2,6/2 os botes iam a +62% e
// as faltas a +74% em outras sementes). Ficaram fora (a triagem, §6): o 1º homem contendo e apertando mais perto (menos botes e a
// chance por contato +16%) e a bola encostada disputada com mais diferença de velocidade (+2% de botes, a chance por contato mais
// alta); o volume de pressão, a carga e as regras de responsabilidade do controlado e da IA (desvio) de propósito.
// Item 121 (dono, 13/12: o bote FISICAMENTE mais forte; PESQUISA-CLASSICO.md §9): chegar mais rápido no bote —
//   arrancaMenos (a IA × IA) e arrancaMenosPessoa (só o time da IA contra a pessoa): m a menos no IA_DEFESA.apertoArranca (quem
//   APERTA corre até mais perto do ponto do aperto), nunca abaixo do da pressão Alta; só no aperto de frente (o 1º e o 2º homem
//   chegando ao condutor pela frente ou de lado), nunca na contrapressão nem atrás do condutor (chegando por trás em disparada, a
//   carga e o bote temerários dobravam os amarelos) nem nos companheiros da pessoa (a IA chutava 20–30% menos contra ela) —
//   ia-tatica.js arrancaDoAperto ·
//   chegaMais: m/s a mais no DEFESA_HUMANO.semAtropelar.chega dos companheiros da pessoa (nunca o controlado) — defesa.js
// O contato chega mais forte e a chance POR CONTATO sem padronizar sobe pela MESMA régua (faltas.js porVel, fatorForca); o árbitro
// julga o MESMO contato igual (teste-classico C3b e K4). As vontades e os segura caíram para as faltas ficarem na faixa (+20–60%):
// vontade 2,2 → 1,6, vontadePessoa 1,6 → 1,4, segura 1,5 (igual), seguraPessoa 2 → 1,7.
// Item 120 (o cartão sem falta; RECLAMACAO acima): reclama — × a chance de o jogador reclamar depois do apito (o real: +64% no
//   clássico; com as faltas do clássico +35–45%, × 1,2 por apito) — faltas.js reclamacaoNaParada.
export const CLASSICO = { vontade: 1.6, vontadePessoa: 1.4, descansoMin: 16, boteTeto: 0.26, segura: 1.5, seguraPessoa: 1.7,
  arrancaMenos: 2.5, arrancaMenosPessoa: 3.5, chegaMais: 0.5, reclama: 1.2 };

// -------------------------------------------------------------- Parte 4: humano na defesa e troca
// Botões de defesa do humano (plano 2.8; defesa.js): CONTER, DIVIDIDA, PRESSÃO e CARRINHO (item 34 da FILA: o bloco
// `carrinho` abaixo, carrinho.js).
// Mapa dos controles como no EA FC 25 (FIFPlay, KeenGamer, TeamGullit): segurar A = conter, B = bote em pé,
// segurar RB = companheiro pressiona. Taxa de acerto do bote em pé: 44–71% entre os titulares da Premier League
// 2022/23 (premierleague.com; definição Opta: tirar a bola do adversário num desarme legal no chão).
export const DEFESA_HUMANO = {
  // CONTER (segurar): o controlado acompanha o condutor sozinho, entre ele e o meu gol (a conta do 1º homem
  // da IA: ponto na linha condutor → gol; o corpo anda com a velocidade do condutor + a correção), sem bote.
  conter: {
    dist: [1.5, 2.2],         // m do condutor: parado → embalado (vRef)
    vRef: 6,                  // m/s do condutor em que a distância chega a dist[1]
    folgaBola: 0.9,           // m — o ponto fica pelo menos isto à frente da bola (na linha do gol)
    filtro: 0.1,              // s — velocidade e aceleração do corpo do condutor filtradas
    antecipa: 0.25,           // s — a velocidade pedida vai à frente pela aceleração do condutor
    ganho: 3,                 // 1/s — velocidade pedida = a do condutor + ganho × (ponto − corpo)
    aproxMax: 1.2,            // m/s — do lado do gol e a até perto m além do ponto, chega no condutor no máximo
    perto: 3,                 //       a esta velocidade relativa (recua a tempo quando ele arranca)
    lado: 0.8,                // m — o analógico de lado desloca o ponto (mostra o lado ao condutor)
    recua: 0.5,               // m — o analógico para o meu gol afasta (e para longe dele aproxima) até isto
    folgaCorrer: 0.25,        // m/s — pedido acima da corrida: CORRER liga abaixo do pedido − isto, solta acima + isto
  },
  // DIVIDIDA (borda): bote em pé. O pé chega na bola `tempo` s depois do aperto; ganha se a bola estiver a ≤ alcance m
  // do pé (até `perna` m do corpo) e o condutor não tocou há semToque s, pela chance de desarme × drible/controle.
  // Errar = semReacao s parado; bola a mais de `longe` m no aperto: nunca ganha.
  dividida: {
    alcance: 0.65, perna: 0.55, tempo: 0.1, semToque: 0.1, longe: 1.5, semReacao: 0.75,
    chance: [0.35, 0.65],     // limites da chance de ganhar (bote na hora certa)
    base: 0.55,               // chance com atributos iguais (meio da faixa de acerto real, 44–71%)
    porAttr: 0.01,            // por ponto de desarme acima da média de drible e controle do condutor
    solta: 0.12,              // a mais com a bola solta do pé do condutor (soltaIni → soltaIni + soltaFaixa m dele)
    soltaIni: 0.39, soltaFaixa: 0.435, // (0,45 e 0,5 × 0,87 com a condução curta de 12/10: a bola mais perto do pé)
    vSai: 3.2,                // m/s — a bola tirada sai para longe do condutor (como o boteIA)
    semDominio: 0.5,          // s — quem perdeu a bola não a domina de novo logo em seguida
  },
  // CARRINHO (borda; item 34 da FILA; carrinho.js, contrato "Carrinho (item 34)" no CONTRATOS.md): o corpo é um PLANO montado
  // no aperto e um QUADRO puro do tempo, como o mergulho do goleiro. Fases: queda da pelve pela gravidade (tAr) → impacto do
  // joelho ao quadril (tImpacto, perde perdaImpacto) → deslize (desac) → chão → levantar. Fontes: van den Eijnde 2017 (tese,
  // Radboud: 36 carrinhos a 4,5–5,0 m/s; Δt do impacto 0,15–0,16 s; "~1 s" de deslize — a ÚNICA régua medida do tempo),
  // Verhelst (bancada de deslize a 2,4–6,1 m/s), Tay et al. 2017 (μ ≈ 0,57 no sintético), GOALS 0.42.0 (o atributo), FIFA 19 /
  // EA FC 26 (o tempo no chão). O que não tem fonte está marcado: "estimativa", "calibração" ou "desenho".
  carrinho: {
    vMin: 3.0,                // m/s — o impulso de um passo, inclusive parado (bancada 2,4–6,1 m/s, Verhelst)
    vMax: 7.0,                // m/s — teto da entrada (laboratório 4,5–5,0; bancada até 6,1): na arrancada de 8,4 freia ao entrar
    tAr: 0.25,                // s — queda da pelve até o joelho no "sliding-in" (técnica defensiva): √(2·0,3/9,81), em QUALQUER entrada
    aEntrada: 12,             // m/s² — o passo de saída na horizontal: tq = clamp(|Vq − V0|/aEntrada, tAr, tAr + tImpacto) (estimativa)
    tImpacto: 0.15,           // s — joelho → quadril, Δt 0,15–0,16 s (van den Eijnde 2017, tabela 2)
    perdaImpacto: 1.5,        // m/s — picos horizontais de 0,6–1,8 kN em ~80 kg ao longo do impacto (idem)
    desac: 5.0,               // m/s² — deslize com μ ≈ 0,5 (Tay 2017: 0,57 no sintético com preenchimento; grama natural sem medida)
    attr: [0.85, 1.05],       // escala `esc` pelo desarme 40 → 90 em vMin·esc e desac/esc (GOALS 0.42.0: "lower-rated players slide
                              // more slowly and with reduced distance"; sem número)
    chaoErrou: 1.2,           // s — da parada até de pé no erro (plano da FILA; FIFA 19: "a couple of seconds"; GOALS: o errado levanta depois)
    chaoAcertou: 0.5,         // s — da parada até de pé quando GANHOU a bola (= só o levantar; GOALS: acerto < erro) — estimativa
    levantar: 0.5,            // s — o fim do tempo no chão (o mesmo GOLEIRO.mergulho.tLevanta)
    hImpacto: 0.45, hChao: 0.16, hPe: 0.92, // m — a pelve no impacto do joelho / deitada de lado (o goleiro: 0,17) / de pé
    tronco: 0.9, rolagem: 0.35, // rad — tronco para trás (52°) e caído para o lado da perna dobrada (20°): técnica (van den
                              // Eijnde; Wikipedia "Sliding tackle"), desenho
    joelhoFrente: 0.2,        // rad — a perna da bola quase reta (≤ 15°, pesquisa §3.4: desenho)
    // ajuda de mira pelo ENCONTRO (o "Tackle Assistance" do EA FC 26): a ponta da perna no quadro × a bola prevista nos
    // instantes `encontro` (s), duas voltas; só gira u até `assist` rad do pedido; sem analógico, a bola a ≤ assistLonge m
    // (calibração)
    assist: 0.35, encontro: [0.2, 1.0], assistLonge: 8,
    // sem carrinho de costas para a corrida e sem o giro passar do impacto: com a corrida a ≥ desvioLivre m/s, o desvio de u
    // em relação a ela vai até a tabela (m/s → rad: 90° a 2 → 45° a 6) e até asin(aEntrada·(tAr + tImpacto)/v) (desenho + conta)
    desvio: [[2, Math.PI / 2], [6, Math.PI / 4]], desvioLivre: 2,
    altoBola: 0.6,            // m — centro da bola acima disto (ou subindo): a perna não alcança; o carrinho não sai (desenho)
    vPernaRel: 2.0,           // m/s — teto da velocidade da perna em relação ao corpo na física do toque (calibração)
    eBola: 0.3, subpassos: 4, // restituição da bola na perna (mole); subpassos do teste da bola contra a perna
    rouboVRel: 1.0,           // m/s — a bola a pelo menos isto do condutor depois do toque: GANHOU (calibração)
    tentouMira: 0.5, tentouLonge: 2.0, // m — a intenção de jogar a bola (Regra 12.4): mirou a ≤ 0,5 m e a bola a ≤ 2 m no contato (calibração)
    alcanceHomem: 2.5,        // m — adversários candidatos ao contato do homem (da ponta da perna da bola)
    pelveDeitado: 0.6,        // m — adversário com a pelve desenhada abaixo disto: o corpo inteiro dele conta (desenho)
    // o DESENHO do corpo deitado (sem fonte numérica: pesquisa §3.4): a perna da bola com o calcanhar a `yBola` m; a dobrada
    // com a coxa no chão para a frente e para fora (`joelho` rad de u, o joelho a `yJoelho` m) e a canela para trás e para
    // dentro (`canela` rad de u; o tornozelo à altura de sempre); a mão de apoio atrás do quadril, do lado da dobrada, com o
    // antebraço deitado no chão ([frente, fora, altura do punho] m: o cotovelo embaixo do ombro e o antebraço para trás e para
    // fora — os dedos do corpo novo seguem o antebraço 0,175 m além do punho; com o punho a 0,04 m e o antebraço inclinado
    // eles entravam até 11 cm no chão, teste-carrinho P1); o pé da bola sobe até `passoLevanta` m no levantar
    yBola: 0.09,
    dobra: { joelho: 50 * Math.PI / 180, canela: 200 * Math.PI / 180, yJoelho: 0.07 },
    mao: [-0.56, 0.54, 0.11],
    passoLevanta: 0.12,
    // m — na montagem de uma bola parada, quem ainda está no carrinho (fora o cobrador) vai de pé para fora da restrição dela
    // (o time que não cobra) ou a esta distância da bola (o que cobra): deitado, ele pula a paredeParada (partida.js
    // tirarCarrinhos; desenho)
    bolaParada: 2.5,
    // A QUEDA de quem sofre o carrinho da PESSOA (item 76; carrinho.js montarQueda/quadroQueda, defesa.js derrubar; contrato
    // "Carrinho (item 34)", parte "A queda"; PESQUISA-ETAPA4.md §22): o contato da perna no homem com força ≥ fMin (a
    // FALTAS.forca.min: abaixo é incidental) ou com falta o derruba — o tropeço, a queda na direção do embalo dele mais o empurrão
    // da perna (d = V0 − empurra·f·n: o corpo passa por cima da perna; Smeesters et al. 2001: o tropeço derruba para a FRENTE em
    // qualquer velocidade), o chão e o levantar. De bruços apoiado nos antebraços; com a queda para trás do rumo além de `costas`
    // rad, sentado para trás apoiado nos cotovelos. Fontes: Hsiao & Robinovitch 1998 (J Biomech 31:1–9: ~0,7 s da perda do
    // equilíbrio ao impacto, de pé; o punho no chão a ~38 ms da pelve); Sanchez et al. (NABEPO, "Resisting arrest": de bruços à
    // posição atlética em ≤ ~2 s). O resto é estimativa ou desenho (marcado)
    queda: {
      fMin: 1.0,              // m/s — a força do contato que derruba (a FALTAS.forca.min); com falta, sempre
      tChao: 0.6,             // s — do contato à pelve no chão, de bruços (correndo, o tropeço já começa com o corpo à frente: < 0,7 s) — estimativa
      tChaoCostas: 0.7,       // s — idem, de costas (quase parado: a queda de pé de Hsiao & Robinovitch, ~0,7 s)
      empurra: 1.0,           // o empurrão da perna na direção da queda (× f, para o lado de quem desliza) — desenho
      perda: 0.45,            // fração da velocidade perdida até o chão (o passo de freada do tropeço e o impacto) — estimativa
      vChao: [0.6, 4.0],      // m/s — a velocidade na direção da queda quando a pelve chega ao chão
      desac: 6.0,             // m/s² — o corpo deitado desliza no gramado (μ ≈ 0,6; Tay et al. 2017: 0,57) — estimativa
      chao: 0.6,              // s — deitado, parado, antes de levantar — estimativa
      levantar: 1.0,          // s — do chão a de pé (Sanchez: ≤ ~2 s da posição deitada à atlética; um atleta no jogo, ~1 s) — estimativa
      costas: 1.75,           // rad — a queda passa disto do rumo: de costas (sentado), e o corpo gira ≤ π − isto — desenho
      hFrente: 0.195, hCostas: 0.14, // m — a pelve de bruços (a barriga e as coxas da pele do corpo novo ficam ≥ −1 cm) / sentada — desenho
      joelhoFrente: 0.1,      // m — o joelho de bruços (a coxa da pele do corpo novo é mais grossa na frente que a cápsula) — desenho
      troncoFrente: 1.2, troncoCostas: 1.1, // rad do vertical — de bruços nos antebraços (69°) / sentado nos cotovelos (63°) — desenho
      tornFrente: 0.17, tornCostas: 0.085, // m — o tornozelo deitado: de bruços com os dedos no chão / sentado com o calcanhar — desenho
      pernaFrente: 0.86, pernaCostas: 0.72, // m — quadril → tornozelo deitado (de bruços quase reta, o joelho para baixo; sentado, dobrada) — desenho
      sobePe: 0.18,           // m — os pés saem do chão no tropeço (o arco do meio da queda: passam por cima da perna) — desenho
      avancoFrente: 0.35, avancoCostas: 0.45, // m — de pé no fim: o centro à frente da pelve deitada (sobre os pés) — desenho
      cotovelo: 0.05,         // m — a altura do cotovelo apoiado (o antebraço deitado no chão: raio 0,04) — desenho
      misturaIni: 0.2,        // s — o corpo de cima sai da pose normal do contato (as mãos e a cabeça sem salto) — desenho
    },
    // A ESQUIVA de quem vê o carrinho da PESSOA chegando (item 80; defesa.js esquivaCarrinho, cabeceio.js planejarEsquiva;
    // contrato "Carrinho (item 34)", parte "A esquiva"; PESQUISA-ETAPA4.md §23): o adversário de linha de pé que VIU o aperto (a
    // quem desliza a ≤ `visao` rad do rumo dele e a ≤ `alcance` m: por trás ele não vê — Andersen et al. 2004, BJSM 38:626, "the
    // exposed player seemed to be unaware of the opponent"; Fuller et al. 2004: por trás é onde mais sai falta) pula a perna
    // que chega, no último momento em que os pés ainda passam por cima dela: o pulo do cabeceio (j.cab) sem a cabeça na bola,
    // com o quadril subindo `h` m e os pés `dobra` m além dele (os joelhos encolhidos), com a velocidade que ele tinha. Só depois
    // da reação (`reacao` s do aperto, pela agilidade 40 → 90: a do goleiro ao chute, 0,19–0,25 s, PESQUISA-ETAPA2) e só se o pé chega a
    // `livre` m acima do tornozelo de pé antes da perna; a perna prevista pelo quadro (puro no tempo) e as pernas dele pela pose
    // de agora levada pela velocidade, até `prever` s, a ≤ `zona` m; o meio do voo no meio da passagem. A falta continua pela
    // Regra 12 quando ele não pula a tempo (o C6). Sem sorteio. Wyscout 2017/18 (o canhão C do teste-carrinho): falta em 19,8%
    // dos carrinhos contra o condutor — o resto é o condutor que escapa sem a bola tocada. Calibração: `h`, `dobra`, `livre`,
    // `zona`; desenho: o tronco sem ir à bola. Na triagem (24 estados do canhão) a altura quase não mexe (h 0,18 / 0,22 / 0,25 m:
    // faltas do condutor 116 / 113 / 117, a base 132): o que sobra é quem não tem tempo de reagir
    esquiva: {
      visao: 1.8,             // rad — meio campo de visão a partir do rumo (103°: a frente e o lado; por trás, não) — estimativa
      alcance: 8,             // m — quem desliza mais longe que isto no aperto não entra na conta dele — calibração
      reacao: [0.25, 0.19],   // s — do aperto ao 1º salto possível, pela agilidade 40 → 90 (ruim → bom): a do goleiro ao chute (GOLEIRO.reacao)
      h: 0.18,                // m — o quadril sobe isto (voo de 0,4 s: 2·√(2h/g) ≥ CABECEIO.vooMin) — calibração
      dobra: 0.25,            // m — os pés sobem isto a mais que o quadril no meio do voo (os joelhos encolhidos) — desenho
      livre: 0.25,            // m — o tornozelo tem de estar isto acima do de pé quando a perna chega — calibração
      zona: 0.05,             // m — a perna prevista a até isto das pernas DESENHADAS dele (a pose de agora levada pela velocidade) — calibração
      prever: 0.75,           // s — até quando a perna é prevista
      braco: 0.6,             // os braços abrem isto do do pulo do cabeceio (o equilíbrio no ar) — desenho
      folga: 0.3,             // s — depois do pouso, o corpo dele ainda passa de quem está no chão sem a trombada dos discos — desenho
    },
  },
  // PRESSÃO (segurar): grava m.pedidoPressao[time] = tick (contrato da Parte 0); o pedido vale até `validade` s depois do
  // último passo com o botão, só com o time defendendo (a retomada o encerra: defesa.js pressaoPedida/encerrarPressao).
  // Pedido do dono, 11/10 ("o botão de pressão não funciona"; 23/10: "preciso do botão de pressão funcionando"), como o
  // "teammate pressure" do EA FC: vai quem CHEGA PRIMEIRO (defesa.js pressionadorDe) ao
  // ponto a `colado` m do condutor, do lado do gol, adiantado até `leadMax` s (`histerese` s de vantagem para quem já vai);
  // disparada até `chega` m (por trás contorna a `contorno` m; `desvio` dos corpos) e disputa na bola (`naBola`,
  // `leadDisputa`, `bolaSolta`; `ganho`, `aproxMax`, `trasPerto`/`trasAprox`, `filtro`); chegada pela curva de freada
  // (`freioChegada`, `contato`; chegaFreando); `depois`: s de bote com responsabilidade de quem deixou de ser o chamado.
  // semAtropelar: o time da pessoa encosta no condutor a ~`chega` m/s. As contas: CONTRATOS.md.
  // (23/10, D1 da FILA, item 18) `validade` 1 PASSO → 1 s (um toque curto vale ~1 s); `histerese` 0,3 → 0,5 s com o
  // condutor e `histeresePasse` 1,0 s no passe do adversário (o chamado só troca quando outro chega isso antes: a marca
  // pulava 1,30 vez em 3 s segurado, ~85% num passe da IA — teste-pressao-humano M11; com 0,5 nos dois, 1,02; com 0,3/1,0,
  // 0,84; com 1,0 nos dois, 0,72, mas o M2 caía a 63%); `controlado` (a C1: PRESSÃO com o analógico a ≤ `soltoMax` faz o
  // PRÓPRIO controlado apertar também, defesa.js entradaPressaoPropria) LIGADO — dono, 24/10: "meu jogador aperta também"
  // (como o Pressão do FC Mobile; no console o RB não mexe no seu jogador): o ganho da bola em 3 s com 1 s de botão
  // +9,4 → +13,1 pontos.
  semAtropelar: { freio: 3.0, chega: 1.0, reacao: 0.25, perto: 3.0 },
  pressao: {
    validade: 1, histerese: 0.5, histeresePasse: 1.0, colado: 0.5, leadMax: 1.2, chega: 2.0, contorno: 1.2,
    naBola: 0.3, leadDisputa: 0.15, bolaSolta: 0.435, filtro: 0.2, ganho: 3, aproxMax: 5, trasPerto: 1.5, trasAprox: 0.5,
    // (desvio.folga 0,25 → 0,45 no D2, 24/10: com a IA conduzindo contra a pessoa, o chamado chegava mais vezes onde um
    // companheiro já contém o condutor e trombava nele — teste-pressao-humano M8 1,9 → 4,8 por 100 casos; com 0,45, 2,8)
    freioChegada: 0.9, contato: 0.8, desvio: { T: 0.6, folga: 0.45, alcance: 6 }, depois: 0.5,
    controlado: true, soltoMax: 0.05,
  },
};

// Troca automática no jogo aéreo (plano 3.5; pesquisa §7: reavaliar no voo acerta ~97%).
export const TROCA_AEREA = {
  avaliaTicks: 6,             // reavalia a cada 0,1 s
  margem: 0.3,                // s — chega ao ponto da trajetória com esta folga (corrida real: reação e curva)
  janelaMarcado: 0.5,         // s — toque aéreo de um companheiro marcado para daqui a até isto: é ele que disputa...
  antecede: 3,                // ticks — ...salvo se a previsão confirmada põe outro na bola isto antes
  confirma: 2,                // avaliações seguidas com o mesmo melhor antes de trocar (0,2 s)
  folgaMin: 0.25,             // s de vantagem sobre o controlado
  correcoesMax: 1,            // trocas depois da primeira, por bola
  manualRecente: 0.5,         // s — TROCAR apertado há menos que isto: a escolha manual manda
  analogicoSolto: 0.25,       // |e| ≤ isto: assistência leva o controlado ao ponto de queda
};

// ------------------------------------------------------------------------ Sob demanda (página: nunca muda o hash)
// Código que não desenha o 1º quadro fica fora do download inicial (tools/teste-carga.mjs cobra a folga até os 4 MB):
// o diretor do replay (render/replay.js + roteiro, câmeras e análise semiautomática) e o "Editar time" (editor-time.js +
// css/editor.css) chegam por import() no main.js. Pré-carga no 1º gesto (toque, clique, tecla) ou, sem gesto, `esperaMs`
// depois do 1º quadro, sempre num momento ocioso (requestIdleCallback); quem precisa antes (gol, impedimento, "Replay"
// e "Editar time" da pausa) pede na hora e usa quando chega.
export const SOB_DEMANDA = {
  esperaMs: 8000,             // ms depois do 1º quadro sem gesto (o teste-carga mede o download inicial antes disso)
  ociosoMs: 2000,             // ms de prazo do requestIdleCallback
};

// ------------------------------------------------------------------------ Replay (render: nunca muda o hash)
// Replay da transmissão (pedidos do dono de 11/10: "o replay não funciona"; "quando o jogo parar por impedimento, no
// replay vai mostrar a linha"). render/replay-anel.js grava os últimos `segundos` do que foi DESENHADO; os roteiros
// (render/replay-roteiro.js) escolhem o trecho, a velocidade e a câmera; render/replay.js posiciona as câmeras. A
// simulação fica parada durante o replay (como na pausa): o hash no mesmo tick é o mesmo com e sem replay. Tempos em s
// do jogo (60 passos = 1 s); vel = fração da velocidade real. Pesquisa: PESQUISA-ESTADIO.md §Replay.
export const REPLAY = {
  automatico: true,           // padrão do ajuste "Replays automáticos" da pausa (?replay=0 desliga)
  segundos: 10,               // s guardados no anel (600 passos; ~3,6 MB)
  vagas: 26,                  // por passo no anel: 22 em campo, os 2 treinadores (12/10) e folga (quem entra, 4º árbitro)
  // m — um treinador que andou mais que isto entre dois passos GRAVADOS (≤ 3 m/s: ~5 cm por passo) deu os passos de uma
  // cena com o mundo parado (substituição): o passo vira corte no anel e o replay não o desliza pelo gramado (contraprova)
  saltoTecnico: 0.25,
  // gol (na saída de bola; a comemoração entra antes): 1) TV na velocidade real, do chute − `antes` (ou do último corte)
  // até o gol + `depois`; 2) atrás do gol, alto, em câmera lenta, do chute − lentoAntes até o gol + lentoDepois;
  // 3) só no golaço (chute de ≥ `golaco` m do gol): lateral baixa bem lenta em volta do chute (FC 25: "3 ângulos").
  // TV + atrás ≤ `maximo` s; no golaço, os 3 planos ≤ `maximoGolaco` s (o começo do plano de TV encolhe, até `antesMin`
  // s antes do chute; depois o de trás do gol).
  gol: {
    antes: 4.0, antesMin: 1.5, depois: 0.8,
    lentoAntes: 1.0, lentoDepois: 1.0,
    lateralAntes: 0.6, lateralDepois: 0.5,
    vel: [1, 0.5, 0.35],      // TV, atrás do gol, lateral baixa
    maximo: 12, maximoGolaco: 14,
    golaco: 20,               // m do gol na hora do chute (fora da área)
    // 3ª e 4ª câmeras (pedidos do dono de 12/10: "uma é a visão em 1ª pessoa do jogador fazendo o gol"; "a 4ª pode ser a
    // visão do treinador"): entram DEPOIS de TV, atrás [e lateral], com orçamento PRÓPRIO (a parte antiga não muda):
    // extras ≤ `maximo` s; passando, encolhe nesta ordem: o começo da 1ª pessoa (até chute − primeiraMin), o fim da
    // parte 2 do treinador (até gol + parte2Min) e o começo da parte 1 (até chute − parte1Min)
    extras: { maximo: 7.0, primeiraMin: 0.4, parte2Min: 1.5, parte1Min: 0.3 },
  },
  // impedimento (no apito; pedido do dono de 12/10: "tipo aquelas cenas de replay do impedimento semiautomático"):
  // P1 'linha' — câmera ALINHADA com a linha (como o VAR: a linha fica em pé no quadro), `vel` de `antes` s antes do passe
  // (ou do último corte) até o passe; a linha entra em `linhaEntra` s no quadro do passe (sem congelar: só troca a
  // velocidade) e segue até o apito (o toque do impedido) em no máximo `depoisMax` s REAIS: a `velDepois` ou, com o apito
  // longe do passe (14% dos lances IA × IA: até 4,4 s), mais depressa, até `velDepoisMax` (a linha fica até o fim).
  // P2 'saot' — a ANÁLISE semiautomática congelada no passe (REPLAY.saot.impedimento.dura s). Total ≤ 7,5 s.
  impedimento: { antes: 1.0, vel: 0.6, linhaEntra: 0.25, velDepois: 1, velDepoisMax: 2, depoisMax: 2.2 },
  // Análise semiautomática (render/replay-saot.js; PESQUISA-ESTADIO.md §9.1): corte seco para o quadro do passe com só
  // os jogadores do lance (o impedido, o defensor da linha, quem passou e a bola), a câmera desce do alto (`elIni`°,
  // azimute final + `azIni`°, `distIni` × a distância final) em órbita até o quadro final oblíquo e fora do centro (PL:
  // "on an angle, off-centre"), a PAREDE do defensor (branco-gelo, translúcida, no x do quadril dele = a linha), o PLANO
  // do atacante (no x do quadril dele), pulsos no quadril (o ponto que vale na decisão do jogo: impedimento.js conta o
  // centro) e a decisão: vermelho (impedimento) ou verde (posição legal: parede, plano e linha do chão), com o selo.
  // Tempos em s desde o corte: [início, fim] de cada entrada; `decisao` = a cor e o selo; `dura` = o plano inteiro.
  saot: {
    impedimento: { dura: 3.6, orbita: [0.2, 2.0], parede: [0.2, 0.45], pulsoDef: [0.25, 2.0], plano: [0.85, 1.1], pulsoAtac: [0.85, 2.0], decisao: 2.0 },
    legal: { dura: 3.4, orbita: [0.15, 1.75], parede: [0.15, 0.35], pulsoDef: [0.15, 1.75], plano: [0.55, 0.75], pulsoAtac: [0.55, 1.75], decisao: 1.75 },
    cor: 0.15, selo: 0.2, batida: 0.6, // s — a cor da decisão entra em, o selo entra em, período do pulso
    // câmera: começa no alto e termina oblíqua (`elFim`° de elevação, `desvios`° fora do eixo da linha, do lado da TV;
    // tenta nessa ordem e fica na primeira que enquadra os dois — cilindros de `cilindro` m — com `folga` do quadro e
    // sobreposição ≤ `sobreposicaoMax`), distância ao ponto médio dos quadris em [`dist`] m, fov `fov`° (o do 16:9; mais
    // estreito abre), câmera ≥ `alturaMin` m e fora dos sólidos (placas, bancos: estadio-forma.js solidoEm)
    elIni: 68, azIni: 35, distIni: 1.3, elFim: [16, 22], desvios: [12, -12, 20, -20], dist: [9, 30], fov: 30,
    folga: 0.08, sobreposicaoMax: 0.30, alturaMin: 2, cilindro: { raio: 0.35, altura: 1.9 },
    // os dois longe na LARGURA do campo (~30+ m em z, um de cada lado): olhando pela linha, um fica perto e o outro longe
    // da câmera e o quadro de 12–24° não cabe os dois a ≤ 30 m (o perto sai por baixo). Então, nesta ordem: o mesmo
    // quadro mais longe (`longe`, até onde a arquibancada deixa) e, só se ainda não couber, a câmera sobe e abre
    // (`extra`, ainda oblíqua e fora do centro) — os dois sempre no quadro.
    longe: { elFim: [16, 22, 24], desvios: [12, -12, 20, -20, 25, -25], dist: [9, 45] },
    extra: { elFim: [30, 40, 52, 62], desvios: [12, -12, 25, -25, 40, -40], dist: [9, 75] },
    // ângulo de VERDADE do quadro final (câmera → ponto mirado, que sai do meio quando um está perto e o outro longe da
    // câmera): nos níveis da TV e `longe` o quadro só serve com a elevação em [el] e o desvio da linha em [desvio] graus
    meta: { el: [12, 24], desvio: [8, 25] },
    // parede do defensor (a faixa em z dos jogadores do lance ± margemZ; alfa de baixo para cima), plano do atacante
    // (± meiaLargura em z) e o anel do pulso (raio, largura e quanto cresce na batida)
    parede: { altura: 2.3, margemZ: 3, alfaBaixo: 0.35, alfaCima: 0.10, borda: 0.035 },
    plano: { meiaLargura: 1.2, alfaBaixo: 0.5, alfaCima: 0.16 },
    pulso: { raio: 0.36, largura: 0.06, cresce: 0.5 },
    cores: { gelo: 0xeef6ff, neutro: 0xd8dee2, impedimento: 0xff3b30, legal: 0x19e07a, pulso: 0x6fc3ff },
    // critério da POSIÇÃO LEGAL (replay-saot.js checagemLegal), margem pelo centro em m: "mesma linha" até `mesmaLinha`
    // (a tolerância do jogo, IMPEDIMENTO.tolerancia); apertado até `limite` (a faixa de alerta antiga da FIFA vai até
    // `alerta`; de 0,5 a 1,0 m o olho erra: 132 ms de atraso × 5–8 m/s, Bath 2022). No gol com checagem o replay ganha
    // até `extraGol` s (12 → 13 s; golaço 14 → 15 s).
    mesmaLinha: 0.10, alerta: 0.50, limite: 1.00, extraGol: 1.0,
  },
  // "Replay" na pausa: os últimos `segundos` (até o último corte), TV; pausa a menos de `minDepoisCorte` s de uma
  // montagem (falta, lateral...): o lance antes dela (o que parou o jogo)
  menu: { vel: 1, minDepoisCorte: 3 },
  transicao: 0.4,             // s — a faixa verde que cruza a tela na entrada e na saída do replay (CSS)
  // câmeras (m; fov vertical em graus para telas 16:9 ou mais largas: mais estreitas abrem para a mesma largura)
  // tv: a câmera de TV do jogo seguindo a BOLA gravada, antecipando pela velocidade dela `olhaFrente` s à frente no anel
  // (até `velMax` m/s; ao vivo ela antecipa pela do controlado)
  tv: { olhaFrente: 0.25, velMax: 10 },
  atras: { recuo: 13, altura: 6, lado: 0.35, ladoMax: 6, fov: 34, fovCelular: 30, mola: 5 },
  lateral: { recuo: 5, altura: 1.6, fora: 3.5, fov: 18 },
  // linha: na lateral do lado da TV, alta, no x da linha; o fov fecha no impedido e no defensor da linha (com folga)
  linha: { altura: 15, fora: 8, folga: 7, fovMin: 22, fovMax: 40 },
  // 1ª PESSOA do autor do gol (render/replay-olhos.js; PESQUISA-ESTADIO.md §13): olho = cabeça gravada + frente·`frente` +
  // cima·`cima` (o olho bruto); x/z por gaussiana σ `sigmaXZ` s presa a ≤ `prendeXZ` m do olho bruto na horizontal; y por
  // média móvel de `mediaY` s (um passo) e gaussiana σ `sigmaY` s — a cabeça do manequim sobe e desce até ±9 cm correndo e
  // o cérebro estabiliza o olhar (Pozzo & Berthoz 1991; nada de balançar no ritmo da passada) —, presa a [cabeça + yMin,
  // cabeça + yMax] e, por fim, dentro da esfera de raio `raioCabeca` em volta do centro da cabeça (o olho recua na
  // horizontal); rolagem 0.
  // Olhar: até chute − `baixaAntes` s a bola puxada `puxaAntes` para o centro da boca do gol (o autor vê o gol antes de
  // bater), sem descer mais que `arfagemAntes`° (a boca do gol no quadro também no celular deitado); de chute − baixaAntes a
  // chute + `baixaDepois`, a bola e o pé; depois a bola puxada `puxaGol` para o gol (cabeceio: a bola puxada `puxaAntes`
  // até `cabeceioOlhaGol` s antes do contato; perto do contato, `puxaCabeceio`); gaussiana σ `sigmaOlhar` s (`sigmaCabeceio`
  // no cabeceio); arfagem em [arfagem]; GIRO com limite de `giroMax` °/s no tempo do replay (ida e volta, a média) e
  // gaussiana σ `sigmaGiro` s por cima. Campo de visão HORIZONTAL `fovH`° fixo (exceção à regra do fov vertical: a faixa de
  // conforto é dada em graus horizontais); plano de recorte próximo `perto` m. 0,6× de chute − `antes` s a gol + `depois` s
  // (encolhe até chute − extras.primeiraMin). A bola some a < `bolaSome` m do olho; outro corpo a < `corpo` m da lente no
  // quadro corta o plano (fica se sobrar ≥ `sobraMin` s reais).
  primeira: {
    vel: 0.6, antes: 0.9, depois: 0.4, frente: 0.085, cima: 0.03, sigmaXZ: 0.08, mediaY: 0.33,
    prendeXZ: 0.02, yMin: -0.14, yMax: 0.16, sigmaY: 0.26, raioCabeca: 0.148, olhoHMin: 0.035, sigmaPrende: 0.4, prendeMin: 0.005, prendeAntes: 0.3,
    baixaAntes: 0.3, baixaDepois: 0.2, puxaAntes: 0.6, puxaGol: 0.35, sigmaOlhar: 0.10, sigmaCabeceio: 0.14,
    giroMax: 85, sigmaGiro: 0.05,
    arfagem: [-60, 15], arfagemAntes: -18, fovH: 90, perto: 0.10, bolaSome: 0.35, corpo: 0.3, sobraMin: 1.2,
    cabeceioOlhaGol: 0.15, puxaCabeceio: 0.5,
    // a lente a < solidoFolga m de algo sólido (o gol inteiro, as placas...) ou o próprio quadril/pernas a < proprio m dela
    // também cortam o plano (15/10: o autor que entrava no gol depois de marcar levava a lente para dentro da trave)
    solidoFolga: 0.12, proprio: 0.25,
    // m — o alvo do olhar nunca a menos disto à frente do olho na direção do gol (a bola no pé ou por cima da cabeça)
    pisoFrente: 0.6,
    // ° — antes do chute, o rumo do olhar a no máximo isto do centro da boca do gol (ela no quadro de 90°); s antes do chute
    // — o olhar desce do gol para o ponto do contato de desce[0] a desce[1] (em linha, no ângulo) e fica nele até chute + `pe`
    // (no lugar da troca seca a chute − baixaAntes); nos `desceAntes` s antes da descida, ele já vem baixando até
    // `arfagemDesce`° (a boca do gol ainda no quadro)
    golAngMax: 32, desce: [0.30, 0.04], pe: 0.05, desceAntes: 0.3, arfagemDesce: -20,
    // a GARANTIA da boca do gol no quadro (replay-olhos.js garantirGol): de chute + golDe s ao gol (e em chute − 0,5 s), o
    // centro dela a ≤ golMargem da meia tela nas duas telas; a correção dilatada por gaussiana de σ sigmaGol s
    golDe: 0.25, golMargem: 0.9, sigmaGol: 0.15,
    // σ do olhar em volta do chute: [σ s, até ± s do chute, entrando até ± s]
    sigmaChute: [0.03, 0.08, 0.25],
    // no CABECEIO, a altura do olho de chute − `antes` s a chute + `depois` s (rampas de `rampa` s) por uma gaussiana curta (σ
    // `sigma` s) do olho bruto: o olho acompanha o pulo (C3, item 14; antes ficava no fundo da cabeça e a lente perto do
    // próprio corpo tirava a 1ª pessoa de quase todo gol de cabeça)
    cabeceioY: { sigma: 0.05, antes: 0.5, depois: 0.5, rampa: 0.2 },
  },
  // VISÃO DO TREINADOR do time que marcou (render/replay-olhos.js): parte 1 = o que ele vê (olho na cabeça gravada,
  // gaussiana σ `sigmaOlho` presa a ≤ `prende` m do olho bruto; olhar a meio caminho da bola suavizada e do centro da
  // boca do gol, σ `sigmaOlhar`; teleobjetiva FIXA no plano com o quadro de `largura` m na distância do gol, fov vertical
  // em [fovMin, fovMax]; ele sai da lista de desenho), de chute − `antes` a gol + `corte`; parte 2 = corte seco para ele
  // reagindo, de gol + corte a gol + `fim`: câmera parada no gramado (z = meioZ − `recuoZ`, altura `altura`), girando por
  // gaussiana σ `sigmaGiro` para segui-lo, fov `fov`° (16:9; ×0,88 no celular), ele no terço esquerdo, a área técnica, o
  // banco e a torcida de cá atrás. Parte 2 com < `parte2Min` s sai; o plano com < `planoMin` s sai.
  treinador: {
    vel: 1, antes: 0.8, corte: 0.3, fim: 2.3, frente: 0.10, cima: 0.03, sigmaOlho: 0.1, prende: 0.04, sigmaOlhar: 0.12, puxaGol: 0.5,
    bolaNdc: 0.8, largura: 30, fovMin: 9, fovMax: 24,
    recuoZ: 0.7, altura: 1.5, fov: 30, sigmaGiro: 0.25, terco: 1 / 3, parte2Min: 0.8, planoMin: 1.0,
    dist: [4.5, 9], corpoMin: 0.6,
  },
};

// ------------------------------------------------------------------------ Comemoração do gol (render: nunca muda o hash)
// Pedido do dono de 11/10: "não tem cena de comemoração!!!". js/comemoracao.js (PURO) copia os 22 no tick do gol para um
// mundo de cena à parte e anda com a MESMA locomoção do jogo; por cima, gestos por IK e os golpes de corpo inteiro
// (joelhos, pulo, giro). A página (main.js) só SEGURA o laço antes do tick da montagem da saída (gol + 150) enquanto a
// cena e o replay rodam: a saída sai no mesmo tick, com o mesmo hash. Ordem: gol → comemoração → replay → saída de bola.
// Tempos em s desde o gol; distâncias em m. Pesquisa: PESQUISA-ESTADIO.md §10.
export const COMEMORACAO = {
  ligada: true,               // padrão (?comemoracao=0 desliga; os testes que não são dela abrem com ele)
  pularDepois: 0.5,           // s — antes disso nenhum aperto pula (o chute que fez o gol não pula a cena)
  passosCortina: 40,          // passos da simulação por quadro quando a cena é pulada antes da hora (cortina)
  rede: 1.2,                  // s — plano da rede (a câmera do gol do jogo) até o 1º corte; o "GOL!" sai no corte
  reage: 0.3,                 // s — o autor termina o chute antes de arrancar para o alvo
  velCorrida: 0.95,           // × vArrancada do autor
  parada: 1.2,                // m do alvo em que a finalização em pé começa (o autor para e vira para a torcida)
  alvoMin: 8, alvoMax: 22,    // m — o alvo mais perto a ≥ alvoMin; além de alvoMax ele vem para perto do autor
  chegadaMax: 4.3,            // s — a finalização começa mesmo sem chegar (nunca acontece com alvoMax)
  final: 1.5,                 // s de finalização (joelhos, pulo, céu, braços, giro)
  abracoAte: 6.5, abracoMin: 1.2, // s — o abraço vai até abracoAte, e dura ao menos abracoMin depois da finalização
  reacao: 1.0,                // s — plano de quem sofreu, antes do replay
  // gol da IA contra o time do humano: cena curta (EA FC: "Celebration Camera Focus" no time do usuário)
  curta: { duracao: 4.5, alvoMin: 6, alvoMax: 13, final: 0.9, reacao: 1.0 },
  // colegas: até `max` (os mais perto do alvo, a ≤ raioBusca), saindo com atraso[0] + atraso[1]·i s, para vagas a `vaga`
  // m do autor, `abertura` rad entre elas, do lado do campo
  colegas: { max: 4, raioBusca: 45, atraso: [0.35, 0.15], vaga: 0.72, abertura: 0.85, vel: 0.92, abraco: 1.3 },
  separacao: 0.5,             // m entre os centros dos corpos na cena (o jogo usa 0,6; no abraço ficam mais perto)
  sofreu: { vel: 1.3, espera: 0.8, gesto: 0.6, gestoEntra: 0.5, meio: 6 }, // anda para a saída (x = lado·meio)
  resto: { vel: 2.8, desde: 1.2, para: 10 },     // o resto do time que marcou trota até `para` m do grupo (atrás da câmera do contraplano)
  agacha: { desce: 0.3, entra: 0.5, tronco: 0.35 }, // goleiro batido e autor do gol contra: agachados
  // de joelhos: o deslize começa a `inicio` m do alvo e desacelera até parar nele (entre decel[0] e decel[1] m/s²); o
  // joelho a `joelho` m do chão (centro da junta), tronco `tronco` rad para trás, entra em `entra` s
  deslize: { inicio: 2.6, joelho: 0.065, decel: [2.5, 7], tronco: 0.32, entra: 0.28 },
  // pulo: agacha `agacha` s (desce `desce` m), estende em `estende` s, voo balístico de `altura` m (as pernas encolhem
  // `encolhe` m), aterrissa em `aterrissa` s; o giro dá uma volta inteira no voo
  pulo: { agacha: 0.2, estende: 0.1, desce: 0.14, altura: 0.5, encolhe: 0.16, aterrissa: 0.35, espera: 0.8 },
  festa: { altura: 0.13, freq: 1.8 },             // pulo do grupo no abraço (m, Hz)
  // CORTES da transmissão no gol (pedido do dono de 12/10: "quando sai gol, pode ter cenas de torcida e treinador
  // comemorando"; só a câmera e o desenho, com a opção "Cenas" e fora da cena curta; comemoracao.js planoCamera).
  // TORCIDA do time que marcou no fim do abraço — os atores e o fim da cena IGUAIS aos de sem ela —: de max(fim da
  // finalização + `depoisFinal`, fim do abraço − `max`) ao fim do abraço, só com ≥ `min` s e com a lente a ≥ `lente` m (no
  // chão) de todo ator; a câmera nos trilhos de torcida do pré-jogo do estádio (a página manda as amostras no plano:
  // js/comemoracao-cortes.js). O abraço fica ≥ `depoisFinal` s no contraplano (um plano de < 1 s é um piscar).
  torcida: { depoisFinal: 1.0, min: 0.8, max: 1.5, lente: 2.5 },
  // TREINADOR do time que marcou (o gancho tecnicos.js treinadorDoTime: a cópia dele na área técnica) por `dur` s entre o
  // abraço e a reação: ele vai para a frente da área (z ≤ `zFrente`) de frente para o campo; a câmera no gramado, a `dist` m
  // dele e `ang` graus fora da frente dele (para o meio do campo primeiro), na altura `altura`, olhando `olharY`, fov
  // vertical para 16:9 (a teleobjetiva de longe das transmissões: ele dos joelhos aos punhos no alto, também no celular),
  // chegando `avanca` m mais perto no plano; os braços entram `antes` s antes do corte (o corte pega a comemoração andando)
  // em `entra` s, socos a `socos` Hz e pulinhos de `pulo` m
  treinador: {
    dur: 1.5, zFrente: 36.2, vel: 1.3,
    camera: { dist: [6.5, 5.6, 7.4], ang: [25, 40, 12], altura: 1.5, olharY: 1.35, fov: 26, avanca: 0.4 },
    gesto: { antes: 0.5, entra: 0.3, socos: 2.0, pulo: 0.08 },
  },
  // câmera (fov vertical em graus para 16:9; o celular fecha `celular` e põe o autor no terço esquerdo)
  camera: {
    steadicam: { frente: 6.5, lado: 2.4, altura: 1.6, fov: 32, media: 0.3, rumo: 0.5 },
    contraplano: { atras: 7.5, lado: 2.5, altura: 1.3, alem: 6, olharY: 2.4, fov: 36 },
    reacao: { dist: 4.8, altura: 1.5, olharY: 0.95, fov: 30, ladoTV: 0.35 },
    celular: 0.88, terco: 1 / 3, limite: 5.5,
  },
};

// ------------------------------------------------------------------------ Cena de substituição (render: nunca muda o hash)
// Pedido do dono de 12/10: "quando tiver substituição, quero que tenha a cena de substituição, só jogador saindo e
// entrando, e embaixo, no modelo, a informação de quem entra e quem sai". js/substituicao.js (PURO) copia os 22 para um
// mundo de cena à parte (a receita da comemoração) e anda com a MESMA locomoção do jogo; a página (main.js) SEGURA o
// laço depois do passo que trouxe as trocas enquanto a cena roda (o mundo não muda: hash igual). Regra 3.3 da IFAB:
// quem sai vai pelo ponto MAIS PERTO da linha; quem entra só depois, pela linha do meio-campo, com o sinal do árbitro.
// Planos (s): SAI (câmera de ala, de fora da linha, no rosto de quem sai) → [SAI2 com 2 pares ou mais] → ENTRA (câmera
// baixa no gramado do lado de cá: o quarto árbitro com a placa, o banco ao fundo e os reservas cruzando a lateral no
// meio-campo) → corte seco para a câmera de TV. Pesquisa: PESQUISA-ESTADIO.md §11; contrato: CONTRATOS.md.
export const SUBST = {
  ligada: true,               // padrão da opção "Cena de substituição" (desligada com webdriver, ?prints=1 e ?demo=1)
  sai: 2.4,                   // s — plano de quem sai (1 par)
  sai1de2: 2.2,               // s — o 1º plano de quem sai com 2 pares ou mais
  sai2: 1.6,                  // s — o 2º plano de quem sai (o 2º par)
  entra: 2.6,                 // s — plano de quem entra (o quarto árbitro com a placa)
  sinal: 0.5,                 // s do plano ENTRA antes do 1º reserva sair (o "sinal" com a placa no alto)
  escalona: 0.35,             // s entre um reserva e o próximo
  teto: 6.5,                  // s — nenhuma cena passa disto (até 5 + 5 pares)
  velSai: 2.2,                // m/s — quem sai anda firme (IFAB 2026/27: sair em até 10 s)
  velSaiMax: 2.35,            // m/s — quem atrasou (contornou alguém parado) apressa até isto para cruzar no horário
  freioSai: 2.0,              // m/s² — freada depois de cruzar a linha (para a ~alemLinha m dela)
  velEntra: 3.2,              // m/s — quem entra trota para a vaga
  distSai: [3.0, 3.6],        // m da linha no 1º quadro do plano dele (pelo hash)
  alemLinha: 1.2,             // m além da linha em que quem sai para (e aplaude)
  preRolagem: 1.1,            // s de caminhada invisível do 1º que sai (ele já entra no plano andando a 2,2 m/s)
  arranque: 0.4,              // m que o arranque do repouso atrasa (2,2 m/s em ~1 s: a 1,5 s andou 2,9 m e não 3,3)
  quarto: { x: 0, z: 35.6 },  // o quarto árbitro com a placa, de frente para o campo
  espera: { x0: 0.7, passo: 0.8, z: 35.2 }, // reservas esperando na grama entre a lateral e as placas (x = ±(x0 + passo·k))
  cruzaX: 0.5,                // |x| do ponto em que o reserva cruza a lateral (Regra 3.3: pela linha do meio-campo)
  // outros pontos (× o lado do time; negativo = do outro lado da linha do meio, só se o outro time não troca) quando
  // alguém do jogo está parado a < cruzaFolga m do x (o cobrador do lateral no meio-campo)
  cruzaOpcoes: [0.5, 0.2, 0.85, -0.2, -0.5, -0.85], cruzaFolga: 0.85,
  // câmera de ala do plano SAI: altura, lado (m ao longo da linha a partir do ponto de saída), fora (m para fora da
  // linha, antes das placas) e fov (vertical, graus, para 16:9) que enquadra o corpo inteiro na distância de 7 m
  // (longe/foraMax: a 2ª grade, quando nenhuma da 1ª fica a ≥ lenteMin + 0,5 m de todos)
  camSai: { altura: 1.5, lado: [5, 7], fora: [1.5, 2.5], fov: 22, longe: [8, 9, 10, 4], foraMax: 3.2 },
  // câmera do plano ENTRA: no gramado do lado de cá, do lado contrário ao x da vaga, olhando o quarto árbitro
  camEntra: { x: 5, y: 1.4, z: 28, alvo: [0, 1.5, 35], fov: 26 },
  // enquadramento: os pés acima da faixa embaixo (fração da altura do quadro a partir de baixo) e a cabeça no alto
  pes: 0.27, cabeca: 0.92,
  lenteMin: 2.5,              // m — nenhum ator mais perto da lente que isto
  separacao: 0.55,            // m entre os centros dos corpos na cena (a comemoração usa 0,5; a régua do teste é 0,5)
  golRaio: 4.6,               // m do meio da linha de fundo: ninguém sai pela boca do gol (nem pela rede)
  golFolga: 0.15,             // m — quem sai pela linha de fundo perto do gol passa a golRaio + golFolga (o ruído do passo
                              // nunca o põe na boca do gol)
  pularDepois: 0.5,           // s — antes disso nenhum aperto pula
  placaTroca: 0.8,            // s — a placa passa de par em par (o do humano primeiro)
  aplauso: { freq: 2.4, entra: 0.3 }, // palmas de quem sai ao cruzar a linha (Hz; s para os braços subirem)
  idQuarto: 203,              // id do quarto árbitro (200–202: os árbitros do pré-jogo)
  // faixa ENTRA/SAI: ≥ min s na tela (mesmo com a cena pulada), porPar s por par (porParMuitos com 4 pares ou mais),
  // teto s, fade s
  faixa: { min: 4.0, porPar: 2.5, porParMuitos: 1.8, teto: 10, fade: 0.25 },
};

// Estádio (só desenho: nada da simulação usa). O TÚNEL por onde os times entram (o pré-jogo usa) fica no meio da
// arquibancada do lado de cá (z +, a da câmera de TV): a boca na frente dela (z = 44,5), 7 m de largura e 3,2 m de
// altura, e o corredor entra 12 m por baixo das cadeiras. Os BANCOS DE RESERVAS ficam na frente da arquibancada, atrás
// das placas, um de cada lado do túnel (x de ±5 a ±17).
export const ESTADIO = {
  tunel: { x: 0, z: 44.5, largura: 7, altura: 3.2, profundidade: 12, laje: 0.5 },
  bancos: { x: [5, 17], z: [41, 43.6], altura: 2.3 },
};
// ÁREA TÉCNICA (IFAB, Regra 1, "The Technical Area"; pedido do dono de 12/10: "quero a área técnica e o treinador"): vai
// 1 m além de cada lado dos assentos e, para a frente, até 1 m da linha lateral; demarcada, com linha da largura das
// outras (≤ 12 cm). Aqui: x de ±(bancos − 1) a ±(bancos + 1), a frente em z = meioZ + 1 (a borda de fora da linha) e o
// fundo encostado nas placas (z = placas − 0,3: a folga de estadio-forma.js solidoEm). Linha contínua (a Lei não diz o
// estilo; a Bundesliga usa um retângulo de giz), para dentro da área, nos 3 lados abertos (o 4º são as placas e o banco).
// O mandante (time 0) fica no banco de x < 0; o visitante, no de x > 0 (como as colunas do cortejo). Derivada, não digitada.
ESTADIO.areaTecnica = {
  x: [ESTADIO.bancos.x[0] - 1, ESTADIO.bancos.x[1] + 1],
  z: [CAMPO.meioZ + 1, CAMPO.meioZ + CAMPO.entorno - 0.3],
  linha: CAMPO.linha,
};

// ------------------------------------------------------------------------ Treinadores (render: nunca muda o hash)
// Os dois treinadores FICTÍCIOS em pé na área técnica (js/tecnicos.js, PURO): andam com a locomoção do jogo num mundo à
// parte, olham a bola, gesticulam por IK (os gestos da comemoração) e reagem ao jogo (instruem, aplaudem, reclamam,
// lamentam, comemoram o gol do time e sentem o gol sofrido). Pesquisa: PESQUISA-ESTADIO.md §12 (Smith & Cushion 2006:
// o silêncio é a maior categoria, ~40%; Copa 2022: 2,03 gestos táticos/min × 0,73 emocionais). Tempos em s; m; m/s.
export const TECNICOS = {
  ids: [210, 211],            // 200–203 são os árbitros
  estatura: [1.80, 1.76],     // m (nominal: o manequim é o mesmo dos jogadores, como a altura deles)
  // base: centro do corpo em z; em x, o centro do banco + `segue`·(bola.x − centro), preso em |x| ∈ xLim; o alvo vai por
  // mola crítica de `tau` s
  zBase: 36.2, segue: 0.3, xLim: [4.6, 17.4], tau: 1.5,
  // recuo (não tapar a TV): a bola prevista daqui a `previsao` s em z ≥ zBola a ≤ dx m em x dele, ou lateral/falta/
  // escanteio do lado de cá a ≤ `parada` m → z = `z` (1,85 m de corpo em z 39,2 não cruza o raio da TV do celular — 46 m
  // atrás do foco, 12,3 m de altura — nem com a bola na linha: z ≥ 39,14 m; tools/teste-tecnicos.mjs T11)
  recuo: { z: 39.2, previsao: 1.5, zBola: 24, dx: 16, parada: 18, segura: 1.2 },
  // velocidades: anda (≤ 1,4 m/s, ≤ 1,5 m/s²), recua de costas (≤ 2), comemora/esquiva (≤ 3, ≤ 6 m/s²)
  vel: { anda: 1.35, acel: 1.25, recua: 2.0, rapido: 3.0, acelRapida: 5.5, ganho: 1.6, freiaBorda: 2.5 },
  // margem do centro do corpo dentro da área em z e em x (os pés ficam a ≤ ~0,3 m do centro andando de lado; a régua
  // dos pés é 0,15 m); o recuo (z 39,2) cabe na de z
  margem: 0.5, margemX: 0.55,
  // m — o pé no ar pousa a pelo menos isto das bordas da área (tecnicos.js pousoNaArea; a régua do T2 é 0,15 m)
  margemPe: 0.2,
  // esquiva (tecnicos.js esquivar): o caminho previsto da bola (rolagem exata de bola.js) a < `raio` m no próximo `janela` s
  // ou o de um jogador (por `prevJogador` s, com a curva que ele vem fazendo — até `ladoMax` m/s² de lado —, o raio `jogador`
  // crescendo ½·`curva`·t², até + curvaMax: ele pode virar diferente) → vai para o lugar da área com a maior folga até
  // todos (contada até `folga` m; − `tv` com o caminho ou o lugar a < `tvX` m do x da bola perto da linha de cá, antes do
  // recuo: o raio da TV); os lugares da esquiva a mais `borda` m dos lados e da frente da área (o pé da disparada)
  esquiva: { raio: 0.75, janela: 1.0, alturaMax: 2.3, jogador: 1.6, prevJogador: 2.0, curva: 1.5, curvaMax: 1.0, folga: 1.2, tv: 0.5, tvX: 0.7, ladoMax: 6, borda: 0.35 },
  // olhar: a cabeça segue a bola até `cabecaMax` rad do tronco; o tronco vem atrás (mola `tronco` s, até `troncoMax` rad
  // do quadril); o corpo de frente para o campo, virando até `corpoMax` rad para o lado da bola
  olhar: { cabecaMax: 1.22, tronco: 0.8, troncoMax: 0.6, corpoMax: 0.75, tau: 0.12, virarAnda: 0.7 },
  mistura: 0.35,              // s — toda troca de gesto mistura as juntas (smoothstep)
  maoPico: 6.5,               // m/s — o pico da mão na troca comum: a mistura cresce com a distância (1,5·d/maoPico)
  // m/s — o pico da mão nas reações ao gol (comemora/sofreu: explosivas; das costas para o soco no ar) e m — a rede de
  // segurança: a mão nunca anda mais que isto num passo (o corpo, a torção e o gesto juntos; T5: ≤ 0,15)
  maoPicoGol: 7.5, maoPassoMax: 0.14,
  arcoMao: 0.25,              // m — a mão que iria pela cabeça na troca comum passa pela frente (o arco no meio dela)
  misturaGol: 0.2,            // s — o gol sofrido: as mãos vão para a cabeça (a comemoração usa comemora.sobe)
  misturaAgacha: 0.7,         // s — agachar e levantar (o corpo inteiro desce 0,3 m; as mãos vão junto)
  maoVel: [4, 7],             // m/s — teto da mão fora / dentro da comemoração
  // estados (durações em s, [mín, máx] sorteadas por hash01 no rng.js)
  postura: [6, 15], agachado: [2, 4], chanceAgachado: 0.08,
  anda: { cada: [20, 40], dist: [2, 5] },
  // instrui: na perda (chancePerda, em reage s), defendendo no próprio campo há > defendendo s, bola parada a favor no
  // ataque, lateral do lado dele e o time no terço final (chanceTerco por s); ≤ 1 a cada `intervalo` s
  instrui: { dura: [2.2, 3.2], reage: [0.3, 1.0], chancePerda: 0.6, intervalo: 12, defendendo: 6, construindo: 10, conchaDura: 1.0, terco: 17.5, chanceTerco: 0.25 },
  // aplaude: desarme do time (chance), defesa do goleiro, chute no alvo; incentivo: a bola recuperada (chanceRecupera) e
  // `passes` passes certos seguidos (chancePasses); ≥ `intervalo` s entre um e outro
  aplaude: { dura: [1.5, 2.0], freq: 2.5, intervalo: 5, chance: 0.85, chanceRecupera: 0.45, passes: 4, chancePasses: 0.7 },
  tensao: 22,                 // m do gol de lá: lance de perigo do time (sem palmas: ele olha a chance)
  reclama: { dura: [1.5, 2.5] },
  lamenta: { dura: [1.5, 2.5], janela: 2.5 },
  // comemora: a reação começa em `comeca` s do gol; a mão passa do topo da cabeça em `cruza` s do gol (de qualquer gesto: a
  // mistura das mãos encurta ou espera; T7: 0,25–0,40)
  comemora: { comeca: [0.2, 0.23], cruza: [0.28, 0.36], dura: [4, 6], sobe: 0.2, levanta: 0.3, corre: [3, 6], socos: 2.0, pulo: 0.08, palmas: 2.5 },
  sofreu: { comeca: [0.25, 0.3], cabeca: [2, 3], depois: 2, vamos: 1.5 },
  intervalo: { dura: [2, 3] },
  // variantes de cada gesto (nomes para os testes; a ordem é a do sorteio)
  variantes: {
    observa: ['cruzados', 'cintura', 'queixo', 'costas', 'agachado'],
    instrui: ['aponta', 'concha', 'sobe', 'calma', 'gira'],
    aplaude: ['peito', 'cima', 'joinha'],
    reclama: ['abertos', 'cabecaAbre', 'pulso'],
    lamenta: ['cabeca', 'rosto', 'nuca'],
    comemora: ['socos', 'pulinhos', 'punho'],
    sofreu: ['cabecaCosta', 'cabecaAgacha', 'cabecaCruza'],
  },
};

// ------------------------------------------------------------------- Disputa de pênaltis (modo Pênaltis 3D, 15/10)
// IFAB Regra 10 ("tiros do ponto penal"): todos num gol só, 5 cobranças alternadas por time (acaba antes quando um não
// alcança mais o outro), empatou → alternadas até um converter e o outro não com o mesmo número de cobranças; cada jogador
// só bate de novo depois de todos do time; quem começa e o gol, pela moeda (m.rng). Os que esperam ficam no círculo central;
// o goleiro do time que bate, na linha de fundo onde ela encontra a linha da área (fora dela). Puro: js/disputa.js (a mesma
// cobrança de pênalti da partida: partida.js prepararPenalti/cobrar). Tempos em s; m; m/s.
export const DISPUTA = {
  cobrancas: 5,                 // por time antes das alternadas (Regra 10)
  // o cobrador entra (corte) a `dist` m atrás da marca e `lado` m do meio, e anda até a bola: `vel` m/s, freando a
  // `freio` m/s² (o pedido cai como √(2·freio·d)); chegou a ≤ `chegou` m (ou passou de `max` s): a cobrança é montada
  caminhada: { dist: 5.0, lado: 1.3, vel: 2.5, freio: 1.8, chegou: 0.07, max: 5 },
  esperaHumano: 3,              // s a mais que PARTIDA.cobrancaHumanoMax para o humano bater (depois a IA bate por ele)
  pronta: 0.9,                  // s da montagem até o apito (na partida, PARTIDA.montagemPor.penalti: lá ninguém andou até a bola)
  // força da cobrança da IA (o sorteio de PARTIDA.penaltiIA.forca levado a esta faixa): com a da partida (0,62–0,9: 25–29
  // m/s, a bola alta no canto) o goleiro da disputa defendia 6% e o humano que acertava o lado quase nunca chegava; com
  // 0,35–0,65 (~22 m/s, a do canhão da partida, teste-faltas C) a IA converte ~78% (real: ~70–76%), defesa ~8%, fora ~13%
  // (teste-disputa D; a bola espalmada que entra é gol — Regra 10)
  forcaIA: [0.35, 0.65],
  // fim da cobrança (Regra 10: a bola parou, saiu ou não pode mais entrar): gol; o goleiro com ela nas mãos; fora do campo;
  // voltando do gol (≥ `volta` m/s, a ≥ `longe` m da linha) depois de tocar o goleiro ou a trave; parada (< `parada` m/s no
  // chão, depois de `minimo` s); ou `max` s depois do chute. Voltando ou parada, só acaba se a física da bola sem ninguém
  // no caminho (`previsao` s) não cruza a linha entre as traves e, voltando, não passa a < `alcanceGoleiro` m (abaixo de
  // `alturaGoleiro` m) do goleiro — no corpo dele ela ainda desvia para dentro (revisão de 16/10: a bola na trave que voltava
  // pela boca do gol era dada como perdida e entrava depois, no goleiro)
  fimChute: { volta: 0.3, longe: 0.6, parada: 0.5, minimo: 0.35, max: 4.5, previsao: 1.5, alcanceGoleiro: 1.2, alturaGoleiro: 2.2 },
  // Regra 14 (vale na Regra 10): o goleiro que defende fica NA linha do gol até o chute — o centro a `goleiroLinha` m dela
  // (um pé sobre a linha de 0,12 m). Na partida a parede o deixa a até 0,6 m e a IA dele vai para a bissetriz a 1,2–2,1 m
  // (ficava a ~0,6 m em toda cobrança da disputa; só a disputa muda: partida.js restricaoPenalti, goleiro.js)
  goleiroLinha: 0.1,
  // o goleiro lê a cavadinha repetida: com `n` cavadinhas nas últimas `ultimas` cobranças do time que bate, ele fica no meio
  // com a chance meio[n − 1] (sem nenhuma, a da partida: GOLEIRO.penalti.palpite, 12%) — sem isso a cavadinha repetida do
  // humano convertia ~93% sem risco, contra ~76% do chute no canto (revisão de 16/10)
  leituraCavadinha: { ultimas: 3, meio: [0.3, 0.45, 0.55] },
  reacao: { gol: 2.0, erro: 1.9, trote: 3.0, anda: 1.3 }, // s da reação (e m/s do cobrador voltando ao círculo)
  // círculo central: as duas filas de frente para o gol (o time que começa mais perto), `passo` m entre os jogadores
  circulo: { x: [1.7, 0.1], passo: 0.95 },
  esquina: 0.9,                 // m além da linha da área (o goleiro do time que bate, na linha de fundo)
};

// ------------------------------------------------------------------- Cobranças com corrida (item 70, P1; js/corrida.js)
// O cobrador do pênalti, do escanteio, do tiro de meta e do tiro livre (direto e indireto) sai de um PONTO DE PARTIDA atrás
// da bola e corre até ela pela locomoção do jogo (j.guia → passoCorpo/passoPassada); o contato é o toque de ação de sempre,
// com o pé de apoio plantado ao lado da bola. Contrato "Cobranças com corrida (item 70, P1)" no CONTRATOS.md; pesquisa em
// PESQUISA-ETAPA4.md §16. A saída de bola e o lateral não mudam.
//  - perfis (por tipo; cada jogador tem a SUA corrida dentro das faixas, pelo id — sem sorteio): dist = m da bola ao ponto
//    de partida; ang = graus fora do eixo da cobrança, para o lado do pé de apoio; vel = m/s pedidos na chegada.
//    Pênalti 4–5 m a 25–35° (Scurr & Hall 2009: ângulo escolhido 30,3 ± 15,2°, 3–5 passadas; Isokawa & Lees 1988: 30–45°
//    o melhor; Lees et al. 2010: 3 m dão 3–5 passos) a 3,6–4,4 m/s (Kellis & Katis 2007, Lees et al.: ~3–4 m/s). O tiro
//    livre com o chute a gol corre como o pênalti; o de passe/lançamento, mais curto. Escanteio 2,5–4 m. Tiro de meta: 4–5,5 m
//    no longo (o goleiro não sai de dentro do gol: a distância encolhe até o ponto ficar `linhaGol` m à frente da linha) e
//    2,5–3 m no curto (o 1,5 m do plano daria ~1,2 m de corrida: 2–3 passos ainda).
//  - apoio: o pé de apoio plantado `lado` m ao lado do centro da bola e `atras` m atrás (Scurr & Hall 2009: 32,7 ± 7 cm ao
//    lado e 9,7 ± 8,1 cm atrás no ângulo escolhido; Hay 1993 em Kellis & Katis 2007: 5–28 cm ao lado, 5–10 cm atrás).
//  - velMin/velMax: a faixa da velocidade da regulagem da passada (o regulador escolhe quantas passadas faltam para o pé de
//    apoio pousar no ponto, com a velocidade mais perto da do perfil, dentro dela); `planta` m: o pé de apoio pousado a até
//    isto do ponto conta como o apoio da batida; `max` s além da corrida prevista: o contato sai de qualquer jeito (trava
//    proibida); `pousoUltimo` s: na última passada o pouso do pé de apoio é ajustado (corrida.js saidaCorrida) até isto antes.
//  - vooMin (01/11): a regulagem estica só o VOO (os dois pés no ar; o apoio no ritmo natural: jogador.js passoPassada
//    ritmoVoo) e nunca abaixo disto × o ritmo natural — antes o ritmo da passada inteira ia a 0,8× e o pé de apoio da penúltima
//    passada ficava no chão com o corpo a ~4,8 m/s (o quadril caía até 0,29 m abaixo da altura da corrida; teste-corrida-cobranca
//    C11). Corrida de aproximação real: a última passada um pouco mais longa (Lees & Nolan 2002, em Lees et al. 2010) e o centro
//    de massa baixando ~7 cm no apoio (Lee & Farley 1998). `trocaPe`: no começo, parado com os dois pés no chão e a fase perto de
//    um inteiro, a regulagem escolhe o pé que sai primeiro (a fase + 1: o desenho parado é o mesmo).
//  - escanteio: na corrida, quem ataca a zona espera no lugar dele, sem correr (bolas-paradas.js; `zonaAntes` = 0: a arrancada
//    é no chute, como antes); a IA começa a corrida antes (a previsão da corrida), para a bola rolar no tempo de hoje.
export const CORRIDA_COBRANCA = {
  tipos: ['penalti', 'escanteio', 'tiroDeMeta', 'tiroLivre'],
  perfis: {
    penalti: { dist: [4.0, 5.0], ang: [25, 35], vel: [3.6, 4.4] },
    tiroLivreChute: { dist: [4.0, 5.0], ang: [25, 35], vel: [3.6, 4.4] },
    tiroLivrePasse: { dist: [2.6, 3.2], ang: [20, 30], vel: [3.0, 3.6] },
    escanteio: { dist: [2.5, 4.0], ang: [25, 40], vel: [3.2, 4.0] },
    tiroDeMetaLongo: { dist: [4.0, 5.5], ang: [30, 40], vel: [3.6, 4.4] },
    tiroDeMetaCurto: { dist: [2.5, 3.0], ang: [20, 30], vel: [2.8, 3.3] },
    // os estilos do pênalti (item 70, P2; ESTILO_PENALTI): só o cobrador da IA sai do ponto de partida do estilo dele — o da
    // pessoa (e da demo) sai do ponto do pênalti normal (o estilo se escolhe no soltar do CHUTE ou na corrida) e o estilo muda
    // a velocidade, a paradinha, o pulinho e o chute. Forte: mais longa e mais rápida (4,2–4,6 m/s: com 4,4–4,8 o quadril da
    // corrida ia ao limite do C11, 0,12 m — a corrida do jogo a 4,5–5 m/s desce até 0,128 no p90); colocado: curta e mais
    // lenta (Lees et al. 2010: a velocidade da corrida é a escolha do jogador); paradinha e pulinho: a aproximação mais lenta de
    // quem olha o goleiro (Noël, van der Kamp & Klatt 2021: a fluidez da corrida, de parada a fluida, é um dos sinais da
    // estratégia que depende do goleiro)
    penaltiForte: { dist: [5.0, 6.0], ang: [20, 30], vel: [4.2, 4.6] },
    penaltiColocado: { dist: [3.0, 3.8], ang: [30, 40], vel: [3.0, 3.4] },
    penaltiParadinha: { dist: [3.6, 4.4], ang: [25, 35], vel: [3.3, 3.7] },
    penaltiPulinho: { dist: [3.5, 4.5], ang: [25, 35], vel: [2.8, 3.2] },
  },
  apoio: { lado: 0.3, atras: 0.08 },
  velMin: 2.6, velMax: 4.9,
  planta: 0.6,
  linhaGol: 0.6,                // m à frente da linha do gol, no mínimo (tiro de meta)
  borda: 1.0,                   // m antes das placas (o entorno do campo)
  max: 1.5,
  pousoUltimo: 0.4,
  acelUsa: 0.7,                 // × a aceleração (e a freada) do jogador que a regulagem conta (a locomoção chega com folga)
  velVaria: 0.15,               // a regulagem procura a velocidade de cruzeiro a até ±15% da do perfil...
  ritmo: [0.8, 1.2],            // ...e o ritmo da passada a até isto × o natural daquela velocidade (fora: mal visto)
  vooMin: 0.8,                  // ...e o do VOO (o apoio fica no natural) a pelo menos isto × o natural (vooMin acima)
  trocaPe: 0.1,                 // |sen π·fase| até onde o começo da corrida escolhe o pé que sai primeiro (corrida.js iniciarCorrida)
  paradoMax: 0.5,               // m/s — a corrida só começa com o cobrador abaixo disto (a trombada enquanto espera: partida.js cobrar)
  // (0,35 dava 11,8% de gols no canhão de escanteios do teste-bolas-paradas, main 6,3%; 0,15, 5,8%; 331 escanteios. 31/10: no
  // canhão de escanteios do teste-goleiro-realista — estados do MEIO da partida, sementes 1001–1008 e 2001–2008 — com 0,15
  // era 11,2% (57 de 507) × main 5,1% (22 de 435): quem ataca a zona chegava ao chute já andando, à frente da marcação; com
  // 0, 6,9% (33 de 480). Abaixo de ~0,12 ninguém sai do lugar (o ponto fica a menos de IA.modos.pressa.retoma): não há meio
  // termo que mostre a saída sem a vantagem)
  zonaAntes: 0,
  folgaZona: 0.25,              // s — a IA começa a corrida se quem está no raio sai dele até o fim dela com esta folga
};

// ------------------------------------------------------------------- Estilos de pênalti (item 70, P2; js/corrida.js)
// Contrato "Estilos de pênalti (item 70, P2)" no CONTRATOS.md; pesquisa em PESQUISA-ETAPA4.md §17; teste
// tools/teste-estilos-penalti.mjs. O pênalti ganha jeitos de bater (aval do dono, 31/10, com as escolhas recomendadas do
// "Depende do dono" 12 — os comandos como no EA FC, a paradinha depois da corrida impossível por construção, o rendimento
// realista, o goleiro na linha até o chute também na partida, a cavadinha de hoje):
//  - normal (a corrida da P1); forte (CORRER segurado no soltar do CHUTE: a corrida longa e rápida e o chute mais forte —
//    `forte.forca` do que falta da força até 1 a mais; o erro da força maior, ACOES.chute.forcaMaxErro, já vem com ela:
//    `forte.erro` 1); colocado (MOD — no controle, RB na cobrança do pênalti —: a corrida curta e o chute colocado de sempre,
//    ACOES.chute.colocado*, com o erro × `colocado.erro`: o colocado erra 0,6 × 1,35 ≈ 0,8 do chute normal — sem isso ele
//    convertia 84,8% contra 76,9% do normal, 2,5% para fora); cavadinha (o 2º aperto do CHUTE antes de o 1º tocar na bola,
//    como antes, a regra escrita do dono);
//  - paradinha (PARADINHA: LT do controle na cobrança, F no teclado, o botão de toque PARADINHA): a corrida freia até ficar
//    abaixo de `paradinha.abaixo` m/s com o corpo a `pausaEm` m do meio do apoio do pé de apoio — sempre ANTES do último
//    apoio: a finta depois da corrida (Regra 14: amarelo + tiro livre indireto) nunca acontece, por construção —, fica
//    `tPausa` s a `vPausa` m/s e retoma a `vRetoma` m/s pela regulagem da passada até o pé de apoio pousar ao lado da bola.
//    Na freada e na pausa os passos ficam curtos e rápidos (o ritmo do começo da freada × `ritmo`; com os dois pés no chão,
//    o de trás sai em `saiPe` s: o quadril não afunda entre dois pés plantados longe); antes da freada a passada vai no ritmo
//    da regulagem (o 1º apoio da arrancada curto, como na corrida normal); a retomada espera o pé de apoio no chão com ≥
//    `faseRetoma` da fase até o próximo pouso dele (o pé que bate sai primeiro: dois passos até o último apoio) — até
//    `esperaApoio` s;
//  - pulinho (PULINHO: LB do controle na cobrança, a barra de espaço, o botão de toque PULINHO): no penúltimo apoio (o do pé
//    que bate) o pé sai do chão cedo — a carga desta passada é `pulinho.carga` (jogador.js passoPassada: sai em 2·carga da
//    fase) — e os dois pés ficam no ar até o pé de apoio pousar ao lado da bola (≥ `voo` s: o RITMO é lógica); o salto
//    (`pulinho.altura` m) é só desenho (anim.js alturaPulinho);
//  - paradinha e pulinho são da estratégia que DEPENDE do goleiro (van der Kamp 2006): o cobrador olha o goleiro na corrida.
//    O da IA LÊ o goleiro que se comprometeu (o da IA que saiu cedo; o da pessoa que escolheu um lado com o analógico antes
//    do pé de apoio do cobrador pousar) e vai ao canto oposto — no lado aberto, a `leitura.canto` m do meio — com a chance da
//    rampa `leitura.tempo` (van der Kamp 2006: com o goleiro saindo ~400 ms antes do contato quase sempre certo; 150 ms, o
//    acaso), errando mais quando a leitura é tarde (o erro × 1 + `leitura.erroTarde` × (1 − a rampa)); sem goleiro para ler
//    (o que espera), bate o canto que já tinha com o erro × `leitura.semLeitura` (Noël, van der Kamp & Klatt 2021, 395
//    cobranças de Copa e Euro: quem depende do goleiro converte 81,8% contra o que sai cedo e 63,6% contra o que espera; quem
//    não depende, 60,0% e 79,7%). A pessoa lê com os olhos: na paradinha e no pulinho o analógico mira até o pé de apoio
//    pousar, e a troca de canto tarde erra mais (a mesma rampa). A corrida que espera chuta `kd.forca` × a força;
//  - a IA tem um estilo por jogador (`ia.pesos` pelo id: o preferido, corrida.js estiloPreferido) e o usa com a chance
//    `ia.fiel` (o resto, normal) — um sorteio do m.rng na montagem (determinístico);
//  - o goleiro da IA tem uma paciência pelo id (`goleiro.paciencia`); na montagem sorteia (m.rng) se sai CEDO (a chance pela
//    paciência, `goleiro.cedo`: ~34% na média — Noël et al. 2021: 33,9% dos goleiros saem ≥ 200 ms antes do contato) e quando
//    (`goleiro.antes` s antes do contato previsto); saindo, ele dá o passo para o lado escolhido NA linha (`goleiro.passo` m)
//    e, no lado certo, o tempo adiantado (até `goleiro.ganhoMax` s) soma no tempo para se mexer e dá `goleiro.ganho` × ele
//    no logit da defesa; o goleiro que espera, `goleiro.espera` no logit (a calibração: o normal ~77% de gol com o goleiro
//    NA linha — antes, na partida, a parede o deixava a 0,6 m dela). Ele fica na linha até o chute (Regra 14) também na
//    partida (DISPUTA.goleiroLinha, a mesma da disputa).
export const ESTILO_PENALTI = {
  estilos: ['normal', 'forte', 'colocado', 'paradinha', 'pulinho', 'cavadinha'],
  perfil: { forte: 'penaltiForte', colocado: 'penaltiColocado', paradinha: 'penaltiParadinha', pulinho: 'penaltiPulinho' },
  forte: { forca: 0.5, erro: 1.0 },
  colocado: { erro: 1.35 },
  paradinha: { pausaEm: [1.5, 1.8], abaixo: 1.0, vPausa: 0.45, tPausa: [0.12, 0.2], vRetoma: [2.9, 3.3], freio: 3.5, folgaFreio: 0.1, esperaApoio: 0.4, faseRetoma: 1.5, saiPe: 0.05, ritmo: 1.3 },
  pulinho: { carga: 0.15, voo: 0.18, altura: [0.1, 0.14] },
  kd: { forca: 0.94 },
  leitura: { tempo: [0.15, 0.4], erroTarde: 0.5, semLeitura: 1.45, canto: 2.0 },
  ia: { pesos: [['normal', 0.36], ['forte', 0.18], ['colocado', 0.18], ['paradinha', 0.14], ['pulinho', 0.14]], fiel: 0.75 },
  goleiro: { paciencia: [0.15, 0.95], cedo: [0.6, 0.1], antes: [0.3, 0.6], passo: 0.5, ganho: 3.5, ganhoMax: 0.4, espera: -0.5 },
};

// ------------------------------------------------------------------- Modo Livre (dono, 16/10; js/livre.js, CONTRATOS.md)
// (o porquê de cada número: o cabeçalho do livre.js e o teste-livre)
export const LIVRE = {
  linhaMax: 10, padrao: { linha: [4, 4], goleiro: [true, true] }, relogioMin: 1e6,
  prioridade: [['ZAG'], ['ATA', 'SA'], ['VOL', 'MC', 'MEI'], ['PE', 'ME'], ['ZAG'], ['PD', 'MD'], ['VOL', 'MC', 'MEI'], ['LE', 'ADE'], ['LD', 'ADD']],
  saidaDist: 20, compressao: { nCheio: 10, kx: 0.35, kz: 0.45, bola: 0.5 }, pressaoAlta: 7, linhaSemDefesa: 11, afastar: 1.2,
};
