/* TOTAL MATCH — uma temporada inteira do Total Ultimate pelas telas, em Node (ferramentas/lib/tm-node.mjs), com o relógio do aparelho na
   mão do teste (ele passa, vira a semana e a temporada, e volta) e um livro-caixa dos prêmios: cada um pago uma vez, nenhum perdido.
     U1 6 semanas: Rivais, Batalhas, Champions, Draft, DME, Evoluções, mercado, objetivos, empréstimo do dia e o passe de 40 níveis, com a
        página recarregada no meio; numas semanas os prêmios são resgatados na hora, noutras só depois da virada (até três semanas depois)
     U2 o relógio volta (um dia, uma semana, uma temporada) e passa de novo: nada recomeça do zero nem é pago outra vez
     U3 a semana vira com o jogo em andamento: a partida vale pela semana em que começou; e as Eliminatórias pela metade não perdem o prêmio
     U4 Draft: as mesmas ofertas depois de recarregar, o jogo interrompido é um W.O., a entrada cobrada e o prêmio pago uma vez
     U5 mercado: o lance reservado volta, a venda e o leilão se resolvem com o jogo fechado, nada recebido duas vezes, moeda por moeda
     U6 o clube salvo antes (com só a última semana guardada) traz os prêmios dele
     U7 depois de uma carreira de treinador na mesma página, as cartas são as do mundo de fábrica
   Uso: node ferramentas/testar-ultimate-temporada.mjs [--partes N] [--so U1,U2] [--sementes 1,2] [--raiz <pasta do TM>] [-v]. */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { carrega, recarregada, dado } from "./lib/tm-node.mjs";
import { emPartes } from "./lib/partes.mjs";

const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), args = process.argv.slice(2);
const opt = (n, p) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] ? args[i + 1] : p; };
const RAIZ = path.resolve(opt("--raiz", AQUI)), SO = opt("--so", null)?.split(","), VERBOSO = args.includes("-v"), SEMENTES = opt("--sementes", "1,2").split(",").map(Number);
if (args.includes("--partes")) {
  const fora = ["--partes", "--so", "--sementes"], resto = args.filter((a, i) => !fora.includes(a) && !fora.includes(args[i - 1])), tem = b => !SO || SO.includes(b);
  const partes = [...(tem("U1") ? SEMENTES.map(s => ["--so", "U1", "--sementes", String(s)]) : []), ["--so", ["U2", "U3", "U4", "U5", "U6", "U7"].filter(tem).join(",")]].filter(p => p[1]);
  process.exit(await emPartes(import.meta.url, partes.map(p => [...p, ...resto]), +opt("--partes", 3)));
}

let falhas = 0, total = 0;
function bloco(nome, titulo, fn) {
  if (SO && !SO.includes(nome)) return;
  total++;
  const t0 = performance.now(), erros = [], notas = [], ok = (c, msg) => { if (!c) erros.push(msg); return !!c; };
  try { fn(ok, s => notas.push(s)); } catch (e) { erros.push("exceção: " + (e && e.stack || String(e)).split("\n").slice(0, 5).join(" | ")); }
  const vezes = new Map(); erros.forEach(e => vezes.set(e, (vezes.get(e) || 0) + 1));
  console.log(`${vezes.size ? "REPROVOU" : "ok      "} ${nome} ${titulo}${notas.length ? " — " + notas.join("; ") : ""} (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
  if (vezes.size) { falhas++; [...vezes].slice(0, VERBOSO ? 300 : 14).forEach(([e, v]) => console.log("         · " + e + (v > 1 ? ` (${v} vezes)` : ""))); if (vezes.size > 14 && !VERBOSO) console.log(`         · … mais ${vezes.size - 14}`); }
}

const DIA = 86400000, HORA = 3600000, SEMANA = 7 * DIA, MODOS = /^(ultimate|ut-)/;
const TEMP0 = 493 * 6;                                   // a 1ª semana da Temporada 1 do jogo (setembro de 2026)
const naSemana = (w, dia = 0, h = 10) => (TEMP0 + w) * SEMANA + dia * DIA + h * HORA;
const conta = l => l.reduce((m, x) => (m[x] = (m[x] || 0) + 1, m), {}), ordem = o => JSON.stringify(Object.entries(o).sort());
const RANK = pts => [[4400, "Elite 1"], [3500, "Elite 2"], [2800, "Ouro 1"], [2200, "Ouro 2"], [1700, "Ouro 3"], [1250, "Prata 1"], [900, "Prata 2"], [600, "Prata 3"], [350, "Bronze 1"], [160, "Bronze 2"], [1, "Bronze 3"]].find(r => pts >= r[0])?.[1];
const FINAIS = v => "Champions · Rank " + (v >= 10 ? 1 : v >= 8 ? 2 : v >= 6 ? 3 : v >= 4 ? 4 : v >= 2 ? 5 : 6);

class Clube {
  static novo({ ok, onde = "o clube", semente = 1, quando = naSemana(0), reforco = 60 }) {
    const T = new Clube(carrega(RAIZ, "public", { semente, modos: MODOS, agora: quando }), ok, onde, semente);
    T.vai("ut"); T.clica(/Criar meu clube/);
    // um clube já montado: cartas de sobra (o contrato de cada uma acaba) e moedas para o mercado
    if (reforco) { T.TM.ut.openPack(T.s, { n: reforco, lo: 70, hi: 84, rare: 0.4 }); T.s.coins = 300000; T.TM.ut.autoFill(T.s); }
    T.livro = []; T.xp = []; return T;
  }
  constructor(X, ok, onde, semente) { this.ok = ok; this.onde = onde; this.rnd = dado(semente * 7919 + 3); this.livro = []; this.xp = []; this.gols = null; this.noJogo = null; this.fecha = false; this.liga(X); }
  liga(X) {
    this.X = X; const T = this, i = X.TM.ut._i, M = X.TM.utModos, U = X.TM.utTemp, ganha = i.earn, dar = M.darRecompensa, xp = U.ganhaXp;
    i.earn = (s, n, o) => { T.livro.push({ o, n, em: X.agora() }); return ganha(s, n, o); };
    M.darRecompensa = (s, r, o) => { T.livro.push({ o: "+" + o, n: 0, em: X.agora() }); return dar(s, r, o); };
    U.ganhaXp = (s, n, o) => { T.xp.push({ o, n }); return xp(s, n, o); };
    // a partida: o placar do teste (ou sorteado) e os gols de quem está em campo; noJogo() corre com ela em andamento; fecha = o app fechou
    X.TM.matchview = {
      play(_, cfg) {
        T.jogou = cfg; if (T.fecha) return;
        if (T.noJogo) { const f = T.noJogo; T.noJogo = null; f(); }
        const de = p => Math.min(5, Math.floor(-Math.log(1 - T.rnd() * 0.999) * p)), g = T.gols ? T.gols(cfg) : [de(2.2), de(1)], xi = cfg.teamA.players.slice(1, 11);
        cfg.result.score = g; cfg.result.events = Array.from({ length: g[0] }, () => ({ type: "goal", team: 0, playerId: xi[Math.floor(T.rnd() * xi.length)].id }));
        T.res = { gf: g[0], ga: g[1] }; cfg.onDone();
      },
      playShootout(_, p) { const w = T.rnd() < 0.5 ? 0 : 1; T.res.pen = w; p.onDone(w); },
    };
  }
  get TM() { return this.X.TM; }
  get s() { return this.TM.ut.state(); }
  get tela() { return this.TM.ui.current(); }
  falta(m) { this.ok(false, `${this.onde}: ${m}`); }
  confere(v, m) { return this.ok(v, `${this.onde}: ${m}`); }
  passa(ms = 900) { this.X.agora(this.X.agora() + ms); this.X.relogio(ms); }        // (o tempo anda a cada toque, como no aparelho)
  quando(ms) { this.X.agora(ms); this.X.tela.limpaFolhas(); }
  erros() { const e = this.X.erros.splice(0); if (e.length) this.falta("erro na tela: " + e[0].slice(0, 260)); }
  vai(r, p) { this.X.tela.limpaFolhas(); this.TM.ui.go(r, p); this.erros(); this.passa(); }
  toca(n) { n.click(); this.erros(); this.passa(); }
  nos(f) { const out = [], a = n => { if (f(n)) out.push(n); n.childNodes.forEach(a); }; a(this.X.body); a(this.X.tela.app); return out; }
  cls(c) { return this.nos(n => n.classList.contains(c)); }
  tem(re) { return this.X.tela.botao(re); }
  clica(re, obrigatorio = true) { const b = this.tem(re); if (b) this.toca(b); else if (obrigatorio) this.falta(`sem o botão ${re} na tela ${this.tela}: ${this.X.tela.botoes().join(" | ").slice(0, 200)}`); return !!b; }
  recarrega() {
    const antes = JSON.stringify(this.s), Y = recarregada(this.X, Math.floor(this.rnd() * 1e9)); this.liga(Y); const depois = JSON.stringify(this.s); this.ok(depois === antes, `${this.onde}: recarregar mudou o clube: ${depois === antes || dif(ordem(JSON.parse(antes)), ordem(JSON.parse(depois)))}`); this.vai("ut");
  }
  /** o time pronto: o contrato de quem acabou é renovado com os itens e o resto entra pelo automático */
  arruma() {
    const i = this.TM.ut._i;
    for (const c of this.s.cards.filter(c => c.ct <= 1 && c.ln == null && (this.TM.utEvo.emEvolucao(this.s, c.i) || i.inSquad(this.s)[c.i]))) if ((this.s.itens || []).some(it => it.t === "contrato")) { this.X.tela.limpaFolhas(); i.showCard(i.cardData(c), this.s); this.passa(); if (!this.clica(/^Contrato \+/, false)) this.semContrato = (this.semContrato || 0) + 1; }
    this.X.tela.limpaFolhas(); if (!this.TM.utModos.prontoParaJogar(this.s)) return true;
    this.vai("ut-squad"); this.clica(/^Auto$/);
    if (this.TM.utModos.prontoParaJogar(this.s)) { this.TM.ut.openPack(this.s, { n: 20, lo: 72, hi: 84, rare: 0.4 }); this.vai("ut-squad"); this.clica(/^Auto$/); }   // (acabaram os contratos: cartas novas)
    return !this.TM.utModos.prontoParaJogar(this.s);
  }
  /** joga pelo botão da tela e volta pelo Continuar; devolve { gf, ga, v, e } */
  joga(rota, re) {
    if (rota !== "ut-draft-run" && !this.arruma()) { this.falta("sem 11 titulares com contrato"); return null; }
    this.vai(rota); this.res = null; if (!this.clica(re)) return null;
    if (!this.res) { this.falta(`a partida não começou em ${rota}`); return null; }
    this.confere(this.tela === "ut-resultado", `depois da partida, a tela ${this.tela}`); const r = this.res;
    r.e = r.gf === r.ga && r.pen == null; r.v = r.gf > r.ga || r.pen === 0; r.xp = (r.v ? 250 : r.e ? 150 : 100) + Math.min(4, r.gf) * 30; this.xpJogos = (this.xpJogos || 0) + r.xp; this.jogos = (this.jogos || 0) + 1;
    this.clica(/^Continuar$/); return r;
  }
  pagos(re) { return this.livro.filter(l => re.test(l.o)).map(l => l.o); }
  resgata() { for (const r of ["ut-rivals", "ut-batalhas", "ut-champions"]) { this.vai(r); for (let g = 0; g < 30 && this.clica(/^Resgatar( prêmio das Finais)?$/, false); g++); } }
}

for (const semente of SEMENTES) bloco("U1", `a temporada inteira (semente ${semente})`, (ok, nota) => {
  const T = Clube.novo({ ok, onde: `semente ${semente}`, semente }), dever = [], diarios = [], fez = { riv: 0, bat: 0, ch: 0, draft: 0, dme: 0, evo: 0, recarga: 0 }, i = T.TM.ut._i;
  const NA_HORA = [true, false, false, true, false, true]; let divs = [T.s.riv.div], finais = 0;
  for (let w = 0; w < 6; w++) {
    const sem = { riv: 0, bat: 0, elim: null, fin: null }; let compras = 0;
    for (let d = 0; d < 7; d++) {
      T.quando(naSemana(w, d)); const dia = { j: 0, v: 0, g: 0 }, mais = r => { if (r) { dia.j++; dia.g += r.gf; if (r.v) dia.v++; } return r; };
      T.onde = `semente ${semente}, semana ${w + 1}, dia ${d + 1}`; T.vai("ut");
      const lista = T.TM.utTemp.grupos(T.s)[0].lista.map(o => o.id), antesDia = T.livro.length;
      if (d % 2 === 0) { T.vai("ut-store"); T.clica(/^PEGAR$/); T.confere(!T.tem(/^PEGAR$/) && !!T.tem(/^PEGO HOJE$/), "o empréstimo do dia continuou à disposição depois de pego"); }
      for (let k = 0; k < 2; k++) { const r = mais(T.joga("ut-rivals", /^Jogar partida$/)); if (r?.v) sem.riv++; fez.riv++; divs.push(T.s.riv.div); }
      { const p0 = T.s.bat?.w === TEMP0 + w ? T.s.bat.pts : 0; T.arruma(); T.vai("ut-batalhas"); if (T.tem(/^Jogar$/)) { mais(T.joga("ut-batalhas", /^Jogar$/)); fez.bat++; } sem.bat += T.s.bat.pts - p0; }
      T.arruma(); T.vai("ut-champions");
      for (let k = 0; k < 4 && T.tem(/^Jogar (eliminatória|final) \d+$/); k++) {
        const elim = !!T.tem(/^Jogar eliminatória/), r = mais(T.joga("ut-champions", /^Jogar (eliminatória|final) \d+$/)); if (!r) break;
        fez.ch++; if (elim) sem.elim = (sem.elim || 0) + r.v; else sem.fin = (sem.fin || 0) + r.v; if (sem.elim >= 3 && sem.fin == null) { sem.fin = 0; finais++; } T.arruma(); T.vai("ut-champions");
      }
      if (d === 3) {                                         // um Draft por semana, com a página fechada e aberta no meio da montagem
        T.vai("ut-draft"); T.s.fichas ? T.clica(/Usar 1 ficha/) : (T.s.coins = Math.max(T.s.coins, 20000), T.clica(/15\.000 moedas/)); T.clica(/^Entrar$/);
        for (let g = 0; g < 40 && T.tela === "ut-draft-run" && T.s.draft.fase !== "torneio"; g++) { if (g === 6 && w % 2) { T.recarrega(); fez.recarga++; T.vai("ut-draft"); T.clica(/Continuar/); } const o = T.cls(T.s.draft.fase === "formacao" ? "utd-form" : "utd-op"); if (!o.length) { T.falta("Draft sem opções"); break; } T.toca(o[Math.floor(T.rnd() * o.length)]); T.toca(T.cls("utd-confirma")[0]); }
        for (let g = 0; g < 4 && T.s.draft?.fase === "torneio"; g++) { if (!mais(T.joga("ut-draft-run", /Jogar (Rodada|Quartas|Semi|Final)/))) break; fez.draft++; }
        T.confere(T.s.draft?.fase === "fim", `o Draft parou em ${T.s.draft?.fase}`);
      }
      if (d === 1 || d === 5) {                              // DME pelas cartas mais baratas do clube
        for (const id of ["m_elite", "liga", "nacao", "lg_br", "pa_Brazil"]) {
          T.vai("ut-sbc"); T.vai("ut-sbc-build", { id }); if (T.tela !== "ut-sbc-build") continue;
          T.clica(/Montar com as mais baratas/); if (!T.tem(/^Enviar elenco$/)) continue;
          T.clica(/^Enviar elenco$/); T.clica(/^(Enviar|Confirmar|OK|Sim)/); fez.dme++; break;
        }
      }
      if (d === 0) for (const E of T.TM.utEvo.lista()) {     // Evoluções: começa o que cabe
        if (T.TM.utEvo.ativas(T.s).length >= 3 || T.TM.utEvo.status(T.s, E.id) !== "livre") continue;
        T.vai("ut-evo-escolha", { id: E.id }); const c = T.cls("ute-op")[0]; if (!c || E.custo) continue; T.toca(c.childNodes[0]); T.clica(/^Começar Evolução$/); fez.evo++;
      }
      if (d === 2 || d === 4) {                              // mercado: anuncia uma carta fora do time e recebe o que vendeu
        const fora = T.s.cards.filter(c => !i.inSquad(T.s)[c.i] && c.ln == null && !T.TM.utEvo.emEvolucao(T.s, c.i))[0], dc = fora && T.TM.ut.cardData(fora);
        if (dc) { T.vai("ut-market"); T.TM.utMercado.anunciar(dc, T.s); T.clica(/^Anunciar por/); }
        T.vai("ut-market", { aba: "vendas" }); if (T.clica(/^Receber$/, false)) compras++;
      }
      T.vai("ut-store"); for (let g = 0; g < 3 && T.clica(/ABRIR$/, false); g++) { T.clica(/^Revelar tudo$/, false); T.vai("ut-store"); }
      for (let g = 0; g < 4 && T.clica(/ESCOLHER$/, false); g++) { T.toca(T.cls("utm-esc-op")[0].childNodes[0]); T.clica(/^Ficar com/); T.vai("ut-store"); }
      if (d === 4) { T.recarrega(); fez.recarga++; }
      if (d === 6 && w < 5) { T.vai("ut-temporada"); if (w % 2) T.clica(/^Resgatar \d+ prêmios?$/, false); if (NA_HORA[w]) T.resgata(); }
      // os objetivos do dia: quem cumpriu, recebeu uma vez
      const novos = T.livro.slice(antesDia).map(l => l.o); for (const [id, n, tx] of [["d_jogar3", dia.j >= 3, "Jogue 3 partidas em qualquer modo"], ["d_vencer2", dia.v >= 2, "Vença 2 partidas"], ["d_gols5", dia.g >= 5, "Marque 5 gols"]]) if (lista.includes(id)) { const v = novos.filter(o => o === "+Objetivo: " + tx).length; T.confere(v === +n, `objetivo "${tx}" (${dia.j} jogos, ${dia.v} vitórias, ${dia.g} gols) pago ${v} vezes`); diarios.push(v); }
    }
    dever.push(sem);
  }
  T.onde = `semente ${semente}`; const antes = T.s.temp, nivel = T.TM.utTemp.nivelDe(antes.xp), xpAntes = antes.xp, base = T.TM.utTemp.tempNome(antes.id), xp = T.xpJogos + T.xp.reduce((a, x) => a + x.n, 0) + 300 * fez.dme;
  T.quando(naSemana(6)); T.recarrega(); T.vai("ut-temporada"); T.resgata();     // a temporada vira: o que sobrou é entregue ou resgatado
  // o livro-caixa
  const deve = [], pago = T.pagos(/^(Rivais · \d|Batalhas · |Champions · |Eliminatórias)/);
  for (const e of dever) { [2, 4, 7].filter(m => e.riv >= m).forEach(m => deve.push(`Rivais · ${m} vitórias`)); if (e.bat > 0) deve.push("Batalhas · " + RANK(e.bat)); if (e.elim != null) deve.push("Eliminatórias"); if (e.fin != null) deve.push(FINAIS(e.fin)); }
  const D = conta(deve), P = conta(pago.map(o => (o === "Champions · Eliminatórias" ? "Eliminatórias" : o))); for (const k of new Set([...Object.keys(D), ...Object.keys(P)])) T.confere((D[k] || 0) === (P[k] || 0), `${k}: ganho em ${D[k] || 0} semanas, pago ${P[k] || 0} vezes`);
  const niveis = T.pagos(/nível \d+$/); for (let n = 1; n <= 40; n++) { const v = niveis.filter(o => o === `+${base} · nível ${n}`).length; T.confere(v === +(n <= nivel), `passe da temporada, nível ${n} (chegou ao ${nivel}): pago ${v} vezes`); }
  T.confere(nivel === 40, `o passe parou no nível ${nivel} de 40`);
  const unicos = conta(T.pagos(/^\+(Objetivo: |Evolução |Acesso)/)); for (const [o, v] of Object.entries(unicos)) if (/Jogue uma|Abra um pacote|Complete um DME|50 partidas|30 partidas|100 gols|Evolução |10 DME/.test(o)) T.confere(v === 1, `${o.slice(1)}: pago ${v} vezes`);
  T.confere(xpAntes === Math.min(40000, xp), `XP da temporada ${xpAntes}, o que foi ganho ${xp}`); T.confere(T.s.temp.id === antes.id + 1 && T.s.temp.xp < 9000, "a temporada não virou"); T.confere(divs.every((d, k) => !k || d <= divs[k - 1]), "a divisão desceu");
  T.confere(!T.semContrato, `${T.semContrato} vezes com contrato guardado e nenhum na folha da carta (só os 14 primeiros itens apareciam)`);
  T.confere(new Set(T.s.cards.map(c => c.i)).size === T.s.cards.length && new Set(T.s.cards.map(c => c.p)).size === T.s.cards.length, "carta repetida no clube");
  nota(`${T.jogos} jogos, ${xp} XP (Rivais ${fez.riv}, Batalhas ${fez.bat}, Champions ${fez.ch} com ${finais} Finais, Draft ${fez.draft}), ${fez.dme} DME, ${T.s.evo.feitas.length} de ${fez.evo} Evoluções, Divisão ${divs[0]} → ${divs.at(-1)}, nível ${nivel}, ${pago.length} prêmios de semana (deviam ser ${deve.length}), ${fez.recarga + 1} recargas`);
});

bloco("U2", "o relógio que volta e passa de novo", (ok, nota) => {
  const T = Clube.novo({ ok, onde: "relógio", semente: 5, quando: naSemana(2, 1) }), foto = () => { const s = T.s; T.TM.utTemp.grupos(s); T.TM.utModos.batEstado(s); T.TM.utModos.chEstado(s); return ordem({ xp: s.temp.xp, pegos: s.temp.pegos, t: s.objT, dia: [s.objs.dia, s.objs.dp, s.objs.dok], sem: [s.objs.sem, s.objs.sp, s.objs.sok], riv: [s.riv.sem.w, s.riv.sem.v, s.riv.sem.ok], bat: [s.bat.w, s.bat.pts, s.bat.feitos], ch: [s.champ.w, s.champ.fase, s.champ.ej, s.champ.fj] }); };
  T.gols = () => [3, 0]; for (let k = 0; k < 5; k++) T.joga("ut-rivals", /^Jogar partida$/); for (let k = 0; k < 3; k++) T.joga("ut-batalhas", /^Jogar$/); for (let k = 0; k < 5; k++) T.joga("ut-champions", /^Jogar (eliminatória|final)/);
  T.vai("ut-rivals"); T.clica(/^Resgatar$/); T.vai("ut-temporada"); T.clica(/^Resgatar \d+ prêmios?$/); T.vai("ut-store"); T.clica(/^PEGAR$/);
  T.vai("ut-sbc-build", { id: "m_80" }); { const r = T.s.sbcRep; r.m_80 = { w: T.TM.ut._i.weekOf(), n: 5 }; T.TM.ut.save(); }   // (o limite da semana já usado)
  const aqui = T.X.agora(), a = foto(), pagou = () => ordem(conta(T.livro.map(l => l.o).filter(o => /Rivais · \d|Batalhas · [EOPB]|Champions · |Eliminat|nível|Objetivo/.test(o)))), p0 = pagou(); let voltas = 0;
  for (const [nome, ms] of [["um dia atrás", -DIA], ["um dia à frente", DIA], ["uma semana à frente", SEMANA], ["três semanas à frente", 3 * SEMANA], ["a temporada seguinte", 6 * SEMANA], ["a temporada anterior", -6 * SEMANA]]) {
    T.onde = "relógio em " + nome; const pAntes = pagou(); T.quando(aqui + ms); T.vai("ut"); for (const r of ["ut-rivals", "ut-batalhas", "ut-champions", "ut-temporada", "ut-obj", "ut-store", "ut-sbc"]) T.vai(r); T.recarrega();
    T.quando(aqui); T.vai("ut"); voltas++; T.onde = `depois do relógio em ${nome}`; const b = foto(); T.confere(b === a, `o estado mudou: ${dif(a, b)}`);
    T.vai("ut-store"); T.confere(!T.tem(/^PEGAR$/), "o empréstimo do dia à disposição de novo"); T.confere(!T.TM.utDme.situacao(T.s, T.TM.utDme.porId("m_80")).pode, "o DME repetível voltou a zero na mesma semana");
    // indo à temporada seguinte, só o que ficou por resgatar no passe pode ter sido pago
    const p1 = pagou(); T.confere(p1 === pAntes || /temporada seguinte|semanas à frente/.test(nome) && Object.entries(conta(T.livro.map(l => l.o).filter(o => /nível/.test(o)))).every(([, v]) => v === 1), `prêmio pago com o relógio mexido: ${dif(pAntes, p1)}`);
  }
  // o prêmio da semana resgatado lá na frente não é pago de novo quando o relógio volta e a semana acaba outra vez
  T.onde = "resgate e volta"; T.quando(aqui + SEMANA); T.resgata(); const p2 = pagou(); T.quando(aqui); T.vai("ut"); T.vai("ut-batalhas"); T.confere(/já foi resgatado/.test(T.X.tela.texto()), "a semana que voltou não diz que o prêmio já foi resgatado");
  T.quando(aqui + SEMANA); T.vai("ut"); T.resgata(); T.confere(pagou() === p2, `pago de novo: ${dif(p2, pagou())}`); const x = conta(T.livro.map(l => l.o)); T.confere(x["Batalhas · " + RANK(T.s.arq?.bat?.find(e => e.id === TEMP0 + 2)?.e.pts ?? 0)] === 1 && x["Champions · Rank 5"] === 1 && x["Rivais · 4 vitórias"] === 1, `os prêmios da semana: ${ordem(x).slice(0, 300)}`);
  nota(`${voltas} idas e voltas, ${T.livro.length} lançamentos`);
});
function dif(a, b) { const A = new Map(JSON.parse(a)), B = new Map(JSON.parse(b)); return [...new Set([...A.keys(), ...B.keys()])].filter(k => JSON.stringify(A.get(k)) !== JSON.stringify(B.get(k))).map(k => `${k}: ${JSON.stringify(A.get(k))} → ${JSON.stringify(B.get(k))}`).join("; ").slice(0, 420); }

bloco("U3", "a semana vira no meio do jogo", (ok) => {
  const T = Clube.novo({ ok, onde: "virada", semente: 6, quando: naSemana(1, 6, 12) }), vira = () => T.quando(naSemana(2, 0, 0) + 5000), volta = () => T.quando(naSemana(1, 6, 23)), pagou = o => T.livro.filter(l => l.o === o).length;
  T.gols = () => [2, 0]; for (let k = 0; k < 3; k++) T.joga("ut-rivals", /^Jogar partida$/); for (let k = 0; k < 1; k++) T.joga("ut-batalhas", /^Jogar$/);
  volta(); T.noJogo = vira; T.joga("ut-rivals", /^Jogar partida$/);                     // a 4ª vitória começa no domingo e acaba na segunda
  T.vai("ut-rivals"); T.confere(T.s.riv.sem.w === TEMP0 + 2 && T.s.riv.sem.v === 0, `a vitória de domingo contou na semana nova (${T.s.riv.sem.v})`); T.resgata();
  T.confere(pagou("Rivais · 2 vitórias") === 1 && pagou("Rivais · 4 vitórias") === 1, `os prêmios dos Rivais da semana que virou: 2 vitórias ${pagou("Rivais · 2 vitórias")}, 4 vitórias ${pagou("Rivais · 4 vitórias")}`); T.confere(T.pagos(/^Batalhas · [EOPB]/).length === 1, "o prêmio das Batalhas da semana que virou");
  // a Champions: uma eliminatória atravessa a virada; e as Finais também
  const C = Clube.novo({ ok, onde: "Champions na virada", semente: 7, quando: naSemana(1, 6, 8) }); C.gols = () => [2, 0]; for (let k = 0; k < 4; k++) C.joga("ut-rivals", /^Jogar partida$/); C.joga("ut-champions", /^Jogar eliminatória/);
  C.noJogo = () => C.quando(naSemana(2, 0, 0) + 5000); C.joga("ut-champions", /^Jogar eliminatória/); C.resgata();
  const e = C.livro.filter(l => l.o === "Champions · Eliminatórias"); C.confere(e.length === 1 && e[0].n === 2000, `as Eliminatórias interrompidas pela virada com 2 vitórias: ${JSON.stringify(e.map(x => x.n))}, deviam pagar 2.000 uma vez`);
  const F = Clube.novo({ ok, onde: "Finais na virada", semente: 8, quando: naSemana(1, 6, 8) }); F.gols = () => [2, 0]; for (let k = 0; k < 4; k++) F.joga("ut-rivals", /^Jogar partida$/); for (let k = 0; k < 4; k++) F.joga("ut-champions", /^Jogar (eliminatória|final)/);
  F.noJogo = () => F.quando(naSemana(2, 0, 0) + 5000); F.joga("ut-champions", /^Jogar final 2$/); F.resgata(); F.confere(F.livro.filter(l => l.o === "Champions · Rank 5").length === 1, `2 vitórias nas Finais (a 2ª acabou depois da virada): ${F.pagos(/^Champions · /).join(", ") || "nada"}`);
  // as 10 finais jogadas e o prêmio por resgatar
  const G = Clube.novo({ ok, onde: "Finais encerradas", semente: 9, quando: naSemana(1, 4, 8) }); G.gols = () => [1, 0]; for (let k = 0; k < 4; k++) G.joga("ut-rivals", /^Jogar partida$/); for (let k = 0; k < 13; k++) G.joga("ut-champions", /^Jogar (eliminatória|final)/);
  G.confere(G.s.champ.fase === "fim", `as Finais em ${G.s.champ.fase}`); G.quando(naSemana(2, 1)); G.vai("ut"); G.confere(!!G.tem(/Recompensa da Champions/), "o hub não avisa o prêmio da Champions"); G.resgata(); G.confere(G.livro.filter(l => l.o === "Champions · Rank 1").length === 1, `o prêmio das 10 vitórias depois da virada: ${G.pagos(/^Champions · /).join(", ") || "nada"}`);
});

bloco("U4", "o Draft recarregado e interrompido", (ok) => {
  const T = Clube.novo({ ok, onde: "Draft", semente: 11, quando: naSemana(0, 2) }), ops = () => JSON.stringify([T.s.draft.fase, T.s.draft.fOps, T.s.draft.capOps, T.s.draft.ofs, T.s.draft.resOps]); T.s.fichas = 1; const moedas = T.s.coins;
  T.vai("ut-draft"); T.clica(/Usar 1 ficha/); T.clica(/^Entrar$/); T.confere(T.s.fichas === 0 && T.s.coins === moedas, "a ficha");
  for (let g = 0; g < 40 && T.s.draft.fase !== "torneio"; g++) { const a = ops(); if (g % 5 === 1) { T.recarrega(); T.vai("ut-draft"); T.clica(/Continuar/); T.confere(ops() === a, "as ofertas mudaram ao recarregar"); } T.toca(T.cls(T.s.draft.fase === "formacao" ? "utd-form" : "utd-op")[0]); T.toca(T.cls("utd-confirma")[0]); }
  T.gols = () => [1, 0]; T.joga("ut-draft-run", /Jogar Rodada 1/); T.vai("ut-draft-run"); T.fecha = true; T.clica(/Jogar Quartas/); T.fecha = false; T.confere(!T.pagos(/^\+Draft/).length, "prêmio antes do fim");
  T.recarrega(); T.vai("ut-draft"); T.confere(T.tela === "ut-draft-run" && T.s.draft.fase === "fim" && T.s.draft.vit === 1, `o jogo interrompido: ${T.s.draft?.fase}, ${T.s.draft?.vit} vitórias`); for (let k = 0; k < 2; k++) { T.recarrega(); T.vai("ut-draft-run"); } T.vai("ut-draft");
  T.confere(T.pagos(/^\+Draft/).join() === "+Draft · 1 vitória", `o prêmio: ${T.pagos(/^\+Draft/).join(", ")}`); T.confere(T.s.draftRec.runs === 1 && !T.s.draft, "o Draft encerrado ficou no caminho");
});

bloco("U5", "o mercado com o jogo fechado", (ok, nota) => {
  const T = Clube.novo({ ok, onde: "mercado", semente: 12, quando: naSemana(3, 2) }), K = () => T.TM.utMercado._t, s0 = T.s.coins; let gasto = 0, ganho = 0; const antes = T.livro.length, cont0 = T.s.cards.length + 0;
  // lances em vários leilões, com o relógio passando e voltando; a conta: saldo + reservado = começo − comprado + vendido + o resto do livro
  const reservado = () => Object.values(T.s.mkt.obs).reduce((a, o) => a + (o.E?.quem === "eu" && !o.E.f ? o.E.res || 0 : 0), 0), livro = () => T.livro.slice(antes).reduce((a, l) => a + (/^\+/.test(l.o) ? 0 : l.n), 0), comprado = () => T.s.mkt.hist.filter(h => h.k === "c").reduce((a, h) => a + h.preco, 0);
  const confere = q => { const d = T.s.coins + reservado() + comprado() - s0 - livro(); T.confere(d === 0, `${q}: ${d} moedas de diferença`); };
  T.vai("ut-market"); let n = 0; for (const A of K().mercado(T.s, T.X.agora()).slice().sort((a, b) => a.fim - b.fim)) { if (n >= 8) break; if (A.bin > 60000) continue; const r = K().darLance(T.s, A); T.passa(); if (r.ok) n++; } T.confere(n >= 6, `só ${n} lances aceitos`); confere("com os lances");
  { const A = K().mercado(T.s, T.X.agora()).filter(x => x.bin < 40000 && !T.s.mkt.obs[x.id])[0]; T.confere(!!K().compraJa(T.s, A).ok, "o compre já"); T.confere(!!K().compraJa(T.s, A).erro, "o mesmo anúncio comprado duas vezes"); confere("com o compre já"); }
  const fora = T.s.cards.filter(c => !T.TM.ut._i.inSquad(T.s)[c.i]).slice(0, 5); for (const c of fora) { T.vai("ut-market"); T.TM.utMercado.anunciar(T.TM.ut.cardData(c), T.s); T.clica(/^Anunciar por/); } T.confere(T.s.mkt.sell.length === 5, `${T.s.mkt.sell.length} anúncios`);
  for (const ms of [20 * 60000, -DIA, 2 * HORA, DIA, -2 * HORA, 3 * DIA]) { T.quando(T.X.agora() + ms); T.recarrega(); T.vai("ut-market"); confere("depois do relógio em " + ms / HORA + " h"); }
  T.confere(!Object.values(T.s.mkt.obs).some(o => o.E?.res && o.E.quem !== "eu"), "moedas reservadas num leilão que não é mais meu"); T.confere(T.s.mkt.sell.every(L => L.sold || L.exp), "um anúncio sem fim depois de dias");
  const vend = T.s.mkt.sell.filter(L => L.sold), vale = vend.reduce((a, L) => a + Math.floor((L.preco || L.bin) * 0.95), 0); T.vai("ut-market", { aba: "vendas" }); const c1 = T.s.coins; if (vend.length) T.clica(/^Receber$/); T.confere(Math.abs(T.s.coins - c1 - vale - T.livro.filter(l => l.em > T.X.agora() - 2000 && !/Vendas/.test(l.o) && l.o[0] !== "+").reduce((a, l) => a + l.n, 0)) <= vend.length, `recebeu ${T.s.coins - c1} por ${vend.length} vendas de ${vale}`);
  T.recarrega(); T.vai("ut-market", { aba: "vendas" }); T.confere(!T.tem(/^Receber$/) && K().recebe(T.s).moedas === 0, "a venda recebida de novo"); confere("no fim"); gasto = comprado(); ganho = vale;
  T.confere(cont0 + T.s.mkt.hist.filter(h => h.k === "c").length - vend.length === K().contaCartas(T.s), `cartas: ${cont0} + ${T.s.mkt.hist.filter(h => h.k === "c").length} compradas − ${vend.length} vendidas ≠ ${K().contaCartas(T.s)}`);
  nota(`${n} lances, ${T.s.mkt.hist.filter(h => h.k === "c").length} cartas compradas por ${gasto}, ${vend.length} de 5 vendidas por ${ganho}`);
});

bloco("U6", "o clube salvo antes", (ok) => {
  const T = Clube.novo({ ok, onde: "save antigo", semente: 13, quando: naSemana(3, 1) }), s = T.s, w = TEMP0 + 3; T.vai("ut-champions");
  s.batAntiga = { w: w - 1, pts: 950 }; s.champAntiga = { w: w - 1, v: 6 }; s.riv.sem = { w: w - 1, v: 5, j: 6, ok: { 2: 1 } }; delete s.arq; T.TM.ut.save(); T.recarrega(); T.resgata(); T.recarrega(); T.resgata();
  T.confere(T.pagos(/^(Rivais · \d|Batalhas · [EOPB]|Champions · )/).sort().join() === "Batalhas · Prata 2,Champions · Rank 3,Rivais · 4 vitórias", `os prêmios do save antigo: ${T.pagos(/^(Rivais · \d|Batalhas · [EOPB]|Champions · )/).join(", ")}`);
});

bloco("U7", "depois de uma carreira de treinador na mesma página", (ok) => {
  const T = Clube.novo({ ok, onde: "depois do treinador", semente: 14 }), foto = () => JSON.stringify(T.s.cards.map(c => { const d = T.TM.ut.cardData(c); return d ? [c.i, d.ov, d.p.age, d.club && d.club.id] : [c.i, "sem jogador"]; })), pool = () => JSON.stringify(T.TM.ut._i.pool().slice(0, 4000).map(p => [p.id, p.overall, p.age])), a = foto(), b = pool(), C = T.TM.comp, id = T.TM.data.league("br").clubIds[3];
  const c = C.newClubCareer(id, { clubId: id, currency: "eur", injection: 0, coachName: "T", coachMode: "create", board: "intermediaria", role: "treinador" }); c.noSack = true; T.TM.storage.saveCoachCareer(c); T.TM.ui.go("coach-hub");
  for (let k = 0; k < 3; k++) { const x = T.TM.storage.coachCareer(); x.orderIndex = 0; C.newSeason(x); T.TM.storage.saveCoachCareer(x); T.TM.ui.go("coach-hub"); } T.X.erros.splice(0);
  T.confere(foto() !== a, "a carreira não mudou o mundo (o caso não testa nada)"); T.vai("ut"); T.confere(foto() === a, "as cartas com os jogadores envelhecidos (ou aposentados) da carreira"); T.confere(pool() === b, "os sorteios com os jogadores da carreira");
});

console.log(`${falhas ? "REPROVOU" : "PASSOU"}: ${total - falhas} de ${total} blocos (${RAIZ === AQUI ? "esta pasta" : RAIZ})`);
process.exit(falhas ? 1 : 0);
