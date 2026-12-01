// Prorrogação na partida 3D (item 36 da FILA; mata-mata; IFAB Regras 7, 10.2, 8 e 3; contrato "Prorrogação e pênaltis no
// jogo" no CONTRATOS.md). A partida criada com {mataMata} que empata no fim do 2º tempo vai à prorrogação no MESMO jogo.
// Metas (tempos curtos para andar rápido: 0,6 min por tempo; o relógio é o mesmo em qualquer duração):
//   P1  sem a opção nada muda: os campos do mata-mata não existem, o 0×0 acaba no fim do 2º tempo; com 2 humanos (o Online de
//       salas) a opção vale; com valores inválidos é ignorada;
//   P2  o empate vai à prorrogação: o evento 'prorrogacao' no fim do 2º tempo (depois dos acréscimos), a pausa de
//       PARTIDA.prorrogacao.antes s com o mundo parado, a saída do tempo 3 (a moeda, Regra 8), o tempo regulamentar de 1/3 do
//       normal (15 minutos de jogo, Regra 10.2), os acréscimos dentro do teto, o 'intervaloProrrogacao' com a pausa curta (Regra
//       7.2), o tempo 4 com os lados trocados e a saída do outro time, e no fim, empatado, os 'penaltis';
//   P3  o relógio: o minuto 90–105 e 105–120, sem voltar em nenhum passo; o segundo do placar (relogio-placar.js) dá o mesmo
//       minuto no tempo regulamentar; os textos ("90:00", "105:00 +N", "Intervalo"); o minuto do contrato (minutoTM) 91–120;
//   P4  o gol na prorrogação decide: no fim dela, 'fimDeJogo' (sem pênaltis), o resultado com prorrogacao e o gol 91–105;
//   P5  o empate que continua é o do confronto (diferenca: o agregado da volta): 0×0 com diferença 1 acaba no fim do 2º tempo;
//       1×0 com diferença 1 vai à prorrogação;
//   P5b o gol fora (mataMata.fora, a volta da carreira com o gol fora): só o placar com os gols do visitante = fora continua;
//       o fora inválido = sem mata-mata;
//   P6  o modo sem prorrogação (prorrogacao: false): o empate vai direto aos pênaltis no fim do 2º tempo;
//   P7  Regra 3: na prorrogação, a 6ª substituição e a 4ª parada (as feitas nas pausas não gastam parada); sem ela, 5 em 3;
//   P8  a duração trocada no meio da prorrogação (mudarDuracao) mantém o minuto e o segundo do placar;
//   P9  determinismo: a mesma semente dá os mesmos hashes do começo ao fim da prorrogação;
//   P10 o predicado do replay de parada (lances.js montaNoProximoPasso, a cópia da conta do regrasPartida) bate com o passo de
//       verdade também na prorrogação.
//   node tools/teste-prorrogacao.mjs [--js <pasta js>]   (--js mede outra versão: a base reprova)
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { tabelaTexto, fmt } from './lib/medidas.mjs';

const args = process.argv.slice(2);
const pastaJs = args.includes('--js') ? path.resolve(args[args.indexOf('--js') + 1]) : path.resolve(path.dirname(new URL(import.meta.url).pathname), '../js');
const imp = f => import(pathToFileURL(path.join(pastaJs, f)).href);

const linhas = [['teste', 'medido', 'meta', 'resultado']];
let falhas = 0;
function reg(nome, medido, meta, ok) { linhas.push([nome, medido, meta, ok ? 'PASSOU' : 'REPROVOU']); if (!ok) falhas++; }

const P = await imp('partida.js');
try { await imp('disputa.js'); } catch (_) { /* a base sem a variante */ }
const S = await imp('sim.js');
const C = await imp('config.js');
const SU = await imp('sumula.js');
const E = await imp('escalacao.js');
const RP = await imp('relogio-placar.js');
const LA = await imp('lances.js');
const { PARTIDA, PASSO, CAMPO, BOLA } = C;
const MIN = 0.6;
const seg = s => Math.round(s / PASSO);
const T = P.ticksDoTempo ? P.ticksDoTempo(MIN) : Math.round(MIN * 60 / PASSO);
const TP = Math.round(T / 3);

/** Um passo da partida com a IA pelo humano; devolve os eventos. */
const passo = m => P.passoPartida(m, P.entradaDemoPartida(m));

/** Roda até `ate(m, ev)` (ou o limite); devolve os passos. */
function rodarAte(m, ate, max = 60000, cada = null) {
  for (let n = 0; n < max; n++) {
    const ev = passo(m);
    if (cada) cada(m, ev);
    if (ate(m, ev)) return n + 1;
  }
  return max;
}

/** A bola entra no gol que o time `t` ataca (um chute de 3 m, o goleiro fora do caminho; o último toque dele). */
function golDe(m, t) {
  const s = m.ataca[t], MX = CAMPO.meioX;
  const autor = m.jogadores.find(j => j.time === t && j.posicao !== 'GOL');
  const gk = m.jogadores.find(j => j.time !== t && j.posicao === 'GOL');
  if (gk) P.teleportar(gk, s * (MX - 14), 20, 0);
  P.teleportar(autor, s * (MX - 3.6), 0, s > 0 ? 0 : Math.PI);
  m.posse = null; m.naMao = null; m.voo = null;
  m.bola.p.x = s * (MX - 3); m.bola.p.z = 0; m.bola.p.y = BOLA.raio; m.bola.v.x = s * 18; m.bola.v.y = 0; m.bola.v.z = 0; m.bola.rolando = true;
  m.ultimoToque = { id: autor.id, time: t, tick: m.tick };
  for (let i = 0; i < 40; i++) { const ev = passo(m); if (ev.some(e => e.tipo === 'gol')) return true; }
  return false;
}

/**
 * Partida com o mata-mata que termina 0×0 no 2º tempo: o mundo 30 passos ANTES do fim do tempo regulamentar do 2º tempo (os
 * eventos do apito ainda por vir), da 1ª semente em que o 0×0 chega ao apito (uma cópia confere; os tempos curtos quase sempre
 * dão).
 */
function partidaZeroAZero(opc = {}, sementes = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
  for (const s of sementes) {
    const m = P.criarPartida({ semente: s, minutosPorTempo: MIN, mataMata: true, ...opc });
    rodarAte(m, () => m.partida.estado === 'fim' || (m.partida.tempo === 2 && m.tick - m.partida.tick0Tempo >= m.partida.ticksPorTempo - 30), 40000);
    if (m.partida.tempo !== 2 || m.partida.estado === 'fim') continue;
    const q = structuredClone(m);
    rodarAte(q, () => q.partida.estado === 'fim' || q.partida.estado === 'intervalo', 20000);
    if ((q.placar[0] ?? 0) === 0 && (q.placar[1] ?? 0) === 0) return { m, semente: s };
  }
  return null;
}

// ------------------------------------------------------------------ P1 sem a opção
{
  const m = P.criarPartida({ semente: 1, minutosPorTempo: MIN });
  const semCampos = !('mataMata' in m.partida) && !('seguinte' in m.partida) && !('saidaProrrog' in m.partida);
  let fim = null;
  rodarAte(m, (mm, ev) => { const f = ev.find(e => e.tipo === 'fimDeJogo'); if (f) fim = { tempo: mm.partida.tempo, placar: f.placar }; return !!f || mm.partida.estado === 'fim'; });
  const m2 = P.criarPartida({ semente: 1, minutosPorTempo: MIN, humanos: [0, 1], mataMata: true });
  const inval = [0.5, 'x', { diferenca: 1.5 }, { diferenca: 99 }].map(v => P.criarPartida({ semente: 1, minutosPorTempo: MIN, mataMata: v }));
  // (com duas pessoas — o Online de salas do TM — o mata-mata vale: os pênaltis nos dois aparelhos, teste-penaltis-jogo Q9)
  const dois = !!m2.partida.mataMata, ign = inval.every(q => !q.partida.mataMata);
  reg('P1. Sem a opção nada muda: sem os campos, o jogo acaba no fim do 2º tempo; com duas pessoas vale; valores inválidos ignorados',
    `campos ${semCampos ? 'ausentes' : 'presentes'} · fim no tempo ${fim?.tempo} (${fim?.placar?.[0]}×${fim?.placar?.[1]}) · duas pessoas ${dois ? 'vale' : 'ignorado'} · inválidos ${ign ? 'ignorados' : 'aceitos'}`,
    'ausentes · fim no tempo 2 · vale · ignorados', semCampos && fim?.tempo === 2 && dois && ign);
}

// ------------------------------------------------------------------ P2 + P3: o empate vai à prorrogação; o relógio
let zz = null;
{
  zz = partidaZeroAZero();
  const base = zz && zz.m;
  if (!base || !P.ticksDaProrrogacao) {
    reg('P2. O empate do mata-mata vai à prorrogação', base ? `sem prorrogação (tempo ${base.partida.tempo}, ${base.partida.estado})` : 'sem partida 0×0', 'prorrogação', false);
    reg('P3. O relógio da prorrogação', 'sem prorrogação', '90–120', false);
  } else {
    const m = structuredClone(base);
    // do fim do 2º tempo até o fim da prorrogação, anotando cada passo
    const marcas = {};
    let minAnt = -1, voltou = 0, difMin = 0, nMin = 0, textoIni = null, textoAcr = null, textoInt = null, tempo3 = null, tempo4 = null;
    let ataca3 = null, ataca4 = null, saida3 = null, saida4 = null, acr3 = null, acr4 = null, anuncio3 = null, anuncio4 = null, minTM = [];
    const ev0 = [];
    let parado = 0, paradoN = 0, pos0 = null;
    rodarAte(m, (mm, ev) => {
      const p = mm.partida;
      for (const e of ev) {
        if (['prorrogacao', 'intervaloProrrogacao', 'penaltis', 'fimDeJogo', 'inicioDisputa'].includes(e.tipo)) { marcas[e.tipo] ??= mm.tick; ev0.push(e.tipo); }
        if (e.tipo === 'saida' && p.tempo === 3 && saida3 == null) { saida3 = e.time; tempo3 = mm.tick; ataca3 = { ...mm.ataca }; }
        if (e.tipo === 'saida' && p.tempo === 4 && saida4 == null) { saida4 = e.time; tempo4 = mm.tick; ataca4 = { ...mm.ataca }; }
        if (e.tipo === 'acrescimo' && e.tempo === 3) { acr3 = e.minutos; anuncio3 = mm.tick; }
        if (e.tipo === 'acrescimo' && e.tempo === 4) { acr4 = e.minutos; anuncio4 = mm.tick; }
      }
      // a pausa antes da prorrogação: o mundo parado (as posições do 1º passo da pausa)
      if (p.estado === 'intervalo' && p.seguinte === 'prorrogacao' && p.tempo === 2) {
        const q = mm.jogadores.map(j => [j.x, j.z]);
        if (!pos0) pos0 = q; else { paradoN++; if (q.every((v, i) => v[0] === pos0[i][0] && v[1] === pos0[i][1])) parado++; }
      }
      // o relógio (só na prorrogação e nas pausas dela)
      if (p.tempo >= 3 || p.seguinte) {
        const mi = P.minutoDeJogo(mm);
        if (mi < minAnt) voltou++;
        minAnt = mi;
        if (p.tempo >= 3 && (p.estado === 'jogo' || p.estado === 'parada' || p.estado === 'gol')) {
          const T0 = mm.tick - p.tick0Tempo;
          if (T0 < TP) { nMin++; if (Math.floor(RP.segundoDeJogo(mm) / 60) !== mi) difMin++; }
          minTM.push(SU.minutoTM(mm));
          const r = { segundo: RP.segundoDeJogo(mm), estado: p.estado, acrescimo: P.acrescimoDeJogo(mm) };
          if (p.tempo === 3 && T0 === 0) textoIni = RP.textoRelogio(r).texto;
          if (p.tempo === 4 && r.acrescimo && !textoAcr) { const t = RP.textoRelogio(r); textoAcr = `${t.texto} ${t.extra}`; }
        }
        if (p.estado === 'intervalo' && p.tempo === 3 && !textoInt) textoInt = RP.textoRelogio({ segundo: RP.segundoDeJogo(mm), estado: p.estado }).texto;
      }
      return !!marcas.penaltis || !!marcas.fimDeJogo;
    }, 30000);
    const pr = marcas.prorrogacao, iv = marcas.intervaloProrrogacao, pe = marcas.penaltis;
    const pausaAntes = tempo3 != null && pr != null ? tempo3 - pr : null, pausaMeio = tempo4 != null && iv != null ? tempo4 - iv : null;
    const reg3 = anuncio3 != null && tempo3 != null ? anuncio3 - tempo3 : null, reg4 = anuncio4 != null && tempo4 != null ? anuncio4 - tempo4 : null;
    const lados = ataca3 && ataca4 && ataca3[0] === -ataca4[0] && ataca3[1] === -ataca4[1];
    const ok2 = pr != null && iv != null && pe != null && !marcas.fimDeJogo
      && Math.abs(pausaAntes - seg(PARTIDA.prorrogacao.antes)) <= 1 && Math.abs(pausaMeio - seg(PARTIDA.prorrogacao.meio)) <= 1
      && Math.abs(reg3 - TP) <= 1 && Math.abs(reg4 - TP) <= 1 && acr3 >= 1 && acr3 <= PARTIDA.acrescimos.max[3] && acr4 >= 1 && acr4 <= PARTIDA.acrescimos.max[4]
      && saida3 != null && saida4 === 1 - saida3 && lados && parado === paradoN && paradoN > 0;
    reg('P2. O empate vai à prorrogação: a pausa parada, 2 tempos de 1/3 do normal (+ acréscimos no teto), lados trocados, a saída do outro, os pênaltis no fim',
      `semente ${zz.semente}: ${ev0.join(' → ')} · pausa ${fmt(pausaAntes * PASSO, 2)} s (parada ${parado}/${paradoN}) · tempo 3: ${reg3} ticks + ${acr3} min · intervalo ${fmt(pausaMeio * PASSO, 2)} s · tempo 4: ${reg4} ticks + ${acr4} min · saída ${saida3}/${saida4} · lados ${lados ? 'trocados' : 'iguais'}`,
      `prorrogacao → intervaloProrrogacao → penaltis · ${PARTIDA.prorrogacao.antes} s · ${TP} ticks (1/3 de ${T}) + 1–${PARTIDA.acrescimos.max[3]} · ${PARTIDA.prorrogacao.meio} s · ${TP} + 1–${PARTIDA.acrescimos.max[4]} · trocados`, ok2);
    const mtOk = minTM.length > 0 && minTM.every(v => v >= 91 && v <= 120);
    reg('P3. O relógio: 90–120 sem voltar; o segundo do placar dá o mesmo minuto; "90:00", "1xx:xx +N", "Intervalo"; minutoTM 91–120',
      `voltou ${voltou}× · minuto ≠ segundo/60 em ${difMin}/${nMin} · início "${textoIni}" · acréscimo "${textoAcr}" · pausa "${textoInt}" · minutoTM ${Math.min(...minTM)}–${Math.max(...minTM)}`,
      '0 · 0 · "90:00" · "1xx:xx +N" · "Intervalo" · 91–120',
      voltou === 0 && difMin === 0 && nMin > 0 && textoIni === '90:00' && /^1\d\d:\d\d \+\d$/.test(textoAcr ?? '') && textoInt === 'Intervalo' && mtOk);
  }
}

// ------------------------------------------------------------------ P4 o gol na prorrogação decide
if (zz && P.ticksDaProrrogacao) {
  const m = structuredClone(zz.m);
  const s = SU.criarSumula();
  // até o 1º tempo da prorrogação rolando
  rodarAte(m, mm => mm.partida.tempo === 3 && mm.partida.estado === 'jogo' && mm.tick - mm.partida.tick0Tempo > 60, 20000, (mm, ev) => SU.sumulaPasso(s, mm, ev));
  const t0 = m.tick;
  const entrou = golDe(m, 0);
  SU.sumulaPasso(s, m, m.eventos);
  let fim = null, pen = false;
  rodarAte(m, (mm, ev) => { SU.sumulaPasso(s, mm, ev); if (ev.some(e => e.tipo === 'penaltis' || e.tipo === 'inicioDisputa')) pen = true; const f = ev.find(e => e.tipo === 'fimDeJogo'); if (f) fim = { tempo: mm.partida.tempo, placar: f.placar }; return !!f; }, 20000);
  const r = SU.resultadoTM(s, m, {});
  const g = r.gols[0];
  reg('P4. O gol na prorrogação decide: fim no fim do 2º tempo dela, sem pênaltis; o resultado com prorrogacao e o gol entre 91\' e 105\'',
    `gol ${entrou ? 'entrou' : 'não entrou'} (tick ${t0}) · fim no tempo ${fim?.tempo} ${fim?.placar?.[0]}×${fim?.placar?.[1]} · pênaltis ${pen ? 'sim' : 'não'} · prorrogacao ${r.prorrogacao} · gol aos ${g?.minuto}' · penaltis ${r.penaltis ? 'sim' : 'não'}`,
    'entrou · tempo 4 1×0 · não · true · 91–105 · não',
    entrou && fim?.tempo === 4 && fim.placar[0] === 1 && fim.placar[1] === 0 && !pen && r.prorrogacao === true && g && g.minuto >= 91 && g.minuto <= 105 && !r.penaltis && r.homeGoals === 1);
} else reg('P4. O gol na prorrogação decide', 'sem prorrogação', 'fim no tempo 4', false);

// ------------------------------------------------------------------ P5 a diferença do confronto (o agregado)
{
  const d1 = partidaZeroAZero({ mataMata: { diferenca: 1 } });
  // 0×0 com diferença 1: o confronto já está decidido no agregado → fim no tempo 2
  const fim0 = d1 ? (rodarAte(d1.m, mm => mm.partida.estado === 'fim' || mm.partida.tempo >= 3 || !!mm.partida.seguinte, 20000), { tempo: d1.m.partida.tempo, est: d1.m.partida.estado, seg: d1.m.partida.seguinte ?? null }) : null;
  // 1×0 com diferença 1 → prorrogação (o gol forçado no 2º tempo)
  let pr1 = null;
  {
    const m = P.criarPartida({ semente: 2, minutosPorTempo: MIN, mataMata: { diferenca: 1 } });
    rodarAte(m, mm => mm.partida.tempo === 2 && mm.partida.estado === 'jogo' && mm.tick - mm.partida.tick0Tempo > 600, 20000);
    const alvo = 1 - (m.placar[0] - m.placar[1]);
    let ok = true;
    for (let k = 0; k < Math.abs(alvo); k++) ok = golDe(m, alvo > 0 ? 0 : 1) && ok;
    // e nada mais entra até o fim (a IA pode marcar: confere o placar no apito)
    rodarAte(m, mm => mm.partida.estado === 'fim' || !!mm.partida.seguinte, 20000);
    pr1 = { ok, placar: `${m.placar[0]}×${m.placar[1]}`, seg: m.partida.seguinte ?? null, est: m.partida.estado, dif: m.placar[0] - m.placar[1] };
  }
  const ok5 = fim0 && fim0.est === 'fim' && fim0.tempo === 2 && pr1 && ((pr1.dif === 1 && pr1.seg === 'prorrogacao') || (pr1.dif !== 1 && pr1.est === 'fim'));
  reg('P5. O empate que continua é o do confronto: 0×0 com diferença 1 acaba no 2º tempo; 1×0 com diferença 1 vai à prorrogação',
    `0×0 d=1: ${fim0?.est} no tempo ${fim0?.tempo} · ${pr1?.placar} d=1: ${pr1?.seg ?? pr1?.est}`, 'fim no tempo 2 · prorrogacao', !!ok5);
}

// ------------------------------------------------------------------ P5b o gol fora (a volta da carreira: um placar só continua)
{
  // o 0×0 com {fora: 0} continua (aos pênaltis: sem prorrogação, como a carreira); com {fora: 1}, o 0×0 acaba no fim do 2º tempo
  const z0 = partidaZeroAZero({ mataMata: { diferenca: 0, prorrogacao: false, fora: 0 } });
  const z1 = partidaZeroAZero({ mataMata: { diferenca: 0, prorrogacao: false, fora: 1 } });
  const ate = z => z ? (rodarAte(z.m, mm => mm.partida.estado === 'fim' || !!mm.disputa || !!mm.partida.seguinte, 20000),
    { est: z.m.partida.estado, seg: z.m.partida.seguinte ?? (z.m.disputa?.noJogo ? 'disputa' : null), fora: z.m.partida.mataMata?.fora }) : null;
  const r0 = ate(z0), r1 = ate(z1);
  // a conta (empateContinua) nos placares: com diferença 0 e fora 1, só o 1×1 continua
  const m = P.criarPartida({ semente: 3, minutosPorTempo: MIN, mataMata: { diferenca: 0, fora: 1 } });
  const conta = typeof P.empateContinua !== 'function' ? 'sem empateContinua'
    : [[0, 0], [1, 1], [2, 2], [2, 1]].map(([a, b]) => { m.placar[0] = a; m.placar[1] = b; return P.empateContinua(m) ? 1 : 0; }).join('');
  // valores inválidos do fora: sem mata-mata
  const inval = [-1, 1.5, 31, '1'].filter(f => P.criarPartida({ semente: 3, minutosPorTempo: MIN, mataMata: { diferenca: 0, fora: f } }).partida.mataMata == null).length;
  const ok = r0 && r1 && r0.fora === 0 && (r0.seg === 'penaltis' || r0.seg === 'disputa') && r1.est === 'fim' && conta === '0100' && inval === 4;
  reg('P5b. O gol fora (a volta da carreira): só o placar com os gols do visitante = fora continua; o resto acaba no apito; fora inválido = sem mata-mata',
    `0×0 fora 0: ${r0?.seg ?? r0?.est} · 0×0 fora 1: ${r1?.est} · 0×0/1×1/2×2/2×1 com fora 1: ${conta} · inválidos ignorados ${inval}/4`,
    'penaltis · fim · 0100 · 4/4', !!ok);
}

// ------------------------------------------------------------------ P6 sem prorrogação: direto aos pênaltis
{
  const z = partidaZeroAZero({ mataMata: { prorrogacao: false } });
  let evs = [];
  if (z) rodarAte(z.m, (mm, ev) => { for (const e of ev) if (['prorrogacao', 'penaltis', 'inicioDisputa', 'fimDeJogo'].includes(e.tipo)) evs.push(e.tipo); return evs.includes('inicioDisputa') || evs.includes('fimDeJogo'); }, 20000);
  const m = z?.m;
  reg('P6. O modo sem prorrogação: o 0×0 vai direto aos pênaltis no fim do 2º tempo (o tempo 3 não existe)',
    `${evs.join(' → ') || 'nada'} · tempo ${m?.partida.tempo} · disputa ${m?.disputa?.noJogo ? 'no jogo' : 'não'}`,
    'penaltis → inicioDisputa · tempo 2 · no jogo', evs.join(',') === 'penaltis,inicioDisputa' && m.partida.tempo === 2 && !!m.disputa?.noJogo);
}

// ------------------------------------------------------------------ P7 Regra 3: a 6ª substituição na prorrogação
if (zz && E.limitesSubs) {
  const m = structuredClone(zz.m);
  // 5 substituições feitas em 3 paradas (o estado do time; as trocas de verdade são do teste-editor)
  for (const t of [0, 1]) { m.times[t].subs.feitas = 5; m.times[t].subs.paradas = 3; }
  const ed = (t, n) => {
    const s = m.times[t], reservas = E.reservasDe(E.rascunhoDe(s, null, t)).slice(0, n);
    const campo = Object.entries(s.vagas).filter(([k, id]) => k !== 'GOL').slice(0, n);
    const vagas = { ...s.vagas }, subs = [];
    campo.forEach(([k, id], i) => { vagas[k] = reservas[i]; subs.push({ sai: id, entra: reservas[i] }); });
    return { tipo: 'editarTime', time: t, base: s.versao, formacao: s.formacao, vagas, tatica: { ...s.tatica }, substituicoes: subs };
  };
  const antes = E.validarEdicao(m.times[0], ed(0, 1));
  rodarAte(m, mm => mm.partida.seguinte === 'prorrogacao', 20000);
  const extra = m.times[0].subs.extra, L = E.limitesSubs(m.times[0].subs);
  const seis = E.validarEdicao(m.times[0], ed(0, 1)), sete = E.validarEdicao(m.times[0], ed(0, 2));
  // a troca na pausa antes da prorrogação não gasta parada
  const par0 = m.times[0].subs.paradas;
  P.passoPartida(m, P.entradaDemoPartida(m), [ed(0, 1)]);
  rodarAte(m, mm => mm.partida.tempo === 3, 20000);
  const feitas = m.times[0].subs.feitas, par1 = m.times[0].subs.paradas;
  reg('P7. Regra 3: com 5 feitas, a 6ª é recusada no tempo normal e aceita na prorrogação (a 7ª não); a da pausa não gasta parada',
    `antes: ${antes.ok ? 'aceita' : 'recusada'} · prorrogação: extra ${extra}, limite ${L.subs}/${L.paradas}, a 6ª ${seis.ok ? 'aceita' : 'recusada'}, a 7ª ${sete.ok ? 'aceita' : 'recusada'} · feitas ${feitas}, paradas ${par0} → ${par1}`,
    'recusada · extra 1, 6/4, aceita, recusada · 6, 3 → 3', !antes.ok && extra === 1 && L.subs === 6 && L.paradas === 4 && seis.ok && !sete.ok && feitas === 6 && par1 === par0);
} else reg('P7. Regra 3: a 6ª substituição na prorrogação', 'sem limitesSubs', '6 em 4', false);

// ------------------------------------------------------------------ P8 a duração trocada no meio da prorrogação
if (zz && P.ticksDaProrrogacao) {
  const m = structuredClone(zz.m);
  rodarAte(m, mm => mm.partida.tempo === 3 && mm.tick - mm.partida.tick0Tempo === Math.round(TP * 0.6), 20000);
  const a = { mi: P.minutoDeJogo(m), s: RP.segundoDeJogo(m) };
  const ok = P.mudarDuracao(m, 4);
  const b = { mi: P.minutoDeJogo(m), s: RP.segundoDeJogo(m) };
  // e o tempo acaba no fim dos 15 minutos da duração nova
  let fimTick = null;
  const t0 = m.partida.tick0Tempo;
  rodarAte(m, (mm, ev) => { if (ev.some(e => e.tipo === 'acrescimo' && e.tempo === 3)) fimTick = mm.tick; return fimTick != null; }, 20000);
  const TP4 = Math.round(P.ticksDoTempo(4) / 3);
  reg('P8. A duração trocada na prorrogação (mudarDuracao): o minuto e o segundo ficam; o tempo dela passa a 1/3 da nova',
    `${ok ? 'trocou' : 'recusou'} · ${a.mi}' ${a.s} s → ${b.mi}' ${b.s} s · o regulamentar acaba em ${fimTick != null ? fimTick - t0 : '—'} ticks`,
    `trocou · iguais · ${TP4}`, ok && a.mi === b.mi && a.s === b.s && fimTick - t0 === TP4);
} else reg('P8. A duração trocada na prorrogação', 'sem prorrogação', 'mantém o minuto', false);

// ------------------------------------------------------------------ P9 determinismo
if (zz && P.ticksDaProrrogacao) {
  const um = () => {
    const m = P.criarPartida({ semente: zz.semente, minutosPorTempo: MIN, mataMata: true });
    const hs = [];
    rodarAte(m, mm => { if (mm.tick % 200 === 0) hs.push(S.hashMundo(mm)); return mm.partida.seguinte === 'penaltis' || mm.partida.estado === 'fim'; }, 60000);
    return hs;
  };
  const a = um(), b = um();
  const iguais = a.length === b.length && a.every((h, i) => h === b[i]);
  reg('P9. Determinismo: a mesma semente dá os mesmos hashes do começo ao fim da prorrogação', `${a.length} hashes · ${iguais ? 'iguais' : 'diferentes'}`, 'iguais', iguais && a.length > 10);
} else reg('P9. Determinismo da prorrogação', 'sem prorrogação', 'iguais', false);

// ------------------------------------------------------------------ P10 o predicado do replay de parada na prorrogação
if (zz && P.ticksDaProrrogacao) {
  let n = 0, erros = 0, nFim = 0;
  // (tempos de 2 min: a prorrogação de 40 s reais por tempo tem bolas fora; perto do apito do 2º tempo a diferença do mata-mata
  // passa a ser a do placar — escrita só aqui, no teste: todo jogo vai à prorrogação)
  for (const s of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    const m = P.criarPartida({ semente: s, minutosPorTempo: 2, mataMata: true });
    rodarAte(m, mm => mm.partida.tempo === 2 && mm.tick - mm.partida.tick0Tempo >= mm.partida.ticksPorTempo - 1, 60000);
    m.partida.mataMata.diferenca = (m.placar[0] ?? 0) - (m.placar[1] ?? 0);
    rodarAte(m, mm => mm.partida.tempo >= 3, 20000);
    for (let k = 0; k < 20000 && m.partida.seguinte !== 'penaltis' && m.partida.estado !== 'fim' && !m.disputa; k++) {
      const pr = LA.montaNoProximoPasso(m), antes = m.parada ? { ini: m.parada.inicio } : null;
      const ev = passo(m);
      if (!pr) continue;
      n++;
      const fimT = ev.some(e => e.tipo === 'penaltis' || e.tipo === 'intervaloProrrogacao' || e.tipo === 'fimDeJogo');
      if (pr === 'fimDoTempo') nFim++;
      const montou = antes && m.parada && m.parada.inicio === antes.ini && m.parada.cobrador != null;
      if ((pr === 'fimDoTempo' && !fimT) || (pr === 'monta' && !montou)) erros++;
    }
  }
  reg('P10. O predicado do replay de parada (lances.js montaNoProximoPasso) bate com o passo na prorrogação', `${n - erros}/${n} (${nFim} no apito)`, 'todos (≥ 6)', n >= 6 && erros === 0);
} else reg('P10. O predicado do replay de parada na prorrogação', 'sem prorrogação', 'todos', false);

console.log(tabelaTexto(linhas));
console.log(falhas ? `\nteste-prorrogacao: ${falhas} REPROVADO(S)` : '\nteste-prorrogacao: PASSOU');
process.exit(falhas ? 1 : 0);
