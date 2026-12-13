// teste-reclamacao (item 120 da FILA; dono, 13/12: "vai"; contrato "Cartão sem falta: a reclamação (item 120)" no
// CONTRATOS.md; pesquisa em PESQUISA-CLASSICO.md §10). Na bola morta de uma falta apitada (o tiro livre direto e o pênalti),
// RECLAMACAO.atraso s depois do apito, o jogador do time que fez a falta mais perto do lugar dela (a ≤ RECLAMACAO.dist m; nunca
// o controlado de uma pessoa) DECIDE reclamar com a chance RECLAMACAO.chance (× CLASSICO.reclama no clássico) — o sorteio sem
// estado (rng.js hash01: o m.rng não anda); o amarelo é a Regra 12.3 do IFAB ('reclamacao' ou, na fração RECLAMACAO.conduta,
// 'conduta'), pelo aplicarCartao de sempre (o 2º amarelo expulsa), na cena do cartão de hoje, na súmula e no resultado ao TM.
//
// Metas (todas reprovam na base: a reclamação não existe):
//  R1 as constantes: config.js RECLAMACAO {chance em [0,01; 0,08], atraso em (0; PARTIDA.foraEspera), dist > 0, conduta em
//     [0; 1]} e CLASSICO.reclama em [1; 2]; faltas.js reclamacaoNaParada.
//  R2 a decisão numa cena montada (a falta apitada no meio-campo, o tiro livre direto): só no tick do apito + atraso (nunca
//     antes nem depois, nem depois da montagem); quem reclama é o do time que fez a falta mais perto do lugar dela (a conta do
//     teste); em 20 000 sementes do mundo a fração dos que reclamam = a chance (± 4 desvios da binomial), com o clássico =
//     chance × reclama, e a da conduta entre elas = RECLAMACAO.conduta; o m.rng não anda; a mesma resposta duas vezes.
//  R3 quem não reclama: o controlado de uma pessoa (com ele o mais perto, reclama o 2º mais perto); ninguém além de
//     RECLAMACAO.dist; nada no lateral, no escanteio, no tiro de meta, no tiro livre indireto e no Modo Livre.
//  R4 no passo da partida (partida.js passoPartida): da cena do R2 com o laço andando, o cartão 'cartao' {cor: 'amarelo',
//     motivo: 'reclamacao' | 'conduta'} sai no tick do apito + atraso para quem a decisão escolheu, e só com ela; com um amarelo
//     antes, o 2º amarelo e a expulsão (m.expulsos).
//  R5 o cartão segue o caminho de hoje: a súmula conta e o resultado ao TM traz o cartão (sumula.js); a cena do cartão
//     (cena-cartao.js planejarCartao) com a reação de quem reclama (A1 'abertos'; no 2º amarelo, V2 'segurado') quando há o
//     companheiro perto, e a variante pedida por cima.
//  R6 a pureza (6 partidas IA × IA de 2 × 2 min): uma cópia da lógica com a chance 0,5 e outra com 0 — os hashes iguais até a
//     1ª reclamação de cada partida (o m.rng não anda), diferentes depois dela; a cópia com 0 sem nenhum cartão de reclamação.
//
//   node tools/teste-reclamacao.mjs              (a lógica do repositório)
//   node tools/teste-reclamacao.mjs --js <pasta> (outra lógica: a base REPROVA)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const JS = path.resolve(arg('--js', path.join(AQUI, '../js')));
const linhas = [['teste', 'medido', 'meta', 'resultado']];
let falhas = 0;
const reg = (nome, medido, meta, ok) => { linhas.push([nome, medido, meta, ok ? 'PASSOU' : 'REPROVOU']); if (!ok) falhas++; };
function fim() {
  const larg = linhas[0].map((_, c) => Math.min(150, Math.max(...linhas.map(l => String(l[c]).length))));
  console.log(linhas.map(l => l.map((x, c) => String(x).padEnd(larg[c])).join(' | ')).join('\n'));
  console.log(falhas ? `\nteste-reclamacao: REPROVOU (${falhas})` : '\nteste-reclamacao: PASSOU');
  process.exit(falhas ? 1 : 0);
}
const imp = (dir, f) => import(pathToFileURL(path.join(dir, f)).href);
const C = await imp(JS, 'config.js');
const P = await imp(JS, 'partida.js');
const F = await imp(JS, 'faltas.js');
const PASSO = 1 / 60;
const f3 = v => v.toFixed(3).replace('.', ',');

// ------------------------------------------------------------------------------------------------ R1 as constantes
{
  const R = C.RECLAMACAO, K = C.CLASSICO, prob = [];
  if (!R) prob.push('sem config.js RECLAMACAO');
  else {
    if (!(R.chance >= 0.01 && R.chance <= 0.08)) prob.push(`chance ${R.chance}`);
    if (!(R.atraso > 0 && R.atraso < C.PARTIDA.foraEspera)) prob.push(`atraso ${R.atraso} (a montagem sai em ${C.PARTIDA.foraEspera} s)`);
    if (!(R.dist > 0)) prob.push(`dist ${R.dist}`);
    if (!(R.conduta >= 0 && R.conduta <= 1)) prob.push(`conduta ${R.conduta}`);
  }
  if (!(K && K.reclama >= 1 && K.reclama <= 2)) prob.push(`CLASSICO.reclama ${K?.reclama}`);
  if (typeof F.reclamacaoNaParada !== 'function') prob.push('sem faltas.js reclamacaoNaParada');
  reg('R1. as constantes (config.js RECLAMACAO, CLASSICO.reclama) e a decisão (faltas.js reclamacaoNaParada)', prob.length ? prob.join('; ') : `ok (${JSON.stringify(R)}, reclama ${K.reclama})`, 'ok', !prob.length);
  if (prob.length) fim();
}
const R = C.RECLAMACAO, ATRASO = Math.round(R.atraso / PASSO);

/**
 * A cena: a partida em jogo, o condutor A (time 0, parado: sem vantagem) no meio-campo com a bola e o defensor D (time 1) que
 * fez a falta nele (bote); o regrasPartida apita (o tiro livre direto). Os outros do time 1 a 3, 6, 9… m do lugar da falta.
 * Devolve {m, A, D, t0 (o tick do apito)}.
 */
function cenaApito(sem = 7, x = 5, z = 4) {
  const m = P.criarPartida({ semente: sem });
  m.partida.estado = 'jogo'; m.parada = null; m.golTick = null; m.foraDesde = null; m.voo = null; m.naMao = null;
  const s = m.ataca[0];
  const A = m.jogadores.find(j => j.time === 0 && j.posicao === 'ATA');
  const linha1 = m.jogadores.filter(j => j.time === 1 && j.posicao !== 'GOL');
  const D = linha1[0];
  let k = 0;
  for (const j of m.jogadores) {
    if (j === A || j === D) continue;
    if (j.posicao === 'GOL') { P.teleportar(j, (j.time === 0 ? -s : s) * 51, 0, 0); continue; }
    if (j.time === 1) { k++; P.teleportar(j, x + s * (2 + 3 * k), z + (k % 2 ? 1 : -1) * 2, 0); }
    else P.teleportar(j, x - s * (8 + (j.vagaIdx ?? 0)), ((j.vagaIdx ?? 0) - 5) * 3, 0);
  }
  P.teleportar(A, x, z, s > 0 ? 0 : Math.PI); A.vx = 0; A.vz = 0;
  P.teleportar(D, x - s * 0.9, z, s > 0 ? 0 : Math.PI); D.vx = s * 5; D.vz = 0;
  m.bola.p.x = x + s * 0.35; m.bola.p.z = z; m.bola.p.y = 0.11; m.posse = A.id; m.eventos = [];
  m.faltaPendente = F.montarFalta(m, D, A, 'bote', true);
  P.regrasPartida(m);
  if (!(m.parada && m.parada.tipo === 'tiroLivre' && m.parada.direto && m.partida.estado === 'parada')) throw new Error('a cena não apitou o tiro livre direto');
  return { m, A, D, t0: m.tick };
}
/** O mais perto do lugar da falta no time `tf`, a ≤ RECLAMACAO.dist, sem o id `fora` (a conta do teste). */
function maisPerto(m, tf, fx, fz, fora = null) {
  let q = null, dq = Infinity;
  for (const j of m.jogadores) {
    if (j.time !== tf || j.id === fora) continue;
    const d = Math.hypot(j.x - fx, j.z - fz);
    if (d <= R.dist && d < dq) { dq = d; q = j; }
  }
  return q;
}

// ------------------------------------------------------------------------------------------------ R2 a decisão
{
  const { m, t0 } = cenaApito();
  const f = m.partida.ultimaFalta, tf = 1 - m.parada.time;
  const esp = maisPerto(m, tf, f.x, f.z);
  const prob = [];
  const rng0 = JSON.stringify(m.rng);
  // fora do tick: nada (em todas as sementes)
  let foraDoTick = 0;
  for (const dt of [0, 1, ATRASO - 1, ATRASO + 1, ATRASO + 20]) for (let s = 1; s <= 400; s++) { m.tick = t0 + dt; m.semente = s; if (F.reclamacaoNaParada(m)) foraDoTick++; }
  if (foraDoTick) prob.push(`${foraDoTick} reclamações fora do tick do apito + ${ATRASO}`);
  // no tick: a fração
  const N = 20000;
  const conta = cl => {
    let n = 0, cond = 0, outro = 0, duas = 0;
    if (cl) m.classico = true; else delete m.classico;
    m.tick = t0 + ATRASO;
    for (let s = 1; s <= N; s++) {
      m.semente = s;
      const r = F.reclamacaoNaParada(m), r2 = F.reclamacaoNaParada(m);
      if (JSON.stringify(r) !== JSON.stringify(r2)) duas++;
      if (!r) continue;
      n++;
      if (r.motivo === 'conduta') cond++; else if (r.motivo !== 'reclamacao') outro++;
      if (r.id !== esp.id || r.time !== tf) outro++;
    }
    delete m.classico;
    return { n, cond, outro, duas };
  };
  const a = conta(false), b = conta(true);
  const dentro = (k, n, p) => Math.abs(k - n * p) <= 4 * Math.sqrt(n * p * (1 - p));
  const pc = R.chance * C.CLASSICO.reclama;
  if (!dentro(a.n, N, R.chance)) prob.push(`fração ${f3(a.n / N)} (chance ${R.chance})`);
  if (!dentro(b.n, N, pc)) prob.push(`clássico ${f3(b.n / N)} (esperado ${f3(pc)})`);
  if (!dentro(a.cond + b.cond, a.n + b.n, R.conduta)) prob.push(`conduta ${f3((a.cond + b.cond) / (a.n + b.n))} (esperado ${R.conduta})`);
  if (a.outro || b.outro) prob.push(`${a.outro + b.outro} decisões de outro jogador ou motivo`);
  if (a.duas || b.duas) prob.push(`${a.duas + b.duas} respostas diferentes na 2ª chamada`);
  if (JSON.stringify(m.rng) !== rng0) prob.push('o m.rng andou');
  reg(`R2. a decisão na cena montada (tiro livre direto no meio-campo): só no apito + ${ATRASO} passos, quem reclama é o mais perto do time que fez a falta, a fração = a chance (${N} sementes), × reclama no clássico, a conduta, o m.rng parado`,
    prob.length ? prob.join('; ') : `ok: ${f3(a.n / N)} sem o clássico (chance ${R.chance}), ${f3(b.n / N)} com ele (${f3(pc)}); conduta ${f3((a.cond + b.cond) / (a.n + b.n))}; quem reclama ${esp.id} a ${Math.hypot(esp.x - f.x, esp.z - f.z).toFixed(1).replace('.', ',')} m`,
    'ok', !prob.length);
}

// ------------------------------------------------------------------------------------------------ R3 quem não reclama
{
  const prob = [];
  const sementes = s => { const { m, t0 } = cenaApito(); m.tick = t0 + ATRASO; return { m, t0 }; };
  // o controlado de uma pessoa: o time que fez a falta (o 1) jogado por uma pessoa, o mais perto controlado por ela
  {
    const { m } = sementes();
    const f = m.partida.ultimaFalta, tf = 1;
    const p1 = maisPerto(m, tf, f.x, f.z), p2 = maisPerto(m, tf, f.x, f.z, p1.id);
    m.humanos = [1]; m.controlado[1] = p1.id; m.iaNaEntrada = { 1: false };
    let n = 0, ruim = 0;
    for (let s = 1; s <= 4000; s++) { m.semente = s; const r = F.reclamacaoNaParada(m); if (!r) continue; n++; if (r.id !== p2.id) ruim++; }
    if (!n) prob.push('com o controlado da pessoa ninguém reclamou');
    if (ruim) prob.push(`${ruim} reclamações sem ser do 2º mais perto (o controlado da pessoa reclamou?)`);
    // a mesma cena com a IA jogando pelo time (a marca na entrada): o controlado reclama de novo
    m.iaNaEntrada = { 1: true };
    let doCtrl = 0;
    for (let s = 1; s <= 4000; s++) { m.semente = s; const r = F.reclamacaoNaParada(m); if (r && r.id === p1.id) doCtrl++; }
    if (!doCtrl) prob.push('com a IA jogando pelo time o mais perto nunca reclamou');
  }
  // ninguém além da distância: o time que fez a falta inteiro longe
  {
    const { m } = sementes();
    const f = m.partida.ultimaFalta;
    for (const j of m.jogadores) if (j.time === 1) P.teleportar(j, f.x + (R.dist + 3) * (j.x >= f.x ? 1 : -1), j.z, 0);
    let n = 0;
    for (let s = 1; s <= 4000; s++) { m.semente = s; if (F.reclamacaoNaParada(m)) n++; }
    if (n) prob.push(`${n} reclamações com todos a mais de ${R.dist} m`);
  }
  // as paradas sem falta e o Livre
  for (const tipo of ['lateral', 'escanteio', 'tiroDeMeta', 'indireto', 'livre']) {
    const { m } = sementes();
    if (tipo === 'indireto') m.parada.direto = false;
    else if (tipo === 'livre') m.livre = { linha: [10, 10], goleiro: [true, true] };
    else m.parada.tipo = tipo;
    let n = 0;
    for (let s = 1; s <= 4000; s++) { m.semente = s; if (F.reclamacaoNaParada(m)) n++; }
    if (n) prob.push(`${n} reclamações no ${tipo}`);
  }
  reg(`R3. quem não reclama: o controlado de uma pessoa (reclama o 2º mais perto; com a IA no time, ele de novo), ninguém além de ${R.dist} m, nada no lateral, no escanteio, no tiro de meta, no tiro livre indireto e no Modo Livre`,
    prob.length ? prob.join('; ') : 'ok', 'ok', !prob.length);
}

// ------------------------------------------------------------------------------------------------ R4 no passo da partida
let achado = null;
{
  const prob = [];
  const { m, t0 } = cenaApito(11);
  // o laço anda até o passo antes da reclamação (a IA pelos dois times)
  while (m.tick < t0 + ATRASO - 1) P.passoPartida(m, P.entradaDemoPartida(m));
  const W = structuredClone(m);
  let comCartao = 0, semDecisao = 0, decisaoSemCartao = 0, fora = 0;
  const N = 600;
  for (let s = 1; s <= N; s++) {
    const w = structuredClone(W); w.semente = s;
    const ev = P.passoPartida(w, P.entradaDemoPartida(w));
    const cs = ev.filter(e => e.tipo === 'cartao' && (e.motivo === 'reclamacao' || e.motivo === 'conduta'));
    // a decisão pela função no mesmo mundo depois do passo (pura; ninguém foi expulso no 1º amarelo)
    const r = F.reclamacaoNaParada(w);
    if (cs.length) {
      comCartao++;
      if (!r || cs.length !== 1 || cs[0].id !== r.id || cs[0].motivo !== r.motivo || cs[0].cor !== 'amarelo') fora++;
      if (!achado) achado = { s, id: cs[0].id, motivo: cs[0].motivo };
    } else if (r) decisaoSemCartao++;
    else semDecisao++;
    if (w.tick !== t0 + ATRASO) prob.push(`o passo foi ao tick ${w.tick}`);
  }
  if (!comCartao) prob.push('nenhum cartão de reclamação');
  if (fora) prob.push(`${fora} cartões que não são o da decisão`);
  if (decisaoSemCartao) prob.push(`${decisaoSemCartao} decisões sem cartão`);
  // o 2º amarelo: o mesmo lance com quem reclama já amarelado
  if (achado) {
    const w = structuredClone(W); w.semente = achado.s; w.partida.cartoes[achado.id] = 1;
    const ev = P.passoPartida(w, P.entradaDemoPartida(w));
    const am = ev.find(e => e.tipo === 'cartao' && e.id === achado.id && e.cor === 'amarelo' && e.segundo);
    const ve = ev.find(e => e.tipo === 'cartao' && e.id === achado.id && e.cor === 'vermelho' && e.motivo === 'segundoAmarelo');
    if (!am || !ve || !w.expulsos.some(j => j.id === achado.id)) prob.push('o 2º amarelo por reclamação não expulsou');
  }
  // e sem a decisão nenhum cartão: os passos seguintes (o tick do apito + atraso + 1 em diante) sem reclamação
  {
    const w = structuredClone(W); w.semente = achado ? achado.s : 1;
    P.passoPartida(w, P.entradaDemoPartida(w));
    for (let i = 0; i < 40; i++) {
      const ev = P.passoPartida(w, P.entradaDemoPartida(w));
      if (ev.some(e => e.tipo === 'cartao' && (e.motivo === 'reclamacao' || e.motivo === 'conduta'))) { prob.push(`outra reclamação no tick ${w.tick}`); break; }
    }
  }
  reg(`R4. no passo da partida: o amarelo da reclamação sai no apito + ${ATRASO} passos para quem a decisão escolheu, só com ela (${N} sementes do mesmo lance); com um amarelo antes, o 2º e a expulsão`,
    prob.length ? prob.join('; ') : `ok: ${comCartao} cartões em ${N} (${f3(comCartao / N)}), ${semDecisao} sem decisão; o 2º amarelo expulsa`, 'ok', !prob.length);
}

// ------------------------------------------------------------------------------------------------ R5 a súmula, o TM e a cena
{
  const prob = [];
  const S = await imp(JS, 'sumula.js');
  const CC = await imp(JS, 'cena-cartao.js');
  const { m, t0 } = cenaApito(11);
  while (m.tick < t0 + ATRASO - 1) P.passoPartida(m, P.entradaDemoPartida(m));
  const su = S.criarSumula();
  m.semente = achado?.s ?? 1;
  const ev = P.passoPartida(m, P.entradaDemoPartida(m));
  S.sumulaPasso(su, m, ev);
  const c = ev.find(e => e.tipo === 'cartao');
  if (!c) prob.push('o lance do R4 não deu o cartão');
  else {
    if (!su.cartoes.some(x => x.id === c.id && x.cor === 'amarelo')) prob.push('a súmula não contou o cartão');
    const res = S.resultadoTM(su, m);
    const txt = JSON.stringify(res);
    const cartoesRes = res?.cartoes ?? res?.cards ?? null;
    if (!Array.isArray(cartoesRes) || !cartoesRes.length) prob.push(`o resultado ao TM sem o cartão (${txt.slice(0, 120)})`);
    // a cena: a reação de quem reclama
    const plano = CC.planejarCartao(m, { id: c.id, time: c.time, cor: 'amarelo', segundo: false, motivo: c.motivo });
    if (!plano) prob.push('a cena do cartão não planejou');
    else if (plano.disponiveis.includes('abertos') ? plano.variante !== 'abertos' : !plano.disponiveis.includes(plano.variante)) prob.push(`a reação ${plano.variante} (disponíveis ${plano.disponiveis.join(', ')})`);
    const plano2 = CC.planejarCartao(m, { id: c.id, time: c.time, cor: 'vermelho', segundo: true, motivo: c.motivo });
    if (plano2 && plano2.disponiveis.includes('segurado') && plano2.variante !== 'segurado') prob.push(`o 2º amarelo com ${plano2.variante}`);
    const plano3 = CC.planejarCartao(m, { id: c.id, time: c.time, cor: 'amarelo', segundo: false, motivo: c.motivo }, { variante: 'aceita' });
    if (plano3 && plano3.variante !== 'aceita') prob.push('a variante pedida não valeu por cima');
    // uma falta comum continua com o sorteio de sempre (a reação de quem reclama é só da reclamação)
    const plano4 = CC.planejarCartao(m, { id: c.id, time: c.time, cor: 'amarelo', segundo: false, motivo: 'temerario' });
    const vs = new Set();
    for (let k = 0; k < 30; k++) { m.tick += 7; const q = CC.planejarCartao(m, { id: c.id, time: c.time, cor: 'amarelo', segundo: false, motivo: 'temerario' }); if (q) vs.add(q.variante); }
    if (plano4 && vs.size < 2) prob.push('as faltas comuns perderam o sorteio das reações');
  }
  reg('R5. o cartão no caminho de hoje: a súmula e o resultado ao TM; a cena do cartão com a reação de quem reclama (A1 "abertos"; 2º amarelo V2 "segurado"), a variante pedida por cima, as faltas comuns com o sorteio de sempre',
    prob.length ? prob.join('; ') : 'ok', 'ok', !prob.length);
}

// ------------------------------------------------------------------------------------------------ R6 a pureza
{
  const prob = [];
  const copia = chance => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'golaco-reclama-'));
    fs.cpSync(JS, d, { recursive: true });
    const f = path.join(d, 'config.js'), src = fs.readFileSync(f, 'utf8');
    const novo = src.replace(/export const RECLAMACAO = \{ chance: [0-9.]+/, `export const RECLAMACAO = { chance: ${chance}`);
    if (novo === src) throw new Error('R6: não achei a RECLAMACAO no config.js');
    fs.writeFileSync(f, novo);
    return d;
  };
  const dA = copia(0.5), dB = copia(0);
  const PA = await imp(dA, 'partida.js'), SA = await imp(dA, 'sim.js'), PB = await imp(dB, 'partida.js'), SB = await imp(dB, 'sim.js');
  let comRecl = 0, diverge = 0, nRecl = 0, reclB = 0;
  const CADA = 30;
  for (let sem = 1001; sem < 1007; sem++) {
    const ma = PA.criarPartida({ semente: sem, minutosPorTempo: 2 }), mb = PB.criarPartida({ semente: sem, minutosPorTempo: 2 });
    let prim = null, igualDepois = true, difAntes = null;
    for (let i = 0; i < 2 * 2 * 3600 + 6000; i++) {
      const ea = PA.passoPartida(ma, PA.entradaDemoPartida(ma)), eb = PB.passoPartida(mb, PB.entradaDemoPartida(mb));
      for (const e of ea) if (e.tipo === 'cartao' && (e.motivo === 'reclamacao' || e.motivo === 'conduta')) { nRecl++; if (prim == null) prim = ma.tick; }
      for (const e of eb) if (e.tipo === 'cartao' && (e.motivo === 'reclamacao' || e.motivo === 'conduta')) reclB++;
      if (ma.tick % CADA === 0 || prim === ma.tick) {
        const ha = SA.hashMundo(ma), hb = SB.hashMundo(mb);
        if (prim == null || ma.tick < prim) { if (ha !== hb && difAntes == null) difAntes = ma.tick; }
        else if (ha !== hb) igualDepois = false;
      }
      if (ma.partida.estado === 'fim' && mb.partida.estado === 'fim') break;
    }
    if (difAntes != null) prob.push(`semente ${sem}: hash diferente no tick ${difAntes}, antes da 1ª reclamação (${prim ?? 'nenhuma'})`);
    if (prim != null) { comRecl++; if (!igualDepois) diverge++; }
  }
  fs.rmSync(dA, { recursive: true, force: true }); fs.rmSync(dB, { recursive: true, force: true });
  if (!comRecl) prob.push('nenhuma partida com reclamação na cópia de 0,5');
  if (diverge < comRecl) prob.push(`${comRecl - diverge} partidas com reclamação que não mudaram depois dela`);
  if (reclB) prob.push(`${reclB} reclamações na cópia com a chance 0`);
  reg('R6. a pureza (6 partidas IA × IA de 2 × 2 min, a lógica com a chance 0,5 × com 0): os hashes iguais até a 1ª reclamação, diferentes depois; com 0, nenhuma',
    prob.length ? prob.join('; ') : `ok: ${comRecl} de 6 partidas com reclamação (${nRecl} cartões), iguais antes e diferentes depois em todas`, 'ok', !prob.length);
}

fim();
