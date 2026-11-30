#!/usr/bin/env node
/* Físico real (1/3): a lista dos jogadores REAIS do mundo da edição pro (os do PRO_SQUADS do js/data.js), com a chave do
   dado (a mesma da foto: "<liga>-<clube>__<nome>", os dois pelo slug do placeholders.js) e o QID do Wikidata que os
   créditos das fotos (assets/CREDITOS-imagens.md) já conferiram.
   Uso: node ferramentas/fisico/listar.mjs <pasta de trabalho>   → <pasta>/jogadores-pro.json
   (o resto: python3 ferramentas/fisico/buscar.py <pasta> e python3 ferramentas/fisico/gerar.py <pasta>; README.md) */
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const TRAB = process.argv[2];
if (!TRAB) { console.error("uso: node ferramentas/fisico/listar.mjs <pasta de trabalho>"); process.exit(2); }
fs.mkdirSync(TRAB, { recursive: true });

// o PRO_SQUADS (privado no data.js): o objeto literal tirado do texto
const src = fs.readFileSync(path.join(RAIZ, "js/data.js"), "utf8").split("\n");
const ini = src.findIndex(l => l.startsWith("  var PRO_SQUADS = {"));
let fim = ini + 1; while (!src[fim].startsWith("  };")) fim++;
const PRO = vm.runInNewContext("(" + src.slice(ini, fim + 1).join("\n").replace("  var PRO_SQUADS = ", "").replace(/;\s*$/, "") + ")");

// o mundo pro, como o TM o gera (o data.js num vm com um TM.storage falso)
const ctx = { console, Math, Date, JSON, Promise, setTimeout, clearTimeout };
ctx.window = ctx; vm.createContext(ctx);
ctx.TM = { storage: { edition: () => "pro", read: (k, f) => f, write: () => true, remove: () => {}, readRaw: () => null,
  writeRaw: () => true, removeRaw: () => {}, suUnlocked: () => false, settings: () => ({}) } };
for (const f of ["js/rng.js", "js/data.js"]) vm.runInContext(fs.readFileSync(path.join(RAIZ, f), "utf8"), ctx, { filename: f });
const W = ctx.TM.data.world();

const slug = n => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase();
// os QIDs dos créditos das fotos (a identidade conferida na pesquisa das fotos)
const QID = {};
for (const l of fs.readFileSync(path.join(RAIZ, "assets/CREDITOS-imagens.md"), "utf8").split("\n")) {
  const m = l.match(/^- `([a-z0-9-]+__[a-z0-9-]+)\.jpg`.*wikidata\.org\/wiki\/(Q\d+)/);
  if (m) QID[m[1]] = m[2];
}
const out = [];
for (const c of W.clubs) {
  const sq = PRO[c.leagueId + "/" + c.name] || PRO[c.name];
  for (const id of c.playerIds) {
    const p = W.playersById[id];
    const ent = sq ? sq.find(x => x.n === p.name) : null;
    const chave = c.leagueId + "-" + slug(c.name) + "__" + slug(p.name);
    const o = { id, chave, nome: p.name, clube: c.name, liga: c.leagueId, idade: p.age, pos: p.pos, pos2: p.pos2,
      natEn: ent ? ent.nat || null : null, real: !!ent };
    if (ent && QID[chave]) o.qid = QID[chave];
    out.push(o);
  }
}
fs.writeFileSync(path.join(TRAB, "jogadores-pro.json"), JSON.stringify(out));
const reais = out.filter(x => x.real);
console.log(`jogadores no mundo pro: ${out.length}; reais (PRO_SQUADS): ${reais.length}; com o QID dos créditos: ${reais.filter(x => x.qid).length}`);
