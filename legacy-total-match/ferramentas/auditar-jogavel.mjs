/* Auditoria do "jogo jogável" (item 41 da FILA do GOLAÇO, categoria G; dono, 16/10: "o modo jogável 3D substituirá todos os modos
   simulação, e o jogo será um jogo jogável"). Lista TODA chamada de partida do Total Match (TM.matchview.play,
   TM.matchview.playShootout, TM.engine.simulate, TM.engine.shootout e as telas "pen-shootout" e "prorrogacao") e reprova a partida
   do USUÁRIO que não tem caminho 3D.
     node legacy-total-match/ferramentas/auditar-jogavel.mjs [--g1] [--lista] [--js <pasta js do TM>]
   Cada chamada achada no código tem de estar no REGISTRO abaixo (o arquivo, o contexto — a rota TM.ui.register ou a função nomeada
   mais de dentro — e a chamada), com o tipo:
     play       a partida do usuário pela tela de jogo do TM: o objeto do TM.matchview.play (as chaves pauseSide, assistir3d, sem3d e
                ja3d, lidas do código) passa pelo ofereceEm DE VERDADE do js/tm3d.js (o tm3d.js carregado num vm: o "Jogar" abre o 3D?).
                O sem3d com uma condição vale como o caminho 3D com ela falsa (a Partida de Base com < 11: a exceção escrita).
     proprio    a partida do usuário com o caminho 3D próprio (o Rumo ao Estrelato, as salas antigas, o Modo Leilão): a prova do
                registro (o módulo num vm, ou o código que liga o 3D).
     simulado   o resultado simulado ANTES do 3D, o que a tela mostra quando a pessoa escolhe "Simular partida" (a mesma rota/função
                tem de ter uma chamada play ou proprio que passa).
     ia         não é partida do usuário: as outras partidas da rodada, IA × IA, a resimulação do 2D, a reprodução do que ficou
                gravado.
     excecao    a partida do usuário sem 3D POR DECISÃO, com o motivo escrito (aparece na lista; não reprova).
     g1         a prorrogação e os pênaltis do TM depois do jogo (itens 36 e 37 da FILA: a frente G1). Enquanto a G1 não estiver na
                main: "ESPERANDO A G1" (aparece, não reprova). Com --g1 (ou G1_LIGADA = true, abaixo: quem juntar a G1 liga), reprovam
                até cada linha virar play/proprio com a prova dela.
   Reprova também: a chamada nova que não está no registro e a linha do registro que não acha mais a chamada. --lista mostra todas.
   Rápido (só leitura e um vm, < 1 s): roda no CI do TM (.github/workflows/tm-testes.yml). */
import fs from "fs";
import path from "path";
import vm from "vm";
import { fileURLToPath } from "url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const JS = path.resolve(opt("--js", path.join(AQUI, "../js")));
const LISTA = args.includes("--lista");
const ler = f => fs.readFileSync(path.join(JS, f), "utf8");

/* ---------------- 1. as chamadas, com o contexto (a rota ou a função nomeada mais de dentro) ---------------- */
const RX = /TM\.matchview\.play(?:Shootout)?\(|TM\.engine\.simulate\(|TM\.engine\.shootout\(|TM\.ui\.go\("(?:pen-shootout|prorrogacao)"/g;
const NOME_CHAMADA = s => s.startsWith("TM.matchview.playShootout") ? "playShootout" : s.startsWith("TM.matchview.play") ? "play"
  : s.startsWith("TM.engine.simulate") ? "simulate" : s.startsWith("TM.engine.shootout") ? "shootout" : /pen-shootout/.test(s) ? "pen-shootout" : "prorrogacao";
// uma passada pelo código que pula textos, comentários e expressões regulares e guarda, para cada "{", o rótulo do bloco que abre
// (a função nomeada ou a rota); devolve, para um índice, o rótulo mais de dentro
function escopos(src) {
  const pilha = [], marcas = [];   // marcas: [início, fim, rótulo]
  let i = 0, ultimoSig = "";
  const n = src.length;
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === "/" && d === "/") { const k = src.indexOf("\n", i); i = k < 0 ? n : k; continue; }
    if (c === "/" && d === "*") { const k = src.indexOf("*/", i + 2); i = k < 0 ? n : k + 2; continue; }
    if (c === '"' || c === "'" || c === "`") {
      let k = i + 1;
      while (k < n && src[k] !== c) { if (src[k] === "\\") k++; k++; }
      i = k + 1; ultimoSig = "a"; continue;
    }
    if (c === "/" && /[(,=:[!&|?{};+\-*%<>~^]|^$/.test(ultimoSig)) {
      // expressão regular
      let k = i + 1, classe = false;
      while (k < n && (src[k] !== "/" || classe) && src[k] !== "\n") { if (src[k] === "\\") k++; else if (src[k] === "[") classe = true; else if (src[k] === "]") classe = false; k++; }
      i = k + 1; ultimoSig = "a"; continue;
    }
    if (c === "{") {
      // o rótulo: "function nome(...) {" ou "TM.ui.register("rota", function (...) {" logo antes
      const antes = src.slice(Math.max(0, i - 400), i);
      let rot = null, m;
      if ((m = /TM\.ui\.register\("([^"]+)",\s*function\s*\([^)]*\)\s*$/.exec(antes))) rot = "rota:" + m[1];
      else if ((m = /function\s+([A-Za-z0-9_$]+)\s*\([^)]*\)\s*$/.exec(antes))) rot = "fn:" + m[1];
      pilha.push([i, rot]);
    } else if (c === "}") {
      const t = pilha.pop();
      if (t && t[1]) marcas.push([t[0], i, t[1]]);
    }
    if (!/\s/.test(c)) ultimoSig = c;
    i++;
  }
  return idx => { let mel = null; for (const [a, b, r] of marcas) if (a < idx && idx < b && (!mel || a > mel[0])) mel = [a, b, r]; return mel ? mel[2] : "topo"; };
}
// o 2º argumento (o objeto) de uma chamada TM.matchview.play(screen, { ... }): o texto entre as chaves, balanceado
function objetoDaChamada(src, idx) {
  const abre = src.indexOf("(", idx);
  const virg = src.indexOf(",", abre);
  let k = virg + 1;
  while (/\s/.test(src[k])) k++;
  if (src[k] !== "{") return null;
  let prof = 0, j = k;
  for (; j < src.length; j++) {
    const c = src[j];
    if (c === '"' || c === "'") { const q = c; j++; while (j < src.length && src[j] !== q) { if (src[j] === "\\") j++; j++; } continue; }
    if (c === "{") prof++;
    else if (c === "}") { prof--; if (!prof) break; }
  }
  return src.slice(k, j + 1);
}
// as chaves que o ofereceEm lê, do texto do objeto: só as de 1º nível
function chavesDoObjeto(txt) {
  const r = {};
  let prof = 0, i = 0, tops = "";
  for (; i < txt.length; i++) {
    const c = txt[i];
    if (c === "{" || c === "(" || c === "[") { prof++; if (prof === 1) { tops += c; continue; } }
    if (c === "}" || c === ")" || c === "]") { prof--; if (prof === 0) { tops += c; continue; } }
    if (prof === 1) tops += c; else tops += " ";
  }
  for (const k of ["pauseSide", "assistir3d", "sem3d", "ja3d"]) {
    const m = new RegExp("\\b" + k + "\\s*:\\s*([^,}]+)").exec(tops);
    if (m) r[k] = m[1].trim();
  }
  return r;
}
const arquivos = fs.readdirSync(JS).filter(f => f.endsWith(".js")).sort();
const chamadas = [];
for (const f of arquivos) {
  const src = ler(f), ctx = escopos(src);
  let m; RX.lastIndex = 0;
  const vistos = {};
  while ((m = RX.exec(src))) {
    const ch = NOME_CHAMADA(m[0]), c = ctx(m.index), chave = f + "|" + c + "|" + ch;
    vistos[chave] = (vistos[chave] || 0) + 1;
    const linha = src.slice(0, m.index).split("\n").length;
    chamadas.push({ arq: f, ctx: c, chamada: ch, n: vistos[chave], linha, obj: ch === "play" ? objetoDaChamada(src, m.index) : null });
  }
}

/* ---------------- 2. o ofereceEm DE VERDADE (o js/tm3d.js num vm) ---------------- */
// o "Jogar" abre o 3D? O embrulho do TM.matchview.play só lê a Config (a preferência) depois do ofereceEm dar sim: a leitura é a
// prova (a Config devolve "Sempre simular": nada abre de fato)
function carregaTm3d() {
  const leu = { n: 0 };
  const el = () => ({ appendChild() {}, classList: { add() {}, remove() {} }, style: {}, remove() {}, setAttribute() {} });
  const TM = {
    ui: { el, toast() {}, current: () => "" },
    ic: () => el(),
    matchview: { play() { return "orig"; } },
    storage: { settings: () => { leu.n++; return { partidasTela: "simular" }; }, edition: () => "public" },
    data: {}, engine: { simulate: () => ({}) }, icones: { semEmoji: s => s }
  };
  const doc = { createElement: () => ({ getContext: () => ({}) }), body: { appendChild() {}, classList: { add() {}, remove() {} } } };
  const ctx = vm.createContext({ window: null, TM, document: doc, localStorage: { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 }, console, setTimeout, clearTimeout, setInterval, clearInterval, fetch: () => Promise.reject(new Error("sem rede")) });
  ctx.window = ctx;
  vm.runInContext(ler("tm3d.js"), ctx, { filename: "tm3d.js" });
  return function abre3d(chaves) {
    const val = (v, condFalsa) => v == null ? undefined : v === "null" ? null : v === "true" ? true : v === "false" ? false : /^\d+$/.test(v) ? +v : condFalsa ? false : 0;
    const cfg = { teamA: { players: [] }, teamB: { players: [] }, result: {} };
    if (chaves.pauseSide != null) cfg.pauseSide = val(chaves.pauseSide);
    if (chaves.assistir3d != null) cfg.assistir3d = val(chaves.assistir3d) === true || (chaves.assistir3d !== "false" && chaves.assistir3d !== "null");
    // (o sem3d com uma condição: o caminho 3D é o da condição falsa — a exceção escrita no registro)
    if (chaves.sem3d != null) cfg.sem3d = chaves.sem3d === "true";
    if (chaves.ja3d != null) cfg.ja3d = chaves.ja3d === "true";
    const n0 = leu.n;
    TM.matchview.play({}, cfg);
    return leu.n > n0;
  };
}
let abre3d = null, erroTm3d = null;
try { abre3d = carregaTm3d(); } catch (e) { erroTm3d = String(e).slice(0, 200); }

/* ---------------- 3. um módulo do TM num vm com o TM de mentira (as provas próprias) ---------------- */
function tmDeMentira() {
  const fn = function () {};
  const fundo = new Proxy(fn, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === "then" ? undefined : fundo), apply: () => fundo, construct: () => fundo });
  const guarda = {};
  return new Proxy(guarda, { get: (o, k) => (k in o ? o[k] : fundo), set: (o, k, v) => { o[k] = v; return true; } });
}
function carregaModulo(arq) {
  const TM = tmDeMentira();
  const ctx = vm.createContext({ window: null, TM, console, setTimeout, clearTimeout, setInterval, clearInterval, Math, Date, JSON });
  ctx.window = ctx;
  vm.runInContext(ler(arq), ctx, { filename: arq });
  return TM;
}
const temNoCodigo = (arq, rx) => { try { return rx.test(ler(arq)); } catch (e) { return false; } };
const naPagina = arq => { try { return fs.readFileSync(path.join(JS, "../index.html"), "utf8").includes('src="js/' + arq); } catch (e) { return false; } };
// o Rumo ao Estrelato: o titular E o banco ("entra", item 38) abrem o 3D; fora dos relacionados / no banco os 90 minutos, não joga
function provaRae() {
  let T;
  try { T = carregaModulo("rae.js"); } catch (e) { return { ok: false, nota: "rae.js não carrega: " + String(e).slice(0, 120) }; }
  const r = T.rae, f = r && typeof r.modo3d === "function" ? r.modo3d : null;
  if (!f) return { ok: false, nota: "o Rumo ao Estrelato no banco (\"entra\") sem 3D: TM.rae.modo3d não existe (só o titular abre o 3D)" };
  const tit = f({ joga: "titular", min: 90 }), ban = f({ joga: "entra", min: 20 }), fora = f({ joga: "banco", min: 0 }), nao = f({ joga: "nao", min: 0 });
  const liga = temNoCodigo("rae.js", /entraMin:\s*minutoDaEntrada\(esc\)/) && temNoCodigo("rae.js", /modo3d\(esc\)/);
  const ok = tit === "titular" && ban === "banco" && fora === null && nao === null && liga;
  return { ok, nota: `titular→${tit}, entra→${ban}, banco→${fora}, não relacionado→${nao}; o pedido com entraMin: ${liga}` };
}
// as salas antigas (o Online de salas e o Duelo): o js/sala3d.js na página e a sala que decide o 3D com os dois aparelhos podendo
function provaSala(arq) {
  if (!naPagina("sala3d.js")) return { ok: false, nota: "sem o js/sala3d.js (a partida da sala é sempre simulada no aparelho do anfitrião)" };
  let T;
  try { T = carregaModulo("sala3d.js"); } catch (e) { return { ok: false, nota: "sala3d.js não carrega: " + String(e).slice(0, 120) }; }
  const s = T.sala3d;
  const osDois = !!s && s.osDois({ hostP3d: true, guestP3d: true }) === true && s.osDois({ hostP3d: true, guestP3d: false }) === false && s.osDois({}) === false;
  const usaConfronto = temNoCodigo("sala3d.js", /TM\.online3d\.confronto\(/);
  const decide = temNoCodigo(arq, /TM\.sala3d\.osDois\(m\)\)\s*TM\.sala3d\.decidir\(code\)/) && temNoCodigo(arq, /TM\.sala3d\.jogar\(/);
  return { ok: osDois && usaConfronto && decide, nota: `osDois: ${osDois}, a sessão do Online 3D: ${usaConfronto}, a sala decide e joga: ${decide}` };
}

/* ---------------- 4. o registro ---------------- */
// [arquivo, contexto, chamada, tipo, modo (o nome para a pessoa), nota | prova]
const R = (arq, ctx, chamada, tipo, modo, extra) => ({ arq, ctx, chamada, tipo, modo, ...(typeof extra === "function" ? { prova: extra } : { nota: extra || "" }) });
const REGISTRO = [
  // a Partida rápida
  R("quick.js", "rota:quick-match", "simulate", "simulado", "Partida rápida"),
  R("quick.js", "rota:quick-match", "play", "play", "Partida rápida"),
  R("quick.js", "rota:quick-result", "shootout", "g1", "Partida rápida: a disputa de pênaltis depois do empate"),
  R("quick.js", "rota:quick-result", "pen-shootout", "g1", "Partida rápida: a disputa de pênaltis depois do empate"),
  // a carreira de técnico, a seleção e a pré-temporada
  R("coach.js", "rota:coach-play", "simulate", "simulado", "Carreira de técnico"),
  R("coach.js", "rota:coach-play", "play", "play", "Carreira de técnico"),
  R("coach.js", "rota:coach-play", "shootout", "g1", "Carreira: os pênaltis do mata-mata (o vencedor para a chave)"),
  R("coach.js", "rota:coach-play", "shootout", "g1", "Carreira: os pênaltis do mata-mata"),
  R("coach.js", "rota:coach-play", "pen-shootout", "g1", "Carreira: os pênaltis do mata-mata"),
  R("coach.js", "rota:coach-nation-play", "simulate", "simulado", "Carreira: a seleção"),
  R("coach.js", "rota:coach-nation-play", "play", "play", "Carreira: a seleção"),
  R("coach.js", "rota:coach-nation-wc-play", "simulate", "simulado", "Carreira: a Copa do Mundo da seleção"),
  R("coach.js", "rota:coach-nation-wc-play", "play", "play", "Carreira: a Copa do Mundo da seleção"),
  R("coach.js", "rota:coach-youth-match", "simulate", "simulado", "Carreira: a Partida de Base"),
  R("coach.js", "rota:coach-youth-match", "play", "play", "Carreira: a Partida de Base (com < 11 na base, o 2D: o 3D joga 11 contra 11 — sem3d, a exceção escrita do item 124)"),
  R("preseason.js", "rota:coach-preseason-match", "simulate", "simulado", "Carreira: o amistoso da pré-temporada"),
  R("preseason.js", "rota:coach-preseason-match", "play", "play", "Carreira: o amistoso da pré-temporada"),
  R("preseason.js", "fn:simOther", "simulate", "ia", "Pré-temporada: os amistosos dos outros clubes"),
  R("competitions.js", "fn:simMatch", "simulate", "ia", "As outras partidas da rodada (a liga simulada)"),
  R("competitions.js", "fn:wcContext", "simulate", "ia", "A Copa do Mundo: as partidas dos outros"),
  R("worldleagues.js", "fn:simOne", "simulate", "ia", "As ligas do mundo (as outras partidas)"),
  // as competições (Modo Competição)
  R("compmode.js", "fn:simTeams", "simulate", "ia", "Modo Competição: as partidas dos outros"),
  R("compmode.js", "rota:compmode-play", "simulate", "simulado", "Modo Competição"),
  R("compmode.js", "rota:compmode-play", "play", "play", "Modo Competição"),
  R("compmode.js", "rota:compmode-play", "simulate", "g1", "Modo Competição: a prorrogação do mata-mata (os 91'–120' simulados)"),
  R("compmode.js", "rota:compmode-play", "prorrogacao", "g1", "Modo Competição: a prorrogação do mata-mata"),
  R("compmode.js", "rota:compmode-play", "shootout", "g1", "Modo Competição: os pênaltis do mata-mata"),
  R("compmode.js", "rota:compmode-play", "pen-shootout", "g1", "Modo Competição: os pênaltis do mata-mata"),
  // a Arena
  R("arena.js", "rota:arena-blitz-play", "simulate", "simulado", "Arena: Desafio Relâmpago"),
  R("arena.js", "rota:arena-blitz-play", "play", "play", "Arena: Desafio Relâmpago"),
  R("arena.js", "rota:arena-boss", "simulate", "simulado", "Arena: Chefão das Lendas"),
  R("arena.js", "rota:arena-boss", "play", "play", "Arena: Chefão das Lendas"),
  R("arena.js", "rota:arena-bet-play", "simulate", "simulado", "Arena: o Palpite (o simulado do \"Simular partida\")"),
  R("arena.js", "rota:arena-bet-play", "play", "play", "Arena: o Palpite ASSISTIDO em 3D (item 39: quem aposta não joga — assistir3d)"),
  // Monte seu time
  R("build.js", "rota:build-play", "simulate", "simulado", "Monte seu time"),
  R("build.js", "rota:build-play", "play", "play", "Monte seu time"),
  // o Ultimate
  R("ut-modos.js", "rota:ut-jogo", "simulate", "simulado", "Ultimate: Rivais, Batalhas, Champions e o resto (o executor de partida)"),
  R("ut-modos.js", "rota:ut-jogo", "play", "play", "Ultimate: Rivais, Batalhas, Champions e o resto (o executor de partida)"),
  R("ut-modos.js", "fn:fimDeJogo", "shootout", "g1", "Ultimate: os pênaltis do mata-mata (Champions)"),
  R("ut-modos.js", "rota:ut-penaltis", "playShootout", "g1", "Ultimate: os pênaltis do mata-mata (Champions)"),
  R("utonline.js", "rota:ut-online-play", "simulate", "simulado", "Ultimate Online: o \"Enfrentar\" (o elenco publicado de outra pessoa)"),
  R("utonline.js", "rota:ut-online-play", "play", "play", "Ultimate Online: o \"Enfrentar\""),
  R("utonline.js", "fn:simula", "simulate", "simulado", "Ultimate: o Duelo por código (o simulado: um aparelho sem o 3D, ou o 3D que não deu)"),
  R("utonline.js", "fn:play", "play", "proprio", "Ultimate: o Duelo por código JOGADO em 3D (item 40; a tela de jogo do TM mostra o resultado gravado)", () => provaSala("utonline.js")),
  // o Online de salas
  R("online.js", "fn:simulaSala", "shootout", "excecao", "Online de salas: o modo \"só pênaltis\" (a disputa sem partida: não há pênaltis online em 3D)"),
  R("online.js", "fn:simulaSala", "simulate", "simulado", "Online de salas (o simulado: um aparelho sem o 3D, ou o 3D que não deu)"),
  R("online.js", "fn:simulaSala", "shootout", "g1", "Online de salas: os pênaltis do empate"),
  R("online.js", "fn:fimSala3d", "shootout", "g1", "Online de salas: os pênaltis do empate do 3D"),
  R("online.js", "rota:online-match", "pen-shootout", "excecao", "Online de salas: a reprodução da disputa do modo \"só pênaltis\""),
  R("online.js", "rota:online-match", "play", "proprio", "Online de salas JOGADO em 3D (item 40; a tela de jogo do TM mostra o resultado gravado)", () => provaSala("online.js")),
  R("online.js", "rota:online-match", "pen-shootout", "g1", "Online de salas: os pênaltis do empate"),
  // a Copa Online
  R("copa.js", "fn:simulaConfronto", "simulate", "ia", "Copa Online: os confrontos sem quem joga"),
  R("copa.js", "fn:simulaConfronto", "shootout", "ia", "Copa Online: os confrontos sem quem joga"),
  R("copa.js", "fn:joga", "simulate", "simulado", "Copa Online: o seu jogo"),
  R("copa.js", "fn:joga", "play", "play", "Copa Online: o seu jogo"),
  R("copa.js", "fn:joga", "shootout", "g1", "Copa Online: os pênaltis do empate"),
  R("copa.js", "fn:joga", "pen-shootout", "g1", "Copa Online: os pênaltis do empate"),
  // o Modo Leilão
  R("leilao-camp.js", "fn:simularJogo", "simulate", "ia", "Modo Leilão: o jogo simulado (bot × bot, e o simulado de quem escolheu)"),
  R("leilao-camp.js", "fn:completarMata", "simulate", "ia", "Modo Leilão: o gol de ouro do mata-mata simulado (gravado na sala)"),
  R("leilao-camp.js", "fn:completarMata", "shootout", "ia", "Modo Leilão: os pênaltis do mata-mata simulados (gravados na sala)"),
  R("leilao-tela.js", "rota:leilao-jogo", "play", "ia", "Modo Leilão: o \"Ver o jogo\" (a reprodução do resultado GRAVADO, sem pausa)"),
  R("leilao-tela.js", "rota:leilao-jogar", "play", "play", "Modo Leilão: o seu jogo contra um bot (o gancho gravar, PR 4; o jogo contra um amigo é o par do Online 3D, PR 5)"),
  R("leilao-tela.js", "fn:depoisDos90", "prorrogacao", "ia", "Modo Leilão: a reprodução do gol de ouro GRAVADO"),
  R("leilao-tela.js", "fn:depoisDos90", "pen-shootout", "ia", "Modo Leilão: a reprodução dos pênaltis GRAVADOS"),
  // o Rumo ao Estrelato
  R("rae.js", "fn:jogaPartida", "simulate", "proprio", "Rumo ao Estrelato (titular e no banco — item 38; fora dos relacionados ou no banco os 90 minutos ele não joga)", provaRae),
  // a tela de jogo do TM e o 3D
  R("matchview.js", "fn:resimRest", "simulate", "ia", "A tela de jogo do TM: o resto simulado depois da pausa do 2D"),
  R("tm3d.js", "fn:escalacaoDaTela", "simulate", "ia", "O 3D: o \"Simular partida\" com os titulares da tela (o simulado do modo)"),
];
// (a mesma chamada no mesmo contexto: as linhas do registro na ordem do código — o "shootout" do simulaSala é o modo só de pênaltis
// e depois o empate)
const vistos = new Map();
const ordemDoRegistro = [];
for (const e of REGISTRO) {
  const k = e.arq + "|" + e.ctx + "|" + e.chamada;
  const n = (vistos.get(k) || 0) + 1; vistos.set(k, n);
  ordemDoRegistro.push({ ...e, n });
}

/* ---------------- 5. a conferência ---------------- */
// a G1 (a prorrogação e os pênaltis no 3D, itens 36 e 37) na main: true liga a cobrança das linhas "g1" (cada uma vira play/proprio
// com a prova dela quando o modo pular a disputa 2D com o resultado do 3D). Quem juntar a G1 troca para true
const G1_LIGADA = false;
const STRICT_G1 = args.includes("--g1") || G1_LIGADA;
const linhas = [], falhas = [], esperando = [];
const chaveDe = c => c.arq + "|" + c.ctx + "|" + c.chamada + "|" + c.n;
const reg = new Map(ordemDoRegistro.map(e => [e.arq + "|" + e.ctx + "|" + e.chamada + "|" + e.n, e]));
const passaCtx = {};
for (const c of chamadas) {
  const e = reg.get(chaveDe(c));
  const onde = `${c.arq}:${c.linha} ${c.ctx} ${c.chamada}`;
  if (!e) { falhas.push(`${onde} — chamada nova sem classificação no registro (é partida do usuário? tem caminho 3D?)`); linhas.push(["?", onde, "sem registro", "REPROVA"]); continue; }
  e.achada = true;
  let estado = "ok", nota = e.nota || "";
  if (e.tipo === "play") {
    const ch = chavesDoObjeto(c.obj || "");
    if (!abre3d) { estado = "REPROVA"; nota = "o tm3d.js não carregou: " + erroTm3d; }
    else {
      const sim = abre3d(ch);
      nota = `pauseSide=${ch.pauseSide ?? "—"}${ch.assistir3d ? ", assistir3d=" + ch.assistir3d : ""}${ch.sem3d ? ", sem3d=" + ch.sem3d : ""} → ${sim ? "abre o 3D" : "NÃO abre o 3D"}`;
      if (!sim) estado = "REPROVA";
    }
  } else if (e.tipo === "proprio") {
    const p = e.prova ? e.prova() : { ok: false, nota: "sem prova" };
    nota = p.nota; if (!p.ok) estado = "REPROVA";
  } else if (e.tipo === "g1") {
    estado = STRICT_G1 ? "REPROVA" : "ESPERANDO A G1";
    nota = "a prorrogação/os pênaltis do TM no 2D (itens 36 e 37)";
  } else if (e.tipo === "excecao" || e.tipo === "ia") estado = e.tipo === "ia" ? "não é do usuário" : "exceção";
  if (estado === "ok" && (e.tipo === "play" || e.tipo === "proprio")) passaCtx[c.arq + "|" + c.ctx] = true;
  if (estado === "REPROVA") falhas.push(`${onde} — ${e.modo}: ${nota}`);
  if (estado === "ESPERANDO A G1") esperando.push(`${onde} — ${e.modo}`);
  linhas.push([e.tipo, onde, e.modo + (nota ? " · " + nota : ""), estado]);
}
// o simulado tem de morar com o caminho 3D (a mesma rota/função)
for (const c of chamadas) {
  const e = reg.get(chaveDe(c));
  if (!e || e.tipo !== "simulado") continue;
  const temPar = ordemDoRegistro.some(x => x.arq === e.arq && x.ctx === e.ctx && (x.tipo === "play" || x.tipo === "proprio"))
    ? !!passaCtx[e.arq + "|" + e.ctx]
    : ordemDoRegistro.some(x => x.arq === e.arq && (x.tipo === "play" || x.tipo === "proprio") && passaCtx[x.arq + "|" + x.ctx]);
  if (!temPar) {
    falhas.push(`${c.arq}:${c.linha} ${c.ctx} simulate — ${e.modo}: o simulado sem o caminho 3D ao lado`);
    const l = linhas.find(x => x[1] === `${c.arq}:${c.linha} ${c.ctx} ${c.chamada}`); if (l) l[3] = "REPROVA";
  }
}
for (const e of ordemDoRegistro) if (!e.achada) falhas.push(`${e.arq} ${e.ctx} ${e.chamada} (${e.n}ª) — a linha do registro não acha mais a chamada (o código mudou: atualize o registro)`);

const doUsuario = linhas.filter(l => l[0] === "play" || l[0] === "proprio");
console.log(`auditar-jogavel: ${chamadas.length} chamadas de partida em ${new Set(chamadas.map(c => c.arq)).size} arquivos; ${doUsuario.length} partidas do usuário (play/proprio), ` +
  `${linhas.filter(l => l[0] === "simulado").length} simulados ao lado delas, ${linhas.filter(l => l[0] === "ia").length} que não são do usuário, ${linhas.filter(l => l[0] === "excecao").length} exceções, ${linhas.filter(l => l[0] === "g1").length} da G1 (prorrogação e pênaltis)`);
const mostra = LISTA ? linhas : linhas.filter(l => l[0] === "play" || l[0] === "proprio" || l[0] === "excecao" || l[3] === "REPROVA");
for (const l of mostra) console.log(`  ${l[3].padEnd(16)} ${l[0].padEnd(9)} ${l[1]}  ${l[2]}`);
if (esperando.length) console.log(`\nESPERANDO A G1 (${esperando.length}; ${STRICT_G1 ? "reprovam" : "não reprovam enquanto a G1 não estiver na main — com --g1, reprovam"}):\n  ` + esperando.join("\n  "));
if (falhas.length) { console.log(`\nauditar-jogavel: REPROVOU (${falhas.length})\n  ` + falhas.join("\n  ")); process.exit(1); }
console.log("\nauditar-jogavel: PASSOU (toda partida do usuário tem caminho 3D" + (esperando.length ? "; a prorrogação e os pênaltis esperam a G1" : "") + ")");
