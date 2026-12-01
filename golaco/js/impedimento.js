// Impedimento (IFAB Regra 11; Etapa 4). Puro: sem three.js nem DOM. Constantes em config.js IMPEDIMENTO.
//
// Posição de impedimento (não é infração por si): QUALQUER PARTE da cabeça, do corpo ou dos pés no campo adversário (sem a
// linha do meio) e mais perto da linha de fundo adversária que a bola E o penúltimo adversário (o goleiro conta), no instante
// em que um companheiro joga ou toca a bola. "Na mesma linha" não é impedimento (IMPEDIMENTO.tolerancia).
// AS PARTES QUE CONTAM (item 57; dono, 23/10: "tem que pegar do ponto mais próximo do corpo do jogador pro gol, de ambos os
// times"): a cabeça, o tronco, os ombros e as pernas e os pés — os braços e as mãos de todos (o goleiro também) não, "the
// upper boundary of the arm is in line with the bottom of the armpit" (Regra 11.1): o ombro fica acima da axila e conta; o
// cotovelo e a mão não. A parte é a SUPERFÍCIE da junta da pose do jogo (anim.js pose, a mesma que a simulação já usa para a
// cabeça no cabeceio, sim.js cabecaNaBola): o x da junta + o raio do segmento dela no sentido do ataque (JUNTAS_VALEM,
// RAIO_PARTE). Atacante: a parte mais adiantada; penúltimo adversário: a parte mais perto da própria linha de fundo — o
// penúltimo é escolhido assim (o 2º maior pelas partes, não pelo centro); a bola: a parte dela (o centro + o raio), como o
// SAOT da FIFA ("the part of the ball closest to the goal line"). Até o item 57 tudo era pelo CENTRO do jogador (j.x).
//
// Custo: a pose de um jogador custa ~9 µs; a foto sai a cada passo com a bola dominada. Cada parte fica numa faixa pelo
// centro (IMPEDIMENTO.faixa: [centro + antes, centro + alem], medida na partida IA × IA; o carrinho e o mergulho com a
// faixa larga `especial`) e a pose só é calculada para quem a faixa não decide: o atacante longe da linha (atrás ou além)
// e o defensor que não pode ser o penúltimo saem pela faixa. Sem nenhum atacante perto da linha nem impedido, a foto guarda
// a linha pelo centro (`exata` false: nenhuma decisão a usa).
//
// Infração: quem estava em posição de impedimento na última jogada do companheiro TOCA a bola — direto do passe,
// no rebote da trave, do corpo de um adversário ou de uma DEFESA do goleiro (ganhar vantagem). A jogada deliberada
// de um adversário (domínio, passe, chute, chutão) zera a foto; a defesa do goleiro e a bola que bate no corpo não
// zeram. Recebendo direto de tiro de meta, lateral ou escanteio não há impedimento (a foto só volta no próximo
// toque do time). Recomeço (partida.js): tiro livre indireto do outro time no ponto em que ele tocou a bola.
//
// Estado em m.partida.imped = null | {time (quem ataca), ids: [quem estava impedido], tick (da jogada), linhaX
// (x da linha no mundo: o maior entre a parte do penúltimo adversário, a da bola e o meio), por (id de quem jogou), defensor
// (id do penúltimo adversário que fazia a linha, ou null se a linha era a bola ou o meio-campo), exata (a linha pelas
// partes), partes (só com alguém impedido: {def: [x, y, z, junta] | null, atac: {id: [x, y, z, junta]}}, os pontos das
// partes que decidiram, para o replay)}. O `defensor` e as `partes` são só para o desenho (a cena semiautomática do
// replay): o hash não os lê.

import { IMPEDIMENTO, BOLA } from './config.js';
import { jogadorPorId } from './sim.js';
import { pose, J, NJ, SEGMENTOS, RAIO_CABECA } from './anim.js';
import { carrinhoAtivo } from './carrinho.js';
import { mergulhoAtivo } from './goleiro.js';

/** Recomeços dos quais não há impedimento recebendo direto (Regra 11.3). */
export const SEM_IMPEDIMENTO = new Set(['tiroDeMeta', 'lateral', 'escanteio']);

// ------------------------------------------------------------------------------------ as partes que contam (Regra 11)
/** As juntas da pose (anim.js JUNTAS) que contam: cabeça, tronco, ombros, pernas e pés (sem cotovelos e mãos). */
export const JUNTAS_VALEM = [J.pelve, J.lombar, J.peito, J.pescoco, J.cabeca, J.ombroE, J.ombroD, J.quadrilE, J.quadrilD,
  J.joelhoE, J.joelhoD, J.tornozeloE, J.tornozeloD, J.pontaE, J.pontaD];
const BRACO = new Set([J.cotoveloE, J.cotoveloD, J.maoE, J.maoD]);
/** O raio da superfície em cada junta que conta: o maior dos segmentos dela sem o braço (anim.js SEGMENTOS); a cabeça. */
export const RAIO_PARTE = new Float64Array(NJ);
for (const [ja, jb, ra, rb] of SEGMENTOS) {
  if (BRACO.has(ja) || BRACO.has(jb)) continue;
  RAIO_PARTE[ja] = Math.max(RAIO_PARTE[ja], ra); RAIO_PARTE[jb] = Math.max(RAIO_PARTE[jb], rb);
}
RAIO_PARTE[J.cabeca] = Math.max(RAIO_PARTE[J.cabeca], RAIO_CABECA);

/**
 * A parte que conta mais adiantada no sentido `lado` (±1: u = x·lado) numa pose (anim.js pose: NJ × 3): out {u (da
 * superfície: junta + raio), junta (índice em anim.js JUNTAS), x, y, z (o ponto da superfície)}. Para o atacante, a mais
 * perto do gol que ele ataca; para o defensor (com o mesmo `lado`), a mais perto do gol que ele defende. Pura.
 */
export function parteMaisAvancada(p, lado, out = { u: -Infinity, junta: -1, x: 0, y: 0, z: 0 }) {
  out.u = -Infinity; out.junta = -1;
  for (const k of JUNTAS_VALEM) {
    const u = p[k * 3] * lado + RAIO_PARTE[k];
    if (u > out.u) { out.u = u; out.junta = k; }
  }
  const k = out.junta;
  out.x = p[k * 3] + lado * RAIO_PARTE[k]; out.y = p[k * 3 + 1]; out.z = p[k * 3 + 2];
  return out;
}

const _pose = new Float32Array(NJ * 3);
/** A parte que conta de j (pela pose do jogo deste passo) no sentido `lado`: escreve em out (como parteMaisAvancada). */
export function parteDoJogador(m, j, lado, out = { u: -Infinity, junta: -1, x: 0, y: 0, z: 0 }) {
  return parteMaisAvancada(pose(j, m, _pose), lado, out);
}

/** A faixa [centro + a, centro + b] em que a parte que conta de j cai (IMPEDIMENTO.faixa): escreve a em _fx[0], b em _fx[1]. */
const _fx = [0, 0];
function faixa(m, j) {
  const F = IMPEDIMENTO.faixa;
  const esp = (j.carrinho && carrinhoAtivo(j, m.tick)) || (j.posicao === 'GOL' && j.mergulho && mergulhoAtivo(j, m.tick));
  _fx[0] = esp ? -F.especial : F.antes; _fx[1] = esp ? F.especial : F.alem;
  return _fx;
}

// a parte de cada jogador calculada nesta chamada (a pose é o caro): id → {u, junta, x, y, z}; zerada a cada chamada
const _memo = new Map(), _livres = [];
function limparMemo() { for (const v of _memo.values()) _livres.push(v); _memo.clear(); }
function parteMemo(m, j, lado) {
  let v = _memo.get(j.id);
  if (v) return v;
  v = _livres.pop() ?? { u: 0, junta: -1, x: 0, y: 0, z: 0 };
  parteDoJogador(m, j, lado, v);
  _memo.set(j.id, v);
  return v;
}

/**
 * Penúltimo adversário do time t PELAS PARTES (o goleiro conta), no referencial de quem ataca: {u (da parte), id, parte
 * (o ponto: {x, y, z, junta}, válido até a próxima chamada desta função ou da foto) | null}. Só calcula a pose de quem pode
 * ser o 1º ou o 2º (a faixa). Com menos de 2 adversários (não acontece na partida), −∞.
 */
const _pen = { u: -Infinity, id: null, parte: null };
export function penultimoAdversario(m, t, out = _pen) {
  limparMemo(); // (a memória é da chamada: outra partida ou outro passo teria as poses de antes)
  const lado = m.ataca[t];
  // o 2º maior limite de baixo da faixa: quem não passa dele nem com o limite de cima não é o 1º nem o 2º
  let a1 = -Infinity, a2 = -Infinity;
  for (const o of m.jogadores) {
    if (o.time === t || o.papel === 'marcador') continue;
    const f = faixa(m, o), a = o.x * lado + f[0];
    if (a > a1) { a2 = a1; a1 = a; } else if (a > a2) a2 = a;
  }
  let u1 = -Infinity, u2 = -Infinity, i1 = null, i2 = null, p1 = null, p2 = null;
  for (const o of m.jogadores) {
    if (o.time === t || o.papel === 'marcador') continue;
    const f = faixa(m, o);
    if (o.x * lado + f[1] < a2) continue;
    const v = parteMemo(m, o, lado);
    if (v.u > u1 || (v.u === u1 && o.id < i1)) { u2 = u1; i2 = i1; p2 = p1; u1 = v.u; i1 = o.id; p1 = v; }
    else if (v.u > u2 || (v.u === u2 && o.id < i2)) { u2 = v.u; i2 = o.id; p2 = v; }
  }
  out.u = u2; out.id = i2; out.parte = p2;
  return out;
}

/**
 * Linha de impedimento do time t AGORA (no referencial de quem ataca), pelas partes: o maior entre a parte do penúltimo
 * adversário, a parte da bola (o centro + o raio) e o meio-campo. {u, x (mundo), defensor (id do penúltimo, ou null se a
 * linha é a bola ou o meio), parte ([x, y, z, junta] da parte do penúltimo, ou null)}.
 */
export function linhaImpedimento(m, t, out = { u: 0, x: 0, defensor: null, parte: null }) {
  return linhaPelasPartes(m, t, out);
}
function linhaPelasPartes(m, t, out) {
  const lado = m.ataca[t];
  const p = penultimoAdversario(m, t);
  const ub = m.bola.p.x * lado + BOLA.raio;
  const u = Math.max(p.u, ub, 0);
  out.u = u; out.x = u * lado;
  const doDef = u === p.u && p.parte;
  out.defensor = doDef ? p.id : null;
  out.parte = doDef ? [p.parte.x, p.parte.y, p.parte.z, p.parte.junta] : null;
  return out;
}

/** O jogador j (do time t) está em posição de impedimento com a linha `u` (referencial de t)? Pela parte que conta. */
export function emPosicaoDeImpedimento(m, j, u) {
  const lado = m.ataca[j.time], uc = j.x * lado, f = faixa(m, j), tol = IMPEDIMENTO.tolerancia;
  if (uc + f[1] <= u + tol) return false;
  if (uc + f[0] > u + tol) return true;
  return parteDoJogador(m, j, lado, _pj).u > u + tol;
}
const _pj = { u: -Infinity, junta: -1, x: 0, y: 0, z: 0 };

/**
 * A linha pelo CENTRO (sem pose; o meio da faixa de cada um não importa): o 2º maior centro dos adversários, a bola e o meio.
 * Só para a foto sem ninguém perto da linha (nenhuma decisão a usa): {u, x, defensor}.
 */
function linhaPeloCentro(m, t, out) {
  const lado = m.ataca[t];
  let u1 = -Infinity, u2 = -Infinity, i2 = null, i1 = null;
  for (const o of m.jogadores) {
    if (o.time === t || o.papel === 'marcador') continue;
    const u = o.x * lado;
    if (u > u1) { u2 = u1; i2 = i1; u1 = u; i1 = o.id; } else if (u > u2) { u2 = u; i2 = o.id; }
  }
  const ub = m.bola.p.x * lado + BOLA.raio;
  const u = Math.max(u2, ub, 0);
  out.u = u; out.x = u * lado; out.defensor = u === u2 ? i2 : null; out.parte = null;
  return out;
}

const _l = { u: 0, x: 0, defensor: null, parte: null };
/**
 * Foto da jogada: o companheiro `idToque` (time t) jogou/tocou a bola agora — quem está impedido, pelas partes. A faixa
 * decide quem está longe da linha; os outros e a linha pela pose.
 */
export function fotografar(m, t, idToque) {
  limparMemo();
  const lado = m.ataca[t], tol = IMPEDIMENTO.tolerancia;
  // o limite de baixo da linha sem pose: o 2º maior limite de baixo da faixa dos adversários (com a bola e o meio)
  let a1 = -Infinity, a2 = -Infinity;
  for (const o of m.jogadores) {
    if (o.time === t || o.papel === 'marcador') continue;
    const a = o.x * lado + faixa(m, o)[0];
    if (a > a1) { a2 = a1; a1 = a; } else if (a > a2) a2 = a;
  }
  const lLo = Math.max(a2, m.bola.p.x * lado + BOLA.raio, 0);
  // alguém do time pode estar impedido (a faixa passa da linha mais baixa)? Senão, nenhuma pose
  let perto = false;
  for (const j of m.jogadores) {
    if (j.time !== t || j.id === idToque || j.papel === 'marcador') continue;
    if (j.x * lado + faixa(m, j)[1] > lLo + tol) { perto = true; break; }
  }
  const ids = [];
  let partes = null;
  if (!perto) linhaPeloCentro(m, t, _l);
  else {
    linhaPelasPartes(m, t, _l);
    for (const j of m.jogadores) {
      if (j.time !== t || j.id === idToque || j.papel === 'marcador') continue;
      const uc = j.x * lado, f = faixa(m, j);
      if (uc + f[1] <= _l.u + tol) continue;
      const v = parteMemo(m, j, lado);
      if (v.u > _l.u + tol) {
        ids.push(j.id);
        partes ??= { def: _l.parte, atac: {} };
        partes.atac[j.id] = [v.x, v.y, v.z, v.junta];
      }
    }
  }
  m.partida.imped = { time: t, ids, tick: m.tick, linhaX: _l.x, por: idToque, defensor: _l.defensor, exata: perto, partes };
  return m.partida.imped;
}

const _toques = [];
/**
 * Regra do impedimento no fim do passo (partida.js regrasPartida, com a bola rolando). Lê quem tocou a bola neste
 * passo (o dono — no pé ou na mão —, os eventos de passe/chute, bola no corpo e defesa do goleiro) e:
 *  1) se um impedido da foto tocou: devolve a infração {id, time, x, z, linhaX, tick, por, defensor, parteAtac ([x, y, z,
 *     junta] da parte do impedido que passou da linha), parteDef (a do penúltimo, ou null: a linha era a bola ou o meio)}
 *     (não mexe em nada);
 *  2) jogada deliberada do adversário (não a defesa nem a bola no corpo): zera a foto;
 *  3) recomeço sem impedimento (tiro de meta, lateral, escanteio) neste passo: zera e não fotografa;
 *  4) jogada/toque de alguém (deliberado): nova foto para o time dele.
 * Devolve null sem infração.
 */
export function regraImpedimento(m) {
  // Modo Livre (livre.js): não há impedimento — nenhuma foto, nenhuma infração
  if (m.livre) { m.partida.imped = null; return null; }
  const p = m.partida;
  _toques.length = 0;
  let direto = false;
  const dono = m.naMao ?? m.posse;
  if (dono != null) _toques.push(dono, 1);
  for (const e of m.eventos) {
    if (e.tipo === 'passe' || e.tipo === 'chute' || e.tipo === 'roubada') _toques.push(e.id, 1);
    else if (e.tipo === 'bateuCorpo') _toques.push(e.id, 0);
    else if (e.tipo === 'defesa') _toques.push(e.id, 2);
    else if (e.tipo === 'cobranca' && SEM_IMPEDIMENTO.has(e.parada)) direto = true;
  }
  const im = p.imped;
  if (im) {
    for (let k = 0; k < _toques.length; k += 2) {
      const id = _toques[k];
      if (!im.ids.includes(id)) continue;
      const j = jogadorPorId(m, id);
      if (!j || j.time !== im.time) continue;
      const pa = im.partes;
      return { id, time: im.time, x: m.bola.p.x, z: m.bola.p.z, linhaX: im.linhaX, tick: im.tick, por: im.por, defensor: im.defensor ?? null,
        parteAtac: pa?.atac[id] ?? null, parteDef: pa?.def ?? null };
    }
    for (let k = 0; k < _toques.length; k += 2) {
      if (_toques[k + 1] !== 1) continue;
      const j = jogadorPorId(m, _toques[k]);
      if (j && j.time !== im.time) { p.imped = null; break; }
    }
  }
  if (direto) { p.imped = null; return null; }
  // nova foto: a jogada deliberada mais recente do passo (o evento de passe/chute vale mais que o dono, que é o
  // mesmo jogador ou o recebedor — o recebedor também "toca" a bola)
  for (let k = _toques.length - 2; k >= 0; k -= 2) {
    if (_toques[k + 1] !== 1) continue;
    const j = jogadorPorId(m, _toques[k]);
    if (j) fotografar(m, j.time, j.id);
    break;
  }
  return null;
}
