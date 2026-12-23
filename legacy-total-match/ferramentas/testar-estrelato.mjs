/* TOTAL MATCH — o Rumo ao Estrelato inteiro pelas telas, em Node (ferramentas/lib/tm-node.mjs), com um livro-caixa do que aconteceu em
   cada partida conferido contra o que a carreira mostra: a temporada, a passagem pelo clube e a trajetória.
     E1 10 temporadas seguidas em 4 ligas (br, en, us, ch), como titular e como banco, com transferência, empréstimo e volta, contrato que
        acaba, renovação, pedido para sair, proposta recusada e a página recarregada (no meio da semana, no fim da temporada, na
        apresentação): nenhuma trava, repete, pula ou perde jogo, gol, assistência, nota ou dinheiro
     E2 sem clube e com todas as propostas recusadas ou retiradas: a carreira segue (chegam outras)
     E3 o fim do contrato conta a passagem uma vez só na trajetória, também no jogo salvo que já contou duas; a média é a da temporada
     E4 a decisão do técnico no dia de jogo é uma só: voltar e recarregar não sorteia outra; e o treino da semana conta uma vez, também
        para quem sai da tela depois do último dia
     E5 depois de uma carreira de treinador na mesma página, o mundo do Estrelato (e do jogo rápido) é o de fábrica
   Uso: node ferramentas/testar-estrelato.mjs [--partes N] [--so E1,E2] [--ligas br,en] [--anos 10] [--sementes 1,2] [--raiz <pasta do TM>] [-v]. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { carrega, recarregada, dado } from "./lib/tm-node.mjs";
import { emPartes } from "./lib/partes.mjs";

const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), args = process.argv.slice(2);
const opt = (n, p) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] ? args[i + 1] : p; };
const RAIZ = path.resolve(opt("--raiz", AQUI)), SO = opt("--so", null)?.split(","), VERBOSO = args.includes("-v");
const LIGAS = opt("--ligas", "br,en,us,ch").split(","), ANOS = +opt("--anos", 10), SEMENTES = opt("--sementes", "1").split(",").map(Number);
if (args.includes("--partes")) {
  const resto = args.filter((a, i) => !["--partes", "--so", "--ligas"].includes(a) && !["--partes", "--so", "--ligas"].includes(args[i - 1])), tem = b => !SO || SO.includes(b);
  const partes = [...(tem("E1") ? LIGAS.map(l => ["--so", "E1", "--ligas", l]) : []), ["--so", ["E2", "E3", "E4", "E5"].filter(tem).join(",")]].filter(p => p[1]);
  process.exit(await emPartes(import.meta.url, partes.map(p => [...p, ...resto]), +opt("--partes", 4)));
}

let falhas = 0, total = 0;
function bloco(nome, titulo, fn) {
  if (SO && !SO.includes(nome)) return;
  total++;
  const t0 = performance.now(), erros = [], notas = [], ok = (c, msg) => { if (!c) erros.push(msg); return !!c; };
  try { fn(ok, s => notas.push(s)); } catch (e) { erros.push("exceção: " + (e && e.stack || String(e)).split("\n").slice(0, 4).join(" | ")); }
  const vezes = new Map(); erros.forEach(e => vezes.set(e, (vezes.get(e) || 0) + 1));
  console.log(`${vezes.size ? "REPROVOU" : "ok      "} ${nome} ${titulo}${notas.length ? " — " + notas.join("; ") : ""} (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
  if (vezes.size) { falhas++; [...vezes].slice(0, VERBOSO ? 300 : 14).forEach(([e, v]) => console.log("         · " + e + (v > 1 ? ` (${v} vezes)` : ""))); if (vezes.size > 14 && !VERBOSO) console.log(`         · … mais ${vezes.size - 14}`); }
}

const MODOS = /^rae/, zero = () => ({ jogos: 0, gols: 0, assist: 0 }), soma = (a, o) => { a.jogos += o.jogos; a.gols += o.gols; a.assist += o.assist; };
const acha = (n, f) => (f(n) ? n : n.childNodes.map(k => acha(k, f)).find(Boolean));
class Jogador {
  static novo({ liga = "br", nivel = "titular", pos = "FW", edicao = "pro", semente = 1, idade = 18, ok, onde = liga }) {
    const T = new Jogador(carrega(RAIZ, edicao, { semente, modos: MODOS }), ok, onde, semente), r = T.TM.data.clubRating, clubes = T.TM.data.league(liga).clubIds.slice().sort((a, b) => r(a) - r(b));
    T.vai("rae"); T.TM.rae.cria({ nome: "Teste", pos, idade, clubId: nivel === "titular" ? clubes[2] : clubes.at(-2), foco: "sho" });
    // o titular chega pronto; o do banco, garoto num clube grande
    if (nivel === "titular") T.muda(c => { Object.keys(c.attrs).forEach(k => { c.attrs[k] = Math.max(c.attrs[k], 70); }); c.overall = 74; c.potential = 90; c.conf = 75; c.energia = 100; T.TM.rae.recalcStatus(c); });
    T.zera(); return T;
  }
  constructor(X, ok, onde, semente = 1) { this.ok = ok; this.onde = onde; this.rnd = dado(semente * 6607 + 5); this.liga(X); this.total = zero(); this.fez = {}; }
  liga(X) { this.X = X; const go = X.TM.ui.go, T = this; X.TM.ui.go = (r, p) => { if (r === "rae-resultado" && p && p.out) T.anota(p.out); return go(r, p); }; }
  get TM() { return this.X.TM; }
  get c() { return this.TM.rae.carreira(); }
  get tela() { return this.TM.ui.current(); }
  falta(m) { this.ok(false, `${this.onde}, ${this.c?.seasonYear}: ${m}`); }
  confere(v, m) { return this.ok(v, `${this.onde}, ${this.c?.seasonYear}: ${m}`); }
  erros() { const e = this.X.erros.splice(0); if (e.length) this.falta("erro na tela: " + e[0].slice(0, 260)); }
  vai(r, p) { this.TM.ui.go(r, p); this.erros(); }
  clica(re, obrigatorio = true) { const b = this.X.tela.botao(re); if (b) b.click(); else if (obrigatorio) this.falta(`sem o botão ${re} na tela ${this.tela}: ${this.X.tela.botoes().join(" | ").slice(0, 200)}`); this.erros(); return !!b; }
  confirma(re) { const v = this.clica(re); this.X.tela.limpaFolhas(); return v; }
  muda(fn) { const c = this.c; fn(c); this.TM.rae.salva(c); }
  zera() { this.temp = { ...zero(), soma: 0, rodadas: 0 }; this.pass = zero(); }
  anota(o) {
    this.ultima = o; this.temp.rodadas++;
    if (o.esc.joga !== "titular" && o.esc.joga !== "entra") { this.fez.banco = (this.fez.banco || 0) + 1; return; }
    const j = { jogos: 1, gols: o.gols, assist: o.assist }; soma(this.temp, j); this.temp.soma += o.nota; soma(this.pass, j); soma(this.total, j); this.fez.jogos = (this.fez.jogos || 0) + 1;
  }
  recarrega() {
    const antes = JSON.stringify(this.c), Y = recarregada(this.X, Math.floor(this.rnd() * 1e9)); this.liga(Y); this.ok(JSON.stringify(this.c) === antes, `${this.onde}: recarregar mudou a carreira`); this.vai("rae-hub");
  }
  /** a semana e o jogo, pelos botões do hub */
  rodada({ recarrega = false } = {}) {
    this.vai("rae-hub"); if (!this.clica(/Treinar a semana|Dia de jogo/)) return false;
    for (let g = 0; g < 9 && this.tela === "rae-semana"; g++) {
      if (recarrega && g === 2) { this.recarrega(); this.clica(/Treinar a semana|Dia de jogo/); if (this.tela !== "rae-semana") break; }
      if (this.X.tela.botao(/Ir para o jogo/)) { this.clica(/Ir para o jogo/); break; }
      const c = this.c, quer = c.energia < 62 ? "Descanso" : this.rnd() < 0.5 ? "Treino tático" : "Treino técnico";
      const b = acha(this.X.tela.app, n => n.tagName === "button" && /rae-ativ\b/.test(n.className) && n.textContent.includes(quer)); if (!b) { this.falta("sem a atividade " + quer); return false; } b.click(); this.erros();
    }
    if (this.tela !== "rae-jogo") { this.falta("a semana não chegou ao jogo: " + this.tela); return false; }
    const n = this.c.rodada; this.clica(/Jogar a partida/); this.confere(this.c.rodada === n + 1 && this.tela === "rae-resultado", `a partida não contou (rodada ${this.c.rodada}, tela ${this.tela})`);
    return true;
  }
  /** aceita a proposta: assina, escolhe a camisa, responde e é apresentado (opcional: a página recarregada no meio) */
  assina(id, { recarrega = false } = {}) {
    const p = this.c.mercado.propostas.find(x => x.id === id), antes = this.c, pass = { ...this.pass }, hist = antes.mercado.historico.length, deLivre = antes.mercado.livre;
    this.vai("rae-proposta", { id }); this.clica(/^(Aceitar|Renovar)$/);
    if (p.tipo === "renovacao") { const c = this.c; this.confere(c.mercado.contrato.ate === antes.seasonYear + p.anos && c.mercado.contrato.salario === p.salario && c.dinheiro === antes.dinheiro + p.luvas, "a renovação não valeu"); return this.conta("renovação"); }
    if (this.X.tela.botao(/^Pedir para sair$/)) { this.confirma(/^Pedir para sair$/); this.conta("pediu para sair"); }
    if (this.tela !== "rae-apresentacao") { this.falta(`a proposta (${p.tipo}) não chegou à apresentação: ${this.tela}`); return; }
    if (recarrega) { this.recarrega(); this.confere(this.c.clubId === antes.clubId && this.c.mercado.propostas.some(x => x.id === id), "recarregar na apresentação perdeu a proposta"); this.vai("rae-apresentacao", { id }); }
    this.X.relogio(2000); this.clica(/Ir para a assinatura/); this.clica(/^Assinar$/); this.clica(/^Vestir a/); this.clica(/ganhar minha vaga/); this.clica(/^Começar no/);
    const c = this.c, h = c.mercado.historico, novo = h.slice(0, h.length - hist);
    this.confere(c.clubId === p.clubId && c.leagueId === this.TM.data.club(p.clubId).leagueId && !c.mercado.livre, `não é do ${p.clubName}`);
    this.confere(c.dinheiro === antes.dinheiro + (p.luvas || 0), `as luvas: ${c.dinheiro - antes.dinheiro} (eram ${p.luvas})`);
    if (!deLivre) this.confere(novo.length === 1 && novo[0].clubId === antes.clubId && novo[0].jogos === pass.jogos && novo[0].gols === pass.gols && novo[0].assist === pass.assist, `a passagem gravada ${JSON.stringify(novo.map(x => [x.clubName, x.jogos, x.gols]))} e foi ${JSON.stringify(pass)}`);
    this.pass = zero(); this.conta(p.tipo); this.trajetoria();
  }
  conta(k) { this.fez[k] = (this.fez[k] || 0) + 1; }
  /** a soma da trajetória é a soma das partidas */
  trajetoria() {
    const M = this.c.mercado, s = zero(); M.historico.forEach(h => soma(s, h)); soma(s, M.clube);
    this.confere(s.jogos === this.total.jogos && s.gols === this.total.gols && s.assist === this.total.assist, `a trajetória soma ${s.jogos} jogos, ${s.gols} gols, ${s.assist} assist. e foram ${this.total.jogos}, ${this.total.gols}, ${this.total.assist}`);
    this.vai("rae-trajetoria"); this.confere(this.X.tela.texto().includes(M.livre ? "Sem clube desde" : `desde ${M.clube.desde}`), "a trajetória não abre");
  }
  /** uma proposta desse tipo na mesa (as do jogo são ao acaso) */
  proposta(tipo, sobre = {}) {
    const c = this.c, r = this.TM.data.clubRating, alvo = this.TM.data.world().clubs.filter(k => k.id !== c.clubId && Math.abs(r(k.id) - r(c.clubId)) <= 5); let id = null;
    this.muda(k => { const p = this.TM.raeMercado.montaProposta(k, alvo[Math.floor(this.rnd() * alvo.length)], tipo); Object.assign(p, sobre); k.mercado.propostas.unshift(p); id = p.id; }); return id;
  }
  /** a temporada inteira: `acontece(rodada)` entre um jogo e outro. Confere o fim e começa a seguinte */
  temporada(acontece = () => {}, { recarrega = 0 } = {}) {
    const c0 = this.c, T0 = this.TM.raeMercado.tamanhoTemporada(c0), ini = c0.rodada;
    for (let g = 0; g < 60 && !this.c.mercado.fimPendente; g++) { acontece(g); if (!this.rodada({ recarrega: recarrega && g % recarrega === 1 })) return false; }
    const c = this.c, M = c.mercado, t = this.temp; if (!this.confere(M.fimPendente, "a temporada não acabou em 60 jogos")) return false;
    const T1 = this.TM.raeMercado.tamanhoTemporada(c); this.confere(c.rodada - ini === t.rodadas && t.rodadas >= Math.min(T0, T1) && t.rodadas <= Math.max(T0, T1), `a temporada teve ${t.rodadas} jogos (${T0} na liga)`);
    this.confere(c.seasonApps === t.jogos && c.seasonGoals === t.gols && c.seasonAssists === t.assist, `a temporada diz ${c.seasonApps} jogos, ${c.seasonGoals} gols e foram ${t.jogos}, ${t.gols}`);
    if (recarrega) this.recarrega(); this.vai("rae-hub"); this.clica(/Fim da temporada/); if (this.tela !== "rae-temporada") { this.falta("o fim da temporada não abre: " + this.tela); return false; }
    const emp = M.emprestimo, acabou = (emp ? emp.contrato.ate : M.contrato.ate) <= c.seasonYear, pass = { ...this.pass }; this.clica(/Começar a temporada/);
    const d = this.c, N = d.mercado, r = N.temporadas[0], media = t.jogos ? +(t.soma / t.jogos).toFixed(1) : 0;
    this.confere(d.seasonYear === c.seasonYear + 1 && d.season === c.season + 1 && d.age === c.age + 1, `a virada: ${d.seasonYear}, T${d.season}, ${d.age} anos (era ${c.seasonYear}, T${c.season}, ${c.age})`);
    this.confere(r.ano === c.seasonYear && r.jogos === t.jogos && r.gols === t.gols && r.assist === t.assist && r.clube === c.clubName, `o resumo ${JSON.stringify(r)} e foram ${JSON.stringify(t)}`);
    this.confere(Math.abs(r.media - media) < 0.051, `a média do resumo ${r.media} e a da temporada ${media}`);
    this.confere(!d.seasonApps && !d.seasonGoals && !d.seasonAssists && N.temporadas.length === (c.mercado.temporadas || []).length + 1, "a temporada nova não começa do zero");
    if (acabou) { this.conta("contrato acabou"); this.confere(N.livre && N.historico[0].saida === "livre" && N.historico[0].jogos === pass.jogos, "o contrato acabou e ele não ficou livre"); this.pass = zero(); }
    else if (emp && emp.ate <= c.seasonYear) { this.conta("volta do empréstimo"); this.confere(d.clubId === emp.de && !N.emprestimo && N.contrato.salario === emp.contrato.salario && N.historico[0].jogos === pass.jogos, "a volta do empréstimo"); this.pass = zero(); }
    else this.confere(d.clubId === c.clubId && !N.livre, "mudou de clube na virada");
    this.trajetoria(); this.temp = { ...zero(), soma: 0, rodadas: 0 };
    return true;
  }
}

const PLANO = ["segue", "compra", "emprestimo", "pede", "renova", "acaba", "vários", "recusa", "emprestimo e acaba"];
bloco("E1", `${ANOS} temporadas seguidas em ${LIGAS.join(", ")}, titular e banco`, (ok, nota) => {
  for (const liga of LIGAS) for (const nivel of ["titular", "banco"]) for (const sem of SEMENTES) {
    const k = ["br", "en", "us", "ch"].indexOf(liga), pos = ["FW", "MF", "DF", "GK"][(k + (nivel === "banco" ? 2 : 0) + sem) % 4], T = Jogador.novo({ liga, nivel, pos, edicao: (k + sem) % 2 ? "pro" : "public", semente: sem * 10 + k, ok, onde: `${liga}, ${nivel} (${pos})` }), R = T.rnd;
    const plano = []; while (plano.length < ANOS) { const f = PLANO.slice(); for (let q = f.length - 1; q > 0; q--) { const w = Math.floor(R() * (q + 1)); [f[q], f[w]] = [f[w], f[q]]; } plano.push(...f, "segue"); }
    let ano = 0;
    for (; ano < ANOS; ano++) {
      const quer = plano[ano], quando = 1 + Math.floor(R() * 3); let feito = 0;
      if (/acaba|renova/.test(quer)) T.muda(c => { if (!c.mercado.emprestimo) c.mercado.contrato.ate = c.seasonYear; });
      const foi = T.temporada(g => {
        const c = T.c, M = c.mercado, livre = !M.emprestimo;
        // as propostas do próprio jogo: a renovação que ele não quer é recusada; as outras ficam na mesa
        const ren = M.propostas.find(p => p.tipo === "renovacao" && p.status === "nova"); if (ren) { if (quer === "acaba") { T.vai("rae-proposta", { id: ren.id }); T.clica(/^Recusar$/); T.conta("recusou"); } else { T.assina(ren.id); feito++; } }
        if (g !== quando || !livre || feito) return;
        if (quer === "compra" || quer === "vários") { T.assina(T.proposta("compra", { taxa: 9e8 }), { recarrega: R() < 0.5 }); if (quer === "vários") T.assina(T.proposta("compra", { taxa: 9e8 })); }
        if (/^emprestimo/.test(quer)) { T.muda(x => { x.status = "reserva"; }); T.assina(T.proposta("emprestimo")); }
        if (quer === "pede") { T.muda(x => { x.status = "titular"; }); T.assina(T.proposta("compra", { taxa: 1e5 })); }
        if (quer === "recusa") { const id = T.proposta("compra"); T.vai("rae-proposta", { id }); T.clica(/^Recusar$/); T.conta("recusou"); }
      }, { recarrega: 7 });
      if (!foi) break;
      if (T.c.mercado.livre) { if (R() < 0.5) T.recarrega(); const p = T.c.mercado.propostas.find(x => x.status === "nova"); if (!T.confere(!!p, "livre e sem proposta nenhuma")) break; T.assina(p.id); }
      T.vai("rae-elenco"); T.vai("rae-tecnico"); T.vai("rae-log"); T.vai("rae-mercado");
    }
    T.confere(ano === ANOS && T.c.season === ANOS + 1, `parou na ${ano + 1}ª temporada`);
    nota(`${liga} ${nivel} (${pos}): ${T.total.jogos} jogos, ${T.total.gols} gols; ${Object.entries(T.fez).filter(x => x[0] !== "jogos").map(([a, b]) => a + " " + b).join(", ")}`);
  }
});

bloco("E2", "sem clube e com todas as propostas recusadas ou retiradas: a carreira segue", (ok) => {
  for (const jeito of ["recusa", "aperta"]) {
    const T = Jogador.novo({ liga: "br", ok, onde: `livre, ${jeito} tudo`, semente: 4 }); T.muda(c => { c.mercado.contrato.ate = c.seasonYear; }); T.temporada(() => { const r = T.c.mercado.propostas.find(p => p.tipo === "renovacao" && p.status === "nova"); if (r) { T.vai("rae-proposta", { id: r.id }); T.clica(/^Recusar$/); } });
    if (!T.confere(T.c.mercado.livre, "não ficou livre")) continue;
    for (let volta = 0; volta < 3; volta++) {
      const ids = T.c.mercado.propostas.filter(p => p.status === "nova").map(p => p.id); if (!T.confere(ids.length > 0, `${volta} vezes sem aceitar nada e a carreira ficou sem saída`)) break;
      for (const id of ids) { if (jeito === "recusa") { T.vai("rae-proposta", { id }); T.clica(/^Recusar$/); } else T.muda(c => { c.mercado.propostas.find(p => p.id === id).status = "retirada"; }); }
      T.recarrega(); T.clica(/Escolher o novo clube/); T.clica(/Esperar novas propostas/, false);
    }
    const p = T.c.mercado.propostas.find(x => x.status === "nova"); if (p) { T.assina(p.id); T.temporada(); }
  }
});

bloco("E3", "o fim do contrato conta a passagem uma vez só, também no jogo salvo; a média é a da temporada", (ok) => {
  const T = Jogador.novo({ liga: "en", ok, onde: "fim de contrato", semente: 5 }); T.temporada(); T.muda(c => { c.mercado.contrato.ate = c.seasonYear; }); T.temporada(() => { const r = T.c.mercado.propostas.find(p => p.tipo === "renovacao" && p.status === "nova"); if (r) T.muda(c => { c.mercado.propostas.find(p => p.id === r.id).status = "recusada"; }); });
  T.assina(T.c.mercado.propostas.find(x => x.status === "nova").id); const h = T.c.mercado.historico; ok(h.length === 1 && h[0].saida === "livre" && h[0].para === T.c.clubName, `a trajetória: ${JSON.stringify(h.map(x => [x.clubName, x.saida, x.para, x.jogos]))}`);
  // o jogo salvo que já contou duas vezes (a versão de antes)
  T.muda(c => { const M = c.mercado, x = M.historico[0]; M.historico.unshift({ ...x, para: c.clubName }); M.historico[1].para = ""; delete M.v2; }); T.recarrega(); T.trajetoria(); ok(T.c.mercado.historico.length === 1, "o jogo salvo ficou com a passagem duas vezes");
  T.temporada();
});

bloco("E4", "a decisão do técnico no dia de jogo é uma só", (ok) => {
  const T = Jogador.novo({ liga: "br", ok, onde: "dia de jogo", semente: 6 }), vistos = new Set(); T.muda(c => { c.status = "alternativo"; c.semana.plano = Array(c.semana.dias).fill("descanso"); });
  for (let i = 0; i < 12; i++) { T.vai("rae-jogo"); const e = acha(T.X.tela.app, n => /rae-esc-t/.test(n.className)); vistos.add(e.textContent); if (i % 4 === 3) { T.recarrega(); } else T.vai("rae-hub"); }
  ok(vistos.size === 1, `12 voltas ao dia de jogo e ${vistos.size} decisões: ${[...vistos].join(" / ")}`);
  T.vai("rae-jogo"); T.clica(/Jogar a partida/); ok(({ titular: /titular/, entra: /começa no banco/, banco: /fica no banco/, nao: /não foi/ })[T.ultima.esc.joga].test([...vistos][0]), `a tela disse "${[...vistos][0]}" e a partida foi ${T.ultima.esc.joga}`);
  // a semana de treino forte, com a tela deixada depois do último dia: a barra sobe o mesmo que indo direto
  const barra = sai => { const S = Jogador.novo({ liga: "br", ok, onde: "a semana", semente: 6 }); S.muda(c => { c.conf = 50; c.confLog = []; c.semana.plano = Array(c.semana.dias).fill("tatico"); c.semana.notas = Array(c.semana.dias).fill(9); }); S.vai("rae-hub"); if (sai) { S.recarrega(); S.clica(/Dia de jogo/); } else { S.vai("rae-semana"); S.clica(/Ir para o jogo/); } S.vai("rae-hub"); S.clica(/Dia de jogo/); return JSON.stringify(S.c.confLog.map(l => l.por)); };
  const a = barra(false), b = barra(true); ok(a === b && /Semana de treino forte/.test(a), `o treino da semana: indo direto ${a}, saindo da tela ${b}`);
});

bloco("E5", "depois de uma carreira de treinador na mesma página, o mundo é o de fábrica", (ok) => {
  const T = Jogador.novo({ liga: "br", ok, onde: "depois do treinador", semente: 7 }), W = () => JSON.stringify([T.TM.data.world().leagues.map(l => l.clubIds), Object.values(T.TM.data.world().playersById).map(p => p.age + "/" + p.overall)]), antes = W(), C = T.TM.comp, id = T.TM.data.league("en").clubIds[3];
  const c = C.newClubCareer(id, { clubId: id, currency: "eur", injection: 0, coachName: "T", coachMode: "create", board: "intermediaria", role: "treinador" }); c.noSack = true; T.TM.storage.saveCoachCareer(c); T.vai("coach-hub");
  { const k = T.TM.storage.coachCareer(); k.orderIndex = 0; C.newSeason(k); T.TM.storage.saveCoachCareer(k); T.vai("coach-hub"); } const da = W(); ok(da !== antes, "a carreira não mudou o mundo (o caso não testa nada)");
  T.vai("modes"); T.vai("rae-hub"); ok(W() === antes, "o Estrelato com os jogadores envelhecidos pela carreira de treinador"); T.rodada(); T.vai("coach-hub"); ok(W() === da, "a carreira de treinador voltou com outro mundo");
  // toda tela dos outros modos volta ao mundo de fábrica: a rota nova que não é da carreira nem está nesta lista entra no DE_FABRICA (competitions.js)
  const CARREIRA_OU_COMUM = /^(coach|club|director|modes|home|menu|vitrine|leilao|admin|coins|editor|mensagens|paywall|pen-shootout|player-social|profile|prorrogacao|saves|scout|settings)(-|$)/;
  const pasta = path.join(RAIZ, "js"), rotas = [...new Set(fs.readdirSync(pasta).filter(f => f.endsWith(".js")).flatMap(f => [...fs.readFileSync(path.join(pasta, f), "utf8").matchAll(/ui\.register\(\s*["']([\w-]+)["']/g)].map(m => m[1])))];
  const fora = rotas.filter(r => !CARREIRA_OU_COMUM.test(r) && !(C.rotaDeFabrica && C.rotaDeFabrica(r)));
  ok(rotas.length > 100 && !fora.length, `${rotas.length} rotas; abrem com o mundo da carreira: ${fora.join(", ")}`);
});

console.log(`${falhas ? "REPROVOU" : "PASSOU"}: ${total - falhas} de ${total} blocos (${RAIZ === AQUI ? "esta pasta" : RAIZ})`);
process.exit(falhas ? 1 : 0);
