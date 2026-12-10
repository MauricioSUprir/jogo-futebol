// Goleiro (Etapa 2): posicionamento na bissetriz do ângulo bola–traves, leitura do chute (onde
// e quando a bola passa pelo plano do goleiro), tempo de reação pelo atributo, mergulho com
// alcance real, encaixe ou espalmada, bola nas mãos e reposição, e saída (botão GOLEIRO
// segurado ou 1×1). Puro: sem three.js nem DOM; sorteios pelo gerador do mundo.

import { GOLEIRO, CAMPO, PASSO, BOLA, BOTAO, JOGADOR, G, BARREIRA, DISPUTA, CABECEIO, ESTILO_PENALTI } from './config.js';
import { MD } from './matdet.js';
import { clamp, lerp, difAng, tabela } from './mat.js';
import { uniforme } from './rng.js';
import { criarBola, passoBola, chutar } from './bola.js';
import { maoPermitida, registrarToque } from './regras-goleiro.js';
import { preverBola, preverBolaGoleiro } from './conducao.js';
import { alcanceCabeceio, preparoPulo, subidaPara } from './cabeceio.js';

const DT = PASSO;
const MEIO = CAMPO.gol.largura / 2;

/** x da linha do gol que o goleiro defende (o time ataca o lado oposto). */
export function linhaDoGol(m, j) {
  const lado = m.ataca ? m.ataca[j.time] : (j.time === 0 ? 1 : -1);
  return -lado * CAMPO.meioX;
}

/** Ponto na bissetriz do ângulo bola–traves, a d metros da linha. */
export function pontoBissetriz(bx, bz, gx, d) {
  const s = gx > 0 ? -1 : 1; // para dentro do campo
  const p1x = gx, p1z = -MEIO, p2x = gx, p2z = MEIO;
  let ax = p1x - bx, az = p1z - bz;
  let la = MD.hypot(ax, az) || 1; ax /= la; az /= la;
  let cx = p2x - bx, cz = p2z - bz;
  let lc = MD.hypot(cx, cz) || 1; cx /= lc; cz /= lc;
  let ux = ax + cx, uz = az + cz;
  const lu = MD.hypot(ux, uz) || 1; ux /= lu; uz /= lu;
  // reta B + t·u cruzando x = gx + s·d
  const xAlvo = gx + s * d;
  if (Math.abs(ux) < 1e-6) return { x: xAlvo, z: clamp(bz, -MEIO, MEIO) };
  const t = (xAlvo - bx) / ux;
  return { x: xAlvo, z: clamp(bz + uz * t, -MEIO - 0.4, MEIO + 0.4) };
}

/**
 * Prevê onde a bola passa pelo plano x = xPlano: {ticks, y, z} ou null. `partida`: pela previsão que desliza
 * (conducao.js preverBolaGoleiro: a mesma física, passoBola tick a tick do mesmo estado, então a mesma resposta, bit a bit;
 * a leitura a cada passo da bola rápida indo para o gol que não chega à linha era ~6% da partida IA × IA — 02/12, o custo).
 */
export function preverPassagem(b, xPlano, max = 120, partida = false) {
  if (partida) return passagemPrevista(b, xPlano, max);
  const t = criarBola(b.p.x, b.p.z);
  Object.assign(t.p, b.p); Object.assign(t.v, b.v); Object.assign(t.w, b.w); t.rolando = b.rolando;
  const sentido = Math.sign(xPlano - b.p.x);
  let xAnt = t.p.x, yAnt = t.p.y, zAnt = t.p.z;
  for (let i = 1; i <= max; i++) {
    passoBola(t, null);
    if ((t.p.x - xPlano) * sentido >= 0) {
      const f = (xPlano - xAnt) / ((t.p.x - xAnt) || 1e-9);
      return { ticks: i, y: yAnt + (t.p.y - yAnt) * f, z: zAnt + (t.p.z - zAnt) * f, v: MD.hypot(t.v.x, t.v.y, t.v.z) };
    }
    if (MD.hypot(t.v.x, t.v.z) < 0.5) return null;
    xAnt = t.p.x; yAnt = t.p.y; zAnt = t.p.z;
  }
  return null;
}

/** preverPassagem pela previsão do goleiro na partida (os ticks da trajetória prevista, com a velocidade de cada um). */
function passagemPrevista(b, xPlano, max) {
  const r = preverBolaGoleiro(b, max);
  const sentido = Math.sign(xPlano - b.p.x);
  let xAnt = r.xs[0], yAnt = r.ys[0], zAnt = r.zs[0];
  for (let i = 1; i <= max; i++) {
    const x = r.xs[i], y = r.ys[i], z = r.zs[i];
    if ((x - xPlano) * sentido >= 0) {
      const f = (xPlano - xAnt) / ((x - xAnt) || 1e-9);
      return { ticks: i, y: yAnt + (y - yAnt) * f, z: zAnt + (z - zAnt) * f, v: MD.hypot(r.vx[i], r.vy[i], r.vz[i]) };
    }
    if (MD.hypot(r.vx[i], r.vz[i]) < 0.5) return null;
    xAnt = x; yAnt = y; zAnt = z;
  }
  return null;
}

/** Está segurando a bola nas mãos? */
export function comBolaNaMao(m, j) {
  return m.naMao === j.id;
}

/**
 * Alcance lateral da mão (m) τ segundos depois de reagir: o centro de massa acelera até o pico e
 * anda até deslocMax; perna/braço esticam no reflexo (tReflexo) e o corpo inteiro até tEsticar.
 */
export function alcanceGoleiro(tau, fator = 1) {
  const G = GOLEIRO;
  if (tau <= 0) return G.alcanceEmPe;
  const a = G.aMergulho * fator, vp = G.vMergulho * fator;
  const tA = vp / a;
  let x = tau <= tA ? 0.5 * a * tau * tau : 0.5 * a * tA * tA + vp * (tau - tA);
  x = Math.min(x, G.deslocMax * fator);
  // reflexo (perna/braço) rápido, e o resto do esticar junto com o mergulho
  const braco = G.alcanceEmPe + (G.bracoReflexo - G.alcanceEmPe) * Math.min(1, tau / G.tReflexo)
    + (G.bracoEsticado - G.bracoReflexo) * clamp((tau - G.tReflexo) / (G.tEsticar - G.tReflexo), 0, 1);
  return x + braco;
}

/**
 * Alcance lateral da mão na partida (GOLEIRO.realista.alcance): a mesma conta de alcanceGoleiro, com o braço/perna do
 * reflexo mais curto e mais lento (o corpo parado não leva a mão a 1,6 m em 0,15 s; Ibrahim 2019: ~1 s do estímulo à mão
 * na bola do canto com a base boa) — o tempo pesa mais nas bolas de média distância.
 */
export function alcanceReal(tau, fator = 1) {
  const G = GOLEIRO, A = G.realista.alcance;
  if (tau <= 0) return A.emPe;
  const a = G.aMergulho * fator, vp = G.vMergulho * fator;
  const tA = vp / a;
  let x = tau <= tA ? 0.5 * a * tau * tau : 0.5 * a * tA * tA + vp * (tau - tA);
  x = Math.min(x, G.deslocMax * fator);
  const braco = A.emPe + (A.reflexo - A.emPe) * Math.min(1, tau / A.tReflexo)
    + (A.esticado - A.reflexo) * clamp((tau - A.tReflexo) / (A.tEsticar - A.tReflexo), 0, 1);
  return x + braco;
}

/**
 * Chance de defesa de uma bola no alvo: logística dos dados (lateral, distância do chute, altura),
 * ajustada pelos atributos, e zero além do alcance físico (com folga). `partida`: soma GOLEIRO.logit.c0Partida
 * (o equilíbrio da partida; o treino não muda).
 */
export function chanceDefesa(lateral, dChute, altura, alcance, attr, partida = false, tVoo = null, c0Partida = null) {
  const L = GOLEIRO.logit;
  const nivel = ((attr.reflexo + attr.mergulho + attr.posicionamento) / 3 - 72) / 100;
  // (c0Partida: o do pênalti, GOLEIRO.penalti.c0Partida — a calibração dele é a própria)
  let lg = L.c0 + (partida ? (c0Partida ?? L.c0Partida) : 0) + L.cLat * lateral + L.cDist * dChute + L.cAlt * altura + L.attr * nivel;
  // (partida) a bola bem mais lenta que um chute da mesma distância (cabeceio, chute fraco, desvio) dá ao goleiro o tempo a
  // mais: a logística foi ajustada com chutes (~20 m/s); cTempo por s além de dChute / vRef
  if (partida && tVoo != null) lg += L.cTempo * Math.max(0, tVoo - dChute / L.vRef);
  // (partida) de longe a logística do treino defendia demais para os gols de fora da área (GOLEIRO.logit.cLongePartida)
  if (partida && L.cLongePartida) lg += L.cLongePartida * Math.max(0, dChute - L.dLonge);
  const p = 1 / (1 + MD.exp(-lg));
  const fis = clamp((alcance + GOLEIRO.folgaAlcance - lateral) / GOLEIRO.folgaAlcance, 0, 1);
  return p * fis;
}

/**
 * Chance de defesa REALISTA (partida, fora do pênalti; GOLEIRO.realista): pela folga física — o alcance da mão no tempo
 * que sobra depois da reação menos a distância lateral da bola (m). Bola fácil (no corpo, perto dele, com tempo) quase
 * sempre; difícil (longe, rápida, de perto, no canto alto) pouco. A distância do chute só entra pelo tempo de voo: a
 * bola de longe e lenta é fácil, a de longe e forte no canto não. Zero além do alcance (com a folga de antes).
 */
export function chanceReal(lateral, altura, alcance, attr) {
  const R = GOLEIRO.realista;
  const nivel = ((attr.reflexo + attr.mergulho + attr.posicionamento) / 3 - 72) / 100;
  const folga = alcance - lateral;
  let lg = R.c0 + R.cFolga * folga + GOLEIRO.logit.attr * nivel;
  if (lateral > R.altoLado && altura > R.yAlto) lg -= R.cAlto * (altura - R.yAlto) * R.cFolga;
  const p = 1 / (1 + MD.exp(-lg));
  const fis = clamp((alcance + GOLEIRO.folgaAlcance - lateral) / GOLEIRO.folgaAlcance, 0, 1);
  return p * fis;
}

/**
 * Tempo (s) perdido pelo estado do goleiro no chute (GOLEIRO.realista): sem base — os dois pés no chão e devagar — ele
 * reage depois (semBase); andando para o lado contrário da bola (lat: a bola no plano dele menos ele), mais o de frear.
 */
export function atrasoDoEstado(j, lat) {
  const R = GOLEIRO.realista;
  const vL = lat > 0 ? j.vz : lat < 0 ? -j.vz : 0;
  return (naBase(j) ? 0 : R.semBase) + (vL < 0 ? -vL / GOLEIRO.aMergulho : 0);
}

/** Na base ("set"): os dois pés no chão e mais devagar que GOLEIRO.realista.vParado m/s. */
function naBase(j) {
  return !!(j.pes[0].apoio && j.pes[1].apoio) && MD.hypot(j.vx, j.vz) < GOLEIRO.realista.vParado;
}

/**
 * O voo é uma finalização — chute, colocado (MOD + CHUTE, a falta com curva), cavadinha ou cabeceio a gol? O mesmo
 * critério do evento 'chute' de acoes.js (finalizarChute) e do cabeceio a gol (executarCabeceio, `voo.cabeceio`).
 */
export function vooFinalizacao(v) {
  return !!v && (v.tipo === 'chute' || v.tipo === 'colocado' || v.tipo === 'cavadinha' || (v.tipo === 'cabeceio' && v.cabeceio === 'chute'));
}

/**
 * Lê um chute (bola livre vindo para o gol) e planeja a defesa. Chamar a cada tick antes de
 * integrar a bola. Decide uma vez por chute (sorteio único → determinístico).
 */
export function lerChute(m, j) {
  if (m.posse != null || m.naMao != null) { j.defesa = null; return; }
  // partida: a bola do adversário no ar perto da área — a saída no cruzamento (encaixe ou soco) vem antes da leitura do
  // chute (o escanteio não vem para o gol: a leitura do chute nem olhava para ele)
  if (m.partida && saidaNoAlto(m, j)) return;
  const b = m.bola;
  const gx = linhaDoGol(m, j);
  const sentido = Math.sign(gx);
  const vIn = b.v.x * sentido;
  if (vIn < 5) { if (j.defesa && m.tick > j.defesa.tick + 30) j.defesa = null; return; }
  // lê uma vez por chute — e de novo se a bola desviou num corpo depois da leitura (sim.js colisaoBolaCorpo grava
  // m.desvio): a defesa nova parte do desvio, com o tempo de reação inteiro (o desvio engana o goleiro)
  // (partida: a saída no alto desta bola que ele abandonou — não chegava mais — não é leitura de chute: lê agora)
  if (j.defesa && j.defesa.chave === m.voo?.tickChave && !(m.desvio > j.defesa.lido) && !(j.defesa.saidaAlta && j.defesa.fora)) return;
  // onde a bola cruza a linha do gol e o plano do goleiro
  const linha = preverPassagem(b, gx, 150, !!m.partida);
  if (!linha) return;
  const noGol = Math.abs(linha.z) < MEIO + 0.25 && linha.y < CAMPO.gol.altura + 0.25;
  if (!noGol) { j.defesa = { chave: m.voo?.tickChave, fora: true, tick: m.tick + linha.ticks, lido: m.tick }; return; }
  const xPlano = Math.abs(j.x - gx) > 0.3 ? j.x : gx - sentido * 0.3;
  const plano0 = preverPassagem(b, xPlano, 150, !!m.partida);
  // (partida, C3) o goleiro ATRÁS da bola — ela entre ele e o gol, indo para o gol: ela nunca cruza o plano dele e a leitura
  // caía no cruzamento da LINHA do gol medindo só o lado (o goleiro driblado no meio-campo "espalmava" uma cobrança a 56 m
  // dele: o gol vazio defendido). Agora ele só a alcança voltando atrás dela (recuoBolaAlta: o 1º ponto, antes da linha, a
  // que ele chega correndo a vRecuo depois da reação); sem isso não há defesa
  const atras = !plano0 && !!m.partida;
  const plano = plano0 ?? linha;
  const a = j.par.attr;
  const reac = Math.round(lerp(GOLEIRO.reacao[0], GOLEIRO.reacao[1], a.reflexo / 100) / DT);
  // pênalti (Regra 14): o goleiro já escolheu o lado antes do chute (j.palpite, z do mergulho; partida.js). Lado certo:
  // sai antes (GOLEIRO.penalti.antecipa s a mais); lado errado ou parado no meio com a bola no canto: não chega
  const pen = m.partida?.penaltiAberto;
  const ehPenalti = !!pen && j.palpite != null && m.voo && m.voo.de === pen.id && j.time !== pen.time && m.tick - pen.tick < 90;
  // Panenka (a cavadinha do pênalti; acoes.js): a bola lenta leva ~1,3–1,6 s até ele (o chute, ~0,4–0,6 s)
  const panenka = ehPenalti && m.voo.tipo === 'cavadinha';
  let palpiteErrado = false, mergulhou = false;
  if (ehPenalti) {
    // o lado escolhido é do GOL (o meio dele, z = 0), não de onde o goleiro está: com o analógico segurado antes do
    // chute ele andava até |z| ~3,3 e a bola no lado certo (entre ele e o meio) contava como lado errado — gol certo
    const zg = j.palpite, P = GOLEIRO.penalti;
    palpiteErrado = zg === 0 ? Math.abs(plano.z) > P.meio : Math.sign(plano.z) !== Math.sign(zg) && Math.abs(plano.z) > P.meio * 0.5;
    // Panenka contra quem escolheu um lado: ele já mergulhou e está no chão quando ela chega — longe do lado dele (no
    // meio), entra
    if (panenka && zg !== 0 && Math.abs(plano.z - zg) > P.meio) { palpiteErrado = true; mergulhou = true; }
  }
  // partida (Regra 12): a mão só vale na própria área, sem recuo e sem a bola que ele soltou (regras-goleiro.js) — no
  // ponto do contato. Sem ela, não há defesa com a mão: ele bloqueia com o corpo (a colisão da bola com as pernas) e
  // joga com o pé (sim.js: entra na disputa da bola livre)
  if (m.partida) {
    const c0 = bolaDepois(b, Math.max(0, plano.ticks - 1));
    if (!maoPermitida(m, j, c0.x, c0.z)) { j.defesa = { chave: m.voo?.tickChave, fora: true, semMao: true, tick: m.tick + plano.ticks, lido: m.tick }; return; }
  }
  // (pênalti, item 70 P2: o goleiro que se comprometeu ANTES com o lado certo — o da IA que saiu cedo, o da pessoa que segura
  // o lado desde antes, m.partida.penaltiAberto.cedo — já está indo para lá: o tempo adiantado, até ESTILO_PENALTI.goleiro
  // .ganhoMax s, soma no tempo para se mexer)
  const cedoPen = ehPenalti && !palpiteErrado ? Math.min(pen.cedo ?? 0, ESTILO_PENALTI.goleiro.ganhoMax) : 0;
  const tau = (plano.ticks - reac) * DT + (ehPenalti && !palpiteErrado ? GOLEIRO.penalti.antecipa + cedoPen : 0); // tempo para se mexer depois de reagir
  const lat = plano.z - j.z;
  const dist = Math.abs(lat);
  const alcance = alcanceGoleiro(tau, lerp(0.9, 1.08, a.mergulho / 100));
  const alturaOk = plano.y < GOLEIRO.alturaMax + (dist < 1 ? 0.2 : 0);
  const dChute = MD.hypot(b.p.x - j.x, b.p.z - j.z);
  // partida (fora do pênalti): a chance realista, pela folga física com o estado dele no chute (GOLEIRO.realista); a
  // bola no corpo é sempre parada. Treino e pênalti: a logística dos dados, como antes
  const real = !!m.partida && !ehPenalti;
  const RL = GOLEIRO.realista;
  let folgaR = 0, corpo = false, umXum = false;
  let pDefesa;
  if (real) {
    // (o cabeceio a gol é lento e o goleiro lê a direção pelo corpo de quem cabeceia: `folgaCabeceio` m a mais)
    // (1×1: set diante de quem finaliza sozinho, ele lê o corpo do chutador — a reação da conta começa `umXum.leitura` s
    // antes; GOLEIRO.realista.umXum. Só na finalização com o pé — o passe ou o cruzamento que vai no gol não é lido assim — e
    // nunca depois de um desvio: a bola desviada não sai do corpo de quem chutou)
    umXum = naBase(j) && vooFinalizacao(m.voo) && m.voo.tipo !== 'cabeceio' && !(m.desvio >= m.voo.tick0) && chuteDeUmXum(m, j);
    const alcR = alcanceReal(tau + (umXum ? RL.umXum.leitura : 0) - atrasoDoEstado(j, lat), lerp(0.9, 1.08, a.mergulho / 100)) + (m.voo && m.voo.tipo === 'cabeceio' ? RL.folgaCabeceio : 0);
    corpo = alturaOk && dist <= RL.corpo && plano.y <= RL.corpoAlto;
    folgaR = alcR - dist;
    // (de longe a bola "mexe" no ar — a leitura do ponto de passagem erra mais: a chance perde `erroLonge` m de folga por m
    // de voo além de `dLonge` m dele, inteira até `latErro[0]` m de lado e sumindo até `latErro[1]` m — a do canto, que já
    // pede o mergulho inteiro, não; o alcance físico, o encaixe e a bola no corpo não mudam)
    const erroL = RL.erroLonge * Math.max(0, dChute - RL.dLonge) * clamp((RL.latErro[1] - dist) / (RL.latErro[1] - RL.latErro[0]), 0, 1);
    pDefesa = corpo ? 1 : alturaOk ? chanceReal(dist, plano.y, alcR - erroL, a) : 0;
  } else {
    // (o tempo de voo só conta no cabeceio a gol: GOLEIRO.logit.cTempo)
    // (pênalti, item 70 P2: o goleiro que se comprometeu antes com o lado certo — o da IA que saiu cedo, o da pessoa que
    // segura o lado desde antes — defende mais: `ganho` no logit por s de adiantamento, até ganhoMax; o que esperou, `espera`)
    const EG = ESTILO_PENALTI.goleiro;
    pDefesa = alturaOk ? chanceDefesa(dist, dChute, plano.y, alcance, a, !!m.partida, m.voo && m.voo.tipo === 'cabeceio' ? plano.ticks * DT : null,
      ehPenalti ? GOLEIRO.penalti.c0Partida + (cedoPen > 0 ? EG.ganho * cedoPen : EG.espera) : null) : 0;
  }
  // Panenka com o goleiro que ficou no meio: tempo de sobra — pega (encaixa) a que alcança, como o recuo; a que passa
  // por cima dele ainda alta ele busca voltando para a linha (recuoBolaAlta)
  const panenkaNoMeio = panenka && !palpiteErrado && j.palpite === 0;
  // bola por cima do goleiro adiantado (cavadinha): ele volta e tenta tirar antes da linha
  const recuo = atras || (!alturaOk && (Math.abs(j.x - gx) > 2 || panenkaNoMeio)) ? recuoBolaAlta(m, j, b, gx, reac) : null;
  if (atras && !recuo) { j.defesa = { chave: m.voo?.tickChave, fora: true, atras: true, tick: m.tick + linha.ticks, lido: m.tick }; return; }
  if (recuo && m.partida && !maoPermitida(m, j, recuo.bx, recuo.bz)) { j.defesa = { chave: m.voo?.tickChave, fora: true, semMao: true, tick: m.tick + recuo.i, lido: m.tick }; return; }
  if (recuo) pDefesa = lerp(GOLEIRO.recuoDefesa[0], GOLEIRO.recuoDefesa[1], clamp(recuo.folga / 0.3, 0, 1));
  // passe do próprio time (recuo) não é chute: o goleiro recebe sempre que alcança, sem o sorteio
  // da defesa (antes ~3% dos recuos viravam gol contra quando a "defesa" sorteada falhava)
  // (partida: o cabeceio de passe de um companheiro para ele também — a mão vale depois de cabeça ou peito, Regra 12.2)
  const proprio = m.voo && m.voo.time === j.time && m.voo.tipo !== 'chute'
    && (m.voo.tipo !== 'cabeceio' || (!!m.partida && m.voo.cabeceio === 'passe'));
  if (proprio) pDefesa = alturaOk && dist <= alcance + GOLEIRO.folgaAlcance / 2 ? 1 : 0;
  if (palpiteErrado) pDefesa = 0;
  else if (panenkaNoMeio) pDefesa = recuo || (alturaOk && dist <= alcance + GOLEIRO.folgaAlcance / 2) ? 1 : 0;
  else if (ehPenalti) pDefesa *= GOLEIRO.penalti.fator; // lado certo: o pênalti no canto ainda é difícil de pegar
  const ok = uniforme(m.rng) < pDefesa;
  // segurar ou espalmar: em pé e de longe segura mais; no mergulho e de perto, espalma
  const mergulha = dist > GOLEIRO.alcanceEmPe;
  const S = GOLEIRO.segurar;
  let pSegura = proprio || panenkaNoMeio ? 1 : (mergulha ? S.mergulho : dChute < 12 ? S.perto : S.emPe) * lerp(0.85, 1.15, a.reflexo / 100);
  if (real && !proprio && !panenkaNoMeio && !recuo) {
    // partida: segura a bola fácil (no corpo, fraca, em pé e baixa) e espalma a forte, a alta e a da ponta dos dedos
    const SR = RL.segura, k = plano.y < 1 ? 0 : plano.y < 1.8 ? 1 : 2;
    // (a bola no corpo: pela distância do chute ao gol, a tabela da StatsBomb — de perto ela escapa do corpo)
    let ps = corpo ? tabela(SR.corpoDist, MD.hypot(b.p.x - gx, b.p.z), 1) : (mergulha ? SR.mergulho[k] : SR.emPe[k]);
    if (!corpo) ps *= clamp(1 + SR.kV * (SR.vRef - plano.v), SR.vMin, SR.vMax);
    if (!corpo && mergulha) ps *= clamp(folgaR / SR.folgaPlena, SR.minFolga, 1);
    // (as tabelas são do goleiro médio da StatsBomb: o reflexo mexe em volta do nível médio, 72 — GOLEIRO.logit.attr)
    pSegura = Math.min(1, ps * (1 + 0.3 * (a.reflexo - 72) / 100));
  } else if (real && recuo && !proprio && !panenkaNoMeio && recuo.y >= RL.segura.recuoAlto[0]) {
    // partida: a bola alta por cima do goleiro adiantado, que ele alcança voltando ("de volta para o travessão"): espalma
    // por cima quase sempre (StatsBomb, medido aqui: o goleiro a ≥ 2 m da linha e a bola a ≥ 1,9 m na linha — encaixe 14,9%,
    // 14 de 94; antes a conta do treino, GOLEIRO.segurar.emPe, encaixava ~64% das que ele alcançava)
    pSegura = Math.min(1, RL.segura.recuoAlto[1] * (1 + 0.3 * (a.reflexo - 72) / 100));
  }
  const encaixe = ok && uniforme(m.rng) < pSegura;
  // partida: a bola que não fica nas mãos — em pé (no corpo, perto dele) escapa e cai perto, de lado; no mergulho
  // rasteiro de perto, às vezes também (o rebote); o resto do mergulho espalma para fora do perigo
  let rebote = false;
  if (real && ok && !encaixe && !proprio && !recuo && !panenkaNoMeio) {
    // (a fração que vai para fora — pela linha de fundo ou por cima do travessão — é a da StatsBomb pela técnica e pela
    // altura: a difícil, alta ou no mergulho, sai mais; a fácil, em pé e baixa, fica em jogo perto dele)
    const RB = RL.rebote, k = plano.y < 1 ? 0 : plano.y < 1.8 ? 1 : 2;
    rebote = uniforme(m.rng) >= (mergulha ? RB.foraMergulho[k] : RB.foraEmPe[k]);
  }
  // a bola no tick do contato (aplicarDefesa roda em defesa.tick − 1, antes de a bola andar nesse passo):
  // é onde as mãos do mergulho desenhado chegam
  const contato = bolaDepois(b, Math.max(0, plano.ticks - 1));
  // o corpo começa a se mexer GOLEIRO.leitura s antes do fim da reação da conta acima (o goleiro lê o corpo do
  // chutador: PESQUISA-RECEPCAO-GOLEIRO.md) — a chance de defesa não muda; o desenho tem tempo de chegar
  const inicio = m.tick + Math.max(1, reac - Math.round(GOLEIRO.leitura / DT));
  // pênalti no lado errado: o mergulho desenhado vai para o lado que ele escolheu (ou ele fica no meio)
  if (palpiteErrado) {
    const zg = j.palpite;
    // Panenka: o mergulho desenhado sai no tempo do pênalti (pico GOLEIRO.penalti.picoPanenka s depois do chute) para o
    // lado escolhido — não em câmera lenta até a bola chegar, nem de volta para ela — e ele fica no chão até a bola
    // passar a linha (chaoAte; iniciarMergulho): não levanta a tempo de pegá-la
    const tk = mergulhou ? m.tick + Math.min(plano.ticks, Math.round(GOLEIRO.penalti.picoPanenka / DT)) : m.tick + plano.ticks;
    j.defesa = {
      chave: m.voo?.tickChave, lido: m.tick, tick: tk, inicio: mergulhou ? m.tick + 1 : inicio, z: zg === 0 ? j.z : zg, y: 0.55,
      sucesso: false, tipo: 'falhou', mergulha: zg !== 0, proprio: false, lado: Math.sign(zg - j.z) || 1, xPlano,
      bx: mergulhou ? xPlano : contato.x, by: mergulhou ? 0.55 : contato.y, bz: mergulhou ? zg : contato.z, palpite: true,
      chaoAte: mergulhou ? m.tick + linha.ticks + Math.round(0.3 / DT) : undefined,
    };
    m.eventos.push({ tipo: 'leituraGoleiro', id: j.id, chega: false, p: 0, palpite: zg });
    return;
  }
  j.defesa = recuo ? {
    chave: m.voo?.tickChave, lido: m.tick, tick: m.tick + recuo.i, inicio, x: recuo.x, z: recuo.z, y: recuo.y,
    sucesso: ok, tipo: ok ? (encaixe ? 'encaixe' : 'espalmada') : 'falhou', mergulha: false, recuo: true, proprio,
    lado: Math.sign(recuo.z - j.z) || 1, xPlano: recuo.x, bx: recuo.bx, by: recuo.by, bz: recuo.bz,
  } : {
    chave: m.voo?.tickChave, lido: m.tick, tick: m.tick + plano.ticks, inicio, z: plano.z, y: plano.y,
    sucesso: ok, tipo: ok ? (encaixe ? 'encaixe' : 'espalmada') : 'falhou', mergulha, proprio,
    lado: Math.sign(lat) || 1, xPlano, bx: contato.x, by: contato.y, bz: contato.z,
  };
  // (partida) a bola no corpo e o rebote: o desenho vale sem a mão chegar (o corpo bloqueia) e a bola escapa perto
  if (real && !recuo) { j.defesa.real = true; if (corpo) j.defesa.corpo = true; if (rebote) j.defesa.rebote = true; }
  m.eventos.push(real ? { tipo: 'leituraGoleiro', id: j.id, chega: dist <= alcance, p: pDefesa, folga: folgaR, corpo, lat: dist, y: plano.y, t: plano.ticks * DT, v: plano.v, mergulha, umXum }
    : { tipo: 'leituraGoleiro', id: j.id, chega: dist <= alcance, p: pDefesa });
}

/**
 * Saída no cruzamento (partida; GOLEIRO.realista.cruz; pendência #114 — "traz os gols de escanteio para perto dos 2,6%
 * reais"). A bola do adversário no ar (cruzamento, lançamento, escanteio, falta levantada; não o chute nem o cabeceio): o
 * 1º ponto da trajetória (a física do jogo, conducao.js preverBola) na altura das mãos no alto, na área com a mão valendo
 * e perto do gol, a que ele chega correndo e pulando antes de todo adversário cabecear (com folga). Contestado ou com a
 * bola rápida, soca; senão encaixa. A defesa planejada é um j.defesa com saidaAlta (o corpo corre até o ponto e o pulo é
 * o desenhado — iniciarMergulho, tipo salto; aplicarDefesa encaixa ou soca, só com a mão desenhada na bola). Os
 * companheiros deixam a bola para ele. Devolve true com a saída planejada (lerChute não lê outra coisa por cima).
 */
function saidaNoAlto(m, j) {
  const d = j.defesa, v = m.voo, b = m.bola, C = GOLEIRO.realista.cruz;
  if (d && d.saidaAlta && !d.fora) {
    // a saída desta bola segue até o contato; a bola que mudou (alguém tocou antes) desfaz o plano — e, correndo, se não
    // vai chegar ao ponto do pulo a tempo (atrapalhado no caminho), desiste antes de pular e volta (não sai em vão)
    if (v && d.chave === v.tickChave && !(m.desvio > d.lido) && m.tick < d.tick + 6) {
      const falta = (d.tick - 1 - m.tick) * DT;
      if (m.tick >= d.inicio && falta > d.antecipa && !mergulhoAtivo(j, m.tick + 1)
        && tempoAte(j, d.x, d.z, d.vMax) * C.fCorre > falta - d.antecipa + C.tolera) { d.fora = true; return false; }
      return true;
    }
    if (m.tick < d.tick) d.fora = true;
    return false;
  }
  // (nenhuma finalização — chute, colocado, cavadinha, cabeceio: o colocado e a cavadinha viravam "cruzamento", a saída
  // trocava a defesa já lida e o goleiro levava o gol; a saída abandonada relê o chute em lerChute)
  if (!v || v.time === j.time || v.tipo === 'cabeceio' || vooFinalizacao(v) || b.rolando || b.p.y < 0.3) return false;
  if (m.disputa || (m.parada && !m.parada.rolou) || mergulhoAtivo(j, m.tick + 1)) return false;
  // reavaliada a cada C.cada ticks enquanto a bola voa (os jogadores andam)
  const A = j.altoLido;
  if (A && A.chave === v.tickChave && m.tick - A.tick < C.cada) return false;
  j.altoLido = { chave: v.tickChave, tick: m.tick };
  const gx = linhaDoGol(m, j), s = gx > 0 ? 1 : -1;
  if (MD.hypot(b.p.x - gx, b.p.z) > 45) return false;
  const pb = preverBola(b, C.ticks);
  const vmax = j.par.vArrancada * C.vCorre;
  let iG = -1, tx = 0, tz = 0;
  for (let i = 2; i <= C.ticks; i++) {
    if (pb.rol[i]) break;
    const x = pb.xs[i], y = pb.ys[i], z = pb.zs[i];
    const u = (gx - x) * s;
    if (u < 0) break; // passou da linha de fundo
    if (y > C.y[1] || y < C.y[0] || u > C.dist || u < 0.6 || Math.abs(z) > C.largura) continue;
    if (!maoPermitida(m, j, x, z)) continue;
    // o corpo fica C.atras m do lado do gol do ponto (de frente para a bola, as mãos na frente)
    const cx = x + s * C.atras;
    if (C.reacao + tempoAte(j, cx, z, vmax) * C.fCorre + C.salto + C.chegaAntes > i * DT) continue;
    iG = i; tx = cx; tz = z;
    break;
  }
  if (iG < 0) return false;
  // o 1º adversário que cabeceia (ou domina no alto) essa bola: a trajetória até um pouco depois do ponto dele
  const nC = Math.min(C.ticks, iG + Math.round(C.contesta / DT));
  let kAta = Infinity;
  for (const o of m.jogadores) {
    if (o.time === j.time || o.posicao === 'GOL' || o.papel === 'parado' || o.papel === 'marcador') continue;
    const t0 = o.cond && o.cond.toque && o.cond.toque.tipo === 'aereo' ? o.cond.toque.tick - m.tick : Infinity;
    if (t0 < kAta) kAta = t0;
    if (MD.hypot(o.x - pb.xs[iG], o.z - pb.zs[iG]) > 18) continue;
    const alc = alcanceCabeceio(o), vo = o.par.vArrancada;
    for (let k = 2; k <= nC && k < kAta; k++) {
      const y = pb.ys[k];
      if (pb.rol[k] || y > alc || y < 0.9) continue;
      if (tempoAte(o, pb.xs[k], pb.zs[k], vo) + preparoPulo(subidaPara(y, CABECEIO.chega)) <= k * DT) { kAta = k; break; }
    }
  }
  // um companheiro já no ar para essa bola (saiu do chão): é dele
  for (const o of m.jogadores) if (o.time === j.time && o !== j && o.cab && o.cab.saiu && o.cab.tc >= m.tick) return false;
  if (kAta * DT < iG * DT + C.folga) return false;
  // (a velocidade da bola no ponto, pela trajetória prevista)
  const vPt = MD.hypot(pb.xs[iG] - pb.xs[iG - 1], pb.ys[iG] - pb.ys[iG - 1], pb.zs[iG] - pb.zs[iG - 1]) / DT;
  const soco = kAta * DT < iG * DT + C.contesta || vPt > C.vSoco;
  const ok = uniforme(m.rng) < C.p;
  const x = pb.xs[iG], y = pb.ys[iG], z = pb.zs[iG];
  j.defesa = {
    chave: v.tickChave, lido: m.tick, tick: m.tick + iG + 1, inicio: m.tick + Math.max(1, Math.round(C.reacao / DT)),
    x: tx, z: tz, y, sucesso: ok, tipo: ok ? (soco ? 'espalmada' : 'encaixe') : 'falhou', mergulha: false, recuo: true,
    saidaAlta: true, soco, proprio: false, lado: Math.sign(z - j.z) || 1, xPlano: tx, bx: x, by: y, bz: z,
    vMax: vmax, antecipa: C.salto,
  };
  // "deixa!": os companheiros que iam nessa bola (e ainda não saíram do chão) deixam para ele — salvo o do humano
  for (const o of m.jogadores) {
    if (o.time !== j.time || o === j || !(o.cond && o.cond.toque && o.cond.toque.tipo === 'aereo')) continue;
    if (m.humanos.includes(o.time) && m.controlado && m.controlado[o.time] === o.id && !(m.iaJoga && m.iaJoga[o.time])) continue;
    o.cond.toque = null;
    if (o.cab && !o.cab.saiu) o.cab = null;
  }
  m.eventos.push({ tipo: 'saidaGoleiro', id: j.id, modo: 'cruzamento', soco });
  return true;
}

/**
 * Abafar (partida; GOLEIRO.realista.abafa; The FA: "smother" — a bola ganhável, as mãos na frente): o goleiro pega a bola
 * do toque longo do dono adversário — baixa e devagar ao alcance dele, na área com a mão valendo, mais perto dele que do
 * pé do dono. Um sorteio por tentativa (pelo reflexo); errou, descansa. Devolve true quando pegou (a bola nas mãos dele:
 * sim.js faz a troca de posse).
 */
export function abafar(m, g) {
  const A = GOLEIRO.realista.abafa, b = m.bola;
  if (m.naMao != null || m.posse == null || (m.parada && !m.parada.rolou) || m.disputa) return false;
  if (g.abafaAte != null && m.tick < g.abafaAte) return false;
  if (mergulhoAtivo(g, m.tick + 1)) return false;
  const dono = donoAdversario(m, g);
  if (!dono || b.p.y > A.y || MD.hypot(b.v.x, b.v.z) > A.vMax) return false;
  const dG = MD.hypot(b.p.x - g.x, b.p.z - g.z);
  if (dG > A.alcance + (g.saindo ? A.saindo : 0)) return false;
  const dD = MD.hypot(b.p.x - dono.x, b.p.z - dono.z);
  if (dD <= dG || dD < 0.6 || !maoPermitida(m, g, b.p.x, b.p.z)) return false;
  if (uniforme(m.rng) >= lerp(A.p[0], A.p[1], g.par.attr.reflexo / 100)) { g.abafaAte = m.tick + Math.round(A.descanso / DT); return false; }
  m.naMao = g.id; m.posse = g.id; g.segura = { desde: m.tick };
  b.v.x = 0; b.v.y = 0; b.v.z = 0; m.voo = null;
  if (dono.cond) { dono.cond.toque = null; dono.cond.busca = false; }
  m.eventos.push({ tipo: 'defesa', id: g.id, modo: 'abafou' });
  return true;
}

/** O goleiro do time de j vai sair nesta bola no alto (partida)? Os companheiros não planejam cabecear por cima dele. */
export function goleiroSaiNoAlto(m, j) {
  const v = m.voo;
  if (!v) return false;
  for (const g of m.jogadores) {
    if (g.time !== j.time || g.posicao !== 'GOL' || g === j) continue;
    const d = g.defesa;
    if (d && d.saidaAlta && !d.fora && d.chave === v.tickChave && m.tick < d.tick) return true;
  }
  return false;
}

const _bd = criarBola(0, 0), _bdOut = { x: 0, y: 0, z: 0 };
/** Posição da bola depois de n passos (física pura, sem mexer na bola do jogo). */
function bolaDepois(b, n) {
  Object.assign(_bd.p, b.p); Object.assign(_bd.v, b.v); Object.assign(_bd.w, b.w); _bd.rolando = b.rolando;
  for (let i = 0; i < n; i++) passoBola(_bd, null);
  _bdOut.x = _bd.p.x; _bdOut.y = _bd.p.y; _bdOut.z = _bd.p.z;
  return _bdOut;
}

/**
 * Bola alta que passa por cima do goleiro adiantado: primeiro ponto do voo, entre ele e a linha,
 * em que ela desce ao alcance da mão e ele chega a tempo voltando. {i, x, z, y, folga} ou null.
 */
function recuoBolaAlta(m, j, b, gx, reac) {
  const t = criarBola(b.p.x, b.p.z);
  Object.assign(t.p, b.p); Object.assign(t.v, b.v); Object.assign(t.w, b.w); t.rolando = b.rolando;
  const sentido = Math.sign(gx);
  let px = t.p.x, py = t.p.y, pz = t.p.z;
  for (let i = 1; i <= 150; i++) {
    px = t.p.x; py = t.p.y; pz = t.p.z;
    passoBola(t, null);
    if ((t.p.x - gx) * sentido > 0) return null; // entrou (ou passou da linha)
    if (t.v.y > 0 || t.p.y > GOLEIRO.alturaMax) continue;
    if ((t.p.x - j.x) * sentido < 0) continue; // ainda na frente dele
    const tGoleiro = reac * DT + MD.hypot(t.p.x - j.x, t.p.z - j.z) / GOLEIRO.vRecuo;
    const folga = i * DT - tGoleiro;
    // (bx, by, bz: a bola no tick do contato — aplicarDefesa roda um tick antes de ela chegar ao ponto)
    if (folga >= 0) return { i, x: t.p.x, z: t.p.z, y: t.p.y, folga, bx: px, by: py, bz: pz };
  }
  return null;
}

/** Identidade da leitura (a defesa relida depois de um desvio pode ter o mesmo tick de contato da anterior). */
const idDefesa = d => (d.lido ?? -1) * 4096 + d.tick;

/** Executa a defesa no tick planejado (antes de integrar a bola). */
export function aplicarDefesa(m, j) {
  const d = j.defesa;
  if (!d || d.fora) return;
  // (partida) batido, mas a bola passa pelo corpo desenhado dele — em qualquer tick do lance (ele vinha embalado para o
  // lado dela, ou andou para a frente depois da leitura): ela bate nele e escapa perto (nada atravessa o goleiro)
  // (a saída no cruzamento que falha — o sorteio ou a mão que não chega — fica com o corpo DESENHADO do pulo, no ponto em
  // que a bola chega nele: sim.js colisaoCorpoGoleiro; C3, revisão de 29/10)
  const bloqueia = !!d.real && !d.sucesso && m.tick >= d.lido && m.tick <= d.tick + 2 && !(m.parada && !m.parada.rolou)
    && (m.tick === d.tick - 1 ? corpoNoCaminho(m, j) : corpoNaBola(j, m.tick, m.bola.p, bolaDepois(m.bola, 1)));
  if (!bloqueia && m.tick !== d.tick - 1) return;
  // bola morta (partida: impedimento ou falta apitados com o chute no ar, a parada ainda sem cobrar — Regra 9.2): não há
  // defesa, ninguém fica com a bola; o goleiro só segue o mergulho desenhado (teste-partida C: na semente 1 o chute do
  // impedido ia para as mãos dele 30 passos antes da montagem do tiro livre)
  if (m.parada && !m.parada.rolou) { d.fora = true; return; }
  // (bate no corpo e escapa perto, ou desvia para fora — por cima ou pela linha de fundo: GOLEIRO.realista.bloqueio.fora)
  if (bloqueia) { d.sucesso = true; d.tipo = 'espalmada'; d.rebote = uniforme(m.rng) >= GOLEIRO.realista.bloqueio.fora; d.bloqueio = true; }
  if (!d.sucesso) { m.eventos.push(d.saidaAlta ? { tipo: 'saidaFalhou', id: j.id } : { tipo: 'goleiroBatido', id: j.id }); return; }
  const b = m.bola;
  // a bola não está onde a defesa foi lida (desviou num corpo, na trave ou num domínio depois da leitura): não há
  // defesa — o goleiro foi no lugar lido (o desenho segue o quadro) e a bola segue a física; sem isso a bola ia
  // parar nas mãos de onde estivesse (até 23 m num quadro, na partida)
  if (!bloqueia && d.bx != null && MD.hypot(b.p.x - d.bx, b.p.z - d.bz) + Math.abs(b.p.y - d.by) > GOLEIRO.desvioMax) {
    d.fora = true;
    m.eventos.push(d.saidaAlta ? { tipo: 'saidaFalhou', id: j.id, desvio: true } : { tipo: 'goleiroBatido', id: j.id, desvio: true });
    return;
  }
  // saída no cruzamento (partida): a mão dele no alto tem de estar na bola (o desenho do pulo) — senão ela passa (e bate no
  // corpo desenhado do pulo se for por ele: sim.js colisaoCorpoGoleiro)
  if (d.saidaAlta && !(mergulhoAtivo(j, m.tick + 1) && maoNaBola(j, m.tick + 1, b.p, GOLEIRO.realista.cruz.mao))) {
    d.fora = true;
    m.eventos.push({ tipo: 'saidaFalhou', id: j.id, longe: true });
    return;
  }
  // relida (desvio) sem tempo de começar a defesa desenhada nova: o goleiro ainda está na anterior — só defende
  // se a mão desenhada dela estiver na bola
  if (!bloqueia && mergulhoAtivo(j, m.tick + 1) && j.mergulho.idDefesa !== idDefesa(d) && !maoNaBola(j, m.tick + 1, b.p)) {
    d.fora = true;
    m.eventos.push({ tipo: 'goleiroBatido', id: j.id, desvio: true });
    return;
  }
  const sentido = Math.sign(linhaDoGol(m, j));
  if (d.tipo === 'encaixe') {
    b.v.x = 0; b.v.y = 0; b.v.z = 0; b.w.x = 0; b.w.y = 0; b.w.z = 0;
    m.naMao = j.id;
    m.posse = j.id;
    j.segura = { desde: m.tick };
    m.voo = null;
    m.eventos.push(d.saidaAlta ? { tipo: 'defesa', id: j.id, modo: 'encaixe', saidaAlta: true } : { tipo: 'defesa', id: j.id, modo: 'encaixe' });
  } else {
    // espalmada: a mão na bola desvia para FORA do perigo — por cima do travessão (alta), pela linha de fundo
    // por fora da trave (escanteio) ou bem aberta para o lado; nunca de volta para o meio da área. Partida: o soco da
    // saída no cruzamento (para longe do gol) e o rebote da bola que escapa em pé (cai perto, de lado)
    if (d.saidaAlta) socar(m, j, d, sentido);
    else if (d.rebote) rebater(m, j, d, sentido);
    else espalmar(m, j, d, sentido);
    m.voo = null;
    m.ultimoToque = { id: j.id, time: j.time, tick: m.tick };
    m.eventos.push(d.saidaAlta ? { tipo: 'defesa', id: j.id, modo: 'soco', saidaAlta: true }
      : d.rebote ? { tipo: 'defesa', id: j.id, modo: 'espalmada', rebote: true } : { tipo: 'defesa', id: j.id, modo: 'espalmada' });
  }
  // (partida) quem ia cabecear essa bola no alto perde o plano: ela não passa mais onde ele esperava
  if (d.saidaAlta) for (const o of m.jogadores) if (o.cond && o.cond.toque && o.cond.toque.tipo === 'aereo') o.cond.toque = null;
  if (bloqueia) d.fora = true;
  if (m.stats) m.stats.defesas = (m.stats.defesas ?? 0) + 1;
  registrarToque(m, j, 'defesa');
}

/** Distância do ponto p ao segmento a–b (3D). */
function distSeg(p, ax, ay, az, bx, by, bz) {
  const vx = bx - ax, vy = by - ay, vz = bz - az, wx = p.x - ax, wy = p.y - ay, wz = p.z - az;
  const L2 = vx * vx + vy * vy + vz * vz;
  const t = L2 > 0 ? clamp((wx * vx + wy * vy + wz * vz) / L2, 0, 1) : 0;
  const dx = wx - vx * t, dy = wy - vy * t, dz = wz - vz * t;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
const _qb = {}, _eb = { ux: 0, uy: 0, uz: 0, rx: 0, ry: 0, rz: 0 }, _pb = { x: 0, y: 0, z: 0 };

/**
 * O corpo do goleiro (o desenhado: tronco do quadril à cabeça e as pernas até os tornozelos; de pé, o corpo em pé) toca a
 * bola em p no tick — ou, com p1, no caminho dela de p a p1 (o passo)? (GOLEIRO.realista.bloqueio: os raios.)
 * (27/10: o caminho do passo em pedaços de até `bloqueio.amostra` m. Só o ponto do começo do passo deixava o chute forte —
 * ~0,45 m por passo — atravessar o tronco entre dois passos: no teste-goleiro-realista A5, semente 1003, a bola passou a
 * 0,24 m do centro dele a 1,03 m de altura, a 0,006 e 0,028 m fora do corpo nos dois passos e 4 cm dentro entre eles)
 */
function corpoNaBola(j, tick, p, p1 = null) {
  const R = GOLEIRO.realista.bloqueio, rb = BOLA.raio;
  const n = p1 ? Math.max(1, Math.ceil(MD.hypot(p1.x - p.x, p1.y - p.y, p1.z - p.z) / R.amostra)) : 0;
  const ativo = mergulhoAtivo(j, tick);
  let q = null, e = null, tx = 0, ty = 0, tz = 0;
  if (ativo) {
    q = quadroMergulho(j.mergulho, tick, _qb);
    e = eixos(q, q.phi, q.th, _eb);
    tx = q.x + e.ux * R.tronco[1]; ty = q.h + e.uy * R.tronco[1]; tz = q.z + e.uz * R.tronco[1];
  }
  for (let i = 0; i <= n; i++) {
    const u = n ? i / n : 0;
    const s = i === 0 ? p : _pb;
    if (i > 0) { _pb.x = p.x + (p1.x - p.x) * u; _pb.y = p.y + (p1.y - p.y) * u; _pb.z = p.z + (p1.z - p.z) * u; }
    if (ativo) {
      if (MD.hypot(s.x - q.x, s.y - q.h, s.z - q.z) < R.quadril + rb) return true; // a pelve (31/10: config.js bloqueio.quadril)
      if (distSeg(s, q.x, q.h, q.z, tx, ty, tz) < R.tronco[0] + rb) return true;
      if (distSeg(s, q.x, q.h, q.z, q.a0.x, q.a0.y, q.a0.z) < R.perna + rb || distSeg(s, q.x, q.h, q.z, q.a1.x, q.a1.y, q.a1.z) < R.perna + rb) return true;
    } else if (MD.hypot(s.x - j.x, s.z - j.z) < R.tronco[0] + rb && s.y < R.alto) return true;
  }
  return false;
}

const _bc = criarBola(0, 0), _pc0 = { x: 0, y: 0, z: 0 };
/** A bola, agora ou nos próximos ticks do contato, passa pelo corpo desenhado do goleiro? (o caminho de cada passo) */
function corpoNoCaminho(m, j) {
  const n = GOLEIRO.realista.bloqueio.ticks, b = m.bola;
  Object.assign(_bc.p, b.p); Object.assign(_bc.v, b.v); Object.assign(_bc.w, b.w); _bc.rolando = b.rolando;
  for (let i = 0; i <= n; i++) {
    _pc0.x = _bc.p.x; _pc0.y = _bc.p.y; _pc0.z = _bc.p.z;
    passoBola(_bc, null);
    if (corpoNaBola(j, m.tick + i, _pc0, _bc.p)) return true;
  }
  return false;
}

const _be = criarBola(0, 0), _ve = { x: 0, y: 0, z: 0 }, _w0 = { x: 0, y: 0, z: 0 };

/**
 * Para onde vai a bola espalmada (pesquisa: PESQUISA-RECEPCAO-GOLEIRO.md — treinadores de goleiro: "espalmar
 * para fora, pela trave ou por cima do travessão, nunca de volta na área"; StatsBomb: 39% dos mergulhos
 * espalmam para fora). Tenta a direção de cada caso e confere pela física (a mesma bola, sem ninguém) que ela
 * não entra no gol nem morre na zona perigosa (à frente do gol, a menos de ESPALMADA.zonaX da linha e |z| <
 * ESPALMADA.zonaZ); senão abre mais o ângulo.
 */
function espalmar(m, j, d, sentido) {
  const b = m.bola, E = GOLEIRO.espalmada;
  const gx = linhaDoGol(m, j);
  const v = MD.hypot(b.v.x, b.v.y, b.v.z);
  // sai pela trave mais perto da bola; com ela no meio, para o lado do mergulho
  const lado = Math.abs(b.p.z) > 0.6 ? Math.sign(b.p.z) : (d.lado || 1);
  const dLinha = Math.abs(gx - b.p.x);
  const r1 = uniforme(m.rng), r2 = uniforme(m.rng);
  const N = E.tentativas;
  // (partida) a 1ª direção que não entra no gol, se nenhuma for segura: antes a última tentativa valia mesmo entrando —
  // 1,6% das espalmadas do canhão iam para o próprio gol
  let semGol = false;
  for (let tent = 0; tent < N; tent++) {
    const abre = tent * 0.9;
    const sp = Math.min(E.vMax, Math.max(E.vMin, v * E.fracaoV)) * (1 + 0.08 * tent);
    if (b.p.y > E.alturaTravessao) {
      // por cima do travessão: sobe e vai para trás da linha
      _ve.x = sentido * sp * 0.5; _ve.y = sp * (0.8 + 0.1 * tent); _ve.z = lado * sp * (0.15 + 0.1 * tent);
    } else {
      // pela linha de fundo por fora da trave (perto da linha) ou bem aberta para o lado (longe dela); a cada
      // tentativa mais aberta e mais alta (passa por cima de quem está na área)
      const longe = dLinha > E.perto;
      const zAlvo = lado * (longe ? E.zAberta + 3 * r1 + 2 * abre : CAMPO.gol.largura / 2 + 1.0 + 1.8 * r1 + abre);
      // (disputa de pênaltis, disputa.js — só nela: o contato fica a ~0,7 m da linha, no meio do gol, e a espalmada "por
      // fora da trave" mirando atrás da linha entrava em 3 de 4; lá ela sai para o lado e para a frente, longe da linha)
      const xAlvo = longe ? gx - sentido * dLinha * 0.5 : m.disputa ? gx - sentido * (dLinha + 1.5 + 0.5 * tent) : gx + sentido * (0.6 + 0.4 * tent);
      let ux = xAlvo - b.p.x, uz = zAlvo - b.p.z;
      const l = MD.hypot(ux, uz) || 1;
      ux /= l; uz /= l;
      _ve.x = ux * sp; _ve.z = uz * sp; _ve.y = 1 + 1.5 * r2 + 0.25 * tent;
    }
    if (!m.partida) { if (espalmadaSegura(b, gx, sentido) || tent === N - 1) break; continue; }
    const est = estadoEspalmada(b, gx, sentido);
    if (est === 0) { semGol = false; break; }
    if (est === 1 && !semGol) { semGol = true; _vg.x = _ve.x; _vg.y = _ve.y; _vg.z = _ve.z; }
  }
  if (m.partida && semGol) { _ve.x = _vg.x; _ve.y = _vg.y; _ve.z = _vg.z; }
  else if (m.partida && estadoEspalmada(b, gx, sentido) === 2) {
    // nenhuma das direções deixa de entrar no gol: bem aberta para o lado dela, um pouco para a frente e para cima
    const sp = Math.min(E.vMax, Math.max(E.vMin, v * E.fracaoV));
    _ve.x = -sentido * sp * 0.25; _ve.z = lado * sp; _ve.y = 2.5;
  }
  chutar(b, _ve, _w0);
  b.rolando = false;
}
const _vg = { x: 0, y: 0, z: 0 };

/**
 * Rebote (partida; GOLEIRO.realista.rebote): a bola que bate nas mãos/corpo e não fica — escapa e cai perto, de lado:
 * para a frente do gol, aberta ang rad para o lado em que ela estava (nunca de volta para o meio nem para o gol), a uma
 * fração da velocidade e subindo um pouco.
 */
function rebater(m, j, d, sentido) {
  const b = m.bola, R = GOLEIRO.realista.rebote;
  const v = MD.hypot(b.v.x, b.v.y, b.v.z);
  const sp = clamp(v * R.fv, R.v[0], R.v[1]);
  const dz = b.p.z - j.z;
  const lado = Math.abs(dz) > 0.12 ? Math.sign(dz) : (Math.sign(b.p.z) || d.lado || 1);
  const ang = lerp(R.ang[0], R.ang[1], uniforme(m.rng));
  _ve.x = -sentido * MD.cos(ang) * sp; _ve.z = lado * MD.sin(ang) * sp; _ve.y = lerp(R.vy[0], R.vy[1], uniforme(m.rng));
  chutar(b, _ve, _w0);
  b.rolando = false;
}

/**
 * Soco da saída no cruzamento (partida; GOLEIRO.realista.soco): para longe do gol e para o lado em que a bola está (fora
 * da área), subindo.
 */
function socar(m, j, d, sentido) {
  const b = m.bola, S = GOLEIRO.realista.soco;
  const sp = lerp(S.v[0], S.v[1], uniforme(m.rng)), el = lerp(S.el[0], S.el[1], uniforme(m.rng));
  const ang = lerp(S.lado[0], S.lado[1], uniforme(m.rng));
  const lado = Math.sign(b.p.z) || d.lado || 1;
  const h = MD.cos(el) * sp;
  _ve.x = -sentido * MD.cos(ang) * h; _ve.z = lado * MD.sin(ang) * h; _ve.y = MD.sin(el) * sp;
  chutar(b, _ve, _w0);
  b.rolando = false;
}

/**
 * A bola saindo com _ve fica fora do perigo? Não entra no gol e, depois de sair das mãos (E.tSai s), não fica
 * jogável na zona perigosa — à frente do gol, a menos de zonaX da linha e |z| < zonaZ, abaixo de jogavelAlt e
 * mais lenta que jogavelV (onde um atacante a pega no rebote) — nos E.tConfere s seguintes.
 */
function espalmadaSegura(b, gx, sentido) {
  return estadoEspalmada(b, gx, sentido) === 0;
}

/** A bola saindo com _ve: 0 = fora do perigo, 1 = jogável na zona perigosa, 2 = entra no gol (espalmadaSegura). */
function estadoEspalmada(b, gx, sentido) {
  const E = GOLEIRO.espalmada, c = _be;
  Object.assign(c.p, b.p); c.v.x = _ve.x; c.v.y = _ve.y; c.v.z = _ve.z; c.w.x = 0; c.w.y = 0; c.w.z = 0; c.rolando = false;
  const n = Math.round(E.tConfere / DT), n0 = Math.round(E.tSai / DT);
  // (31/10: a bola que fica jogável na zona e DEPOIS entra sem ninguém tocar nela — devagar, ou voltando da trave — é gol:
  // antes a conta parava no 1º passo jogável e dizia 1; no teste-goleiro-realista B4, semente 1007, a espalmada para a
  // trave voltou da trave e entrou 0,5 s depois. A bola nunca jogável segue igual: o 0 não muda)
  let jogavel = false;
  for (let i = 1; i <= n; i++) {
    passoBola(c, null);
    // passou da linha de fundo (gol contra ou escanteio) ou da lateral: decidido
    if ((c.p.x - gx) * sentido > 0) return Math.abs(c.p.z) < CAMPO.gol.largura / 2 + 0.15 && c.p.y < CAMPO.gol.altura + 0.15 ? 2 : jogavel ? 1 : 0;
    if (Math.abs(c.p.z) > CAMPO.meioZ) return jogavel ? 1 : 0;
    if (i < n0 || jogavel) continue;
    if (c.p.y < E.jogavelAlt && Math.abs(gx - c.p.x) < E.zonaX && Math.abs(c.p.z) < E.zonaZ && MD.hypot(c.v.x, c.v.z) < E.jogavelV) jogavel = true;
  }
  return jogavel ? 1 : 0;
}

/** Goleiro deve sair (1×1 da IA ou botão GOLEIRO do humano)? */
function deveSair(m, j, humano) {
  if (humano) return (j.botoesTime & BOTAO.GOLEIRO) !== 0 ? 'botao' : false;
  if (m.partida) return umXumPartida(m, j);
  const b = m.bola;
  const gx = linhaDoGol(m, j);
  const dBolaGol = MD.hypot(b.p.x - gx, b.p.z);
  if (dBolaGol > 17) return false;
  const dono = m.posse != null ? m.jogadores.find(o => o.id === m.posse) : null;
  if (!dono || dono.time === j.time) return false;
  // só sai no 1×1 de verdade: o atacante vem conduzindo para o gol (parado, ele fecha o ângulo)
  const vGol = (dono.vx * (gx - dono.x) + dono.vz * (0 - dono.z)) / (MD.hypot(gx - dono.x, dono.z) || 1);
  if (vGol < 2.5) return false;
  // ninguém do meu time mais perto da bola do que eu
  const dg = MD.hypot(j.x - b.p.x, j.z - b.p.z);
  for (const o of m.jogadores) {
    if (o.time !== j.time || o.id === j.id) continue;
    if (MD.hypot(o.x - b.p.x, o.z - b.p.z) < dg * 0.8) return false;
  }
  return '1x1';
}

/**
 * 1×1 na partida (GOLEIRO.realista.umXum; antes a regra "ninguém do meu time mais perto da bola que 0,8× eu" quase nunca
 * deixava sair: 0 saídas em 16 partidas): o dono da bola adversário a até `dist` m do gol, vindo para ele (ou já perto),
 * sem companheiro de linha entre ele e o gol (a até `cobre` m da linha dono → gol) nem colado nele.
 */
function umXumPartida(m, j) {
  const U = GOLEIRO.realista.umXum, b = m.bola;
  if (m.parada && !m.parada.rolou) return false;
  const gx = linhaDoGol(m, j);
  const dBolaGol = MD.hypot(b.p.x - gx, b.p.z);
  if (dBolaGol > U.dist || Math.abs(b.p.z) > CAMPO.area.largura / 2) return false;
  const dono = donoAdversario(m, j);
  if (!dono) return false;
  const lx = gx - dono.x, lz = -dono.z, L = MD.hypot(lx, lz) || 1;
  const vGol = (dono.vx * lx + dono.vz * lz) / L;
  if (vGol < 0.5 && dBolaGol > 11) return false;
  return semCobertura(m, j, dono, gx) ? '1x1' : false;
}

/** Nenhum companheiro de linha de j entre `dono` e o gol (a até `umXum.cobre` m da linha dono → gol) nem a `colado` m dele. */
function semCobertura(m, j, dono, gx) {
  const U = GOLEIRO.realista.umXum;
  const lx = gx - dono.x, lz = -dono.z, L = MD.hypot(lx, lz) || 1;
  for (const o of m.jogadores) {
    // (no carrinho — carrinho.js —, deitado, ninguém cobre a linha: item 78)
    if (o.time !== j.time || o.id === j.id || o.posicao === 'GOL' || o.papel === 'parado' || o.papel === 'marcador' || o.carrinho) continue;
    const ox = o.x - dono.x, oz = o.z - dono.z;
    if (MD.hypot(ox, oz) < U.colado) return false;
    const t = (ox * lx + oz * lz) / (L * L); // 0 = no dono, 1 = no gol
    if (t > 0 && t < 1 && Math.abs(ox * lz - oz * lx) / L < U.cobre) return false;
  }
  return true;
}

/**
 * A finalização no ar saiu de um 1×1 (partida)? Quem chutou estava a até `umXum.dist` m do gol, por dentro da largura da
 * área, sem companheiro de linha de j cobrindo a linha dele ao gol nem colado nele — a geometria de umXumPartida, sem olhar
 * a velocidade (o chute já saiu).
 */
function chuteDeUmXum(m, j) {
  const v = m.voo, U = GOLEIRO.realista.umXum;
  if (!v || v.time === j.time || v.de == null || (m.parada && !m.parada.rolou)) return false;
  let a = null;
  for (const o of m.jogadores) if (o.id === v.de) { a = o; break; }
  if (!a) return false;
  const gx = linhaDoGol(m, j);
  if (MD.hypot(a.x - gx, a.z) > U.dist || Math.abs(a.z) > CAMPO.area.largura / 2) return false;
  return semCobertura(m, j, a, gx);
}

/** O dono da bola, se for adversário de j (ou null). */
function donoAdversario(m, j) {
  if (m.posse == null) return null;
  for (const o of m.jogadores) if (o.id === m.posse) return o.time !== j.time ? o : null;
  return null;
}

/** O dono adversário da bola está armando o CHUTE (a carga do botão ou o pedido esperando o toque)? */
export function chuteArmado(m, j) {
  const d = donoAdversario(m, j);
  return !!d && ((!!d.carga && d.carga.tipo === 'chute') || (!!d.pedido && d.pedido.tipo === 'chute'));
}

/** Tempo (s) para j chegar correndo a (x, z) a até vmax: a velocidade que já leva na direção e a aceleração (sim.js tempoCorrida). */
function tempoAte(j, x, z, vmax) {
  const dx = x - j.x, dz = z - j.z, dist = MD.hypot(dx, dz);
  const d = Math.max(0, dist - 0.3);
  if (d <= 0) return 0;
  const s0 = Math.max(0, Math.min(vmax, (j.vx * dx + j.vz * dz) / dist));
  const tAcel = (vmax - s0) / 7, dAcel = (s0 + vmax) / 2 * tAcel;
  return d <= dAcel ? d / Math.max((s0 + vmax) / 2, 1) : tAcel + (d - dAcel) / vmax;
}

/**
 * Movimento do goleiro neste tick: {dx, dz, vel, rumoAlvo}. botoesTime = botões do humano do
 * time (para o botão GOLEIRO), quando há humano.
 */
export function movimentoGoleiro(m, j, humano) {
  const b = m.bola;
  const gx = linhaDoGol(m, j);
  const sentido = Math.sign(gx);
  let olhar = MD.atan2(b.p.z - j.z, b.p.x - j.x);
  if (m.partida) { j.baseGk = null; j.setGk = false; } // (velPosicao / saida1x1Partida marcam a base larga e o set)
  if (comBolaNaMao(m, j)) return { dx: -sentido, dz: 0, vel: 0, rumoAlvo: MD.atan2(0, -sentido) };
  const d = j.defesa;
  // chute vindo: de frente para o chute (de onde a bola veio, até ~35° do campo), sem ir virando atrás da
  // bola que passa do lado dele — o mergulho sai de frente para o campo (iniciarMergulho)
  if (d && !d.fora && d.sucesso !== undefined && m.tick < d.tick + 6 && b.v.x * sentido > 5) {
    const campo = sentido > 0 ? Math.PI : 0;
    olhar = campo + clamp(difAng(campo, MD.atan2(-b.v.z, -b.v.x)), -0.6, 0.6);
  }
  if (d && d.sucesso !== undefined && !d.fora && m.tick >= d.inicio && m.tick < d.tick + 6) {
    // defesa desenhada (mergulho, salto ou em pé): começa uma vez por leitura, no máximo antecipaMergulho s
    // antes do contato (antecipaSalto na bola por cima dele), e daí o corpo anda pela conta do mergulho
    // (sim.js passoMergulho); batido, ele tenta e a mão fica curta. Antes disso, anda de lado para a linha da
    // bola (batido, para a ~1,2 m dela) — ou, na bola por cima, volta correndo para onde ela desce
    if (!j.mergulho || j.mergulho.idDefesa !== idDefesa(d)) {
      const falta = (d.tick - 1 - m.tick) * DT;
      if (d.recuo) {
        // (partida: a saída no cruzamento corre até o ponto do pulo e chega `antecipa` s antes do contato)
        const ant = d.saidaAlta ? d.antecipa : GOLEIRO.antecipaSalto;
        if (falta > ant) {
          const dx = d.x - j.x, dz = d.z - j.z, dd = MD.hypot(dx, dz) || 1;
          if (d.saidaAlta) {
            // corre de frente para onde vai (de lado ou de costas ele é mais lento) e, perto, de frente para a bola; chega
            // GOLEIRO.realista.cruz.chegaAntes s antes do pulo
            const C = GOLEIRO.realista.cruz;
            const v = Math.min(d.vMax * (d.sucesso ? 1 : 0.85), dd / Math.max(falta - ant - C.chegaAntes, 0.05));
            return { dx: dx / dd, dz: dz / dd, vel: v, rumoAlvo: dd > C.vira ? MD.atan2(dz, dx) : olhar };
          }
          const v = Math.min(GOLEIRO.vRecuo * (d.sucesso ? 1 : 0.8), dd / Math.max((d.tick - m.tick) * DT, 0.05));
          return { dx: dx / dd, dz: dz / dd, vel: v, rumoAlvo: olhar };
        }
      } else if (falta > GOLEIRO.antecipaMergulho) {
        const alvoZ = d.sucesso ? d.z : (Math.abs(d.z - j.z) > 1.2 ? d.z - d.lado * 1.2 : j.z);
        const dz = alvoZ - j.z;
        const v = Math.min(GOLEIRO.vLado, Math.abs(dz) / Math.max(falta, 0.05));
        return { dx: 0, dz: Math.sign(dz) || 1, vel: Math.abs(dz) > 0.05 ? v : 0, rumoAlvo: olhar };
      }
      const g = iniciarMergulho(m, j, d);
      if (g) g.idDefesa = idDefesa(d);
    }
    return { dx: -sentido, dz: 0, vel: 0, rumoAlvo: j.rumo };
  }
  if (j.mergulho && m.tick > j.mergulho.fim) j.mergulho = null;
  if (mergulhoAtivo(j, m.tick + 1)) return { dx: -sentido, dz: 0, vel: 0, rumoAlvo: j.rumo };
  // partida: a bola solta na área que ele pega antes de todo adversário — vai nela (o "Keeper Sweeper")
  const vr = m.partida ? varrer(m, j, gx) : null;
  if (vr) {
    const dx = vr.x - j.x, dz = vr.z - j.z, dd = MD.hypot(dx, dz);
    if (!j.saindo) { j.saindo = true; m.eventos.push({ tipo: 'saidaGoleiro', id: j.id, modo: 'bolaSolta' }); }
    // (corre a no máximo GOLEIRO.realista.varre.vMax m/s: a ida à bola solta é uma corrida curta, e a arrancada inteira de um
    // goleiro rápido passava de 0,13 m por passo — o "salto de posição" do teste-goleiro-realista C2; a decisão de ir
    // continua pela arrancada inteira)
    return { dx: dd > 1e-6 ? dx / dd : 0, dz: dd > 1e-6 ? dz / dd : 0, vel: Math.min(j.par.vArrancada, GOLEIRO.realista.varre.vMax, dd * 4), rumoAlvo: olhar };
  }
  const sair = deveSair(m, j, humano);
  const s1 = sair === '1x1' && m.partida ? saida1x1Partida(m, j, olhar) : null;
  if (s1) return s1;
  if (sair === '1x1' && !m.partida) {
    // contra quem domina a bola: fecha o ângulo na bissetriz, sem passar de ~4 m da linha
    const dBola = MD.hypot(b.p.x - gx, b.p.z);
    const p = pontoBissetriz(b.p.x, b.p.z, gx, Math.min(GOLEIRO.saida1x1Max, Math.max(1.2, dBola - 3)));
    const dx = p.x - j.x, dz = p.z - j.z;
    const dd = MD.hypot(dx, dz);
    if (!j.saindo) { j.saindo = true; m.eventos.push({ tipo: 'saidaGoleiro', id: j.id, modo: '1x1' }); }
    return { dx: dd > 1e-6 ? dx / dd : 0, dz: dd > 1e-6 ? dz / dd : 0, vel: Math.min(j.par.vArrancada * 0.8, dd * 4), rumoAlvo: olhar };
  }
  if (sair && sair !== '1x1') {
    // botão GOLEIRO: sai na bola (até saidaMax da linha; o campo fica do lado -sentido)
    const x1 = gx - sentido * 0.5, x2 = gx - sentido * GOLEIRO.saidaMax;
    const tx = clamp(b.p.x, Math.min(x1, x2), Math.max(x1, x2));
    const dx = tx - j.x, dzz = b.p.z - j.z;
    const dd = MD.hypot(dx, dzz) || 1;
    if (!j.saindo) { j.saindo = true; m.eventos.push({ tipo: 'saidaGoleiro', id: j.id }); }
    return { dx: dx / dd, dz: dzz / dd, vel: j.par.vArrancada * 0.95, rumoAlvo: olhar };
  }
  j.saindo = false;
  // posição: bissetriz, mais adiantado com a bola longe (cruzamento do adversário no ar: a do ponto onde ela desce para a
  // cabeça — GOLEIRO.leCruzamento)
  const pc = pontoDoCruzamento(m, j, gx);
  let bx = pc ? pc.x : b.p.x, bz = pc ? pc.z : b.p.z;
  // (partida) o dono adversário conduzindo perto do gol: a posição da bola daqui a `antecipa` s (ele chega antes do chute e
  // fica set, em vez de correr atrás da bola até a hora do chute)
  const donoA = m.partida && !pc ? donoAdversario(m, j) : null;
  if (donoA && MD.hypot(b.p.x - gx, b.p.z) < GOLEIRO.realista.mov.ameaca) {
    const A = GOLEIRO.realista.mov.antecipa;
    bx += donoA.vx * A; bz += donoA.vz * A;
  }
  const dBola = MD.hypot(bx - gx, bz);
  const P = GOLEIRO.profundidade;
  const pr = m.parada;
  // o pênalti montado (a disputa de pênaltis e, desde a P2 do item 70, a partida): na linha do gol até o chute (Regra 14, que
  // vale na Regra 10) — antes, na partida, ele ia para a bissetriz e a parede do pênalti o segurava a até 0,6 m
  const naLinha = pr && !pr.rolou && pr.tipo === 'penalti' && pr.time !== j.time;
  let dLinha = naLinha ? DISPUTA.goleiroLinha : dBola <= 20 ? lerp(P[0], P[1], clamp((dBola - 6) / 14, 0, 1))
    : lerp(P[1], GOLEIRO.profundidadeLonge, clamp((dBola - 20) / 20, 0, 1));
  // (partida) a bola aberta perto da linha de fundo (escanteio, cruzamento da ponta): perto da linha do gol — a
  // profundidade pela distância dela à linha (ao longo do campo), não pela distância ao gol (no escanteio ele ficava a
  // ~3 m da linha, a da bola a 34 m do gol, e a cabeçada da pequena área chegava nele em 0,3 s)
  if (m.partida && !naLinha) dLinha = Math.min(dLinha, lerp(GOLEIRO.realista.mov.linhaPerto, dLinha, clamp(Math.abs(bx - gx) / GOLEIRO.realista.mov.linhaU, 0, 1)));
  const p = pontoBissetriz(bx, bz, gx, dLinha);
  // tiro livre com barreira (Etapa 4): ela tapa o lado do 1º pau; o goleiro fica para o lado do 2º
  let pz = pr && !pr.rolou && pr.barreira && pr.barreira.n > 0 && pr.time !== j.time ? p.z + pr.barreira.ladoLongo * BARREIRA.goleiro : p.z;
  // o pênalti (item 70, P2): o goleiro da IA que saiu cedo (corrida.js vigiarGoleiro: cr.gk) dá o passo para o lado escolhido
  // na linha antes do chute — é o que o cobrador que depende do goleiro lê
  const cg = naLinha && pr.corrida ? pr.corrida.gk : null;
  if (cg && cg.ia && cg.desde >= 0) pz = cg.lado * ESTILO_PENALTI.goleiro.passo;
  const dx = p.x - j.x, dz = pz - j.z;
  const dd = MD.hypot(dx, dz);
  let vel = Math.min(4.5, dd * 3);
  if (m.partida) {
    vel = velPosicao(m, j, dd, vel, !!pc && pc.i * DT < GOLEIRO.realista.mov.setCruz);
    // parado na base, ele não vira o corpo atrás de cada passe (girar o tronco põe os pés para andar): até `giraSet` rad
    // da bola ele só acompanha com os olhos
    if (vel === 0 && Math.abs(difAng(olhar, j.rumo)) < GOLEIRO.realista.mov.giraSet) olhar = j.rumo;
  }
  return { dx: dd > 1e-6 ? dx / dd : 0, dz: dd > 1e-6 ? dz / dd : 0, vel, rumoAlvo: olhar };
}

/**
 * Velocidade de posicionamento na partida (GOLEIRO.realista.mov; pesquisa: StatsBomb "Set" no chute em 88,9% dos chutes
 * no alvo, defesa 75,7% × 39,3% andando; treinadores: passos curtos com a bola longe do pé, "set" quando o chutador
 * planta o pé): parado dentro da zona do ponto (com histerese — sem o vai e volta de centímetros), com o chute armado do
 * adversário freia e fica set (só corrige longe do ponto, devagar), perto do ponto anda em passos curtos. Marca a base
 * larga dos pés (j.baseGk, jogador.js pontoPouso) quando anda devagar.
 */
function velPosicao(m, j, dd, vel, cabeceioVindo = false) {
  const MV = GOLEIRO.realista.mov;
  // o adversário com a bola a até `ameaca` m do meu gol: ajusta em passos mais curtos e segura a posição mais tempo
  const d = donoAdversario(m, j);
  const ameaca = !!d && MD.hypot(m.bola.p.x - linhaDoGol(m, j), m.bola.p.z) < MV.ameaca;
  if (j.gkParado) { if (dd > (ameaca ? MV.zonaSaiAmeaca : MV.zonaSai)) j.gkParado = false; } else if (dd < MV.zona) j.gkParado = true;
  if (j.gkParado) vel = 0;
  // (o chute armado do dono da bola, ou o cruzamento chegando à cabeça de alguém: fica set para a finalização)
  else if (cabeceioVindo || chuteArmado(m, j)) vel = dd > MV.setRaio ? Math.min(MV.vSet, vel) : 0;
  else if (ameaca && dd < MV.zonaSaiAmeaca * 2) vel = Math.min(MV.vAjusteAmeaca, vel);
  else if (dd < MV.perto) vel = Math.min(ameaca ? MV.vAjusteAmeaca : MV.vAjuste, vel);
  j.baseGk = vel < MV.vBase ? MV.base : null;
  // parado na base (na zona do ponto ou set para a finalização): os pés ficam plantados — jogador.js passoPassada só dá o
  // passo de ajuste com o corpo a mais de `alcanceSet` m de um pé (StatsBomb: "Set" em 88,9% dos chutes no alvo)
  j.setGk = vel === 0;
  return vel;
}

/**
 * 1×1 na partida (GOLEIRO.realista.umXum): só corre na bola baixa do toque longo do dono (a mais de `colado` m do pé, a mão
 * valendo, chegando `chega` s antes) e cai nela (abafar, sim.js); senão null: o posicionamento de sempre, set no chute
 * armado (sair na bissetriz até 2,5–5,5 m baixava a defesa do 1×1: PESQUISA-ETAPA4.md §13.1).
 */
function saida1x1Partida(m, j, olhar) {
  const U = GOLEIRO.realista.umXum, b = m.bola;
  const dono = donoAdversario(m, j);
  if (!dono || b.p.y >= GOLEIRO.realista.abafa.y) return null;
  const vmax = j.par.vArrancada;
  const dD = MD.hypot(b.p.x - dono.x, b.p.z - dono.z);
  if (dD <= U.colado || !maoPermitida(m, j, b.p.x, b.p.z)) return null;
  if (tempoAte(j, b.p.x, b.p.z, vmax) + U.chega >= tempoAte(dono, b.p.x, b.p.z, dono.par.vArrancada)) return null;
  const dx = b.p.x - j.x, dz = b.p.z - j.z, dd = MD.hypot(dx, dz) || 1;
  if (!j.saindo) { j.saindo = true; m.eventos.push({ tipo: 'saidaGoleiro', id: j.id, modo: '1x1' }); }
  j.baseGk = null; j.gkParado = false;
  return { dx: dx / dd, dz: dz / dd, vel: vmax, rumoAlvo: olhar };
}

/**
 * Bola solta na área (partida; GOLEIRO.realista.varre): o 1º ponto do caminho dela, baixa, na área com a mão valendo e a
 * até `dist` m da linha, a que ele chega antes de todo adversário (com `folga` s) e sem um companheiro chegar bem antes —
 * {x, z} ou null. Recalculado a cada 4 ticks (j.varre); a bola do próprio time para outro companheiro, não.
 */
function varrer(m, j, gx) {
  const V = GOLEIRO.realista.varre, b = m.bola;
  if (m.posse != null || m.naMao != null || (m.parada && !m.parada.rolou) || m.disputa) { j.varre = null; return null; }
  const v = m.voo;
  if (v && v.time === j.time && v.para != null && v.para !== j.id) { j.varre = null; return null; }
  // a finalização do adversário no ar (chute, colocado, cavadinha, cabeceio a gol) não é bola solta — é da leitura do
  // chute (lerChute), com o tempo de reação; nem a bola com a defesa dele já lida (antes: entre a leitura e o fim da
  // reação ele corria para o caminho previsto do chute e contava "bola solta")
  const d = j.defesa;
  if ((v && v.time !== j.time && vooFinalizacao(v)) || (v && d && !d.fora && d.chave === v.tickChave)) { j.varre = null; return null; }
  if (j.varre && m.tick - j.varre.tick < 4) { if (j.varre.ok) j.varre.vivo = m.tick; return j.varre.ok ? j.varre : null; }
  const s = gx > 0 ? 1 : -1;
  const r = j.varre ?? (j.varre = { tick: 0, ok: false, x: 0, z: 0, vivo: -1 });
  r.tick = m.tick; r.ok = false;
  if (MD.hypot(b.p.x - gx, b.p.z) > 40 || (b.p.x - gx) * s > 0) return null;
  const pb = preverBola(b, V.horizonte);
  const vmax = j.par.vArrancada;
  for (let i = 3; i <= V.horizonte; i += 3) {
    const x = pb.xs[i], z = pb.zs[i], y = pb.ys[i];
    const u = (gx - x) * s;
    if (u < 0.3) break; // saiu pela linha de fundo
    if (y > V.y || u > V.dist || !maoPermitida(m, j, x, z)) continue;
    const tG = 0.2 + tempoAte(j, x, z, vmax);
    if (tG > i * DT) continue;
    // adversário chegando antes (neste ponto ou antes, no caminho da bola) ou companheiro chegando bem antes: fica
    for (const o of m.jogadores) {
      // (no carrinho, deitado, ninguém chega à bola solta: nem o companheiro, nem o adversário — item 78)
      if (o === j || o.posicao === 'GOL' || o.papel === 'parado' || o.papel === 'marcador' || o.carrinho) continue;
      const vo = o.par.vArrancada;
      if (o.time === j.time) { if (tempoAte(o, x, z, vo) + V.folga < tG) return null; continue; }
      if (tempoAte(o, x, z, vo) < tG + V.folga) return null;
      for (let k = 3; k < i; k += 3) if (pb.ys[k] <= 2.2 && tempoAte(o, pb.xs[k], pb.zs[k], vo) <= k * DT + V.folga) return null;
    }
    r.ok = true; r.x = x; r.z = z; r.vivo = m.tick;
    return r;
  }
  return null;
}

const _pc = { x: 0, z: 0, i: 0 };
/**
 * Cruzamento (ou lançamento) do adversário no ar: o ponto em que a bola desce para a altura da cabeça
 * (GOLEIRO.leCruzamento.y) perto do meu gol, pela física do jogo (conducao.js preverBola) — {x, z} reaproveitado, ou null.
 */
function pontoDoCruzamento(m, j, gx) {
  const v = m.voo, b = m.bola, L = GOLEIRO.leCruzamento;
  if (!v || v.time === j.time || (v.tipo !== 'cruzamento' && v.tipo !== 'lancamento') || m.posse != null || m.naMao != null || b.p.y <= 1) return null;
  const { xs, zs, ys } = preverBola(b, L.ticks);
  for (let i = 1; i <= L.ticks; i++) {
    if (ys[i] > L.y || ys[i] >= ys[i - 1]) continue;
    if (Math.abs(xs[i] - gx) > L.dist || Math.abs(zs[i]) > L.dist) return null;
    _pc.x = xs[i]; _pc.z = zs[i]; _pc.i = i;
    return _pc;
  }
  return null;
}

/**
 * Bola nas mãos acompanha o goleiro: no encaixe da defesa desenhada, as mãos do quadro do próximo tick; de pé,
 * BM.frente m à frente na altura BM.altura (anim.js põe as palmas dos dois lados dela). A diferença de quando
 * ele a pegou (bola solta a até 1 m do centro, tiro de meta no chão) some a BM.vJunta m/s — sem salto de bola.
 */
export function bolaNaMao(m, j) {
  const b = m.bola;
  let alvo = bolaNasMaosMergulho(j, m.tick + 1, _alvoMao);
  if (!alvo) {
    alvo = _alvoMao;
    alvo.x = j.x + MD.cos(j.rumo) * BM.frente;
    alvo.z = j.z + MD.sin(j.rumo) * BM.frente;
    alvo.y = BM.altura;
  }
  const s = j.segura ?? (j.segura = { desde: m.tick });
  const o = s.off ?? (s.off = { x: b.p.x - alvo.x, y: b.p.y - alvo.y, z: b.p.z - alvo.z });
  const d = Math.sqrt(o.x * o.x + o.y * o.y + o.z * o.z), passo = BM.vJunta * DT;
  if (d <= passo) { o.x = 0; o.y = 0; o.z = 0; } else { const k = (d - passo) / d; o.x *= k; o.y *= k; o.z *= k; }
  b.p.x = alvo.x + o.x; b.p.y = alvo.y + o.y; b.p.z = alvo.z + o.z;
  b.v.x = 0; b.v.y = 0; b.v.z = 0;
  b.rolando = false;
}
const _alvoMao = { x: 0, y: 0, z: 0 };

/**
 * Na defesa desenhada: uma das mãos do quadro do tick a ≤ GOLEIRO.pegaMergulho m da bola (só assim ele pega a
 * bola solta no meio do mergulho; antes a bola a 1 m do centro ia parar nas mãos num quadro).
 */
export function maoNaBola(j, tick, p, raio = GOLEIRO.pegaMergulho) {
  const q = quadroMergulho(j.mergulho, tick, _qPega);
  const mm = maosMergulho(j.mergulho, q, _mPega, false);
  const a = mm.m0, c = mm.m1;
  const ax = a.x - p.x, ay = a.y - p.y, az = a.z - p.z, cx = c.x - p.x, cy = c.y - p.y, cz = c.z - p.z;
  const d0 = ax * ax + ay * ay + az * az, d1 = cx * cx + cy * cy + cz * cz;
  return Math.min(d0, d1) <= raio * raio;
}
const _qPega = {}, _mPega = {};

/** Goleiro com a bola nas mãos a solta para a reposição (pé ou mão). */
export function soltarDaMao(m, j) {
  const b = m.bola;
  b.p.y = BOLA.raio;
  b.rolando = true;
  m.naMao = null;
  j.segura = null;
}

// =====================================================================================================
// Mergulho, salto e defesa em pé desenhados (pedido do dono, 10/10: "o goleiro não pula, e nem espalma
// direito"). Pesquisa: PESQUISA-RECEPCAO-GOLEIRO.md (Spratford 2009, Ibrahim 2019, Monteiro 2022, Suzuki
// 1987). O corpo do goleiro na defesa é CINEMÁTICO: o centro (j.x, j.z), a altura do quadril, a inclinação
// do tronco, o rumo e os pés saem de uma função do tempo (quadroMergulho) — a simulação anda o corpo por ela
// e a animação (anim.js poseMergulho) desenha pela MESMA conta: o corpo nunca "desliza em pé" e a mão chega à
// bola no tick do contato. Matemática pelo MD: os pés plantados no fim e a bola nas mãos entram no estado
// (hash Node = navegador).
//
// Limites físicos (contraprova de 10/10: com pouco tempo o centro andava até 64 m/s e o tronco virava 90° num
// quadro): o centro de massa vai no máximo GOLEIRO.mergulho.vPico de lado e vFrente para a frente (perfil
// Hermite, conferido amostrando a velocidade), o tronco inclina no máximo `giro` rad/s, curva `dobra` rad/s e o
// quadril sobe no máximo `sobe` m/s; o centro nunca chega a menos de `margemLinha` da linha do gol. O "lado"
// do mergulho é a linha do gol (o corpo de frente para o campo; o tronco gira até lá em `tGiro`), nunca para
// dentro do gol. Defesa que o corpo desenhado não alcança (a mão a mais de `maoOk` da bola, ou a mão teria de
// andar mais rápido que `vMao`) vira goleiro batido: o resultado é o que o jogador vê. Batido com pouco
// tempo, ele mergulha atrasado (o pico `tMinFalha` s depois de começar, com a bola já passando). Rebote: a
// defesa nova parte do quadro em andamento (deitado, ele só alcança o que dá dali).
//
// O mergulho é uma "prancha": no pico, pés (fora do chão), quadril, ombros e mãos ficam quase numa linha que
// aponta para a bola (Spratford: o corpo estendido no voo); o quadril anda de lado o bastante para os pés não
// serem jogados para trás. Depois do contato ele cai de lado, fica no chão e levanta com os pés plantando
// debaixo do quadril.
//
// j.mergulho = {tick0, tc (tick do contato = defesa.tick − 1), tp (tick do pico desenhado: tc, ou mais tarde
//   no batido atrasado), T (s do começo ao pico), tipo: 'mergulho'|'salto'|'baixa'|'peito', sucesso, encaixe,
//   x0, z0 (centro no começo), fx, fz (frente final: o campo), lx, lz (lado do mergulho, na linha do gol),
//   ladoS (l = ladoS·(−fz, fx)), rF (rumo final), dYaw (rumo do começo − rF), tGiro, sC, fC (quanto o centro
//   anda de lado e para a frente até o pico), hC, hLow (quadril no pico e no fim da impulsão), phi0, phiC
//   (inclinação do tronco de lado no começo e no pico: 0 = de pé, π/2 = deitado de lado), th0, thC (para a
//   frente), v0L, v0F (velocidade do corpo no começo), h0, bx, by, bz (a bola no contato), ext (1 = o braço
//   chega à bola), tImp (s de impulsão), tq (s do pico até cair), tChao (s deitado: GOLEIRO.mergulho.tChao, ou até a
//   Panenka passar — defesa.chaoAte), vc, sFim, sLev, fim (tick em que está de pé de novo), pe0 [{x, z, y, ar}], perto (o pé do lado do mergulho), passo, pmL, pmF, pf [{x, z}], passa,
//   durPasso, iniPasso (defesa em pé: o pé que dá um passo curto até a base), rebote (começou no meio de outra
//   defesa), rebaixada (o sorteio dava defesa, mas o corpo não alcançava), lado, alt, ate, idDefesa}

const ARM = 0.55;            // ombro → mão (anim: braço 0,29 + antebraço 0,26)
const TRONCO_OMBRO = 0.46;   // pelve → linha dos ombros no eixo do tronco (0,17 + 0,22 + 0,07)
const MEIO_OMBRO = 0.19;
const H_PE = 0.92;           // quadril de pé
const H_CHAO = 0.17;         // quadril deitado de lado no chão
const PERNA = 0.82;          // quadril → tornozelo com a perna quase esticada (no ar)
const DESCE_PERNA = 0.07;    // a perna no ar pende um pouco abaixo da linha do tronco (deitado: tornozelo a ~0,1 m)
const LMAX = (JOGADOR.coxa + JOGADOR.canela) * 0.998; // o alcance da perna da animação
const MEIO_QUADRIL = JOGADOR.larguraQuadril / 2;
const TORN = JOGADOR.alturaTornozelo;
const PE_NO_AR = 0.15;       // m: o tornozelo de baixo no contato do mergulho (os dois pés fora do chão)
const ATRAS = 0.3;           // m que os pés podem ficar para trás do ponto de saída no voo
const BASE_EM_PE = 0.16;     // m do centro a cada pé na base da defesa em pé
const MG = GOLEIRO.mergulho;
const BM = GOLEIRO.bolaMao;
const MEIO_PI = 1.5707963267948966;
const PI = 3.141592653589793;

const sm = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);

/**
 * Eixos do corpo: cima do tronco (u) inclinado phi para o lado (F.lx, F.lz) e th para a frente (F.fx, F.fz), e a
 * direita do corpo (r = frente × cima, normalizada). F = o quadro (frente/lado do tick) ou um quadro fixo.
 */
function eixos(F, phi, th, e) {
  const c = MD.cos(phi), s = MD.sin(phi), ct = MD.cos(th), st = MD.sin(th);
  e.ux = F.lx * s * ct + F.fx * st; e.uy = c * ct; e.uz = F.lz * s * ct + F.fz * st;
  const rx = -F.fz * e.uy, ry = F.fz * e.ux - F.fx * e.uz, rz = F.fx * e.uy;
  const n = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1;
  e.rx = rx / n; e.ry = ry / n; e.rz = rz / n;
  return e;
}
const _e = { ux: 0, uy: 0, uz: 0, rx: 0, ry: 0, rz: 0 }, _ec = { ux: 0, uy: 0, uz: 0, rx: 0, ry: 0, rz: 0 };

/** Eixos do corpo no quadro q do mergulho g (para a animação: a mesma conta). */
export function eixosMergulho(g, q, e) { return eixos(q, q.phi, q.th, e); }

/** Rumo, frente e lado do corpo no tempo t: do rumo do começo ao final (de frente para o campo) em tGiro. */
function frameDo(g, t, q) {
  if (g.dYaw === 0 || t >= g.tGiro) { q.yaw = g.rF; q.fx = g.fx; q.fz = g.fz; q.lx = g.lx; q.lz = g.lz; return q; }
  const yaw = g.rF + g.dYaw * (1 - sm(t / g.tGiro));
  const c = MD.cos(yaw), s = MD.sin(yaw);
  q.yaw = yaw; q.fx = c; q.fz = s; q.lx = -s * g.ladoS; q.lz = c * g.ladoS;
  return q;
}

/**
 * Faixa do deslocamento final X para o perfil x(t) = X·S(u) + v0·H0(u) (u = t/T; S = 2u² − u³; H0 =
 * (u³ − 2u² + u)·T: sai com v0 e chega com X/T) ter |velocidade| ≤ vMax em todo o caminho. Em `out` {lo, hi}.
 */
function faixaDesloc(v0, T, vMax, out) {
  let lo = -Infinity, hi = Infinity;
  for (let k = 1; k <= 20; k++) {
    const u = k / 20;
    const a = 4 * u - 3 * u * u;
    const c = v0 * T * (3 * u * u - 4 * u + 1);
    const l = (-vMax * T - c) / a, h = (vMax * T - c) / a;
    if (l > lo) lo = l;
    if (h < hi) hi = h;
  }
  if (lo > hi) { const mid = (lo + hi) / 2; lo = mid; hi = mid; }
  out.lo = lo; out.hi = hi;
  return out;
}
const _fS = { lo: 0, hi: 0 }, _fF = { lo: 0, hi: 0 };

/** Inclinação do tronco preferida pela altura da bola: rasteira = quase deitado; alta = ainda bem inclinado. */
function inclinacaoPelaAltura(bY) {
  if (bY <= 0.6) return 1.40;
  if (bY <= 1.4) return 1.40 - (0.32 * (bY - 0.6)) / 0.8;
  return cl(1.08 - 0.3 * (bY - 1.4), 0.85, 1.08);
}

/**
 * Pose do mergulho no pico (a prancha): inclinação phi (entre phiLo e phiHi — o que o tronco gira no tempo),
 * quadril (s de lado, entre sLo e sHi — o que o centro anda no tempo; h até hMax — o que sobe) para o ombro do
 * meio ficar a um braço da bola (bL de lado, bY de altura), com o pé de baixo fora do chão e os pés no máximo
 * ATRAS para trás do pé mais adiantado (peL).
 */
function resolverMergulho(bL, bY, peL, sLo, sHi, phiLo, phiHi, hMax) {
  const phiH = cl(inclinacaoPelaAltura(bY), phiLo, phiHi);
  let melhor = Infinity, rPhi = phiH, rH = H_PE, rS = 0;
  const N = 24;
  for (let k = 0; k <= N; k++) {
    const phi = phiLo + ((phiHi - phiLo) * k) / N;
    const s = MD.sin(phi), c = MD.cos(phi);
    for (let ia = 0; ia < 4; ia++) {
      const a = 0.3 + 0.06 * ia;
      let sC = bL - (TRONCO_OMBRO + a) * s;
      let hC = bY - (TRONCO_OMBRO + a) * c;
      const peBaixo = hC - MEIO_QUADRIL * s - 0.03 * c - PERNA * c - DESCE_PERNA * s;
      if (peBaixo < PE_NO_AR) hC += PE_NO_AR - peBaixo;
      const pes = sC - PERNA * s;
      if (pes < peL - ATRAS) sC += peL - ATRAS - pes;
      sC = cl(sC, sLo, sHi);
      hC = cl(hC, H_CHAO, hMax);
      const oL = sC + TRONCO_OMBRO * s, oY = hC + TRONCO_OMBRO * c;
      const dBr = Math.sqrt((bL - oL) * (bL - oL) + (bY - oY) * (bY - oY));
      const custo = Math.abs(phi - phiH) + 3 * Math.max(0, dBr - 0.48) + 2 * Math.max(0, hC - 1.45) + 0.3 * (0.48 - a);
      if (custo < melhor) { melhor = custo; rPhi = phi; rH = hC; rS = sC; }
    }
  }
  return { phi: rPhi, h: rH, s: rS };
}

/**
 * Defesa em pé (baixa / peito): o quadril vai um pouco para o lado e para a frente, agacha e o tronco curva
 * sobre a bola (th) até o ombro do meio ficar a ~0,38 m dela. Os pés: fica plantado o que está no chão perto do
 * corpo; o outro (no ar, ou longe — vinha de um passo de lado largo) dá um passo curto até a base debaixo do
 * quadril. As pernas alcançam os pés em toda a defesa. Limites do tempo: s em [sLo, sHi], f em [fLo, fHi],
 * phi até phiMax, th até thMax, quadril até hMin.
 */
const _gR = { lx: 0, lz: 0, fx: 0, fz: 0 };
function resolverEmPe(j, pe0, lx, lz, fx, fz, bL, bF, bY, sLo, sHi, fLo, fHi, phiMax, thMax, hMin) {
  _gR.lx = lx; _gR.lz = lz; _gR.fx = fx; _gR.fz = fz;
  const phi = cl(bL * 0.5, 0, Math.min(0.35, phiMax));
  const sC = cl(cl(bL - 0.3, 0, 0.3), sLo, sHi), fC = cl(cl(bF - 0.3, -0.25, 0.25), fLo, fHi);
  const cx = j.x + lx * sC + fx * fC, cz = j.z + lz * sC + fz * fC;
  const rx = -fz, rz = fx;
  const pes = [], passa = [];
  for (let p = 0; p < 2; p++) {
    const lado = p === 0 ? -1 : 1;
    const fica = !pe0[p].ar && MD.hypot(pe0[p].x - cx, pe0[p].z - cz) <= 0.5;
    passa.push(!fica);
    pes.push(fica ? { x: pe0[p].x, z: pe0[p].z } : { x: cx + rx * lado * BASE_EM_PE, z: cz + rz * lado * BASE_EM_PE });
  }
  let melhor = Infinity, rH = H_PE, rTh = 0;
  for (let ih = 0; ih < 6; ih++) {
    const h = H_PE - 0.04 - 0.08 * ih;
    if (h < hMin && ih > 0) break;
    for (let it = 0; it <= 26; it++) {
      const th = 0.05 * it;
      if (th > thMax && it > 0) break;
      const e = eixos(_gR, phi, th, _e);
      // as pernas alcançam os pés (pela articulação do quadril, como a animação)
      let falta = 0;
      for (let p = 0; p < 2; p++) {
        const lado = p === 0 ? -1 : 1;
        const hx = cx + e.rx * lado * MEIO_QUADRIL - e.ux * 0.03, hy = h + e.ry * lado * MEIO_QUADRIL - e.uy * 0.03;
        const hz = cz + e.rz * lado * MEIO_QUADRIL - e.uz * 0.03;
        const dx = pes[p].x - hx, dy = TORN - hy, dz = pes[p].z - hz;
        falta = Math.max(falta, Math.sqrt(dx * dx + dy * dy + dz * dz) - LMAX * 0.98);
      }
      const oL = sC + TRONCO_OMBRO * (e.ux * lx + e.uz * lz), oF = fC + TRONCO_OMBRO * (e.ux * fx + e.uz * fz);
      const oY = h + TRONCO_OMBRO * e.uy;
      const dB = Math.sqrt((bL - oL) * (bL - oL) + (bF - oF) * (bF - oF) + (bY - oY) * (bY - oY));
      const custo = Math.abs(dB - 0.38) + 0.1 * th + 0.3 * (H_PE - h) + 5 * Math.max(0, falta);
      if (custo < melhor) { melhor = custo; rH = h; rTh = th; }
    }
  }
  return { phi, th: rTh, h: rH, s: sC, f: fC, pes, passa };
}

const _qAnt = {}, _qChk = {}, _mChk = {}, _mAnt = {};

/**
 * Começa a defesa desenhada de j para a leitura d (lerChute) no tick de agora. O tipo sai da bola no contato:
 * alta perto do corpo → salto; baixa ou no peito e perto → em pé; senão → mergulho (no chão, num rebote:
 * sempre o mergulho, do quadro em andamento). Calcula a pose do pico (na defesa a mão chega à bola; batido,
 * ele tenta e fica curto) dentro dos limites físicos e onde os pés plantam no fim. A defesa sorteada que o
 * corpo desenhado não alcança vira goleiro batido (d.sucesso = false).
 */
export function iniciarMergulho(m, j, d) {
  const t0 = m.tick;
  const tc = Math.max(t0 + 1, d.tick - 1);
  const gx = linhaDoGol(m, j), sentido = gx > 0 ? 1 : -1;
  // rebote: a defesa nova parte do quadro em andamento (o goleiro ainda no chão), nunca de um salto de pose
  const ant = j.mergulho && j.mergulho.tc != null && mergulhoAtivo(j, t0) ? quadroMergulho(j.mergulho, t0, _qAnt) : null;
  // e as mãos também: saem de onde estavam (em relação ao ombro) e vão às da defesa nova em tMaoRebote s
  const mAnt = ant ? maosMergulho(j.mergulho, ant, _mAnt, m.naMao === j.id) : null;
  const mao0 = mAnt ? [{ x: mAnt.m0.x - mAnt.o0.x, y: mAnt.m0.y - mAnt.o0.y, z: mAnt.m0.z - mAnt.o0.z },
    { x: mAnt.m1.x - mAnt.o1.x, y: mAnt.m1.y - mAnt.o1.y, z: mAnt.m1.z - mAnt.o1.z }] : null;
  // a frente final: o campo; o lado: a linha do gol, para o lado da bola (nunca para dentro do gol)
  const fx = -sentido, fz = 0;
  // pênalti no lado errado (d.palpite): o mergulho desenhado vai para o lado que ele ESCOLHEU (d.z), não para o da bola —
  // quem erra o lado vê o goleiro cair do outro lado (antes ele mergulhava certo e tomava o gol assim mesmo)
  const relX = d.bx - j.x, relZ = (d.palpite ? d.z : d.bz) - j.z;
  const lz = Math.abs(relZ) > 0.05 ? (relZ > 0 ? 1 : -1) : ((d.lado || 1) > 0 ? 1 : -1), lx = 0;
  const ladoS = lz * fx; // (lx, lz) = ladoS·(−fz, fx)
  const r0 = ant ? ant.yaw : j.rumo;
  const rF = MD.atan2(fz, fx);
  const dYaw = difAng(rF, r0);
  const bL = lx * relX + lz * relZ, bF = fx * relX + fz * relZ, bY = d.by;
  // velocidade do corpo no começo (vinha andando de lado, ou o quadro anterior): o perfil do centro parte dela
  const v0L = j.vx * lx + j.vz * lz, v0F = j.vx * fx + j.vz * fz;
  const h0 = ant ? ant.h : (j.quadril ?? H_PE);
  const mesmoLado = ant ? ant.lx * lx + ant.lz * lz >= 0 : true;
  // de pé: o tronco parte da inclinação da pose de pé (anim.js pose: a mesma conta, pelo MD) — de lado (roll,
  // na direita do corpo = ladoS·lado do mergulho) e para a frente (pitch): sem salto de pose no 1º quadro
  let phi0 = 0, th0 = 0;
  if (ant) { phi0 = mesmoLado ? ant.phi : -ant.phi; th0 = ant.th; }
  else {
    const hf = MD.cos(j.rumo), hz = MD.sin(j.rumo);
    const af = j.ax * hf + j.az * hz, al = -j.ax * hz + j.az * hf;
    const v = MD.hypot(j.vx, j.vz);
    th0 = cl(0.03 + 0.022 * v + MD.atan2(af, G) * 0.8 + GOLEIRO.realista.mov.inclina * baseGoleiro(m, j, v), -0.3, 0.42);
    phi0 = ladoS * cl(MD.atan2(al, G) * 0.7, -0.35, 0.35);
  }
  const emPeAgora = !ant || (h0 >= H_PE - 0.1 && Math.abs(phi0) < 0.2);
  // pés no começo: o plantado onde está; o que está no ar continua de onde estava desenhado
  const pe0 = [0, 1].map(p => (j.pes[p].apoio ? { x: j.pes[p].x, z: j.pes[p].z, y: TORN, ar: false } : { x: j.pes[p].tx, z: j.pes[p].tz, y: j.pes[p].ty, ar: true }));
  const perto = (pe0[1].x - pe0[0].x) * lx + (pe0[1].z - pe0[0].z) * lz >= 0 ? 1 : 0;
  const pmX = (pe0[0].x + pe0[1].x) / 2 - j.x, pmZ = (pe0[0].z + pe0[1].z) / 2 - j.z;
  const pmL = pmX * lx + pmZ * lz;
  let tipo;
  if (!emPeAgora) tipo = 'mergulho';
  else if (bY > 1.75 && bL < 0.8) tipo = 'salto';
  else if (bL < 0.75 && bY <= 0.6) tipo = 'baixa';
  else if (bL < 0.65 && bY <= 1.75) tipo = 'peito';
  else tipo = 'mergulho';
  // (partida) a saída no cruzamento é um pulo para a bola no alto (ou, mais baixa, a defesa em pé)
  if (d.saidaAlta && emPeAgora) tipo = bY > 1.45 ? 'salto' : 'peito';
  // distância do centro à linha do gol (o centro não chega a menos de margemLinha dela)
  const distLinha = (gx - j.x) * sentido;

  const montar = (sucesso) => {
    // batido com pouco tempo: ele mergulha atrasado (o pico depois de a bola passar), sem correr a 60 m/s
    const tp = sucesso ? tc : Math.max(tc, t0 + Math.round(MG.tMinFalha / DT));
    const T = (tp - t0) * DT;
    // (partida: batido, o corpo fica fora do caminho da bola — GOLEIRO.realista.batido; antes o mergulho batido levava o
    // corpo até ela e a bola atravessava o goleiro desenhado)
    const curto = sucesso ? 0 : m.partida ? GOLEIRO.realista.batido.corpo : 0.4;
    const alvoL = sucesso ? bL : Math.max(0, bL - curto);
    const ext = sucesso ? 1 : 0.8;
    // (partida: a saída no cruzamento pula DA CORRIDA — ele chega ao ponto a até ~5 m/s. Com o limite do mergulho parado,
    // vFrente 2,5 m/s, o perfil não tinha solução e a faixa caía no meio dela: o corpo ia ~1,9 m para TRÁS no pulo, a mão
    // longe da bola, e a saída sorteada certa virava "falhou" — o goleiro que sai e não chega. Aqui o limite é a velocidade
    // que ele já leva)
    const corre = !!d.saidaAlta;
    const fS = faixaDesloc(v0L, T, corre ? Math.max(MG.vPico, Math.abs(v0L)) : MG.vPico, _fS);
    const fF = faixaDesloc(v0F, T, corre ? Math.max(MG.vFrente, Math.abs(v0F)) : MG.vFrente, _fF);
    const sLo = fS.lo, sHi = fS.hi;
    let fLo = Math.max(fF.lo, MG.margemLinha - distLinha);
    const fHi = fF.hi;
    if (fLo > fHi) fLo = fHi;
    const giroMax = 0.75 * MG.giro * T, dobraMax = (MG.dobra * T) / 1.5;
    let tImp = !emPeAgora ? DT : tipo === 'mergulho' ? cl(T - 0.12, 0.05, 0.16) : cl(T - 0.1, 0.05, 0.14);
    if (tImp > T) tImp = T;
    let phiC = 0, thC = 0, hC = H_PE, sC = 0, fC = 0, emPe = null, hLow = h0;
    if (tipo === 'mergulho') {
      hLow = emPeAgora ? h0 - 0.1 : h0;
      const hMax = hLow + (MG.sobe * Math.max(0, T - tImp) * 2) / PI;
      fC = cl(cl(bF - 0.1, -0.6, 0.6), fLo, fHi);
      // os pés no voo não ficam mais que ATRAS para trás do pé que está mais adiantado para o lado da bola
      const peL = Math.max((pe0[0].x - j.x) * lx + (pe0[0].z - j.z) * lz, (pe0[1].x - j.x) * lx + (pe0[1].z - j.z) * lz);
      const r = resolverMergulho(alvoL, bY, peL, sLo, sHi, cl(phi0 - giroMax, -MEIO_PI, MEIO_PI), cl(phi0 + giroMax, 0, 1.5), Math.max(hLow, hMax));
      phiC = r.phi; hC = r.h; sC = r.s;
    } else if (tipo === 'salto') {
      hLow = h0 - 0.15;
      const hMax = hLow + (MG.sobe * Math.max(0, T - tImp) * 2) / PI;
      phiC = cl(bL * 0.35, 0, Math.min(0.35, giroMax));
      const oY = TRONCO_OMBRO * MD.cos(phiC) - MEIO_OMBRO * MD.sin(phiC);
      hC = Math.min(cl(bY - 0.3 - oY, H_PE, H_PE + MG.saltoMax), Math.max(hLow, hMax));
      // a bola atrás dele (cavadinha, bola por cima): o salto continua a volta para o gol
      fC = cl(d.recuo ? bF - 0.1 : cl(bF - 0.3, -0.3, 0.3), fLo, fHi);
      const sL = TRONCO_OMBRO * MD.sin(phiC) + MEIO_OMBRO * MD.cos(phiC);
      const dY = bY - (hC + oY), dF = bF - fC;
      const alcL = Math.sqrt(Math.max(0, (ARM - 0.05) * (ARM - 0.05) - dY * dY - dF * dF));
      sC = cl(cl(alvoL - sL - alcL, 0, 0.6), sLo, sHi);
    } else {
      emPe = resolverEmPe(j, pe0, lx, lz, fx, fz, alvoL, bF, bY, sLo, sHi, fLo, fHi, giroMax, dobraMax, h0 - (MG.agacha * T) / 1.5);
      phiC = emPe.phi; thC = emPe.th; hC = emPe.h; sC = emPe.s; fC = emPe.f;
    }
    const vc = T > 0 ? sC / T : 0;
    let tq = 0, fim, sFim, fFim = fC, passo = 0, tChao = MG.tChao;
    if (tipo === 'mergulho') {
      // queda pela gravidade, e o tronco não gira mais rápido que `giro` até deitar
      tq = Math.max(cl(Math.sqrt((2 * Math.max(0.05, hC - H_CHAO)) / 9.81) * 1.1, 0.15, 0.4), (1.5 * Math.abs(MEIO_PI - phiC)) / MG.giro);
      sFim = sC + vc * tq * 0.5;
      // d.chaoAte (Panenka no meio contra quem mergulhou: lerChute): fica no chão até a bola passar (não levanta e a pega)
      if (d.chaoAte != null) tChao = Math.max(MG.tChao, (d.chaoAte - tp) * DT - tq);
      fim = tp + Math.round((tq + tChao + MG.tLevanta) / DT);
      // o passo do pé do lado da bola na impulsão: menor quando os pés ficam para trás no voo
      const pesC = sC - PERNA * MD.sin(phiC);
      passo = emPeAgora ? cl(0.15 + pesC - pmL, 0.05, 0.3) : 0;
    } else if (tipo === 'salto') {
      tq = MG.tSaltoPouso;
      sFim = sC + vc * tq * 0.5;
      fim = tp + Math.round((tq + 0.3) / DT);
    } else {
      // em pé: volta para cima dos pés (os que ficaram e os que deram o passo)
      const mx = (emPe.pes[0].x + emPe.pes[1].x) / 2 - j.x, mz = (emPe.pes[0].z + emPe.pes[1].z) / 2 - j.z;
      sFim = mx * lx + mz * lz; fFim = mx * fx + mz * fz;
      fim = tp + Math.round(MG.tEmPe / DT);
    }
    // onde os pés plantam no fim: em pé, onde estão; no mergulho e no salto, debaixo do quadril (no mergulho, de
    // pé RECUA de volta: ele sobe por cima dos pés)
    const sLev = tipo === 'mergulho' ? sFim - MG.recua : sFim;
    const cx = j.x + lx * sLev + fx * fFim, cz = j.z + lz * sLev + fz * fFim;
    const rx = -fz, rz = fx; // direita do corpo
    const pf = emPe ? emPe.pes
      : [{ x: cx - rx * MEIO_QUADRIL, z: cz - rz * MEIO_QUADRIL }, { x: cx + rx * MEIO_QUADRIL, z: cz + rz * MEIO_QUADRIL }];
    // em pé: o passo curto de cada pé que muda de lugar (o que estava no ar primeiro; depois o outro), com
    // duração pela distância (pico do pé ~2,7 m/s: um pé humano anda até ~3 m/s parado)
    const passa = emPe ? emPe.passa : [false, false];
    const durPasso = [0, 1].map(p => (passa[p] ? cl(MD.hypot(pf[p].x - pe0[p].x, pf[p].z - pe0[p].z) / 1.8, 0.2, 0.45) : 0));
    const primeiro = passa[0] && passa[1] ? (pe0[1].ar && !pe0[0].ar ? 1 : 0) : (passa[1] ? 1 : 0);
    const iniPasso = [0, 1].map(p => (passa[p] && passa[1 - p] && p !== primeiro ? durPasso[primeiro] : 0));
    return {
      tick0: t0, tc, tp, T, tipo, sucesso, encaixe: sucesso && d.tipo === 'encaixe', x0: j.x, z0: j.z, fx, fz, lx, lz, ladoS,
      rF, dYaw, tGiro: Math.min(MG.tGiro, Math.max(T, 3 * DT)),
      sC, fC, hC, hLow, phi0, phiC, th0, thC, v0L, v0F, h0, bx: d.bx, by: d.by, bz: d.bz, ext, tImp, tq, tChao, vc, sFim, sLev, fim,
      pe0, perto, passo, pmL, pmF: fFim, pf, passa, durPasso, iniPasso, rebote: !!ant, mao0, rebaixada: false,
      curta: sucesso ? 0 : m.partida ? GOLEIRO.realista.batido.mao : 0.35,
      lado: d.lado, alt: d.y, ate: fim, idDefesa: undefined,
      // (só desenho: a bola por cima do goleiro adiantado — "de volta para o travessão", fora da saída no cruzamento —
      // espalma com a mão de cima também no salto: maoDaEspalmada)
      recuo: !!d.recuo && !d.saidaAlta,
    };
  };

  let g = montar(!!d.sucesso);
  // bola no corpo (em pé, no peito ou nas pernas): a defesa vale mesmo sem a mão chegar — o corpo bloqueia
  // (partida: a leitura já marcou a bola no corpo — defesa.corpo, GOLEIRO.realista.corpo)
  const noCorpo = (tipo === 'peito' || tipo === 'baixa') && ((bL <= MG.corpoLado && bY <= MG.corpoAlto) || (!!d.corpo && bL <= GOLEIRO.realista.corpo + 0.15));
  if (d.sucesso && !maoAlcanca(g)) {
    if (d.proprio) {
      // recuo do próprio time que o corpo desenhado não alcança no ponto lido (ele andou depois da leitura): não é
      // defesa — sem mergulho batido, ele segue no lugar e recebe a bola que passa perto (sim.js bolaLivre)
      d.fora = true;
      return null;
    }
    if (!noCorpo) {
      // o sorteio dava defesa, mas o corpo desenhado não chega à bola a tempo: goleiro batido (o que se vê)
      d.sucesso = false; d.tipo = 'falhou';
      g = montar(false);
      g.rebaixada = true;
    } else if (d.tipo === 'encaixe') {
      // no corpo, sem a mão: a bola bate nele e sai (não vai parar nas mãos de uma vez) — na partida, o rebote que cai perto
      // ou o desvio para fora (GOLEIRO.realista.bloqueio.fora)
      d.tipo = 'espalmada'; g.encaixe = false;
      if (m.partida) d.rebote = uniforme(m.rng) >= GOLEIRO.realista.bloqueio.fora;
    }
  }
  j.mergulho = g;
  return g;
}

/**
 * A mão desenhada chega à bola no contato? (a mais perto a ≤ maoOk do centro da bola no tick tc, e sem andar
 * mais rápido que vMao desde a espera)
 */
function maoAlcanca(g) {
  const q = quadroMergulho(g, g.tc, _qChk);
  const mm = maosMergulho(g, q, _mChk, false);
  const d0 = MD.hypot(mm.m0.x - g.bx, mm.m0.y - g.by, mm.m0.z - g.bz), d1 = MD.hypot(mm.m1.x - g.bx, mm.m1.y - g.by, mm.m1.z - g.bz);
  if (Math.min(d0, d1) > MG.maoOk) return false;
  // a mão sai da espera no fim da impulsão e chega no contato: não pode ser um teletransporte de braço (a
  // velocidade da mão em relação ao corpo, no perfil suave: pico 1,5× a média)
  const q0 = quadroMergulho(g, g.tick0, _qChk);
  const m0 = maosMergulho(g, q0, _mChk, false);
  const ex = (m0.m0.x + m0.m1.x) / 2 - q0.x, ey = (m0.m0.y + m0.m1.y) / 2 - q0.h, ez = (m0.m0.z + m0.m1.z) / 2 - q0.z;
  const qc = quadroMergulho(g, g.tc, _qChk);
  const bx = g.bx - qc.x, by = g.by - qc.h, bz = g.bz - qc.z;
  const ini = Math.max(0, g.tImp - 0.06);
  return (1.5 * MD.hypot(bx - ex, by - ey, bz - ez)) / Math.max(DT, g.T - ini) <= MG.vMao;
}

/** A defesa desenhada de j vale no tick? (do começo até ficar de pé; com o relógio parado no apito, `congela`) */
export function mergulhoAtivo(j, tick) {
  const g = j.mergulho;
  return !!g && g.tc != null && tick > g.tick0 && tickMergulho(g, tick) <= g.fim;
}

/**
 * O tick do QUADRO da defesa desenhada (item 72): o tick, ou o do apito (`congela`, gravado por partida.js fimDoTempo; no
 * intervalo e no fim o passoPartida só anda o tick, e sem isto o desenho continuava o mergulho com o corpo parado e
 * voltava ao lugar do apito num quadro). O molde é o carrinho (carrinho.js tempoCarrinho). A simulação nunca vê o
 * `congela` (só existe do apito à saída do 2º tempo, que zera o plano: teleportar); as cenas copiam o plano sem ele.
 */
export function tickMergulho(g, tick) {
  return g.congela != null && g.congela < tick ? g.congela : tick;
}

/**
 * Quadro da defesa desenhada no tick (pura): escreve em `q` o centro do corpo (x, z), o rumo (yaw) e a frente /
 * lado do tick (fx, fz, lx, lz), a altura do quadril h, a inclinação do tronco de lado (phi) e para a frente
 * (th), quanto os braços vão à bola (braco 0–1), a fase, os tornozelos (a0, a1 {x, y, z}) e se cada pé está
 * plantado (apoio0, apoio1).
 */
export function quadroMergulho(g, tick, q) {
  const t = (tick - g.tick0) * DT;
  corpoMergulho(g, t, q);
  tornozelosMergulho(g, t, g.T, g.T + g.tq, q);
  return q;
}

/** O corpo do quadro no tempo t (s desde o começo): centro, rumo, quadril, inclinações e braços (sem os pés). */
function corpoMergulho(g, t, q) {
  const T = g.T;
  const tPouso = T + g.tq;
  const u = cl(t / Math.max(T, DT), 0, 1);
  const S = 2 * u * u - u * u * u;
  // Hermite: sai com a velocidade que tinha (v0) e chega ao pico com a velocidade da conta (sC/T)
  const H0 = (u * u * u - 2 * u * u + u) * T;
  frameDo(g, t, q);
  let s, f, h, phi, th = 0;
  if (g.tipo === 'mergulho') {
    if (t <= T) { s = g.sC * S + g.v0L * H0; f = g.fC * S + g.v0F * H0; }
    else if (t <= tPouso + g.tChao) { const w = Math.min(1, (t - T) / Math.max(g.tq, DT)); s = g.sC + (g.sFim - g.sC) * (2 * w - w * w); f = g.fC; }
    else { s = g.sFim + (g.sLev - g.sFim) * sm((t - tPouso - g.tChao) / MG.tLevanta); f = g.fC; }
    if (t <= g.tImp) h = g.h0 + (g.hLow - g.h0) * sm(t / g.tImp);
    else if (t <= T) h = g.hLow + (g.hC - g.hLow) * MD.sin(MEIO_PI * cl((t - g.tImp) / Math.max(T - g.tImp, DT), 0, 1));
    else if (t <= tPouso) { const v = (t - T) / g.tq; h = g.hC + (H_CHAO - g.hC) * v * v; }
    else if (t <= tPouso + g.tChao) h = H_CHAO;
    else h = H_CHAO + (H_PE - H_CHAO) * sm((t - tPouso - g.tChao) / MG.tLevanta);
    // o tronco gira junto com o corpo que anda (o mesmo perfil): os pés não são jogados para trás
    if (t <= T) { phi = g.phi0 + (g.phiC - g.phi0) * S; th = g.th0 * (1 - S); }
    else if (t <= tPouso) phi = g.phiC + (MEIO_PI - g.phiC) * sm((t - T) / g.tq);
    else if (t <= tPouso + g.tChao) phi = MEIO_PI;
    else phi = MEIO_PI * (1 - sm((t - tPouso - g.tChao) / MG.tLevanta));
  } else if (g.tipo === 'salto') {
    if (t <= T) { s = g.sC * S + g.v0L * H0; f = g.fC * S + g.v0F * H0; }
    else { const w = Math.min(t - T, g.tq); s = g.sC + g.vc * (w - (0.5 * w * w) / Math.max(g.tq, DT)); f = g.fC; }
    if (t <= g.tImp) h = g.h0 + (g.hLow - g.h0) * sm(t / g.tImp);
    else if (t <= T) h = g.hLow + (g.hC - g.hLow) * MD.sin(MEIO_PI * cl((t - g.tImp) / Math.max(T - g.tImp, DT), 0, 1));
    else if (t <= tPouso) h = g.hC + (g.h0 - 0.06 - g.hC) * sm((t - T) / g.tq);
    else h = g.h0 - 0.06 + 0.06 * sm((t - tPouso) / 0.3);
    if (t <= T) { const k = sm(t / Math.max(T, DT)); phi = g.phi0 + (g.phiC - g.phi0) * k; th = g.th0 * (1 - k); }
    else phi = g.phiC * (1 - sm((t - T) / (g.tq + 0.3)));
  } else {
    // em pé (baixa / peito): agacha, inclina e curva sobre a bola até o contato; depois volta para cima dos pés
    const ida = sm(t / Math.max(T, DT)), volta = t <= T ? 0 : sm((t - T) / MG.tEmPe);
    const k = ida * (1 - volta);
    h = g.h0 + (g.hC - g.h0) * k;
    phi = g.phi0 * (1 - ida) + g.phiC * k;
    th = g.th0 * (1 - ida) + g.thC * k;
    // (os pés estão plantados: o corpo não continua o passo de lado — vai direto para a defesa)
    s = t <= T ? g.sC * S : g.sC + (g.sFim - g.sC) * volta;
    f = t <= T ? g.fC * S : g.fC + (g.pmF - g.fC) * volta;
    // as pernas sempre alcançam os pés plantados: o quadril não fica acima do alcance delas
    const e = eixos(q, phi, th, _ec);
    const cx = g.x0 + g.lx * s + g.fx * f, cz = g.z0 + g.lz * s + g.fz * f, L = LMAX * 0.995;
    for (let p = 0; p < 2; p++) {
      const lado = p === 0 ? -1 : 1;
      const dx = g.pf[p].x - (cx + e.rx * lado * MEIO_QUADRIL - e.ux * 0.03), dz = g.pf[p].z - (cz + e.rz * lado * MEIO_QUADRIL - e.uz * 0.03);
      const hMax = TORN + Math.sqrt(Math.max(0, L * L - dx * dx - dz * dz)) - (e.ry * lado * MEIO_QUADRIL - e.uy * 0.03);
      if (h > hMax) h = hMax;
    }
  }
  // braços: vão à bola do fim da impulsão até o pico; depois voltam
  const ini = Math.max(0, g.tImp - 0.06);
  const braco = t <= T ? sm((t - ini) / Math.max(T - ini, DT)) * g.ext : g.ext * (1 - sm((t - T) / 0.35));
  q.fase = t < g.tImp ? 'impulso' : t <= T ? 'voo' : t <= tPouso ? 'queda' : 'fim';
  q.t = t; q.s = s; q.f = f; q.h = h; q.phi = phi; q.th = th; q.braco = braco;
  q.x = g.x0 + g.lx * s + g.fx * f; q.z = g.z0 + g.lz * s + g.fz * f;
  return q;
}

/** Articulação do quadril da perna p no quadro (a mesma da animação) em `out`. */
function articulacaoQuadril(q, e, p, out) {
  const lado = p === 0 ? -1 : 1;
  out.x = q.x + e.rx * lado * MEIO_QUADRIL - e.ux * 0.03;
  out.y = q.h + e.ry * lado * MEIO_QUADRIL - e.uy * 0.03;
  out.z = q.z + e.rz * lado * MEIO_QUADRIL - e.uz * 0.03;
  return out;
}

/**
 * O pé (x, y, z) no ponto plantado ou, se a perna não alcança mais (o quadril já foi longe no mergulho), no
 * ponto da linha quadril → pé a um comprimento de perna: o pé sai do chão puxado pelo corpo. Devolve se alcança.
 */
function pePuxado(hip, x, y, z, out) {
  const dx = x - hip.x, dy = y - hip.y, dz = z - hip.z;
  const d = Math.sqrt(dx * dx + dy * dy + dz * dz), L = LMAX * 0.99;
  if (d <= L) { out.x = x; out.y = y; out.z = z; return true; }
  out.x = hip.x + (dx / d) * L; out.y = Math.max(TORN, hip.y + (dy / d) * L); out.z = hip.z + (dz / d) * L;
  return false;
}
const _qi = {}, _ei = { ux: 0, uy: 0, uz: 0, rx: 0, ry: 0, rz: 0 }, _hq = { x: 0, y: 0, z: 0 }, _pp = { x: 0, y: 0, z: 0 };
const _hl = { x: 0, y: 0, z: 0 }, _ar = { x: 0, y: 0, z: 0 };

/** Tornozelo da perna p ao longo do corpo (no ar ou deitado) no quadro q, em `out`. */
function pernaNoCorpo(g, q, e, p, hq, out) {
  const longe = p !== g.perto;
  const comp = longe ? PERNA * 0.94 : PERNA;
  const avanco = longe ? 0.08 : 0.03;
  out.x = hq.x - e.ux * comp + q.fx * avanco; out.z = hq.z - e.uz * comp + q.fz * avanco;
  out.y = Math.max(TORN, hq.y - e.uy * comp - DESCE_PERNA * MD.sin(q.phi));
  return out;
}
function pernaDeitada(g, t, p, out) {
  corpoMergulho(g, t, _qi);
  const e = eixos(_qi, _qi.phi, _qi.th, _ei);
  return pernaNoCorpo(g, _qi, e, p, articulacaoQuadril(_qi, e, p, _hl), out);
}

/** Tornozelos e apoio dos pés no quadro (parte de quadroMergulho). */
function tornozelosMergulho(g, t, T, tPouso, q) {
  const a0 = q.a0 ?? (q.a0 = { x: 0, y: 0, z: 0 }), a1 = q.a1 ?? (q.a1 = { x: 0, y: 0, z: 0 });
  if (g.tipo === 'baixa' || g.tipo === 'peito') {
    // em pé: o pé que fica, plantado; o que muda de lugar dá um passo curto (sobe e desce) até a base
    for (let p = 0; p < 2; p++) {
      const a = p === 0 ? a0 : a1, e0 = g.pe0[p];
      if (!g.passa[p]) { a.x = e0.x; a.y = TORN; a.z = e0.z; if (p === 0) q.apoio0 = true; else q.apoio1 = true; continue; }
      const v = sm((t - g.iniPasso[p]) / g.durPasso[p]);
      a.x = e0.x + (g.pf[p].x - e0.x) * v; a.z = e0.z + (g.pf[p].z - e0.z) * v;
      a.y = e0.y + (TORN - e0.y) * v + 0.06 * MD.sin(PI * v);
      if (p === 0) q.apoio0 = v >= 1; else q.apoio1 = v >= 1;
    }
    return q;
  }
  const fimRel = (g.fim - g.tick0) * DT;
  const e = eixos(q, q.phi, q.th, _e);
  for (let p = 0; p < 2; p++) {
    const a = p === 0 ? a0 : a1;
    // articulação do quadril (a mesma da animação) e a perna no ar: ao longo do corpo, pendendo um pouco
    const hq = articulacaoQuadril(q, e, p, _hq);
    const ar = pernaNoCorpo(g, q, e, p, hq, _ar);
    const arX = ar.x, arY = ar.y, arZ = ar.z;
    let x, y, z, apoio;
    if (g.tipo === 'mergulho') {
      // ponto de saída: o pé do lado da bola dá o passo de impulsão; o outro empurra do lugar — e, se o corpo
      // já foi longe antes da saída, sai do chão puxado por ele (o ponto da perna esticada na saída)
      const passo = p === g.perto ? g.passo : 0;
      let sx = g.pe0[p].x + g.lx * passo, sz = g.pe0[p].z + g.lz * passo, y0 = g.pe0[p].y;
      if (p !== g.perto) {
        corpoMergulho(g, g.tImp, _qi);
        pePuxado(articulacaoQuadril(_qi, eixos(_qi, _qi.phi, _qi.th, _ei), p, _hq), g.pe0[p].x, g.pe0[p].y, g.pe0[p].z, _pp);
        sx = _pp.x; y0 = _pp.y; sz = _pp.z;
      }
      const tAr = Math.max(0.06, T - g.tImp); // os pés chegam à linha do corpo no pico
      if (t < g.tImp) {
        if (p === g.perto) {
          const v = sm(t / g.tImp);
          x = g.pe0[p].x + g.lx * passo * v; z = g.pe0[p].z + g.lz * passo * v; y = g.pe0[p].y + 0.07 * MD.sin(PI * v);
          apoio = false;
        } else {
          const alcanca = pePuxado(articulacaoQuadril(q, e, p, _hq), g.pe0[p].x, g.pe0[p].y, g.pe0[p].z, _pp);
          x = _pp.x; y = _pp.y; z = _pp.z; apoio = alcanca && !g.pe0[p].ar;
        }
      } else if (t <= fimRel - MG.tLevanta) {
        // no ar e no chão: do ponto de saída para a perna ao longo do corpo
        const v = sm((t - g.tImp) / tAr);
        x = sx + (arX - sx) * v; y = y0 + (arY - y0) * v; z = sz + (arZ - sz) * v;
        apoio = false;
      } else {
        // levantando: de onde o pé estava deitado até debaixo do quadril (onde planta no fim)
        const v = sm((t - (fimRel - MG.tLevanta)) / MG.tLevanta);
        pernaDeitada(g, fimRel - MG.tLevanta, p, _pp);
        x = _pp.x + (g.pf[p].x - _pp.x) * v; y = _pp.y + (TORN - _pp.y) * v; z = _pp.z + (g.pf[p].z - _pp.z) * v;
        apoio = t >= fimRel - 1e-9;
      }
    } else {
      // salto: os dois pés empurram e voltam a pousar debaixo do quadril
      const y0 = g.pe0[p].y;
      if (t < g.tImp) { x = g.pe0[p].x; y = y0; z = g.pe0[p].z; apoio = !g.pe0[p].ar; }
      else if (t < tPouso) {
        const sobe = sm((t - g.tImp) / Math.max(T - g.tImp, DT)), desce = sm((t - T) / Math.max(g.tq, DT));
        const alt = Math.max(0, q.h - (g.h0 - 0.02)) * (t <= T ? sobe : 1 - desce);
        const v = sm((t - g.tImp) / Math.max(tPouso - g.tImp, DT));
        x = g.pe0[p].x + (g.pf[p].x - g.pe0[p].x) * v; z = g.pe0[p].z + (g.pf[p].z - g.pe0[p].z) * v;
        y = (y0 + (TORN - y0) * v) + alt;
        apoio = false;
      } else { x = g.pf[p].x; y = TORN; z = g.pf[p].z; apoio = true; }
    }
    a.x = x; a.y = y; a.z = z;
    if (p === 0) q.apoio0 = apoio; else q.apoio1 = apoio;
  }
  return q;
}

/**
 * Base de goleiro (partida; GOLEIRO.realista.mov.agacha / inclina; Ibrahim 2019: joelhos dobrados e o peso na frente dos
 * pés dão o mergulho mais rápido): 0–1, quanto ele está na base — parado ou devagar e sem a bola nas mãos, contínuo pela
 * velocidade s (m/s; sem salto de pose). anim.js baixa o quadril e inclina o tronco por ela; iniciarMergulho parte da
 * mesma inclinação.
 */
export function baseGoleiro(m, j, s) {
  if (!m.partida || j.posicao !== 'GOL') return 0;
  if (j.baseF != null) return j.baseF;
  return m.naMao === j.id || m.posse === j.id ? 0 : clamp(1 - s / GOLEIRO.realista.mov.vBase, 0, 1);
}

/**
 * O estado da base (j.baseF, 0–1) que a pose lê (partida; sim.js 1×/passo por goleiro): anda para o alvo — 0 com a bola
 * nas mãos ou no pé, senão 1 − v/vBase — a no máximo 1 ÷ `mov.tBase` por segundo. Sem isto o quadril pulava 7–8 cm (e o
 * tronco 0,18 rad) no passo em que a bola entrava na mão ou saía dela.
 */
export function atualizarBaseGoleiro(m, j) {
  const MV = GOLEIRO.realista.mov;
  const alvo = m.naMao === j.id || m.posse === j.id ? 0 : clamp(1 - MD.hypot(j.vx, j.vz) / MV.vBase, 0, 1);
  const f = j.baseF ?? alvo, passo = DT / MV.tBase;
  j.baseF = f + clamp(alvo - f, -passo, passo);
}

/** Mão pronta do goleiro (de pé e na espera da defesa): à frente da cintura, a partir do ombro (m). */
export const MAO_PRONTA_FRENTE = 0.3, MAO_PRONTA_BAIXO = 0.25;

/**
 * Ombros e mãos no quadro (em `out`: o0/o1 ombros e m0/m1 mãos, 0 = esquerda): as mãos vão da espera (prontas à
 * frente da cintura — onde a pose de pé do goleiro as deixa) até a bola do contato (com a bola entre as palmas)
 * pelo peso `braco` do quadro, nunca além do alcance do braço. A MESMA conta na simulação (bola nas mãos) e
 * na animação.
 */
export function maosMergulho(g, q, out, segura = false, umaMao = -1) {
  const e = eixos(q, q.phi, q.th, _e);
  const ox = q.x + e.ux * TRONCO_OMBRO, oy = q.h + e.uy * TRONCO_OMBRO, oz = q.z + e.uz * TRONCO_OMBRO;
  // segurando (encaixe): depois do contato as mãos trazem a bola para junto do peito ("abraça a bola")
  const traz = segura && q.t > g.T ? sm((q.t - g.T) / MG.tAbraca) : 0;
  const peitoX = ox - e.ux * 0.12 + q.fx * 0.2, peitoY = oy - e.uy * 0.12, peitoZ = oz - e.uz * 0.12 + q.fz * 0.2;
  // batido: a mão vai na direção da bola mas fica curta (0,35 m antes dela, do lado do corpo)
  const curta = g.curta ?? (g.sucesso ? 0 : 0.35);
  const bx = g.bx - g.lx * curta, bz = g.bz - g.lz * curta;
  let alvoX = bx + (peitoX - bx) * traz, alvoY = g.by + (peitoY - g.by) * traz, alvoZ = bz + (peitoZ - bz) * traz;
  let braco = segura && q.t > g.T ? g.ext : q.braco;
  if (segura) {
    // no fim (de pé) a bola desce do peito ao ponto de segurar em pé (bolaNaMao, BM): quando a defesa desenhada
    // acaba, a bola e as mãos já estão onde a pose de pé as põe (anim.js) — sem salto de bola nem de braço
    const w = sm((q.t - (g.fim - g.tick0) * DT + BM.tJunta) / BM.tJunta);
    if (w > 0) {
      alvoX += (q.x + q.fx * BM.frente - alvoX) * w;
      alvoY += (BM.altura - alvoY) * w;
      alvoZ += (q.z + q.fz * BM.frente - alvoZ) * w;
      braco += (1 - braco) * w;
    }
  }
  const m0 = out.m0 ?? (out.m0 = { x: 0, y: 0, z: 0 }), m1 = out.m1 ?? (out.m1 = { x: 0, y: 0, z: 0 });
  const o0 = out.o0 ?? (out.o0 = { x: 0, y: 0, z: 0 }), o1 = out.o1 ?? (out.o1 = { x: 0, y: 0, z: 0 });
  for (let p = 0; p < 2; p++) {
    const lado = p === 0 ? -1 : 1;
    const sx = ox + e.rx * lado * MEIO_OMBRO, sy = oy + e.ry * lado * MEIO_OMBRO, sz = oz + e.rz * lado * MEIO_OMBRO;
    // espera: as mãos prontas à frente da cintura — a mesma posição da pose de pé do goleiro (anim.js
    // MAO_PRONTA): sem salto de braço ao começar nem ao terminar a defesa
    const ex = sx + q.fx * MAO_PRONTA_FRENTE - e.ux * MAO_PRONTA_BAIXO;
    const ey = sy - e.uy * MAO_PRONTA_BAIXO;
    const ez = sz + q.fz * MAO_PRONTA_FRENTE - e.uz * MAO_PRONTA_BAIXO;
    // a bola, com as palmas dos dois lados (ao longo da direita do corpo)
    let bxp = alvoX + e.rx * lado * 0.12, byp = alvoY + e.ry * lado * 0.12, bzp = alvoZ + e.rz * lado * 0.12;
    // (só desenho: a espalmada de UMA mão da bola alta — maoDaEspalmada; a simulação chama sem `umaMao`) a mão escolhida
    // encosta a palma no lado da bola que dá para o ombro dela; a outra vai só `umaMao.outra` do caminho
    let ida = braco;
    if (umaMao >= 0) {
      if (umaMao === p) {
        const nx = alvoX - sx, ny = alvoY - sy, nz = alvoZ - sz, nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        bxp = alvoX - (nx / nl) * MG.umaMao.palma; byp = alvoY - (ny / nl) * MG.umaMao.palma; bzp = alvoZ - (nz / nl) * MG.umaMao.palma;
      } else ida = braco * MG.umaMao.outra;
    }
    let tx = ex + (bxp - ex) * ida, ty = ey + (byp - ey) * ida, tz = ez + (bzp - ez) * ida;
    if (g.mao0 && q.t < MG.tMaoRebote) {
      // rebote: a mão sai de onde estava na defesa anterior (em relação ao ombro), sem salto de braço
      const a = g.mao0[p], w = sm(q.t / MG.tMaoRebote);
      tx = sx + a.x + (tx - sx - a.x) * w; ty = sy + a.y + (ty - sy - a.y) * w; tz = sz + a.z + (tz - sz - a.z) * w;
    }
    const dx = tx - sx, dy = ty - sy, dz = tz - sz, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d > ARM) { tx = sx + (dx / d) * ARM; ty = sy + (dy / d) * ARM; tz = sz + (dz / d) * ARM; }
    const o = p === 0 ? o0 : o1, mm = p === 0 ? m0 : m1;
    o.x = sx; o.y = sy; o.z = sz;
    mm.x = tx; mm.y = Math.max(0.05, ty); mm.z = tz;
  }
  return out;
}

const _qU = {}, _mU = {};

/**
 * SÓ DESENHO (anim.js poseMergulho; a simulação nunca chama): a mão da espalmada de UMA mão na defesa desenhada g, ou −1
 * (as duas palmas, como antes). No mergulho que não encaixa a bola alta (a ≥ GOLEIRO.mergulho.umaMao.y m, o terço de cima
 * do gol), com ela a ≥ `umaMao.lado` m de lado do corpo — e no salto da bola por cima do goleiro adiantado, "de volta para o
 * travessão" —: a mão de CIMA — a do ombro mais alto no contato, a dos treinadores para espalmar por cima do travessão ou pela
 * trave —, salvo quando ela não chega à bola (a palma a mais de `maoOk` do centro) e a de baixo chega. Pura (a mesma conta
 * do quadro do contato), sem guardar nada em g.
 */
export function maoDaEspalmada(g) {
  if (!g || g.tc == null || !(g.tipo === 'mergulho' || (g.tipo === 'salto' && g.recuo)) || g.encaixe || !(g.by >= MG.umaMao.y)) return -1;
  // (o mergulho curto, com a bola perto do corpo, e o salto em que ele é batido: as duas palmas — o salto com as duas mãos
  // acima da cabeça)
  if (g.tipo === 'mergulho' && (g.bx - g.x0) * g.lx + (g.bz - g.z0) * g.lz < MG.umaMao.lado) return -1;
  if (g.tipo === 'salto' && !g.sucesso) return -1;
  const q = quadroMergulho(g, g.tc, _qU);
  const mm = maosMergulho(g, q, _mU, false);
  const cima = mm.o0.y >= mm.o1.y ? 0 : 1;
  if (!g.sucesso) return cima; // batido: a mão de cima vai e fica curta
  for (const p of [cima, 1 - cima]) {
    const mp = maosMergulho(g, q, _mU, false, p)[p === 0 ? 'm0' : 'm1'];
    const dx = mp.x - g.bx, dy = mp.y - g.by, dz = mp.z - g.bz;
    if (Math.sqrt(dx * dx + dy * dy + dz * dz) <= MG.maoOk) return p;
  }
  return -1;
}

const _qm = {}, _mm = {};

/**
 * Passo do corpo do goleiro na defesa desenhada (no lugar de passoCorpo): o centro, a velocidade e o rumo
 * vêm do quadro do PRÓXIMO tick (o estado que este passo deixa).
 */
export function passoMergulho(m, j) {
  const g = j.mergulho;
  const q = quadroMergulho(g, m.tick + 1, _qm);
  j.vx = (q.x - j.x) / DT; j.vz = (q.z - j.z) / DT;
  j.x = q.x; j.z = q.z;
  j.rumo = q.yaw; j.giro = 0; j.ax = 0; j.az = 0; j.inv = false;
}

/** Recoloca o corpo no quadro depois das trombadas (o mergulho não é empurrado de lado). */
export function fixarMergulho(m, j) {
  const q = quadroMergulho(j.mergulho, m.tick + 1, _qm);
  j.x = q.x; j.z = q.z;
}

/**
 * Pés do goleiro na defesa desenhada (no lugar da passada): plantado = o ponto do quadro; no ar = o pé
 * desenhado (tx, ty, tz) no ponto do quadro. No fim os dois ficam plantados debaixo do quadril.
 */
export function pesMergulho(m, j) {
  const g = j.mergulho;
  const q = quadroMergulho(g, m.tick + 1, _qm);
  for (let p = 0; p < 2; p++) {
    const pe = j.pes[p], a = p === 0 ? q.a0 : q.a1, apoio = p === 0 ? q.apoio0 : q.apoio1;
    if (apoio) {
      if (!pe.apoio || pe.x !== a.x || pe.z !== a.z) {
        pe.apoio = true; pe.x = a.x; pe.z = a.z; pe.rumo = j.rumo; pe.faseApoio = j.fase - (p === 0 ? 0 : 1);
        pe.lx = a.x; pe.lz = a.z; pe.lrumo = j.rumo; pe.bx = a.x; pe.bz = a.z; pe.gx = a.x; pe.gz = a.z;
        pe.chegou = false; pe.pendente = false; pe.k = 0; pe.puxa = 0;
      }
    } else pe.apoio = false;
    pe.tx = a.x; pe.ty = a.y; pe.tz = a.z;
  }
  if (m.tick + 1 >= g.fim) { j.vx = 0; j.vz = 0; }
}

/** Centro da bola nas mãos do goleiro na defesa desenhada (no tick) em `out`, ou null fora dela. */
export function bolaNasMaosMergulho(j, tick, out) {
  const g = j.mergulho;
  if (!g || g.tc == null || !(tick > g.tick0 && tick <= g.fim)) return null;
  const q = quadroMergulho(g, tick, _qm);
  const mm = maosMergulho(g, q, _mm, true);
  out.x = (mm.m0.x + mm.m1.x) / 2; out.y = Math.max(0.12, (mm.m0.y + mm.m1.y) / 2); out.z = (mm.m0.z + mm.m1.z) / 2;
  return out;
}
