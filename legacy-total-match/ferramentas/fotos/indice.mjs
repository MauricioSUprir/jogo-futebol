#!/usr/bin/env node
/* O índice das fotos reais (assets/photo-index.js), a partir dos arquivos das pastas (23/12): o TM só pede a imagem que existe.
   Formato 2 (metade do tamanho com as mesmas fotos: 217 → 105 KB, 58 → 45 KB com gzip): os jogadores agrupados pela chave do clube ("<liga>-<clube>" → "nome nome
   …") e as outras pastas como uma lista de nomes sem a extensão. O próprio arquivo abre as listas ao carregar, e
   window.TM_PHOTO_INDEX fica como sempre foi: { jogadores: { "<liga>-<clube>__<nome>.jpg": 1, … }, estadios, clubes, selecoes,
   uniformes, treinadores, avatares: <quantos> } — quem lê (placeholders.js hasPhoto, social.js) não muda.
   Uso: node ferramentas/fotos/indice.mjs [--raiz <pasta do TM>] [--conferir]   (--conferir: só diz se o índice está em dia) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const i0 = args.indexOf("--raiz");
const RAIZ = path.resolve(i0 >= 0 ? args[i0 + 1] : path.join(path.dirname(fileURLToPath(import.meta.url)), "../.."));
const A = f => path.join(RAIZ, "assets", f);
const nomes = (pasta, ext) => (fs.existsSync(A(pasta)) ? fs.readdirSync(A(pasta)).filter(f => f.endsWith(ext)).map(f => f.slice(0, -ext.length)).sort() : []);

const clubes = {};
for (const n of nomes("jogadores", ".jpg")) {
  const p = n.indexOf("__");
  if (p < 0 || /\s/.test(n)) throw new Error("nome de foto fora do padrão: " + n);
  (clubes[n.slice(0, p)] ??= []).push(n.slice(p + 2));
}
const lista = (pasta, ext) => JSON.stringify(nomes(pasta, ext).join(" "));
const txt = `/* Total Match — o índice das fotos reais de assets/ (gerado por ferramentas/fotos/indice.mjs; não editar à mão). As listas
   abrem ao carregar: window.TM_PHOTO_INDEX = { <pasta>: { "<arquivo>": 1 } } (placeholders.js hasPhoto). */
window.TM_PHOTO_INDEX = (function (J) {
  function abre(s, ext) { var o = {}; if (s) s.split(" ").forEach(function (n) { o[n + ext] = 1; }); return o; }
  var j = {};
  Object.keys(J).forEach(function (c) { J[c].split(" ").forEach(function (n) { j[c + "__" + n + ".jpg"] = 1; }); });
  return { jogadores: j,
    estadios: abre(${lista("estadios", ".jpg")}, ".jpg"),
    clubes: abre(${lista("clubes", ".png")}, ".png"),
    selecoes: abre(${lista("selecoes", ".png")}, ".png"),
    uniformes: abre(${lista("uniformes", ".png")}, ".png"),
    treinadores: abre(${lista("treinadores", ".jpg")}, ".jpg"),
    avatares: ${nomes("avatares", ".jpg").length} };
})({
${Object.keys(clubes).sort().map(c => `${JSON.stringify(c)}:${JSON.stringify(clubes[c].join(" "))}`).join(",\n")}
});
`;
const arq = A("photo-index.js");
if (args.includes("--conferir")) {
  const ok = fs.readFileSync(arq, "utf8") === txt;
  console.log(ok ? "photo-index.js em dia" : "photo-index.js DIFERENTE das pastas: rode node ferramentas/fotos/indice.mjs");
  process.exit(ok ? 0 : 1);
}
fs.writeFileSync(arq, txt);
console.log(`photo-index.js: ${Object.values(clubes).reduce((s, v) => s + v.length, 0)} fotos de jogadores em ${Object.keys(clubes).length} clubes; ${Buffer.byteLength(txt)} bytes`);
