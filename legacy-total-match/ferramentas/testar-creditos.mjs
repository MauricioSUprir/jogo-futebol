#!/usr/bin/env node
/* Os créditos das fotos (item 144 da FILA do GOLAÇO, 11/12): toda foto de pessoa que o TM mostra tem a linha dela em
   assets/CREDITOS-imagens.md — o autor, a licença livre e a página do arquivo no Wikimedia Commons (e, nos jogadores, o item do
   Wikidata que confirma a identidade) — e nenhuma linha fica sem a foto. Antes (a main ae038099) 28 fotos de jogadores não
   tinham linha: os jogadores tinham trocado de clube no js/data.js e as fotos, de nome; as linhas ficaram com o nome de antes
   (28 linhas órfãs). Duas delas eram de OUTRA pessoa (o "André Luis, born 1994" no lugar do André Luis de 1997 do Mirassol; o
   diplomata Mauro Méndez num pedido de passaporte no lugar do atacante do Tigre) e saíram; a do Santiago Bueno era de outro
   arquivo (a P18 dele, não a foto de treino com o Jhon Arias que a linha dava). Em Node, sem rede (< 1 s):
     K1 cada foto de jogador (assets/jogadores/*.jpg) tem UMA linha na seção "Jogadores"
     K2 nenhuma linha de jogador sem a foto
     K3 a linha de cada jogador completa: o jogador (nome, liga/clube), o autor, a licença livre (CC0, CC BY, CC BY-SA, domínio
        público e as livres que o Commons aceita: GFDL, "Attribution", "Copyrighted free use") e a página do arquivo no Commons;
        o item do Wikidata (a identidade) fica informativo: 18 linhas antigas não o têm (jogadores sem item ou não achados)
     K4 o índice de fotos (assets/photo-index.js, "jogadores") = os arquivos da pasta (o TM só pede foto que existe)
     K5 as cores tiradas das fotos (assets/cores-jogadores.json, o 3D da edição pro) só de quem tem a foto
     K6 técnicos (assets/treinadores) e avatares (assets/avatares): cada arquivo com a linha e cada linha com o arquivo
     K7 os estádios dos clubes (assets/estadios/<liga>-<clube>.jpg): cada arquivo com a linha e cada linha com o arquivo
     K8 (item 146) os fundos do menu (st-<número>.jpg, fotos do Pexels): cada arquivo com a linha — o autor, a licença e a página
        da foto no Pexels com o MESMO número do arquivo — e cada linha com o arquivo (antes: 10 de 10 sem linha)
   Uso: node ferramentas/testar-creditos.mjs [--raiz <pasta do TM>] [-v] */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const opt = (n, p) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] ? args[i + 1] : p; };
const RAIZ = path.resolve(opt("--raiz", path.join(path.dirname(fileURLToPath(import.meta.url)), "..")));
const VERBOSO = args.includes("-v");
const A = f => path.join(RAIZ, "assets", f);

const linhas = [["item", "medido", "meta", ""]];
let falhas = 0;
const reg = (nome, medido, meta, ok) => { linhas.push([nome, medido, meta, ok ? "PASSOU" : "REPROVOU"]); if (!ok) falhas++; };
const ex = (l, n = 4) => (l.length ? ` (ex.: ${l.slice(0, n).join(", ")}${l.length > n ? ", …" : ""})` : "");

// ------------------------------------------------------------------------------ as linhas por seção
const secoes = {};
let sec = null;
for (const l of fs.readFileSync(A("CREDITOS-imagens.md"), "utf8").split("\n")) {
  if (l.startsWith("## ")) { sec = l.slice(3).trim(); continue; }
  const m = l.match(/^- `([^`]+)`/);
  if (m && sec) (secoes[sec] ??= []).push({ arq: m[1], linha: l });
}
const daSecao = prefixo => Object.entries(secoes).filter(([s]) => s.startsWith(prefixo)).flatMap(([, v]) => v);
const pasta = (p, ext = /\.(jpe?g|png|webp)$/i) => (fs.existsSync(A(p)) ? fs.readdirSync(A(p)).filter(f => ext.test(f)).sort() : []);
const repetidas = l => { const c = {}; for (const x of l) c[x.arq] = (c[x.arq] ?? 0) + 1; return Object.keys(c).filter(k => c[k] > 1); };

// ------------------------------------------------------------------------------ K1–K3 jogadores
const fotos = pasta("jogadores");
const J = daSecao("Jogadores");
const comLinha = new Set(J.map(x => x.arq));
const semLinha = fotos.filter(f => !comLinha.has(f));
const conjFotos = new Set(fotos);
const orfas = J.filter(x => !conjFotos.has(x.arq)).map(x => x.arq);
const rep = repetidas(J);
reg("K1 cada foto de jogador (assets/jogadores) tem a linha de crédito (seção Jogadores)", `${semLinha.length} de ${fotos.length} sem linha${ex(semLinha)}; repetidas ${rep.length}${ex(rep)}`,
  "0 · 0", fotos.length > 0 && semLinha.length === 0 && rep.length === 0);
reg("K2 nenhuma linha de jogador sem a foto", `${orfas.length} de ${J.length}${ex(orfas)}`, "0", J.length > 0 && orfas.length === 0);
// a licença: as livres (o Commons só aceita livres; as novas só CC0, CC BY, CC BY-SA e domínio público)
const LIVRE = /^(CC0|CC BY(-SA)? [0-9]\.[0-9]( [a-zA-Z]{2})?|Public domain|PDM-owner|GFDL( 1\.[0-9])?|Attribution|Copyrighted free use)$/;
const incompletas = [], semIdentidade = [];
const licencas = {};
for (const x of J) {
  const p = x.linha.split(" — ");
  const lic = (p[2] ?? "").trim();
  licencas[lic] = (licencas[lic] ?? 0) + 1;
  const falta = [];
  if (!/^- `[^`]+` \([^,]+, [a-z0-9]+\/[^)]+\)$/.test(p[0] ?? "")) falta.push("jogador");
  if (!(p[1] ?? "").trim()) falta.push("autor");
  if (!LIVRE.test(lic)) falta.push(`licença "${lic}"`);
  if (!/^https:\/\/commons\.wikimedia\.org\/wiki\/File(:|%3A)\S+$/.test((p[3] ?? "").trim())) falta.push("página no Commons");
  if (!/identidade: https:\/\/www\.wikidata\.org\/wiki\/Q\d+/.test(x.linha)) semIdentidade.push(x.arq);
  if (falta.length) incompletas.push(`${x.arq}: ${falta.join(", ")}`);
}
reg("K3 a linha de cada jogador completa: jogador (nome, liga/clube), autor, licença livre, página no Commons (informativo: sem o item do Wikidata)",
  `${incompletas.length} de ${J.length} incompletas${ex(incompletas, 3)} (sem o item do Wikidata: ${semIdentidade.length})`, "0", J.length > 0 && incompletas.length === 0);
if (VERBOSO) console.log("licenças:", Object.entries(licencas).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(" · "));

// ------------------------------------------------------------------------------ K4 o índice de fotos · K5 as cores
{
  // o arquivo abre as listas ao carregar (ferramentas/fotos/indice.mjs): roda num vm e olha o objeto que a página recebe
  let idx = null;
  try { const ctx = {}; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(fs.readFileSync(A("photo-index.js"), "utf8"), ctx); idx = ctx.TM_PHOTO_INDEX ?? null; } catch { /* ilegível */ }
  const ij = idx ? Object.keys(idx.jogadores ?? {}) : [];
  const semArq = ij.filter(k => !conjFotos.has(k)), semIdx = fotos.filter(f => !(idx?.jogadores ?? {})[f]);
  reg("K4 o índice de fotos (photo-index.js, jogadores) = os arquivos da pasta", `${idx ? "" : "índice ilegível; "}no índice sem arquivo ${semArq.length}${ex(semArq)} · arquivo sem índice ${semIdx.length}${ex(semIdx)}`,
    "0 · 0", !!idx && semArq.length === 0 && semIdx.length === 0);
}
{
  const c = JSON.parse(fs.readFileSync(A("cores-jogadores.json"), "utf8"));
  const sem = [];
  for (const [clube, js] of Object.entries(c.clubes ?? {})) for (const j of Object.keys(js)) if (!conjFotos.has(`${clube}__${j}.jpg`)) sem.push(`${clube}__${j}`);
  reg("K5 as cores tiradas das fotos (cores-jogadores.json) só de quem tem a foto", `${sem.length} sem a foto${ex(sem)}`, "0", !!c.clubes && sem.length === 0);
}

// ------------------------------------------------------------------------------ K6 técnicos e avatares · K7 estádios
for (const [nome, sp, p, pref] of [["técnicos", "Técnicos", "treinadores", ""], ["avatares", "Avatares", "avatares", "avatares/"]]) {
  const arqs = pasta(p).map(f => pref + f), L = daSecao(sp), cl = new Set(L.map(x => x.arq)), ca = new Set(arqs);
  const sl = arqs.filter(f => !cl.has(f)), sa = L.filter(x => !ca.has(x.arq)).map(x => x.arq);
  reg(`K6 ${nome} (assets/${p}): cada arquivo com a linha e cada linha com o arquivo`, `${arqs.length} arquivos; sem linha ${sl.length}${ex(sl)} · linha sem arquivo ${sa.length}${ex(sa)}`,
    "0 · 0", arqs.length > 0 && sl.length === 0 && sa.length === 0);
}
{
  const todos = pasta("estadios"), fundos = todos.filter(f => /^st-\d+\./.test(f)), arqs = todos.filter(f => !fundos.includes(f));
  const L = daSecao("Estádios"), cl = new Set(L.map(x => x.arq)), ca = new Set(todos);
  const sl = arqs.filter(f => !cl.has(f)), sa = L.filter(x => !ca.has(x.arq)).map(x => x.arq);
  const fundosSem = fundos.filter(f => !cl.has(f));
  reg("K7 os estádios dos clubes (assets/estadios/<liga>-<clube>.jpg): cada arquivo com a linha e cada linha com o arquivo",
    `${arqs.length} arquivos; sem linha ${sl.length}${ex(sl)} · linha sem arquivo ${sa.length}${ex(sa)}`,
    "0 · 0", arqs.length > 0 && sl.length === 0 && sa.length === 0);
  // K8: a linha do fundo com o autor (o 2º campo), "Licença do Pexels" e a página da foto com o número do arquivo
  const lf = new Map(L.filter(x => /^st-\d+\./.test(x.arq)).map(x => [x.arq, x.linha]));
  const ruins = fundos.filter(f => lf.has(f)).filter(f => {
    const num = f.match(/^st-(\d+)\./)[1], c = lf.get(f).split(" — ");
    return !(c.length >= 4 && c[1].trim() && /Licença do Pexels/.test(c[2]) && new RegExp(`^https://www\\.pexels\\.com/photo/[^ ]*-${num}/$`).test(c[3].trim()));
  });
  reg("K8 os fundos do menu (assets/estadios/st-<número>.jpg, Pexels): cada arquivo com a linha completa (autor, licença, a página com o mesmo número)",
    `${fundos.length} arquivos; sem linha ${fundosSem.length}${ex(fundosSem)} · linha incompleta ${ruins.length}${ex(ruins)}`,
    "0 · 0", fundos.length > 0 && fundosSem.length === 0 && ruins.length === 0);
}

// ------------------------------------------------------------------------------ saída
const larg = linhas[0].map((_, c) => Math.max(...linhas.map(l => String(l[c]).length)));
console.log(linhas.map(l => l.map((x, c) => String(x).padEnd(larg[c])).join(" | ")).join("\n"));
console.log(falhas ? `\ntestar-creditos: REPROVOU (${falhas})` : "\ntestar-creditos: PASSOU");
process.exit(falhas ? 1 : 0);
