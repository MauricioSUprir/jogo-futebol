// Partida 11×11 (Etapa 3): criação dos dois times pelo elenco e pela formação, relógio com 2
// tempos, saída de bola, lateral, escanteio e tiro de meta SIMPLIFICADOS (a regra IFAB completa é
// da Etapa 4), gol, intervalo com troca de lado, fim, substituição na parada e a edição do time como
// ENTRADA do passo. Puro: sem three.js nem DOM; só MD e m.rng. Plano 1.4.6, 3.1–3.4 e 3.6;
// constantes em config.js PARTIDA.
//
// Estado (só existe na partida; o treino não tem m.times nem m.partida):
//  m.partida = {estado: 'jogo'|'parada'|'gol'|'intervalo'|'fim', tempo: 1|2 (3|4: a prorrogação), tick0Tempo, ticksPorTempo,
//               saidaInicial: 0|1, iaClassica, desde (tick do estado), ultimoTime / ultimoId / ultimoTick
//               (último toque na bola: decide o recomeço), golTime (quem marcou o último gol),
//               mataMata? {diferenca, prorrogacao, fora?} (itens 36 e 37: o jogo que não pode acabar empatado — só com a opção;
//               seguinte: 'prorrogacao' | 'penaltis' | null na pausa depois do 2º tempo e do 1º da prorrogação; saidaProrrog)}
// Mata-mata (itens 36 e 37; IFAB Regras 7, 10 e 3; contrato "Prorrogação e pênaltis no jogo"): com criarPartida({mataMata}), o
// empate no apito do 2º tempo (placar[0] − placar[1] === diferenca: 0 no jogo único, o agregado na volta) vai à prorrogação —
// 2 tempos de 15 minutos de jogo (ticksDaProrrogacao: 1/3 do tempo normal), a moeda da saída (Regra 8), troca de lado no
// intervalo curto dela, +1 substituição e +1 parada (Regra 3) — e, empatado de novo (ou sem prorrogação: o modo do TM que vai
// direto aos pênaltis), à disputa de pênaltis NO MESMO MUNDO (disputa.js iniciarDisputaNoJogo, pelo gancho ganchosDisputa:
// só quem está em campo, o time com mais jogadores reduz). Sem a opção nada disso existe (o jogo de sempre, bit a bit).
//  m.parada  = null | {tipo: 'saida'|'lateral'|'escanteio'|'tiroDeMeta'|'tiroLivre', time (quem cobra), x, z (ponto),
//               cobrador: id | null (null = bola morta, antes da montagem: ninguém toca nela), inicio (tick
//               em que a bola morreu), desde (tick da montagem), pronta (tick em que pode cobrar), atraso
//               (ticks que a IA espera depois de pronta, sorteados pelo m.rng), rolou: bool, raio (m dos
//               adversários; 'area' = fora da área), papel (papel do cobrador antes da cobrança), levado (m
//               que o cobrador foi levado até o ponto)}
//  Enquanto m.parada existe e rolou === false, só o cobrador toca a bola (ganchos do sim.js).
//
// Recomeços (plano 3.3), todos com a bola morta 1 s (foraEspera) ou 2,5 s (gol) antes da montagem:
//  - saída: todos levados às posições de saída, cada um no seu campo, adversários fora do círculo
//    (corte de câmera); o cobrador (ATA/SA) toca curto para trás;
//  - lateral (Regra 15; lateral.js): o time que NÃO tocou por último; cobra o jogador de linha mais perto (o lateral/ala
//    com vantagem), com o pé sobre a linha e a bola nas duas mãos atrás da cabeça; 3 opções marcadas; adversários a 2 m;
//  - escanteio: bola na linha de fundo com o último toque de quem defende; cobra quem cruza melhor;
//    adversários a ≥ 9,15 m; a IA cruza (o lançamento vira cruzamento pela zona, acoes.js);
//  - tiro de meta (Regra 16): a bola no chão dentro da pequena área, o goleiro cobra com o pé (curto para um zagueiro
//    aberto ou longo); adversários fora da área até a bola rolar;
//  - tiro livre indireto (Etapa 4, impedimento — impedimento.js): do outro time no ponto em que o impedido
//    tocou a bola; o de linha mais perto cobra com passe (nunca para quem está impedido); adversários a 9,15 m.
// Acréscimos (Regra 7.3): anunciados no fim do tempo regulamentar (PARTIDA.acrescimos), o tempo acaba depois deles.
// Faltas (Etapa 4, faltas.js; Regra 12): vantagem clara, tiro livre DIRETO no ponto ou pênalti (Regra 14: todos fora da
// área e da meia-lua, o goleiro na linha escolhendo o lado antes do chute); cartões (2º amarelo = vermelho) e expulsão
// (o expulso sai do campo e fica na vaga como buraco).
// O cobrador é levado ao ponto na montagem e fica parado (papel 'parado': a simulação não o move)
// até cobrar; a cobrança é a ação de verdade (acoes.js executarAcao, a mesma do jogo). A IA cobra em
// 0,6–1,4 s depois de pronta; o humano tem até 6 s desde a bola morta, depois a IA cobra por ele.
// Cobranças com corrida (item 70, P1; corrida.js): no pênalti, no escanteio, no tiro de meta e no tiro livre o
// cobrador espera no PONTO DE PARTIDA da corrida; o pedido (da pessoa ou da IA) começa a corrida pela locomoção
// (j.guia) e o contato sai no passo, com o pé de apoio ao lado da bola; a IA começa antes, para a bola rolar na
// hora de sempre.
// Quem está dentro do raio sai andando (até PARTIDA.empurrao m/s) e ninguém entra até a bola rolar:
// a parede (paredeParada, chamada pelo sim.js antes de passoCorpo) só muda o PEDIDO de movimento, pela
// locomoção, e nunca a posição do corpo (os pés seguem pela passada). Nenhuma parada passa de
// PARTIDA.paradaMax (8 s).

import { PARTIDA, DIFICULDADE, PASSO, CAMPO, BOLA, PASSADA, JOGADOR, ACOES, BOTAO, GOLEIRO, FALTAS, LATERAL, TIRO_DE_META, ESCANTEIO, BARREIRA, DISPUTA, CORRIDA_COBRANCA, ESTILO_PENALTI, DEFESA_HUMANO } from './config.js';
import { criarMundo, passo, jogadorPorId, misturarHash, aplicarEntrada } from './sim.js';
import { criarBola } from './bola.js';
import { MD } from './matdet.js';
import { clamp, lerp } from './mat.js';
import { uniforme } from './rng.js';
import { fichaDe, atributosDe, FUNCAO } from './elenco.js';
import { FORMACOES } from './formacoes.js';
import { posicaoTatica } from './tatica.js';
import { estadoInicialTime, vestirVaga, aplicarEdicao, aplicarPendentes } from './escalacao.js';
import { entradaIATatica } from './ia-tatica.js';
import { assumirControle, atualizarBotoesAcao, executarAcao, riscoLinha, ataca, arremessoLateral } from './acoes.js';
import { regraImpedimento, linhaImpedimento, emPosicaoDeImpedimento } from './impedimento.js';
import { naAreaDe, reclamacaoNaParada } from './faltas.js';
import { limparRegraMao, segundosNaMao, pontoTiroLivreMao } from './regras-goleiro.js';
import { segurarLateral, opcoesLateral, opcaoMirada, alvoLongoNaArea, vMaxArremesso } from './lateral.js';
import { alvoBolaParada, papeisEscanteio, pontoEscanteio, pontoMarcador, bolaParadaAtiva, barreiraDoTiroLivre, barreiraNaLinha, pontoNaLinha } from './bolas-paradas.js';
import { TIPOS_MIRA, criarMira, atualizarMira, tipoMirado, comTrajetoria } from './mira.js';
import { planejarCorrida, estimarTicks, perfilDaParada, iniciarCorrida, guiarCorrida, ESTADOS_CORRIDA, ganchosCorrida, fracDoJogador,
  sortearEstilo, definirEstilo, perfilDoEstilo, cabeEstilo, dependeDoGoleiro, leituraDoGoleiro, ladoPenaltiHumano, ESTILOS_PENALTI } from './corrida.js';
// (o lado do analógico do goleiro do humano no pênalti mora no corpo da corrida — P2 — e segue exportado daqui: sim.js)
export { ladoPenaltiHumano };

export const ESTADOS = ['jogo', 'parada', 'gol', 'intervalo', 'fim'];
export const TIPOS_PARADA = ['saida', 'lateral', 'escanteio', 'tiroDeMeta', 'tiroLivre', 'penalti'];
const PAPEIS = ['ia', 'humano', 'parado', 'marcador'];
const PAPEIS_BP = ['atacaZona', 'segundaBola', 'fica', 'zona', 'marca', 'borda', 'frente'];
const seg = s => Math.round(s / PASSO);
const BOTAO_ACAO = { passe: BOTAO.PASSE, lancamento: BOTAO.LANCAMENTO, chute: BOTAO.CHUTE };
const LADO_CAMPO = { LD: 1, LE: 1, ADD: 1, ADE: 1 }; // laterais e alas (quem cobra o lateral)

/** Id do cobrador da saída de bola do time (estado m.times[t]): o ATA, senão o SA, senão a vaga mais adiantada. */
export function cobradorDaSaida(timeEstado) {
  const f = FORMACOES[timeEstado.formacao];
  const fora = timeEstado.expulsos ?? [];
  for (const pos of ['ATA', 'SA']) for (const v of f.vagas) if (v.pos === pos && !fora.includes(timeEstado.vagas[v.id])) return timeEstado.vagas[v.id];
  let mel = null;
  for (const v of f.vagas) if (v.pos !== 'GOL' && !fora.includes(timeEstado.vagas[v.id]) && (!mel || v.sem.x > mel.sem.x)) mel = v;
  return timeEstado.vagas[mel.id];
}

/** O time `t` tem alguém de linha em campo? (Na partida sempre; no Modo Livre pode não ter: livre.js.) */
export function temLinha(m, t) {
  for (const o of m.jogadores) if (o.time === t && o.posicao !== 'GOL') return true;
  return false;
}

/**
 * Ganchos do Modo Livre: livre.js os liga ao ser carregado (import dinâmico) e eles só rodam com m.livre — no 11×11
 * ficam null e nunca são chamados. cobranca(m, pr): o time da bola morta sem ninguém de linha passa a cobrança;
 * comprimir(m, t, ref, bola): as referências da IA com poucos de linha (ia-tatica.js referencias).
 */
export const ganchosLivre = { cobranca: null, comprimir: null };

/**
 * Ganchos da disputa de pênaltis no MESMO jogo (item 37): disputa.js os liga ao ser carregado e eles só rodam no mata-mata
 * (m.partida.mataMata) que acaba empatado — fora dele ficam null e nunca são chamados (o partida.js não importa o disputa.js:
 * ele importa este arquivo; a página carrega o disputa.js antes do 1º passo quando o pedido traz o mata-mata). iniciar(m): a
 * disputa começa no fim da pausa antes dos pênaltis; passo(m, entrada, acoes): o passo dela (passoPartida delega com
 * m.disputa.noJogo); demo(m): a entrada da IA pelo humano nela (entradaDemoPartida delega).
 */
export const ganchosDisputa = { iniciar: null, passo: null, demo: null };
/** O que vem depois da pausa do mata-mata (no hash pelo índice). */
const SEGUINTES = [null, 'prorrogacao', 'penaltis'];
/** Os estados da disputa (os do disputa.js ESTADOS_DISPUTA; no hash do mata-mata pelo índice). */
const ESTADOS_DISPUTA_JOGO = ['caminhada', 'cobranca', 'chute', 'reacao', 'fim'];

/**
 * O mata-mata pedido (criarPartida opc.mataMata): true = {diferenca: 0, prorrogacao: true}; {diferenca (inteiro: o empate que
 * continua é placar[0] − placar[1] === diferenca — 0 no jogo único; na volta de um confronto de ida e volta, o que iguala o
 * agregado), prorrogacao (false: direto aos pênaltis), fora? (inteiro 0–30: o gol fora — Regra 10.2, "away goals rule" — na volta
 * de ida e volta: o empate só continua com placar[1] === fora, os gols do visitante iguais aos do mandante de agora na ida; sem
 * o campo, a regra não vale)}. Com 1 ou 2 humanos (2: o Online de salas do TM — a disputa com a pessoa de cada aparelho,
 * disputa.js passoDisputa com {0, 1}). Inválido = null (sem mata-mata).
 */
function mataMataDe(o, humanos) {
  if (o == null || o === false || humanos.length < 1) return null;
  if (o === true) return { diferenca: 0, prorrogacao: true };
  if (typeof o !== 'object') return null;
  const d = o.diferenca ?? 0, f = o.fora;
  if (!Number.isInteger(d) || Math.abs(d) > 30) return null;
  if (f != null && (!Number.isInteger(f) || f < 0 || f > 30)) return null;
  return f != null ? { diferenca: d, prorrogacao: o.prorrogacao !== false, fora: f } : { diferenca: d, prorrogacao: o.prorrogacao !== false };
}

/** Ticks de um tempo da PRORROGAÇÃO com T ticks por tempo normal: 15 dos 45 minutos de jogo (o relógio no mesmo ritmo). */
export function ticksDaProrrogacao(T) {
  return Math.max(1, Math.round(T / 3));
}
/** Ticks do tempo regulamentar do tempo atual (o 1º e o 2º: ticksPorTempo; os da prorrogação: ticksDaProrrogacao). */
export function ticksDoPeriodo(p) {
  return p.tempo >= 3 ? ticksDaProrrogacao(p.ticksPorTempo) : p.ticksPorTempo;
}

/**
 * O empate que continua no mata-mata (prorrogação ou pênaltis): placar[0] − placar[1] === mataMata.diferenca e, com o gol fora
 * (mataMata.fora), placar[1] === fora (os gols fora iguais: senão quem fez mais fora passa).
 */
export function empateContinua(m) {
  const mm = m.partida?.mataMata;
  if (!mm || (m.placar?.[0] ?? 0) - (m.placar?.[1] ?? 0) !== mm.diferenca) return false;
  return mm.fora == null || (m.placar?.[1] ?? 0) === mm.fora;
}

/** Vaga (id) em que o jogador `id` está no time. */
export function vagaDoJogador(timeEstado, id) {
  for (const k in timeEstado.vagas) if (timeEstado.vagas[k] === id) return k;
  return null;
}

/**
 * Cria a partida. opc: {semente, minutosPorTempo = PARTIDA.minutosPorTempo, iaClassica = false,
 * elencos = ['golaco', 'ventania'], times?: {0: {formacao, vagas, tatica}, 1: {...}}, saida = 0
 * (quem dá a saída do 1º tempo), humano = 0 (o time do humano: 0 = o mandante, como sempre foi; 1 = o visitante —
 * o Total Match manda o lado do usuário), humanos = [humano] (os times controlados por pessoas: [0, 1] = o online 1×1,
 * cada pessoa no seu aparelho; com 2, `humano` é só o MEU lado, m.timeHumano — o caminho de 2 humanos nunca o lê),
 * trava = null (id: "só o meu jogador", o controle nunca sai dele — o Rumo ao Estrelato do Total Match; acoes.js
 * assumirControle; só com 1 humano), dificuldade = 'normal' (item 33: 'facil' | 'normal' | 'dificil' | 'lenda' — a IA contra
 * a pessoa, config.js DIFICULDADE; só com 1 humano; o Normal não escreve nada no mundo), classico (item 35: só `true` liga
 * m.classico — a partida pegada, config.js CLASSICO; com 1 ou 2 humanos), mataMata (itens 36 e 37: true | {diferenca,
 * prorrogacao, fora?} — o empate vai à prorrogação e aos pênaltis no mesmo jogo; com 1 ou 2 humanos: mataMataDe), log}. O controlado de cada time
 * humano começa no cobrador da saída dele (com a trava, no travado). m.timeHumano, m.trava, m.dificuldade e m.classico ficam
 * fora do hash (o controlado entra nele, como antes).
 * iaClassica: true só para os testes medirem o "antes" (a IA do treino no 11×11).
 */
export function criarPartida(opc = {}) {
  const elencos = opc.elencos ?? ['golaco', 'ventania'];
  const saida = opc.saida ?? 0;
  const h = opc.humano === 1 ? 1 : 0;
  // online 1×1: os dois times humanos (na ordem dos times; sem a opção, só o do humano — bit a bit como antes)
  const humanos = Array.isArray(opc.humanos) && opc.humanos.length ? [0, 1].filter(t => opc.humanos.includes(t)) : [h];
  const times = { 0: estadoInicialTime(elencos[0], opc.times?.[0]), 1: estadoInicialTime(elencos[1], opc.times?.[1]) };
  const ataca0 = { 0: 1, 1: -1 };
  // o travado só vale com 1 humano e em campo no time dele (senão o humano joga como sempre, sem trava)
  const trava = humanos.length === 1 && humanos[0] === h && opc.trava != null && Object.values(times[h].vagas).includes(opc.trava) ? opc.trava : null;
  const ctrl0 = {};
  for (const t of humanos) ctrl0[t] = t === h && trava != null ? trava : cobradorDaSaida(times[t]);
  const desc = [];
  for (const t of [0, 1]) {
    for (const v of FORMACOES[times[t].formacao].vagas) {
      const id = times[t].vagas[v.id];
      desc.push({
        id, x: 0, z: 0, rumo: ataca0[t] > 0 ? 0 : Math.PI, attr: atributosDe(fichaDe(id)), time: t,
        papel: humanos.includes(t) && id === ctrl0[t] ? 'humano' : 'ia', posicao: FUNCAO[v.pos],
      });
    }
  }
  const m = criarMundo({ semente: opc.semente ?? 1, jogadores: desc, bola: { x: 0, z: 0 }, posse: null, ataca: ataca0, log: opc.log, controlado: ctrl0 });
  m.modo = 'partida';
  m.timeHumano = humanos.includes(h) ? h : humanos[0];
  if (trava != null) m.trava = { [h]: trava };
  // a dificuldade (item 33): só fora do Normal e com 1 humano (no online são duas pessoas); no Normal o campo NÃO existe
  if (humanos.length === 1 && nivelValido(opc.dificuldade) && opc.dificuldade !== 'normal') m.dificuldade = opc.dificuldade;
  // o clássico (item 35; config.js CLASSICO): a partida pegada — a vontade dos jogadores dos DOIS times, nunca o árbitro. Vale com
  // 1 ou 2 humanos (online: o pedido do anfitrião) e na IA × IA; sem a opção o campo NÃO existe (fora do hash, como o m.dificuldade)
  if (opc.classico === true) m.classico = true;
  m.times = times;
  for (const j of m.jogadores) { vestirVaga(m, j, vagaDoJogador(times[j.time], j.id)); j.iaT = null; }
  const min = opc.minutosPorTempo ?? PARTIDA.minutosPorTempo;
  m.partida = {
    estado: 'parada', tempo: 1, tick0Tempo: 0, ticksPorTempo: ticksDoTempo(min),
    saidaInicial: saida, iaClassica: !!opc.iaClassica, desde: 0, ultimoTime: saida, ultimoId: null, ultimoTick: -1, golTime: null,
    // Etapa 4: impedimento (impedimento.js; a foto da última jogada e o último apito, para o desenho da linha) e
    // acréscimos (minutos anunciados no fim do tempo regulamentar; o que parou no tempo conta)
    imped: null, ultimoImped: null, acrescimo: null, contagem: { gols: 0, subs: 0, imped: 0, faltas: 0, cartoes: 0 },
    // faltas e cartões (faltas.js; Regra 12): vantagem em andamento, amarelos por id, cartões para a próxima parada,
    // expulsos (ids), a última falta e o último cartão (para o desenho), o pênalti em aberto (resultado)
    vantagem: null, cartoes: {}, cartoesPendentes: [], expulsos: [], ultimaFalta: null, ultimoCartao: null, penaltiAberto: null,
  };
  // o mata-mata (itens 36 e 37): só com a opção (sem ela os campos NÃO existem: o jogo de sempre, o mesmo hash)
  const mm = mataMataDe(opc.mataMata, humanos);
  if (mm) { m.partida.mataMata = mm; m.partida.seguinte = null; m.partida.saidaProrrog = null; }
  m.parada = null;
  m.golTick = null; m.foraDesde = null;
  m.faltaPendente = null; m.expulsos = [];
  m.infracaoMao = null; m.regraMao = { semMao: -1, soltou: -1 };
  montarSaida(m, saida);
  return m;
}

/** Leva o jogador a (x, z) parado, virado para `rumo`, com os pés plantados e sem estado de ação. */
export function teleportar(j, x, z, rumo) {
  j.x = x; j.z = z; j.vx = 0; j.vz = 0; j.ax = 0; j.az = 0; j.rumo = rumo; j.giro = 0; j.inv = false;
  j.ix = MD.cos(rumo); j.iz = MD.sin(rumo); j.imag = 0; j.intRumo = rumo; j.intW = 0;
  j.imx = j.ix; j.imz = j.iz;
  // pés como os de um jogador recém-criado (jogador.js criarPe), com a passada recomeçando
  const rx = -MD.sin(rumo), rz = MD.cos(rumo);
  j.fase = 0;
  for (let k = 0; k < 2; k++) {
    const p = j.pes[k], s = (k === 0 ? -1 : 1) * PASSADA.afastamentoLateral;
    const px = x + rx * s, pz = z + rz * s;
    p.apoio = true; p.x = px; p.z = pz; p.rumo = rumo;
    p.faseApoio = k === 0 ? 0 : -1; p.faseSaida = 0; p.fasePouso = 0;
    p.lx = px; p.lz = pz; p.lrumo = rumo; p.puxa = 0; p.gx = px; p.gz = pz;
    p.tx = px; p.ty = JOGADOR.alturaTornozelo; p.tz = pz; p.bx = px; p.bz = pz; p.k = 0; p.chegou = false; p.pendente = false;
  }
  j.travaApoio = null;
  j.recebe = null; j.corrida = null; j.pedido = null; j.carga = null; j.mira = null; j.iaAcao = null; j.intercepta = null;
  j.defesa = null; j.mergulho = null; j.segura = null; j.saindo = null; j.ia = null;
  // o pulo do cabeceio e a disputa marcada (cabeceio.js): teletransportado no ar, os pés ficavam no ponto de pouso velho, a
  // até 15 m do corpo, e eram plantados lá (contraprova de 14/10, semente 1008: a montagem do tiro de meta)
  j.cab = null; j.disputaAlta = null;
  // o carrinho (carrinho.js): de pé no ponto novo — o plano e a altura do quadril saem (sem zerar o quadril, ele subiria do
  // chão a 1,5 m/s no ponto novo; zerar o de todos mudaria a demo: a altura entra no cabeceio e no mergulho)
  if (j.carrinho) { j.carrinho = null; j.quadril = null; }
  const c = j.cond;
  if (c) { c.toque = null; c.busca = false; c.ref = null; c.longeDesde = -1; c.ult = null; c.pedalada = null; c.cortePendente = null; c.corteRumo = null; c.puxada = null; }
}

// ------------------------------------------------------------------------------------ paradas

// m.golTick com a bola morta: o sim.js (verificarGol) não conta gol enquanto m.golTick != null — a
// bola que sai pela linha de fundo e rola por fora para dentro do gol não vale. Volta a null quando
// a bola rola (cobrança).
const MORTA = -2;

/**
 * Bola morta (fora, gol ou começo do tempo): a parada começa SEM cobrador (ninguém toca a bola). Exportada para a disputa
 * de pênaltis (disputa.js: a bola na marca enquanto o cobrador anda até ela).
 */
export function bolaMorta(m, tipo, time, x, z) {
  encerrarParada(m);
  if (m.partida) {
    m.partida.imped = null; // bola morta: nenhuma jogada vale para o impedimento
    // vantagem em andamento: a bola parou, vale como dada; os cartões guardados saem agora (Regra 12.3)
    if (m.partida.vantagem) { const v = m.partida.vantagem; m.partida.vantagem = null; if (v.cartaoDado) m.partida.cartoesPendentes.push(v.cartaoDado); }
    aplicarCartoesPendentes(m);
  }
  if (m.golTick == null) m.golTick = MORTA;
  m.parada = {
    tipo, time, x, z, cobrador: null, inicio: m.tick, desde: m.tick, pronta: -1, atraso: 0, rolou: false,
    raio: PARTIDA.raio[tipo], papel: null, levado: 0,
  };
  // ninguém segue disputando a bola morta: sem posse, sem passe no ar, sem recepção marcada
  if (m.posse != null) { const d = jogadorPorId(m, m.posse); if (d && d.cond) { d.cond.toque = null; d.cond.busca = false; } }
  // o goleiro que entrou com a bola nas mãos no gol (gol contra) também a larga
  if (m.naMao != null) { const g = jogadorPorId(m, m.naMao); if (g) { g.segura = null; g.pedido = null; } m.naMao = null; }
  m.posse = null;
  m.voo = null;
  for (const j of m.jogadores) { j.recebe = null; j.corrida = null; j.intercepta = null; }
  limparRegraMao(m); // recuo e "soltou" (Regra 12.2) não passam da bola morta
  m.cobrou = null;   // nem o "cobrador não toca de novo" da cobrança anterior
}

/** Desfaz a parada (cobrança feita, fim do tempo): o cobrador volta a se mexer. */
function encerrarParada(m) {
  const pr = m.parada;
  if (!pr) return;
  if (pr.cobrador != null && pr.papel != null) {
    const c = jogadorPorId(m, pr.cobrador);
    if (c && c.papel === 'parado') c.papel = pr.papel;
    // o pedido de movimento da corrida da cobrança (corrida.js) não vale fora dela
    if (c && pr.corrida && !m.disputa) c.guia = null;
  }
  m.parada = null;
}

/** Limpa cargas, pedidos e miras (a bola morreu: nada do lance anterior vale na cobrança). */
function limparAcoes(m) {
  for (const j of m.jogadores) {
    j.carga = null; j.pedido = null; j.mira = null; j.miraAuto = null; j.iaAcao = null;
    if (j.cond) j.cond.toque = null;
  }
}

/** Fim da montagem: prazo para cobrar, atraso da IA (rng) e o controle do humano. */
function fecharMontagem(m, c, levado) {
  const pr = m.parada;
  pr.cobrador = c.id;
  pr.desde = m.tick;
  pr.pronta = m.tick + seg(PARTIDA.montagemPor[pr.tipo]);
  const [a0, a1] = PARTIDA.cobrancaIA;
  pr.atraso = seg(lerp(a0, a1, uniforme(m.rng)));
  pr.levado = levado;
  pr.papel = c.papel; c.papel = 'parado';
  // o humano do time que cobra controla o cobrador; o do outro time, o jogador de linha mais perto da bola
  for (const t of m.humanos) {
    if (t === pr.time) {
      if (m.controlado[t] !== c.id && assumirControle(m, t, c)) m.eventos.push({ tipo: 'troca', id: c.id, auto: true });
    } else if (pr.tipo === 'penalti' || (pr.barreira && pr.barreira.n > 0)) {
      // pênalti contra: o humano controla o goleiro (escolhe o lado com o analógico); tiro livre com barreira: também
      // (quem está na barreira fica parado até a cobrança)
      const g = m.jogadores.find(o => o.time === t && o.posicao === 'GOL');
      if (g && m.controlado[t] !== g.id && assumirControle(m, t, g)) m.eventos.push({ tipo: 'troca', id: g.id, auto: true });
    } else {
      let mel = null, dm = Infinity;
      for (const o of m.jogadores) {
        if (o.time !== t || o.posicao === 'GOL' || o.carrinho) continue; // (no carrinho, deitado: não recebe o controle)
        const d = MD.hypot(o.x - pr.x, o.z - pr.z);
        if (d < dm) { dm = d; mel = o; }
      }
      if (mel && m.controlado[t] !== mel.id && assumirControle(m, t, mel)) m.eventos.push({ tipo: 'troca', id: mel.id, auto: true });
    }
  }
}

const _orig = { x: 0, z: 0 }; // onde o cobrador estava antes da montagem (colocarNaCorrida: o levado de verdade)
/** Põe o cobrador atrás da bola (a 0,4 m), virado para `rumo`, com a posse; devolve a distância andada. */
function cobradorNoPonto(m, c, bx, bz, rumo) {
  const x = bx - MD.cos(rumo) * 0.4, z = bz - MD.sin(rumo) * 0.4;
  const levado = MD.hypot(c.x - x, c.z - z);
  _orig.x = c.x; _orig.z = c.z;
  teleportar(c, x, z, rumo);
  Object.assign(m.bola, criarBola(bx, bz));
  m.posse = c.id; m.naMao = null; m.voo = null;
  return levado;
}

/**
 * Cobrança com corrida (item 70, P1; corrida.js): no fim da montagem do pênalti, do escanteio, do tiro de meta e do tiro
 * livre, o cobrador vai do ponto atrás da bola para o PONTO DE PARTIDA da corrida dele (pelo perfil do tipo e pelo pé que
 * bate; corte de câmera, como a montagem), de frente para a corrida, e o plano fica em pr.corrida (com a previsão da corrida
 * em ticks: a IA começa antes). A bola e a posse ficam como estão (presa no ponto até o contato). Devolve a distância andada.
 */
function colocarNaCorrida(m, c, rumo, estilo = null) {
  const pr = m.parada;
  const pessoa = m.humanos.includes(pr.time) && m.controlado[pr.time] === c.id;
  // (item 143) o tiro de meta da IA pelo controlado (a demo, o bit IA do online, o Simular o resto: a marca da IA na entrada
  // do time, m.iaNaEntrada do sim.js) sai do ponto da escolha da IA (pr.curta), como o da IA: antes saía do ponto do longo da
  // pessoa e a saída curta corria 4,8 m (1,68 s) em vez de 2,8 m (1,18 s). A pessoa de verdade, o longo de sempre
  const iaDecide = !pessoa || (pr.tipo === 'tiroDeMeta' && !!m.iaNaEntrada?.[pr.time]);
  // (o pênalti da IA sai do ponto de partida do estilo dela — P2; o da pessoa e o da demo, do normal: o estilo é do soltar)
  const perfil = estilo && !pessoa ? perfilDoEstilo(estilo) : perfilDaParada(m, pr, !iaDecide);
  if (!perfil) return 0;
  const cr = planejarCorrida(c, pr.x, pr.z, rumo, perfil);
  if (estilo) {
    cr.estiloIA = estilo;
    if (!pessoa) definirEstilo(c, cr, estilo);
  }
  // (o levado é o de onde ele estava antes da montagem até o ponto de partida: na disputa ele já andou até lá)
  const levado = MD.hypot(_orig.x - cr.x0, _orig.z - cr.z0);
  teleportar(c, cr.x0, cr.z0, cr.rumo0);
  c.guia = null;
  cr.ticks = estimarTicks(c, cr);
  pr.corrida = cr;
  pr.levado = levado;
  return levado;
}

/** Ticks que a IA adianta a cobrança (o começo da corrida): a previsão da corrida; sem ela, 0 (como antes). */
const antecipa = pr => (pr && pr.corrida && pr.corrida.estado === 'espera' ? pr.corrida.ticks : 0);

const _p = { x: 0, z: 0 };
/**
 * Monta a saída de bola do time `time` (início de tempo e depois do gol): todos nas posições de
 * saída (posicaoTatica sem a bola, bola no centro, cada um no seu campo; adversários fora do
 * círculo), o cobrador no centro com a bola, m.parada = saída. Teleporte (corte de câmera).
 */
export function montarSaida(m, time) {
  // Modo Livre: o time sem ninguém de linha não dá a saída — o outro dá (no 11×11 nunca acontece)
  if (!temLinha(m, time) && temLinha(m, 1 - time)) time = 1 - time;
  const cobrador = cobradorDaSaida(m.times[time]);
  if (!m.parada || m.parada.tipo !== 'saida' || m.parada.cobrador != null) bolaMorta(m, 'saida', time, 0, 0);
  m.parada.time = time; m.parada.x = 0; m.parada.z = 0;
  limparAcoes(m);
  for (const t of [0, 1]) {
    const lado = m.ataca[t], s = m.times[t];
    const pos = [];
    for (const j of m.jogadores) {
      if (j.time !== t || j.id === cobrador) continue;
      posicaoTatica(s.formacao, j.vagaId, s.tatica, { x: 0, z: 0 }, 'sem', lado, _p);
      let x = Math.min(_p.x * lado, -1), z = _p.z * lado;
      if (t !== time && j.posicao !== 'GOL') {
        const r = PARTIDA.raio.saida + 0.85, d = MD.hypot(x, z);
        if (d < r) { if (d < 1e-6) { x = -r; z = 0; } else { x *= r / d; z *= r / d; } }
      }
      // ninguém em cima de ninguém (a colisão não separa corpos coincidentes)
      for (let k = 0; k < 8; k++) {
        let perto = false;
        for (const q of pos) if (MD.hypot(q.x - x, q.z - z) < 1.2) { perto = true; break; }
        if (!perto) break;
        z += z >= 0 ? 1.5 : -1.5;
      }
      pos.push({ x, z });
      teleportar(j, clamp(x, -CAMPO.meioX + 0.5, CAMPO.meioX - 0.5) * lado, clamp(z, -CAMPO.meioZ + 0.5, CAMPO.meioZ - 0.5) * lado, lado > 0 ? 0 : Math.PI);
    }
  }
  const c = jogadorPorId(m, cobrador);
  // o cobrador fica atrás da bola na direção do toque (curto para trás, para o companheiro escolhido)
  Object.assign(m.bola, criarBola(0, 0));
  const alvo = alvoCobranca(m, c, 'saida');
  const levado = cobradorNoPonto(m, c, 0, 0, MD.atan2(alvo.dz, alvo.dx));
  m.golTick = MORTA; m.foraDesde = null;
  m.partida.estado = 'parada'; m.partida.desde = m.tick;
  m.partida.ultimoTime = time;
  fecharMontagem(m, c, levado);
  m.eventos.push({ tipo: 'saida', time });
}

/** Lateral, escanteio e tiro livre: o cobrador levado ao ponto, a bola no chão, os adversários saem do raio. */
function montarBolaParada(m) {
  const pr = m.parada;
  const t = pr.time, lado = m.ataca[t];
  let c = null;
  if (pr.tipo === 'lateral' || pr.tipo === 'tiroLivre') {
    // o jogador de linha mais perto do ponto (no lateral, o lateral/ala leva LATERAL.preferirLateral m de vantagem:
    // é quem cobra no jogo de verdade)
    let dm = Infinity;
    for (const o of m.jogadores) {
      if (o.time !== t || o.posicao === 'GOL') continue;
      const d = MD.hypot(o.x - pr.x, o.z - pr.z) - (pr.tipo === 'lateral' && LADO_CAMPO[o.posDetalhe] ? LATERAL.preferirLateral : 0);
      if (d < dm) { dm = d; c = o; }
    }
  } else {
    // quem cruza melhor (passe longo), fora o goleiro, os zagueiros e os atacantes (que vão para a área)
    let mel = -Infinity;
    for (const o of m.jogadores) {
      if (o.time !== t || o.posicao === 'GOL' || o.posicao === 'ZAG' || o.posicao === 'ATA') continue;
      const v = o.par.attr.passeLongo * 100 - (o.vagaIdx ?? 0);
      if (v > mel) { mel = v; c = o; }
    }
    if (!c) for (const o of m.jogadores) if (o.time === t && o.posicao !== 'GOL') { c = o; break; }
  }
  limparAcoes(m);
  if (pr.tipo === 'lateral') { montarLateral(m, c); return; }
  if (pr.tipo === 'escanteio') { montarEscanteio(m, c); return; }
  Object.assign(m.bola, criarBola(pr.x, pr.z));
  const rumo = pr.tipo === 'lateral'
    ? MD.atan2(-Math.sign(pr.z), 0)                                        // de frente para o campo
    : pr.tipo === 'tiroLivre' && pr.direto
      ? MD.atan2(-pr.z, lado * CAMPO.meioX - pr.x)                          // de frente para o gol
      : pr.tipo === 'tiroLivre'
        ? MD.atan2(0, lado)                                                 // de frente para o ataque
        : MD.atan2(-pr.z, lado * (CAMPO.meioX - CAMPO.marcaPenalti) - pr.x); // para a marca do pênalti
  const levado = cobradorNoPonto(m, c, pr.x, pr.z, rumo);
  // a barreira: no direto e (item 11) no indireto — a menos de 9,15 m da linha do gol, na linha entre as traves (Regra 13.2)
  if (pr.tipo === 'tiroLivre') { if (pr.direto || !montarBarreiraLinha(m, c)) montarBarreira(m, c); }
  // quem ainda está no carrinho perto da bola posta (o deslizante que fez a falta, deitado sobre o ponto): de pé fora dela, com
  // o corte de câmera da montagem (tirarCarrinhos). Só com carrinho: sem o botão nada muda
  if (tirarCarrinhos(m, c, pr.x, pr.z) && !pr.barreira) m.eventos.push({ tipo: 'corteBolaParada', parada: pr.tipo });
  m.partida.estado = 'parada'; m.partida.desde = m.tick;
  fecharMontagem(m, c, levado);
  if (pr.tipo === 'tiroLivre') colocarNaCorrida(m, c, rumo); // a corrida da cobrança (item 70, P1)
  if (pr.tipo === 'lateral') m.eventos.push({ tipo: 'lateral', time: t, x: pr.x, z: pr.z, id: c.id, levado });
  else if (pr.tipo === 'tiroLivre') m.eventos.push({ tipo: 'tiroLivre', time: t, x: pr.x, z: pr.z, id: c.id, levado: pr.levado, indireto: !pr.direto });
  else m.eventos.push({ tipo: 'escanteio', time: t, lado: pr.z >= 0 ? 1 : -1, id: c.id, levado });
}

/**
 * O CARRINHO na montagem (item 34; carrinho.js): quem está deitado pula a paredeParada e o separar da bola — o deslizante que
 * fez a falta ficava com a bola posta dentro da pelve ou da coxa até se levantar (até ~0,7 s). Na montagem (já com corte de
 * câmera), cada um no carrinho, fora o cobrador c, vai de pé (teleportar: o plano e o quadril zerados) para fora: o time que
 * não cobra, para o ponto da restrição da parada (Regra 13: 9,15 m, como o tiro de meta faz com a Regra 16); o que cobra, a
 * DEFESA_HUMANO.carrinho.bolaParada m da bola, se estiver mais perto. Devolve true se levou alguém. Sem ninguém no carrinho, nada.
 */
const BOLA_CARRINHO = DEFESA_HUMANO.carrinho.bolaParada;
function tirarCarrinhos(m, c, bx, bz) {
  let levou = false;
  for (const o of m.jogadores) {
    if (!o.carrinho || o === c) continue;
    let x = o.x, z = o.z;
    if (o.time !== m.parada.time) { restricaoParada(m, o, o.x, o.z, _r); x = _r.x; z = _r.z; }
    else {
      const dx = o.x - bx, dz = o.z - bz, d = MD.hypot(dx, dz);
      if (d < BOLA_CARRINHO) {
        const nx = d > 1e-6 ? dx / d : -m.ataca[o.time], nz = d > 1e-6 ? dz / d : 0;
        x = clamp(bx + nx * BOLA_CARRINHO, -CAMPO.meioX + 0.5, CAMPO.meioX - 0.5); z = clamp(bz + nz * BOLA_CARRINHO, -CAMPO.meioZ + 0.5, CAMPO.meioZ - 0.5);
      }
    }
    if (MD.hypot(x - o.x, z - o.z) <= 0.05) continue;
    teleportar(o, x, z, MD.atan2(bz - z, bx - x));
    levou = true;
  }
  return levou;
}

/**
 * Barreira (Regra 13) no tiro livre direto perto do gol: os de linha do time que defende mais perto dos pontos dela
 * (bolas-paradas.js barreiraDoTiroLivre), levados até eles — corte de câmera, como a TV — de frente para a bola e
 * parados até a cobrança; os atacantes ficam a ≥ 1 m dela (restricaoParada). Guarda pr.barreira.
 */
function montarBarreira(m, c) {
  const pr = m.parada;
  const br = barreiraDoTiroLivre(m, pr.time, pr.x, pr.z);
  if (!br) return;
  const ids = [], papeis = [];
  for (const p of br.pontos) {
    let mel = null, dm = Infinity;
    for (const o of m.jogadores) {
      if (o.time === pr.time || o.posicao === 'GOL' || ids.includes(o.id)) continue;
      const d = MD.hypot(o.x - p.x, o.z - p.z);
      if (d < dm || (d === dm && o.id < mel.id)) { dm = d; mel = o; }
    }
    if (!mel) break;
    ids.push(mel.id); papeis.push(mel.papel);
    teleportar(mel, p.x, p.z, MD.atan2(pr.z - p.z, pr.x - p.x));
    mel.papel = 'parado';
  }
  pr.barreira = { ids, papeis, n: ids.length, cx: br.cx, cz: br.cz, ladoLongo: br.ladoLongo, dist: br.dist, pontos: br.pontos };
  m.eventos.push({ tipo: 'barreira', n: ids.length, ids: ids.slice() }, { tipo: 'corteBolaParada', parada: 'tiroLivre' });
}

/**
 * Barreira NA LINHA (item 11; Regra 13.2) do tiro livre INDIRETO a menos de 9,15 m da linha do gol entre as traves
 * (bolas-paradas.js barreiraNaLinha): o goleiro no meio da linha e os BARREIRA.linha.n defensores de linha mais perto das
 * vagas, de um poste ao outro, levados até elas (corte de câmera, como a barreira de sempre) de frente para a bola — os de
 * linha parados até a cobrança, o goleiro com o papel dele (a restricaoParada o deixa só na linha ou a 9,15 m); o resto do
 * time que defende a 9,15 m (restricaoParada). O companheiro de linha do cobrador mais perto da bola é quem recebe o toque
 * curto (pr.rolador). Guarda pr.barreira (com `linha`). Devolve false sem barreira na linha (longe: a de sempre).
 */
function montarBarreiraLinha(m, c) {
  const pr = m.parada;
  const br = barreiraNaLinha(m, pr.time, pr.x, pr.z);
  if (!br) return false;
  const ids = [], papeis = [];
  for (const o of m.jogadores) if (o.time !== pr.time && o.posicao === 'GOL') { teleportar(o, br.goleiro.x, br.goleiro.z, MD.atan2(pr.z - br.goleiro.z, pr.x - br.goleiro.x)); break; }
  for (const p of br.pontos) {
    let mel = null, dm = Infinity;
    for (const o of m.jogadores) {
      if (o.time === pr.time || o.posicao === 'GOL' || ids.includes(o.id)) continue;
      const d = MD.hypot(o.x - p.x, o.z - p.z);
      if (d < dm || (d === dm && o.id < mel.id)) { dm = d; mel = o; }
    }
    if (!mel) break;
    ids.push(mel.id); papeis.push(mel.papel);
    teleportar(mel, p.x, p.z, MD.atan2(pr.z - p.z, pr.x - p.x));
    mel.papel = 'parado';
  }
  // quem recebe o toque curto: o companheiro de linha mais perto da bola (de pé: o deitado no carrinho não)
  let rol = null, dr = Infinity;
  for (const o of m.jogadores) {
    if (o.time !== pr.time || o === c || o.posicao === 'GOL' || o.carrinho) continue;
    const d = MD.hypot(o.x - pr.x, o.z - pr.z);
    if (d < dr || (d === dr && o.id < rol.id)) { dr = d; rol = o; }
  }
  pr.rolador = rol ? rol.id : null;
  pr.barreira = { ids, papeis, n: ids.length, linha: true, xLinha: br.xLinha, zMax: br.zMax, cx: br.xLinha, cz: 0, ladoLongo: pr.z >= 0 ? -1 : 1,
    dist: MD.hypot(br.xLinha - pr.x, clamp(pr.z, -br.zMax, br.zMax) - pr.z), pontos: br.pontos };
  m.eventos.push({ tipo: 'barreira', n: ids.length, ids: ids.slice(), linha: true }, { tipo: 'corteBolaParada', parada: 'tiroLivre' });
  return true;
}

/** Desfaz a barreira (a bola rolou): cada um volta ao papel; no chute, todos pulam (bolas-paradas.js alturaSalto). */
function desfazerBarreira(m, pr) {
  const br = pr.barreira;
  const chutou = !!(m.voo && (m.voo.tipo === 'chute' || m.voo.tipo === 'colocado'));
  br.ids.forEach((id, k) => {
    const j = jogadorPorId(m, id);
    if (!j) return;
    if (j.papel === 'parado') j.papel = br.papeis[k];
    if (chutou) j.salto = { tick: m.tick, h: BARREIRA.salto.altura * (0.8 + 0.4 * (j.par.attr.impulsao ?? 60) / 100) };
  });
  if (chutou) m.partida.barreira = { ids: br.ids.slice(), tick: m.tick, bateu: [] };
}

/**
 * Lateral (Regra 15): o cobrador com o pé da frente sobre a linha (o centro LATERAL.linha m fora dela), de frente para o
 * campo, a bola nas duas mãos atrás da cabeça (lateral.js segurarLateral a mantém lá); o ponto da parada é a linha
 * (adversários a 2 m dele). A IA sorteia na montagem para qual das 3 opções vai arremessar (LATERAL.pesos) e, perto
 * da área atacada, se vai no arremesso longo (LATERAL.longaNaArea).
 */
function montarLateral(m, c) {
  const pr = m.parada;
  const sz = pr.z >= 0 ? 1 : -1;
  pr.z = sz * CAMPO.meioZ;
  const rumo = MD.atan2(-sz, 0);
  const x = pr.x, z = sz * (CAMPO.meioZ + LATERAL.linha);
  const levado = MD.hypot(c.x - x, c.z - z);
  teleportar(c, x, z, rumo);
  Object.assign(m.bola, criarBola(x, z));
  m.posse = c.id; m.naMao = null; m.voo = null;
  m.partida.estado = 'parada'; m.partida.desde = m.tick;
  fecharMontagem(m, c, levado);
  segurarLateral(m);
  // a escolha da IA (sorteada uma vez: alvoCobranca é pura)
  const P = LATERAL.pesos;
  let r = uniforme(m.rng) * P.reduce((a, q) => a + q, 0);
  pr.opcaoIA = P.length - 1;
  for (let i = 0; i < P.length; i++) { if (r < P[i]) { pr.opcaoIA = i; break; } r -= P[i]; }
  const lado = m.ataca[pr.time];
  pr.longa = (CAMPO.meioX - x * lado) <= LATERAL.longaDist && uniforme(m.rng) < LATERAL.longaNaArea;
  pr.arremesso = null;
  m.eventos.push({ tipo: 'lateral', time: pr.time, x: pr.x, z: pr.z, id: c.id, levado });
}

/**
 * Escanteio (ESCANTEIO; bolas-paradas.js): o cobrador na bandeira, virado para a marca do pênalti; os papéis dos dois
 * times (ataque nas zonas, defesa mista) e cada um levado ao seu lugar — corte de câmera, como a TV faz depois do
 * replay; o goleiro de quem defende no gol. A IA sorteia a zona do cruzamento (ESCANTEIO.zonaIA).
 */
function montarEscanteio(m, c) {
  const pr = m.parada, t = pr.time, lado = m.ataca[t];
  const sz = pr.z >= 0 ? 1 : -1;
  const rumo = MD.atan2(-pr.z, lado * (CAMPO.meioX - CAMPO.marcaPenalti) - pr.x);
  const levado = cobradorNoPonto(m, c, pr.x, pr.z, rumo);
  pr.sz = sz;
  pr.papeis = papeisEscanteio(m, c);
  const usados = [];
  const livre = (x, z) => {
    for (let k = 0; k < 10; k++) {
      let perto = false;
      for (const q of usados) if (MD.hypot(q.x - x, q.z - z) < 1.1) { perto = true; break; }
      if (!perto) break;
      z += 1.2 * (k % 2 ? -1 : 1) * (k + 1);
    }
    usados.push({ x, z });
    return { x, z };
  };
  // primeiro os atacantes e quem não marca ninguém; depois os marcadores (do lado do gol de quem marcam)
  for (const fase of [0, 1]) {
    for (const q of pr.papeis) {
      const marcador = q.papel === 'marca' || (q.papel === 'borda' && q.marca >= 0);
      if ((fase === 1) !== marcador) continue;
      const j = jogadorPorId(m, q.id);
      if (!j) continue;
      if (marcador) {
        const a = jogadorPorId(m, q.marca);
        if (a) pontoMarcador(m, t, a, _pe); else pontoEscanteio(m, t, sz, q.u || ESCANTEIO.borda.u, q.w, _pe);
      } else if (q.papel === 'atacaZona') pontoEscanteio(m, t, sz, q.su, q.sw, _pe);
      else pontoEscanteio(m, t, sz, q.u, q.w, _pe);
      const p = livre(_pe.x, _pe.z);
      teleportar(j, p.x, p.z, MD.atan2(pr.z - p.z, pr.x - p.x));
    }
  }
  // goleiro de quem defende: no gol, um pouco para o 1º pau, de frente para a bola
  const gk = m.jogadores.find(o => o.time !== t && o.posicao === 'GOL');
  if (gk) { const gx = lado * (CAMPO.meioX - 0.6), gz = sz * 0.8; teleportar(gk, gx, gz, MD.atan2(pr.z - gz, pr.x - gx)); }
  const Z = ESCANTEIO.zonaIA;
  let r = uniforme(m.rng) * Z.reduce((a, q) => a + q, 0);
  pr.zonaIA = Z.length - 1;
  for (let i = 0; i < Z.length; i++) { if (r < Z[i]) { pr.zonaIA = i; break; } r -= Z[i]; }
  m.partida.estado = 'parada'; m.partida.desde = m.tick;
  fecharMontagem(m, c, levado);
  colocarNaCorrida(m, c, rumo); // a corrida da cobrança (item 70, P1)
  m.eventos.push({ tipo: 'escanteio', time: t, lado: sz, id: c.id, levado: pr.levado }, { tipo: 'corteBolaParada', parada: 'escanteio' });
}
const _pe = { x: 0, z: 0 };

/**
 * Pênalti (Regra 14): a bola na marca; cobra a melhor finalização do time (fora o goleiro); o goleiro de quem defende
 * na linha do gol, no meio; todos os outros fora da área e da meia-lua (a 9,15 m da marca), atrás da bola —
 * levados à beira da área (corte de câmera, como a TV faz). O goleiro de quem cobra fica onde está.
 */
function montarPenalti(m) {
  const pr = m.parada;
  const t = pr.time, lado = m.ataca[t];
  let c = null, mel = -Infinity;
  for (const o of m.jogadores) {
    if (o.time !== t || o.posicao === 'GOL') continue;
    const v = o.par.attr.finalizacao * 100 - (o.vagaIdx ?? 0);
    if (v > mel) { mel = v; c = o; }
  }
  if (!c) { montarBolaParada(m); return; }
  limparAcoes(m);
  const gx = lado * CAMPO.meioX;
  // goleiro de quem defende: NA linha (Regra 14: até o chute; P2 do item 70 — antes a 0,3 m dela e a parede o deixava
  // ir a 0,6 m), no meio, de frente para a bola
  const gk = m.jogadores.find(o => o.time !== t && o.posicao === 'GOL');
  if (gk) teleportar(gk, gx - lado * DISPUTA.goleiroLinha, 0, lado > 0 ? Math.PI : 0);
  // os outros (fora o goleiro de quem cobra): na beira da área (meia-lua no meio), alternando os times
  const outros = m.jogadores.filter(o => o !== c && o !== gk && !(o.time === t && o.posicao === 'GOL'));
  const porVaga = (a, b) => (a.vagaIdx ?? 0) - (b.vagaIdx ?? 0) || a.id - b.id; // total: desempate pelo id (online 1×1)
  const ataque = outros.filter(o => o.time === t).sort(porVaga), defesa = outros.filter(o => o.time !== t).sort(porVaga);
  const fila = [];
  while (ataque.length || defesa.length) { if (defesa.length) fila.push(defesa.shift()); if (ataque.length) fila.push(ataque.shift()); }
  fila.forEach((o, i) => {
    const k = i - (fila.length - 1) / 2;
    const z = clamp(k * 2.2, -CAMPO.meioZ + 2, CAMPO.meioZ - 2);
    const recuo = Math.abs(z) < 8 ? CAMPO.marcaPenalti + PARTIDA.raio.penalti + 1.2 : CAMPO.area.profundidade + 1.2 + (Math.abs(k) % 2) * 1.6;
    teleportar(o, gx - lado * recuo, z, lado > 0 ? 0 : Math.PI);
  });
  prepararPenalti(m, c, gk);
}

/**
 * O cobrador `c` na marca (pr.x, pr.z) e a cobrança montada: prazo, atraso e o controle do humano (fecharMontagem), o
 * canto e a força da IA e o lado do goleiro `gk` sorteados (m.rng), o estilo da IA e se o goleiro sai cedo (item 70, P2;
 * `estiloDado`: o já sorteado pela disputa), evento `cobrancaPenalti`. A parte do montarPenalti
 * depois de levar os outros para fora da área — a disputa de pênaltis (disputa.js) usa só esta (os outros ficam no círculo
 * central). Mesma ordem de sorteios de antes (hash igual).
 */
export function prepararPenalti(m, c, gk, estiloDado = null) {
  const pr = m.parada;
  const t = pr.time, lado = m.ataca[t];
  const levado = cobradorNoPonto(m, c, pr.x, pr.z, lado > 0 ? 0 : Math.PI);
  m.partida.estado = 'parada'; m.partida.desde = m.tick;
  fecharMontagem(m, c, levado);
  // a escolha da IA (canto e força), sorteada uma vez na montagem (alvoCobranca é pura)
  const W = PARTIDA.penaltiIA;
  let r = uniforme(m.rng) * W.mira.reduce((a, q) => a + q[1], 0);
  pr.miraZ = W.mira[W.mira.length - 1][0];
  for (const [z, w] of W.mira) { if (r < w) { pr.miraZ = z; break; } r -= w; }
  pr.forca = lerp(W.forca[0], W.forca[1], uniforme(m.rng));
  // o goleiro escolhe o lado antes do chute (o humano troca pelo analógico na hora da cobrança: rolou)
  if (gk) {
    const G = GOLEIRO.penalti.palpite;
    let q = uniforme(m.rng) * G.reduce((a, x) => a + x[1], 0);
    gk.palpite = G[G.length - 1][0];
    for (const [z, w] of G) { if (q < w) { gk.palpite = z; break; } q -= w; }
    pr.palpite = gk.palpite;
  }
  // os estilos (item 70, P2): o da IA nesta cobrança (o preferido do jogador ou o normal) e o goleiro que sai cedo — a chance
  // pela paciência dele (pelo id) e quando, s antes do contato previsto (sorteios do m.rng, sempre os três, na mesma ordem)
  // (a disputa sorteia o estilo antes, na entrada do cobrador: a caminhada termina no ponto de partida dele — estiloDado)
  const estilo = estiloDado ?? sortearEstilo(m, c);
  const G = ESTILO_PENALTI.goleiro;
  const uC = uniforme(m.rng), uA = uniforme(m.rng);
  pr.gkCedo = 0;
  if (gk) {
    const pac = lerp(G.paciencia[0], G.paciencia[1], fracDoJogador(gk.id, 9));
    if (uC < lerp(G.cedo[0], G.cedo[1], pac)) pr.gkCedo = lerp(G.antes[0], G.antes[1], uA);
  }
  colocarNaCorrida(m, c, lado > 0 ? 0 : Math.PI, estilo); // a corrida da cobrança (item 70, P1) com o estilo da IA (P2)
  m.eventos.push({ tipo: 'cobrancaPenalti', time: t, id: c.id, levado: pr.levado });
}

/**
 * Tiro de meta (IFAB Regra 16): a bola parada no chão dentro da pequena área (do lado em que saiu, a até
 * TIRO_DE_META.z m do meio), o goleiro cobra com o pé como qualquer bola parada; adversários fora da área até a bola
 * rolar, companheiros podem receber dentro dela. A IA sorteia na montagem se vai sair curto (TIRO_DE_META.curta, para
 * um zagueiro aberto e livre) ou longo.
 */
function montarTiroDeMeta(m) {
  const pr = m.parada;
  const t = pr.time;
  let g = null;
  for (const o of m.jogadores) if (o.time === t && o.posicao === 'GOL') { g = o; break; }
  if (!g) { montarBolaParada(m); return; }
  limparAcoes(m);
  const s = -m.ataca[t];                    // lado do gol do time (x = s · 52,5)
  const x = s * (CAMPO.meioX - CAMPO.pequenaArea.profundidade + TIRO_DE_META.dentro);
  const z = (pr.z >= 0 ? 1 : -1) * Math.min(Math.abs(pr.z), TIRO_DE_META.z);
  pr.x = x; pr.z = z;
  const rumo = MD.atan2(-z * 0.3, -s);
  const levado = cobradorNoPonto(m, g, x, z, rumo);
  // Regra 16: só o time que cobra fica na área. Quem é do outro time e está dentro vai para fora já na montagem (com
  // corte de câmera, como no escanteio) — antes eles saíam andando pela parede e o humano cobrava com eles na área
  let tirou = false;
  for (const o of m.jogadores) {
    if (o.time === t) continue;
    restricaoParada(m, o, o.x, o.z, _r);
    if (MD.hypot(_r.x - o.x, _r.z - o.z) <= 0.05) continue;
    teleportar(o, _r.x, _r.z, MD.atan2(z - _r.z, x - _r.x));
    tirou = true;
  }
  m.partida.estado = 'parada'; m.partida.desde = m.tick;
  fecharMontagem(m, g, levado);
  pr.curta = uniforme(m.rng) < TIRO_DE_META.curta;
  colocarNaCorrida(m, g, rumo); // a corrida da cobrança (item 70, P1): longa ou curta pela escolha da IA
  m.eventos.push({ tipo: 'tiroDeMeta', time: t, id: g.id, levado: pr.levado });
  if (tirou) m.eventos.push({ tipo: 'corteBolaParada', parada: 'tiroDeMeta' });
}

/**
 * Ponto (x, z) que o jogador j pode ocupar durante a parada (a IA mira nele; a parede segura nele):
 * saída — todos no próprio campo e os adversários fora do círculo; lateral e escanteio — adversários
 * a ≥ raio da bola; tiro de meta — adversários fora da área. Escreve em `out` e devolve `out`. Sem
 * parada (ou já cobrada), e para o cobrador: o próprio ponto.
 */
export function restricaoParada(m, j, x, z, out = { x: 0, z: 0 }) {
  out.x = x; out.z = z;
  const p = m.parada;
  if (!p || p.rolou || j.id === p.cobrador) return out;
  const folga = PARTIDA.folgaRaio;
  if (p.tipo === 'penalti') return restricaoPenalti(m, p, j, out);
  if (p.tipo === 'saida') {
    const lado = m.ataca[j.time];
    if (out.x * lado > -0.3) out.x = -0.3 * lado;   // cada um no seu campo
    if (j.time === p.time) return out;
  } else if (j.time === p.time) return p.barreira && p.barreira.n >= 3 ? foraDaBarreira(p.barreira, out) : out;
  if (p.raio === 'area') {
    const s = -m.ataca[p.time], gx = s * CAMPO.meioX;
    const prof = CAMPO.area.profundidade + folga, larg = CAMPO.area.largura / 2 + folga;
    const dx = Math.abs(out.x - gx), dz = Math.abs(out.z);
    if (dx < prof && dz < larg) {
      // sai pelo lado mais perto (frente ou lado da área)
      if (prof - dx <= larg - dz) out.x = gx - s * prof;
      else out.z = (out.z >= 0 ? 1 : -1) * larg;
    }
    return out;
  }
  const dx = out.x - p.x, dz = out.z - p.z, d = MD.hypot(dx, dz), r = p.raio + folga;
  if (d < r) {
    // (item 11) tiro livre indireto perto do gol (a barreira na linha, Regra 13.2): quem está NA linha do gol entre as traves
    // fica; senão, o ponto permitido mais perto — a 9,15 m (se cair dentro do campo) ou na linha entre as traves
    const br = p.barreira;
    if (br && br.linha) {
      const lado = m.ataca[p.time];
      if (Math.abs(out.x - br.xLinha) <= BARREIRA_LINHA_FOLGA && Math.abs(out.z) <= br.zMax + 0.05) return out;
      pontoNaLinha(br, out.x, out.z, _pl);
      let rx, rz;
      if (d < 1e-6) { rx = p.x - lado * r; rz = p.z; } else { rx = p.x + dx * r / d; rz = p.z + dz * r / d; }
      const dentro = (CAMPO.meioX - rx * lado) >= BARREIRA.linha.dentro - 1e-9 && Math.abs(rz) <= CAMPO.meioZ;
      if (!dentro || MD.hypot(_pl.x - x, _pl.z - z) < MD.hypot(rx - x, rz - z)) { out.x = _pl.x; out.z = _pl.z; } else { out.x = rx; out.z = rz; }
      return out;
    }
    if (d < 1e-6) { out.x = p.x - m.ataca[p.time] * r; out.z = p.z; } else { out.x = p.x + dx * r / d; out.z = p.z + dz * r / d; }
  }
  return out;
}
const _pl = { x: 0, z: 0 }, BARREIRA_LINHA_FOLGA = 0.35;

/** Atacante a ≥ BARREIRA.ataque m do corpo de cada um da barreira (Regra 13): sai pelo lado mais perto. */
function foraDaBarreira(br, out) {
  const r = BARREIRA.ataque + 2 * BARREIRA.corpo + PARTIDA.folgaRaio * 0.4;
  for (let it = 0; it < 2; it++) {
    for (const q of br.pontos) {
      const dx = out.x - q.x, dz = out.z - q.z, d = MD.hypot(dx, dz);
      if (d >= r) continue;
      if (d < 1e-6) { out.x = q.x - r; continue; }
      out.x = q.x + dx * r / d; out.z = q.z + dz * r / d;
    }
  }
  return out;
}

/**
 * Pênalti (Regra 14.1): todos — dos dois times — fora da área, a ≥ 9,15 m da marca (a meia-lua) e atrás da linha da
 * bola, menos o cobrador e o goleiro de quem defende (este na linha do gol, entre as traves).
 */
function restricaoPenalti(m, p, j, out) {
  const lado = m.ataca[p.time], gx = lado * CAMPO.meioX;
  if (j.time !== p.time && j.posicao === 'GOL') {
    // NA linha — Regra 14, um pé sobre ela no chute — a DISPUTA.goleiroLinha m, na disputa e na partida (P2 do item 70: na
    // partida a parede o deixava ir a 0,6 m e a IA dele ia para a bissetriz)
    out.x = gx - lado * clamp((gx - out.x) * lado, 0, DISPUTA.goleiroLinha);
    // o goleiro do humano: só o passo para o lado escolhido (GOLEIRO.penalti.passo), não até a trave (sim.js
    // goleiroComoLinha); a IA, a largura do gol
    const humano = m.humanos.includes(j.time) && m.controlado[j.time] === j.id && !m.iaJoga?.[j.time];
    const zMax = humano ? GOLEIRO.penalti.passo : CAMPO.gol.largura / 2 - 0.3;
    out.z = clamp(out.z, -zMax, zMax);
    return out;
  }
  const folga = PARTIDA.folgaRaio;
  const prof = CAMPO.area.profundidade + folga, larg = CAMPO.area.largura / 2 + folga;
  const dx = (gx - out.x) * lado, dz = Math.abs(out.z);
  if (dx < prof && dz < larg) {
    if (prof - dx <= larg - dz) out.x = gx - lado * prof;
    else out.z = (out.z >= 0 ? 1 : -1) * larg;
  }
  const cx = out.x - p.x, cz = out.z - p.z, d = MD.hypot(cx, cz), r = PARTIDA.raio.penalti + folga;
  if (d < r) {
    if (d < 1e-6) { out.x = p.x - lado * r; } else { out.x = p.x + cx * r / d; out.z = p.z + cz * r / d; }
    if ((out.x - p.x) * lado > -0.3) { out.x = p.x - lado * r; out.z = p.z; } // atrás da linha da bola
  }
  return out;
}

const _r = { x: 0, z: 0 };
const _b = { d: 0, nx: 0, nz: 0 };

/**
 * Borda de uma restrição da parada vista do ponto (x, z): `d` = distância com sinal até a borda
 * (> 0 do lado permitido; < 0 dentro da zona proibida) e (nx, nz) = normal unitária que aponta para
 * o lado permitido. k: 0 = o próprio campo (saída), 1 = o raio / a área. Devolve false se a
 * restrição não vale para j (escreve em _b).
 */
function bordaParada(m, p, j, x, z, k) {
  const folga = PARTIDA.folgaRaio;
  if (k === 0) {
    if (p.tipo !== 'saida') return false;
    const lado = m.ataca[j.time];
    _b.d = -0.3 - x * lado; _b.nx = -lado; _b.nz = 0;
    return true;
  }
  // pênalti: a área atacada (k = 1) e a meia-lua (k = 2) para todos, menos o goleiro de quem defende (o da linha)
  if (p.tipo === 'penalti') {
    if (j.time !== p.time && j.posicao === 'GOL') return false;
    if (k === 1) return bordaArea(m.ataca[p.time], x, z);
    const dx = x - p.x, dz = z - p.z, dd = MD.hypot(dx, dz);
    _b.d = dd - (PARTIDA.raio.penalti + folga);
    if (dd < 1e-6) { _b.nx = -m.ataca[p.time]; _b.nz = 0; } else { _b.nx = dx / dd; _b.nz = dz / dd; }
    return true;
  }
  if (k === 2) return false;
  if (j.time === p.time) return false;
  if (p.raio === 'area') return bordaArea(-m.ataca[p.time], x, z);
  const dx = x - p.x, dz = z - p.z, dd = MD.hypot(dx, dz);
  _b.d = dd - (p.raio + folga);
  if (dd < 1e-6) { _b.nx = -m.ataca[p.time]; _b.nz = 0; } else { _b.nx = dx / dd; _b.nz = dz / dd; }
  return true;
}

/** Borda da área do gol em x = s · 52,5 vista de (x, z) (escreve em _b; como bordaParada). */
function bordaArea(s, x, z) {
  const folga = PARTIDA.folgaRaio;
  {
    const gx = s * CAMPO.meioX;
    const prof = CAMPO.area.profundidade + folga, larg = CAMPO.area.largura / 2 + folga;
    const ax = Math.abs(x - gx), az = Math.abs(z);
    const sx = x - gx >= 0 ? 1 : -1, sz = z >= 0 ? 1 : -1;
    const ex = ax - prof, ez = az - larg;   // > 0: fora por aquele lado
    if (ex > 0 && ez > 0) {
      const d = MD.hypot(ex, ez);
      _b.d = d; _b.nx = sx * ex / d; _b.nz = sz * ez / d;
    } else if (ex > 0 || ez > 0) {
      if (ex >= ez) { _b.d = ex; _b.nx = sx; _b.nz = 0; } else { _b.d = ez; _b.nx = 0; _b.nz = sz; }
    } else if (-ex <= -ez) {
      // dentro: sai pelo lado mais perto (frente da área), como restricaoParada
      _b.d = ex; _b.nx = -s; _b.nz = 0;
    } else { _b.d = ez; _b.nx = 0; _b.nz = sz; }
    return true;
  }
}

/**
 * Parede da parada PELA LOCOMOÇÃO (sim.js chama no passo 2, antes de passoCorpo): muda só o pedido
 * de movimento `mv` = {dx, dz, vel, rumoAlvo} de quem tem restrição (restricaoParada), nunca a posição
 * do corpo — os pés seguem pela passada, sem pé plantado arrastado (antes a parede empurrava o corpo
 * até 7 m/s com os pés no chão: teste-patinacao). Vale da bola morta (lateral, escanteio e tiro de
 * meta; a saída é montada por teleporte) até a bola rolar; o cobrador fica de fora.
 *  - dentro da zona: sai andando pelo caminho mais curto (o ponto de restricaoParada), mais depressa
 *    quanto mais fundo (até PARTIDA.empurrao m/s);
 *  - fora: a componente do pedido para dentro fica limitada pela distância até a borda (dá para frear
 *    antes dela com PARTIDA.freioParede m/s²): ninguém entra, e quem corre para a borda freia;
 *  - o CORPO indo para dentro (trombada perto da borda, ou chegando embalado quando a bola morre) — fora,
 *    mais depressa do que nem a freada normal (JOGADOR.freio) para antes da borda; dentro, ainda entrando:
 *    o pedido vira a velocidade do CORPO refletida na borda (a componente para dentro vira para fora, a de
 *    lado fica; dentro, para fora pelo menos a velocidade de saída). A locomoção então freia a entrada pela
 *    aceleração lateral (até JOGADOR.latCorte) e pela freada. Antes a parede só limitava o PEDIDO: o corpo
 *    correndo de lado com a velocidade para dentro da trombada a perdia só pela aceleração lateral (e a
 *    aceleração ao longo do pedido de lado ainda a aumentava); já dentro, o "sai pelo caminho mais curto"
 *    virava inversão (freia tudo na linha, a componente para dentro quase inteira) — passava a folga e o
 *    raio (teste-partida C e F: o lateral empurrado por um companheiro a 0,4 m da meia-lua do pênalti; o
 *    ponta embalado no ponto do lateral).
 * Devolve `mv` (sem mudança) ou um pedido novo. Pura.
 */
export function paredeParada(m, j, mv) {
  const p = m.parada;
  if (!p || p.rolou || j.id === p.cobrador || j.papel === 'parado') return mv;
  if (p.cobrador == null && p.tipo === 'saida') return mv;
  // dentro de alguma restrição: sai pelo ponto mais perto
  restricaoParada(m, j, j.x, j.z, _r);
  const ox = _r.x - j.x, oz = _r.z - j.z, od = MD.hypot(ox, oz);
  if (od > PARTIDA.dentroParede) {
    const vel = clamp(Math.sqrt(2 * PARTIDA.freioParede * (od + PARTIDA.margemParede)), PARTIDA.saiParede, PARTIDA.empurrao);
    const nx = ox / od, nz = oz / od, vN = j.vx * nx + j.vz * nz; // vN < 0: o corpo ainda está entrando
    if (vN >= 0) return { dx: nx, dz: nz, vel, rumoAlvo: mv.rumoAlvo };
    // ainda entrando: a velocidade do corpo refletida (a de lado fica; para fora, pelo menos `vel`)
    const sai = Math.max(vel, -vN) - vN;
    const wx = j.vx + sai * nx, wz = j.vz + sai * nz, w = MD.hypot(wx, wz);
    return { dx: wx / w, dz: wz / w, vel: w, rumoAlvo: mv.rumoAlvo };
  }
  // fora: tira do pedido a velocidade para dentro que não daria para frear antes da borda
  let wx = mv.dx * mv.vel, wz = mv.dz * mv.vel, mudou = false;
  for (let k = 0; k < 3; k++) {
    if (!bordaParada(m, p, j, j.x, j.z, k)) continue;
    // o CORPO (não o pedido) vem para dentro mais depressa do que a freada normal para antes da borda:
    // o pedido é a velocidade dele refletida na borda (freada de emergência pela locomoção)
    const vCorpo = -(j.vx * _b.nx + j.vz * _b.nz);
    if (vCorpo > Math.sqrt(2 * JOGADOR.freio * Math.max(0, _b.d))) {
      wx = j.vx + 2 * vCorpo * _b.nx; wz = j.vz + 2 * vCorpo * _b.nz; mudou = true;
      continue;
    }
    const vMax = Math.sqrt(2 * PARTIDA.freioParede * Math.max(0, _b.d - PARTIDA.margemParede));
    const vIn = -(wx * _b.nx + wz * _b.nz);
    if (vIn > vMax) { const c = vIn - vMax; wx += c * _b.nx; wz += c * _b.nz; mudou = true; }
  }
  if (!mudou) return mv;
  const vel = MD.hypot(wx, wz);
  if (vel < 1e-6) return { dx: mv.dx, dz: mv.dz, vel: 0, rumoAlvo: mv.rumoAlvo };
  return { dx: wx / vel, dz: wz / vel, vel, rumoAlvo: mv.rumoAlvo };
}

/**
 * Ninguém (fora o cobrador) está dentro da restrição da parada (mais de 5 cm para dentro da borda
 * com a folga)? A IA só cobra com a zona livre — ou, sem ela, PARTIDA.livreAte s antes do limite
 * da parada (trava proibida). t (s; a corrida da cobrança, item 70): quem ainda está dentro mas sai
 * em até t s, pela velocidade com que a parede o tira (paredeParada), já conta como fora — a IA
 * começa a corrida antes e bate quando a zona já está livre. Sem t, como antes.
 */
export function zonaLivre(m, t = 0) {
  const pr = m.parada;
  if (!pr || pr.cobrador == null) return false;
  for (const j of m.jogadores) {
    if (j.id === pr.cobrador || j.papel === 'parado') continue;
    restricaoParada(m, j, j.x, j.z, _r);
    const od = MD.hypot(_r.x - j.x, _r.z - j.z);
    if (od <= 0.05) continue;
    if (!(t > 0)) return false;
    const vel = clamp(Math.sqrt(2 * PARTIDA.freioParede * (od + PARTIDA.margemParede)), PARTIDA.saiParede, PARTIDA.empurrao);
    if (od / vel + CORRIDA_COBRANCA.folgaZona > t) return false;
  }
  return true;
}

/**
 * A IA pode cobrar agora: depois de pronta + atraso, com a zona livre (ou perto do limite). ant (ticks; a corrida da
 * cobrança, item 70): a hora e as esperas adiantadas da corrida prevista — a IA começa a correr antes e a bola rola na hora
 * de antes. Sem ant, como antes.
 */
function iaPodeCobrar(m, ant = 0) {
  const pr = m.parada;
  if (m.tick < pr.pronta + pr.atraso - ant) return false;
  // pênalti (Regra 14: a cobrança só depois do sinal do árbitro): a corrida da IA começa no apito, não antes
  if (ant > 0 && pr.tipo === 'penalti' && m.tick < pr.pronta) return false;
  const t = ant * PASSO;
  // saída curta do tiro de meta: o goleiro espera os zagueiros abrirem (até TIRO_DE_META.esperaMax s da bola morta)
  if (pr.tipo === 'tiroDeMeta' && pr.curta && m.tick - pr.inicio < seg(TIRO_DE_META.esperaMax) - ant && !zagueirosAbertos(m, pr.time, t)) return false;
  // tiro livre indireto com a barreira na linha (item 11): espera quem recebe o toque curto chegar ao lado da bola (até o
  // limite da zona)
  const limite = m.tick - pr.inicio >= seg(PARTIDA.paradaMax - PARTIDA.livreAte) - ant;
  if (pr.tipo === 'tiroLivre' && pr.barreira?.linha && pr.rolador != null && !limite && !roladorNoLugar(m, pr)) return false;
  return zonaLivre(m, t) || limite;
}

/** A IA (ou a demo pelo humano) já pode cobrar a parada de agora? (testes: tools/teste-corrida-cobranca.mjs C13) */
export function iaPodeCobrarAgora(m) {
  const pr = m.parada;
  return !!pr && !pr.rolou && pr.cobrador != null && iaPodeCobrar(m, antecipa(pr));
}

/** Quem recebe o toque curto do indireto (pr.rolador) já está ao lado da bola (a ≤ 1 m do lugar dele)? */
function roladorNoLugar(m, pr) {
  const o = jogadorPorId(m, pr.rolador);
  if (!o) return true;
  const a = alvoBolaParada(m, o, _za);
  return !a || MD.hypot(a.x - o.x, a.z - o.z) <= 1;
}

const _za = { x: 0, z: 0, correr: false };
/**
 * Os zagueiros do time `t` já estão nos lugares da saída curta (a ≤ TIRO_DE_META.chegou m)? tc (s; a corrida da
 * cobrança, item 70): quem ainda não chegou mas chega até o fim dela, na velocidade com que vem vindo, já conta.
 */
function zagueirosAbertos(m, t, tc = 0) {
  for (const o of m.jogadores) {
    if (o.time !== t || o.posDetalhe !== 'ZAG') continue;
    const a = alvoBolaParada(m, o, _za);
    if (!a) continue;
    const dx = a.x - o.x, dz = a.z - o.z, d = MD.hypot(dx, dz);
    if (d <= TIRO_DE_META.chegou) continue;
    const vr = d > 1e-6 ? (o.vx * dx + o.vz * dz) / d : 0;
    if (!(tc > 0) || vr < TIRO_DE_META.chegaVel || (d - TIRO_DE_META.chegou) / vr > tc) return false;
  }
  return true;
}

// ------------------------------------------------------------------------------- cobrança

/**
 * Alvo da cobrança para a IA (pura): {dx, dz (direção, unitária), tipo, forca, para (id | null)}.
 *  saída: o companheiro mais perto atrás da bola (toque curto para trás);
 *  lateral: o companheiro de linha a 6–30 m com a linha de passe mais livre (riscoLinha), um pouco à
 *    frente de preferência; sem ninguém livre, lançamento ao longo da linha;
 *  escanteio: cruzamento (lançamento; acoes.js escolhe a zona pelo companheiro mais perto dela);
 *  tiro livre (indireto, do impedimento): como o lateral, sem passar para quem está impedido; sem ninguém livre,
 *    lançamento para a frente; com a barreira na linha (item 11: o indireto a menos de 9,15 m do gol), o toque curto para
 *    quem espera ao lado da bola (pr.rolador).
 */
const _li = { u: 0, x: 0, defensor: null, parte: null };
const _al = { x: 0, z: 0 }, _ops = [];
const COS_LONGO = MD.cos(35 * Math.PI / 180);
/**
 * Direção (dx, dz) que, pela conta da mira do chute do acoes.js (lat × meio gol × 1,4), põe a bola em z = zm (m do
 * meio do gol, no referencial de quem ataca: + = à direita de quem chuta para o gol).
 */
function dirParaZ(b, lado, zm) {
  const gx = lado * CAMPO.meioX;
  const a = MD.atan2(-b.z, gx - b.x) + MD.asin(clamp(zm / (CAMPO.gol.largura / 2 * 1.4), -0.99, 0.99));
  return { dx: MD.cos(a), dz: MD.sin(a) };
}
export function alvoCobranca(m, j, tipo = m.parada?.tipo) {
  const b = m.bola.p;
  const lado = ataca(m, j.time);
  const F = PARTIDA.forcaCobranca;
  if (tipo === 'escanteio') {
    // a zona sorteada na montagem pelo setor do analógico do cruzamento (acoes.js: + = para a linha de fundo = 1º pau;
    // 0 = atravessado = 2º pau; − = para trás = marca do pênalti)
    const zi = m.parada?.zonaIA;
    if (zi != null) {
      const phi = [0.8, 0, -0.8][zi] ?? 0, sz = b.z >= 0 ? 1 : -1;
      return { dx: MD.sin(phi) * lado, dz: -MD.cos(phi) * sz, tipo: 'lancamento', forca: F.escanteio, para: null };
    }
    const tx = lado * (CAMPO.meioX - CAMPO.marcaPenalti) - b.x, tz = -b.z, l = MD.hypot(tx, tz) || 1;
    return { dx: tx / l, dz: tz / l, tipo: 'lancamento', forca: F.escanteio, para: null };
  }
  const pr = m.parada;
  // lateral (Regra 15): a opção sorteada na montagem (lateral.js opcoesLateral) ou o arremesso longo na área
  if (tipo === 'lateral' && pr) {
    if (pr.longa) {
      alvoLongoNaArea(m, j, _al);
      let para = null, dm = Infinity;
      for (const o of m.jogadores) {
        if (o.time !== j.time || o.id === j.id || o.posicao === 'GOL') continue;
        const d = MD.hypot(o.x - _al.x, o.z - _al.z);
        if (d < dm) { dm = d; para = o; }
      }
      const tx = _al.x - b.x, tz = _al.z - b.z, l = MD.hypot(tx, tz) || 1;
      return { dx: tx / l, dz: tz / l, tipo: 'lancamento', forca: 1, para: para ? para.id : null, longo: { x: _al.x, z: _al.z } };
    }
    const ops = opcoesLateral(m, j, _ops);
    if (ops.length) {
      const o = ops[Math.min(pr.opcaoIA ?? 0, ops.length - 1)];
      const ox = o.x - b.x, oz = o.z - b.z, l = MD.hypot(ox, oz) || 1;
      return { dx: ox / l, dz: oz / l, tipo: 'passe', forca: F.lateral, para: o.id };
    }
  }
  // tiro de meta (Regra 16): curto para o zagueiro aberto e livre (sorteado na montagem: pr.curta), senão longo para o
  // companheiro mais adiantado (no tiro de meta não há impedimento)
  if (tipo === 'tiroDeMeta') {
    if (pr && pr.curta) {
      let mel = null, ms = Infinity;
      for (const o of m.jogadores) {
        if (o.time !== j.time || o.id === j.id || o.posicao === 'GOL' || o.papel === 'parado' || o.carrinho) continue;
        const d = MD.hypot(o.x - b.x, o.z - b.z);
        if (d < 6 || d > 32) continue;
        let dAdv = Infinity;
        for (const q of m.jogadores) if (q.time !== j.time) dAdv = Math.min(dAdv, MD.hypot(q.x - o.x, q.z - o.z));
        if (dAdv < TIRO_DE_META.curtoLivre) continue;
        const sc = 20 * riscoLinha(m, j, b.x, b.z, o.x, o.z, 12) + 0.2 * d - (o.posDetalhe === 'ZAG' ? 3 : 0);
        if (sc < ms || (sc === ms && o.id < mel.id)) { ms = sc; mel = o; }
      }
      if (mel && ms < 8) {
        const ox = mel.x - b.x, oz = mel.z - b.z, l = MD.hypot(ox, oz) || 1;
        return { dx: ox / l, dz: oz / l, tipo: 'passe', forca: F.saida, para: mel.id };
      }
    }
    let mel = null, mu = -Infinity;
    for (const o of m.jogadores) {
      if (o.time !== j.time || o.id === j.id || o.posicao === 'GOL') continue;
      const u = o.x * lado;
      if (u > mu || (u === mu && o.id < mel.id)) { mu = u; mel = o; }
    }
    if (mel) {
      const ox = mel.x - b.x, oz = mel.z - b.z, l = MD.hypot(ox, oz) || 1;
      return { dx: ox / l, dz: oz / l, tipo: 'lancamento', forca: F.tiroDeMetaLongo, para: mel.id };
    }
    return { dx: lado, dz: 0, tipo: 'lancamento', forca: F.tiroDeMetaLongo, para: null };
  }
  // pênalti: o canto sorteado na montagem (pr.miraZ, m do meio do gol) e a força
  if (tipo === 'penalti' && pr) return { ...dirParaZ(b, lado, pr.miraZ ?? 2.75), tipo: 'chute', forca: pr.forca ?? 0.8, para: null };
  // tiro livre DIRETO perto do gol: chute no canto longe do goleiro
  if (tipo === 'tiroLivre' && pr && pr.direto) {
    const gx = lado * CAMPO.meioX, dGol = MD.hypot(gx - b.x, b.z);
    if (dGol <= PARTIDA.tiroLivreDireto.chuteMax && Math.abs(b.z) < CAMPO.area.largura / 2) {
      let gz = 0;
      for (const o of m.jogadores) if (o.time !== j.time && o.posicao === 'GOL') { gz = o.z * lado; break; }
      const T = PARTIDA.tiroLivreDireto;
      return { ...dirParaZ(b, lado, gz > 0 ? -2.6 : 2.6), tipo: 'chute', forca: lerp(T.forca[0], T.forca[1], clamp((dGol - 16) / 14, 0, 1)), para: null };
    }
  }
  // tiro livre INDIRETO com a barreira na linha (item 11): a IA rola curto para quem espera ao lado da bola
  // (bolas-paradas.js rolador) — ele bate; a bola precisa de dois toques (Regra 13)
  if (tipo === 'tiroLivre' && pr && !pr.direto && pr.barreira?.linha && pr.rolador != null) {
    const o = jogadorPorId(m, pr.rolador);
    const ox = o ? o.x - b.x : 0, oz = o ? o.z - b.z : 0, l = MD.hypot(ox, oz);
    if (o && l >= 1 && l <= BARREIRA.linha.rolaMax) return { dx: ox / l, dz: oz / l, tipo: 'passe', forca: F.saida, para: o.id };
  }
  let mel = null, ms = Infinity;
  if (tipo === 'tiroLivre') linhaImpedimento(m, j.time, _li);
  for (const o of m.jogadores) {
    // (no carrinho — carrinho.js —, deitado: ninguém passa para ele; item 78)
    if (o.time !== j.time || o.id === j.id || o.posicao === 'GOL' || o.papel === 'parado' || o.carrinho) continue;
    if (tipo === 'tiroLivre' && emPosicaoDeImpedimento(m, o, _li.u)) continue;
    const ox = o.x - b.x, oz = o.z - b.z, d = MD.hypot(ox, oz);
    const u = ox * lado; // à frente (+) ou atrás (−) da bola
    let s;
    if (tipo === 'saida') {
      if (u > -1.5 || d > 25) continue;
      s = d + 15 * riscoLinha(m, j, b.x, b.z, o.x, o.z, 10);
    } else {
      if (d < 6 || d > 30) continue;
      s = 20 * riscoLinha(m, j, b.x, b.z, o.x, o.z, 12) + 0.3 * Math.abs(d - 14) - 0.1 * clamp(u, -10, 15);
    }
    if (s < ms || (s === ms && o.id < mel.id)) { ms = s; mel = o; }
  }
  if (mel && (tipo === 'saida' || ms < 12)) {
    const ox = mel.x - b.x, oz = mel.z - b.z, l = MD.hypot(ox, oz) || 1;
    return { dx: ox / l, dz: oz / l, tipo: 'passe', forca: tipo === 'saida' ? F.saida : tipo === 'tiroLivre' ? F.tiroLivre : F.lateral, para: mel.id };
  }
  if (tipo === 'saida') return { dx: -lado, dz: 0, tipo: 'passe', forca: F.saida, para: null };
  // tiro livre (indireto) sem ninguém livre: lançamento para a frente, para o meio do campo
  if (tipo === 'tiroLivre') {
    const dz = clamp(-b.z / 30, -0.4, 0.4), l = MD.hypot(1, dz);
    return { dx: lado / l, dz: dz / l, tipo: 'lancamento', forca: F.tiroLivreLongo, para: null };
  }
  // lateral sem ninguém livre: lançamento para a frente, ao longo da linha (um pouco para dentro)
  const dz = -Math.sign(b.z) * 0.35, l = MD.hypot(1, dz);
  return { dx: lado / l, dz: dz / l, tipo: 'lancamento', forca: F.lateralLonga, para: null };
}

/**
 * Entrada do humano jogada pela IA na cobrança (a demonstração e quem não mexe no controle):
 * aponta o analógico para o alvo e aperta o botão pelo tempo da força a partir do 1º tick em que a cobrança pode sair
 * (pr.iaPodeDesde; e de novo a cada PARTIDA.repeteCobranca s, se a cobrança não saiu). Pura (função do estado).
 */
export function entradaCobranca(m, j) {
  const pr = m.parada;
  if (!pr || pr.rolou || pr.cobrador !== j.id) return { x: 0, z: 0, botoes: 0 };
  const a = alvoCobranca(m, j, pr.tipo);
  // (a corrida da cobrança, item 70: o aperto adiantado da corrida prevista; na corrida, nada)
  if (pr.corrida && pr.corrida.estado === 'corre') return { x: a.dx, z: a.dz, botoes: 0 };
  const ant = antecipa(pr);
  if (!iaPodeCobrar(m, ant)) return { x: a.dx, z: a.dz, botoes: 0 };
  const k = Math.max(2, Math.round(a.forca * ACOES.cargaCheia / PASSO));
  // (item 145) o 1º tick em que a cobrança pode sair (pr.iaPodeDesde, marcado no cobrar; null = é agora) caindo FORA da
  // janela do aperto do ciclo contado de pronta + atraso − antecipação (a espera dos zagueiros, da zona livre ou de quem
  // recebe o toque curto) recomeça o ciclo nele: antes o 1º aperto esperava o próximo ciclo e a bola rolava até ~1 s depois
  // de poder (o D2 do teste-dois-humanos: aos 6,00 s com a corrida começada aos 4,83 s). Dentro da janela (o pênalti, que
  // só corre no apito), o ciclo de sempre (o C5 do teste-corrida-cobranca)
  const t0 = pr.pronta + pr.atraso - ant, ciclo = seg(PARTIDA.repeteCobranca), tp = pr.iaPodeDesde ?? m.tick;
  const fase = (m.tick - ((tp - t0) % ciclo < k ? t0 : tp)) % ciclo;
  return { x: a.dx, z: a.dz, botoes: fase < k ? BOTAO_ACAO[a.tipo] : 0 };
}

/**
 * Antes do passo, com a parada montada e ainda não cobrada: o cobrador (parado: a simulação não lê a
 * entrada dele) recebe a entrada do humano — ou a da IA, se ele não é do humano ou se o humano passou
 * de PARTIDA.cobrancaHumanoMax s — e, com o pedido feito (botão solto), a cobrança sai já, pela mesma
 * ação do jogo (executarAcao). Devolve true se a bola rolou.
 */
export function cobrar(m, entrada) {
  const pr = m.parada;
  if (!pr || pr.rolou || pr.cobrador == null) return false;
  const c = jogadorPorId(m, pr.cobrador);
  if (!c || c.papel !== 'parado') return false;
  // a corrida da cobrança em andamento (item 70, P1; corrida.js): o pedido de movimento, o toque marcado e o 2º toque da
  // cavadinha da pessoa — o contato sai no passo (sim.js)
  const cr = pr.corrida;
  if (cr && cr.estado === 'corre') { correrCobranca(m, c, cr, entrada); return false; }
  // parado com a bola no pé: a condução não "ajeita" a bola (ela fica no ponto até a cobrança)
  if (c.cond) { c.cond.toque = null; c.cond.busca = false; }
  // lateral: no meio do arco do arremesso, a bola sai das mãos na hora da soltura
  if (pr.tipo === 'lateral' && pr.arremesso) {
    if (m.tick < pr.arremesso.solta) return false;
    return soltarLateral(m, c);
  }
  const humano = m.humanos.includes(c.time) && m.controlado[c.time] === c.id;
  const iaAssume = !humano || m.tick - pr.inicio >= seg(PARTIDA.cobrancaHumanoMax);
  // (item 145) o 1º tick em que a IA poderia cobrar pelo humano (a demo, o bit IA do online, o Simular o resto: o ciclo do
  // aperto da entradaCobranca conta dele). Fora do hash; a pessoa não lê
  if (humano && pr.iaPodeDesde == null && iaPodeCobrar(m, antecipa(pr))) pr.iaPodeDesde = m.tick;
  if (iaAssume) {
    if (!iaPodeCobrar(m, antecipa(pr))) { c.pedido = null; c.carga = null; return false; }
    c.carga = null;
    c.pedido = pedidoDaIA(m, c, pr);
  } else {
    // os botões valem já na montagem (o cobrador já é o controlado e os botões de ataque já aparecem): o aperto feito
    // antes da hora forma o pedido e ele ESPERA a bola ficar pronta — antes os botões eram zerados até `pronta` e o
    // toque se perdia (auditoria dos botões, 12/10: também na saída logo depois do replay do gol)
    // menos o CHUTE da cobrança a gol (pênalti e tiro livre direto): ele só conta a partir de `pronta` — força e mira são
    // as do aperto com a bola pronta. Guardado, o toque antes da hora (ansioso, ou ainda o do lance da falta) batia
    // sozinho na hora da bola pronta, fraco e sem a mira, e o aperto de verdade era ignorado (contraprova, B15)
    const aGol = pr.tipo === 'penalti' || (pr.tipo === 'tiroLivre' && pr.direto);
    // a pessoa (não a demo nem a cobrança da IA pelo humano): dois toques no CHUTE = cavadinha (acoes.js)
    c.porHumano = !!entrada && !entrada.ia && !entrada.iaCobra;
    // a cobrança da IA pelo humano (a demo) com corrida (item 70): como a da IA, começa a corrida antes da bola pronta
    const iaCorre = !!cr && !!entrada && !!entrada.iaCobra;
    // os estilos do pênalti da pessoa (item 70, P2): PARADINHA e PULINHO apertados antes do soltar ficam marcados
    if (pr.tipo === 'penalti' && c.porHumano) {
      const b = entrada.botoes ?? 0;
      if (b & BOTAO.PARADINHA) pr.estiloPedido = 'paradinha'; else if (b & BOTAO.PULINHO) pr.estiloPedido = 'pulinho';
    }
    aplicarEntrada(c, aGol && m.tick < pr.pronta && entrada && !iaCorre ? { x: entrada.x ?? 0, z: entrada.z ?? 0, mx: entrada.mx, mz: entrada.mz, botoes: (entrada.botoes ?? 0) & ~BOTAO.CHUTE } : entrada, m.tick);
    c.pedidoPedalada = false; // parado não pedala (o pedido ficaria para depois da cobrança)
    // cobrança mirada da pessoa (mira.js; a IA e a demo não)
    if (c.porHumano && TIPOS_MIRA.includes(pr.tipo)) {
      pr.mira ??= criarMira(m, pr);
      atualizarMira(m, c, pr.mira, pr.tipo);
    }
    atualizarBotoesAcao(m, c);
    // bola parada não é chutada a gol — menos o pênalti e o tiro livre direto: o CHUTE (o botão maior, que aparece na
    // cobrança) vira a cobrança padrão do tipo — passe na saída, lançamento no resto (antes era jogado fora)
    // o tipo pelo botão, uma vez por pedido (a mira e a curva valem as da hora do chute)
    if (c.pedido && pr.mira && !c.pedido.cavadinha && c.pedido.mirada === undefined) {
      const tm = tipoMirado(m, pr, c.pedido.tipo, c.pedido.mod);
      if (comTrajetoria(tm)) { c.pedido.mirada = { tipo: tm }; c.pedido.tipo = tm === 'chute' ? 'chute' : 'lancamento'; c.pedido.mod = false; }
      else c.pedido.mirada = null;
    }
    if (c.pedido && c.pedido.tipo === 'chute' && pr.tipo !== 'penalti' && !(pr.tipo === 'tiroLivre' && pr.direto)) {
      c.pedido.tipo = pr.tipo === 'saida' ? 'passe' : 'lancamento';
      c.pedido.mod = false;
    }
    // ainda montando: o pedido fica guardado (renovado) até `pronta` — o chute a gol formado antes da hora (a carga que
    // vinha do lance) não: a cobrança a gol é a do aperto com a bola pronta
    if (c.pedido && m.tick < pr.pronta && !iaCorre) {
      if (aGol && c.pedido.tipo === 'chute') c.pedido = null; else c.pedido.tick = m.tick;
      return false;
    }
    // tiro de meta (Regra 16): o humano só cobra com a área livre de adversários (o pedido espera; com a corrida, quem sai
    // até o fim dela já conta)
    if (c.pedido && pr.tipo === 'tiroDeMeta' && !zonaLivre(m, cr ? cr.ticks * PASSO : 0)) return false;
  }
  if (!c.pedido) return false;
  // dois toques no CHUTE (pênalti, tiro livre direto: cavadinha, acoes.js): o toque rápido espera a janela do 2º toque
  // e o 2º toque, ser solto — com a corrida (item 70), não: ela começa já e a janela vale a corrida toda
  if (!cr && (c.pedido.segura || (c.pedido.espera != null && m.tick < c.pedido.espera))) return false;
  if (pr.tipo === 'lateral') return comecarArremesso(m, c, iaAssume);
  if (pr.tipo === 'penalti') c.pedido.penalti = true; // a pressão da cobrança (acoes.js: erro do chute)
  // tiro livre com barreira: o chute (da IA e do humano) busca passar por cima dela (acoes.js chute)
  if (pr.barreira && pr.barreira.n > 0 && c.pedido.tipo === 'chute') c.pedido.barreira = { dist: pr.barreira.dist, altura: BARREIRA.alturaPassar };
  if (pr.mira && !iaAssume) c.pedido.dir = { x: MD.cos(pr.mira.ang), z: MD.sin(pr.mira.ang) };
  else if (c.pedido.mirada) c.pedido.mirada = null;
  // (a corrida: o pedido da IA — e o da IA jogando pelo humano — é decidido de novo no contato, com o mundo de lá)
  const iaPede = !!cr && (iaAssume || !!(entrada && entrada.iaCobra));
  if (iaPede) c.pedido.ia = true;
  // o estilo do pênalti (item 70, P2): o da IA (sorteado na montagem); o da pessoa pelos botões — PARADINHA e PULINHO
  // marcados, CORRER segurado no soltar = forte, MOD = colocado (a cavadinha se vê no contato: o 2º toque vem na corrida)
  if (cr && pr.tipo === 'penalti') definirEstilo(c, cr, iaPede ? cr.estiloIA : estiloDaPessoa(pr, c.pedido, entrada));
  // a corrida (item 70, P1): o pedido (força, mira, tipo) fica guardado e o cobrador corre até a bola; o contato sai no
  // passo, com o pé de apoio ao lado dela (corrida.js contatoCorrida, chamado pelo sim.js)
  // (a corrida começa com o cobrador parado no ponto de partida: empurrado numa trombada enquanto espera, o pedido espera ele
  // frear — 01/11: o goleiro esperando o tiro de meta levou uma trombada, 0 → 3,8 m/s num tick, a corrida começou 2 ticks
  // depois de costas para a bola e a freada com a virada levou o quadril a 0,59 m)
  if (cr && MD.hypot(c.vx, c.vz) > CORRIDA_COBRANCA.paradoMax) return false;
  if (cr) {
    iniciarCorrida(m, c, cr, c.pedido);
    cr.ladoMira = ladoDaMira(cr.mira0);
    guiarCorrida(m, c, cr);
    return false;
  }
  const ok = executarAcao(m, c, c.par.attr.pePreferido ?? 1, false);
  c.miraAuto = null; // a direção da cobrança não vale para o próximo passe dele
  if (!ok) return false;
  rolou(m);
  return true;
}

/**
 * Um passo da corrida da cobrança (item 70, P1), antes do passo da simulação: a pessoa ainda pode dar o 2º toque no CHUTE —
 * a cavadinha (acoes.js; a janela do 2º toque vale a corrida toda: o pedido guardado é renovado a cada passo) — e mais nada:
 * só o CHUTE conta, a mira e o analógico guardados no começo da corrida ficam (corrida.js iniciarCorrida). Depois, o pedido
 * de movimento e o toque marcado (corrida.js guiarCorrida).
 */
function correrCobranca(m, c, cr, entrada) {
  const p = cr.pedido;
  const pessoa = !!p && !!p.humano && !!entrada && !entrada.ia && !entrada.iaCobra;
  if (pessoa && m.parada.tipo === 'penalti') {
    // os estilos do pênalti (item 70, P2): PARADINHA ou PULINHO no meio da corrida, enquanto cabem (a paradinha precisa de
    // espaço para frear antes do último apoio; o pulinho, de a última passada não ter começado)
    const b = entrada.botoes ?? 0;
    const e = b & BOTAO.PARADINHA ? 'paradinha' : b & BOTAO.PULINHO ? 'pulinho' : null;
    if (e && e !== cr.estilo && cabeEstilo(c, cr, e)) definirEstilo(c, cr, e);
    // quem depende do goleiro olha e mira até o pé de apoio pousar (a troca de canto tarde erra mais: estiloNoPedido)
    if (dependeDoGoleiro(cr.estilo) && cr.plantou < 0) {
      const a = { ix: c.ix, iz: c.iz, imx: c.imx, imz: c.imz, imag: c.imag, mira: c.mira };
      aplicarEntrada(c, { x: entrada.x ?? 0, z: entrada.z ?? 0, mx: entrada.mx, mz: entrada.mz, botoes: 0 }, m.tick);
      if (c.imag > 0.3) {
        cr.mira0 = { ix: c.ix, iz: c.iz, imx: c.imx, imz: c.imz, imag: c.imag, mira: a.mira };
        const l = ladoDaMira(cr.mira0);
        if (l && cr.ladoMira && l !== cr.ladoMira) cr.troca = m.tick;
        if (l) cr.ladoMira = l;
      } else { c.ix = a.ix; c.iz = a.iz; c.imx = a.imx; c.imz = a.imz; c.imag = a.imag; }
      c.mira = a.mira;
    }
  }
  if (pessoa && p.tipo === 'chute' && (!p.cavadinha || p.segura)) {
    const a = { ix: c.ix, iz: c.iz, imx: c.imx, imz: c.imz, imag: c.imag, mira: c.mira };
    c.porHumano = true;
    aplicarEntrada(c, { x: entrada.x ?? 0, z: entrada.z ?? 0, mx: entrada.mx, mz: entrada.mz, botoes: (entrada.botoes ?? 0) & BOTAO.CHUTE }, m.tick);
    c.ix = a.ix; c.iz = a.iz; c.imx = a.imx; c.imz = a.imz; c.imag = a.imag;
    if (!p.segura) p.tick = m.tick;
    c.pedido = p;
    atualizarBotoesAcao(m, c);
    c.mira = a.mira;
    if (c.pedido) cr.pedido = c.pedido;
    c.pedido = null;
  }
  guiarCorrida(m, c, cr);
}

/** O estilo do pênalti da pessoa no soltar do CHUTE (item 70, P2): PARADINHA/PULINHO marcados, CORRER = forte, MOD = colocado. */
function estiloDaPessoa(pr, p, entrada) {
  if (pr.estiloPedido) return pr.estiloPedido;
  if ((entrada?.botoes ?? 0) & BOTAO.CORRER) return 'forte';
  return p && p.mod ? 'colocado' : 'normal';
}

/** O lado (sinal de z no mundo) para onde a mira guardada aponta: o canto que a pessoa escolheu (0 = o meio, solto). */
function ladoDaMira(a) {
  if (!a || !(a.imag > 0.3)) return 0;
  const z = a.imz ?? a.iz ?? 0, x = a.imx ?? a.ix ?? 0;
  return Math.abs(z) > 0.15 * MD.hypot(x, z) ? (z > 0 ? 1 : -1) : 0;
}

/**
 * O pedido da cobrança da IA (alvoCobranca: o tipo, a força e a direção; a pressão do pênalti; o chute por cima da
 * barreira). Na cobrança com corrida (item 70) também no CONTATO (corrida.js ganchosCorrida.pedidoIA): a IA decide de novo
 * com o mundo de lá — o zagueiro da saída curta que chegou, o companheiro livre, o goleiro — como o cobrador que olha
 * enquanto corre; a pessoa bate o que pediu ao soltar.
 */
function pedidoDaIA(m, c, pr, contato = false) {
  const a = alvoCobranca(m, c, pr.tipo);
  const p = { tipo: a.tipo, forca: a.forca, mod: a.tipo === 'chute' && !!pr.direto, tick: m.tick, dir: { x: a.dx, z: a.dz } };
  if (pr.tipo === 'penalti') p.penalti = true;
  // o pênalti de quem depende do goleiro (item 70, P2: paradinha, pulinho), no contato: o goleiro que ele viu comprometido
  // até o pé de apoio pousar → o canto oposto com a chance da rampa (van der Kamp 2006: 400 ms antes do contato, quase
  // sempre; 150 ms, o acaso), errando mais quando a leitura é tarde; sem nada para ler (o goleiro esperou), o canto dele com
  // o erro de quem decide no fim (Noël, van der Kamp & Klatt 2021)
  const cr = pr.corrida;
  if (contato && pr.tipo === 'penalti' && cr && dependeDoGoleiro(cr.estilo) && p.tipo === 'chute') {
    const L = leituraDoGoleiro(m, cr), E = ESTILO_PENALTI.leitura;
    if (L.lado) {
      const certo = uniforme(m.rng) < 0.5 + 0.5 * L.r;
      const lado = ataca(m, c.time), zw = (certo ? -L.lado : L.lado) * E.canto;
      const d = dirParaZ(m.bola.p, lado, zw * lado);
      p.dir = { x: d.dx, z: d.dz };
      p.erroEstilo = 1 + E.erroTarde * (1 - L.r);
      cr.leu = { lado: L.lado, L: L.L, r: L.r, certo };
    } else { p.erroEstilo = E.semLeitura; cr.leu = { lado: 0, L: 0, r: 0, certo: false }; }
  }
  if (pr.barreira && pr.barreira.n > 0 && p.tipo === 'chute') p.barreira = { dist: pr.barreira.dist, altura: BARREIRA.alturaPassar };
  return p;
}

/**
 * Lateral: o pedido do cobrador (PASSE, ENFIADA ou LANÇAMENTO) começa o arco do arremesso (LATERAL.tempo s; a bola
 * anda nas mãos por lateral.js segurarLateral). O alvo é a opção da IA (alvoCobranca) ou a mirada pelo analógico do
 * humano (lateral.js opcaoMirada); o LANÇAMENTO do humano sem opção vai na direção do analógico, no máximo.
 */
function comecarArremesso(m, c, ia) {
  const pr = m.parada, p = c.pedido;
  c.pedido = null; c.carga = null;
  if (p.tipo === 'chute') p.tipo = 'lancamento'; // lateral não é chutado: o CHUTE é o arremesso longo
  let para = null, longo = null;
  if (ia) {
    const a = alvoCobranca(m, c, 'lateral');
    para = a.para; longo = a.longo ?? null;
  } else {
    // LANÇAMENTO com o analógico longe de todas as opções (> 35°): o arremesso longo vai na direção dele
    const ops = opcoesLateral(m, c, _ops);
    const k = opcaoMirada(m, c, ops, p.tipo === 'lancamento' ? COS_LONGO : -2);
    if (k >= 0) para = ops[k].id;
  }
  const dir = p.dir ?? (c.imag > 0.3 ? { x: c.imx, z: c.imz } : { x: MD.cos(c.rumo), z: MD.sin(c.rumo) }); // a mira (pela tela: C6)
  pr.arremesso = { tick0: m.tick, solta: m.tick + seg(LATERAL.tempo), tipo: p.tipo, forca: p.forca, para, longo, dx: dir.x, dz: dir.z };
  m.eventos.push({ tipo: 'arremesso', id: c.id, para });
  return false;
}

/** Fim do arco do arremesso: a bola sai das mãos (acoes.js arremessoLateral) e a parada acaba. */
function soltarLateral(m, c) {
  const pr = m.parada, a = pr.arremesso;
  segurarLateral(m); // a bola no ponto da soltura
  const r = a.para != null ? jogadorPorId(m, a.para) : null;
  const ok = arremessoLateral(m, c, { tipo: a.tipo, forca: a.forca, dir: { x: a.dx, z: a.dz } }, r, r ? null : a.longo, vMaxArremesso(c));
  c.arremesso = { tick: m.tick, rumo: c.rumo }; // os braços seguem o arremesso (só desenho: anim.js)
  if (!ok) return false;
  rolou(m);
  return true;
}

/**
 * A bola rolou: fim da parada (o cobrador volta a se mexer), evento `cobranca`. Exportada para a disputa de pênaltis e
 * chamada pela corrida da cobrança no passo do contato (corrida.js ganchosCorrida, ligado abaixo).
 */
export function rolou(m) {
  const pr = m.parada;
  pr.rolou = true;
  // quem cobrou não toca a bola de novo antes de outro jogador (Regras 13, 14, 15, 16, 17 — a saída também, Regra 8):
  // sim.js tira ele da bola livre e da bola alta até outro tocar (antes o arremessador cabeceava o próprio lateral)
  // (item 11: no indireto com a barreira na linha, `rola` = quem recebe o toque curto e bate — ia-ataque.js primeiraIA)
  m.cobrou = { id: pr.cobrador, tick: m.tick, rola: pr.tipo === 'tiroLivre' && pr.barreira?.linha ? pr.rolador ?? null : null };
  if (m.voo) m.voo.bolaParada = pr.tipo; // a bola que sai da cobrança (a disputa pelo alto vale nela: sim.js)
  m.eventos.push({ tipo: 'cobranca', parada: pr.tipo, id: pr.cobrador });
  if (pr.barreira) desfazerBarreira(m, pr);
  if (pr.tipo === 'escanteio' && pr.papeis) m.partida.bp = { tipo: 'escanteio', time: pr.time, sz: pr.sz, papeis: pr.papeis, tick: m.tick };
  if (pr.tipo === 'penalti') {
    m.partida.penaltiAberto = { tick: m.tick, time: pr.time, id: pr.cobrador, cedo: 0 };
    // goleiro do humano: o lado é o do analógico na hora do chute — só o z dele, ao longo da linha do gol (para o batedor,
    // para o gol ou solto: fica no meio)
    const gk = m.jogadores.find(o => o.time !== pr.time && o.posicao === 'GOL');
    if (gk && m.humanos.includes(gk.time) && m.controlado[gk.time] === gk.id) {
      gk.palpite = ladoPenaltiHumano(gk) * GOLEIRO.penalti.palpite[GOLEIRO.penalti.palpite.length - 1][0];
    }
    // o goleiro que se comprometeu antes (item 70, P2: o da IA que saiu cedo; o da pessoa que segura o lado desde então): s
    // de adiantamento no lado escolhido — o goleiro.js lerChute dá a vantagem no lado certo
    const g = pr.corrida && pr.corrida.gk;
    if (gk && g && g.desde >= 0 && g.lado && Math.sign(gk.palpite ?? 0) === g.lado) m.partida.penaltiAberto.cedo = (m.tick - g.desde) * PASSO;
  }
  encerrarParada(m);
  m.golTick = null; m.foraDesde = null;
  m.partida.estado = 'jogo'; m.partida.desde = m.tick;
}

// ----------------------------------------------------------------------------- relógio e regras

/**
 * Minuto mostrado no placar (0–90): tempo real × 45 / minutosPorTempo, por tempo (nos acréscimos fica em 45/90). Na
 * prorrogação (tempos 3 e 4, item 36): 90–105 e 105–120 (o mesmo ritmo do relógio; nos acréscimos fica em 105/120); nas pausas
 * do mata-mata, o minuto em que o tempo acabou (90, 105, 120); na disputa de pênaltis do jogo e no fim dela, 90 ou 120.
 */
export function minutoDeJogo(m) {
  const p = m.partida;
  if (!p) return 0;
  if (p.estado === 'fim' || m.disputa?.noJogo) return p.tempo >= 3 ? 120 : 90;
  if (p.estado === 'intervalo') return p.tempo === 1 ? 45 : p.tempo === 2 ? 90 : p.tempo === 3 ? 105 : 120;
  if (p.tempo >= 3) {
    const f = Math.min(1, (m.tick - p.tick0Tempo) / ticksDoPeriodo(p));
    return (p.tempo === 3 ? 90 : 105) + Math.floor(f * 15);
  }
  const f = Math.min(1, (m.tick - p.tick0Tempo) / p.ticksPorTempo);
  return (p.tempo - 1) * 45 + Math.floor(f * 45);
}

function nivelValido(n) { return typeof n === 'string' && DIFICULDADE.niveis.includes(n); }

/**
 * Troca a dificuldade da partida (item 33; também no meio dela, pela pausa): 'normal' tira o campo (o jogo de hoje, bit a
 * bit), os outros níveis o escrevem. Recusa (false, sem tocar em nada): treinos, Livre, Pênaltis, online/dois humanos e nível
 * inválido. Fora do hash: a partir da chamada só o comportamento da IA contra a pessoa muda (tatica.js nivelContra).
 */
export function definirDificuldade(m, nivel) {
  if (!m.partida || m.modo !== 'partida' || m.livre || m.disputa || m.online || m.humanos.length !== 1 || !nivelValido(nivel)) return false;
  if (nivel === 'normal') delete m.dificuldade;
  else m.dificuldade = nivel;
  return true;
}

/** Ticks de um tempo de `min` minutos REAIS (a conta do criarPartida; 4 min = 14 400). */
export function ticksDoTempo(min) {
  return Math.max(1, Math.round(min * 60 / PASSO));
}

/**
 * O segundo de jogo mostrado no placar dentro do tempo (sem a base do 2º tempo): d ticks desde o começo do tempo com T ticks
 * por tempo. É a MESMA expressão float do relogio-placar.js segundoDeJogo (na mesma ordem) — o partida.js não pode importar
 * aquele módulo (ele fica fora do fecho do hash: teste-relogio-placar R5); o teste-partida T2 compara as duas em todos os casos
 * (exportada só para ele: a página lê o segundo pelo relogio-placar.js).
 */
export function segundoNoTempo(d, T, P = 45) {
  // (P: os minutos de jogo do tempo — 45, ou 15 na prorrogação com T = ticksDaProrrogacao; com 45, as contas de sempre)
  if (d < T) {
    const x = Math.min(1, d / T) * P, mm = Math.floor(x);
    return mm * 60 + Math.min(59, Math.floor((x - mm) * 60));
  }
  return P * 60 + Math.floor((d - T) * (P * 60) / T);
}

/**
 * Troca a duração da partida no meio dela (item 33; dono, 17/10: "editar o TEMPO de jogo ... na pausa"): `min` minutos REAIS
 * por tempo. PURA (só o mundo). Mantém a FRAÇÃO do tempo jogado: o minuto mostrado fica IGUAL e, com o tempo novo de ≥ 2700
 * ticks (as 6 opções de PARTIDA.duracoes), o segundo também; os acréscimos (minutos de jogo) ficam e viram ticks pela duração
 * nova (ticksAcrescimo); o "regular" (d ≥ T) fica. No intervalo só troca o T (o 2º tempo nasce com ele); no tick 0 do tempo o
 * mundo fica IDÊNTICO ao de criarPartida({minutosPorTempo: min}) (o hash também). Recusa (false, sem tocar em nada): treinos,
 * Livre, Pênaltis, online (dois humanos: uma pausa de um lado só nunca muda o relógio dos dois), fim de jogo e min ≤ 0.
 * Hash: muda só quando a duração muda (ticksPorTempo e tick0Tempo estão no misturarPartida).
 */
export function mudarDuracao(m, min) {
  const p = m.partida;
  if (!p || m.modo !== 'partida' || m.livre || m.disputa || m.online || m.humanos.length !== 1) return false;
  if (p.estado === 'fim' || !(min > 0)) return false;
  const T2t = ticksDoTempo(min);
  if (T2t === p.ticksPorTempo) return true;
  if (p.estado === 'intervalo') { p.ticksPorTempo = T2t; return true; }
  // (na prorrogação, item 36: o tempo dela é 1/3 do normal — a mesma conta com 15 minutos de jogo por tempo)
  const et = p.tempo >= 3, P = et ? 15 : 45;
  const T = et ? ticksDaProrrogacao(p.ticksPorTempo) : p.ticksPorTempo, T2 = et ? ticksDaProrrogacao(T2t) : T2t;
  const d = Math.max(0, m.tick - p.tick0Tempo);
  // d' = o MENOR inteiro ≥ 0 com o segundo mostrado ≥ o de agora, sem passar do minuto de agora (com o tick de mais de 1 s de
  // jogo — durações de teste abaixo de 0,75 min —, o menor que alcança o segundo pode cair no minuto seguinte: fica o anterior)
  const s0 = segundoNoTempo(d, T, P), mm0 = Math.floor(s0 / 60);
  let d2 = Math.max(0, Math.ceil(d * T2 / T));
  while (d2 > 0 && segundoNoTempo(d2 - 1, T2, P) >= s0) d2--;
  while (segundoNoTempo(d2, T2, P) < s0) d2++;
  if (d2 > 0 && Math.floor(segundoNoTempo(d2, T2, P) / 60) > mm0) d2--;
  p.tick0Tempo = m.tick - d2;
  p.ticksPorTempo = T2t;
  return true;
}

/** Ticks de acréscimo do tempo atual (0 antes do anúncio; na prorrogação, pelos 15 minutos de jogo do tempo dela). */
function ticksAcrescimo(p) {
  if (!p.acrescimo) return 0;
  return p.tempo >= 3 ? Math.round(p.acrescimo * ticksDoPeriodo(p) / 15) : Math.round(p.acrescimo * p.ticksPorTempo / 45);
}

/**
 * Acréscimos no placar: {anunciado (min), decorrido (min inteiros já jogados nele)} depois do anúncio, com a bola
 * rolando ou parada no tempo; null antes dele, no intervalo e no fim.
 */
export function acrescimoDeJogo(m) {
  const p = m.partida;
  if (!p || p.acrescimo == null || p.estado === 'intervalo' || p.estado === 'fim' || m.disputa?.noJogo) return null;
  // (na prorrogação o tempo regulamentar é o dela, com 15 minutos de jogo: a mesma conta do relogio-placar.js)
  const T = ticksDoPeriodo(p), alem = m.tick - p.tick0Tempo - T;
  if (alem < 0) return null;
  const dec = p.tempo >= 3 ? Math.floor(alem * 15 / T) : Math.floor(alem * 45 / p.ticksPorTempo);
  return { anunciado: p.acrescimo, decorrido: Math.min(p.acrescimo, dec) };
}

/** Fim do tempo regulamentar: anuncia os acréscimos (IFAB Regra 7.3; PARTIDA.acrescimos), evento 'acrescimo'. */
function anunciarAcrescimo(m) {
  const p = m.partida, A = PARTIDA.acrescimos, t = p.tempo, c = p.contagem;
  const [b0, b1] = A.base[t] ?? A.base[2];
  const total = lerp(b0, b1, uniforme(m.rng)) + A.porGol * c.gols + A.porSubstituicao * c.subs + A.porImpedimento * c.imped;
  p.acrescimo = clamp(Math.round(total), 1, A.max[t] ?? A.max[2]);
  m.eventos.push({ tipo: 'acrescimo', tempo: t, minutos: p.acrescimo });
}

function fimDoTempo(m) {
  const p = m.partida;
  // o carrinho em andamento para no apito (carrinho.js congela): no intervalo e no fim o passoPartida só anda o tick — sem
  // isto a pose deslizaria e levantaria com o corpo parado. O plano congelado sai na saída do 2º tempo (teleportar). O
  // mesmo para o mergulho do goleiro e o pulo do cabeceio (item 72: goleiro.js tickMergulho, cabeceio.js tickPulo; só o
  // desenho os lê no intervalo e no fim)
  for (const j of m.jogadores) {
    if (j.carrinho) j.carrinho.congela = m.tick;
    if (j.mergulho) j.mergulho.congela = m.tick;
    if (j.cab) j.cab.congela = m.tick;
  }
  encerrarParada(m);
  m.golTick = null; m.foraDesde = null;
  p.imped = null;
  if (p.tempo === 1) {
    p.estado = 'intervalo'; p.desde = m.tick;
    m.eventos.push({ tipo: 'intervalo' });
    aplicarPendentes(m, 0, { intervalo: true });
    aplicarPendentes(m, 1, { intervalo: true });
  } else if (p.tempo === 3) {
    // o intervalo da prorrogação (item 36; Regra 7.2: a pausa curta para a água) — as trocas dele não gastam parada
    p.estado = 'intervalo'; p.desde = m.tick; p.seguinte = 'prorrogacao';
    m.eventos.push({ tipo: 'intervaloProrrogacao', placar: { 0: m.placar[0], 1: m.placar[1] } });
    aplicarPendentes(m, 0, { intervalo: true });
    aplicarPendentes(m, 1, { intervalo: true });
  } else if (empateContinua(m)) {
    // mata-mata empatado (itens 36 e 37): no fim do 2º tempo, a prorrogação (ou os pênaltis direto, no modo que não tem
    // prorrogação); no fim da prorrogação, os pênaltis. A pausa antes (o mundo parado, como no intervalo)
    const pen = p.tempo === 4 || !p.mataMata.prorrogacao;
    p.estado = 'intervalo'; p.desde = m.tick; p.seguinte = pen ? 'penaltis' : 'prorrogacao';
    m.eventos.push({ tipo: pen ? 'penaltis' : 'prorrogacao', placar: { 0: m.placar[0], 1: m.placar[1] } });
    if (!pen) {
      // Regra 3: na prorrogação, mais uma substituição e mais uma parada (a feita antes dela e no intervalo dela não gastam parada)
      for (const t of [0, 1]) m.times[t].subs.extra = 1;
      aplicarPendentes(m, 0, { intervalo: true });
      aplicarPendentes(m, 1, { intervalo: true });
    }
  } else {
    p.estado = 'fim'; p.desde = m.tick;
    m.eventos.push({ tipo: 'fimDeJogo', placar: { 0: m.placar[0], 1: m.placar[1] } });
  }
}

/**
 * O fim da pausa do mata-mata (item 36; o mundo parado em 'intervalo' desde o apito do 2º tempo ou do 1º da prorrogação):
 * PARTIDA.prorrogacao.antes / meio / antesPenaltis s depois, a saída do tempo seguinte da prorrogação — no 1º, a moeda decide
 * quem sai (Regra 10.2 → Regra 8; os lados ficam os do 2º tempo); no 2º, troca de lado e sai o outro — ou a disputa de
 * pênaltis (disputa.js, pelo gancho).
 */
function fimDaPausaMataMata(m) {
  const p = m.partida, P = PARTIDA.prorrogacao;
  const dur = p.seguinte === 'penaltis' ? P.antesPenaltis : p.tempo === 2 ? P.antes : P.meio;
  if (m.tick - p.desde < seg(dur)) return;
  if (p.seguinte === 'penaltis') {
    if (!ganchosDisputa.iniciar) throw new Error('mata-mata: o disputa.js não foi carregado (partida.js ganchosDisputa)');
    p.seguinte = null;
    ganchosDisputa.iniciar(m);
    return;
  }
  aplicarPendentes(m, 0, { intervalo: true });
  aplicarPendentes(m, 1, { intervalo: true });
  let saida;
  if (p.tempo === 2) {
    saida = uniforme(m.rng) < 0.5 ? 0 : 1;
    p.saidaProrrog = saida;
  } else {
    m.ataca = { 0: -m.ataca[0], 1: -m.ataca[1] };
    saida = 1 - p.saidaProrrog;
  }
  for (const j of m.jogadores) vestirVaga(m, j, j.vagaId);
  p.tempo++; p.tick0Tempo = m.tick; p.seguinte = null;
  p.acrescimo = null; p.contagem = { gols: 0, subs: 0, imped: 0, faltas: 0, cartoes: 0 };
  bolaMorta(m, 'saida', saida, 0, 0);
  montarSaida(m, saida);
}

/** Último toque na bola (decide lateral × escanteio × tiro de meta): quem está com ela, senão o último
 * chute/passe/bote/defesa (m.ultimoToque), senão quem ela acertou (evento bateuCorpo, que vem depois). */
function atualizarUltimoToque(m) {
  const p = m.partida;
  const idB = m.naMao ?? m.posse;
  const marca = (id, tick) => {
    const j = jogadorPorId(m, id);
    if (j) { p.ultimoTime = j.time; p.ultimoId = id; p.ultimoTick = tick; }
  };
  if (idB != null) { marca(idB, m.tick - 1); return; }
  const u = m.ultimoToque;
  // (> e não >=: a bola que bate num corpo no MESMO passo do chute — o bloqueio, sim.js bloqueioPerna — fica marcada em
  // m.tick − 1, o tick do chute; com >= o chute de quem bateu voltava a ser o último toque no passo seguinte e a bola
  // desviada pela linha de fundo virava tiro de meta em vez de escanteio)
  if (u && u.tick > p.ultimoTick) marca(u.id, u.tick);
  for (const e of m.eventos) if (e.tipo === 'bateuCorpo') marca(e.id, m.tick - 1);
}

/** Bola saiu: tipo do recomeço, time que cobra e ponto (plano 3.3). Grava a parada (bola morta). */
function bolaFora(m) {
  const p = m.partida, b = m.bola;
  const R = BOLA.raio;
  const foraX = Math.abs(b.p.x) > CAMPO.meioX + R, foraZ = Math.abs(b.p.z) > CAMPO.meioZ + R;
  // passou pelas duas linhas (perto da bandeira): vale a que ela cruzou primeiro
  let lateral = foraZ && !foraX;
  if (foraX && foraZ) {
    const tx = (Math.abs(b.p.x) - CAMPO.meioX - R) / Math.max(Math.abs(b.v.x), 1e-6);
    const tz = (Math.abs(b.p.z) - CAMPO.meioZ - R) / Math.max(Math.abs(b.v.z), 1e-6);
    lateral = tz > tx;
  }
  const ult = p.ultimoTime ?? 0;
  m.eventos.push({ tipo: 'fora' });
  if (lateral) {
    // ponto onde ela cruzou a linha lateral, 0,3 m para dentro
    const sz = b.p.z >= 0 ? 1 : -1;
    const atras = Math.abs(b.v.z) > 1e-6 ? (Math.abs(b.p.z) - CAMPO.meioZ) / Math.abs(b.v.z) : 0;
    const xc = clamp(b.p.x - b.v.x * atras, -CAMPO.meioX + 1, CAMPO.meioX - 1);
    bolaMorta(m, 'lateral', 1 - ult, xc, sz * (CAMPO.meioZ - 0.3));
    return;
  }
  const s = b.p.x >= 0 ? 1 : -1;
  const defende = m.ataca[0] === -s ? 0 : 1;   // time cujo gol fica nesta linha de fundo
  const sz = b.p.z >= 0 ? 1 : -1;
  if (ult === defende) bolaMorta(m, 'escanteio', 1 - defende, s * (CAMPO.meioX - 0.4), sz * (CAMPO.meioZ - 0.4));
  else bolaMorta(m, 'tiroDeMeta', defende, s * (CAMPO.meioX - CAMPO.pequenaArea.profundidade), b.p.z);
}

/**
 * Impedimento marcado (Regra 11.4): evento 'impedimento', a linha do lance guardada para o desenho e tiro livre
 * INDIRETO do outro time no ponto em que o impedido tocou a bola (dentro do campo).
 */
function marcarImpedimento(m, off) {
  const p = m.partida;
  // tickFoto: o passo da jogada do companheiro (a foto da Regra 11) — o quadro que o replay congela com a linha;
  // defensor: o id de quem fazia a linha nesse passo (null: a bola ou o meio) — a parede da cena semiautomática (o
  // hash não lê os eventos)
  m.eventos.push({ tipo: 'impedimento', id: off.id, time: off.time, x: off.x, z: off.z, linhaX: off.linhaX, por: off.por, tickFoto: off.tick, defensor: off.defensor ?? null,
    parteAtac: off.parteAtac ?? null, parteDef: off.parteDef ?? null });
  p.ultimoImped = { tick: m.tick, linhaX: off.linhaX, id: off.id, time: off.time, x: off.x, z: off.z };
  p.contagem.imped++;
  const x = clamp(off.x, -CAMPO.meioX + 1, CAMPO.meioX - 1), z = clamp(off.z, -CAMPO.meioZ + 1, CAMPO.meioZ - 1);
  bolaMorta(m, 'tiroLivre', 1 - off.time, x, z);
  p.estado = 'parada'; p.desde = m.tick;
}

// ------------------------------------------------------------------------- faltas e cartões (Regra 12)

/**
 * Cartão para `id` (agora): evento `cartao {id, time, cor, motivo, segundo}`; o 2º amarelo vira vermelho; vermelho =
 * expulsão. Guarda o último cartão (para o ícone do desenho).
 */
function aplicarCartao(m, id, cor, motivo) {
  const p = m.partida;
  const j = jogadorPorId(m, id);
  if (!j || p.expulsos.includes(id)) return;
  p.contagem.cartoes++;
  if (cor === 'amarelo') {
    p.cartoes[id] = (p.cartoes[id] ?? 0) + 1;
    const segundo = p.cartoes[id] >= 2;
    m.eventos.push({ tipo: 'cartao', id, time: j.time, cor: 'amarelo', motivo, segundo });
    p.ultimoCartao = { tick: m.tick, id, cor: segundo ? 'vermelho' : 'amarelo', x: j.x, z: j.z };
    if (segundo) { m.eventos.push({ tipo: 'cartao', id, time: j.time, cor: 'vermelho', motivo: 'segundoAmarelo', segundo: true }); expulsar(m, j); }
    return;
  }
  m.eventos.push({ tipo: 'cartao', id, time: j.time, cor: 'vermelho', motivo, segundo: false });
  p.ultimoCartao = { tick: m.tick, id, cor: 'vermelho', x: j.x, z: j.z };
  expulsar(m, j);
}

/** Os cartões guardados (vantagem, recomeço) saem na parada. */
function aplicarCartoesPendentes(m) {
  const p = m.partida;
  if (!p || !p.cartoesPendentes.length) return;
  const lista = p.cartoesPendentes.splice(0);
  for (const c of lista) aplicarCartao(m, c.id, c.cor, c.motivo);
}

/**
 * Expulsão (Regra 12.4): o jogador sai de m.jogadores (vai para m.expulsos) e fica na vaga dele como um "buraco"
 * (m.times[t].expulsos; o time joga com um a menos e ele não pode ser substituído — Regra 3). Goleiro expulso: o de
 * linha mais perto do próprio gol vai para o gol (o buraco fica na vaga dele). Substituição pendente em que ele sai
 * é desfeita. A posse, a mão, o controle e a cobrança que eram dele passam adiante.
 */
function expulsar(m, j) {
  const p = m.partida, t = j.time, s = m.times[t];
  if (p.expulsos.includes(j.id)) return;
  p.expulsos.push(j.id);
  (s.expulsos ??= []).push(j.id);
  if (!s.saiu.includes(j.id)) s.saiu.push(j.id);
  const idx = m.jogadores.indexOf(j);
  if (idx >= 0) m.jogadores.splice(idx, 1);
  m.expulsos.push(j);
  if (m.posse === j.id) m.posse = null;
  if (m.naMao === j.id) { m.naMao = null; m.posse = null; }
  if (m.voo && m.voo.para === j.id) m.voo.para = null;
  if (m.parada && m.parada.cobrador === j.id) m.parada.cobrador = null;
  // a substituição pendente em que ele sai não acontece mais (a vaga volta a ser dele: o buraco)
  if (s.pendente) {
    const par = s.pendente.substituicoes.find(q => q.sai === j.id);
    if (par) {
      s.pendente.substituicoes = s.pendente.substituicoes.filter(q => q !== par);
      for (const k in s.pendente.vagas) if (s.pendente.vagas[k] === par.entra) s.pendente.vagas[k] = j.id;
      if (!s.pendente.substituicoes.length && Object.keys(s.vagas).every(k => s.vagas[k] === s.pendente.vagas[k])) s.pendente = null;
    }
  }
  // goleiro expulso: o de linha mais perto do próprio gol vai para o gol (com a trava do Total Match, o travado só se não
  // sobrar mais ninguém: o usuário do "só o meu jogador" não vira goleiro; sem m.trava, igual a antes)
  if (j.posicao === 'GOL') {
    const gx = -m.ataca[t] * CAMPO.meioX, tv = m.trava?.[t] ?? null;
    let mel = null, dm = Infinity;
    for (const o of m.jogadores) {
      if (o.time !== t || (o.id === tv && m.jogadores.some(q => q.time === t && q.id !== tv))) continue;
      const d = MD.hypot(o.x - gx, o.z);
      if (d < dm) { dm = d; mel = o; }
    }
    if (mel) {
      const vGol = vagaDoJogador(s, j.id), vMel = vagaDoJogador(s, mel.id);
      if (vGol != null && vMel != null) { s.vagas[vGol] = mel.id; s.vagas[vMel] = j.id; vestirVaga(m, mel, vGol); }
    }
  }
  s.versao++;
  if (m.controlado[t] === j.id) {
    let mel = null, dm = Infinity;
    for (const o of m.jogadores) {
      if (o.time !== t || o.posicao === 'GOL') continue;
      const d = MD.hypot(o.x - m.bola.p.x, o.z - m.bola.p.z);
      if (d < dm) { dm = d; mel = o; }
    }
    if (mel) { if (m.humanos.includes(t)) assumirControle(m, t, mel); else m.controlado[t] = mel.id; }
  }
}

/** Marca da cal do pênalti contra o time `t` (que defende): {x, z}. */
function marcaPenalti(m, t) {
  return { x: -m.ataca[t] * (CAMPO.meioX - CAMPO.marcaPenalti), z: 0 };
}

/**
 * A falta do passo (faltas.js; Regra 12): na área de quem fez → pênalti; o time que sofreu segue com a bola no ataque
 * → vantagem (FALTAS.vantagem s; o cartão sai na próxima parada — o de SPA some, o de DOGSO vira amarelo); senão apito:
 * tiro livre DIRETO de quem sofreu no ponto da falta, com o cartão. Devolve true se a bola parou.
 */
function decidirFalta(m, f) {
  const p = m.partida;
  p.contagem.faltas++;
  p.ultimaFalta = { tick: m.tick, x: f.x, z: f.z, time: f.time, cartao: f.cartao };
  const cartao = f.cartao ? { id: f.def, cor: f.cartao, motivo: f.motivo } : null;
  if (f.area) {
    if (cartao) p.cartoesPendentes.push(cartao);
    const mk = marcaPenalti(m, 1 - f.time);
    m.eventos.push({ tipo: 'apito', motivo: 'penalti' }, { tipo: 'penaltiMarcado', time: f.time, def: f.def, id: f.cond });
    bolaMorta(m, 'penalti', f.time, mk.x, mk.z);
    p.estado = 'parada'; p.desde = m.tick;
    return true;
  }
  // vantagem (Regra 12): só se ela é clara — quem sofreu segue com a bola no campo de ataque, indo para a frente; nunca
  // na falta tática (ela parou o ataque) nem na força excessiva
  const dono = m.posse != null ? jogadorPorId(m, m.posse) : null;
  const lado = m.ataca[f.time];
  if (dono && dono.time === f.time && m.bola.p.x * lado > 0 && dono.vx * lado >= FALTAS.vantagemVel && f.origem !== 'tatica' && f.grau !== 'excessivo') {
    const dado = cartao && f.motivo === 'spa' ? null : cartao && f.motivo === 'dogso' ? { ...cartao, cor: 'amarelo', motivo: 'dogsoVantagem' } : cartao;
    p.vantagem = { f, ate: m.tick + seg(FALTAS.vantagem), cartao, cartaoDado: dado };
    m.eventos.push({ tipo: 'vantagem', time: f.time, def: f.def, id: f.cond });
    return false;
  }
  apitarFalta(m, f, cartao);
  return true;
}

/** Apito da falta: tiro livre direto de quem sofreu no ponto (dentro do campo), com o cartão. */
function apitarFalta(m, f, cartao) {
  const p = m.partida;
  m.eventos.push({ tipo: 'apito', motivo: 'falta' });
  if (cartao) p.cartoesPendentes.push(cartao);
  const x = clamp(f.x, -CAMPO.meioX + 1, CAMPO.meioX - 1), z = clamp(f.z, -CAMPO.meioZ + 1, CAMPO.meioZ - 1);
  bolaMorta(m, 'tiroLivre', f.time, x, z);
  m.parada.direto = true;
  p.estado = 'parada'; p.desde = m.tick;
}

/**
 * Vantagem em andamento: o time que fez a falta pegou a bola dentro do prazo → volta à falta (apito, tiro livre e o
 * cartão original); passou o prazo → a vantagem valeu (o cartão dela fica para a próxima parada). True se parou.
 */
function resolverVantagem(m) {
  const p = m.partida, v = p.vantagem;
  const dono = m.posse != null ? jogadorPorId(m, m.posse) : (m.naMao != null ? jogadorPorId(m, m.naMao) : null);
  if (dono && dono.time !== v.f.time && m.tick <= v.ate) {
    p.vantagem = null;
    m.eventos.push({ tipo: 'vantagemVolta', time: v.f.time });
    apitarFalta(m, v.f, v.cartao);
    return true;
  }
  if (m.tick > v.ate) {
    p.vantagem = null;
    if (v.cartaoDado) p.cartoesPendentes.push(v.cartaoDado);
  }
  return false;
}

/**
 * Mão do goleiro onde não podia (Regra 12.2: recuo, lateral de companheiro, a bola que ele mesmo soltou): tiro livre
 * INDIRETO do adversário no ponto (na pequena área, na linha dela — Regra 13). f = {id, x, z, motivo}.
 */
function apitarMao(m, f) {
  const p = m.partida, g = jogadorPorId(m, f.id);
  if (!g) return;
  m.eventos.push({ tipo: 'apito', motivo: 'maoGoleiro' }, { tipo: 'infracaoMao', id: g.id, time: g.time, motivo: f.motivo });
  const q = pontoTiroLivreMao(m, g, f.x, f.z);
  const x = clamp(q.x, -CAMPO.meioX + 1, CAMPO.meioX - 1), z = clamp(q.z, -CAMPO.meioZ + 1, CAMPO.meioZ - 1);
  bolaMorta(m, 'tiroLivre', 1 - g.time, x, z);
  p.estado = 'parada'; p.desde = m.tick;
}

/** Regra 12.3: o goleiro passou de 8 s com a bola nas mãos — escanteio do adversário do lado mais perto dele. */
function oitoSegundos(m, g) {
  const p = m.partida;
  const s = -m.ataca[g.time];               // lado do gol dele
  const sz = g.z >= 0 ? 1 : -1;
  m.eventos.push({ tipo: 'apito', motivo: 'oitoSegundos' }, { tipo: 'oitoSegundos', id: g.id, time: g.time });
  bolaMorta(m, 'escanteio', 1 - g.time, s * (CAMPO.meioX - 0.4), sz * (CAMPO.meioZ - 0.4));
  p.estado = 'parada'; p.desde = m.tick;
}

/** Pênalti em aberto (depois da cobrança): gol, defesa ou fora — evento `penalti {time, id, resultado}`. */
function resolverPenalti(m) {
  const p = m.partida, a = p.penaltiAberto;
  if (!a) return;
  let res = null;
  for (const e of m.eventos) {
    if (e.tipo === 'gol') { res = e.time === a.time ? 'gol' : 'fora'; break; }
    if (e.tipo === 'defesa') { const g = jogadorPorId(m, e.id); if (g && g.time !== a.time) { res = 'defesa'; break; } }
    if (e.tipo === 'fora') { res = 'fora'; break; }
    if (e.tipo === 'bateuCorpo' && e.id !== a.id) { res = 'fora'; break; }
  }
  if (!res && m.tick - a.tick > seg(3)) res = 'fora';
  if (res) {
    m.eventos.push({ tipo: 'penalti', time: a.time, id: a.id, resultado: res });
    p.penaltiAberto = null;
    for (const o of m.jogadores) if (o.palpite != null) o.palpite = null;
  }
}

/**
 * O apito da cobrança (item 70, P1; Regras 13 e 14): no pênalti e no tiro livre com barreira, o árbitro apita quando a bola
 * fica pronta (pr.pronta) — ou quando a corrida da IA começa antes disso (ela corre no apito). Uma vez por parada; só o
 * evento (o som: render/emocao.js). A disputa de pênaltis usa o mesmo (disputa.js).
 */
export function apitoDaCobranca(m, pr) {
  if (pr.apitou || !(pr.tipo === 'penalti' || (pr.tipo === 'tiroLivre' && pr.barreira && pr.barreira.n > 0))) return;
  if (m.tick < pr.pronta && !(pr.corrida && pr.corrida.estado === 'corre')) return;
  pr.apitou = true;
  m.eventos.push({ tipo: 'apito', motivo: 'cobranca' });
}

/** Regras da partida (depois do passo): relógio, gol, bola fora → recomeço, cobrança, intervalo e fim. */
export function regrasPartida(m) {
  const p = m.partida;
  atualizarUltimoToque(m);
  if (p.bp && !bolaParadaAtiva(m) && !(m.parada && !m.parada.rolou)) p.bp = null;
  if (p.penaltiAberto) resolverPenalti(m);
  if (p.estado === 'fim') return;
  if (p.estado === 'intervalo') {
    // (as pausas do mata-mata: depois do 2º tempo e do 1º da prorrogação — itens 36 e 37)
    if (p.tempo >= 2) { fimDaPausaMataMata(m); return; }
    if (m.tick - p.desde < seg(PARTIDA.intervalo)) return;
    // 2º tempo: troca de lado e a saída é de quem não começou (substituição feita no intervalo vale já)
    m.ataca = { 0: -m.ataca[0], 1: -m.ataca[1] };
    aplicarPendentes(m, 0, { intervalo: true });
    aplicarPendentes(m, 1, { intervalo: true });
    for (const j of m.jogadores) vestirVaga(m, j, j.vagaId);
    p.tempo = 2; p.tick0Tempo = m.tick;
    p.acrescimo = null; p.contagem = { gols: 0, subs: 0, imped: 0, faltas: 0, cartoes: 0 };
    bolaMorta(m, 'saida', 1 - p.saidaInicial, 0, 0);
    montarSaida(m, 1 - p.saidaInicial);
    return;
  }
  // fim do tempo regulamentar: os acréscimos são anunciados; o tempo acaba depois deles (na prorrogação, o tempo regulamentar
  // é o dela: ticksDoPeriodo)
  const T = ticksDoPeriodo(p);
  const regular = m.tick - p.tick0Tempo >= T;
  if (regular && p.acrescimo == null) anunciarAcrescimo(m);
  const acabou = regular && m.tick - p.tick0Tempo >= T + ticksAcrescimo(p);
  if (p.estado === 'gol') {
    if (m.tick - p.desde < seg(PARTIDA.golPausa)) return;
    if (acabou) { fimDoTempo(m); return; }
    aplicarPendentes(m, 0); aplicarPendentes(m, 1);
    montarSaida(m, 1 - (p.golTime ?? 0));
    return;
  }
  // gol (estado 'jogo'; com a bola morta m.golTick = MORTA e o sim.js não conta gol)
  if (m.golTick != null && m.golTick >= 0 && p.estado === 'jogo') {
    const ev = m.eventos.find(e => e.tipo === 'gol');
    p.golTime = ev ? ev.time : (m.bola.p.x * m.ataca[0] > 0 ? 0 : 1);
    p.contagem.gols++;
    p.estado = 'gol'; p.desde = m.golTick;
    bolaMorta(m, 'saida', 1 - p.golTime, 0, 0);
    m.parada.inicio = m.golTick;
    return;
  }
  // o relógio não para nas bolas paradas: acabou o tempo (com os acréscimos), acabou
  if (acabou) { fimDoTempo(m); return; }
  const pr = m.parada;
  if (p.estado === 'parada' && pr) {
    if (pr.cobrador == null) {
      // bola morta esperando a montagem
      if (m.tick - pr.inicio < seg(PARTIDA.foraEspera)) return;
      aplicarPendentes(m, 0); aplicarPendentes(m, 1);
      if (m.livre) ganchosLivre.cobranca(m, pr);
      if (pr.tipo === 'tiroDeMeta') montarTiroDeMeta(m);
      else if (pr.tipo === 'penalti') montarPenalti(m);
      else montarBolaParada(m);
      return;
    }
    // montada: a bola rolou? (a cobrança sai em cobrar(), antes do passo; no lateral a bola está nas mãos do
    // cobrador e não "sai do ponto"). Trava proibida: passou de paradaMax, rola do jeito que está.
    const saiuDoPonto = pr.tipo !== 'lateral' && MD.hypot(m.bola.p.x - pr.x, m.bola.p.z - pr.z) > 0.6;
    // (a corrida da cobrança em andamento acaba no contato — corrida.js tem a trava dela: CORRIDA_COBRANCA.max)
    const correndo = !!pr.corrida && pr.corrida.estado === 'corre';
    if (m.posse !== pr.cobrador || m.voo || saiuDoPonto || (m.tick - pr.inicio > seg(PARTIDA.paradaMax) && !correndo)) {
      rolou(m);
      regraImpedimento(m); // a foto da cobrança (do tiro de meta não há impedimento: zera)
      return;
    }
    apitoDaCobranca(m, pr);
    // a bola fica no ponto até a cobrança (no lateral, nas mãos do cobrador)
    if (pr.tipo !== 'lateral') {
      const b = m.bola;
      b.p.x = pr.x; b.p.z = pr.z; b.p.y = BOLA.raio; b.v.x = 0; b.v.y = 0; b.v.z = 0; b.w.x = 0; b.w.y = 0; b.w.z = 0; b.rolando = true;
    }
    // a parede (ninguém entra no raio) é pela locomoção: paredeParada, no passo 2 do sim.js
    return;
  }
  // mão do goleiro (Regra 12.2): pegou com a mão a bola do recuo / a que ele soltou → tiro livre INDIRETO do adversário
  if (m.infracaoMao) { const f = m.infracaoMao; m.infracaoMao = null; apitarMao(m, f); return; }
  // Regra 12.3: mais de 8 s com a bola nas mãos → escanteio para o adversário, do lado do campo mais perto do goleiro
  if (m.naMao != null) {
    const g = jogadorPorId(m, m.naMao), sm = g ? segundosNaMao(m, g) : null;
    if (sm != null && sm > GOLEIRO.oitoSegundos) { oitoSegundos(m, g); return; }
  }
  // faltas (Regra 12): a do passo (vantagem, tiro livre direto ou pênalti) e a vantagem em andamento
  if (m.faltaPendente) { const f = m.faltaPendente; m.faltaPendente = null; if (decidirFalta(m, f)) return; }
  if (p.vantagem && resolverVantagem(m)) return;
  // impedimento (Regra 11): quem estava impedido na última jogada do companheiro tocou a bola
  const off = regraImpedimento(m);
  if (off) { marcarImpedimento(m, off); return; }
  // estado 'jogo': bola fora?
  const b = m.bola;
  const fora = Math.abs(b.p.x) > CAMPO.meioX + BOLA.raio || Math.abs(b.p.z) > CAMPO.meioZ + BOLA.raio;
  if (!fora) return;
  m.foraDesde = m.tick;
  bolaFora(m);
  p.estado = 'parada'; p.desde = m.tick;
}

/**
 * Um passo da partida (1/60 s). entrada = {x, z, botoes} do humano (do time m.timeHumano: 0 se não veio); com DOIS times
 * humanos (online 1×1, criarPartida({humanos: [0, 1]})), {0: e0, 1: e1} — a entrada de cada time vai só para o controlado
 * dele e a da bola parada para o cobrador pela entrada do time DELE (com 1 humano, bit a bit como antes). acoes: lista com
 * ações-objeto (a edição {tipo: 'editarTime', ...}, aplicada ANTES do passo e gravada em m.log) e
 * ações-texto (a página cuida de 'reiniciar', criando outra partida). Intervalo e fim: o mundo fica
 * parado (só o relógio do tick anda). Devolve os eventos do passo.
 */
export function passoPartida(m, entrada, acoes) {
  // a disputa de pênaltis do mata-mata (item 37): o passo é o dela (disputa.js, pelo gancho)
  if (m.disputa?.noJogo) return ganchosDisputa.passo(m, entrada, acoes);
  const depois = [];
  if (acoes) {
    for (const a of acoes) {
      if (!a || typeof a !== 'object') continue;
      if (a.tipo === 'editarTime') {
        // (a pausa antes dos pênaltis: o jogo acabou — Regra 10.3: só quem estava em campo bate; nada de troca)
        if (m.partida.seguinte === 'penaltis') {
          depois.push({ tipo: 'edicaoRecusada', time: a.time, motivo: 'O jogo acabou: só os pênaltis', codigo: 8 });
          continue;
        }
        const r = aplicarEdicao(m, a);
        m.log?.push({ tick: m.tick, acao: a });
        depois.push(r.ok ? { tipo: 'timeEditado', time: a.time, pendente: !!r.pendente } : { tipo: 'edicaoRecusada', time: a.time, motivo: r.motivo, codigo: r.codigo });
      }
    }
  }
  const est = m.partida.estado;
  m.faltaPendente = null; m.infracaoMao = null;
  if (est === 'intervalo' || est === 'fim') { m.eventos = []; m.tick++; }
  else {
    // a cobrança sai antes do passo (os eventos dela entram de novo depois: o passo zera m.eventos)
    m.eventos = [];
    if (m.humanos.length > 1) {
      // dois humanos: a cobrança pela entrada do time do cobrador (sem cobrador montado, o cobrar não faz nada)
      const pr = m.parada, c = pr && !pr.rolou && pr.cobrador != null ? jogadorPorId(m, pr.cobrador) : null;
      cobrar(m, c ? entrada?.[c.time] ?? null : null);
    } else cobrar(m, entrada);
    const evCobranca = m.eventos;
    passo(m, m.humanos.length > 1 ? entrada : { [m.timeHumano ?? 0]: entrada });
    if (evCobranca.length) m.eventos = evCobranca.concat(m.eventos);
  }
  regrasPartida(m);
  // a reclamação depois do apito (item 120; faltas.js reclamacaoNaParada: a decisão do jogador, sorteada sem estado; o amarelo
  // é a Regra 12.3, pelo aplicarCartao de sempre — o 2º amarelo expulsa)
  const rc = reclamacaoNaParada(m);
  if (rc) aplicarCartao(m, rc.id, 'amarelo', rc.motivo);
  // substituições do tempo (contam nos acréscimos; as do intervalo não)
  if (m.partida.estado !== 'intervalo') for (const e of m.eventos) if (e.tipo === 'substituicao') m.partida.contagem.subs++;
  for (const e of depois) m.eventos.push(e);
  return m.eventos;
}

/**
 * Demonstração/testes: a IA joga pelo controlado do time `time` (padrão: o do humano, m.timeHumano; 0 se não veio), como o
 * ?demo=1 do treino — também o "Simular o resto" do Total Match e, no online 1×1, o lado com o bit IA (menu ou editor
 * aberto, ausência). Escreve no mundo (j.ia, j.iaT: memória da IA): no online roda DENTRO do passo, nos dois aparelhos,
 * no mesmo ponto (antes do passoPartida, o time 0 antes do 1).
 */
export function entradaDemoPartida(m, time = m.timeHumano ?? 0) {
  // (a disputa de pênaltis do mata-mata, item 37: a entrada da IA pelo humano é a dela — disputa.js entradaDemoDisputa)
  if (m.disputa?.noJogo) return ganchosDisputa.demo(m, time);
  const j = jogadorPorId(m, m.controlado[time]);
  if (!j) return { x: 0, z: 0, botoes: 0 };
  const pr = m.parada;
  if (pr && !pr.rolou && pr.cobrador === j.id) {
    // iaCobra: a cobrança é da IA (o `cobrar` não a toma pelos dois toques da pessoa: o botão que ela repete a cada
    // PARTIDA.repeteCobranca virava cavadinha). Sem `ia` aqui: o resto da simulação segue como antes (m.iaJoga)
    const c = entradaCobranca(m, j);
    return { x: c.x, z: c.z, botoes: c.botoes, iaCobra: true };
  }
  // ia: a IA joga pelo humano — recebe como a IA (sem a recepção assistida do controle humano, recepcao.js)
  const e = entradaIATatica(m, j);
  return { x: e.x, z: e.z, botoes: e.botoes, ia: true };
}

/** Mistura no hash o estado da partida (relógio, estado, último toque, parada). Só com m.times. */
export function misturarPartida(h, m) {
  const p = m.partida;
  if (!p) return h;
  for (const v of [ESTADOS.indexOf(p.estado), p.tempo, p.tick0Tempo, p.ticksPorTempo, p.saidaInicial, p.iaClassica ? 1 : 0, p.desde, p.ultimoTime ?? -1, p.ultimoId ?? -1, p.ultimoTick ?? -1, p.golTime ?? -1, m.golTick ?? -1, m.foraDesde ?? -1]) h = misturarHash(h, v);
  // Etapa 4: acréscimos e impedimento
  for (const v of [p.acrescimo ?? -1, p.contagem.gols, p.contagem.subs, p.contagem.imped, p.ultimoImped ? p.ultimoImped.tick : -1]) h = misturarHash(h, v);
  const im = p.imped;
  if (im) { h = misturarHash(h, im.time); h = misturarHash(h, im.tick); h = misturarHash(h, im.linhaX); for (const id of im.ids) h = misturarHash(h, id); }
  else h = misturarHash(h, -1);
  // faltas e cartões
  for (const v of [p.contagem.faltas, p.contagem.cartoes, p.vantagem ? p.vantagem.ate : -1, p.penaltiAberto ? p.penaltiAberto.tick : -1, p.cartoesPendentes.length]) h = misturarHash(h, v);
  h = misturarHash(h, p.bp ? p.bp.tick : -1);
  if (p.barreira) { h = misturarHash(h, p.barreira.tick); for (const id of p.barreira.bateu) h = misturarHash(h, id); } else h = misturarHash(h, -1);
  for (const id of Object.keys(p.cartoes).map(Number).sort((a, b) => a - b)) { h = misturarHash(h, id); h = misturarHash(h, p.cartoes[id]); }
  for (const id of p.expulsos) h = misturarHash(h, id);
  // regra da mão do goleiro (regras-goleiro.js)
  h = misturarHash(h, m.regraMao ? m.regraMao.semMao : -1); h = misturarHash(h, m.regraMao ? m.regraMao.soltou : -1);
  // o mata-mata (itens 36 e 37): só com ele (sem a opção, nada entra — o mesmo hash de sempre)
  const mm = p.mataMata;
  if (mm) {
    for (const v of [mm.diferenca, mm.prorrogacao ? 1 : 0, mm.fora ?? -1, SEGUINTES.indexOf(p.seguinte ?? null), p.saidaProrrog ?? -1, m.times[0].subs.extra ?? 0, m.times[1].subs.extra ?? 0]) h = misturarHash(h, v);
    const D = m.disputa;
    if (D && D.noJogo) {
      for (const v of [ESTADOS_DISPUTA_JOGO.indexOf(D.estado), D.desde, D.gol, D.primeiro, D.vez ?? -1, D.cobrador ?? -1, D.goleiro ?? -1, D.placar[0], D.placar[1], D.chutes[0], D.chutes[1], D.vencedor ?? -1, D.cobrancas.length, D.placarJogo[0], D.placarJogo[1]]) h = misturarHash(h, v);
      for (const id of D.excluidos) h = misturarHash(h, id);
    }
  }
  const pr = m.parada;
  if (!pr) return misturarHash(h, -1);
  for (const v of [TIPOS_PARADA.indexOf(pr.tipo), pr.time, pr.x, pr.z, pr.cobrador ?? -1, pr.inicio, pr.desde, pr.pronta, pr.atraso, pr.rolou ? 1 : 0, pr.raio === 'area' ? -2 : pr.raio, PAPEIS.indexOf(pr.papel), pr.levado]) h = misturarHash(h, v);
  for (const v of [pr.direto ? 1 : 0, pr.miraZ ?? -9, pr.forca ?? -1, pr.palpite ?? -9]) h = misturarHash(h, v);
  // lateral: a escolha da IA e o arremesso em andamento
  for (const v of [pr.opcaoIA ?? -1, pr.longa ? 1 : 0, pr.curta ? 1 : 0, pr.zonaIA ?? -1, pr.sz ?? 0]) h = misturarHash(h, v);
  if (pr.barreira) for (const id of pr.barreira.ids) h = misturarHash(h, id);
  if (pr.papeis) for (const q of pr.papeis) { h = misturarHash(h, q.id); h = misturarHash(h, PAPEIS_BP.indexOf(q.papel)); h = misturarHash(h, q.marca); }
  const ar = pr.arremesso;
  if (ar) for (const v of [ar.tick0, ar.solta, ar.para ?? -1, ar.forca, ar.dx, ar.dz]) h = misturarHash(h, v);
  // a corrida da cobrança (item 70, P1; corrida.js)
  const cr = pr.corrida;
  if (cr) for (const v of [ESTADOS_CORRIDA.indexOf(cr.estado), cr.x0, cr.z0, cr.ticks, cr.t0, cr.k, cr.plantou, cr.meio, cr.contato, cr.pedido ? cr.pedido.forca : -1]) h = misturarHash(h, v);
  // os estilos do pênalti (item 70, P2)
  if (cr) for (const v of [ESTILOS_PENALTI.indexOf(cr.estilo), ESTILOS_PENALTI.indexOf(cr.estiloIA), FASES_PARADINHA.indexOf(cr.fasePar), cr.pausaAte, cr.pulo ? cr.pulo.t0 : -1, cr.gk.lado, cr.gk.desde, cr.troca, cr.ladoMira, pr.gkCedo ?? -1]) h = misturarHash(h, v);
  return h;
}

const FASES_PARADINHA = [null, 'antes', 'freia', 'pausa', 'retoma'];
// a corrida da cobrança (corrida.js) chama o rolou no passo do contato e decide de novo a cobrança da IA no contato
ganchosCorrida.rolou = rolou;
ganchosCorrida.pedidoIA = (m, j) => pedidoDaIA(m, j, m.parada, true);
