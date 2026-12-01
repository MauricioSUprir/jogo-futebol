// Disputa de pênaltis no MESMO jogo (item 37 da FILA; IFAB Regra 10.3; contrato "Prorrogação e pênaltis no jogo" no
// CONTRATOS.md): o mata-mata empatado depois da prorrogação (ou sem ela) decide nos pênaltis sem criar outro mundo — a cobrança
// é a do partida.js (a mesma do modo Pênaltis 3D, disputa.js), com quem estava em campo no fim. Metas:
//   Q1  parte do mundo da partida: os mesmos times, ninguém de fora entra (só batem os que estavam em campo no fim; os
//       substituídos e os expulsos nunca), o placar do JOGO fica o mesmo em todo passo da disputa (o da disputa à parte),
//       m.modo continua 'partida';
//   Q2  Regra 10.3: com um expulso, o time com mais jogadores reduz ao número do outro — sai o último de linha da fila (nunca o
//       goleiro) e ele nunca bate; ABAB; ninguém bate de novo antes de todos do time;
//   Q3  IA × IA até o fim em N jogos: o vencedor pela regra (vencedorDisputa), um disputaFim e um fimDeJogo (com o placar do
//       jogo e o da disputa), ninguém bate depois de decidido, a partida no 'fim';
//   Q4  o resultado do TM (sumula.js resultadoTM): homeGoals/awayGoals do jogo, os gols da disputa fora de `gols`, os chutes
//       e a posse sem a disputa, e `penaltis` {vencedor, placar, cobrancas} igual à disputa;
//   Q5  a pessoa: bate com o cobrador do time dela (o controlado na vez dela) e defende com o goleiro dela (na vez do outro);
//       com a trava do Rumo ao Estrelato o controle não sai do travado e a IA bate pelo time;
//   Q6  determinismo (a mesma semente = os mesmos hashes na disputa) e o estado da disputa no hash;
//   Q7  a edição do time é recusada na pausa antes dos pênaltis e na disputa (Regra 10.3: depois do jogo ninguém entra);
//   Q8  (informativo) a conversão na disputa do jogo × a do modo Pênaltis (a mesma cobrança);
//   Q9  duas pessoas (o mata-mata do Online de salas, dois aparelhos): os dois mundos com as mesmas entradas pelo passo do online
//       (online.js passoOnline) iguais do jogo ao fim da disputa; cada pessoa bate com o cobrador e defende com o goleiro dela
//       (o controle de cada lado na montagem); o bit IA de um lado no meio da disputa; o vencedor pela regra.
//   node tools/teste-penaltis-jogo.mjs [--js <pasta js>]   (--js mede outra versão: a base reprova)
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { tabelaTexto, fmt } from './lib/medidas.mjs';

const args = process.argv.slice(2);
const pastaJs = args.includes('--js') ? path.resolve(args[args.indexOf('--js') + 1]) : path.resolve(path.dirname(new URL(import.meta.url).pathname), '../js');
const imp = f => import(pathToFileURL(path.join(pastaJs, f)).href);

const linhas = [['teste', 'medido', 'meta', 'resultado']];
let falhas = 0;
function reg(nome, medido, meta, ok) { linhas.push([nome, medido, meta, ok ? 'PASSOU' : 'REPROVOU']); if (!ok) falhas++; }

const P = await imp('partida.js');
const DS = await imp('disputa.js');
const S = await imp('sim.js');
const SU = await imp('sumula.js');
const { PASSO } = await imp('config.js');
const MIN = 0.6;
const temVariante = typeof DS.iniciarDisputaNoJogo === 'function';
const passo = (m, ent = null, acoes = null) => P.passoPartida(m, ent ?? P.entradaDemoPartida(m), acoes);
function rodarAte(m, ate, max = 60000, cada = null) {
  for (let n = 0; n < max; n++) {
    const ev = passo(m);
    if (cada) cada(m, ev);
    if (ate(m, ev)) return n + 1;
  }
  return max;
}

/**
 * Jogo do mata-mata SEM prorrogação (direto aos pênaltis: o modo do TM que vai direto) que chega aos pênaltis: perto do apito do
 * 2º tempo a diferença do mata-mata passa a ser a do placar (escrita só aqui, no teste: todo jogo vai aos pênaltis). `antes(m)`
 * roda no intervalo (um vermelho pendente: sai na saída do 2º tempo). Devolve o mundo na pausa antes dos pênaltis, com a súmula.
 */
function jogoAtePenaltis(semente, opc = {}, antes = null) {
  const m = P.criarPartida({ semente, minutosPorTempo: MIN, mataMata: { prorrogacao: false }, ...opc });
  const s = SU.criarSumula();
  const cada = (mm, ev) => SU.sumulaPasso(s, mm, ev);
  // (o `antes` no intervalo: o cartão pendente sai na saída do 2º tempo — a bola morta dela)
  rodarAte(m, mm => mm.partida.estado === 'intervalo', 40000, cada);
  if (antes) antes(m);
  // (a diferença acompanha o placar a cada passo até o apito: um gol nos acréscimos também vai aos pênaltis)
  for (let n = 0; n < 40000 && m.partida.estado !== 'fim' && m.partida.seguinte !== 'penaltis'; n++) {
    if (m.partida.mataMata) m.partida.mataMata.diferenca = (m.placar[0] ?? 0) - (m.placar[1] ?? 0);
    cada(m, passo(m));
  }
  return { m, s };
}

if (!temVariante) {
  reg('Q1. A disputa parte do mundo da partida (disputa.js iniciarDisputaNoJogo)', 'não existe', 'existe', false);
} else {
  // ------------------------------------------------------------------ Q1–Q4 IA × IA (com um expulso em metade dos jogos)
  const N = 12;
  let q1 = 0, q1det = [], q2 = 0, q2n = 0, q2det = [], q3 = 0, q3det = [], q4 = 0, q4det = [];
  let kicks = 0, golsD = 0, abab = 0, filaOk = 0, depoisN = 0;
  for (let sem = 1; sem <= N; sem++) {
    const expulsa = sem % 2 === 0;
    let expulso = null;
    const { m, s } = jogoAtePenaltis(sem, {}, expulsa ? mm => {
      // um vermelho de verdade no time 1 (o cartão pendente sai na próxima bola morta: partida.js aplicarCartoesPendentes)
      const j = mm.jogadores.find(o => o.time === 1 && o.posicao !== 'GOL');
      expulso = j.id;
      mm.partida.cartoesPendentes.push({ id: j.id, cor: 'vermelho', motivo: 'teste' });
    } : null);
    if (m.partida.seguinte !== 'penaltis') { q1det.push(`sem ${sem}: não chegou aos pênaltis (${m.partida.estado})`); continue; }
    const emCampo = { 0: new Set(m.jogadores.filter(j => j.time === 0).map(j => j.id)), 1: new Set(m.jogadores.filter(j => j.time === 1).map(j => j.id)) };
    const placar0 = [m.placar[0], m.placar[1]];
    const chutes0 = [s.chutes[0], s.chutes[1]], gols0 = s.gols.length;
    const saiu = new Set([...m.times[0].saiu, ...m.times[1].saiu]);
    const exp = expulsa && expulso != null && !m.jogadores.some(j => j.id === expulso);
    const ks = [];
    let fins = 0, fimJ = null, placarMexeu = 0;
    rodarAte(m, (mm, ev) => {
      SU.sumulaPasso(s, mm, ev);
      if (mm.placar[0] !== placar0[0] || mm.placar[1] !== placar0[1]) placarMexeu++;
      for (const e of ev) {
        if (e.tipo === 'disputaCobranca') ks.push(e);
        if (e.tipo === 'disputaFim') fins++;
        if (e.tipo === 'fimDeJogo') fimJ = e;
      }
      return mm.disputa?.estado === 'fim';
    }, 60000);
    const D = m.disputa;
    // Q1
    const daPartida = m.modo === 'partida' && D?.noJogo && ks.every(k => emCampo[k.time].has(k.id) && !saiu.has(k.id));
    if (daPartida && placarMexeu === 0 && m.placar[0] === placar0[0] && m.placar[1] === placar0[1]) q1++;
    else q1det.push(`sem ${sem}: ${daPartida ? '' : 'cobrador de fora '}placar mexeu ${placarMexeu}`);
    // Q2 (com o expulso): 11 × 10 → o time 0 exclui 1 (o último de linha da fila), que nunca bate; ABAB; a fila
    if (expulsa) {
      q2n++;
      const ex = D.excluidos, j = ex.length === 1 ? m.jogadores.find(o => o.id === ex[0]) : null;
      const ordem0 = DS.ordemCobradores ? DS.ordemCobradores(m, 0) : [];
      const ultimoLinha = ordem0.filter(id => m.jogadores.find(o => o.id === id)?.posicao !== 'GOL').pop();
      const ok = exp && ex.length === 1 && j && j.time === 0 && j.posicao !== 'GOL' && ex[0] === ultimoLinha && !ks.some(k => ex.includes(k.id))
        && D.ordem[0].length === D.ordem[1].length;
      if (ok) q2++; else q2det.push(`sem ${sem}: expulso ${exp} · excluídos ${ex.join(',')} (último de linha ${ultimoLinha}) · filas ${D.ordem[0].length}/${D.ordem[1].length}`);
    }
    if (ks.every((k, i) => k.time === DS.timeDaCobranca(D.primeiro, i))) abab++;
    if (ks.every(k => k.id === DS.cobradorDa(D.ordem[k.time], k.n - 1))) filaOk++;
    // Q3
    const g = [0, 0], c = [0, 0];
    let cedo = false;
    for (let i = 0; i < ks.length - 1; i++) { c[ks[i].time]++; if (ks[i].resultado === 'gol') g[ks[i].time]++; if (DS.vencedorDisputa(g, c) != null) cedo = true; }
    if (cedo) depoisN++;
    const v = DS.vencedorDisputa(D.placar, D.chutes);
    if (D.estado === 'fim' && D.vencedor != null && v === D.vencedor && fins === 1 && fimJ && fimJ.placar[0] === placar0[0] && fimJ.placar[1] === placar0[1]
      && fimJ.penaltis?.[0] === D.placar[0] && fimJ.penaltis?.[1] === D.placar[1] && m.partida.estado === 'fim' && !cedo) q3++;
    else q3det.push(`sem ${sem}: estado ${D.estado} v ${D.vencedor}/${v} fins ${fins} fimDeJogo ${JSON.stringify(fimJ)}`);
    kicks += ks.length; golsD += ks.filter(k => k.resultado === 'gol').length;
    // Q4
    const r = SU.resultadoTM(s, m, {});
    const pr = r.penaltis;
    const okR = r.homeGoals === placar0[0] && r.awayGoals === placar0[1] && r.gols.length === gols0 && s.chutes[0] === chutes0[0] && s.chutes[1] === chutes0[1]
      && pr && pr.vencedor === D.vencedor && pr.placar[0] === D.placar[0] && pr.placar[1] === D.placar[1] && pr.cobrancas.length === ks.length
      && pr.cobrancas.every((q, i) => q.lado === ks[i].time && q.resultado === ks[i].resultado) && !r.prorrogacao;
    if (okR) q4++; else q4det.push(`sem ${sem}: ${JSON.stringify({ h: r.homeGoals, a: r.awayGoals, gols: r.gols.length, gols0, pen: pr && pr.placar })}`);
  }
  reg(`Q1. A disputa parte do mundo da partida: só quem estava em campo bate (nem substituído nem expulso), o placar do JOGO fica (${N} jogos)`,
    `${q1}/${N}${q1det.length ? ' — ' + q1det.slice(0, 3).join('; ') : ''}`, `${N}/${N}`, q1 === N);
  reg('Q2. Regra 10.3: com um expulso, o outro time exclui o último de linha da fila (nunca o goleiro; não bate); ABAB; a fila',
    `${q2}/${q2n}; ABAB ${abab}/${N}; fila ${filaOk}/${N}${q2det.length ? ' — ' + q2det.slice(0, 2).join('; ') : ''}`, `${q2n}/${q2n}; ${N}/${N}; ${N}/${N}`, q2 === q2n && q2n > 0 && abab === N && filaOk === N);
  reg('Q3. IA × IA até o fim: o vencedor pela regra, um disputaFim e um fimDeJogo (placar do jogo + o da disputa), ninguém bate depois de decidido',
    `${q3}/${N}; bateu depois em ${depoisN}${q3det.length ? ' — ' + q3det.slice(0, 2).join('; ') : ''}`, `${N}/${N}; 0`, q3 === N && depoisN === 0);
  reg('Q4. O resultado do TM: o placar e os gols do jogo (a disputa fora deles), os chutes sem a disputa, penaltis = a disputa',
    `${q4}/${N}${q4det.length ? ' — ' + q4det.slice(0, 2).join('; ') : ''}`, `${N}/${N}`, q4 === N);

  // ------------------------------------------------------------------ Q8 (informativo) a conversão
  const conv = kicks ? golsD / kicks : 0;
  let gm = 0, km = 0;
  for (let sem = 1; sem <= 12; sem++) {
    const md = DS.criarDisputa({ semente: sem });
    for (let n = 0; n < 60000 && md.disputa.estado !== 'fim'; n++) {
      const ev = DS.passoDisputa(md, DS.entradaDemoDisputa(md));
      for (const e of ev) if (e.tipo === 'disputaCobranca') { km++; if (e.resultado === 'gol') gm++; }
    }
  }
  linhas.push(['Q8. (informativo) Conversão: a disputa do jogo × o modo Pênaltis (a mesma cobrança)', `${fmt(100 * conv, 0)}% (${golsD}/${kicks}) × ${fmt(100 * gm / Math.max(1, km), 0)}% (${gm}/${km})`, 'real ~70–76%', 'INFO']);

  // ------------------------------------------------------------------ Q5 a pessoa bate e defende; a trava
  {
    const { m } = jogoAtePenaltis(3);
    const h = m.timeHumano ?? 0;
    let vezBate = 0, okBate = 0, vezDef = 0, okDef = 0, gol = false;
    // a pessoa: o analógico para a direita e o CHUTE segurado 0,4 s quando o cobrador dela está pronto; defendendo, nada
    rodarAte(m, (mm, ev) => {
      for (const e of ev) if (e.tipo === 'disputaCobranca' && e.time === h && e.resultado === 'gol') gol = true;
      const D = mm.disputa;
      if (D && D.estado === 'cobranca') {
        if (D.vez === h) { vezBate++; if (mm.controlado[h] === D.cobrador) okBate++; }
        else { vezDef++; if (mm.controlado[h] === D.goleiro) okDef++; }
      }
      return mm.disputa?.estado === 'fim';
    }, 60000);
    void gol;
    // com a trava (o Rumo ao Estrelato; criarPartida({trava})): o controle nunca sai do travado
    const m0 = P.criarPartida({ semente: 4, minutosPorTempo: MIN });
    const tv0 = m0.jogadores.find(j => j.time === 0 && j.posicao === 'ATA')?.id ?? m0.jogadores.find(j => j.time === 0 && j.posicao !== 'GOL').id;
    const { m: mt } = jogoAtePenaltis(4, { trava: tv0 });
    const tv = mt.trava?.[mt.timeHumano ?? 0];
    let saiuDoTravado = 0, nT = 0, kT = 0;
    rodarAte(mt, (mm, ev) => {
      for (const e of ev) if (e.tipo === 'disputaCobranca') kT++;
      if (mm.disputa) { nT++; if (mm.controlado[mm.timeHumano ?? 0] !== tv && mm.jogadores.some(j => j.id === tv)) saiuDoTravado++; }
      return mm.disputa?.estado === 'fim';
    }, 60000);
    reg('Q5. A pessoa bate com o cobrador do time dela e defende com o goleiro dela; com a trava, o controle fica no travado e a disputa acaba',
      `bate: controlado ${okBate}/${vezBate} · defende: ${okDef}/${vezDef} · trava: fora do travado em ${saiuDoTravado}/${nT} passos, ${kT} cobranças, ${mt.disputa?.estado}`,
      'todos · todos · 0, fim', vezBate > 0 && okBate === vezBate && vezDef > 0 && okDef === vezDef && tv === tv0 && saiuDoTravado === 0 && mt.disputa?.estado === 'fim' && kT >= 6);
  }

  // ------------------------------------------------------------------ Q6 determinismo e o estado no hash
  {
    const um = () => {
      const { m } = jogoAtePenaltis(5);
      const hs = [];
      rodarAte(m, mm => { if (mm.tick % 60 === 0) hs.push(S.hashMundo(mm)); return mm.disputa?.estado === 'fim'; }, 60000);
      return { hs, m };
    };
    const a = um(), b = um();
    const iguais = a.hs.length === b.hs.length && a.hs.every((x, i) => x === b.hs[i]);
    // o estado da disputa entra no hash: o mesmo mundo com o placar da disputa trocado dá outro hash
    const c = structuredClone(a.m), h0 = S.hashMundo(c);
    c.disputa.placar[0]++;
    const mudou = S.hashMundo(c) !== h0;
    reg('Q6. Determinismo: a mesma semente dá os mesmos hashes na disputa; o estado da disputa está no hash',
      `${a.hs.length} hashes ${iguais ? 'iguais' : 'diferentes'} · placar da disputa no hash: ${mudou ? 'sim' : 'não'}`, 'iguais · sim', iguais && a.hs.length > 10 && mudou);
  }

  // ------------------------------------------------------------------ Q7 a edição recusada depois do jogo
  {
    const { m } = jogoAtePenaltis(6);
    const ed = () => {
      const s = m.times[0];
      return { tipo: 'editarTime', time: 0, base: s.versao, formacao: s.formacao, vagas: { ...s.vagas }, tatica: { ...s.tatica }, substituicoes: [] };
    };
    const v0 = m.times[0].versao;
    const ev1 = P.passoPartida(m, P.entradaDemoPartida(m), [ed()]);
    rodarAte(m, mm => !!mm.disputa, 20000);
    const ev2 = P.passoPartida(m, P.entradaDemoPartida(m), [ed()]);
    const rec = e => e.some(x => x.tipo === 'edicaoRecusada');
    reg('Q7. A edição do time é recusada na pausa antes dos pênaltis e na disputa (Regra 10.3)',
      `pausa: ${rec(ev1) ? 'recusada' : 'aceita'} · disputa: ${rec(ev2) ? 'recusada' : 'aceita'} · versão ${v0} → ${m.times[0].versao}`,
      'recusada · recusada · igual', rec(ev1) && rec(ev2) && m.times[0].versao === v0);
  }
}

// ------------------------------------------------------------------ Q9 duas pessoas: o mata-mata do online (dois aparelhos)
// Dois mundos iguais (os dois aparelhos) com as MESMAS entradas pelo passo do online (online.js passoOnline: o bit IA vira a
// entrada da IA daquele time): no jogo o bit IA dos dois (o online com o menu aberto); na disputa, a pessoa de cada lado — quem
// bate segura o CHUTE ~0,35 s e solta com o analógico num canto, quem defende escolhe um lado — e, a cada 4 cobranças, o bit IA
// de um dos lados (o menu aberto no meio da disputa).
{
  let O = null;
  try { O = await imp('online.js'); } catch (_) { O = null; }
  const FNS = { passoPartida: P.passoPartida, entradaDemoPartida: P.entradaDemoPartida };
  const { BOTAO, PARTIDA } = await imp('config.js');
  const casos = [], ruins = [];
  let hashDif = 0, ctrlRuim = 0, kicksPessoa = 0, kicksCedo = 0, nCob = 0;
  for (const sem of [21, 22, 23]) {
    const cria = () => P.criarPartida({ semente: sem, minutosPorTempo: MIN, humanos: [0, 1], mataMata: { prorrogacao: false } });
    const A = cria(), B = cria();
    if (!A.partida.mataMata || !O) { ruins.push(`sem ${sem}: ${O ? 'o mata-mata recusado com duas pessoas' : 'sem online.js'}`); continue; }
    let r = (sem * 2654435761) >>> 0 || 1;
    const sorteio = () => { r ^= r << 13; r >>>= 0; r ^= r >>> 17; r ^= r << 5; r >>>= 0; return r / 4294967296; };
    const IA = { x: 0, z: 0, botoes: 0, ia: true };
    let fim = null, segura = 0, canto = 1, lado = 1, kAtual = -1, iaLado = -1, chutou = true, iniK = 0;
    for (let n = 0; n < 80000 && !fim; n++) {
      const D = A.disputa;
      // (perto do apito a diferença acompanha o placar: todo jogo do teste vai aos pênaltis — a mesma escrita nos dois mundos)
      if (!D && A.partida.tempo === 2 && A.partida.estado !== 'intervalo') for (const m of [A, B]) m.partida.mataMata.diferenca = m.placar[0] - m.placar[1];
      let e = { 0: IA, 1: IA };
      if (D && D.estado === 'cobranca' && A.parada && !A.parada.rolou) {
        const k = D.cobrancas.length;
        if (k !== kAtual) {
          kAtual = k; segura = 0; canto = sorteio() < 0.5 ? -1 : 1; lado = sorteio() < 0.5 ? -1 : 1; chutou = false; iniK = A.parada.inicio;
          iaLado = k % 4 === 3 ? (k % 8 === 3 ? D.vez : 1 - D.vez) : -1;
          nCob++;
          if (A.controlado[D.vez] !== D.cobrador || A.controlado[1 - D.vez] !== D.goleiro) ctrlRuim++;
        }
        const pronta = A.tick >= A.parada.pronta;
        const bate = pronta ? (segura < 21 ? BOTAO.CHUTE : 0) : 0;
        if (pronta) segura++;
        const eB = { x: 0.6, z: 0.8 * canto, botoes: bate }, eG = { x: 0, z: lado, botoes: 0 };
        e = { [D.vez]: iaLado === D.vez ? IA : eB, [1 - D.vez]: iaLado === 1 - D.vez ? IA : eG };
      }
      const evA = O.passoOnline(A, e, null, FNS), evB = O.passoOnline(B, e, null, FNS);
      // (a bola rolou: o estado 'chute' da disputa — antes de a IA assumir a cobrança da pessoa, PARTIDA.cobrancaHumanoMax)
      if (A.disputa && !chutou && A.disputa.estado === 'chute') {
        chutou = true;
        if (iaLado !== A.disputa.vez) { kicksPessoa++; if (A.tick - iniK < Math.round(PARTIDA.cobrancaHumanoMax * 60)) kicksCedo++; }
      }
      if (n % 60 === 0 && S.hashMundo(A) !== S.hashMundo(B)) hashDif++;
      const f = evA.find(x => x.tipo === 'fimDeJogo' && x.penaltis);
      if (f) fim = { f, nB: evB.some(x => x.tipo === 'fimDeJogo' && x.penaltis) };
    }
    const D = A.disputa;
    const ok = !!fim && fim.nB && D?.vencedor != null && D.vencedor === DS.vencedorDisputa(D.placar, D.chutes) && S.hashMundo(A) === S.hashMundo(B);
    casos.push(`${sem}: ${fim ? `${D.placar[0]}×${D.placar[1]} (${D.cobrancas.length} cobr.)` : 'não acabou'}`);
    if (!ok) ruins.push(`sem ${sem}: ${fim ? 'o fim' : 'não acabou'}`);
  }
  const cedo = kicksPessoa ? kicksCedo / kicksPessoa : 0;
  reg('Q9. Duas pessoas (o mata-mata do online, dois aparelhos): os dois mundos com as mesmas entradas iguais do apito ao fim da disputa; cada uma bate com o cobrador e defende com o goleiro dela; o bit IA no meio dela; o vencedor pela regra',
    `${casos.join(' · ')} · hash diferente ${hashDif}× · controle fora ${ctrlRuim}/${nCob} · a pessoa bateu antes da IA assumir ${kicksCedo}/${kicksPessoa}${ruins.length ? ' · ' + ruins.join('; ') : ''}`,
    '3 fins · 0 · 0 · ≥ 90%', ruins.length === 0 && casos.length === 3 && hashDif === 0 && ctrlRuim === 0 && nCob > 0 && cedo >= 0.9);
}

console.log(tabelaTexto(linhas));
console.log(falhas ? `\nteste-penaltis-jogo: ${falhas} REPROVADO(S)` : '\nteste-penaltis-jogo: PASSOU');
process.exit(falhas ? 1 : 0);
