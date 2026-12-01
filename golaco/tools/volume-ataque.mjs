// Volume de ataque (itens 26 e 27, categoria E; PESQUISA-ETAPA4.md §19): ONDE o jogo cria (ou não) o chute, com as MESMAS
// contas da StatsBomb Open Data (tools/pesquisa/chutes_sb.py) — partidas IA × IA de 2 × 4 min, a IA jogando também pelo
// controlado do time 0 (entradaDemoPartida, como o painel-equilibrio).
//
//  - O FIM DA AÇÃO COM A BOLA na bola rolando, por faixa de distância ao centro do gol: chute (o 'chute' ou o cabeceio para o
//    gol), passe (passe, enfiada, lançamento), cruzamento, perdeu (o bote/a DIVIDIDA/o carrinho tirou dele, ou o toque longo
//    'perda'). A fração de chutes em cada faixa é a DECISÃO do condutor (real: 18% a 20–25 m, 27% a 16,5–20, 41% a 11–16,5);
//    as ações por partida em cada faixa dizem quantas vezes o time CHEGA lá.
//  - O desfecho dos chutes por faixa (gol, no alvo, bloqueado, fora, como o painel) e o chute sob pressão (um adversário a
//    ≤ 2 m de quem chuta; Driblab/StatsBomb "under pressure").
//  - O tempo do condutor em cada opção da IA (iaA.op: conduz, protege, passe…) por faixa: o que ele está fazendo quando não chuta.
//
//   node tools/volume-ataque.mjs [--n 24] [--sem0 1001] [--par 2] [--js <pasta js>] [--base <pasta js>] [--set CONST.a.b=v]
//        [--json saida.json]
import { fork } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const JS = path.resolve(arg('--js', path.join(AQUI, '../js')));
const BASE = arg('--base', null) ? path.resolve(arg('--base')) : null;
const MIN_TEMPO = +arg('--min', 4);
export const FAIXAS = [0, 6, 11, 16.5, 20, 25, 30, 35, 45];
// a StatsBomb (tools/pesquisa/chutes_sb.py; 275 partidas: Copa 2022, Euro 2024 e 160 da Premier League 2015/16)
const SB = {
  fim: [85.4, 76.2, 40.9, 26.7, 18.2, 7.3, 1.1, 0.1], // % de chutes no fim da ação com a bola, por faixa
  acoes: [1.25, 6.55, 14.1, 13.4, 26.0, 39.5, 56.3, 137.4], // ações com a bola por partida (90 min), por faixa
  alvo: [52.2, 37.0, 37.1, 30.2, 27.3, 27.6, 21.3, 36.6], bloq: [7.8, 17.4, 28.2, 37.2, 38.6, 30.4, 26.7, 17.1],
  conv: [37.9, 15.8, 11.4, 4.8, 3.1, 2.1, 1.8, 2.4],
};
const nomeF = k => `${String(FAIXAS[k]).replace('.', ',')}–${String(FAIXAS[k + 1]).replace('.', ',')} m`;

function faixa(d) { for (let k = 0; k < FAIXAS.length - 1; k++) if (d < FAIXAS[k + 1]) return k; return -1; }

async function partida(pastaJs, sem) {
  const sets = args.flatMap((a, i) => (a === '--set' ? [args[i + 1]] : []));
  if (sets.length) {
    const CF = await import(pathToFileURL(path.join(pastaJs, 'config.js')).href);
    for (const s of sets) {
      const [chave, valor] = [s.slice(0, s.indexOf('=')), s.slice(s.indexOf('=') + 1)];
      const partes = chave.split('.');
      let o = CF[partes[0]];
      for (const p of partes.slice(1, -1)) o = o[p];
      if (!o || !(partes[partes.length - 1] in o)) throw new Error(`--set: ${chave} não existe`);
      o[partes[partes.length - 1]] = JSON.parse(valor);
    }
  }
  const P = await import(pathToFileURL(path.join(pastaJs, 'partida.js')).href);
  const M = await import(pathToFileURL(path.join(AQUI, 'lib/partida-medidas.mjs')).href);
  const m = P.criarPartida({ semente: sem, minutosPorTempo: MIN_TEMPO });
  const NF = FAIXAS.length - 1;
  const R = {
    sem, gols: 0, fim: Array.from({ length: NF }, () => ({ chute: 0, passe: 0, cruz: 0, perdeu: 0 })),
    ch: Array.from({ length: NF }, () => ({ n: 0, gol: 0, alvo: 0, bloq: 0, pressao: 0 })), ops: Array.from({ length: NF }, () => ({})),
    pressao: { n: 0, gol: 0, alvo: 0, bloq: 0 }, livre: { n: 0, gol: 0, alvo: 0, bloq: 0 },
    // as posses do time (a definição do painel): quantas, quantas chegam ao último terço e à zona de chute (a bola no pé
    // a ≤ 25 m do gol) e COMO acaba a que chegou à zona sem chute
    posses: 0, terco: 0, zona: 0, comChute: 0, zonaChute: 0, fimZona: {}, fimTerco: {}, durTerco: 0,
    // como a posse chegou à zona: 'conduziu' (o mesmo dono vinha de fora dela com a bola no pé), 'passe' (recebeu de um
    // companheiro), 'cruzamento', 'retomada' (a posse começou na zona: roubada, bola solta, rebote) ou 'cobranca'
    entrada: {},
    // o chute ARMADO (o condutor apertou CHUTE: a carga do botão e o pé de apoio levam ~0,4–0,8 s): saiu ou morreu antes
    armado: Array.from({ length: FAIXAS.length - 1 }, () => ({ n: 0, saiu: 0, ms: 0 })),
    // os passes da bola rolando que saem do último terço (u ≥ 17,5) e os que vão a alguém na zona de chute (≤ 25 m do gol):
    // quantos, quantos chegam a um companheiro (o próximo dono é do time)
    pTerco: { n: 0, ok: 0 }, pZona: { n: 0, ok: 0 }, pZonaDe: { n: 0, ok: 0 },
  };
  let pos = null, pas = null;
  const arm = new Map();
  const fecharPosse = motivo => {
    if (!pos) return;
    if (pos.terco) R.terco++;
    if (pos.terco && !pos.zona && !pos.chutes) { const mo = pos.motivo ?? motivo ?? (pos.ult === 'passe' ? 'passe perdido' : 'bola perdida'); R.fimTerco[mo] = (R.fimTerco[mo] ?? 0) + 1; }
    if (pos.chutes) R.comChute++;
    if (pos.zona) { R.zona++; if (pos.chutes) R.zonaChute++; else { const mo = pos.motivo ?? motivo ?? (pos.ult === 'passe' ? 'passe perdido' : 'bola perdida'); R.fimZona[mo] = (R.fimZona[mo] ?? 0) + 1; } }
    pos = null;
  };
  const novaPosse = time => { fecharPosse(); pos = { time, terco: false, zona: false, chutes: 0, ult: null, motivo: null }; R.posses++; };
  const porId = new Map(m.jogadores.map(j => [j.id, j]));
  const jog = id => porId.get(id) ?? m.jogadores.find(j => j.id === id);
  const distGol = (t, x, z) => Math.hypot(52.5 - M.uDe(m, t, x), M.wDe(m, t, z));
  let aberto = null;
  const fechar = res => {
    if (!aberto) return;
    const c = R.ch[aberto.k], q = aberto.press ? R.pressao : R.livre;
    for (const o of [c, q]) { o.n++; if (res === 'gol') { o.gol++; o.alvo++; } else if (res === 'defesa') o.alvo++; else if (res === 'bloqueado') o.bloq++; }
    if (aberto.press) c.pressao++;
    aberto = null;
  };
  const N = Math.round(2 * MIN_TEMPO * 3600 + 3600);
  for (let i = 0; i < N; i++) {
    const rolando0 = m.partida.estado === 'jogo' && !(m.parada && !m.parada.rolou) && m.foraDesde == null && m.golTick == null;
    const bx = m.bola.p.x, bz = m.bola.p.z, dono0 = M.donoDaBola(m);
    // o tempo do condutor em cada opção da IA, por faixa
    if (rolando0 && dono0 && dono0.posicao !== 'GOL' && m.naMao == null) {
      const k = faixa(distGol(dono0.time, bx, bz));
      if (k >= 0) { const op = dono0.iaA?.op || '—'; R.ops[k][op] = (R.ops[k][op] ?? 0) + 1; }
    }
    // chute armado: o condutor com o CHUTE apertado (carga, pedido ou o botão virtual da IA)
    if (rolando0 && dono0 && dono0.posicao !== 'GOL' && !arm.has(dono0.id)
      && (dono0.carga?.tipo === 'chute' || dono0.pedido?.tipo === 'chute' || (dono0.iaA?.op === 'chute' && dono0.iaAcao))) {
      const k = faixa(distGol(dono0.time, bx, bz));
      if (k >= 0) { arm.set(dono0.id, { k, t0: m.tick }); R.armado[k].n++; }
    }
    const ev = P.passoPartida(m, P.entradaDemoPartida(m));
    const parada = ev.some(e => e.tipo === 'cobranca');
    for (const e of ev) if (e.tipo === 'chute' && arm.has(e.id)) { const a = arm.get(e.id); R.armado[a.k].saiu++; R.armado[a.k].ms += (m.tick - a.t0) * 1000 / 60; arm.delete(e.id); }
    for (const [id, a] of arm) { const q = jog(id); if (m.posse !== id && !q.pedido && !q.carga) arm.delete(id); else if (m.tick - a.t0 > 180) arm.delete(id); }
    for (const e of ev) {
      const j = e.id != null ? jog(e.id) : null;
      // (as posses)
      if (pos && !pos.motivo) {
        if (e.tipo === 'roubada' && j && j.time !== pos.time) pos.motivo = e.carrinho ? 'carrinho' : e.dividida ? 'dividida' : 'bote';
        else if (e.tipo === 'impedimento') pos.motivo = 'impedimento';
        else if (e.tipo === 'falta') pos.motivo = 'falta';
        else if (e.tipo === 'fora') pos.motivo = 'fora';
        else if (e.tipo === 'gol') pos.motivo = 'gol';
        else if (e.tipo === 'defesa' && j && j.time !== pos.time && !pos.chutes) pos.motivo = 'goleiro';
      }
      if (pos && j && j.time === pos.time && j.posicao !== 'GOL') { if (M.ehChute(m, e)) pos.chutes++; else if (e.tipo === 'passe') { pos.ult = 'passe'; pos.ultPasse = { para: e.para, modo: e.modo }; } }
      if (e.tipo === 'cobranca' && j) { novaPosse(j.time); pos.cobranca = true; }
      if (e.tipo === 'fora' || e.tipo === 'gol') fecharPosse();
      if (e.tipo === 'gol') { R.gols++; if (aberto && aberto.time === e.time) fechar('gol'); else aberto = null; continue; }
      if (e.tipo === 'defesa') { if (aberto && j && j.time !== aberto.time) fechar('defesa'); continue; }
      if (e.tipo === 'bateuCorpo') { if (aberto && j && j.id !== aberto.id && j.posicao !== 'GOL') fechar('bloqueado'); continue; }
      if (e.tipo === 'fora') { fechar('fora'); continue; }
      if (!rolando0 || parada) continue;
      if (e.tipo === 'roubada' && dono0 && j && j.time !== dono0.time && dono0.posicao !== 'GOL') {
        const k = faixa(distGol(dono0.time, bx, bz)); if (k >= 0) R.fim[k].perdeu++;
        continue;
      }
      if (e.tipo === 'perda' && j && j.posicao !== 'GOL') { const k = faixa(distGol(j.time, bx, bz)); if (k >= 0) R.fim[k].perdeu++; continue; }
      if (!j || j.posicao === 'GOL') continue;
      if (M.ehChute(m, e)) {
        fechar('fora');
        const k = faixa(distGol(j.time, bx, bz));
        if (k < 0) continue;
        R.fim[k].chute++;
        let dAdv = Infinity;
        for (const o of m.jogadores) if (o.time !== j.time && o.posicao !== 'GOL') dAdv = Math.min(dAdv, Math.hypot(o.x - j.x, o.z - j.z));
        aberto = { time: j.time, id: j.id, tick: m.tick, k, press: dAdv <= 2 };
      } else if (e.tipo === 'passe') {
        const k = faixa(distGol(j.time, bx, bz));
        // (os passes do último terço e para a zona)
        const r = e.para != null ? jog(e.para) : null;
        const uB = M.uDe(m, j.time, bx);
        pas = { time: j.time, terco: uB >= 17.5, zona: !!r && distGol(j.time, r.x, r.z) <= 25 && distGol(j.time, bx, bz) > 25, deZona: distGol(j.time, bx, bz) <= 25 };
        if (pas.terco) R.pTerco.n++;
        if (pas.zona) R.pZona.n++;
        if (pas.deZona) R.pZonaDe.n++;
        if (k < 0) continue;
        if (e.modo === 'cruzamento') R.fim[k].cruz++; else R.fim[k].passe++;
      }
    }
    if (aberto && m.tick - aberto.tick > 240) fechar('fora');
    if (m.partida.estado === 'fim') break;
    const rolando = m.partida.estado === 'jogo' && !(m.parada && !m.parada.rolou) && m.foraDesde == null && m.golTick == null;
    if (!rolando) pas = null;
    if (rolando) {
      const dono = M.donoDaBola(m);
      if (dono && pas) {
        const ok = dono.time === pas.time ? 1 : 0;
        if (pas.terco) R.pTerco.ok += ok;
        if (pas.zona) R.pZona.ok += ok;
        if (pas.deZona) R.pZonaDe.ok += ok;
        pas = null;
      }
      if (dono && (!pos || pos.time !== dono.time)) novaPosse(dono.time);
      if (pos) {
        if (!pos.terco && M.uDe(m, pos.time, m.bola.p.x) >= 17.5) pos.terco = true;
        if (!pos.zona && dono && dono.time === pos.time && dono.posicao !== 'GOL' && distGol(pos.time, m.bola.p.x, m.bola.p.z) <= 25) {
          pos.zona = true;
          const como = pos.donoAnt === dono.id ? 'conduziu' : pos.ultPasse && pos.ultPasse.para === dono.id ? (pos.ultPasse.modo === 'cruzamento' ? 'cruzamento' : pos.ultPasse.modo) : pos.donoAnt == null ? (pos.cobranca ? 'cobranca' : 'retomada') : 'outro';
          R.entrada[como] = (R.entrada[como] ?? 0) + 1;
        }
        if (dono && dono.time === pos.time) pos.donoAnt = dono.id;
      }
    }
  }
  fechar('fora');
  fecharPosse();
  return R;
}

if (args.includes('--filho')) {
  process.send(await partida(arg('--pasta'), +arg('--s', 1)));
  process.exit(0);
}

const NS = +arg('--n', 24), S0 = +arg('--sem0', 1001);
const SEMENTES = Array.from({ length: NS }, (_, k) => S0 + k);
const nPar = Math.max(1, +arg('--par', os.availableParallelism?.() ?? os.cpus().length));

async function rodar(pastaJs) {
  const res = [];
  let prox = 0;
  await Promise.all(Array.from({ length: Math.min(nPar, SEMENTES.length) }, async () => {
    while (prox < SEMENTES.length) {
      const s = SEMENTES[prox++];
      res.push(await new Promise((ok, erro) => {
        const sets = pastaJs === JS ? args.flatMap((a, i) => (a === '--set' ? ['--set', args[i + 1]] : [])) : [];
        const c = fork(fileURLToPath(import.meta.url), ['--filho', '--pasta', pastaJs, '--s', String(s), '--min', String(MIN_TEMPO), ...sets]);
        c.on('message', ok); c.on('error', erro);
        c.on('exit', cod => { if (cod) erro(new Error(`semente ${s}: saiu com ${cod}`)); });
      }));
    }
  }));
  return res.sort((a, b) => a.sem - b.sem);
}

function juntar(res) {
  const n = res.length, NF = FAIXAS.length - 1;
  const fim = Array.from({ length: NF }, (_, k) => {
    const o = { chute: 0, passe: 0, cruz: 0, perdeu: 0 };
    for (const r of res) for (const c in o) o[c] += r.fim[k][c];
    return o;
  });
  const ch = Array.from({ length: NF }, (_, k) => {
    const o = { n: 0, gol: 0, alvo: 0, bloq: 0, pressao: 0 };
    for (const r of res) for (const c in o) o[c] += r.ch[k][c];
    return o;
  });
  const armado = Array.from({ length: NF }, (_, k) => {
    const o = { n: 0, saiu: 0, ms: 0 };
    for (const r of res) for (const c in o) o[c] += r.armado[k][c];
    return o;
  });
  const ops = Array.from({ length: NF }, (_, k) => {
    const o = {};
    for (const r of res) for (const [op, t] of Object.entries(r.ops[k])) o[op] = (o[op] ?? 0) + t;
    return o;
  });
  const soma = q => res.reduce((a, r) => { for (const c in a) a[c] += r[q][c]; return a; }, { n: 0, gol: 0, alvo: 0, bloq: 0 });
  const fimZona = {}, fimTerco = {}, entrada = {};
  for (const r of res) for (const [k, v] of Object.entries(r.entrada)) entrada[k] = (entrada[k] ?? 0) + v;
  for (const r of res) for (const [k, v] of Object.entries(r.fimZona)) fimZona[k] = (fimZona[k] ?? 0) + v;
  for (const r of res) for (const [k, v] of Object.entries(r.fimTerco)) fimTerco[k] = (fimTerco[k] ?? 0) + v;
  const tot = q => res.reduce((a, r) => a + r[q], 0);
  const pp = q => res.reduce((a, r) => ({ n: a.n + r[q].n, ok: a.ok + r[q].ok }), { n: 0, ok: 0 });
  return { n, pTerco: pp('pTerco'), pZona: pp('pZona'), pZonaDe: pp('pZonaDe'), gols: res.reduce((a, r) => a + r.gols, 0) / n, fim, ch, ops, armado, pressao: soma('pressao'), livre: soma('livre'),
    posses: tot('posses'), terco: tot('terco'), zona: tot('zona'), comChute: tot('comChute'), zonaChute: tot('zonaChute'), fimZona, fimTerco, entrada };
}

const f = (v, c = 1) => (Number.isFinite(v) ? v.toFixed(c).replace('.', ',') : '—');
const pct = (a, b) => (b ? 100 * a / b : NaN);
const versoes = [];
if (BASE) versoes.push({ nome: 'base', pasta: BASE });
versoes.push({ nome: BASE ? 'agora' : 'medido', pasta: JS });
for (const v of versoes) { v.res = await rodar(v.pasta); v.x = juntar(v.res); }
console.log(`Volume de ataque — ${NS} partidas IA × IA de 2 × ${MIN_TEMPO} min (sementes ${S0}–${S0 + NS - 1})`);
for (const v of versoes) {
  const x = v.x;
  const chutes = x.ch.reduce((a, c) => a + c.n, 0);
  console.log(`\n${v.nome}: ${v.pasta} — ${f(chutes / x.n)} chutes e ${f(x.gols, 2)} gols por partida`);
  console.log('faixa       | ações/part (SB/90) | % chute (SB) | % passe | % cruz | % perdeu | chutes/part | no alvo (SB) | bloq (SB) | conv (SB) | sob pressão | tempo do condutor por opção');
  for (let k = 0; k < FAIXAS.length - 1; k++) {
    const F = x.fim[k], tot = F.chute + F.passe + F.cruz + F.perdeu, c = x.ch[k];
    const ot = Object.values(x.ops[k]).reduce((a, b) => a + b, 0);
    const ops = Object.entries(x.ops[k]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([o, t]) => `${o} ${f(pct(t, ot), 0)}%`).join(' ');
    console.log(`${nomeF(k).padEnd(11)} | ${f(tot / x.n).padStart(6)} (${f(SB.acoes[k])}) | ${f(pct(F.chute, tot)).padStart(5)} (${f(SB.fim[k])}) | ${f(pct(F.passe, tot)).padStart(5)} | ${f(pct(F.cruz, tot)).padStart(4)} | ${f(pct(F.perdeu, tot)).padStart(5)} | ${f(c.n / x.n, 2).padStart(5)} | ${f(pct(c.alvo, c.n)).padStart(5)} (${f(SB.alvo[k])}) | ${f(pct(c.bloq, c.n)).padStart(5)} (${f(SB.bloq[k])}) | ${f(pct(c.gol, c.n)).padStart(5)} (${f(SB.conv[k])}) | ${f(pct(c.pressao, c.n), 0)}% | ${ops}`);
  }
  console.log(`passes do último terço ${f(x.pTerco.n / x.n)}/part, certos ${f(pct(x.pTerco.ok, x.pTerco.n))}%; de fora para alguém na zona ${f(x.pZona.n / x.n)}/part, certos ${f(pct(x.pZona.ok, x.pZona.n))}%; de dentro da zona ${f(x.pZonaDe.n / x.n)}/part, certos ${f(pct(x.pZonaDe.ok, x.pZonaDe.n))}%`);
  console.log(`chute armado → saiu (por faixa, até 30 m): ${x.armado.slice(0, 6).map((a, k) => `${nomeF(k)} ${f(pct(a.saiu, a.n), 0)}% de ${f(a.n / x.n)}/part em ${f(a.saiu ? a.ms / a.saiu : NaN, 0)} ms`).join(' · ')}`);
  console.log(`posses por partida ${f(x.posses / x.n)}: chegam ao último terço ${f(pct(x.terco, x.posses))}%, à zona de chute (bola no pé a ≤ 25 m) ${f(pct(x.zona, x.posses))}% (${f(x.zona / x.n)} por partida), terminam em chute ${f(pct(x.comChute, x.posses))}%; das que chegam à zona, ${f(pct(x.zonaChute, x.zona))}% com chute; sem chute, acabam em: ${Object.entries(x.fimZona).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${f(pct(v, x.zona - x.zonaChute), 0)}%`).join(', ')}`);
  console.log(`como chegam à zona (por partida): ${Object.entries(x.entrada).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${f(v / x.n, 2)}`).join(', ')}`);
  { const nt = Object.values(x.fimTerco).reduce((a, b) => a + b, 0); console.log(`chegam ao terço sem chegar à zona e sem chute: ${f(pct(nt, x.posses))}% das posses; acabam em: ${Object.entries(x.fimTerco).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${f(pct(v, nt), 0)}%`).join(', ')}`); }
  { const q = { n: x.pressao.n + x.livre.n, gol: x.pressao.gol + x.livre.gol, alvo: x.pressao.alvo + x.livre.alvo, bloq: x.pressao.bloq + x.livre.bloq };
    console.log(`chutes da bola rolando: ${f(q.n / x.n)} por partida — no alvo ${f(pct(q.alvo, q.n))}%, bloqueados ${f(pct(q.bloq, q.n))}%, fora ${f(pct(q.n - q.alvo - q.bloq, q.n))}%, conversão ${f(pct(q.gol, q.n))}%, defesas do goleiro ${f(pct(q.alvo - q.gol, q.alvo))}% (SB: 32,9 / 28,7 / 38,4 / 9,1%)`); }
  for (const [nome, q] of [['sob pressão', x.pressao], ['livre', x.livre]]) {
    console.log(`chutes ${nome}: ${f(pct(q.n, x.pressao.n + x.livre.n))}% dos chutes — no alvo ${f(pct(q.alvo, q.n))}%, bloqueados ${f(pct(q.bloq, q.n))}%, conversão ${f(pct(q.gol, q.n))}%`);
  }
}
console.log('(SB: 180 posses por partida; 63,4% chegam ao último terço; 12,3% terminam em chute; 19,4% das que chegam ao terço)');
console.log('\n(SB: chutes sob pressão 21,4% — no alvo 29,0%, bloqueados 25,4%, conversão 8,8%; livres: 33,9 / 29,6 / 9,2%)');
if (arg('--json', null)) fs.writeFileSync(arg('--json'), JSON.stringify(versoes.map(v => ({ nome: v.nome, pasta: v.pasta, medidas: v.x, partidas: v.res })), null, 1));
process.exit(0);
