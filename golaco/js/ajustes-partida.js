// O tempo de jogo e a dificuldade da partida (item 33 da FILA; dono, 17/10: "editar o TEMPO de jogo e a DIFICULDADE (na
// pausa/antes do jogo e vindo do TM pelo pedido)"; contrato "Tempo de jogo e dificuldade" no CONTRATOS.md). PURO: sem DOM e
// sem three.js; importa o config.js e o tatica.js (só LÊ o mundo) e FICA FORA do fecho do hash (só a página o lê: main.js, e o
// teste-ponte-tm). A conta que mexe no mundo mora no partida.js (mudarDuracao, definirDificuldade); aqui ficam a leitura do
// pedido do Total Match, os ciclos da pausa, os textos e o resultado que volta ao TM.
import { PARTIDA, DIFICULDADE, PASSO } from './config.js';
import { contraPessoa } from './tatica.js';

/** As durações (minutos REAIS por tempo) que a pessoa escolhe; o padrão (4) entre elas. */
export const DURACOES = PARTIDA.duracoes;
/** Os níveis, do mais fácil ao mais difícil (os 4 do Total Match). */
export const NIVEIS = DIFICULDADE.niveis;
export const NOME_NIVEL = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil', lenda: 'Lenda' };

/** A duração da lista (3, 4, 5, 6, 8, 10) ou null. */
export function minutosValidos(v) { return typeof v === 'number' && DURACOES.includes(v) ? v : null; }
/** O nível ('facil' | 'normal' | 'dificil' | 'lenda') ou null. */
export function nivelValido(v) { return typeof v === 'string' && NIVEIS.includes(v) ? v : null; }

/**
 * Os ajustes que o pedido do Total Match manda (partida.minutosPorTempo, partida.dificuldade, partida.ajustesFixos):
 * {minutosPorTempo | null, dificuldade | null, fixos}. Fora da lista = null (a página usa o padrão). No online (modo 'online')
 * nunca há dificuldade (duas pessoas): só a duração, a do anfitrião (o mesmo pedido nos dois aparelhos).
 */
export function ajustesDoPedido(pedido) {
  const p = pedido && typeof pedido === 'object' ? pedido.partida : null;
  if (!p || typeof p !== 'object') return { minutosPorTempo: null, dificuldade: null, fixos: false };
  const online = pedido.modo === 'online';
  return {
    minutosPorTempo: minutosValidos(p.minutosPorTempo),
    dificuldade: online ? null : nivelValido(p.dificuldade),
    fixos: !!p.ajustesFixos,
  };
}

/**
 * O pedido do Total Match marca a partida como clássico (partida.classico === true; item 35 — a partida pegada, config.js
 * CLASSICO)? Vale também no online: o pedido do anfitrião, o mesmo objeto nos dois aparelhos. Fora do ajustesDoPedido de
 * propósito (o objeto dele é comparado inteiro no teste-ponte-tm P12).
 */
export function classicoDoPedido(pedido) {
  const p = pedido && typeof pedido === 'object' ? pedido.partida : null;
  return !!(p && typeof p === 'object' && p.classico === true);
}

/**
 * O pedido do Total Match esconde as notas (partida.notasOcultas === true; o Modo Leilão com o "Overall escondido", PR 6 do
 * TM)? Só a TELA muda: a tela antes do jogo e o Editar time sem a nota, os números da carta e o GERAL; a simulação, o hash e o
 * resultado não mudam. Vale também no online (o pedido do anfitrião, o mesmo nos dois aparelhos).
 */
export function notasOcultasDoPedido(pedido) {
  const p = pedido && typeof pedido === 'object' ? pedido.partida : null;
  return !!(p && typeof p === 'object' && p.notasOcultas === true);
}

/**
 * O mata-mata do pedido do Total Match (itens 36 e 37; partida.mataMata): o jogo que não pode acabar empatado — o empate vai à
 * prorrogação e aos pênaltis no 3D. {diferenca (inteiro: o empate que continua é casa − fora === diferenca; 0 no jogo único, o
 * agregado na volta), prorrogacao (false: direto aos pênaltis — o modo do TM que não tem prorrogação), fora? (o gol fora da
 * volta: o empate só continua com o visitante com esses gols)} ou null (sem: o 3D cuida dos 90 minutos, como antes). Na partida e
 * no online (o Online de salas do TM manda direto aos pênaltis: os dois aparelhos com o mesmo pedido do anfitrião; o Online 3D,
 * amistoso, e o par do Modo Leilão, com o gol de ouro simulado pelo TM, não mandam); nunca nos Pênaltis nem no Livre.
 */
export function mataMataDoPedido(pedido) {
  const p = pedido && typeof pedido === 'object' ? pedido.partida : null;
  if (!p || typeof p !== 'object' || pedido.modo === 'penaltis' || pedido.modo === 'livre') return null;
  const mm = p.mataMata;
  if (mm === true) return { diferenca: 0, prorrogacao: true };
  if (!mm || typeof mm !== 'object') return null;
  const d = mm.diferenca ?? 0, f = mm.fora;
  if (!Number.isInteger(d) || Math.abs(d) > 30) return null;
  // (o gol fora da volta: o empate só continua com o visitante com `fora` gols — partida.js empateContinua)
  if (f != null && (!Number.isInteger(f) || f < 0 || f > 30)) return null;
  return f != null ? { diferenca: d, prorrogacao: mm.prorrogacao !== false, fora: f } : { diferenca: d, prorrogacao: mm.prorrogacao !== false };
}

/** O ciclo da pausa: 3 → 4 → 5 → 6 → 8 → 10 → 3. Um valor fora da lista (o ?min dos testes) vai à menor opção maior que ele. */
export function proximaDuracao(min) {
  const k = DURACOES.indexOf(min);
  if (k >= 0) return DURACOES[(k + 1) % DURACOES.length];
  return DURACOES.find(d => d > min) ?? DURACOES[0];
}
/** O ciclo da pausa: Fácil → Normal → Difícil → Lenda → Fácil. */
export function proximoNivel(n) {
  const k = NIVEIS.indexOf(n);
  return NIVEIS[(k + 1) % NIVEIS.length];
}
/** O ciclo para trás (o ‹ do botão): 10 → 8 → … → 3 → 10; fora da lista, a maior opção menor que ele. */
export function duracaoAnterior(min) {
  const k = DURACOES.indexOf(min);
  if (k >= 0) return DURACOES[(k + DURACOES.length - 1) % DURACOES.length];
  return [...DURACOES].reverse().find(d => d < min) ?? DURACOES[DURACOES.length - 1];
}
/** O ciclo para trás: Lenda → Difícil → Normal → Fácil → Lenda. */
export function nivelAnterior(n) {
  const k = NIVEIS.indexOf(n);
  return NIVEIS[(Math.max(0, k) + NIVEIS.length - 1) % NIVEIS.length];
}
/** O mais fácil dos dois níveis (o que vai ao resultado do TM: a dificuldade mais fácil usada na partida). */
export function maisFacil(a, b) {
  const ka = NIVEIS.indexOf(a), kb = NIVEIS.indexOf(b);
  if (ka < 0) return kb < 0 ? null : b;
  if (kb < 0) return a;
  return ka <= kb ? a : b;
}

/**
 * O nível que o passo que ACABOU de rodar usou contra a pessoa, ou null: só na partida (não no online, no Livre nem nos
 * Pênaltis), com UMA pessoa jogando de verdade contra a IA (contraPessoa do time da IA: a entrada sem a marca da IA — o Simular
 * o resto e a demo não contam — e o travado do TM em campo). A página chama depois de cada passo e guarda o mais fácil
 * (`maisFacil`): um nível só atravessado no ciclo da pausa, sem nenhum passo jogado nele, não conta (revisão do item 33, A3).
 */
export function nivelDoPasso(m) {
  if (!m?.partida || m.modo !== 'partida' || m.online || m.livre || m.disputa || m.humanos?.length !== 1) return null;
  return contraPessoa(m, 1 - m.humanos[0]) ? (m.dificuldade ?? 'normal') : null;
}

const num = v => String(Math.round(v * 100) / 100).replace('.', ',');
/** "2 × 4 min" (a curta da pausa e do celular). */
export function textoDuracao(min) { return `2 × ${num(min)} min`; }
/** "Normal" (o nome do nível). */
export function textoNivel(n) { return NOME_NIVEL[n] ?? NOME_NIVEL.normal; }

/**
 * O resultado ao Total Match com os 2 campos do item 33 (opcionais; o TM lê os dois desde o item 118): `dificuldade` = a MAIS
 * FÁCIL em que a pessoa JOGOU pelo menos um passo (a.maisFacil, nivelDoPasso) e `minutosPorTempo` = a duração no apito (pelo
 * mundo). Sem nenhum passo jogado pela pessoa (o Simular o resto desde o começo: a IA × IA, onde a dificuldade não age) o campo
 * `dificuldade` NÃO vai — o TM fica com o nível do modo (a Batalha paga o dela; o Rivais e a Champions, ×1). Até o item 118 ia
 * 'normal', e a Batalha Craque Mundial ou Lendário pagava o Profissional. Só na partida (não no Livre nem nos Pênaltis) e nunca
 * no online (sem dificuldade). Devolve um objeto novo (r fica como está).
 */
export function resultadoComAjustes(r, a, m) {
  if (!r || typeof r !== 'object' || !m?.partida || m.modo !== 'partida') return r;
  const o = { ...r };
  const min = m.partida.ticksPorTempo * PASSO / 60;
  o.minutosPorTempo = Math.round(min * 1000) / 1000;
  const nv = nivelValido(a?.maisFacil);
  if (!m.online && m.humanos?.length === 1 && nv) o.dificuldade = nv;
  return o;
}
