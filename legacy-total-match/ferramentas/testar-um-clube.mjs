#!/usr/bin/env node
/* Cada jogador num clube só (item 154, 23/12): os elencos reais vêm da página de cada clube, e quem foi emprestado ou vendido
   aparecia nos dois (Vicario no Tottenham e na Juventus, Drăgușin, Kalvin Phillips, El Karouani…). No js/data.js, a linha do
   clube em que ele não está mais leva x: "<liga>/<clube atual>": gasta os mesmos sorteios e o mesmo id, e o jogador fica fora do
   mundo, à parte em W.repetidos. Em Node, sem rede:
     U1 nenhum item do Wikidata (o das linhas do assets/CREDITOS-imagens.md) em dois clubes do mundo da edição pro
     U2 ninguém com o mesmo nome, a mesma nação, o mesmo setor e a idade a até 1 ano em dois clubes, fora os homônimos conferidos em
        dados/homonimos.json (cada um com a prova); a lista em dia (sem quem não se repete mais)
     U3 cada x aponta para um clube que existe e que tem o jogador
     U4 os sorteios não mudam: sem os x (o mesmo data.js com eles tirados), todo o resto do mundo sai igual, jogador por jogador;
        a edição pública sai igual inteira; só mudam os clubes que perderam o repetido e as seleções
     U5 quem perdeu o repetido não fica com menos de 18 jogadores nem com menos de 2 goleiros
     U6 o id antigo ainda acha o jogador (TM.data.player: cartas do Ultimate, salas), e o Editor que o mudou o traz de volta
     U7 a carreira começada antes abre com os elencos como eram: a do Tottenham feita no mundo sem os x abre no de agora com os
        mesmos ids no elenco e na escalação e os clubes do mundo iguais; a começada agora não traz os repetidos de volta
     U8 a de antes e a de agora abertas uma depois da outra na mesma página: cada uma com os elencos dela
   Uso: node ferramentas/testar-um-clube.mjs [--raiz <pasta do TM>] [--listar] */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2), ir = args.indexOf("--raiz");
const RAIZ = path.resolve(ir >= 0 ? args[ir + 1] : path.join(AQUI, ".."));
const ler = f => fs.readFileSync(path.join(RAIZ, f), "utf8");
const DATA = ler("js/data.js"), SEM_X = DATA.replace(/^( {6}\{n:"[^\n]*),x:"[^"\n]+"\}(,?)$/gm, "$1}$2");

let falhas = 0;
const reg = (ok, nome, nota) => { console.log(`${ok ? "ok      " : "REPROVOU"} ${nome}${nota ? " — " + nota : ""}`); if (!ok) falhas++; };
const ex = (l, n = 6) => l.slice(0, n).join("; ") + (l.length > n ? `; … (${l.length})` : "");

function carrega(ed, { data = DATA, store = {}, carreira = false } = {}) {
  const ctx = { console, Math, Date, JSON, Promise, setTimeout, clearTimeout, Uint32Array };
  ctx.window = ctx; vm.createContext(ctx);
  const nada = () => {}, guarda = {};
  ctx.TM = {
    storage: { edition: () => ed, read: (k, f) => (k in store ? store[k] : f), write: () => true, remove: nada, readRaw: () => null, writeRaw: () => true, removeRaw: nada,
      suUnlocked: () => true, settings: () => ({ realism: 4 }), saveCoachCareer: nada, coachCareer: () => null },
    ui: { register: nada, go: nada, toast: nada, el: () => null }, notify: { push: nada }, guarda
  };
  for (const f of ["assets/fisico.js", "js/rng.js"]) vm.runInContext(ler(f), ctx, { filename: f });
  vm.runInContext(data, ctx, { filename: "js/data.js" });
  if (carreira) for (const f of ["js/engine.js", "js/tournament.js", "js/competitions.js"]) vm.runInContext(ler(f), ctx, { filename: f });
  return ctx.TM;
}
const S = JSON.stringify;
const PRO = carrega("pro"), D = PRO.data, W = D.world(), slug = D.fisico.slug;
const nomeClube = c => c.leagueId + "/" + c.name, noMundo = [];
for (const c of W.clubs) for (const id of c.playerIds) noMundo.push({ p: W.playersById[id], c, k: `${c.leagueId}-${slug(c.name)}__${slug(W.playersById[id].name)}` });

/* ---------- U1 */
{
  const item = {};
  for (const l of ler("assets/CREDITOS-imagens.md").split("\n")) {
    const m = l.match(/^- `([^`]+)\.jpg`/), q = l.match(/identidade: https:\/\/www\.wikidata\.org\/wiki\/(Q\d+)/);
    if (m && q) item[m[1]] = q[1];
  }
  const por = {};
  for (const x of noMundo) if (item[x.k]) (por[item[x.k]] ??= []).push(x);
  const dois = Object.entries(por).filter(([, v]) => new Set(v.map(x => x.p.id)).size > 1);
  reg(Object.keys(por).length > 5000 && !dois.length, "U1 nenhum item do Wikidata em dois clubes",
    `${Object.keys(por).length} itens; em dois clubes ${dois.length}${dois.length ? ": " + ex(dois.map(([, v]) => `${v[0].p.name} (${v.map(x => nomeClube(x.c)).join(" e ")})`)) : ""}`);
}
/* ---------- U2 */
{
  const H = JSON.parse(fs.readFileSync(path.join(AQUI, "dados", "homonimos.json"), "utf8")).homonimos;
  const fict = new Set(H._ficticios || []), g = {}, achados = {};
  for (const x of noMundo) if (!fict.has(nomeClube(x.c)) && !/^cb-/.test(x.p.id)) (g[[slug(x.p.name), x.p.nationId, x.p.pos].join("|")] ??= []).push(x);
  for (const [k, v] of Object.entries(g)) for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++)
    if (Math.abs(v[i].p.age - v[j].p.age) <= 1) achados[[k.split("|")[0], ...[nomeClube(v[i].c), nomeClube(v[j].c)].sort()].join("|")] = v[i].p.name;
  if (args.includes("--listar")) console.log(Object.keys(achados).join("\n"));
  const lista = Object.keys(H).filter(k => k !== "_ficticios"), novos = Object.keys(achados).filter(k => !H[k]), velhos = lista.filter(k => !achados[k]);
  reg(!novos.length && !velhos.length, "U2 o mesmo nome, nação, setor e idade (±1) em dois clubes só nos homônimos conferidos",
    `${Object.keys(achados).length} pares; fora da lista ${novos.length}${novos.length ? ": " + ex(novos) : ""} · na lista sem se repetir ${velhos.length}${velhos.length ? ": " + ex(velhos) : ""}`);
}
/* ---------- U3–U6 */
const REP = W.repetidos || {}, ids = Object.keys(REP);
{
  const marcas = (DATA.match(/,x:"[^"\n]+"\}/g) || []).length, ruins = [];
  for (const id of ids) {
    const r = REP[id], c = W.clubsById[r.p.clubId];
    if (!c || c.id === r.clubId || !c.playerIds.some(i => slug(W.playersById[i].name) === slug(r.p.name))) ruins.push(r.p.name);
  }
  reg(marcas > 0 && ids.length === marcas && !ruins.length, "U3 cada x aponta para o clube em que o jogador está", `${marcas} marcas, ${ids.length} repetidos; sem o jogador no clube de hoje ${ruins.length}${ruins.length ? ": " + ex(ruins) : ""}`);
}
{
  const A = carrega("pro", { data: SEM_X }).data.world(), perdeu = new Set(ids.map(i => REP[i].clubId)), novos = new Set(W.completados || []);
  const ka = Object.keys(A.playersById), sumiu = ka.filter(k => !W.playersById[k] && !REP[k]), mudou = ka.filter(k => W.playersById[k] && S(W.playersById[k]) !== S(A.playersById[k]));
  const aMais = Object.keys(W.playersById).filter(k => !A.playersById[k] && !novos.has(k));
  const clubes = A.clubs.filter((c, i) => S(c) !== S(W.clubs[i])).filter(c => !perdeu.has(c.id)).map(nomeClube);
  const P1 = carrega("public").data.world(), P2 = carrega("public", { data: SEM_X }).data.world();
  const pub = S(P1.playersById) === S(P2.playersById) && S(P1.clubs) === S(P2.clubs) && S(P1.nations) === S(P2.nations);
  reg(ids.length > 0 && !sumiu.length && !mudou.length && !aMais.length && !clubes.length && pub, "U4 o resto do mundo igual (os mesmos sorteios)",
    `${ka.length} jogadores; sumiram ${sumiu.length}, mudaram ${mudou.length}, a mais ${aMais.length}, clubes mudados sem perder ninguém ${clubes.length}; a pública ${pub ? "igual" : "MUDOU"}`);
  const curtos = W.clubs.filter(c => perdeu.has(c.id)).filter(c => c.playerIds.length < 18 || c.playerIds.filter(i => W.playersById[i].pos === "GK").length < 2).map(nomeClube);
  reg(perdeu.size > 0 && !curtos.length, "U5 quem perdeu o repetido tem 18 ou mais jogadores e 2 ou mais goleiros", `${perdeu.size} clubes, ${novos.size} da base para completar; curtos ${curtos.length}${curtos.length ? ": " + ex(curtos) : ""}`);
}
{
  const v = ids.find(i => REP[i].p.name === "Guglielmo Vicario") || ids[0], acha = ids.every(i => D.player(i) && D.player(i).id === i), dest = "br-0";
  const E = carrega("pro", { store: { edits: { moves: { [v]: dest }, players: { [v]: { overall: 91 } } } } }).data, w = E.world(), p = w.playersById[v];
  reg(ids.length > 0 && acha && !!p && p.clubId === dest && p.overall === 91 && w.clubsById[dest].playerIds.includes(v), "U6 o id antigo ainda acha o jogador; o Editor o traz de volta",
    `${ids.length} ids; ${REP[v]?.p.name ?? "—"} movido no Editor: ${p ? `${E.club(p.clubId).name}, nível ${p.overall}` : "sumiu"}`);
}
/* ---------- U7 */
{
  const sorte = Math.random; let semente = 1; const fixa = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  const velha = carrega("pro", { data: SEM_X, carreira: true }), alvo = REP[ids[0]] ? (W.clubs.find(c => c.name === "Tottenham") || W.clubsById[REP[ids[0]].clubId]).id : "en-5";
  let nota = "", ok = false;
  try {
    Math.random = fixa;
    const c1 = JSON.parse(S(velha.comp.newClubCareer(alvo, {}))); delete c1.umClubeSo;                  // a carreira gravada antes não tem a marca
    const nova = carrega("pro", { carreira: true }), antes = velha.data.world(), rep = c1.roster.filter(i => REP[i]);
    const c2 = nova.comp.migrateCareer(JSON.parse(S(c1))), w = nova.data.world();
    const el = c2.roster.join() === c1.roster.join() && c2.roster.every(i => w.playersById[i] && w.playersById[i].name === antes.playersById[i].name), esc = c2.lineup.starters.join() === c1.lineup.starters.join();
    const mundo = w.clubs.every((c, i) => c.playerIds.join() === antes.clubs[i].playerIds.join());
    const hoje = carrega("pro", { carreira: true }), c3 = JSON.parse(S(hoje.comp.newClubCareer(alvo, {}))), outra = carrega("pro", { carreira: true });
    outra.comp.migrateCareer(c3); const limpa = c3.umClubeSo === 1 && !outra.data.revividos() && !c3.roster.some(i => REP[i]);
    ok = rep.length > 0 && el && esc && mundo && limpa;
    nota = `${velha.data.club(alvo).name}: ${rep.map(i => REP[i].p.name).join(", ")} no elenco de antes; elenco ${el ? "igual" : "MUDOU"}, escalação ${esc ? "igual" : "MUDOU"}, clubes do mundo ${mundo ? "iguais" : "MUDARAM"}; a de agora ${limpa ? "sem repetidos" : "COM repetidos"}`;
  } catch (e) { nota = "exceção: " + (e && e.stack || e).toString().slice(0, 400); } finally { Math.random = sorte; }
  reg(ok, "U7 a carreira de antes abre com os mesmos jogadores, pelo id", nota);
}
/* ---------- U8 */
{
  const sorte = Math.random; let semente = 1; const fixa = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  let nota = "", ok = false;
  try {
    Math.random = fixa;
    const velha = carrega("pro", { data: SEM_X, carreira: true }), P = carrega("pro", { carreira: true }), alvo = W.clubsById[REP[ids[0]].clubId].id, C = P.comp, D8 = P.data;
    const antiga = JSON.parse(S(velha.comp.newClubCareer(alvo, {}))); delete antiga.umClubeSo;
    const nova = JSON.parse(S(C.newClubCareer(alvo, {}))), abre = c => { const k = C.migrateCareer(JSON.parse(S(c))); Object.assign(c, k); return D8.world(); };
    const tem = w => w.clubsById[alvo].playerIds.includes(ids[0]), v = [];
    for (const c of [nova, antiga, nova, antiga, antiga]) v.push(tem(abre(c)));
    ok = v.join() === "false,true,false,true,true"; nota = `a de agora, a de antes, a de agora, a de antes duas vezes: ${v.map(x => (x ? "com" : "sem")).join(", ")} o repetido`;
  } catch (e) { nota = "exceção: " + (e && e.stack || e).toString().slice(0, 400); } finally { Math.random = sorte; }
  reg(ok, "U8 trocar de carreira na mesma página: cada uma com os elencos dela", nota);
}
console.log(falhas ? `\ntestar-um-clube: REPROVOU (${falhas})` : "\ntestar-um-clube: PASSOU");
process.exit(falhas ? 1 : 0);
