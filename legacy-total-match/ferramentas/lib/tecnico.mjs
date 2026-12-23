/* O técnico de mentira dos testes da carreira (testar-carreira.mjs, testar-clube.mjs): joga pelos botões de verdade, em Node (tm-node.mjs),
   e anota o que aconteceu — os títulos pela tabela e pelas chaves, as idades, quem subiu e quem caiu — para conferir contra o que a carreira
   guardou. Tecnico.raiz = a pasta do TM; Tecnico.novo({ liga, posicao, edicao, semente, papel, selecao, mais, agora, ok, onde }). */
import { carrega, recarregada, dado } from "./tm-node.mjs";

export const DESCE = { br: "br2", br2: "br3", en: "en2", it: "it2", es: "es2", fr: "fr2", de: "de2" }, SOBE = Object.fromEntries(Object.entries(DESCE).map(([a, b]) => [b, a]));
export const TITULOS = ["leagueChampion", "cupChampion", "contChampion", "cont2Champion", "mundialChampion", "interChampion"];
export const PERFIL = { ganha: () => [2, 0], perde: () => [0, 2], sorteia: r => [Math.floor(r() * 4), Math.floor(r() * 4)] };
export class Tecnico {
  static raiz = null;
  constructor(X, ok, onde, semente = 1) { this.X = X; this.ok = ok; this.onde = onde; this.rnd = dado(semente * 7919 + 13); this.titulos = []; this.jogou = 0; }
  static novo({ liga = "br", posicao = 5, edicao = "pro", semente = 1, papel = "treinador", selecao = true, mais = {}, agora = null, ok, onde = liga }) {
    const X = carrega(Tecnico.raiz, edicao, { semente, agora }), T = new Tecnico(X, ok, onde, semente), id = T.forca(liga)[posicao];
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
