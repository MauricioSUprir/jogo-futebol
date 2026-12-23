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
   As fotos que faltavam (23/12; as fotos novas e as erradas que saíram: ferramentas/fotos/):
     K9 o autor de VERDADE em toda linha de imagem (antes, na 8803d5e9: 252 sem ele — o CSS do modelo Creator, "autor no Commons",
        "ver página", "-", "Unknown author" repetido, só um endereço; e 4 linhas quebradas ao meio), a licença livre e a página do
        arquivo também nos técnicos, nos estádios e nos avatares
     K10 todo clube e toda seleção da edição pro com o escudo e todo clube com a foto do estádio, ou com o motivo escrito em
        ferramentas/dados/imagens-faltando.json (antes: 6 clubes e 2 seleções sem escudo, 38 clubes sem estádio)
     K11 todo jogador de nível ≥ 78 com foto, ou na mesma lista com o motivo, e o piso de fotos de cada liga (antes: 108 sem foto)
     K12 as fotos dos jogadores em JPEG quadrado de 220 px, como o enquadramento do TM e do 3D espera (5 antigas têm 200)
     K13 a mesma página do Commons para duas PESSOAS (itens diferentes do Wikidata) só nas fotos do time inteiro da mesma lista: era
        assim que o Marcelo Flores tinha a cara do Jayden Nelson
     K15 a nitidez do ROSTO de cada foto de jogador (dados/nitidez-fotos.json, medida pelo ferramentas/fotos/nitidez.py): toda foto com a
        medida em dia (o sha1 dela) e a nota no limite ou acima, ou olhada uma a uma (antes, em 23/12: 35 fotos novas em que não dava
        para dizer quem era e 667 antigas nunca olhadas, com 26 de costas ou irreconhecíveis)
     K16 nenhuma foto que já saiu (dados/fotos-recusadas.json: outra pessoa, outro estádio, licença sem prova) de volta para a mesma
        pessoa ou o mesmo clube, também pelo original de um recorte (em 23/12 duas voltaram: a do Oppegård, com o rosto de outro
        jogador, que a foto do item dele no Wikidata traz de novo, e a do estádio do FUS Rabat, que é o do Union Touarga)
     K17 nenhuma foto cujo título no Commons cita OUTRO jogador do TM sem a conferência escrita (dados/fotos-dois-nomes.json): nas
        fotos com duas pessoas o recorte pegava a errada — o Barry Bannan no lugar do Alebiosu, o Adam Idah no do Mkrtchyan, o
        Rodrigo Muniz no do André, o Séamus Coleman no do Ebosele
     K14 todo fundo de estádio (st-<número>.jpg) que o jogo pede existe na pasta (antes: 1 dos 10 do clube sem foto dava 404)
   Uso: node ferramentas/testar-creditos.mjs [--raiz <pasta do TM>] [-v] */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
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
  // K14: todo st-<número> que o jogo pede (a lista do placeholders.js e a do social.js) existe na pasta
  const pede = ["js/placeholders.js", "js/social.js"].flatMap(a => {
    const t = fs.readFileSync(path.join(RAIZ, a), "utf8"), pool = (t.match(/STADIUM_POOL = \[([^\]]*)\]/) ?? [])[1] ?? "";
    return [...(pool.match(/\d+/g) ?? []).map(n => `st-${n}.jpg`), ...(t.match(/st-\d+\.jpg/g) ?? [])];
  });
  const naoHa = [...new Set(pede)].filter(f => !fundos.includes(f));
  reg("K14 todo fundo de estádio que o jogo pede (placeholders.js STADIUM_POOL e social.js) existe na pasta", `${pede.length} pedidos; sem o arquivo ${naoHa.length}${ex(naoHa)}`, "0", pede.length > 10 && naoHa.length === 0);
}

// ------------------------------------------------------------------------------ K9 o autor, a licença e a página em toda linha de imagem
{
  const RUIM = /mw-parser|[{}<>]|&(amp|lt|gt|quot|nbsp|#\d+);|autor no commons|n[aã]o informad|ver p[aá]gina|unknown|^-?\??$|^https?:\/\/\S+$|is licensed|creative commons|^(.{4,60}?)\s*\2$/i;
  const mal = [], sem = [];
  let tot = 0;
  for (const [s, L] of Object.entries(secoes)) {
    if (/^(Interface|Dados)/.test(s)) continue;
    for (const x of L) {
      if (/^st-\d+\./.test(x.arq)) continue;                          // os do Pexels: K8
      tot++;
      const p = x.linha.split(" — ").map(t => t.trim());
      if (p.length < 2 || RUIM.test(p[1]) || p[1].length > 120) mal.push(`${x.arq}: "${(p[1] ?? "").slice(0, 40)}"`);
      if (!LIVRE.test(p[2] ?? "") || !/^https:\/\/commons\.wikimedia\.org\/wiki\/File(:|%3A)\S+$/.test(p[3] ?? "")) sem.push(x.arq);
    }
  }
  reg("K9 o autor de verdade em toda linha de imagem, com a licença livre e a página do arquivo no Commons",
    `sem o autor ${mal.length} de ${tot}${ex(mal, 3)} · sem a licença ou a página ${sem.length}${ex(sem, 3)}`, "0 · 0", tot > 0 && mal.length === 0 && sem.length === 0);
}

// ------------------------------------------------------------------------------ K10–K13 as imagens da edição pro e o que falta de propósito
{
  const F = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "dados", "imagens-faltando.json"), "utf8"));
  const ctx = { console, Math, Date, JSON, Promise, setTimeout, clearTimeout, Uint32Array };
  ctx.window = ctx; vm.createContext(ctx);
  ctx.TM = { storage: { edition: () => "pro", read: (k, f) => f, write: () => true, remove() {}, readRaw: () => null, writeRaw: () => true, removeRaw() {}, suUnlocked: () => true, settings: () => ({ realism: 4 }) } };
  for (const f of ["assets/photo-index.js", "js/rng.js", "js/data.js"]) vm.runInContext(fs.readFileSync(path.join(RAIZ, f), "utf8"), ctx, { filename: f });
  const W = ctx.TM.data.world(), I = ctx.TM_PHOTO_INDEX;
  const slug = n => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase();
  const kc = c => `${c.homeLeagueId || c.leagueId}-${slug(c.name)}`;
  // o que falta sem estar na lista · o que está na lista e não falta mais (a lista fica em dia)
  const confere = (falta, lista) => { const f = new Set(falta); return [falta.filter(k => !lista[k]), Object.keys(lista).filter(k => !f.has(k))]; };
  const [ce, cv] = confere(W.clubs.map(kc).filter(k => !I.clubes[k + ".png"]), F.escudos);
  const nac = ctx.TM.data.nations ? ctx.TM.data.nations() : W.nations;
  const [se, sv] = confere((Array.isArray(nac) ? nac : Object.values(nac)).map(n => slug(n.key || n.name)).filter(k => !I.selecoes[k + ".png"]), F.selecoes);
  const [ee, ev] = confere(W.clubs.map(kc).filter(k => !I.estadios[k + ".jpg"]), F.estadios);
  reg("K10 todo clube com o escudo e a foto do estádio e toda seleção com o escudo, ou o motivo escrito (dados/imagens-faltando.json)",
    `escudos ${ce.length}${ex(ce)} · seleções ${se.length}${ex(se)} · estádios ${ee.length}${ex(ee)} · na lista sem faltar ${cv.length + sv.length + ev.length}${ex([...cv, ...sv, ...ev])}`,
    "0 · 0 · 0 · 0", W.clubs.length > 500 && ![ce, se, ee, cv, sv, ev].some(l => l.length));
  const alto = [], porLiga = {};
  for (const c of W.clubs) for (const id of c.playerIds) {
    const p = W.playersById[id], k = `${c.leagueId}-${slug(c.name)}__${slug(p.name)}`, tem = !!I.jogadores[k + ".jpg"];
    const o = porLiga[c.leagueId] ??= [0, 0]; o[1]++; if (tem) o[0]++;
    if (!tem && (p.overall ?? p.ov) >= 78) alto.push(k);
  }
  const [je, jv] = confere([...new Set(alto)], F.jogadores78);
  const baixo = Object.entries(F.pisoPorLiga).filter(([l, n]) => (porLiga[l]?.[0] ?? 0) < n).map(([l, n]) => `${l} ${porLiga[l]?.[0] ?? 0} < ${n}`);
  const com = Object.values(porLiga).reduce((a, o) => a + o[0], 0), tot = Object.values(porLiga).reduce((a, o) => a + o[1], 0);
  reg("K11 todo jogador de nível ≥ 78 com foto, ou o motivo escrito, e o piso de fotos de cada liga",
    `≥ 78 sem foto ${je.length}${ex(je)} · na lista sem faltar ${jv.length}${ex(jv)} · ligas abaixo do piso ${baixo.length}${ex(baixo)} (com foto: ${com} de ${tot})`,
    "0 · 0 · 0", !je.length && !jv.length && !baixo.length);
  if (VERBOSO) console.log("fotos por liga:", Object.entries(porLiga).map(([l, o]) => `${l} ${o[0]}/${o[1]}`).join(" · "));

  // o tamanho pelo cabeçalho do JPEG (o SOF), sem decodificar
  const tamJpg = b => { let i = 2; while (i < b.length) { if (b[i] !== 0xff) return null; const m = b[i + 1]; if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); } return null; };
  const fora = fotos.filter(f => { const t = tamJpg(fs.readFileSync(A("jogadores/" + f))); return !t || t[0] !== t[1] || t[0] < 200 || t[0] > 220; });
  reg("K12 as fotos dos jogadores em JPEG quadrado de 220 px (≥ 200)", `${fora.length} fora${ex(fora)}`, "0", fotos.length > 0 && fora.length === 0);

  const porPagina = {};
  for (const x of J) {
    const u = decodeURIComponent((x.linha.match(/commons\.wikimedia\.org\/wiki\/File(?::|%3A)(\S+)/) ?? [])[1] ?? "").replace(/_/g, " "), q = (x.linha.match(/wikidata\.org\/wiki\/(Q\d+)/) ?? [])[1];
    if (u && q) (porPagina[u] ??= {})[q] = x.arq;
  }
  const dupla = Object.entries(porPagina).filter(([u, o]) => Object.keys(o).length > 1 && !F.fotosDoTime.includes(u)).map(([, o]) => Object.values(o).join(" = "));
  reg("K13 a mesma página do Commons para duas pessoas só nas fotos do time inteiro da lista", `${dupla.length}${ex(dupla, 3)}`, "0", dupla.length === 0);

  // K16: a mesma foto pelo nome do arquivo sem o "(cropped…)" (o original de um recorte recusado é a mesma foto)
  const R = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "dados", "fotos-recusadas.json"), "utf8")).fotos;
  const nu = t => t.normalize("NFC").replace(/_/g, " ").replace(/\s*\(cropped[^)]*\)/gi, "").replace(/\.[a-z]+$/i, "").toLowerCase().trim();
  const fora16 = new Map(Object.entries(R).map(([q, o]) => [q, new Set(Object.keys(o).map(nu))])), voltou = [];
  for (const L of Object.values(secoes)) for (const x of L) {
    const todo = x.arq.replace(/\.[a-z]+$/i, ""), quem = fora16.has(todo) ? todo : todo.split("__").pop(), t = (x.linha.match(/commons\.wikimedia\.org\/wiki\/File(?::|%3A)(\S+)/) ?? [])[1];
    if (t && fora16.get(quem)?.has(nu(decodeURIComponent(t)))) voltou.push(x.arq);
  }
  reg("K16 nenhuma foto que já saiu por erro de volta para a mesma pessoa ou o mesmo clube (dados/fotos-recusadas.json)",
    `${voltou.length}${ex(voltou)} (recusadas: ${Object.values(R).reduce((a, o) => a + Object.keys(o).length, 0)})`, "0", fora16.size > 0 && voltou.length === 0);

  // K15: a medida é da imagem (OpenCV, fora daqui); aqui só se confere que ela é DESTA foto e que ninguém ficou por olhar
  const N = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "dados", "nitidez-fotos.json"), "utf8")), med = {};
  for (const [c, t] of Object.entries(N.medidas)) { const v = t.split(" "); for (let i = 0; i < v.length; i += 3) med[`${c}__${v[i]}`] = [v[i + 1], +v[i + 2]]; }
  const vistas = new Set(N.olhadas), semMedida = [], borradas = [];
  for (const f of fotos) {
    const k = f.slice(0, -4), sha = createHash("sha1").update(fs.readFileSync(A("jogadores/" + f))).digest("hex").slice(0, 8);
    if (med[k]?.[0] !== sha) semMedida.push(k); else if (!(med[k][1] >= N.limite) && !vistas.has(k)) borradas.push(k);
  }
  reg("K15 a nitidez do rosto: toda foto medida (ferramentas/fotos/nitidez.py) e nenhuma abaixo do limite sem ter sido olhada",
    `sem a medida desta foto ${semMedida.length}${ex(semMedida)} · abaixo de ${N.limite} sem olhar ${borradas.length}${ex(borradas)} · (olhadas uma a uma ${N.olhadas.length})`,
    "0 · 0", fotos.length > 0 && !semMedida.length && !borradas.length);

  // K17: o título inteiro contra os nomes de todos os jogadores da edição pro; quem divide um pedaço do nome com o dono não conta
  const sa = s => s.replace(/[øØ]/g, "o").replace(/[łŁ]/g, "l").replace(/[đĐðÐ]/g, "d").replace(/ı/g, "i").replace(/[æÆ]/g, "ae").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const nomes = new Set(Object.values(W.playersById).map(p => sa(p.name)).filter(n => n.length >= 9 && n.includes(" ")));
  const D = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "dados", "fotos-dois-nomes.json"), "utf8")).fotos, outro = [], usadas = new Set();
  for (const x of J) {
    const t = decodeURIComponent((x.linha.match(/commons\.wikimedia\.org\/wiki\/File(?::|%3A)(\S+)/) ?? [])[1] ?? "").replace(/_/g, " "), k = x.arq.slice(0, -4);
    const dono = new Set(sa((x.linha.match(/^- `[^`]+` \(([^,]+)/) ?? [])[1] ?? "").split(" ").filter(p => p.length >= 3)), pal = sa(t).split(" ");
    let cita = null;
    for (let i = 0; i < pal.length && !cita; i++) for (let n = 2; n <= 4 && !cita; n++) { const s = pal.slice(i, i + n); if (s.length === n && nomes.has(s.join(" ")) && !s.some(p => dono.has(p))) cita = s.join(" "); }
    if (!cita) continue;
    if (D[k]?.titulo === t) usadas.add(k); else outro.push(`${k} (${cita})`);
  }
  const sobra = Object.keys(D).filter(k => !usadas.has(k));
  reg("K17 nenhuma foto com o nome de outro jogador do TM no título sem a conferência escrita (dados/fotos-dois-nomes.json)",
    `${outro.length}${ex(outro)} · na lista sem precisar ${sobra.length}${ex(sobra)} (conferidas ${usadas.size})`, "0 · 0", !outro.length && !sobra.length);
}

// ------------------------------------------------------------------------------ saída
const larg = linhas[0].map((_, c) => Math.max(...linhas.map(l => String(l[c]).length)));
console.log(linhas.map(l => l.map((x, c) => String(x).padEnd(larg[c])).join(" | ")).join("\n"));
console.log(falhas ? `\ntestar-creditos: REPROVOU (${falhas})` : "\ntestar-creditos: PASSOU");
process.exit(falhas ? 1 : 0);
