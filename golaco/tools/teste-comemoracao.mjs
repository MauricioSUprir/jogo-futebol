// Comemoração do gol em Node (pedido do dono de 11/10: "não tem cena de comemoração!!!"): js/comemoracao.js, a cena pura.
// Gols: 5 NATURAIS da partida IA × IA (o 1º gol de sementes conhecidas; se uma delas parar de ter gol, as próximas) e 3
// ROTEIRIZADOS (o roteiro de tools/lib/gol-roteirizado.mjs em Node: time 0, time 1 — cena curta, a IA contra o humano —
// e um gol contra). Em cada cena (até o fim, ≤ 8,5 s), por tick:
//   1) sem NaN; ossos (coxa, canela, braço, antebraço) com o comprimento certo a ±0,5 cm;
//   2) pé plantado ≤ 0,05 m/s e pé no ar ≤ 1,0·(2,5v + 3)·dt — a régua do teste-patinacao (o goleiro na defesa desenhada
//      com a mesma regra da rotação do corpo) —, fora dos golpes (deslize, pulo, giro, pulo do grupo);
//   3) o autor a ≤ 3 m do alvo em ≤ 4,5 s;
//   4) com ≥ 2 colegas a ≤ 45 m do alvo, ≥ 2 colegas a ≤ 1,2 m do autor até 6,5 s (cena normal; a curta não tem abraço);
//   5) pelves a ≥ 0,40 m uma da outra (ninguém dentro de ninguém);
//   6) golpes: de joelhos com os dois joelhos entre 0,02 e 0,12 m do chão (e nunca abaixo de 0,02 no deslize); pulo
//      com os dois pés ≥ 0,2 m do chão por ≥ 0,4 s; céu com as duas mãos ≥ 0,2 m acima da cabeça por ≥ 0,5 s;
//   7) mãos do autor acima da cabeça ≥ 1 s em toda cena;
//   8) time que sofreu: depois de 1,2 s, ≥ 70% com gesto de lamento (mãos na cintura ou na cabeça) e ninguém acima de
//      2,5 m/s;
//   9) duração: cena normal 6–8,5 s, curta ≤ 5,5 s; fases na ordem rede → corrida → final → (abraço) → reação → fim;
//  10) variedade: em 12 gols (os 8 + 4 roteirizados em outras sementes), ≥ 4 finalizações diferentes e nunca a mesma
//      duas vezes seguidas;
//  11) pureza: hashMundo antes = depois da cena (o mundo não é tocado); a pose no tick k é a mesma andando a cena tick a
//      tick ou em quadros de tamanhos variados (avancarCena); a mesma cena duas vezes = as mesmas poses;
//  12) custo ≤ 0,6 ms por tick (a mediana de 5 medidas de cada cena: a máquina é dividida). O tempo é a parede MENOS a
//      espera do fio na fila do escalonador (/proc/thread-self/schedstat, como o teste-custo): no CI dividido o fio ficava
//      parado fora da CPU e a parede passava da meta (0,638 ms no deploy de c4d8067d) sem a cena custar mais. A mediana,
//      não a melhor: com a CPU muito disputada a espera às vezes passa da parede por arredondamento e daria 0;
//  14) (contraprova de 14/10) gol com quem cabeceou AINDA NO AR (o cabeceio de muito perto: ~1 em 100 gols de cabeça no
//      canhão da pequena área): a cena termina o pulo do cabeceio (cabeceio.js) — o tornozelo desenhado anda no máximo a
//      régua do pé no ar ((2,5·v + 3)·dt) e a pelve no máximo 0,06 m por tick (no pulo mais alto ela anda ~0,05). Antes a
//      cena andava o corpo pela locomoção e os pés pela passada no chão: o tornozelo saltava 0,2 m e a pelve 0,19 m num tick;
//  13) (contraprova) plano da reação: ninguém além de quem reage a < 2 m da lente dentro do quadro, no PC e no celular
//      (nas 8 cenas e em mais 12 gols naturais — todos os gols das partidas das sementes 101 em diante —, cada uma também
//      com um jogador parado na frente da lente). Contraprova de 15/10: na cena curta a reação dura até 2 s e a escolha do
//      giro só olhava o 1º segundo e o quadro do PC — no 1º gol da semente 29 um colega correndo para o abraço passou
//      rente à lente no celular (2/121 quadros). E a FOLGA do bloqueio (01/11, C7): o jogador parado do bloqueio nunca a
//      < 2,3 m dentro de 1,25 × o quadro — o obstáculo parado a escolha conhece, então não pode deixá-lo rente à régua: no
//      CI de 522a4e36 a mudança das partidas levou um plano rente (ele na borda do quadro do celular, o joelho 0,5 m mais
//      fundo que o centro) para dentro dela (1º gol da semente 32: 13/60 quadros); a escolha antiga passa na régua nas
//      partidas de agora, mas não na folga (semente 103 @9611).
//  15) (item 31) o CARTÃO DO AUTOR (js/autor-cartao.js, puro): autorDoCartao = o autor nos gols dos dois times, nada no gol
//      contra nem no gol sem autor; a janela em toda cena (as 8): entra 0,4 s depois do 1º corte (= 1,6 s), na tela ≥ 3,0 s na
//      cena normal e ≥ 2,2 s na curta, some ≥ 0,3 s antes do fim da cena (o replay) com a duração que ela TEVE (o kFim encurta), e
//      nunca no plano da rede (PC e celular). Na versão sem js/autor-cartao.js REPROVA.
//  16–18) (pedido do dono de 12/10: "quando sai gol, pode ter cenas de torcida e treinador comemorando") os CORTES do gol, com os
//      enquadramentos da torcida pelos trilhos do pré-jogo (js/comemoracao-cortes.js) e o treinador pelo gancho (tecnicos.js
//      treinadorDoTime): 16) a torcida no fim do abraço — 0,8–1,5 s, depois de ≥ 1,0 s de contraplano, com o abraço ≥ 1,8 s —, a
//      câmera = o trilho de torcida do pré-jogo do time que marcou (≤ 5 cm da curva), a lente a ≥ 2,5 m de todo ator, sem repetir
//      o enquadramento do gol anterior, nada na cena curta, o cartão do autor fora antes do 1º corte; 17) os cortes só mudam a câmera — os atores tick a tick e o fim
//      IGUAIS com a torcida, e com o treinador iguais até o fim de antes + 90 ticks —; 18) o treinador: 90 ticks entre o abraço e
//      a reação nos 3 gestos com as mãos no alto ≥ 0,5 s (nos socos, somados), dentro da área técnica, parado na frente dela, sem NaN e com os ossos
//      certos, e a câmera de frente para ele (≤ 45°), ele inteiro no quadro do PC e do celular (≥ 40% da altura), ninguém colado na
//      lente (a régua do 13), a lente no gramado e fora dos sólidos; o gesto nunca o do gol anterior. Na versão sem os cortes
//      (origin/main antes deste item) REPROVAM.
// "Antes" (informativo): o pós-gol da versão sem cena, medido na simulação (a IA leva o autor de volta; nenhuma mão acima
// da cabeça; colega mais perto a 16–24 m). Na versão sem js/comemoracao.js o teste REPROVA (o módulo não existe).
//   node tools/teste-comemoracao.mjs [--js <pasta js>] [--detalhe]
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { carregarNode, golRoteirizadoNode, golNaturalNode, golsNaturaisNode } from './lib/gol-node.mjs';
import fs from 'node:fs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const pastaJs = args.includes('--js') ? path.resolve(args[args.indexOf('--js') + 1]) : path.resolve(AQUI, '../js');
const detalhe = args.includes('--detalhe');
const imp = f => import(pathToFileURL(path.join(pastaJs, f)).href);

const linhas = [];
let falhas = 0;
const f2 = v => (Number.isFinite(v) ? v.toFixed(2) : String(v));
const f3 = v => (Number.isFinite(v) ? v.toFixed(3) : String(v));
function reg(nome, medido, meta, ok, info = false) { linhas.push({ nome, medido, meta, ok: !!ok, info }); if (!ok && !info) falhas++; }
function imprimir() {
  const larg = Math.max(...linhas.map(l => l.nome.length));
  for (const l of linhas) console.log(`${l.info ? 'INFO    ' : l.ok ? 'PASSOU  ' : 'REPROVOU'}  ${l.nome.padEnd(larg)}  ${l.medido}   (meta: ${l.meta})`);
  console.log(falhas ? `\nteste-comemoracao: REPROVOU (${falhas})` : '\nteste-comemoracao: PASSOU');
}

const L = await carregarNode(pastaJs);
const { P, C } = L;
const S = await imp('sim.js');
const A = await imp('anim.js');
const G = await imp('goleiro.js');
const { J, NJ } = A;
const { PASSO, JOGADOR } = C;
const TORN = JOGADOR.alturaTornozelo;

// ------------------------------------------------------------------------------------------------ antes (sem cena)
{
  // o pós-gol da simulação (o que a página mostrava: a IA leva cada um para a posição, nada de pose de comemoração)
  const g = golRoteirizadoNode(L, { semente: 5, time: 0 });
  if (g) {
    const m = g.m, autor = m.jogadores.find(j => j.id === g.gol.id), out = new Float32Array(NJ * 3);
    let mao = 0, colegaMin = Infinity, saida = null;
    for (let i = 0; i < 200 && saida == null; i++) {
      const ev = P.passoPartida(m, P.entradaDemoPartida(m), null);
      if (ev.some(e => e.tipo === 'saida')) { saida = m.tick - g.golTick; break; }
      A.pose(autor, m, out);
      if (out[J.maoE * 3 + 1] > out[J.cabeca * 3 + 1] || out[J.maoD * 3 + 1] > out[J.cabeca * 3 + 1]) mao++;
      for (const c of m.jogadores) if (c.time === autor.time && c !== autor && c.posicao !== 'GOL') colegaMin = Math.min(colegaMin, Math.hypot(c.x - autor.x, c.z - autor.z));
    }
    reg('antes: o pós-gol da simulação (sem cena)', `saída ${saida} ticks depois do gol; mão acima da cabeça ${mao} ticks; colega mais perto ${f2(colegaMin)} m`, 'informativo', true, true);
  }
}

let CM = null;
try { CM = await imp('comemoracao.js'); } catch (e) { CM = null; }
if (!CM) {
  reg('módulo js/comemoracao.js (a cena de comemoração)', 'não existe (sem cena: o pós-gol é só a câmera do gol)', 'existe', false);
  imprimir();
  process.exit(1);
}

// ------------------------------------------------------------------------------------------------ gols
const CONHECIDAS = [13, 34, 46, 52, 98]; // as da partida depois das regras da B (#670); a procura segue até a semente 200
const gols = [];
{
  const usadas = new Set();
  const tentar = s => { if (usadas.has(s)) return; usadas.add(s); const g = golNaturalNode(L, s, 4000); if (g && !g.gol.contra) gols.push({ ...g, nome: `natural (semente ${s})` }); };
  // o gol contra natural fica de fora (a semente passa): o contra é o roteirizado, e as metas por autor contam os 5 naturais
  for (const s of CONHECIDAS) { if (gols.length >= 5) break; tentar(s); }
  for (let s = 1; s <= 200 && gols.length < 5; s++) tentar(s);
  reg('gols naturais (IA × IA) achados', gols.map(g => `s${g.semente}@${g.golTick} t${g.gol.time}`).join(', '), '5', gols.length === 5);
  const r0 = golRoteirizadoNode(L, { semente: 5, time: 0 });
  if (r0) gols.push({ ...r0, nome: 'roteirizado time 0' });
  const r1 = golRoteirizadoNode(L, { semente: 5, time: 1 });
  if (r1) gols.push({ ...r1, nome: 'roteirizado time 1 (curta)' });
  // gol contra: o mesmo lance, mas a bola entrou de um zagueiro do time 1 (o autor de verdade é dele)
  const rc = golRoteirizadoNode(L, { semente: 7, time: 0, dist: 8, z0: -2 });
  if (rc) {
    const b = rc.m.bola.p;
    let z = null, dm = Infinity;
    for (const j of rc.m.jogadores) { if (j.time === 0 || j.posicao === 'GOL') continue; const d = Math.hypot(j.x - b.x, j.z - b.z); if (d < dm) { dm = d; z = j; } }
    gols.push({ ...rc, gol: { ...rc.gol, id: z.id, contra: true }, nome: `roteirizado gol contra (do ${z.id})` });
  }
  reg('gols roteirizados (time 0, time 1, contra)', `${gols.length - 5 < 0 ? 0 : gols.length - Math.min(5, gols.length)}`, '3', gols.length >= 8);
}

// ------------------------------------------------------------------------------------------------ medidas de uma cena
const ossos = [[J.quadrilE, J.joelhoE, JOGADOR.coxa], [J.joelhoE, J.tornozeloE, JOGADOR.canela], [J.quadrilD, J.joelhoD, JOGADOR.coxa], [J.joelhoD, J.tornozeloD, JOGADOR.canela],
  [J.ombroE, J.cotoveloE, A.BRACO], [J.cotoveloE, J.maoE, A.ANTEBRACO], [J.ombroD, J.cotoveloD, A.BRACO], [J.cotoveloD, J.maoD, A.ANTEBRACO]];
const dist3 = (o, a, b) => Math.hypot(o[a * 3] - o[b * 3], o[a * 3 + 1] - o[b * 3 + 1], o[a * 3 + 2] - o[b * 3 + 2]);
const TORNS = [J.tornozeloE, J.tornozeloD];
const PERNA = 0.9;

function medirCena(g, opcPlano = {}) {
  const m = g.m;
  const h0 = S.hashMundo(m);
  const plano = CM.planejarComemoracao(m, g.gol, { timeHumano: 0, ...opcPlano });
  const c = CM.criarCena(plano, m);
  const n = c.atores.length;
  const r = {
    plano, nan: 0, osso: 0, plantado: 0, razao: 0, piorPe: null, chegou: null, dois: null, pelve: Infinity, piorPelve: null,
    joelhoDeslize: Infinity, joelhoMin: Infinity, joelhoMax: -Infinity, ticksJoelho: 0, puloTicks: 0, ceuTicks: 0, maoAcima: 0,
    sofreuGesto: 0, sofreuN: 0, sofreuVel: 0, fases: [], ticks: 0,
  };
  const ant = c.atores.map(() => ({ t: [new Float64Array(3), new Float64Array(3)], pes: [{}, {}], v: 0, noAr: true, merg: false, tronco: [0, 0, 0], pel: [0, 0, 0], ok: false }));
  while (!c.acabou && r.ticks < 9 * 60) {
    CM.passoCena(c); r.ticks++;
    const t = c.k * PASSO;
    const fase = CM.faseEm(c, c.k);
    if (r.fases[r.fases.length - 1] !== fase) r.fases.push(fase);
    const au = c.autor;
    for (let i = 0; i < n; i++) {
      const a = c.atores[i], o = a.atu, j = a.j;
      for (let q = 0; q < NJ * 3; q++) if (!Number.isFinite(o[q])) { r.nan++; break; }
      for (const [x, y, L0] of ossos) r.osso = Math.max(r.osso, Math.abs(dist3(o, x, y) - L0));
      // pés (a régua do teste-patinacao)
      const s0 = ant[i];
      const merg = a.goleiro && j.mergulho && G.mergulhoAtivo(j, c.mF.tick);
      const v0 = Math.hypot(j.vx, j.vz);
      const tronco = [o[J.peito * 3] - o[J.pelve * 3], o[J.peito * 3 + 1] - o[J.pelve * 3 + 1], o[J.peito * 3 + 2] - o[J.pelve * 3 + 2]];
      const pel = [o[J.pelve * 3], o[J.pelve * 3 + 1], o[J.pelve * 3 + 2]];
      if (s0.ok && !a.noAr && !s0.noAr) {
        let v = Math.max(v0, s0.v);
        if (merg || s0.merg) {
          const A1 = s0.tronco, B1 = tronco, la = Math.hypot(...A1) || 1, lb = Math.hypot(...B1) || 1;
          const giro = Math.acos(Math.max(-1, Math.min(1, (A1[0] * B1[0] + A1[1] * B1[1] + A1[2] * B1[2]) / (la * lb)))) / PASSO;
          v = Math.min(6, Math.max(v, Math.hypot(pel[0] - s0.pel[0], pel[1] - s0.pel[1], pel[2] - s0.pel[2]) / PASSO, giro * PERNA));
        }
        for (let p = 0; p < 2; p++) {
          const it = TORNS[p];
          const d = Math.hypot(o[it * 3] - s0.t[p][0], o[it * 3 + 1] - s0.t[p][1], o[it * 3 + 2] - s0.t[p][2]);
          const vp = d / PASSO, pe = j.pes[p], pa = s0.pes[p];
          if (pa.apoio && pe.apoio && pa.x === pe.x && pa.z === pe.z && vp > r.plantado) { r.plantado = vp; if (vp > 0.05) r.piorPlantado = { id: a.id, papel: CM.PAPEIS[a.papel], t: +t.toFixed(2), vp: +vp.toFixed(3) }; }
          const razao = vp / (2.5 * v + 3);
          if (razao > r.razao) { r.razao = razao; r.piorPe = { id: a.id, papel: CM.PAPEIS[a.papel], t: +t.toFixed(2), vp: +vp.toFixed(2), v: +v.toFixed(2), merg }; }
        }
      }
      s0.ok = true; s0.noAr = a.noAr; s0.v = v0; s0.merg = merg; s0.tronco = tronco; s0.pel = pel;
      for (let p = 0; p < 2; p++) { const it = TORNS[p]; s0.t[p][0] = o[it * 3]; s0.t[p][1] = o[it * 3 + 1]; s0.t[p][2] = o[it * 3 + 2]; s0.pes[p] = { apoio: j.pes[p].apoio, x: j.pes[p].x, z: j.pes[p].z }; }
      // time que sofreu: depois de 1,2 s
      if (a.time !== plano.time && t > 1.2) {
        r.sofreuN++;
        if (v0 > r.sofreuVel) { r.sofreuVel = v0; r.piorSofreu = { id: a.id, t: +t.toFixed(2), v: +v0.toFixed(2), merg }; }
        const ombro = Math.max(o[J.ombroE * 3 + 1], o[J.ombroD * 3 + 1]), pelveY = o[J.pelve * 3 + 1];
        const cabeca = o[J.maoE * 3 + 1] > ombro + 0.05 && o[J.maoD * 3 + 1] > ombro + 0.05;
        const cintura = Math.abs(o[J.maoE * 3 + 1] - pelveY) < 0.18 && Math.abs(o[J.maoD * 3 + 1] - pelveY) < 0.18;
        if (cabeca || cintura) r.sofreuGesto++;
      }
    }
    // pelves
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      const oa = c.atores[p].atu, ob = c.atores[q].atu;
      const d = Math.hypot(oa[J.pelve * 3] - ob[J.pelve * 3], oa[J.pelve * 3 + 2] - ob[J.pelve * 3 + 2]);
      if (d < r.pelve) { r.pelve = d; r.piorPelve = { a: c.atores[p].id, b: c.atores[q].id, t: +t.toFixed(2) }; }
    }
    // autor: alvo, colegas, mãos, golpes
    const oa = au.atu;
    if (r.chegou == null && Math.hypot(au.j.x - c.alvo.x, au.j.z - c.alvo.z) <= 3) r.chegou = t;
    let perto = 0;
    for (const a of c.atores) if (a.papel === 1 && Math.hypot(a.j.x - au.j.x, a.j.z - au.j.z) <= 1.2) perto++;
    if (r.dois == null && perto >= 2) r.dois = t;
    const cab = oa[J.cabeca * 3 + 1];
    if (oa[J.maoE * 3 + 1] > cab || oa[J.maoD * 3 + 1] > cab) r.maoAcima++;
    if (oa[J.maoE * 3 + 1] >= cab + 0.2 && oa[J.maoD * 3 + 1] >= cab + 0.2) r.ceuTicks++;
    if (c.variante === 'joelhos' && c.kFinal >= 0) {
      const ky = Math.min(oa[J.joelhoE * 3 + 1], oa[J.joelhoD * 3 + 1]), kY = Math.max(oa[J.joelhoE * 3 + 1], oa[J.joelhoD * 3 + 1]);
      if (au.desliza || au.ajoelhado) r.joelhoDeslize = Math.min(r.joelhoDeslize, ky);
      if (au.ajoelhado && !au.noAr) { r.joelhoMin = Math.min(r.joelhoMin, ky); r.joelhoMax = Math.max(r.joelhoMax, kY); r.ticksJoelho++; }
    }
    if (Math.min(oa[J.tornozeloE * 3 + 1], oa[J.tornozeloD * 3 + 1]) >= TORN + 0.2) r.puloTicks++;
  }
  r.duracao = r.ticks * PASSO;
  r.hashIgual = h0 === S.hashMundo(m);
  r.c = c;
  return r;
}

// ------------------------------------------------------------------------------------------------ as 8 cenas
const res = [];
for (const g of gols) res.push({ g, r: medirCena(g) });
const resumo = [];
for (const { g, r } of res) {
  const p = r.plano;
  resumo.push(`${g.nome}: ${p.curta ? 'curta' : 'normal'}, ${p.variante}/${p.corrida}, alvo ${p.alvo.nome} a ${f2(p.alvo.d0)} m, ${p.colegas.length} colegas (${p.colegasPerto} a ≤ 45 m), ${f2(r.duracao)} s, fases ${r.fases.join('→')}`);
}
reg('cenas (8 gols)', `\n      ${resumo.join('\n      ')}`, 'informativo', true, true);
const todos = res.map(x => x.r);
const max = (f) => Math.max(...todos.map(f));
reg('1 sem NaN nas poses', `${todos.reduce((s, r) => s + r.nan, 0)}`, '0', todos.every(r => r.nan === 0));
reg('1 ossos (coxa, canela, braço, antebraço)', `erro máx ${f2(max(r => r.osso) * 1000)} mm`, '≤ 5 mm', max(r => r.osso) <= 0.005);
{
  const pp = todos.reduce((a, r) => (r.plantado > a.plantado ? r : a));
  reg('2 pé plantado (fora dos golpes)', `${f3(pp.plantado)} m/s${pp.piorPlantado ? ' ' + JSON.stringify(pp.piorPlantado) : ''}`, '≤ 0,05 m/s', max(r => r.plantado) <= 0.05);
  const pr = todos.reduce((a, r) => (r.razao > a.razao ? r : a));
  reg('2 pé no ar: desloc. / (2,5v + 3)·dt (fora dos golpes)', `${f2(pr.razao)} ${JSON.stringify(pr.piorPe)}`, '≤ 1,0', max(r => r.razao) <= 1);
}
reg('3 o autor a ≤ 3 m do alvo', todos.map(r => (r.chegou == null ? 'nunca' : f2(r.chegou))).join(' / ') + ' s', '≤ 4,5 s', todos.every(r => r.chegou != null && r.chegou <= 4.5));
{
  const com = todos.filter(r => !r.plano.curta && r.plano.colegasPerto >= 2);
  reg('4 abraço: ≥ 2 colegas a ≤ 1,2 m do autor (cena normal com ≥ 2 colegas a ≤ 45 m)', com.map(r => (r.dois == null ? 'nunca' : f2(r.dois))).join(' / ') + ` s (${com.length} cenas)`, '≤ 6,5 s', com.length > 0 && com.every(r => r.dois != null && r.dois <= 6.5));
  const curtas = todos.filter(r => r.plano.curta);
  reg('4 cena curta (gol da IA contra o humano): os colegas chegam (informativo)', curtas.map(r => (r.dois == null ? 'não' : f2(r.dois) + ' s')).join(' / ') || '-', 'informativo', true, true);
}
{
  const pv = todos.reduce((a, r) => (r.pelve < a.pelve ? r : a));
  reg('5 pelves a ≥ 0,40 m uma da outra', `${f3(pv.pelve)} m ${JSON.stringify(pv.piorPelve)}`, '≥ 0,40 m', min(todos, r => r.pelve) >= 0.4);
}
function min(arr, f) { return Math.min(...arr.map(f)); }

// golpes: cada finalização forçada nos 2 primeiros gols normais (todas as variantes medidas, inclusive as que o hash não sorteou)
{
  const normais = res.filter(x => !x.r.plano.curta).slice(0, 2);
  const porVar = {};
  for (const v of CM.FINAIS) {
    porVar[v] = normais.map(x => medirCena(x.g, { variante: v }));
  }
  const J1 = porVar.joelhos;
  reg('6 de joelhos: joelhos no deslize nunca abaixo de 0,02 m', J1.map(r => f3(r.joelhoDeslize)).join(' / ') + ' m', '≥ 0,02 m', J1.every(r => r.joelhoDeslize >= 0.02));
  reg('6 de joelhos: parado, os dois joelhos entre 0,02 e 0,12 m do chão', J1.map(r => `${f3(r.joelhoMin)}–${f3(r.joelhoMax)} m (${r.ticksJoelho} ticks)`).join(' / '), '0,02–0,12 m', J1.every(r => r.ticksJoelho > 30 && r.joelhoMin >= 0.02 && r.joelhoMax <= 0.12));
  const P1 = porVar.pulo, G1 = porVar.giro;
  reg('6 pulo e giro: os dois pés ≥ 0,2 m do chão', [...P1, ...G1].map(r => f2(r.puloTicks / 60)).join(' / ') + ' s', '≥ 0,4 s', [...P1, ...G1].every(r => r.puloTicks >= 24));
  const C1 = porVar.ceu;
  reg('6 céu: as duas mãos ≥ 0,2 m acima da cabeça', C1.map(r => f2(r.ceuTicks / 60)).join(' / ') + ' s', '≥ 0,5 s', C1.every(r => r.ceuTicks >= 30));
  const tudo = Object.values(porVar).flat();
  reg('6 golpes forçados: sem NaN, ossos, pés e pelves', `NaN ${tudo.reduce((s, r) => s + r.nan, 0)}, osso ${f2(Math.max(...tudo.map(r => r.osso)) * 1000)} mm, plantado ${f3(Math.max(...tudo.map(r => r.plantado)))} m/s, ar ${f2(Math.max(...tudo.map(r => r.razao)))}, pelve ${f3(min(tudo, r => r.pelve))} m`,
    '0, ≤ 5 mm, ≤ 0,05, ≤ 1,0, ≥ 0,40', tudo.every(r => r.nan === 0 && r.osso <= 0.005 && r.plantado <= 0.05 && r.razao <= 1 && r.pelve >= 0.4));
  if (detalhe) for (const [v, rs] of Object.entries(porVar)) for (const r of rs) console.log(v, JSON.stringify({ plantado: r.piorPlantado, pe: r.piorPe, razao: r.razao, pelve: r.pelve, piorPelve: r.piorPelve, mao: r.maoAcima, dois: r.dois, chegou: r.chegou }));
  reg('7 mãos do autor acima da cabeça (todas as cenas, todas as finalizações)', `mín ${f2(min([...todos, ...tudo], r => r.maoAcima) / 60)} s`, '≥ 1 s', [...todos, ...tudo].every(r => r.maoAcima >= 60));
}
{
  const fr = todos.map(r => r.sofreuGesto / Math.max(1, r.sofreuN));
  reg('8 time que sofreu: com gesto de lamento depois de 1,2 s', fr.map(v => `${Math.round(v * 100)}%`).join(' / '), '≥ 70%', fr.every(v => v >= 0.7));
  const pv = todos.reduce((a, r) => (r.sofreuVel > a.sofreuVel ? r : a));
  reg('8 time que sofreu: velocidade depois de 1,2 s', `máx ${f2(pv.sofreuVel)} m/s ${JSON.stringify(pv.piorSofreu)}`, '≤ 2,5 m/s', max(r => r.sofreuVel) <= 2.5);
}
{
  const ok = todos.every(r => (r.plano.curta ? r.duracao <= 5.5 && r.duracao >= 3.5 : r.duracao >= 6 && r.duracao <= 8.5));
  reg('9 duração (normal / curta)', todos.map(r => `${f2(r.duracao)}${r.plano.curta ? 'c' : ''}`).join(' / ') + ' s', 'normal 6–8,5 s; curta 3,5–5,5 s', ok);
  const ordem = CM.FASES;
  const okF = todos.every(r => r.fases.every((f, i) => i === 0 || ordem.indexOf(f) > ordem.indexOf(r.fases[i - 1])) && r.fases[0] === 'rede' && r.fases.includes('reacao') && r.fases.includes('final'));
  reg('9 fases na ordem', [...new Set(todos.map(r => r.fases.join('→')))].join(' | '), 'rede → corrida → final → (abraço) → reação → fim', okF);
}
// variedade: 12 gols (os 8 + 4 roteirizados em outras sementes), na ordem, com a última finalização de cada um
{
  const mais = [];
  for (const [s, t] of [[6, 0], [8, 0], [9, 0], [11, 0], [12, 0], [13, 0]]) { if (mais.length >= 4) break; const r = golRoteirizadoNode(L, { semente: s, time: t }); if (r) mais.push(r); }
  const seq = [...gols, ...mais].slice(0, 12);
  let ultima = null;
  const escolhas = [];
  for (const g of seq) {
    const p = CM.planejarComemoracao(g.m, g.gol, { ultima });
    escolhas.push(p.variante); ultima = p.variante;
  }
  const dif = new Set(escolhas).size, repete = escolhas.some((v, i) => i > 0 && v === escolhas[i - 1]);
  reg('10 variedade: 12 gols seguidos', `${escolhas.join(', ')} (${dif} diferentes; repete em seguida: ${repete})`, '≥ 4 diferentes, nunca 2 seguidas', seq.length === 12 && dif >= 4 && !repete);
  // e em 2000 sequências sintéticas de 12 (tick, autor): nunca repete; quantas ficam com < 4 diferentes
  let ruins = 0, rep = 0;
  for (let k = 0; k < 2000; k++) {
    let u = null; const vs = new Set();
    for (let i = 0; i < 12; i++) { const v = CM.escolherFinal(1000 + k * 977 + i * 4111, (k * 7 + i * 3) % 23 + 1, u); if (v === u) rep++; u = v; vs.add(v); }
    if (vs.size < 4) ruins++;
  }
  reg('10 variedade em 2000 sequências sintéticas de 12 gols', `repetidas em seguida ${rep}; com < 4 diferentes ${ruins} (${f2(ruins / 20)}%)`, '0 repetidas; < 4 diferentes ≤ 1%', rep === 0 && ruins <= 20);
}
// pureza
{
  reg('11 o mundo não é tocado (hashMundo antes = depois)', todos.map(r => r.hashIgual).join(' '), 'todos true', todos.every(r => r.hashIgual));
  const g = res.find(x => !x.r.plano.curta)?.g ?? res[0].g;
  const pl = CM.planejarComemoracao(g.m, g.gol, { timeHumano: 0 });
  const a1 = CM.criarCena(pl, g.m), a2 = CM.criarCena(CM.planejarComemoracao(g.m, g.gol, { timeHumano: 0 }), g.m);
  const N = 9 * 60, guarda = new Float32Array(N * a1.atores.length * NJ * 3);
  let n1 = 0;
  while (!a1.acabou && n1 < N) { CM.passoCena(a1); for (let i = 0; i < a1.atores.length; i++) guarda.set(a1.atores[i].atu, ((a1.k - 1) * a1.atores.length + i) * NJ * 3); n1++; }
  let dif = 0, comparados = 0, sem = 12345;
  const rnd = () => { sem = (Math.imul(sem, 1103515245) + 12345) >>> 0; return sem / 4294967296; };
  while (!a2.acabou) {
    const dt = 0.002 + rnd() * 0.06;
    if (CM.avancarCena(a2, dt) > 0) {
      for (let i = 0; i < a2.atores.length; i++) {
        const o = a2.atores[i].atu, base = ((a2.k - 1) * a2.atores.length + i) * NJ * 3;
        for (let q = 0; q < NJ * 3; q++) if (o[q] !== guarda[base + q]) dif++;
      }
      comparados++;
    }
  }
  reg('11 a pose no tick k: tick a tick = em quadros variados (avancarCena)', `${comparados} quadros comparados, ${dif} números diferentes; ticks ${n1} / ${a2.k}`, '0 diferentes, mesmo nº de ticks', dif === 0 && comparados > 50 && n1 === a2.k);
}
// custo: a mediana de 5 medidas por cena. O tempo da cena é a parede menos a espera do fio principal na fila do escalonador
// (2º campo de /proc/thread-self/schedstat, em ns; a mesma conta do teste-custo): o tempo em que o fio esteve fora da CPU
// porque outro processo a usava não é custo da cena. Sem o arquivo (outro sistema), vale a parede.
{
  let espera = () => 0, comEspera = false;
  try {
    const fd = fs.openSync('/proc/thread-self/schedstat', 'r'), buf = Buffer.alloc(128);
    const ler = () => {
      const n = fs.readSync(fd, buf, 0, 128, 0);
      let k = 0; while (k < n && buf[k] !== 32) k++; k++;
      let v = 0; while (k < n && buf[k] >= 48 && buf[k] <= 57) { v = v * 10 + buf[k] - 48; k++; }
      return v / 1e6;
    };
    ler(); espera = ler; comEspera = true;
  } catch { /* sem schedstat: a parede */ }
  const ms = [], parede = [];
  for (const g of gols) {
    const med = [];
    let melhorParede = Infinity;
    for (let rep = 0; rep < 5; rep++) {
      const c = CM.criarCena(CM.planejarComemoracao(g.m, g.gol, { timeHumano: 0 }), g.m);
      const e0 = espera(), t0 = performance.now(); let n = 0;
      while (!c.acabou) { CM.passoCena(c); n++; }
      const p = performance.now() - t0, e = espera() - e0;
      med.push(Math.max(0, p - e) / n); melhorParede = Math.min(melhorParede, p / n);
    }
    med.sort((x, y) => x - y);
    ms.push(comEspera ? med[2] : melhorParede); parede.push(melhorParede);
  }
  reg(`12 custo da cena por tick (22 atores; ${comEspera ? 'a mediana de 5, sem a espera na fila do escalonador' : 'a melhor de 5, parede'})`,
    `${ms.map(f3).join(' / ')} ms${comEspera ? ` (a melhor parede ${parede.map(f3).join(' / ')})` : ''}`, '≤ 0,6 ms', Math.max(...ms) <= 0.6);
}
// 13 (contraprova) a lente do plano da REAÇÃO livre: ninguém além de quem reage a < 2 m da câmera dentro do quadro (um corpo
// a 2 m já enche a altura do quadro com fov 30), no PC (16:9) e no celular (844×390). Nas 8 cenas e nelas mesmas com um
// BLOQUEIO de propósito: no tick antes da reação, o jogador em pé mais devagar (quem não é o autor nem quem reage) parado
// 1,2 m na frente da lente do plano de sempre — o defeito da contraprova (um jogador do time que sofreu, andando para a
// saída, passava colado na lente em ~15% das cenas curtas). Antes, com 2 gols naturais de sementes fixas (1º gol das
// sementes 2 e 15); a rede véu mudou a física do gol e esses lances deixaram de existir, então o bloqueio não depende
// de semente. A versão sem a escolha do giro (51c1bbb7) reprova no bloqueio: 5–10 quadros por cena no PC, 2–7 no celular.
// O jogador do bloqueio chega sem mudar os pés de lugar (quase sempre o goleiro do outro gol, a ~100 m): fica caído, a
// pelve a 8 cm do chão e os joelhos até 0,57 m do centro — um corpo largo que a escolha tem de ver inteiro. A FOLGA (01/11):
// a mesma conta com 2,3 m e 1,25 × o quadro, só para o jogador do bloqueio (o obstáculo parado que a escolha conhece; quem
// passa andando numa cena cheia pode chegar perto da folga sem passar da régua: no gol da semente 225 @26254 só os giros de
// perfil, ±1,5 rad, ficam livres, e um colega chega a 2,1 m na borda do quadro); a escolha que contava o corpo pelo centro
// (+ 0,4 m de lado; antes de 01/11) passa na régua nas partidas de agora mas não na folga (60 quadros no celular com o
// bloqueio no gol da semente 103 @9611), e reprovava na régua nas partidas do CI de 522a4e36 (1º gol da semente 32: 13/60).
{
  const PTS = [J.pelve, J.peito, J.cabeca, J.joelhoE, J.joelhoD, J.ombroE, J.ombroD];
  // perto: o ponto mais perto a < zL m; dentro: a caixa dos pontos dentro de nL × o quadro (só = um ator só)
  const colados = (c, pc, aspecto, zL = 2, nL = 1.1, so = null) => {
    const f = [pc.para[0] - pc.de[0], pc.para[1] - pc.de[1], pc.para[2] - pc.de[2]];
    const lf = Math.hypot(...f); f[0] /= lf; f[1] /= lf; f[2] /= lf;
    const lr = Math.hypot(f[2], f[0]) || 1, r = [-f[2] / lr, 0, f[0] / lr];
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const tv = Math.tan((pc.fov * Math.PI) / 360), th = tv * aspecto;
    const sujeito = c.reacao ?? c.autor;
    let n = 0;
    for (const a of c.atores) {
      if (a === sujeito || (so && a !== so)) continue;
      let zmin = Infinity, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const i of PTS) {
        const d = [a.atu[i * 3] - pc.de[0], a.atu[i * 3 + 1] - pc.de[1], a.atu[i * 3 + 2] - pc.de[2]];
        const z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
        if (z <= 0.05) continue;
        const nx = (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / (z * th), ny = (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / (z * tv);
        zmin = Math.min(zmin, z); x0 = Math.min(x0, nx); x1 = Math.max(x1, nx); y0 = Math.min(y0, ny); y1 = Math.max(y1, ny);
      }
      if (zmin < zL && x1 > -nL && x0 < nL && y1 > -nL && y0 < nL) n++;
    }
    return n;
  };
  const FOLGA = { z: 2.3, n: 1.25 };
  const R = C.COMEMORACAO.camera.reacao;
  // bloqueio: põe um jogador em pé parado 1,2 m na frente da lente do plano de sempre (giro 0), no tick antes da reação;
  // devolve o ator (ou null)
  const bloquear = c => {
    while (!c.acabou && !(c.kFimAbraco > 0 && c.k === c.kFimAbraco - 1)) CM.passoCena(c);
    const r = c.reacao ?? c.autor, rj = r.j, P = J.peito * 3 + 1;
    let vx = Math.cos(rj.rumo), vz = Math.sin(rj.rumo) + R.ladoTV;
    const vl = Math.hypot(vx, vz) || 1; vx /= vl; vz /= vl;
    const bl = c.atores.filter(a => a !== r && a !== c.autor && a.atu[P] > 1.2).sort((a, b) => Math.hypot(a.j.vx, a.j.vz) - Math.hypot(b.j.vx, b.j.vz))[0];
    if (!bl) return null;
    bl.j.x = rj.x + vx * (R.dist - 1.2); bl.j.z = rj.z + vz * (R.dist - 1.2); bl.j.vx = 0; bl.j.vz = 0;
    return bl;
  };
  // amostra maior (contraprova de 15/10): mais 12 gols naturais, todos os gols das partidas inteiras das sementes 101 em diante
  const extras = [];
  for (let s = 101; s <= 140 && extras.length < 12; s++) {
    for (const g of golsNaturaisNode(L, s, 30000, 12 - extras.length)) extras.push({ ...g, nome: `natural (semente ${s} @${g.golTick})` });
  }
  const gols13 = [...gols, ...extras];
  const linhas13 = [], linhasF = [];
  let pior = 0, piorF = 0, bloqueios = 0;
  for (const g of gols13) {
    for (const bloqueio of [false, true]) {
      for (const [nomeT, pequena, aspecto] of [['PC', false, 16 / 9], ['celular', true, 844 / 390]]) {
        const c = CM.criarCena(CM.planejarComemoracao(g.m, g.gol, { timeHumano: 0 }), g.m);
        const bl = bloqueio ? bloquear(c) : null;
        if (bl) bloqueios++;
        const pc = CM.criarPlanoCamera();
        let ruins = 0, rentes = 0, total = 0;
        while (!c.acabou) {
          CM.passoCena(c);
          c.alfa = 1; CM.planoCamera(c, { pequena, aspecto }, pc); c.alfa = 0;
          if (pc.nome !== 'reacao') continue;
          total++;
          if (colados(c, pc, aspecto) > 0) ruins++;
          if (bl && colados(c, pc, aspecto, FOLGA.z, FOLGA.n, bl) > 0) rentes++;
        }
        pior = Math.max(pior, ruins); piorF = Math.max(piorF, rentes);
        if (ruins) linhas13.push(`${g.nome}${bloqueio ? ' com bloqueio' : ''} ${nomeT}: ${ruins}/${total}`);
        if (rentes) linhasF.push(`${g.nome} ${nomeT}: ${rentes}/${total}`);
      }
    }
  }
  const nb = gols13.length * 2;
  reg('13 plano da reação: ninguém a < 2 m da lente dentro do quadro (PC e celular; também com um jogador parado na frente da lente)', `${linhas13.join('; ') || 'nenhum quadro'} (${gols13.length} cenas: as 8 + ${extras.length} gols naturais das sementes 101+; ${gols13.filter(g => CM.planejarComemoracao(g.m, g.gol, { timeHumano: 0 }).curta).length} curtas; bloqueios ${bloqueios}/${nb})`, '0 quadros (≥ 20 cenas)', extras.length >= 12 && bloqueios === nb && pior === 0);
  reg(`13 folga do bloqueio: o jogador parado nunca a < ${String(FOLGA.z).replace('.', ',')} m dentro de ${String(FOLGA.n).replace('.', ',')} × o quadro (as mesmas cenas)`, linhasF.join('; ') || 'nenhum quadro', '0 quadros', extras.length >= 12 && bloqueios === nb && piorF === 0);
}

// 14 (contraprova de 14/10) o gol sai com quem cabeceou ainda no ar: a cena termina o pulo (mundo do treino: o lançamento
// do teste-cabeceio E3, a cena criada a 2–10 ticks do pouso)
if (CM) {
  const { alturaNaDistancia } = await imp('bola.js');
  let cenas = 0, piorPe = 0, piorPelve = 0, passou = 0;
  for (let s = 1; s <= 12; s++) {
    const jog = [{ id: 0, x: 0, z: 0, rumo: Math.PI, time: 0, papel: 'humano', posicao: 'ATA', attr: { impulsao: 70 } }];
    const m = S.criarMundo({ semente: 800 + s, jogadores: jog, bola: { x: 20, z: 0 }, posse: null });
    const p0 = { x: 18, y: 0.11, z: (s % 3) - 1 }, h = 2.1 + 0.02 * s, v0 = 17;
    const D = Math.hypot(p0.x, p0.z), ux = -p0.x / D, uz = -p0.z / D;
    let lo = -0.1, hi = 1.0;
    for (let k = 0; k < 30; k++) { const el = (lo + hi) / 2; if (alturaNaDistancia(p0, ux, uz, D, v0, el).y < h) lo = el; else hi = el; }
    const el = (lo + hi) / 2, b = m.bola;
    Object.assign(b.p, p0);
    b.v.x = ux * v0 * Math.cos(el); b.v.y = v0 * Math.sin(el); b.v.z = uz * v0 * Math.cos(el);
    b.w.x = 0; b.w.y = 0; b.w.z = 0; b.rolando = false; m.posse = null;
    m.voo = { tipo: 'lancamento', de: 9, time: 0, para: 0, tick0: m.tick, tickChave: m.tick, alto: true };
    const j = m.jogadores[0], falta = 2 + (s % 9);
    for (let i = 0; i < 150; i++) {
      S.passo(m, { 0: { x: 0, z: 0, botoes: 0 } });
      const c = j.cab;
      if (!(c && c.saiu && m.tick > c.td && c.tp - m.tick === falta)) continue;
      const cena = CM.criarCena(CM.planejarComemoracao(m, { tick: m.tick, time: 0, id: 0 }), m);
      const a = cena.atores.find(q => q.id === 0);
      let ant = a.atu.slice();
      for (let t = 0; t < 45; t++) {
        CM.passoCena(cena);
        const n = a.atu, regua = (2.5 * Math.hypot(a.j.vx, a.j.vz) + 3) * PASSO + 1e-6;
        for (const k of [J.tornozeloE, J.tornozeloD]) {
          const d = Math.hypot(n[k * 3] - ant[k * 3], n[k * 3 + 1] - ant[k * 3 + 1], n[k * 3 + 2] - ant[k * 3 + 2]);
          piorPe = Math.max(piorPe, d / regua);
          if (d > regua) passou++;
        }
        piorPelve = Math.max(piorPelve, Math.abs(n[J.pelve * 3 + 1] - ant[J.pelve * 3 + 1]));
        ant = n.slice();
      }
      cenas++;
      break;
    }
  }
  reg('14 gol com quem cabeceou no ar: a cena termina o pulo (passos do tornozelo além da régua · maior passo da pelve)',
    `${passou} (pior ${f2(piorPe)}× a régua) · ${f3(piorPelve)} m (${cenas} cenas)`, '0 · ≤ 0,06 m (≥ 10 cenas)', cenas >= 10 && passou === 0 && piorPelve <= 0.06);
}

// ------------------------------------------------------------------------------------------------ 15 o cartão do autor (item 31)
{
  const AC = await imp('autor-cartao.js').catch(() => null);
  if (!AC) reg('15 o cartão do autor (js/autor-cartao.js)', 'não existe (versão de antes)', 'existe', false);
  else {
    const REDE = C.COMEMORACAO.rede;
    // quem ganha o cartão
    const quem = [];
    let okQuem = true;
    for (const g of gols) {
      const pl = CM.planejarComemoracao(g.m, g.gol, { timeHumano: 0 });
      const id = AC.autorDoCartao(pl, g.gol);
      const deveria = g.gol.contra ? null : g.gol.id;
      if (id !== deveria) okQuem = false;
      quem.push(`${g.gol.contra ? 'contra' : `t${g.gol.time}${pl.curta ? 'c' : ''}`}→${id ?? 'nada'}`);
    }
    // o gol sem autor: quem comemora é do time que marcou, mas não é o autor
    {
      const g = gols.find(x => !x.gol.contra);
      const pl = CM.planejarComemoracao(g.m, { ...g.gol, id: null }, { timeHumano: 0 });
      const id = AC.autorDoCartao(pl, { ...g.gol, id: null });
      if (id !== null) okQuem = false;
      quem.push(`sem autor→${id ?? 'nada'}`);
    }
    reg('15 quem ganha o cartão: o autor nos gols dos dois times; nada no contra nem no sem autor', quem.join(' '), 'o autor; nada; nada', okQuem);
    // a janela em cada cena, tick a tick, com a duração de cada tick
    const linhas15 = [];
    let ok15 = true;
    const pl0 = CM.criarPlanoCamera();
    for (const g of gols) {
      const plano = CM.planejarComemoracao(g.m, g.gol, { timeHumano: 0 });
      if (AC.autorDoCartao(plano, g.gol) == null) continue;
      const c = CM.criarCena(plano, g.m);
      const jan = AC.janelaCartao({ rede: REDE, duracao: CM.duracaoCena(c), curta: plano.curta });
      let entra = null, saiu = null, naRede = 0, vis = 0, n = 0;
      while (!c.acabou && n < 9 * 60) {
        CM.passoCena(c); n++;
        if (c.acabou) break;
        const t = CM.tempoCena(c), f = AC.faseCartao(jan, t, CM.duracaoCena(c));
        const visivel = f === 'entra' || f === 'fica' || f === 'sai';
        if (visivel) {
          vis++;
          if (entra == null) entra = t;
          for (const pequena of [false, true]) { CM.planoCamera(c, { pequena, aspecto: pequena ? 844 / 390 : 16 / 9 }, pl0); if (pl0.nome === 'rede') naRede++; }
        } else if (entra != null && saiu == null) saiu = t;
      }
      const dur = n * PASSO, minVis = plano.curta ? 2.2 : 3.0, naTela = (vis * PASSO);
      const okC = !!jan && entra != null && Math.abs(entra - (REDE + AC.AUTOR_GOL.atraso)) <= 1.5 * PASSO && naTela >= minVis && saiu != null && saiu <= dur - 0.3 + 1e-9 && naRede === 0;
      if (!okC) ok15 = false;
      linhas15.push(`${plano.curta ? 'curta' : 'normal'} ${f2(entra)}→${f2(saiu)} s (${f2(naTela)} s; cena ${f2(dur)} s; rede ${naRede})`);
    }
    reg('15 a janela: entra 1,6 s; ≥ 3,0 s (curta ≥ 2,2); some ≥ 0,3 s antes do fim da cena; nunca na rede', `\n      ${linhas15.join('\n      ')}`, 'todas as cenas com autor', ok15 && linhas15.length >= 7);
    // a régua da duração que encurta: com a cena curtíssima, nada; com a duração caindo no meio, a saída vem antes
    const j1 = AC.janelaCartao({ rede: REDE, duracao: 3.0, curta: true });
    const j2 = AC.janelaCartao({ rede: REDE, duracao: 7.5, curta: false });
    const f1 = AC.faseCartao(j2, 3.2, 3.8), f2b = AC.faseCartao(j2, 3.4, 3.8), f3 = AC.faseCartao(j2, 3.6, 3.8);
    reg('15 bordas: cena de 3,0 s = sem cartão; a duração caindo para 3,8 s no meio = a saída de 3,3 a 3,5 s', `${j1 === null ? 'sem' : 'COM'} cartão; t 3,2 → ${f1}, t 3,4 → ${f2b}, t 3,6 → ${f3}`, 'sem; fica; sai; fora',
      j1 === null && f1 === 'fica' && f2b === 'sai' && f3 === 'fora');
  }
}

// ------------------------------------------------------------------------------------------------ 16–18 os cortes do gol
// (pedido do dono de 12/10: "quando sai gol, pode ter cenas de torcida e treinador comemorando"; o porte da branch
// golaco/cenas-jogo, 20d2e906, com o gancho dos treinadores de hoje — tecnicos.js treinadorDoTime — e os trilhos de torcida do
// pré-jogo — js/comemoracao-cortes.js). Os 8 gols com timeHumano null (todos na cena normal: o time 1 também) e, para a curta,
// os do time 1 com timeHumano 0.
{
  const CC = await imp('comemoracao-cortes.js').catch(() => null);
  const TEC = await imp('tecnicos.js').catch(() => null);
  const EF = await imp('estadio-forma.js');
  const RT = await imp('prejogo-roteiro.js');
  const K = C.COMEMORACAO, MX = C.CAMPO.meioX, MZ = C.CAMPO.meioZ;
  const temCortes = !!CC && !!TEC && CM.FASES.includes('torcida') && CM.FASES.includes('treinador') && typeof CM.infoTreinador === 'function';
  if (!temCortes) {
    reg('16 o corte da torcida no fim do abraço', 'não existe (do abraço direto à reação; sem js/comemoracao-cortes.js)', 'existe', false);
    reg('17 os cortes só mudam a câmera (os atores tick a tick)', 'não existe', 'iguais', false);
    reg('18 o plano do treinador', 'não existe', 'existe', false);
  } else {
    const T0 = K.torcida, KT = K.treinador;
    const dentroTorcida = { 0: ['organizada', 'ladoDeLa'], 1: ['visitantes'] };
    // a projeção da câmera (fov vertical do plano: o celular de 2,16:1 é mais largo que 16:9 — camera.js fovFixo não muda) e a
    // caixa normalizada de pontos [x, y, z]
    const base = pc => {
      const f = [pc.para[0] - pc.de[0], pc.para[1] - pc.de[1], pc.para[2] - pc.de[2]], lf = Math.hypot(...f);
      f[0] /= lf; f[1] /= lf; f[2] /= lf;
      const lr = Math.hypot(f[2], f[0]) || 1, r = [-f[2] / lr, 0, f[0] / lr];
      const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      return { f, r, u, tv: Math.tan((pc.fov * Math.PI) / 360) };
    };
    const projetar = (B, pc, aspecto, x, y, z) => {
      const d = [x - pc.de[0], y - pc.de[1], z - pc.de[2]], zz = d[0] * B.f[0] + d[1] * B.f[1] + d[2] * B.f[2];
      if (zz <= 0.05) return null;
      return { z: zz, x: (d[0] * B.r[0] + d[1] * B.r[1] + d[2] * B.r[2]) / (zz * B.tv * aspecto), y: (d[0] * B.u[0] + d[1] * B.u[1] + d[2] * B.u[2]) / (zz * B.tv) };
    };
    const PTS = [J.pelve, J.peito, J.cabeca, J.joelhoE, J.joelhoD, J.ombroE, J.ombroD];
    // um ator COLADO na lente: algum ponto a < 2 m e a caixa dos pontos dentro de 1,1 × o quadro (a régua do 13)
    const colado = (B, pc, aspecto, o) => {
      let zmin = Infinity, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const i of PTS) {
        const q = projetar(B, pc, aspecto, o[i * 3], o[i * 3 + 1], o[i * 3 + 2]);
        if (!q) continue;
        zmin = Math.min(zmin, q.z); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y);
      }
      return zmin < 2 && x1 > -1.1 && x0 < 1.1 && y1 > -1.1 && y0 < 1.1;
    };
    const planoDe = (g, o) => CM.planejarComemoracao(g.m, g.gol, { timeHumano: null, ...o });
    const treinadorFresco = g => TEC.treinadorDoTime(TEC.criarTecnicos(g.m.times, 1), g.gol.time === 1 ? 1 : 0);

    // ---------------------------------------------------------------- 16 o corte da torcida
    const l16 = [], l16c = [];
    let ok16 = true, comTorcida = 0, semEspaco = 0, cancelados = 0, piorCam = 0, piorLente = Infinity, foraDoTime = 0, repetiu = 0, trocou = 0, t0s = 0;
    for (const g of gols) {
      for (const ultima of [null, 'organizada']) {
        if (ultima && g.gol.time === 1) continue;
        const plano = planoDe(g, { torcidas: CC.candidatosTorcida(g.gol.time, { ultima }) });
        const c = CM.criarCena(plano, g.m), pc = CM.criarPlanoCamera(), fases = [];
        let nT = 0, nAbr = 0, nome = null, q = {};
        while (!c.acabou) {
          CM.passoCena(c); c.alfa = 1;
          const f = CM.faseEm(c, c.k);
          if (fases[fases.length - 1] !== f) fases.push(f);
          if (f === 'abraco' && nT === 0) nAbr++;
          if (f !== 'torcida') continue;
          nT++;
          CM.planoCamera(c, { pequena: false, aspecto: 16 / 9 }, pc);
          nome = pc.torcida;
          if (!dentroTorcida[plano.time].includes(nome)) foraDoTime++;
          // a câmera do corte = o trilho do pré-jogo (a curva de verdade) no mesmo instante, a menos da interpolação das amostras
          const e = (c.k - c.kTorcida) * PASSO;
          RT.cameraDoPlano(nome, e / RT.PLANOS_PREJOGO[nome].dur, q);
          piorCam = Math.max(piorCam, Math.hypot(pc.de[0] - q.px, pc.de[1] - q.py, pc.de[2] - q.pz), Math.hypot(pc.para[0] - q.lx, pc.para[1] - q.ly, pc.para[2] - q.lz));
          for (const a of c.atores) piorLente = Math.min(piorLente, Math.hypot(a.j.x - pc.de[0], a.j.z - pc.de[2]));
        }
        const abr = (c.kFimAbraco - c.kFimFinal) * PASSO, cabe = abr >= T0.depoisFinal + T0.min - 1e-9;
        const esperado = Math.min(abr - T0.depoisFinal, T0.max);
        const ordemOk = nT === 0 ? !fases.includes('torcida') : fases.indexOf('torcida') === fases.indexOf('abraco') + 1 && fases.indexOf('reacao') === fases.indexOf('torcida') + 1;
        let okC;
        if (!cabe) { semEspaco++; okC = nT === 0; }
        else if (nT === 0) { cancelados++; okC = true; }
        else { comTorcida++; okC = Math.abs(nT * PASSO - esperado) <= 1.5 * PASSO && nT * PASSO >= T0.min - 1e-9 && nT * PASSO <= T0.max + 1e-9 && nAbr * PASSO >= T0.depoisFinal - 1.5 * PASSO; }
        if (!okC || !ordemOk) ok16 = false;
        if (ultima) { if (nome === ultima) repetiu++; else if (nome) trocou++; } else if (nome && plano.time === 0) t0s++;
        (ultima ? l16c : l16).push(`${g.nome.replace(/natural \(semente (\d+)\)/, 's$1').replace('roteirizado ', 'rot. ')} t${plano.time}: abraço ${f2(abr)} s → ${nT ? `contraplano ${f2(nAbr * PASSO)} + torcida ${f2(nT * PASSO)} s (${nome})` : cabe ? 'sem (lente)' : 'sem (abraço curto)'}`);
      }
    }
    // a curta (o gol da IA contra a pessoa): nunca
    const curtas = gols.filter(g => g.gol.time === 1);
    let curtaCom = 0;
    for (const g of curtas) {
      const c = CM.criarCena(CM.planejarComemoracao(g.m, g.gol, { timeHumano: 0, torcidas: CC.candidatosTorcida(1), treinador: treinadorFresco(g) }), g.m);
      while (!c.acabou) { CM.passoCena(c); const f = CM.faseEm(c, c.k); if (f === 'torcida' || f === 'treinador') curtaCom++; }
    }
    reg('16 o corte da torcida no fim do abraço: 0,8–1,5 s, depois de ≥ 1,0 s de contraplano, antes da reação (com o abraço ≥ 1,8 s)', `\n      ${l16.join('\n      ')}`,
      `${comTorcida} com o corte, ${semEspaco} sem espaço, ${cancelados} sem lente livre`, ok16 && comTorcida >= 6 && cancelados <= 1);
    reg('16 a câmera do corte = o trilho de torcida do pré-jogo do time que marcou (organizada/arquibancada de lá; o visitante: o setor dele), a lente a ≥ 2,5 m de todo ator', `desvio da curva ${f3(piorCam)} m; lente a ≥ ${f2(piorLente)} m; fora da torcida do time ${foraDoTime} quadros`, '≤ 0,05 m; ≥ 2,5 m; 0',
      piorCam <= 0.05 && piorLente >= T0.lente - 0.05 && foraDoTime === 0);
    reg('16 sem repetir: o mandante com a organizada no gol anterior vai para a arquibancada de lá', `${trocou} trocaram, ${repetiu} repetiram (${t0s} gols do mandante)`, 'nenhum repete (com lente livre)', repetiu === 0 && trocou >= 1);
    reg('16 a cena curta (o gol da IA contra a pessoa): sem torcida e sem treinador', `${curtaCom} ticks de corte em ${curtas.length} curtas`, '0', curtas.length > 0 && curtaCom === 0);
    // o cartão do autor (item 31) termina de sair ANTES do 1º corte para longe dele (o nome do autor nunca em cima da torcida nem
    // do treinador) e continua ≥ 3,0 s na tela
    const AC = await imp('autor-cartao.js');
    const l16a = [];
    let ok16a = true, n16a = 0;
    for (const g of gols) {
      const plano = planoDe(g, { torcidas: CC.candidatosTorcida(g.gol.time), treinador: treinadorFresco(g) });
      if (AC.autorDoCartao(plano, g.gol) == null) continue;
      const c = CM.criarCena(plano, g.m);
      const jan = AC.janelaCartao({ rede: K.rede, duracao: CM.duracaoCena(c), curta: plano.curta });
      let vis = 0, noCorte = 0, primeiroCorte = null;
      while (!c.acabou) {
        CM.passoCena(c);
        if (c.acabou) break;
        const t = CM.tempoCena(c), f = AC.faseCartao(jan, t, CM.duracaoCena(c), CM.corteCena(c)), fc = CM.faseEm(c, Math.max(0, c.k - 1));
        const visivel = f === 'entra' || f === 'fica' || f === 'sai';
        if (visivel) vis++;
        if (fc === 'torcida' || fc === 'treinador') { if (primeiroCorte == null) primeiroCorte = t; if (visivel) noCorte++; }
      }
      n16a++;
      if (!(vis * PASSO >= 3.0 && noCorte === 0 && primeiroCorte != null)) ok16a = false;
      l16a.push(`${f2(vis * PASSO)} s, ${noCorte} no corte (1º corte ${f2(primeiroCorte)} s)`);
    }
    reg('16 o cartão do autor sai antes do 1º corte (a torcida ou o treinador) e fica ≥ 3,0 s', l16a.join('; '), '≥ 3,0 s; 0', ok16a && n16a >= 6);

    // ---------------------------------------------------------------- 17 os cortes só mudam a câmera
    const l17 = [];
    let ok17 = true, comparados = 0;
    for (const g of gols) {
      const h0 = S.hashMundo(g.m);
      const andar = plano => {
        const c = CM.criarCena(plano, g.m), est = [];
        while (!c.acabou) { CM.passoCena(c); const v = []; for (const a of c.atores) { v.push(...a.atu, a.j.x, a.j.z, a.j.rumo); } est.push(v); }
        return { c, est };
      };
      const B = andar(planoDe(g, { cortes: false }));
      const A1 = andar(planoDe(g, { torcidas: CC.candidatosTorcida(g.gol.time) }));
      const A2 = andar(planoDe(g, { torcidas: CC.candidatosTorcida(g.gol.time), treinador: treinadorFresco(g) }));
      const iguais = (X, n) => X.est.length >= n && B.est.slice(0, n).every((v, k) => v.length === X.est[k].length && v.every((x, i) => Object.is(x, X.est[k][i])));
      const n = B.est.length;
      const ok1 = A1.c.kFim === B.c.kFim && iguais(A1, n) && A1.est.length === n;
      const ok2 = A2.c.kFim === B.c.kFim + Math.round(KT.dur / PASSO) && iguais(A2, n) && A2.c.kFimAbraco === B.c.kFimAbraco && A2.c.kFinal === B.c.kFinal;
      const okH = S.hashMundo(g.m) === h0;
      comparados += n;
      if (!(ok1 && ok2 && okH)) ok17 = false;
      l17.push(`${ok1 ? 'igual' : 'DIFERENTE'}/${ok2 ? 'igual' : 'DIFERENTE'} ${B.c.kFim}→${A1.c.kFim}/${A2.c.kFim}`);
    }
    reg('17 os cortes só mudam a câmera: os atores tick a tick e o fim IGUAIS (só a torcida), e com o treinador iguais até o fim de antes + 90 ticks; o mundo intocado', `${l17.join(', ')} (${comparados} ticks)`, 'todos iguais; +90',
      ok17 && comparados > 3000);

    // ---------------------------------------------------------------- 18 o plano do treinador
    const l18 = [];
    let ok18 = true, nCenas = 0, foraArea = 0, nan = 0, osso = 0, piorV = 0, piorZ = -Infinity, frente = 0, piorAng = 0, maosCurtas = [], foraQuadro = 0, alturaMin = Infinity, colados = 0, solidos = 0, quadros = 0;
    const ossos = [[J.quadrilE, J.joelhoE, JOGADOR.coxa], [J.joelhoE, J.tornozeloE, JOGADOR.canela], [J.ombroE, J.cotoveloE, A.BRACO], [J.cotoveloE, J.maoE, A.ANTEBRACO], [J.ombroD, J.cotoveloD, A.BRACO], [J.cotoveloD, J.maoD, A.ANTEBRACO]];
    const TOPO = A.RAIO_CABECA;
    for (const g of gols) {
      const t = g.gol.time === 1 ? 1 : 0, lado = t === 1 ? 1 : -1;
      // o treinador onde o vivo está no começo (o centro do banco), na quina perto do meio e no recuo (o fundo da área)
      const fresco = treinadorFresco(g);
      const lugares = [fresco, { ...fresco, x: lado * 4.7, z: 35.6 }, { ...fresco, x: lado * 17.3, z: 39.2, rumo: -1.1 }];
      for (const [li, tr] of lugares.entries()) for (const gesto of CM.GESTOS_TREINADOR) {
        const plano = planoDe(g, { torcidas: CC.candidatosTorcida(t), treinador: tr });
        plano.gestoTreinador = gesto;
        const c = CM.criarCena(plano, g.m), pc = CM.criarPlanoCamera();
        nCenas++;
        let nTr = 0, seq = 0, maxSeq = 0, kIni = -1, depois = null;
        while (!c.acabou) {
          CM.passoCena(c); c.alfa = 1;
          const tj = c.tr.j, o = c.tr.atu;
          if (!EF.dentroAreaTecnica(t, tj.x, tj.z, 0.3)) foraArea++;
          for (let i = 0; i < o.length; i++) if (!Number.isFinite(o[i])) nan++;
          for (const [a, b, L0] of ossos) osso = Math.max(osso, Math.abs(Math.hypot(o[a * 3] - o[b * 3], o[a * 3 + 1] - o[b * 3 + 1], o[a * 3 + 2] - o[b * 3 + 2]) - L0));
          const f = CM.faseEm(c, c.k);
          if (f !== 'treinador') { if (nTr > 0 && depois == null) depois = f; continue; }
          if (kIni < 0) kIni = c.k;
          nTr++;
          piorV = Math.max(piorV, Math.hypot(tj.vx, tj.vz)); piorZ = Math.max(piorZ, tj.z - KT.zFrente);
          // as mãos acima do alto da cabeça (as duas no 'v' e no 'ceu'; a do soco nos 'socos')
          const topo = o[J.cabeca * 3 + 1] + TOPO, mE = o[J.maoE * 3 + 1] > topo + 0.05, mD = o[J.maoD * 3 + 1] > topo + 0.05;
          // (nos 'socos' o punho sobe e desce: conta o tempo todo com ele no alto; nos outros, o maior trecho seguido)
          if (gesto === 'socos') { if (mD) maxSeq++; } else { seq = mE && mD ? seq + 1 : 0; maxSeq = Math.max(maxSeq, seq); }
          for (const [pequena, aspecto] of [[false, 16 / 9], [true, 844 / 390]]) {
            CM.planoCamera(c, { pequena, aspecto }, pc);
            quadros++;
            // de frente para ele: o ângulo entre a frente dele e a direção dele até a lente
            const ang = Math.abs(Math.atan2(Math.sin(Math.atan2(pc.de[2] - tj.z, pc.de[0] - tj.x) - tj.rumo), Math.cos(Math.atan2(pc.de[2] - tj.z, pc.de[0] - tj.x) - tj.rumo))) * 180 / Math.PI;
            piorAng = Math.max(piorAng, ang); if (ang <= 45) frente++;
            // ele INTEIRO no quadro (dos pés às mãos no alto) e grande; ninguém colado na lente; a lente fora dos sólidos e no gramado
            const B = base(pc);
            let y0 = Infinity, y1 = -Infinity, dentro = true;
            for (let i = 0; i < NJ; i++) {
              const q = projetar(B, pc, aspecto, o[i * 3], o[i * 3 + 1], o[i * 3 + 2]);
              if (!q || Math.abs(q.x) > 1 || Math.abs(q.y) > 1) { dentro = false; continue; }
              y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y);
            }
            if (!dentro) foraQuadro++; else alturaMin = Math.min(alturaMin, (y1 - y0) / 2);
            for (const a of c.atores) if (colado(B, pc, aspecto, a.atu)) { colados++; break; }
            if (EF.solidoEm(pc.de[0], pc.de[1], pc.de[2], 0.2, false) || Math.abs(pc.de[0]) > MX + K.camera.limite || pc.de[2] > MZ - 0.3) solidos++;
          }
        }
        const okC = nTr === Math.round(KT.dur / PASSO) && kIni === c.kFimAbraco && depois === 'reacao' && maxSeq * PASSO >= 0.5;
        if (!okC) ok18 = false;
        if (maxSeq * PASSO < 0.5) maosCurtas.push(`${g.nome} ${gesto}`);
        if (gesto === 'socos') l18.push(`${g.nome.replace(/natural \(semente (\d+)\)/, 's$1').replace('roteirizado ', 'rot. ')} t${t} lugar ${li}: ${nTr} ticks, mãos ${f2(maxSeq * PASSO)} s`);
      }
    }
    reg('18 o plano do treinador: 90 ticks entre o abraço e a reação, nos 3 gestos, com as mãos no alto ≥ 0,5 s (nos socos, o punho no alto ≥ 0,5 s somados)', `${nCenas} cenas (8 gols × 3 lugares × 3 gestos)${maosCurtas.length ? `; mãos curtas: ${maosCurtas.slice(0, 3).join(', ')}` : ''}\n      ${l18.join('\n      ')}`, '90; reação depois; ≥ 0,5 s', ok18 && nCenas === gols.length * 9);
    reg('18 o treinador na área técnica (a ≥ 0,3 m das bordas), na frente dela e parado no plano dele; a pose sem NaN e com os ossos certos', `fora ${foraArea} ticks; z − zFrente ≤ ${f2(piorZ)} m; v ≤ ${f2(piorV)} m/s; NaN ${nan}; osso ±${f2(osso * 1000)} mm`, '0; ≤ 0,15; ≤ 0,2; 0; ≤ 5 mm',
      foraArea === 0 && piorZ <= 0.15 && piorV <= 0.2 && nan === 0 && osso <= 0.005);
    reg('18 a câmera do treinador: de frente (≤ 45°), ele inteiro no quadro do PC e do celular (≥ 40% da altura), ninguém colado na lente, a lente no gramado e fora dos sólidos', `de frente ${frente}/${quadros} (pior ${f2(piorAng)}°); fora do quadro ${foraQuadro}; altura ≥ ${f2(alturaMin * 100)}%; colados ${colados}; sólido/fora ${solidos}`, `${quadros}/${quadros}; 0; ≥ 40%; 0; 0`,
      quadros > 0 && frente === quadros && foraQuadro === 0 && alturaMin >= 0.4 && colados === 0 && solidos === 0);
    // o gesto pelo hash do (tick do gol, treinador), sem repetir o do gol anterior
    let rep = 0;
    const cont = Object.fromEntries(CM.GESTOS_TREINADOR.map(x => [x, 0]));
    for (let sq = 0; sq < 2000; sq++) {
      let ult = null;
      for (let k = 0; k < 12; k++) { const v = CM.escolherGesto(1000 + sq * 997 + k * 131, 210 + (sq & 1), ult); if (v === ult) rep++; cont[v]++; ult = v; }
    }
    const fr = CM.GESTOS_TREINADOR.map(x => cont[x] / 24000);
    reg('18 o gesto do treinador: nunca o do gol anterior; cada um ≥ 25% (2000 sequências de 12 gols)', `repetidos ${rep}; ${CM.GESTOS_TREINADOR.map((x, i) => `${x} ${f2(fr[i] * 100)}%`).join(', ')}`, '0; ≥ 25%', rep === 0 && fr.every(v => v >= 0.25));
  }
}

imprimir();
process.exit(falhas ? 1 : 0);
