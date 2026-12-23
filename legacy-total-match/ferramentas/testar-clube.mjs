/* TOTAL MATCH — o clube por dentro em várias temporadas, pelas telas, em Node (lib/tecnico.mjs): a SAF, o banco, os patrocínios, os
   olheiros e a base, com a página recarregada no meio.
     S1 cada cláusula e cada meta da SAF: a virada cobra o que a tela mostrava no último dia — os negócios, as idades e o caixa da temporada
        que acabou (e não da que começa) —, por uma conta feita aqui; o título, a copa, os clássicos e a moral de verdade
     S2 o investidor fala a temporada inteira também da 2ª em diante, o pedido sem resposta vence, o prazo é o assinado e a proposta aberta
        não atravessa a virada; também no jogo salvo com os dias da temporada velha
     S3 6 temporadas em 3 ligas aceitando toda SAF e respondendo a todos os pedidos: nada trava, nenhum número estraga
     S4 o empréstimo do banco em 3 parcelas e o patrocínio até a temporada escrita na tela, uma vez cada
     S5 a base e os olheiros: 5 temporadas de garotos que sobem, passam da idade e chegam, cada um num lugar só; dois relatórios no mesmo
        jogo abrem os dois; o relatório com jogador que se aposentou abre
     S6 o olheiro em viagem, a proposta e o pedido de empréstimo abertos e a renovação travada no último dia: tudo vence no prazo, também
        no jogo salvo que ficou com os dias da temporada velha
   Uso: node ferramentas/testar-clube.mjs [--partes N] [--so S1,S2] [--ligas ch,br,us (S3)] [--raiz <pasta do TM>] [-v]. */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { recarregada } from "./lib/tm-node.mjs";
import { emPartes } from "./lib/partes.mjs";
import { Tecnico } from "./lib/tecnico.mjs";

const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), args = process.argv.slice(2);
const opt = (n, p) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] ? args[i + 1] : p; };
const RAIZ = path.resolve(opt("--raiz", AQUI)), SO = opt("--so", null)?.split(","), VERBOSO = args.includes("-v"), LIGAS = opt("--ligas", "ch,br,us").split(",");
if (args.includes("--partes")) {
  const fora = ["--partes", "--so", "--ligas"], resto = args.filter((a, i) => !fora.includes(a) && !fora.includes(args[i - 1])), tem = b => !SO || SO.includes(b);
  const partes = [...(tem("S3") ? LIGAS.map(l => ["--so", "S3", "--ligas", l]) : []), ...["S1,S6", "S2,S4", "S5"].map(b => ["--so", b.split(",").filter(tem).join(",")]).filter(p => p[1])];
  process.exit(await emPartes(import.meta.url, partes.map(p => [...p, ...resto]), +opt("--partes", 4)));
}
Tecnico.raiz = RAIZ;

let falhas = 0, total = 0;
function bloco(nome, titulo, fn) {
  if (SO && !SO.includes(nome)) return;
  total++;
  const t0 = performance.now(), erros = [], notas = [], ok = (c, msg) => { if (!c) erros.push(msg); return !!c; };
  try { fn(ok, s => notas.push(s)); } catch (e) { erros.push("exceção: " + (e && e.stack || String(e)).split("\n").slice(0, 5).join(" | ")); }
  const vezes = new Map(); erros.forEach(e => vezes.set(e, (vezes.get(e) || 0) + 1));
  console.log(`${vezes.size ? "REPROVOU" : "ok      "} ${nome} ${titulo}${notas.length ? " — " + notas.join("; ") : ""} (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
  if (vezes.size) { falhas++; [...vezes].slice(0, VERBOSO ? 300 : 16).forEach(([e, v]) => console.log("         · " + e + (v > 1 ? ` (${v} vezes)` : ""))); if (vezes.size > 16 && !VERBOSO) console.log(`         · … mais ${vezes.size - 16}`); }
}

const soma = (l, f) => l.reduce((a, x) => a + (f(x) || 0), 0);
/** uma cláusula do catálogo (null = não se aplica a este clube) */
const clausula = (T, c, id, mais = {}) => { const t = T.TM.saf.CAT[id], p = t.make(c); if (!p) return null; const cl = { id, cat: t.cat, when: t.when, finePct: t.fine, ...p, ...mais }; cl.text = t.text(c, cl); return cl; };
/** a SAF aceita pelas telas: a proposta do jogo, com as cláusulas e as metas do teste */
function comSaf(T, { clausulas, metas = [], mais = {} }) {
  T.muda(c => { c.safOffer = T.TM.saf.makeOffer(c, c.windows[0]); Object.assign(c.safOffer, { windowCash: false, term: 9 }, mais); c.safOffer.clauses = (clausulas ? clausulas(c) : c.safOffer.clauses).filter(Boolean); c.safOffer.goals = metas.map(id => clausula(T, c, id, { bonusM: 1 })).filter(Boolean); });
  T.vai("club-saf-offer"); T.clica(/^✅ Aceitar|^\s*Aceitar /); T.X.tela.botao(/^Aceitar$|^Aceitar SAF|^Fechar/)?.click(); T.X.tela.limpaFolhas(); T.erros();
  return !!T.c.saf;
}
const avisos = (c, re, s) => (c.notifications || []).filter(n => re.test(n.title) && (s == null || n.season === s));
const passa = T => { T.vai("coach-hub"); T.verTitulos(); T.clica(/Iniciar próxima temporada/); T.X.tela.limpaFolhas(); };

bloco("S1", "a virada cobra a temporada que acabou", (ok, nota) => {
  // o que a conta do teste diz de cada cláusula, no último dia, lido da carreira (nada do saf.js)
  const conta = (T, c, cl) => {
    const g = c.roster.map(i => T.TM.data.player(i) || (c.customPlayers || {})[i]).filter(Boolean), neg = t => (c.deals || []).filter(d => d.season === c.season && d.type === t), pago = l => soma(l, d => d.fee), jog = d => T.TM.data.player(d.pid), st = T.C.standings(c.comps.league.table).map(r => r.id).indexOf(c.teamId) + 1, eu = c.teamId, dono = q => { const x = c.comps[q]; return !!x && (x.championId || x.tour?.championId) === eu; };
    switch (cl.id) {
      case "vendas_minimas": return pago(neg("out")) >= cl.m; case "balanco_positivo": return pago(neg("out")) >= pago(neg("in")); case "duas_vendas": return neg("out").length >= 2; case "venda_grande": return Math.max(0, ...neg("out").map(d => d.fee || 0)) >= cl.m;
      case "investir_aporte": return pago(neg("in")) >= c.saf.amountM * cl.pct; case "gasto_max": return pago(neg("in")) <= cl.m; case "max_contratacoes": return neg("in").length <= cl.n; case "min_contratacoes": return neg("in").length >= cl.n; case "contratar_sub23": return neg("in").filter(d => jog(d)?.age <= 23).length >= cl.n; case "reforco_impacto": return neg("in").some(d => d.ov >= cl.ov);
      case "sub21": return g.filter(p => p.age <= 21).length >= cl.n; case "sub23": return g.filter(p => p.age <= 23).length >= cl.n; case "sem_veteranos": return !g.some(p => p.age >= cl.a); case "media_idade": return soma(g, p => p.age) / g.length <= cl.a; case "elenco_max": return g.length <= cl.n; case "elenco_min": return g.length >= cl.n;
      case "titulo": return st === 1 || ["cup", "cont", "cont2", "mundial"].some(dono) || c.interChampion === eu; case "copa": return dono("cup") || st <= 4; case "moral": return true; case "caixa_positivo": return c.budget >= 0; case "patrocinio_master": return !!c.sponsors?.master; case "sem_divida": return !(c.loans || []).some(l => l.left > 0); case "meta": return st <= cl.pos;
      case "vitorias": return c.stats.w - c.saf.statsAt.w >= cl.n; case "derrotas_max": return c.stats.l - c.saf.statsAt.l <= cl.n; case "classicos": return T.classicos === 0;
    }
  };
  const IDS = ["meta", "vendas_minimas", "balanco_positivo", "duas_vendas", "venda_grande", "investir_aporte", "gasto_max", "max_contratacoes", "min_contratacoes", "contratar_sub23", "reforco_impacto", "sub21", "sub23", "sem_veteranos", "media_idade", "elenco_max", "elenco_min", "copa", "moral", "caixa_positivo", "patrocinio_master", "sem_divida", "vitorias", "derrotas_max", "classicos"];
  let vistas = 0, sim = 0;
  for (const [liga, perfil, negocia, posicao] of [["ch", "ganha", true, 2], ["ch", "perde", false, 8], ["br", "sorteia", true, 4]]) {
    const T = Tecnico.novo({ liga, posicao, edicao: "public", semente: 4, selecao: false, mais: { noSack: true }, ok, onde: `${liga}, ${perfil}` }); T.perfil(perfil);
    // o clássico contado aqui: rival é rival, derrota é derrota
    T.classicos = 0; const areRivals = (a, b) => { try { return T.TM.data.areRivals(a, b); } catch { return false; } }, placar = T.X.jogo.placar; T.X.jogo.placar = cfg => { const p = placar(cfg), eu = cfg.pauseSide, dele = eu === 0 ? cfg.teamB : cfg.teamA; if (p[eu] < p[1 - eu] && areRivals(T.c.teamId, dele.id)) T.classicos++; return p; };
    if (!ok(comSaf(T, { clausulas: c => IDS.map(id => clausula(T, c, id)), metas: ["duas_vendas", "titulo", "sub21"] }), `${T.onde}: a SAF não foi aceita`)) continue;
    T.muda(c => { c.saf.patience = 99; c.saf.nextEventDay = 9999; c.budget = 400; c.saf.amountM = 20; c.boardTrust = 50; });
    for (let ano = 1; ano <= 2; ano++) {
      const c0 = T.c; T.classicos = 0; if (negocia) T.muda(c => {                       // dois vendidos e três contratados, pelo registro de negócios do jogo
        const g = T.C.rosterPlayers(c).filter(p => p.pos !== "GK").sort((a, b) => b.overall - a.overall), fora = [g.at(-1), g.at(-2)]; c.roster = c.roster.filter(i => !fora.some(p => p.id === i));
        fora.forEach((p, i) => T.C.logDeal(c, { type: "out", kind: "sale", pid: p.id, name: p.name, pos: p.pos, ov: p.overall, fee: 30 + i }));
        Object.values(T.TM.data.world().playersById).filter(p => p.clubId && p.clubId !== c.teamId && p.pos === "MF" && p.age <= 21 && p.age >= 18 && !c.roster.includes(p.id)).sort((a, b) => b.overall - a.overall).slice(0, 3).forEach((p, i) => { T.TM.data.club(p.clubId).playerIds = T.TM.data.club(p.clubId).playerIds.filter(x => x !== p.id); p.clubId = c.teamId; c.roster.push(p.id); T.C.logDeal(c, { type: "in", kind: "buy", pid: p.id, name: p.name, pos: p.pos, ov: p.overall, fee: 4 + i }); });
        T.C.syncLineup(c);
      });
      for (let q = 0; q < 40 && !T.joga({ jogos: 6 }); q++) T.muda(k => { if (k.saf) { k.saf.sat = 90; k.boardTrust = 50; } });   // (o que se mede é a virada: a satisfação não rompe antes)
      T.vai("club-saf"); const c = T.c, on = `${T.onde}, T${c.season}`; if (!ok(!!c.saf, `${on}: a SAF sumiu no meio da temporada`)) break;
      const quer = c.saf.clauses.filter(x => T.TM.saf.CAT[x.id].when === "season").map(cl => [cl, conta(T, c, cl)]).filter(x => x[1] != null), metas = c.saf.goals.map(g => [g, conta(T, c, g)]).filter(x => x[1] != null), s = c.season;
      // cada multa tira 15 da satisfação e a SAF rompe no zero: a mesma virada, em páginas à parte, com até 5 descumpridas de cada vez
      const lotes = [[]]; for (const q of quer.slice().sort((a, b) => a[1] - b[1])) { if (!q[1] && lotes.at(-1).length >= 5) lotes.push([]); lotes.at(-1).push(q); }
      for (const [k0, lote] of lotes.entries()) {
      const V = k0 < lotes.length - 1 ? new Tecnico(recarregada(T.X, 5 + k0), ok, T.onde, 5) : T;
      V.muda(k => { k.notifications = []; k.saf.sat = 100; k.saf.clauses = k.saf.clauses.filter(x => lote.some(q => q[0].id === x.id)); }); passa(V);
      const d = V.c, multas = avisos(d, /Cláusula da SAF descumprida/).map(n => n.text), pagas = avisos(d, /Metas premiadas cumpridas/).map(n => n.text).join(" ");
      ok(d.season === s + 1, `${on}: a temporada não virou`);
      for (const [cl, v] of lote) { const m = multas.filter(t => motivo(cl.id).test(t)).length; vistas++; sim += v; ok(m === +!v, `${on}, "${cl.text}": cumprida ${v ? "sim" : "não"} na temporada, multada ${m} vez(es)${m ? ": " + multas.find(t => motivo(cl.id).test(t)).slice(0, 110) : ""}`); }
      for (const [g, v] of metas) { vistas++; ok(pagas.includes(g.text) === v, `${on}, meta "${g.text}": cumprida ${v ? "sim" : "não"}, paga ${pagas.includes(g.text) ? "sim" : "não"}`); }
      ok(!!d.saf, `${on}: a SAF rompeu na virada com ${lote.filter(q => !q[1]).length} descumpridas`); if (V !== T) continue;
      if (!d.saf) { ano = 9; break; } const nm = d.saf.clauses.find(x => x.id === "meta"); ok(!nm || nm.pos === Math.max(1, d.objective.maxPos - 1), `${on}: a meta da SAF para a temporada nova é o ${nm?.pos}º e a da diretoria o ${d.objective.maxPos}º`);
      // as cláusulas do teste de novo para a 2ª temporada (a virada troca uma e sorteia as metas)
      T.muda(k => { k.saf.clauses = IDS.map(id => clausula(T, k, id)).filter(Boolean); k.saf.goals = ["duas_vendas", "titulo", "sub21"].map(id => clausula(T, k, id, { bonusM: 1 })).filter(Boolean); k.saf.nextEventDay = 9999; k.budget = 400; k.saf.sat = 60; }); if (ano === 1) T.recarrega();
      }
    }
  }
  // a turnê aceita baixa a moral de cada um (antes trocava a tabela de moral por NaN e apagava as conversas)
  const T = Tecnico.novo({ liga: "ch", edicao: "public", semente: 5, selecao: false, ok, onde: "a turnê" }); comSaf(T, {}); let id; T.muda(c => { id = c.roster[3]; c.moraleAdj = { [id]: { v: 12, at: c.matchNo || 0 } }; T.TM.notify.push(c, { icon: "", title: "SAF: Turnê comercial", safEvent: { id: "amistoso", title: "Turnê comercial", params: { v: 3 }, day: 0 }, text: "" }); });
  T.TM.ui.go("club-saf-event", { noteId: T.c.notifications[0].id }); T.clica(/Aceitar a turnê/); const m = T.c.moraleAdj; ok(m && m[id]?.v === 8 && Object.values(m).length === T.c.roster.length, `a moral depois da turnê: ${JSON.stringify(m).slice(0, 80)}`);
  nota(`${vistas} cláusulas e metas conferidas na virada, ${sim} cumpridas`);
});
// o texto da multa de cada cláusula (saf.js, o `why`)
function motivo(id) { return { vendas_minimas: /^As vendas somaram/, balanco_positivo: /^Comprou /, duas_vendas: /^Só \d+ venda/, venda_grande: /^A maior venda/, investir_aporte: /^Foram investidos/, gasto_max: /^Foram gastos/, max_contratacoes: /^\d+ contratações na/, min_contratacoes: /^Só \d+ contratação\(ões\)\. /, contratar_sub23: /^Só \d+ contratação\(ões\) de até 23/, reforco_impacto: /^Nenhuma contratação de overall/, sub21: /^Só \d+ jogador\(es\) de até 21/, sub23: /^Só \d+ jogador\(es\) de até 23/, sem_veteranos: /^\d+ jogador\(es\) com \d+\+/, media_idade: /^A média de idade/, elenco_max: /^O elenco tem \d/, elenco_min: /^O elenco tem só/, copa: /^Sem título da copa/, moral: /^O elenco terminou desmotivado/, caixa_positivo: /^O caixa fechou/, patrocinio_master: /^O clube terminou a temporada sem/, sem_divida: /^\d+ empréstimo/, vitorias: /^Foram \d+ vitórias/, derrotas_max: /^Foram \d+ derrotas/, classicos: /^\d+ clássico/, meta: /^O time terminou/ }[id]; }

/** joga até o fim da temporada chamando fn(carreira) no hub depois de cada jogo */
function temporada(T, fn) { let fim = false; for (let q = 0; q < 130 && !fim; q++) { fim = T.joga({ jogos: 1 }); fn(T.c); } T.ok(fim, `${T.onde}, T${T.c.season}: a temporada não acabou`); }
/** o pedido do investidor que está aberto (o mais antigo), e a resposta pelo botão `qual` */
const pedido = c => (c.notifications || []).filter(n => n.safEvent).at(-1);
function responde(T, n, qual = 0) {
  T.vai("coach-notifications"); T.TM.ui.go("club-saf-event", { noteId: n.id }); const bs = T.X.tela.botoes().filter(x => x && !/^\s*$/.test(x)), b = bs[Math.min(qual, bs.length - 1)];
  if (!b) { T.falta(`o pedido "${n.title}" sem resposta possível`); return; } T.X.tela.app && T.X.tela.botao(new RegExp("^" + b.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$")).click(); T.erros();
  T.ok(!T.TM.notify.get(T.c, n.id), `${T.onde}: o pedido "${n.title}" continua aberto depois da resposta`);
}

bloco("S2", "o investidor da 2ª temporada em diante, o prazo e o pedido sem resposta", (ok, nota) => {
  const T = Tecnico.novo({ liga: "ch", posicao: 2, edicao: "public", semente: 7, selecao: false, mais: { noSack: true }, ok, onde: "o prazo" }), falas = [], calado = [];
  T.perfil("ganha"); if (!ok(comSaf(T, { clausulas: c => [clausula(T, c, "meta")], mais: { term: 3 } }), "a SAF não foi aceita")) return;
  let largado = null, venceu = 0; for (let ano = 1; ano <= 4; ano++) {
    const vistos = new Map(), s = T.c.season; T.muda(k => { if (k.saf) { k.saf.patience = 99; k.saf.sat = 80; } k.budget = 300; });
    ok(!!T.c.saf === ano <= 3, `a SAF de 3 temporadas ${T.c.saf ? "continua" : "já acabou"} na ${ano}ª`);
    temporada(T, c => {
      if (ano === 2 && !venceu && (c.saf?.log || []).some(l => /sem resposta/.test(l.txt))) venceu = c.currentDay;
      const n = pedido(c); if (c.saf) T.muda(k => { k.saf.sat = 80; });
      if (!n) return; const novo = n.season === s; if (novo && !vistos.has(n.id)) vistos.set(n.id, c.currentDay);
      if (n.id === largado) { if (!novo && c.currentDay > 45) { ok(false, `o pedido do fim da T1 ainda aberto no dia ${c.currentDay} da T${s}`); responde(T, n); } return; }   // (o do último dia da T1 fica sem resposta)
      responde(T, n, vistos.size % 2);
    });
    if (ano <= 3) { const dias = [...vistos.values()], fim = T.c.currentDay; falas.push(dias.length); ok(dias.length >= Math.floor(fim / 60) && dias[0] <= (ano === 2 ? 90 : 60), `T${s}: ${dias.length} pedidos em ${fim} dias, o primeiro no dia ${dias[0]}`); }
    if (ano === 1) { for (let q = 0; q < 9 && !pedido(T.c); q++) { T.muda(k => { k.saf.nextEventDay = 0; }); T.vai("coach-hub"); } largado = pedido(T.c)?.id; T.muda(k => { k.saf.log = []; k.saf.sat = 80; }); if (!largado) ok(false, "nenhum pedido aberto no fim da T1 (o caso não testa nada)"); }
    if (ano === 2) ok(largado && venceu && venceu <= 45, `o pedido largado no fim da T1 ${venceu ? "venceu no dia " + venceu : "não venceu"} da T2`);
    passa(T); if (ano === 2) T.recarrega();
  }
  ok(avisos(T.c, /^SAF encerrada$/).length <= 1 && T.c.safEnded?.done, `o fim do prazo: ${JSON.stringify(T.c.safEnded)}`);
  // a proposta sem resposta no fim da temporada
  const P = Tecnico.novo({ liga: "ch", posicao: 2, edicao: "public", semente: 8, selecao: false, mais: { noSack: true }, ok, onde: "a proposta aberta" }); P.perfil("sorteia"); P.joga(); P.muda(c => { c.safOffer = P.TM.saf.makeOffer(c, { closeDay: c.currentDay + 20, name: "janela" }); }); passa(P);
  for (let q = 0; q < 30 && P.c.currentDay < 60; q++) P.joga({ jogos: 1 }); ok(!P.c.safOffer, `a proposta que vencia em 20 dias continua aberta no dia ${P.c.currentDay} da temporada seguinte (até o ${P.c.safOffer?.closeDay})`);
  // o jogo salvo antes: o próximo contato e um pedido aberto com os dias da temporada velha
  const V = Tecnico.novo({ liga: "ch", posicao: 2, edicao: "public", semente: 9, selecao: false, mais: { noSack: true }, ok, onde: "o save de antes" }); V.perfil("ganha"); comSaf(V, { clausulas: c => [clausula(V, c, "meta")] });
  V.muda(c => { c.saf.patience = 99; c.saf.nextEventDay = 341; c.notifications.unshift({ id: "nv", title: "SAF: Turnê comercial", season: 1, day: 320, read: true, text: "", safEvent: { id: "amistoso", title: "Turnê comercial", params: { v: 1 }, day: 320 } }); }); V.recarrega();
  let abriu = 0; for (let q = 0; q < 30 && V.c.currentDay < 110; q++) { V.joga({ jogos: 1 }); V.muda(k => { k.saf && (k.saf.sat = 80); }); const n = pedido(V.c); if (n && n.id !== "nv") abriu ||= V.c.currentDay; } ok(!V.TM.notify.get(V.c, "nv") && abriu, `o save de antes no dia ${V.c.currentDay}: pedido velho ${V.TM.notify.get(V.c, "nv") ? "aberto" : "vencido"}, novo contato ${abriu ? "no dia " + abriu : "nenhum"}`);
  nota(`pedidos por temporada ${falas.join(", ")}; o save de antes volta a falar no dia ${abriu}`);
});

for (const liga of LIGAS) bloco("S3", `6 temporadas aceitando toda SAF (${liga})`, (ok, nota) => {
  const T = Tecnico.novo({ liga, posicao: liga === "br" ? 15 : 8, edicao: "public", semente: 21, selecao: false, mais: { noSack: true }, ok, onde: liga }), fez = { propostas: 0, contra: 0, pedidos: 0, painel: 0, fim: 0, rompidas: 0 }; T.perfil("sorteia"); let tinha = false;
  const inteiro = onde => { const c = T.c, s = c.saf, n = v => typeof v === "number" && Number.isFinite(v); ok(n(c.budget), `${onde}: o caixa é ${c.budget}`); ok(c.moraleAdj && typeof c.moraleAdj === "object", `${onde}: a moral é ${JSON.stringify(c.moraleAdj)}`); ok(n(c.boardTrust ?? 50), `${onde}: a confiança é ${c.boardTrust}`); if (s) { ok(n(s.sat) && s.sat >= 0 && s.sat <= 100 && n(s.amountM) && s.amountM >= 0 && n(s.pct) && s.pct > 0 && s.pct <= 100, `${onde}: SAF ${JSON.stringify([s.sat, s.amountM, s.pct])}`); ok(new Set(s.clauses.map(x => x.id)).size === s.clauses.length && s.clauses.every(x => x.text && !/undefined|NaN|null/.test(x.text)), `${onde}: cláusulas repetidas ou estragadas: ${s.clauses.map(x => x.id + ": " + x.text).join(" | ").slice(0, 200)}`); } if (c.safOffer) ok(n(c.safOffer.amountM) && c.safOffer.pct <= 100, `${onde}: proposta ${JSON.stringify([c.safOffer.amountM, c.safOffer.pct])}`); };
  for (let ano = 1; ano <= 6; ano++) {
    temporada(T, c => {
      if (ano === 1 && c.currentDay > 30 && !fez.propostas && !c.saf && !c.safOffer) T.muda(k => { k.safOffer = T.TM.saf.makeOffer(k, k.windows[0]); k.safOffer.closeDay = k.currentDay + 40; });
      if (T.c.safOffer) { fez.propostas++; T.vai("club-saf-offer"); if (fez.propostas % 2) { T.clica(/mais dinheiro/, false) && fez.contra++; T.vai("club-saf-offer"); } T.clica(/^✅ Aceitar|^\s*Aceitar /); T.clica(/^Aceitar$/); T.X.tela.limpaFolhas(); ok(!!T.c.saf, `${liga}, T${T.c.season}: aceita e sem SAF`); }
      const n = pedido(T.c); if (n && T.rnd() < 0.8) { fez.pedidos++; responde(T, n, Math.floor(T.rnd() * 2)); }
      if (T.c.saf && T.rnd() < 0.12) { T.vai("club-saf"); const q = [[/Pedir aporte extra/, /^Pedir$/], [/Renegociar uma/, /^Renegociar$/], [/Recomprar 10%/, /^Recomprar$/]][Math.floor(T.rnd() * 3)]; if (T.clica(q[0], false) && T.clica(q[1], false)) fez.painel++; T.X.tela.limpaFolhas(); T.vai("club-saf"); }
      const tem = !!T.c.saf; if (tinha && !tem) T.c.safEnded?.done ? fez.fim++ : fez.rompidas++; tinha = tem; inteiro(`${liga}, T${T.c.season}, dia ${T.c.currentDay}`);
    });
    if (ano % 2) T.recarrega(); const s = T.c.season; passa(T); ok(T.c.season === s + 1, `${liga}: a T${s} não virou`); { const tem = !!T.c.saf; if (tinha && !tem) T.c.safEnded?.done ? fez.fim++ : fez.rompidas++; tinha = tem; } inteiro(`${liga}, começo da T${s + 1}`);
  }
  ok(fez.propostas > 0 && fez.pedidos >= 5, `${liga}: pouca amostra (${JSON.stringify(fez)})`); nota(`${fez.propostas} propostas (${fez.contra} com contraproposta), ${fez.pedidos} pedidos respondidos, ${fez.painel} conversas no painel, ${fez.fim} no fim do prazo, ${fez.rompidas} rompidas`);
});

bloco("S4", "o banco e os patrocínios", (ok, nota) => {
  const T = Tecnico.novo({ liga: "ch", posicao: 1, edicao: "public", semente: 31, selecao: false, mais: { noSack: true }, ok, onde: "banco" }); T.perfil("ganha"); const c0 = T.c.budget;
  T.vai("coach-finance"); T.clica(/^\+ .*\(\d+%\)$/); T.clica(/^Pegar$/); T.X.tela.limpaFolhas(); const L = T.c.loans[0]; ok(L && Math.abs(T.c.budget - c0 - L.amountM) < 0.01, "o empréstimo não entrou no caixa");
  const contrato = {}, recebeu = []; const fecha = () => { T.vai("club-sponsors"); T.clica(/^Fechar contrato$/); T.X.tela.limpaFolhas(); const d = T.c.sponsors.master; contrato[d.id] = d; return d; }; let d = fecha(), parcelas = 0;
  for (let ano = 1; ano <= 5; ano++) {
    temporada(T, () => {}); const c = T.c; if (c.sponsors.master) recebeu.push([c.finc.sponsorM, c.sponsors.master.seasonM]); ok(!!c.sponsors.master === c.season <= d.until, `T${c.season}: o contrato que a tela diz até a temporada ${d.until} ${c.sponsors.master ? "continua" : "já acabou"}`);
    T.muda(k => { k.notifications = []; }); passa(T); parcelas += avisos(T.c, /Parcela do empréstimo/).length; ok(parcelas === Math.min(3, ano), `${parcelas} parcelas do banco debitadas em ${ano} viradas`); ok((T.c.loans || []).reduce((a, l) => a + l.left, 0) === Math.max(0, 3 - ano), `T${T.c.season}: faltam ${JSON.stringify(T.c.loans)}`);
    if (T.c.season > d.until) { ok(!T.c.sponsors.master && avisos(T.c, /Contratos encerrados/).length === 1, `o contrato até a ${d.until} na T${T.c.season}`); d = fecha(); } if (ano === 2) T.recarrega();
  }
  nota(`${Object.keys(contrato).length} contratos; recebido por temporada × combinado: ${recebeu.map(r => r.map(x => (Math.round(x * 10) / 10)).join("/")).join(", ")}`);
});

bloco("S5", "a base e os olheiros em 6 temporadas", (ok, nota) => {
  const T = Tecnico.novo({ liga: "br", posicao: 9, edicao: "public", semente: 41, selecao: false, mais: { noSack: true }, agora: 1.79e12, ok, onde: "base" }), anda = () => T.X.agora(T.X.agora() + 60000), fez = { subiram: 0, sairam: 0, contratados: 0, relatorios: 0 }; T.perfil("sorteia"); T.muda(c => { c.budget = 500; });
  for (const [aba, n] of [["youth", 2], ["pro", 3]]) for (let k = 0; k < n; k++) { T.TM.ui.go("coach-scouting", { tab: aba }); anda(); T.clica(/^Contratar \(/); }
  const manda = () => { for (const aba of ["youth", "pro"]) for (let k = 0; k < 3; k++) { T.TM.ui.go("coach-scouting", { tab: aba }); if (!T.clica(/Nova missão/, false)) break; T.clica(/Enviar olheiro/); anda(); } }; manda(); ok(T.c.scouts.every(s => s.mission) && T.c.yscouts.every(s => s.mission) && T.c.yscouts.length === 2 && T.c.scouts.length === 3, "os cinco olheiros em missão");
  const abre = (aba, rota, lista) => { const c = T.c, rs = c[lista], vistos = new Set(); ok(new Set(rs.map(r => r.id)).size === rs.length, `T${c.season}: ${rs.length} relatórios (${aba}) com ${new Set(rs.map(r => r.id)).size} ids`); for (let k = 0; k < rs.length; k++) { T.TM.ui.go("coach-scouting", { tab: aba }); const b = []; (function f(n) { if (n.tagName === "button" && /scout-report/.test(n.className)) b.push(n); n.childNodes.forEach(f); })(T.X.tela.app); if (!b[k]) { ok(false, `T${c.season}: ${b.length} botões para ${rs.length} relatórios (${aba})`); break; } b[k].click(); T.erros(); ok(T.tela === rota && T.X.tela.texto().includes(rs[k].scout), `T${c.season}: o ${k + 1}º relatório (${aba}, ${rs[k].scout}) abriu ${T.tela}`); vistos.add(k); fez.relatorios++; } };
  // cada garoto conhecido: na base, no elenco, dispensado no mundo ou contratado por alguém — num lugar só
  const garotos = new Map(), confere = onde => {
    const c = T.c, w = T.TM.data.world(), b = c.youth.map(y => y.id), ids = [...b, ...c.roster]; ok(new Set(ids).size === ids.length, `${onde}: ${ids.length - new Set(ids).size} garotos repetidos na base ou no elenco`); ok(c.youth.every(y => y.age <= 21), `${onde}: garoto de ${Math.max(...c.youth.map(y => y.age))} anos na base`); ok(b.length <= 30 + 5, `${onde}: ${b.length} na base`);
    for (const y of c.youth) garotos.set(y.id, garotos.get(y.id) || { age: y.age, s: c.season, nome: y.name });
    for (const [id, g] of garotos) { const p = (c.customPlayers || {})[id], naBase = b.includes(id), noElenco = c.roster.includes(id), noMundo = w.playersById[id]; const x = c.youth.find(y => y.id === id) || p || noMundo; if (!x) { if (!(c.retired || {})[id] && g.age + c.season - g.s < 33) ok(false, `${onde}: ${g.nome} (${id}) sumiu`); continue; } ok(!(naBase && noElenco), `${onde}: ${g.nome} na base e no elenco`); if (naBase || noElenco) ok(x.age === g.age + c.season - g.s, `${onde}: ${g.nome} com ${x.age} anos (entrou com ${g.age} na T${g.s})`); }
  };
  confere("T1"); for (let ano = 1; ano <= 6; ano++) {
    temporada(T, c => { anda(); if (c.scouts.some(s => !s.mission) && c.yscouts.some(s => !s.mission) && T.rnd() < 0.15) { T.muda(k => { k.budget = Math.max(k.budget, 200); }); manda(); } });
    abre("youth", "coach-yscout-report", "yscoutReports"); abre("pro", "coach-scout-report", "scoutReports");
    { const r = T.c.yscoutReports[0]; if (r && T.c.youth.length < 28) { T.TM.ui.go("coach-yscout-report", { id: r.id }); const n = T.c.youth.length, b = T.X.tela.botoes().filter(x => /\d/.test(x) && /^\S+\s?[\d.,]+/.test(x))[0]; if (b) { T.X.tela.botao(new RegExp("^" + b.replace(/[.*+?^${}()|[\]\\$]/g, "\\$&") + "$")).click(); T.erros(); fez.contratados += T.c.youth.length - n; } } }
    for (let k = 0; k < 2; k++) { T.vai("coach-youth"); const n = T.c.roster.length; if (T.clica(/^Subir ↑$/, false)) { ok(T.c.roster.length === n + 1, "subiu e não está no elenco"); fez.subiram++; } }
    confere(`fim da T${T.c.season}`); const b0 = T.c.youth.length; passa(T); fez.sairam += avisos(T.c, /Dispensados da base/, T.c.season).length ? b0 : 0; confere(`começo da T${T.c.season}`); T.recarrega(); confere(`T${T.c.season} recarregada`); T.vai("coach-youth"); T.muda(c => { c.budget = Math.max(c.budget, 200); });
  }
  ok(fez.subiram >= 8 && fez.contratados >= 3, `pouca amostra: ${JSON.stringify(fez)}`); nota(`${garotos.size} garotos, ${fez.subiram} subiram, ${fez.contratados} contratados pelos olheiros, ${fez.relatorios} relatórios abertos`);
});

bloco("S6", "os prazos que atravessam a virada", (ok, nota) => {
  const T = Tecnico.novo({ liga: "ch", posicao: 3, edicao: "public", semente: 51, selecao: false, mais: { noSack: true }, ok, onde: "prazos" }); T.perfil("sorteia"); T.joga(); T.muda(c => { c.notifications = []; });
  const fora = Object.values(T.TM.data.world().playersById).filter(p => p.clubId && T.TM.data.club(p.clubId)?.leagueId === "jp").slice(0, 3), meus = T.c.roster.slice(4, 8), clube = T.forca("en")[3]; let ids = [];
  const poe = () => { T.muda(c => { fora.forEach(p => T.TM.obs.start(c, p)); }); T.muda(c => { c.renewBlock = { [meus[0]]: c.matchNo + 8 }; c.kitPick = { mn: 2, home: 1, away: 0 }; c.pressDoneFor = 2; T.TM.notify.push(c, { icon: "", title: "Proposta", text: "", offer: { playerId: meus[1], buyerId: clube, fee: 3 } }); T.TM.notify.push(c, { icon: "", title: "Pedido de empréstimo", text: "", loanOffer: { playerId: meus[2], buyerId: clube, loanFee: 0.2 } }); ids = c.notifications.slice(0, 2).map(n => n.id); }); T.vai("coach-hub"); };
  const abertos = () => { const c = T.c; return { observados: Object.values(c.obs || {}).filter(j => !j.done).length, propostas: c.notifications.filter(n => n.offer && ids.includes(n.id)).length, emprestimos: c.notifications.filter(n => n.loanOffer && ids.includes(n.id)).length }; };
  poe(); const fim = T.c.currentDay, dias = Math.max(...Object.values(T.c.obs).map(j => j.days)); ok(Object.values(abertos()).join() === "3,1,1" && T.c.notifications.find(n => n.offer)?.offer.deadlineDay > fim, `antes da virada, no dia ${fim}: ${JSON.stringify(abertos())}`); passa(T);
  ok(!T.c.kitPick && T.c.pressDoneFor == null, "o uniforme e a coletiva marcados para o jogo de mesmo número da temporada velha"); const anda = ate => { for (let q = 0; q < 30 && T.c.currentDay < ate; q++) T.joga({ jogos: 1 }); };
  anda(dias + 6); const a = abertos(); ok(Object.values(a).every(v => !v), `no dia ${T.c.currentDay} da temporada nova ainda abertos: ${JSON.stringify(a)} (o olheiro leva até ${dias} dias, a proposta vale até 11)`); ok(T.c.matchNo > 7 || !T.c.renewBlock?.[meus[0]] || T.c.renewBlock[meus[0]] <= 8, `a renovação travada por ${T.c.renewBlock?.[meus[0]] - T.c.matchNo} jogos`);
  // o jogo salvo antes, já na temporada nova, com os dias e os jogos da velha
  poe(); T.muda(c => { Object.values(c.obs).forEach(j => { if (!j.done) j.start = 320; }); c.renewBlock = { [meus[0]]: 44 }; c.notifications.forEach(n => { const o = n.offer || n.loanOffer; if (o) { o.arrivedDay = o.arrived = 318; o.deadlineDay = 328; } }); }); const d0 = T.c.currentDay; T.recarrega(); anda(d0 + dias + 6); const b = abertos();
  ok(Object.values(b).every(v => !v) && !(T.c.renewBlock?.[meus[0]] > T.c.matchNo + 8), `o save de antes, ${T.c.currentDay - d0} dias depois: ${JSON.stringify(b)}, renovação ${JSON.stringify(T.c.renewBlock)}`);
  nota(`a virada no dia ${fim}, observação de até ${dias} dias`);
});

console.log(`${falhas ? "REPROVOU" : "PASSOU"}: ${total - falhas} de ${total} blocos (${RAIZ === AQUI ? "esta pasta" : RAIZ})`);
process.exit(falhas ? 1 : 0);
