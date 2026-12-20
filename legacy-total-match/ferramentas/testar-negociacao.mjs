#!/usr/bin/env node
/* A negociação de COMPRA com concorrência (dono, 20/12, com o print do celular: "AJEITA ISSO AQUI TAMBÉM TÁ?!? NÃO FAZ
   SENTIDO!!!!" — a conversa dizia "Ofereço € 660 mil." → "Chapecoense cobriu a sua proposta: € 690 mil." → "Fechado! Cauã
   Soares é seu por € 660 mil.": o vendedor fechou com quem ofereceu MENOS). A regra: o vendedor nunca fecha com você por
   menos que a melhor proposta viva de um concorrente ("na disputa" ou "oferta final"); com um concorrente igual ou acima e no
   pedido, ele manda cobrir; o concorrente pode cobrir de novo até o teto dele, e quem não entra em leilão dá a oferta final
   uma vez. A lógica mora em js/disputa.js (buyRound, respostaCompra; raceRound na venda) e a tela em js/coach.js.

   Em Node (padrão; o rng.js, o data.js da edição pro, o competitions.js e o disputa.js num vm, o dado da disputa trocado pelo
   TM.disp.dado quando o caso pede um sorteio certo):
     N1 o dinheiro "acima na tela": o valor de cobrir aparece MAIOR que o do concorrente (€ 12M e "cobriu: € 12M" não pode)
     N2 o print: a Chapecoense cobre a sua proposta → o vendedor manda cobrir, não fecha
     N3 cobrir → o concorrente cobre de novo até o teto → desiste → fecha com você, acima de todos; cobrir não gasta paciência
     N4 o concorrente que não cobre: "não cobriu a sua proposta" e fecha; quem está acima da sua proposta não "cobre" de novo
     N5 o noAuction: a oferta final aparece uma vez, não sobe, "Cubra e o jogador é seu" e cobrir fecha
     N6 o "perto": o pedido novo nunca fica abaixo do concorrente (e sem o arredondamento para o milhão inteiro: € 600 mil e
        € 480 mil davam "chegue a € 1M")
     N7 as regras em 3 000 conversas sorteadas (as estratégias de quem compra, o dado de verdade): nunca "Fechado" com um
        concorrente vivo igual ou acima; nenhum "cobriu"/"igualou" seguido de "Fechado"; o "cobriu" sempre acima na tela; a
        oferta final nunca muda nem é anunciada duas vezes; ninguém passa do teto; o leilão de quem sempre cobre termina
     N8 a VENDA (raceRound): a oferta final não sobe nem repete; "cobriu" só acima da proposta da mesa; as notícias entram na
        conversa da proposta, depois da resposta de quem está na mesa
   --tela (navegador, o Playwright e o servidor do golaco/tools/lib/navegador.mjs; a tela de verdade, 390 × 844, a carreira
   com o Palmeiras e o Cauã Soares do Atlético Mineiro, a concorrência montada pelo TM.disp.buyRace do teste):
     T1 o print: a proposta que a Chapecoense cobre (achada pelo dado de verdade) → nada de "Fechado", o vendedor manda cobrir
        e o botão "Cobrir" mostra um valor acima do dela
     T2 cobrir até o teto dela (o dado trocado): cada "Cubro…" com o valor do botão, nenhum "Fechado" depois de um "cobriu",
        o fim com você acima e a paciência cheia
     T3 o noAuction pela tela: o aviso uma vez, "Cubra e o jogador é seu", cobrir fecha; T3b depois do "Fechado" os
        adoçantes, as parcelas e a troca travados
     T4 o "Igualar pedido": o pedido (com os adoçantes) e, com um concorrente acima dele, o valor que passa a proposta dele
     T5 o layout: o "Tipo de negócio" como linha do painel (uma opção = texto, alinhado com os outros rótulos), o pagamento numa
        linha, a fala do clube sem itálico e com o clube falando, nada em itálico, o contraste ≥ 4,5:1 nos dois temas
     T6 nada sobre nada nas 7 larguras do testar-sobreposicao.mjs (por cima > 1 px, clicáveis encostados < 2 px, fora da tela,
        rolagem lateral), antes e depois da resposta "cubra", no escuro e no claro
     T7 o seletor segmentado (.seg-btn) no tema claro, em várias telas (a Config, o Jogo rápido, o mercado, as transferências e
        a negociação com os três tipos de negócio): o marcado e o não marcado ≥ 4,5:1 (o marcado era 2,98:1, letra clara no
        verde claro) e o tema escuro com as cores de sempre
   Uso: node ferramentas/testar-negociacao.mjs [--tela] [--so N2,N7,T1] [--raiz <pasta do TM>: mede outra versão, como a da
   main] [--prints <pasta>] [-v]. */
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
    erros.slice(0, VERBOSO ? 200 : 8).forEach(e => console.log("         · " + e));
    if (erros.length > 8 && !VERBOSO) console.log(`         · … mais ${erros.length - 8}`);
  }
}

/* ---------- o carregador: o data.js (pro), o competitions.js (o fmtMoney) e o disputa.js num vm ---------- */
function carrega() {
  const ctx = { console, Math, Date, JSON, Promise, setTimeout, clearTimeout, Uint32Array };
  ctx.window = ctx; vm.createContext(ctx);
  const avisos = [];
  ctx.TM = {
    storage: { edition: () => "pro", read: (k, f) => f, write: () => true, remove: () => {}, readRaw: () => null, writeRaw: () => true,
      removeRaw: () => {}, suUnlocked: () => false, settings: () => ({}) },
    ui: { el: () => null, register: () => {}, go: () => {} },
    notify: { push: (c, n) => avisos.push(n) }
  };
  for (const f of ["js/rng.js", "js/data.js", "js/viverde.js", "js/competitions.js", "js/disputa.js"]) {
    vm.runInContext(fs.readFileSync(path.join(RAIZ, f), "utf8"), ctx, { filename: f });
  }
  ctx.TM._avisos = avisos;
  return ctx.TM;
}

if (!TELA) {
  const TM = carrega();
  const D = TM.disp;
  const dadoReal = D.dado;
  const c = { money: { sym: "€", mult: 1 }, teamId: "br-3", season: 1 };
  const m = v => TM.comp.fmtMoney(c, v);
  const W = TM.data.world();
  const clube = rx => W.clubs.find(x => rx.test(x.name));
  const CAM = clube(/Atl[ée]tico Mineiro/), CHAPE = clube(/Chapecoense/), CORI = clube(/Coritiba/), VIT = clube(/Vit[óo]ria/);
  const P = { id: "p327", name: "Cauã Soares", overall: 71 };
  // um concorrente montado à mão (o mesmo formato do buyRace)
  const conc = (cl, o) => Object.assign({ id: cl.id, name: cl.name, ceil: 0.9, precisa: true, bid: 0, stance: "watch", noAuction: false, rival: false }, o);
  const corrida = (...s) => ({ suitors: s, round: 0, lost: null });
  const comDado = (f, fn) => { D.dado = f; try { return fn(); } finally { D.dado = dadoReal; } };
  // uma rodada como na tela (coach.js doOffer): a sua fala, a concorrência reage e o vendedor responde
  function rodada(st, race, bid, cobre, o = {}) {
    const falas = [["me", cobre ? "Cubro a " + (cobre.stance === "final" ? "oferta final" : "proposta") + " do " + cobre.name + ": " + m(bid) + "." : "Ofereço " + m(bid) + "."]];
    const evs = D.buyRound(c, P, race, bid, CAM);
    evs.forEach(t => falas.push(["info", t]));
    if (race.lost) return { falas, lost: true };
    const r = D.respostaCompra(c, P, CAM, st, Object.assign({ bid, desconto: 0, troca: 0, race }, o));
    falas.push(["them", r.texto]);
    return { falas, r };
  }
  const vivos = race => race.suitors.filter(s => (s.stance === "in" || s.stance === "final") && s.bid > 0);
  const linhas = f => f.map(x => x[0] + ": " + x[1]).join(" / ");

  bloco("N1", "o valor acima na tela: aparece maior e é o próximo da tela", (ok, nota) => {
    let n = 0;
    for (let v = 0.05; v < 220; v = Math.round((v * 1.013 + 0.01) * 100) / 100) {
      n++;
      const x = D.acimaNaTela(c, v), g = v >= 10 ? 1 : v >= 1 ? 0.1 : 0.01;
      ok(x > v && m(x) !== m(v), `${v}: ${x} (${m(x)}) não aparece acima de ${m(v)}`);
      ok(x - g <= v + 1e-9 || m(x - g) === m(v), `${v}: ${x} passa mais de um passo da tela`);
    }
    nota(`${n} valores de € 50 mil a € 220M`);
  });

  bloco("N2", "o print: a Chapecoense cobre os € 660 mil → o vendedor manda cobrir, não fecha", (ok, nota) => {
    const race = corrida(conc(CHAPE, { stance: "in", bid: 0.44 }));
    const st = { asking: 0.6, patience: 6, rounds: 0 };
    const { falas, r } = comDado(() => 0, () => rodada(st, race, 0.66));
    nota(linhas(falas));
    ok(falas.some(f => f[0] === "info" && /Chapecoense cobriu a sua proposta: € 690 mil\./.test(f[1])), "a Chapecoense não cobriu (o caso do print)");
    ok(r && r.tipo === "cobrir", "o vendedor respondeu " + (r && r.tipo) + ": " + (r && r.texto));
    ok(!falas.some(f => /^Fechado/.test(f[1])), "fechou com quem ofereceu menos");
    ok(r && /^O Chapecoense ofereceu € 690 mil\./.test(r.texto) && /cubra/.test(r.texto), "a fala do vendedor: " + (r && r.texto));
    ok(r && r.valor === 0.7, "o valor de cobrir: " + (r && r.valor));
    ok(st.patience === 6 && st.rounds === 0, `cobrir gastou paciência ou rodada: ${st.patience}, ${st.rounds}`);
  });

  bloco("N3", "cobrir → o concorrente cobre de novo até o teto → desiste e fecha com você", (ok, nota) => {
    const race = corrida(conc(CHAPE, { stance: "in", bid: 0.44, ceil: 0.8 }));
    const st = { asking: 0.6, patience: 6, rounds: 0 };
    let bid = 0.66, cobre = null, fim = null, rodadas = 0;
    const lances = [];
    comDado(() => 0, () => {
      for (; rodadas < 12 && !fim; rodadas++) {
        const { falas, r, lost } = rodada(st, race, bid, cobre);
        if (lost) { fim = "perdeu"; break; }
        lances.push(m(bid) + " → " + falas.filter(f => f[0] !== "me").map(f => f[1]).join(" "));
        const cobriu = falas.some(f => f[0] === "info" && /cobriu a sua proposta|igualou a sua proposta/.test(f[1]));
        ok(!(cobriu && r.tipo === "fechado"), "fechou logo depois de um 'cobriu': " + linhas(falas));
        if (r.tipo === "cobrir") { ok(r.valor > r.s.bid && m(r.valor) !== m(r.s.bid), "o valor de cobrir não passa o dele"); bid = r.valor; cobre = r.s; }
        else fim = r.tipo;
      }
    });
    if (VERBOSO) lances.forEach(l => console.log("         " + l));
    const s = race.suitors[0];
    ok(fim === "fechado", "o leilão não terminou com você: " + fim);
    ok(bid > s.bid || s.stance === "out", `fechou a ${m(bid)} com a Chapecoense a ${m(s.bid)} (${s.stance})`);
    ok(s.bid <= s.ceil, "a Chapecoense passou do teto");
    ok(rodadas >= 3, "a Chapecoense não cobriu de novo (rodadas: " + rodadas + ")");
    ok(st.patience === 6, "cobrir gastou paciência: " + st.patience);
    nota(`${rodadas} rodadas, fechou a ${m(bid)}; a Chapecoense parou em ${m(s.bid)} (${s.stance}, teto ${m(s.ceil)})`);
  });

  bloco("N4", "quem não cobre: 'não cobriu a sua proposta' e fecha; quem está acima não cobre de novo", (ok, nota) => {
    // a Chapecoense ACIMA do seu lance (0,70 contra 0,62): ela não sobe contra um lance menor que o dela
    const race = corrida(conc(CHAPE, { stance: "in", bid: 0.7 }));
    const st = { asking: 0.6, patience: 6, rounds: 0 };
    const a = comDado(() => 0, () => rodada(st, race, 0.62));
    ok(race.suitors[0].bid === 0.7 && !a.falas.some(f => f[0] === "info"), "quem estava acima cobriu de novo: " + linhas(a.falas));
    ok(a.r.tipo === "cobrir" && a.r.valor === 0.71, "não mandou cobrir 0,71: " + a.r.tipo + " " + a.r.valor);
    // você cobre e ela não sobe (o dado alto): a conversa diz que ela não cobriu e o vendedor fecha
    const b = comDado(() => 99, () => rodada(st, race, a.r.valor, a.r.s));
    nota(linhas(a.falas) + " / " + linhas(b.falas));
    ok(b.falas.some(f => f[0] === "info" && f[1] === "Chapecoense não cobriu a sua proposta."), "faltou 'não cobriu': " + linhas(b.falas));
    ok(b.r.tipo === "fechado" && /é seu por € 710 mil/.test(b.r.texto), "não fechou a € 710 mil: " + b.r.texto);
  });

  bloco("N5", "o noAuction: a oferta final uma vez, não sobe, 'Cubra e o jogador é seu' e cobrir fecha", (ok, nota) => {
    const race = corrida(conc(CORI, { stance: "in", bid: 0.7, ceil: 0.95, noAuction: true }));
    const st = { asking: 0.6, patience: 6, rounds: 0 };
    const todas = [];
    comDado(() => 0, () => {
      const a = rodada(st, race, 0.65); todas.push(...a.falas);
      ok(a.falas.some(f => f[0] === "info" && f[1] === "Coritiba avisou que não entra em leilão: a oferta final é de € 700 mil."), "o aviso: " + linhas(a.falas));
      ok(a.r.tipo === "cobrir" && a.r.texto === "O Coritiba fez uma oferta final de € 700 mil. Cubra e o jogador é seu.", "a fala: " + a.r.texto);
      // uma 2ª proposta abaixo da final: nada de novo aviso, a final não sobe
      const b = rodada(st, race, 0.66); todas.push(...b.falas);
      ok(!b.falas.some(f => f[0] === "info"), "o aviso voltou: " + linhas(b.falas));
      ok(race.suitors[0].bid === 0.7 && race.suitors[0].stance === "final", "a oferta final mudou: " + race.suitors[0].bid);
      const c2 = rodada(st, race, b.r.valor, b.r.s); todas.push(...c2.falas);
      ok(c2.falas[0][1] === "Cubro a oferta final do Coritiba: € 710 mil.", "a sua fala: " + c2.falas[0][1]);
      ok(c2.r.tipo === "fechado", "cobrir a oferta final não fechou: " + c2.r.texto);
    });
    ok(todas.filter(f => /não entra em leilão/.test(f[1])).length === 1, "o aviso do leilão apareceu mais de uma vez");
    nota(linhas(todas));
  });

  bloco("N6", "o 'perto': o pedido novo nunca abaixo do concorrente e sem o milhão inteiro", (ok, nota) => {
    // sem concorrente: € 600 mil e € 480 mil → chegue a € 540 mil (antes Math.round dava € 1M)
    const st = { asking: 0.6, patience: 6, rounds: 0 };
    const a = rodada(st, corrida(), 0.48);
    ok(a.r.tipo === "perto" && a.r.texto === "Estamos perto... chegue a € 540 mil e fechamos." && a.r.valor === 0.54, "sem concorrente: " + a.r.texto);
    ok(st.patience === 5 && st.rounds === 1, "o 'perto' tem de gastar paciência e rodada: " + st.patience + ", " + st.rounds);
    // a Chapecoense a € 545 mil (acima de você, abaixo de 93% do pedido): o novo pedido passa o dela, sem "e fechamos"
    const st2 = { asking: 0.6, patience: 6, rounds: 0 };
    const race = corrida(conc(CHAPE, { stance: "in", bid: 0.545 }));
    const b = comDado(() => 99, () => rodada(st2, race, 0.48));
    ok(b.r.tipo === "perto" && b.r.valor > 0.545 && m(b.r.valor) !== m(0.545), "o pedido novo não passa o concorrente: " + b.r.texto);
    ok(/chegue a € 550 mil\.$/.test(b.r.texto), "com concorrente na disputa, a fala promete: " + b.r.texto);
    // aceitar o pedido novo fecha (o concorrente não sobe)
    const c2 = comDado(() => 99, () => rodada(st2, race, b.r.valor));
    ok(c2.r.tipo === "fechado", "aceitar o pedido novo não fechou: " + c2.r.texto);
    // com os adoçantes: o pedido efetivo passa o concorrente
    const st3 = { asking: 0.6, patience: 6, rounds: 0 };
    const d = comDado(() => 99, () => rodada(st3, corrida(conc(CHAPE, { stance: "in", bid: 0.49 })), 0.45, null, { desconto: 0.1, adocantes: true }));
    ok(d.r.tipo === "perto" && d.r.valor > 0.49, "com adoçantes: " + d.r.texto);
    nota(a.r.texto + " | " + b.r.texto + " | " + d.r.texto);
  });

  bloco("N7", "as regras em 3 000 conversas sorteadas", (ok, nota) => {
    let semente = 20261220;
    const rnd = () => { semente |= 0; semente = semente + 0x6D2B79F5 | 0; let t = Math.imul(semente ^ semente >>> 15, 1 | semente); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const R2 = v => Math.round(v * 100) / 100;
    const tipos = {}, fins = {};
    let maxRod = 0, erros = 0;
    const clubes = [CHAPE, CORI, VIT];
    for (let k = 0; k < 3000 && erros < 20; k++) {
      const escala = [0.3, 0.6, 2.5, 8, 14, 40][k % 6];
      const asking = R2(escala * (0.9 + rnd() * 0.4));
      const sempreCobre = k % 3 === 0;
      const race = corrida(...clubes.slice(0, 1 + (k % 3)).map(cl => {
        const ceil = R2(asking * (0.8 + rnd() * 0.8));
        const ativo = rnd() < 0.6;
        return conc(cl, { ceil, stance: ativo ? "in" : "watch", bid: ativo ? R2(Math.min(ceil, asking * (0.6 + rnd() * 0.6))) : 0, noAuction: rnd() < 0.35, precisa: rnd() < 0.5 });
      }));
      const p0 = { id: "q" + k, name: "Jogador " + k };
      P.id = p0.id;
      const st = { asking, patience: 4 + (k % 3), rounds: 0 };
      let bid = R2(asking * (0.6 + rnd() * 0.5)), cobre = null, fim = null, rod = 0;
      const finais = {}, avisos = {};
      for (; rod < 40 && !fim; rod++) {
        const antes = st.patience;
        const { falas, r, lost } = rodada(st, race, bid, cobre);
        if (lost) { fim = "perdeu"; break; }
        tipos[r.tipo] = (tipos[r.tipo] || 0) + 1;
        const erro = msg => { erros++; ok(false, `conversa ${k} rodada ${rod}: ${msg} — ${linhas(falas)}`); };
        // nunca fecha com você abaixo ou igual a um concorrente vivo
        if (r.tipo === "fechado" && vivos(race).some(s => s.bid >= bid)) erro("fechou com um concorrente igual ou acima");
        if (r.tipo === "cobrir" && !(r.valor > r.s.bid && m(r.valor) !== m(r.s.bid))) erro("o valor de cobrir não passa o concorrente na tela");
        if (r.tipo === "cobrir" && st.patience !== antes) erro("cobrir gastou paciência");
        for (const [, t] of falas.filter(f => f[0] === "info")) {
          const mm = t.match(/(cobriu|igualou) a sua proposta: (.+)\.$/);
          if (mm && r.tipo === "fechado") erro("'" + mm[1] + "' e logo depois 'Fechado'");
          if (mm && mm[1] === "cobriu" && mm[2] === m(bid)) erro("'cobriu' com o mesmo valor na tela");
          const av = t.match(/^(.+) avisou que não entra em leilão/);
          if (av) { if (avisos[av[1]]) erro("o aviso do leilão de novo"); avisos[av[1]] = 1; }
        }
        for (const s of race.suitors) {
          if (s.bid > s.ceil + 1e-9) erro(s.name + " passou do teto");
          if (s.stance === "final") { if (finais[s.id] != null && finais[s.id] !== s.bid) erro("a oferta final mudou"); finais[s.id] = s.bid; }
        }
        // quem compra: sempre cobre (1 em 3) ou sorteia entre cobrir, aceitar, um lance novo e baixar
        const x = rnd();
        if (r.tipo === "cobrir" && (sempreCobre || x < 0.6)) { bid = r.valor; cobre = r.s; }
        else if (r.tipo === "perto" && (sempreCobre || x < 0.5)) { bid = r.valor; cobre = null; }
        else if (r.tipo === "fechado" || r.tipo === "encerra") fim = r.tipo;
        else { bid = R2(Math.max(0.05, bid * (0.9 + rnd() * 0.3))); cobre = null; }
      }
      if (sempreCobre && !fim) { erros++; ok(false, `conversa ${k}: quem sempre cobre não terminou em 40 rodadas`); }
      fins[fim || "aberta"] = (fins[fim || "aberta"] || 0) + 1;
      maxRod = Math.max(maxRod, rod);
    }
    P.id = "p327";
    ok((tipos.cobrir || 0) > 300 && (tipos.fechado || 0) > 300, "poucos casos de cobrir/fechar: " + JSON.stringify(tipos));
    nota("respostas " + JSON.stringify(tipos) + "; fins " + JSON.stringify(fins) + "; até " + maxRod + " rodadas");
  });

  bloco("N8", "a venda: a oferta final não sobe nem repete; 'cobriu' só acima da mesa; as notícias na conversa", (ok, nota) => {
    const FLA = clube(/Flamengo/);
    const novaOferta = suitors => ({ offer: { playerId: "p1", buyerId: FLA.id, fee: 1.0, history: [{ who: "me", text: "Quero € 1.2M." }, { who: "them", text: "“Muito acima.”" }], race: { suitors, round: 0 } } });
    const pv = { id: "p1", name: "Fulano" };
    // 1) a oferta final de quem não entra em leilão, já dada: duas contrapropostas e nada muda
    const n1 = novaOferta([conc(CORI, { stance: "final", noAuction: true, bid: 0.9, ceil: 1.5 })]);
    const ev1 = D.raceRound(c, n1, pv, 1.2).concat(D.raceRound(c, n1, pv, 1.3));
    ok(n1.offer.race.suitors[0].bid === 0.9 && n1.offer.race.suitors[0].stance === "final", "a oferta final mudou: " + JSON.stringify(n1.offer.race.suitors[0]));
    ok(ev1.length === 0, "a oferta final voltou a ser anunciada: " + ev1.map(e => e.text).join(" | "));
    // 2) quem sobe abaixo da proposta da mesa não "cobriu"; acima dela, cobriu a proposta do Flamengo (o dado de verdade:
    // procura a contraproposta em que o concorrente sobe)
    let abaixo = null, acima = null;
    for (let a = 1.0; a < 3 && !(abaixo && acima); a = Math.round((a + 0.01) * 100) / 100) {   // (a contraproposta nunca fica abaixo da mesa)
      for (const [bid, mesa] of [[0.6, 1.0], [0.95, 1.0]]) {
        const n = novaOferta([conc(CHAPE, { stance: "in", bid, ceil: 3 })]); n.offer.fee = mesa;
        const ev = D.raceRound(c, n, pv, a), s = n.offer.race.suitors[0];
        if (s.bid > bid && ev.length) { if (s.bid <= mesa && !abaixo) abaixo = { a, ev, n, s }; if (s.bid > mesa && !acima) acima = { a, ev, n, s }; }
      }
    }
    ok(abaixo && /subiu a oferta por Fulano para/.test(abaixo.ev[0].text) && !/cobriu/.test(abaixo.ev[0].text), "abaixo da mesa: " + (abaixo && abaixo.ev[0].text));
    ok(acima && new RegExp("cobriu a proposta do " + FLA.name + ": ").test(acima.ev[0].text), "acima da mesa: " + (acima && acima.ev[0].text));
    // 3) as notícias entram na conversa, depois do que já estava lá
    const h = abaixo && abaixo.n.offer.history;
    ok(h && h.length === 3 && h[2].who === "info" && h[2].text === abaixo.ev[0].text, "a notícia não entrou na conversa: " + JSON.stringify(h));
    nota((abaixo ? abaixo.ev[0].text : "—") + " | " + (acima ? acima.ev[0].text : "—"));
  });

  console.log(`${falhas ? "REPROVOU" : "PASSOU"}: ${total - falhas} de ${total} blocos (${RAIZ === AQUI ? "esta pasta" : RAIZ})`);
  process.exit(falhas ? 1 : 0);
}

/* ======================================== --tela: o navegador ======================================== */
const WT = path.resolve(AQUI, "..");
const { servidor, playwright } = await import(pathToFileURL(path.join(WT, "golaco/tools/lib/navegador.mjs")).href);
const PASTA = opt("--prints", "/tmp/testar-negociacao");
fs.mkdirSync(PASTA, { recursive: true });
const srv = await servidor(0, RAIZ);
const { chromium } = playwright();
const nav = await chromium.launch({ headless: true });
const espera = ms => new Promise(r => setTimeout(r, ms));
const errosPagina = [];
function confere(nome, titulo, cond, info) {
  if (!quer(nome)) return;
  total++;
  if (!cond) falhas++;
  console.log(`${cond ? "ok      " : "REPROVOU"} ${nome.padEnd(3)} ${titulo}${cond && VERBOSO && info != null ? " — " + JSON.stringify(info).slice(0, 600) : ""}`);
  if (!cond && info != null) console.log("         · " + JSON.stringify(info).slice(0, 1500));
}

// a concorrência de cada caso (o formato do buyRace), pelos nomes dos clubes do mundo pro
const CASOS = {
  print: [{ clube: "Chapecoense", stance: "in", bid: 0.44, ceil: 0.8, precisa: true, noAuction: false }],
  final: [{ clube: "Coritiba", stance: "in", bid: 0.7, ceil: 0.95, precisa: true, noAuction: true }],
  acima: [{ clube: "Chapecoense", stance: "in", bid: 0.7, ceil: 0.9, precisa: true, noAuction: false }],
  layout: [{ clube: "Chapecoense", stance: "in", bid: 0.44, ceil: 0.8, precisa: true, noAuction: false },
    { clube: "Coritiba", stance: "watch", bid: 0, ceil: 0.9, precisa: false, noAuction: true },
    { clube: "Vitória", stance: "watch", bid: 0, ceil: 0.7, precisa: false, noAuction: false }]
};

async function abre(w, h, mob, caso, tema) {
  const cx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: !!mob, hasTouch: !!mob, serviceWorkers: "block" });
  await cx.route(/^https:\/\/www\.gstatic\.com\//, r => r.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
  await cx.addInitScript(() => { try { localStorage.setItem("totalmatch:__edition", "pro"); localStorage.setItem("totalmatch:su_unlocked", "1"); } catch (e) {} });
  const p = await cx.newPage();
  p.on("pageerror", e => errosPagina.push(String(e).slice(0, 300)));
  await p.goto(srv.url + "index.html", { waitUntil: "load" });
  await p.waitForFunction(() => window.TM && TM.ui && TM.comp && TM.comp.newClubCareer && TM.disp, null, { timeout: 60000 });
  const info = await p.evaluate(([spec, tema]) => {
    if (tema === "claro") TM.ui.applyTheme("light");
    const w = TM.data.world(), nome = rx => w.clubs.find(x => rx.test(x.name));
    const cam = nome(/Atl[ée]tico Mineiro/), meu = nome(/^Palmeiras$/);
    const c = TM.comp.newClubCareer(meu.id, { clubId: meu.id, currency: "eur", injection: 0, coachName: "Teste", coachMode: "create", board: "intermediaria", role: "treinador", allowRestart: false, noSack: false, sackMode: "propostas" });
    c.budget = 2;          // o passo do controle de € 50 mil (com € 33M o passo é € 500 mil)
    TM.storage.saveCoachCareer(c);
    const pl = TM.data.clubPlayers(cam.id).find(x => /Cau[ãa] Soares/.test(x.name));
    if (!pl) throw new Error("o Cauã Soares (o jogador do print) não está mais no Atlético Mineiro do mundo pro: escolher outro caso");
    const sem = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const suitors = spec.map(s => { const cl = w.clubs.find(x => sem(x.name) === sem(s.clube)); return { id: cl.id, name: cl.name, ceil: s.ceil, precisa: s.precisa, bid: s.bid, stance: s.stance, noAuction: s.noAuction, rival: false }; });
    window.__corrida = suitors;
    TM.disp.buyRace = () => ({ suitors: JSON.parse(JSON.stringify(window.__corrida)), round: 0, lost: null });
    TM.ui.go("coach-nego-club", { pid: pl.id });
    return { pid: pl.id, nome: pl.name, rival: !!TM.disp.rivalSellerInfo(c, cam.id) };
  }, [CASOS[caso], tema || "escuro"]);
  await p.waitForSelector(".nego-panel .nego-thread", { timeout: 20000 });
  // (a troca de tema anima as cores: medir no meio da transição dava contrastes diferentes a cada rodada)
  await p.waitForFunction(() => document.getAnimations().every(a => a.playState !== "running"), null, { timeout: 5000, polling: 50 }).catch(() => {});
  await espera(150);
  return { cx, p, info };
}
const falas = p => p.evaluate(() => [...document.querySelectorAll(".nego-thread .nego-bubble")].map(b => [b.classList.contains("me") ? "me" : b.classList.contains("info") ? "info" : "them", b.textContent.trim()]));
const lance = (p, v) => p.evaluate(v => { const s = document.querySelector(".nego-panel input.slider"); s.value = String(v); s.dispatchEvent(new Event("input")); return document.querySelector(".nego-panel .range-val").textContent; }, v);
const botao = (p, rx) => p.evaluate(rx => { const b = [...document.querySelectorAll(".nego-panel button")].find(x => new RegExp(rx).test(x.textContent.trim()) && x.offsetParent !== null && !x.disabled); return b ? b.textContent.trim() : null; }, rx);
const clica = (p, rx) => p.evaluate(rx => { const b = [...document.querySelectorAll(".nego-panel button")].find(x => new RegExp(rx).test(x.textContent.trim()) && x.offsetParent !== null && !x.disabled); if (b) b.click(); return !!b; }, rx);
const paciencia = p => p.evaluate(() => document.querySelectorAll(".nego-mood .mood-dot.on").length);
const forcaDado = (p, v) => p.evaluate(v => { TM.disp.dado = () => v; }, v);
const euros = t => { const mm = t.match(/€ ([\d.,]+) ?(mil|M)/); return mm ? parseFloat(mm[1].replace(",", ".")) * (mm[2] === "mil" ? 0.001 : 1) : null; };

/* ---------- T1 o print ---------- */
if (quer("T1") || quer("T2")) {
  const { cx, p, info } = await abre(390, 844, true, "print");
  // a proposta (no passo do controle, de 93% do pedido para cima) que a Chapecoense cobre pelo dado de verdade
  const v = await p.evaluate(pid => {
    const pl = TM.data.player(pid), sell = TM.data.club(pl.clubId), c = TM.storage.coachCareer();
    for (let x = 0.6; x < 0.8; x = Math.round((x + 0.05) * 100) / 100) {
      const r = TM.disp.buyRace(); TM.disp.buyRound(c, pl, r, x, sell);
      if (r.suitors[0].bid > x && !r.lost) return x;
    }
    return null;
  }, info.pid);
  const mostrado = v != null ? await lance(p, v) : null;
  await clica(p, "^Fazer proposta");
  await espera(200);
  const f1 = await falas(p);
  const cobriu = f1.findIndex(x => x[0] === "info" && /Chapecoense cobriu a sua proposta/.test(x[1]));
  const depois = cobriu >= 0 ? f1.slice(cobriu + 1) : [];
  const btn = await botao(p, "^Cobrir");
  const valCh = cobriu >= 0 ? euros(f1[cobriu][1]) : null;
  await p.screenshot({ path: path.join(PASTA, "t1-print.png"), fullPage: true }).catch(() => {});
  confere("T1", `o print (${info.nome}, ${mostrado}): a Chapecoense cobre → nada de "Fechado", o vendedor manda cobrir e o botão passa o valor dela`,
    !info.rival && v != null && cobriu >= 0 && !depois.some(x => /^Fechado/.test(x[1])) && depois.some(x => x[0] === "them" && /Chapecoense ofereceu/.test(x[1])) && !!btn && euros(btn) > valCh,
    { v, mostrado, falas: f1, botao: btn, rival: info.rival });

  /* ---------- T2 cobrir até o teto dela ---------- */
  if (quer("T2")) {
    await forcaDado(p, 0);       // ela cobre sempre que pode (até o teto, € 800 mil)
    const pac0 = await paciencia(p);
    const passos = [];
    let ok2 = !!btn, fechou = false;
    for (let i = 0; i < 10 && ok2 && !fechou; i++) {
      const b = await botao(p, "^Cobrir");
      if (!b) { ok2 = false; break; }
      const n0 = (await falas(p)).length;
      await clica(p, "^Cobrir"); await espera(120);
      const novas = (await falas(p)).slice(n0);
      passos.push(novas.map(x => x[1]).join(" / "));
      if (!(novas[0] && novas[0][0] === "me" && /^Cubro a proposta do Chapecoense: /.test(novas[0][1]) && euros(novas[0][1]) === euros(b))) ok2 = false;
      const cob = novas.some(x => x[0] === "info" && /cobriu a sua proposta|igualou a sua proposta/.test(x[1]));
      fechou = novas.some(x => /^Fechado/.test(x[1]));
      if (cob && fechou) ok2 = false;
    }
    const f2 = await falas(p), ultimoCh = [...f2].reverse().find(x => x[0] === "info" && /Chapecoense (cobriu|igualou)/.test(x[1]));
    const preco = fechou ? euros(f2[f2.length - 1][1].replace(/^Fechado! .* por /, "por ")) : null;
    const seguir = await p.evaluate(() => { const b = [...document.querySelectorAll(".nego-panel button")].find(x => /^Negociar com o jogador/.test(x.textContent.trim())); return !!b && b.offsetParent !== null; });
    const pac1 = await paciencia(p);
    await p.screenshot({ path: path.join(PASTA, "t2-cobrir.png"), fullPage: true }).catch(() => {});
    confere("T2", "cobrir até o teto dela: cada \"Cubro…\" com o valor do botão, nenhum \"Fechado\" logo depois de um \"cobriu\", o fim acima dela e a paciência cheia",
      ok2 && fechou && passos.length >= 2 && preco > (ultimoCh ? euros(ultimoCh[1]) : 0) && seguir && pac1 === pac0,
      { passos, preco, ultimoCh, seguir, pac0, pac1 });
  }
  await cx.close();
}

/* ---------- T3 o noAuction ---------- */
if (quer("T3")) {
  const { cx, p, info } = await abre(390, 844, true, "final");
  await forcaDado(p, 0);
  await lance(p, 0.65);
  await clica(p, "^Fazer proposta"); await espera(150);
  const a = await falas(p);
  const btn = await botao(p, "^Cobrir");
  await lance(p, 0.65); await clica(p, "^Fazer proposta"); await espera(150);   // uma 2ª abaixo da final: sem aviso novo
  await clica(p, "^Cobrir"); await espera(150);
  const b = await falas(p);
  await p.screenshot({ path: path.join(PASTA, "t3-final.png"), fullPage: true }).catch(() => {});
  const avisos = b.filter(x => /não entra em leilão/.test(x[1])).length;
  confere("T3", "o noAuction: o aviso uma vez, \"Cubra e o jogador é seu\", cobrir fecha a € 710 mil",
    a.some(x => x[1] === "Coritiba avisou que não entra em leilão: a oferta final é de € 700 mil.") && a.some(x => x[1] === "O Coritiba fez uma oferta final de € 700 mil. Cubra e o jogador é seu.") &&
      btn === "Cobrir: € 710 mil" && avisos === 1 && b.some(x => x[1] === "Cubro a oferta final do Coritiba: € 710 mil.") && b[b.length - 1][1].startsWith("Fechado! " + info.nome + " é seu por € 710 mil"),
    { antes: a, botao: btn, depois: b.slice(a.length) });
  // T3b depois do "Fechado", os termos ficam travados (os adoçantes, as parcelas e a troca): antes dava para trocar à vista
  // por 3x, ligar o bônus ou incluir um jogador depois de o clube aceitar, e o negócio seguia com os termos novos
  const travas = await p.evaluate(() => {
    const ctl = [...document.querySelectorAll(".nego-panel .sweet-chip, .nego-panel .sweet-parts .seg-btn, .nego-panel select")];
    return { n: ctl.length, soltos: ctl.filter(x => !x.disabled).map(x => x.textContent.trim().slice(0, 20) || x.tagName) };
  });
  confere("T3b", "depois do \"Fechado\" os adoçantes, as parcelas e a troca ficam travados", travas.n >= 6 && travas.soltos.length === 0, travas);
  await cx.close();
}

/* ---------- T4 o Igualar pedido ---------- */
if (quer("T4")) {
  const r = {};
  { const { cx, p } = await abre(390, 844, true, "print");
    await clica(p, "^Igualar pedido"); r.semConc = await p.evaluate(() => document.querySelector(".nego-panel .range-val").textContent);
    await p.evaluate(() => [...document.querySelectorAll(".sweet-chip")].find(x => /Bônus por metas/.test(x.textContent)).click());
    await clica(p, "^Igualar pedido"); r.comBonus = await p.evaluate(() => document.querySelector(".nego-panel .range-val").textContent);
    await cx.close(); }
  { const { cx, p } = await abre(390, 844, true, "acima");
    await clica(p, "^Igualar pedido"); r.acima = await p.evaluate(() => document.querySelector(".nego-panel .range-val").textContent);
    await cx.close(); }
  confere("T4", "o \"Igualar pedido\": o pedido (€ 600 mil; € 540 mil com o bônus) e, com a Chapecoense a € 700 mil, € 710 mil",
    r.semConc === "€ 600 mil" && r.comBonus === "€ 540 mil" && r.acima === "€ 710 mil", r);
}

/* ---------- a régua de contraste (T5 e T7): o texto sobre o fundo de verdade (as camadas até a 1ª opaca; um degradê entra
   com cada parada e vale a pior), como no testar-leilao.mjs ---------- */
const instalaContraste = p => p.evaluate(() => {
  if (window.__contraste) return;
  const rgba = c => { const m = (c.match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number); return [m[0], m[1], m[2], m[3] == null ? 1 : m[3]]; };
  const sobre = (c, f) => [0, 1, 2].map(i => c[i] * c[3] + f[i] * (1 - c[3])).concat([1]);
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const L = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const cr = (a, b) => { const x = L(a), y = L(b); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; };
  // os fundos possíveis: as camadas até a 1ª opaca; um degradê entra com cada parada (vale a pior)
  const fundos = e => {
    let lista = [rgba(getComputedStyle(document.body).backgroundColor)];
    const pilha = [];
    for (let a = e; a; a = a.parentElement) {
      const cs = getComputedStyle(a), bc = rgba(cs.backgroundColor), gr = (cs.backgroundImage.match(/rgba?\([^)]+\)/g) || []).map(rgba);
      pilha.push({ bc, gr });
      if (bc[3] >= 1) break;
    }
    for (let i = pilha.length - 1; i >= 0; i--) {
      const { bc, gr } = pilha[i];
      if (bc[3] > 0) lista = lista.map(f => sobre(bc, f));
      if (gr.length) lista = [].concat(...lista.map(f => gr.map(g => sobre(g, f))));
    }
    return lista;
  };
  const op = e => { let o = 1; for (let a = e; a; a = a.parentElement) o *= +getComputedStyle(a).opacity; return o; };
  window.__contraste = e => { const c = rgba(getComputedStyle(e).color); c[3] *= op(e); return Math.min(...fundos(e).map(f => cr(sobre(c, f), f))); };
});
/* ---------- T5 o layout ---------- */
const medeLayout = async p => { await instalaContraste(p); return p.evaluate(() => {
  const contraste = window.__contraste;
  const tela = document.querySelector(".screen.is-active") || document.body;
  const vis = e => e && e.offsetParent !== null && e.getBoundingClientRect().width > 0;
  const SEL = [".nego2-club", ".nego2-sub", ".nego2-role", ".nego2-tension span:last-child", ".disp-name", ".disp-row:not(.out) .disp-note", ".disp-bid", ".disp-hint",
    ".nego2-pname", ".nego2-chip", ".nego2-chip b", ".nego2-quote", ".deal-lbl", ".deal-val", ".mood-lbl", ".nego-bubble span", ".nego-field label",
    ".range-val", ".chip-btn", ".sweet-chip", ".sweet-parts-lbl", ".seg-btn"];
  const cont = {};
  for (const s of SEL) { const xs = [...tela.querySelectorAll(s)].filter(x => vis(x) && x.textContent.trim()); if (xs.length) cont[s] = Math.min(...xs.map(contraste)); }
  const tipo = tela.querySelector(".nego-panel .nego-tipo"), valor = [...tela.querySelectorAll(".nego-panel .deal-line .deal-lbl")].find(x => /Valor de mercado/.test(x.textContent));
  const parcelas = [...tela.querySelectorAll(".sweet-parts .seg-btn")].map(b => b.getBoundingClientRect());
  const citacao = tela.querySelector(".nego2-quote");
  const italicos = [...tela.querySelectorAll("*")].filter(x => vis(x) && x.childNodes.length && [...x.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()) && getComputedStyle(x).fontStyle !== "normal").map(x => x.className + ": " + x.textContent.trim().slice(0, 30));
  return {
    tipo: tipo ? { dentro: !!tipo.closest(".nego-panel"), linha: tipo.classList.contains("deal-line"), texto: tipo.textContent.trim(), x: Math.round(tipo.querySelector(".deal-lbl, label").getBoundingClientRect().left) } : null,
    xValor: valor ? Math.round(valor.getBoundingClientRect().left) : null,
    umBotaoComprar: [...tela.querySelectorAll(".seg-btn")].some(b => b.textContent.trim() === "Comprar"),
    parcelas: parcelas.map(r => [Math.round(r.left), Math.round(r.top), Math.round(r.width)]),
    citacao: citacao ? { estilo: getComputedStyle(citacao).fontStyle, texto: citacao.textContent } : null,
    italicos, cont
  };
}); };
if (quer("T5")) {
  const res = {};
  for (const tema of ["escuro", "claro"]) {
    const { cx, p } = await abre(390, 844, true, "layout", tema);
    res[tema] = await medeLayout(p);
    await p.screenshot({ path: path.join(PASTA, "t5-" + tema + ".png"), fullPage: true }).catch(() => {});
    await cx.close();
  }
  const e = res.escuro;
  const pc = e.parcelas;
  confere("T5", "o layout: \"Tipo de negócio\" como linha do painel alinhada com os rótulos (uma opção = texto), o pagamento numa linha, a fala do clube sem itálico e com o clube falando",
    !!e.tipo && e.tipo.dentro && e.tipo.linha && /^Tipo de negócio\s*Compra definitiva$/.test(e.tipo.texto) && Math.abs(e.tipo.x - e.xValor) <= 1 && !e.umBotaoComprar &&
      pc.length === 3 && pc.every(r => Math.abs(r[1] - pc[0][1]) <= 1) && pc[0][0] < pc[1][0] && pc[1][0] < pc[2][0] &&
      !!e.citacao && e.citacao.estilo === "normal" && /^Atlético Mineiro: “Cauã Soares/.test(e.citacao.texto) && !/Não quer emprestar/.test(e.citacao.texto),
    { tipo: e.tipo, xValor: e.xValor, umBotaoComprar: e.umBotaoComprar, parcelas: pc, citacao: e.citacao });
  const baixos = {};
  for (const tema of ["escuro", "claro"]) for (const [s, v] of Object.entries(res[tema].cont)) if (v < 4.5) baixos[tema + " " + s] = v;
  confere("T5", "nada em itálico e o contraste ≥ 4,5:1 nos dois temas (o nome, o caixa, a fala, as linhas, a conversa, os botões)",
    res.escuro.italicos.length === 0 && res.claro.italicos.length === 0 && Object.keys(baixos).length === 0 && Object.keys(res.claro.cont).length >= 18,
    { baixos, italicos: res.escuro.italicos.concat(res.claro.italicos), claro: res.claro.cont });
}

/* ---------- T7 o seletor segmentado no tema claro, em várias telas ---------- */
// (a régua do T5 no .seg-btn marcado e no não marcado; o escuro conferido pela cor: o degradê verde de sempre e a letra preta)
async function abreRota(tema, rota) {
  const cx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  await cx.route(/^https:\/\/www\.gstatic\.com\//, r => r.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
  await cx.addInitScript(() => { try { localStorage.setItem("totalmatch:__edition", "pro"); localStorage.setItem("totalmatch:su_unlocked", "1"); } catch (e) {} });
  const p = await cx.newPage();
  p.on("pageerror", e => errosPagina.push(String(e).slice(0, 300)));
  await p.goto(srv.url + "index.html", { waitUntil: "load" });
  await p.waitForFunction(() => window.TM && TM.ui && TM.comp && TM.comp.newClubCareer && TM.disp, null, { timeout: 60000 });
  const ok = await p.evaluate(([tema, rota]) => {
    const s = TM.storage.settings(); s.theme = tema === "claro" ? "light" : "dark"; TM.storage.saveSettings(s); TM.ui.applyTheme(s.theme);
    const w = TM.data.world(), meu = w.clubs.find(x => x.name === "Palmeiras");
    const c = TM.comp.newClubCareer(meu.id, { clubId: meu.id, currency: "eur", injection: 0, coachName: "Teste", coachMode: "create", board: "intermediaria", role: "treinador", allowRestart: false, noSack: false, sackMode: "propostas" });
    TM.storage.saveCoachCareer(c);
    if (rota !== "coach-nego-club") { TM.ui.go(rota); return true; }
    // a negociação com os três tipos (comprar, empréstimo, com opção): o seletor do tipo e o do pagamento
    for (const cl of w.clubs.filter(x => x.leagueId === meu.leagueId && x.id !== meu.id)) for (const pl of TM.data.clubPlayers(cl.id)) {
      const st = TM.comp.clubStance(pl);
      if (st.willLoan && st.willBuyOption && !(pl.age <= 23 && pl.overall >= 84) && !TM.disp.rivalSellerInfo(c, cl.id) && (!TM.fin || TM.fin.clauseMode(pl, st) !== "only")) { TM.ui.go(rota, { pid: pl.id }); return true; }
    }
    return false;
  }, [tema, rota]);
  await espera(600);
  await p.waitForFunction(() => document.getAnimations().every(a => a.playState !== "running"), null, { timeout: 5000, polling: 50 }).catch(() => {});
  await instalaContraste(p);
  const m = await p.evaluate(() => {
    const vis = e => e.offsetParent !== null && e.getBoundingClientRect().width > 0 && e.textContent.trim();
    const bts = [...document.querySelectorAll(".seg-btn")].filter(vis).filter(b => !b.closest(".lei-seg"));
    const on = bts.filter(b => b.classList.contains("active")), off = bts.filter(b => !b.classList.contains("active"));
    const min = xs => xs.length ? Math.min(...xs.map(window.__contraste)) : null;
    const pior = xs => { let r = null; for (const x of xs) { const v = window.__contraste(x); if (!r || v < r.v) r = { v, t: x.textContent.trim().slice(0, 24) }; } return r; };
    const cs = on[0] && getComputedStyle(on[0]);
    return { n: bts.length, on: min(on), off: min(off), piorOn: pior(on), piorOff: pior(off), cor: cs ? cs.color : null, fundo: cs ? cs.backgroundImage : null };
  });
  await p.screenshot({ path: path.join(PASTA, "t7-" + tema + "-" + rota + ".png"), fullPage: true }).catch(() => {});
  await cx.close();
  return Object.assign({ aberta: ok }, m);
}
if (quer("T7")) {
  const ROTAS = ["settings", "quick", "coach-market", "coach-transfers", "coach-nego-club"];
  const r = { claro: {}, escuro: {} };
  for (const tema of ["claro", "escuro"]) for (const rota of ROTAS) r[tema][rota] = await abreRota(tema, rota);
  const ruins = [];
  for (const tema of ["claro", "escuro"]) for (const rota of ROTAS) {
    const x = r[tema][rota];
    if (!x.aberta || x.n < 2 || x.on == null) ruins.push(`${tema} ${rota}: sem o seletor (${x.n})`);
    else {
      if (x.on < 4.5) ruins.push(`${tema} ${rota}: o marcado ${x.on}:1 ("${x.piorOn.t}")`);
      if (x.off != null && x.off < 4.5) ruins.push(`${tema} ${rota}: o não marcado ${x.off}:1 ("${x.piorOff.t}")`);
    }
    // o escuro não muda: o degradê verde (#4ade80 → #22c55e) e a letra preta (#050807)
    if (tema === "escuro" && x.cor && !(x.cor === "rgb(5, 8, 7)" && /rgb\(74, 222, 128\).*rgb\(34, 197, 94\)/.test(x.fundo))) ruins.push(`escuro ${rota}: o marcado mudou (${x.cor}; ${x.fundo})`);
  }
  confere("T7", "o seletor segmentado: o marcado e o não marcado ≥ 4,5:1 no tema claro (Config, Jogo rápido, mercado, transferências e negociação) e o escuro igual",
    ruins.length === 0, { ruins, claro: Object.fromEntries(ROTAS.map(k => [k, [r.claro[k].on, r.claro[k].off]])), escuro: Object.fromEntries(ROTAS.map(k => [k, [r.escuro[k].on, r.escuro[k].off]])) });
}

/* ---------- T6 nada sobre nada ---------- */
const sobreposicao = p => p.evaluate(() => {
  const sel = "button, a[href], [role=button], input, select, .nego-bubble, .disp-row, .deal-line, .nego2-chip";
  const visivel = e => {
    const cs = getComputedStyle(e); if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity < 0.05 || cs.pointerEvents === "none") return false;
    const rc = e.getBoundingClientRect(); if (rc.width < 4 || rc.height < 4) return false;
    let a = e.parentElement; while (a) { const c2 = getComputedStyle(a); if (c2.display === "none" || c2.visibility === "hidden" || +c2.opacity < 0.05) return false; a = a.parentElement; }
    return true;
  };
  const camada = e => { let a = e; while (a && a !== document.body) { if (getComputedStyle(a).position === "fixed") return a; a = a.parentElement; } return null; };
  // o que aparece de cada um: recortado pelas caixas que rolam dentro do painel (a conversa tem altura máxima: a fala que
  // rolou para cima fica escondida, não "por cima" da linha de cima)
  const caixa = e => {
    const r = e.getBoundingClientRect(); let l = r.left, t = r.top, rt = r.right, b = r.bottom;
    for (let a = e.parentElement; a && a.closest(".nego-panel"); a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.overflowY !== "visible" || cs.overflowX !== "visible") { const q = a.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); rt = Math.min(rt, q.right); b = Math.min(b, q.bottom); }
    }
    return { left: l, top: t, right: rt, bottom: b };
  };
  const els = [...document.querySelectorAll(sel)].filter(visivel).filter(e => { const r = caixa(e); return r.right - r.left > 1 && r.bottom - r.top > 1; });
  const nome = e => (e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : e.tagName) + (e.textContent ? ' "' + e.textContent.trim().slice(0, 18) + '"' : "");
  const clicavel = e => e.matches("button, a[href], [role=button], input, select");
  const pares = [], encostam = [];
  for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
    const X = els[i], Y = els[j];
    if (X.contains(Y) || Y.contains(X) || camada(X) !== camada(Y)) continue;
    const a = caixa(X), b = caixa(Y);
    const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left), iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (ix > 1 && iy > 1) pares.push(nome(X) + " X " + nome(Y));
    else if (clicavel(X) && clicavel(Y) && ix > -2 && iy > -2) encostam.push(nome(X) + " | " + nome(Y));
  }
  const larg = document.documentElement.clientWidth;
  const fora = els.filter(e => { const rc = e.getBoundingClientRect(); return rc.right > larg + 1 || rc.left < -1; }).map(nome);
  // texto que sai do próprio botão
  const vaza = [...document.querySelectorAll(".nego-panel button, .nego-panel .seg-btn")].filter(visivel).filter(b => b.scrollWidth > b.clientWidth + 1).map(nome);
  return { pares, encostam, fora, vaza, rolaLado: document.documentElement.scrollWidth > larg + 1 };
});
if (quer("T6")) {
  const TAMANHOS = [["cel360", 360, 740, true], ["cel390", 390, 844, true], ["cel430", 430, 932, true], ["tablet", 820, 1180, true], ["pc1280", 1280, 800, false], ["pc1440", 1440, 900, false], ["pc1920", 1920, 1080, false]];
  const ruins = {};
  let medidas = 0;
  for (const tema of ["escuro", "claro"]) for (const [nome, w, h, mob] of TAMANHOS) {
    const { cx, p } = await abre(w, h, mob, "acima", tema);
    const antes = await sobreposicao(p);
    // a resposta "cubra" com o botão Cobrir à vista
    await lance(p, 0.65); await clica(p, "^Fazer proposta"); await espera(150);
    const depois = await sobreposicao(p);
    if (nome === "cel390") await p.screenshot({ path: path.join(PASTA, "t6-" + tema + "-cobrir.png"), fullPage: true }).catch(() => {});
    for (const [k, r] of [["antes", antes], ["cobrir", depois]]) {
      medidas++;
      if (r.pares.length || r.encostam.length || r.fora.length || r.vaza.length || r.rolaLado) ruins[tema + " " + nome + " " + k] = r;
    }
    await cx.close();
  }
  confere("T6", `nada sobre nada nas 7 larguras, antes e depois do "cubra", no escuro e no claro (${medidas} medidas)`, Object.keys(ruins).length === 0, ruins);
}

confere("T0", "nenhum erro na página", errosPagina.length === 0, errosPagina);
await nav.close(); await srv.fechar();
console.log(`${falhas ? "REPROVOU" : "PASSOU"}: ${total - falhas} de ${total} itens (${RAIZ === AQUI ? "esta pasta" : RAIZ}; prints em ${PASTA})`);
process.exit(falhas ? 1 : 0);
