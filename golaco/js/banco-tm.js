// O jogador do Total Match que começa no BANCO (item 38 da FILA; o Rumo ao Estrelato "entra": o técnico do TM diz em que
// minuto ele entra). Contrato "Ponte com o Total Match", parte "O Rumo ao Estrelato no banco". Puro: sem three.js nem DOM.
//
// O pedido do TM traz `controle: {tmId, entraMin}` e o tm-times.js devolve `banco: {id, minuto}` (o jogador fica no banco do
// elenco; a trava não liga). Aqui:
//  - prepararBanco(m, banco): a trava "só o meu jogador" já aponta para ele (m.trava e m.controlado do time do humano = o id
//    dele, que ainda não está em m.jogadores) — como o travado expulso: ninguém do time recebe a entrada da pessoa e o time
//    inteiro joga com a IA. A entrada que a página manda enquanto ele está no banco é a ENTRADA_BANCO (com a marca `ia`: a
//    partida é IA × IA até ele entrar — tatica.js pessoaJoga; a dificuldade e o "só contra a pessoa" não valem sem ninguém
//    jogando);
//  - acaoBanco(m, b): no passo em que o relógio do placar chega ao minuto do roteiro (minutoDeJogo ≥ minuto), a substituição
//    pelo CAMINHO DO EDITOR — rascunhoDe → tocar(quem sai) → tocar(ele) → edicaoDe (escalacao.js, as mesmas funções do Editar
//    time) — vai na fila do passo; o escalacao.js a aplica na PRÓXIMA PARADA (Regra 3: bola fora, falta, gol, intervalo).
//    Quem sai: o titular em campo mais parecido com ele (a mesma posição, senão a mesma função, senão qualquer um de linha; o
//    goleiro só pelo goleiro), o de menor nível — o "no lugar do titular mais fraco da sua posição" do Rumo ao Estrelato;
//  - depoisDoPassoBanco(m, b, eventos): o evento `substituicao` em que ele entra liga o controle (assumirControle: a trava já é
//    dele) e guarda o minuto da entrada; a substituição desfeita (quem saía foi expulso antes da parada) ou recusada volta a
//    procurar outro na próxima volta (até 3 recusas: depois, ele não entra).
// A partida sem o `banco` não passa por nada daqui (o mundo e o hash de sempre).
import { jogadorPorId } from './sim.js';
import { assumirControle } from './acoes.js';
import { minutoDeJogo } from './partida.js';
import { rascunhoDe, tocar, edicaoDe, validarEdicao } from './escalacao.js';
import { fichaDe } from './elenco.js';

/** A entrada da pessoa enquanto ela está no banco: nenhuma, com a marca `ia` (IA × IA até ela entrar). */
export const ENTRADA_BANCO = Object.freeze({ x: 0, z: 0, botoes: 0, ia: true });
/** Quantas recusas da substituição até desistir (o limite de trocas, a edição velha). */
const RECUSAS_MAX = 3;

const FUNCAO = pos => (pos === 'GOL' ? 'GOL' : pos === 'ZAG' ? 'ZAG' : ['LD', 'LE', 'ADD', 'ADE'].includes(pos) ? 'LAT'
  : ['VOL', 'MC', 'MEI'].includes(pos) ? 'MEI' : ['MD', 'ME', 'PD', 'PE'].includes(pos) ? 'PON' : 'ATA');

/**
 * Liga o banco num mundo NOVO da partida (tick 0; o mundo é recriado a cada partida da página): a trava e o controlado do time
 * do humano apontam para quem está no banco. Devolve o estado do banco (null sem ele):
 * {id, minuto, time, fase: 'banco' | 'fila' | 'campo' | 'fora', sai, recusas, entrouMin, entrouTick}.
 */
export function prepararBanco(m, banco) {
  if (!banco || banco.id == null || !m?.partida || !m.times) return null;
  const h = m.timeHumano ?? 0;
  if (jogadorPorId(m, banco.id)) return null;           // (já em campo: o travado de sempre)
  const antes = jogadorPorId(m, m.controlado?.[h]);
  if (antes && antes.papel === 'humano') antes.papel = 'ia';
  m.trava = { [h]: banco.id };
  m.controlado[h] = banco.id;
  return { id: banco.id, minuto: banco.minuto, time: h, fase: 'banco', sai: null, recusas: 0, entrouMin: null, entrouTick: null };
}

/** Ele ainda não entrou (a página manda a ENTRADA_BANCO e mostra "No banco")? */
export function noBanco(b) { return !!b && b.fase !== 'campo'; }

/** Quem sai para ele entrar: o titular em campo mais parecido (posição → função → qualquer um de linha), o de menor nível. */
export function quemSai(m, b) {
  const s = m.times?.[b.time];
  if (!s) return null;
  const eu = fichaDe(b.id), posEu = eu?.pos ?? 'MC', gol = posEu === 'GOL';
  const fora = new Set([...(s.expulsos ?? []), ...(s.pendente?.substituicoes ?? []).map(p => p.sai)]);
  let mel = null, mc = Infinity;
  for (const id of Object.values(s.vagas)) {
    if (fora.has(id) || !jogadorPorId(m, id)) continue;
    const f = fichaDe(id), pos = f?.pos ?? 'MC';
    if ((pos === 'GOL') !== gol) continue;
    const nivel = Number.isFinite(+f?.ovrTM) ? +f.ovrTM : Number.isFinite(+f?.nivel) ? +f.nivel : 70;
    const c = (pos === posEu ? 0 : FUNCAO(pos) === FUNCAO(posEu) ? 1000 : 2000) + nivel * 2 + id / 1e5;
    if (c < mc) { mc = c; mel = id; }
  }
  return mel;
}

/**
 * Antes do passo: a substituição que ele faz entrar (a edição 'editarTime', pelo caminho do Editar time) quando o relógio chega
 * ao minuto do roteiro; null no resto (e com o jogo parado no intervalo ou no fim).
 */
export function acaoBanco(m, b) {
  if (!b || b.fase !== 'banco' || !m.partida) return null;
  const est = m.partida.estado;
  if (est === 'fim' || est === 'intervalo') return null;
  if (minutoDeJogo(m) < b.minuto) return null;
  const s = m.times[b.time];
  const sai = quemSai(m, b);
  if (sai == null) { b.fase = 'fora'; return null; }
  let r = rascunhoDe(s, null, b.time);
  r = tocar(r, sai).rasc;
  const t2 = tocar(r, b.id);
  if (t2.evento?.tipo !== 'substituiu') { b.fase = 'fora'; return null; }
  const ed = edicaoDe(t2.rasc);
  if (!ed || !validarEdicao(s, ed).ok) { b.fase = 'fora'; return null; }
  b.fase = 'fila'; b.sai = sai;
  return ed;
}

/** Depois do passo: ele entrou (o controle liga), a troca foi recusada ou desfeita (procura de novo), ou nada. */
export function depoisDoPassoBanco(m, b, eventos) {
  if (!b || b.fase !== 'fila') return;
  for (const ev of eventos ?? []) {
    if (ev.tipo === 'substituicao' && ev.entra === b.id) {
      const j = jogadorPorId(m, b.id);
      if (j) assumirControle(m, b.time, j);
      b.fase = 'campo';
      b.entrouMin = Math.max(1, Math.min(90, minutoDeJogo(m) || 1));
      b.entrouTick = m.tick;
      return;
    }
    if (ev.tipo === 'edicaoRecusada' && ev.time === b.time) {
      b.recusas++;
      b.fase = b.recusas >= RECUSAS_MAX ? 'fora' : 'banco';
      b.sai = null;
      return;
    }
  }
  // a troca pendente sumiu sem ele entrar (quem saía foi expulso antes da parada): procura outro
  const pend = m.times[b.time]?.pendente;
  if (!jogadorPorId(m, b.id) && !(pend?.substituicoes ?? []).some(p => p.entra === b.id)) { b.fase = 'banco'; b.sai = null; }
}

/**
 * O resultado do TM com o banco: entrou → `jogador.entrou` (o minuto do placar em que entrou); não entrou → sem `jogador` e
 * com `banco: {entrou: false}` (a nota de quem não jogou não existe). Muda e devolve o mesmo objeto.
 */
export function resultadoComBanco(r, b) {
  if (!r || !b) return r;
  if (b.fase === 'campo') { if (r.jogador) r.jogador.entrou = b.entrouMin; }
  else { delete r.jogador; r.banco = { entrou: false }; }
  return r;
}
