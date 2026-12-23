#!/usr/bin/env node
/* O físico dos jogadores (dono, 30/11: "o físico dos jogadores tem que ser mais real, e baseado na real e parecido"):
   a altura e o peso REAIS (assets/fisico.js, do Wikidata; ferramentas/fisico/) dos jogadores reais da edição pro e, para
   quem não tem o dado real, as distribuições REAIS por posição (js/data.js FISICO_POS / FISICO_LIGA). Em Node, sem rede:
     F1 o arquivo carrega: o formato, cada entrada dentro dos filtros de sanidade (155–210 cm, 50–110 kg, IMC 18–30), o tamanho
     F2 a cobertura: quantos jogadores reais têm a altura e o peso reais (por liga), e nenhuma entrada órfã (todo nome do
        arquivo é um jogador real do mundo pro)
     F3 o dado real chega ao jogador: a altura e o peso do mundo pro são os do arquivo; quem só tem a altura ganha o peso
        pelo IMC da posição
     F4 a sanidade de TODOS os jogadores do mundo (as duas edições, com e sem o arquivo)
     F5 as distribuições de quem sorteia: a média e o dp por posição (descontada a liga) contra a tabela do data.js; a tabela
        contra os jogadores reais do arquivo (de onde ela foi medida); o mundo inteiro contra as metas da literatura
     F6 o mundo só muda na altura e no peso: o mesmo data.js com o sorteio uniforme de antes no lugar do novo (as duas
        edições; também com o clube criado da carreira e o Editor); e o mundo só muda DE PROPÓSITO: jogador por jogador (com a
        altura e o peso), clubes, ligas e seleções iguais à referência gravada (dados/mundo-ref.json, um resumo por liga)
     F7 o pedido do 3D: o tm3d.js manda look.height = altura/100 e look.build = (IMC − 20)/6
   Uso: node ferramentas/testar-fisico.mjs [--base <pasta do TM de antes>] [-v]
        node ferramentas/testar-fisico.mjs --gravar-mundo
   --gravar-mundo: regrava a referência do F6 com o mundo de AGORA e diz as ligas que mudaram — só quando a mudança é de
   propósito (um jogador corrigido no PRO_SQUADS, um elenco novo, o assets/fisico.js refeito), e contar no PR. Se outro PR mudou
   o data.js, o assets/fisico.js ou o viverde.js no meio do caminho: depois da junção, regravar de novo (a referência é do mundo
   junto, não de um dos dois). --base: quem mudou em relação a outra pasta do TM (sem ela, a origin/main pelo git, só quando a
   referência reprova: os nomes de quem mudou) */
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import zlib from "node:zlib";
import os from "node:os";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (n, p) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] ? args[i + 1] : p; };
const VERBOSO = args.includes("-v");

/* metas da literatura (altura média do mundo inteiro por posição, cm; IMC):
   CIES Football Observatory, Monthly Report 22 (2017; 31 ligas da UEFA, 2009–2016): goleiros 188,8 cm, meias 179,1;
   Monthly Report 79 (2022): goleiros 189,95, meias ofensivos 177,75;
   Bongiovanni et al. 2023, J Funct Morphol Kinesiol 8(2):80 (Serie A e B, n = 506): GK 189,2 ± 3,5; CB 188,0 ± 3,5;
   FB 181,6 ± 4,0; MID 179,9 ± 4,8; AM 181,8 ± 4,8; WM 183,5; ES 179,3; SS 177,5; CF 187,7 ± 4,7;
   Bloomfield et al. 2005, J Sports Med Phys Fitness 45:58 (2 085 jogadores das 4 ligas grandes, 2001–02): IMC 22,8–23,2 ± 1,1.
   A faixa de cada posição cobre a média do CIES (as ligas de todo o mundo do TM são mais baixas que a Serie A). */
const METAS = {
  GOL: [188, 191], ZAG: [185, 188], "LD/LE": [177, 180], VOL: [179, 182], MC: [178, 181], MEI: [176, 179],
  "ME/MD": [175.5, 178.5], "PE/PD": [175, 177.5], SA: [175.5, 179.5], CA: [182, 185]
};
const META_IMC = [22, 23.5], META_IMC_DP = [1.0, 1.7];
const GRUPO = { LD: "LD/LE", LE: "LD/LE", ME: "ME/MD", MD: "ME/MD", PE: "PE/PD", PD: "PE/PD" };
const H_MIN = 155, H_MAX = 210, M_MIN = 50, M_MAX = 110, IMC_MIN = 18, IMC_MAX = 30;

/* ---------- o carregador: o data.js num vm (o TM.storage falso), com ou sem o assets/fisico.js ---------- */
function carrega(raiz, ed, { fisico = true, store = {}, troca = null, tm3d = false } = {}) {
  const ctx = { console, Math, Date, JSON, Promise, setTimeout, clearTimeout };
  ctx.window = ctx; vm.createContext(ctx);
  ctx.TM = {
    storage: { edition: () => ed, read: (k, f) => (k in store ? store[k] : f), write: () => true, remove: () => {},
      readRaw: () => null, writeRaw: () => true, removeRaw: () => {}, suUnlocked: () => false, settings: () => ({}) },
    ui: { el: () => null, register: () => {}, go: () => {} }
  };
  const arqs = ["js/rng.js"].concat(fisico ? ["assets/fisico.js"] : [], ["js/data.js", "js/viverde.js"], tm3d ? ["js/tm3d.js"] : []);
  for (const f of arqs) {
    let s = fs.readFileSync(path.join(raiz, f), "utf8");
    if (troca && f === "js/data.js") s = troca(s);
    vm.runInContext(s, ctx, { filename: f });
  }
  return ctx;
}
// o data.js com o sorteio de ANTES (uniforme, R.int(168, 196) e R.int(62, 92)) no lugar do fisicoEm
function sorteioDeAntes(src) {
  const i = src.indexOf("  function fisicoEm(p, rng, liga, chave) {");
  const f = src.indexOf("\n  }\n", i);
  if (i < 0 || f < 0) throw new Error("fisicoEm não achado no data.js");
  return src.slice(0, i) + "  function fisicoEm(p, rng) { p.height = R.int(rng, 168, 196); p.weight = R.int(rng, 62, 92); }" + src.slice(f + 4);
}
// o PRO_SQUADS (privado no data.js): o objeto literal tirado do texto
function proSquads(raiz) {
  const src = fs.readFileSync(path.join(raiz, "js/data.js"), "utf8").split("\n");
  const ini = src.findIndex(l => l.startsWith("  var PRO_SQUADS = {"));
  let fim = ini + 1; while (!src[fim].startsWith("  };")) fim++;
  return vm.runInNewContext("(" + src.slice(ini, fim + 1).join("\n").replace("  var PRO_SQUADS = ", "").replace(/;\s*$/, "") + ")");
}
const ms = a => { const m = a.reduce((s, x) => s + x, 0) / a.length; return [m, Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length)]; };
const imc = p => p.weight / (p.height / 100) ** 2;
const sem = o => JSON.stringify(o, (k, v) => (k === "height" || k === "weight") ? undefined : v);

/* ---------- a referência do mundo (F6): um resumo por liga das duas edições ---------- */
const REF_MUNDO = path.join(RAIZ, "ferramentas/dados/mundo-ref.json");
const sha = (t, n = 64) => crypto.createHash("sha256").update(t).digest("hex").slice(0, n);
// {jogadores, clubes, sha256 (o mundo inteiro), partes: {clubes, ligas, selecoes, "<liga>": ...}}: cada parte de jogadores com
// dois resumos "<sem a altura e o peso>.<a altura e o peso>" — diz o que mudou, não só onde
function resumoMundo(W) {
  const porLiga = {}, partes = {};
  for (const k of Object.keys(W.playersById)) {
    const p = W.playersById[k], c = p.clubId && W.clubsById[p.clubId], l = c ? c.leagueId : "sem clube";
    (porLiga[l] = porLiga[l] || [[], []])[0].push(k + sem(p));
    porLiga[l][1].push(k + ":" + p.height + ":" + p.weight);
  }
  partes.clubes = sha(JSON.stringify(W.clubs), 12); partes.ligas = sha(JSON.stringify(W.leagues), 12); partes["seleções"] = sha(JSON.stringify(W.nations), 12);
  for (const l of Object.keys(porLiga).sort()) partes[l] = sha(porLiga[l][0].join("\n"), 12) + "." + sha(porLiga[l][1].join("\n"), 12);
  return { jogadores: Object.keys(W.playersById).length, clubes: W.clubs.length, sha256: sha(JSON.stringify(partes)), partes };
}
// as partes diferentes entre dois resumos, em texto
function mudou(a, b) {
  const out = [];
  for (const k of new Set([...Object.keys(a.partes), ...Object.keys(b.partes)])) {
    const x = a.partes[k], y = b.partes[k];
    if (x === y) continue;
    const [x0, x1] = (x || "").split("."), [y0, y1] = (y || "").split(".");
    out.push(!x ? `${k} (nova)` : !y ? `${k} (saiu)` : x1 && x0 === y0 && x1 !== y1 ? `${k} (só a altura ou o peso)` : k);
  }
  return out;
}
function gravarMundo() {
  let de = "", velha = null;
  try { de = execFileSync("git", ["rev-parse", "--short=8", "HEAD"], { cwd: RAIZ, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch (e) { /* sem git */ }
  try { velha = JSON.parse(fs.readFileSync(REF_MUNDO, "utf8")); } catch (e) { /* a primeira vez */ }
  const ref = {
    sobre: "O mundo do TM (js/data.js + js/viverde.js + assets/fisico.js) nas duas edições: o resumo (sha256) por liga — os jogadores sem a altura e o peso, ponto, a altura e o peso — e o dos clubes, das ligas e das seleções (testar-fisico.mjs, bloco F6). Regravar só com mudança DE PROPÓSITO no mundo, e dizer no PR: node ferramentas/testar-fisico.mjs --gravar-mundo",
    de: de ? `depois de ${de}` : "gravada sem o git", edicoes: {}
  };
  for (const ed of ["pro", "public"]) {
    const r = ref.edicoes[ed] = resumoMundo(carrega(RAIZ, ed).TM.data.world()), v = velha && velha.edicoes && velha.edicoes[ed];
    const m = v ? mudou(v, r) : null;
    console.log(`${ed}: ${r.jogadores} jogadores, ${r.clubes} clubes — ${!m ? "referência nova" : m.length ? "mudou: " + m.join(", ") : "igual à de antes"}`);
  }
  fs.mkdirSync(path.dirname(REF_MUNDO), { recursive: true });
  fs.writeFileSync(REF_MUNDO, JSON.stringify(ref, null, 1) + "\n");
  console.log("gravado: " + path.relative(RAIZ, REF_MUNDO));
  return 0;
}
if (args.includes("--gravar-mundo")) process.exit(gravarMundo());

/* ---------- placar ---------- */
let falhas = 0;
function bloco(nome, titulo, fn) {
  const t0 = performance.now(), erros = [], notas = [];
  const ok = (c, msg) => { if (!c) erros.push(msg); return !!c; };
  try { fn(ok, s => notas.push(s)); } catch (e) { erros.push("exceção: " + (e && e.stack || e)); }
  console.log(`${erros.length ? "REPROVOU" : "ok      "} ${nome.padEnd(3)} ${titulo}${notas.length ? " — " + notas.join("; ") : ""} (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
  if (erros.length) {
    falhas++;
    erros.slice(0, VERBOSO ? 200 : 8).forEach(e => console.log("         · " + e));
    if (erros.length > 8 && !VERBOSO) console.log(`         · … mais ${erros.length - 8}`);
  }
}

const ARQ = path.join(RAIZ, "assets/fisico.js");
const MUNDO = { pro: carrega(RAIZ, "pro").TM.data.world(), public: carrega(RAIZ, "public").TM.data.world() };
const TMD = carrega(RAIZ, "pro").TM.data;
const PRO = proSquads(RAIZ);
const slug = TMD.fisico.slug;
// os jogadores reais do mundo pro (os do PRO_SQUADS), com a chave do arquivo
const REAIS = [];
for (const c of MUNDO.pro.clubs) {
  const sq = PRO[c.leagueId + "/" + c.name] || PRO[c.name];
  if (!sq) continue;
  const nomes = new Set(sq.map(x => x.n));
  for (const id of c.playerIds) {
    const p = MUNDO.pro.playersById[id];
    if (nomes.has(p.name)) REAIS.push({ p, liga: c.leagueId, clube: c.leagueId + "-" + slug(c.name), nome: slug(p.name) });
  }
}
let F = null;

/* ======================================================== F1 ======================================================== */
bloco("F1", "o arquivo carrega e cada entrada passa nos filtros de sanidade", (ok, nota) => {
  const txt = fs.readFileSync(ARQ, "utf8");
  const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(txt, ctx, { filename: "assets/fisico.js" });
  F = ctx.window.TM_FISICO;
  ok(F && F.v === 1 && F.c && typeof F.c === "object", "window.TM_FISICO sem {v: 1, c: {...}}");
  let n = 0, nh = 0, nm = 0, ruins = 0;
  for (const [clube, s] of Object.entries(F.c)) {
    ok(/^[a-z0-9]+-[a-z0-9-]+$/.test(clube), `chave de clube estranha: ${clube}`);
    for (const e of s.split(",")) {
      n++;
      const [nome, h, m, ...resto] = e.split(":");
      const H = h ? +h : null, M = m ? +m : null;
      if (H != null) nh++;
      if (M != null) nm++;
      const bom = /^[a-z0-9]+(-[a-z0-9]+)*$/.test(nome) && !resto.length && (H != null || M != null) &&
        (H == null || (Number.isInteger(H) && H >= H_MIN && H <= H_MAX)) && (M == null || (Number.isInteger(M) && M >= M_MIN && M <= M_MAX)) &&
        (H == null || M == null || (M / (H / 100) ** 2 >= IMC_MIN && M / (H / 100) ** 2 <= IMC_MAX));
      if (!bom && ++ruins <= 5) ok(false, `entrada fora das regras: ${clube} → ${e}`);
    }
  }
  ok(ruins === 0, `${ruins} entradas fora das regras`);
  const kb = Buffer.byteLength(txt) / 1024, gz = zlib.gzipSync(txt, { level: 9 }).length / 1024;
  ok(kb <= 220, `o arquivo com ${kb.toFixed(0)} KB (teto 220 KB: ele carrega em toda abertura do TM)`);
  nota(`${Object.keys(F.c).length} clubes, ${n} jogadores (${nh} com a altura, ${nm} com o peso); ${kb.toFixed(0)} KB (${gz.toFixed(0)} KB com gzip)`);
});

/* ======================================================== F2 ======================================================== */
bloco("F2", "a cobertura dos jogadores reais da edição pro e nenhuma entrada órfã", (ok, nota) => {
  let nh = 0, nm = 0;
  const porLiga = {};
  const daqui = new Set();
  for (const r of REAIS) {
    const d = TMD.fisico.real(r.clube, r.p.name);
    const L = porLiga[r.liga] = porLiga[r.liga] || [0, 0, 0];
    L[0]++;
    daqui.add(r.clube + "__" + r.nome);
    if (d && d[0]) { nh++; L[1]++; }
    if (d && d[1]) { nm++; L[2]++; }
  }
  const ph = nh / REAIS.length, pm = nm / REAIS.length;
  ok(REAIS.length > 15000, `só ${REAIS.length} jogadores reais no mundo pro`);
  ok(ph >= 0.5, `altura real em ${(ph * 100).toFixed(1)}% (meta ≥ 50%)`);
  ok(pm >= 0.12, `peso real em ${(pm * 100).toFixed(1)}% (meta ≥ 12%)`);
  // nenhuma entrada órfã (um nome que não é jogador real do mundo pro: o elenco mudou e o arquivo não foi refeito)
  let orfas = 0;
  for (const [clube, s] of Object.entries(F.c)) for (const e of s.split(",")) if (!daqui.has(clube + "__" + e.split(":")[0]) && ++orfas <= 5) ok(false, `entrada órfã: ${clube}__${e.split(":")[0]}`);
  ok(orfas === 0, `${orfas} entradas órfãs (refazer: ferramentas/fisico/README.md)`);
  nota(`${REAIS.length} reais: altura real ${nh} (${(ph * 100).toFixed(1)}%), peso real ${nm} (${(pm * 100).toFixed(1)}%)`);
  if (VERBOSO) nota("por liga (reais/altura/peso): " + Object.entries(porLiga).sort((a, b) => b[1][1] / b[1][0] - a[1][1] / a[1][0]).map(([l, v]) => `${l} ${v.join("/")}`).join(", "));
});

/* ======================================================== F3 ======================================================== */
bloco("F3", "o dado real chega ao jogador do mundo pro (e só a ele)", (ok, nota) => {
  let iguais = 0, soAltura = 0, comPeso = 0;
  for (const r of REAIS) {
    const d = TMD.fisico.real(r.clube, r.p.name);
    if (!d) continue;
    if (d[0]) { if (ok(r.p.height === d[0], `${r.clube}__${r.nome}: altura ${r.p.height} ≠ ${d[0]} do arquivo`)) iguais++; }
    if (d[1] && d[0]) { if (ok(r.p.weight === d[1], `${r.clube}__${r.nome}: peso ${r.p.weight} ≠ ${d[1]} do arquivo`)) comPeso++; }
    // (o IMC sorteado fica em 18,5–28 e o peso é arredondado ao kg: ± 0,2 de folga)
    if (d[0] && !d[1]) { soAltura++; const i = imc(r.p); ok(i >= 18.3 && i <= 28.2, `${r.clube}__${r.nome}: IMC sorteado ${i.toFixed(2)} fora de 18,5–28`); }
  }
  // a edição pública (nomes fictícios) não lê o arquivo: nenhuma altura igual por acaso a todo um clube real
  const pub = carrega(RAIZ, "public", { fisico: false }).TM.data.world();
  let difPub = 0; for (const k of Object.keys(pub.playersById)) if (sem(pub.playersById[k]) !== sem(MUNDO.public.playersById[k]) || pub.playersById[k].height !== MUNDO.public.playersById[k].height) difPub++;
  ok(difPub === 0, `a edição pública mudou com o arquivo em ${difPub} jogadores (ela não tem jogador real)`);
  nota(`${iguais} alturas e ${comPeso} pesos do arquivo; ${soAltura} com o peso pelo IMC da posição; a pública igual sem o arquivo`);
});

/* ======================================================== F4 ======================================================== */
bloco("F4", "a sanidade de todos os jogadores (as duas edições, com e sem o arquivo)", (ok, nota) => {
  let n = 0;
  const mundos = [["pro", MUNDO.pro], ["public", MUNDO.public], ["pro sem o arquivo", carrega(RAIZ, "pro", { fisico: false }).TM.data.world()]];
  for (const [nome, W] of mundos) for (const p of Object.values(W.playersById)) {
    n++;
    const i = imc(p);
    ok(Number.isInteger(p.height) && p.height >= H_MIN && p.height <= H_MAX, `${nome} ${p.id} ${p.name}: altura ${p.height}`);
    ok(Number.isInteger(p.weight) && p.weight >= M_MIN && p.weight <= M_MAX, `${nome} ${p.id} ${p.name}: peso ${p.weight}`);
    ok(i >= IMC_MIN && i <= IMC_MAX, `${nome} ${p.id} ${p.name}: IMC ${i.toFixed(1)}`);
  }
  nota(`${n} jogadores`);
});

/* ======================================================== F5 ======================================================== */
bloco("F5", "as distribuições por posição: o sorteio contra a tabela, a tabela contra os reais, o mundo contra a literatura", (ok, nota) => {
  const POS = TMD.fisico.porPosicao(), LIGA = TMD.fisico.porLiga();
  const reaisH = new Set(REAIS.filter(r => { const d = TMD.fisico.real(r.clube, r.p.name); return d && d[0]; }).map(r => r.p.id));
  const reaisM = new Set(REAIS.filter(r => { const d = TMD.fisico.real(r.clube, r.p.name); return d && d[0] && d[1]; }).map(r => r.p.id));
  const ligaDe = (W, p) => { const c = p.clubId && W.clubsById[p.clubId]; return c ? c.leagueId : null; };
  // (a) quem sorteia, descontada a liga, contra a tabela (as duas edições; fora o Viverde, de altura fixa)
  const sorteio = {}, imcs = {};
  for (const [ed, W] of Object.entries(MUNDO)) for (const p of Object.values(W.playersById)) {
    if (String(p.id).startsWith("vvd")) continue;
    if (!(ed === "pro" && reaisH.has(p.id))) (sorteio[p.pos2] = sorteio[p.pos2] || []).push(p.height - (LIGA[ligaDe(W, p)] || 0));
    if (!(ed === "pro" && reaisM.has(p.id))) (imcs[p.pos2] = imcs[p.pos2] || []).push(imc(p));
  }
  const linhas = [];
  for (const k of Object.keys(POS)) {
    const [m, dp] = ms(sorteio[k]), [mi, dpi] = ms(imcs[k]);
    // o arredondamento ao cm soma 1/12 à variância; o limite em ±3,29 dp tira um pouco
    ok(Math.abs(m - POS[k][0]) <= 0.6, `${k}: altura sorteada ${m.toFixed(2)} (tabela ${POS[k][0]}; n ${sorteio[k].length})`);
    ok(Math.abs(dp - POS[k][1]) <= 0.5, `${k}: dp da altura sorteada ${dp.toFixed(2)} (tabela ${POS[k][1]})`);
    ok(Math.abs(mi - POS[k][2]) <= 0.25, `${k}: IMC sorteado ${mi.toFixed(2)} (tabela ${POS[k][2]})`);
    ok(Math.abs(dpi - POS[k][3]) <= 0.3, `${k}: dp do IMC sorteado ${dpi.toFixed(2)} (tabela ${POS[k][3]})`);
    linhas.push(`${k} ${m.toFixed(1)}±${dp.toFixed(1)}`);
  }
  // (b) a tabela contra os jogadores reais do arquivo (de onde ela foi medida), descontada a liga
  const real = {}, realI = {};
  for (const r of REAIS) {
    const d = TMD.fisico.real(r.clube, r.p.name);
    if (d && d[0]) (real[GRUPO[r.p.pos2] || r.p.pos2] = real[GRUPO[r.p.pos2] || r.p.pos2] || []).push(d[0] - (LIGA[r.liga] || 0));
    if (d && d[0] && d[1]) (realI[GRUPO[r.p.pos2] || r.p.pos2] = realI[GRUPO[r.p.pos2] || r.p.pos2] || []).push(d[1] / (d[0] / 100) ** 2);
  }
  for (const k of Object.keys(POS)) {
    const g = GRUPO[k] || k;
    if (!real[g] || real[g].length < 100) continue;   // (o SA tem ~20 reais: a tabela usa os vizinhos)
    const [m, dp] = ms(real[g]), [mi] = ms(realI[g]);
    ok(Math.abs(m - POS[k][0]) <= 0.5, `${k}: a tabela ${POS[k][0]} longe dos reais ${m.toFixed(2)} (n ${real[g].length})`);
    ok(Math.abs(dp - POS[k][1]) <= 0.5, `${k}: o dp da tabela ${POS[k][1]} longe do dos reais ${dp.toFixed(2)}`);
    ok(Math.abs(mi - POS[k][2]) <= 0.2, `${k}: o IMC da tabela ${POS[k][2]} longe do dos reais ${mi.toFixed(2)}`);
  }
  // (c) o mundo inteiro (reais + sorteados) contra a literatura, por grupo de posição
  const fim = [];
  for (const [ed, W] of Object.entries(MUNDO)) {
    const g = {}, todos = [];
    for (const p of Object.values(W.playersById)) {
      if (String(p.id).startsWith("vvd")) continue;
      (g[GRUPO[p.pos2] || p.pos2] = g[GRUPO[p.pos2] || p.pos2] || []).push(p.height);
      todos.push(imc(p));
    }
    for (const [k, [lo, hi]] of Object.entries(METAS)) {
      const [m] = ms(g[k]);
      ok(m >= lo && m <= hi, `${ed} ${k}: altura média ${m.toFixed(1)} fora de ${lo}–${hi} cm`);
    }
    const [mi, dpi] = ms(todos);
    ok(mi >= META_IMC[0] && mi <= META_IMC[1], `${ed}: IMC médio ${mi.toFixed(2)} fora de ${META_IMC.join("–")}`);
    ok(dpi >= META_IMC_DP[0] && dpi <= META_IMC_DP[1], `${ed}: dp do IMC ${dpi.toFixed(2)} fora de ${META_IMC_DP.join("–")}`);
    fim.push(`${ed}: ` + ["GOL", "ZAG", "LD/LE", "VOL", "MC", "MEI", "PE/PD", "CA"].map(k => `${k} ${ms(g[k])[0].toFixed(1)}`).join(" ") + ` · IMC ${mi.toFixed(1)}±${dpi.toFixed(1)}`);
  }
  nota(fim.join(" | "));
  if (VERBOSO) nota("sorteio descontada a liga: " + linhas.join(", "));
});

/* ======================================================== F6 ======================================================== */
bloco("F6", "o mundo só muda na altura e no peso (o rng anda igual) e só muda de propósito (a referência gravada)", (ok, nota) => {
  const store = { customClub: { slotClubId: "br-3", name: "Meu Clube", short: "MEU", level: 70, nation: "Brazil" },
    edits: { created: [{ clubId: "br-5", name: "Criado Um", pos: "FW", overall: 72, age: 20 }, { clubId: "en-2", name: "Criado Dois", pos: "GK", overall: 70, age: 30 }] } };
  const compara = (rot, A, B) => {
    let dif = 0;
    ok(Object.keys(A.playersById).join() === Object.keys(B.playersById).join(), `${rot}: outros jogadores`);
    for (const k of Object.keys(A.playersById)) {
      if (sem(A.playersById[k]) !== sem(B.playersById[k]) && ++dif <= 3) ok(false, `${rot}: ${k} mudou fora da altura/peso`);
    }
    ok(dif === 0, `${rot}: ${dif} jogadores mudaram fora da altura/peso`);
    ok(sem(A.clubs) === sem(B.clubs) && sem(A.leagues) === sem(B.leagues) && sem(A.nations) === sem(B.nations), `${rot}: clubes, ligas ou seleções mudaram`);
    return Object.keys(A.playersById).length;
  };
  let n = 0;
  for (const ed of ["pro", "public"]) for (const [nomeSt, st] of [["", {}], [" com o clube criado e o Editor", store]]) {
    const A = carrega(RAIZ, ed, { store: st, troca: sorteioDeAntes }).TM.data.world();
    const B = nomeSt ? carrega(RAIZ, ed, { store: st }).TM.data.world() : MUNDO[ed];
    n += compara(`${ed}${nomeSt} × o sorteio de antes`, A, B);
    // o sorteio de antes era uniforme 168–196 / 62–92 (o teste testa o que diz: a troca pegou)
    const hs = Object.values(A.playersById).filter(p => !String(p.id).startsWith("vvd")).map(p => p.height);
    ok(Math.min(...hs) >= 168 && Math.max(...hs) <= 196, `${ed}: o "sorteio de antes" não é o uniforme 168–196`);
  }
  // o mundo só muda DE PROPÓSITO: a referência gravada (o CI não tem a main: o checkout é raso)
  let ref = null, reprovou = false;
  try { ref = JSON.parse(fs.readFileSync(REF_MUNDO, "utf8")); } catch (e) { ok(false, "sem a referência " + path.relative(RAIZ, REF_MUNDO) + " (gravar: --gravar-mundo)"); }
  if (ref) for (const ed of ["pro", "public"]) {
    const r = resumoMundo(MUNDO[ed]), v = ref.edicoes[ed], m = mudou(v, r);
    if (r.sha256 === v.sha256 && r.jogadores === v.jogadores && r.clubes === v.clubes) continue;
    reprovou = true;
    ok(false, `${ed}: o mundo mudou (${v.jogadores} → ${r.jogadores} jogadores) em ${m.length} parte(s): ${m.slice(0, 12).join(", ")}${m.length > 12 ? "…" : ""}`);
  }
  if (reprovou) ok(false, "se foi de propósito (um jogador corrigido, um elenco novo, o assets/fisico.js refeito ou a junção com outro PR que mexeu nele): node ferramentas/testar-fisico.mjs --gravar-mundo, e dizer no PR");
  nota(`${n} jogadores comparados com o sorteio de antes${ref && !reprovou ? `; as duas edições iguais à referência gravada (${ref.de})` : ""}`);
  // quem mudou, pelo nome: a pasta do --base ou, com a referência reprovada, a origin/main pelo git (só informa)
  let base = opt("--base", null), tmp = null;
  if (!base && reprovou) {
    try {
      const raizGit = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: RAIZ, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
      const rel = path.relative(raizGit, RAIZ);
      tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fisico-main-"));
      for (const d of ["js", "assets"]) fs.mkdirSync(path.join(tmp, d));
      for (const f of ["js/rng.js", "js/data.js", "js/viverde.js", "assets/fisico.js"]) fs.writeFileSync(path.join(tmp, f), execFileSync("git", ["show", `origin/main:${rel}/${f}`], { cwd: RAIZ, encoding: "utf8", maxBuffer: 64 << 20, stdio: ["ignore", "pipe", "ignore"] }));
      base = tmp;
    } catch (e) { base = null; }
  }
  if (base) for (const ed of ["pro", "public"]) {
    const M = carrega(base, ed, { fisico: fs.existsSync(path.join(base, "assets/fisico.js")) }).TM.data.world().playersById, A = MUNDO[ed].playersById, dif = [];
    for (const k of new Set([...Object.keys(M), ...Object.keys(A)])) if (JSON.stringify(M[k]) !== JSON.stringify(A[k])) dif.push(!M[k] ? `+ ${A[k].name}` : !A[k] ? `− ${M[k].name}` : M[k].name !== A[k].name ? `${M[k].name} → ${A[k].name}` : A[k].name);
    nota(`${ed} × ${tmp ? "a origin/main" : base}: ${dif.length ? `${dif.length} jogadores diferentes (${dif.slice(0, VERBOSO ? 60 : 8).join(", ")}${dif.length > 8 ? "…" : ""})` : "igual"}`);
  }
  if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
});

/* ======================================================== F7 ======================================================== */
bloco("F7", "o pedido do 3D leva a altura e o físico (look.height, look.build)", (ok, nota) => {
  const ctx = carrega(RAIZ, "pro", { tm3d: true });
  const W = ctx.TM.data.world(), c = W.clubs.find(x => x.leagueId === "br");
  const time = { club: c, name: c.name, players: c.playerIds.map(id => W.playersById[id]) };
  let t3 = null;
  try { t3 = ctx.TM.tm3d.time3d(time); } catch (e) { ok(false, "time3d: " + e.message); return; }
  let n = 0;
  for (const j of t3.players) {
    const p = W.playersById[j.tmId];
    ok(Math.abs(j.look.height - p.height / 100) < 1e-9, `${p.name}: look.height ${j.look.height} ≠ ${p.height / 100}`);
    const b = Math.max(0, Math.min(1, (imc(p) - 20) / 6));
    ok(Math.abs(j.look.build - b) < 1e-9, `${p.name}: look.build ${j.look.build} ≠ ${b}`);
    n++;
  }
  ok(n >= 11, `só ${n} jogadores no time do 3D`);
  nota(`${c.name}: ${n} jogadores, altura ${Math.min(...t3.players.map(j => j.look.height))}–${Math.max(...t3.players.map(j => j.look.height))} m`);
});

console.log(falhas ? `${falhas} bloco(s) reprovado(s)` : "tudo certo");
process.exit(falhas ? 1 : 0);
