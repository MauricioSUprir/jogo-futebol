// O mergulho do goleiro e o pulo do cabeceio PARAM no apito (item 72 da FILA). No intervalo e no fim o passoPartida só
// anda o tick (o mundo fica parado), mas a pose do mergulho (goleiro.js quadroMergulho) e a do pulo (cabeceio.js
// quadroPulo) andavam pelo `m.tick`: o goleiro que mergulhava no apito terminava a defesa no desenho com o corpo parado e
// voltava ao lugar do apito num quadro; quem pulava subia e descia parado. O molde é o carrinho (partida.js fimDoTempo grava
// o tick do apito no plano, `congela`; o quadro lê o menor dos dois). Só o desenho: a simulação não anda no intervalo nem no
// fim, e a saída do 2º tempo zera os planos (teleportar).
//   M1/P1 intervalo (como `?cenas=0`): o mergulho / o pulo em andamento no último tick do 1º tempo — a pose desenhada INTEIRA
//         parada durante o intervalo (nenhuma junta anda mais que 1 cm) e a saída do 2º tempo zera o plano, de pé;
//   M2/P2 o fim de jogo: o mesmo no último tick do 2º tempo (120 ticks de 'fim');
//   C1    a cópia das cenas (comemoracao.js copiaJogador: o intervalo, o fim, o cartão e a substituição) leva o plano SEM o
//         `congela` (a cena anda o resto no relógio dela) e não escreve no plano do mundo.
// Os estados vêm de uma partida da demo (sementes a partir de --semente; a 1ª que tiver os dois lances).
//   node tools/teste-congela-apito.mjs [--js <pasta js>] [--semente 1101]
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const JS = path.resolve(arg('--js', path.join(AQUI, '../js')));
const SEM0 = +arg('--semente', 1101);
const imp = f => import(pathToFileURL(path.join(JS, f)).href);

const P = await imp('partida.js');
const A = await imp('anim.js');
const SIM = await imp('sim.js');
const G = await imp('goleiro.js');
const CB = await imp('cabeceio.js');
const CO = await imp('comemoracao.js');

const linhas = [];
let falhas = 0;
const reg = (nome, medido, meta, ok) => { linhas.push([ok ? '✓' : '✗', nome, String(medido), meta]); if (!ok) falhas++; };
const f3 = v => (v == null || !Number.isFinite(v) ? String(v) : v.toFixed(3));
const NJ3 = A.NJ * 3;
const JP = A.J.pelve * 3;

/** O 1º estado de cada lance numa partida da demo: o goleiro no meio do mergulho (≥ 30 ticks até ficar de pé) e alguém no
 * ar no pulo do cabeceio (≥ 8 ticks até o fim do pulo), com a bola rolando. */
function acharLances() {
  const achados = { mergulho: null, pulo: null };
  for (let s = SEM0; s < SEM0 + 12 && !(achados.mergulho && achados.pulo); s++) {
    const m = P.criarPartida({ semente: s, minutosPorTempo: 4 });
    for (let i = 0; i < 30000 && !(achados.mergulho && achados.pulo); i++) {
      P.passoPartida(m, P.entradaDemoPartida(m));
      if (m.partida.estado !== 'jogo' || m.golTick != null) continue;
      for (const j of m.jogadores) {
        if (!achados.mergulho && j.posicao === 'GOL' && j.mergulho && G.mergulhoAtivo(j, m.tick) && j.mergulho.fim - m.tick >= 30
          && m.tick - j.mergulho.tick0 >= 3) achados.mergulho = { w: SIM.copiarMundo(m), id: j.id, sem: s, tick: m.tick };
        if (!achados.pulo && j.cab && j.cab.saiu && j.cab.h > 0 && CB.puloAtivo(j, m.tick) && m.tick > j.cab.td && j.cab.tf - m.tick >= 8)
          achados.pulo = { w: SIM.copiarMundo(m), id: j.id, sem: s, tick: m.tick };
      }
    }
  }
  return achados;
}

const porId = (w, id) => w.jogadores.find(j => j.id === id);

/** Apita no próximo passo (o fim do tempo sem acréscimo), anda `n` ticks parado e mede o quanto a pose de `id` andou. */
function apitar(base, id, tempo, n) {
  const w = SIM.copiarMundo(base), p = w.partida;
  if (tempo === 2) p.tempo = 2;
  p.acrescimo = 0; p.ticksPorTempo = w.tick + 1 - p.tick0Tempo;
  P.passoPartida(w, P.entradaDemoPartida(w));
  const j = porId(w, id);
  const estado = p.estado, tickApito = w.tick;
  // o plano no apito: com o `congela` = o tick do apito (a lógica de antes não o tem)
  const congela = { mergulho: j.mergulho ? j.mergulho.congela : null, cab: j.cab ? j.cab.congela : null };
  const p0 = Float32Array.from(A.pose(j, w));
  let mexeu = 0, k = 0, pelveMin = Infinity;
  for (; k < n; k++) {
    P.passoPartida(w, P.entradaDemoPartida(w));
    if (p.estado !== estado) break;
    const jj = porId(w, id);
    const o = A.pose(jj, w);
    pelveMin = Math.min(pelveMin, o[JP + 1]);
    for (let q = 0; q < NJ3; q += 3) mexeu = Math.max(mexeu, Math.hypot(o[q] - p0[q], o[q + 1] - p0[q + 1], o[q + 2] - p0[q + 2]));
  }
  return { w, j: porId(w, id), estado, tickApito, congela, ticks: k, mexeu, pelveMin };
}

const L = acharLances();
for (const [tipo, nome] of [['mergulho', 'M'], ['pulo', 'P']]) {
  const l = L[tipo];
  if (!l) { reg(`${nome}0 um ${tipo} em andamento na demo`, 'não achado', 'existe', false); continue; }
  const plano = tipo === 'mergulho' ? 'mergulho' : 'cab';
  // intervalo: parado o intervalo inteiro e a saída do 2º tempo zera o plano
  const r = apitar(l.w, l.id, 1, 2000);
  const congelou = r.estado === 'intervalo' && r.congela[plano] === r.tickApito;
  // a saída do 2º tempo (o intervalo acabou dentro dos 2000 ticks): o plano zerado e, 1 passo depois, de pé
  const saiu = r.w.partida.tempo === 2 && r.w.partida.estado !== 'intervalo';
  const zerou = saiu && r.j[plano] == null;
  P.passoPartida(r.w, P.entradaDemoPartida(r.w));
  const pel = A.pose(porId(r.w, l.id), r.w)[JP + 1];
  // (10/12, #675) "de pé" pela régua do MESMO instante: na saída todos estão parados ou dando o 1º passo, e a pelve do 1º passo
  // desce (o jogador do pulo achado com a E2/E3 deu 0,842 no passo 1, 0,867 no 2 e 0,932 no 15; os outros 22, de 0,845 a 0,943)
  // — no 1º passo a pelve dele é a mais baixa dos 22, e na passada ela oscila de ~0,66 a ~0,95 —; o que o item protege é o plano
  // zerado e o corpo FORA do agachado do pouso (~0,6–0,7 no 1º passo depois do apito): a régua é 0,80 (antes 0,85, a altura de
  // quem está parado)
  const outros = r.w.jogadores.filter(o => o.id !== l.id && o.posicao !== 'GOL').map(o => A.pose(o, r.w)[JP + 1]).sort((a, b) => a - b);
  const dePe = 0.80;
  reg(`${nome}1 intervalo: o ${tipo} no último tick do 1º tempo — a pose desenhada parada (congela); a saída do 2º tempo zera o plano`,
    `semente ${l.sem}, tick ${l.tick}; no apito ${congelou ? 'congelado' : 'NÃO'}; ${r.ticks} ticks de intervalo, a pose andou ${f3(r.mexeu)} m; saída: ${zerou ? 'zerou' : 'NÃO zerou'} (pelve depois ${f3(pel)}; os outros de linha ${f3(outros[0])}–${f3(outros[outros.length - 1])})`,
    'congelado; ≥ 60 ticks; ≤ 0,010 m; zerou; pelve ≥ 0,80 (fora do agachado do pouso)', congelou && r.ticks >= 60 && r.mexeu <= 0.01 && zerou && pel >= dePe);
  // fim de jogo
  const f = apitar(l.w, l.id, 2, 120);
  reg(`${nome}2 fim de jogo: o ${tipo} no último tick do 2º tempo — a pose desenhada parada`,
    `estado ${f.estado}; ${f.ticks} ticks, a pose andou ${f3(f.mexeu)} m`, "'fim'; 120 ticks; ≤ 0,010 m",
    f.estado === 'fim' && f.ticks >= 120 && f.mexeu <= 0.01);
}

// C1: a cópia das cenas sem o `congela` (a cena anda o resto no relógio dela), sem escrever no plano do mundo
{
  const casos = [];
  for (const [tipo, plano] of [['mergulho', 'mergulho'], ['pulo', 'cab']]) {
    const l = L[tipo];
    if (!l) continue;
    const r = apitar(l.w, l.id, 1, 0);
    const c = CO.copiaJogador(r.j);
    casos.push({ tipo, ok: c[plano] != null && c[plano].congela == null && r.j[plano] && r.j[plano].congela != null });
  }
  reg('C1 a cópia das cenas (copiaJogador) leva o mergulho e o pulo sem o congela; o plano do mundo fica com ele',
    casos.map(c => `${c.tipo} ${c.ok ? 'ok' : 'NÃO'}`).join(' · ') || 'sem casos', 'os dois ok', casos.length === 2 && casos.every(c => c.ok));
}

const larg = [1, 2, 3].map(c => Math.min(90, Math.max(...linhas.map(l => String(l[c]).length))));
console.log(linhas.map(l => `${l[0]} ${String(l[1]).padEnd(larg[0])} | ${String(l[2]).padEnd(larg[1])} | ${l[3]}`).join('\n'));
console.log(falhas ? `\nteste-congela-apito: REPROVOU (${falhas})` : '\nteste-congela-apito: PASSOU');
process.exit(falhas ? 1 : 0);
