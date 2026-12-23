/* ================= TOTAL MATCH — competições e calendário ================= */
/* Modela a temporada da Carreira de Treinador com múltiplos campeonatos:
   Liga (pontos corridos) + Copa nacional (mata-mata) + Continental (mata-mata,
   só times classificados). Um calendário intercala as partidas. */
(function (global) {
  "use strict";
  var TM = (global.TM = global.TM || {});

  function rivalryOn() { try { return TM.storage.settings().rivalry !== false; } catch (e) { return true; } }

  var CUP_NAME = {
    br: "Copa Brasil", en: "Copa Inglaterra", es: "Copa Espanha", it: "Copa Itália",
    de: "Copa Alemanha", fr: "Copa França", pt: "Copa Portugal", nl: "Copa Holanda",
    ar: "Copa Argentina", us: "Copa EUA",
    mx: "Copa México", sa: "Copa Arábia Saudita", tr: "Copa Turquia",
    ec: "Copa Equador", uy: "Copa Uruguai", ru: "Copa Ucrânia", rus: "Copa Rússia", co: "Copa Colômbia",
    ma: "Copa Marrocos", jp: "Copa Japão", ch: "Copa Suíça", py: "Copa Paraguai", be: "Copa Bélgica"
    // (as divisões de baixo — br2, br3, en2, it2, es2, fr2, de2 — não têm copa própria: a copa do país é a da 1ª divisão,
    // pelo cupName; a "Copa Brasil" da br2 aparecia no Modo Competição como uma copa a mais, com o emblema gerado)
  };
  var REGION = { co: "sa", br: "sa", ar: "sa", ec: "sa", uy: "sa", py: "sa", en: "eu", es: "eu", it: "eu", de: "eu", fr: "eu", pt: "eu", nl: "eu", tr: "eu", ru: "eu", rus: "eu", ch: "eu", be: "eu", us: "na", mx: "na", sa: "as", jp: "as", ma: "as" };
  var CONT_NAME = { sa: "Copa Continental Sul", eu: "Copa Continental Europa", na: "Copa Continental Norte", as: "Copa Continental Ásia" };
  var CONT2_NAME = { sa: "Copa Continental Sul II", eu: "Copa Continental Europa II", na: "Copa Continental Norte II", as: "Copa Continental Ásia II" };
  var CONT2_FROM = 7, CONT2_TO = 12;   // zona de classificação da continental secundária (7º ao 12º)
  var REGION_LEAGUES = { sa: ["br", "ar", "ec", "uy", "co", "py"], eu: ["en", "es", "it", "de", "fr", "pt", "nl", "tr", "ru", "rus", "ch", "be"], na: ["us", "mx"], as: ["sa", "jp", "ma"] };

  /* ---------- Confederações + Eliminatórias da Copa ---------- */
  // Copa do Mundo com 32 seleções. Cada confederação classifica um número de vagas.
  var WC_TEAMS = 32;
  var CONFED = {
    // Europa (UEFA)
    France: "UEFA", England: "UEFA", Spain: "UEFA", Germany: "UEFA", Portugal: "UEFA",
    Netherlands: "UEFA", Italy: "UEFA", Belgium: "UEFA", Croatia: "UEFA", Switzerland: "UEFA",
    Denmark: "UEFA", Poland: "UEFA", Sweden: "UEFA", Austria: "UEFA", Serbia: "UEFA",
    Norway: "UEFA", Scotland: "UEFA", Turkey: "UEFA", Ukraine: "UEFA", Wales: "UEFA",
    Bosnia: "UEFA", Greece: "UEFA", "Czech Republic": "UEFA", Hungary: "UEFA", Romania: "UEFA", Ireland: "UEFA",
    Georgia: "UEFA", Armenia: "UEFA", Russia: "UEFA", Slovenia: "UEFA", Slovakia: "UEFA", Finland: "UEFA", Iceland: "UEFA",
    Albania: "UEFA", Kosovo: "UEFA", "North Macedonia": "UEFA", Montenegro: "UEFA", Israel: "UEFA", Azerbaijan: "UEFA",
    Kazakhstan: "UEFA", "Northern Ireland": "UEFA", Belarus: "UEFA", Moldova: "UEFA", Bulgaria: "UEFA", Lithuania: "UEFA", Luxembourg: "UEFA",
    // América do Sul (CONMEBOL)
    Brazil: "CONMEBOL", Argentina: "CONMEBOL", Uruguay: "CONMEBOL", Colombia: "CONMEBOL",
    Ecuador: "CONMEBOL", Peru: "CONMEBOL", Chile: "CONMEBOL", Paraguay: "CONMEBOL", Venezuela: "CONMEBOL", Bolivia: "CONMEBOL",
    // América do Norte/Central (CONCACAF)
    Mexico: "CONCACAF", USA: "CONCACAF", Canada: "CONCACAF", "Costa Rica": "CONCACAF", Jamaica: "CONCACAF",
    Honduras: "CONCACAF", Panama: "CONCACAF", Guatemala: "CONCACAF", "El Salvador": "CONCACAF", "Curaçao": "CONCACAF", Suriname: "CONCACAF",
    // África (CAF)
    Senegal: "CAF", Morocco: "CAF", Nigeria: "CAF", Ghana: "CAF", Cameroon: "CAF",
    "Ivory Coast": "CAF", Egypt: "CAF", "Cape Verde": "CAF", Tunisia: "CAF", Algeria: "CAF",
    "South Africa": "CAF", "DR Congo": "CAF", Angola: "CAF", Mali: "CAF", Guinea: "CAF", "Burkina Faso": "CAF", Zambia: "CAF", Gabon: "CAF",
    Congo: "CAF", "Guinea-Bissau": "CAF", Mozambique: "CAF", "Equatorial Guinea": "CAF", Togo: "CAF", Benin: "CAF", Kenya: "CAF", Uganda: "CAF",
    Comoros: "CAF", Madagascar: "CAF", "The Gambia": "CAF", "Sierra Leone": "CAF", Burundi: "CAF", Mauritania: "CAF",
    // Ásia + Oceania (AFC)
    Japan: "AFC", "South Korea": "AFC", "Saudi Arabia": "AFC", Qatar: "AFC", Iran: "AFC", Australia: "AFC",
    Uzbekistan: "AFC", China: "AFC", Jordan: "AFC", "New Zealand": "AFC"
  };
  var CONFED_NAME = { UEFA: "Europa (UEFA)", CONMEBOL: "América do Sul (CONMEBOL)", CONCACAF: "Am. do Norte (CONCACAF)", CAF: "África (CAF)", AFC: "Ásia/Oceania (AFC)" };
  // vagas por confederação (soma = 32)
  var CONFED_SLOTS = { UEFA: 13, CONMEBOL: 6, CAF: 5, AFC: 4, CONCACAF: 4 };

  function realism() { return TM.storage.settings().realism; }

  function confedOf(natId) { var n = TM.data.nation(natId); return n ? (CONFED[n.key] || "UEFA") : "UEFA"; }
  // as seleções que têm time: das 109 nacionalidades do mundo, só 73 na edição pro e 58 na pública têm jogadores convocados. As outras
  // caíam nas Eliminatórias (todas na da Europa), e o jogo contra elas não abria: a seleção europeia não jogava rodada nenhuma
  function selecoes() { return TM.data.world().nations.filter(function (n) { return (n.players || []).length >= 11; }); }
  function natsInConfed(code) {
    return selecoes().filter(function (n) { return (CONFED[n.key] || "UEFA") === code; }).map(function (n) { return n.id; });
  }
  // temporada-alvo da Copa a partir de uma temporada de eliminatórias
  function targetCopaSeason(season) {
    var r = season % 4, d = (1 - r + 4) % 4; if (d === 0) d = 4; return season + d;
  }

  /* ---------- tabela de liga ---------- */
  function roundRobin(ids) {
    var n = ids.length, arr = ids.slice(), rounds = [];
    for (var r = 0; r < n - 1; r++) {
      var round = [];
      for (var i = 0; i < n / 2; i++) round.push(r % 2 === 0 ? [arr[i], arr[n - 1 - i]] : [arr[n - 1 - i], arr[i]]);
      rounds.push(round); arr.splice(1, 0, arr.pop());
    }
    return rounds;
  }
  // turno e returno (pontos corridos completo) — cada dupla joga 2x, mandos invertidos
  function doubleRoundRobin(ids) {
    var first = roundRobin(ids);
    var second = first.map(function (round) { return round.map(function (m) { return [m[1], m[0]]; }); });
    return first.concat(second);
  }
  // distribui `count` slots ao longo de `total` rodadas
  function spread(count, total) { var a = []; for (var i = 1; i <= count; i++) a.push(Math.round(i * total / (count + 1))); return a; }

  /* ---------- calendário (datas reais) ---------- */
  var MONTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  var FIRST_MATCH_DAY = 20;                               // 1ª rodada oficial 20 dias após o início da temporada (pré-temporada nos dias 7, 10 e 13)
  function matchDay(i) { return FIRST_MATCH_DAY + i * 4; }  // dia (offset) do i-ésimo jogo do usuário
  // início da temporada por região: América do Sul começa em JANEIRO; Europa (e demais) em AGOSTO
  var SOUTHAM = { Brazil: 1, Argentina: 1, Ecuador: 1, Uruguay: 1, Colombia: 1, Paraguay: 1, Peru: 1, Chile: 1, Bolivia: 1, Venezuela: 1 };
  function seasonStartMonth(career) {
    try {
      if (career._startMonth != null) return career._startMonth;
      var club = TM.data.club(career.teamId), lg = club && TM.data.league(club.leagueId);
      var m = (lg && SOUTHAM[lg.nation]) ? 0 : 7;          // 0 = Jan, 7 = Ago
      career._startMonth = m; return m;
    } catch (e) { return 7; }
  }
  function dateOf(career, offset) {                      // converte offset de dias -> data (início regional)
    var sm = seasonStartMonth(career);
    var y = career.seasonYear || 2026, m = sm, d = (sm === 0 ? 20 : 10) + offset;
    while (true) { var dim = MONTHS[m]; if (d <= dim) break; d -= dim; m++; if (m > 11) { m = 0; y++; } }
    return { d: d, m: m + 1, y: y, short: pad(d) + "/" + pad(m + 1), full: pad(d) + "/" + pad(m + 1) + "/" + y };
  }
  // registra uma movimentação (contratação/venda/empréstimo) com a data atual da carreira
  function logDeal(career, rec) {
    career.deals = career.deals || [];
    var dt = dateOf(career, career.currentDay || 0);
    rec.season = career.season; rec.day = career.currentDay || 0;
    rec.date = dt.full; rec.dateShort = dt.short;
    career.deals.unshift(rec);                 // mais recentes primeiro
    if (career.deals.length > 300) career.deals.length = 300;
  }
  // próximos jogos do usuário (somente leitura) para a aba Calendário
  function peekSchedule(career, n) {
    var out = [], mi = career.matchNo || 0, oi = career.orderIndex, guard = 0;
    var leagueCursor = career.comps.league.round;
    while (out.length < n && oi < career.order.length && guard++ < 400) {
      var key = career.order[oi]; oi++;
      if (key === "league") {
        if (leagueCursor >= career.comps.league.fixtures.length) continue;
        var rd = career.comps.league.fixtures[leagueCursor]; leagueCursor++;
        var fix = null; rd.forEach(function (m) { if (m[0] === career.teamId || m[1] === career.teamId) fix = m; });
        if (fix) { out.push({ key: "league", name: career.comps.league.name, homeId: fix[0], awayId: fix[1], day: matchDay(mi) }); mi++; }
      } else {
        var comp = career.comps[key]; if (!comp) continue;
        var done = comp.type === "tournament" ? (comp.tour.championId || !comp.tour.aliveUser) : (comp.championId || !comp.aliveUser);
        if (done) continue;
        out.push({ key: key, name: comp.name, homeId: null, awayId: null, day: matchDay(mi), tbd: true }); mi++;
      }
    }
    return out;
  }
  function emptyTable(ids) { var t = {}; ids.forEach(function (id) { t[id] = { id: id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }; }); return t; }
  function applyResult(t, h, a, hs, as) {
    var H = t[h], A = t[a]; H.p++; A.p++; H.gf += hs; H.ga += as; A.gf += as; A.ga += hs;
    if (hs > as) { H.w++; A.l++; H.pts += 3; } else if (hs < as) { A.w++; H.l++; A.pts += 3; } else { H.d++; A.d++; H.pts++; A.pts++; }
  }
  function standings(t) { return Object.keys(t).map(function (k) { return t[k]; }).sort(function (a, b) { return b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf; }); }

  /* ---------- formações (campinho) ---------- */
  var FORMATIONS = {
    "4-4-2":     [["GK",50,88],["DF",16,68],["DF",39,72],["DF",61,72],["DF",84,68],["MF",16,44],["MF",39,48],["MF",61,48],["MF",84,44],["FW",38,20],["FW",62,20]],
    "4-4-1-1":   [["GK",50,88],["DF",16,70],["DF",39,73],["DF",61,73],["DF",84,70],["MF",14,48],["MF",38,50],["MF",62,50],["MF",86,48],["FW",50,32],["FW",50,15]],
    "4-3-3":     [["GK",50,88],["DF",16,68],["DF",39,72],["DF",61,72],["DF",84,68],["MF",30,48],["MF",50,52],["MF",70,48],["FW",20,22],["FW",50,16],["FW",80,22]],
    "4-5-1":     [["GK",50,88],["DF",16,70],["DF",39,72],["DF",61,72],["DF",84,70],["MF",10,48],["MF",32,50],["MF",50,45],["MF",68,50],["MF",90,48],["FW",50,16]],
    "4-2-3-1":   [["GK",50,88],["DF",16,68],["DF",39,72],["DF",61,72],["DF",84,68],["MF",38,56],["MF",62,56],["MF",24,36],["MF",50,32],["MF",76,36],["FW",50,16]],
    "4-1-4-1":   [["GK",50,88],["DF",16,70],["DF",39,72],["DF",61,72],["DF",84,70],["MF",50,58],["MF",14,42],["MF",38,44],["MF",62,44],["MF",86,42],["FW",50,15]],
    "4-1-2-1-2": [["GK",50,88],["DF",16,70],["DF",39,72],["DF",61,72],["DF",84,70],["MF",50,60],["MF",26,47],["MF",74,47],["MF",50,33],["FW",38,17],["FW",62,17]],
    "4-2-2-2":   [["GK",50,88],["DF",16,70],["DF",39,72],["DF",61,72],["DF",84,70],["MF",34,54],["MF",66,54],["MF",30,34],["MF",70,34],["FW",38,17],["FW",62,17]],
    "4-2-4":     [["GK",50,88],["DF",16,70],["DF",39,72],["DF",61,72],["DF",84,70],["MF",38,50],["MF",62,50],["FW",14,24],["FW",39,16],["FW",61,16],["FW",86,24]],
    "3-5-2":     [["GK",50,88],["DF",30,70],["DF",50,73],["DF",70,70],["MF",12,46],["MF",34,50],["MF",50,42],["MF",66,50],["MF",88,46],["FW",38,18],["FW",62,18]],
    "3-4-3":     [["GK",50,88],["DF",28,70],["DF",50,73],["DF",72,70],["MF",12,48],["MF",38,50],["MF",62,50],["MF",88,48],["FW",22,20],["FW",50,15],["FW",78,20]],
    "3-4-1-2":   [["GK",50,88],["DF",28,70],["DF",50,73],["DF",72,70],["MF",12,50],["MF",38,52],["MF",62,52],["MF",88,50],["MF",50,33],["FW",38,17],["FW",62,17]],
    "3-4-2-1":   [["GK",50,88],["DF",28,70],["DF",50,73],["DF",72,70],["MF",12,50],["MF",38,52],["MF",62,52],["MF",88,50],["FW",34,30],["FW",66,30],["FW",50,15]],
    "5-3-2":     [["GK",50,88],["DF",10,64],["DF",30,72],["DF",50,74],["DF",70,72],["DF",90,64],["MF",30,46],["MF",50,50],["MF",70,46],["FW",38,18],["FW",62,18]],
    "5-4-1":     [["GK",50,88],["DF",10,66],["DF",30,72],["DF",50,74],["DF",70,72],["DF",90,66],["MF",16,48],["MF",39,50],["MF",61,50],["MF",84,48],["FW",50,17]],
    "5-2-3":     [["GK",50,88],["DF",10,66],["DF",30,72],["DF",50,74],["DF",70,72],["DF",90,66],["MF",38,50],["MF",62,50],["FW",22,22],["FW",50,17],["FW",78,22]]
  };

  /* ---------- resolução de jogadores (mundo + base) ---------- */
  function youthMapOf(career) { var m = {}; (career.youth || []).forEach(function (y) { m[y.id] = y; }); return m; }
  function resolvePlayer(career, id) {
    if (!id) return null;
    if (id[0] === "y") {
      if (career.customPlayers && career.customPlayers[id]) return career.customPlayers[id];
      return youthMapOf(career)[id] || null;
    }
    return TM.data.player(id);
  }
  function rosterPlayers(career) { return career.roster.map(function (id) { return resolvePlayer(career, id); }).filter(Boolean); }

  /* ---------- elencos com transferências, lesões e escalação ---------- */
  function available(career, id) { return !(career.injuries && career.injuries[id] > 0) && !(career.suspensions && career.suspensions[id] > 0); }
  function userSquad(career) { return rosterPlayers(career).sort(function (a, b) { return b.overall - a.overall; }); }
  function oppPlayers(career, clubId) {
    return TM.data.clubPlayers(clubId).filter(function (p) { return !(career.signedFrom[p.id] === clubId); });
  }

  function buildLineup(playerObjs, formation) {
    var slots = FORMATIONS[formation] || FORMATIONS["4-4-2"];
    var used = {}, starters = [];
    // 1ª passada: em cada slot, o melhor jogador do grupo descontando a penalidade da função específica
    // (lateral no lado certo, volante de volante, ponta na ponta) — evita o "amarelinho" de fora de posição
    slots.forEach(function (slot) {
      var role = slot[0];
      var cand = playerObjs.filter(function (p) { return !used[p.id] && p.pos === role; });
      if (!cand.length) cand = playerObjs.filter(function (p) { return !used[p.id]; });
      cand.sort(function (a, b) { return (b.overall - slotPenalty(b, slot)) - (a.overall - slotPenalty(a, slot)) || b.overall - a.overall; });
      var pk = cand[0]; if (pk) { used[pk.id] = true; starters.push(pk.id); }
    });
    // 2ª passada: trocas dentro do mesmo grupo que reduzem a penalidade total (ex.: LD e LE invertidos)
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < slots.length; i++) for (var j = i + 1; j < slots.length; j++) {
        if (slots[i][0] !== slots[j][0]) continue;
        var pi = playerObjs.filter(function (p) { return p.id === starters[i]; })[0], pj = playerObjs.filter(function (p) { return p.id === starters[j]; })[0];
        if (!pi || !pj) continue;
        var cur = slotPenalty(pi, slots[i]) + slotPenalty(pj, slots[j]), sw = slotPenalty(pi, slots[j]) + slotPenalty(pj, slots[i]);
        if (sw < cur) { var t = starters[i]; starters[i] = starters[j]; starters[j] = t; }
      }
    }
    var bench = playerObjs.filter(function (p) { return !used[p.id]; }).sort(function (a, b) { return b.overall - a.overall; }).map(function (p) { return p.id; });
    return { formation: formation, starters: starters, bench: bench };
  }

  // formação que MELHOR encaixa o elenco (maior soma de overall descontadas as penalidades de posição)
  var AUTO_FORMATIONS = ["4-4-2", "4-3-3", "4-2-3-1", "4-1-4-1", "4-5-1", "4-4-1-1", "4-1-2-1-2", "3-5-2", "3-4-3", "5-3-2", "5-4-1"];
  function buildBestLineup(playerObjs, prefer) {
    if (prefer && prefer !== "auto" && FORMATIONS[prefer]) return buildLineup(playerObjs, prefer);
    var best = null, bestScore = -1e9;
    AUTO_FORMATIONS.forEach(function (f) {
      if (!FORMATIONS[f]) return;
      var lu = buildLineup(playerObjs, f), slots = FORMATIONS[f], score = 0;
      lu.starters.forEach(function (id, i) { var p = playerObjs.filter(function (x) { return x.id === id; })[0]; if (p) score += (p.overall || 60) - slotPenalty(p, slots[i]); });
      if (score > bestScore) { bestScore = score; best = lu; }
    });
    return best || buildLineup(playerObjs, "4-4-2");
  }

  /* ---------- posições: variabilidade + penalidade por jogar fora de posição ---------- */
  var POS_ORDER = { GK: 0, DF: 1, MF: 2, FW: 3 };
  // posição secundária "confortável" sugerida pela posição específica (pos2)
  var VERSA_CAND = {
    ZAG: ["MF"], LD: ["MF"], LE: ["MF"],
    VOL: ["DF"], MC: ["DF", "FW"], MEI: ["FW"], MD: ["FW"], ME: ["FW"],
    PD: ["MF"], PE: ["MF"], SA: ["MF"], CA: ["MF"], GOL: []
  };
  function hashStr(s) { s = String(s || ""); var h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return Math.abs(h); }
  // grupos onde o jogador também atua sem perder overall — ~a maioria (mas nem todos; goleiros não)
  // posições declaradas (time especial: Viverde FC, js/viverde.js): `todas` = nenhuma penalidade; `posicoes` = funções
  // em que atua sem perder nota; `notaPos` = nota própria numa função (ex.: { ZAG: 84 })
  var GRUPO_DA_FUNCAO = { GOL: "GK", ZAG: "DF", LD: "DF", LE: "DF", VOL: "MF", MC: "MF", MEI: "MF", MD: "MF", ME: "MF", PD: "FW", PE: "FW", CA: "FW", SA: "FW" };
  function penalidadeDeclarada(p, slot) {
    if (!p || !(p.todas || p.posicoes)) return null;
    if (p.todas) return 0;
    var g = Array.isArray(slot) ? slot[0] : slot, sl = Array.isArray(slot) ? slotPos(slot) : null;
    var funcoes = p.posicoes.filter(function (f) { return sl ? f === sl : GRUPO_DA_FUNCAO[f] === g; });
    if (!funcoes.length) return null;
    var pen = 99;
    funcoes.forEach(function (f) { pen = Math.min(pen, p.notaPos && p.notaPos[f] != null ? Math.max(0, p.overall - p.notaPos[f]) : 0); });
    return pen;
  }
  function playerVersa(p) {
    if (!p) return [];
    if (p.todas) return ["GK", "DF", "MF", "FW"];
    if (p.posicoes) return p.posicoes.map(function (f) { return GRUPO_DA_FUNCAO[f]; }).filter(function (g, i, a) { return g && g !== p.pos && a.indexOf(g) === i; });
    if (p._versa) return p._versa;
    var cands = VERSA_CAND[p.pos2] || [], h = hashStr(p.id), out = [];
    if (cands.length && (h % 100) < 66) { out.push(cands[0]); if (cands.length > 1 && (h % 100) < 20) out.push(cands[1]); }
    try { p._versa = out; } catch (e) {}
    return out;
  }
  // quanto o jogador perde de overall ao atuar no grupo `slotGroup`
  function posPenalty(playerPos, slotGroup, p) {
    if (playerPos === slotGroup) return 0;
    var dec = penalidadeDeclarada(p, slotGroup); if (dec != null) return dec;
    if (playerVersa(p).indexOf(slotGroup) >= 0) return 0;         // posição secundária confortável
    if (playerPos === "GK" || slotGroup === "GK") return 16;      // goleiro é único
    var d = Math.abs((POS_ORDER[playerPos] == null ? 2 : POS_ORDER[playerPos]) - (POS_ORDER[slotGroup] == null ? 2 : POS_ORDER[slotGroup]));
    return d >= 2 ? 9 : 4;                                        // 2 grupos (DEF<->ATA): -9 ; adjacente: -4
  }
  // posição ESPECÍFICA: jogar fora da função de origem dentro do mesmo grupo também custa (leve)
  var SPEC_CLOSE = { "LD|LE": 1, "LE|LD": 1, "VOL|MC": 1, "MC|VOL": 1, "MC|MEI": 1, "MEI|MC": 1, "MD|ME": 1, "ME|MD": 1, "PD|PE": 1, "PE|PD": 1, "CA|SA": 1, "SA|CA": 1, "MEI|SA": 1, "SA|MEI": 1, "MD|PD": 1, "PD|MD": 1, "ME|PE": 1, "PE|ME": 1 };
  function specificPenalty(p, slot) {
    if (!p || !slot || !Array.isArray(slot)) return 0;
    if (posPenalty(p.pos, slot[0], p) > 0) return 0;                 // já é outro grupo: a penalidade de grupo cuida
    var nat = p.pos2 || TM.data.posLabel(p), sl = slotPos(slot);
    if (!nat || nat === sl || nat === "GOL" || sl === "GOL") return 0;
    var k = nat + "|" + sl; if (SPEC_CLOSE[k]) return SPEC_CLOSE[k];
    return 2;
  }
  function slotPenalty(p, slot) {
    if (!p || !slot) return 0;
    var dec = penalidadeDeclarada(p, slot); if (dec != null) return dec;
    var g = Array.isArray(slot) ? slot[0] : slot;
    var gp = posPenalty(p.pos, g, p);
    return gp > 0 ? gp : specificPenalty(p, slot);
  }
  // overall efetivo do jogador num slot: { ov, off (outro grupo), light (mesma linha, função diferente), drop, natural, slotLbl }
  function effOverall(p, slotOrGroup) {
    var slot = Array.isArray(slotOrGroup) ? slotOrGroup : null, g = slot ? slot[0] : slotOrGroup;
    var dec = p && slot ? penalidadeDeclarada(p, slot) : null;
    var gp = dec != null ? 0 : p ? posPenalty(p.pos, g, p) : 0, sp = dec != null ? dec : (p && slot && gp === 0) ? specificPenalty(p, slot) : 0, pen = gp + sp;
    return { ov: Math.max(40, (p ? p.overall : 60) - pen), off: gp > 0, light: sp > 0, drop: pen, natural: p ? (p.pos2 || TM.data.posLabel(p)) : "?", slotLbl: slot ? slotPos(slot) : g };
  }
  // converte a posição LIVRE (arrastada no campinho, em coords de tela) para um slot
  // [grupo, x, y] — identificando o GRUPO (GOL/ZAG/MEIO/ATA) pela altura no campo.
  // y de tela ~20 (ataque) a ~88 (gol); desfaz o fieldY p/ casar com slotPos.
  function fieldSlot(x, yDisplay) {
    var raw = 15 + (yDisplay - 20) * 73 / 68;
    raw = Math.max(10, Math.min(92, raw));
    // zonas: gol >= 82 · defesa >= 60 · meio-campo >= 26 (inclui o MEI, atrás dos atacantes) · ataque < 26
    var g = raw >= 82 ? "GK" : raw >= 60 ? "DF" : raw >= 26 ? "MF" : "FW";
    return [g, x, raw];
  }
  // slot efetivo do titular i de uma escalação qualquer (posição livre arrastada, senão a da formação)
  function slotForLineup(lineup, i) {
    var formation = (lineup && lineup.formation) || "4-4-2";
    var base = (FORMATIONS[formation] || FORMATIONS["4-4-2"])[i] || [null, 50, 50];
    var cp = lineup && lineup.pos && lineup.pos[i];
    return cp ? fieldSlot(cp[0], cp[1]) : base;
  }
  function lineupSlot(career, i) { return slotForLineup(career.lineup, i); }
  // rótulo específico da posição do slot (a partir das coordenadas da formação)
  function slotPos(slot) {
    if (!slot) return "?";
    var g = slot[0], x = slot[1], y = slot[2];
    if (g === "GK") return "GOL";
    if (g === "DF") { if (x <= 22) return "LE"; if (x >= 78) return "LD"; return "ZAG"; }
    if (g === "MF") { if (x <= 20) return "ME"; if (x >= 80) return "MD"; if (y >= 53) return "VOL"; if (y <= 40) return "MEI"; return "MC"; }
    if (x <= 30) return "PE"; if (x >= 70) return "PD"; return "CA";
  }
  // devolve o jogador ajustado ao slot: se estiver fora de posição, vira o grupo do slot com atributos reduzidos
  function adjustForSlot(p, slot) {
    if (!p || !slot) return p;
    var pen = slotPenalty(p, slot);
    if (pen <= 0) return p;
    var a = p.attrs || {}, na = {};
    Object.keys(a).forEach(function (k) { na[k] = Math.max(20, (a[k] || 50) - pen); });
    return Object.assign({}, p, { pos: slot[0], attrs: na, overall: Math.max(40, (p.overall || 60) - pen), _off: true });
  }

  // escalação efetiva: substitui lesionados/suspensos por reservas disponíveis
  function effectiveXI(career) {
    var lu = career.lineup;
    if (!lu) return userSquad(career).slice(0, 11).map(function (p) { return p.id; });
    var benchAvail = lu.bench.filter(function (id) { return available(career, id); });
    return lu.starters.map(function (id) {
      if (available(career, id)) return id;
      var out = resolvePlayer(career, id);
      var repl = null;
      for (var i = 0; i < benchAvail.length; i++) { if (resolvePlayer(career, benchAvail[i]).pos === (out && out.pos)) { repl = benchAvail[i]; break; } }
      if (!repl && benchAvail.length) repl = benchAvail[0];
      if (repl) { benchAvail = benchAvail.filter(function (x) { return x !== repl; }); return repl; }
      return id;
    });
  }

  function userTeam(career) {
    var club = TM.data.club(career.teamId);
    var xiIds = effectiveXI(career);
    var formation = (career.lineup && career.lineup.formation) || "4-4-2";
    var slots = FORMATIONS[formation] || FORMATIONS["4-4-2"];
    var xi = xiIds.map(function (id, i) { var p = resolvePlayer(career, id); return p ? adjustForSlot(p, lineupSlot(career, i)) : null; }).filter(Boolean);
    var inXi = {}; xi.forEach(function (p) { inXi[p.id] = 1; });
    var rest = rosterPlayers(career).filter(function (p) { return !inXi[p.id]; }).sort(function (a, b) { return b.overall - a.overall; });
    return { id: club.id, name: club.name, players: xi.concat(rest), club: club, formation: formation,
             posicoes: career.lineup && career.lineup.pos ? JSON.parse(JSON.stringify(career.lineup.pos)) : null };
  }
  function oppTeam(career, clubId) { var c = TM.data.club(clubId); return { id: c.id, name: c.name, players: oppPlayers(career, clubId), club: c }; }
  function anyTeam(career, clubId) { return clubId === career.teamId ? userTeam(career) : oppTeam(career, clubId); }

  /* ---------- contexto de futebol (fase, clássico, torcida, o que está em jogo) ---------- */
  function recordForm(career, homeId, awayId, score) {
    career.form = career.form || {};
    function push(id, v) { var a = career.form[id] || []; a.push(v); if (a.length > 5) a.shift(); career.form[id] = a; }
    var hs = score[0], as = score[1];
    push(homeId, hs > as ? 1 : hs < as ? -1 : 0); push(awayId, as > hs ? 1 : as < hs ? -1 : 0);
  }
  function formOf(career, id) { var a = (career.form || {})[id] || []; if (!a.length) return 0; return a.reduce(function (s, v) { return s + v; }, 0) / Math.max(3, a.length); }
  function crowdOf(career, clubId) {
    var cl = TM.data.club(clubId); if (!cl) return 0.5;
    var cap = 20000; try { cap = (TM.data.stadium(cl) || {}).capacity || 20000; } catch (e) {}
    var pop = clubId === career.teamId ? (career.popularity || 40) : Math.max(20, TM.data.clubRating(clubId) - 40);
    return Math.max(0.1, Math.min(1, cap / 70000 * 0.7 + pop / 100 * 0.3));
  }
  function stakesOf(career, clubId) {
    try {
      var lg = career.comps && career.comps.league; if (!lg || !lg.table || !lg.fixtures) return 0;
      var prog = lg.round / Math.max(1, lg.fixtures.length); if (prog < 0.55) return 0;
      var st = standings(lg.table), n = st.length, i = st.findIndex(function (r) { return r.id === clubId; }); if (i < 0) return 0;
      var me = st[i], lead = st[0];
      if (i < 4 && lead.pts - me.pts <= 6) return 0.6 + prog * 0.4;        // briga pelo título
      if (i >= n - 5 && Math.abs(me.pts - st[n - 4].pts) <= 5) return 0.5 + prog * 0.5; // briga contra o rebaixamento
      return 0;
    } catch (e) { return 0; }
  }
  function matchContext(career, homeId, awayId, neutral) {
    var ctx = { form: [formOf(career, homeId), formOf(career, awayId)], stakes: [stakesOf(career, homeId), stakesOf(career, awayId)] };
    try { ctx.derby = !!(TM.data.areRivals && TM.data.areRivals(homeId, awayId)); } catch (e) { ctx.derby = false; }
    ctx.crowd = neutral ? 0.5 : crowdOf(career, homeId);
    return ctx;
  }
  function contextLabels(career, homeId, awayId, neutral) {
    var ctx = matchContext(career, homeId, awayId, neutral), out = [];
    if (ctx.derby) out.push("🔥 Clássico: a diferença técnica pesa menos, jogo quente");
    var mine = homeId === career.teamId ? 0 : awayId === career.teamId ? 1 : -1;
    if (mine >= 0) {
      var f = ctx.form[mine], fo = ctx.form[1 - mine];
      if (f >= 0.5) out.push("📈 Seu time vive boa fase"); else if (f <= -0.5) out.push("📉 Seu time vem de má fase");
      if (fo >= 0.5) out.push("⚠️ Adversário embalado"); else if (fo <= -0.5) out.push("🎯 Adversário em crise");
      if (ctx.stakes[mine] >= 0.6) out.push("🏆 Jogo decisivo na tabela");
      if (!neutral) out.push(mine === 0 ? (ctx.crowd >= 0.7 ? "🏟️ Casa lotada a favor" : "🏟️ Jogo em casa") : (ctx.crowd >= 0.7 ? "🏟️ Caldeirão adversário" : "✈️ Jogo fora"));
    }
    return out;
  }
  function simMatch(career, homeId, awayId, neutral) {
    var opts = { realism: realism(), neutral: neutral };
    if (homeId === career.teamId) { opts.tacticSide = 0; opts.tactic = career.tactic; }
    else if (awayId === career.teamId) { opts.tacticSide = 1; opts.tactic = career.tactic; }
    try { Object.assign(opts, matchContext(career, homeId, awayId, neutral)); } catch (e) {}
    var res = TM.engine.simulate(anyTeam(career, homeId), anyTeam(career, awayId), opts);
    try { recordForm(career, homeId, awayId, res.score); } catch (e) {}
    return res;
  }
  // contexto para o motor de torneio (continental)
  function contCtx(career) {
    return { sim: function (a, b) { return simMatch(career, a, b, true); }, rating: function (id) { return TM.data.clubRating(id); } };
  }

  /* ---------- mata-mata ---------- */
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function buildKO(teamIds, name, key, twoLeg) {
    return { type: "ko", key: key, name: name, teamIds: shuffle(teamIds), rounds: [], roundIndex: 0, aliveUser: true, championId: null, twoLeg: !!twoLeg };
  }
  function ensureKORound(ko) {
    if (ko.rounds[ko.roundIndex]) return;
    var teams;
    if (ko.roundIndex === 0) teams = ko.teamIds;
    else teams = ko.rounds[ko.roundIndex - 1].map(function (t) { return t[4]; }); // vencedores
    var ties = [];
    for (var i = 0; i < teams.length; i += 2) {
      ties.push(ko.twoLeg ? [teams[i], teams[i + 1], null, null, null, null, null, null, null, 0]
                          : [teams[i], teams[i + 1], null, null, null]);
    }
    ko.rounds[ko.roundIndex] = ties;
  }
  function penaltyWinner(a, b) {
    var ra = TM.data.clubRating(a), rb = TM.data.clubRating(b);
    return Math.random() < ra / (ra + rb) ? a : b;
  }
  function resolveTie(career, tie, neutral) {
    var res = simMatch(career, tie[0], tie[1], neutral);
    var hs = res.score[0], as = res.score[1];
    var winner = hs > as ? tie[0] : as > hs ? tie[1] : penaltyWinner(tie[0], tie[1]);
    tie[2] = hs; tie[3] = as; tie[4] = winner;
    return res;
  }
  function decideTwoLeg(tie, forcedPenWinner) {
    var aggA = tie[5] + tie[8], aggB = tie[6] + tie[7]; tie[2] = aggA; tie[3] = aggB;
    if (aggA !== aggB) { tie[4] = aggA > aggB ? tie[0] : tie[1]; return; }
    var awayA = tie[8], awayB = tie[6];
    tie[4] = awayA > awayB ? tie[0] : awayB > awayA ? tie[1] : (forcedPenWinner || penaltyWinner(tie[0], tie[1]));
  }
  function resolveTieTwoLeg(career, tie) {
    var l1 = simMatch(career, tie[0], tie[1], true); tie[5] = l1.score[0]; tie[6] = l1.score[1];
    var l2 = simMatch(career, tie[1], tie[0], true); tie[7] = l2.score[0]; tie[8] = l2.score[1];
    tie[9] = 2; decideTwoLeg(tie);
  }
  function userTieIn(ko, teamId) {
    var round = ko.rounds[ko.roundIndex];
    if (!round) return null;
    for (var i = 0; i < round.length; i++) if (round[i][0] === teamId || round[i][1] === teamId) return round[i];
    return null;
  }
  // INFO DO CONFRONTO de ida e volta: resultado do jogo de ida e placar agregado até agora.
  // tie = [a, b, dispA, dispB, winner, ga1, gb1, ga2, gb2, legs]
  function tieOf(career, key) {
    var comp = career.comps && career.comps[key]; if (!comp) return null;
    if (comp.type === "tournament") {
      var t = comp.tour; if (!t || !t.twoLeg || !t.ko || !Array.isArray(t.ko.rounds)) return null;
      var rd = t.ko.rounds[t.ko.roundIndex]; if (!rd) return null;
      for (var i = 0; i < rd.length; i++) if (rd[i] && (rd[i][0] === career.teamId || rd[i][1] === career.teamId)) return rd[i];
      return null;
    }
    if (!comp.twoLeg || !Array.isArray(comp.rounds)) return null;
    return userTieIn(comp, career.teamId);
  }
  // -> { hasFirst, firstHomeId, firstAwayId, firstHs, firstAs, aggA, aggB, aId, bId, line }
  function legInfo(career, pending) {
    try {
      if (!pending || pending.leg !== 2) return null;
      var tie = tieOf(career, pending.key); if (!tie) return null;
      if (tie[9] < 1 || tie[5] == null || tie[6] == null) return null;
      var aId = tie[0], bId = tie[1], hs = tie[5], as = tie[6];
      var meA = aId === career.teamId;
      var meuGol = meA ? hs : as, delesGol = meA ? as : hs;
      var nomeA = (TM.data.club(aId) || {}).name || "", nomeB = (TM.data.club(bId) || {}).name || "";
      var res = meuGol > delesGol ? "vitória" : meuGol < delesGol ? "derrota" : "empate";
      return { aId: aId, bId: bId, firstHs: hs, firstAs: as, aggA: hs, aggB: as, meA: meA,
        meuGol: meuGol, delesGol: delesGol, res: res,
        line: "Ida: " + nomeA + " " + hs + " x " + as + " " + nomeB,
        aggLine: "Agregado: " + meuGol + " x " + delesGol + " para " + (meuGol > delesGol ? "você" : meuGol < delesGol ? "eles" : "ninguém (empate)") };
    } catch (e) { return null; }
  }
  function resolveKORoundAuto(career, ko) {
    ensureKORound(ko);
    var round = ko.rounds[ko.roundIndex];
    round.forEach(function (tie) { if (tie[4] == null) (ko.twoLeg ? resolveTieTwoLeg : resolveTie)(career, tie, true); });
    if (round.length === 1) ko.championId = round[0][4];
    ko.roundIndex++;
  }

  /* ---------- criação de carreira ---------- */
  function topClubs(leagueId, n) {
    return TM.data.league(leagueId).clubIds.slice()
      .sort(function (a, b) { return TM.data.clubRating(b) - TM.data.clubRating(a); }).slice(0, n);
  }
  function pow2Floor(n) { var p = 1; while (p * 2 <= n) p *= 2; return p; }

  // a copa nacional reúne TODAS as divisões do país, de cima para baixo (br + br2 + br3, en + en2, fr + fr2…). Sai do DIV_DOWN:
  // a lista escrita à mão tinha esquecido a França e a Alemanha, e a copa de quem estava na França B ou na Alemanha B juntava só
  // os clubes da própria divisão
  function cupDivs(leagueId) {
    var divs = [topDivOf(leagueId)];
    while (DIV_DOWN[divs[divs.length - 1]] && divs.length < 5) divs.push(DIV_DOWN[divs[divs.length - 1]]);
    return divs;
  }
  function buildDomesticCup(teamId, leagueId) {
    var divs = cupDivs(leagueId);
    var pool = [];
    // mantém o chaveamento em potência de 2 (32) incluindo todas as divisões
    if (divs.length >= 3) { pool = topClubs(divs[0], 16).concat(topClubs(divs[1], 8)).concat(topClubs(divs[2], 8)); } // 16+8+8 = 32
    else if (divs.length === 2) { pool = topClubs(divs[0], 16).concat(topClubs(divs[1], 16)); } // 32
    else { pool = topClubs(divs[0], 16); }
    // a chave é sempre uma potência de 2: a Suíça e o Paraguai têm 12 clubes, e a chave de 12 (6 jogos, depois 3) parava a
    // temporada na 3ª fase com um clube sem adversário
    pool = pool.slice(0, pow2Floor(pool.length));
    if (pool.indexOf(teamId) < 0) { pool[pool.length - 1] = teamId; } // garante o usuário
    // nome da copa: o da competição registrada do país (real na edição Atualizado), pela 1ª divisão
    return buildKO(pool, cupName(divs[0]), "cup", true); // ida e volta
  }
  // quantas datas a copa ainda pede do calendário: cada fase que falta tem ida e volta com o usuário vivo (menos a ida já
  // jogada) e uma data só, simulada, sem ele. A chave de 32 (5 fases) pede 10; a de 16, 8
  function cupSlots(ko, teamId) {
    if (!ko || ko.championId) return 0;
    var falta = Math.round(Math.log(ko.teamIds.length) / Math.LN2) - (ko.roundIndex || 0);
    if (falta <= 0) return 0;
    if (!ko.aliveUser || !ko.twoLeg) return falta;
    var tie = userTieIn(ko, teamId);
    return falta * 2 - (tie && tie[9] === 1 ? 1 : 0);
  }
  // CONSERTO da temporada em andamento de um jogo salvo: com 8 datas para a chave de 32 clubes, quem passava da semifinal nunca
  // jogava a final (a copa acabava sem campeão). As datas que faltam entram depois da última da copa e antes do fim da
  // temporada; a chave de 12 clubes da Suíça e do Paraguai, que não anda, é sorteada de novo com 8
  function completaCopa(career) {
    var cup = career.comps && career.comps.cup, order = career.order, oi = career.orderIndex;
    if (!cup || cup.type !== "ko" || cup.championId || !Array.isArray(cup.teamIds) || !Array.isArray(order) || oi == null || oi >= order.length) return false;
    var mudou = false;
    if (cup.teamIds.length !== pow2Floor(cup.teamIds.length)) {
      cup = career.comps.cup = buildDomesticCup(career.teamId, career.leagueId);
      if (career.pending && career.pending.key === "cup") career.pending = null;
      TM.notify.push(career, { icon: "\ud83c\udfc6", title: "Copa sorteada de novo", text: "A chave da " + cup.name + " estava com um número de clubes que não fechava. O sorteio foi refeito com " + cup.teamIds.length + " clubes." });
      mudou = true;
    }
    var tem = order.slice(oi).filter(function (k) { return k === "cup"; }).length, falta = cupSlots(cup, career.teamId) - tem;
    if (falta <= 0) return mudou;
    // o trecho livre: depois da última data da copa (e da partida que já está marcada) e antes do Intercontinental
    var ini = Math.max(oi, order.lastIndexOf("cup")) + 1, fim = order.lastIndexOf("inter");
    if (fim < ini) fim = Math.max(ini, order.length);
    var em = spread(falta, fim - ini);
    for (var i = falta - 1; i >= 0; i--) order.splice(ini + em[i], 0, "cup");
    return true;
  }
  // ranking de uma liga: pela posição final da temporada passada (só a liga do
  // usuário é simulada); as demais ligas usam o overall como critério
  // classificação FINAL da temporada passada de uma liga: a do usuário (guardada em checkHonours), a de uma liga
  // observada em 🌍 Ligas (tabela simulada completa) ou, sem dados, a força dos elencos
  function rankLeague(career, lg) {
    var stLg = career.lastStandingLg || career.leagueId;
    if (lg === stLg && career.lastStanding && career.lastStanding.length) return career.lastStanding.slice();
    try {
      var L = career.wl && career.wl.leagues && career.wl.leagues[lg];
      if (L && L.season === (career.season || 1) - 1 && L.fixtures && L.round >= L.fixtures.length) return standings(L.table).map(function (r) { return r.id; });
    } catch (e) {}
    return TM.data.league(lg).clubIds.slice().sort(function (a, b) { return TM.data.clubRating(b) - TM.data.clubRating(a); });
  }

  // Continental (Libertadores / Champions / etc.): vagas por LIGA pela tabela da temporada passada
  // [top-N, +1 campeão da copa nacional]. Se o campeão da copa (ou o campeão continental) já está no top-N,
  // a vaga passa ao próximo colocado. Clube recém-promovido só entra se for campeão da copa.
  var CONT_SIZE = { sa: 32, eu: 32, na: 16, as: 16 };
  var CONT_SLOTS = {
    sa: { br: [4, 1], ar: [4, 1], co: [3, 1], ec: [3, 1], uy: [3, 1], py: [3, 1] },
    eu: { en: [4, 1], es: [4, 1], it: [4, 1], de: [4, 1], fr: [3, 0], pt: [2, 0], nl: [2, 0], tr: [1, 0], ru: [1, 0], rus: [1, 0], ch: [1, 0], be: [1, 0] },
    na: { us: [4, 1], mx: [4, 1] },
    as: { sa: [4, 1], jp: [4, 1], ma: [4, 1] }
  };
  var CONT_PRE_N = 2;   // logo abaixo das vagas diretas: 2 clubes vão para a fase PRÉ (ex.: 5º e 6º no Brasil)
  function topDivOf(lg) { var g = 0; while (DIV_UP[lg] && g++ < 4) lg = DIV_UP[lg]; return lg; }
  // a copa nacional de uma liga é a do PAÍS, registrada pela 1ª divisão (as divisões de baixo não têm copa própria): o id do
  // logo (assets/competicoes/cup-<1ª divisão>.png) e o nome (o real na edição pro, o genérico na pública) — os mesmos na lista do
  // Modo Competição, dentro dele e na carreira
  function cupOf(lg) { return "cup-" + topDivOf(lg); }
  function cupName(lg) {
    var top = topDivOf(lg), comp = TM.data.competition("cup-" + top);
    return (comp && comp.name) || CUP_NAME[top] || "Copa Nacional";
  }
  function contQualifiers(career) {
    var region = REGION[career.leagueId] || REGION[DIV_UP[career.leagueId]] || REGION[DIV_UP[DIV_UP[career.leagueId] || ""]] || "eu";
    var leagues = REGION_LEAGUES[region] || [career.leagueId];
    var size = CONT_SIZE[region] || 16, slots = CONT_SLOTS[region] || {};
    var initial = [], via = {}, stLg = career.lastStandingLg || career.leagueId;
    function add(id, how) { if (id && initial.indexOf(id) < 0) { initial.push(id); via[id] = how; return true; } return false; }
    leagues.forEach(function (lg) {
      var q = slots[lg] || [Math.max(1, Math.floor(size / leagues.length)), 0], rank = rankLeague(career, lg), n = q[0];
      rank.slice(0, n).forEach(function (id, k) { add(id, "liga (" + (k + 1) + "º)"); });
      // vaga do campeão da copa nacional: é EXTRA. Se ele já está no top-N, ninguém herda a vaga
      // (assim o 5º e o 6º ficam sempre com a fase PRÉ, como manda a regra).
      if (q[1]) {
        var cupCh = lg === topDivOf(stLg) ? career.lastCupChampion : null;
        if (cupCh) add(cupCh, "campeão da copa");
      }
    });
    // campeão continental da temporada passada mantém a vaga (se já classificado, nada muda)
    // (só na região dele: quem ganhou a Champions e trocou a Europa pelo Brasil levava o clube antigo para a Libertadores)
    var campCl = career.lastContChampion ? TM.data.club(career.lastContChampion) : null;
    if (campCl && REGION[topDivOf(campCl.leagueId)] === region) add(career.lastContChampion, "campeão continental");
    // fase PRÉ: os CONT_PRE_N logo abaixo das vagas diretas de cada liga
    var pre = [], preFrom = {};
    leagues.forEach(function (lg) {
      var q = slots[lg] || [Math.max(1, Math.floor(size / leagues.length)), 0], rank = rankLeague(career, lg), n = q[0];
      var k = 0;
      for (var i = n; i < rank.length && k < CONT_PRE_N; i++) {
        var id = rank[i];
        if (!id || initial.indexOf(id) >= 0 || pre.indexOf(id) >= 0) continue;
        pre.push(id); preFrom[id] = i + 1; k++;
      }
    });
    return { region: region, leagues: leagues, size: size, initial: initial, via: via, pre: pre, preFrom: preFrom };
  }
  function buildContinental(career, opts) {
    // tamanho do torneio: a Champions tem 36 na fase de liga
    opts = opts || {};
    var Q = contQualifiers(career), region = Q.region, leagues = Q.leagues, initial = Q.initial.slice();
    // a Champions tem 36 clubes na fase de liga; as outras continentais, 32
    var size = Q.region === "eu" ? 36 : Q.size;
    if (initial.indexOf(career.teamId) < 0) {
      if (!opts.force) { career.contVia = null; return null; }      // usuário não se classificou
      initial.push(career.teamId); Q.via[career.teamId] = opts.via || "fase pré";
    }
    career.contVia = Q.via[career.teamId] || null;
    var field = initial.slice();
    if (field.length > size) {
      field.sort(function (a, b) { return TM.data.clubRating(b) - TM.data.clubRating(a); });
      field = field.slice(0, size);
      if (field.indexOf(career.teamId) < 0) field[field.length - 1] = career.teamId; // garante o usuário
    }
    while (field.length < size) { // completa com próximos melhores da região
      var pad = null, best = -1;
      leagues.forEach(function (lg) {
        TM.data.league(lg).clubIds.forEach(function (id) { if (field.indexOf(id) < 0 && TM.data.clubRating(id) > best) { best = TM.data.clubRating(id); pad = id; } });
      });
      if (!pad) break; field.push(pad);
    }
    var contComp = TM.data.competition("cont-" + region);
    var contName = (contComp && contComp.name) || CONT_NAME[region] || "Continental";
    // Champions: formato novo (fase de liga de 36 numa tabela só). As outras
    // continentais seguem no formato de grupos.
    if (region === "eu") {
      return { type: "tournament", key: "cont", name: contName,
        tour: TM.tournament.createLiga(field, {
          userId: career.teamId,
          ratingOf: function (id) { return TM.data.clubRating(id); },
          countryOf: function (id) { var cl = TM.data.club(id); return cl ? (cl.homeLeagueId || cl.leagueId) : null; }
        }) };
    }
    var groups = size === 32 ? 8 : 4;
    return { type: "tournament", key: "cont", name: contName,
      tour: TM.tournament.create(field, { groups: groups, perGroup: 4, advance: 2, doubleGroups: true, twoLeg: true, userId: career.teamId }) };
  }

  // Continental SECUNDÁRIA (Sul-Americana / Europa League): 7º ao 12º de cada liga da região.
  // Quem se classificou para a principal NÃO entra aqui.
  function buildContinental2(career, opts) {
    opts = opts || {};
    var Q = contQualifiers(career), region = Q.region, leagues = Q.leagues, principal = Q.initial;
    var size = cont2Size(leagues, principal), field = [], mine = false;
    if (!size) { career.cont2Via = null; return null; }
    leagues.forEach(function (lg) {
      var rank = rankLeague(career, lg);
      for (var i = CONT2_FROM - 1; i < Math.min(CONT2_TO, rank.length); i++) {
        var id = rank[i];
        if (!id || principal.indexOf(id) >= 0 || field.indexOf(id) >= 0) continue;
        field.push(id); if (id === career.teamId) mine = true;
      }
    });
    if (!mine) {
      if (!opts.force) { career.cont2Via = null; return null; }   // o usuário não se classificou
      field.push(career.teamId); mine = true; career.cont2Via = opts.via || "eliminado na fase pré";
    }
    if (!opts.force) {
      var myPos = 0; (function () { var rk = rankLeague(career, career.lastStandingLg || career.leagueId); myPos = rk.indexOf(career.teamId) + 1; })();
      career.cont2Via = myPos ? "liga (" + myPos + "º)" : "liga";
    }
    if (field.length > size) {
      var me = career.teamId;
      field.sort(function (a, b) { return TM.data.clubRating(b) - TM.data.clubRating(a); });
      field = field.slice(0, size);
      if (field.indexOf(me) < 0) field[field.length - 1] = me;
    }
    while (field.length < size) {                                 // completa com os melhores ainda de fora
      var pad = null, best = -1;
      leagues.forEach(function (lg) {
        TM.data.league(lg).clubIds.forEach(function (id) {
          if (field.indexOf(id) >= 0 || principal.indexOf(id) >= 0) return;
          var r = TM.data.clubRating(id); if (r > best) { best = r; pad = id; }
        });
      });
      if (!pad) break; field.push(pad);
    }
    var comp2 = TM.data.competition("cont2-" + region);
    var name2 = (comp2 && comp2.name) || CONT2_NAME[region] || "Continental II";
    return { type: "tournament", key: "cont2", name: name2,
      tour: TM.tournament.create(field, { groups: size / 4, perGroup: 4, advance: 2, doubleGroups: true, twoLeg: true, userId: career.teamId }) };
  }
  // quantos clubes a continental II comporta: grupos cheios de 4, em potência de 2 (até 8 grupos), com os clubes da região que não
  // estão na principal. A América do Norte só tem duas ligas (38 clubes): com 8 grupos sempre, o último ficava com 2 clubes ou
  // menos, e o 3º jogo dela (ou o 1º) não terminava — a carreira nos EUA e no México parava ali
  function cont2Size(leagues, principal) {
    var n = 0;
    leagues.forEach(function (lg) { TM.data.league(lg).clubIds.forEach(function (id) { if (principal.indexOf(id) < 0) n++; }); });
    return n < 8 ? 0 : 4 * Math.min(8, pow2Floor(Math.floor(n / 4)));
  }
  // CONSERTO da temporada em andamento de um jogo salvo: a continental II com grupo vazio ou incompleto é sorteada de novo
  function completaCont2(career) {
    var k = career.comps && career.comps.cont2, t = k && k.tour;
    if (!t || t.phase !== "group" || !Array.isArray(t.groups) || !t.groups.some(function (g) { return g.teamIds.length !== 4; })) return false;
    var nova = buildContinental2(career, { force: true, via: career.cont2Via || "liga" });
    career.comps.cont2 = nova;
    if (career.pending && career.pending.key === "cont2") career.pending = null;
    TM.notify.push(career, { icon: "\ud83c\udfc6", title: "Sorteio refeito", text: "Os grupos da " + k.name + " estavam incompletos. O sorteio foi refeito" + (nova ? " com " + nova.tour.groups.length * 4 + " clubes." : ".") });
    return true;
  }

  // FASE PRÉ da continental principal (Pré-Libertadores / Pré-Champions): quem fica logo abaixo das vagas
  // diretas disputa um mata-mata de ida e volta. Quem passa entra na principal; quem cai vai para a secundária.
  function buildContPre(career) {
    var Q = contQualifiers(career);
    if ((Q.pre || []).indexOf(career.teamId) < 0) { career.contPreVia = null; return null; }
    var pos = Q.preFrom[career.teamId] || 0;
    career.contPreVia = pos ? "liga (" + pos + "º)" : "liga";
    var field = (Q.pre || []).slice();
    // completa para uma potência de 2 (mínimo 4, máximo 8)
    var alvo = 4;                       // 4 clubes, 2 confrontos de ida e volta: quem vence entra na principal
    if (field.length > alvo) {
      field.sort(function (a, b) { return TM.data.clubRating(b) - TM.data.clubRating(a); });
      field = field.slice(0, alvo);
      if (field.indexOf(career.teamId) < 0) field[field.length - 1] = career.teamId;
    }
    while (field.length < alvo) {
      var pad = null, best = -1;
      (Q.leagues || []).forEach(function (lg) {
        TM.data.league(lg).clubIds.forEach(function (id) {
          if (field.indexOf(id) >= 0 || (Q.initial || []).indexOf(id) >= 0) return;
          var r = TM.data.clubRating(id); if (r > best) { best = r; pad = id; }
        });
      });
      if (!pad) break; field.push(pad);
    }
    if (field.length < 2) return null;
    var comp = TM.data.competition("cont-" + Q.region);
    var nome = "Pré-" + ((comp && comp.name) || CONT_NAME[Q.region] || "Continental");
    var ko = buildKO(field, nome, "contPre", true);
    ko.preOf = Q.region;
    return ko;
  }
  // depois da fase PRÉ: quem passou entra na principal, quem caiu vai para a secundária
  /* ---------- PREMIAÇÕES: por fase nos mata-matas e por posição na liga ---------- */
  function payPrize(career, eur, title, text, icon) {
    var v = Math.round(eur * (career.money ? career.money.mult : 1) * 100) / 100;
    if (v <= 0) return 0;
    career.budget = (career.budget || 0) + v;
    career.finc = career.finc || { prizeM: 0, spentM: 0, soldM: 0 };
    career.finc.prizeM = (career.finc.prizeM || 0) + v;
    TM.notify.push(career, { icon: icon || "\ud83d\udcb0", title: title, news: true, text: text + " Pr\u00eamio de " + fmtMoney(career, v) + " creditado no caixa." });
    return v;
  }
  // for\u00e7a da liga: pr\u00eamios maiores nas ligas ricas
  function leagueMoneyFactor(career) {
    try {
      var ids = TM.data.league(career.leagueId).clubIds, soma = 0;
      ids.forEach(function (id) { soma += TM.data.clubRating(id); });
      var med = soma / Math.max(1, ids.length);
      return Math.max(0.35, Math.min(2.2, (med - 58) / 14));
    } catch (e) { return 1; }
  }
  var ROUND_PRIZE = { cup: 2.2, contPre: 3, cont: 5.5, cont2: 2.6 };
  // paga por cada fase nova que o usu\u00e1rio passou nos mata-matas
  function payRoundPrizes(career) {
    if (!career.comps || career.unemployed) return;
    career.koPaid = career.koPaid || {};
    var f = leagueMoneyFactor(career);
    ["cup", "contPre", "cont", "cont2"].forEach(function (key) {
      var comp = career.comps[key]; if (!comp) return;
      var idx = 0, alive = true, nome = comp.name || key, grupos = false;
      if (comp.type === "tournament") {
        var t = comp.tour; if (!t) return;
        alive = t.aliveUser !== false;
        if (t.phase === "ko" && t.userQualified) { idx = 1 + ((t.ko && t.ko.roundIndex) || 0); grupos = true; }
        else if (t.phase === "done") { idx = 1 + ((t.ko && t.ko.roundIndex) || 0); }
        else idx = 0;
      } else {
        alive = comp.aliveUser !== false;
        idx = comp.roundIndex || 0;
        if (comp.championId === career.teamId) idx = (comp.rounds || []).length;
      }
      var pago = career.koPaid[key] || 0;
      if (!alive || idx <= pago) { if (!alive) career.koPaid[key] = Math.max(pago, idx); return; }
      var fases = idx - pago;
      career.koPaid[key] = idx;
      var base = (ROUND_PRIZE[key] || 2) * f, total = 0;
      for (var i = 0; i < fases; i++) total += base * (1 + (pago + i) * 0.45);   // cada fase vale mais que a anterior
      payPrize(career, total, "Premia\u00e7\u00e3o por fase",
        (grupos && pago === 0 ? "Classifica\u00e7\u00e3o na fase de grupos da " + nome + "." : "Classifica\u00e7\u00e3o para a pr\u00f3xima fase da " + nome + "."), "\ud83c\udfc5");
    });
  }
  // pr\u00eamio por posi\u00e7\u00e3o final na liga (pago na virada de temporada)
  var POS_PRIZE = [26, 21, 17, 14, 12, 10, 8.5, 7.5, 7, 6.5, 6, 5.5, 5, 4.5, 4, 3.5, 3, 2.5, 2, 2];
  function payLeaguePosPrize(career) {
    try {
      var st = standings(career.comps.league.table), n = st.length;
      var pos = st.findIndex(function (r) { return r.id === career.teamId; }) + 1;
      if (pos <= 0) return 0;
      var base = POS_PRIZE[Math.min(POS_PRIZE.length - 1, pos - 1)] * leagueMoneyFactor(career);
      return payPrize(career, base, "Premia\u00e7\u00e3o do campeonato",
        career.teamName + " terminou a " + career.comps.league.name + " em " + pos + "\u00ba lugar entre " + n + " clubes.", "\ud83c\udfc6");
    } catch (e) { return 0; }
  }
  function resolveContPre(career) {
    var pre = career.comps && career.comps.contPre;
    if (!pre || career.comps.cont || career.comps.cont2 || career.contPreDone) return;
    var rd = (pre.rounds || [])[0];
    if (!rd || !rd.length) return;
    var minha = null;
    rd.forEach(function (t) { if (t && (t[0] === career.teamId || t[1] === career.teamId)) minha = t; });
    if (!minha || minha[4] == null) return;                 // confronto ainda em andamento
    var passou = minha[4] === career.teamId;
    pre.championId = minha[4];                              // encerra a fase pré (só uma rodada)
    pre.aliveUser = passou;
    career.contPreDone = true;
    if (passou) {
      career.comps.cont = buildContinental(career, { force: true, via: "vindo da fase pré" });
      if (career.comps.cont) TM.notify.push(career, { icon: "🎉", title: "Classificado!", news: true, text: career.teamName + " passou pela " + pre.name + " e está na " + career.comps.cont.name + "!" });
    } else {
      career.comps.cont2 = buildContinental2(career, { force: true, via: "eliminado na " + pre.name });
      if (career.comps.cont2) {
        career.order = (career.order || []).map(function (k) { return k === "cont" ? "cont2" : k; });
        TM.notify.push(career, { icon: "🥈", title: "Rumo à segunda competição", news: true, text: career.teamName + " caiu na " + pre.name + " e vai disputar a " + career.comps.cont2.name + "." });
      }
    }
  }

  // Mundial de Clubes (carreira): 32 melhores clubes de todas as ligas, formato Copa
  // do Mundo (grupos + mata-mata em jogo único). Acontece 1 ano antes da Copa (season % 4 === 0).
  function buildMundial(career) {
    // representa TODAS as 1ª divisões (inclui as ligas novas); exclui as 2ª divisões
    var firstDivs = TM.data.world().leagues.map(function (L) { return L.id; }).filter(function (id) { return !DIV_UP[id]; });
    var field = [];
    firstDivs.forEach(function (lg) { field = field.concat(topClubs(lg, 2)); }); // top 2 de cada liga
    field = field.filter(function (id, i) { return field.indexOf(id) === i; });
    if (field.length > 32) {
      // mantém pelo menos o melhor de cada liga; corta os excedentes mais fracos
      field.sort(function (a, b) { return TM.data.clubRating(b) - TM.data.clubRating(a); });
      field = field.slice(0, 32);
    } else if (field.length < 32) {
      var extra = [];
      firstDivs.forEach(function (lg) { extra = extra.concat(topClubs(lg, 6)); });
      extra.sort(function (a, b) { return TM.data.clubRating(b) - TM.data.clubRating(a); });
      for (var i = 0; i < extra.length && field.length < 32; i++) { if (field.indexOf(extra[i]) < 0) field.push(extra[i]); }
    }
    if (field.indexOf(career.teamId) < 0) field[field.length - 1] = career.teamId; // garante o clube do usuário
    return { type: "tournament", key: "mundial", name: ((TM.data.competition && TM.data.competition("cwc-world")) || {}).name || "Mundial de Clubes",
      tour: TM.tournament.create(field, { groups: 8, perGroup: 4, advance: 2, doubleGroups: false, twoLeg: false, userId: career.teamId }) };
  }

  function buildOrder(leagueRounds, cupN, contSlots, mundialSlots, contKey) {
    contKey = contKey || "cont";
    // liga em turno e returno; copa nacional (ida e volta), continental
    // (grupos de ida/volta + mata-mata) e Mundial de Clubes intercalados na temporada
    var cupAt = spread(cupN, leagueRounds), contAt = spread(contSlots, leagueRounds), mundAt = spread(mundialSlots || 0, leagueRounds);
    var order = [], cupI = 0, contI = 0, mundI = 0;
    for (var lr = 1; lr <= leagueRounds; lr++) {
      order.push("league");
      while (cupI < cupAt.length && cupAt[cupI] === lr) { order.push("cup"); cupI++; }
      while (contI < contAt.length && contAt[contI] === lr) { order.push(contKey); contI++; }
      while (mundI < mundAt.length && mundAt[mundI] === lr) { order.push("mundial"); mundI++; }
    }
    while (cupI < cupAt.length) { order.push("cup"); cupI++; }
    while (contI < contAt.length) { order.push(contKey); contI++; }
    while (mundI < mundAt.length) { order.push("mundial"); mundI++; }
    return order;
  }

  // o que conta por número do jogo ou por dia da temporada (os dois voltam a 0): sem isto, o último convite e a última chamada da
  // diretoria ficavam "no jogo 54" e a conta (jogo de agora - 54) segurava convites, boatos, cobranças e a meta nova da 2ª
  // temporada em diante
  function zeraRelogios(career) {
    var dia = career.currentDay || 0, jogo = career.matchNo || 0;
    career._lastOfferGen = 0; career.lastBoardCall = 0; career._objShiftAt = null;
    career.promises = {}; career.moraleAdj = {}; career.loanCooldown = {}; career.interesse = {};
    (career.jobOffers || []).forEach(function (o) { o.matchNo = 0; });
    (career.sond || []).forEach(function (x) { x.day = (x.day || 0) - dia; });
    // o que tem prazo pelo dia ou pelo número do jogo e atravessa a virada: sem descontar, a proposta do último dia valia até quase o
    // fim da temporada seguinte, o olheiro não voltava e a renovação travada por 8 jogos travava a temporada inteira
    (career.notifications || []).forEach(function (n) { var o = n.offer || n.loanOffer; if (!o) return; ["deadlineDay", "arrivedDay", "arrived"].forEach(function (k) { if (typeof o[k] === "number") o[k] -= dia; }); });
    Object.keys(career.obs || {}).forEach(function (k) { var j = career.obs[k]; if (j && !j.done) j.start -= dia; });
    Object.keys(career.renewBlock || {}).forEach(function (k) { career.renewBlock[k] -= jogo; if (career.renewBlock[k] <= 0) delete career.renewBlock[k]; });
    career.talkedAt = {}; career.kitPick = null; career.mdOverride = null; career.pressDoneFor = null;   // (eram do jogo de mesmo número da temporada velha)
    try { if (TM.saf) TM.saf.zeraRelogio(career, dia); } catch (e) {}
    var obs = career.wl && career.wl.obs;
    if (obs) Object.keys(obs).forEach(function (k) { if (obs[k]) { obs[k].start -= dia; obs[k].end -= dia; } });
  }
  function seasonSetup(career) {
    var leagueId = career.leagueId;
    var league = TM.data.league(leagueId);
    var cont = buildContinental(career);
    var contPre = cont ? null : buildContPre(career);           // 5º/6º: fase pré da principal
    var cont2 = (cont || contPre) ? null : buildContinental2(career);   // quem está na principal/pré não entra direto na secundária
    career.contPreDone = false;
    var fixtures = doubleRoundRobin(league.clubIds.slice()); // turno e returno (34 rodadas p/ 18 clubes)
    // Mundial de Clubes: 1 ano antes da Copa do Mundo (temporadas 4, 8, 12, ... — a Copa é em 1, 5, 9, ...)
    var mundial = (career.season % 4 === 0) ? buildMundial(career) : null;
    career.comps = {
      league: { type: "league", name: league.name, fixtures: fixtures, round: 0, table: emptyTable(league.clubIds) },
      cup: buildDomesticCup(career.teamId, leagueId),
      cont: cont,
      contPre: contPre,
      cont2: cont2,
      mundial: mundial
    };
    // continental: 6 rodadas de grupo (ida/volta) + até 8 de mata-mata (ida e volta) = ~14 (folga p/ 20)
    // Mundial: 3 rodadas de grupo + 4 de mata-mata = 7 (folga p/ 10)
    // copa nacional: 2 datas por fase (ida e volta) — 10 na chave de 32 clubes, 8 na de 16
    career.order = buildOrder(fixtures.length, cupSlots(career.comps.cup, career.teamId), (cont || cont2 || contPre) ? 20 : 0, mundial ? 10 : 0, cont2 ? "cont2" : "cont");
    if (contPre) {                                               // 2 slots de PRÉ (ida e volta) antes da principal
      var ins = [], put = 0;
      career.order.forEach(function (k) {
        if (k === "cont" && put < 2) { ins.push("contPre"); put++; }
        ins.push(k);
      });
      career.order = ins;
    }
    // Intercontinental: jogo único no fim da temporada (campeão da Liberta x campeão da Champions)
    career.order.push("inter");
    career.interChampion = null; career.interMatch = null;
    career.orderIndex = 0;
    career.pending = null;
    zeraRelogios(career);
    // calendário
    career.seasonYear = 2025 + career.season;
    career.currentDay = 0;
    career.matchNo = 0;
    career.pstats = {};            // estatísticas por jogador zeram a cada temporada
    career.pendingWorldDeals = [];
    buildWindows(career);
  }

  var CURRENCIES = {
    eur: { key: "eur", code: "EUR", sym: "€",   mult: 1 },
    brl: { key: "brl", code: "BRL", sym: "R$",  mult: 5.5 },
    usd: { key: "usd", code: "USD", sym: "US$", mult: 1.1 },
    jpy: { key: "jpy", code: "JPY", sym: "¥",   mult: 165 }
  };

  /* ---------- categorias de base ---------- */
  function youthAttrs(base, pos) {
    var a = { pac: base, sho: base, pas: base, dri: base, def: base, phy: base - 4 };
    if (pos === "GK") { a.def = base + 5; a.sho = base - 22; }
    if (pos === "DF") { a.def += 5; a.sho -= 8; }
    if (pos === "FW") { a.sho += 6; a.def -= 10; a.pac += 3; }
    if (pos === "MF") { a.pas += 5; }
    Object.keys(a).forEach(function (k) { a[k] = Math.max(20, Math.min(85, a[k] + Math.floor(Math.random() * 7 - 3))); });
    return a;
  }
  function generateYouth(clubId) {
    var club = TM.data.club(clubId);
    var culture = TM.data.cultureOfLeague(club.leagueId);
    var natName = TM.data.league(club.leagueId).nation;
    var nat = TM.data.nationByName(natName) || TM.data.world().nations[0];
    var roles = ["GK", "DF", "DF", "DF", "MF", "MF", "MF", "MF", "FW", "FW", "GK", "DF", "MF", "FW"];
    var youth = [];
    roles.forEach(function (pos, i) {
      var age = 14 + Math.floor(Math.random() * 6); // 14 a 19
      var ov = 47 + Math.floor(Math.random() * 15);  // 47 a 61
      var jewel = Math.random() < 0.07;              // joia rara na base
      // base costuma ter teto modesto; só a joia rara promete virar craque
      var pot = jewel ? Math.min(90, ov + 16 + Math.floor(Math.random() * 12))
                      : Math.min(77, ov + 3 + Math.floor(Math.random() * 13));
      youth.push({
        id: "y" + clubId + "-" + i, name: TM.data.randomName(culture), clubId: clubId, pos: pos, pos2: TM.data.randomSpecificPos(pos),
        age: age, overall: ov, potential: pot, attrs: youthAttrs(ov, pos),
        nationId: nat.id, nationName: nat.name, height: 165 + Math.floor(Math.random() * 28),
        weight: 58 + Math.floor(Math.random() * 26), youth: true, hiddenPot: true, jewel: jewel
      });
    });
    return youth;
  }

  // orçamento inicial realista (milhões de euro) conforme o porte do clube (overall)
  function baseBudgetEur(rating) {
    if (rating >= 89) return 200;
    if (rating >= 87) return 150;
    if (rating >= 85) return 110;
    if (rating >= 83) return 75;
    if (rating >= 81) return 50;
    if (rating >= 79) return 33;
    if (rating >= 77) return 20;
    if (rating >= 75) return 12;
    if (rating >= 73) return 7;
    if (rating >= 70) return 4;
    return 2;
  }
  function newClubCareer(clubId, opts) {
    opts = opts || {};
    mundoDeFabrica();
    var money = CURRENCIES[opts.currency] || CURRENCIES.eur;
    var club = TM.data.club(clubId);
    var baseEur = baseBudgetEur(TM.data.clubRating(clubId));
    var career = {
      type: "club", teamId: clubId, teamName: club.name, leagueId: club.leagueId, season: 1,
      coachName: (opts.coachName || "").trim() || "Treinador", coachPhoto: opts.coachPhoto || null, coachId: opts.coachId || null,
      board: opts.board || "intermediaria", role: opts.role || "treinador",
      recentForm: [], lastBoardCall: 0,
      reputation: 18, careerStats: { p: 0, w: 0 }, sackCount: 0,
      money: money,
      budget: Math.round(baseEur * money.mult) + (opts.injection || 0),
      roster: TM.data.clubPlayers(clubId).map(function (p) { return p.id; }),
      signedFrom: {}, honours: [],
      umClubeSo: TM.data.revividos() ? 0 : 1,   // o mundo desta carreira tem cada jogador num clube só (item 154)
      objective: generateObjective(clubId),
      tactic: "equilibrado",
      injuries: {}, suspensions: {}, notifications: [],
      youth: generateYouth(clubId)
    };
    // popularidade / reputação iniciais editáveis na criação
    if (opts.startPop != null) career.popularity = Math.max(3, Math.min(99, opts.startPop));
    if (opts.startRep != null) { career.reputation = Math.max(3, Math.min(99, opts.startRep)); career.repBias = career.reputation - 18; }
    career.lineup = buildBestLineup(rosterPlayers(career));
    career.nation = opts.nationId ? buildNation(opts.nationId) : null;
    setupNationSeason(career);
    seasonSetup(career);
    TM.notify.push(career, { icon: "🎉", title: "Bem-vindo!", text: "Você assumiu o comando do " + club.name + ". Boa sorte na temporada!" });
    if (career.nation) TM.notify.push(career, { icon: "🌍", title: "Seleção", text: "Você também comandará a seleção de " + career.nation.name + ". Faça a convocação a tempo!" });
    return career;
  }

  // ---- a saída do clube (demitido, pediu demissão, rescindiu, fim de contrato ou convite) e a troca ----
  // Toda saída passa por aqui: o histórico, os títulos já ganhos de quem sai no meio da temporada e o mercado de propostas.
  function leaveClub(career, motivo, season) {
    if (!career.clubHistory) career.clubHistory = [];
    career.clubHistory.push({ clubId: career.teamId, clubName: career.teamName, season: season || career.season, seasonYear: 2025 + (season || career.season), left: motivo });
    if (!season) guardaTitulos(career);
    career.unemployed = true; career._lastOfferGen = 0;
    career.free = null;                                      // o desemprego de agora começa do zero (dias, repercussão)
  }
  // a temporada do clube de agora já acabou (a tela do fim dela)? Resolve os slots que não são do usuário e grava as honras
  function seasonOver(career) {
    if (!career.comps || !career.order || career.orderIndex == null) return false;
    try { return !!advanceToUserMatch(career).seasonEnd; } catch (e) { return false; }
  }
  // quem sai no meio da temporada leva o título que já ganhou (a continental e a copa acabam antes da última rodada da liga): as
  // honras só eram gravadas no fim, com o clube de quem está no banco
  function guardaTitulos(career) {
    if (!career.comps || seasonOver(career)) return;          // no fim, o checkHonours já gravou
    var t = titulosDe(career);
    if (!t.cupChampion && !t.contChampion && !t.cont2Champion && !t.mundialChampion) return;
    career.honours = career.honours || [];
    career.honours.push({ season: career.season, saiu: true, clubId: career.teamId, clubName: career.teamName, leagueChampion: false, cupChampion: t.cupChampion, contChampion: t.contChampion,
      cont2Champion: t.cont2Champion, mundialChampion: t.mundialChampion, interChampion: false });
  }
  // o que é do clube e fica nele quando o treinador sai: patrocínios, SAF, dívidas e parcelas, punição da FIFA, obras, contratos dos
  // jogadores, empréstimos, chegadas marcadas, a confiança e a popularidade (o contrato do treinador também acaba com a saída)
  var DO_CLUBE = ["sponsors", "sponsor", "supplier", "saf", "safEnded", "safLastSeason", "loans", "installments", "receivables", "sellOnRights", "dealTerms", "transferBan", "debt", "stadiumUp", "ctLevel",
    "contracts", "loanedIn", "loanedOut", "leavingFree", "pendingArrivals", "transferList", "transferReq", "transferReqAt", "interesse", "preOffers", "preseason", "tenure", "homegrown", "clubTotals",
    "popularity", "boardTrust", "finc", "koPaid", "fatigue", "injRisk", "numbers", "myContract", "leaveAtSeasonEnd", "free"];
  // os contratados do clube antigo são dele (no mundo ainda estavam no clube de onde vieram), e o garoto que subiu da base também
  function entregaClube(career) {
    (career.roster || []).forEach(function (pid) {
      if (career.signedFrom && career.signedFrom[pid] && !(career.loanedIn && career.loanedIn[pid]) && TM.data.player(pid)) executeWorldTransfer(career, pid, career.teamId);
      var cria = pid && pid[0] === "y" && career.customPlayers && career.customPlayers[pid];
      if (cria) { cria.id = "ng" + pid; cria.clubId = career.teamId; cria.newgen = true; career.newgens = career.newgens || {}; career.newgens[cria.id] = cria; }
    });
    career.customPlayers = {};
    applyRegen(career);
  }
  // ---- sem clube: os dias andam e a temporada também ----
  // o último clube joga nas datas dele, sem o treinador (nada de prêmio nem de título no currículo: payRoundPrizes e checkHonours), e
  // um ano depois do começo da temporada ela vira: a idade, as aposentadorias, o acesso e a queda e o calendário da seleção, uma vez.
  // Antes os dias passavam para sempre na mesma temporada. Devolve quantas viraram (o jogo salvo antigo pode ter passado de um ano)
  var DIAS_DO_ANO = 365;
  function andaSemClube(career) {
    if (!career.unemployed || !career.comps || !career.order) return 0;
    var virou = 0;
    alcancaSelecao(career);
    jogaSemTecnico(career, career.currentDay || 0);
    while ((career.currentDay || 0) >= DIAS_DO_ANO && virou < 20) {
      var sobra = career.currentDay - DIAS_DO_ANO;
      newSeason(career, { saindo: true });
      // o último clube segue no mundo com o elenco dele de verdade (o do treinador só perderia gente)
      entregaClube(career);
      career.signedFrom = {}; career.loanedIn = {}; career.loanedOut = {}; career.injuries = {}; career.suspensions = {}; career.confidence = {}; career.fatigue = {}; career.numbers = {};
      career.roster = TM.data.clubPlayers(career.teamId).map(function (p) { return p.id; });
      completaElenco(career);
      career.lineup = buildBestLineup(rosterPlayers(career));
      seasonSetup(career);
      career.currentDay = sobra; virou++;
      if (career.free) career.free.since = 0;
      TM.notify.push(career, { icon: "🗓️", title: "Nova temporada", news: true, text: "Começou a temporada " + career.season + ", de " + career.seasonYear + ". Você segue sem clube." });
      alcancaSelecao(career);
      jogaSemTecnico(career, sobra);
    }
    return virou;
  }
  // sem clube, o mercado dos outros segue: as janelas abrem e fecham (os acordos acertados fora delas saem na abertura) e os clubes negociam
  // (de 4 em 4 dias, como de um jogo ao outro para quem tem clube)
  function mercadoSemClube(career) {
    var d = career.currentDay || 0; if (!career.unemployed) return;
    if (career._lastCalDay == null || career._lastCalDay > d) career._lastCalDay = d;
    var antes = career._lastCalDay; if (d - antes < 4) return;
    career._lastCalDay = d;
    if (!windowsOk(career)) buildWindows(career);
    career.windows.forEach(function (w) {
      if (d >= w.closeDay) w.closedNotified = true;
      if (d < w.openDay || w.openedNotified) return;
      w.openedNotified = true;
      career.pendingWorldDeals = (career.pendingWorldDeals || []).filter(function (dl) { if (!executeWorldTransfer(career, dl.pid, dl.toId)) return true; dealNews(career, dl, true); return false; });
    });
    career.pendingWorldDeals = career.pendingWorldDeals || [];
    mercadoDoMundo(career, d, antes);
  }
  var semGravar = false;   // (uma temporada inteira do último clube de uma vez: grava uma vez só, no fim)
  function jogaSemTecnico(career, dia) {
    semGravar = true;
    try {
      for (var g = 0; g < 300; g++) {
        if (career.orderIndex < career.order.length && matchDay(career.matchNo || 0) > dia) break;
        if (rosterPlayers(career).length < 11) { completaElenco(career); career.lineup = buildBestLineup(rosterPlayers(career)); }
        var p = advanceToUserMatch(career); if (!p || p.seasonEnd) break;
        var res = simMatch(career, p.homeId, p.awayId, p.key === "inter");
        applyUserResult(career, res.score[0], res.score[1]);
      }
    } finally { semGravar = false; }
    career.currentDay = Math.max(career.currentDay || 0, dia);
  }
  function grava(career) { if (!semGravar) TM.storage.saveCoachCareer(career); }
  function switchUserClub(career, clubId) {
    // o mundo desta carreira (acessos, idades, transferências): sem clube a tela do clube não abre, e depois de recarregar a página o
    // mundo era o de fábrica — a liga do clube novo nascia com os clubes errados
    try { migrateCareer(career); } catch (e) {}
    var club = TM.data.club(clubId); if (!club) return career;
    // quem assume depois do fim da temporada começa a SEGUINTE: a virada (idade, aposentadorias, acesso e queda, ano) passa uma vez
    // só. Antes a temporada que já tinha acabado recomeçava com o clube novo, com o mesmo número, e os títulos dela não eram gravados
    var acabou = seasonOver(career);
    if (!career.unemployed) leaveClub(career, "trocou de clube");
    if (acabou) newSeason(career, { saindo: true });
    var velhoId = career.teamId;
    entregaClube(career);
    DO_CLUBE.forEach(function (k) { delete career[k]; });
    // reset ligado ao clube (mantém histórico, treinador, moeda, seleção, honours)
    career.teamId = clubId;
    career.teamName = club.name;
    career.leagueId = club.leagueId;
    career.roster = TM.data.clubPlayers(clubId).map(function (p) { return p.id; });
    career.signedFrom = {}; career.loanedIn = {}; career.loanedOut = {}; career.contracts = {};
    career.objective = generateObjective(clubId);
    career.budget = Math.round(baseBudgetEur(TM.data.clubRating(clubId)) * (career.money ? career.money.mult : 1));
    career.tactic = "equilibrado";
    career.injuries = {}; career.suspensions = {}; career.confidence = {}; career.yellows = {}; career.koPaid = {};
    career.finc = { prizeM: 0, spentM: 0, soldM: 0 };
    career.recentForm = []; career.stats = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 };
    career.youth = generateYouth(clubId); career.youthMap = null;
    career.youth.forEach(function (y) { y.id += "-t" + (career.clubHistory || []).length; });   // (quem volta a um clube não encontra os ids da outra passagem)
    completaElenco(career);
    career.lineup = buildBestLineup(rosterPlayers(career));
    career.jobOffers = [];
    career.unemployed = false;
    // visual: o clube antigo volta ao original e o novo entra com o que for dele
    try {
      var velho = TM.data.club(velhoId);
      if (velho) { delete velho.crestData; delete velho.kitData; delete velho.kitAwayData; delete velho.kitThirdData; }
    } catch (e) {}
    career.kitChanges = null; career.kitPick = null;
    try { if (TM.coachUI && TM.coachUI.applyKitOverrides) TM.coachUI.applyKitOverrides(career); } catch (e) {}
    seasonSetup(career);
    if (acabou) {
      if (career.comps.cont) TM.notify.push(career, { icon: "🌍", title: "Classificado!", text: "Pela campanha da temporada passada, " + career.teamName + " disputará a " + career.comps.cont.name + " nesta temporada." });
      maybeNationInvite(career);
    }
    TM.notify.push(career, { icon: "🤝", title: "Novo desafio", news: true, title2: club.name, text: "Você assumiu o comando do " + club.name + (acabou ? " para a temporada " + career.season : "") + "! Uma nova história começa." });
    return career;
  }
  // o elenco nunca fica curto demais para jogar: saídas de graça, aposentadorias e vendas tiravam uns 10 por temporada de quem não
  // contrata e, com menos de 11, a temporada era remontada a cada volta ao clube (a carreira parava). Entram, até 18 com 2 goleiros:
  // quem é do clube no mundo e não estava no elenco, os garotos da base (16 anos ou mais) e, sem eles, garotos novos
  var ELENCO_MIN = 18;
  function completaElenco(career) {
    var W = TM.data.world(), cl = TM.data.club(career.teamId); if (!cl || !career.roster) return [];
    var elenco = function () { return rosterPlayers(career); }, gols = function () { return elenco().filter(function (p) { return p.pos === "GK"; }).length; }, entrou = [];
    var falta = function () { var n = elenco().length, g = gols(); return n >= ELENCO_MIN && g >= 2 ? null : { gk: g < 2, qualquer: n < ELENCO_MIN }; };
    if (!falta()) return entrou;
    var saindo = career.leavingFree || {}, fora = career.loanedOut || {}, melhor = function (a, b) { return b.overall - a.overall; };
    var serve = function (p) { var f = falta(); return !!f && (p.pos === "GK" ? f.gk : f.qualquer); };
    (cl.playerIds || []).map(TM.data.player).filter(function (p) { return p && p.clubId === cl.id && career.roster.indexOf(p.id) < 0 && !saindo[p.id] && !fora[p.id]; }).sort(melhor).forEach(function (p) {
      if (serve(p)) { career.roster.push(p.id); entrou.push(p.name); }
    });
    (career.youth || []).filter(function (y) { return (y.age || 15) >= 16; }).sort(melhor).forEach(function (y) { if (serve(y) && promoteYouth(career, y.id)) entrou.push(y.name); });
    var POS = ["DF", "MF", "FW", "MF", "DF"];
    for (var i = 0, f; (f = falta()) && i < 30; i++) {
      var ng = makeNewgen(career, cl.id, f.gk ? "GK" : POS[i % POS.length]);
      career.newgens = career.newgens || {}; career.newgens[ng.id] = ng; W.playersById[ng.id] = ng; if (cl.playerIds.indexOf(ng.id) < 0) cl.playerIds.push(ng.id);
      career.roster.push(ng.id); entrou.push(ng.name);
    }
    syncLineup(career);
    if (entrou.length && !career.unemployed) TM.notify.push(career, { icon: "🌱", title: "Elenco completado", news: true, text: "O elenco estava curto. " + (entrou.length > 1 ? "Subiram para o profissional: " : "Subiu para o profissional: ") + entrou.slice(0, 6).join(", ") + (entrou.length > 6 ? " e mais " + (entrou.length - 6) : "") + "." });
    return entrou;
  }

  // ---- REPUTAÇÃO do treinador (0-100): desconhecido -> lenda ----
  function computeReputation(career) {
    var h = (career.honours || []).length;
    var cs = career.careerStats || { p: 0, w: 0 };
    var wr = cs.p >= 5 ? cs.w / cs.p : 0.42;
    var rep = 8 + h * 7 + ((career.season || 1) - 1) * 2 + Math.round(wr * 24) - (career.sackCount || 0) * 5 + (career.repBias || 0);
    return Math.max(3, Math.min(100, Math.round(rep)));
  }
  function reputationLabel(r) {
    return r >= 90 ? "Lenda" : r >= 76 ? "Elite mundial" : r >= 60 ? "Renomado" : r >= 42 ? "Respeitado" : r >= 25 ? "Promissor" : "Desconhecido";
  }

  // ---- propostas de emprego de outros clubes (gera de acordo com o desempenho) ----
  function generateJobOffers(career) {
    // regra nova: a faixa de clubes sai do CURRÍCULO do treinador, não do elenco
    // que ele tinha. Sem isso, montar um Avaí forte abria proposta de gigante.
    if (TM.job && TM.job.generate) { try { TM.job.generate(career); return; } catch (e) {} }
    if (!career.jobOffers) career.jobOffers = [];
    var matchNo = career.matchNo || 0;
    var unemployed = !!career.unemployed;
    // limpa propostas velhas (mais de ~6 jogos)
    career.jobOffers = career.jobOffers.filter(function (o) { return unemployed || (matchNo - (o.matchNo || 0)) <= 6; });
    var throttle = unemployed ? 0 : 3;
    if (!unemployed && (matchNo - (career._lastOfferGen || 0)) < throttle) return;
    // reputação do treinador: títulos + desempenho na temporada
    var honours = (career.honours || []).length;
    var st = career.stats || { p: 0, w: 0 };
    var winRate = st.p >= 3 ? st.w / st.p : 0.4;
    var rep = computeReputation(career); // reputação do treinador (0..100)
    // chance de surgir proposta
    var chance = unemployed ? 0.9 : (winRate > 0.6 ? 0.5 : winRate > 0.45 ? 0.28 : 0.12);
    if (Math.random() > chance) { career._lastOfferGen = matchNo; return; }
    if (career.jobOffers.length >= 4) { career._lastOfferGen = matchNo; return; }
    // escolhe um clube pretendente (melhor quanto maior a reputação); evita o clube atual
    var W = TM.data.world();
    var pool = W.clubs.filter(function (cl) { return cl.id !== career.teamId; });
    var myRating = TM.data.clubRating(career.teamId);
    var targetBand = myRating + Math.min(8, Math.round(rep / 4)); // clubes um pouco melhores
    pool = pool.map(function (cl) { return { cl: cl, r: TM.data.clubRating(cl.id) }; })
      .filter(function (o) { return o.r <= targetBand + 4 && o.r >= targetBand - 10; });
    if (!pool.length) { career._lastOfferGen = matchNo; return; }
    // não repete clube já com proposta aberta
    var open = {}; career.jobOffers.forEach(function (o) { open[o.clubId] = true; });
    pool = pool.filter(function (o) { return !open[o.cl.id]; });
    if (!pool.length) { career._lastOfferGen = matchNo; return; }
    pool.sort(function (a, b) { return b.r - a.r; });
    var pick = pool[Math.floor(Math.random() * Math.min(pool.length, 5))];
    var cl = pick.cl;
    var lg = TM.data.league(cl.leagueId);
    var descs = [
      "vê em você o perfil ideal para o projeto",
      "acaba de demitir o treinador e quer você no comando",
      "prepara uma reformulação e sonha com o seu trabalho",
      "tem ambições grandes e quer você para liderar o elenco"
    ];
    var wage = Math.round(baseBudgetEur(pick.r) * (career.money ? career.money.mult : 1) * 0.02);
    career.jobOffers.unshift({
      id: "job-" + cl.id + "-" + matchNo + "-" + Math.floor(Math.random() * 999),
      clubId: cl.id, clubName: cl.name, leagueName: lg ? lg.name : "",
      rating: pick.r, desc: descs[Math.floor(Math.random() * descs.length)],
      wage: wage, matchNo: matchNo, season: career.season, seen: false
    });
    career._lastOfferGen = matchNo;
    TM.notify.push(career, { icon: "💼", title: "Proposta recebida", news: true, text: "O " + cl.name + " sondou você para ser o novo treinador. Veja em Propostas." });
  }

  /* ---------- processa o pós-jogo do usuário: lesões, suspensões, avisos ---------- */
  // ---- Overall dinâmico: confiança que sobe/desce por desempenho ----
  function steadyPlayer(id) { var s = String(id || ""), h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100) < 28; } // ~28% constantes (bem distribuído)
  function dynamicInfo(career, p) {
    var on = TM.storage.settings().dynamicOverall;
    if (!on || !p) return { on: false, delta: 0, dir: null };
    if (steadyPlayer(p.id)) return { on: true, delta: 0, dir: 0 };
    var c = (career && career.confidence && career.confidence[p.id]) || 0;
    var d = Math.max(-4, Math.min(4, Math.round(c)));
    return { on: true, delta: d, dir: d > 0 ? 1 : d < 0 ? -1 : 0 };
  }
  // multiplicador de valor por desempenho na temporada (gols, assistências, notas)
  function perfMult(career, p) {
    if (!p) return 1;
    var st = career && career.pstats && career.pstats[p.id];
    if (!st || !st.apps) return 1;
    var played = (career.stats && career.stats.p) || st.apps;
    var appsRatio = Math.min(1, st.apps / Math.max(4, played));
    var contrib = (st.goals + st.assists * 0.5) / st.apps;        // participação em gols por jogo
    var avg = st.rn ? st.rsum / st.rn : 6.6;
    var isAtk = p.pos === "FW" || p.pos === "MF";
    var mult = 1;
    mult += Math.min(1.5, contrib * (isAtk ? 1.7 : 2.6));         // artilheiro dispara de valor
    mult += (avg - 6.8) * 0.32;                                    // nota média sobe/desce o valor
    mult *= (0.72 + appsRatio * 0.28);                            // quem joga pouco reage menos
    if ((p.age || 24) >= 33) mult *= 0.85;                        // veterano em queda vale menos
    return Math.max(0.5, Math.min(3.0, mult));
  }
  // valor de mercado DINÂMICO (base * desempenho) em milhões de euro
  // FIM DE CONTRATO derruba o valor: quem sai de graça na virada vale muito menos no mercado
  // 1 temporada restante = -25% · último ano já vencido / pré-contrato assinado com outro = -60%
  function contractFactor(career, p) {
    if (!p || !p.id) return 1;
    try {
      if (p.freeAgent) return 0.35;
      var yrs = null;
      if (career && career.roster && career.roster.indexOf(p.id) >= 0) {
        var ct = career.contracts && career.contracts[p.id];
        yrs = ct ? (ct.years == null ? 2 : ct.years) : 2;
        if (career.leavingFree && career.leavingFree[p.id]) return 0.3;
      } else if (TM.fin && TM.fin.worldContractYears) {
        yrs = TM.fin.worldContractYears(p, career);
      }
      if (yrs == null) return 1;
      if (yrs <= 0) return 0.4;
      if (yrs === 1) return 0.75;
      if (yrs === 2) return 0.95;
      return 1;
    } catch (e) { return 1; }
  }
  // valor de mercado levando em conta o contrato (usado nas telas e nas negociações)
  function valueOf(career, p) { return TM.data.marketValue(p) * contractFactor(career, p); }
  function dynValue(career, p) { return TM.data.marketValue(p) * perfMult(career, p) * contractFactor(career, p); }
  function updateConfidence(career, result, userSide) {
    if (!TM.storage.settings().dynamicOverall) return;
    if (!career.confidence) career.confidence = {};
    var win = result.score[userSide] > result.score[1 - userSide];
    var loss = result.score[userSide] < result.score[1 - userSide];
    rosterPlayers(career).forEach(function (p) {
      if (steadyPlayer(p.id)) return;
      var cur = career.confidence[p.id] || 0;
      var drift = (win ? 0.7 : loss ? -0.7 : 0.1) + (Math.random() - 0.5) * 0.9;
      cur = Math.max(-5, Math.min(5, cur * 0.92 + drift)); // leve retorno à média + variação
      career.confidence[p.id] = cur;
    });
  }
  // diagnóstico da lesão conforme a gravidade (nº de jogos fora)
  var INJ_LIGHT = ["estiramento leve", "torção no tornozelo", "pancada na coxa", "dores musculares", "entorse leve"];
  var INJ_MOD = ["lesão na coxa", "estiramento muscular", "lesão no joelho", "problema no adutor", "lesão na panturrilha"];
  var INJ_GRAVE = ["ruptura de ligamento", "lesão no ligamento cruzado", "fratura no tornozelo", "ruptura muscular grave", "lesão grave no joelho", "fratura na fíbula"];
  function injuryDiagnosis(weeks) {
    if (weeks >= 6) return { label: INJ_GRAVE[Math.floor(Math.random() * INJ_GRAVE.length)], sev: "grave" };
    if (weeks >= 3) return { label: INJ_MOD[Math.floor(Math.random() * INJ_MOD.length)], sev: "moderada" };
    return { label: INJ_LIGHT[Math.floor(Math.random() * INJ_LIGHT.length)], sev: "leve" };
  }
  function logInjury(career, id, name, weeks, dg, relapse) {
    career.injHistory = career.injHistory || {};
    (career.injHistory[id] = career.injHistory[id] || []).push({ label: dg.label, sev: dg.sev, weeks: weeks, season: career.season || 1, relapse: !!relapse });
    if (career.injHistory[id].length > 12) career.injHistory[id] = career.injHistory[id].slice(-12);
  }
  function processUserMatch(career, result, userSide) {
    // um jogo passou: reduz contadores
    ["injuries", "suspensions"].forEach(function (k) {
      Object.keys(career[k]).forEach(function (id) { career[k][id]--; if (career[k][id] <= 0) delete career[k][id]; });
    });
    // risco de recaída: jogadores que voltaram há pouco de lesão têm chance de recair
    career.injRisk = career.injRisk || {};
    Object.keys(career.injRisk).forEach(function (id) {
      career.injRisk[id]--; if (career.injRisk[id] <= 0) { delete career.injRisk[id]; return; }
      if (career.injuries[id] > 0) return;              // já está lesionado
      if (!inRoster(career, id)) return;
      var high = career.injRisk[id] >= 4;               // recém-recuperado de lesão grave
      if (Math.random() < (high ? 0.10 : 0.05)) {
        var p = resolvePlayer(career, id); if (!p) return;
        var wk = 2 + Math.floor(Math.random() * (high ? 6 : 3));
        var dg = injuryDiagnosis(wk);
        career.injuries[id] = wk; logInjury(career, id, p.name, wk, dg, true);
        career.injRisk[id] = wk + 3;
        TM.notify.push(career, { icon: "🩼", title: "Recaída", news: true, text: p.name + " sofreu uma RECAÍDA (" + dg.label + ") e ficará fora por ~" + wk + " jogo(s). Cuidado ao apressar o retorno." });
      }
    });
    // novas lesões do meu time
    (result.injuries || []).forEach(function (inj) {
      if (inj.side !== userSide) return;
      if (!inRoster(career, inj.id)) return;
      var weeks = inj.weeks;
      // ~13% das lesões escalam para algo grave (temporada de recuperação longa)
      if (Math.random() < 0.13) weeks = Math.max(weeks, 6 + Math.floor(Math.random() * 9));
      var dg = injuryDiagnosis(weeks);
      career.injuries[inj.id] = weeks;
      logInjury(career, inj.id, inj.name, weeks, dg, false);
      career.injRisk[inj.id] = (dg.sev === "grave" ? weeks + 5 : dg.sev === "moderada" ? 3 : 2);
      TM.notify.push(career, { icon: dg.sev === "grave" ? "🩼" : "🚑", title: dg.sev === "grave" ? "Lesão grave" : "Lesão",
        news: dg.sev === "grave", text: inj.name + " sofreu " + dg.label + " e ficará fora por ~" + weeks + " jogo(s)." + (dg.sev === "grave" ? " Golpe duro para o elenco." : "") });
    });
    // suspensões (cartão vermelho)
    (result.sentOff || []).forEach(function (so) {
      if (so.side !== userSide) return;
      if (!inRoster(career, so.id)) return;
      career.suspensions[so.id] = 1;
      career.yellows && (career.yellows[so.id] = 0);
      TM.notify.push(career, { icon: "🟥", title: "Suspensão", text: so.name + " foi expulso e está suspenso do próximo jogo." });
    });
    // cartões amarelos acumulados: a cada 3, suspensão automática de 1 jogo
    if (!career.yellows) career.yellows = {};
    (result.events || []).forEach(function (ev) {
      if (ev.type !== "yellow" || ev.team !== userSide || !ev.playerId) return;
      if (!inRoster(career, ev.playerId)) return;
      career.yellows[ev.playerId] = (career.yellows[ev.playerId] || 0) + 1;
      if (career.yellows[ev.playerId] >= 3) {
        career.yellows[ev.playerId] = 0;
        career.suspensions[ev.playerId] = 1;
        TM.notify.push(career, { icon: "🟨", title: "Suspensão por cartões", text: (ev.player || "Um jogador") + " levou o 3º amarelo e está suspenso do próximo jogo." });
      }
    });
    // interesse de outro clube em um jogador seu — nunca fica mais de 5 jogos sem nenhuma proposta
    career.offerDrought = (career.offerDrought || 0) + 1;
    maybeIncomingOffer(career, { force: career.offerDrought >= 5 });
    // diário de partidas (alimenta as crônicas do jornal)
    try {
      var pd0 = career.pending || {};
      var entry = { season: career.season || 1, day: career.currentDay || 0, matchNo: career.matchNo || 0, key: pd0.key || "league", name: pd0.name || "", label: pd0.label || "",
        homeId: pd0.homeId || (userSide === 0 ? career.teamId : null), awayId: pd0.awayId || (userSide === 1 ? career.teamId : null), hs: result.score[0], as: result.score[1], userSide: userSide,
        scorers: (result.events || []).filter(function (e) { return e.type === "goal" || e.type === "pengoal"; }).map(function (e) { return { n: e.player, m: e.minute, t: e.team, pen: e.type === "pengoal", pid: e.playerId || null }; }),
        reds: (result.events || []).filter(function (e) { return e.type === "red"; }).map(function (e) { return { n: e.player, m: e.minute, t: e.team }; }),
        stats: result.stats ? { poss: result.stats.possession, shots: result.stats.shots, on: result.stats.onTarget } : null };
      career.matchLog = career.matchLog || []; career.matchLog.unshift(entry); if (career.matchLog.length > 14) career.matchLog.length = 14;
    } catch (e) {}
    // registra o resultado e avalia uma possível chamada da diretoria
    if (result && result.score) {
      var gf = result.score[userSide], ga = result.score[1 - userSide];
      var res = gf > ga ? "V" : (gf < ga ? "D" : "E");
      if (!career.recentForm) career.recentForm = [];
      career.recentForm.push(res);
      if (career.recentForm.length > 8) career.recentForm = career.recentForm.slice(-8);
      // currículo (estatísticas de carreira)
      if (!career.stats) career.stats = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 };
      career.stats.p++; career.stats.gf += gf; career.stats.ga += ga;
      if (res === "V") career.stats.w++; else if (res === "D") career.stats.l++; else career.stats.d++;
      if (!career.careerStats) career.careerStats = { p: 0, w: 0 };
      career.careerStats.p++; if (res === "V") career.careerStats.w++;
      maybeBoardCall(career);
    }
    updateConfidence(career, result, userSide); // overall dinâmico
  }
  function inRoster(career, id) { return career.roster.indexOf(id) >= 0; }

  // ---- estatísticas por JOGADOR na temporada (jogos, gols, assist, nota, forma) ----
  function posRankOf(p) { return p.pos === "FW" ? 3 : p.pos === "MF" ? 2 : p.pos === "DF" ? 1 : 0; }
  function clampRating(r) { return Math.max(3.5, Math.min(10, Math.round(r * 10) / 10)); }
  /* ---------- BARRA DE ÍDOLO: o quanto o jogador é querido no clube ---------- */
  var IDOL_LEVELS = [
    { min: 0, key: "novato", label: "Recém-chegado", ic: "🆕" },
    { min: 20, key: "conhecido", label: "Conhecido da torcida", ic: "🙂" },
    { min: 45, key: "querido", label: "Querido pela torcida", ic: "💚" },
    { min: 80, key: "referencia", label: "Referência do elenco", ic: "🎖️" },
    { min: 130, key: "idolo", label: "Ídolo do clube", ic: "⭐" },
    { min: 200, key: "lenda", label: "Lenda do clube", ic: "👑" }
  ];
  function idolScore(career, p) {
    if (!career || !p) return null;
    var tot = (career.clubTotals && career.clubTotals[p.id]) || { apps: 0, goals: 0, assists: 0, titles: 0 };
    var ten = (career.tenure && career.tenure[p.id]) || 0;
    var hg = !!(career.homegrown && career.homegrown[p.id]);
    var cap = career.captainId === p.id;
    var parts = [];
    var pts = 0;
    function add(v, lbl) { if (v > 0) { pts += v; parts.push({ v: Math.round(v), lbl: lbl }); } }
    add(Math.min(60, tot.apps * 1.2), tot.apps + " jogo(s) pelo clube");
    add(Math.min(50, tot.goals * 2.5), tot.goals + " gol(is)");
    add(Math.min(25, tot.assists * 1.2), tot.assists + " assistência(s)");
    add(tot.titles * 22, tot.titles + " título(s) conquistado(s) aqui");
    add(Math.min(45, ten * 7), ten + " temporada(s) de casa");
    if (hg) add(25, "cria da base");
    if (cap) add(12, "capitão do time");
    // insatisfação derruba o carinho
    if (career.transferReq && career.transferReq[p.id]) { pts -= 20; parts.push({ v: -20, lbl: "pediu para sair" }); }
    pts = Math.max(0, Math.round(pts));
    var lvl = IDOL_LEVELS[0], nxt = null;
    for (var i = 0; i < IDOL_LEVELS.length; i++) { if (pts >= IDOL_LEVELS[i].min) { lvl = IDOL_LEVELS[i]; nxt = IDOL_LEVELS[i + 1] || null; } }
    var base = lvl.min, teto = nxt ? nxt.min : lvl.min + 60;
    var pct = nxt ? Math.max(0, Math.min(100, Math.round((pts - base) / Math.max(1, teto - base) * 100))) : 100;
    return { pts: pts, level: lvl, next: nxt, pct: pct, parts: parts, totals: tot, tenure: ten, homegrown: hg, faltam: nxt ? Math.max(0, nxt.min - pts) : 0 };
  }
  function recordPlayerStats(career, result, userSide, oppName) {
    if (!result || !result.score) return;
    if (!career.pstats) career.pstats = {};
    career.clubTotals = career.clubTotals || {};
    var gf = result.score[userSide], ga = result.score[1 - userSide];
    var res = gf > ga ? "V" : gf < ga ? "D" : "E";
    var scoreStr = gf + "×" + ga;
    var starters = ((career.lineup && career.lineup.starters) || []).slice();
    var onField = starters.map(function (id) { return resolvePlayer(career, id); }).filter(Boolean);
    if (!onField.length) return;
    // gols do meu time por NOME do artilheiro (eventos guardam o nome)
    var goalByName = {};
    (result.events || []).forEach(function (ev) {
      if ((ev.type === "goal" || ev.type === "pengoal") && ev.team === userSide && ev.player) goalByName[ev.player] = (goalByName[ev.player] || 0) + 1;
    });
    // assistências sintéticas (o motor não gera): ~50% dos gols têm um assistente companheiro
    var goalsList = [];
    onField.forEach(function (p) { var g = goalByName[p.name] || 0; for (var k = 0; k < g; k++) goalsList.push(p.id); });
    var assistCount = {};
    goalsList.forEach(function (scorerId) {
      if (Math.random() < 0.5) {
        var mates = onField.filter(function (p) { return p.id !== scorerId; }).sort(function (a, b) { return posRankOf(b) - posRankOf(a); });
        var cand = mates[Math.floor(Math.random() * Math.min(5, mates.length))];
        if (cand) assistCount[cand.id] = (assistCount[cand.id] || 0) + 1;
      }
    });
    onField.forEach(function (p) {
      var ct0 = career.clubTotals[p.id] || (career.clubTotals[p.id] = { apps: 0, goals: 0, assists: 0, titles: 0 });
      var st = career.pstats[p.id] || (career.pstats[p.id] = { apps: 0, goals: 0, assists: 0, rsum: 0, rn: 0, form: [], noScore: 0, best: null, last: null });
      var g = goalByName[p.name] || 0, a = assistCount[p.id] || 0;
      var r = 6.0 + (Math.random() * 1.2 - 0.6) + g * 0.85 + a * 0.45 + (res === "V" ? 0.35 : res === "D" ? -0.35 : 0);
      if ((p.pos === "GK" || p.pos === "DF") && ga === 0) r += 0.4;
      if ((p.pos === "GK" || p.pos === "DF") && ga >= 3) r -= 0.5;
      r = clampRating(r);
      st.apps++; st.goals += g; st.assists += a; st.rsum += r; st.rn++;
      ct0.apps++; ct0.goals += g; ct0.assists += a;                      // totais de toda a passagem pelo clube
      st.form.push(res); if (st.form.length > 5) st.form = st.form.slice(-5);
      if (g > 0) st.noScore = 0; else if (p.pos === "FW" || p.pos === "MF") st.noScore++;
      st.last = { rating: r, opp: oppName || "Adversário", score: scoreStr, res: res, goals: g, assists: a };
      if (!st.best || r > st.best.rating) st.best = { rating: r, opp: oppName || "Adversário", score: scoreStr };
    });
    // ---- fadiga: titulares cansam, reservas recuperam ----
    career.fatigue = career.fatigue || {};
    var startedNow = {};
    onField.forEach(function (p) {
      startedNow[p.id] = true;
      var base = (p.age || 24) >= 31 ? 26 : (p.age || 24) <= 21 ? 16 : 20;   // veteranos cansam mais
      career.fatigue[p.id] = Math.min(100, (career.fatigue[p.id] || 0) + base);
    });
    (career.roster || []).forEach(function (id) {
      if (startedNow[id]) return;
      career.fatigue[id] = Math.max(0, (career.fatigue[id] || 0) - 34);        // quem não jogou descansa
    });
  }

  /* ---------- chamadas da diretoria ---------- */
  // exigência: quantas derrotas seguidas até a diretoria cobrar / quantas vitórias para elogiar
  var BOARD_CFG = {
    aceitavel:     { badStreak: 4, goodStreak: 4, cooldown: 4, sackStreak: 7, tone: "tranquila" },
    intermediaria: { badStreak: 3, goodStreak: 3, cooldown: 3, sackStreak: 6, tone: "equilibrada" },
    rigorosa:      { badStreak: 2, goodStreak: 3, cooldown: 2, sackStreak: 4, tone: "rigorosa" }
  };
  function boardLabel(career) {
    var club = TM.data.club(career.teamId);
    return "A diretoria do " + (club ? club.name : "clube");
  }
  function maybeBoardCall(career) {
    var cfg = BOARD_CFG[career.board] || BOARD_CFG.intermediaria;
    var matchNo = career.matchNo || 0;
    if (matchNo - (career.lastBoardCall || 0) < cfg.cooldown) return; // respeita o intervalo entre chamadas
    var f = career.recentForm || [];
    // conta a sequência atual de vitórias e de derrotas
    var winStreak = 0, lossStreak = 0;
    for (var i = f.length - 1; i >= 0; i--) { if (f[i] === "V") winStreak++; else break; }
    for (var j = f.length - 1; j >= 0; j--) { if (f[j] === "D") lossStreak++; else break; }

    // fase ruim → cobrança (e, se muito ruim numa diretoria rigorosa, ameaça de demissão)
    if (lossStreak >= cfg.sackStreak) {
      career.lastBoardCall = matchNo;
      TM.notify.push(career, { icon: "☎️", title: "Chamada da diretoria", boardCall: true,
        text: boardLabel(career) + " está muito insatisfeita: " + lossStreak + " derrotas seguidas. " + (career.noSack
          ? "Não vão te demitir, mas o clima ficou pesado e a cobrança é pública."
          : "O seu cargo está por um fio — vença os próximos jogos ou será demitido.") });
      return;
    }
    if (lossStreak >= cfg.badStreak) {
      career.lastBoardCall = matchNo;
      var press = career.board === "rigorosa" ? "Precisamos de uma reação imediata." : "Confiamos no seu trabalho, mas queremos ver evolução.";
      TM.notify.push(career, { icon: "☎️", title: "Chamada da diretoria", boardCall: true,
        text: boardLabel(career) + " chamou para conversar após " + lossStreak + " derrotas seguidas. " + press });
      return;
    }
    // boa fase → elogio / meta de bônus
    if (winStreak >= cfg.goodStreak) {
      career.lastBoardCall = matchNo;
      TM.notify.push(career, { icon: "🤝", title: "Chamada da diretoria", boardCall: true,
        text: boardLabel(career) + " parabeniza pela sequência de " + winStreak + " vitórias. Mantenha o ritmo e o clube fará novos investimentos." });
      return;
    }
  }

  // destaque da temporada: peso extra p/ artilheiros, garçons e quem tem nota alta (atraem propostas)
  function standoutScore(career, p) {
    var st = career && career.pstats && career.pstats[p.id]; if (!st || !st.apps) return 0;
    var avg = st.rn ? st.rsum / st.rn : 6.6;
    return Math.max(0, (avg - 6.9) * 2) + (st.goals + st.assists * 0.6) / Math.max(3, st.apps) * 4;
  }
  // alvo de uma proposta: os melhores do elenco (relativo ao clube, sem piso absoluto) + destaques da temporada
  function pickOfferTarget(career) {
    var mine = rosterPlayers(career).filter(function (p) { return !(career.loanedIn && career.loanedIn[p.id]); });
    if (!mine.length) return null;
    var byOv = mine.slice().sort(function (a, b) { return b.overall - a.overall; });
    var pool = byOv.slice(0, Math.min(8, byOv.length)).map(function (p) { return { p: p, w: 1 + (p.overall - byOv[byOv.length - 1].overall) * 0.05 + ((p.age || 25) <= 23 ? 0.6 : 0) }; });
    mine.forEach(function (p) {
      var sc = standoutScore(career, p); if (sc <= 0.8) return;
      var ex = pool.filter(function (x) { return x.p.id === p.id; })[0];
      if (ex) ex.w += sc; else pool.push({ p: p, w: sc });
    });
    var tot = pool.reduce(function (a, x) { return a + x.w; }, 0), r = Math.random() * tot;
    for (var k = 0; k < pool.length; k++) { r -= pool[k].w; if (r <= 0) return pool[k].p; }
    return pool[pool.length - 1].p;
  }
  // alvo de um PEDIDO DE EMPRÉSTIMO: ninguém pede o seu titular emprestado.
  // Quem interessa é reserva, garoto que precisa de rodagem ou quem você listou.
  function pickLoanTarget(career) {
    var mine = rosterPlayers(career).filter(function (p) { return !(career.loanedIn && career.loanedIn[p.id]); });
    if (mine.length < 16) return null;                 // elenco curto: ninguém empresta
    var jogos = (career.stats && career.stats.p) || 0;
    var lista = career.transferList || [];
    var hoje = career.currentDay || 0;
    var esfria = career.loanCooldown || {};
    // posição no elenco por nota: serve de titular presumido no começo da
    // temporada, quando ainda não há jogos disputados para olhar
    var ordem = mine.slice().sort(function (a, b) { return b.overall - a.overall; });
    var posto = {};
    ordem.forEach(function (p, i) { posto[p.id] = i; });
    var pool = [];
    mine.forEach(function (p) {
      if ((esfria[p.id] || 0) > hoje) return;          // recusado há pouco: o clube não insiste
      var st = career.pstats && career.pstats[p.id];
      var apps = (st && st.apps) || 0;
      var uso = jogos > 0 ? apps / jogos : 0;          // fração dos jogos em que atuou
      var idade = p.age || 25;
      var listado = lista.indexOf(p.id) >= 0;
      var w = 0;
      if (listado) w += 2.5;                           // você mesmo colocou na lista
      if (posto[p.id] < 11 && !listado) w -= 3.0;      // provável titular pela nota
      else if (posto[p.id] < 16 && !listado) w -= 0.8; // banco imediato
      if (jogos >= 3) {
        if (uso <= 0.20) w += 1.8;                     // praticamente não joga
        else if (uso <= 0.45) w += 0.9;                // reserva
        else if (uso >= 0.70) w -= 3.0;                // titular: fora
      }
      if (idade <= 20) w += 1.5;                       // garoto precisando de rodagem
      else if (idade <= 23) w += 0.8;
      else if (idade >= 33) w -= 0.6;
      if (w > 0) pool.push({ p: p, w: w });
    });
    if (!pool.length) return null;
    var tot = pool.reduce(function (a, x) { return a + x.w; }, 0), r = Math.random() * tot;
    for (var k = 0; k < pool.length; k++) { r -= pool[k].w; if (r <= 0) return pool[k].p; }
    return pool[pool.length - 1].p;
  }
  // quantos pedidos de empréstimo já estão esperando resposta
  function pedidosDeEmprestimo(career) {
    return (career.notifications || []).filter(function (n) { return n.loanOffer; }).length;
  }

  // clubes que podem comprar o jogador: nível parecido ou maior; sem candidatos, os grandes do mundo
  function offerBuyers(career, target) {
    var all = TM.data.world().clubs.filter(function (cl) { return cl.id !== career.teamId; });
    var myLg = TM.data.club(career.teamId), myNation = myLg && TM.data.league(myLg.leagueId) ? TM.data.league(myLg.leagueId).nation : null;
    var ok = all.filter(function (cl) { return TM.data.clubRating(cl.id) >= target.overall - 4; });
    if (!ok.length) ok = all.slice().sort(function (a, b) { return TM.data.clubRating(b.id) - TM.data.clubRating(a.id); }).slice(0, 40);
    // metade das vezes o interesse vem do mesmo país (mais realista para clubes menores)
    if (myNation && Math.random() < 0.5) {
      var same = ok.filter(function (cl) { var lg = TM.data.league(cl.leagueId); return lg && lg.nation === myNation; });
      if (same.length) ok = same;
    }
    return ok;
  }
  // opts.force: garante uma proposta (usado quando o técnico está há muitos jogos sem receber nada)
  function maybeIncomingOffer(career, opts) {
    opts = opts || {};
    // jogadores na lista de transferências recebem MUITO mais propostas
    var listed = (career.transferList || []).filter(function (id) { return career.roster.indexOf(id) >= 0 && !(career.loanedIn && career.loanedIn[id]); });
    var wantListed = listed.length > 0 && Math.random() < 0.6;
    var base = opts.chance != null ? opts.chance : 0.38;
    if (!opts.force && !wantListed && Math.random() > base) return false;
    var target;
    if (wantListed) target = resolvePlayer(career, listed[Math.floor(Math.random() * listed.length)]);
    else target = pickOfferTarget(career);
    if (!target) return false;
    career.offerDrought = 0;
    var val = TM.data.marketValue(target), mult = career.money ? career.money.mult : 1;
    // Fora da janela o clube só pode demonstrar interesse em COMPRAR (fica para a
    // próxima janela); pedido de empréstimo com o mercado fechado não existe.
    // Com a janela aberta, ~1/3 dos contatos é empréstimo.
    var janela = windowOpenNow(career);
    var corteCompra = janela ? 0.66 : 1;
    var kind = opts.force ? Math.random() * 0.55 : Math.random();
    if (kind < corteCompra) {
      var buyers = offerBuyers(career, target);
      if (!buyers.length) return false;
      var buyer = buyers[Math.floor(Math.random() * buyers.length)];
      var hot = standoutScore(career, target);
      var fee = Math.max(0.05, Math.round(val * (0.8 + Math.random() * 0.6 + Math.min(0.5, hot * 0.08)) * mult * 100) / 100);   // destaque da temporada vale mais (valores em milhões, 2 casas)
      // cláusula de rescisão: clube rico pode simplesmente depositar o valor — você não pode recusar
      var clause = (career.contracts && career.contracts[target.id] && career.contracts[target.id].clause) || 0;
      if (clause > 0 && !wantListed && clause <= val * 3.2 && baseBudgetEur(TM.data.clubRating(buyer.id)) >= clause * 0.9 && TM.data.clubRating(buyer.id) >= target.overall && Math.random() < 0.35) {
        var cfee = Math.round(clause * mult * 100) / 100;
        var wants = Math.random() < 0.55 + Math.max(0, TM.data.clubRating(buyer.id) - TM.data.clubRating(career.teamId)) * 0.05;
        if (!wants) { TM.notify.push(career, { icon: "📜", title: "Tentaram pagar a cláusula", news: true, text: buyer.name + " depositou a cláusula de rescisão de " + target.name + " (" + fmtMoney(career, cfee) + "), mas o jogador recusou se transferir." }); return true; }
        career.budget += cfee; career.finc = career.finc || { prizeM: 0, spentM: 0, soldM: 0 }; career.finc.soldM += cfee;
        logDeal(career, { type: "out", kind: "clause", pid: target.id, name: target.name, pos: target.pos, ov: target.overall, fee: cfee, other: buyer.name });
        try { TM.club.onPlayerSold(career, target, cfee, buyer.id); } catch (e) {}
        try { if (TM.fin) TM.fin.onSale(career, target.id, cfee); } catch (e) {}
        career.roster = career.roster.filter(function (id) { return id !== target.id; });
        if (career.contracts) delete career.contracts[target.id];
        try { executeWorldTransfer(career, target.id, buyer.id); } catch (e) {}
        syncLineup(career);
        TM.notify.push(career, { icon: "📜", title: "Cláusula de rescisão paga", news: true, text: buyer.name + " pagou a cláusula de rescisão de " + target.name + " (" + fmtMoney(career, cfee) + "). Pela regra do contrato, o clube não pôde recusar." });
        try { if (TM.social && TM.social.marketPost) TM.social.marketPost(career, { icon: "📜", title: "Cláusula ativada", text: buyer.name + " paga a cláusula de " + target.name + ": " + fmtMoney(career, cfee) + "." }); } catch (e) {}
        return true;
      }
      TM.notify.push(career, {
        icon: "📨", title: "Proposta recebida",
        text: buyer.name + " ofereceu " + fmtMoney(career, fee) + " por " + target.name + ".",
        offer: { playerId: target.id, buyerId: buyer.id, fee: fee }
      });
    } else {
      // com o mercado fechado ninguém pode ser emprestado: nem pedem
      if (!windowOpenNow(career)) return false;
      // no máximo 2 pedidos de empréstimo esperando (3 se você listou alguém)
      var teto = (career.transferList || []).length ? 3 : 2;
      if (pedidosDeEmprestimo(career) >= teto) return false;
      // empréstimo tem alvo PRÓPRIO: reserva, garoto ou listado — nunca o titular
      target = pickLoanTarget(career);
      if (!target) return false;
      val = TM.data.marketValue(target);   // o alvo mudou: a taxa tem que ser sobre ELE
      var lbuyers = TM.data.world().clubs.filter(function (cl) {
        var r = TM.data.clubRating(cl.id);
        return cl.id !== career.teamId && r >= target.overall - 12 && r <= target.overall + 4;
      });
      if (!lbuyers.length) return false;
      var lb = lbuyers[Math.floor(Math.random() * lbuyers.length)];
      var loanFee = Math.max(0.02, Math.round(Math.max(0.1, val * 0.08) * mult * 100) / 100);
      var withOption = kind >= 0.88;
      var termYears = [0.5, 1, 1, 1.5][Math.floor(Math.random() * 4)];
      var buyPrice = withOption ? Math.max(0.05, Math.round(val * (1.1 + Math.random() * 0.4) * mult * 100) / 100) : 0;
      TM.notify.push(career, {
        icon: withOption ? "🔁" : "🔄",
        title: withOption ? "Empréstimo c/ opção" : "Pedido de empréstimo",
        text: lb.name + " quer " + target.name + " por empréstimo" + (withOption ? " com opção de compra de " + fmtMoney(career, buyPrice) : "") + " (" + loanTermLabel(termYears) + ", taxa " + fmtMoney(career, loanFee) + ").",
        loanOffer: { playerId: target.id, buyerId: lb.id, loanFee: loanFee, buyOption: withOption, buyPrice: buyPrice, termYears: termYears }
      });
    }
    return true;
  }

  // resolve uma proposta recebida (aceitar = vende; jogador pode ou não topar)
  function resolveIncomingOffer(career, note, accept) {
    var off = note.offer;
    var player = resolvePlayer(career, off.playerId);
    if (!accept) {
      TM.notify.remove(career, note.id);
      TM.notify.push(career, { icon: "🚫", title: "Proposta recusada", text: "Você recusou a proposta por " + player.name + "." });
      try { TM.club.onOfferRejected(career, player, off.fee, off.buyerId); } catch (e) {}
      return "recusada";
    }
    // o jogador decide se topa sair (clubes maiores atraem mais)
    var buyerRating = TM.data.clubRating(off.buyerId), myRating = TM.data.clubRating(career.teamId);
    var playerWants = off.forceWants != null ? !!off.forceWants : (Math.random() < 0.4 + Math.max(0, (buyerRating - myRating)) * 0.05);
    TM.notify.remove(career, note.id);
    if (playerWants) {
      career.budget += off.fee;
      career.finc = career.finc || { prizeM: 0, spentM: 0, soldM: 0 }; career.finc.soldM += off.fee;
      logDeal(career, { type: "out", kind: "sale", pid: off.playerId, name: player.name, pos: player.pos, ov: player.overall, fee: off.fee, other: TM.data.club(off.buyerId).name });
      try { TM.club.onPlayerSold(career, player, off.fee, off.buyerId); } catch (e) {}
      try { if (TM.fin) TM.fin.onSale(career, off.playerId, off.fee); } catch (e) {}
      if (career.contracts) delete career.contracts[off.playerId];
      career.roster = career.roster.filter(function (id) { return id !== off.playerId; });
      if (career.lineup) {
        career.lineup.starters = career.lineup.starters.filter(function (id) { return id !== off.playerId; });
        career.lineup.bench = career.lineup.bench.filter(function (id) { return id !== off.playerId; });
      }
      TM.notify.push(career, { icon: "✅", title: "Negócio fechado", text: "Clube e jogador aceitaram: " + player.name + " foi vendido por " + (career.money ? career.money.sym : "€") + " " + off.fee + "M." });
      return "vendido";
    } else {
      TM.notify.push(career, { icon: "🙅", title: "Jogador recusou", text: "Você aceitou, mas " + player.name + " não quis deixar o clube. Negócio cancelado." });
      return "jogador_recusou";
    }
  }

  // teto que o clube comprador está disposto a pagar (quanto mais forte/rico, mais paga)
  function buyerCeiling(career, note) {
    var off = note.offer;
    var target = resolvePlayer(career, off.playerId);
    var mult = career.money ? career.money.mult : 1;
    var val = Math.round(TM.data.marketValue(target) * mult);
    var rating = TM.data.clubRating(off.buyerId);
    var richness = 1.12 + Math.max(0, rating - 70) * 0.02; // 70→1.12, 90→1.52
    return Math.round(Math.max(off.fee, val) * richness);
  }
  // contraproposta numa proposta de compra recebida. demand em milhões (moeda da carreira)
  function counterIncomingOffer(career, note, demand) {
    var off = note.offer;
    var target = resolvePlayer(career, off.playerId);
    var buyer = TM.data.club(off.buyerId);
    if (off.finalOffer) return { status: "final", fee: off.fee, text: buyer.name + " já fez a proposta final." };
    if (demand <= off.fee) return { status: "aceita", fee: off.fee, text: "Valor já coberto pela proposta atual." };
    var ceil = buyerCeiling(career, note);
    if (demand <= ceil) {
      off.fee = demand;
      note.text = buyer.name + " aceitou pagar " + fmtMoney(career, demand) + " por " + target.name + ".";
      return { status: "aceita", fee: demand, text: buyer.name + " topou " + fmtMoney(career, demand) + "!" };
    }
    if (demand <= ceil * 1.15) {
      var meet = Math.round((demand + ceil) / 2);
      off.fee = meet; off.finalOffer = true;
      note.text = buyer.name + " subiu para " + fmtMoney(career, meet) + " por " + target.name + " (proposta final).";
      return { status: "final", fee: meet, text: buyer.name + " chegou até " + fmtMoney(career, meet) + " — é a proposta final." };
    }
    // exagero: pode fazer o clube desistir
    if (Math.random() < 0.5) {
      TM.notify.remove(career, note.id);
      return { status: "retirada", text: buyer.name + " achou o pedido abusivo e retirou o interesse." };
    }
    return { status: "recusada", fee: off.fee, text: buyer.name + " recusou e manteve a proposta de " + fmtMoney(career, off.fee) + "." };
  }

  /* ---------- empréstimos ---------- */
  // contraproposta num pedido de empréstimo recebido
  function counterLoanOffer(career, note, want) {
    // want: { loanFee, askOption (bool), buyPrice }
    var lo = note.loanOffer;
    var target = resolvePlayer(career, lo.playerId);
    var buyer = TM.data.club(lo.buyerId);
    var mult = career.money ? career.money.mult : 1;
    var val = Math.round(TM.data.marketValue(target) * mult);
    var rating = TM.data.clubRating(lo.buyerId);
    if (lo.finalOffer) return { status: "final", text: buyer.name + " já fez a proposta final." };
    var maxLoanFee = Math.round(Math.max(lo.loanFee, val * 0.15) * (1 + Math.max(0, rating - 70) * 0.015));
    var changed = false, refused = false;
    // taxa de empréstimo
    if (want.loanFee != null && want.loanFee > lo.loanFee) {
      if (want.loanFee <= maxLoanFee) { lo.loanFee = want.loanFee; changed = true; }
      else { refused = true; }
    }
    // exigir opção de compra
    if (!refused && want.askOption && !lo.buyOption) {
      if (Math.random() < 0.6) {
        lo.buyOption = true;
        lo.buyPrice = Math.max(want.buyPrice || 0, Math.round(val * 1.15));
        changed = true;
      } else { refused = true; }
    } else if (!refused && want.askOption && lo.buyOption && want.buyPrice && want.buyPrice > lo.buyPrice) {
      // pedir um preço de compra maior
      if (want.buyPrice <= Math.round(val * 1.6)) { lo.buyPrice = want.buyPrice; changed = true; }
      else { refused = true; }
    }
    // atualiza o texto do aviso
    lo && (note.text = buyer.name + " quer " + target.name + " por empréstimo" + (lo.buyOption ? " com opção de compra de " + fmtMoney(career, lo.buyPrice) : "") + " (" + loanTermLabel(lo.termYears) + ", taxa " + fmtMoney(career, lo.loanFee) + ").");
    if (refused) { lo.finalOffer = true; return { status: "final", text: buyer.name + " não aceitou melhorar mais e fez a proposta final." }; }
    if (changed) return { status: "aceita", text: buyer.name + " aceitou os novos termos." };
    return { status: "aceita", text: "Termos mantidos." };
  }

  function fmtMoney(career, v) {
    var sym = (career.money && career.money.sym) || "€", sign = v < 0 ? "-" : "", n = Math.abs(v);
    if (n >= 1) { var m = n < 10 ? Math.round(n * 10) / 10 : Math.round(n); return sign + sym + " " + m + "M"; }
    var k = Math.round(n * 1000);
    return k <= 0 ? sym + " 0" : sign + sym + " " + k + " mil";
  }
  function loanTermLabel(y) { return y === 0.5 ? "6 meses" : y === 1 ? "1 ano" : y === 1.5 ? "1 ano e meio" : "2 anos"; }

  // postura do clube dono quanto a emprestar/vender — estável por jogador (hash do id)
  function clubStance(p) {
    var squad = (p.clubId ? TM.data.clubPlayers(p.clubId) : []).slice().sort(function (a, b) { return b.overall - a.overall; });
    var rank = 20; for (var i = 0; i < squad.length; i++) { if (squad[i].id === p.id) { rank = i; break; } }
    var isKey = rank < 5, isFringe = rank >= 13;
    var young = p.age <= 21, prime = p.age >= 23 && p.age <= 31;
    var h = 2166136261, s = String(p.id);
    for (var j = 0; j < s.length; j++) { h ^= s.charCodeAt(j); h = (h * 16777619) >>> 0; }
    var r1 = (h & 1023) / 1023, r2 = ((h >>> 10) & 1023) / 1023, r3 = ((h >>> 20) & 1023) / 1023;
    var loanBase = isKey ? 0.06 : young ? 0.55 : isFringe ? 0.62 : prime ? 0.16 : 0.34;
    var willLoan = r1 < loanBase;
    var willBuyOption = willLoan && !isKey && (young ? r2 < 0.55 : r2 < 0.32);
    var willSell = r3 < (isKey ? 0.3 : isFringe ? 0.9 : 0.68);
    var priceMult = isKey ? 1.5 : rank < 9 ? 1.22 : 1.08;
    return { willLoan: willLoan, willBuyOption: willBuyOption, willSell: willSell, isKey: isKey, isFringe: isFringe, rank: rank, priceMult: priceMult };
  }

  // empréstimo de entrada (jogador que EU pego emprestado)
  function signLoan(career, p, opts) {
    career.loanedIn = career.loanedIn || {};
    if (career.roster.indexOf(p.id) < 0) career.roster.push(p.id);
    career.signedFrom[p.id] = opts.parentClubId;
    career.loanedIn[p.id] = {
      parentClubId: opts.parentClubId, buyOption: !!opts.buyOption, buyPrice: opts.buyPrice || 0,
      termYears: opts.termYears || 1, seasonsLeft: Math.max(1, Math.round(opts.termYears || 1)), wage: opts.wage || 0
    };
    career.budget -= (opts.loanFee || 0);
    career.finc = career.finc || { prizeM: 0, spentM: 0, soldM: 0 }; career.finc.spentM += (opts.loanFee || 0);
    if (!opts.noLog) logDeal(career, { type: "in", kind: opts.buyOption ? "loanBuy" : "loan", pid: p.id, name: p.name, pos: p.pos, ov: p.overall, fee: opts.loanFee || 0, other: TM.data.club(opts.parentClubId) ? TM.data.club(opts.parentClubId).name : "" });
    syncLineup(career);
  }
  function returnLoanIn(career, pid) {
    career.roster = (career.roster || []).filter(function (id) { return id !== pid; });
    delete career.signedFrom[pid];
    if (career.loanedIn) delete career.loanedIn[pid];
    if (career.lineup) {
      career.lineup.starters = career.lineup.starters.filter(function (id) { return id !== pid; });
      career.lineup.bench = career.lineup.bench.filter(function (id) { return id !== pid; });
    }
    syncLineup(career);
  }
  function exerciseLoanBuy(career, pid, price) {
    career.budget -= price;
    career.finc = career.finc || { prizeM: 0, spentM: 0, soldM: 0 }; career.finc.spentM += (price || 0);
    var bp = resolvePlayer(career, pid);
    if (bp) logDeal(career, { type: "in", kind: "buy", pid: pid, name: bp.name, pos: bp.pos, ov: bp.overall, fee: price || 0, other: "opção de compra" });
    if (career.loanedIn) delete career.loanedIn[pid]; // deixa de ser empréstimo, vira contratação
    syncLineup(career);
  }

  // empréstimo de saída (jogador MEU que eu cedo a outro clube)
  function loanOutPlayer(career, off) {
    career.loanedOut = career.loanedOut || {};
    career.budget += (off.loanFee || 0);
    career.roster = career.roster.filter(function (id) { return id !== off.playerId; });
    if (career.lineup) {
      career.lineup.starters = career.lineup.starters.filter(function (id) { return id !== off.playerId; });
      career.lineup.bench = career.lineup.bench.filter(function (id) { return id !== off.playerId; });
    }
    career.loanedOut[off.playerId] = {
      toClubId: off.buyerId, buyOption: !!off.buyOption, buyPrice: off.buyPrice || 0,
      seasonsLeft: Math.max(1, Math.round(off.termYears || 1))
    };
    syncLineup(career);
  }
  function resolveLoanOffer(career, note, accept) {
    var lo = note.loanOffer;
    var player = resolvePlayer(career, lo.playerId);
    TM.notify.remove(career, note.id);
    if (!accept) {
      // carência: ninguém volta a pedir o mesmo jogador emprestado nos próximos ~40 dias
      if (!career.loanCooldown) career.loanCooldown = {};
      career.loanCooldown[lo.playerId] = (career.currentDay || 0) + 40;
      TM.notify.push(career, { icon: "🚫", title: "Empréstimo recusado", text: "Você recusou emprestar " + (player ? player.name : "o jogador") + "." });
      return "recusada";
    }
    loanOutPlayer(career, lo);
    var club = TM.data.club(lo.buyerId);
    TM.notify.push(career, { icon: "🤝", title: "Empréstimo fechado", text: (player ? player.name : "Jogador") + " foi emprestado ao " + (club ? club.name : "clube") + (lo.buyOption ? " com opção de compra" : "") + "." });
    return "emprestado";
  }

  // processa expiração de empréstimos ao virar a temporada
  function processLoans(career) {
    if (career.loanedIn) Object.keys(career.loanedIn).forEach(function (pid) {
      var ln = career.loanedIn[pid]; ln.seasonsLeft--;
      if (ln.seasonsLeft > 0) return;
      var p = TM.data.player(pid), nm = p ? p.name : "Jogador";
      if (ln.buyOption) {
        TM.notify.push(career, { icon: "🔁", title: "Opção de compra",
          text: "O empréstimo de " + nm + " terminou. Exercer a opção de compra por " + fmtMoney(career, ln.buyPrice) + "?",
          buyOption: { pid: pid, price: ln.buyPrice } });
      } else {
        var parent = TM.data.club(ln.parentClubId);
        returnLoanIn(career, pid);
        TM.notify.push(career, { icon: "↩️", title: "Fim de empréstimo", text: nm + " retornou ao " + (parent ? parent.name : "clube de origem") + "." });
      }
    });
    if (career.loanedOut) Object.keys(career.loanedOut).forEach(function (pid) {
      var lo = career.loanedOut[pid]; lo.seasonsLeft--;
      if (lo.seasonsLeft > 0) return;
      var p = TM.data.player(pid), nm = p ? p.name : "Jogador", club = TM.data.club(lo.toClubId);
      if (lo.buyOption && Math.random() < 0.55) {
        career.budget += lo.buyPrice;
        TM.notify.push(career, { icon: "💰", title: "Opção exercida", text: (club ? club.name : "O clube") + " exerceu a opção de compra de " + nm + " por " + fmtMoney(career, lo.buyPrice) + "." });
        delete career.loanedOut[pid];
      } else {
        if (career.roster.indexOf(pid) < 0) career.roster.push(pid);
        delete career.loanedOut[pid];
        syncLineup(career);
        TM.notify.push(career, { icon: "↩️", title: "Retorno de empréstimo", text: nm + " retornou do empréstimo ao " + (club ? club.name : "clube") + "." });
      }
    });
  }

  function promoteYouth(career, youthId) {
    var yp = resolvePlayer(career, youthId);
    if (!yp || yp.age < 15) return false;
    career.youth = career.youth.filter(function (y) { return y.id !== youthId; });
    career.youthMap = null;
    // vira parte do elenco (mantém como objeto customizado, id 'y' resolve nele)
    if (!career.customPlayers) career.customPlayers = {};
    yp.youth = false;
    career.customPlayers[youthId] = yp;
    career.roster.push(youthId);
    // formado na base: é uma cria do clube (conta para status de ídolo)
    career.homegrown = career.homegrown || {}; career.homegrown[youthId] = true;
    career.tenure = career.tenure || {}; career.tenure[youthId] = 0;
    if (career.lineup) career.lineup.bench.push(youthId);
    syncLineup(career);
    return true;
  }

  // garante que TODO jogador do elenco apareça na escalação (titular ou reserva)
  // e remove da escalação quem não está mais no elenco. Corrige contratados sumidos.
  function syncLineup(career) {
    if (!career.roster) return career.lineup;
    if (!career.lineup) { career.lineup = buildBestLineup(rosterPlayers(career)); return career.lineup; }
    var lu = career.lineup;
    if (!lu.starters) lu.starters = [];
    if (!lu.bench) lu.bench = [];
    if (!lu.excluded) lu.excluded = [];   // "não relacionados": no elenco, mas fora da partida
    var inRoster = {}; career.roster.forEach(function (id) { inRoster[id] = true; });
    // remove da escalação quem saiu do elenco
    lu.starters = lu.starters.filter(function (id) { return inRoster[id]; });
    lu.bench = lu.bench.filter(function (id) { return inRoster[id]; });
    lu.excluded = lu.excluded.filter(function (id) { return inRoster[id] && lu.starters.indexOf(id) < 0; });
    var placed = {}; lu.starters.forEach(function (id) { placed[id] = true; }); lu.bench.forEach(function (id) { placed[id] = true; }); lu.excluded.forEach(function (id) { placed[id] = true; });
    // completa os 11 titulares puxando do banco, se algum saiu (e, em último caso, dos não relacionados)
    while (lu.starters.length < 11 && lu.bench.length) { lu.starters.push(lu.bench.shift()); }
    while (lu.starters.length < 11 && lu.excluded.length) { lu.starters.push(lu.excluded.shift()); }
    // adiciona ao banco qualquer jogador do elenco que ainda não esteja escalado (ex.: contratados)
    career.roster.forEach(function (id) { if (!placed[id]) { lu.bench.push(id); placed[id] = true; } });
    // ordena o banco por overall (melhores primeiro)
    lu.bench.sort(function (a, b) { var pa = resolvePlayer(career, a), pb = resolvePlayer(career, b); return (pb ? pb.overall : 0) - (pa ? pa.overall : 0); });
    return lu;
  }

  /* ---------- metas da diretoria (clube) ---------- */
  function clubRankInLeague(clubId) {
    var lg = TM.data.club(clubId).leagueId;
    var ranked = TM.data.league(lg).clubIds.slice().sort(function (a, b) { return TM.data.clubRating(b) - TM.data.clubRating(a); });
    return ranked.indexOf(clubId) + 1;
  }
  function generateObjective(clubId) {
    var rank = clubRankInLeague(clubId);
    if (rank <= 2) return { desc: "Ser campeão ou vice da liga", maxPos: 2 };
    if (rank <= 6) return { desc: "Terminar entre os 6 primeiros", maxPos: 6 };
    if (rank <= 12) return { desc: "Terminar na primeira metade (top 9)", maxPos: 9 };
    return { desc: "Não ser rebaixado (fora dos 4 últimos)", maxPos: 14 };
  }
  function currentPosition(career) {
    var st = standings(career.comps.league.table);
    return st.findIndex(function (r) { return r.id === career.teamId; }) + 1;
  }
  function evaluateObjective(career) {
    var pos = currentPosition(career);
    return { met: pos <= career.objective.maxPos, pos: pos, target: career.objective.maxPos, desc: career.objective.desc };
  }

  /* ---------- comando de seleção (junto com o clube) ---------- */
  function natRating(natId) { var sq = TM.data.nationSquad(natId).slice(0, 11); return Math.round(sq.reduce(function (s, p) { return s + p.overall; }, 0) / (sq.length || 1)); }

  /* ===== Eliminatórias: tabela de pontos por confederação ===== */
  // round-robin (método do círculo); devolve lista de rodadas [[a,b],...] (bye = null)
  function confedSchedule(ids) {
    var arr = ids.slice();
    if (arr.length % 2 === 1) arr.push(null); // folga
    var n = arr.length, rounds = [];
    for (var r = 0; r < n - 1; r++) {
      var rd = [];
      for (var i = 0; i < n / 2; i++) {
        var a = arr[i], b = arr[n - 1 - i];
        if (a != null && b != null) rd.push([a, b]);
      }
      rounds.push(rd);
      arr.splice(1, 0, arr.pop()); // rotaciona mantendo o 1º fixo
    }
    return rounds;
  }
  function emptyQualiRow(id) { return { id: id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }; }
  // resultado leve (sem simular partida cheia) p/ os jogos entre seleções da IA
  function simQuali(aId, bId) {
    var ra = natRating(aId), rb = natRating(bId), diff = (ra - rb) / 6;
    var ea = Math.max(0.2, 1.35 + diff), eb = Math.max(0.2, 1.35 - diff);
    function pois(l) { var L = Math.exp(-l), k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }
    return [Math.min(6, pois(ea)), Math.min(6, pois(eb))];
  }
  function applyQualiRow(table, a, b, ga, gb) {
    var A = table[a], B = table[b]; if (!A || !B) return;
    A.p++; B.p++; A.gf += ga; A.ga += gb; B.gf += gb; B.ga += ga;
    if (ga > gb) { A.w++; B.l++; A.pts += 3; } else if (ga < gb) { B.w++; A.l++; B.pts += 3; } else { A.d++; B.d++; A.pts++; B.pts++; }
  }
  function qualiStandings(table) {
    return Object.keys(table).map(function (k) { return table[k]; })
      .sort(function (a, b) { return b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || natRating(b.id) - natRating(a.id); });
  }
  // garante a estrutura das eliminatórias p/ o ciclo atual (reinicia a cada nova Copa)
  function ensureQuali(career) {
    if (!career.nation) return null;
    var copa = targetCopaSeason(career.season);
    var confed = confedOf(career.nation.id);
    if (career.quali && career.quali.copa === copa && career.quali.confed === confed) return career.quali;
    var ids = natsInConfed(confed);
    var table = {}; ids.forEach(function (id) { table[id] = emptyQualiRow(id); });
    career.quali = { copa: copa, confed: confed, table: table, sched: confedSchedule(ids), ptr: 0 };
    return career.quali;
  }
  // gera as 4 janelas de eliminatórias da temporada (cada janela = 1 rodada)
  function genNationWindows(natId, career) {
    var q = ensureQuali(career);
    var days = [28, 66, 104, 142];
    var windows = [];
    for (var i = 0; i < days.length; i++) {
      if (!q.sched.length) break;
      var round = q.sched[q.ptr % q.sched.length]; q.ptr++;
      // acha o adversário do usuário nesta rodada (se estiver de folga, escolhe outro par)
      var oppId = null, userPair = null;
      for (var j = 0; j < round.length; j++) {
        if (round[j][0] === natId) { oppId = round[j][1]; userPair = j; break; }
        if (round[j][1] === natId) { oppId = round[j][0]; userPair = j; break; }
      }
      if (oppId == null) {
        // usuário de folga nesta rodada: joga um amistoso-eliminatório contra o líder livre
        var others = natsInConfed(q.confed).filter(function (x) { return x !== natId; });
        oppId = others[Math.floor(Math.random() * others.length)];
      }
      var fd = days[i];
      windows.push({ friendlyDay: fd, openDay: fd - 14, deadlineDay: fd - 5, oppId: oppId, convoked: false, played: false, hs: 0, as: 0, round: round, userPair: userPair });
    }
    return windows;
  }
  // CONSERTO de saves antigos: as Eliminatórias com seleções sem time. Elas saem da tabela (as outras ficam com os pontos que têm) e as
  // rodadas que não foram jogadas ganham outro adversário, nas mesmas datas
  function consertaQuali(career) {
    var q = career.quali; if (!q || !q.table || !career.nation) return false;
    var com = {}; natsInConfed(q.confed).forEach(function (id) { com[id] = 1; }); com[career.nation.id] = 1;
    var ids = Object.keys(q.table), ficam = ids.filter(function (id) { return com[id]; });
    if (ficam.length === ids.length) return false;
    Object.keys(com).forEach(function (id) { if (ficam.indexOf(id) < 0) ficam.push(id); });
    var table = {}; ficam.forEach(function (id) { table[id] = q.table[id] || emptyQualiRow(id); });
    q.table = table; q.sched = confedSchedule(ficam); q.ptr = 0;
    var ws = career.nation.windows || [], falta = ws.filter(function (w) { return !w.played; }).length;
    if (falta) {
      var novas = genNationWindows(career.nation.id, career).slice(0, falta);
      ws.filter(function (w) { return !w.played; }).forEach(function (w, i) { var n = novas[i]; w.oppId = n.oppId; w.round = n.round; w.userPair = n.userPair; });
      q.ptr = falta;
    }
    return true;
  }
  // aplica o resultado do usuário + simula o resto da rodada na tabela
  function applyQualiResult(career, w) {
    var q = career.quali; if (!q || !w) return;
    var natId = career.nation.id;
    // jogo do usuário
    if (q.table[natId] && q.table[w.oppId]) applyQualiRow(q.table, natId, w.oppId, w.hs, w.as);
    // demais jogos da rodada (IA)
    (w.round || []).forEach(function (pair) {
      if (pair[0] === natId || pair[1] === natId) return;
      var r = simQuali(pair[0], pair[1]);
      applyQualiRow(q.table, pair[0], pair[1], r[0], r[1]);
    });
  }

  function buildNation(natId) {
    var nat = TM.data.nation(natId);
    var squad = TM.data.nationSquad(natId).map(function (p) { return p.id; }); // 23 melhores
    var players = squad.map(TM.data.player);
    return { id: natId, name: nat.name, squad: squad, lineup: buildLineup(players, "4-4-2"), tactic: "equilibrado", windows: [], wc: null, fired: false };
  }
  // seleções classificadas para a Copa (32): usa a tabela das eliminatórias da confederação
  // do usuário (real, acumulada) e o rating para as demais confederações.
  function qualifiedTeams(career) {
    var userConfed = career.quali && career.quali.copa === career.season ? career.quali.confed : confedOf(career.nation.id);
    var out = [];
    Object.keys(CONFED_SLOTS).forEach(function (code) {
      var slots = CONFED_SLOTS[code], ranked;
      if (code === userConfed && career.quali && career.quali.copa === career.season) {
        ranked = qualiStandings(career.quali.table).map(function (r) { return r.id; });
      } else {
        ranked = natsInConfed(code).sort(function (a, b) { return natRating(b) - natRating(a); });
      }
      out = out.concat(ranked.slice(0, slots));
    });
    return out;
  }
  function userQualified(career) {
    if (!career.quali || career.quali.copa !== career.season) return true; // 1ª Copa sem eliminatórias: entra
    var ranked = qualiStandings(career.quali.table).map(function (r) { return r.id; });
    var slots = CONFED_SLOTS[career.quali.confed] || 4;
    return ranked.slice(0, slots).indexOf(career.nation.id) >= 0;
  }
  // Copa do Mundo: 32 seleções classificadas, 8 grupos de 4, passam 2 → oitavas
  function buildWorldCup(natId, teams) {
    var field = (teams && teams.length ? teams.slice() : TM.data.world().nations.map(function (n) { return n.id; })).slice(0, WC_TEAMS);
    if (field.indexOf(natId) < 0) { field[field.length - 1] = natId; } // garante a seleção do usuário
    return { tour: TM.tournament.create(field, { groups: 8, perGroup: 4, advance: 2, bestThirds: 0, userId: natId }),
      openDay: 100, deadlineDay: 112, matchDays: [116, 121, 126, 132, 138, 144, 150], wcMatchNo: 0, convoked: false };
  }
  // as seleções na carreira longa: a lista de cada uma nasce com 26 nomes e eles se aposentam; sem reposição, depois de umas 12
  // temporadas havia seleção com menos de 11. A que tem menos de 23 em atividade recebe os melhores do mundo com a nacionalidade dela e, sem
  // 23 no mundo, garotos
  function completaSelecoes(career) {
    var W = TM.data.world(), falta = {}, cands = {}, n = 0;
    selecoes().forEach(function (nat) {
      var vivos = (nat.players || []).filter(function (id) { return W.playersById[id]; });
      if (vivos.length < 23) { falta[nat.id] = { nat: nat, tem: vivos }; cands[nat.id] = []; n++; }
    });
    if (!n) return;
    Object.keys(W.playersById).forEach(function (id) { var p = W.playersById[id]; if (p && cands[p.nationId] && !p.especial && (p.newgen || (p.clubId && p.clubId !== "free"))) cands[p.nationId].push(p); });
    Object.keys(falta).forEach(function (k) {
      var f = falta[k], ja = {}; f.tem.forEach(function (id) { ja[id] = 1; });
      cands[k].filter(function (p) { return !ja[p.id]; }).sort(function (a, b) { return b.overall - a.overall; }).slice(0, 26 - f.tem.length).forEach(function (p) { f.tem.push(p.id); });
      // o país que não tem 23 no mundo (o Egito, Montenegro): garotos que jogam fora das ligas do jogo, um pouco abaixo da seleção de agora
      var time = f.tem.map(TM.data.player), nivel = time.reduce(function (s, p) { return s + p.overall; }, 0) / (time.length || 1) || 60;
      while (time.length < 23) {
        var pos = [["GK", 3], ["DF", 8], ["MF", 8], ["FW", 6]].sort(function (a, b) { return conta(a) - conta(b); })[0][0], ng = makeNewgen(career, null, pos, f.nat.id);
        ng.age = 18 + Math.floor(Math.random() * 6); ng.overall = Math.max(45, Math.round(nivel - 4 - Math.random() * 8)); ng.potential = Math.min(92, Math.max(ng.overall + 2, Math.round(nivel + Math.random() * 6))); ng.attrs = youthAttrs(ng.overall, pos);
        ng.pos2 = TM.data.randomSpecificPos(pos); career.newgens = career.newgens || {}; career.newgens[ng.id] = ng; W.playersById[ng.id] = ng; time.push(ng); f.tem.push(ng.id);
      }
      function conta(q) { return time.filter(function (p) { return p.pos === q[0]; }).length / q[1]; }
      f.nat.players = f.tem;
    });
  }
  // a lista do usuário: quem se aposentou sai (ocupava uma das 23 vagas e não dava para tirar) e a comissão chama os melhores no lugar
  function renovaConvocados(career) {
    var n = career.nation; if (!n) return;
    var vivos = (n.squad || []).filter(function (id) { return TM.data.player(id); });
    if (vivos.length === (n.squad || []).length && vivos.length >= 18) return;
    TM.data.nationSquad(n.id).forEach(function (p) { if (vivos.length < 23 && vivos.indexOf(p.id) < 0) vivos.push(p.id); });
    n.squad = vivos;
    var lu = n.lineup || {};
    if (!(lu.starters || []).length || lu.starters.length < 11 || lu.starters.some(function (id) { return vivos.indexOf(id) < 0; })) {
      n.lineup = buildLineup(vivos.map(TM.data.player), lu.formation || "4-4-2");
    }
  }
  // define o "calendário" da seleção na temporada: Copa do Mundo (ano da Copa) ou eliminatórias
  function setupNationSeason(career) {
    if (!career.nation) return;
    renovaConvocados(career);
    career.nation.eliminated = false;
    if (career.season % 4 === 1) {
      // ano da Copa: só disputa se tiver se classificado nas eliminatórias
      if (userQualified(career)) {
        career.nation.wc = buildWorldCup(career.nation.id, qualifiedTeams(career));
        career.nation.windows = [];
      } else {
        career.nation.wc = null; career.nation.windows = []; career.nation.eliminated = true;
        TM.notify.push(career, { icon: "😞", title: "Fora da Copa do Mundo", text: career.nation.name + " não se classificou nas Eliminatórias. Nesta temporada não há Copa para a seleção — foco nas próximas Eliminatórias." });
      }
    } else {
      career.nation.wc = null; career.nation.windows = genNationWindows(career.nation.id, career);
    }
  }
  function nationNextWindow(career) {
    if (!career.nation) return null;
    for (var i = 0; i < career.nation.windows.length; i++) if (!career.nation.windows[i].played) return career.nation.windows[i];
    return null;
  }
  // o que a seleção ainda tem nesta temporada: { dia, convocar (a lista ainda não foi), wc } ou null. As datas dela são fixas (a
  // final da Copa no dia 150, a última rodada das Eliminatórias no 142) e os dias andam com os jogos do clube: na Suíça e no
  // Paraguai (22 rodadas) a temporada do clube acaba no dia 112, antes da estreia na Copa. A tela do fim da temporada e a da
  // seleção oferecem avançar até lá
  function nationNextDay(career) {
    var n = career.nation;
    if (!n || n.fired) return null;
    if (n.wc) {
      var wc = n.wc, t = wc.tour;
      if (!wc.convoked) return { dia: wc.openDay, convocar: true, wc: true };
      if (TM.tournament.isDone(t) || !t.aliveUser || wc.matchDays[wc.wcMatchNo] == null) return null;
      return { dia: wc.matchDays[wc.wcMatchNo], convocar: false, wc: true };
    }
    var w = nationNextWindow(career);
    return w ? { dia: w.convoked ? w.friendlyDay : w.openDay, convocar: !w.convoked, wc: false } : null;
  }
  // assume a seleção com a temporada andando: as datas que já passaram são da comissão (a rodada das Eliminatórias sai pela força; a
  // lista da Copa, também). Sem isto, quem aceitava o convite depois do primeiro prazo era demitido da seleção na mesma hora
  function alcancaSelecao(career) {
    var n = career.nation, d = career.currentDay || 0; if (!n) return;
    if (n.wc) { if (!n.wc.convoked && d > n.wc.deadlineDay) n.wc.convoked = true; return; }
    (n.windows || []).forEach(function (w) {
      if (w.played || d <= w.deadlineDay) return;
      var r = simQuali(n.id, w.oppId); w.convoked = true; w.played = true; w.hs = r[0]; w.as = r[1];
      applyQualiResult(career, w);
    });
  }
  function acceptNation(career, natId) {
    career.nation = buildNation(natId); setupNationSeason(career); alcancaSelecao(career);
    return career.nation;
  }
  function checkNationDeadlines(career) {
    if (!career.nation || career.nation.fired) return;
    var wc = career.nation.wc;
    if (wc) {
      if (!wc.convoked && career.currentDay > wc.deadlineDay) {
        var nmc = career.nation.name;
        if (career.noSack) {
          // estabilidade: a federação convoca por você em vez de demitir
          wc.convoked = true;
          TM.notify.push(career, { icon: "📋", title: "Convocação feita pela comissão", text: "Você perdeu o prazo, mas a comissão técnica enviou a lista de " + nmc + " no seu lugar. Dá para ajustar a escalação antes do jogo." });
          return;
        }
        career.nation = null;
        TM.notify.push(career, { icon: "🚫", title: "Demitido da seleção", text: "Você não convocou " + nmc + " para a Copa do Mundo a tempo. Perdeu o cargo na seleção e segue apenas no clube." });
      }
      return;
    }
    var w = nationNextWindow(career);
    if (w && !w.convoked && career.currentDay > w.deadlineDay) {
      var nm = career.nation.name;
      if (career.noSack) {
        w.convoked = true;
        TM.notify.push(career, { icon: "📋", title: "Convocação feita pela comissão", text: "Você perdeu o prazo, mas a comissão técnica enviou a lista de " + nm + " no seu lugar." });
        return;
      }
      career.nation = null;
      TM.notify.push(career, { icon: "🚫", title: "Demitido da seleção", text: "Você não enviou a convocação de " + nm + " a tempo. Perdeu o cargo na seleção e segue apenas no clube." });
    }
  }
  // contexto do torneio da Copa do Mundo: sim entre duas seleções + rating
  function wcTeam(career, natId) {
    return natId === career.nation.id ? nationTeam(career) : oppNationTeam(natId);
  }
  function wcContext(career) {
    return {
      sim: function (aId, bId) { return TM.engine.simulate(wcTeam(career, aId), wcTeam(career, bId), { realism: realism(), neutral: true }); },
      rating: function (id) { return natRating(id); }
    };
  }
  // avança a Copa do Mundo simulando todos os jogos até o próximo da seleção do usuário (ou fim)
  function advanceWorldCup(career) {
    var wc = career.nation.wc;
    return TM.tournament.nextUserMatch(wc.tour, wcContext(career));
  }
  // (penWinnerId: o vencedor dos pênaltis do 3D — item 37 do GOLAÇO —; sem ele, o torneio sorteia como sempre)
  function applyWorldCupResult(career, hs, as, penWinnerId) {
    var wc = career.nation.wc;
    TM.tournament.applyUserMatch(wc.tour, hs, as, wcContext(career), penWinnerId || undefined);
    wc.wcMatchNo++;
    // o título da Copa fica no currículo do treinador (uma vez): antes só a tela da seleção dizia, e sumia na temporada seguinte
    if (wc.tour.championId === career.nation.id && !wc.titulo) {
      wc.titulo = true;
      career.natTitles = career.natTitles || []; career.natTitles.push({ season: career.season, nationId: career.nation.id, name: career.nation.name });
      if (career.nation.job) career.nation.job.titles = (career.nation.job.titles || 0) + 1;
    }
  }
  // rótulo da próxima partida da Copa (grupo/mata-mata) sem mutar o torneio
  function wcRoundLabel(career, m) {
    if (!m || m.end) return "";
    if (m.phase === "group") return (m.liga ? "Fase de Liga · Rodada " : "Fase de Grupos · Rodada ") + (m.groupRound + 1);
    return m.faseNome || TM.tournament.koTitle(m.round);
  }
  // status resumido da seleção para o botão de troca no hub (não muta estado)
  function nationPending(career) {
    if (!career.nation) return null;
    var n = career.nation;
    if (n.wc) {
      var wc = n.wc;
      if (!wc.convoked) return { wc: true, needConvoke: career.currentDay >= wc.openDay, readyMatch: false };
      var done = TM.tournament.isDone(wc.tour), alive = wc.tour.aliveUser, md = wc.matchDays[wc.wcMatchNo];
      return { wc: true, needConvoke: false, readyMatch: !done && alive && md != null && career.currentDay >= md };
    }
    var w = nationNextWindow(career);
    return { wc: false,
      needConvoke: !!(w && !w.convoked && career.currentDay >= w.openDay),
      readyMatch: !!(w && w.convoked && !w.played && career.currentDay >= w.friendlyDay) };
  }
  function nationSquadPlayers(career) { return career.nation.squad.map(TM.data.player).filter(Boolean); }
  function nationTeam(career) {
    var nat = TM.data.nation(career.nation.id), lu = career.nation.lineup;
    // aplica a posição (livre/arrastada ou da formação) ao titular — ajusta overall se fora de posição
    var xi = lu.starters.map(function (id, i) { var p = TM.data.player(id); return p ? adjustForSlot(p, slotForLineup(lu, i)) : null; }).filter(Boolean);
    var inxi = {}; xi.forEach(function (p) { inxi[p.id] = 1; });
    var rest = career.nation.squad.map(TM.data.player).filter(function (p) { return p && !inxi[p.id]; });
    return { id: nat.id, name: nat.name, players: xi.concat(rest), nation: nat, formation: lu.formation,
             posicoes: lu.pos ? JSON.parse(JSON.stringify(lu.pos)) : null };
  }
  function oppNationTeam(natId) { var n = TM.data.nation(natId); return { id: n.id, name: n.name, players: TM.data.nationSquad(natId), nation: n }; }

  // convite de seleção (se foi bem e ainda não comanda nenhuma)
  function maybeNationInvite(career) {
    if (career.nation) return;
    // pediu demissão: a federação (e as outras) deixam você esfriar um tempo
    if (career.natCooldown && (career.season || 1) < career.natCooldown) return;
    var last = career.honours[career.honours.length - 1];
    if (!last) return;
    var good = last.leagueChampion || last.cupChampion || last.contChampion || last.leaguePos <= 3;
    if (!good || Math.random() > 0.6) return;
    var nat = TM.data.nationByName(TM.data.league(career.leagueId).nation);
    if (!nat || selecoes().indexOf(nat) < 0) return;
    TM.notify.push(career, { icon: "🌍", title: "Convite de seleção", text: "A seleção de " + nat.name + " quer você como treinador! Responda em Avisos.", nationInvite: nat.id });
  }

  // evolução de 1 jogador por temporada, conforme a idade:
  // 14-29 ainda sobe rumo ao potencial | 30-33 quase não mexe (só cai devagar) | 34+ só cai
  function evoFactor() {
    try { var r = TM.storage.settings().evoRate; return r === "rapida" ? 1.4 : r === "demorada" ? 0.65 : 1; } catch (e) { return 1; }
  }
  function ageWorldPlayer(p) {
    p.age = (p.age || 25) + 1;
    var pot = p.potential || p.overall, a = p.age;
    if (a <= 29) {
      if (p.overall < pot) {
        var ch = a <= 20 ? 0.85 : a <= 23 ? 0.65 : a <= 26 ? 0.45 : 0.28;
        ch = Math.max(0.06, Math.min(0.95, ch * evoFactor()));   // taxa de evolução (config), sem exageros
        if (Math.random() < ch) p.overall = Math.min(pot, p.overall + 1);
        // evolução rápida pode dar +2 num salto para os bem jovens (raro, limitado)
        if (a <= 19 && evoFactor() > 1.2 && Math.random() < 0.10) p.overall = Math.min(pot, p.overall + 1);
      }
    } else if (a <= 33) {
      if (Math.random() < 0.25) p.overall = Math.max(45, p.overall - 1);
    } else {
      p.overall = Math.max(45, p.overall - (a >= 37 ? 2 : 1));
    }
  }
  // envelhece TODO o mundo uma temporada e guarda o estado na carreira (persiste no save)
  function ageWorld(career) {
    var pb = TM.data.world().playersById;
    career.worldEvo = career.worldEvo || {};
    Object.keys(pb).forEach(function (id) {
      ageWorldPlayer(pb[id]);
      career.worldEvo[id] = { age: pb[id].age, overall: pb[id].overall };
    });
  }
  // reaplica o envelhecimento guardado (ao recarregar a carreira, o mundo é regerado do zero)
  function applyWorldEvo(career) {
    if (!career || !career.worldEvo) return;
    var pb = TM.data.world().playersById;
    Object.keys(career.worldEvo).forEach(function (id) {
      var p = pb[id], e = career.worldEvo[id];
      if (p) { var dlt = (e.overall || p.overall) - p.overall; p.age = e.age; p.overall = e.overall; if (dlt) shiftAttrs(p, dlt); }
    });
  }
  // move todos os atributos junto com o overall (para a evolução valer dentro do motor da partida)
  function shiftAttrs(p, delta) {
    if (!p || !p.attrs || !delta) return;
    Object.keys(p.attrs).forEach(function (k) { if (typeof p.attrs[k] === "number") p.attrs[k] = Math.max(1, Math.min(99, p.attrs[k] + delta)); });
  }
  // aplica +1/-1 no overall de um jogador do elenco e persiste (mundo regenera do zero ao recarregar)
  function shiftOverall(career, p, delta) {
    if (!p || !delta) return;
    p.overall = Math.max(40, Math.min(99, p.overall + delta));
    shiftAttrs(p, delta);
    if (p.id && p.id[0] !== "y") { career.worldEvo = career.worldEvo || {}; career.worldEvo[p.id] = { age: p.age, overall: p.overall }; }
  }
  /* ---------- DESENVOLVIMENTO DIÁRIO do elenco (todo mundo evolui: titular, reserva e base) ----------
     Cada dia acumula progresso conforme idade x potencial (jovens sobem, veteranos caem). Quem joga evolui um pouco
     mais rápido, mas o reserva também evolui. Ao fechar 100 pontos, +1 no overall (ou -1 quando cai). */
  var DEV_STEP = 100;
  function devRate(career, p) {
    var a = p.age || 25, pot = p.potential || (p.overall + (a <= 21 ? 6 : a <= 24 ? 3 : 0)), gap = pot - p.overall;
    var r;
    if (a <= 20) r = 1.5; else if (a <= 23) r = 1.1; else if (a <= 26) r = 0.7; else if (a <= 29) r = 0.35;
    else if (a <= 31) r = 0; else if (a <= 33) r = -0.35; else r = -0.7;
    if (r > 0 && gap <= 0) r = 0.05;                                   // já chegou no potencial: quase parado
    if (r > 0) r *= Math.min(1.4, 0.6 + gap * 0.08);                   // muito longe do potencial = sobe mais rápido
    var starters = (career.lineup && career.lineup.starters) || [];
    if (r > 0) r *= starters.indexOf(p.id) >= 0 ? 1.3 : 0.85;          // titular acelera; reserva também evolui
    if (career.injuries && career.injuries[p.id]) r *= 0.5;            // lesionado evolui devagar
    return r * evoFactor();
  }
  function tickDevelopment(career, days) {
    if (!days || days <= 0) return;
    career.dev = career.dev || {};
    var ups = [], downs = [], seen = {};
    // elenco principal + categorias de base (a base evolui um pouco mais devagar, sem jogar no profissional)
    var list = rosterPlayers(career).map(function (p) { return { p: p, k: 1 }; })
      .concat((career.youth || []).map(function (y) { return { p: y, k: 0.8 }; }));
    list.forEach(function (it) {
      var p = it.p; if (!p || !p.id || seen[p.id]) return; seen[p.id] = 1;
      var r = devRate(career, p) * it.k; if (!r) return;
      var cur = (career.dev[p.id] || 0) + r * days * (0.75 + Math.random() * 0.5);
      if (cur >= DEV_STEP) { cur -= DEV_STEP; var was = p.overall; shiftOverall(career, p, 1); if (p.overall !== was) ups.push(p.name + " (" + was + "→" + p.overall + ")"); }
      else if (cur <= -DEV_STEP) { cur += DEV_STEP; var was2 = p.overall; shiftOverall(career, p, -1); if (p.overall !== was2) downs.push(p.name + " (" + was2 + "→" + p.overall + ")"); }
      career.dev[p.id] = cur;
    });
    if (ups.length || downs.length) {
      var parts = [];
      if (ups.length) parts.push("📈 " + ups.slice(0, 5).join(", ") + (ups.length > 5 ? " e +" + (ups.length - 5) : ""));
      if (downs.length) parts.push("📉 " + downs.slice(0, 4).join(", ") + (downs.length > 4 ? " e +" + (downs.length - 4) : ""));
      TM.notify.push(career, { icon: "📈", title: "Evolução do elenco", news: true, text: parts.join(" · ") + ". Jovens sobem rumo ao potencial; veteranos caem aos poucos. Quem joga evolui mais rápido, mas o reserva também evolui." });
    }
  }

  /* ---------- REGENERAÇÃO: aposentadorias + newgens (joias com potencial oculto) ---------- */
  function makeNewgen(career, clubId, pos, natId) {
    var club = TM.data.club(clubId), nat = natId && TM.data.nation(natId);   // (o garoto de outro país, ou sem clube: retireAndRegen e completaSelecoes)
    var culture = nat ? nat.culture : TM.data.cultureOfLeague(club.leagueId);
    nat = nat || TM.data.nationByName(TM.data.league(club.leagueId).nation) || TM.data.world().nations[0];
    career.newgenSeq = (career.newgenSeq || 0) + 1;
    var id = "ng" + (career.season || 1) + "-" + career.newgenSeq + "-" + (clubId || nat.id);
    var age = 16 + Math.floor(Math.random() * 3);   // 16-18
    var ov = 46 + Math.floor(Math.random() * 15);   // 46-60
    var jewel = Math.random() < 0.07;               // ~7% joia rara
    var pot = jewel ? Math.min(94, ov + 24 + Math.floor(Math.random() * 11))
                    : Math.min(87, ov + 6 + Math.floor(Math.random() * 20));
    return {
      id: id, name: TM.data.randomName(culture), clubId: clubId, pos: pos, pos2: TM.data.randomSpecificPos(pos),
      age: age, overall: ov, potential: pot, attrs: youthAttrs(ov, pos),
      nationId: nat.id, nationName: nat.name, height: 168 + Math.floor(Math.random() * 25),
      weight: 60 + Math.floor(Math.random() * 24), newgen: true, hiddenPot: true, jewel: jewel
    };
  }
  // no fim da temporada: veteranos se aposentam e um garoto da base surge no lugar (mundo estável)
  function retireAndRegen(career) {
    var W = TM.data.world(), pb = W.playersById;
    career.retired = career.retired || {};
    career.newgens = career.newgens || {};
    var userRetired = [], stars = [];
    // o garoto que entra é do país do clube; se quem para é de um país com poucos jogadores no mundo (e com seleção), o garoto é de lá:
    // sem isto a Bósnia, o Mali e a Croácia ficavam com 11 a 15 jogadores depois de 14 temporadas
    var doPais = {}; selecoes().forEach(function (n) { doPais[n.id] = 0; });
    Object.keys(pb).forEach(function (id) { var p = pb[id]; if (p && doPais[p.nationId] != null) doPais[p.nationId]++; });
    Object.keys(pb).forEach(function (id) {
      if (career.retired[id]) return;
      var p = pb[id]; if (!p) return;
      var a = p.age || 25;
      var chance = a >= 40 ? 1 : a >= 38 ? 0.6 : a >= 36 ? 0.32 : a >= 34 ? 0.11 : 0;
      if (p.pos === "GK") chance *= 0.7;   // goleiros duram mais
      if (chance <= 0 || Math.random() >= chance) return;
      career.retired[id] = true;
      if (career.worldEvo) delete career.worldEvo[id];
      var clubId = p.clubId, cl = clubId && TM.data.club(clubId);
      if (cl) {
        var ng = makeNewgen(career, clubId, p.pos || "MF", doPais[p.nationId] < 60 ? p.nationId : null);
        if (doPais[p.nationId] != null) doPais[p.nationId]--;
        if (doPais[ng.nationId] != null) doPais[ng.nationId]++;
        career.newgens[ng.id] = ng; pb[ng.id] = ng;
        if (cl.playerIds.indexOf(ng.id) < 0) cl.playerIds.push(ng.id);
        cl.playerIds = cl.playerIds.filter(function (x) { return x !== id; });
      }
      delete pb[id];
      if (career.roster.indexOf(id) >= 0) { career.roster = career.roster.filter(function (x) { return x !== id; }); userRetired.push(p.name); }
      else if ((p.overall || 0) >= 84) stars.push(p);
    });
    syncLineup(career);
    if (userRetired.length) {
      TM.notify.push(career, { icon: "👋", title: "Aposentadoria no elenco", news: true,
        text: userRetired.join(", ") + (userRetired.length > 1 ? " penduraram as chuteiras — garotos da base assumem as vagas." : " pendurou as chuteiras. Um garoto da base assume a vaga.") });
    }
    stars.sort(function (a, b) { return b.overall - a.overall; });
    stars.slice(0, 4).forEach(function (p) {
      TM.notify.push(career, { icon: "🎖️", title: "Craque se aposenta", news: true,
        text: p.name + " (" + TM.data.posLabel(p) + ", overall " + p.overall + ") encerrou a carreira aos " + p.age + " anos." });
    });
  }
  // ao recarregar: remove aposentados do mundo regenerado e reinjeta os newgens
  function applyRegen(career) {
    if (!career) return;
    var pb = TM.data.world().playersById;
    if (career.retired) Object.keys(career.retired).forEach(function (id) {
      var p = pb[id];
      if (p && p.clubId && TM.data.club(p.clubId)) { var cl = TM.data.club(p.clubId); cl.playerIds = cl.playerIds.filter(function (x) { return x !== id; }); }
      delete pb[id];
    });
    if (career.newgens) Object.keys(career.newgens).forEach(function (id) {
      var ng = career.newgens[id]; if (!ng) return;
      pb[id] = ng;
      var cl = ng.clubId && TM.data.club(ng.clubId);
      if (cl && cl.playerIds.indexOf(id) < 0) cl.playerIds.push(id);
    });
  }

  /* ---------- janelas de transferências ---------- */
  // offset (em dias a partir de 10/ago) para uma data (mês 1-12, dia) dentro da temporada
  function offsetOfDate(career, month1, day) {
    for (var o = 0; o < 330; o++) { var dt = dateOf(career, o); if (dt.m === month1 && dt.d === day) return o; }
    return -1;
  }
  function buildWindows(career) {
    // As datas reais (01/out e 04/jan–28/fev) só fazem sentido no calendário
    // europeu, que começa em agosto. Numa liga que começa em janeiro (Brasil,
    // EUA, Japão) o 04/01 não existe dentro da temporada — virava openDay -1 —
    // e o 01/out caía no fim do ano, deixando a "janela de verão" aberta por
    // mais de 8 meses. Aí o mercado nunca fechava e não havia dia da virada.
    var ab = offsetOfDate(career, 10, 1);
    var iA = offsetOfDate(career, 1, 4), iB = offsetOfDate(career, 2, 28);
    var euro = ab > 20 && ab <= 90 && iA > ab && iB > iA;
    career.windows = euro ? [
      { name: "Janela de Verão", openDay: 0, closeDay: ab, openedNotified: true, closedNotified: false },
      { name: "Janela de Inverno", openDay: iA, closeDay: iB, openedNotified: false, closedNotified: false }
    ] : [
      { name: "Primeira janela", openDay: 0, closeDay: 52, openedNotified: true, closedNotified: false },
      { name: "Janela do meio do ano", openDay: 150, closeDay: 195, openedNotified: false, closedNotified: false }
    ];
  }
  // conserta carreiras salvas com as janelas quebradas (openDay negativo ou
  // janela de mais de 100 dias)
  function windowsOk(career) {
    var ws = career.windows;
    if (!ws || ws.length < 2) return false;
    return !ws.some(function (w) { return w.openDay < 0 || (w.closeDay - w.openDay) > 100 || w.closeDay <= w.openDay; });
  }
  // negócio já acertado por outro clube, esperando a janela abrir
  function pendingDealFor(career, pid) {
    if (!career || !career.pendingWorldDeals) return null;
    for (var i = 0; i < career.pendingWorldDeals.length; i++) {
      if (career.pendingWorldDeals[i].pid === pid) return career.pendingWorldDeals[i];
    }
    return null;
  }
  function windowOpenNow(career) {
    var d = career.currentDay || 0;
    return (career.windows || []).some(function (w) { return d >= w.openDay && d < w.closeDay; });
  }
  function currentWindow(career) {
    var d = career.currentDay || 0;
    return (career.windows || []).filter(function (w) { return d >= w.openDay && d < w.closeDay; })[0] || null;
  }
  function nextWindowOpenDay(career) {
    var d = career.currentDay || 0, best = null;
    (career.windows || []).forEach(function (w) { if (w.openDay > d && (best == null || w.openDay < best)) best = w.openDay; });
    return best;
  }

  /* ---------- mover jogadores no mundo (transferências da IA) ---------- */
  function moveWorldPlayer(pid, toClubId) {
    var W = TM.data.world(); var p = W.playersById[pid]; if (!p) return false;
    var fromId = p.clubId; if (fromId === toClubId) return false;
    var oc = TM.data.club(fromId), nc = TM.data.club(toClubId);
    if (!nc) return false;
    if (oc && oc.playerIds) oc.playerIds = oc.playerIds.filter(function (x) { return x !== pid; });
    // se era agente livre, sai do mercado de livres (também ao reaplicar no recarregamento)
    if (p.freeAgent || fromId === "free") {
      if (W.freeAgents) W.freeAgents = W.freeAgents.filter(function (x) { return x !== pid; });
      p.freeAgent = false;
    }
    if (nc.playerIds.indexOf(pid) < 0) nc.playerIds.push(pid);
    p.clubId = toClubId;
    return true;
  }
  function executeWorldTransfer(career, pid, toClubId) {
    if (moveWorldPlayer(pid, toClubId)) { career.worldTransfers = career.worldTransfers || {}; career.worldTransfers[pid] = toClubId; return true; }
    return false;
  }
  function applyWorldTransfers(career) {
    if (!career || !career.worldTransfers) return;
    Object.keys(career.worldTransfers).forEach(function (pid) { moveWorldPlayer(pid, career.worldTransfers[pid]); });
  }
  // encontra um negócio plausível: comprador que pode pagar, vendedor que topa liberar (raramente um craque)
  // grupo de posição (GK/DF/MF/FW) e efetivo ideal por grupo — usado para contratação por necessidade
  var POS_TARGET = { GK: 3, DF: 8, MF: 8, FW: 5 };
  function posGroup(p) { var g = p.pos || "MF"; return (g === "GK" || g === "DF" || g === "MF" || g === "FW") ? g : "MF"; }
  // retorna a posição em que o clube está mais carente (poucos jogadores ou fracos), ou null
  function squadNeed(clubId) {
    var squad = TM.data.clubPlayers(clubId);
    var cnt = { GK: 0, DF: 0, MF: 0, FW: 0 }, best = { GK: 0, DF: 0, MF: 0, FW: 0 };
    squad.forEach(function (p) { var g = posGroup(p); cnt[g]++; if (p.overall > best[g]) best[g] = p.overall; });
    var clubRat = TM.data.clubRating(clubId), needs = [];
    ["GK", "DF", "MF", "FW"].forEach(function (g) {
      var deficit = POS_TARGET[g] - cnt[g];               // falta gente nesse setor?
      var weak = best[g] < clubRat - 3;                   // ou o melhor do setor é fraco pro nível do clube
      if (deficit > 0 || weak) needs.push({ g: g, score: deficit * 2 + (weak ? 2 : 0) });
    });
    if (!needs.length) return null;
    needs.sort(function (a, b) { return b.score - a.score; });
    return needs[0].g;
  }
  function findAiDeal(career) {
    var clubs = TM.data.world().clubs.filter(function (cl) { return cl.id !== career.teamId; });
    if (clubs.length < 4) return null;
    var buyer = clubs[Math.floor(Math.random() * clubs.length)];
    var buyerRating = TM.data.clubRating(buyer.id), buyerBudget = baseBudgetEur(buyerRating);
    var need = squadNeed(buyer.id);                        // posição carente do comprador
    for (var t = 0; t < 28; t++) {
      var sc = clubs[Math.floor(Math.random() * clubs.length)];
      if (sc.id === buyer.id) continue;
      var squad = TM.data.clubPlayers(sc.id);
      if (squad.length < 15) continue;
      var startIdx = Math.random() < 0.88 ? 2 : 0;         // na maioria das vezes preserva as 2 estrelas do clube
      var pool = squad.slice(startIdx).filter(function (p) {
        return career.roster.indexOf(p.id) < 0
          && !(career.loanedIn && career.loanedIn[p.id]) && !(career.loanedOut && career.loanedOut[p.id])
          && !(career.worldTransfers && career.worldTransfers[p.id])
          && !pendingDealFor(career, p.id)
          && !(career.pendingArrivals || []).some(function (a) { return a.pid === p.id; });
      });
      // contratação por necessidade: nas primeiras tentativas exige a posição carente do comprador
      if (need && t < 20) { var np = pool.filter(function (p) { return posGroup(p) === need; }); if (np.length) pool = np; else continue; }
      if (!pool.length) continue;
      var target = pool[Math.floor(Math.random() * pool.length)];
      var val = TM.data.marketValue(target), sellRating = TM.data.clubRating(sc.id);
      if (val > buyerBudget) continue;                      // comprador precisa ter caixa
      if (buyerRating < target.overall - 5) continue;       // clube fraco não atrai jogador melhor
      if (target.overall >= 80 && buyerRating < sellRating - 4) continue; // estrela não desce para clube bem pior
      // rivalidade: jogador dificilmente troca direto entre rivais (~92% das vezes recusa)
      if (rivalryOn() && TM.data.areRivals(sc.id, buyer.id) && Math.random() < 0.985) continue;
      return { pid: target.id, name: target.name, ov: target.overall, fromId: sc.id, fromName: sc.name, toId: buyer.id, toName: buyer.name, val: Math.round(val), need: need && posGroup(target) === need };
    }
    return null;
  }
  // CRISE FINANCEIRA de um clube da IA: é obrigado a vender seu craque para um clube rico
  function findFireSaleDeal(career) {
    var clubs = TM.data.world().clubs.filter(function (cl) { return cl.id !== career.teamId; });
    if (clubs.length < 6) return null;
    // clube pequeno/médio em apuros (rating mais baixo tem mais chance de crise)
    var seller = null;
    for (var s = 0; s < 20; s++) {
      var cand = clubs[Math.floor(Math.random() * clubs.length)];
      var r = TM.data.clubRating(cand.id);
      if (r <= 82 && Math.random() < 0.7) { seller = cand; break; }
    }
    if (!seller) return null;
    var squad = TM.data.clubPlayers(seller.id).filter(function (p) {
      return career.roster.indexOf(p.id) < 0 && !(career.worldTransfers && career.worldTransfers[p.id]);
    });
    if (squad.length < 12) return null;
    var star = squad[0];                                   // o craque do clube
    if (!star || star.overall < 76) return null;
    var val = TM.data.marketValue(star), sellRating = TM.data.clubRating(seller.id);
    // comprador rico que se encaixa
    var buyers = clubs.filter(function (cl) {
      return cl.id !== seller.id && TM.data.clubRating(cl.id) >= sellRating && baseBudgetEur(TM.data.clubRating(cl.id)) >= val * 0.8
        && !(rivalryOn() && TM.data.areRivals(cl.id, seller.id));
    });
    if (!buyers.length) return null;
    var buyer = buyers[Math.floor(Math.random() * buyers.length)];
    return { pid: star.id, name: star.name, ov: star.overall, fromId: seller.id, fromName: seller.name, toId: buyer.id, toName: buyer.name, val: Math.round(val * 0.85), fireSale: true };
  }
  // um clube da IA contrata um jogador que está livre no mercado (sem clube)
  function findAiFreeAgentDeal(career) {
    var W = TM.data.world();
    var fas = (W.freeAgents || []).map(function (id) { return W.playersById[id]; }).filter(function (p) {
      return p && p.freeAgent && career.roster.indexOf(p.id) < 0 && !(career.worldTransfers && career.worldTransfers[p.id]);
    });
    if (!fas.length) return null;
    var target = fas[Math.floor(Math.random() * fas.length)];
    // clubes que fazem sentido para o nível do jogador (não o do usuário)
    var clubs = W.clubs.filter(function (cl) { return cl.id !== career.teamId && TM.data.clubRating(cl.id) >= target.overall - 4; });
    if (!clubs.length) return null;
    var buyer = clubs[Math.floor(Math.random() * clubs.length)];
    return { pid: target.id, name: target.name, ov: target.overall, fromId: "free", fromName: "sem clube", toId: buyer.id, toName: buyer.name, val: 0, free: true };
  }
  // registra uma transferência concluída no "mercado da bola" (mostrado no painel direito do hub no PC)
  function recordMarketMove(career, deal, kind) {
    try {
      career.marketFeed = career.marketFeed || [];
      // valor preciso (o deal.val da IA é arredondado p/ inteiro e zera contratações baratas)
      var val = deal.val || 0;
      if (kind !== "free") {
        try { var p = TM.data.world().playersById[deal.pid]; if (p) val = TM.data.marketValue(p); } catch (e) {}
        if (!val) val = deal.val || 0;
      } else { val = 0; }
      career.marketFeed.unshift({
        name: deal.name, ov: deal.ov, pid: deal.pid,
        fromId: deal.fromId, fromName: deal.fromName,
        toId: deal.toId, toName: deal.toName,
        val: val, kind: kind, day: career.currentDay || 0, season: career.season || 1
      });
      if (career.marketFeed.length > 120) career.marketFeed.length = 120;
    } catch (e) {}
  }
  function freeAgentNews(career, deal) {
    recordMarketMove(career, deal, "free");
    var onShort = (career.shortlist || []).indexOf(deal.pid) >= 0;
    if (onShort) {
      TM.notify.push(career, { icon: "⭐", title: "Alvo da Central assinou", news: true,
        text: "Perdeu a corrida: o " + deal.toName + " contratou " + deal.name + " (" + deal.ov + "), que estava livre e era um dos seus alvos na Central." });
    } else {
      TM.notify.push(career, { icon: "✍️", title: "Livre no mercado assinou", news: true,
        text: deal.toName + " acertou com " + deal.name + " (" + deal.ov + "), que estava sem clube. Contratação a custo zero." });
    }
    try { if ((deal.ov || 0) >= 79 && TM.social && TM.social.marketPost && Math.random() < 0.6) TM.social.marketPost(career, Object.assign({ free: true }, deal)); } catch (e) {}
  }
  function dealNews(career, deal, arrived) {
    var onShort = (career.shortlist || []).indexOf(deal.pid) >= 0;
    if (onShort) {
      TM.notify.push(career, { icon: "⭐", title: "Alvo da Central contratado",
        text: "Atenção: o " + deal.toName + " " + (arrived ? "fechou" : "acertou") + " a contratação de " + deal.name + " (" + deal.ov + "), um dos seus alvos na Central de Transferências." });
    } else {
      // só negócios relevantes viram notificação (craques, rivais, minha liga); o resto fica no feed 📰 Negócios
      var myLg = null; try { myLg = TM.data.club(career.teamId).leagueId; } catch (e) {}
      var toCl = TM.data.club(deal.toId), fromCl = TM.data.club(deal.fromId);
      var relevant = (deal.ov || 0) >= 80 || (toCl && toCl.leagueId === myLg) || (fromCl && fromCl.leagueId === myLg) || (deal.val || 0) >= 40;
      if (relevant) TM.notify.push(career, { icon: "🔁", title: "Mercado da bola", news: true,
        text: deal.toName + " " + (arrived ? "contratou" : "acertou") + " " + deal.name + " (" + deal.ov + ") do " + deal.fromName + " por " + fmtMoney(career, deal.val) + (arrived ? "." : " — chega quando a janela abrir.") });
    }
    if (arrived) recordMarketMove(career, deal, deal.fireSale ? "fire" : "buy");
    // reforços de destaque de outros clubes também aparecem nas redes
    try { if (arrived && (deal.ov || 0) >= 79 && TM.social && TM.social.marketPost && Math.random() < 0.7) TM.social.marketPost(career, deal); } catch (e) {}
  }
  function fireSaleNews(career, deal) {
    TM.notify.push(career, { icon: "🚨", title: "Crise financeira", news: true,
      text: "Em apuros no caixa, o " + deal.fromName + " foi obrigado a vender seu craque " + deal.name + " (" + deal.ov + ") ao " + deal.toName + " por " + fmtMoney(career, deal.val) + ". Venda relâmpago para equilibrar as contas." });
  }
  // CRISE FINANCEIRA DO USUÁRIO: caixa muito negativo -> diretoria cobra venda de um titular
  function checkUserFinancialCrisis(career) {
    var mult = career.money ? career.money.mult : 1;
    var threshold = -15 * mult;                 // ~ -15M de rombo
    if ((career.budget || 0) >= threshold) { career._crisisNoted = false; return; }
    if (career._crisisNoted) return;
    career._crisisNoted = true;
    var mine = rosterPlayers(career).filter(function (p) { return p.overall >= 74 && !(career.loanedIn && career.loanedIn[p.id]); });
    mine.sort(function (a, b) { return TM.data.marketValue(b) - TM.data.marketValue(a); });
    var star = mine[0];
    career.transferList = career.transferList || [];
    if (star && career.transferList.indexOf(star.id) < 0) career.transferList.push(star.id);
    TM.notify.push(career, { icon: "🚨", title: "Diretoria: crise no caixa", news: true,
      text: "O clube está no vermelho (" + fmtMoney(career, career.budget) + "). A diretoria exige uma venda para equilibrar as contas" + (star ? " — " + star.name + " foi colocado na lista de transferências." : ".") });
  }
  // notificação de INTERESSE de um clube num jogador (antes/independente de uma proposta concreta)
  /* ---------- interesse de outros clubes que fica guardado ----------
     Antes o interesse virava só uma notícia e sumia: não dava pra abrir o
     elenco e ver quem está de olho em quem, nem por quanto. */
  function registraInteresse(career, pid, clubId, val) {
    if (!pid || !clubId) return;
    career.interesse = career.interesse || {};
    var hoje = career.currentDay || 0;
    var lista = (career.interesse[pid] || []).filter(function (x) { return hoje - (x.day || 0) <= 75; });
    var ja = null;
    for (var i = 0; i < lista.length; i++) if (lista[i].clubId === clubId) ja = lista[i];
    var cl = TM.data.club(clubId);
    if (ja) { ja.day = hoje; ja.val = Math.max(ja.val || 0, Math.round(val || 0)); }
    else lista.push({ clubId: clubId, clubName: cl ? cl.name : "Clube", val: Math.round(val || 0), day: hoje });
    lista.sort(function (a, b) { return (b.val || 0) - (a.val || 0); });
    career.interesse[pid] = lista.slice(0, 5);
  }
  function interessadosEm(career, pid) {
    if (!career || !career.interesse) return [];
    var hoje = career.currentDay || 0;
    return (career.interesse[pid] || []).filter(function (x) { return hoje - (x.day || 0) <= 75; });
  }
  // quem está no último ano de contrato vira alvo: é assim que se perde jogador de graça
  function interesseFimDeContrato(career) {
    if (!TM.fin || !TM.fin.endingContract) return;
    var meus = rosterPlayers(career).filter(function (p) {
      var ct = career.contracts && career.contracts[p.id];
      return ct && ct.years <= 1 && !(career.loanedIn && career.loanedIn[p.id]);
    });
    if (!meus.length) return;
    var p = meus[Math.floor(Math.random() * meus.length)];
    var val = TM.data.marketValue(p);
    var pretendentes = TM.data.world().clubs.filter(function (cl) {
      return cl.id !== career.teamId && TM.data.clubRating(cl.id) >= p.overall - 6 && baseBudgetEur(TM.data.clubRating(cl.id)) >= val * 0.5;
    });
    if (!pretendentes.length) return;
    var cl = pretendentes[Math.floor(Math.random() * pretendentes.length)];
    // contrato acabando derruba o preço: dá pra levar mais barato, ou de graça na virada
    registraInteresse(career, p.id, cl.id, val * (0.45 + Math.random() * 0.35));
  }

  function maybeInterest(career) {
    // escolhe entre um alvo da Central e um jogador do seu elenco
    var shortlist = (career.shortlist || []).filter(function (id) { return career.roster.indexOf(id) < 0; });
    var useShort = shortlist.length > 0 && Math.random() < 0.5;
    var player, headline, icon, title;
    if (useShort) {
      player = resolvePlayer(career, shortlist[Math.floor(Math.random() * shortlist.length)]);
      if (!player) return;
      var suitors = TM.data.world().clubs.filter(function (cl) {
        return cl.id !== career.teamId && cl.id !== player.clubId && TM.data.clubRating(cl.id) >= player.overall - 3 && baseBudgetEur(TM.data.clubRating(cl.id)) >= TM.data.marketValue(player);
      });
      if (!suitors.length) return;
      var s1 = suitors[Math.floor(Math.random() * suitors.length)];
      icon = "👀"; title = "Interesse no seu alvo";
      headline = "O " + s1.name + " está de olho em " + player.name + " (" + player.overall + "), um dos seus alvos na Central. Feche antes que ele saia do mercado.";
    } else {
      // um jogador de destaque do seu elenco desperta interesse
      var mine = rosterPlayers(career).filter(function (p) { return p.overall >= 70 && !(career.loanedIn && career.loanedIn[p.id]); });
      if (!mine.length) return;
      player = mine[Math.floor(Math.random() * mine.length)];
      var buyers = TM.data.world().clubs.filter(function (cl) {
        return cl.id !== career.teamId && TM.data.clubRating(cl.id) >= player.overall - 2;
      });
      if (buyers.length) { try { registraInteresse(career, player.id, buyers[Math.floor(Math.random() * buyers.length)].id, TM.data.marketValue(player) * (0.8 + Math.random() * 0.5)); } catch (e) {} }
      if (!buyers.length) return;
      var b1 = buyers[Math.floor(Math.random() * buyers.length)];
      icon = "👀"; title = "Interesse no seu jogador";
      headline = "O " + b1.name + " monitora " + player.name + " (" + player.overall + "). Uma proposta pode chegar a qualquer momento.";
    }
    TM.notify.push(career, { icon: icon, title: title, news: true, text: headline });
  }
  // roda a cada visita ao hub: transições de janela, negócios pendentes e atividade de mercado da IA
  function processCalendar(career) {
    if (!windowsOk(career)) buildWindows(career);
    career.pendingWorldDeals = career.pendingWorldDeals || [];
    var d = career.currentDay || 0;
    // transições de abertura/fechamento das janelas
    (career.windows || []).forEach(function (w) {
      if (d >= w.openDay && !w.openedNotified) {
        w.openedNotified = true;
        TM.notify.push(career, { icon: "🟢", title: w.name + " aberta", text: "A " + w.name.toLowerCase() + " está aberta até " + dateOf(career, w.closeDay).full + ". Reforce o elenco!" });
        // reforços com pré-contrato assinado fora da janela chegam agora
        try { if (TM.coachUI && TM.coachUI.arrivePending) TM.coachUI.arrivePending(career); } catch (e) {}
        // conclui os acordos que estavam pendentes aguardando a janela
        var still = [];
        career.pendingWorldDeals.forEach(function (dl) {
          if (executeWorldTransfer(career, dl.pid, dl.toId)) dealNews(career, dl, true);
          else still.push(dl);
        });
        career.pendingWorldDeals = still;
      }
      if (d >= w.closeDay && !w.closedNotified) {
        w.closedNotified = true;
        var wf = (career.marketFeed || []).filter(function (m) { return m.kind !== "free" && (m.day || 0) >= w.openDay && (m.day || 0) < w.closeDay && m.season === (career.season || 1); });
        var top = wf.slice().sort(function (a, b) { return (b.val || 0) - (a.val || 0); }).slice(0, 3).map(function (m) { return m.name + " (" + m.fromName + " → " + m.toName + ", " + fmtMoney(career, m.val || 0) + ")"; });
        TM.notify.push(career, { icon: "🔴", title: w.name + " fechada", news: true, text: "A " + w.name.toLowerCase() + " fechou com " + wf.length + " transferência(s) entre os outros clubes." + (top.length ? " Maiores: " + top.join("; ") + "." : "") + " Veja tudo em Mercado → 📰 Negócios." });
      }
    });
    try { if (TM.fin) TM.fin.tick(career); } catch (e) {}   // parcelas com vencimento, bônus, transfer ban, endividamento
    try { if (windowOpenNow(career) && (career.pendingArrivals || []).length && TM.coachUI && TM.coachUI.arrivePending) TM.coachUI.arrivePending(career); } catch (e) {}
    // atividade de mercado da IA — só quando o dia avança (evita repetir a cada re-render do hub)
    if (career._lastCalDay === d) return;
    var lastD = career._lastCalDay == null ? d - 1 : career._lastCalDay;
    career._lastCalDay = d;
    // observação de alvos: o relógio só corria depois de uma PARTIDA, então
    // quem pulava dias via a barra chegar a 100% e o relatório nunca fechar.
    // Aqui é o funil único por onde todo avanço de dia passa.
    try { if (TM.obs && TM.obs.tick) TM.obs.tick(career); } catch (e) {}
    try { if (TM.fin && TM.fin.dailyPoach) for (var pd = 0; pd < Math.min(12, d - lastD); pd++) TM.fin.dailyPoach(career); } catch (e) {}
    try { tickDevelopment(career, Math.min(30, d - lastD)); } catch (e) {}   // evolução diária do elenco (titulares, reservas e base)
    mercadoDoMundo(career, d, lastD);
    // crise financeira do próprio clube (caixa no vermelho)
    checkUserFinancialCrisis(career);
    // sondagens de interesse (independem de proposta concreta)
    if (Math.random() < 0.28) maybeInterest(career);
    if (Math.random() < 0.22) interesseFimDeContrato(career);
  }
  // o mercado entre os outros clubes nos dias de lastD até d (com clube, na visita ao hub; sem clube, a cada dia: mercadoSemClube)
  function mercadoDoMundo(career, d, lastD) {
    var open = windowOpenNow(career);
    if (open) {
      // com a janela aberta, outros clubes também sondam o SEU elenco (mesmo sem jogo no meio)
      if (!career.unemployed) try { for (var od = 0; od < Math.min(12, d - lastD); od++) { if (Math.random() < 0.10) maybeIncomingOffer(career, { force: true }); } } catch (e) {}
      // cada dia que passou dentro da janela gera negócios entre os OUTROS clubes (mais no fim da janela: "deadline day")
      var cw = currentWindow(career), daysPassed = Math.max(1, Math.min(12, d - lastD));
      for (var di = 0; di < daysPassed; di++) {
        var dayX = d - daysPassed + 1 + di, toClose = cw ? cw.closeDay - dayX : 30;
        var chance = toClose <= 3 ? 0.95 : toClose <= 10 ? 0.7 : 0.5;
        var nDeals = Math.random() < chance ? 1 + (Math.random() < (toClose <= 3 ? 0.7 : 0.3) ? 1 : 0) : 0;
        for (var k = 0; k < nDeals; k++) {
          var deal = findAiDeal(career);
          if (deal) { if (executeWorldTransfer(career, deal.pid, deal.toId)) dealNews(career, deal, true); }
        }
      }
      // clubes também assinam quem está livre no mercado (custo zero) — aos poucos
      if (Math.random() < 0.06) {
        var fdeal = findAiFreeAgentDeal(career);
        if (fdeal && executeWorldTransfer(career, fdeal.pid, fdeal.toId)) freeAgentNews(career, fdeal);
      }
    } else {
      if (Math.random() < 0.14) {
        var deal2 = findAiDeal(career);
        if (deal2) { career.pendingWorldDeals.push(deal2); dealNews(career, deal2, false); }
      }
      // passe livre pode ser fechado a qualquer momento, mesmo fora da janela (raro)
      if (Math.random() < 0.02) {
        var fdeal2 = findAiFreeAgentDeal(career);
        if (fdeal2 && executeWorldTransfer(career, fdeal2.pid, fdeal2.toId)) freeAgentNews(career, fdeal2);
      }
    }
    // crise financeira: um clube da IA faz venda relâmpago do craque (raro, mais provável na janela)
    if (Math.random() < (open ? 0.05 : 0.02)) {
      var fs = findFireSaleDeal(career);
      if (fs) { if (open) { if (executeWorldTransfer(career, fs.pid, fs.toId)) { fireSaleNews(career, fs); recordMarketMove(career, fs, "fire"); } } else { career.pendingWorldDeals.push(fs); fireSaleNews(career, fs); } }
    }
  }

  /* ---------- rebaixamento / acesso (1ª <-> 2ª divisão) ---------- */
  var DIV_DOWN = { br: "br2", br2: "br3", en: "en2", it: "it2", es: "es2", fr: "fr2", de: "de2" };  // rebaixa para
  var DIV_UP = { br2: "br", br3: "br2", en2: "en", it2: "it", es2: "es", fr2: "fr", de2: "de" };    // sobe para
  var RELEG_N = 4, PROMO_N = 4;
  function moveClubToLeague(fromLg, toLg, clubId) {
    var from = TM.data.league(fromLg), to = TM.data.league(toLg);
    if (!from || !to) return;
    from.clubIds = from.clubIds.filter(function (id) { return id !== clubId; });
    if (to.clubIds.indexOf(clubId) < 0) to.clubIds.push(clubId);
    var club = TM.data.club(clubId); if (club) club.leagueId = toLg;
  }
  function swapDivisions(career, userLg, targetLg) {
    var cands = TM.data.league(targetLg).clubIds.filter(function (id) { return id !== career.teamId; });
    cands.sort(function (a, b) { return TM.data.clubRating(b) - TM.data.clubRating(a); });
    var counterpart = cands[0];
    moveClubToLeague(userLg, targetLg, career.teamId);
    if (counterpart) moveClubToLeague(targetLg, userLg, counterpart);
    career.divSwaps = career.divSwaps || [];
    career.divSwaps.push({ user: career.teamId, counterpart: counterpart, userLg: userLg, targetLg: targetLg });
    career.leagueId = targetLg;
  }
  function applyDivSwaps(career) {
    (career.divSwaps || []).forEach(function (s) {
      moveClubToLeague(s.userLg, s.targetLg, s.user);
      if (s.counterpart) moveClubToLeague(s.targetLg, s.userLg, s.counterpart);
    });
    (career.divMoves || []).forEach(function (m) { moveClubToLeague(m.from, m.to, m.id); });
  }
  // CONSERTO de saves antigos: a versão antiga trocava o usuário pelo clube MAIS FORTE da divisão de destino
  // (ex.: o Flamengo caía para a Série B quando você subia). Troca esse "contrapeso" pelo clube mais fraco e
  // completa o acesso/rebaixamento dos outros 3 de cada lado.
  function fixLegacyDivSwaps(career) {
    if (career.divSwapsFixed || !career.divSwaps || !career.divSwaps.length) return;
    career.divSwapsFixed = 1;
    var trocados = [];
    career.divSwaps.forEach(function (sw) {
      if (!sw || !sw.counterpart || !sw.targetLg || !sw.userLg) return;
      if (DIV_UP[sw.userLg] !== sw.targetLg) return;                 // só quando o usuário SUBIU
      var lgTo = TM.data.league(sw.targetLg); if (!lgTo) return;
      var rank = lgTo.clubIds.slice().filter(function (id) { return id !== career.teamId; })
        .sort(function (a, b) { return TM.data.clubRating(b) - TM.data.clubRating(a); });
      if (rank.indexOf(sw.counterpart) >= Math.max(4, Math.floor(rank.length / 2))) return;  // já era um clube fraco: ok
      var novo = rank[rank.length - 1];                               // o mais fraco desce, não o mais forte
      if (!novo || novo === sw.counterpart) return;
      var antigo = TM.data.club(sw.counterpart), nv = TM.data.club(novo);
      trocados.push({ de: antigo ? antigo.name : sw.counterpart, para: nv ? nv.name : novo, lg: lgTo.name });
      sw.counterpart = novo;
    });
    if (trocados.length) {
      TM.notify.push(career, { icon: "🛠️", title: "Acesso corrigido", news: true,
        text: "O rebaixamento da temporada passada estava errado no seu jogo salvo: " + trocados.map(function (t) { return t.de + " voltou para a " + t.lg + " e o " + t.para + " foi rebaixado no lugar"; }).join("; ") + ". Agora sobem os " + PROMO_N + " primeiros e caem os " + RELEG_N + " últimos em todas as ligas." });
    }
  }
  function recordMove(career, id, from, to) {
    if (!id || !from || !to || from === to) return;
    moveClubToLeague(from, to, id);
    career.divMoves = career.divMoves || [];
    career.divMoves.push({ id: id, from: from, to: to });
  }
  function lgName(id) { var L = TM.data.league(id); return L ? L.name : id; }
  function clubNames(ids) { return ids.map(function (id) { var cl = TM.data.club(id); return cl ? cl.name : id; }).join(", "); }
  // ACESSO E REBAIXAMENTO: sobem os PROMO_N PRIMEIROS, caem os RELEG_N ULTIMOS — para o seu clube e para os outros.
  // A tabela da sua liga e a real; a da outra divisao vem da liga observada (Ligas do mundo) ou da forca dos elencos.
  function applyPromRel(career) {
    var lg = career.leagueId, st = (career.lastStanding || []).slice();
    if (!st.length) return;
    var pos = st.indexOf(career.teamId) + 1, N = st.length;
    if (pos <= 0) return;
    var down = DIV_DOWN[lg], up = DIV_UP[lg];
    var goDown = down ? st.slice(Math.max(0, N - RELEG_N)) : [];
    var comeUp = down ? rankLeague(career, down).filter(function (id) { return st.indexOf(id) < 0; }).slice(0, PROMO_N) : [];
    var goUp = up ? st.slice(0, PROMO_N) : [];
    var comeDown = up ? rankLeague(career, up).filter(function (id) { return st.indexOf(id) < 0; }).slice(-RELEG_N) : [];
    var myMove = null;
    goDown.forEach(function (id) { recordMove(career, id, lg, down); if (id === career.teamId) myMove = { to: down, dir: -1 }; });
    comeUp.forEach(function (id) { recordMove(career, id, down, lg); });
    goUp.forEach(function (id) { recordMove(career, id, lg, up); if (id === career.teamId) myMove = { to: up, dir: 1 }; });
    comeDown.forEach(function (id) { recordMove(career, id, up, lg); });
    if (myMove) {
      career.leagueId = myMove.to;
      var outros = (myMove.dir < 0 ? goDown : goUp).filter(function (id) { return id !== career.teamId; });
      if (myMove.dir < 0) TM.notify.push(career, { icon: "\u2b07\ufe0f", title: "Rebaixamento", news: true,
        text: career.teamName + " terminou em " + pos + "\u00ba lugar (os " + RELEG_N + " \u00faltimos caem) e foi rebaixado para a " + lgName(myMove.to) + "." + (outros.length ? " Tamb\u00e9m ca\u00edram: " + clubNames(outros) + "." : "") });
      else TM.notify.push(career, { icon: "\u2b06\ufe0f", title: "Acesso!", news: true,
        text: career.teamName + " terminou em " + pos + "\u00ba lugar (s\u00f3 os " + PROMO_N + " primeiros sobem) e conquistou o acesso \u00e0 " + lgName(myMove.to) + "!" + (outros.length ? " Sobem tamb\u00e9m: " + clubNames(outros) + "." : "") });
    } else if (goUp.length || goDown.length) {
      var partes = [];
      if (goUp.length) partes.push("Sobem para a " + lgName(up) + ": " + clubNames(goUp));
      if (goDown.length) partes.push("Caem para a " + lgName(down) + ": " + clubNames(goDown));
      TM.notify.push(career, { icon: "\ud83d\udd04", title: "Acessos e rebaixamentos", news: true, text: partes.join(" \u00b7 ") + "." });
    }
  }

  // a virada da temporada. opts.saindo: quem sai assumindo outro clube (switchUserClub) — passa o que é do MUNDO (o ano, a idade, as
  // aposentadorias, quem saiu de graça, o acesso e a queda, o calendário da seleção); o que é do clube (contratos, caixa, base, verba, a
  // montagem da temporada e o convite de seleção) é do clube novo, na troca
  function newSeason(career, opts) {
    var saindo = !!(opts && opts.saindo);
    // fotografa o elenco antes do envelhecimento para narrar a evolução
    var before = {};
    rosterPlayers(career).forEach(function (p) { before[p.id] = { ov: p.overall, age: p.age, name: p.name }; });
    if (!saindo) { try { if (TM.saf) TM.saf.fechaConta(career); } catch (e) {} }   // (as cláusulas da SAF com os negócios, as idades e o caixa da temporada que acabou)
    career.season++;
    career.yellows = {}; // zera cartões amarelos a cada nova temporada
    // quem assinou pré-contrato com outro clube sai agora, de graça
    try { if (TM.fin && TM.fin.leaveFree) TM.fin.leaveFree(career); } catch (e) {}
    if (!saindo) viradaDoClube(career);
    ageWorld(career);
    retireAndRegen(career); // veteranos se aposentam; newgens surgem no lugar
    if (!saindo) { ageYouth(career); processLoans(career); }
    completaSelecoes(career);
    applyPromRel(career); // rebaixa/promove antes de montar a nova temporada
    if (!saindo) temporadaDoClube(career, before);
    // renova o calendário da seleção (Copa do Mundo de 4 em 4 anos, senão amistosos)
    if (career.nation && !career.nation.fired) setupNationSeason(career);
  }
  // a virada no clube: contratos do elenco, popularidade, tempo de casa, finanças e o contrato do treinador
  function viradaDoClube(career) {
    // contratos: passa uma temporada; avisa expirados
    if (career.contracts) {
      var expiring = [];
      var pendCt = {}; (career.pendingArrivals || []).forEach(function (a) { pendCt[a.pid] = 1; });
      Object.keys(career.contracts).forEach(function (id) { if (pendCt[id]) return; var ct = career.contracts[id]; ct.years = Math.max(0, (ct.years || 1) - 1); if (ct.years === 0 && career.roster.indexOf(id) >= 0) expiring.push(id); });
      if (expiring.length) {
        var nm = expiring.slice(0, 3).map(function (id) { var p = TM.data.player(id); return p ? p.name : ""; }).filter(Boolean).join(", ");
        TM.notify.push(career, { icon: "📜", title: "Contratos a vencer", news: true, text: expiring.length + " jogador(es) com contrato encerrado (" + nm + (expiring.length > 3 ? "…" : "") + "). Renove ou pode perdê-los de graça." });
      }
    }
    // POPULARIDADE MUNDIAL: cresce com bom desempenho, cai com campanha fraca
    if (career.popularity != null) {
      var pst = career.stats || {}; var ppl = pst.p || 0; var pwr = ppl ? (pst.w || 0) / ppl : 0.4;
      var delta = Math.round((pwr - 0.5) * 10);            // ~ -5 a +5 por temporada
      career.popularity = Math.max(3, Math.min(100, career.popularity + delta));
    }
    // tempo de casa dos jogadores (para status de ídolo) — +1 temporada por quem fica
    if (career.tenure) { (career.roster || []).forEach(function (id) { career.tenure[id] = (career.tenure[id] || 0) + 1; }); }
    // parcelas de transferências: NÃO são debitadas automaticamente — vencem por data e o treinador paga em Finanças
    if (TM.fin) { try { TM.fin.seasonEnd(career); } catch (e) {} }
    else if (career.installments && career.installments.length) {
      var stillDue = [], paidTot = 0;
      career.installments.forEach(function (it) {
        if (it.left > 0) { career.budget -= it.per; paidTot += it.per; it.left--; if (it.left > 0) stillDue.push(it); }
      });
      career.installments = stillDue;
      if (paidTot > 0) TM.notify.push(career, { icon: "💳", title: "Parcelas de transferências", text: "Pagas parcelas de transferências no valor de " + fmtMoney(career, Math.round(paidTot * 100) / 100) + " nesta temporada." });
    }
    // CONTRATO DO PRÓPRIO TREINADOR: saída anunciada, expiração e renovação da diretoria
    if (career.myContract) {
      var mc = career.myContract;
      var st = career.stats || {}; var pl = st.p || 0; var wr = pl ? (st.w || 0) / pl : 0.4;
      if (career.leaveAtSeasonEnd) {
        career.leaveAtSeasonEnd = false;
        leaveClub(career, "saiu ao fim da temporada", career.season - 1);
        TM.notify.push(career, { icon: "🚪", title: "Fim de ciclo", news: true, text: "Você deixou o " + career.teamName + " ao fim da temporada, como havia anunciado. Está livre no mercado." });
      } else {
        mc.years = Math.max(0, (mc.years || 1) - 1);
        if (mc.years === 0) {
          if (wr >= 0.42) {
            mc.years = 2; mc.wage = Math.round(mc.wage * 1.12 * 100) / 100; mc.fine = Math.round(mc.wage * 1.6 * 100) / 100; mc.signedSeason = career.season;
            TM.notify.push(career, { icon: "🤝", title: "Renovação automática", news: true, text: "Satisfeita com a campanha, a diretoria renovou seu contrato por mais 2 temporadas com aumento salarial." });
          } else if (career.noSack) {
            // estabilidade no cargo: renova a contragosto, sem aumento
            mc.years = 2; mc.signedSeason = career.season;
            TM.notify.push(career, { icon: "📜", title: "Contrato renovado a contragosto", news: true,
              text: "A campanha ficou abaixo do esperado, mas a diretoria renovou seu vínculo por mais 2 temporadas, sem aumento. O recado foi dado nos bastidores." });
          } else {
            career.sackCount = (career.sackCount || 0) + 1;
            leaveClub(career, "contrato não renovado", career.season - 1);
            TM.notify.push(career, { icon: "📉", title: "Contrato não renovado", news: true, text: "A diretoria não renovou seu contrato após uma campanha abaixo do esperado. Você está livre no mercado." });
          }
        } else if (mc.years === 1) {
          TM.notify.push(career, { icon: "📜", title: "Último ano de contrato", news: true, text: "Seu vínculo entra no último ano. Negocie a renovação em 'Meu contrato' ou avalie sair no fim da temporada." });
        }
      }
    }
  }
  // a temporada nova do clube: a verba, os contratos comerciais, o elenco completo, a montagem das competições e a meta
  function temporadaDoClube(career, before) {
    // verba de fim de temporada (independente de títulos)
    var mult = career.money ? career.money.mult : 1;
    var posPrize = 0; try { posPrize = payLeaguePosPrize(career); } catch (e) {}
    career.koPaid = {};
    var bonus = Math.round(20 * mult);
    career.budget += bonus;
    career.finc = { prizeM: bonus + posPrize, spentM: 0, soldM: 0 }; // zera o balanço da temporada; a verba entra como receita
    try { TM.club.seasonTick(career); } catch (e) {} // contratos comerciais vencem, parcelas de empréstimo
    try { TM.scouting.seasonTick(career); } catch (e) {} // salários dos olheiros, novos candidatos
    TM.notify.push(career, { icon: "💰", title: "Verba da diretoria", text: "A diretoria liberou +" + fmtMoney(career, bonus) + " de verba para a nova temporada." });
    // resumo da evolução do elenco
    seasonEvoSummary(career, before);
    completaElenco(career);
    seasonSetup(career);
    // classificação continental (pelas primeiras posições da liga)
    if (career.comps.cont && career.comps.cont.name) {
      TM.notify.push(career, { icon: "🌍", title: "Classificado!", text: "Pela campanha na liga, " + career.teamName + " disputará a " + career.comps.cont.name + " nesta temporada." });
    }
    career.objective = generateObjective(career.teamId);
    try { if (TM.saf) TM.saf.temporadaNova(career); } catch (e) {}
    maybeNationInvite(career);
  }
  // envelhece e evolui os jogadores da base (não estão no mundo global)
  var YOUTH_MAX_AGE = 21;
  function ageYouth(career) {
    (career.youth || []).forEach(function (y) { ageWorldPlayer(y); });
    Object.keys(career.customPlayers || {}).forEach(function (id) { ageWorldPlayer(career.customPlayers[id]); });
    // BASE É ATÉ 21 ANOS: quem passa da idade sem subir ao profissional é dispensado e vai para os passes livres
    var out = [], keep = [];
    (career.youth || []).forEach(function (y) { if ((y.age || 15) > YOUTH_MAX_AGE) out.push(y); else keep.push(y); });
    if (out.length) {
      career.youth = keep; career.youthMap = null;
      career.releasedYouth = career.releasedYouth || {};
      out.forEach(function (y) { releaseYouthToWorld(career, y); });
      TM.notify.push(career, { icon: "🌱", title: "Dispensados da base", news: true, text: out.map(function (y) { return y.name + " (" + y.pos + " " + y.overall + ", " + y.age + " anos)"; }).join(", ") + " passaram dos 21 anos sem subir ao profissional e foram liberados. Estão livres no mercado (🆓 Livres)." });
    }
    // aviso: último ano na base
    var last = (career.youth || []).filter(function (y) { return (y.age || 15) === YOUTH_MAX_AGE; });
    if (last.length) TM.notify.push(career, { icon: "⏳", title: "Último ano na base", text: last.map(function (y) { return y.name + " (" + y.pos + " " + y.overall + "/" + (y.potential || y.overall) + ")"; }).join(", ") + " completam 21 anos: suba ao profissional nesta temporada ou serão dispensados no fim dela." });
    // nova turma da base (3 a 5 garotos de 14 a 16 anos por temporada)
    youthIntake(career);
  }
  function releaseYouthToWorld(career, y) {
    var W = TM.data.world(); if (!W || !W.playersById) return;
    var fp = {}; Object.keys(y).forEach(function (k) { fp[k] = y[k]; });
    fp.clubId = null; fp.freeAgent = true; fp.youth = false; fp.hiddenPot = false; fp.releasedFrom = career.teamId;
    W.playersById[fp.id] = fp;
    W.freeAgents = W.freeAgents || []; if (W.freeAgents.indexOf(fp.id) < 0) W.freeAgents.push(fp.id);
    career.releasedYouth[fp.id] = fp;
  }
  // reinjeta no mundo (que regenera determinístico) os garotos dispensados da base
  function applyReleasedYouth(career) {
    if (!career || !career.releasedYouth) return;
    var W = TM.data.world(); if (!W || !W.playersById) return;
    Object.keys(career.releasedYouth).forEach(function (id) {
      var fp = career.releasedYouth[id]; if (!fp) return;
      if (W.playersById[id]) return;                       // já está (ou foi contratado por alguém: worldTransfers cuida)
      if (career.roster && career.roster.indexOf(id) >= 0) return;
      W.playersById[id] = fp; W.freeAgents = W.freeAgents || []; if (fp.freeAgent && W.freeAgents.indexOf(id) < 0) W.freeAgents.push(id);
    });
  }
  function youthIntake(career) {
    var club = TM.data.club(career.teamId); if (!club) return;
    var culture = TM.data.cultureOfLeague(club.leagueId);
    var natName = TM.data.league(club.leagueId).nation;
    var nat = TM.data.nationByName(natName) || TM.data.world().nations[0];
    var n = 3 + Math.floor(Math.random() * 3), s = career.season || 1, pool = ["GK", "DF", "DF", "MF", "MF", "FW", "DF", "MF", "FW"];
    var added = [];
    for (var i = 0; i < n; i++) {
      var pos = pool[Math.floor(Math.random() * pool.length)];
      var age = 14 + Math.floor(Math.random() * 3), ov = 44 + Math.floor(Math.random() * 12);
      var jewel = Math.random() < 0.06 + Math.min(0.06, (career.ctLevel || 2) * 0.015);
      var pot = jewel ? Math.min(90, ov + 18 + Math.floor(Math.random() * 12)) : Math.min(77, ov + 4 + Math.floor(Math.random() * 12));
      var y = { id: "y" + career.teamId + "-s" + s + "-" + i + Math.floor(Math.random() * 100), name: TM.data.randomName(culture), clubId: career.teamId, pos: pos, pos2: TM.data.randomSpecificPos(pos),
        age: age, overall: ov, potential: pot, attrs: youthAttrs(ov, pos), nationId: nat.id, nationName: nat.name,
        height: 160 + Math.floor(Math.random() * 30), weight: 52 + Math.floor(Math.random() * 26), youth: true, hiddenPot: true, jewel: jewel, intake: s };
      career.youth.push(y); added.push(y.name);
    }
    career.youthMap = null;
    if (added.length) TM.notify.push(career, { icon: "🌱", title: "Nova turma na base", text: added.length + " garotos entraram nas categorias de base: " + added.join(", ") + ". Veja em 🌱 Base." });
  }
  function seasonEvoSummary(career, before) {
    var risers = [], aged = [];
    rosterPlayers(career).forEach(function (p) {
      var b = before[p.id]; if (!b) return;
      if (p.overall > b.ov) risers.push({ name: p.name, from: b.ov, to: p.overall, d: p.overall - b.ov });
      else if (p.overall < b.ov && p.age >= 32) aged.push({ name: p.name, to: p.overall, age: p.age });
    });
    risers.sort(function (a, b) { return b.d - a.d; });
    if (risers.length) {
      var top = risers.slice(0, 3).map(function (r) { return r.name + " " + r.from + "→" + r.to; }).join(", ");
      TM.notify.push(career, { icon: "📈", title: "Evolução do elenco", text: "Destaques que evoluíram: " + top + (risers.length > 3 ? " e mais " + (risers.length - 3) + "." : ".") });
    }
    if (aged.length) {
      var old = aged.slice(0, 3).map(function (r) { return r.name + " (" + r.age + " anos, " + r.to + ")"; }).join(", ");
      TM.notify.push(career, { icon: "📉", title: "Veteranos em queda", text: "Perderam rendimento com a idade: " + old + "." });
    }
  }

  // preenche campos novos em carreiras antigas (salvas antes destes recursos)
  // conserto de saves antigos: clube que acabou de SUBIR de divisão estava entrando na continental (a tabela da
  // divisão de baixo era lida como se fosse a de cima). Só fica se foi campeão da copa nacional.
  /* ---------- reparo de estruturas mutiladas pela nuvem (Firebase apaga [] e nulls; array esparso vira objeto) ---------- */
  function isIntKeyed(o) { if (!o || typeof o !== "object" || Array.isArray(o)) return false; var ks = Object.keys(o); return ks.length > 0 && ks.every(function (k) { return /^\d{1,3}$/.test(k); }); }
  function toArr(x, len) {
    if (Array.isArray(x)) { if (len != null) while (x.length < len) x.push(null); return x; }
    if (x == null) { var z = []; if (len != null) while (z.length < len) z.push(null); return z; }
    if (isIntKeyed(x)) {
      var max = -1; Object.keys(x).forEach(function (k) { max = Math.max(max, +k); });
      var a = []; var n = Math.max(max + 1, len || 0); for (var i = 0; i < n; i++) a.push(null);
      Object.keys(x).forEach(function (k) { a[+k] = x[k]; });
      return a;
    }
    var y = []; if (len != null) while (y.length < len) y.push(null); return y;
  }
  // normaliza TUDO: objeto com chaves so numericas volta a ser array (mapas do jogo usam ids "p123"/"br-2"/"en")
  function deepRepair(x, depth) {
    if (x == null || typeof x !== "object" || (depth || 0) > 9) return x;
    if (Array.isArray(x)) { for (var i = 0; i < x.length; i++) x[i] = deepRepair(x[i], (depth || 0) + 1); return x; }
    var ks = Object.keys(x);
    if (ks.length && ks.every(function (k) { return /^\d{1,3}$/.test(k); })) {
      var max = -1; ks.forEach(function (k) { max = Math.max(max, +k); });
      var a = []; for (var j = 0; j <= max; j++) a.push(null);
      ks.forEach(function (k) { a[+k] = deepRepair(x[k], (depth || 0) + 1); });
      return a;
    }
    ks.forEach(function (k) { x[k] = deepRepair(x[k], (depth || 0) + 1); });
    return x;
  }
  function repairKO(ko) {
    if (!ko || typeof ko !== "object") return;
    ko.rounds = toArr(ko.rounds); ko.roundIndex = ko.roundIndex || 0; ko.teamIds = toArr(ko.teamIds).filter(Boolean);
    ko.rounds = ko.rounds.map(function (rd) { return toArr(rd).filter(Boolean).map(function (t) { return toArr(t, ko.twoLeg ? 10 : 5); }); });
    if (ko.twoLeg) ko.rounds.forEach(function (rd) { rd.forEach(function (t) { if (t[9] == null) t[9] = (t[7] != null ? 2 : t[5] != null ? 1 : 0); }); });
  }
  function repairTour(tour) {
    if (!tour || typeof tour !== "object") return;
    tour.groups = toArr(tour.groups).filter(Boolean);
    tour.groups.forEach(function (g) {
      g.teamIds = toArr(g.teamIds).filter(Boolean);
      g.fixtures = toArr(g.fixtures).map(function (rd) { return toArr(rd).filter(Boolean).map(function (m) { return toArr(m); }); });
      if (!g.table) g.table = emptyTable(g.teamIds);
      g.round = g.round || 0;
    });
    if (tour.ko) { tour.ko.twoLeg = tour.twoLeg; repairKO(tour.ko); }
    else if (tour.phase === "ko") tour.ko = { teamIds: [], rounds: [], roundIndex: 0 };
    tour.groupRound = tour.groupRound || 0;
  }
  function repairShapes(career) {
    if (!career) return;
    try { deepRepair(career, 0); } catch (e) {}
    ["roster", "transferList", "notifications", "deals", "marketFeed", "honours", "recentForm", "order", "lastStanding", "youth",
     "pendingArrivals", "divSwaps", "divMoves", "matchLog", "windows", "pendingWorldDeals", "jobOffers", "clubHistory",
     "sellOnRights", "receivables", "installments", "yscouts", "scouts", "yscoutCands"].forEach(function (k) {
      if (career[k] != null && !Array.isArray(career[k])) career[k] = toArr(career[k]).filter(function (x) { return x != null; });
    });
    if (!Array.isArray(career.roster)) career.roster = [];
    if (career.lineup) {
      career.lineup.starters = toArr(career.lineup.starters).filter(Boolean);
      career.lineup.bench = toArr(career.lineup.bench).filter(Boolean);
      if (!career.lineup.pos || typeof career.lineup.pos !== "object") career.lineup.pos = {};
    }
    if (career.comps) {
      Object.keys(career.comps).forEach(function (k) {
        var comp = career.comps[k]; if (!comp || typeof comp !== "object") return;
        if (comp.type === "league") {
          comp.fixtures = toArr(comp.fixtures).map(function (rd) { return toArr(rd).filter(Boolean).map(function (m) { return toArr(m); }); });
          comp.round = comp.round || 0; if (!comp.table) comp.table = {};
        } else if (comp.type === "tournament") repairTour(comp.tour);
        else repairKO(comp);
      });
    }
    if (career.nation && career.nation.comps) Object.keys(career.nation.comps).forEach(function (k) {
      var comp = career.nation.comps[k]; if (!comp) return;
      if (comp.tour) repairTour(comp.tour); else if (comp.rounds !== undefined || comp.teamIds !== undefined) repairKO(comp);
    });
    (career.matchLog || []).forEach(function (m) { if (!m || typeof m !== "object") return; m.scorers = toArr(m.scorers).filter(Boolean); m.reds = toArr(m.reds).filter(Boolean); });
    if (career.wl && career.wl.leagues) Object.keys(career.wl.leagues).forEach(function (lid) {
      var L = career.wl.leagues[lid]; if (!L) return;
      L.fixtures = toArr(L.fixtures).map(function (rd) { return toArr(rd).filter(Boolean).map(function (m) { return toArr(m); }); });
      L.last = toArr(L.last).filter(Boolean); L.prev = toArr(L.prev).filter(Boolean);
      if (!L.table) L.table = {}; if (!L.scorers) L.scorers = {};
    });
  }
  // a carreira consegue abrir? (calendario, liga, copas e elenco coerentes)
  function seasonOk(career) {
    try {
      var c = career.comps; if (!c || !c.league) return false;
      if (!Array.isArray(career.order) || !career.order.length) return false;
      if (!Array.isArray(c.league.fixtures) || !c.league.fixtures.length || !c.league.table) return false;
      if (!c.league.fixtures.every(function (rd) { return Array.isArray(rd) && rd.length && rd.every(function (m) { return Array.isArray(m) && m[0] && m[1]; }); })) return false;
      var ok = true;
      Object.keys(c).forEach(function (k) {
        var comp = c[k]; if (!comp || comp.type === "league") return;
        if (comp.type === "tournament") {
          if (!comp.tour || !Array.isArray(comp.tour.groups) || !comp.tour.groups.length) { ok = false; return; }
          if (!comp.tour.groups.every(function (g) { return g && Array.isArray(g.teamIds) && Array.isArray(g.fixtures); })) ok = false;
          if (comp.tour.ko && !Array.isArray(comp.tour.ko.rounds)) ok = false;
        } else if (!Array.isArray(comp.rounds) || !Array.isArray(comp.teamIds)) ok = false;
      });
      if (!ok) return false;
      if (!Array.isArray(career.roster) || career.roster.length < 11) return false;
      if (!career.lineup || !Array.isArray(career.lineup.starters) || career.lineup.starters.length < 11) return false;
      return true;
    } catch (e) { return false; }
  }
  // ultimo recurso: remonta as competicoes DESTA temporada (elenco, dinheiro, contratos e historico ficam)
  function rebuildSeason(career) {
    try { if (!Array.isArray(career.roster) || career.roster.length < 11) career.roster = (TM.data.club(career.teamId).playerIds || []).slice(0, 24); } catch (e) {}
    try { career.lineup = buildBestLineup(rosterPlayers(career)); } catch (e) {}
    career.matchNo = 0; career.orderIndex = 0; career.pending = null;
    seasonSetup(career);
    TM.notify.push(career, { icon: "🛠️", title: "Carreira recuperada", news: true,
      text: "O calendário desta temporada estava corrompido (acontecia ao baixar o jogo salvo da nuvem) e foi remontado. Elenco, dinheiro, contratos e histórico foram preservados; a tabela desta temporada recomeça." });
  }
  function ensureSeason(career) {
    // elenco com menos de 11 não é calendário corrompido: completa o elenco e a temporada segue (antes ela recomeçava do zero)
    try { if (Array.isArray(career.roster) && rosterPlayers(career).length < 11 && TM.data.club(career.teamId)) { completaElenco(career); career.lineup = buildBestLineup(rosterPlayers(career)); } } catch (e) {}
    if (seasonOk(career)) return false;
    try { rebuildSeason(career); } catch (e) { return false; }
    return true;
  }
  // CONSERTO de saves antigos: quem saiu do clube depois do fim da temporada e assumiu outro jogava a MESMA temporada de novo. As
  // honras dela já existem (as do clube de antes) e a de agora nunca seria gravada. A temporada de agora passa a ser a seguinte, e o que
  // é contado em temporadas (parcelas, punições, patrocínios) anda junto; nada é apagado. O mundo não envelhece no meio dela: a próxima
  // virada segue normal
  function consertaRepetida(career) {
    var N = career.season, hs = (career.honours || []).filter(function (h) { return h.season === N && !h.saiu; });
    if (!hs.length || !career.comps || !career.comps.league || !Array.isArray(career.order)) return false;
    if (career.orderIndex >= career.order.length) {
      // a repetida já acabou: a honra da temporada é a do clube de antes (ele saiu dele nela, e o resultado não é o de agora)
      var antes = (career.clubHistory || []).filter(function (h) { return h.season === N && h.clubId !== career.teamId; });
      if (!antes.length || hs[0].clubId === career.teamId) return false;
      var t = titulosDe(career), pos = currentPosition(career), h0 = hs[0];
      var igual = h0.leaguePos === pos && Object.keys(t).every(function (k) { return k === "cont2Champion" || !!h0[k] === t[k]; });
      if (igual && !antes.some(function (h) { return /^demitido/.test(h.left || ""); })) return false;
    }
    career.season = N + 1; career.seasonYear = 2025 + career.season;
    function soma(o, k, v) { if (o && typeof o[k] === "number") o[k] += v || 1; }
    ["installments", "receivables"].forEach(function (k) { (career[k] || []).forEach(function (it) { soma(it, "dueSeason"); soma(it && it.since, "s"); }); });
    soma(career.transferBan, "untilSeason"); soma(career.transferBan, "sinceSeason");
    soma(career.debt, "sinceSeason"); if (career.debt && career.debt.lastTickAbs > 0 && TM.fin && TM.fin.SEASON_LEN) career.debt.lastTickAbs += TM.fin.SEASON_LEN;
    Object.keys(career.sponsors || {}).forEach(function (k) { soma(career.sponsors[k], "until"); }); soma(career.supplier, "until");
    soma(career.saf, "season"); (career.pendingArrivals || []).forEach(function (a) { soma(a, "arriveSeason"); });
    (career.clubHistory || []).forEach(function (h) { if (h.season === N && h.clubId === career.teamId) { h.season++; h.seasonYear = 2025 + h.season; } });
    if (career.nation && !career.nation.fired && !nationNextDay(career)) { setupNationSeason(career); alcancaSelecao(career); }
    TM.notify.push(career, { icon: "🛠️", title: "Temporada acertada", news: true,
      text: "Você assumiu o " + career.teamName + " depois do fim da temporada " + N + ", e ela estava sendo jogada de novo. Esta é a temporada " + career.season + ": os títulos das duas ficam no seu currículo." });
    return true;
  }
  function fixPromotedInContinental(career) {
    if (!career.comps || !career.comps.cont || career.contFixSeason === career.season) return;
    career.contFixSeason = career.season;
    // subiu de divisao nesta virada? (a tabela final guardada e da divisao de baixo)
    var from = career.lastStandingLg;
    if (!from || DIV_UP[from] !== career.leagueId) return;
    var cupCh = career.lastCupChampion === career.teamId || (career.honours || []).some(function (h) { return h.season === career.season - 1 && h.cupChampion; });
    if (cupCh) return;                                   // campeao da copa nacional mantem a vaga
    var nm = career.comps.cont.name || "continental";
    career.comps.cont = null; career.contVia = null;
    if (career.pending && career.pending.key === "cont") career.pending = null;
    career.order = (career.order || []).filter(function (k) { return k !== "cont"; });
    if (career.orderIndex > career.order.length) career.orderIndex = career.order.length;
    TM.notify.push(career, { icon: "\ud83c\udfc6", title: "Vaga na " + nm + " corrigida", news: true, text: career.teamName + " subiu de divis\u00e3o e, pelas regras, n\u00e3o disputa a " + nm + " nesta temporada. Classificam-se os melhores colocados da primeira divis\u00e3o e o campe\u00e3o da copa nacional." });
  }
  // ---- de quem é o mundo da página ----
  // o mundo (idades, aposentadorias, acessos, transferências) é um só na página, e a carreira o muda no lugar. Ao recarregar ele volta a
  // ser o de fábrica, e cada carreira põe o dela por cima. Sem recarregar, o que a carreira mudou ficava para tudo o que se abria
  // depois: outra carreira da biblioteca, o Total Ultimate (a carta de quem se aposentou sumia do time), o Estrelato e o jogo rápido
  function mundoDeFabrica() {
    if (!TM.data.world().daCarreira) return false;
    TM.data.resetWorld();
    (TM._edHooks || []).forEach(function (fn) { try { fn(TM.storage.edition()); } catch (e) {} });   // (quem guarda jogadores do mundo: os sorteios do Ultimate)
    return true;
  }
  // as telas dos outros modos (as da carreira começam por coach, club e director; a análise do adversário serve a todos e fica como está)
  var DE_FABRICA = /^(quick|compmode|ut|rae|arena|online|online3d|copa|groupcomp|penaltis3d|livre3d|build|draft|dream)(-|$)/;
  function rotaDeFabrica(rota) { return DE_FABRICA.test(rota); }
  function mundoDaRota(rota) { return rotaDeFabrica(rota) && mundoDeFabrica(); }
  function mundoDestaCarreira(career) {
    if (!career.cid) { career.cid = "k" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); try { TM.storage.saveCoachCareer(career); } catch (e) {} }
    var W = TM.data.world();
    if (W.daCarreira && (W.daCarreira !== career.cid || (W.daTemporada || 1) > (career.season || 1))) { mundoDeFabrica(); W = TM.data.world(); }
    W.daCarreira = career.cid; W.daTemporada = career.season || 1;
  }
  function migrateCareer(career) {
    try { mundoDestaCarreira(career); } catch (e) {}
    // a carreira de antes do item 154 (sem a marca) abre com os elencos como eram: o mesmo jogador, pelo id, nos dois clubes (depois do
    // mundo dela: trocar de carreira refaz o mundo, e os repetidos sumiriam do elenco)
    try { if (career && !career.umClubeSo) TM.data.reviveRepetidos(); } catch (e) {}
    try { repairShapes(career); } catch (e) {}
    // carimbo de chegada ao clube: reforco recem-contratado nao pode reclamar de falta de minutos
    try {
      var clock = (career.careerStats && career.careerStats.p) || 0;   // jogos totais da carreira (não zera na virada)
      if (!career.joinedAtV2) { career.joinedAt = {}; career.joinedAtV2 = 1; }   // migra do relógio antigo (matchNo)
      var first = !career.joinedAt || !Object.keys(career.joinedAt).length;
      career.joinedAt = career.joinedAt || {};
      (career.roster || []).forEach(function (id) { if (career.joinedAt[id] == null) career.joinedAt[id] = first ? Math.max(0, clock - 30) : clock; });
      Object.keys(career.joinedAt).forEach(function (id) { if ((career.roster || []).indexOf(id) < 0) delete career.joinedAt[id]; });
    } catch (e) {}
    try { if (consertaRepetida(career)) TM.storage.saveCoachCareer(career); } catch (e) {}
    // os prazos que ficaram com o número da temporada velha nos jogos salvos de antes (zeraRelogios)
    try {
      var hoje = career.currentDay || 0, mn = career.matchNo || 0;
      Object.keys(career.obs || {}).forEach(function (k) { var j = career.obs[k]; if (j && !j.done && j.start > hoje) j.start = hoje - (j.days || 0); });
      Object.keys(career.renewBlock || {}).forEach(function (k) { if (career.renewBlock[k] > mn + 8) delete career.renewBlock[k]; });
      (career.notifications || []).forEach(function (n) { var o = n.offer || n.loanOffer; if (o && (o.arrivedDay > hoje || o.arrived > hoje)) { o.arrivedDay = o.arrived = hoje; o.deadlineDay = hoje + 9; } });
    } catch (e) {}
    try { fixPromotedInContinental(career); } catch (e) {}
    // a copa nacional com o nome de hoje: na França B e na Alemanha B a temporada montada antes guardou "Copa Nacional"
    try { if (career.comps && career.comps.cup && career.leagueId) career.comps.cup.name = cupName(career.leagueId); } catch (e) {}
    try { if (ensureSeason(career)) TM.storage.saveCoachCareer(career); } catch (e) {}
    if (!career) return career;
    // save de versão antiga sem a estrutura de competições atual → reconstrói a temporada
    if (!career.comps || !career.comps.league || !career.comps.league.fixtures || !career.order || career.orderIndex == null) {
      try { seasonSetup(career); } catch (e) { /* deixa o roteador tratar */ }
    }
    if (!career.money) career.money = CURRENCIES.eur;
    if (!career.loanedIn) career.loanedIn = {};
    if (!career.loanedOut) career.loanedOut = {};
    if (!career.injuries) career.injuries = {};
    if (!career.suspensions) career.suspensions = {};
    if (!career.notifications) career.notifications = [];
    if (!career.honours) career.honours = [];
    if (!career.tactic) career.tactic = "equilibrado";
    if (!career.objective) career.objective = generateObjective(career.teamId);
    if (!career.coachName) career.coachName = "Treinador";
    if (!career.board) career.board = "intermediaria";
    if (!career.role) career.role = "treinador";
    if (!career.recentForm) career.recentForm = [];
    if (career.lastBoardCall == null) career.lastBoardCall = 0;
    if (career.currentDay == null) career.currentDay = 0;
    if (career.matchNo == null) career.matchNo = 0;
    if (!career.seasonYear) career.seasonYear = 2025 + (career.season || 1);
    if (!career.youth || !career.youth.length) career.youth = generateYouth(career.teamId);
    if (!career.lineup) career.lineup = buildBestLineup(rosterPlayers(career));
    if (!career.windows) buildWindows(career);
    if (!career.pendingWorldDeals) career.pendingWorldDeals = [];
    applyRegen(career); // remove aposentados e reinjeta newgens ANTES de escalar/reaplicar evolução
    try { applyReleasedYouth(career); } catch (e) {}
    syncLineup(career); // reincorpora contratados que faltavam no banco
    applyWorldEvo(career); // reaplica envelhecimento/evolução do mundo (world regenera determinístico)
    // números de camisa escolhidos pelo técnico (só para quem ainda está no elenco)
    try { if (career.numbers) Object.keys(career.numbers).forEach(function (id) { if (career.roster.indexOf(id) >= 0) { var q = resolvePlayer(career, id); if (q) q.number = career.numbers[id]; } else delete career.numbers[id]; }); } catch (e) {}
    applyWorldTransfers(career); // reaplica transferências da IA (mundo regenera determinístico)
    try { completaSelecoes(career); if (consertaQuali(career)) TM.storage.saveCoachCareer(career); } catch (e) {}
    try { fixLegacyDivSwaps(career); } catch (e) {}
    applyDivSwaps(career); // reaplica rebaixamentos/acessos (mundo regenera determinístico)
    try { var consertou = completaCopa(career); if (completaCont2(career) || consertou) TM.storage.saveCoachCareer(career); } catch (e) {}   // depois das divisões no lugar
    return career;
  }

  /* ---------- scheduler ---------- */
  function findUserFixture(league, teamId) {
    var round = league.fixtures[league.round];
    for (var i = 0; i < round.length; i++) if (round[i][0] === teamId || round[i][1] === teamId) return round[i];
    return round[0];
  }

  // resolve slots automáticos e para na próxima partida do usuário. Idempotente.
  function advanceToUserMatch(career) {
    try { payRoundPrizes(career); } catch (e) {}
    var guard = 0;
    while (guard++ < 200) {
      if (career.orderIndex >= career.order.length) { checkHonours(career); career.pending = { seasonEnd: true }; grava(career); return career.pending; }
      var key = career.order[career.orderIndex];
      if (key === "inter") {
        var reg = REGION[career.leagueId];
        var contWon = career.comps.cont && career.comps.cont.tour && career.comps.cont.tour.championId === career.teamId;
        if ((reg !== "sa" && reg !== "eu") || !contWon || (career.interMatch && career.interMatch.done)) { career.orderIndex++; continue; }
        if (!career.interMatch) {
          var otherLeagues = reg === "sa" ? REGION_LEAGUES.eu : REGION_LEAGUES.sa, best = null, bestR = -1;
          otherLeagues.forEach(function (lg2) { TM.data.league(lg2).clubIds.forEach(function (id) { var r = TM.data.clubRating(id); if (r > bestR) { bestR = r; best = id; } }); });
          career.interMatch = { oppId: best, done: false };
        }
        career.pending = { key: "inter", name: "Intercontinental", homeId: career.teamId, awayId: career.interMatch.oppId, ko: true, label: "Final · jogo único" };
        grava(career);
        return career.pending;
      }
      if (key === "league") {
        var lg = career.comps.league;
        var fix = findUserFixture(lg, career.teamId);
        career.pending = { key: "league", name: lg.name, homeId: fix[0], awayId: fix[1] };
        grava(career);
        return career.pending;
      }
      if (key === "cont" || key === "cont2") { try { resolveContPre(career); } catch (e) {} }
      var comp = career.comps[key];
      if (!comp) { career.orderIndex++; continue; }
      if (comp.type === "tournament") {
        var nx = TM.tournament.nextUserMatch(comp.tour, contCtx(career));
        if (nx.end) { career.orderIndex++; continue; }
        career.pending = { key: key, name: comp.name, homeId: nx.homeId, awayId: nx.awayId, ko: nx.ko, tour: true, leg: nx.leg,
          label: nx.phase === "group" ? ((nx.liga ? "Liga · Rodada " : "Grupos · Rodada ") + (nx.groupRound + 1)) : ((nx.faseNome || TM.tournament.koTitle(nx.round)) + (nx.leg ? (nx.leg === 1 ? " · Ida" : " · Volta") : "")) };
        grava(career);
        return career.pending;
      }
      var ko = comp;
      if (ko.championId) { career.orderIndex++; continue; }
      ensureKORound(ko);
      var tie = userTieIn(ko, career.teamId);
      if (ko.aliveUser && tie) {
        // este ramo é de copa de mata-mata puro (não tem estado de torneio),
        // então o nome da fase sai do número de times
        var koLabel = TM.tournament.koTitle(ko.rounds[ko.roundIndex].length * 2);
        if (ko.twoLeg) {
          if (tie[9] === 0) career.pending = { key: key, name: ko.name, homeId: tie[0], awayId: tie[1], ko: true, leg: 1, label: koLabel + " · Ida" };
          else career.pending = { key: key, name: ko.name, homeId: tie[1], awayId: tie[0], ko: true, leg: 2, label: koLabel + " · Volta" };
        } else {
          career.pending = { key: key, name: ko.name, homeId: tie[0], awayId: tie[1], ko: true, label: koLabel };
        }
        grava(career);
        return career.pending;
      }
      // usuário não está nesta fase: resolve automaticamente e segue
      resolveKORoundAuto(career, ko);
      career.orderIndex++;
    }
    career.pending = { seasonEnd: true };
    return career.pending;
  }

  // detecta se a partida do usuário recém-jogada vai para os pênaltis (empate em mata-mata).
  // Retorna { aId, bId } dos dois times, ou null. Não altera estado.
  function userPenContext(career, homeScore, awayScore) {
    var p = career.pending;
    if (!p || p.seasonEnd) return null;
    if (p.key === "inter") return homeScore === awayScore ? { aId: p.homeId, bId: p.awayId } : null;
    if (p.key === "league") return null;
    if (p.tour) return TM.tournament.userPenContext ? TM.tournament.userPenContext(career.comps[p.key].tour, homeScore, awayScore, contCtx(career)) : null;
    var ko = career.comps[p.key];
    var tie = userTieIn(ko, career.teamId);
    if (!tie) return null;
    if (ko.twoLeg) {
      if (tie[9] !== 1) return null; // só decide na volta
      var aggA = tie[5] + awayScore, aggB = tie[6] + homeScore; // volta: mandante é tie[1]
      if (aggA !== aggB) return null;
      var awayA = awayScore, awayB = tie[6];
      return awayA === awayB ? { aId: tie[0], bId: tie[1] } : null;
    }
    return homeScore === awayScore ? { aId: tie[0], bId: tie[1] } : null;
  }

  // aplica o resultado da partida do usuário (placar do ponto de vista real das equipes)
  function applyUserResult(career, homeScore, awayScore, penWinnerId) {
    var p = career.pending;
    if (!p || p.seasonEnd) return;
    try { if (p.homeId && p.awayId) recordForm(career, p.homeId, p.awayId, [homeScore, awayScore]); } catch (e) {}
    if (p.key === "inter") {
      var iw = homeScore > awayScore ? p.homeId : awayScore > homeScore ? p.awayId : (penWinnerId || penaltyWinner(p.homeId, p.awayId));
      career.interChampion = iw;
      if (career.interMatch) career.interMatch.done = true;
    } else if (p.key === "league") {
      var lg = career.comps.league;
      applyResult(lg.table, p.homeId, p.awayId, homeScore, awayScore);
      lg.fixtures[lg.round].forEach(function (fix) {
        if (fix[0] === p.homeId || fix[1] === p.homeId) return; // já é a do usuário
        var res = simMatch(career, fix[0], fix[1], false);
        applyResult(lg.table, fix[0], fix[1], res.score[0], res.score[1]);
      });
      lg.round++;
    } else if (p.tour) {
      TM.tournament.applyUserMatch(career.comps[p.key].tour, homeScore, awayScore, contCtx(career), penWinnerId);
    } else {
      var ko = career.comps[p.key];
      var round = ko.rounds[ko.roundIndex];
      var tie = userTieIn(ko, career.teamId);
      if (ko.twoLeg) {
        if (tie[9] === 0) {                       // ida — registra e aguarda a volta (só consome o slot do calendário)
          tie[5] = homeScore; tie[6] = awayScore; tie[9] = 1;
          career.orderIndex++; career.pending = null;
          career.currentDay = Math.max(career.currentDay || 0, matchDay(career.matchNo || 0));
          career.matchNo = (career.matchNo || 0) + 1;
          grava(career);
          return;
        }
        tie[7] = homeScore; tie[8] = awayScore; tie[9] = 2; decideTwoLeg(tie, penWinnerId);
        if (tie[4] !== career.teamId) ko.aliveUser = false;
        round.forEach(function (t) { if (t[4] == null) resolveTieTwoLeg(career, t); });
      } else {
        var winner = homeScore > awayScore ? tie[0] : awayScore > homeScore ? tie[1] : (penWinnerId || penaltyWinner(tie[0], tie[1]));
        tie[2] = homeScore; tie[3] = awayScore; tie[4] = winner;
        if (winner !== career.teamId) ko.aliveUser = false;
        round.forEach(function (t) { if (t[4] == null) resolveTie(career, t, true); });
      }
      if (round.length === 1) ko.championId = round[0][4];
      ko.roundIndex++;
    }
    career.orderIndex++;
    career.pending = null;
    // avança o calendário (o jogo aconteceu na sua data)
    career.currentDay = Math.max(career.currentDay || 0, matchDay(career.matchNo || 0));
    career.matchNo = (career.matchNo || 0) + 1;
    // registra títulos ao fim da temporada
    checkHonours(career);
    grava(career);
  }

  // os títulos do clube na temporada de agora (o da liga e o Intercontinental só valem no fim dela)
  function titulosDe(career) {
    var c = career.comps, eu = career.teamId;
    function campeao(k) { var x = c[k]; return !!x && (x.championId || (x.tour && x.tour.championId)) === eu; }
    return { leagueChampion: standings(c.league.table)[0].id === eu, cupChampion: campeao("cup"), contChampion: campeao("cont"), cont2Champion: campeao("cont2"),
      mundialChampion: campeao("mundial"), interChampion: !!career.interChampion && career.interChampion === eu };
  }
  function checkHonours(career) {
    if (career.orderIndex < career.order.length) return;
    var c = career.comps;
    var st = standings(c.league.table);
    // guarda a classificação final da liga (usada para classificar à continental)
    career.lastStanding = st.map(function (r) { return r.id; });
    career.lastStandingLg = career.leagueId;                                   // a tabela é DESTA liga (o clube pode subir/cair depois)
    career.lastCupChampion = (c.cup && c.cup.championId) || null;
    career.lastContChampion = (c.cont && c.cont.tour && c.cont.tour.championId) || null;
    // (o registro de quem saiu no meio da temporada com um título é de outro clube: não conta como o desta)
    var already = career.honours.some(function (h) { return h.season === career.season && !h.saiu; });
    if (already || career.unemployed) return;            // (sem clube, a campanha do último clube não é dele)
    var t = titulosDe(career), tit = Object.keys(t).filter(function (k) { return t[k]; }).length;
    try {
      if (tit) { career.clubTotals = career.clubTotals || {}; (career.roster || []).forEach(function (id) { var q = career.clubTotals[id] || (career.clubTotals[id] = { apps: 0, goals: 0, assists: 0, titles: 0 }); q.titles += tit; }); }
    } catch (e) {}
    career.honours.push({
      season: career.season, clubId: career.teamId, clubName: career.teamName,
      leaguePos: st.findIndex(function (r) { return r.id === career.teamId; }) + 1,
      leagueChampion: t.leagueChampion, cupChampion: t.cupChampion, contChampion: t.contChampion, cont2Champion: t.cont2Champion, mundialChampion: t.mundialChampion, interChampion: t.interChampion
    });
  }

  TM.comp = {
    newClubCareer: newClubCareer, newSeason: newSeason, migrateCareer: migrateCareer,
    switchUserClub: switchUserClub, leaveClub: leaveClub, seasonOver: seasonOver, titulosDe: titulosDe, mercadoSemClube: mercadoSemClube, acceptNation: acceptNation, selecoes: selecoes, completaElenco: completaElenco, mundoDeFabrica: mundoDeFabrica, mundoDaRota: mundoDaRota, rotaDeFabrica: rotaDeFabrica, andaSemClube: andaSemClube, generateJobOffers: generateJobOffers,
    computeReputation: computeReputation, reputationLabel: reputationLabel,
    evaluateObjective: evaluateObjective, currentPosition: currentPosition,
    legInfo: legInfo, tieOf: tieOf, resolveContPre: resolveContPre, CONT_PRE_N: CONT_PRE_N, payRoundPrizes: payRoundPrizes, payLeaguePosPrize: payLeaguePosPrize, idolScore: idolScore, IDOL_LEVELS: IDOL_LEVELS, tickDevelopment: tickDevelopment, shiftOverall: shiftOverall, devRate: devRate, repairShapes: repairShapes, contractFactor: contractFactor, valueOf: valueOf, ensureSeason: ensureSeason, seasonOk: seasonOk, rebuildSeason: rebuildSeason,
    matchDay: matchDay, dateOf: dateOf, logDeal: logDeal, peekSchedule: peekSchedule, offsetOfDate: offsetOfDate,
    executeWorldTransfer: executeWorldTransfer, pendingDealFor: pendingDealFor, buildWindows: buildWindows,
    registraInteresse: registraInteresse, interessadosEm: interessadosEm,
    processCalendar: processCalendar, windowOpenNow: windowOpenNow, currentWindow: currentWindow, nextWindowOpenDay: nextWindowOpenDay,
    retireAndRegen: retireAndRegen, applyRegen: applyRegen,
    buildNation: buildNation, nationNextWindow: nationNextWindow, checkNationDeadlines: checkNationDeadlines,
    nationSquadPlayers: nationSquadPlayers, nationTeam: nationTeam, oppNationTeam: oppNationTeam,
    setupNationSeason: setupNationSeason, natRating: natRating, nationPending: nationPending, nationNextDay: nationNextDay,
    applyQualiResult: applyQualiResult, qualiStandings: qualiStandings, ensureQuali: ensureQuali,
    userQualified: userQualified, qualifiedTeams: qualifiedTeams, confedOf: confedOf,
    CONFED: CONFED, CONFED_NAME: CONFED_NAME, CONFED_SLOTS: CONFED_SLOTS,
    advanceWorldCup: advanceWorldCup, applyWorldCupResult: applyWorldCupResult, wcRoundLabel: wcRoundLabel,
    advanceToUserMatch: advanceToUserMatch, applyUserResult: applyUserResult, userPenContext: userPenContext,
    standings: standings, userTeam: userTeam, oppTeam: oppTeam, anyTeam: anyTeam, matchContext: matchContext, contextLabels: contextLabels, recordForm: recordForm,
    userSquad: userSquad, simMatch: simMatch, CURRENCIES: CURRENCIES,
    CUP_NAME: CUP_NAME, cupOf: cupOf, cupName: cupName, cupDivs: cupDivs, topDivOf: topDivOf, pow2Floor: pow2Floor, CONT_NAME: CONT_NAME, REGION: REGION, DIV_UP_MAP: DIV_UP, DIV_DOWN_MAP: DIV_DOWN, PROMO_N: PROMO_N, RELEG_N: RELEG_N,
    FORMATIONS: FORMATIONS, buildLineup: buildLineup, resolvePlayer: resolvePlayer,
    playerVersa: playerVersa, posPenalty: posPenalty, effOverall: effOverall, slotPos: slotPos, adjustForSlot: adjustForSlot, slotPenalty: slotPenalty, specificPenalty: specificPenalty, buildBestLineup: buildBestLineup,
    fieldSlot: fieldSlot, lineupSlot: lineupSlot, slotForLineup: slotForLineup,
    available: available, effectiveXI: effectiveXI, rosterPlayers: rosterPlayers, syncLineup: syncLineup,
    processUserMatch: processUserMatch, recordPlayerStats: recordPlayerStats, dynamicInfo: dynamicInfo, dynValue: dynValue, perfMult: perfMult, resolveIncomingOffer: resolveIncomingOffer,
    counterIncomingOffer: counterIncomingOffer, counterLoanOffer: counterLoanOffer,
    promoteYouth: promoteYouth, generateYouth: generateYouth, youthAttrs: youthAttrs, YOUTH_MAX_AGE: YOUTH_MAX_AGE, ageYouth: ageYouth, maybeIncomingOffer: maybeIncomingOffer,
    clubStance: clubStance, signLoan: signLoan, exerciseLoanBuy: exerciseLoanBuy, returnLoanIn: returnLoanIn,
    resolveLoanOffer: resolveLoanOffer, loanTermLabel: loanTermLabel, fmtMoney: fmtMoney,
    baseBudgetEur: baseBudgetEur
  };
})(window);
