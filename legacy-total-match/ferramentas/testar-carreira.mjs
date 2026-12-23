/* TOTAL MATCH — a carreira longa pelas telas (item 150: quem saía do clube no fim da temporada jogava a MESMA de novo no clube novo).
   Um técnico de mentira joga pelos botões de verdade, em Node (ferramentas/lib/tm-node.mjs), com um livro-caixa do que aconteceu —
   os títulos pela tabela e pelas chaves, as idades, quem subiu e quem caiu — conferido contra o que a carreira guardou.
     C1 cada saída no FIM da temporada (demitido, convite, pedir demissão, rescindir, sair no fim, contrato não renovado, escolher o
        clube, com estabilidade; treinador e diretor): a temporada seguinte uma vez só — o número, o ano, a idade +1, os 4 que sobem e os
        4 que caem, a classificação que dá a vaga, contrato novo, a seleção —, os títulos das duas gravados e na tela, e ficar no clube
     C2 o jogo salvo de antes do conserto: sem clube com a temporada acabada, a repetida no meio e a repetida já acabada — vira a
        seguinte uma vez, nada é apagado, nenhuma parcela vence antes, e recarregar não muda mais nada
     C3 a saída no MEIO com a copa e o continental já ganhos: os títulos ficam no currículo e a tela mostra o clube
     C4 10 temporadas seguidas em 6 ligas (br, br2, en, us, ch, fr2), com acesso, queda, demissão, convite e página recarregada:
        nenhuma trava, repete, pula nem perde título
     C5 os convites, as chamadas da diretoria e a meta na 2ª e na 3ª temporada como na 1ª (a conta por jogo voltava a 0 e o último não)
     C6 quem nunca contrata: o elenco nunca fica curto a ponto de remontar a temporada (18, com 2 goleiros)
     C7 a seleção: as Eliminatórias só contra seleção com time, jogadas pelas telas com o motor de verdade (a europeia caía em
        países sem nenhum jogador e o jogo não abria), também no jogo salvo; o convite aceito depois do prazo não demite na hora; 14
        viradas do mundo e nenhuma seleção com menos de 18
     C8 o que é do clube fica nele (patrocínio, SAF, dívidas, punição, "sair no fim"), e os contratados também
     C9 outra carreira na mesma página: o mundo de fábrica
     C10 mais de um ano sem clube (item 155): a temporada vira uma vez por ano — a idade, os 4 que sobem e os 4 que caem, a seleção com
        o calendário dela, sem prêmio nem título do último clube —, as propostas continuam chegando e a página recarregada no meio não
        muda nada; também no jogo salvo que já tinha passado do ano
   Uso: node ferramentas/testar-carreira.mjs [--partes N: em N processos ao mesmo tempo] [--so C1,C4] [--ligas br,en (C1 e C4)] [--anos 10]
   [--sementes 1,2 (C4)] [--raiz <pasta do TM>: mede outra versão] [-v]. */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { carrega, recarregada, dado } from "./lib/tm-node.mjs";
import { emPartes } from "./lib/partes.mjs";

const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), args = process.argv.slice(2);
const opt = (n, p) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] ? args[i + 1] : p; };
const RAIZ = path.resolve(opt("--raiz", AQUI)), SO = opt("--so", null)?.split(","), VERBOSO = args.includes("-v");
const LIGAS = opt("--ligas", "br,br2,en,us,ch,fr2").split(","), ANOS = +opt("--anos", 10), SEMENTES = opt("--sementes", "1").split(",").map(Number);
const C1 = { br: ["treinador", "br"], br2: ["diretor", "en"], en: ["treinador", "br2"], ch: ["diretor", "ch"] };   // o papel e a liga do clube novo
if (args.includes("--partes")) {
  // as mais demoradas primeiro
  const resto = args.filter((a, i) => !["--partes", "--so", "--ligas"].includes(a) && !["--partes", "--so", "--ligas"].includes(args[i - 1])), tem = b => !SO || SO.includes(b);
  const partes = [...["C4", "C1"].flatMap(b => (tem(b) ? LIGAS.filter(l => b === "C4" || C1[l]).map(l => ["--so", b, "--ligas", l]) : [])), ...["C10", "C2", "C3,C5", "C6,C7,C8,C9"].map(b => ["--so", b.split(",").filter(tem).join(",")]).filter(p => p[1])];
  process.exit(await emPartes(import.meta.url, partes.map(p => [...p, ...resto]), +opt("--partes", 4)));
}

let falhas = 0, total = 0;
function bloco(nome, titulo, fn) {
  if (SO && !SO.includes(nome)) return;
  total++;
  const t0 = performance.now(), erros = [], notas = [];
  const ok = (c, msg) => { if (!c) erros.push(msg); return !!c; };
  try { fn(ok, s => notas.push(s)); } catch (e) { erros.push("exceção: " + (e && e.stack || String(e)).split("\n").slice(0, 4).join(" | ")); }
  console.log(`${erros.length ? "REPROVOU" : "ok      "} ${nome} ${titulo}${notas.length ? " — " + notas.join("; ") : ""} (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
  const vezes = new Map(); erros.forEach(e => vezes.set(e, (vezes.get(e) || 0) + 1));
  if (vezes.size) { falhas++; [...vezes].slice(0, VERBOSO ? 300 : 14).forEach(([e, v]) => console.log("         · " + e + (v > 1 ? ` (${v} vezes)` : ""))); if (vezes.size > 14 && !VERBOSO) console.log(`         · … mais ${vezes.size - 14}`); }
}

/* ---------- o técnico: joga pelos botões e anota ---------- */
const DESCE = { br: "br2", br2: "br3", en: "en2", it: "it2", es: "es2", fr: "fr2", de: "de2" }, SOBE = Object.fromEntries(Object.entries(DESCE).map(([a, b]) => [b, a]));
const TITULOS = ["leagueChampion", "cupChampion", "contChampion", "cont2Champion", "mundialChampion", "interChampion"];
const PERFIL = { ganha: () => [2, 0], perde: () => [0, 2], sorteia: r => [Math.floor(r() * 4), Math.floor(r() * 4)] };
class Tecnico {
  constructor(X, ok, onde, semente = 1) { this.X = X; this.ok = ok; this.onde = onde; this.rnd = dado(semente * 7919 + 13); this.titulos = []; this.jogou = 0; }
  static novo({ liga = "br", posicao = 5, edicao = "pro", semente = 1, papel = "treinador", selecao = true, mais = {}, ok, onde = liga }) {
    const X = carrega(RAIZ, edicao, { semente }), T = new Tecnico(X, ok, onde, semente), id = T.forca(liga)[posicao];
    const c = X.TM.comp.newClubCareer(id, { clubId: id, currency: "eur", injection: 0, coachName: "Teste", coachMode: "create", board: "intermediaria", role: papel, allowRestart: false, nationId: selecao ? X.TM.data.nationByName(X.TM.data.league(liga).nation).id : null });
    Object.assign(c, { noSack: false, sackMode: "propostas" }, mais); X.TM.storage.saveCoachCareer(c); T.vai("coach-hub");
    return T;
  }
  get TM() { return this.X.TM; }
  get C() { return this.X.TM.comp; }
  get c() { return this.X.salvo(); }
  get tela() { return this.TM.ui.current(); }
  falta(msg) { this.ok(false, `${this.onde}, T${this.c?.season}: ${msg}`); }
  erros() { const e = this.X.erros.splice(0); if (e.length) this.falta("erro na tela: " + e[0].slice(0, 280)); }
  vai(r) { this.TM.ui.go(r); this.erros(); }
  clica(re, obrigatorio = true) { const b = this.X.tela.botao(re); if (b) b.click(); else if (obrigatorio) this.falta(`sem o botão ${re} na tela ${this.tela}: ${this.X.tela.botoes().join(" | ").slice(0, 200)}`); this.erros(); return !!b; }
  muda(fn) { const c = this.TM.storage.coachCareer(); fn(c); this.TM.storage.saveCoachCareer(c); }
  forca(liga) { const r = this.TM.data.clubRating; return this.TM.data.league(liga).clubIds.slice().sort((a, b) => r(b) - r(a)); }
  ligas() { return Object.fromEntries(this.TM.data.world().leagues.map(l => [l.id, l.clubIds.slice().sort().join()])); }
  idades() { const w = this.TM.data.world().playersById, o = {}; for (const k in w) o[k] = w[k].age; return o; }
  recarrega() { this.X = recarregada(this.X, Math.floor(this.rnd() * 1e9)); this.vai("coach-hub"); }
  verTitulos() { for (let g = 0; g < 9 && this.tela === "coach-title"; g++) { this.titulos.push(this.X.tela.texto()); if (!this.clica(/Próximo título|Continuar/)) break; } }
  perfil(p) { const r = this.rnd; this.X.jogo.placar = cfg => { const v = PERFIL[p](r); return cfg.pauseSide === 0 ? v : v.slice().reverse(); }; }
  /** a seleção: convoca e joga o que estiver aberto hoje, pelas telas (vence tudo) */
  selecao() {
    for (let q = 0; q < 12; q++) {
      const c = this.c, s = c.nation && this.C.nationPending(c); if (!s || (!s.needConvoke && !s.readyMatch)) return;
      this.vai("coach-nation"); this.X.tela.limpaFolhas();
      if (s.needConvoke) { if (!this.clica(/Confirmar convocação/)) return; this.X.tela.limpaFolhas(); continue; }
      const antes = this.X.jogo.placar; this.X.jogo.placar = cfg => (cfg.pauseSide === 0 ? [1, 0] : [0, 1]); const foi = this.clica(/Jogar/); this.X.jogo.placar = antes; if (!foi) return;
    }
  }
  /** joga até o fim da temporada (ou `jogos`, ou até `para` dizer); depois, o que falta da seleção. Diz se acabou */
  joga({ jogos = 200, para = null } = {}) {
    this.titulos = []; this.jogou = 0; this.vai("coach-hub");
    for (; this.jogou < jogos; this.jogou++) {
      this.verTitulos(); const c = this.c;
      if (!c.pending || c.pending.seasonEnd || (para && para(c))) break;
      this.vai("coach-play"); this.selecao(); this.vai("coach-hub");
    }
    this.verTitulos();
    if (jogos === 200 && this.jogou === 200) this.falta("a temporada não acabou em 200 jogos");
    if (!this.c.pending?.seasonEnd) return false;
    for (let q = 0, d; q < 20 && this.C.nationNextDay && (d = this.c.nation && this.C.nationNextDay(this.c)); q++) { this.muda(c => { c.currentDay = Math.max(c.currentDay, d.dia); }); this.selecao(); }
    this.vai("coach-hub"); this.verTitulos();
    return true;
  }
  /** o que a tabela e as chaves dizem agora, por conta própria (sem perguntar à carreira) */
  conta() {
    const c = this.c, k = c.comps, eu = c.teamId, t = c.comps.league.table, dono = q => (k[q] ? k[q].championId || (k[q].tour && k[q].tour.championId) : null) === eu;
    const st = this.C.standings(t).map(r => r.id);
    return { s: c.season, clube: eu, nome: c.teamName, liga: c.leagueId, st, pos: st.indexOf(eu) + 1, selecao: c.nation && c.nation.id, idades: this.idades(),
      copa: !!(c.nation && c.nation.wc && c.nation.wc.tour.championId === c.nation.id),
      tit: { leagueChampion: st[0] === eu, cupChampion: dono("cup"), contChampion: dono("cont"), cont2Champion: dono("cont2"), mundialChampion: dono("mundial"), interChampion: c.interChampion === eu } };
  }
  /** o fim da temporada: tudo gravado uma vez e uma tela por título */
  confereFim(a, onde) {
    const ok = (v, m) => this.ok(v, `${onde}, T${a.s}: ${m}`), c = this.c, hs = c.honours.filter(h => h.season === a.s && !h.saiu), h = hs.at(-1) || {}, ganhou = TITULOS.filter(k => a.tit[k]);
    ok(hs.length === 1, `${hs.length} registros da temporada no currículo`);
    TITULOS.forEach(k => ok(!!h[k] === a.tit[k], `${k}: ganhou ${a.tit[k]} e o currículo diz ${!!h[k]}`));
    ok(h.leaguePos === a.pos, `terminou em ${a.pos}º e o currículo diz ${h.leaguePos}º`);
    ok(this.titulos.length === ganhou.length, `${ganhou.length} títulos (${ganhou.join(", ")}) e ${this.titulos.length} telas de título`);
    if (a.copa) ok((c.natTitles || []).some(t => t.season === a.s), "campeão do mundo com a seleção e sem registro");
    if (c.nation) ok(!c.nation.squad.some(i => !this.TM.data.player(i)), "um convocado que não existe mais");
    ok(!(c.notifications || []).some(n => n.season === a.s && /Carreira recuperada/.test(n.title)), `a temporada foi remontada no meio (elenco com ${c.roster.length})`);
  }
  /** o começo da temporada seguinte (ou, saindo no meio, da mesma): o mundo virou uma vez só */
  confereVirada(a, onde, virou = true) {
    const c = this.c, ok = (v, m) => this.ok(v, `${onde}, depois da T${a.s}: ${m}`), quer = a.s + (virou ? 1 : 0), depois = this.idades(), dif = {};
    ok(c.season === quer && c.seasonYear === 2025 + quer, `a temporada é a ${c.season} de ${c.seasonYear} (esperada a ${quer} de ${2025 + quer})`);
    for (const id in depois) if (a.idades[id] != null) dif[depois[id] - a.idades[id]] = (dif[depois[id] - a.idades[id]] || 0) + 1;
    const mais = +Object.entries(dif).sort((x, y) => y[1] - x[1])[0][0];
    ok(mais === (virou ? 1 : 0), `os jogadores ficaram ${mais} ano(s) mais velhos`);
    if (virou) {
      const lig = this.TM.data.world().leagues, onde2 = id => lig.find(l => l.clubIds.includes(id))?.id;
      if (DESCE[a.liga]) ok(a.st.slice(-4).every(i => onde2(i) === DESCE[a.liga]), `os 4 últimos de ${a.liga} estão em ${a.st.slice(-4).map(onde2)}`);
      if (SOBE[a.liga]) ok(a.st.slice(0, 4).every(i => onde2(i) === SOBE[a.liga]), `os 4 primeiros de ${a.liga} estão em ${a.st.slice(0, 4).map(onde2)}`);
      ok(c.lastStandingLg === a.liga && String(c.lastStanding) === String(a.st), "a classificação que dá as vagas não é a da temporada que acabou");
      if (c.nation) {
        const copa = quer % 4 === 1, w = c.nation.windows || [];
        ok(copa ? c.nation.wc || c.nation.eliminated : w.length === 4 && !w.some(x => x.played), copa ? "sem a Copa do Mundo no ano dela" : `as Eliminatórias com ${w.length} rodadas, ${w.filter(x => x.played).length} já jogadas`);
      }
    }
    if (a.selecao) ok(c.nation && c.nation.id === a.selecao && !c.nation.fired, "perdeu a seleção");
    if (!c.unemployed) {
      ok(!c.comps.league.round && !c.orderIndex && !c.matchNo && !c.currentDay, `não começa do zero (rodada ${c.comps.league.round}, dia ${c.currentDay})`);
      ok(this.TM.data.league(c.leagueId).clubIds.includes(c.teamId) && c.comps.league.table[c.teamId], `o ${c.teamName} fora da própria liga`);
      ok(!c.myContract || c.myContract.years >= 1, `contrato com ${c.myContract?.years} temporadas`);
      const g = c.roster.map(i => this.TM.data.player(i) || (c.customPlayers || {})[i]).filter(Boolean);
      ok(g.length >= 18 && g.filter(p => p.pos === "GK").length >= 2, `elenco com ${g.length}, ${g.filter(p => p.pos === "GK").length} goleiros`);
    }
    this.erros();
  }
  confereLigas(tam, onde) {
    const v = {}; this.TM.data.world().leagues.forEach(l => {
      this.ok(l.clubIds.length === tam[l.id], `${onde}: a liga ${l.id} com ${l.clubIds.length} clubes (eram ${tam[l.id]})`);
      l.clubIds.forEach(i => { this.ok(!v[i], `${onde}: ${i} em ${v[i]} e em ${l.id}`); v[i] = l.id; });
    });
  }
  /** um convite do clube `alvo`, conversado e assinado pelas telas */
  aceita(alvo) {
    this.muda(c => { c.jobOffers = []; this.TM.job.offerFrom(c, alvo); }); this.vai("coach-offers"); if (!this.clica(/Conversar/)) return;
    const resposta = n => (n.tagName === "button" && /job-a/.test(n.className) ? n : n.childNodes.map(resposta).find(Boolean));
    for (let q = 0, b; q < 4 && (b = resposta(this.X.tela.app)); q++) b.click();
    this.clica(/Aceitar como está/); this.clica(/Assinar com/);
  }
  outroClube(ligas = ["br", "br2", "en", "us", "ch", "fr2", "de2", "es"]) { const f = this.forca(ligas[Math.floor(this.rnd() * ligas.length)]).filter(i => i !== this.c.teamId); return f[Math.floor(this.rnd() * f.length)]; }
  /** sem clube: os dias pelos botões, com a seleção (convoca e joga o que parar o calendário). Devolve as propostas que chegaram */
  esperaDias(dias, { cada = null } = {}) {
    const vistas = new Set(), ini = this.c.free ? this.c.free.days : 0; this.vai("coach-free");
    for (let g = 0; g < dias && (this.c.free.days - ini) < dias; g++) {
      const antes = this.c.free.days; this.clica((ini + dias) - antes >= 7 ? /^1 semana$/ : /^1 dia$/); (this.c.jobOffers || []).forEach(o => vistas.add(o.id));
      this.selecao(); this.vai("coach-free"); if (cada) cada();
      if (this.c.free.days === antes && !this.c.free.parou) { this.falta(`os dias não andam (dia ${this.c.currentDay})`); break; }
    }
    return vistas.size;
  }
  confirma(re, titulo) { this.clica(re); this.clica(titulo); this.X.tela.limpaFolhas(); }
  /** sai do clube. Devolve true se já assumiu outro (o convite) */
  sai(como, alvo) {
    if (como === "demitido") this.clica(/Procurar novo clube/);
    else if (como === "convite") { this.aceita(alvo); return true; }
    else if (como === "pede") { this.vai("coach-offers"); this.confirma(/Pedir demissão/, /^Pedir demissão$/); }
    else if (como === "rescinde") { this.vai("coach-contract"); this.confirma(/Rescindir agora/, /^Rescindir$/); }
    else this.clica(/Iniciar próxima temporada/);
    this.ok(this.c.unemployed || como === "segue", `${this.onde}, T${this.c.season}: ${como} e continua no clube`);
    return false;
  }
  /** sem clube: a tela, uns dias (com a página recarregada no meio) e o clube novo */
  recomeca(alvo, { dias = 3, recarrega = true, escolhe = false } = {}) {
    this.vai("coach-hub"); this.ok(this.tela === "coach-free", `${this.onde}: sem clube e a tela é ${this.tela}`);
    if (dias) { this.muda(c => this.TM.free.advance(c, dias)); }
    if (recarrega) { const l = this.ligas(); this.recarrega(); this.ok(this.tela === "coach-free" && JSON.stringify(this.ligas()) === JSON.stringify(l), `${this.onde}: recarregou sem clube e o mundo mudou de liga (tela ${this.tela})`); }
    if (!escolhe) return this.aceita(alvo);
    this.clica(/Escolher clube/); const b = (n => { const f = k => (k.tagName === "button" && /free-club/.test(k.className) ? k : k.childNodes.map(f).find(Boolean)); return f(n); })(this.X.tela.app);
    if (!b) return this.falta("nenhum clube para escolher"); b.click(); this.clica(/^Assumir$/); this.X.tela.limpaFolhas(); this.erros();
  }
}
const tamanhos = T => Object.fromEntries(T.TM.data.world().leagues.map(l => [l.id, l.clubIds.length]));

bloco("C1", "cada saída no fim da temporada: a seguinte uma vez só, com os títulos das duas", (ok, nota) => {
  const casos = [["demitido", "perde"], ["convite", "ganha"], ["pede", "ganha", { mais: { noSack: true } }], ["rescinde", "sorteia"], ["sair no fim", "ganha"], ["contrato não renovado", "perde"], ["demitido", "perde", { escolhe: true, mais: { sackMode: "escolher1" } }], ["segue", "ganha"]];
  let n = 0, tit = 0;
  for (const [liga, [papel, destino]] of Object.entries(C1).filter(x => LIGAS.includes(x[0]))) {
    // a 1ª temporada uma vez por jeito de jogar; cada saída parte de uma página nova com o mesmo jogo salvo
    const fim = {};
    for (const [como, perfil, { mais = {}, escolhe = false } = {}] of casos) {
      const onde = `${liga} (${papel}), ${como}${escolhe ? ", escolhendo o clube" : ""}`;
      if (!fim[perfil]) { const T = Tecnico.novo({ liga, papel, posicao: perfil === "perde" ? 9 : 3, ok, onde: `${liga}, ${perfil}` }); T.muda(c => { c.noSack = true; }); T.perfil(perfil); T.joga(); const a = T.conta(); T.confereFim(a, `${liga}, ${perfil}`); fim[perfil] = { T, a }; }
      const T = new Tecnico(recarregada(fim[perfil].T.X, 77), ok, onde, 5); const a = fim[perfil].a;
      T.muda(c => { Object.assign(c, { noSack: false }, mais); if (como === "contrato não renovado") { c.noSack = false; T.C.migrateCareer(c); c.myContract.years = 1; c.objective = { type: "titulo", target: 99, text: "" }; } });
      if (como === "sair no fim") { T.vai("coach-contract"); T.clica(/Sair no fim da temporada/); T.X.tela.botao(/^(Sair|Confirmar|Anunciar)/)?.click(); T.X.tela.limpaFolhas(); }
      T.vai("coach-hub"); T.verTitulos();
      if (como === "contrato não renovado") T.muda(c => { T.C.newSeason(c); });
      const alvo = T.forca(destino).filter(i => i !== a.clube)[6];
      if (como !== "contrato não renovado" && T.sai(como, alvo)) { /* já assumiu */ } else if (como !== "segue") { ok(T.c.unemployed, `${onde}: continua no clube`); T.recomeca(alvo, { escolhe }); }
      T.confereVirada(a, onde); if (como !== "segue" && !escolhe) ok(T.c.teamId === alvo, `${onde}: assumiu o ${T.c.teamName}`);
      if (como !== "segue") ok(T.c.clubHistory.filter(h => h.clubId === a.clube).length === 1 && T.c.clubHistory.every(h => h.season === a.s), `${onde}: o histórico de clubes ${JSON.stringify(T.c.clubHistory.map(h => [h.clubName, h.season, h.left]))}`);
      // a 2ª, ganhando tudo: os títulos dela gravados e na tela, e os da 1ª no lugar
      T.muda(c => { c.noSack = true; }); T.perfil("ganha"); T.joga(); const b = T.conta(); T.confereFim(b, onde); const h1 = T.c.honours.find(h => h.season === a.s);
      ok(TITULOS.every(k => !!h1[k] === a.tit[k]) && T.c.honours.length === 2, `${onde}: a T1 mudou depois da T2`);
      T.vai("coach-honours"); const cv = T.X.tela.texto(); ok(cv.includes(`Temporada 1 · ${a.nome}`) && cv.includes(`Temporada 2 · ${b.nome}`), `${onde}: o currículo não mostra as duas temporadas com o clube`);
      n++; tit += TITULOS.filter(k => b.tit[k]).length;
    }
  }
  nota(`${n} saídas em ${LIGAS.filter(l => C1[l]).join(", ")}, ${tit} títulos na temporada seguinte`);
});

bloco("C2", "o jogo salvo de antes do conserto", (ok, nota) => {
  for (const [liga, para] of [["br", "br"], ["en", "br2"], ["br2", "ch"]]) {
    // a T1 num clube, como a versão de antes gravava (honras sem o clube) e a saída do fim da temporada
    const T = Tecnico.novo({ liga, posicao: 2, ok, onde: `${liga} → ${para}` }); T.muda(c => { c.noSack = true; }); T.perfil("ganha"); T.joga(); const a = T.conta(), saiu = [{ clubId: a.clube, clubName: a.nome, season: 1, left: "demitido pela diretoria" }];
    const antiga = c => { c.honours.forEach(h => { delete h.clubId; delete h.clubName; delete h.cont2Champion; }); c.clubHistory = saiu.slice(); };
    // S1: sem clube, com a temporada acabada
    { const S = new Tecnico(recarregada(T.X, 3), ok, `${liga} → ${para}, sem clube`, 3); S.muda(c => { antiga(c); c.unemployed = true; }); S.recomeca(S.forca(para)[4]); S.confereVirada(a, S.onde); }
    // S2 e S3: a repetida — o clube novo na MESMA temporada 1, com a honra dela já gravada pelo clube de antes
    for (const [caso, jogos] of [["a repetida no meio", 15], ["a repetida no 1º dia", 0], ["a repetida já acabada", 200]]) {
      const S = Tecnico.novo({ liga: para, posicao: 6, ok, onde: `${liga} → ${para}, ${caso}`, semente: 4 }), c = S.TM.storage.coachCareer(), honra = JSON.parse(JSON.stringify(T.c.honours));
      c.noSack = true; c.honours = honra; antiga(c); c.clubHistory.push({ clubId: a.clube, clubName: a.nome, season: 1, seasonYear: 2026, left: "trocou de clube" });
      c.installments = [{ name: "Reforço", per: 2, left: 2, dueSeason: 2, dueDay: 40, amount: 2, since: { s: 1, d: 3 } }]; c.sponsors = { master: { name: "Marca", until: 3, value: 5 } };
      // joga pelo motor, sem passar pela tela (que já consertaria)
      for (let g = 0; g < jogos; g++) { const p = S.C.advanceToUserMatch(c); if (p.seasonEnd) break; const casa = p.homeId === c.teamId; S.C.applyUserResult(c, casa ? 3 : 0, casa ? 0 : 3, c.teamId); }
      if (c.season !== 1) { S.falta("o caso não foi montado"); continue; }
      S.TM.storage.saveCoachCareer(c); const rodada = c.comps.league.round, elenco = c.roster.length; S.recarrega();
      const d = S.c, on = S.onde;
      ok(d.season === 2 && d.seasonYear === 2027, `${on}: virou a temporada ${d.season} de ${d.seasonYear}`);
      ok(d.comps.league.round === rodada && d.roster.length === elenco, `${on}: a temporada andou (rodada ${d.comps.league.round}, era ${rodada}) ou o elenco mudou (${d.roster.length}, era ${elenco})`);
      ok(TITULOS.every(k => k === "cont2Champion" || !!d.honours[0][k] === a.tit[k]) && d.honours[0].season === 1, `${on}: os títulos do clube de antes mudaram`);
      ok(d.installments[0].dueSeason === 3 && d.sponsors.master.until === 4, `${on}: a parcela vence na T${d.installments[0].dueSeason} e o patrocínio vai até a T${d.sponsors.master.until}`);
      if (jogos === 200) { S.verTitulos(); const b = S.conta(); S.confereFim(b, on); ok(b.tit.leagueChampion, `${on}: não ganhou nada (o caso não testa nada)`); }
      const limpo = x => JSON.stringify({ ...x, notifications: (x.notifications || []).length, worldEvo: 0, joinedAt: 0 }), antes = limpo(S.c); S.recarrega(); S.recarrega();
      ok(S.c.season === 2 && (S.c.notifications || []).filter(x => /Temporada acertada/.test(x.title)).length === 1 && limpo(S.c) === antes, `${on}: recarregar de novo mudou a carreira`);
      S.perfil("ganha"); if (jogos < 200) { S.joga(); S.confereFim(S.conta(), on); } const f = S.conta(); S.clica(/Iniciar próxima temporada/); S.confereVirada(f, on);
    }
  }
  nota("3 carreiras, 4 estados cada");
});

bloco("C3", "a saída no meio com título já ganho: o currículo guarda, com o clube", (ok, nota) => {
  const visto = [];
  for (const [liga, como] of [["br", "convite"], ["en", "pede"], ["fr2", "convite"], ["us", "rescinde"]]) {
    const T = Tecnico.novo({ liga, posicao: 1, ok, onde: `${liga}, ${como} no meio` }); T.muda(c => { c.noSack = true; }); T.perfil("ganha");
    const dono = (c, q) => c.comps[q] && (c.comps[q].championId || c.comps[q].tour?.championId) === c.teamId;
    const acabou = T.joga({ para: c => dono(c, "cup") && (!c.comps.cont || dono(c, "cont")) && c.comps.league.round < c.comps.league.fixtures.length - 1 });
    const a = T.conta(); if (!ok(!acabou && a.tit.cupChampion, `${T.onde}: a copa não acabou antes da liga (o caso não testa nada)`)) continue;
    const alvo = T.forca("es")[8]; if (!T.sai(como, alvo)) T.recomeca(alvo);
    T.confereVirada(a, T.onde, false); const g = T.c.honours.filter(h => h.saiu);
    ok(g.length === 1 && g[0].clubId === a.clube && !g[0].leagueChampion && ["cupChampion", "contChampion", "cont2Champion", "mundialChampion"].every(k => !!g[0][k] === a.tit[k]), `${T.onde}: o registro da saída ${JSON.stringify(g)}`);
    visto.push(`${liga}: ${TITULOS.filter(k => k !== "leagueChampion" && a.tit[k]).length}`);
    T.perfil("ganha"); T.joga(); T.confereFim(T.conta(), T.onde); T.vai("coach-honours"); ok(T.X.tela.texto().includes(`· ${a.nome}saiu no meio`), `${T.onde}: o currículo não mostra o ${a.nome}`);
  }
  nota("títulos de quem saiu: " + visto.join(", "));
});

const FINS = ["segue", "demitido", "convite", "pede", "rescinde", "sair no fim", "meio pede", "meio convite", "segue", "segue"];
bloco("C4", `${ANOS} temporadas seguidas em ${LIGAS.join(", ")}`, (ok, nota) => {
  for (const [i, liga] of LIGAS.entries()) for (const sem of SEMENTES) {
    const k = ["br", "br2", "en", "us", "ch", "fr2"].indexOf(liga), edicao = [1, 3, 5].includes(k) !== (sem % 2 === 0) ? "public" : "pro";
    const T = Tecnico.novo({ liga, edicao, papel: k % 2 ? "diretor" : "treinador", semente: sem * 10 + k, ok, onde: `${liga}#${sem}` }), tam = tamanhos(T), fez = {}, R = T.rnd;
    let sobe = 0, cai = 0, tit = 0; const mundo0 = T.c.season, plano = [];
    // cada jeito de terminar uma vez a cada 10 temporadas, em ordem sorteada (a última segue no clube)
    while (plano.length < ANOS) { const f = FINS.slice(0, -1); for (let q = f.length - 1; q > 0; q--) { const w = Math.floor(R() * (q + 1)); [f[q], f[w]] = [f[w], f[q]]; } plano.push(...f, "segue"); }
    for (let ano = 0; ano < ANOS; ano++) {
      const fim = plano[ano], perfil = fim === "demitido" ? "perde" : ["ganha", "sorteia", "perde"][Math.floor(R() * 3)];
      T.muda(c => { c.noSack = fim !== "demitido"; }); T.onde = `${liga}#${sem} ${fim}`;
      if (fim === "sair no fim") { T.vai("coach-contract"); T.clica(/Sair no fim da temporada/); T.X.tela.botao(/^(Sair|Confirmar|Anunciar)/)?.click(); T.X.tela.limpaFolhas(); }
      T.confereLigas(tam, `${T.onde}, T${T.c.season}`); T.perfil(perfil); const idades = T.idades(), meio = /^meio/.test(fim), acabou = T.joga(meio ? { jogos: 12 + Math.floor(R() * 25) } : {});
      const a = { ...T.conta(), idades }; if (!meio && !acabou) { ok(false, `${T.onde}, T${a.s}: travou`); break; }
      if (acabou) { T.confereFim(a, T.onde); tit += TITULOS.filter(q => a.tit[q]).length; if (SOBE[a.liga] && a.pos <= 4) sobe++; if (DESCE[a.liga] && a.pos > a.st.length - 4) cai++; }
      let como = fim.replace("meio ", ""); if (fim === "demitido" && !T.X.tela.botao(/Procurar novo clube/)) como = "segue";   // (a meta foi cumprida mesmo perdendo)
      const alvo = T.outroClube(); fez[como] = (fez[como] || 0) + 1;
      if (!T.sai(como, alvo) && T.c.unemployed) T.recomeca(alvo, { dias: 9 });
      T.confereVirada(a, T.onde, acabou); T.recarrega();
      if (T.c.unemployed) { ok(false, `${T.onde}: ficou sem clube`); break; }
    }
    ok(T.c.honours.filter(h => !h.saiu).length === T.c.season - mundo0, `${liga}#${sem}: ${T.c.honours.length} registros até a T${T.c.season}`);
    nota(`${liga} (${edicao}): até a T${T.c.season}, ${Object.entries(fez).map(([a, b]) => a + " " + b).join(", ")}; subiu ${sobe}, caiu ${cai}, ${tit} títulos`);
  }
});

bloco("C5", "os convites, a diretoria e a meta na 2ª e na 3ª temporada como na 1ª", (ok, nota) => {
  for (const liga of ["br", "ch"]) {
    const T = Tecnico.novo({ liga, ok, semente: 11 }), n = {}, push = T.TM.notify.push; T.muda(c => { c.noSack = true; });
    T.TM.notify.push = function (c, x) { const q = /Proposta do|Proposta recebida|Boato/.test(x.title) ? "convites" : x.boardCall ? "diretoria" : /meta da diretoria|Cobrança da diretoria/.test(x.title) ? "meta" : null; if (q) { const o = n[c.season] ??= { convites: 0, diretoria: 0, meta: 0 }; o[q]++; } return push.call(T.TM.notify, c, x); };
    let seq = 0; for (let ano = 1; ano <= 3; ano++) { T.X.jogo.placar = cfg => { const v = Math.floor(seq++ / 6) % 2 ? [0, 2] : [2, 0]; return cfg.pauseSide === 0 ? v : v.slice().reverse(); }; T.joga(); T.clica(/Iniciar próxima temporada/); }
    for (const s of [2, 3]) ok(n[s] && n[s].diretoria >= n[1].diretoria / 2, `${liga}, T${s}: ${n[s]?.diretoria} chamadas da diretoria (${n[1].diretoria} na T1)`);
    ok((n[2]?.convites || 0) + (n[3]?.convites || 0) > 0 || !n[1].convites, `${liga}: nenhum convite nem boato na 2ª e na 3ª temporada (${n[1].convites} na T1)`);
    nota(`${liga}: ` + [1, 2, 3].map(s => `T${s} ${n[s]?.diretoria ?? 0} chamadas, ${n[s]?.meta ?? 0} metas, ${n[s]?.convites ?? 0} convites`).join("; "));
  }
});

bloco("C6", "quem nunca contrata: o elenco completo e a temporada nunca remontada", (ok, nota) => {
  const T = Tecnico.novo({ liga: "br3", posicao: 15, ok, onde: "br3", selecao: false }), menor = []; T.muda(c => { c.noSack = true; }); T.perfil("sorteia");
  for (let ano = 0; ano < 6; ano++) {
    // o pior caso: metade do elenco vendida no começo da temporada
    T.muda(c => { T.C.migrateCareer(c); c.roster = c.roster.slice(0, Math.ceil(c.roster.length / 2)); c.lineup = null; }); T.joga(); const a = T.conta(); T.confereFim(a, "br3"); menor.push(T.c.roster.length); T.clica(/Iniciar próxima temporada/); T.confereVirada(a, "br3");
  }
  nota(`6 temporadas, o elenco no fim de cada uma: ${menor.join(", ")}`);
});

bloco("C7", "a seleção: o convite aceito tarde e as seleções na carreira longa", (ok, nota) => {
  // as Eliminatórias: a T2 inteira da seleção, com o motor de verdade
  const adv = {};
  for (const [ed, pais, antiga] of [["pro", "Suíça"], ["public", "Itália"], ["pro", "Dinamarca", true], ["public", "Brasil"], ["pro", "Japão"], ["pro", "Panamá"]]) {
    const X = carrega(RAIZ, ed, { semente: 8, rapido: false }), D = X.TM.data, C = X.TM.comp, on = `${pais} (${ed})${antiga ? ", jogo salvo" : ""}`, T = new Tecnico(X, ok, on, 8), id = T.forca("br")[4], nat = D.nationByName(pais).id;
    const c = C.newClubCareer(id, { clubId: id, currency: "eur", injection: 0, coachName: "Teste", coachMode: "create", board: "intermediaria", role: "treinador", nationId: nat }); c.noSack = true; c.season = 2; c.seasonYear = 2027; C.setupNationSeason(c);
    if (antiga) {
      // como a versão de antes gravava: a tabela com todas as nacionalidades sem confederação e a 1ª rodada já jogada
      const vazias = D.world().nations.filter(n => !n.players.length).map(n => n.id); vazias.forEach(i => { c.quali.table[i] = { id: i, p: 1, w: 0, d: 0, l: 1, gf: 0, ga: 3, pts: 0 }; }); c.quali.table[nat].pts = 3;
      c.nation.windows.forEach((w, i) => { w.oppId = vazias[i]; w.round = [[nat, vazias[i]]]; w.userPair = 0; }); Object.assign(c.nation.windows[0], { convoked: true, played: true, hs: 3, as: 0 });
    }
    X.TM.storage.saveCoachCareer(c); if (antiga) T.recarrega(); else T.vai("coach-hub");
    const ini = T.c.nation.windows.filter(w => !w.played).length;
    for (let q = 0, d; q < 20 && (d = T.C.nationNextDay(T.c)); q++) { T.muda(k => { k.currentDay = Math.max(k.currentDay, d.dia); }); T.selecao(); T.vai("coach-hub"); }
    const ws = T.c.nation.windows, sem = Object.keys(T.c.quali.table).filter(i => T.TM.data.nation(i).players.length < 11);
    ok(ws.length === 4 && ws.every(w => w.played), `${on}: ${ws.filter(w => !w.played).length} de 4 rodadas das Eliminatórias sem jogar`); ok(!sem.length, `${on}: ${sem.length} seleções sem time na tabela`);
    if (antiga) ok(ini === 3 && T.c.quali.table[nat].pts >= 3 && T.c.quali.table[nat].p >= 3, `${on}: a rodada já jogada ou os pontos sumiram (${JSON.stringify(T.c.quali.table[nat])})`);
    adv[pais] = Object.keys(T.c.quali.table).length;
  }
  nota("as Eliminatórias com " + Object.entries(adv).map(x => x.join(" ")).join(", ") + " seleções");
  for (const ano of [1, 2]) {
    const T = Tecnico.novo({ liga: "br", ok, onde: `convite na T${ano}`, selecao: false }), id = T.TM.data.nationByName("Uruguai").id; T.muda(c => { c.noSack = true; }); T.perfil("sorteia");
    if (ano === 2) { T.joga(); T.clica(/Iniciar próxima temporada/); }
    T.joga({ para: c => c.currentDay > 118 }); T.muda(c => { c.noSack = false; T.TM.notify.push(c, { icon: "🌍", title: "Convite da seleção", nationInvite: id, text: "" }); });
    T.vai("coach-notifications"); T.clica(/^Aceitar$/); T.vai("coach-hub"); T.vai("coach-hub"); const n = T.c.nation;
    ok(n && n.id === id && !n.fired, `T${ano}, dia ${T.c.currentDay}: demitido da seleção na hora`);
  }
  // 14 viradas do mundo, sem jogar: quem se aposenta é reposto em cada seleção
  const T = Tecnico.novo({ liga: "br", ok, onde: "14 viradas" }), c = T.TM.storage.coachCareer(); c.noSack = true;
  for (let i = 0; i < 14; i++) { c.orderIndex = 0; T.C.newSeason(c); }
  const W = T.TM.data.world(), curtas = W.nations.filter(n => n.players.length >= 11).map(n => [n.name, n.players.filter(i => W.playersById[i]).length]).sort((a, b) => a[1] - b[1]);
  ok(curtas[0][1] >= 18, `seleções curtas: ${curtas.filter(x => x[1] < 18).map(x => x.join(" ")).join(", ")}`);
  ok(c.nation.squad.length >= 18 && c.nation.squad.every(i => T.TM.data.player(i)), `a lista do usuário com ${c.nation.squad.length}`);
  nota(`depois de 14 viradas a menor é ${curtas[0].join(", com ")}`);
});

bloco("C8", "o que é do clube fica no clube", (ok) => {
  for (const quando of ["meio", "fim"]) {
    const T = Tecnico.novo({ liga: "br", ok, onde: `troca no ${quando}` }); T.muda(c => { c.noSack = true; }); T.perfil("sorteia"); T.joga(quando === "meio" ? { jogos: 10 } : {});
    const velho = T.c.teamId, craque = T.forca("en").flatMap(i => T.TM.data.clubPlayers(i))[40].id;
    T.muda(c => {
      Object.assign(c, { sponsors: { master: { name: "Marca", until: 9, value: 5 } }, saf: { season: 1, owner: "Dono" }, loans: [{ left: 5, per: 1 }], installments: [{ name: "X", per: 1, left: 3, dueSeason: 2, dueDay: 1 }], transferBan: { untilSeason: 9 }, debt: { sinceSeason: 1, level: 2 }, leaveAtSeasonEnd: true, popularity: 97, ctLevel: 4 });
      c.roster.push(craque); c.signedFrom[craque] = T.TM.data.player(craque).clubId; const y = c.youth[0]; if (y) T.C.promoteYouth(c, y.id);
    });
    const garoto = T.c.roster.find(i => i[0] === "y"); T.aceita(T.forca("en")[9]); const c = T.c, on = T.onde;
    for (const k of ["saf", "transferBan"]) ok(!c[k], `${on}: o clube novo herdou ${k}: ${JSON.stringify(c[k])}`);
    for (const k of ["loans", "installments"]) ok(!(c[k] || []).length, `${on}: o clube novo herdou ${k}`);
    ok(!c.leaveAtSeasonEnd && !(c.debt && c.debt.level) && !(c.sponsors && c.sponsors.master && c.sponsors.master.until === 9) && c.popularity !== 97 && c.ctLevel !== 4, `${on}: a dívida, o patrocínio, a popularidade, o CT ou o "sair no fim" do clube de antes`);
    const p = T.TM.data.player(craque); ok(p && p.clubId === velho && !c.roster.includes(craque), `${on}: o contratado foi para ${p?.clubId}`);
    T.recarrega(); const p2 = T.TM.data.player(craque), g2 = garoto && T.TM.data.player("ng" + garoto); ok(p2 && p2.clubId === velho, `${on}: ao recarregar, o contratado voltou para ${p2?.clubId}`);
    ok(!garoto || (g2 && g2.clubId === velho), `${on}: o garoto da base sumiu do clube de antes`);
  }
});

bloco("C9", "outra carreira na mesma página: o mundo de fábrica", (ok) => {
  const F = new Tecnico(carrega(RAIZ, "pro"), ok, "fábrica"), ligas = JSON.stringify(F.ligas()), idade = JSON.stringify(F.idades());
  const T = Tecnico.novo({ liga: "br", ok, onde: "2ª carreira" }); T.muda(c => { c.noSack = true; }); T.perfil("sorteia"); T.joga(); T.clica(/Iniciar próxima temporada/);
  ok(JSON.stringify(T.ligas()) !== ligas, "a virada não mudou o mundo (o caso não testa nada)");
  for (const k of [...T.X.guardado.keys()]) if (/coach/.test(k)) T.X.guardado.delete(k);
  T.vai("coach"); ok(T.tela === "coach" && JSON.stringify(T.ligas()) === ligas && JSON.stringify(T.idades()) === idade, `a carreira nova começa no mundo da outra (tela ${T.tela})`);
});

bloco("C10", "mais de um ano sem clube: a temporada vira uma vez por ano, com a seleção e as propostas", (ok, nota) => {
  const conta = [];
  for (const [liga, como, jogos, edicao, posicao] of [["br", "pede", 15, "pro", 3], ["en2", "rescinde", 200, "public", 2], ["ch", "pede", 200, "pro", 1]]) {
    const T = Tecnico.novo({ liga, posicao, edicao, ok, onde: `${liga}, um ano sem clube`, semente: 7 }), tam = tamanhos(T); T.muda(c => { c.noSack = false; }); T.perfil("sorteia"); T.joga({ jogos });
    T.sai(como); const s0 = T.c.season, dia0 = T.c.currentDay, hon = JSON.stringify(T.c.honours), verba = T.c.budget; let a = null, viradas = 0, prop = 0, sel = 0;
    // anda ~2 anos e meio; a cada virada, o mundo de antes contra o de depois
    const olha = () => {
      const c = T.c; if (a && c.season !== a.s) { viradas++; ok(c.season === a.s + 1, `${T.onde}: pulou da T${a.s} para a T${c.season}`); T.confereVirada(a, T.onde); T.confereLigas(tam, `${T.onde}, T${c.season}`); ok(c.currentDay < 60, `${T.onde}: a T${c.season} começou no dia ${c.currentDay}`); a = null; }
      if (T.c.comps.league.round >= T.c.comps.league.fixtures.length && T.c.currentDay > 330 && !a) { a = T.conta(); ok(T.c.nation && (T.c.nation.wc ? T.c.nation.wc.wcMatchNo >= 3 : T.c.nation.eliminated || T.c.nation.windows.every(w => w.played)), `${T.onde}, T${a.s}: a seleção não jogou o que tinha na temporada`); sel++; }
    };
    for (let bloco = 0; bloco < 5; bloco++) { const n = T.esperaDias(182, { cada: olha }); prop += n; ok(n >= 2, `${T.onde}: ${n} propostas em 6 meses (T${T.c.season})`); const c0 = JSON.stringify([T.ligas(), T.c.season, T.c.currentDay]); T.recarrega(); ok(JSON.stringify([T.ligas(), T.c.season, T.c.currentDay]) === c0, `${T.onde}: recarregar mudou a temporada, o dia ou as ligas`); }
    const c = T.c, dias = dia0 + c.free.days;
    ok(c.unemployed && c.season === s0 + Math.floor(dias / 365), `${T.onde}: ${dias} dias desde o começo da T${s0} e é a T${c.season}`); ok(viradas === c.season - s0, `${T.onde}: ${viradas} viradas vistas`);
    ok(JSON.stringify(c.honours) === hon && c.budget === verba, `${T.onde}: o currículo ou a verba mudou sem clube`);
    // e volta a trabalhar
    const alvo = T.forca("es")[5]; T.vai("coach-offers"); T.aceita(alvo); ok(T.c.teamId === alvo && !T.c.unemployed && T.c.season >= c.season, `${T.onde}: não assumiu o clube novo`); T.muda(k => { k.noSack = true; }); T.perfil("ganha"); T.joga(); const f = T.conta(); T.confereFim(f, T.onde); T.clica(/Iniciar próxima temporada/); T.confereVirada(f, T.onde);
    conta.push(`${liga}: ${viradas} viradas, ${prop} propostas`);
  }
  // o jogo salvo que já tinha passado do ano (antes os dias corriam na mesma temporada, com o último clube parado)
  for (const [dia, vira] of [[300, 0], [400, 1], [820, 2]]) {
    const T = Tecnico.novo({ liga: "br", posicao: 4, ok, onde: `o jogo salvo no dia ${dia}`, semente: 9 }); T.perfil("sorteia"); T.joga({ jogos: 20 }); T.sai("pede"); const id0 = T.idades();
    T.muda(c => { c.currentDay = dia; c.free = { since: 90, days: dia - 90, feed: [], greeted: true }; (c.jobOffers = []); }); T.recarrega(); const c = T.c, id1 = T.idades(), mais = Object.keys(id1).filter(i => id0[i] != null).map(i => id1[i] - id0[i]).sort((x, y) => x - y);
    ok(T.tela === "coach-free" && c.season === 1 + vira && c.currentDay === dia - 365 * vira && c.seasonYear === 2026 + vira, `${T.onde}: virou a T${c.season} de ${c.seasonYear}, dia ${c.currentDay}`);
    ok(mais[mais.length >> 1] === vira, `${T.onde}: os jogadores ficaram ${mais[mais.length >> 1]} ano(s) mais velhos`); ok(!c.honours.length && c.nation, `${T.onde}: ${c.honours.length} registros no currículo, seleção ${c.nation && c.nation.name}`);
    if (!vira) ok(c.comps.league.round === c.comps.league.fixtures.length && c.lastStandingLg === "br", `${T.onde}: a liga parou na rodada ${c.comps.league.round}`);
    const antes = JSON.stringify([c.season, c.currentDay, c.comps.league.round]); T.recarrega(); ok(JSON.stringify([T.c.season, T.c.currentDay, T.c.comps.league.round]) === antes, `${T.onde}: recarregar de novo virou outra vez`);
    T.esperaDias(30); T.aceita(T.forca("br")[8]); T.perfil("ganha"); T.muda(k => { k.noSack = true; }); T.joga(); T.confereFim(T.conta(), T.onde);
  }
  nota(conta.join("; ") + "; 3 jogos salvos de antes");
});

console.log(`${falhas ? "REPROVOU" : "PASSOU"}: ${total - falhas} de ${total} blocos (${RAIZ === AQUI ? "esta pasta" : RAIZ})`);
process.exit(falhas ? 1 : 0);
