// teste-impedimento (Etapa 4): impedimento pela IFAB Regra 11 e acréscimos pela Regra 7.3.
//
// Metas:
//  A. Cenas montadas (impedimento.js regraImpedimento, a regra pura): posição de impedimento na jogada do
//     companheiro e infração quando o impedido toca a bola; NÃO é impedimento: na mesma linha (tolerância),
//     atrás da bola, no próprio campo, recebendo direto de lateral, escanteio ou tiro de meta; É impedimento no
//     rebote de uma DEFESA do goleiro e no desvio no corpo de um adversário; a jogada deliberada do adversário
//     (domínio) zera; o impedido que não toca a bola não é marcado (o companheiro em condição recebe).
//  B. Recomeço: o impedimento vira tiro livre INDIRETO do outro time no ponto do toque; os adversários ficam a
//     ≥ 9,15 m até a cobrança (com 0,3 m de folga para o corpo), a cobrança sai em ≤ 8 s e é um passe (nunca um
//     chute a gol).
//  P. (item 57) as PARTES do corpo (Regra 11: cabeça, tronco, ombros, pernas e pés; braços e mãos não — "the upper boundary
//     of the arm is in line with the bottom of the armpit"), pela pose do jogo (anim.js pose) e o raio de cada junta (a conta
//     escrita AQUI, sem o impedimento.js): P1 o atacante com o CENTRO atrás do defensor e a parte da frente além da parte
//     dele → impedimento; P2 o atacante com o centro além e a parte atrás da do defensor de costas para a bola (o pé dele
//     estende a linha) → legal; P3 a parte da bola (o centro + o raio) é a linha → a parte do atacante entre o centro e a
//     frente da bola + a tolerância → legal; P4 o penúltimo escolhido pelas partes (o 2º pelo centro × o 1º pelas partes);
//     P5 o braço e a mão não contam, o ombro conta (a pose sintética na função pura); P6 o evento da infração leva os pontos
//     das partes (o do impedido além da linha, o do defensor na linha). Reprovam na versão pelo centro.
//  C. Partidas inteiras IA × IA (6 sementes): um ÁRBITRO INDEPENDENTE, escrito aqui sem usar impedimento.js
//     (foto em cada passe/chute e enquanto alguém tem a bola; infração no toque; PELAS PARTES de todos — a pose de cada um
//     em cada foto, sem a faixa que o jogo usa para poupar poses), marca exatamente os mesmos impedimentos que o jogo (mesmo
//     tick e mesmo jogador); ≥ 1 impedimento na amostra; e a FOTO do jogo de cada passo (a lista de impedidos) é a do
//     árbitro em todas (≥ 1000 fotos: a faixa do jogo nunca decide errado). Informativo: em quantas fotos o árbitro PELO
//     CENTRO teria outra lista (o que mudou de decisão).
//  E1. O DEFENSOR da linha que vai no evento do impedimento (o desenho da cena semiautomática do replay) é o penúltimo
//     adversário do árbitro independente (pelas partes) na foto em 100% dos impedimentos dessas partidas (sem foto de linha
//     na bola ou no meio: null nos dois). Na versão sem o campo (antes de 12/10) reprova.
//  D. Acréscimos: anunciados no fim do tempo regulamentar (1º tempo 1–5 min, 2º tempo 3–10 min), o tempo acaba
//     exatamente depois deles, o placar fica em 45/90 com "+N" (acrescimoDeJogo) e a mesma semente dá os mesmos
//     acréscimos.
//
//   node tools/teste-impedimento.mjs              (lógica do repositório)
//   node tools/teste-impedimento.mjs --js <pasta> (outra cópia da lógica; a publicada antes da Etapa 4 → REPROVA; a de antes
//                                                  do item 57, pelo centro → REPROVA em P e C)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const JS = path.resolve(arg('--js', path.join(AQUI, '../js')));
const imp = f => import(pathToFileURL(path.join(JS, f)).href);
const linhas = [['teste', 'medido', 'meta', 'resultado']];
let falhas = 0;
const reg = (nome, medido, meta, ok) => { linhas.push([nome, medido, meta, ok ? 'PASSOU' : 'REPROVOU']); if (!ok) falhas++; };
function fim() {
  const larg = linhas[0].map((_, c) => Math.max(...linhas.map(l => String(l[c]).length)));
  console.log(linhas.map(l => l.map((x, c) => String(x).padEnd(larg[c])).join(' | ')).join('\n'));
  console.log(falhas ? `\nteste-impedimento: REPROVOU (${falhas})` : '\nteste-impedimento: PASSOU');
  process.exit(falhas ? 1 : 0);
}
if (!fs.existsSync(path.join(JS, 'impedimento.js')) || !fs.existsSync(path.join(JS, 'partida.js'))) {
  reg('a regra do impedimento existe (impedimento.js)', 'não existe nesta lógica', 'impedimento.js', false);
  fim();
}
const P = await imp('partida.js');
const I = await imp('impedimento.js');
const AN = await imp('anim.js');
const { PARTIDA, CAMPO, BOLA } = await imp('config.js');
const PASSO = 1 / 60;

// as PARTES que contam (Regra 11), escritas aqui (independentes do impedimento.js): cabeça, tronco, ombros, pernas e pés; o
// raio de cada junta = o maior segmento dela sem o braço (anim.js SEGMENTOS) e o da cabeça
const VALE = ['pelve', 'lombar', 'peito', 'pescoco', 'cabeca', 'ombroE', 'ombroD', 'quadrilE', 'quadrilD', 'joelhoE', 'joelhoD',
  'tornozeloE', 'tornozeloD', 'pontaE', 'pontaD'].map(n => AN.J[n]);
const SO_BRACO = new Set(['cotoveloE', 'cotoveloD', 'maoE', 'maoD'].map(n => AN.J[n]));
const RAIO = new Array(AN.NJ).fill(0);
for (const [a, b, ra, rb] of AN.SEGMENTOS) { if (SO_BRACO.has(a) || SO_BRACO.has(b)) continue; RAIO[a] = Math.max(RAIO[a], ra); RAIO[b] = Math.max(RAIO[b], rb); }
RAIO[AN.J.cabeca] = Math.max(RAIO[AN.J.cabeca], AN.RAIO_CABECA);
const _pz = new Float32Array(AN.NJ * 3);
/** u (= x·lado) da parte que conta mais adiantada de j agora, pela pose do jogo. */
function parteU(m, j, lado) {
  AN.pose(j, m, _pz);
  let u = -Infinity;
  for (const k of VALE) u = Math.max(u, _pz[k * 3] * lado + RAIO[k]);
  return u;
}

// ------------------------------------------------------------------ A. cenas montadas
// O time 0 ataca para +x. Defesa (time 1): goleiro em 50, o penúltimo em `linha`, o resto atrás dele (x menor).
// Ataque (time 0): o passador P, o atacante A, o companheiro B; o resto no próprio campo.
function cena({ linha = 30, p = 10, a = 35, b = 25, bola = null, adv = null } = {}) {
  const m = P.criarPartida({ semente: 1 });
  m.partida.estado = 'jogo'; m.parada = null; m.golTick = null; m.foraDesde = null; m.voo = null; m.naMao = null;
  const t0 = m.jogadores.filter(j => j.time === 0), t1 = m.jogadores.filter(j => j.time === 1);
  const gk1 = t1.find(j => j.posicao === 'GOL'), def = t1.filter(j => j !== gk1);
  const tp = (j, x, z) => P.teleportar(j, x, z, j.time === 0 ? 0 : Math.PI);
  tp(gk1, 50, 0);
  def.forEach((j, k) => tp(j, k === 0 ? linha : linha - 4 - k, -20 + k * 4));
  if (adv) adv(def);
  const linhaT0 = t0.filter(j => j.posicao !== 'GOL');
  const [JP, JA, JB, ...resto] = linhaT0;
  tp(JP, p, 0); tp(JA, a, 5); tp(JB, b, -5);
  resto.forEach((j, k) => tp(j, -20 - k, -15 + k * 3));
  tp(t0.find(j => j.posicao === 'GOL'), -50, 0);
  m.bola.p.x = bola ?? p; m.bola.p.z = 0;
  m.posse = JP.id; m.eventos = [];
  m.partida.imped = null;
  return { m, P: JP, A: JA, B: JB, D: def[0], G: gk1 };
}
/** Passo da regra pura com estes eventos e este dono. */
function regra(m, eventos, dono) {
  m.eventos = eventos; m.posse = dono ?? null; m.naMao = null;
  return I.regraImpedimento(m);
}
const casos = [];
const caso = (nome, ok, det = '') => casos.push({ nome, ok, det });
{ // impedido na jogada e infração no toque
  const c = cena();
  regra(c.m, [{ tipo: 'passe', id: c.P.id }], null);
  const ids = c.m.partida.imped?.ids ?? [];
  caso('A em impedimento na jogada (35 m × linha 30)', ids.includes(c.A.id) && !ids.includes(c.B.id), `ids ${ids}`);
  const off = regra(c.m, [], c.A.id);
  caso('o impedido toca a bola → infração', off && off.id === c.A.id && off.time === 0, JSON.stringify(off));
}
{ // na mesma linha: a parte do atacante 5 cm além da do defensor (desde o item 57, pelas partes)
  const c = cena({ a: 30 });
  const ext = parteU(c.m, c.A, 1) - c.A.x, uD = parteU(c.m, c.D, 1);
  P.teleportar(c.A, uD + 0.05 - ext, 5, 0);
  regra(c.m, [{ tipo: 'passe', id: c.P.id }], null);
  caso('na mesma linha (a parte +5 cm) não é impedimento', !(c.m.partida.imped?.ids ?? []).includes(c.A.id), `partes ${parteU(c.m, c.A, 1).toFixed(3)} × ${uD.toFixed(3)}`);
}
{ // atrás da bola
  const c = cena({ p: 36, a: 35, bola: 36 });
  regra(c.m, [{ tipo: 'passe', id: c.P.id }], null);
  caso('atrás da bola não é impedimento', !(c.m.partida.imped?.ids ?? []).includes(c.A.id));
}
{ // no próprio campo (a defesa adiantada no campo do atacante)
  const c = cena({ linha: -10, p: -20, a: -5, b: -25, bola: -20 });
  regra(c.m, [{ tipo: 'passe', id: c.P.id }], null);
  caso('no próprio campo não é impedimento', !(c.m.partida.imped?.ids ?? []).includes(c.A.id));
}
for (const tipo of ['lateral', 'escanteio', 'tiroDeMeta']) {
  const c = cena();
  regra(c.m, [{ tipo: 'passe', id: c.P.id }, { tipo: 'cobranca', parada: tipo, id: c.P.id }], null);
  const off = regra(c.m, [], c.A.id);
  caso(`recebendo direto de ${tipo} não é impedimento`, !off);
}
{ // rebote da defesa do goleiro
  const c = cena();
  regra(c.m, [{ tipo: 'chute', id: c.P.id }], null);
  regra(c.m, [{ tipo: 'defesa', id: c.G.id, modo: 'espalmada' }], null);
  const off = regra(c.m, [], c.A.id);
  caso('rebote da defesa do goleiro → impedimento', off && off.id === c.A.id);
}
{ // desvio no corpo do adversário
  const c = cena();
  regra(c.m, [{ tipo: 'passe', id: c.P.id }], null);
  regra(c.m, [{ tipo: 'bateuCorpo', id: c.D.id }], null);
  const off = regra(c.m, [], c.A.id);
  caso('desvio no corpo do adversário → impedimento', off && off.id === c.A.id);
}
{ // jogada deliberada do adversário zera
  const c = cena();
  regra(c.m, [{ tipo: 'passe', id: c.P.id }], null);
  regra(c.m, [], c.D.id);              // o zagueiro domina
  regra(c.m, [{ tipo: 'passe', id: c.D.id }], null); // e erra o passe
  const off = regra(c.m, [], c.A.id);
  caso('jogada deliberada do adversário zera o impedimento', !off);
}
{ // impedido que não toca: o companheiro em condição recebe
  const c = cena();
  regra(c.m, [{ tipo: 'passe', id: c.P.id }], null);
  const off = regra(c.m, [], c.B.id);
  caso('o impedido não toca, o companheiro em condição recebe → segue', !off);
}
{ // o goleiro conta como adversário: só ele atrás de A → A está impedido (penúltimo = zagueiro em 30)
  const c = cena({ linha: 30, a: 45 });
  regra(c.m, [{ tipo: 'passe', id: c.P.id }], null);
  caso('o penúltimo adversário (o goleiro conta) faz a linha', (c.m.partida.imped?.ids ?? []).includes(c.A.id));
}
// ------------------------------------------------------------------ P. as partes do corpo (item 57)
const casosP = [];
const casoP = (nome, ok, det = '') => casosP.push({ nome, ok: !!ok, det });
const f3 = v => (Number.isFinite(v) ? v.toFixed(3) : String(v));
const idsDe = m => m.partida.imped?.ids ?? [];
{ // P1: o centro do atacante na "mesma linha" (+6 cm), de lado (o ombro à frente); o defensor de frente para ele (as costas)
  const c = cena();
  P.teleportar(c.D, 30, 2, Math.PI); P.teleportar(c.A, 30.06, 4, Math.PI / 2);
  const uA = parteU(c.m, c.A, 1), uD = parteU(c.m, c.D, 1);
  regra(c.m, [{ tipo: 'passe', id: c.P.id }], null);
  casoP('P1 o centro na mesma linha, a parte além da do defensor → impedimento', uA > uD + 0.1 && idsDe(c.m).includes(c.A.id),
    `centro +0,06 · partes ${f3(uA)} × ${f3(uD)} · ids ${idsDe(c.m)}`);
}
{ // P2: o centro do atacante 15 cm além (de costas para o gol); o defensor correndo para o próprio gol (o joelho à frente)
  const c = cena();
  P.teleportar(c.D, 30, 2, 0); P.teleportar(c.A, 30.15, 4, Math.PI);
  const uA = parteU(c.m, c.A, 1), uD = parteU(c.m, c.D, 1);
  regra(c.m, [{ tipo: 'passe', id: c.P.id }], null);
  casoP('P2 o centro além, a parte atrás da do defensor (ele estende a linha) → legal', uA <= uD + 0.1 && !idsDe(c.m).includes(c.A.id),
    `centro +0,15 · partes ${f3(uA)} × ${f3(uD)} · ids ${idsDe(c.m)}`);
}
{ // P3: a linha é a PARTE da bola (o centro + o raio): a defesa funda (20), a bola no passador em 30; a parte do atacante a
  // 30 + raio + tolerância ∓ 1 cm (de frente para o próprio campo)
  const ext = (() => { const c = cena({ linha: 20, p: 30, bola: 30, a: 25 }); P.teleportar(c.A, 25, 4, Math.PI); return parteU(c.m, c.A, 1) - 25; })();
  const r = {};
  for (const [nome, d] of [['antes', -0.01], ['depois', 0.01]]) {
    const c = cena({ linha: 20, p: 30, bola: 30, a: 25 });
    const xa = 30 + BOLA.raio + 0.1 + d - ext;
    P.teleportar(c.A, xa, 4, Math.PI);
    regra(c.m, [{ tipo: 'passe', id: c.P.id }], null);
    r[nome] = { imp: idsDe(c.m).includes(c.A.id), linha: c.m.partida.imped?.linhaX, uA: parteU(c.m, c.A, 1) };
  }
  casoP('P3 a linha na parte da bola (centro + raio): a parte do atacante 1 cm antes da tolerância legal, 1 cm depois impedido',
    !r.antes.imp && r.depois.imp && Math.abs(r.antes.linha - (30 + BOLA.raio)) < 1e-9,
    `linha ${f3(r.antes.linha)} · ${f3(r.antes.uA)} ${r.antes.imp ? 'impedido' : 'legal'} · ${f3(r.depois.uA)} ${r.depois.imp ? 'impedido' : 'legal'}`);
}
{ // P4: o penúltimo pelas PARTES — D1 no 30 de frente para o ataque (as costas: +0,14), D2 no 29,95 correndo para o próprio
  // gol (o joelho: +0,23): pelo centro D1 faria a linha; pelas partes, D2
  const c = cena({ a: 25 });
  const lin = c.m.jogadores.filter(j => j.time === 1 && j.posicao !== 'GOL');
  const D1 = c.D, D2 = lin.find(j => j !== D1);
  P.teleportar(D1, 30, 2, Math.PI); P.teleportar(D2, 29.95, -6, 0);
  const u1 = parteU(c.m, D1, 1), u2 = parteU(c.m, D2, 1);
  regra(c.m, [{ tipo: 'passe', id: c.P.id }], null);
  const im = c.m.partida.imped;
  const lx = I.linhaImpedimento ? I.linhaImpedimento(c.m, 0) : null;
  casoP('P4 o penúltimo escolhido pelas partes (não pelo centro)', u2 > u1 && lx?.defensor === D2.id && Math.abs(lx.x - u2) < 1e-6,
    `partes D1 ${f3(u1)} × D2 ${f3(u2)} · linha ${f3(lx?.x)} do ${lx?.defensor === D2.id ? 'D2' : lx?.defensor === D1.id ? 'D1' : lx?.defensor} · foto ${im ? f3(im.linhaX) : '—'}`);
}
{ // P5: a função pura — a mão e o cotovelo à frente não contam; o ombro conta (acima da axila)
  const fn = I.parteMaisAvancada;
  let ok = false, det = 'não existe (impedimento.js parteMaisAvancada)';
  if (fn) {
    const pz = new Float32Array(AN.NJ * 3);
    const r1 = fn(pz.map((v, i) => (i === AN.J.maoD * 3 || i === AN.J.cotoveloE * 3 ? 2 : 0)), 1, {});
    const pz2 = new Float32Array(AN.NJ * 3); pz2[AN.J.ombroE * 3] = 0.5;
    const r2 = fn(pz2, 1, {});
    ok = r1.u < 0.5 && r1.junta !== AN.J.maoD && r1.junta !== AN.J.cotoveloE && r2.junta === AN.J.ombroE && Math.abs(r2.u - (0.5 + RAIO[AN.J.ombroE])) < 1e-6;
    det = `mão e cotovelo a 2 m: u ${f3(r1.u)} (${AN.JUNTAS[r1.junta]}) · ombro a 0,5: u ${f3(r2.u)} (${AN.JUNTAS[r2.junta]})`;
  }
  casoP('P5 o braço e a mão não contam; o ombro conta', ok, det);
}
{ // P6: a infração leva os pontos das partes (o do impedido além da linha; o do defensor na linha)
  const c = cena();
  regra(c.m, [{ tipo: 'passe', id: c.P.id }], null);
  const off = regra(c.m, [], c.A.id);
  const pa = off?.parteAtac, pd = off?.parteDef;
  casoP('P6 o evento da infração leva as partes (impedido além da linha, defensor nela)',
    !!pa && !!pd && pa[0] > off.linhaX + 0.1 && Math.abs(pd[0] - off.linhaX) < 1e-6 && pa[1] > 0 && pd[1] > 0,
    pa && pd ? `parte do impedido x ${f3(pa[0])} (${AN.JUNTAS[pa[3]]}) · do defensor x ${f3(pd[0])} (${AN.JUNTAS[pd[3]]}) · linha ${f3(off.linhaX)}` : `sem partes (${JSON.stringify(off)})`);
}
const okP = casosP.filter(c => c.ok).length;
reg('P. as partes do corpo (Regra 11, item 57)', `${okP}/${casosP.length}${casosP.filter(c => !c.ok).map(c => ` · falhou: ${c.nome} (${c.det})`).join('')}`, 'todas', okP === casosP.length);

const okA = casos.filter(c => c.ok).length;
reg('A. cenas montadas da Regra 11', `${okA}/${casos.length}${casos.filter(c => !c.ok).map(c => ` · falhou: ${c.nome} ${c.det}`).join('')}`, 'todas', okA === casos.length);

// ------------------------------------------------------------------ B. recomeço: tiro livre indireto
{
  const c = cena();
  regra(c.m, [{ tipo: 'passe', id: c.P.id }], null);
  c.m.eventos = []; c.m.posse = c.A.id; c.A.x = 36; c.m.bola.p.x = 36.3; c.m.bola.p.z = 5;
  P.regrasPartida(c.m);
  const m = c.m, pr = m.parada;
  const evImp = m.eventos.find(e => e.tipo === 'impedimento');
  const okMarca = !!evImp && pr && pr.tipo === 'tiroLivre' && pr.time === 1 && Math.abs(pr.x - 36.3) < 0.01 && Math.abs(pr.z - 5) < 0.01;
  let cobrou = null, raioMin = Infinity, montado = false, chuteDireto = false, gol = false;
  const t0 = m.tick;
  for (let i = 0; i < 60 * 12 && !cobrou; i++) {
    const ev = P.passoPartida(m, P.entradaDemoPartida(m));
    for (const e of ev) {
      if (e.tipo === 'tiroLivre') montado = true;
      if (e.tipo === 'cobranca' && e.parada === 'tiroLivre') cobrou = { tick: m.tick, ev };
      if (e.tipo === 'chute' && !cobrou) chuteDireto = true;
    }
    // a regra vale no toque da cobrança (Regra 13: a 9,15 m até a bola rolar)
    if (cobrou && cobrou.tick === m.tick) {
      for (const j of m.jogadores) if (j.time !== 1) raioMin = Math.min(raioMin, Math.hypot(j.x - 36.3, j.z - 5));
    }
  }
  if (cobrou) {
    for (let i = 0; i < 180; i++) { const ev = P.passoPartida(m, P.entradaDemoPartida(m)); if (ev.some(e => e.tipo === 'gol')) gol = true; }
  }
  const passeNaCobranca = cobrou && cobrou.ev.some(e => e.tipo === 'passe') && !cobrou.ev.some(e => e.tipo === 'chute');
  reg('B. impedimento → tiro livre indireto do outro time no ponto do toque', okMarca ? `tiroLivre do time ${pr.time} em (${pr.x.toFixed(1)}, ${pr.z.toFixed(1)})` : `parada ${pr?.tipo} time ${pr?.time}`, 'tiroLivre do time 1 em (36,3, 5)', okMarca);
  const seg = cobrou ? (cobrou.tick - t0) * PASSO : Infinity;
  reg('B. cobrança: adversários a ≥ 9,15 m, sai em ≤ 8 s, é passe', `montado ${montado ? 'sim' : 'não'} · ${seg.toFixed(1)} s · adversário mais perto ${raioMin.toFixed(2)} m · ${passeNaCobranca ? 'passe' : 'NÃO é passe'}${chuteDireto ? ' · chute direto!' : ''}${gol ? ' · gol direto' : ''}`,
    '≥ 8,85 m, ≤ 8 s, passe', montado && seg <= PARTIDA.paradaMax + 1.0 && raioMin >= 9.15 - 0.3 && passeNaCobranca && !chuteDireto);
}

// ------------------------------------------------------------------ C e D. partidas inteiras com o árbitro independente
const SEMS = [1001, 1002, 1003, 1004, 1005, 1006];
let jogoMarcou = [], arbitroMarcou = [], acrOk = true, fimOk = true, placarOk = true;
const defensores = []; // E1: {jogo (o defensor do evento), arb (o penúltimo do árbitro na foto)}
const acrs = { 1: [], 2: [] }, detalhe = [];
const SEM_IMPED = new Set(['lateral', 'escanteio', 'tiroDeMeta']);
let mudou = 0; // fotos em que o árbitro PELO CENTRO teria outra lista de impedidos (informativo)
let fotosComp = 0, fotosDif = 0; const exFotoDif = []; // a foto do jogo × a do árbitro, passo a passo
for (const sem of SEMS) {
  const m = P.criarPartida({ semente: sem });
  let foto = null; // {time, ids: Set}
  let anunciado = null, t0Tempo = 0, tempoAtual = 1, golTick = null;
  for (let i = 0; i < 2 * 4 * 3600 + 4000; i++) {
    const tempoAntes = m.partida.tempo, t0Antes = m.partida.tick0Tempo;
    const estAntes = m.partida.estado;
    const ev = P.passoPartida(m, P.entradaDemoPartida(m));
    // árbitro independente (no intervalo e no fim o jogo está parado: nada vale)
    if (estAntes === 'intervalo' || estAntes === 'fim' || m.partida.estado === 'intervalo' || m.partida.estado === 'fim') foto = null;
    const dono = m.naMao ?? m.posse;
    const toques = [];
    if (dono != null) toques.push([dono, 'd']);
    let direto = false, morta = false;
    for (const e of ev) {
      if (e.tipo === 'passe' || e.tipo === 'chute' || e.tipo === 'roubada') toques.push([e.id, 'd']);
      if (e.tipo === 'bateuCorpo') toques.push([e.id, 'c']);
      if (e.tipo === 'defesa') toques.push([e.id, 's']);
      if (e.tipo === 'cobranca' && SEM_IMPED.has(e.parada)) direto = true;
      if (e.tipo === 'fora' || e.tipo === 'gol' || e.tipo === 'intervalo' || e.tipo === 'fimDeJogo') morta = true;
      // o jogo marca no MESMO passo do toque e a bola morta já tirou a posse dele: o toque vem do evento (quem
      // tocou); se ele estava impedido quem decide é a foto do árbitro, não a do jogo
      if (e.tipo === 'impedimento') { jogoMarcou.push(`${sem}:${m.tick}:${e.id}`); toques.push([e.id, 'd']); defensores.push({ jogo: e.defensor, arb: foto ? foto.def : undefined, onde: `${sem}:${m.tick}` }); }
    }
    const parado = estAntes === 'intervalo' || estAntes === 'fim' || m.partida.estado === 'intervalo' || m.partida.estado === 'fim';
    if (foto && !parado) {
      const jogador = id => m.jogadores.find(o => o.id === id);
      let marcou = false;
      for (const [id] of toques) if (foto.ids.has(id) && jogador(id)?.time === foto.time) { arbitroMarcou.push(`${sem}:${m.tick}:${id}`); marcou = true; break; }
      if (marcou) { foto = null; continue; }
      if (toques.some(([id, k]) => k === 'd' && jogador(id)?.time !== foto.time)) foto = null;
    }
    if (parado || morta || direto || ev.some(e => e.tipo === 'impedimento')) { foto = null; }
    else {
      const ult = [...toques].reverse().find(([, k]) => k === 'd');
      const parada = m.parada && !m.parada.rolou;
      if (ult && !parada) {
        const j = m.jogadores.find(o => o.id === ult[0]);
        const lado = m.ataca[j.time];
        // pelas PARTES (a pose de todos): o 2º maior dos adversários, a parte da bola e o meio
        const ops = m.jogadores.filter(o => o.time !== j.time).map(o => ({ id: o.id, u: parteU(m, o, lado) })).sort((a, b) => b.u - a.u || a.id - b.id);
        const lim = Math.max(ops[1].u, m.bola.p.x * lado + BOLA.raio, 0);
        // E1: o penúltimo adversário (id), se é ele que faz a linha (não a bola nem o meio)
        const def = ops[1] && lim === ops[1].u ? ops[1].id : null;
        foto = { time: j.time, def, ids: new Set(m.jogadores.filter(o => o.time === j.time && o.id !== j.id && parteU(m, o, lado) > lim + 0.1).map(o => o.id)) };
        // a foto do jogo deste passo (a faixa poupa poses: tem de dar a MESMA lista que todas as poses)
        const im = m.partida.imped;
        if (im && im.tick === m.tick && im.time === j.time) {
          fotosComp++;
          if (im.ids.length !== foto.ids.size || im.ids.some(id => !foto.ids.has(id))) { fotosDif++; if (exFotoDif.length < 3) exFotoDif.push(`${sem}:${m.tick}`); }
        }
        // (informativo) o árbitro pelo centro, como até o item 57
        const us = m.jogadores.filter(o => o.time !== j.time).map(o => o.x * lado).sort((a, b) => b - a);
        const limC = Math.max(us[1], m.bola.p.x * lado, 0);
        const idsC = m.jogadores.filter(o => o.time === j.time && o.id !== j.id && o.x * lado > limC + 0.1).map(o => o.id);
        if (idsC.length !== foto.ids.size || idsC.some(id => !foto.ids.has(id))) mudou++;
      }
    }
    if (m.partida.estado === 'parada' && m.parada && !m.parada.rolou) foto = null;
    // acréscimos
    for (const e of ev) if (e.tipo === 'acrescimo') {
      anunciado = e.minutos; acrs[e.tempo].push(e.minutos);
      if (m.tick - m.partida.tick0Tempo !== m.partida.ticksPorTempo) acrOk = false;
    }
    const a = P.acrescimoDeJogo ? P.acrescimoDeJogo(m) : null;
    if (a && (P.minutoDeJogo(m) !== 45 * m.partida.tempo || a.decorrido > a.anunciado || a.anunciado !== anunciado)) placarOk = false;
    for (const e of ev) if (e.tipo === 'gol') golTick = m.tick;
    if (ev.some(e => e.tipo === 'intervalo' || e.tipo === 'fimDeJogo')) {
      const dur = m.tick - t0Antes;
      let esperado = m.partida.ticksPorTempo + Math.round((anunciado ?? 0) * m.partida.ticksPorTempo / 45);
      // gol nos últimos PARTIDA.golPausa s: o tempo acaba depois da pausa do gol (a comemoração não é cortada)
      if (golTick != null && golTick - t0Antes + Math.round(PARTIDA.golPausa * 60) > esperado) esperado = golTick - t0Antes + Math.round(PARTIDA.golPausa * 60);
      if (Math.abs(dur - esperado) > 1) { fimOk = false; detalhe.push(`${sem} t${tempoAntes}: ${dur} × ${esperado}`); }
      anunciado = null;
    }
    if (m.partida.estado === 'fim') break;
  }
}
const so = (a, b) => a.filter(x => !b.includes(x));
const faltouArb = so(jogoMarcou, arbitroMarcou), faltouJogo = so(arbitroMarcou, jogoMarcou);
reg('C. árbitro independente (pelas partes) × jogo (6 partidas IA × IA)', `jogo ${jogoMarcou.length} · árbitro ${arbitroMarcou.length} · só o jogo ${faltouArb.length} · só o árbitro ${faltouJogo.length}${faltouArb.length + faltouJogo.length ? ` (${[...faltouArb, ...faltouJogo].slice(0, 4).join(', ')})` : ''}`,
  'iguais, ≥ 1', jogoMarcou.length >= 1 && faltouArb.length === 0 && faltouJogo.length === 0);
reg('C. a foto do jogo (a faixa que poupa poses) = a do árbitro (todas as poses), passo a passo', `${fotosComp - fotosDif} de ${fotosComp} iguais${fotosDif ? ` (${exFotoDif.join(', ')})` : ''}`,
  'todas, ≥ 1000', fotosComp >= 1000 && fotosDif === 0);
linhas.push(['· C (informativo) fotos com outra lista de impedidos pelo centro', `${mudou} de ${fotosComp}`, '—', '']);
{
  const certos = defensores.filter(d => d.jogo !== undefined && d.arb !== undefined && d.jogo === d.arb).length;
  const errados = defensores.filter(d => !(d.jogo !== undefined && d.arb !== undefined && d.jogo === d.arb));
  reg('E1 o defensor no evento do impedimento = o penúltimo do árbitro independente', `${certos} de ${defensores.length}${errados.length ? ` (${errados.slice(0, 3).map(d => `${d.onde}: jogo ${d.jogo} × árbitro ${d.arb}`).join('; ')})` : ''}`, '100%, ≥ 1',
    defensores.length >= 1 && certos === defensores.length);
}
const fx = v => v.join('/');
reg('D. acréscimos anunciados no fim do tempo regulamentar', `1º T ${fx(acrs[1])} · 2º T ${fx(acrs[2])} min`, '1º 1–5, 2º 3–10, no tick do fim',
  acrOk && acrs[1].length === SEMS.length && acrs[2].length === SEMS.length && acrs[1].every(v => v >= 1 && v <= 5) && acrs[2].every(v => v >= 3 && v <= 10));
reg('D. o tempo acaba exatamente depois dos acréscimos; placar 45/90 "+N"', `${fimOk ? 'duração certa' : detalhe.join('; ')} · placar ${placarOk ? 'ok' : 'errado'}`, 'certo', fimOk && placarOk);
{
  const um = () => { const m = P.criarPartida({ semente: 1001 }); const v = []; for (let i = 0; i < 4 * 3600 + 600 && v.length < 1; i++) for (const e of P.passoPartida(m, P.entradaDemoPartida(m))) if (e.tipo === 'acrescimo') v.push(e.minutos); return v[0]; };
  const a = um(), b = um();
  reg('D. mesma semente, mesmos acréscimos', `${a} e ${b}`, 'iguais', a === b && a != null);
}
fim();
