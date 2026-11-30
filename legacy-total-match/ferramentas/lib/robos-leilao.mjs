/* As medidas dos robôs do Modo Leilão (PLANO-LEILAO.md §3.5 e §8, "Os robôs inteligentes (30/11)").
   Funções puras sobre o núcleo (`Lx` = o TM.leilao de um mundo carregado): o leilão inteiro no relógio dos acontecimentos com
   uma "pessoa" de teste no técnico 0 (ou nenhuma) e as medidas de cada técnico no fim. Usado pelo bloco LB do
   ferramentas/testar-leilao.mjs (as metas) e pelo `--robos` dele (a tabela do antes e depois).

   As "pessoas" de teste (a política do técnico 0; os outros são robôs) — o "jogador humano esperto" e as explorações:
     robo      o próprio robô da sala (a referência "todos iguais")
     esperto   o humano esperto ("auction calculator" do fantasy): o valor acima da reposição de cada grupo pela demanda da sala, o
               preço de mercado (dinheiro da sala × valor / valor que resta) × 1,5 nas vagas que faltam na formação que melhor
               cabe; paciente (antes de 75% da fila, só os que estão entre os melhores que ela pode esperar levar do grupo);
               nada no nível da reposição antes do fim (sai a R$ 1); do fim da fila em diante, o dinheiro parado na vaga que
               falta. Sabe quais lotes ainda vêm (o conjunto, não a ordem: a pessoa vê as vendas)
     estrelas  "estrelas e o resto a R$ 1": as 3 primeiras estrelas (os 6% de cima) com o que pode, o resto a R$ 1 no fim
     passivo   nunca dá lance (o time inteiro de graça no fim)
     bomba     sobe o preço dos robôs e larga (Benoit e Krishna 2001: "raise a rival's costs"): em todo lote que um robô lidera
               e ela não quer, +1 até um teto sorteado; o resto como o esperto
     espera    passa tudo até 65% da fila e depois compra como o esperto, com todo o dinheiro (as estrelas do fim por pouco)
     oraculo   o teto da exploração: sabe o limite de cada robô no lote (Lx.limiteRobo) — compra o que quer pelo menor preço que
               ganha, sobe o preço até 1 abaixo do limite do robô que vai levar e leva a R$ 1 o que nenhum robô quer
   A pessoa decide pela nota de verdade (com as notas escondidas, a pessoa do teste "sabe": é o teto); a força do time dela é a
   da melhor formação que cabe (ela escolhe), a dos robôs a da formação deles. */

const GR = ["GK", "DF", "MF", "FW"];

// os lotes que ainda vêm (o atual incluso), como o leilao.js restantes (a pessoa vê as vendas: o conjunto, não a ordem)
export function restantes(v, ctx) {
  const out = [], d = v.d || "", sem = v.sem || [];
  if ((v.fase || "lotes") === "lotes") {
    for (let k = Math.max(0, v.k == null ? -1 : v.k); k < ctx.fila.length; k++) if (d.charAt(ctx.fila[k]) === "-") out.push(ctx.fila[k]);
    sem.forEach(i => { if (d.charAt(i) === "-" && !out.includes(i)) out.push(i); });
  } else if (v.fase === "rep") {
    for (let b = Math.max(0, v.k); b < sem.length; b++) if (d.charAt(sem[b]) === "-") out.push(sem[b]);
  }
  return out;
}
// o progresso da fila (0 a 1 nos lotes; 1 na repescagem e no fim)
export function progresso(v, ctx) { return (v.fase || "lotes") === "lotes" ? Math.max(0, v.k) / Math.max(1, ctx.fila.length) : 1; }

/* ---------- o leilão inteiro (o relógio é o dos acontecimentos) ---------- */
// o: { pessoa: nome da política do técnico 0 (sem: todos robôs), seedPessoa }
export function rodarLeilao(Lx, ctx, o) {
  o = o || {};
  const T = ctx.T, bots = [];
  for (let t = 0; t < T; t++) bots.push(Lx.perfilRobo(ctx.semente, t));
  const pol = o.pessoa && o.pessoa !== "robo" ? politica(o.pessoa, Lx, ctx, Object.assign({}, o, { bots })) : null;
  let agora = 1000, v = Lx.inicial(ctx, agora), passos = 0;
  const vendas = [], erros = [], estados = o.estados ? [v] : null;
  const prog = () => progresso(Lx.norm(v, ctx), ctx);
  while (v.fase !== "fim" && passos < 40000) {
    passos++;
    let melhor = null;
    for (const b of bots) {
      if (pol && b.t === 0) continue;
      const a = Lx.robo(v, ctx, b);
      if (a && (!melhor || a.quando < melhor.a.quando)) melhor = { a, b };
    }
    if (pol) {
      const a = pol(Lx.norm(v, ctx), 0);
      if (a && (!melhor || a.quando < melhor.a.quando)) melhor = { a, b: { t: 0 }, humano: true };
    }
    const fim = Lx.fimDoLote(v, ctx), p0 = prog(), lote = v.i, lider = v.lider == null ? -1 : v.lider, valor = v.valor || 0;
    let r;
    if (melhor && melhor.a.quando < fim) {
      agora = Math.max(agora, melhor.a.quando);
      if (melhor.humano) r = melhor.a.acao === "lance" ? Lx.lance(v, ctx, 0, melhor.a.alvo, v.seq, agora) : Lx.passar(v, ctx, 0, v.seq, agora);
      else r = Lx.aplicarRobo(v, ctx, melhor.b, v.seq, v.n || 0, agora);
      if (!r.ok) { erros.push("ação recusada: " + r.motivo + " (" + (melhor.humano ? "pessoa" : "robô") + " " + melhor.b.t + ")"); break; }
      if (r.vivo.seq === v.seq && Lx.todosPassaram(r.vivo, ctx)) {
        const ultimo = r.vivo, r2 = Lx.fechar(ultimo, ctx, ultimo.seq, agora);
        if (!r2.ok) { erros.push("fechar depois de todos passarem: " + r2.motivo); break; }
        if ((ultimo.lider ?? -1) >= 0) vendas.push({ i: ultimo.i, t: ultimo.lider, preco: ultimo.valor, prog: p0, rep: (v.fase || "lotes") === "rep" });
        r = r2;
      } else if (r.vivo.seq !== v.seq && lider >= 0) vendas.push({ i: lote, t: lider, preco: valor, prog: p0, rep: (v.fase || "lotes") === "rep" });
    } else {
      agora = Math.max(agora, fim);
      r = Lx.fechar(v, ctx, v.seq, agora);
      if (!r.ok) { erros.push("fechar na hora: " + r.motivo); break; }
      if (lider >= 0) vendas.push({ i: lote, t: lider, preco: valor, prog: p0, rep: (v.fase || "lotes") === "rep" });
    }
    v = r.vivo;
    if (estados) estados.push(v);
  }
  if (v.fase !== "fim") erros.push("não terminou em " + passos + " passos");
  return { v, vendas, erros, estados, minutos: (agora - 1000) / 60000, bots };
}

/* ---------- as pessoas de teste ---------- */
function rngDe(s) {
  let h = 2166136261; s = String(s);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const VAGAS_FORM = { "4-4-2": [1, 4, 4, 2], "4-3-3": [1, 4, 3, 3], "3-5-2": [1, 3, 5, 2], "3-4-3": [1, 3, 4, 3], "5-4-1": [1, 5, 4, 1], "4-2-4": [1, 4, 2, 4] };
// as vagas que o time t ainda tem de cada grupo na formação que melhor cabe nele (pela contagem por grupo principal)
function faltaPorGrupo(v, t) {
  const c = v.cx[t];
  let melhor = null, dist = 1e9;
  for (const f of Object.keys(VAGAS_FORM)) {
    const q = VAGAS_FORM[f]; let d = 0, ok = true;
    for (let g = 0; g < 4; g++) { if (c[2 + g] > q[g]) ok = false; d += Math.abs(q[g] - c[2 + g]); }
    if (ok && d < dist) { dist = d; melhor = q; }
  }
  if (!melhor) return [0, 0, 0, 0];
  return melhor.map((q, g) => q - c[2 + g]);
}
// o estado do mercado que a pessoa esperta calcula (as contas de um "auction calculator" de fantasy, pela nota de verdade):
// a demanda de cada grupo (o que cada técnico ainda precisa na formação que melhor cabe), a reposição (a nota do (D+1)-ésimo
// melhor que resta), o valor acima da reposição e o dinheiro da sala (Σ saldo − vagas)
function mercadoPessoa(v, ctx) {
  const ov = i => ctx.lotes[i].overall, rest = restantes(v, ctx), porG = [[], [], [], []];
  rest.forEach(x => porG[ctx.gL[x]].push(x));
  porG.forEach(l => l.sort((a, b) => ov(b) - ov(a)));
  const D = [0, 0, 0, 0]; let G = 0;
  for (let u = 0; u < ctx.T; u++) { if (v.cx[u][1] <= 0) continue; const f = faltaPorGrupo(v, u); for (let k = 0; k < 4; k++) D[k] += f[k]; G += v.cx[u][0] - v.cx[u][1]; }
  const rep = porG.map((l, k) => l.length > D[k] ? ov(l[D[k]]) : (l.length ? ov(l[l.length - 1]) - 2 : 0));
  let V = 0; for (let k = 0; k < 4; k++) for (let x = 0; x < Math.min(D[k], porG[k].length); x++) V += Math.pow(Math.max(0, ov(porG[k][x]) - rep[k]), 1.5);
  return { porG, D, G, V, rep, ov };
}
// o esperto: orçamento por vaga sobre o valor acima da reposição (o preço de mercado da sala × 1,2 nas vagas que faltam),
// nada abaixo da reposição antes do fim e, do fim da fila em diante, o dinheiro que sobra nos melhores que restam;
// `deQuando`: só age a partir desse progresso da fila (a "espera"); `bomba`: sobe o preço dos robôs e larga
function esperto(Lx, ctx, o, deQuando, bomba) {
  const r = rngDe("pessoa:" + ctx.semente + ":" + (o.pessoa || ""));
  const tetoBomba = {};
  return (v, t) => {
    if (v.fase === "fim" || v.i < 0 || v.lider === t || v.p.charAt(t) === "1") return null;
    const pd = Lx.pode(v, ctx, t);
    const quando = Math.max(v.abre + ctx.espera, v.n > 0 ? v.t : 0) + 900 + Math.floor(r() * 900);
    if (!pd.pode && pd.motivo !== "pausa" && pd.motivo !== "tarde") return { acao: "passar", quando };
    if (!pd.pode) return null;
    const p = progresso(v, ctx), max = pd.max, i = v.i, g = ctx.gL[i];
    const mk = mercadoPessoa(v, ctx), falta = faltaPorGrupo(v, t), vagas = v.cx[t][1], gastavel = v.cx[t][0] - vagas;
    const P = Object.assign({ mult: 1.5, tarde: 0.75, foco: 1.6, alfa: 0.35 }, o.par || {});
    const val = Math.pow(Math.max(0, mk.ov(i) - mk.rep[g]), 1.5), M = 1 + (mk.V > 0 ? mk.G * val / mk.V : 0);
    // os lotes que ainda vêm do grupo e que cabem: quantos melhores do que este
    const melhores = mk.porG[g].filter(x => x !== i && mk.ov(x) > mk.ov(i)).length;
    let lim;
    if (deQuando != null && p < deQuando) lim = 0;
    else if (falta[g] <= 0) lim = v.fase === "rep" || p >= 0.9 ? 1 : 0;      // fora da formação: só a R$ 1 no fim
    else if (val <= 0) lim = v.fase === "rep" || p >= 0.8 ? 1 : 0;           // abaixo da reposição: R$ 1 no fim
    // paciente: antes da reta final, só quem está entre os melhores do grupo que ela pode esperar levar (a parte dela da
    // demanda da sala); os outros acima da reposição, só a R$ 1 (o resto da vaga sai barato no fim: ~45% dos lotes sobram)
    else if (p < P.tarde && v.fase !== "rep" && melhores >= falta[g] + Math.floor(Math.max(0, mk.D[g] - falta[g]) * P.alfa)) lim = 0;
    else {
      lim = Math.round(M * P.mult);
      // o fim: o dinheiro parado vai para o melhor que resta da vaga (o que pode, menos R$ 1 por vaga)
      if (p >= P.tarde || v.fase === "rep" || melhores < falta[g]) lim = Math.max(lim, Math.round(gastavel * Math.min(1, P.foco * falta[g] / Math.max(1, vagas)) + 1));
    }
    lim = Math.min(lim, max);
    if (bomba && v.lider >= 0 && v.lider !== t && v.valor + 1 > lim) {
      const k = v.seq;
      if (tetoBomba[k] == null) tetoBomba[k] = Math.floor(v.valor + 3 + r() * 10);
      if (v.valor + 1 <= Math.min(tetoBomba[k], max, Math.floor(gastavel * 0.25) + 1)) return { acao: "lance", alvo: v.valor + 1, quando };
    }
    if (v.valor + 1 > lim) return { acao: "passar", quando };
    return { acao: "lance", alvo: Math.min(lim, v.valor + 1), quando };
  };
}
// estrelas e o resto a R$ 1: as 3 primeiras estrelas (os 6% de cima pela nota) com o que pode (a 1ª até 70% do gastável,
// as outras até o que sobra dividido pelas que faltam), o resto só a R$ 1 do fim da fila em diante
function estrelas(Lx, ctx, o) {
  const r = rngDe("pessoa:" + ctx.semente + ":estrelas"), ov = i => ctx.lotes[i].overall;
  const ordem = ctx.lotes.map((_, i) => i).sort((a, b) => ov(b) - ov(a)), top = new Set(ordem.slice(0, Math.max(3, Math.ceil(ctx.L * 0.06))));
  return (v, t) => {
    if (v.fase === "fim" || v.i < 0 || v.lider === t || v.p.charAt(t) === "1") return null;
    const pd = Lx.pode(v, ctx, t);
    const quando = Math.max(v.abre + ctx.espera, v.n > 0 ? v.t : 0) + 900 + Math.floor(r() * 900);
    if (!pd.pode && pd.motivo !== "pausa" && pd.motivo !== "tarde") return { acao: "passar", quando };
    if (!pd.pode) return null;
    const compradas = (v.d || "").split("").filter((c, i) => c === "a" && top.has(i)).length;
    const gastavel = v.cx[t][0] - v.cx[t][1], p = progresso(v, ctx);
    let lim = 0;
    const P = Object.assign({ n: 3, prim: 0.7 }, o.par || {});
    if (top.has(v.i) && compradas < P.n) lim = 1 + Math.floor(gastavel * (compradas === 0 ? P.prim : 1 / (P.n - compradas)));
    if (v.fase === "rep" || p >= 0.8) lim = Math.max(lim, Math.min(pd.max, 1 + Math.floor(gastavel / Math.max(1, v.cx[t][1]))));
    lim = Math.min(lim, pd.max);
    if (v.valor + 1 > lim) return { acao: "passar", quando };
    return { acao: "lance", alvo: Math.min(lim, v.valor + 1), quando };
  };
}
// o oráculo: a pessoa que aprendeu os robôs de cor (o teto da exploração; Benoit e Krishna 2001, "raise a rival's costs"): sabe
// o limite de cada robô no lote (Lx.limiteRobo) e (1) compra o que quer pelo menor preço que ganha (o maior limite dos robôs + 1,
// se cabe no valor dela, o do esperto), (2) no resto, sobe o preço até 1 abaixo do limite do robô que vai levar (ele paga o
// máximo dele sem risco nenhum para ela) e (3) leva a R$ 1 o que nenhum robô quer
function oraculo(Lx, ctx, o) {
  const valor = esperto(Lx, ctx, o, null, false), r = rngDe("pessoa:" + ctx.semente + ":oraculo");
  return (v, t) => {
    if (v.fase === "fim" || v.i < 0 || v.lider === t || v.p.charAt(t) === "1") return null;
    const pd = Lx.pode(v, ctx, t);
    const quando = Math.max(v.abre + ctx.espera, v.n > 0 ? v.t : 0) + 300 + Math.floor(r() * 300);
    if (!pd.pode && pd.motivo !== "pausa" && pd.motivo !== "tarde") return { acao: "passar", quando };
    if (!pd.pode) return null;
    // o que a pessoa pagaria (a conta do esperto, sem o +1 a +1: o limite dela)
    let lim = 0;
    const sonda = Object.assign({}, v, { valor: 0, lider: -1 }), a0 = valor(sonda, t);
    if (a0 && a0.acao === "lance") { let lo = a0.alvo, hi = pd.max; while (lo < hi) { const mid = Math.ceil((lo + hi) / 2), a = valor(Object.assign({}, v, { valor: mid - 1, lider: -1 }), t); if (a && a.acao === "lance") lo = mid; else hi = mid - 1; } lim = lo; }
    // o maior limite dos robôs que podem cobrir
    let Lb = 0;
    for (const b of o.bots) if (b.t !== t && Lx.pode(v, ctx, b.t).motivo !== "completo" && Lx.cabeLote(v, ctx, b.t)) Lb = Math.max(Lb, Lx.limiteRobo(v, ctx, b));
    if (Lb + 1 <= lim && Lb + 1 <= pd.max) return { acao: "lance", alvo: Math.max(v.valor + 1, Lb + 1), quando };
    if (v.lider >= 0 && v.lider !== t && v.valor + 1 < Lb && v.valor + 1 <= pd.max) return { acao: "lance", alvo: v.valor + 1, quando };
    return { acao: "passar", quando };
  };
}
export function politica(nome, Lx, ctx, o) {
  if (nome === "oraculo") return oraculo(Lx, ctx, o);
  if (nome === "esperto") return esperto(Lx, ctx, o, null, false);
  if (nome === "bomba") return esperto(Lx, ctx, o, null, true);
  if (nome === "espera") return esperto(Lx, ctx, o, 0.65, false);
  if (nome === "estrelas") return estrelas(Lx, ctx, o);
  if (nome === "passivo") return (v, t) => (v.fase === "fim" || v.i < 0 || v.p.charAt(t) === "1" || v.lider === t) ? null : { acao: "passar", quando: Math.max(v.abre + ctx.espera, v.n > 0 ? v.t : 0) + 300 };
  throw new Error("política desconhecida: " + nome);
}

/* ---------- as medidas ---------- */
// a força do time de t: a média (nota − o −1/−2 de fora da função) dos 11 na escalação automática (a formação do robô, a
// 4-4-2 da pessoa: a que mais se parece se não couber); as notas de verdade
export function forcaMaxima(Lx, v, ctx, t) {
  let m = 0;
  for (const f of Lx.FORMACOES) { const e = Lx.escalacaoDe(v, ctx, t, { formacao: f }, f); if (e.formacao !== f) continue; let s = 0, n = 0; e.tit.forEach((k, q) => { if (k >= 0) { s += Lx.retratoDe(ctx, k).overall - (e.pen[q] || 0); n++; } }); if (n && s / n > m) m = s / n; }
  return m;
}
export function forcaDoTime(Lx, v, ctx, t, pref) {
  const e = Lx.escalacaoDe(v, ctx, t, null, pref || "4-4-2");
  let soma = 0, n = 0;
  e.tit.forEach((k, s) => { if (k >= 0) { soma += Lx.retratoDe(ctx, k).overall - (e.pen[s] || 0); n++; } });
  return { media: n ? soma / n : 0, n, aviso: e.aviso, pen: e.pen.reduce((a, x) => a + x, 0) };
}
// as medidas de um leilão: por técnico e da sala
export function medidas(Lx, ctx, res, o) {
  o = o || {};
  const v = Lx.norm(res.v, ctx), T = ctx.T, out = { tec: [], sala: {} };
  const comp = []; for (let t = 0; t < T; t++) comp.push({ compras: 0, gratis: 0, gasto: 0, gastoQ: [0, 0, 0, 0], comprasQ: [0, 0, 0, 0, 0], completoAos: null, compradas: [] });
  // o gasto por quarto da fila e quando completou (pela ordem das vendas)
  const vagas = new Array(T).fill(11);
  res.vendas.forEach(x => {
    const c = comp[x.t]; c.compras++; c.gasto += x.preco; c.compradas.push(x);
    c.gastoQ[x.rep ? 3 : Math.min(3, Math.floor(x.prog * 4))] += x.preco;
    c.comprasQ[x.rep ? 4 : Math.min(3, Math.floor(x.prog * 4))]++;
    vagas[x.t]--; if (vagas[x.t] === 0) c.completoAos = x.rep ? 1 : x.prog;
  });
  const tm = []; for (let t = 0; t < T; t++) tm.push(Lx.timeDe(v, ctx, t));
  const ovs = ctx.lotes.map(l => l.overall).sort((a, b) => b - a), p90 = ovs[Math.floor(0.1 * ovs.length)] || 0;
  for (let t = 0; t < T; t++) {
    const c = comp[t], f = forcaDoTime(Lx, v, ctx, t, o.prefs ? o.prefs[t] : (res.bots[t] && res.bots[t].formacao));
    c.gratis = tm[t].length - c.compras;
    const porG = [0, 0, 0, 0]; tm[t].forEach(l => { porG[GR.indexOf(l.pos)]++; });
    out.tec.push({
      t, compras: c.compras, gratis: c.gratis, saldo: v.cx[t][0], gasto: c.gasto, gastoQ: c.gastoQ, comprasQ: c.comprasQ, completoAos: c.completoAos,
      forca: f.media, forcaMax: forcaMaxima(Lx, v, ctx, t), aviso: f.aviso ? 1 : 0, pen: f.pen, porG, n: tm[t].length,
      precoMedio: c.compras ? c.gasto / c.compras : 0,
      estrelas: c.compradas.filter(x => ctx.lotes[x.i].overall > p90).length
    });
  }
  // a sala: o preço × a nota (Spearman), as estrelas (os 10% de cima pela nota) que saíram baratas (≤ R$ 2) ou ficaram sem
  // dono, quem pagou ≥ R$ 5 por um jogador pior que um do mesmo grupo que saiu a ≤ R$ 1 (ou ficou sem dono) DEPOIS
  const vend = res.vendas.map(x => ({ ov: ctx.lotes[x.i].overall, p: x.preco, g: ctx.gL[x.i], prog: x.rep ? 1.01 : x.prog, i: x.i }));
  out.sala.spearman = spearman(vend.map(x => x.ov), vend.map(x => x.p));
  // (estrela = nota ACIMA da do 10º percentil: os empates no corte, comuns nas ligas de notas apertadas, ficam fora)
  const topo = new Set(ctx.lotes.map((_, i) => i).filter(i => ctx.lotes[i].overall > p90));
  let estrelaBarata = 0, nTop = 0;
  topo.forEach(i => { nTop++; const x = vend.find(y => y.i === i); if (!x || x.p <= 2) estrelaBarata++; });
  out.sala.estrelaBarata = nTop ? estrelaBarata / nTop : 0;
  let caroRuim = 0, caros = 0;
  const semDono = []; for (let i = 0; i < ctx.L; i++) if (v.d.charAt(i) === "-") semDono.push(i);
  vend.forEach(x => {
    if (x.p < 5) return;
    caros++;
    const melhorBarato = vend.some(y => y.g === x.g && y.prog > x.prog && y.p <= 1 && y.ov > x.ov + 1) || semDono.some(i => ctx.gL[i] === x.g && ctx.lotes[i].overall > x.ov + 1);
    if (melhorBarato) caroRuim++;
  });
  out.sala.caroRuim = caros ? caroRuim / caros : 0;
  out.sala.semDono = semDono.length / ctx.L;
  out.sala.minutos = res.minutos;
  out.sala.vendas = vend.length;
  out.sala.a1 = vend.filter(x => x.p <= 1).length;
  return out;
}
function postos(a) {
  const idx = a.map((x, i) => i).sort((i, j) => a[i] - a[j]), r = new Array(a.length);
  for (let k = 0; k < idx.length;) { let j = k; while (j + 1 < idx.length && a[idx[j + 1]] === a[idx[k]]) j++; for (let q = k; q <= j; q++) r[idx[q]] = (k + j) / 2; k = j + 1; }
  return r;
}
export function spearman(x, y) {
  if (x.length < 3) return 0;
  const rx = postos(x), ry = postos(y), n = x.length, mx = rx.reduce((a, b) => a + b, 0) / n, my = ry.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sx = 0, sy = 0;
  for (let i = 0; i < n; i++) { sxy += (rx[i] - mx) * (ry[i] - my); sx += (rx[i] - mx) ** 2; sy += (ry[i] - my) ** 2; }
  return sx && sy ? sxy / Math.sqrt(sx * sy) : 0;
}

/* ---------- o resumo de muitos leilões ---------- */
export function acumulador() {
  const A = { n: 0, bots: [], pessoa: [], sala: [], pares: [] };
  return {
    junta(m, temPessoa) {
      A.n++;
      m.tec.forEach(x => (temPessoa && x.t === 0 ? A.pessoa : A.bots).push(x));
      A.sala.push(m.sala);
      if (temPessoa) {
        const bs = m.tec.filter(x => x.t !== 0), p = m.tec[0];
        // a pessoa escala na melhor formação (ela escolhe); o robô joga com a dele
        A.pares.push({ dif: p.forcaMax - bs.reduce((a, x) => a + x.forca, 0) / Math.max(1, bs.length), melhor: bs.every(x => p.forcaMax > x.forca + 1e-9) ? 1 : 0, T: m.tec.length });
      }
    },
    resumo() {
      const med = (l, f) => l.length ? l.reduce((a, x) => a + f(x), 0) / l.length : 0;
      const pct = (l, f) => l.length ? 100 * l.filter(f).length / l.length : 0;
      const qtl = (l, f, q) => { if (!l.length) return 0; const s = l.map(f).sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
      const B = A.bots, P = A.pessoa, S = A.sala;
      const gastoTot = B.reduce((a, x) => a + x.gasto, 0) || 1;
      const r = {
        leiloes: A.n, bots: B.length,
        compras: med(B, x => x.compras), gratis: med(B, x => x.gratis), comGratis: pct(B, x => x.gratis > 0), gratis3: pct(B, x => x.gratis >= 3),
        saldo: med(B, x => x.saldo), saldoP90: qtl(B, x => x.saldo, 0.9), saldo10: pct(B, x => x.saldo >= 10),
        gastoQ: [0, 1, 2, 3].map(q => 100 * B.reduce((a, x) => a + x.gastoQ[q], 0) / gastoTot),
        comprasQ: [0, 1, 2, 3, 4].map(q => med(B, x => x.comprasQ[q])), meioCaminho: med(B, x => x.comprasQ[0] + x.comprasQ[1]),
        completoAos: med(B.filter(x => x.completoAos != null), x => x.completoAos), semCompletar: pct(B, x => x.completoAos == null),
        precoMedio: med(B.filter(x => x.compras), x => x.precoMedio),
        forcaBots: med(B, x => x.forca), forcaMaxBots: med(B, x => x.forcaMax), avisoBots: pct(B, x => x.aviso), penBots: med(B, x => x.pen),
        spearman: med(S, x => x.spearman), estrelaBarata: 100 * med(S, x => x.estrelaBarata), caroRuim: 100 * med(S, x => x.caroRuim),
        semDono: 100 * med(S, x => x.semDono), minutos: med(S, x => x.minutos), a1: 100 * S.reduce((a, x) => a + x.a1, 0) / Math.max(1, S.reduce((a, x) => a + x.vendas, 0))
      };
      if (P.length) {
        r.forcaPessoa = med(P, x => x.forcaMax); r.saldoPessoa = med(P, x => x.saldo); r.comprasPessoa = med(P, x => x.compras);
        r.gratisPessoa = med(P, x => x.gratis); r.estrelasPessoa = med(P, x => x.estrelas); r.estrelasBot = med(B, x => x.estrelas);
        // a vantagem da pessoa: a força dela menos a média dos robôs da MESMA sala; e quantas vezes ela tem o melhor time
        r.vantagem = med(A.pares, x => x.dif); r.pessoaMelhor = pct(A.pares, x => x.melhor);
        r.chanceJusta = 100 * med(A.pares, x => 1 / x.T);
      }
      return r;
    }
  };
}
