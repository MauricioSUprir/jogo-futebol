// A TORCIDA na frente da lente nos planos do PRÉ-JOGO (item 149 da FILA; contrato "Estádios de forma genérica", parte "A
// torcida na frente da lente nos planos do pré-jogo"). Em Node, sem navegador, pela geometria do que é desenhado
// (lib/torcida-na-lente.mjs: o pano da bandeira pela conta do vertex shader, a festa tocada como no jogo, o bandeirão aberto, os
// lugares do estádio). A base inteira do estadios.json, o Estádio Golaço, o Maracanã e o Estádio Total Match, cada um também com
// a torcida dividida do CLÁSSICO (as bandeiras mudam de lugar), nas 3 qualidades (Baixa ⊂ Média ⊂ Alta: 6, 16 e 32 bandeiras; na
// Baixa elas ficam paradas) e nas 2 telas (celular 844×390 e PC 16:9):
//   L1 os planos em que a torcida NÃO é o assunto (dentro, túnel, entrada, alto, filas, geral, escalações): nenhuma bandeira de
//      mastro cobre mais de 5% do quadro e nenhum pedaço de bandeirão a menos de 15 m da lente, mais de 5%. Na main: o pano
//      colado na lente no plano alto (a câmera anda por cima da arquibancada de lá), de 5% ao quadro inteiro em 188 dos 525
//      estádios (43 no jogo comum, 150 no clássico);
//   L2 os 3 planos da torcida (a organizada, a arquibancada de lá, o setor visitante): as bandeiras de
//      perto são o assunto, até 15% cada uma — e o conserto não tira nenhuma delas;
//   L3 as outras peças, em todos os planos: a faixa, o torcedor (a caixa de um em pé de braços erguidos) e o fogo e a fumaça dos
//      sinalizadores, até 8% cada um;
//   L4 a escolha: no corte (uma vez por plano), rápida e igual nas duas escalações (o mesmo trilho, sem corte entre elas); no
//      Estádio Total Match nenhuma bandeira sai, e o Estádio Golaço e o Maracanã nem têm o módulo;
//   L5 a malha (render/bandeiras-lente.js entrarNoPlano, com os vértices numa malha de mentira): em cada plano só as escolhidas
//      em zero, as que não são mais dele de volta e, no fim, a malha igual à do começo (na página, o teste-prejogo confere).
// Sem o conserto (--js com a main), reprovam o L1, o L4 e o L5.
//   node tools/teste-torcida-na-lente.mjs [--js <pasta js>] [--so chave1,chave2] [--cada <N>] [--json <arquivo>]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { tabelaTexto, fmt } from './lib/medidas.mjs';
import { pecasNosPlanos, PERTO } from './lib/torcida-na-lente.mjs';

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const pastaJs = args.includes('--js') ? path.resolve(arg('--js')) : path.resolve(path.dirname(new URL(import.meta.url).pathname), '../js');
const imp = f => import(pathToFileURL(path.join(pastaJs, f)).href);
const [G, PL, TM, F, TD, BD, FE, FU, LF, R] = await Promise.all(['estadio-generico.js', 'estadio-planta.js', 'estadio-tm.js', 'estadio-forma.js', 'render/torcida-dados.js', 'render/bandeiras-dados.js', 'render/festa.js', 'render/fumaca.js', 'render/luz-falsa.js', 'prejogo-roteiro.js'].map(imp));
const BL = await imp('render/bandeiras-lente.js').catch(() => null);
const M = { R, BD, FE, FU, LF, TD };
const linhas = [['teste', 'medido', 'meta', 'resultado']];
let falhas = 0;
function reg(nome, medido, meta, ok) { linhas.push([nome, medido, meta, ok ? 'PASSOU' : 'REPROVOU']); if (!ok) falhas++; }

// as metas moram aqui (não no jogo): mudar o limite do jogo não muda a régua
const FUNDO = 0.05, TORCIDA = 0.15, OUTRAS = 0.08, DA_TORCIDA = ['organizada', 'ladoDeLa', 'visitantes'];

const base = JSON.parse(fs.readFileSync(path.join(pastaJs, '../assets/tm/estadios.json'), 'utf8')).estadios;
const cada = Number(arg('--cada', 1)), SO = arg('--so', null)?.split(',') ?? null;
const casos = [['Estádio Golaço', false, () => null]];
for (const classico of [false, true]) {
  casos.push(['Estádio Total Match', classico, () => TM.criarPlantaTM({ dividida: classico })], ['Maracanã', classico, () => PL.criarPlanta(PL.validarForma(base.maracana.forma), { dividida: classico })]);
  let n = 0;
  for (const [k, e] of Object.entries(base)) if (e.forma && e.forma.entorno !== 'maracana' && n++ % cada === 0) casos.push([k, classico, () => G.criarPlantaGenerica(e.forma, { dividida: classico })]);
}
const PADRAO = new Set(['Estádio Golaço', 'Estádio Total Match', 'Maracanã']);
const PONTOS0 = JSON.parse(JSON.stringify(FE.PONTOS_SINALIZADOR));
function ligar(P) {
  F.definirForma(P); TD.definirLadoDeCa(P ? P.cameraNoLadoDeCa : null); BD.definirFormaBandeiras(P);
  const s = P ? P.sinalizadores() : PONTOS0;
  for (const k of ['organizada', 'quinas', 'visitante']) s[k].forEach((p, i) => { if (FE.PONTOS_SINALIZADOR[k][i]) FE.PONTOS_SINALIZADOR[k][i].splice(0, 3, ...p); });
}

/** O roteiro inteiro numa malha de mentira (7 vértices por bandeira, com um pedaço de outra peça antes): L5. */
function malha(nome, L, r, lista) {
  const NV = 7, ini = 5, aLocal = { array: Float32Array.from({ length: 2 * (ini + NV * lista.length) }, (_, i) => 1 + i / 3), needsUpdate: false }, de = aLocal.array.slice();
  const b = { mesh: { geometry: { attributes: { aLocal } } }, lista, trechos: lista.map((_, i) => [ini + NV * i, NV]) };
  const conf = (quais, onde) => {
    const q = new Set(quais);
    const ok = aLocal.array.every((v, k) => { const i = Math.floor((k / 2 - ini) / NV); return v === (k >= 2 * ini && q.has(i) ? 0 : de[k]); });
    if (!ok || L.recolhidas(b).join() !== [...quais].join()) escolha.malha.ruins.push(`${nome} ${onde}`);
  };
  r.planos.forEach((p, i) => { const q = L.bandeirasForaDoPlano(r, i, lista); L.entrarNoPlano(b, r, i); conf(q, p.id); escolha.malha.planos++; escolha.malha.recolhidas += q.length; });
  L.entrarNoPlano(b, r, r.planos.findIndex(p => p.id === 'alto'));   // o fim no meio do plano alto (o "Pular")
  L.entrarNoPlano(b);
  conf([], 'no fim');
}
const tudo = [], escolha = { ms: 0, max: 0, n: 0, saem: {}, padrao: [], escalacoes: [], torcida: [], malha: { ruins: [], planos: 0, recolhidas: 0 } }, estadios = new Set();
for (const [nome, classico, criar] of casos) {
  if (SO && !SO.includes(nome)) continue;
  estadios.add(nome);
  const P = criar();
  ligar(P);
  // (no clássico só as bandeiras de mastro, com ou sem o bandeirão por cima delas: o que muda de lugar perto das lentes)
  for (const o of pecasNosPlanos(M, P, { soBandeiras: classico })) tudo.push({ nome, classico, ...o });
  if (!P?.bandeirasLente) { if (BL && !PADRAO.has(nome)) escolha.padrao.push(`${nome} sem o módulo`); continue; }
  const lista = BD.bandeiras(), r = R.criarRoteiro('completo', P ? P.ajustarPlano : null), esc = [];
  r.planos.forEach((p, i) => {
    const t0 = performance.now(), q = P.bandeirasLente.bandeirasForaDoPlano(r, i, lista), dt = performance.now() - t0;
    escolha.ms += dt; escolha.max = Math.max(escolha.max, dt); escolha.n++;
    if (p.orbitaComum) esc.push(q.join());
    if (!q.length) return;
    (escolha.saem[p.id] ??= new Set()).add(nome);
    if (PADRAO.has(nome)) escolha.padrao.push(`${nome} ${p.id}`);
    if (DA_TORCIDA.includes(p.id)) escolha.torcida.push(`${nome} ${p.id}`);
  });
  malha(nome, P.bandeirasLente, r, lista);
  if (esc[0] !== esc[1]) escolha.escalacoes.push(nome);
}
ligar(null);
if (args.includes('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(tudo));

const pct = v => `${fmt(100 * Math.min(1, v), 1)}%`;
/** O texto de quem passa do limite: quantos estádios (comum e clássico) e os 3 piores. */
function resumo(l, lim) {
  const ruins = l.filter(o => o.fr > lim).sort((a, b) => b.fr - a.fr), visto = new Set(), ex = [];
  for (const o of ruins) if (!visto.has(o.nome) && visto.add(o.nome) && ex.length < 3) ex.push(`${o.nome}${o.classico ? ' (clássico)' : ''}: ${pct(o.fr)} no plano ${o.plano}, ${o.txt} (${o.tela})`);
  const m = l.reduce((a, o) => (o.fr > (a?.fr ?? 0) ? o : a), null);
  const c = b => new Set(ruins.filter(o => o.classico === b).map(o => o.nome)).size;
  return [ruins.length, ruins.length ? `${visto.size} estádios (${c(false)} no jogo comum, ${c(true)} no clássico): ${ex.join(' · ')}` : `a maior ${m ? `${pct(m.fr)} (${m.nome}${m.classico ? ', clássico' : ''}, ${m.plano}, ${m.txt})` : '0%'}`];
}
const de = `(${estadios.size} estádios, ${casos.length} casos)`;
const fundo = o => !DA_TORCIDA.includes(o.plano);
{
  const [n, t] = resumo(tudo.filter(o => fundo(o) && o.peca === 'bandeira'), FUNDO);
  reg(`L1 nenhuma bandeira de mastro na frente da lente nos planos em que a torcida não é o assunto ${de}`, t, `≤ ${pct(FUNDO)} do quadro cada uma`, n === 0);
  const [nb, tb] = resumo(tudo.filter(o => fundo(o) && o.peca === 'bandeirão'), FUNDO);
  reg(`L1b nenhum bandeirão aberto a menos de ${PERTO} m da lente nesses planos`, tb, `≤ ${pct(FUNDO)} do quadro`, nb === 0);
}
{
  const [n, t] = resumo(tudo.filter(o => !fundo(o) && o.peca === 'bandeira'), TORCIDA);
  reg('L2 nos 3 planos da torcida, as bandeiras de perto fazem parte (nenhuma toma o quadro) e o conserto não tira nenhuma', `${t}${escolha.torcida.length ? `; saem em ${escolha.torcida.slice(0, 3).join(', ')}` : ''}`, `≤ ${pct(TORCIDA)} cada uma; nenhuma sai`, n === 0 && escolha.torcida.length === 0);
}
for (const [id, peca, nome] of [['a', 'faixa', 'a faixa'], ['b', 'torcedor', 'o torcedor (a caixa de braços erguidos)'], ['c', 'fogo', 'o fogo e a fumaça dos sinalizadores']]) {
  const [n, t] = resumo(tudo.filter(o => o.peca === peca), OUTRAS);
  reg(`L3${id} ${nome}, em todos os planos`, t, `≤ ${pct(OUTRAS)} do quadro`, n === 0);
}
if (!BL) for (const t of ['L4 a escolha das bandeiras fora do plano', 'L5 recolher e devolver na malha']) reg(`${t} (render/bandeiras-lente.js)`, 'não existe', 'existe', false);
else {
  const saem = Object.entries(escolha.saem).map(([p, s]) => `${p} em ${s.size} estádios`).join(', ') || 'nenhum plano';
  reg('L4 a escolha: igual nas duas escalações, nada nos estádios padrão, rápida (uma vez por plano, no corte)',
    `saem bandeiras no ${saem}; escalações diferentes ${escolha.escalacoes.length}; nos padrão ${escolha.padrao.length ? escolha.padrao.join(', ') : 'nenhuma'}; média ${fmt(escolha.ms / escolha.n, 2)} ms por plano (a maior ${fmt(escolha.max, 1)})`,
    '0; nenhuma; média ≤ 1 ms', escolha.escalacoes.length === 0 && escolha.padrao.length === 0 && escolha.ms / escolha.n <= 1);
  const { ruins, planos, recolhidas } = escolha.malha;
  reg('L5 a malha: em cada plano só as escolhidas em zero, e no fim tudo de volta, vértice por vértice', `${ruins.length ? ruins.slice(0, 3).join('; ') : 'iguais'} (${planos} planos, ${recolhidas} bandeiras recolhidas)`, 'iguais; > 0 recolhidas', ruins.length === 0 && recolhidas > 0);
}
console.log(tabelaTexto(linhas));
console.log(`\nteste-torcida-na-lente: ${falhas ? `REPROVOU (${falhas})` : 'PASSOU'}`);
process.exit(falhas ? 1 : 0);
