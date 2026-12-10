// teste-carrinho-ia (item 75 da FILA: "a IA usar o carrinho"; PESQUISA-ETAPA4.md §21; CONTRATOS.md "Carrinho (item 34)", parte
// "O carrinho da IA"; constantes em config.js IA_DEFESA.carrinhoIA). A IA desliza pelo MESMO carrinho da pessoa (o plano do
// carrinho.js, a perna na bola e no homem, a Regra 12) quando o bote em pé não chega: o último homem na arrancada, a bola
// rolando entre dois, o chute de perto. Na base (a E1, sem o carrinho da IA) REPROVA: "o carrinho da IA existe — não existe".
//
// Metas (as exatas reprovam sempre; as de amostra só quando a contagem PROVA que está fora: Poisson/binomial, p < 5%):
//  I0 estrutura: defesa.js exporta carrinhoIA, iaDaCarrinho e lanceCarrinhoIA; config.js IA_DEFESA.carrinhoIA.
//  I1 os lances montados (estados de uma partida de verdade, o time 0 atacando +x): (a) a arrancada — o condutor a 6,5 m/s
//     para o gol com a bola 0,9 m à frente, o defensor correndo ao lado (1 m à frente dele, 1,5 m de lado) — é 'arrancada' e
//     ele DESLIZA (em ≤ 200 passos de
//     sorteio) com a ponta da perna do plano a ≤ mira da bola prevista e a intenção de jogar a bola (mirou); (b) com um
//     companheiro de linha no corredor até o gol, à frente do condutor ou no caminho dele (aí é conter), com a bola colada
//     (0,3 m), devagar ou longe do gol: nada; (c) a
//     bola rolando entre ele e um adversário que chega antes: 'livre'; o adversário longe: nada; (d) o condutor carregando o
//     CHUTE a 16 m do gol com o defensor entre a bola e o gol: 'bloqueio'; atrás do condutor: nada; (e) nunca no time de uma
//     pessoa (iaDaCarrinho), no Modo Livre, no treino, no goleiro, com a bola alta, nas mãos ou no pé de um companheiro.
//  I2 a partida IA × IA (24 partidas, a demo no time 0 como o painel; sementes 7101–7124, 2 processos): os carrinhos por time
//     na fração de uma partida — 2–5,5 por time em 57 min de bola rolando (Wyscout 2017/18 5,5; PL 2025/26 2–4) — e a falta
//     em 10–25% deles (Wyscout 15,8%); os DOIS times deslizam; informativos: os lances, o terço (Wyscout: 46% no próprio, 38%
//     no meio), quantos ganharam a bola (Wyscout: 26,7% ganhou), os amarelos e os vermelhos.
//  I3 contra a pessoa (8 partidas, o time 0 jogado pelo modelo 'persegue' do faltas-registro): os companheiros dela (o time
//     0 fora do controlado, com a entrada DELA no passo) nunca deslizam; informativo: os carrinhos da IA contra ela.
//
//   node tools/teste-carrinho-ia.mjs              (lógica do repositório)
//   node tools/teste-carrinho-ia.mjs --js <pasta> (outra cópia da lógica; a da E1 → REPROVA)
//   node tools/teste-carrinho-ia.mjs --par 2      (processos das partidas; padrão 2)
//   node tools/teste-carrinho-ia.mjs --so-cenas   (só o I0 e o I1: as cenas, ~2 s)
import { fork } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const JS = path.resolve(arg('--js', path.join(AQUI, '../js')));
const imp = f => import(pathToFileURL(path.join(JS, f)).href);
const MIN_REAL = 57;   // min de bola rolando num jogo da PL (The Athletic 2024/25; PESQUISA-ETAPA4.md §3b)

// ------------------------------------------------------------------ processo filho: partidas inteiras
async function partidas(s0, n, modelo) {
  const P = await imp('partida.js');
  const L = modelo !== 'demo' ? await import(pathToFileURL(path.join(AQUI, 'lib/faltas-registro.mjs')).href) : null;
  const Lg = L ? await L.carregarLogica(JS) : null;
  const R = { partidas: 0, rolando: 0, carr: [0, 0], carrComp: 0, carrCtrl0: 0, lances: {}, terco: { meu: 0, meio: 0, deles: 0 }, ganhou: 0, faltaCarr: 0, amCarr: 0, vmCarr: 0, faltas: 0 };
  for (let s = s0; s < s0 + n; s++) {
    const m = P.criarPartida({ semente: s, minutosPorTempo: 4 });
    const st = {};
    const N = Math.round(2 * 4 * 3600 + 3600);
    const porId = new Map(m.jogadores.map(j => [j.id, j]));
    for (let i = 0; i < N; i++) {
      const e0 = modelo === 'demo' ? P.entradaDemoPartida(m) : L.entradaModelo(Lg, m, modelo, st);
      const ev = P.passoPartida(m, e0);
      if (m.partida.estado === 'jogo' && !(m.parada && !m.parada.rolou)) R.rolando++;
      for (const e of ev) {
        if (e.tipo === 'carrinho' && e.fase === 'inicio') {
          const j = porId.get(e.id) ?? m.jogadores.find(o => o.id === e.id); // (quem entrou numa substituição)
          if (!j) continue;
          R.carr[j.time]++;
          // (os companheiros da pessoa só contam com a entrada DELA no passo: o modelo devolve a demo — a marca `ia` — com o
          // goleiro controlado, na bola parada e com a bola na mão, e aí o time é da IA, como na página da demo)
          if (modelo !== 'demo' && j.time === 0 && !e0.ia && !e0.iaCobra) { if (j.id === m.controlado[0] && !e.ia) R.carrCtrl0++; else R.carrComp++; }
          if (e.ia) R.lances[e.lance] = (R.lances[e.lance] ?? 0) + 1;
          const u = j.x * m.ataca[j.time];
          R.terco[u < -17.5 ? 'meu' : u > 17.5 ? 'deles' : 'meio']++;
        }
        if (e.tipo === 'roubada' && e.carrinho) R.ganhou++;
        if (e.tipo === 'falta') {
          R.faltas++;
          if (e.origem === 'carrinho') { R.faltaCarr++; if (e.cartao === 'amarelo') R.amCarr++; if (e.cartao === 'vermelho') R.vmCarr++; }
        }
      }
      if (m.partida.estado === 'fim') break;
    }
    R.partidas++;
  }
  return R;
}
if (args.includes('--filho')) {
  const r = await partidas(+arg('--s0', 1), +arg('--n', 1), arg('--modelo', 'demo'));
  await new Promise(ok => process.send(r, ok));
  process.exit(0);
}

const linhas = [['teste', 'medido', 'meta', 'resultado']];
let falhas = 0;
const reg = (nome, medido, meta, ok, info = false) => { linhas.push([nome, medido, meta, info ? 'informativo' : ok ? 'PASSOU' : 'REPROVOU']); if (!ok && !info) falhas++; };
const f2 = v => (Number.isFinite(v) ? v.toFixed(2).replace('.', ',') : '—');
const pct = (a, n) => (n ? `${(100 * a / n).toFixed(1).replace('.', ',')}%` : '—');
/** P(X ≤ k), X ~ Poisson(λ). */
const poissonAbaixo = (k, lam) => { let t = Math.exp(-lam), s = 0; for (let i = 0; i <= k; i++) { s += t; t *= lam / (i + 1); } return Math.min(1, s); };
/** P(X ≤ k), X ~ Bin(n, p). */
const binAbaixo = (k, n, p) => { let s = 0, c = 1; for (let i = 0; i <= k; i++) { s += c * p ** i * (1 - p) ** (n - i); c = c * (n - i) / (i + 1); } return Math.min(1, s); };
const t0 = Date.now();

const D = await imp('defesa.js');
const CF = await imp('config.js');
if (typeof D.carrinhoIA !== 'function' || typeof D.lanceCarrinhoIA !== 'function' || typeof D.iaDaCarrinho !== 'function' || !CF.IA_DEFESA?.carrinhoIA) {
  reg('I0 o carrinho da IA existe (defesa.js carrinhoIA, lanceCarrinhoIA, iaDaCarrinho; config.js IA_DEFESA.carrinhoIA)', 'não existe nesta lógica', 'existe', false);
  imprimir();
}
reg('I0 o carrinho da IA existe (defesa.js carrinhoIA, lanceCarrinhoIA, iaDaCarrinho; config.js IA_DEFESA.carrinhoIA)', 'existe', 'existe', true);

// as partidas começam já, em processos filhos, e correm junto com as cenas
const nPar = Math.max(1, +arg('--par', 2));
const SO_CENAS = args.includes('--so-cenas');
const lotes = SO_CENAS ? [] : [[7101, 12, 'demo'], [7113, 12, 'demo'], [8701, 4, 'persegue'], [8705, 4, 'persegue']];
const resultados = [];
const corrida = (async () => {
  let prox = 0;
  await Promise.all(Array.from({ length: nPar }, async () => {
    while (prox < lotes.length) {
      const [s0, n, modelo] = lotes[prox++];
      resultados.push(await new Promise((ok, erro) => {
        const c = fork(fileURLToPath(import.meta.url), [...args, '--filho', '--s0', String(s0), '--n', String(n), '--modelo', modelo], { serialization: 'advanced' });
        c.on('message', r => ok({ modelo, r })); c.on('error', erro);
        c.on('exit', cod => { if (cod) erro(new Error(`partidas ${s0}–${s0 + n - 1}: saiu com ${cod}`)); });
      }));
    }
  }));
})();

// ------------------------------------------------------------------ I1. lances montados
const P = await imp('partida.js');
const { BOTAO, CAMPO } = CF;
const KI = CF.IA_DEFESA.carrinhoIA;

/** Partida com a bola rolando e o time 0 atacando +x; A (time 0) e Dz (time 1); os outros longe (atrás da jogada). */
function cena({ ax = 20, az = 0, avx = 6.5, bola = 0.9, dx = 21.0, dz = 1.5, dvx = 6.2, dvz = 0, posse = true, sem = 3 } = {}) {
  const m = P.criarPartida({ semente: sem });
  m.partida.estado = 'jogo'; m.parada = null; m.golTick = null; m.foraDesde = null; m.voo = null; m.naMao = null;
  m.tick = 1000;
  const A = m.jogadores.find(j => j.time === 0 && j.posicao === 'ATA') ?? m.jogadores.find(j => j.time === 0 && j.posicao !== 'GOL');
  const Dz = m.jogadores.find(j => j.time === 1 && j.posicao === 'ZAG');
  for (const j of m.jogadores) {
    j.papel = 'ia'; // (no meio do jogo: o da saída de bola fica 'parado' no tick 0)
    if (j === A || j === Dz) continue;
    if (j.posicao === 'GOL') P.teleportar(j, j.time === 0 ? -51 : 51, 0, j.time === 0 ? 0 : Math.PI);
    else P.teleportar(j, j.time === 0 ? -30 - j.vagaIdx : -20 - j.vagaIdx, (j.vagaIdx - 5) * 3, 0);
  }
  P.teleportar(A, ax, az, 0); A.vx = avx; A.vz = 0;
  P.teleportar(Dz, dx, dz, Math.atan2(dvz, dvx)); Dz.vx = dvx; Dz.vz = dvz;
  m.bola.p.x = ax + bola; m.bola.p.z = az; m.bola.p.y = 0.11; m.bola.v.x = posse ? avx : 0; m.bola.v.z = 0; m.bola.v.y = 0; m.bola.rolando = true;
  m.posse = posse ? A.id : null;
  m.eventos = [];
  return { m, A, Dz };
}
const lance = (m, j) => D.lanceCarrinhoIA(m, j, { adv: null, t: 0 });
/** Chama o carrinhoIA até ele deslizar (o sorteio por passo), no máximo `n` vezes; devolve o plano ou null. */
function desliza(m, j, n = 200) {
  for (let k = 0; k < n; k++) { if (D.carrinhoIA(m, j)) return j.carrinho; }
  return null;
}
{
  const { m, Dz } = cena();
  const l = lance(m, Dz), c = desliza(m, Dz);
  const ev = m.eventos.find(e => e.tipo === 'carrinho' && e.ia);
  reg("I1a a arrancada com o defensor ao lado, sem cobertura: 'arrancada' e desliza, a perna chega à bola prevista (mirou)",
    `${l} · ${c ? `deslizou (dMira ${f2(c.dMira)} m em ${f2(c.tMira)} s, mirou ${c.mirou})` : 'não deslizou'} · evento ${ev ? ev.lance : '—'}`, "'arrancada' · desliza · dMira ≤ mira · mirou",
    l === 'arrancada' && !!c && c.dMira <= KI.mira && c.mirou && ev?.lance === 'arrancada');
}
{
  // (b) os casos sem carrinho
  const casos = [];
  { const { m, A, Dz } = cena(); const q = m.jogadores.find(j => j.time === 1 && j !== Dz && j.posicao !== 'GOL'); P.teleportar(q, A.x + 10, A.z + 1, Math.PI); casos.push(['companheiro no corredor', lance(m, Dz)]); }
  { const { m, Dz } = cena({ dx: 22.5, dz: 1.0 }); casos.push(['à frente do condutor', lance(m, Dz)]); }
  { const { m, Dz } = cena({ dx: 21.0, dz: 0.5 }); casos.push(['no caminho do condutor', lance(m, Dz)]); }
  { const { m, Dz } = cena({ bola: 0.3 }); casos.push(['bola colada (0,3 m)', lance(m, Dz)]); }
  { const { m, Dz } = cena({ avx: 3.5, dvx: 3.5 }); casos.push(['condutor devagar (3,5 m/s)', lance(m, Dz)]); }
  { const { m, Dz } = cena({ ax: -10, dx: -10.3 }); casos.push(['longe do meu gol (62 m)', lance(m, Dz)]); }
  const ruins = casos.filter(([, l]) => l != null);
  reg('I1b sem carrinho: companheiro de linha no corredor, à frente do condutor, a bola colada, o condutor devagar, longe do gol',
    ruins.length ? ruins.map(([n, l]) => `${n}: ${l}`).join('; ') : `nenhum (${casos.length} casos)`, 'nenhum', !ruins.length);
}
{
  // (c) a bola rolando entre dois
  const { m, A, Dz } = cena({ posse: false, ax: 25, dx: 23.6, dz: 2.0, dvx: 4.5, dvz: -1.5 });
  m.bola.p.x = 26.0; m.bola.p.z = 0.6; m.bola.v.x = 0.4; m.bola.v.z = 0;
  P.teleportar(A, 24.2, -1.6, 0.6); A.vx = 4.5; A.vz = 2.8;
  const l1 = lance(m, Dz);
  const c = desliza(m, Dz);
  const c2 = cena({ posse: false, ax: 10, dx: 23.6, dz: 2.0, dvx: 4.5, dvz: -1.5 });
  c2.m.bola.p.x = 26.0; c2.m.bola.p.z = 0.6; c2.m.bola.v.x = 1.5;
  const l2 = lance(c2.m, c2.Dz);
  reg("I1c a bola rolando entre dois, o adversário chegando antes: 'livre' e desliza; o adversário longe (16 m): nada",
    `${l1} · ${c ? `deslizou (tMira ${f2(c.tMira)} s)` : 'não deslizou'} · longe: ${l2}`, "'livre' · desliza · null", l1 === 'livre' && !!c && l2 == null);
  if (!c) { const p = (await imp('carrinho.js')).montarCarrinho(Dz, m.tick, { bola: { x: m.bola.p.x, z: m.bola.p.z }, prever: (t, o) => { o.x = m.bola.p.x + 0.4 * t; o.z = m.bola.p.z; return o; } }); console.log(`  (I1c: o plano chega a ${f2(p.dMira)} m em ${f2(p.tMira)} s)`); }
}
{
  // (d) o bloqueio do chute de perto: o condutor a 16 m do gol (x = 36,5) carregando o CHUTE, o defensor entre a bola e o gol
  const { m, A, Dz } = cena({ ax: 36.5, avx: 1.0, bola: 0.5, dx: 38.8, dz: 0.2, dvx: -3.5 });
  A.carga = { tipo: 'chute', t0: m.tick - 10, mod: false };
  const l1 = lance(m, Dz), c = desliza(m, Dz);
  const b = cena({ ax: 36.5, avx: 1.0, bola: 0.5, dx: 34.2, dz: 1.0, dvx: 3.5 });
  b.A.carga = { tipo: 'chute', t0: b.m.tick - 10, mod: false };
  const l2 = lance(b.m, b.Dz);
  reg("I1d o chute de perto carregando, o defensor entre a bola e o gol: 'bloqueio' e desliza; atrás do condutor: nada",
    `${l1} · ${c ? 'deslizou' : 'não deslizou'} · atrás: ${l2}`, "'bloqueio' · desliza · null", l1 === 'bloqueio' && !!c && l2 == null);
}
{
  // (e) os portões
  const r = [];
  { const { m, Dz } = cena(); m.humanos = [1]; m.iaNaEntrada = { 1: false }; r.push(['o time de uma pessoa', D.iaDaCarrinho(m, 1)]); }
  { const { m, Dz } = cena(); m.humanos = [1]; m.iaNaEntrada = { 1: true }; r.push(['(a demo jogando pelo humano: desliza)', !D.iaDaCarrinho(m, 1)]); }
  { const { m } = cena(); m.livre = { linha: [5, 5], goleiro: [true, true] }; r.push(['o Modo Livre', D.iaDaCarrinho(m, 1)]); }
  { const { m } = cena(); const tr = { ...m, times: null }; r.push(['o treino (sem m.times)', D.iaDaCarrinho(tr, 1)]); }
  { const { m, Dz } = cena(); m.bola.p.y = 1.2; m.bola.v.y = 1; m.bola.rolando = false; r.push(['a bola alta', desliza(m, Dz, 50) != null]); }
  { const { m, Dz } = cena(); m.naMao = m.jogadores.find(j => j.time === 0 && j.posicao === 'GOL').id; r.push(['a bola nas mãos', desliza(m, Dz, 50) != null]); }
  { const { m, A, Dz } = cena(); const q = m.jogadores.find(j => j.time === 1 && j !== Dz && j.posicao !== 'GOL'); m.posse = q.id; r.push(['a bola no pé de um companheiro', desliza(m, Dz, 50) != null]); }
  { const { m } = cena(); const g = m.jogadores.find(j => j.time === 1 && j.posicao === 'GOL'); P.teleportar(g, 21, 1.2, 0); g.vx = 6; r.push(['o goleiro', desliza(m, g, 50) != null]); }
  const ruins = r.filter(([, v]) => v);
  reg('I1e nunca: o time de uma pessoa, o Modo Livre, o treino, a bola alta, nas mãos ou no pé de um companheiro, o goleiro',
    ruins.length ? ruins.map(([n]) => n).join('; ') : `nenhum (${r.length} casos)`, 'nenhum', !ruins.length);
}

// ------------------------------------------------------------------ I2/I3. partidas
await corrida;
if (SO_CENAS) imprimir();
{
  const demo = resultados.filter(x => x.modelo === 'demo').map(x => x.r);
  const S = k => demo.reduce((a, r) => a + (typeof k === 'function' ? k(r) : r[k]), 0);
  const n = S('partidas'), minR = S('rolando') / 3600, carr = S(r => r.carr[0] + r.carr[1]);
  const porTime57 = carr / 2 / minR * MIN_REAL, porTimePartida = carr / 2 / n;
  // Poisson na contagem: reprova se ela PROVA que a taxa (por time em 57 min de bola rolando) está fora de 2–5,5
  const lamMin = 2 * 2 / MIN_REAL * minR, lamMax = 5.5 * 2 / MIN_REAL * minR;
  const abaixo = poissonAbaixo(carr, lamMin) < 0.05, acima = 1 - poissonAbaixo(carr - 1, lamMax) < 0.05;
  reg('I2 carrinhos por time na fração de uma partida (IA × IA, 24 partidas): por 57 min de bola rolando · por partida · os dois times',
    `${f2(porTime57)} · ${f2(porTimePartida)} (${carr}: ${S(r => r.carr[0])} / ${S(r => r.carr[1])}; ${f2(minR / n)} min rolando por partida)`,
    '2–5,5 (Poisson: fora só com p < 0,05) · os dois > 0', !abaixo && !acima && S(r => r.carr[0]) > 0 && S(r => r.carr[1]) > 0);
  const fc = S('faltaCarr');
  const fAbaixo = binAbaixo(fc, carr, 0.10) < 0.05, fAcima = 1 - binAbaixo(fc - 1, carr, 0.25) < 0.05;
  reg('I2b falta nos carrinhos da IA (Wyscout 2017/18: 15,8%)', `${pct(fc, carr)} (${fc} de ${carr}; amarelos ${S('amCarr')}, vermelhos ${S('vmCarr')})`,
    '10–25% (binomial: fora só com p < 0,05)', carr > 0 && !fAbaixo && !fAcima);
  const L = {}; for (const r of demo) for (const [k, v] of Object.entries(r.lances)) L[k] = (L[k] ?? 0) + v;
  const T = { meu: S(r => r.terco.meu), meio: S(r => r.terco.meio), deles: S(r => r.terco.deles) };
  reg('· os lances · o terço (Wyscout: 46% no próprio, 38% no meio) · ganhou a bola (Wyscout: 26,7%) · faltas por partida',
    `${Object.entries(L).map(([k, v]) => `${k} ${v}`).join(', ')} · ${pct(T.meu, carr)} / ${pct(T.meio, carr)} / ${pct(T.deles, carr)} · ${pct(S('ganhou'), carr)} · ${f2(S('faltas') / n)}`, '—', true, true);
}
{
  const pes = resultados.filter(x => x.modelo === 'persegue').map(x => x.r);
  const S = k => pes.reduce((a, r) => a + (typeof k === 'function' ? k(r) : r[k]), 0);
  reg("I3 contra a pessoa ('persegue', 8 partidas): os companheiros dela nunca deslizam", `${S('carrComp')}`, '0', S('carrComp') === 0);
  // (a IA contra ela: ~0,5 por partida — com 8 partidas, 0 sai em ~2% das amostras; o I1 prova que ela desliza nos lances)
  reg('· contra a pessoa: os carrinhos da IA (time 1) · as faltas deles', `${S(r => r.carr[1])} · ${S('faltaCarr')}`, '—', true, true);
}
imprimir();

function imprimir() {
  const larg = linhas[0].map((_, c) => Math.max(...linhas.map(l => String(l[c]).length)));
  console.log(`lógica: ${JS} · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  console.log(linhas.map(l => l.map((x, c) => String(x).padEnd(larg[c])).join(' | ')).join('\n'));
  console.log(falhas ? `\nteste-carrinho-ia: REPROVOU (${falhas})` : '\nteste-carrinho-ia: PASSOU');
  process.exit(falhas ? 1 : 0);
}
