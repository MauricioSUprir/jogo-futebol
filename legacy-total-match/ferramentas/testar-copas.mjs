#!/usr/bin/env node
/* As listas de competições com o logo (dono, com o print do celular da edição pro, "Escolha a competição" → Copas de Clubes:
   "mn cadê img n pode isso n" — "Copa Brasil", "Copa Inglaterra", "Copa Itália", "Copa Espanha" e três "Copa", todas com o
   emblema gerado "C" no lugar do logo). A causa: o js/compmode.js criava uma copa nacional para CADA liga do mundo, também
   para as divisões de baixo (br2, br3, en2, it2, es2, fr2, de2), que não têm copa própria nem logo (cup-br2.png não existe),
   com o nome do CUP_NAME (e "Copa" quando nem ele tinha). A copa do país é uma só, a da 1ª divisão (TM.comp.cupOf/cupName,
   como a carreira). Também: o nome dentro da competição era o do CUP_NAME ("Copa Brasil" dentro, "Copa do Brasil" na lista) e
   a carreira numa divisão de baixo mostrava o emblema gerado na aba da copa (compIdFor "cup-br2") e "Copa Nacional" na França B
   e na Alemanha B.

   Em Node (padrão; o rng.js, o data.js, o viverde.js, o tournament.js, o competitions.js e o compmode.js num vm, a tela
   montada com nós falsos):
     N1 a lista das copas de clubes na pro: uma copa por país (nenhuma divisão de baixo), cada uma com a copa registrada e o
        arquivo do logo em assets/competicoes, o nome real (o registrado), sem "Copa"/"Copa Nacional" sozinho e sem repetir
     N2 o nome dentro da competição (a tela de escolher o time) igual ao da lista, em cada item das 3 listas
     N3 as 3 listas do Modo Competição na pro (ligas, copas de clubes com as continentais, seleções): todo item com o logo
        registrado e o arquivo, nome real sem repetir
     N4 a pública: as mesmas copas, uma por país, com os nomes genéricos registrados (o emblema gerado é de propósito)
     N5 a copa da carreira (a newClubCareer com o 1º clube de cada liga, nas duas edições): o nome da copa do país, nunca
        "Copa Nacional"
   --tela (navegador, o Playwright e o servidor do golaco/tools/lib/navegador.mjs; o TM de verdade, 390 × 844):
     T1 as 3 listas do Modo Competição na pro: cada <img> do compImg carregada (naturalWidth > 0) de assets/competicoes/<id>.png,
        sem cair no emblema gerado, e o nome igual ao da competição do logo; uma copa por país
     T2 o nome dentro: a tela de escolher o time de cada copa começa com o nome da lista; a competição criada pela tela (a Copa do
        Brasil) mostra o mesmo nome e o logo no hub, uma vez só no banner e na plaquinha branca (o logo escuro sumia no fundo)
     T3 o save antigo com a copa de uma divisão de baixo (compId br2, br3, en2, it2, es2, fr2, de2, como a main gravava): o hub
        abre sem erro, com o nome e o logo da copa do país, o chaveamento abre e "Minhas Carreiras" mostra o mesmo nome
     T4 a carreira numa divisão de baixo (as 7): as abas de "Competições" com o logo real e o nome da copa do país; a temporada
        de antes com "Copa Nacional" (França B e Alemanha B) passa a mostrar o nome do país depois do hub
     T5 a tela "Competições" (todas as registradas) na pro: todo logo real
     T6 a pública: a lista das copas de clubes com o emblema gerado (nada licenciado), uma copa por país
     T7 nenhum pedido de logo de competição que não existe (404 em assets/competicoes)
     T8 a plaquinha branca no logo real da tela de título da carreira (a Copa do Brasil ganha na Série B) e da legenda das zonas
        da tabela, na pro e nos dois temas (o logo escuro sumia no fundo escuro); na pública o emblema gerado fica sem ela
     T0 nenhum erro na página nem tela de recuperação
   Uso: node ferramentas/testar-copas.mjs [--tela] [--so N1,T3] [--raiz <pasta do TM>: mede outra versão, como a da main]
   [--prints <pasta>] [-v]. */
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (n, p) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] ? args[i + 1] : p; };
const RAIZ = path.resolve(opt("--raiz", AQUI));
const SO = opt("--so", null) ? opt("--so", "").split(",") : null;
const VERBOSO = args.includes("-v");
const TELA = args.includes("--tela");
const quer = nome => !SO || SO.includes(nome);
// as divisões de baixo do mundo (sem copa própria) e o nome genérico que não pode aparecer
const BAIXO = ["br2", "br3", "en2", "it2", "es2", "fr2", "de2"];
const GENERICO = /^(Copa|Copa Nacional|Competição)$/i;
const temLogo = id => fs.existsSync(path.join(RAIZ, "assets/competicoes", id + ".png"));

let falhas = 0, total = 0;
function bloco(nome, titulo, fn) {
  if (!quer(nome)) return;
  total++;
  const t0 = performance.now(), erros = [], notas = [];
  const ok = (c, msg) => { if (!c) erros.push(msg); return !!c; };
  try { fn(ok, s => notas.push(s)); } catch (e) { erros.push("exceção: " + (e && e.stack || e).toString().split("\n").slice(0, 3).join(" | ")); }
  console.log(`${erros.length ? "REPROVOU" : "ok      "} ${nome.padEnd(3)} ${titulo}${notas.length ? " — " + notas.join("; ") : ""} (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
  if (erros.length) {
    falhas++;
    erros.slice(0, VERBOSO ? 200 : 10).forEach(e => console.log("         · " + e));
    if (erros.length > 10 && !VERBOSO) console.log(`         · … mais ${erros.length - 10}`);
  }
}

/* ---------- Node: o TM num vm, a tela do compmode.js montada com nós falsos ---------- */
function carrega(edicao) {
  const ctx = { console, Math, Date, JSON, Promise, setTimeout, clearTimeout, Uint32Array };
  ctx.window = ctx; vm.createContext(ctx);
  const rotas = {};
  const no = (tag, attrs, kids) => {
    const n = { tag, attrs: attrs || {}, kids: [], appendChild(k) { if (k) this.kids.push(k); return k; }, insertBefore(k) { if (k) this.kids.unshift(k); return k; },
      addEventListener() {}, querySelectorAll() { return []; }, classList: { add() {}, remove() {} } };
    (kids || []).forEach(k => { if (k) n.kids.push(k); });
    return n;
  };
  ctx.TM = {
    storage: { edition: () => edicao, read: (k, f) => f, write: () => true, remove: () => {}, readRaw: () => null, writeRaw: () => true,
      removeRaw: () => {}, suUnlocked: () => false, settings: () => ({ realism: 4 }) },
    ui: { el: no, register: (n, fn) => { rotas[n] = fn; }, go: () => {}, topbar: t => no("topbar", { text: t }), button: t => no("button", { text: t }),
      toast() {}, ovBadge: () => no("span"), applyCompTheme() {}, compBanner: () => null, optionsMenu() {}, confirm() {} },
    img: { compImg: (c, cls) => no("img", { compImg: typeof c === "string" ? c : c && c.id, class: cls }), clubImg: () => no("img"), nationImg: () => no("img") },
    notify: { push() {} }
  };
  for (const f of ["js/rng.js", "js/data.js", "js/viverde.js", "js/tournament.js", "js/competitions.js", "js/compmode.js"]) {
    vm.runInContext(fs.readFileSync(path.join(RAIZ, f), "utf8"), ctx, { filename: f });
  }
  return { TM: ctx.TM, rotas };
}
// os itens de uma lista (compmode-list): { nome, logo }
function itensDaLista(rotas, cat) {
  const tela = { kids: [], appendChild(k) { this.kids.push(k); return k; } };
  rotas["compmode-list"](tela, { cat });
  const out = [], anda = n => { if (!n || typeof n !== "object") return; if (n.tag === "button" && n.attrs.class === "comp-list-item") out.push(n); (n.kids || []).forEach(anda); };
  tela.kids.forEach(anda);
  return out.map(b => {
    let nome = null, logo = null, cliques = b.attrs.on && b.attrs.on.click;
    const anda2 = n => { if (!n || typeof n !== "object") return; if (n.attrs && n.attrs.class === "cli-name") nome = n.attrs.text; if (n.tag === "img" && n.attrs.compImg) logo = n.attrs.compImg; (n.kids || []).forEach(anda2); };
    anda2(b);
    return { nome, logo, cliques };
  });
}
// o nome dentro da competição: a tela de escolher o time ("<nome> — escolha quem você vai comandar:")
function nomeDentro(TM, rotas, it) {
  let params = null;
  const goAntes = TM.ui.go; TM.ui.go = (r, p) => { params = p; }; it.cliques(); TM.ui.go = goAntes;
  const tela = { kids: [], appendChild(k) { this.kids.push(k); return k; } };
  rotas["compmode-team"](tela, params);
  let txt = null; const anda = n => { if (!n || typeof n !== "object") return; if (n.attrs && n.attrs.class === "intro-text") txt = n.attrs.text; (n.kids || []).forEach(anda); };
  tela.kids.forEach(anda);
  return { params, nome: txt ? txt.replace(/ — escolha quem você vai comandar:$/, "") : null };
}

if (!TELA) {
  const PRO = carrega("pro"), PUB = carrega("public");
  const W = PRO.TM.data.world();
  const paises = [...new Set(W.leagues.map(l => l.nation))];

  bloco("N1", "a lista das copas de clubes (pro): uma por país, o logo registrado e o arquivo, o nome real sem repetir", (ok, nota) => {
    const itens = itensDaLista(PRO.rotas, "clubcup"), copas = itens.filter(i => /^cup-/.test(i.logo || ""));
    nota(`${copas.length} copas nacionais de ${paises.length} países, ${itens.length - copas.length} continentais`);
    ok(copas.length === paises.length, `${copas.length} copas nacionais para ${paises.length} países: ${copas.map(i => i.nome + " (" + i.logo + ")").join(", ")}`);
    const lgs = copas.map(i => i.logo.slice(4));
    BAIXO.forEach(lg => ok(lgs.indexOf(lg) < 0, `a divisão de baixo ${lg} está na lista (${(copas.find(i => i.logo === "cup-" + lg) || {}).nome})`));
    ok(new Set(copas.map(i => PRO.TM.data.league(i.logo.slice(4)).nation)).size === copas.length, "duas copas do mesmo país");
    itens.forEach(i => {
      const c = PRO.TM.data.competition(i.logo);
      ok(!!c, `"${i.nome}": a competição ${i.logo} não está registrada (o emblema gerado no lugar do logo)`);
      ok(temLogo(i.logo), `"${i.nome}": sem o arquivo assets/competicoes/${i.logo}.png`);
      ok(c && c.name === i.nome, `"${i.nome}": o nome não é o da competição do logo (${c && c.name})`);
      ok(!GENERICO.test(i.nome || ""), `nome genérico: "${i.nome}" (${i.logo})`);
    });
    const rep = itens.map(i => i.nome).filter((n, k, a) => a.indexOf(n) !== k);
    ok(!rep.length, "nomes repetidos: " + rep.join(", "));
  });

  bloco("N2", "o nome dentro da competição igual ao da lista (as 3 listas, pro)", (ok, nota) => {
    let n = 0;
    for (const cat of ["league", "clubcup", "natcup"]) for (const it of itensDaLista(PRO.rotas, cat)) {
      const d = nomeDentro(PRO.TM, PRO.rotas, it); n++;
      ok(d.nome === it.nome, `${cat}: "${it.nome}" na lista e "${d.nome}" dentro (${JSON.stringify(d.params)})`);
    }
    nota(n + " competições");
  });

  bloco("N3", "as 3 listas do Modo Competição (pro): todo item com o logo registrado e o arquivo, nome real sem repetir", (ok, nota) => {
    const cont = {};
    for (const cat of ["league", "clubcup", "natcup"]) {
      const itens = itensDaLista(PRO.rotas, cat); cont[cat] = itens.length;
      itens.forEach(i => {
        const c = i.logo && PRO.TM.data.competition(i.logo);
        ok(!!c && temLogo(i.logo), `${cat} "${i.nome}": o logo ${i.logo} sem a competição registrada ou o arquivo`);
        ok(c && c.name === i.nome, `${cat} "${i.nome}": o nome não é o da competição do logo (${c && c.name})`);
        ok(!GENERICO.test(i.nome || ""), `${cat}: nome genérico "${i.nome}"`);
      });
      const rep = itens.map(i => i.nome).filter((n, k, a) => a.indexOf(n) !== k);
      ok(!rep.length, `${cat}: nomes repetidos ${rep.join(", ")}`);
    }
    ok(cont.league === W.leagues.length, `as ligas: ${cont.league} de ${W.leagues.length}`);
    nota(`ligas ${cont.league}, copas de clubes ${cont.clubcup}, seleções ${cont.natcup}`);
  });

  bloco("N4", "a pública: uma copa por país, com o nome genérico registrado", (ok, nota) => {
    const itens = itensDaLista(PUB.rotas, "clubcup"), copas = itens.filter(i => /^cup-/.test(i.logo || ""));
    ok(copas.length === paises.length, `${copas.length} copas nacionais para ${paises.length} países: ${copas.map(i => i.nome).join(", ")}`);
    copas.forEach(i => {
      const c = PUB.TM.data.competition(i.logo);
      ok(c && c.name === i.nome && c.name === c.baseName, `"${i.nome}": não é o nome genérico registrado (${c && c.name})`);
      ok(!GENERICO.test(i.nome || ""), `nome genérico "${i.nome}"`);
    });
    nota(copas.slice(0, 4).map(i => i.nome).join(", ") + "…");
  });

  bloco("N5", "a copa da carreira em cada liga (também as de baixo): o nome da copa do país, nunca \"Copa Nacional\"", (ok, nota) => {
    let n = 0;
    for (const [ed, X] of [["pro", PRO], ["pública", PUB]]) {
      const C = X.TM.comp, w = X.TM.data.world(); n = w.leagues.length;
      for (const lg of w.leagues) {
        const c = C.newClubCareer(lg.clubIds[0], { clubId: lg.clubIds[0], currency: "eur", injection: 0, coachName: "Teste", coachMode: "create", board: "intermediaria", role: "treinador", allowRestart: false, noSack: false, sackMode: "propostas" });
        const nome = c.comps && c.comps.cup && c.comps.cup.name;
        let top = lg.id; while (C.DIV_UP_MAP[top]) top = C.DIV_UP_MAP[top];
        const reg = X.TM.data.competition("cup-" + top);
        ok(reg && nome === reg.name, `${ed} ${lg.id}: a copa da carreira "${nome}", a do país "${reg && reg.name}"`);
      }
    }
    nota(n + " ligas × 2 edições");
  });

  console.log(`${falhas ? "REPROVOU" : "PASSOU"}: ${total - falhas} de ${total} blocos (${RAIZ === AQUI ? "esta pasta" : RAIZ})`);
  process.exit(falhas ? 1 : 0);
}

/* ======================================== --tela: o navegador ======================================== */
const WT = path.resolve(AQUI, "..");
const { servidor, playwright } = await import(pathToFileURL(path.join(WT, "golaco/tools/lib/navegador.mjs")).href);
const PASTA = opt("--prints", "/tmp/testar-copas");
fs.mkdirSync(PASTA, { recursive: true });
const srv = await servidor(0, RAIZ);
const { chromium } = playwright();
const nav = await chromium.launch({ headless: true });
const errosPagina = [], semLogo = [];
function confere(nome, titulo, cond, info) {
  if (!quer(nome)) return;
  total++;
  if (!cond) falhas++;
  console.log(`${cond ? "ok      " : "REPROVOU"} ${nome.padEnd(3)} ${titulo}${cond && VERBOSO && info != null ? " — " + JSON.stringify(info).slice(0, 600) : ""}`);
  if (!cond && info != null) console.log("         · " + JSON.stringify(info).slice(0, 2500));
}

async function abre(edicao, antes) {
  const cx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  await cx.route(/^https:\/\/www\.gstatic\.com\//, r => r.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
  await cx.addInitScript(([ed, antes]) => {
    try {
      if (!sessionStorage.getItem("__copas")) {
        sessionStorage.setItem("__copas", "1");
        localStorage.clear();
        if (ed === "pro") { localStorage.setItem("totalmatch:__edition", "pro"); localStorage.setItem("totalmatch:su_unlocked", "1"); }
        for (const k in (antes || {})) localStorage.setItem(k, antes[k]);
      }
    } catch (e) {}
  }, [edicao, antes || null]);
  const p = await cx.newPage();
  p.on("pageerror", e => errosPagina.push(String(e).slice(0, 300)));
  p.on("console", m => { if (m.type() === "error" && /Erro ao abrir a tela/.test(m.text())) errosPagina.push(m.text().slice(0, 300)); });
  p.on("response", r => { if (/\/assets\/competicoes\//.test(r.url()) && r.status() >= 400) semLogo.push(r.status() + " " + r.url().replace(srv.url, "")); });
  await p.goto(srv.url + "index.html", { waitUntil: "load" });
  await p.waitForFunction(() => window.TM && TM.ui && TM.ui.go && TM.comp && TM.data && TM.data.world, null, { timeout: 60000 });
  return { cx, p };
}
// espera todas as <img> da tela terminarem (carregada ou já trocada pelo emblema gerado depois do erro)
const imagensProntas = p => p.waitForFunction(() => [...document.querySelectorAll(".screen.is-active img")].every(i => i.complete && (i.naturalWidth > 0 || !i.getAttribute("src"))), null, { timeout: 20000, polling: 100 }).catch(() => {});
// os prints depois da entrada da tela (a tela nova entra com uma animação: no meio dela o print sai escuro)
const semAnimacao = p => p.waitForFunction(() => document.getAnimations().every(a => a.playState !== "running"), null, { timeout: 5000, polling: 50 }).catch(() => {});
// o logo de um <img>: { arq: o arquivo de assets/competicoes, ok: carregado e de verdade, gerado: o emblema gerado }
const LOGO_JS = `(i => { const s = i.getAttribute("src") || "", m = s.match(/assets\\/competicoes\\/([\\w-]+)\\.png$/);
  return { arq: m ? m[1] : null, ok: !!m && i.complete && i.naturalWidth > 0, gerado: /^data:image\\/svg/.test(s), w: i.naturalWidth }; })`;
// os itens de uma lista do Modo Competição na tela
async function listaNaTela(p, cat) {
  await p.evaluate(cat => TM.ui.go("compmode-list", { cat }), cat);
  await imagensProntas(p);
  return p.evaluate(LOGO => {
    const logo = eval(LOGO);
    return [...document.querySelectorAll(".screen.is-active .comp-list-item")].map(b => {
      const img = b.querySelector("img"), l = img ? logo(img) : { arq: null, ok: false, gerado: false };
      const comp = l.arq && TM.data.competition(l.arq);
      return { nome: b.querySelector(".cli-name").textContent.trim(), ...l, nomeDoLogo: comp ? comp.name : null };
    });
  }, LOGO_JS);
}

/* ---------- T1 as 3 listas na pro ---------- */
if (quer("T1") || quer("T2") || quer("T5") || quer("T0") || quer("T7")) {
  const { cx, p } = await abre("pro");
  const paises = await p.evaluate(() => new Set(TM.data.world().leagues.map(l => l.nation)).size);
  const ruins = [], cont = {};
  for (const cat of ["league", "clubcup", "natcup"]) {
    const itens = await listaNaTela(p, cat); cont[cat] = itens.length;
    if (cat === "clubcup") {
      await semAnimacao(p); await p.screenshot({ path: path.join(PASTA, "t1-copas-pro.png"), fullPage: true }).catch(() => {});
      const copas = itens.filter(i => /^cup-/.test(i.arq || "") || i.gerado);
      cont.copas = copas.length;
      if (copas.length !== paises) ruins.push(`${copas.length} copas nacionais para ${paises} países`);
    }
    itens.forEach(i => {
      if (!i.ok) ruins.push(`${cat} "${i.nome}": o logo não carregou (${i.gerado ? "o emblema gerado" : "arquivo " + i.arq + ", " + i.w + " px"})`);
      if (i.nomeDoLogo !== i.nome) ruins.push(`${cat} "${i.nome}": o nome não é o da competição do logo (${i.nomeDoLogo})`);
      if (GENERICO.test(i.nome)) ruins.push(`${cat}: nome genérico "${i.nome}"`);
    });
    const rep = itens.map(i => i.nome).filter((n, k, a) => a.indexOf(n) !== k);
    if (rep.length) ruins.push(`${cat}: nomes repetidos ${rep.join(", ")}`);
  }
  confere("T1", `as 3 listas do Modo Competição (pro): cada logo real carregado, o nome dele, uma copa por país (ligas ${cont.league}, copas de clubes ${cont.clubcup}, das quais ${cont.copas} nacionais, seleções ${cont.natcup})`, ruins.length === 0, ruins);

  /* ---------- T2 o nome dentro ---------- */
  if (quer("T2")) {
    const ruins2 = [];
    for (const cat of ["league", "clubcup", "natcup"]) {
      const r = await p.evaluate(cat => {
        TM.ui.go("compmode-list", { cat });
        const nomes = [...document.querySelectorAll(".screen.is-active .comp-list-item .cli-name")].map(n => n.textContent.trim()), out = [];
        nomes.forEach((nome, k) => {
          TM.ui.go("compmode-list", { cat });
          document.querySelectorAll(".screen.is-active .comp-list-item")[k].click();
          const intro = document.querySelector(".screen.is-active .intro-text");
          const dentro = intro ? intro.textContent.replace(/ — escolha quem você vai comandar:$/, "") : null;
          if (dentro !== nome) out.push(`"${nome}" na lista e "${dentro}" dentro`);
        });
        return out;
      }, cat);
      r.forEach(x => ruins2.push(cat + ": " + x));
    }
    // a competição criada pela tela: a Copa do Brasil → escolhe o 1º time → Começar → o hub com o mesmo nome e o logo
    await p.evaluate(() => {
      TM.ui.go("compmode-list", { cat: "clubcup" });
      const b = [...document.querySelectorAll(".screen.is-active .comp-list-item")].find(x => x.querySelector("img") && /cup-br\.png$/.test(x.querySelector("img").getAttribute("src")));
      window.__nomeCopa = b.querySelector(".cli-name").textContent.trim();
      b.click();
      document.querySelector(".screen.is-active .club-pick").click();
      [...document.querySelectorAll(".screen.is-active button")].find(x => /Começar/.test(x.textContent)).click();
    });
    await imagensProntas(p);
    const hub = await p.evaluate(LOGO => {
      const logo = eval(LOGO), ban = document.querySelector(".screen.is-active .comp-banner");
      return { nome: window.__nomeCopa, topo: (document.querySelector(".screen.is-active .topbar h1, .screen.is-active .topbar .tb-title, .screen.is-active .topbar") || {}).textContent,
        sub: (document.querySelector(".screen.is-active .ch-sub") || {}).textContent, banner: ban ? ban.querySelector(".comp-banner-name").textContent : null,
        bsub: ban && ban.querySelector(".comp-banner-sub") ? ban.querySelector(".comp-banner-sub").textContent : null,
        fundo: ban ? getComputedStyle(ban.querySelector("img")).backgroundColor : null,
        logo: ban ? logo(ban.querySelector("img")) : null, salvo: TM.storage.read("compmode", {}).name };
    }, LOGO_JS);
    if (!(hub.salvo === hub.nome && hub.sub === hub.nome && hub.banner === hub.nome && (hub.topo || "").indexOf(hub.nome) >= 0)) ruins2.push("o hub da competição criada: " + JSON.stringify(hub));
    if (!(hub.logo && hub.logo.ok && hub.logo.arq === "cup-br")) ruins2.push("o logo do hub: " + JSON.stringify(hub.logo));
    if (hub.bsub === hub.banner) ruins2.push(`o banner com o nome duas vezes: "${hub.banner}" / "${hub.bsub}"`);
    if (hub.fundo !== "rgb(255, 255, 255)") ruins2.push(`o logo do banner sem a plaquinha branca (o logo escuro some no fundo escuro): ${hub.fundo}`);
    await semAnimacao(p); await p.screenshot({ path: path.join(PASTA, "t2-hub-copa.png"), fullPage: true }).catch(() => {});
    confere("T2", `o nome dentro de cada competição igual ao da lista e o hub da "${hub.nome}" criada pela tela com o nome e o logo`, ruins2.length === 0, ruins2);
    await p.evaluate(() => TM.storage.remove("compmode"));
  }

  /* ---------- T5 a tela "Competições" ---------- */
  if (quer("T5")) {
    await p.evaluate(() => TM.ui.go("competicoes"));
    await imagensProntas(p);
    const r = await p.evaluate(LOGO => {
      const logo = eval(LOGO);
      return [...document.querySelectorAll(".screen.is-active .comp-card")].map(c => ({ nome: c.querySelector(".comp-name").textContent.trim(), ...logo(c.querySelector("img")) }));
    }, LOGO_JS);
    const ruins5 = r.filter(x => !x.ok || GENERICO.test(x.nome)).map(x => `"${x.nome}" ${x.gerado ? "com o emblema gerado" : x.arq}`);
    confere("T5", `a tela "Competições" (pro): os ${r.length} logos reais`, r.length > 0 && ruins5.length === 0, ruins5);
  }
  await cx.close();
}

/* ---------- T3 o save antigo com a copa de uma divisão de baixo ---------- */
if (quer("T3") || quer("T0") || quer("T7")) {
  const ruins = [];
  for (const lg of BAIXO) {
    // o save como a main gravava: buildCompetition("domestic", lg) com o nome do CUP_NAME ("Copa Brasil"…; "Copa" sem ele)
    const velhos = { br2: "Copa Brasil", en2: "Copa Inglaterra", it2: "Copa Itália", es2: "Copa Espanha" };
    const { cx, p } = await abre("pro");
    await p.evaluate(([lg, nomeVelho]) => {
      const ids = TM.data.league(lg).clubIds.slice().sort((a, b) => TM.data.clubRating(b) - TM.data.clubRating(a)).slice(0, 16);
      TM.storage.write("compmode", { name: nomeVelho, isNation: false, kind: "ko", userId: ids[3], catKey: "domestic", compId: lg,
        teamIds: ids, rounds: [], roundIndex: 0, aliveUser: true, championId: null, twoLeg: true });
      TM.ui.go("compmode");
    }, [lg, velhos[lg] || "Copa"]);
    await imagensProntas(p);
    const hub = await p.evaluate(LOGO => {
      const logo = eval(LOGO), ban = document.querySelector(".screen.is-active .comp-banner");
      let top = TM.storage.read("compmode", {}).compId; while (TM.comp.DIV_UP_MAP[top]) top = TM.comp.DIV_UP_MAP[top];
      const pais = TM.data.competition("cup-" + top);
      return { pais: pais && pais.name, arqPais: "cup-" + top, sub: (document.querySelector(".screen.is-active .ch-sub") || {}).textContent,
        banner: ban ? ban.querySelector(".comp-banner-name").textContent : null, logo: ban ? logo(ban.querySelector("img")) : null,
        bsub: ban && ban.querySelector(".comp-banner-sub") ? ban.querySelector(".comp-banner-sub").textContent : null,
        fundo: ban ? getComputedStyle(ban.querySelector("img")).backgroundColor : null,
        jogo: !!document.querySelector(".screen.is-active .next-match"), salvo: TM.storage.read("compmode", {}).name };
    }, LOGO_JS);
    if (lg === "br2") { await semAnimacao(p); await p.screenshot({ path: path.join(PASTA, "t3-save-antigo-br2.png"), fullPage: true }).catch(() => {}); }
    if (!hub.jogo) ruins.push(`${lg}: o hub não abriu o próximo jogo`);
    if (!(hub.sub === hub.pais && hub.banner === hub.pais && hub.salvo === hub.pais)) ruins.push(`${lg}: o nome no hub ${JSON.stringify({ sub: hub.sub, banner: hub.banner, salvo: hub.salvo })}, a copa do país "${hub.pais}"`);
    if (!(hub.logo && hub.logo.ok && hub.logo.arq === hub.arqPais)) ruins.push(`${lg}: o logo do hub ${JSON.stringify(hub.logo)} (a copa do país: ${hub.arqPais})`);
    if (hub.bsub === hub.banner) ruins.push(`${lg}: o banner com o nome duas vezes: "${hub.banner}"`);
    if (hub.fundo !== "rgb(255, 255, 255)") ruins.push(`${lg}: o logo do banner sem a plaquinha branca: ${hub.fundo}`);
    // o chaveamento e "Minhas Carreiras"
    const resto = await p.evaluate(() => {
      TM.ui.go("compmode-view");
      const chave = document.querySelectorAll(".screen.is-active .tie").length;
      TM.ui.go("saves");
      const card = [...document.querySelectorAll(".screen.is-active .save-card .save-name")].map(x => x.textContent.trim());
      return { chave, card };
    });
    if (resto.chave !== 8) ruins.push(`${lg}: o chaveamento com ${resto.chave} confrontos (8)`);
    if (resto.card.indexOf(hub.pais) < 0) ruins.push(`${lg}: "Minhas Carreiras" mostra ${JSON.stringify(resto.card)}, não "${hub.pais}"`);
    await cx.close();
  }
  confere("T3", `o save antigo com a copa de uma divisão de baixo (${BAIXO.join(", ")}): o hub abre com o nome e o logo da copa do país, o chaveamento e "Minhas Carreiras"`, ruins.length === 0, ruins);
}

/* ---------- T4 a carreira numa divisão de baixo ---------- */
if (quer("T4") || quer("T0") || quer("T7")) {
  const ruins = [];
  const { cx, p } = await abre("pro");
  for (const lg of BAIXO) {
    const r = await p.evaluate(async ([lg, LOGO]) => {
      const logo = eval(LOGO), clube = TM.data.league(lg).clubIds[0];
      const c = TM.comp.newClubCareer(clube, { clubId: clube, currency: "eur", injection: 0, coachName: "Teste", coachMode: "create", board: "intermediaria", role: "treinador", allowRestart: false, noSack: false, sackMode: "propostas" });
      const certo = c.comps.cup && c.comps.cup.name;
      // a temporada de antes: a França B e a Alemanha B guardavam "Copa Nacional"
      if (c.comps.cup) c.comps.cup.name = "Copa Nacional";
      TM.storage.saveCoachCareer(c);
      TM.ui.go("coach-hub");
      TM.ui.go("coach-comps", { tab: "cup" });
      await new Promise(ok => { const t0 = Date.now(); (function v() { const im = [...document.querySelectorAll(".screen.is-active img")]; if (im.every(i => i.complete) || Date.now() - t0 > 15000) ok(); else setTimeout(v, 100); })(); });
      await new Promise(ok => setTimeout(ok, 200));
      const abas = [...document.querySelectorAll(".screen.is-active .comp-tab")].map(t => ({ nome: t.querySelector(".ct-name").textContent.trim(), ...logo(t.querySelector("img")) }));
      const cab = document.querySelector(".screen.is-active .comp-head img");
      let top = lg; while (TM.comp.DIV_UP_MAP[top]) top = TM.comp.DIV_UP_MAP[top];
      return { abas, cab: cab ? logo(cab) : null, certo, pais: (TM.data.competition("cup-" + top) || {}).name, arqPais: "cup-" + top };
    }, [lg, LOGO_JS]);
    if (lg === "br2") { await semAnimacao(p); await p.screenshot({ path: path.join(PASTA, "t4-carreira-br2.png"), fullPage: true }).catch(() => {}); }
    const copa = r.abas.find(a => a.arq === r.arqPais || a.nome === r.certo);
    if (!copa) ruins.push(`${lg}: sem a aba da copa (${JSON.stringify(r.abas)})`);
    else {
      if (!(copa.ok && copa.arq === r.arqPais)) ruins.push(`${lg}: o logo da aba da copa ${JSON.stringify(copa)} (a copa do país: ${r.arqPais})`);
      if (copa.nome !== r.pais) ruins.push(`${lg}: a aba da copa "${copa.nome}", a copa do país "${r.pais}"`);
    }
    if (r.certo !== r.pais) ruins.push(`${lg}: a copa montada pela temporada "${r.certo}", a do país "${r.pais}"`);
    r.abas.filter(a => !a.ok || GENERICO.test(a.nome)).forEach(a => ruins.push(`${lg}: a aba "${a.nome}" ${a.gerado ? "com o emblema gerado" : a.arq}`));
    if (!(r.cab && r.cab.ok)) ruins.push(`${lg}: o logo grande da aba ativa ${JSON.stringify(r.cab)}`);
  }
  await cx.close();
  confere("T4", `a carreira numa divisão de baixo (${BAIXO.join(", ")}): as abas de "Competições" com o logo real e o nome da copa do país`, ruins.length === 0, ruins);
}

/* ---------- T8 a plaquinha branca: a tela de título da carreira e a legenda das zonas ---------- */
// (na pro o logo REAL escuro — a Copa do Brasil, a Libertadores — sumia no fundo escuro: os dois ganham a plaquinha branca,
// como a lista; na pública o emblema gerado tem fundo próprio e fica sem ela; nos dois temas)
if (quer("T8") || quer("T0") || quer("T7")) {
  const ruins = [], visto = {};
  for (const ed of ["pro", "public"]) for (const tema of ["escuro", "claro"]) {
    const { cx, p } = await abre(ed);
    const PREP = `(LOGO) => {
      const logo = eval(LOGO);
      const prontas = () => new Promise(ok => { const t0 = Date.now(); (function v() { const im = [...document.querySelectorAll(".screen.is-active img")]; if (im.every(i => i.complete) || Date.now() - t0 > 15000) ok(); else setTimeout(v, 100); })(); });
      const parado = () => new Promise(ok => { const t0 = Date.now(); (function v() { if (document.getAnimations().every(a => a.playState !== "running") || Date.now() - t0 > 5000) ok(); else setTimeout(v, 50); })(); });
      const ficha = i => { const cs = getComputedStyle(i); return { ...logo(i), fundo: cs.backgroundColor, pad: parseFloat(cs.paddingTop), raio: parseFloat(cs.borderTopLeftRadius) }; };
      const nova = lg => { const id = TM.data.league(lg).clubIds[0]; return TM.comp.newClubCareer(id, { clubId: id, currency: "eur", injection: 0, coachName: "Teste", coachMode: "create", board: "intermediaria", role: "treinador", allowRestart: false, noSack: false, sackMode: "propostas" }); };
      return { prontas, parado, ficha, nova };
    }`;
    // a legenda das zonas (a 1ª divisão do Brasil: Libertadores, a fase pré, Sul-Americana e o rebaixamento)
    const zonas = await p.evaluate(async ([tema, LOGO, PREP]) => {
      if (tema === "claro") TM.ui.applyTheme("light");
      const { prontas, parado, ficha, nova } = eval(PREP)(LOGO);
      TM.storage.saveCoachCareer(nova("br"));
      TM.ui.go("coach-hub"); TM.ui.go("coach-comps", { tab: "league" });
      await prontas(); await parado();
      const z = document.querySelector(".screen.is-active .zone-key"); if (z) z.scrollIntoView({ block: "center" });
      return [...document.querySelectorAll(".screen.is-active .zone-key .zk-logo")].map(ficha);
    }, [tema, LOGO_JS, PREP]);
    if (tema === "escuro" || ed === "pro") await p.screenshot({ path: path.join(PASTA, `t8-zonas-${ed}-${tema}.png`) }).catch(() => {});
    // a tela de título: a copa ganha numa carreira da Série B (o compIdFor dá a Copa do Brasil)
    const r = await p.evaluate(async ([LOGO, PREP]) => {
      const { prontas, parado, ficha, nova } = eval(PREP)(LOGO);
      const c = nova("br2");
      c.comps.cup.championId = c.teamId; c.titlesShown = {}; c.titlesShown[c.season + "-league"] = true;
      TM.storage.saveCoachCareer(c);
      TM.ui.go("coach-title");
      await prontas(); await parado();
      const t = document.querySelector(".screen.is-active .tc-logo");
      return { titulo: t ? ficha(t) : null, nomeTitulo: (document.querySelector(".screen.is-active .tc-name") || {}).textContent };
    }, [LOGO_JS, PREP]);
    r.zonas = zonas;
    if (tema === "escuro" || ed === "pro") await p.screenshot({ path: path.join(PASTA, `t8-titulo-${ed}-${tema}.png`), fullPage: true }).catch(() => {});
    const k = `${ed} ${tema}`; visto[k] = { zonas: r.zonas.length, titulo: r.titulo && (r.titulo.arq || (r.titulo.gerado ? "gerado" : "?")) };
    const itens = r.zonas.map((z, i) => ["a zona " + (i + 1), z]).concat([["o título", r.titulo]]);
    if (r.zonas.length < 3) ruins.push(`${k}: a legenda das zonas com ${r.zonas.length} logos`);
    if (!r.titulo) ruins.push(`${k}: a tela de título sem o logo (${r.nomeTitulo})`);
    for (const [onde, z] of itens) {
      if (!z) continue;
      if (ed === "pro") {
        if (!z.ok) ruins.push(`${k}: ${onde} sem o logo real (${z.gerado ? "o emblema gerado" : z.arq})`);
        if (z.fundo !== "rgb(255, 255, 255)" || !(z.pad > 0) || !(z.raio > 0)) ruins.push(`${k}: ${onde} (${z.arq}) sem a plaquinha branca: fundo ${z.fundo}, padding ${z.pad}, raio ${z.raio}`);
      } else {
        if (!z.gerado) ruins.push(`${k}: ${onde} sem o emblema gerado (${z.arq})`);
        if (z.fundo !== "rgba(0, 0, 0, 0)") ruins.push(`${k}: ${onde} com fundo no emblema gerado (${z.fundo})`);
      }
    }
    if (ed === "pro" && r.titulo && r.titulo.arq !== "cup-br") ruins.push(`${k}: o título da Copa na Série B com o logo ${r.titulo.arq} (cup-br)`);
    await cx.close();
  }
  confere("T8", "a plaquinha branca no logo real da tela de título e da legenda das zonas (pro; a pública com o emblema gerado sem ela), no escuro e no claro", ruins.length === 0, ruins.length ? ruins : visto);
}

/* ---------- T6 a pública ---------- */
if (quer("T6") || quer("T0")) {
  const { cx, p } = await abre("public");
  const paises = await p.evaluate(() => new Set(TM.data.world().leagues.map(l => l.nation)).size);
  const itens = await listaNaTela(p, "clubcup");
  await semAnimacao(p); await p.screenshot({ path: path.join(PASTA, "t6-copas-publica.png"), fullPage: true }).catch(() => {});
  const nomes = await p.evaluate(() => TM.data.world().leagues.map(l => l.id).filter(id => !TM.comp.DIV_UP_MAP[id]).map(id => (TM.data.competition("cup-" + id) || {}).name));
  const ruins = [];
  const copas = itens.filter(i => nomes.indexOf(i.nome) >= 0);
  if (copas.length !== paises || itens.length !== paises + 3) ruins.push(`${itens.length} itens, ${copas.length} copas nacionais registradas para ${paises} países: ${itens.map(i => i.nome).join(", ")}`);
  itens.forEach(i => { if (!i.gerado || i.arq) ruins.push(`"${i.nome}": ${i.arq ? "o logo real " + i.arq : "sem o emblema gerado"}`); if (GENERICO.test(i.nome)) ruins.push(`nome genérico "${i.nome}"`); });
  confere("T6", `a pública: ${itens.length} itens com o emblema gerado (nada licenciado), uma copa por país`, ruins.length === 0, ruins);
  await cx.close();
}

confere("T7", "nenhum pedido de logo de competição que não existe (404 em assets/competicoes)", semLogo.length === 0, [...new Set(semLogo)]);
confere("T0", "nenhum erro na página nem tela de recuperação", errosPagina.length === 0, errosPagina);
await nav.close(); await srv.fechar();
console.log(`${falhas ? "REPROVOU" : "PASSOU"}: ${total - falhas} de ${total} itens (${RAIZ === AQUI ? "esta pasta" : RAIZ}; prints em ${PASTA})`);
process.exit(falhas ? 1 : 0);
