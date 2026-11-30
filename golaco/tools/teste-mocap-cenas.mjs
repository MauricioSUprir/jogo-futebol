// Os CLIPES CAPTURADOS NAS CENAS (Etapa 5.3c, item 52 da FILA; a camada B do mocap): js/mocap.js camadaClipes + os clipes do
// Microsoft Rocketbox (MIT) em assets/mocap/cenas.js (gerado por tools/mocap/gerar-cenas.mjs). Contrato "Mocap — Etapa 5.3"
// (parte "A camada B") no CONTRATOS.md; pesquisa e números: PESQUISA-ETAPA5.md, "Etapa 5.3c/5.3d". Cada cena roda COM os clipes
// (marcha.js ligarClipes, como a página com o mocap) e SEM eles (o desenho de antes: o punho no ar, a respiração de código, as
// palmas de código), as mesmas sementes:
//  A — o ASSET: A1 os usos (parado ≥ 3, a cadeia da festa inteira, palmas, palmasAlto, aceno, ombros) e as emendas dos laços
//      inteiros (≤ 0,5°); A2 o tamanho (≤ 120 KB) e a decodificação sem NaN.
//  C — a COMEMORAÇÃO (6 gols — 3 roteirizados, 3 da partida — e 4 com a finalização "braços"): C1 toda festa da cadeia toca e a
//      do ator nunca repete a anterior; C2 a festa do autor não repete a do gol anterior; C3 os tornozelos com × sem ≤ 1 mm;
//      C4 o tranco da mão nos passos com clipe: p99 com ≤ sem + 0,5 cm/passo² e o máximo com ≤ sem + 2,5; C5 a cabeça desenhada
//      (os pontos da pose estendida) não gira > 25° num passo em que o pescoço sem o clipe gira < 8°.
//  S — as CENAS do intervalo, do fim (com o melhor em campo) e do cartão (9): S1 tocam o parado, as palmas, o aceno e as palmas
//      por cima da cabeça; S2–S4 as guardas C3–C5; S5 a palma (o vetor da pose estendida) ≤ 25° por passo; S6 na elipse (o ator
//      recriado longe) os pontos da cabeça no pescoço da pose nova.
//  T — os TREINADORES (3 partidas de 2 min): T1 as palmas e os ombros capturados aparecem; T2 o tranco da mão nesses gestos
//      p99 com ≤ sem + 0,5 e a velocidade máxima com ≤ sem + 1 m/s.
//  U — a SUBSTITUIÇÃO (3): U1 quem sai com as palmas capturadas e quem entra com o parado; U2–U4 as guardas C3–C5.
//  F — a FILA do pré-jogo (o parado sem estado, no relógio da página): F1 a mesma hora dá a mesma pose (bit a bit); F2 os
//      tornozelos parados (≤ 1 mm) e nenhum NaN; F3 o tranco da mão a 60 qps (p99 ≤ 0,5 cm/quadro²).
//  K — o CUSTO: K1 o parado de 22 atores num passo ÷ a pose do jogo deles, no mesmo laço (Node; ~0,09 ms aqui, o ~0,1 ms da
//      camada A ao lado; o absoluto varia com a máquina).
//  I — informativo, antes → depois: o quanto o corpo de quem espera parado se mexe (a pelve e as mãos, p5–p95 em 4 s).
// Sem os clipes (a pasta de antes, sem assets/mocap/cenas.js) o teste não carrega.
//   node tools/teste-mocap-cenas.mjs [--js <pasta js>] [--detalhe]
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { tabelaTexto, fmt } from './lib/medidas.mjs';

const args = process.argv.slice(2);
const pastaJs = args.includes('--js') ? path.resolve(args[args.indexOf('--js') + 1]) : path.resolve(path.dirname(new URL(import.meta.url).pathname), '../js');
const RAIZ = path.resolve(pastaJs, '..');
const LIB = path.dirname(new URL(import.meta.url).pathname) + '/lib/';
const imp = f => import(pathToFileURL(path.join(pastaJs, f)).href);
const DETALHE = args.includes('--detalhe');

const linhas = [['teste', 'medido', 'meta', 'resultado']];
let falhas = 0;
function reg(nome, medido, meta, ok, info = false) { linhas.push([nome, medido, meta, info ? 'INFO' : ok ? 'PASSOU' : 'REPROVOU']); if (!ok && !info) falhas++; }
const f1 = v => fmt(v, 1), f2 = v => fmt(v, 2);
const pct = (a, p) => { if (!a.length) return NaN; const b = Float64Array.from(a).sort(); return b[Math.min(b.length - 1, Math.floor(p * b.length))]; };

const ARQ = path.join(RAIZ, 'assets/mocap/cenas.js');
if (!fs.existsSync(ARQ)) { console.log('sem assets/mocap/cenas.js: nada a testar (a base de antes da 5.3c)'); process.exit(0); }
const C = await imp('config.js'), A = await imp('anim.js'), PE = await imp('pose-estendida-contas.js');
const MC = await imp('mocap.js'), MA = await imp('marcha.js'), P = await imp('partida.js');
const CM = await imp('comemoracao.js'), CF = await imp('cena-fim.js'), CC = await imp('cena-cartao.js'), TEC = await imp('tecnicos.js');
const SU = await imp('substituicao.js'), EL = await imp('elenco.js'), JG = await imp('jogador.js');
const GN = await import(pathToFileURL(LIB + 'gol-node.mjs').href);
const LCN = await import(pathToFileURL(LIB + 'cenas-node.mjs').href);
const J = A.J, PASSO = C.PASSO;
const D = MC.decodificar((await import(pathToFileURL(path.join(RAIZ, 'assets/mocap/locomocao.js')).href)).LOCOMOCAO);
const CEN = (await import(pathToFileURL(ARQ).href)).CENAS_MOCAP;
const DC = MC.decodificarCenas(CEN);
const API = MC.camadaClipes(DC);
MA.ligarMocap(MC.camadaCena(D));

// ------------------------------------------------------------------------------------------------ medidas comuns
const _r9a = new Float64Array(9);
/** A frente da cabeça desenhada: a dos pontos (X) ou, sem eles, a do pescoço (o desenho de sempre). */
function frente(Pz, X) {
  if (X) return [X[0] - Pz[12], X[1] - Pz[13], X[2] - Pz[14]];
  PE.pescocoDe(Pz, _r9a);
  return [_r9a[6], _r9a[7], _r9a[8]];
}
const ang = (u, v) => Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v) || 1)))) * 180 / Math.PI;
const tranco = (Pa, Pb, Pc, im) => { let s = 0; for (let c = 0; c < 3; c++) s += (Pc[im * 3 + c] - 2 * Pb[im * 3 + c] + Pa[im * 3 + c]) ** 2; return Math.sqrt(s); };
/**
 * Junta as medidas de uma cena com × sem os clipes (reg: Map id → {poses, ext, clipe (o passo tem clipe), nomes}): os tornozelos,
 * o tranco da mão nos passos com clipe (e os mesmos passos sem ele), a cabeça e a palma por passo. Os teleportes (a elipse
 * das cenas: o ator recriado longe) ficam de fora.
 */
function medir(com, sem, M) {
  for (const [id, r] of com) {
    const s = sem.get(id);
    if (!s) continue;
    for (const n of r.nomes) M.nomes.set(n, (M.nomes.get(n) || 0) + 1);
    const n = Math.min(r.poses.length, s.poses.length);
    for (let k = 2; k < n; k++) {
      const P0 = r.poses[k - 2], P1 = r.poses[k - 1], P2 = r.poses[k], Q0 = s.poses[k - 2], Q1 = s.poses[k - 1], Q2 = s.poses[k];
      if (Math.hypot(P2[0] - P1[0], P2[2] - P1[2]) > 0.25 || Math.hypot(P1[0] - P0[0], P1[2] - P0[2]) > 0.25) {
        // (a elipse: o ator recriado longe) — os pontos da cabeça no pescoço da pose NOVA (nunca no lugar velho)
        const X = r.ext[k];
        if (X) {
          PE.pescocoDe(P2, _r9a);
          const u = [X[0] - P2[12], X[1] - P2[13], X[2] - P2[14]], l = Math.hypot(...u);
          M.tele = Math.max(M.tele, ang(u, [_r9a[6], _r9a[7], _r9a[8]])); M.teleL = Math.max(M.teleL, Math.abs(l - PE.L_CABECA)); M.nTele++;
        }
        continue;
      }
      for (const it of [J.tornozeloE, J.tornozeloD]) M.pes = Math.max(M.pes, Math.hypot(P2[it * 3] - Q2[it * 3], P2[it * 3 + 1] - Q2[it * 3 + 1], P2[it * 3 + 2] - Q2[it * 3 + 2]));
      for (let i = 0; i < 57; i++) if (P2[i] !== P2[i]) M.nan++;
      if (r.clipe[k] || r.clipe[k - 1] || r.clipe[k - 2]) for (const im of [J.maoE, J.maoD]) { M.tr.push(tranco(P0, P1, P2, im)); M.trS.push(tranco(Q0, Q1, Q2, im)); }
      const gs = ang(frente(Q1, null), frente(Q2, null));
      if (gs < 8) { const g = ang(frente(P1, r.ext[k - 1]), frente(P2, r.ext[k])); if (g > M.cab) { M.cab = g; M.ondeCab = [id, k]; } }
      if (r.ext[k] && r.ext[k - 1]) for (const [o, im] of [[6, J.maoE], [9, J.maoD]]) {
        const X1 = r.ext[k - 1], X2 = r.ext[k];
        const u = [X1[o] - P1[im * 3], X1[o + 1] - P1[im * 3 + 1], X1[o + 2] - P1[im * 3 + 2]], v = [X2[o] - P2[im * 3], X2[o + 1] - P2[im * 3 + 1], X2[o + 2] - P2[im * 3 + 2]];
        if (Math.hypot(...u) > 0.02 && Math.hypot(...v) > 0.02) M.palma = Math.max(M.palma, ang(u, v));
      }
    }
  }
}
const novaMedida = () => ({ nomes: new Map(), pes: 0, nan: 0, tr: [], trS: [], cab: 0, ondeCab: null, palma: 0, tele: 0, teleL: 0, nTele: 0 });
/** Grava os atores de uma cena a cada passo: a pose, os pontos, se há clipe e os nomes que tocaram. */
function gravar(reg, atores, clipeDe) {
  for (const a of atores) {
    if (a.ativo === false || !a.atu) continue;
    let r = reg.get(a.id);
    if (!r) reg.set(a.id, r = { poses: [], ext: [], clipe: [], nomes: new Set() });
    r.poses.push(Float32Array.from(a.atu)); r.ext.push(a.ext ? Float32Array.from(a.ext) : null);
    const nm = clipeDe(a);
    r.clipe.push(!!nm);
    if (nm) for (const x of nm) r.nomes.add(x);
  }
}
const nomesGesto = a => { const out = []; if (a.mcG) for (const u in a.mcG) if (a.mcG[u].uso) out.push(a.mcG[u].nome); if (a.mcP && a.mcP.uso) out.push(a.mcP.nome); return out.length ? out : null; };
function guardas(pre, M) {
  reg(`${pre}a os tornozelos com × sem os clipes (o pé é o da cena)`, `${(M.pes * 1000).toFixed(2)} mm; ${M.nan} NaN`, '≤ 1 mm; 0 NaN', M.pes <= 0.001 && M.nan === 0);
  const p = pct(M.tr, 0.99) * 100, ps = pct(M.trS, 0.99) * 100, mx = pct(M.tr, 1) * 100, mxs = pct(M.trS, 1) * 100;
  reg(`${pre}b o tranco da mão nos passos com clipe (p99; máximo), com × sem`, `${f2(p)} × ${f2(ps)}; ${f2(mx)} × ${f2(mxs)} cm/passo² (${M.tr.length})`, 'p99 ≤ sem + 0,5; máx ≤ sem + 2,5', p <= ps + 0.5 && mx <= mxs + 2.5 && M.tr.length > 0);
  reg(`${pre}c a cabeça desenhada: o maior giro num passo com o pescoço calmo (< 8° sem os clipes)`, `${f1(M.cab)}°${DETALHE && M.ondeCab ? ' ' + JSON.stringify(M.ondeCab) : ''}`, '≤ 25°', M.cab <= 25);
}

// ================================================================================================ A: o asset
{
  const usos = Object.fromEntries([...DC.porUso].map(([u, l]) => [u, l.length]));
  const cadeia = MC.COMEMORA.cadeia.every(n => DC.porNome.has(n)) && MC.COMEMORA.autor.every(f => DC.porNome.has(f.nome));
  const emenda = Math.max(0, ...CEN.clipes.map(c => c.emenda || 0));
  const ok = usos.parado >= 3 && cadeia && usos.palmas >= 1 && usos.palmasAlto >= 1 && usos.aceno >= 1 && usos.ombros >= 1;
  reg('A1 os usos dos clipes e a emenda dos laços inteiros', `${JSON.stringify(usos)}; a cadeia e o autor ${cadeia ? 'no asset' : 'FALTAM'}; emenda ${f2(emenda)}°`, 'parado ≥ 3, a festa, palmas, palmasAlto, aceno, ombros; ≤ 0,5°', ok && emenda <= 0.5);
  let nan = 0;
  for (const c of DC.clipes) { for (const v of c.q) if (v !== v) nan++; for (const v of c.raiz) if (v !== v) nan++; }
  const kb = fs.statSync(ARQ).size / 1024;
  reg('A2 o tamanho do asset (sob demanda, com o mocap) e a decodificação', `${f1(kb)} KB; ${DC.clipes.length} clipes; ${nan} NaN`, '≤ 120 KB; 0 NaN', kb <= 120 && nan === 0);
}

// ================================================================================================ C: a comemoração
{
  const LG = await GN.carregarNode(pastaJs), gols = [];
  for (let s = 0; gols.length < 6 && s < 40; s++) {
    const g = s % 2 ? GN.golNaturalNode(LG, 9 + s, 6000) : GN.golRoteirizadoNode(LG, { semente: 5 + s, time: s % 4 < 2 ? 0 : 1 });
    if (g) gols.push(g);
  }
  function rodar(g, com, variante) {
    MA.ligarClipes(com ? API : null);
    const mm = structuredClone(g.m);
    const plano = CM.planejarComemoracao(mm, g.gol, { timeHumano: 0 });
    if (variante) plano.variante = variante;
    const c = CM.criarCena(plano, mm);
    const reg = new Map(), seq = new Map();
    for (let k = 0; k < 2400 && !c.acabou; k++) {
      MA.avancarComMarcha(c, PASSO, CM.passoCena);
      gravar(reg, c.atores, a => (a.mcF && (a.mcF.nome || a.mcF.f) ? [a.mcF.f ? a.mcF.f.nome : a.mcF.nome] : null));
      for (const a of c.atores) if (a.mcF && a.mcF.nome && a.papel === 2) {
        const l = seq.get(a.id) ?? (seq.set(a.id, []), seq.get(a.id));
        if (l[l.length - 1] !== a.mcF.nome) l.push(a.mcF.nome);
      }
    }
    return { reg, seq, autor: c.autor && c.autor.mcF && c.autor.mcF.f ? c.autor.mcF.f.nome : null };
  }
  const M = novaMedida();
  const tocou = new Set();
  let repete = 0, seqs = 0;
  for (const g of gols) {
    const a = rodar(g, true, null), b = rodar(g, false, null);
    medir(a.reg, b.reg, M);
    for (const [, l] of a.seq) { seqs++; for (let i = 0; i < l.length; i++) { tocou.add(l[i]); if (i && l[i] === l[i - 1]) repete++; } }
  }
  const faltam = MC.COMEMORA.cadeia.filter(n => !tocou.has(n));
  reg(`C1 a cadeia da festa (o resto do time, ${gols.length} gols): toda festa toca; a do ator nunca repete a anterior`, `${seqs} atores; faltam ${faltam.length ? faltam.join(', ') : 'nenhuma'}; ${repete} repetidas`, 'nenhuma falta; 0', !faltam.length && repete === 0 && seqs > 0);
  // a finalização "braços" em 4 gols seguidos: a festa do autor alterna (API.ultimaFesta)
  MA.ligarClipes(API);
  API.ultimaFesta = null;
  const autores = [];
  for (const g of gols.slice(0, 4)) {
    const a = rodar(g, true, 'bracos'), b = rodar(g, false, 'bracos');
    MA.ligarClipes(API);
    autores.push(a.autor);
    medir(a.reg, b.reg, M);
  }
  let iguais = 0;
  for (let i = 1; i < autores.length; i++) if (autores[i] === autores[i - 1]) iguais++;
  reg('C2 a festa do autor na finalização "braços" (4 gols seguidos): não repete a do gol anterior', autores.join(' → '), '0 repetidas; todas com festa', iguais === 0 && autores.every(Boolean));
  guardas('C3', M);
}

// ================================================================================================ S: o intervalo, o fim e o cartão
{
  const L = await LCN.carregarCenas(pastaJs);
  const cenas = [];
  for (const [tipo, sems] of [['intervalo', [301, 302]], ['fimDeJogo', [401, 402, 403]]]) for (const sem of sems) {
    const x = tipo === 'intervalo' ? LCN.ateIntervalo(L, sem, { min: 0.5 }) : LCN.ateFim(L, sem, { min: 0.5 });
    if (!x) continue;
    // (o melhor em campo: um jogador de linha pela semente — a súmula fica fora; o plano dele é o que importa)
    const mj = x.m.jogadores.filter(j => j.posicao !== 'GOL')[sem % 7];
    const melhor = tipo === 'fimDeJogo' ? { id: mj.id, time: mj.time, nota: 8.1, nome: 'Melhor' } : null;
    cenas.push(() => { const plano = CF.planejarFim(structuredClone(x.m), tipo, { placar: x.m.placar, timeHumano: 0, lances: 0, treinadores: null, melhor }); const c = CF.criarCenaFim(plano, structuredClone(x.m)); return { c, passo: () => CF.passoCenaFim(c) }; });
  }
  for (const [sem, tk] of [[3, 900], [13, 1900]]) {
    const base = LCN.estadoDoMeio(L, sem, tk);
    for (const sit of ['amarelo', 'vermelho']) {
      const ev = LCN.forcarCartao(L, structuredClone(base), sit);
      if (!ev) continue;
      const T = TEC.criarTecnicos(ev.m.times, ev.m.semente ?? 1), Ld = TEC.leituraDoMundo(ev.m, []);
      for (let k = 0; k < 360; k++) TEC.passoTecnicos(T, Ld);
      const trein = [TEC.treinadorDoTime(T, 0), TEC.treinadorDoTime(T, 1)];
      cenas.push(() => { const mm = structuredClone(ev.m); const c = CC.criarCenaCartao(CC.planejarCartao(mm, CC.escolherCartao(ev.eventos), { treinadores: trein }), mm); return { c, passo: () => CC.passoCenaCartao(c) }; });
    }
  }
  function rodar(criar, com) {
    MA.ligarClipes(com ? API : null);
    const { c, passo } = criar();
    const reg = new Map();
    for (let k = 0; k < 6000 && !c.acabou; k++) { if (passo() === false) break; gravar(reg, c.atores, nomesGesto); }
    return reg;
  }
  const M = novaMedida();
  for (const cr of cenas) medir(rodar(cr, true), rodar(cr, false), M);
  const usos = new Map();
  for (const [n, k] of M.nomes) { const u = DC.porNome.get(n).uso; usos.set(u, (usos.get(u) || 0) + k); }
  const pede = ['parado', 'palmas', 'palmasAlto', 'aceno'], falta = pede.filter(u => !usos.get(u));
  reg(`S1 o intervalo, o fim e o cartão (${cenas.length} cenas): os clipes que tocam (atores)`, JSON.stringify(Object.fromEntries(usos)), 'parado, palmas, palmasAlto e aceno', !falta.length);
  guardas('S2', M);
  reg('S5 a palma desenhada (o vetor da pose estendida): o maior giro num passo', `${f1(M.palma)}°`, '≤ 25°', M.palma <= 25);
  // (sem o recriar dos clipes na elipse, os pontos ficavam no lugar velho: 167° e 103 m fora)
  reg('S6 a elipse (o ator recriado longe): os pontos da cabeça no pescoço da pose nova (o ângulo; o comprimento fora de 0,1 m)', `${f1(M.tele)}°; ${(M.teleL * 1000).toFixed(1)} mm (${M.nTele} elipses)`, '≤ 75°; ≤ 1 mm; ≥ 1 elipse', M.tele <= 75 && M.teleL <= 0.001 && M.nTele > 0);
}

// ================================================================================================ T: os treinadores
{
  const re = /^(aplaude0|vamos|reclama0|intervalo|fim2)/;
  function rodar(sem, com) {
    MA.ligarClipes(com ? API : null);
    const m = P.criarPartida({ semente: sem });
    const T = TEC.criarTecnicos(m.times, sem);
    const poses = [[], []], est = [[], []];
    for (let k = 0; k < 60 * 120; k++) {
      const ev = P.passoPartida(m, P.entradaDemoPartida(m), null);
      TEC.passoTecnicos(T, TEC.leituraDoMundo(m, ev));
      for (const tc of T.tecs) { poses[tc.time].push(Float32Array.from(tc.atu)); est[tc.time].push(tc.estado + tc.variante); }
    }
    return { poses, est };
  }
  const tr = [], trS = [], v = [], vS = [], usos = new Set();
  for (const sem of [1, 2, 3]) {
    const a = rodar(sem, true), b = rodar(sem, false);
    for (let t = 0; t < 2; t++) for (let k = 2; k < a.poses[t].length; k++) {
      if (!re.test(a.est[t][k]) && !re.test(a.est[t][k - 2])) continue;
      if (re.test(a.est[t][k])) usos.add(/reclama/.test(a.est[t][k]) ? 'ombros' : 'palmas');
      for (const im of [J.maoE, J.maoD]) {
        tr.push(tranco(a.poses[t][k - 2], a.poses[t][k - 1], a.poses[t][k], im)); trS.push(tranco(b.poses[t][k - 2], b.poses[t][k - 1], b.poses[t][k], im));
        let d = 0, dS = 0; for (let c = 0; c < 3; c++) { d += (a.poses[t][k][im * 3 + c] - a.poses[t][k - 1][im * 3 + c]) ** 2; dS += (b.poses[t][k][im * 3 + c] - b.poses[t][k - 1][im * 3 + c]) ** 2; }
        v.push(Math.sqrt(d) / PASSO); vS.push(Math.sqrt(dS) / PASSO);
      }
    }
  }
  reg('T1 os treinadores (3 partidas de 2 min): os gestos com as mãos capturadas', [...usos].join(', ') || 'nenhum', 'palmas e ombros', usos.has('palmas') && usos.has('ombros'));
  const p = pct(tr, 0.99) * 100, ps = pct(trS, 0.99) * 100, mx = pct(v, 1), mxs = pct(vS, 1);
  reg('T2 nesses gestos: o tranco da mão (p99) e a velocidade máxima dela, com × sem', `${f2(p)} × ${f2(ps)} cm/passo²; ${f2(mx)} × ${f2(mxs)} m/s (${tr.length})`, 'p99 ≤ sem + 0,5; máx ≤ sem + 1', p <= ps + 0.5 && mx <= mxs + 1 && tr.length > 0);
}

// ================================================================================================ U: a substituição
{
  const { CAMPO, BOLA } = C, MZ = CAMPO.meioZ;
  const emJogo = m => m.partida.estado === 'jogo' && !m.parada && m.naMao == null && !m.voo;
  function edicao(m, t, n) {
    const st = m.times[t], el = EL.ELENCOS[st.elenco];
    const emCampo = new Set(Object.values(st.vagas)), gk = st.vagas.GOL;
    const linha = [...emCampo].filter(id => id !== gk && m.jogadores.some(j => j.id === id)).sort((a, b) => a - b);
    const res = el.jogadores.filter(j => !emCampo.has(j.id) && !st.saiu.includes(j.id) && j.pos !== 'GOL').map(j => j.id);
    const subs = linha.slice(0, n).map(id => ({ sai: id, entra: res.shift() }));
    const vagas = { ...st.vagas };
    for (const p of subs) { const k = Object.keys(vagas).find(q => vagas[q] === p.sai); vagas[k] = p.entra; }
    return { tipo: 'editarTime', time: t, base: st.versao, formacao: st.formacao, vagas, substituicoes: subs, tatica: { ...st.tatica } };
  }
  const casos = [];
  for (const s of [3, 5, 7]) {
    const m = P.criarPartida({ semente: s });
    for (let i = 0; i < 1500 || !emJogo(m); i++) { P.passoPartida(m, P.entradaDemoPartida(m), null); if (i > 4000) break; }
    P.passoPartida(m, P.entradaDemoPartida(m), [edicao(m, 0, 2), edicao(m, 1, 1)]);
    const b = m.bola, ult = 1, jj = m.jogadores.find(o => o.time === ult && o.posicao !== 'GOL');
    m.posse = null; m.naMao = null; m.voo = null; m.parada = null; m.partida.estado = 'jogo';
    Object.assign(b.p, { x: Math.max(-44, Math.min(44, b.p.x)), y: BOLA.raio, z: (b.p.z >= 0 ? 1 : -1) * (MZ + 0.5) }); Object.assign(b.v, { x: 0, y: 0, z: 0 });
    m.partida.ultimoTime = ult; m.partida.ultimoId = jj.id; m.partida.ultimoTick = m.tick; m.ultimoToque = { id: jj.id, time: ult, tick: m.tick };
    let antes = new Map(), subs = null;
    for (let i = 0; i < 700 && !subs; i++) {
      antes = new Map(m.jogadores.map(j => [j.id, { x: j.x, z: j.z }]));
      const q = P.passoPartida(m, P.entradaDemoPartida(m), null).filter(e => e.tipo === 'substituicao');
      if (q.length) subs = q;
    }
    if (subs) casos.push({ m, subs, antes });
  }
  function rodar(x, com) {
    MA.ligarClipes(com ? API : null);
    const mm = structuredClone(x.m);
    const c = SU.criarCenaSubst(SU.planejarSubstituicao(mm, x.subs, { timeHumano: 0, posAntes: id => x.antes.get(id) ?? null }), mm);
    const reg = new Map();
    for (let k = 0; k < 6000 && !c.acabou; k++) { SU.passoCenaSubst(c); gravar(reg, c.atores, nomesGesto); }
    return reg;
  }
  const M = novaMedida();
  for (const x of casos) medir(rodar(x, true), rodar(x, false), M);
  const usos = new Set([...M.nomes.keys()].map(n => DC.porNome.get(n).uso));
  reg(`U1 a substituição (${casos.length}): quem sai bate as palmas capturadas, quem entra espera com o parado`, [...usos].join(', '), 'palmasAlto e parado', usos.has('palmasAlto') && usos.has('parado') && casos.length >= 2);
  guardas('U2', M);
}

// ================================================================================================ F: a fila do pré-jogo
{
  const ids = Array.from({ length: 22 }, (_, i) => (i < 11 ? 1 + i : 101 + i - 11));
  const m = { tick: 0, bola: { p: { x: 0, y: 0.11, z: 30 } }, jogadores: [] };
  const base = ids.map((id, i) => { const j = JG.criarJogador(id, i < 11 ? 0 : 1, -12 + (i % 11) * 2.2, i < 11 ? 2 : 4.4); j.rumo = Math.PI / 2; m.jogadores.push(j); return j; });
  for (const j of base) j.quadril = A.alturaQuadril(j, m);
  const poses0 = base.map(j => A.pose(j, m, new Float32Array(57)));
  MA.ligarClipes(API);
  const quadro = (i, t, P) => { P.set(poses0[i]); API.paradoEm(ids[i], P, Math.PI / 2, t, 1, P.subarray(57)); return P; };
  const Pa = new Float32Array(PE.NJX * 3), Pb = new Float32Array(PE.NJX * 3);
  let igual = true, pes = 0, nan = 0;
  const tr = [];
  for (let i = 0; i < 22; i++) {
    quadro(i, 3.7, Pa); quadro(i, 3.7, Pb);
    for (let k = 0; k < Pa.length; k++) if (Pa[k] !== Pb[k] && !(Pa[k] !== Pa[k] && Pb[k] !== Pb[k])) igual = false;
    const h = [];
    for (let q = 0; q < 600; q++) {
      const P = quadro(i, q / 60, new Float32Array(PE.NJX * 3));
      for (const it of [J.tornozeloE, J.tornozeloD]) pes = Math.max(pes, Math.hypot(P[it * 3] - poses0[i][it * 3], P[it * 3 + 1] - poses0[i][it * 3 + 1], P[it * 3 + 2] - poses0[i][it * 3 + 2]));
      for (const v of P) if (v !== v) nan++;
      h.push(P);
      if (h.length >= 3) { for (const im of [J.maoE, J.maoD]) tr.push(tranco(h[h.length - 3], h[h.length - 2], h[h.length - 1], im)); }
    }
  }
  reg('F1 a fila: a mesma hora dá a mesma pose (22 jogadores)', igual ? 'igual' : 'DIFERENTE', 'igual (bit a bit)', igual);
  reg('F2 a fila: os tornozelos parados (10 s) e os NaN', `${(pes * 1000).toFixed(2)} mm; ${nan} NaN`, '≤ 1 mm; 0', pes <= 0.001 && nan === 0);
  reg('F3 a fila: o tranco da mão a 60 qps (p99; máximo)', `${f2(pct(tr, 0.99) * 100)}; ${f2(pct(tr, 1) * 100)} cm/quadro²`, 'p99 ≤ 0,5', pct(tr, 0.99) * 100 <= 0.5);

  // ---- K: o custo (o parado de 22 atores por passo) e I: o quanto se mexe quem espera (antes: a respiração de código ±1 cm)
  const atores = base.map((j, i) => ({ id: ids[i], j, atu: Float32Array.from(poses0[i]) }));
  // (o custo absoluto depende da máquina — no deploy de 30/11 o runner cheio deu 0,152 ms contra 0,087 aqui —: a meta reprova pela
  // razão com a pose do jogo dos mesmos 22, medida no mesmo laço, como o G7 do teste-mocap; o absoluto fica ao lado)
  const N = 600, Pp = new Float32Array(57);
  let nsClipe = 0n, nsPose = 0n;
  for (let k = 0; k < N; k++) for (let i = 0; i < 22; i++) {
    const a = atores[i];
    let t0 = process.hrtime.bigint();
    A.pose(base[i], m, Pp);
    nsPose += process.hrtime.bigint() - t0;
    t0 = process.hrtime.bigint();
    a.atu.set(poses0[i]); API.passo(a); API.parado(a, a.atu, a.j, k * PASSO, 1);
    nsClipe += process.hrtime.bigint() - t0;
  }
  const ms = Number(nsClipe) / 1e6 / N, msPose = Number(nsPose) / 1e6 / N, razao = ms / msPose;
  reg('K1 o custo: o parado capturado de 22 atores num passo (Node) ÷ a pose do jogo deles', `${fmt(ms, 3)} ms (a pose ${fmt(msPose, 3)} ms: ${fmt(razao, 2)}×)`, '≤ ~0,15 ms; ≤ 2× a pose', razao <= 2);
  // I: o peito (de lado) e as mãos (a distância percorrida), p5–p95 de 8 s, a respiração de código da fila × o clipe
  // (a respiração de antes: a cópia da conta de render/prejogo.js respirar — o peito ±1 cm a ~0,25 Hz, o tronco ±1,2 cm de lado
  // a 0,09 Hz; as mãos vão junto com o tronco)
  const SUP = [J.lombar, J.peito, J.pescoco, J.cabeca, J.ombroE, J.ombroD, J.cotoveloE, J.cotoveloD, J.maoE, J.maoD];
  const antigo = (i, t, P) => {
    P.set(poses0[i]); const id = ids[i];
    const f = 0.22 + ((id * 0.618) % 1) * 0.08, fase = id * 1.7, sobe = 0.01 * Math.sin(2 * Math.PI * f * t + fase), lado = 0.012 * Math.sin(2 * Math.PI * 0.09 * t + fase * 0.37);
    for (const k of SUP) { const w = k === J.lombar ? 0.4 : 1; P[k * 3] += lado * w; P[k * 3 + 1] += sobe * (k === J.lombar ? 0.3 : 1); }
    P[J.pelve * 3] += lado * 0.5; return P;
  };
  const mede = fq => {
    const peito = [], maos = [], cot = [];
    for (let i = 0; i < 22; i++) {
      const px = [], pz = [];
      let dm = 0, prev = null;
      for (let q = 0; q < 480; q++) {
        const P = fq(i, 2 + q / 60, new Float32Array(PE.NJX * 3));
        px.push(P[J.peito * 3]); pz.push(P[J.peito * 3 + 2]);
        if (prev) dm += Math.hypot(P[J.maoD * 3] - prev[0], P[J.maoD * 3 + 1] - prev[1], P[J.maoD * 3 + 2] - prev[2]);
        prev = [P[J.maoD * 3], P[J.maoD * 3 + 1], P[J.maoD * 3 + 2]];
      }
      peito.push(Math.hypot(pct(px, 0.95) - pct(px, 0.05), pct(pz, 0.95) - pct(pz, 0.05)) * 100); maos.push(dm * 100 / 8);
    }
    return { peito: pct(peito, 0.5), maos: pct(maos, 0.5) };
  };
  const an = mede(antigo), dp = mede(quadro);
  reg('I1 quem espera parado (a fila, antes → depois): o peito no chão p5–p95 e o caminho da mão (a mediana dos 22 em 8 s)', `peito ${f1(an.peito)} → ${f1(dp.peito)} cm; mão ${f1(an.maos)} → ${f1(dp.maos)} cm/s`, 'informativo', true, true);
}

console.log(tabelaTexto(linhas));
console.log(falhas ? `\nREPROVOU (${falhas})` : '\nPASSOU');
process.exit(falhas ? 1 : 0);
