#!/usr/bin/env node
/* As listas de competições com o logo (dono, com o print do celular da edição pro, "Escolha a competição" → Copas de Clubes:
   "mn cadê img n pode isso n" — "Copa Brasil", "Copa Inglaterra", "Copa Itália", "Copa Espanha" e três "Copa", todas com o
   emblema gerado "C" no lugar do logo). A causa: o js/compmode.js criava uma copa nacional para CADA liga do mundo, também
   para as divisões de baixo (br2, br3, en2, it2, es2, fr2, de2), que não têm copa própria nem logo (cup-br2.png não existe),
   com o nome do CUP_NAME (e "Copa" quando nem ele tinha). A copa do país é uma só, a da 1ª divisão (TM.comp.cupOf/cupName,
   como a carreira). Também: o nome dentro da competição era o do CUP_NAME ("Copa Brasil" dentro, "Copa do Brasil" na lista) e
   a carreira numa divisão de baixo mostrava o emblema gerado na aba da copa (compIdFor "cup-br2") e "Copa Nacional" na França B
   e na Alemanha B.

   Em Node (padrão; o rng.js, o data.js, o viverde.js, o engine.js, o tournament.js, o competitions.js e o compmode.js num vm,
   a tela montada com nós falsos):
     N1 a lista das copas de clubes na pro: uma copa por país (nenhuma divisão de baixo), cada uma com a copa registrada e o
        arquivo do logo em assets/competicoes, o nome real (o registrado), sem "Copa"/"Copa Nacional" sozinho e sem repetir
     N2 o nome dentro da competição (a tela de escolher o time) igual ao da lista, em cada item das 3 listas
     N3 as 3 listas do Modo Competição na pro (ligas, copas de clubes com as continentais, seleções): todo item com o logo
        registrado e o arquivo, nome real sem repetir
     N4 a pública: as mesmas copas, uma por país, com os nomes genéricos registrados (o emblema gerado é de propósito)
     N5 a copa da carreira (a newClubCareer com o 1º clube de cada liga, nas duas edições): o nome da copa do país, nunca
        "Copa Nacional"
     A copa da carreira por dentro (a chave, o calendário e o fim), com a temporada inteira jogada pelo motor do TM (o js/engine.js):
     N6 a chave de cada liga, nas duas edições: TODAS as divisões do país (os 16 melhores da 1ª + 16 da 2ª; 16 + 8 + 8 no
        Brasil), o clube do usuário sempre dentro — a França B e a Alemanha B tinham só a própria divisão
     N7 a temporada inteira na França e na Alemanha (fr, fr2, de, de2) e nos outros países com 2 ou 3 divisões, ganhando tudo e
        perdendo em cada fase: a copa sempre chega à final e tem campeão, as datas (4 dias entre dois jogos, um jogo da liga
        entre duas datas da copa, a temporada dentro do ano), os prêmios por fase e a vaga continental do campeão
     N8 o save antigo no meio da temporada (fr, fr2, de, de2 com a chave de 16 da main): a mesma chave e o mesmo calendário até
        o fim, sem erro; a temporada seguinte com as duas divisões
     N9 o save antigo com a chave de 32 e só 8 datas (Brasil, Inglaterra, Itália, Espanha): a final entra no calendário e é
        jogada (na main quem passava da semifinal nunca jogava a final); carregar de novo não muda nada
     N10 os países de uma divisão só com 16 clubes ou mais: a chave e o calendário iguais aos de antes, data por data
     N11 a Suíça e o Paraguai (12 clubes): a temporada chega ao fim, também num save antigo com a chave de 12, e a copa deles no
        Modo Competição (a chave de 12 parava na 3ª fase, com 3 clubes)
     A mesma classe de defeito (a chave que não fecha, a data que falta, a temporada que não acaba) em cada modo, com o placar
     sorteado pela força no lugar do motor:
     N12 a temporada inteira nas 30 ligas, nas duas edições, como treinador e como diretor, ganhando, perdendo e com placares
        sorteados: a liga inteira, cada copa com a chave em potência de 2, os grupos cheios e um campeão em cada competição
     N13 a continental II: grupos cheios em cada região (a da América do Norte tinha 8 grupos com 30 clubes e parava no 3º jogo:
        quem ficava do 7º ao 12º nos EUA ou no México, ou caía na fase pré, não terminava a temporada), também no save antigo
     N14 o técnico que troca de clube, demitido no meio ou no fim da temporada: a temporada do clube novo inteira, e o campeão
        continental de antes só na região dele (o Arsenal entrava na Libertadores de quem ia para o Brasil)
     N15 o Modo Competição inteiro pelas telas: cada liga, copa, continental e copa de seleções, do 1º jogo ao campeão
     N16 a seleção numa liga curta: a Copa até a final e as 4 rodadas das Eliminatórias (com 12 clubes a temporada do clube acaba no
        dia 112 e a estreia na Copa é no 116)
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
     T9 a aba da copa na carreira da França B, da Alemanha B e da Suíça: a chave desenhada com as duas divisões (16 jogos na 1ª
        fase, os 32 escudos carregados; 4 jogos na Suíça) e o hub com o jogo da copa marcado
     T10 a seleção depois do fim da temporada do clube (a Suíça): o cartão no início da carreira, avançar até a convocação, convocar,
        avançar até o jogo e o botão de jogar; sem o que jogar, o cartão não aparece
     T0 nenhum erro na página nem tela de recuperação
   Uso: node ferramentas/testar-copas.mjs [--partes N: os blocos em Node em N processos ao mesmo tempo] [--tela] [--so N1,T3] [--raiz <pasta do TM>: mede outra versão, como a da main]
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
// em partes, os grupos com o tempo parecido (o resto do que o mundo de cada um faz fica no mesmo processo)
if (args.includes("--partes") && !TELA) {
  const { emPartes } = await import("./lib/partes.mjs"), resto = args.filter((a, i) => !["--partes", "--so"].includes(a) && !["--partes", "--so"].includes(args[i - 1]));
  const grupos = ["N14", "N12,N13,N15", "N7,N8", "N1,N2,N3,N4,N5,N6,N9,N10,N11,N16"].map(g => g.split(",").filter(quer).join(",")).filter(Boolean);
  process.exit(await emPartes(import.meta.url, grupos.map(g => ["--so", g, ...resto]), +opt("--partes", 4)));
}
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
  const rotas = {}, guardado = {}, avisos = [];
  const no = (tag, attrs, kids) => {
    const n = { tag, attrs: attrs || {}, kids: [], appendChild(k) { if (k) this.kids.push(k); return k; }, insertBefore(k) { if (k) this.kids.unshift(k); return k; },
      addEventListener(ev, fn) { (this.attrs.on = this.attrs.on || {})[ev] = fn; }, querySelectorAll() { return []; }, classList: { add() {}, remove() {}, toggle() {} } };
    (kids || []).forEach(k => { if (k) n.kids.push(k); });
    return n;
  };
  ctx.TM = {
    storage: { edition: () => edicao, read: (k, f) => (k in guardado ? JSON.parse(guardado[k]) : f), write: (k, v) => { guardado[k] = JSON.stringify(v); return true; },
      remove: k => { delete guardado[k]; }, saveCoachCareer: () => true, readRaw: () => null, writeRaw: () => true,
      removeRaw: () => {}, suUnlocked: () => false, settings: () => ({ realism: 4 }) },
    ui: { el: no, register: (n, fn) => { rotas[n] = fn; }, go: () => {}, topbar: t => no("topbar", { text: t }), button: (t, fn) => no("button", { text: t, on: { click: fn } }),
      toast() {}, ovBadge: () => no("span"), applyCompTheme() {}, compBanner: () => null, optionsMenu() {}, confirm() {} },
    img: { compImg: (c, cls) => no("img", { compImg: typeof c === "string" ? c : c && c.id, class: cls }), clubImg: () => no("img"), nationImg: () => no("img"), playerImg: () => no("img"), coachImg: () => no("img") },
    notify: { push(c, n) { avisos.push(n); } }
  };
  for (const f of ["js/rng.js", "js/data.js", "js/viverde.js", "js/engine.js", "js/tournament.js", "js/competitions.js", "js/compmode.js"]) {
    vm.runInContext(fs.readFileSync(path.join(RAIZ, f), "utf8"), ctx, { filename: f });
  }
  return { TM: ctx.TM, rotas, avisos };
}
// uma carreira nova no clube
const nova = (X, id) => X.TM.comp.newClubCareer(id, { clubId: id, currency: "eur", injection: 0, coachName: "Teste", coachMode: "create", board: "intermediaria", role: "treinador", allowRestart: false, noSack: false, sackMode: "propostas" });
// joga a temporada da carreira (até o fim ou até o `para` dizer): a copa, o usuário vence as `fases` primeiras e perde a seguinte;
// o resto, vence tudo. Devolve os jogos: { key, label, dia, i (a data no calendário) }
function joga(X, c, fases, para) {
  const C = X.TM.comp, jogos = [];
  for (let g = 0; g < 200; g++) {
    if (para && para(c, jogos)) break;
    const p = C.advanceToUserMatch(c);
    if (!p || p.seasonEnd) break;
    const vence = p.key !== "cup" || c.comps.cup.roundIndex < fases, casa = p.homeId === c.teamId;
    jogos.push({ key: p.key, label: p.label, dia: C.matchDay(c.matchNo || 0), i: c.orderIndex, rodada: p.key === "cup" ? c.comps.cup.roundIndex : null });
    C.applyUserResult(c, vence === casa ? 2 : 0, vence === casa ? 0 : 2, c.teamId);
  }
  return jogos;
}
// outra carreira na mesma página: o mundo volta a ser o de fábrica, como na tela "coach" (na versão de antes não voltava)
const deFabrica = X => { if (X.TM.comp.mundoDeFabrica) X.TM.comp.mundoDeFabrica(); };
// o carregamento de um jogo salvo: vai e volta do JSON e passa pela migração, como o hub da carreira
function recarrega(X, c) { const d = JSON.parse(JSON.stringify(c)); X.TM.comp.migrateCareer(d); return d; }
// as divisões do país de uma liga, de cima para baixo, pelo próprio mundo (br, br2, br3; fr, fr2)
const divisoes = (W, lg) => W.leagues.filter(l => l.nation === W.leagues.find(x => x.id === lg).nation).map(l => l.id).sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
const melhores = (X, lg, n) => X.TM.data.league(lg).clubIds.slice().sort((a, b) => X.TM.data.clubRating(b) - X.TM.data.clubRating(a)).slice(0, n);
// a chave certa: 1 divisão, os 16 melhores (8 com menos de 16 clubes); 2, 16 + 16; 3, 16 + 8 + 8; o usuário entra no lugar do último
function chaveCerta(X, W, lg, eu) {
  const d = divisoes(W, lg), n = X.TM.data.league(lg).clubIds.length;
  const ids = d.length === 3 ? [...melhores(X, d[0], 16), ...melhores(X, d[1], 8), ...melhores(X, d[2], 8)]
    : d.length === 2 ? [...melhores(X, d[0], 16), ...melhores(X, d[1], 16)] : melhores(X, lg, n >= 16 ? 16 : 8);
  if (!ids.includes(eu)) ids[ids.length - 1] = eu;
  return ids;
}
// o calendário como a main montava: 8 datas da copa sempre, logo depois da rodada da liga e antes do continental
function comOitoDatas(order) {
  const L = order.filter(k => k === "league").length, em = [1, 2, 3, 4, 5, 6, 7, 8].map(i => Math.round(i * L / 9)), out = [];
  let lr = 0;
  for (const k of order.filter(k => k !== "cup")) { out.push(k); if (k === "league") { lr++; em.filter(e => e === lr).forEach(() => out.push("cup")); } }
  return out;
}
// a copa de um save antigo (como a main gravava): os 16 melhores da própria divisão e o calendário com 8 datas
function saveAntigo(X, c, ids, nome) {
  if (!ids.includes(c.teamId)) ids[ids.length - 1] = c.teamId;
  c.comps.cup = { type: "ko", key: "cup", name: nome, teamIds: ids, rounds: [], roundIndex: 0, aliveUser: true, championId: null, twoLeg: true };
  c.order = comOitoDatas(c.order);
  return c;
}
const iguais = (a, b) => JSON.stringify(a) === JSON.stringify(b), mesmos = (a, b) => iguais(a.slice().sort(), b.slice().sort());
// os itens de uma lista (compmode-list): { nome, logo }
function itensDaLista(rotas, cat) {
  const tela = { kids: [], appendChild(k) { this.kids.push(k); return k; } };
  rotas["compmode-list"](tela, { cat });
  const out = [], anda = n => { if (!n || typeof n !== "object") return; if (n.tag === "button" && n.attrs.class === "comp-list-item") out.push(n); (n.kids || []).forEach(anda); };
  tela.kids.forEach(anda);
  return out.map(b => {
    let nome = null, logo = null, sub = null, cliques = b.attrs.on && b.attrs.on.click;
    const anda2 = n => { if (!n || typeof n !== "object") return; if (n.attrs && n.attrs.class === "cli-name") nome = n.attrs.text; if (n.attrs && n.attrs.class === "cli-sub") sub = n.attrs.text; if (n.tag === "img" && n.attrs.compImg) logo = n.attrs.compImg; (n.kids || []).forEach(anda2); };
    anda2(b);
    return { nome, logo, sub, cliques };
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

  bloco("N6", "a chave da copa em cada liga: todas as divisões do país, o clube do usuário sempre dentro", (ok, nota) => {
    const tam = {};
    for (const [ed, X] of [["pro", PRO], ["pública", PUB]]) {
      const w = X.TM.data.world();
      for (const lg of w.leagues) for (const [quem, eu] of [["o melhor", melhores(X, lg.id, 1)[0]], ["o pior", melhores(X, lg.id, 99).at(-1)]]) {
        const cup = nova(X, eu).comps.cup, certa = chaveCerta(X, w, lg.id, eu);
        if (ed === "pro") tam[lg.id] = cup.teamIds.length;
        ok(mesmos(cup.teamIds, certa), `${ed} ${lg.id} (${quem}): a chave com ${cup.teamIds.length} clubes de ${[...new Set(cup.teamIds.map(id => X.TM.data.club(id).leagueId))].join(" + ")}, a certa com ${certa.length} de ${divisoes(w, lg.id).join(" + ")}`);
        ok(new Set(cup.teamIds).size === cup.teamIds.length && cup.teamIds.includes(eu), `${ed} ${lg.id} (${quem}): clube repetido ou o usuário fora da chave`);
      }
    }
    nota(["fr", "fr2", "de", "de2", "br3", "pt", "ch"].map(l => `${l} ${tam[l]}`).join(", "));
  });

  const DUAS = W.leagues.map(l => l.id).filter(l => divisoes(W, l).length > 1);
  bloco("N7", "a temporada inteira até a final da copa (fr, fr2, de, de2 e os outros países com mais de uma divisão)", (ok, nota) => {
    let n = 0, ult = 0; const vagas = {};
    for (const lg of ["fr", "fr2", "de", "de2", ...DUAS.filter(l => !/^(fr|de)2?$/.test(l))]) for (let fases = 0; fases <= 5; fases++) {
      const X = PRO, eu = melhores(X, lg, 99)[4], c = nova(X, eu), onde = `${lg}, ${fases === 5 ? "ganhando tudo" : "perdendo na fase " + (fases + 1)}`;
      X.avisos.length = 0;
      const js = joga(X, c, fases), cup = c.comps.cup, dc = js.filter(j => j.key === "cup"); n++;
      ok(!!cup.championId, `${onde}: a copa acabou sem campeão (as fases: ${cup.rounds.map(r => r.length).join("/")})`);
      ok(iguais(cup.rounds.map(r => r.length), [16, 8, 4, 2, 1]), `${onde}: as fases ${cup.rounds.map(r => r.length).join("/")} (16/8/4/2/1)`);
      ok((cup.championId === eu) === (fases === 5), `${onde}: o campeão ${cup.championId === eu ? "é o usuário" : "não é o usuário"}`);
      ok(dc.length === 2 * Math.min(5, fases + 1), `${onde}: ${dc.length} jogos do usuário na copa`);
      if (fases >= 4) ok(dc.slice(-2).map(j => j.label).join() === "Final · Ida,Final · Volta", `${onde}: os 2 últimos jogos da copa: ${dc.slice(-2).map(j => j.label).join(", ")}`);
      // o calendário: um jogo a cada 4 dias, uma rodada da liga entre duas datas da copa, a temporada dentro do ano
      ok(js.every((j, i) => !i || j.dia - js[i - 1].dia === 4), `${onde}: dois jogos com menos de 4 dias`);
      const oc = c.order.map((k, i) => (k === "cup" ? i : -1)).filter(i => i >= 0);
      ok(oc.every((i, k) => !k || c.order.slice(oc[k - 1], i).includes("league")), `${onde}: duas datas da copa sem rodada da liga no meio`);
      ok(js.filter(j => j.key === "league").length === c.comps.league.fixtures.length, `${onde}: ${js.filter(j => j.key === "league").length} rodadas da liga`);
      ult = Math.max(ult, js.at(-1).dia);
      // os prêmios por fase: um por fase vencida
      const pr = X.avisos.filter(a => a.title === "Premiação por fase" && a.text.includes(cup.name)).length;
      ok(pr === Math.min(5, fases), `${onde}: ${pr} prêmios da copa por fase para ${Math.min(5, fases)} fases vencidas`);
      ok(c.honours.length === 1 && !!c.honours[0].cupChampion === (fases === 5) && c.lastCupChampion === cup.championId, `${onde}: o título gravado ${JSON.stringify(c.honours)}`);
    }
    // a vaga continental do campeão da copa: também para quem ganhou jogando a 2ª divisão (sem subir). A França não tem a vaga da
    // copa (as 3 dela são da liga), como já era
    for (const lg of ["de2", "en2", "it2", "es2", "br2", "fr2"]) {
      const X = carrega("pro"), eu = melhores(X, lg, 99)[4], c = nova(X, eu);
      for (let g = 0; g < 200; g++) {
        const p = X.TM.comp.advanceToUserMatch(c); if (!p || p.seasonEnd) break;
        const casa = p.homeId === eu, v = p.key === "cup" ? [2, 0] : c.comps.league.round % 2 ? [1, 0] : [0, 1];
        X.TM.comp.applyUserResult(c, casa ? v[0] : v[1], casa ? v[1] : v[0], eu);
      }
      const pos = c.honours[0].leaguePos;
      X.TM.comp.newSeason(c);
      vagas[lg] = c.contVia;
      if (pos <= 4) continue;
      ok(c.leagueId === lg || pos > 16, `${lg}: a divisão mudou (${c.leagueId}, ${pos}º)`);
      if (lg !== "fr2") ok(!!c.comps.cont && c.contVia === "campeão da copa", `${lg}: o campeão da copa (${pos}º na liga) sem a vaga continental (${c.contVia})`);
    }
    ok(ult < 330, `a temporada passa de 330 dias (${ult})`);
    nota(`${n} temporadas, a mais longa acaba no dia ${ult}; a vaga do campeão: ${Object.keys(vagas).map(l => l + " " + (vagas[l] || "—")).join(", ")}`);
  });

  bloco("N8", "o save antigo no meio da temporada (fr, fr2, de, de2 com a chave de 16): a mesma chave até o fim, a próxima com as duas divisões", (ok, nota) => {
    let n = 0;
    let X = null;
    for (const lg of ["fr", "fr2", "de", "de2"]) for (const [corte, fases] of [[3, 5], [17, 5], [25, 2], [30, 0], [41, 5]]) {
      if (corte === 3) X = carrega("pro"); else deFabrica(X);   // (a virada de temporada muda os clubes de divisão)
      const eu = melhores(X, lg, 99)[6], onde = `${lg}, no jogo ${corte + 1}, ${fases === 5 ? "vivo na copa" : "caiu na fase " + (fases + 1)}`; n++;
      let c = saveAntigo(X, nova(X, eu), melhores(X, lg, 16), "Copa Nacional");
      joga(X, c, fases, (c, js) => js.length >= corte);
      const antes = JSON.stringify([c.comps.cup.teamIds, c.comps.cup.rounds, c.order, c.orderIndex]);
      c = recarrega(X, c);
      ok(JSON.stringify([c.comps.cup.teamIds, c.comps.cup.rounds, c.order, c.orderIndex]) === antes, `${onde}: a chave ou o calendário da temporada em andamento mudou`);
      joga(X, c, fases);
      ok(!!c.comps.cup.championId && iguais(c.comps.cup.rounds.map(r => r.length), [8, 4, 2, 1]), `${onde}: a copa antiga não acabou (${c.comps.cup.rounds.map(r => r.length).join("/")})`);
      ok(c.pending && c.pending.seasonEnd && c.honours.length === 1, `${onde}: a temporada não acabou`);
      X.TM.comp.newSeason(c); c = recarrega(X, c);
      const certa = chaveCerta(X, X.TM.data.world(), c.leagueId, eu);
      ok(c.season === 2 && mesmos(c.comps.cup.teamIds, certa), `${onde}: a temporada seguinte com ${c.comps.cup.teamIds.length} clubes na copa (${certa.length}, das duas divisões)`);
      joga(X, c, 5);
      ok(c.comps.cup.championId === eu, `${onde}: a copa da temporada seguinte sem a final`);
    }
    nota(n + " saves");
  });

  bloco("N9", "o save antigo com a chave de 32 e só 8 datas (br, br2, br3, en, en2, it, it2, es, es2): a final entra no calendário", (ok, nota) => {
    let n = 0;
    for (const lg of DUAS.filter(l => !/^(fr|de)2?$/.test(l))) for (const [corte, fases] of [[2, 5], [20, 5], [999, 5], [999, 3], [30, 1]]) {
      const X = PRO, eu = melhores(X, lg, 99)[5], onde = `${lg}, ${corte === 999 ? "na última rodada da liga" : "no jogo " + (corte + 1)}, ${fases === 5 ? "vivo na copa" : "caiu na fase " + (fases + 1)}`; n++;
      let c = saveAntigo(X, nova(X, eu), chaveCerta(X, W, lg, eu), "Copa");
      // 999: na última rodada da liga, já marcada (as 8 datas da copa gastas: na main a final nunca vinha)
      joga(X, c, fases, (c, js) => js.length >= corte || (corte === 999 && c.comps.league.round === c.comps.league.fixtures.length - 1 && c.order[c.orderIndex] === "league"));
      if (corte === 999) X.TM.comp.advanceToUserMatch(c);
      const chave = JSON.stringify([c.comps.cup.teamIds, c.comps.cup.rounds]), pend = JSON.stringify(c.pending), oi = c.orderIndex, ate = JSON.stringify(c.order.slice(0, oi + 1));
      c = recarrega(X, c);
      ok(JSON.stringify([c.comps.cup.teamIds, c.comps.cup.rounds]) === chave && JSON.stringify(c.pending) === pend && c.orderIndex === oi && JSON.stringify(c.order.slice(0, oi + 1)) === ate, `${onde}: a chave, o jogo marcado ou as datas passadas mudaram`);
      const ordem = JSON.stringify(c.order);
      c = recarrega(X, c);
      ok(JSON.stringify(c.order) === ordem, `${onde}: carregar de novo mudou o calendário`);
      const js = joga(X, c, fases), cup = c.comps.cup;
      ok(!!cup.championId && iguais(cup.rounds.map(r => r.length), [16, 8, 4, 2, 1]), `${onde}: a copa sem a final (${cup.rounds.map(r => r.length).join("/")})`);
      ok((cup.championId === eu) === (fases === 5), `${onde}: o campeão ${cup.championId}`);
      ok(c.pending.seasonEnd && c.honours.length === 1 && js.some(j => j.key === "league"), `${onde}: a temporada não acabou`);
    }
    nota(n + " saves");
  });

  bloco("N10", "os países de uma divisão só (16 clubes ou mais): a chave e o calendário de antes, data por data", (ok, nota) => {
    const l1 = W.leagues.map(l => l.id).filter(l => divisoes(W, l).length === 1 && W.leagues.find(x => x.id === l).clubIds.length >= 16);
    for (const lg of l1) {
      const eu = melhores(PRO, lg, 99)[3], c = nova(PRO, eu);
      ok(mesmos(c.comps.cup.teamIds, melhores(PRO, lg, 16)), `${lg}: a chave mudou`);
      ok(iguais(c.order, comOitoDatas(c.order)) && c.order.filter(k => k === "cup").length === 8, `${lg}: o calendário mudou (${c.order.filter(k => k === "cup").length} datas da copa)`);
      const js = joga(PRO, c, 4);
      ok(c.comps.cup.championId === eu && js.filter(j => j.key === "cup").length === 8, `${lg}: a copa (${c.comps.cup.rounds.map(r => r.length).join("/")})`);
    }
    nota(l1.length + " países");
  });

  bloco("N11", "a Suíça e o Paraguai (12 clubes): a temporada chega ao fim, também no save antigo, e a copa deles no Modo Competição", (ok, nota) => {
    for (const lg of ["ch", "py"]) {
      for (let fases = 0; fases <= 3; fases++) {
        const eu = melhores(PRO, lg, 99)[9], c = nova(PRO, eu), js = joga(PRO, c, fases), cup = c.comps.cup;
        ok(c.pending.seasonEnd && !!cup.championId && iguais(cup.rounds.map(r => r.length), [4, 2, 1]) && js.filter(j => j.key === "cup").length === 2 * Math.min(3, fases + 1), `${lg}, ${fases} fases vencidas: a copa ${cup.rounds.map(r => r.length).join("/")}, o campeão ${cup.championId}`);
      }
      // o save antigo com a chave de 12, na 1ª fase e depois da 2ª
      for (const corte of [2, 9]) {
        const eu = melhores(PRO, lg, 99)[4]; let c = saveAntigo(PRO, nova(PRO, eu), melhores(PRO, lg, 12), "Copa");
        joga(PRO, c, 5, (c, js) => js.length >= corte); const rodada = c.comps.league.round, tabela = JSON.stringify(c.comps.league.table);
        c = recarrega(PRO, c);
        ok(c.comps.league.round === rodada && JSON.stringify(c.comps.league.table) === tabela, `${lg}, o save antigo no jogo ${corte + 1}: a tabela da liga mudou ao carregar`);
        joga(PRO, c, 5);
        ok(c.pending.seasonEnd && c.comps.cup.championId === eu && c.comps.cup.teamIds.length === 8, `${lg}, o save antigo no jogo ${corte + 1}: a temporada não acabou`);
      }
      // o Modo Competição: a lista diz o número certo de clubes e a copa vai até o campeão (o usuário já fora: o hub simula o resto)
      const it = itensDaLista(PRO.rotas, "clubcup").find(i => i.logo === "cup-" + lg);
      ok(/ 8 clubes$/.test(it.sub), `${lg}: a lista diz "${it.sub}"`);
      for (const [quando, ids] of [["nova", melhores(PRO, lg, 8)], ["um save antigo", melhores(PRO, lg, 12)]]) {
        PRO.TM.storage.write("compmode", { name: it.nome, isNation: false, kind: "ko", userId: ids[0], catKey: "domestic", compId: lg, teamIds: ids, rounds: [], roundIndex: 0, aliveUser: false, championId: null, twoLeg: true });
        try { PRO.rotas["compmode-hub"]({ kids: [], appendChild(k) { this.kids.push(k); return k; } }); } catch (e) { ok(false, `${lg}, a copa ${quando} no Modo Competição: ${e.message}`); }
        const s = PRO.TM.storage.read("compmode", {});
        ok(s.teamIds.length === 8 && s.teamIds.includes(ids[0]), `${lg}, a copa ${quando} no Modo Competição com ${s.teamIds.length} clubes`);
        PRO.TM.storage.remove("compmode");
      }
    }
  });

  /* ---------- a temporada inteira em cada modo (o placar sorteado pela força no lugar do motor: o que se mede é a chave, as
     datas e o fim) ---------- */
  function rapido(X) {
    const forca = t => t.players.slice(0, 11).reduce((s, p) => s + p.overall, 0) / 11;
    X.TM.engine.simulate = (a, b) => {
      if (!a || !b || !(a.players || []).length || !(b.players || []).length) throw new Error(`um time que falta: ${a && a.name} x ${b && b.name}`);
      const d = (forca(a) - forca(b)) / 10, gols = m => { const L = Math.exp(-Math.max(0.2, m)); let k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return Math.min(9, k - 1); };
      return { score: [gols(1.4 + d), gols(1.1 - d)], events: [], goals: [] };
    };
    return X;
  }
  const RAP = { pro: rapido(carrega("pro")), public: rapido(carrega("public")) }, pot2 = n => n > 0 && (n & (n - 1)) === 0;
  // a temporada do clube até o fim: "ganha" e "perde" tudo, "sorteia" os placares. Devolve quantos jogos (200 = não acabou)
  function temporada(X, c, perfil, jogos = 200) {
    const C = X.TM.comp;
    for (let g = 0; g < jogos; g++) {
      const p = C.advanceToUserMatch(c);
      if (!p || p.seasonEnd) return g;
      if (!X.TM.data.club(p.homeId) || !X.TM.data.club(p.awayId)) throw new Error(`o adversário que falta na ${p.key} (${p.label})`);
      const v = perfil === "ganha", casa = p.homeId === c.teamId, r = () => Math.floor(Math.random() * 4);
      if (perfil === "sorteia") C.applyUserResult(c, r(), r(), Math.random() < 0.5 ? p.homeId : p.awayId);
      else C.applyUserResult(c, v === casa ? 2 : 0, v === casa ? 0 : 2, c.teamId);
    }
    return jogos;
  }
  // tudo o que a temporada tem de ter no fim: a liga inteira, cada copa com a chave em potência de 2, os grupos cheios, só clubes da
  // região no continental e um campeão em cada uma
  function defeitos(X, c) {
    const out = [], k = c.comps, reg = l => X.TM.comp.REGION[X.TM.comp.topDivOf(l)];
    if (!c.pending || !c.pending.seasonEnd) out.push("a temporada não acabou");
    if (k.league.round !== k.league.fixtures.length) out.push(`a liga parou na rodada ${k.league.round} de ${k.league.fixtures.length}`);
    if (!pot2(k.cup.teamIds.length) || !k.cup.championId) out.push(`a copa com ${k.cup.teamIds.length} clubes, ${k.cup.championId ? "com" : "sem"} campeão`);
    if (k.contPre && !k.contPre.championId) out.push("a fase pré sem fim");
    for (const q of ["cont", "cont2", "mundial"]) if (k[q]) {
      const t = k[q].tour, g = t.groups.map(x => x.teamIds.length);
      if (g.some(n => n !== g[0]) || (!t.liga && (g[0] !== 4 || !pot2(g.length)))) out.push(`${q}: os grupos ${g.join("/")}`);
      if (!t.championId) out.push(`${q}: sem campeão (${t.phase}, rodada ${t.groupRound})`);
      if (q !== "mundial") { const fora = t.groups.flatMap(x => x.teamIds).filter(id => reg(X.TM.data.club(id).leagueId) !== reg(c.leagueId)); if (fora.length) out.push(`${q}: ${fora.map(id => X.TM.data.club(id).name).join(", ")} de outra região`); }
    }
    return out;
  }
  const deCarreira = (X, id, mais) => { const c = X.TM.comp.newClubCareer(id, Object.assign({ clubId: id, currency: "eur", injection: 0, coachName: "Teste", coachMode: "create", board: "intermediaria", role: "treinador", allowRestart: false }, mais)); c.noSack = true; return c; };

  bloco("N12", "a temporada inteira em todas as ligas, como treinador e como diretor (ganhando tudo, perdendo tudo e com placares sorteados)", (ok, nota) => {
    let n = 0;
    for (const [ed, X] of Object.entries(RAP)) for (const L of X.TM.data.world().leagues) for (const role of ["treinador", "diretor"]) for (const [i, perfil] of ["ganha", "perde", "sorteia"].entries()) {
      const ids = melhores(X, L.id, 99), c = deCarreira(X, ids[[0, 6, ids.length - 1][i]], { role });
      let d; try { temporada(X, c, perfil); d = defeitos(X, c); } catch (e) { d = [e.message]; }
      n++; ok(!d.length, `${ed} ${L.id} (${ids.length} clubes), ${role} que ${perfil}: ${d.join("; ")}`);
    }
    nota(`${n} temporadas em ${RAP.pro.TM.data.world().leagues.length} ligas`);
  });
  bloco("N13", "a continental II em cada região: grupos cheios (a dos EUA e do México tinha 8 grupos com 30 clubes e parava no 3º jogo), também no save antigo", (ok, nota) => {
    const visto = {};
    for (const [ed, X] of Object.entries(RAP)) for (const [reg, lgs] of Object.entries({ na: ["us", "mx"], sa: ["br", "py"], as: ["jp", "ma"], eu: ["en", "ch"] })) for (const lg of lgs) for (let pos = 7; pos <= 12; pos++) {
      const eu = melhores(X, lg, 99)[pos - 1], c = deCarreira(X, eu), k = c.comps.cont2;
      if (!ok(!!k, `${ed} ${lg}, o ${pos}º: sem a continental II`)) continue;
      const g = k.tour.groups.map(x => x.teamIds.length), quer = reg === "na" ? 4 : 8;
      visto[reg] = `${g.length} grupos de ${g[0]}`;
      ok(g.length === quer && g.every(n => n === 4) && new Set(k.tour.groups.flatMap(x => x.teamIds)).size === quer * 4, `${ed} ${lg}, o ${pos}º: os grupos ${g.join("/")} (esperado ${quer} de 4)`);
      if (pos % 3) continue;
      let d; try { temporada(X, c, pos === 9 ? "ganha" : "perde"); d = defeitos(X, c); } catch (e) { d = [e.message]; }
      ok(!d.length, `${ed} ${lg}, o ${pos}º: ${d.join("; ")}`);
    }
    // quem cai na fase pré vai para ela; e o save antigo com os 8 grupos da main (os últimos vazios), parado no 1º jogo dela
    const X = RAP.pro;
    for (const lg of ["us", "mx"]) {
      let c = deCarreira(X, melhores(X, lg, 99)[4]);
      ok(!!c.comps.contPre, `${lg}: o 5º sem a fase pré`);
      let d; try { temporada(X, c, "perde"); d = defeitos(X, c); if (!c.comps.cont2) d.push("quem caiu na fase pré ficou sem a continental II"); } catch (e) { d = [e.message]; }
      ok(!d.length, `${lg}, o 5º que cai na fase pré: ${d.join("; ")}`);
      c = deCarreira(X, melhores(X, lg, 99)[7]);
      deFabrica(X); const todos = ["us", "mx"].flatMap(l => melhores(X, l, 99)).filter(id => id !== c.teamId).slice(0, 28).concat(c.teamId);
      // (o sorteio é ao acaso: na main, quem caía no grupo de 1 clube nem chegava ao 1º jogo)
      do c.comps.cont2 = { type: "tournament", key: "cont2", name: c.comps.cont2 ? c.comps.cont2.name : "Continental II", tour: X.TM.tournament.create(todos, { groups: 8, perGroup: 4, advance: 2, doubleGroups: true, twoLeg: true, userId: c.teamId }) }; while (c.comps.cont2.tour.groups.find(x => x.teamIds.includes(c.teamId)).teamIds.length < 4);
      for (let g = 0; g < 60; g++) { const p = X.TM.comp.advanceToUserMatch(c); if (p.seasonEnd || p.key === "cont2") break; X.TM.comp.applyUserResult(c, 1, 1, null); }
      const rodada = c.comps.league.round, i = c.orderIndex;
      c = recarrega(X, c); c.noSack = true;
      ok(c.comps.league.round === rodada && c.orderIndex === i, `${lg}, o save antigo: a temporada andou ao carregar`);
      try { temporada(X, c, "ganha"); d = defeitos(X, c); if (c.comps.cont2.tour.championId !== c.teamId) d.push("ganhou tudo e não foi campeão dela"); } catch (e) { d = [e.message]; }
      ok(!d.length, `${lg}, o save antigo parado no 1º jogo dela: ${d.join("; ")}`);
      const r1 = recarrega(X, c); ok(iguais(recarrega(X, r1).comps, r1.comps) && iguais(r1.comps.cont2.tour.groups, c.comps.cont2.tour.groups), `${lg}: carregar de novo mudou as competições`);
    }
    nota(Object.entries(visto).map(([r, t]) => `${r}: ${t}`).join(", "));
  });
  bloco("N14", "o técnico que troca de clube (demitido no meio e no fim da temporada): a temporada do clube novo inteira, sem o clube antigo no continental de outra região", (ok, nota) => {
    let n = 0;
    for (const [ed, X] of Object.entries(RAP)) for (const L of X.TM.data.world().leagues) for (const quando of ["no meio", "no fim"]) {
      deFabrica(X);
      // de um campeão da Europa (ou da América do Sul) para um clube da liga
      const de = X.TM.comp.REGION[X.TM.comp.topDivOf(L.id)] === "eu" ? "br" : "en", c = deCarreira(X, melhores(X, de, 1)[0]);
      let d;
      try {
        temporada(X, c, "ganha", quando === "no meio" ? 11 : 200);
        c.unemployed = true; X.TM.comp.switchUserClub(c, melhores(X, L.id, 99)[n % 3]);
        if (quando === "no fim" && c.lastContChampion == null) throw new Error("o campeão continental de antes não ficou guardado (o caso não testa nada)");
        temporada(X, c, "sorteia"); d = defeitos(X, c);
      } catch (e) { d = [e.message]; }
      n++; ok(!d.length && c.leagueId === L.id && !c.unemployed, `${ed}, de ${de} para ${L.id} ${quando}: ${d.join("; ")}`);
    }
    nota(`${n} trocas`);
  });
  // uma competição do Modo Competição do começo ao fim, pelas telas: a lista, o time, a convocação, o hub e cada jogo
  function jogaCompeticao(X, cat, it, perfil) {
    const { TM, rotas } = X, tela = () => ({ kids: [], appendChild(k) { this.kids.push(k); return k; } });
    let ir = null, cfg = null;
    const antes = { go: TM.ui.go, mv: TM.matchview };
    TM.ui.go = (r, p) => { ir = [r, p]; }; TM.matchview = { play: (_, c) => { cfg = c; } };
    const acha = (t, teste) => { const out = [], anda = n => { if (!n || typeof n !== "object") return; if (teste(n)) out.push(n); (n.kids || []).forEach(anda); }; t.kids.forEach(anda); return out; };
    const botao = (t, re) => acha(t, n => n.tag === "button" && re.test(n.attrs.text || ""))[0];
    try {
      TM.storage.remove("compmode");
      it.cliques();
      let t = tela(); rotas["compmode-team"](t, ir[1]);
      const times = acha(t, n => /club-pick/.test(n.attrs && n.attrs.class || ""));
      times[perfil === "ganha" ? times.length - 1 : 0].attrs.on.click();
      botao(t, /Começar/).attrs.on.click();
      if (ir[0] === "compmode-convoke") { t = tela(); rotas["compmode-convoke"](t, ir[1]); botao(t, /Confirmar/).attrs.on.click(); }
      if (ir[0] !== "compmode-hub") return `não começou (${ir[0]})`;
      let jogos = 0;
      for (; jogos < 120; jogos++) {
        rotas["compmode-hub"](tela());
        const s = TM.storage.read("compmode", null), campeao = s.kind === "league" ? (s.round >= s.fixtures.length ? "a tabela" : null) : s.kind === "ko" ? s.championId : s.tour.championId;
        if (campeao) return s.kind !== "league" && perfil === "ganha" && campeao !== s.userId ? "ganhou tudo e não foi campeão" : null;
        cfg = null; rotas["compmode-play"](tela());
        if (!cfg) return "o jogo não abriu";
        const meu = cfg.pauseSide === 0 ? [2, 0] : [0, 2]; cfg.result.score = perfil === "ganha" ? meu : [meu[1], meu[0]];
        cfg.onDone();
        if (ir[0] !== "compmode-result") return `depois do jogo ${jogos + 1}: ${ir[0]}`;
      }
      return "não acabou em 120 jogos";
    } catch (e) { return `${e.message} (${(e.stack || "").split("\n")[1]?.trim()})`; } finally { TM.ui.go = antes.go; TM.matchview = antes.mv; TM.storage.remove("compmode"); }
  }
  bloco("N15", "o Modo Competição inteiro pelas telas: cada liga, copa, continental e copa de seleções do 1º jogo ao campeão, ganhando e perdendo tudo", (ok, nota) => {
    // (o mundo de fábrica: o dos blocos de cima já envelheceu com 60 carreiras diferentes)
    const n = {}, NOVO = { pro: rapido(carrega("pro")), public: rapido(carrega("public")) };
    for (const [ed, X] of Object.entries(NOVO)) for (const cat of ["league", "clubcup", "natcup"]) for (const it of itensDaLista(X.rotas, cat)) for (const perfil of ["ganha", "perde"]) {
      const d = jogaCompeticao(X, cat, it, perfil); n[cat] = (n[cat] || 0) + 1;
      ok(!d, `${ed}, ${it.nome} (${it.sub}), quem ${perfil} tudo: ${d}`);
    }
    nota(`${n.league} ligas, ${n.clubcup} copas de clubes, ${n.natcup} de seleções`);
  });
  bloco("N16", "a seleção numa liga curta (a Suíça e o Paraguai de 12 clubes, as de 16): a Copa até a final e as 4 rodadas das Eliminatórias, com os dias que faltam depois do fim da temporada do clube", (ok, nota) => {
    const visto = {};
    for (const ed of ["pro", "public"]) for (const lg of ["ch", "py", "uy", "ec", "br"]) for (const perfil of ["perde", "ganha"]) {
      // (um mundo novo por carreira: a virada da temporada envelhece e aposenta os jogadores do mundo, que é um só na página)
      const X = rapido(carrega(ed)), C = X.TM.comp, id = melhores(X, lg, 99)[5], nat = X.TM.data.nationByName(X.TM.data.league(lg).nation), c = deCarreira(X, id, { nationId: nat.id });
      // joga o que a seleção tem hoje, como as telas: convoca com a lista aberta e joga na data
      const selecao = () => {
        for (let q = 0; q < 12; q++) {
          const s = C.nationPending(c); if (!s) return;
          const w = c.nation.wc || C.nationNextWindow(c);
          if (s.needConvoke) { w.convoked = true; continue; }
          if (!s.readyMatch) return;
          if (s.wc) { const m = C.advanceWorldCup(c); if (m.end) return; const casa = m.homeId === c.nation.id; C.applyWorldCupResult(c, casa ? 1 : 0, casa ? 0 : 1); } else { w.hs = 1; w.as = 0; w.played = true; C.applyQualiResult(c, w); }
        }
      };
      for (const ano of [1, 2]) {
        for (let g = 0; g < 200; g++) { const p = C.advanceToUserMatch(c); if (p.seasonEnd) break; temporada(X, c, perfil, 1); selecao(); }
        const fim = c.currentDay; let voltas = 0;
        for (let d; C.nationNextDay && voltas < 20 && (d = C.nationNextDay(c)); voltas++) { c.currentDay = Math.max(c.currentDay, d.dia); selecao(); }
        if (ano === 1) ok(c.nation.wc.tour.championId === c.nation.id && c.nation.wc.wcMatchNo === 7, `${ed} ${lg}, quem ${perfil} no clube: a Copa parou no jogo ${c.nation.wc.wcMatchNo} de 7 (a temporada do clube acabou no dia ${fim})`);
        else ok(c.nation.windows.length === 4 && c.nation.windows.every(w => w.played), `${ed} ${lg}, quem ${perfil} no clube: ${c.nation.windows.filter(w => !w.played).length} de 4 rodadas das Eliminatórias sem jogar (dia ${fim})`);
        visto[lg] = `${lg} até o dia ${Math.min(fim, +(visto[lg] || "999").match(/\d+/)[0])}`;
        c.pending = { seasonEnd: true }; ok(!C.nationNextDay || C.nationNextDay(c) === null, `${ed} ${lg}: ainda sobra data da seleção depois de tudo jogado`);
        C.newSeason(c);
      }
    }
    nota("a temporada do clube: " + Object.values(visto).join(", "));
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

/* ---------- T9 a chave da copa na carreira da França B, da Alemanha B e da Suíça ---------- */
if (quer("T9") || quer("T0") || quer("T7")) {
  const ruins = [], visto = {};
  const { cx, p } = await abre("pro");
  for (const [lg, jogos, divs] of [["fr2", 16, "fr+fr2"], ["de2", 16, "de+de2"], ["ch", 4, "ch"]]) {
    const r = await p.evaluate(async ([lg, LOGO]) => {
      const clube = TM.data.league(lg).clubIds[5];
      const c = TM.comp.newClubCareer(clube, { clubId: clube, currency: "eur", injection: 0, coachName: "Teste", coachMode: "create", board: "intermediaria", role: "treinador", allowRestart: false, noSack: true, sackMode: "propostas" });
      // até a 1ª data da copa
      for (let g = 0; g < 60; g++) { const j = TM.comp.advanceToUserMatch(c); if (j.key === "cup") break; TM.comp.applyUserResult(c, 1, 1, c.teamId); }
      TM.storage.saveCoachCareer(c);
      TM.ui.go("coach-hub");
      const hub = [...document.querySelectorAll(".screen.is-active .next-match")].map(n => n.textContent).join(" | ");
      TM.ui.go("coach-comps", { tab: "cup" });
      await new Promise(ok => { const t0 = Date.now(); (function v() { const im = [...document.querySelectorAll(".screen.is-active .bracket img")]; if (im.every(i => i.complete) || Date.now() - t0 > 20000) ok(); else setTimeout(v, 100); })(); });
      const s = TM.storage.coachCareer(), ids = s.comps.cup.teamIds;
      return { copa: s.comps.cup.name, pend: s.pending && s.pending.key, rot: s.pending && s.pending.label, hub: hub.replace(/\s+/g, " ").slice(0, 600),
        jogos: document.querySelectorAll(".screen.is-active .bracket .bracket-round:first-of-type .tie").length,
        titulo: (document.querySelector(".screen.is-active .br-round-title") || {}).textContent,
        escudos: [...document.querySelectorAll(".screen.is-active .bracket img")].filter(i => i.complete && i.naturalWidth > 0).length,
        meu: document.querySelectorAll(".screen.is-active .tie.mine").length,
        divs: [...new Set(ids.map(id => TM.data.club(id).leagueId))].sort().join("+"),
        larg: document.documentElement.scrollWidth - innerWidth };
    }, [lg, LOGO_JS]);
    visto[lg] = r;
    await semAnimacao(p); await p.screenshot({ path: path.join(PASTA, `t9-chave-${lg}.png`), fullPage: true }).catch(() => {});
    if (r.pend !== "cup" || r.hub.indexOf(r.copa) < 0) ruins.push(`${lg}: o hub sem o jogo da copa: ${JSON.stringify(r)}`);
    if (r.jogos !== jogos || r.escudos !== jogos * 2 || r.meu !== 1) ruins.push(`${lg}: a 1ª fase com ${r.jogos} jogos (${jogos}), ${r.escudos} escudos e ${r.meu} jogo meu`);
    if (r.titulo !== (jogos === 16 ? "16 avos de final" : "Quartas de final")) ruins.push(`${lg}: o título da 1ª fase "${r.titulo}"`);
    if (r.divs !== divs) ruins.push(`${lg}: os clubes da chave são de ${r.divs} (${divs})`);
    if (r.larg > 1) ruins.push(`${lg}: a tela passa ${r.larg} px da largura`);
  }
  confere("T9", "a chave da copa na carreira da França B, da Alemanha B (as duas divisões, 32 clubes) e da Suíça (8)", ruins.length === 0, ruins.length ? ruins : visto);
  await cx.close();
}

/* ---------- T10 a seleção depois do fim da temporada do clube ---------- */
if (quer("T10") || quer("T0")) {
  const { cx, p } = await abre("pro"), ruins = [], visto = {};
  // a carreira na Suíça com a seleção: a temporada do clube jogada até o fim (perdendo tudo: 24 jogos)
  const fim = await p.evaluate(() => {
    // (o 6º: nem o continental, nem a fase pré, nem o II — do 7º ao 12º —: a temporada mais curta, até o dia 112)
    const id = TM.data.league("ch").clubIds.slice().sort((a, b) => TM.data.clubRating(b) - TM.data.clubRating(a))[5], nat = TM.data.nationByName("Switzerland").id;
    const c = TM.comp.newClubCareer(id, { clubId: id, currency: "eur", injection: 0, coachName: "Teste", coachMode: "create", board: "intermediaria", role: "treinador", allowRestart: false, nationId: nat });
    c.noSack = true;
    for (let g = 0; g < 80; g++) { const j = TM.comp.advanceToUserMatch(c); if (j.seasonEnd) break; const casa = j.homeId === c.teamId; TM.comp.applyUserResult(c, casa ? 0 : 2, casa ? 2 : 0, null); }
    TM.storage.saveCoachCareer(c); TM.ui.go("coach-hub");
    return { dia: c.currentDay, fim: !!c.pending.seasonEnd, nome: c.nation.name };
  });
  if (!fim.fim) ruins.push("a temporada do clube não acabou");
  const botoes = () => p.evaluate(() => [...document.querySelectorAll(".screen.is-active button")].map(b => b.textContent.trim()).filter(Boolean));
  const aperta = async re => {
    const ok = await p.evaluate(re => { const b = [...document.querySelectorAll(".screen.is-active button")].find(x => new RegExp(re).test(x.textContent)); if (!b) return false; b.click(); return true; }, re.source);
    if (!ok) ruins.push(`sem o botão ${re} (${(await botoes()).join(" | ").slice(-300)})`);
    await p.waitForTimeout(250); return ok;
  };
  const cartao = () => p.evaluate(() => { const c = [...document.querySelectorAll(".screen.is-active .next-match")].find(x => /ainda joga nesta temporada/.test(x.textContent)); if (!c) return null; const r = c.getBoundingClientRect(); return { txt: c.textContent.replace(/\s+/g, " ").trim(), sai: Math.max(0, Math.round(r.right - innerWidth)), larg: document.documentElement.scrollWidth - innerWidth }; });
  visto.cartao = await cartao();
  if (!visto.cartao || !visto.cartao.txt.includes(fim.nome) || !/Copa do Mundo/.test(visto.cartao.txt)) ruins.push(`sem o cartão da seleção no fim da temporada (${JSON.stringify(visto.cartao)})`);
  else if (visto.cartao.sai || visto.cartao.larg > 1) ruins.push("o cartão passa da largura da tela");
  await semAnimacao(p); await p.screenshot({ path: path.join(PASTA, "t10-fim-da-temporada.png"), fullPage: true }).catch(() => {});
  if (await aperta(/Convocar a seleção|Avançar até a convocação/)) {
    await aperta(/Confirmar convocação/);
    await aperta(/Avançar até o jogo da seleção/);
    const r = await p.evaluate(() => { const c = TM.storage.coachCareer(); return { dia: c.currentDay, md: c.nation.wc.matchDays[0], jogar: [...document.querySelectorAll(".screen.is-active button")].some(b => /Jogar/.test(b.textContent)) }; });
    visto.jogo = r;
    if (r.dia !== r.md || !r.jogar) ruins.push(`o jogo da Copa não abriu na data (${JSON.stringify(r)})`);
    await semAnimacao(p); await p.screenshot({ path: path.join(PASTA, "t10-dia-de-jogo.png"), fullPage: true }).catch(() => {});
  }
  // a seleção eliminada: o cartão sai e fica só o fim da temporada
  await p.evaluate(() => { const c = TM.storage.coachCareer(); c.nation.wc.tour.aliveUser = false; TM.storage.saveCoachCareer(c); TM.ui.go("coach-hub"); });
  await p.waitForTimeout(250);
  if (await cartao()) ruins.push("o cartão continua com a seleção eliminada");
  if (!(await botoes()).some(t => /próxima temporada/.test(t))) ruins.push("sem o botão da próxima temporada");
  if (ruins.length) ruins.push(JSON.stringify({ fim, visto }));
  confere("T10", "a seleção depois do fim da temporada do clube (a Suíça): o cartão, a convocação e o jogo da Copa na data", ruins.length === 0, ruins.length ? ruins : visto);
  await cx.close();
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
