/* ================= TOTAL MATCH — Modo "Jogar Competição" ================= */
/* Escolha uma competição (liga/copa de clubes, ou copa de seleções) e comande
   um time/seleção só nela. Copas continentais e de seleções têm fase de grupos
   + mata-mata (via TM.tournament); copas nacionais são mata-mata puro. */
(function (global) {
  "use strict";
  var TM = global.TM;
  var el = function () { return TM.ui.el; };

  /* ---------- catálogo de competições ---------- */
  // seleções por confederação (nomes reais existentes no jogo)
  var NAT_GROUPS = {
    world:   { get name() { var r = TM.data.competition && TM.data.competition("nat-world"); return (r && r.name) || "Copa do Mundo"; },           size: 48, groups: 12, all: true, bestThirds: 8 },
    america: { get name() { var r = TM.data.competition && TM.data.competition("nat-america"); return (r && r.name) || "Copa América"; },            size: 8,  groups: 2, list: ["Brazil", "Argentina", "Uruguay", "Colombia", "Chile", "Peru", "Ecuador", "Paraguay"] },
    euro:    { get name() { var r = TM.data.competition && TM.data.competition("nat-euro"); return (r && r.name) || "Eurocopa"; },                size: 16, groups: 4, list: ["France", "England", "Spain", "Germany", "Portugal", "Netherlands", "Italy", "Belgium", "Croatia", "Switzerland", "Denmark", "Poland", "Serbia", "Austria", "Turkey", "Ukraine"] },
    africa:  { get name() { var r = TM.data.competition && TM.data.competition("nat-africa"); return (r && r.name) || "Copa Africana de Nações"; },  size: 8,  groups: 2, list: ["Senegal", "Morocco", "Nigeria", "Egypt", "Cameroon", "Ghana", "Ivory Coast", "Algeria"] }
  };
  var CONT_CLUB = {
    libertadores: { get name() { var r = TM.data.competition && TM.data.competition("cont-sa"); return (r && r.name) || "Libertadores"; },     leagues: ["br", "ar"],                         size: 32, groups: 8, dbl: true, twoLeg: true },
    champions:    { get name() { var r = TM.data.competition && TM.data.competition("cont-eu"); return (r && r.name) || "Champions League"; }, leagues: ["en", "es", "it", "de", "fr", "pt", "nl"], size: 32, groups: 8, dbl: true, twoLeg: true },
    mundial:      { get name() { var r = TM.data.competition && TM.data.competition("cwc-world"); return (r && r.name) || "Mundial de Clubes"; }, allLeagues: true,                              size: 32, groups: 8, dbl: false, twoLeg: false } // formato Copa do Mundo (jogo único)
  };

  // mapeia a competição do modo-jogar para o id do logo (registro de COMPETITIONS)
  function compImgId(catKey, id) {
    if (catKey === "league") return "lg-" + id;
    if (catKey === "domestic") return TM.comp.cupOf(id);   // a copa do país (um save antigo com a copa da br2 mostra a cup-br)
    if (catKey === "continental") return id === "champions" ? "cont-eu" : id === "libertadores" ? "cont-sa" : id === "mundial" ? "cwc-world" : null;
    if (catKey === "nation") return "nat-" + id; // world/america/euro/africa
    return null;
  }
  // id de tema/logo da competição a partir do estado salvo
  function themeId(s) { return s && s.catKey ? compImgId(s.catKey, s.compId) : null; }

  function topClubs(leagueId, n) {
    return TM.data.league(leagueId).clubIds.slice().sort(function (a, b) { return TM.data.clubRating(b) - TM.data.clubRating(a); }).slice(0, n);
  }
  // os clubes da copa nacional: os 16 melhores da 1ª divisão — ou 8 na liga com menos de 16 (a Suíça e o Paraguai têm 12: a chave
  // de 12 parava na 3ª fase, com 3 clubes)
  function cupClubs(id) { var top = topClubs(id, 16); return top.slice(0, TM.comp.pow2Floor(top.length)); }
  function natRating(natId) { var sq = TM.data.nationSquad(natId).slice(0, 11); return Math.round(sq.reduce(function (s, p) { return s + p.overall; }, 0) / (sq.length || 1)); }
  function natIdByName(name) { var n = TM.data.nationByName(name); return n ? n.id : null; }

  // { name, isNation, kind: 'league'|'ko'|'tournament', teamIds, groups?, perGroup? }
  function buildCompetition(catKey, id) {
    if (catKey === "league") {
      var lg = TM.data.league(id);
      return { name: lg.name, isNation: false, kind: "league", teamIds: lg.clubIds.slice() };
    }
    if (catKey === "domestic") {
      // o mesmo nome da lista (o real na edição pro): era o CUP_NAME, "Copa Brasil" dentro e "Copa do Brasil" na lista
      return { name: TM.comp.cupName(id), isNation: false, kind: "ko", teamIds: cupClubs(id) };
    }
    if (catKey === "continental") {
      var def = CONT_CLUB[id], pool = [];
      if (def.allLeagues) { TM.data.world().leagues.forEach(function (L) { pool = pool.concat(topClubs(L.id, 6)); }); }
      else { def.leagues.forEach(function (l) { pool = pool.concat(topClubs(l, Math.ceil(def.size / def.leagues.length) + 2)); }); }
      pool = pool.filter(function (x, i) { return pool.indexOf(x) === i; }).sort(function (a, b) { return TM.data.clubRating(b) - TM.data.clubRating(a); }).slice(0, def.size);
      return { name: def.name, isNation: false, kind: "tournament", teamIds: pool, groups: def.groups, perGroup: 4, dbl: !!def.dbl, twoLeg: !!def.twoLeg };
    }
    if (catKey === "nation") {
      var def2 = NAT_GROUPS[id], ids;
      if (def2.all) ids = TM.data.world().nations.map(function (n) { return n.id; }).sort(function (a, b) { return natRating(b) - natRating(a); }).slice(0, def2.size);
      else ids = def2.list.map(natIdByName).filter(Boolean).slice(0, def2.size);
      return { name: def2.name, isNation: true, kind: "tournament", teamIds: ids, groups: def2.groups, perGroup: 4, bestThirds: def2.bestThirds || 0 };
    }
  }

  /* ---------- helpers ---------- */
  function realism() { return TM.storage.settings().realism; }
  // elenco do time do usuário (para o campinho)
  function userPlayerList(s) {
    if (s.isNation) {
      // usa a convocação feita pelo usuário quando existir
      if (s.squad && s.squad.length) {
        return s.squad.map(TM.data.player).filter(Boolean)
          .sort(function (a, b) { return b.overall - a.overall; });
      }
      return TM.data.nationSquad(s.userId);
    }
    return TM.data.clubPlayers(s.userId);
  }
  function ensureLineup(s) { if (!s.lineup) s.lineup = TM.comp.buildLineup(userPlayerList(s), "4-4-2"); return s.lineup; }
  // ordem escolhida pelo usuário (titulares primeiro), como objetos de jogador
  function userRoster(s) {
    if (!s.lineup) return null;
    var slots = TM.comp.FORMATIONS[s.lineup.formation] || TM.comp.FORMATIONS["4-4-2"];
    var seen = {};
    // titulares ajustados ao slot (fora de posição perde atributos)
    var starters = s.lineup.starters.map(function (id, i) { var p = TM.data.player(id); if (!p) return null; seen[id] = 1; return TM.comp.adjustForSlot(p, slots[i]); }).filter(Boolean);
    var bench = s.lineup.bench.map(function (id) { seen[id] = 1; return TM.data.player(id); }).filter(Boolean);
    var ordered = starters.concat(bench);
    // completa com quem ficou de fora da escalação (segurança)
    userPlayerList(s).forEach(function (p) { if (!seen[p.id]) ordered.push(p); });
    return ordered;
  }
  function teamFor(s, cid) {
    if (cid === s.userId && s.lineup) {
      var roster = userRoster(s);
      return s.isNation ? TM.engine.teamFromNation(cid, roster) : TM.engine.teamFromClub(cid, roster);
    }
    return s.isNation ? TM.engine.teamFromNation(cid) : TM.engine.teamFromClub(cid);
  }
  function nameFor(s, cid) { return s.isNation ? TM.data.nation(cid).name : TM.data.club(cid).name; }
  function ratingFor(s, cid) { return s.isNation ? natRating(cid) : TM.data.clubRating(cid); }
  function imgFor(s, cid, cls) { return s.isNation ? TM.img.nationImg(TM.data.nation(cid), cls) : TM.img.clubImg(TM.data.club(cid), cls); }
  // clubes jogam com mando (casa pesa); torneio de seleções é em campo neutro
  function simTeams(s, a, b) { return TM.engine.simulate(teamFor(s, a), teamFor(s, b), { realism: realism(), neutral: !!s.isNation }); }
  function ctxFor(s) { return { sim: function (a, b) { return simTeams(s, a, b); }, rating: function (id) { return ratingFor(s, id); } }; }

  function roundRobin(ids) {
    var n = ids.length, arr = ids.slice(), rounds = [];
    for (var r = 0; r < n - 1; r++) { var rd = []; for (var i = 0; i < n / 2; i++) rd.push(r % 2 === 0 ? [arr[i], arr[n - 1 - i]] : [arr[n - 1 - i], arr[i]]); rounds.push(rd); arr.splice(1, 0, arr.pop()); }
    return rounds;
  }
  function doubleRoundRobin(ids) {
    var first = roundRobin(ids);
    return first.concat(first.map(function (rd) { return rd.map(function (m) { return [m[1], m[0]]; }); }));
  }
  function emptyTable(ids) { var t = {}; ids.forEach(function (id) { t[id] = { id: id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }; }); return t; }
  function applyRes(t, h, a, hs, as) { var H = t[h], A = t[a]; H.p++; A.p++; H.gf += hs; H.ga += as; A.gf += as; A.ga += hs; if (hs > as) { H.w++; A.l++; H.pts += 3; } else if (hs < as) { A.w++; H.l++; A.pts += 3; } else { H.d++; A.d++; H.pts++; A.pts++; } }
  function standings(t) { return Object.keys(t).map(function (k) { return t[k]; }).sort(function (a, b) { return b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function save(s) { TM.storage.write("compmode", s); }
  function load() {
    var s = TM.storage.read("compmode", null);
    // a copa nacional com o nome de hoje (o real na edição pro): os saves de antes guardaram o do CUP_NAME ("Copa Brasil"), e
    // os da copa de uma divisão de baixo (compId "br2", "en2"… — que não existe) viram a copa do país, com os mesmos clubes
    if (s && s.catKey === "domestic" && s.compId) s.name = TM.comp.cupName(s.compId);
    // a chave salva com 12 clubes (a copa da Suíça e a do Paraguai) não chegava ao fim: sorteada de novo com 8, com o seu time
    if (s && s.catKey === "domestic" && s.kind === "ko" && !s.championId && s.teamIds && s.teamIds.length !== TM.comp.pow2Floor(s.teamIds.length)) {
      var ids = cupClubs(s.compId);
      if (ids.indexOf(s.userId) < 0) ids[ids.length - 1] = s.userId;
      s.teamIds = shuffle(ids); s.rounds = []; s.roundIndex = 0; s.aliveUser = true;
      save(s);
    }
    return s;
  }
  function clear() { TM.storage.remove("compmode"); }

  function newComp(catKey, id, userId) {
    var built = buildCompetition(catKey, id);
    var s = { name: built.name, isNation: built.isNation, kind: built.kind, userId: userId, catKey: catKey, compId: id };
    if (built.kind === "league") { s.teamIds = built.teamIds; s.fixtures = doubleRoundRobin(built.teamIds); s.round = 0; s.table = emptyTable(built.teamIds); }
    else if (built.kind === "ko") { s.teamIds = shuffle(built.teamIds); s.rounds = []; s.roundIndex = 0; s.aliveUser = true; s.championId = null; s.twoLeg = true; } // copas nacionais: ida e volta
    else { s.tour = TM.tournament.create(built.teamIds, { groups: built.groups, perGroup: built.perGroup, advance: 2, doubleGroups: !!built.dbl, bestThirds: built.bestThirds || 0, twoLeg: !!built.twoLeg, userId: userId }); }
    return s;
  }

  /* ---- mata-mata puro (copas nacionais) — ida e volta ---- */
  function ensureKO(s) {
    if (s.rounds[s.roundIndex]) return;
    var teams = s.roundIndex === 0 ? s.teamIds : s.rounds[s.roundIndex - 1].map(function (t) { return t[4]; });
    var ties = [];
    for (var i = 0; i < teams.length; i += 2) {
      ties.push(s.twoLeg ? [teams[i], teams[i + 1], null, null, null, null, null, null, null, 0]
                         : [teams[i], teams[i + 1], null, null, null]);
    }
    s.rounds[s.roundIndex] = ties;
  }
  function penWin(s, a, b) { var ra = ratingFor(s, a), rb = ratingFor(s, b); return Math.random() < ra / (ra + rb) ? a : b; }
  function resolveTie(s, tie) { var r = simTeams(s, tie[0], tie[1]); var hs = r.score[0], as = r.score[1]; tie[2] = hs; tie[3] = as; tie[4] = hs > as ? tie[0] : as > hs ? tie[1] : penWin(s, tie[0], tie[1]); return r; }
  // Empatou no agregado, vai para prorrogação e pênaltis. A regra do gol fora
  // acabou em 2021 e estava decidindo confronto às escondidas.
  function decideTwoLeg(s, tie, forced) {
    var aggA = tie[5] + tie[8], aggB = tie[6] + tie[7]; tie[2] = aggA; tie[3] = aggB;
    if (aggA !== aggB) { tie[4] = aggA > aggB ? tie[0] : tie[1]; return; }
    tie[4] = forced || penWin(s, tie[0], tie[1]);
  }
  // pênaltis na competição avulsa? { aId, bId } ou null
  function userPenContextComp(s, hs, as) {
    if (s.kind === "ko") {
      var tie = userTieKO(s); if (!tie) return null;
      if (s.twoLeg) {
        if (tie[9] !== 1) return null;
        var aggA = tie[5] + as, aggB = tie[6] + hs;
        return aggA === aggB ? { aId: tie[0], bId: tie[1], agg: [aggA, aggB] } : null;
      }
      return hs === as ? { aId: tie[0], bId: tie[1] } : null;
    }
    if (s.tour) return TM.tournament.userPenContext ? TM.tournament.userPenContext(s.tour, hs, as, ctxFor(s)) : null;
    return null;
  }
  function resolveTieTwoLeg(s, tie) {
    var l1 = simTeams(s, tie[0], tie[1]); tie[5] = l1.score[0]; tie[6] = l1.score[1];
    var l2 = simTeams(s, tie[1], tie[0]); tie[7] = l2.score[0]; tie[8] = l2.score[1];
    tie[9] = 2; decideTwoLeg(s, tie);
  }
  function userTieKO(s) { var rd = s.rounds[s.roundIndex]; if (!rd) return null; for (var i = 0; i < rd.length; i++) if (rd[i][0] === s.userId || rd[i][1] === s.userId) return rd[i]; return null; }

  // devolve a próxima partida do usuário (avança auto-sims)
  function advance(s) {
    if (s.kind === "league") {
      if (s.round >= s.fixtures.length) return { end: true };
      var rd = s.fixtures[s.round], fix = null;
      rd.forEach(function (m) { if (m[0] === s.userId || m[1] === s.userId) fix = m; });
      return { homeId: fix[0], awayId: fix[1] };
    }
    if (s.kind === "ko") {
      var guard = 0;
      while (guard++ < 40) {
        if (s.championId) return { end: true };
        ensureKO(s);
        var tie = userTieKO(s);
        var base = TM.tournament.koTitle(s.rounds[s.roundIndex].length * 2);
        if (s.aliveUser && tie) {
          if (s.twoLeg) {
            if (tie[9] === 0) return { homeId: tie[0], awayId: tie[1], ko: true, label: base + " · Ida" };
            if (tie[9] === 1) return { homeId: tie[1], awayId: tie[0], ko: true, label: base + " · Volta" };
          } else {
            return { homeId: tie[0], awayId: tie[1], ko: true, label: base };
          }
        }
        s.rounds[s.roundIndex].forEach(function (t) { if (t[4] == null) (s.twoLeg ? resolveTieTwoLeg : resolveTie)(s, t); });
        if (s.rounds[s.roundIndex].length === 1) s.championId = s.rounds[s.roundIndex][0][4];
        s.roundIndex++;
      }
      return { end: true };
    }
    // tournament (grupos + mata-mata)
    var nx = TM.tournament.nextUserMatch(s.tour, ctxFor(s));
    if (nx.end) return { end: true };
    var label = nx.phase === "group" ? "Grupos · Rodada " + (nx.groupRound + 1) : TM.tournament.koTitle(nx.round);
    return { homeId: nx.homeId, awayId: nx.awayId, ko: nx.phase === "ko", label: label };
  }

  function applyUser(s, hs, as, penWinnerId) {
    if (s.kind === "league") {
      var rd = s.fixtures[s.round];
      rd.forEach(function (m) { if (m[0] === s.userId || m[1] === s.userId) applyRes(s.table, m[0], m[1], hs, as); else { var r = simTeams(s, m[0], m[1]); applyRes(s.table, m[0], m[1], r.score[0], r.score[1]); } });
      s.round++;
    } else if (s.kind === "ko") {
      var tie = userTieKO(s);
      if (s.twoLeg) {
        if (tie[9] === 0) { tie[5] = hs; tie[6] = as; tie[9] = 1; return; }   // ida; aguarda a volta
        tie[7] = hs; tie[8] = as; tie[9] = 2; decideTwoLeg(s, tie, penWinnerId);
        if (tie[4] !== s.userId) s.aliveUser = false;
        s.rounds[s.roundIndex].forEach(function (t) { if (t[4] == null) resolveTieTwoLeg(s, t); });
      } else {
        tie[2] = hs; tie[3] = as; tie[4] = hs > as ? tie[0] : as > hs ? tie[1] : (penWinnerId || penWin(s, tie[0], tie[1]));
        if (tie[4] !== s.userId) s.aliveUser = false;
        s.rounds[s.roundIndex].forEach(function (t) { if (t[4] == null) resolveTie(s, t); });
      }
      if (s.rounds[s.roundIndex].length === 1) s.championId = s.rounds[s.roundIndex][0][4];
      s.roundIndex++;
    } else {
      TM.tournament.applyUserMatch(s.tour, hs, as, ctxFor(s), penWinnerId);
    }
  }
  function champId(s) { return s.kind === "league" ? standings(s.table)[0].id : s.kind === "ko" ? s.championId : s.tour.championId; }
  function koTitle(n) { return TM.tournament.koTitle(n); }

  /* =================== TELAS =================== */
  TM.ui.register("compmode", function (screen) {
    var E = el();
    if (load()) { TM.ui.go("compmode-hub"); return; }
    screen.appendChild(TM.ui.topbar("🏆 Jogar Competição", function () { TM.ui.go("modes"); }));
    var body = E("div", { class: "panel-narrow" });
    screen.appendChild(body);
    body.appendChild(E("p", { class: "intro-text", text: "Escolha uma competição e comande um time ou seleção apenas nela." }));
    function catCard(icon, title, sub, fn) { return E("button", { class: "choice-card", on: { click: fn } }, [ E("span", { class: "cc-ic", text: icon }), E("span", { class: "cc-t", text: title }), E("span", { class: "cc-d", text: sub }) ]); }
    body.appendChild(E("div", { class: "big-choice" }, [
      catCard("🏟️", "Ligas de Clubes", "Dispute uma das " + TM.data.world().leagues.length + " ligas nacionais", function () { TM.ui.go("compmode-list", { cat: "league" }); }),
      catCard("🏆", "Copas de Clubes", "Copa nacional, Libertadores ou Champions", function () { TM.ui.go("compmode-list", { cat: "clubcup" }); }),
      catCard("🌍", "Copas de Seleções", "Copa do Mundo, América, Eurocopa, Africana", function () { TM.ui.go("compmode-list", { cat: "natcup" }); })
    ]));
  });

  TM.ui.register("compmode-list", function (screen, params) {
    var E = el();
    screen.appendChild(TM.ui.topbar("Escolha a competição", function () { TM.ui.go("compmode"); }));
    var body = E("div", { class: "panel-narrow" });
    screen.appendChild(body);
    var items = [];
    if (params.cat === "league") {
      TM.data.world().leagues.forEach(function (lg) { items.push({ catKey: "league", id: lg.id, name: lg.name, sub: "Liga · " + lg.clubIds.length + " clubes" }); });
    } else if (params.cat === "clubcup") {
      // uma copa por país: a da 1ª divisão, com a copa registrada (o logo e o nome real na pro). As divisões de baixo (br2, br3,
      // en2, it2, es2, fr2, de2) não têm copa própria — entravam como "Copa Brasil", "Copa Inglaterra" e três "Copa", todas com
      // o emblema gerado (print do dono: "cadê img n pode isso n")
      TM.data.world().leagues.forEach(function (lg) {
        if (TM.comp.topDivOf(lg.id) !== lg.id || !TM.data.competition(TM.comp.cupOf(lg.id))) return;
        items.push({ catKey: "domestic", id: lg.id, name: TM.comp.cupName(lg.id), sub: "Mata-mata · " + cupClubs(lg.id).length + " clubes" });
      });
      Object.keys(CONT_CLUB).forEach(function (k) { items.push({ catKey: "continental", id: k, name: CONT_CLUB[k].name, sub: CONT_CLUB[k].size + " clubes · grupos + mata-mata" }); });
    } else {
      Object.keys(NAT_GROUPS).forEach(function (k) { items.push({ catKey: "nation", id: k, name: NAT_GROUPS[k].name, sub: NAT_GROUPS[k].size + " seleções · grupos + mata-mata" }); });
    }
    items.forEach(function (it) {
      var cid = compImgId(it.catKey, it.id);
      var kids = [];
      if (cid) kids.push(TM.img.compImg(cid, "cli-logo"));
      kids.push(E("div", { class: "cli-text" }, [ E("div", { class: "cli-name", text: it.name }), E("div", { class: "cli-sub", text: it.sub }) ]));
      body.appendChild(E("button", { class: "comp-list-item", on: { click: function () { TM.ui.go("compmode-team", it); } } }, [
        E("div", { class: "cli-left" }, kids),
        E("span", { class: "side-arrow", text: "→", style: "opacity:1" })
      ]));
    });
  });

  TM.ui.register("compmode-team", function (screen, params) {
    var E = el();
    screen.appendChild(TM.ui.topbar("Escolha seu time", function () { TM.ui.go("compmode-list", { cat: params.catKey === "league" ? "league" : params.catKey === "nation" ? "natcup" : "clubcup" }); }));
    var built = buildCompetition(params.catKey, params.id);
    var body = E("div", { class: "panel-narrow" });
    screen.appendChild(body);
    body.appendChild(E("p", { class: "intro-text", text: built.name + " — escolha quem você vai comandar:" }));
    var grid = E("div", { class: "club-grid" });
    body.appendChild(grid);
    var pick = null;
    built.teamIds.slice().sort(function (a, b) { return ratingFor(built, b) - ratingFor(built, a); }).forEach(function (id) {
      var card = E("div", { class: "club-pick" }, [ imgFor(built, id, "cp-crest"), E("div", { class: "cp-name", text: nameFor(built, id) }), TM.ui.ovBadge(ratingFor(built, id)) ]);
      card.addEventListener("click", function () { pick = id; grid.querySelectorAll(".club-pick").forEach(function (x) { x.classList.remove("selected"); }); card.classList.add("selected"); });
      grid.appendChild(card);
    });
    screen.appendChild(E("div", { class: "actions" }, [
      TM.ui.button("Começar", function () {
        if (!pick) { TM.ui.toast("Escolha um time"); return; }
        if (built.isNation) {
          // seleção: passa pela convocação antes de começar
          TM.ui.go("compmode-convoke", { catKey: params.catKey, id: params.id, userId: pick });
          return;
        }
        save(newComp(params.catKey, params.id, pick));
        TM.ui.go("compmode-hub");
      }, "btn primary big")
    ]));
  });

  // ---- Convocação da seleção (obrigatória antes de jogar) ----
  TM.ui.register("compmode-convoke", function (screen, params) {
    var E = el();
    var natId = params.userId;
    var nat = TM.data.nation(natId);
    var pool = TM.data.nationPool(natId);       // 26 convocáveis reais
    var MAX = 23, MINGK = 2, MIN = 18;
    // pré-seleciona os 23 melhores (respeitando ao menos 2 goleiros)
    var chosen = {};
    (function () {
      var gks = pool.filter(function (p) { return p.pos === "GK"; });
      var line = pool.filter(function (p) { return p.pos !== "GK"; });
      gks.slice(0, 3).forEach(function (p) { chosen[p.id] = 1; });
      var need = MAX - Object.keys(chosen).length;
      line.slice(0, need).forEach(function (p) { chosen[p.id] = 1; });
    })();
    function count() { return Object.keys(chosen).length; }
    function gkCount() { return pool.filter(function (p) { return p.pos === "GK" && chosen[p.id]; }).length; }

    screen.appendChild(TM.ui.topbar("Convocação — " + nat.name, function () {
      TM.ui.go("compmode-team", { catKey: params.catKey, id: params.id });
    }));

    var body = E("div", { class: "panel-narrow" });
    screen.appendChild(body);
    var head = E("div", { class: "convoke-head" }, [
      TM.img.nationImg(nat, "ch-crest"),
      E("div", {}, [
        E("div", { class: "ch-name", text: nat.name }),
        E("div", { class: "ch-sub", text: "Escolha até " + MAX + " convocados (mín. " + MIN + ", ao menos " + MINGK + " goleiros)" })
      ])
    ]);
    body.appendChild(head);
    var counter = E("div", { class: "convoke-count" });
    body.appendChild(counter);

    var list = E("div", { class: "convoke-list" });
    body.appendChild(list);
    function updateCounter() {
      counter.textContent = "Convocados: " + count() + "/" + MAX + "  ·  Goleiros: " + gkCount();
      counter.classList.toggle("warn", count() < MIN || gkCount() < MINGK);
    }
    pool.forEach(function (p) {
      var row = E("button", { class: "convoke-row" + (chosen[p.id] ? " on" : "") }, [
        TM.img.playerImg(p, "cv-face"),
        E("div", { class: "cv-info" }, [
          E("div", { class: "cv-name", text: p.name }),
          E("div", { class: "cv-meta", text: TM.data.posLabel(p) + " · " + p.age + " anos" })
        ]),
        TM.ui.ovBadge(p.overall),
        E("span", { class: "cv-check", text: chosen[p.id] ? "✓" : "+" })
      ]);
      row.addEventListener("click", function () {
        if (chosen[p.id]) {
          delete chosen[p.id];
        } else {
          if (count() >= MAX) { TM.ui.toast("Máximo de " + MAX + " convocados"); return; }
          chosen[p.id] = 1;
        }
        row.classList.toggle("on", !!chosen[p.id]);
        row.querySelector(".cv-check").textContent = chosen[p.id] ? "✓" : "+";
        updateCounter();
      });
      list.appendChild(row);
    });
    updateCounter();

    screen.appendChild(E("div", { class: "actions" }, [
      TM.ui.button("✅ Confirmar convocação", function () {
        if (count() < MIN) { TM.ui.toast("Convoque ao menos " + MIN + " jogadores"); return; }
        if (gkCount() < MINGK) { TM.ui.toast("Convoque ao menos " + MINGK + " goleiros"); return; }
        var s = newComp(params.catKey, params.id, natId);
        // squad na ordem do overall (melhores primeiro)
        s.squad = pool.filter(function (p) { return chosen[p.id]; }).map(function (p) { return p.id; });
        save(s);
        TM.ui.go("compmode-hub");
      }, "btn primary big")
    ]));
  });

  TM.ui.register("compmode-hub", function (screen) {
    var E = el();
    var s = load(); if (!s) { TM.ui.go("compmode"); return; }
    TM.ui.applyCompTheme(screen, themeId(s));
    var right = E("button", { class: "tb-menu", text: "⋯", on: { click: function () {
      TM.ui.optionsMenu("Opções", [
        { label: "📤 Salvar e sair", fn: function () { TM.saves.park("comp"); TM.ui.toast("Competição guardada em Minhas Carreiras"); TM.ui.go("modes"); } },
        { label: "🏠 Voltar ao menu (sem sair)", fn: function () { TM.ui.go("modes"); } },
        { label: "🗑️ Encerrar competição", danger: true, fn: function () { TM.ui.confirm("Encerrar esta competição?", "O progresso será apagado.", "Encerrar", function () { clear(); TM.ui.go("modes"); }, true); } }
      ]);
    } } });
    screen.appendChild(TM.ui.topbar(s.name, function () { TM.ui.go("modes"); }, right));
    var headKids = [
      imgFor(s, s.userId, "ch-crest"),
      E("div", {}, [ E("div", { class: "ch-name", text: nameFor(s, s.userId) }), E("div", { class: "ch-sub", text: s.name + (s.isNation ? " · Seleção" : "") }) ])
    ];
    if (s.isNation) {
      var nat = TM.data.nation(s.userId);
      if (nat && nat.coach) headKids.push(E("div", { class: "coach-tag" }, [
        TM.img.coachImg({ name: nat.coach, photoKey: nat.coachPhotoKey }, "coach-mini"),
        E("div", { class: "coach-tag-name", text: nat.coach })
      ]));
    }
    screen.appendChild(E("div", { class: "club-header" }, headKids));

    var nx = advance(s); save(s);
    if (nx.end) {
      var cid = champId(s), won = cid === s.userId;
      screen.appendChild(E("div", { class: "next-match season-end" }, [
        E("div", { class: "nm-label", text: won ? "🏆 CAMPEÃO!" : "🏁 Competição encerrada" }),
        E("div", { class: "nm-teams", text: won ? "Você venceu a " + s.name + "!" : "Campeão: " + nameFor(s, cid) }),
        TM.ui.button("Nova competição", function () { clear(); TM.ui.go("compmode"); }, "btn primary")
      ]));
    } else {
      var oppId = nx.homeId === s.userId ? nx.awayId : nx.homeId;
      var nmCard = E("div", { class: "next-match" }, [
        E("div", { class: "nm-label", text: nx.label || (s.kind === "league" ? "Rodada " + (s.round + 1) + "/" + s.fixtures.length : "") }),
        E("div", { class: "nm-teams" }, [ E("span", { text: nameFor(s, nx.homeId) }), E("span", { class: "nm-x", text: "×" }), E("span", { text: nameFor(s, nx.awayId) }) ]),
        TM.ui.button("🔍 Analisar adversário", function () { TM.ui.go("scout", { teamId: oppId, isNation: s.isNation, compId: themeId(s), back: function () { TM.ui.go("compmode-hub"); } }); }, "btn ghost"),
        TM.ui.button("▶ Jogar", function () { TM.ui.go("compmode-play"); }, "btn primary")
      ]);
      TM.ui.applyCompTheme(nmCard, themeId(s));
      // (o nome da competição como linha de baixo só quando é outro: "Copa do Brasil" duas vezes no banner não diz nada)
      var cbComp = TM.data.competition(themeId(s) || ""), cbSub = cbComp && cbComp.name === s.name ? null : s.name;
      var cbn = TM.ui.compBanner(themeId(s), cbSub); if (cbn) nmCard.insertBefore(cbn, nmCard.firstChild);
      screen.appendChild(nmCard);
    }
    screen.appendChild(E("div", { class: "hub-actions" }, [
      E("button", { class: "hub-btn", on: { click: function () { TM.ui.go("compmode-view"); } } }, [ E("span", { class: "hub-ic", text: s.kind === "league" ? "📊" : "🏆" }), E("span", { text: s.kind === "league" ? "Tabela" : (s.kind === "tournament" ? "Grupos / Chave" : "Chaveamento") }) ]),
      E("button", { class: "hub-btn", on: { click: function () { TM.ui.go("compmode-lineup"); } } }, [ E("span", { class: "hub-ic", text: "📋" }), E("span", { text: "Escalação" }) ])
    ]));
  });

  // ---- gerenciar elenco (campinho) no modo competição ----
  TM.ui.register("compmode-lineup", function (screen) {
    var E = el();
    var s = load(); if (!s) { TM.ui.go("compmode"); return; }
    TM.ui.applyCompTheme(screen, themeId(s));
    ensureLineup(s); save(s);
    pickSlot = null;
    screen.appendChild(TM.ui.topbar("📋 Escalação", function () { pickSlot = null; TM.ui.go("compmode-hub"); }));

    // formação (dropdown compacto)
    screen.appendChild(E("div", { class: "panel-narrow" }, [
      E("h3", { class: "block-title", text: "📐 Esquema tático" }),
      TM.ui.dropdown("Formação", Object.keys(TM.comp.FORMATIONS), s.lineup.formation, function (f) {
        s.lineup = TM.comp.buildLineup(userPlayerList(s), f); pickSlot = null; save(s); renderBoard();
      })
    ]));

    // atualiza EM LUGAR (não recarrega a tela nem reseta o scroll)
    var board = E("div", { class: "lineup-board" });
    screen.appendChild(board);

    function renderBoard() {
      board.innerHTML = "";
      var slots = TM.comp.FORMATIONS[s.lineup.formation];
      var pitch = E("div", { class: "pitch" });
      pitch.appendChild(E("div", { class: "pitch-mark center-circle" }));
      pitch.appendChild(E("div", { class: "pitch-mark mid-line" }));
      s.lineup.starters.forEach(function (id, i) {
        var p = TM.data.player(id); if (!p) return;
        var slot = slots[i] || [null, 50, 50];
        var chip = E("button", { class: "pl-chip" + (pickSlot === i ? " picked" : ""), style: "left:" + slot[1] + "%;top:" + slot[2] + "%",
          on: { click: function () { onStarterClick(i); } } },
          TM.ui.chipKids(p, slot, { name: shortNm(p.name) })
        );
        pitch.appendChild(chip);
      });
      board.appendChild(pitch);
      board.appendChild(E("div", { class: "lineup-hint", text: pickSlot != null ? "Toque em OUTRO titular para trocar as posições, ou num reserva para substituir. Toque no mesmo para cancelar." : "Toque num titular e depois em outro titular (troca de posição) ou num reserva (substituição)." }));
      board.appendChild(TM.ui.posPanel(s.lineup.starters.map(function (id, i) { return { player: TM.data.player(id), slot: slots[i] }; })));

      var benchWrap = E("div", { class: "panel-narrow" }, [ E("h3", { class: "block-title", text: "Reservas" }) ]);
      (s.lineup.bench || []).forEach(function (id) {
        var p = TM.data.player(id); if (!p) return;
        var row = TM.ui.playerRow(p, {});
        row.classList.add("clickable");
        if (pickSlot != null) row.classList.add("row-target");
        row.addEventListener("click", function () { onBenchClick(id); });
        benchWrap.appendChild(row);
      });
      board.appendChild(benchWrap);
    }
    function onStarterClick(i) {
      if (pickSlot == null) { pickSlot = i; }
      else if (pickSlot === i) { pickSlot = null; }
      else {
        var tmp = s.lineup.starters[pickSlot];
        s.lineup.starters[pickSlot] = s.lineup.starters[i];
        s.lineup.starters[i] = tmp;
        pickSlot = null; save(s);
      }
      renderBoard();
    }
    function onBenchClick(benchId) {
      if (pickSlot == null) { TM.ui.toast("Selecione um titular primeiro"); return; }
      var starterId = s.lineup.starters[pickSlot], bi = s.lineup.bench.indexOf(benchId);
      s.lineup.starters[pickSlot] = benchId; s.lineup.bench[bi] = starterId;
      pickSlot = null; save(s); renderBoard();
    }
    renderBoard();
  });
  var pickSlot = null;
  function shortNm(name) { var parts = name.split(" "); return parts.length > 1 ? parts[0][0] + ". " + parts[parts.length - 1] : name; }

  TM.ui.register("compmode-play", function (screen) {
    var s = load(); var nx = advance(s);
    if (nx.end) { TM.ui.go("compmode-hub"); return; }
    TM.ui.applyCompTheme(screen, themeId(s));
    var teamA = teamFor(s, nx.homeId), teamB = teamFor(s, nx.awayId);
    var userSide = nx.homeId === s.userId ? 0 : 1;
    var simOpts = { realism: realism(), neutral: !!s.isNation, tacticSide: userSide };
    var result = TM.engine.simulate(teamA, teamB, simOpts);
    TM.matchview.play(screen, {
      teamA: teamA, teamB: teamB, result: result, title: s.name,
      pauseSide: userSide, simOpts: simOpts, formation: s.lineup ? s.lineup.formation : "4-4-2",
      // (o empate vai a prorrogação e pênaltis? a mesma conta do onDone)
      empateContinua: function (hs, as) { return !!userPenContextComp(s, hs, as); },
      // (itens 36 e 37 do GOLAÇO: no 3D, a prorrogação e os pênaltis no mesmo jogo — tm3d.js; o result volta com mata3d)
      mataMata: { prorrogacao: true },
      onBack: function () { TM.ui.go("compmode-hub"); },
      onDone: function () {
        var hs = result.score[0], as = result.score[1];
        function finish(fh, fa, penWinnerId, prorrog) {
          applyUser(s, fh, fa, penWinnerId); save(s);
          TM.ui.go("compmode-result", { a: teamA.name, b: teamB.name, hs: fh, as: fa, ko: nx.ko, prorrog: !!prorrog,
            ta: teamA, tb: teamB, events: result.events, lado: userSide, titulo: s.name, neutro: !!s.isNation,
            penWinName: penWinnerId ? (penWinnerId === nx.homeId ? teamA.name : teamB.name) : null });
        }
        // o 3D já decidiu o confronto (itens 36 e 37 do GOLAÇO): o placar final (com a prorrogação dele) e, se houve, o vencedor
        // dos pênaltis dele — sem a prorrogação e os pênaltis daqui (o vencedor 0 é o mandante desta partida)
        if (result.mata3d) {
          var sh3 = result.shootout;
          finish(hs, as, sh3 ? (sh3.winner === 0 ? nx.homeId : nx.awayId) : null, !!result.prorrogacao);
          return;
        }
        // Empatou (na partida ou no AGREGADO): prorrogação e, se persistir, pênaltis.
        // Antes isso só era conferido quando a partida em si empatava, então um
        // 1x0 na volta que igualava o agregado passava batido e o confronto era
        // decidido por baixo dos panos.
        var ctx = userPenContextComp(s, hs, as);
        if (!ctx) { finish(hs, as, null); return; }
        var etOpts = {}; Object.keys(simOpts).forEach(function (k) { etOpts[k] = simOpts[k]; });
        etOpts.startMinute = 91; etOpts.endMinute = 120; etOpts.startScore = [hs, as];
        var et = TM.engine.simulate(teamA, teamB, etOpts);
        var hs2 = et.score[0], as2 = et.score[1];
        var ctx2 = userPenContextComp(s, hs2, as2);     // ainda empatado depois da prorrogação?
        TM.ui.go("prorrogacao", {
          a: teamA.name, b: teamB.name, de: [hs, as], para: [hs2, as2], ev: et.events, title: s.name,
          agg: ctx.agg || null, pen: !!ctx2,
          onDone: function () {
            if (!ctx2) { finish(hs2, as2, null, true); return; }
            var tA = teamFor(s, ctx2.aId), tB = teamFor(s, ctx2.bId);
            var shoot = TM.engine.shootout(tA, tB);
            var winId = shoot.winner === 0 ? ctx2.aId : ctx2.bId;
            TM.ui.go("pen-shootout", { teamA: tA, teamB: tB, shoot: shoot, title: "Pênaltis · " + s.name,
              onDone: function () { finish(hs2, as2, winId, true); } });
          }
        });
      }
    });
  });

  TM.ui.register("compmode-result", function (screen, p) {
    var E = el();
    var sT = load(); if (sT) TM.ui.applyCompTheme(screen, themeId(sT));
    screen.appendChild(TM.ui.topbar("Resultado", function () { TM.ui.go("compmode-hub"); }));
    var win = p.hs > p.as ? p.a : p.as > p.hs ? p.b : null;
    var penLado = p.penWinName ? (p.penWinName === p.a ? 0 : 1) : null;
    var res = TM.ui.resultadoDe(p.hs, p.as, p.lado, penLado);
    if (res && p.prorrog && res.cls !== "e" && !p.penWinName) res.txt += " na prorrogação";
    screen.appendChild(TM.ui.posterFim({ a: p.ta || { name: p.a }, b: p.tb || { name: p.b }, hs: p.hs, as: p.as, events: p.events, titulo: p.titulo || null,
      res: res, neutro: !!p.neutro,
      nota: res ? null : p.penWinName ? p.penWinName + " venceu nos pênaltis" : win ? win + " venceu" + (p.prorrog ? " na prorrogação" : "") : (p.ko ? "Empate — decidido nos pênaltis" : "Empate") }));
    screen.appendChild(E("div", { class: "actions" }, [ TM.ui.button("Continuar", function () { TM.ui.go("compmode-hub"); }, "btn primary") ]));
  });

  TM.ui.register("compmode-view", function (screen) {
    var E = el();
    var s = load();
    if (s) TM.ui.applyCompTheme(screen, themeId(s));
    screen.appendChild(TM.ui.topbar(s.kind === "league" ? "📊 Classificação" : "🏆 Chaveamento", function () { TM.ui.go("compmode-hub"); }));
    if (s.kind === "league") { renderLeagueTable(screen, s, s.table); return; }
    if (s.kind === "ko") { renderBracketKO(screen, s, s); return; }
    // tournament: grupos + chave
    var t = s.tour;
    if (t.phase === "group") {
      var wrap = E("div", { class: "panel-narrow" });
      t.groups.forEach(function (g, gi) {
        wrap.appendChild(E("div", { class: "group-title", text: "Grupo " + String.fromCharCode(65 + gi) }));
        wrap.appendChild(miniTable(s, g.table, s.userId));
      });
      screen.appendChild(wrap);
    } else {
      renderBracketKO(screen, s, t.ko);
      var champ = t.championId;
      if (champ) screen.insertBefore(E("div", { class: "champion-banner", text: "🏆 Campeão: " + nameFor(s, champ) }), screen.children[1]);
    }
  });

  function miniTable(s, table, userId) {
    var E = el();
    var tb = E("tbody");
    standings(table).forEach(function (row, i) {
      tb.appendChild(E("tr", { class: (row.id === userId ? "me " : "") + (i < 2 ? "qualify" : "") }, [
        E("td", { text: i + 1 }), E("td", { class: "lt-club" }, [ imgFor(s, row.id, "lt-crest"), E("span", { text: nameFor(s, row.id) }) ]),
        E("td", { class: "lt-pts", text: row.pts }), E("td", { text: row.p }), E("td", { text: (row.gf - row.ga > 0 ? "+" : "") + (row.gf - row.ga) })
      ]));
    });
    return E("div", { class: "table-wrap" }, [ E("table", { class: "league-table" }, [ E("thead", {}, [ E("tr", {}, ["#", "Time", "P", "J", "SG"].map(function (h, i) { return E("th", { class: i === 1 ? "lt-club" : "", text: h }); })) ]), tb ]) ]);
  }
  function renderLeagueTable(screen, s, table) {
    var E = el();
    var tb = E("tbody");
    standings(table).forEach(function (row, i) {
      tb.appendChild(E("tr", { class: row.id === s.userId ? "me" : "" }, [
        E("td", { text: i + 1 }), E("td", { class: "lt-club" }, [ imgFor(s, row.id, "lt-crest"), E("span", { text: nameFor(s, row.id) }) ]),
        E("td", { class: "lt-pts", text: row.pts }), E("td", { text: row.p }), E("td", { text: (row.gf - row.ga > 0 ? "+" : "") + (row.gf - row.ga) })
      ]));
    });
    screen.appendChild(E("div", { class: "table-wrap" }, [ E("table", { class: "league-table" }, [ E("thead", {}, [ E("tr", {}, ["#", "Time", "P", "J", "SG"].map(function (h, i) { return E("th", { class: i === 1 ? "lt-club" : "", text: h }); })) ]), tb ]) ]));
  }
  function renderBracketKO(screen, s, ko) {
    var E = el();
    if (ko.championId) screen.appendChild(E("div", { class: "champion-banner", text: "🏆 Campeão: " + nameFor(s, ko.championId) }));
    var wrap = E("div", { class: "bracket" });
    ko.rounds.forEach(function (rd) {
      if (!rd) return;
      var box = E("div", { class: "bracket-round" }, [ E("div", { class: "br-round-title", text: koTitle(rd.length * 2) }) ]);
      rd.forEach(function (tie) {
        var played = tie[4] != null, mine = tie[0] === s.userId || tie[1] === s.userId;
        box.appendChild(E("div", { class: "tie" + (mine ? " mine" : "") }, [
          E("div", { class: "tie-team" + (played && tie[4] === tie[0] ? " win" : played ? " lose" : "") }, [ imgFor(s, tie[0], "tie-crest"), E("span", { text: nameFor(s, tie[0]) }) ]),
          E("div", { class: "tie-score", text: played ? tie[2] + " - " + tie[3] : "vs" }),
          E("div", { class: "tie-team away" + (played && tie[4] === tie[1] ? " win" : played ? " lose" : "") }, [ E("span", { text: nameFor(s, tie[1]) }), imgFor(s, tie[1], "tie-crest") ])
        ]));
      });
      wrap.appendChild(box);
    });
    if (!ko.rounds.length) wrap.appendChild(E("p", { class: "intro-text", text: "Mata-mata ainda não começou." }));
    screen.appendChild(wrap);
  }
})(window);
