// Anel do REPLAY: os últimos REPLAY.segundos (10 s = 600 passos) do que foi DESENHADO. Puro (sem three.js nem DOM):
// roda nos testes em Node (tools/teste-replay-anel.mjs).
//
// A cada passo da simulação o main.js já calcula a pose de cada jogador (anim.js, uma vez por passo) para o desenho
// interpolado; o anel só COPIA essa pose (NJ×3 floats, no mundo), x/z/rumo, a bola (p + q) e o relógio do estádio
// (para a rede balançar de novo no replay). Nada é recalculado e nada é escrito no mundo: o hash não muda. O replay
// lê dois passos vizinhos e interpola como o desenho ao vivo (anim.js interpolarPose; "snapshot interpolation",
// Gaffer on Games). Gravar o ESTADO desenhado (e não as entradas para re-simular) custa memória fixa e nunca diverge;
// re-simular custaria a simulação inteira por passo durante o replay (PESQUISA-ESTADIO.md §Replay).
//
// Memória fixa, alocada uma vez: ticks × vagas × (nj×3 + 3) Float32 (10 s, 26 vagas: com as 23 juntas da pose estendida do
// main.js — js/pose-estendida.js, a orientação da cabeça e as palmas — ~4,5 MB; com as 19 do anim.js, ~3,6 MB). Nada é
// alocado por passo.
//
// Treinadores (12/10): gravados depois dos jogadores, com o bit2 de `info` (técnico). A pose deles depende do caminho
// (mola, recuo, esquiva): recalcular no replay daria outra; gravada, o replay mostra o que aconteceu ao vivo.
//
// Corte: um passo em que alguém foi levado longe (montagem do recomeço, saída de bola) ou a bola pulou é marcado; o
// replay nunca interpola através dele (lerQuadro) e os roteiros não atravessam um corte (ultimoCorte).
//
// Lance (cena semiautomática do impedimento, render/replay-saot.js): por passo, a FOTO da Regra 11 em vigor no fim dele
// (m.partida.imped, só lida: tick da jogada, time, quem jogou, o defensor da linha, x da linha e o lado que esse time
// ataca; −1 = nenhuma) e as marcas do passo (bit0 = chute ou cabeceio para o gol, bit1 = gol: marcasDoPasso). +~9 KB
// fixos.

import { J, SEGMENTOS, RAIO_CABECA } from '../anim.js';

export function criarAnel({ ticks = 600, vagas = 26, nj = 19 } = {}) {
  const P = nj * 3, K = P + 3;
  const dados = new Float32Array(ticks * vagas * K);
  const ids = new Int16Array(ticks * vagas).fill(-1);
  const info = new Uint8Array(ticks * vagas);          // bit0 = time 1, bit1 = goleiro, bit2 = treinador
  const nVagas = new Uint8Array(ticks);
  const bola = new Float32Array(ticks * 7);             // p (x, y, z) + q (x, y, z, w)
  const tickDe = new Int32Array(ticks).fill(-1);
  const tEst = new Float64Array(ticks);                 // relógio do estádio (s) no fim do passo
  const corte = new Uint8Array(ticks);                  // 1 = alguém teletransportado neste passo
  // foto da Regra 11 no fim do passo (−1 = nenhuma) e marcas do passo
  const fotoTick = new Int32Array(ticks).fill(-1);
  const fotoTime = new Int8Array(ticks), fotoLado = new Int8Array(ticks);
  const fotoPor = new Int16Array(ticks), fotoDef = new Int16Array(ticks);
  const fotoLinhaX = new Float32Array(ticks);
  const marcas = new Uint8Array(ticks);                 // bit0 = chute ou cabeceio para o gol, bit1 = gol
  let ultimo = -1, primeiro = -1, slotAtual = -1;
  const a = {
    ticks, vagas, K, P, nj, dados, ids, info, nVagas, bola, tickDe, tEst, corte,
    fotoTick, fotoTime, fotoLado, fotoPor, fotoDef, fotoLinhaX, marcas,
    /** Tick mais novo gravado (-1: vazio). */
    get ultimo() { return ultimo; },
    /** Tick mais velho ainda no anel (sem buraco até `ultimo`). */
    get primeiro() { return primeiro; },
    /** Bytes ocupados (fixos). */
    get bytes() {
      return dados.byteLength + ids.byteLength + info.byteLength + nVagas.byteLength + bola.byteLength + tickDe.byteLength + tEst.byteLength + corte.byteLength
        + fotoTick.byteLength + fotoTime.byteLength + fotoLado.byteLength + fotoPor.byteLength + fotoDef.byteLength + fotoLinhaX.byteLength + marcas.byteLength;
    },
    /** Esquece tudo (mundo novo). */
    limpar() { tickDe.fill(-1); ultimo = -1; primeiro = -1; slotAtual = -1; },
    /** Começa o registro do passo `tick` (t = relógio do estádio, s; cortou = alguém/a bola teletransportado). */
    inicio(tick, t, cortou) {
      const s = ((tick % ticks) + ticks) % ticks;
      // começo, buraco ou mundo novo (o tick voltou): o anel recomeça daqui
      if (ultimo < 0 || tick !== ultimo + 1) { tickDe.fill(-1); primeiro = tick; }
      slotAtual = s; tickDe[s] = tick; tEst[s] = t; corte[s] = cortou ? 1 : 0; nVagas[s] = 0; fotoTick[s] = -1; marcas[s] = 0;
      ultimo = tick;
      if (ultimo - primeiro >= ticks) primeiro = ultimo - ticks + 1;
    },
    /** Um jogador do passo atual na vaga v (pose = Float32Array NJ×3 já calculada, no mundo); tecnico: um treinador. */
    jogador(v, id, time, goleiro, x, z, rumo, pose, tecnico = false) {
      if (slotAtual < 0 || v >= vagas) return;
      const s = slotAtual, i = s * vagas + v, o = i * K;
      ids[i] = id; info[i] = (time === 1 ? 1 : 0) | (goleiro ? 2 : 0) | (tecnico ? 4 : 0);
      // (a pose mais curta que o anel — os 19 de um treinador ou de uma cena num anel com a pose estendida, js/pose-estendida.js —
      // deixa os pontos que faltam em NaN: o desenho de sempre)
      if (pose.length >= P) dados.set(pose.length === P ? pose : pose.subarray(0, P), o);
      else { dados.set(pose, o); dados.fill(NaN, o + pose.length, o + P); }
      dados[o + P] = x; dados[o + P + 1] = z; dados[o + P + 2] = rumo;
      if (v + 1 > nVagas[s]) nVagas[s] = v + 1;
    },
    /**
     * Foto da Regra 11 em vigor no fim do passo atual (impedimento.js m.partida.imped, só lida): tick da jogada, time de
     * quem jogou, id de quem jogou, id do defensor da linha (−1: a bola ou o meio), x da linha e o lado (±1) que esse time
     * ataca. Sem foto, não chame (fica −1).
     */
    foto(tick, time, por, def, linhaX, lado) {
      if (slotAtual < 0) return;
      const s = slotAtual;
      fotoTick[s] = tick; fotoTime[s] = time; fotoPor[s] = por; fotoDef[s] = def == null ? -1 : def; fotoLinhaX[s] = linhaX; fotoLado[s] = lado >= 0 ? 1 : -1;
    },
    /** Marcas do passo atual (bit0 = chute ou cabeceio para o gol, bit1 = gol: marcasDoPasso). */
    marcar(bits) { if (slotAtual >= 0) marcas[slotAtual] |= bits; },
    /** Fecha o passo com a bola (p {x,y,z}, q {x,y,z,w}). */
    fim(p, q) {
      if (slotAtual < 0) return;
      const o = slotAtual * 7;
      bola[o] = p.x; bola[o + 1] = p.y; bola[o + 2] = p.z; bola[o + 3] = q.x; bola[o + 4] = q.y; bola[o + 5] = q.z; bola[o + 6] = q.w;
    },
    /** Índice do slot do tick (ou -1 se não está no anel). */
    slot(tick) {
      if (ultimo < 0 || tick < primeiro || tick > ultimo) return -1;
      const s = ((tick % ticks) + ticks) % ticks;
      return tickDe[s] === tick ? s : -1;
    },
    /** Último corte (tick) em [de, ate], ou null — o replay não atravessa um corte. */
    ultimoCorte(de, ate) {
      for (let t = ate; t >= de; t--) { const s = a.slot(t); if (s >= 0 && corte[s]) return t; }
      return null;
    },
    /** Primeiro corte (tick) em [de, ate], ou null (o fim de um plano para antes dele). */
    primeiroCorte(de, ate) {
      for (let t = de; t <= ate; t++) { const s = a.slot(t); if (s >= 0 && corte[s]) return t; }
      return null;
    },
  };
  return a;
}

const lerpAng = (a, b, t) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };

/**
 * Lê o quadro do tick FRACIONÁRIO `t` (ex.: 812,4 = 40% do caminho entre os passos 812 e 813): escreve em `lista`
 * (itens reaproveitados, cada um com o próprio `pose`, no formato do jogador3d.atualizar) e na bola `bp` {x,y,z} /
 * `bq` {x,y,z,w} (q por nlerp: entre passos de 1/60 s é o mesmo que o slerp). O passo seguinte marcado como corte não
 * é interpolado (fica no anterior). kitDe(id, goleiro) → uniforme ou null. Devolve quantos jogadores (0 = fora do anel).
 */
export function lerQuadro(a, t, lista, bp, bq, kitDe = null) {
  const t0 = Math.floor(t);
  let s0 = a.slot(t0), s1 = a.slot(t0 + 1);
  if (s0 < 0) s0 = s1;
  if (s1 < 0 || a.corte[s1]) s1 = s0;
  if (s0 < 0) { lista.length = 0; return 0; }
  const f = s1 === s0 ? 0 : t - t0;
  const { K, P, dados, vagas } = a;
  let n = 0;
  for (let v = 0; v < a.nVagas[s0]; v++) {
    const i0 = s0 * vagas + v, id = a.ids[i0];
    if (id < 0) continue;
    // o mesmo jogador no passo seguinte (a ordem pode mudar numa substituição ou expulsão; vaga além de nVagas guarda o
    // que foi gravado uma volta do anel antes e não vale)
    let i1 = s1 * vagas + v;
    if (v >= a.nVagas[s1] || a.ids[i1] !== id) { i1 = i0; for (let w = 0; w < a.nVagas[s1]; w++) if (a.ids[s1 * vagas + w] === id) { i1 = s1 * vagas + w; break; } }
    const it = lista[n] ?? (lista[n] = { pose: new Float32Array(P) });
    if (!it.pose || it.pose.length !== P) it.pose = new Float32Array(P);
    const o0 = i0 * K, o1 = i1 * K, pose = it.pose;
    for (let k = 0; k < P; k++) pose[k] = dados[o0 + k] + (dados[o1 + k] - dados[o0 + k]) * f;
    it.x = dados[o0 + P] + (dados[o1 + P] - dados[o0 + P]) * f;
    it.z = dados[o0 + P + 1] + (dados[o1 + P + 1] - dados[o0 + P + 1]) * f;
    it.rumo = lerpAng(dados[o0 + P + 2], dados[o1 + P + 2], f);
    // a velocidade (m/s) entre os dois passos: a postura do desenho (esqueleto.js); no último passo gravado, a do anterior
    it.v = o1 !== o0 ? Math.hypot(dados[o1 + P] - dados[o0 + P], dados[o1 + P + 1] - dados[o0 + P + 1]) * 60 : (it.v ?? 1.5);
    it.id = id; it.time = a.info[i0] & 1; it.goleiro = (a.info[i0] & 2) !== 0; it.tecnico = (a.info[i0] & 4) !== 0;
    // no replay ninguém está "controlado" (sem anel nem seta: a transmissão não tem cursor); nada oculto (a 1ª pessoa liga
    // o `ocultar` do autor depois, só no plano dela)
    it.controlado = false; it.proximo = false; it.ocultar = 0; it.kit = kitDe ? kitDe(id, it.goleiro) : null;
    n++;
  }
  lista.length = n;
  const b0 = s0 * 7, b1 = s1 * 7, B = a.bola;
  bp.x = B[b0] + (B[b1] - B[b0]) * f; bp.y = B[b0 + 1] + (B[b1 + 1] - B[b0 + 1]) * f; bp.z = B[b0 + 2] + (B[b1 + 2] - B[b0 + 2]) * f;
  let qx = B[b0 + 3], qy = B[b0 + 4], qz = B[b0 + 5], qw = B[b0 + 6];
  let rx = B[b1 + 3], ry = B[b1 + 4], rz = B[b1 + 5], rw = B[b1 + 6];
  if (qx * rx + qy * ry + qz * rz + qw * rw < 0) { rx = -rx; ry = -ry; rz = -rz; rw = -rw; }
  qx += (rx - qx) * f; qy += (ry - qy) * f; qz += (rz - qz) * f; qw += (rw - qw) * f;
  const l = Math.hypot(qx, qy, qz, qw) || 1;
  bq.x = qx / l; bq.y = qy / l; bq.z = qz / l; bq.w = qw / l;
  return n;
}

/** Relógio do estádio (s) no tick fracionário t (a rede re-balança no replay com o tempo gravado). */
export function tempoEstadio(a, t) {
  const t0 = Math.floor(t);
  const s0 = a.slot(t0), s1 = a.slot(t0 + 1);
  if (s0 < 0) return s1 >= 0 ? a.tEst[s1] : 0;
  return s1 < 0 ? a.tEst[s0] : a.tEst[s0] + (a.tEst[s1] - a.tEst[s0]) * (t - t0);
}

/** Bola gravada no passo `tick` em out {x, y, z} (null se o passo não está no anel). */
export function bolaNoTick(a, tick, out = { x: 0, y: 0, z: 0 }) {
  const s = a.slot(tick);
  if (s < 0) return null;
  out.x = a.bola[s * 7]; out.y = a.bola[s * 7 + 1]; out.z = a.bola[s * 7 + 2];
  return out;
}

/** Jogador `id` gravado no passo `tick` em out {x, z, time, goleiro} (null se não está). */
export function jogadorNoTick(a, tick, id, out = { x: 0, z: 0, time: 0, goleiro: false }) {
  const s = a.slot(tick);
  if (s < 0) return null;
  for (let v = 0; v < a.nVagas[s]; v++) {
    const i = s * a.vagas + v;
    if (a.ids[i] !== id) continue;
    const o = i * a.K + a.P;
    out.x = a.dados[o]; out.z = a.dados[o + 1]; out.time = a.info[i] & 1; out.goleiro = (a.info[i] & 2) !== 0;
    return out;
  }
  return null;
}

/**
 * O defensor que fazia a linha no passo `tick`: o jogador do time `time` (não goleiro de preferência) cujo x está
 * mais perto de `linhaX` (até `tol` m). Devolve {id, x, z} ou null (a linha era a bola ou o meio-campo).
 */
export function defensorDaLinha(a, tick, time, linhaX, tol = 1, out = { id: -1, x: 0, z: 0 }) {
  const s = a.slot(tick);
  if (s < 0) return null;
  let melhor = -1, dm = tol;
  for (let v = 0; v < a.nVagas[s]; v++) {
    const i = s * a.vagas + v;
    if ((a.info[i] & 1) !== time || (a.info[i] & 4)) continue; // o treinador nunca faz a linha
    const d = Math.abs(a.dados[i * a.K + a.P] - linhaX);
    if (d <= dm) { dm = d; melhor = i; }
  }
  if (melhor < 0) return null;
  out.id = a.ids[melhor]; out.x = a.dados[melhor * a.K + a.P]; out.z = a.dados[melhor * a.K + a.P + 1];
  return out;
}

// ------------------------------------------------------------------------------------------ lance (cena semiautomática)
/** Foto da Regra 11 em vigor no fim do passo `tick`: out {tick, time, por, def (−1 = bola/meio), linhaX, lado}; null sem foto. */
export function fotoNoTick(a, tick, out = { tick: -1, time: 0, por: -1, def: -1, linhaX: 0, lado: 1 }) {
  const s = a.slot(tick);
  if (s < 0 || a.fotoTick[s] < 0) return null;
  out.tick = a.fotoTick[s]; out.time = a.fotoTime[s]; out.por = a.fotoPor[s]; out.def = a.fotoDef[s];
  out.linhaX = a.fotoLinhaX[s]; out.lado = a.fotoLado[s];
  return out;
}

/**
 * Junta `junta` (índice em anim.js JUNTAS) do jogador `id` gravada no passo `tick` em out {x, y, z} (null se não está). Lê só
 * os 3 floats (as câmeras da 1ª pessoa e do treinador leem a cabeça a cada passo do plano).
 */
export function juntaNoTick(a, tick, id, junta, out = { x: 0, y: 0, z: 0 }) {
  const s = a.slot(tick);
  if (s < 0) return null;
  for (let v = 0; v < a.nVagas[s]; v++) {
    const i = s * a.vagas + v;
    if (a.ids[i] !== id) continue;
    const o = i * a.K + junta * 3;
    out.x = a.dados[o]; out.y = a.dados[o + 1]; out.z = a.dados[o + 2];
    return out;
  }
  return null;
}

/**
 * Marcas de um passo pelos EVENTOS dele (main.js gravarNoAnel; tools/lib/anel-node.mjs): bit1 = gol; bit0 = finalização
 * — o evento 'chute' (chute, colocado, cavadinha) ou o cabeceio PARA O GOL. Todo cabeceio emite 'cabeceio' (o de passe,
 * o de lançamento e o corte do rival também): só conta com `voo.cabeceio === 'chute'` (voo = m.voo no fim do passo, só
 * lido; acoes.js executarCabeceio). O "Replay" da pausa mostra a posição legal só da cadeia que acaba em chute ou gol.
 */
export function marcasDoPasso(eventos, voo) {
  let b = 0;
  for (const e of eventos) {
    if (e.tipo === 'gol') b |= 2;
    else if (e.tipo === 'chute' || (e.tipo === 'cabeceio' && voo?.cabeceio === 'chute')) b |= 1;
  }
  return b;
}

/** Marcas do passo `tick` (bit0 = chute ou cabeceio para o gol, bit1 = gol; 0 fora do anel). */
export function marcasNoTick(a, tick) { const s = a.slot(tick); return s < 0 ? 0 : a.marcas[s]; }

/**
 * Pose gravada do jogador `id` no passo `tick` (NJ×3 no mundo; a MESMA que o desenho mostrou) copiada em `out`
 * (Float32Array de P), com x/z do centro em xz {x, z} quando dado. null se não está no anel.
 */
export function poseNoTick(a, tick, id, out, xz = null) {
  const s = a.slot(tick);
  if (s < 0) return null;
  for (let v = 0; v < a.nVagas[s]; v++) {
    const i = s * a.vagas + v;
    if (a.ids[i] !== id) continue;
    const o = i * a.K;
    for (let k = 0; k < a.P; k++) out[k] = a.dados[o + k];
    if (xz) { xz.x = a.dados[o + a.P]; xz.z = a.dados[o + a.P + 1]; }
    return out;
  }
  return null;
}

// Partes do corpo que valem para o impedimento (IFAB Regra 11: cabeça, tronco e pés; braços e mãos não contam — o
// ombro só até a axila, e fica de fora). Raio de cada junta = o maior raio das cápsulas válidas que chegam nela
// (anim.js SEGMENTOS): o ponto mais adiantado de uma cápsula de raios variáveis está numa das esferas das pontas.
export const JUNTAS_VALEM = [J.pelve, J.lombar, J.peito, J.pescoco, J.cabeca, J.quadrilE, J.quadrilD, J.joelhoE, J.joelhoD, J.tornozeloE, J.tornozeloD, J.pontaE, J.pontaD];
const BRACO = new Set([J.ombroE, J.ombroD, J.cotoveloE, J.cotoveloD, J.maoE, J.maoD]);
export const RAIO_PARTE = new Float32Array(19);
for (const [ja, jb, ra, rb] of SEGMENTOS) {
  if (BRACO.has(ja) || BRACO.has(jb)) continue;
  RAIO_PARTE[ja] = Math.max(RAIO_PARTE[ja], ra); RAIO_PARTE[jb] = Math.max(RAIO_PARTE[jb], rb);
}
RAIO_PARTE[J.cabeca] = Math.max(RAIO_PARTE[J.cabeca], RAIO_CABECA);

/**
 * A parte do corpo que vale mais adiantada no sentido `lado` (±1: u = x·lado): out {u (da superfície: junta + raio),
 * junta (índice em anim.js JUNTAS)}. Para o atacante, a mais perto do gol que ele ataca; para o defensor (com o mesmo
 * `lado`), a mais perto do gol que ele defende.
 */
export function parteMaisAvancada(pose, lado, out = { u: -Infinity, junta: -1 }) {
  out.u = -Infinity; out.junta = -1;
  for (const j of JUNTAS_VALEM) {
    const u = pose[j * 3] * lado + RAIO_PARTE[j];
    if (u > out.u) { out.u = u; out.junta = j; }
  }
  return out;
}

const _fa = { tick: -1, time: 0, por: -1, def: -1, linhaX: 0, lado: 1 }, _fb = { tick: -1, time: 0, por: -1, def: -1, linhaX: 0, lado: 1 };
/**
 * Cadeias A→B do time `time` com a recepção em [de, ate]: o passo s em que a foto passa de `por` = A (a última foto de
 * A: o passe, o cruzamento ou o chute que voltou da defesa) para `por` = B (a primeira de B), A ≠ B, as duas do time,
 * sem foto nula, sem foto do adversário e sem corte entre a jogada de A e a recepção; a jogada de A também em [de, ate].
 * Escreve em `out` (lista reaproveitada) itens {passeTick (a foto de A: o "kick point"), recebeTick (s), por (A), id
 * (B), def (−1 = bola/meio), linhaX, lado} e devolve quantos.
 */
export function cadeiasNoIntervalo(a, de, ate, time, out = []) {
  let n = 0;
  for (let s = Math.max(de + 1, a.primeiro + 1); s <= ate; s++) {
    const fb = fotoNoTick(a, s, _fb);
    if (!fb || fb.time !== time || fb.tick !== s) continue;          // só a foto NOVA de B
    const fa = fotoNoTick(a, s - 1, _fa);
    if (!fa || fa.time !== time || fa.por === fb.por) continue;      // sem foto, do adversário ou do mesmo jogador
    if (fa.tick < de || a.slot(fa.tick) < 0) continue;               // a jogada de A fora da janela (ou do anel)
    if (a.primeiroCorte(fa.tick + 1, s) != null) continue;           // um corte entre o passe e a recepção
    const c = out[n] ?? (out[n] = {});
    c.passeTick = fa.tick; c.recebeTick = s; c.por = fa.por; c.id = fb.por; c.def = fa.def; c.linhaX = fa.linhaX; c.lado = fa.lado;
    n++;
  }
  out.length = n;
  return n;
}
