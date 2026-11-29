// O ROSTO VIVO (Etapa 5.3; render/rosto-vivo.js — o tecido mole com mola, o piscar, o olhar, a boca e a mola do cabelo). Em
// Node, SÓ DESENHO (o módulo é puro: o mesmo do navegador):
//   V1 a anatomia e os pesos (LOD0–1): os 2 globos (raio 15–22 mm), a abertura das pálpebras (25–40°), a fenda da boca; o
//      tecido nas bochechas, papadas e queixo, os lábios, a mandíbula (os dentes de baixo 1, os de cima 0), as pálpebras e os
//      globos; ZERO no crânio-base da forma (assets/rostos-reais/forma-molde.json `cranio`: o contrato com o cabelo 3D) e nos
//      dentes (o tecido); os vértices soldados pela posição com o MESMO peso (sem fresta);
//   V2 a mola independente do quadro: o mesmo movimento da cabeça desenhado a 30, 60, 120 e 144 qps — o pico do tecido a ±10%
//      do de 240 qps; parado (a pose fixa, também inclinada) o deslocamento constante (sem tremor: Δ ≤ 1 µm) e, de pé, zero;
//   V3 o corte e o teletransporte: um salto de 5 m num quadro, um quadro de 0,5 s e o `corte` assentam sem explosão (≤ 0,3 mm
//      nos 30 quadros seguintes);
//   V4 nas poses do JOGO (partidas IA × IA): o tecido parado ≤ 0,5 mm (mediana), correndo 0,8–2,5 mm (mediana; p99 ≤ 6 mm), os
//      lábios ≤ 3 mm; o impulso (a aceleração desenhada filtrada × o ganho) correndo 0,3–1,2 g (mediana) e p90 ≤ 2,5 g (a cabeça
//      de verdade: 1–3 g no apoio); a frequência do tecido pela resposta ao impulso a ±5% de f·√(1 − ζ²); o cabelo: os curtos
//      p90 ≤ 1,5 mm, os longos e os dreads com balanço (mediana correndo ≥ 4 mm);
//   V5 o piscar (VanderWerf 2003, Kwon 2013, Ruhland 2015): a taxa 8–26 por minuto (mediana 12–22), a descida 70–110 ms, o
//      total 230–450 ms, a descida ≥ 1,8× mais rápida que a subida, 10–25% parciais; cada um no seu ritmo (o começo das
//      piscadas de dois jogadores a ≤ 100 ms ≤ 2× o acaso) e a fadiga sobe a taxa ≥ 15%;
//   V6 o olhar: com a cabeça parada e a bola cruzando a 10 m, o erro (dentro dos limites) mediano ≤ 3° e o p90 ≤ 12°; as
//      sacadas pela sequência principal (21 ms + 2,2 ms/°, ±10 ms) e o pico ≤ 800°/s; nunca fora dos limites do globo; o
//      reflexo vestíbulo-ocular (a cabeça girando 60°/s, a bola parada): o erro ≤ 3°;
//   V7 a boca: de pé e andando sem esforço, fechada (0); correndo forte 6 s, 3–8° (5–14 mm entre os incisivos); 12 s depois de
//      parar, ≤ 1,5°; a respiração 12–18 por minuto em repouso e 40–55 no esforço máximo; o grito 17–26° (25–40 mm);
//   V8 nada atravessa (a MESMA conta do shader: deformarRosto): no piscar total a pálpebra de cima encontra a de baixo (a fresta
//      no meio 0–1,5 mm, sem cruzar); nos extremos do olhar a borda do globo nunca entra na abertura; com as 127 formas, a
//      pálpebra gira em volta do centro do globo DELA (o raio ao globo não muda); no grito e nos extremos do tecido nenhum
//      triângulo do rosto vira e nenhuma pele entra no globo; os lábios no máximo ficam na frente dos dentes;
//   V9 o custo: ≤ 0,25 ms por quadro com 22 jogadores (mediana), e o mesmo resultado em duas rodadas (determinístico, sem
//      Math.random); o módulo puro (sem three.js nem DOM);
//   V10 o replay a 0,5× e a 0,35× (o dt × a velocidade, o quadro entre dois passos interpolado): a mesma curva do tecido no
//      tempo do lance (±12%) e sem tremer (a aspereza ≤ 1,3× a de 1×).
// Na base reprova (V1: o módulo não existe).
//   node tools/teste-rosto-vivo.mjs [--sementes 2]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tabelaTexto } from './lib/medidas.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const N_SEM = args.includes('--sementes') ? Number(args[args.indexOf('--sementes') + 1]) : 2;
const linhas = [['teste', 'medido', 'meta', 'resultado']];
let falhas = 0;
const reg = (nome, medido, meta, ok) => { linhas.push([nome, medido, meta, ok ? 'PASSOU' : 'REPROVOU']); if (!ok) falhas++; };
const imp = f => import(pathToFileURL(path.join(RAIZ, 'js', f)).href);
const fmt = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d).replace('.', ',') : '-');
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))] : NaN; };
const GRAU = 180 / Math.PI;

let V;
try { V = await imp('render/rosto-vivo.js'); } catch (_) { V = null; }
if (!V) {
  reg('V1 o rosto vivo (js/render/rosto-vivo.js)', 'não existe', 'existe', false);
  console.log(tabelaTexto(linhas)); process.exit(1);
}
const CD = await imp('render/corpo-dados.js');
const ES = await imp('render/esqueleto.js');
const PJ = path.join(RAIZ, 'assets/jogador');
const cb = fs.readFileSync(path.join(PJ, 'corpo.bin'));
const corpo = CD.lerCorpo(JSON.parse(fs.readFileSync(path.join(PJ, 'corpo.json'), 'utf8')), cb.buffer.slice(cb.byteOffset, cb.byteOffset + cb.byteLength));
const CAB0 = corpo.lods[0].partes.cabeca;
const an = V.anatomiaRosto(CAB0);
const NOS = ES.NOSSOS;

// ------------------------------------------------------------------------------------------------------------ V1
const pesos = [0, 1].map(l => (an ? V.pesosRostoVivo(corpo.lods[l].partes.cabeca, an) : null));
{
  const ruins = [];
  if (!an) ruins.push('a anatomia não achou os olhos ou a boca');
  else {
    for (const o of an.olhos) if (!(o.r > 0.015 && o.r < 0.022)) ruins.push(`globo de raio ${fmt(o.r * 1000)} mm`);
    if (!(an.fechar > 25 / GRAU && an.fechar < 40 / GRAU)) ruins.push(`abertura ${fmt(an.fechar * GRAU)}°`);
    if (an.boca.deBaixo.length < 4 || an.boca.deCima.length < 4) ruins.push('a fenda da boca');
  }
  const molde = JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/rostos-reais/forma-molde.json'), 'utf8'));
  const resumo = [];
  if (an) for (const l of [0, 1]) {
    const cab = corpo.lods[l].partes.cabeca, w = pesos[l];
    const conta = (a, k) => { let n = 0; for (let v = 0; v < cab.nv; v++) if (a[v * 4 + k] > 0) n++; return n; };
    const n = { tec: conta(w.vivo, 0), lab: conta(w.vivo, 1), mand: conta(w.vivo, 2), pc: conta(w.olho, 0), pb: conta(w.olho, 1), gl: conta(w.olho, 2) };
    resumo.push(`LOD${l}: tecido ${n.tec}, lábio ${n.lab}, mandíbula ${n.mand}, pálpebras ${n.pc}/${n.pb}, globos ${n.gl}`);
    const min = l === 0 ? { tec: 150, lab: 40, mand: 150, pc: 30, pb: 30, gl: 120 } : { tec: 60, lab: 15, mand: 60, pc: 10, pb: 5, gl: 60 };
    for (const [k, m] of Object.entries(min)) if (n[k] < m) ruins.push(`LOD${l} ${k} ${n[k]} < ${m}`);
    // o crânio-base (o contrato da forma com o cabelo): nada
    const ml = molde.lods.find(x => x.nivel === l);
    let noCranio = 0;
    for (const v of ml?.cranio ?? []) if (w.vivo[v * 4] || w.vivo[v * 4 + 1] || w.vivo[v * 4 + 2] || w.olho[v * 4] || w.olho[v * 4 + 1]) noCranio++;
    if (!ml?.cranio?.length || noCranio) ruins.push(`LOD${l}: ${noCranio} no crânio-base`);
    // os soldados pela posição: o mesmo peso
    const mapa = new Map();
    let difs = 0;
    for (let v = 0; v < cab.nv; v++) {
      const k = [0, 1, 2].map(i => Math.round(cab.pos[v * 3 + i] * 2e4)).join();
      const u = mapa.get(k);
      if (u == null) { mapa.set(k, v); continue; }
      for (let i = 0; i < 4; i++) if (w.vivo[u * 4 + i] !== w.vivo[v * 4 + i] || (i < 3 && w.olho[u * 4 + i] !== w.olho[v * 4 + i])) difs++;
    }
    if (difs) ruins.push(`LOD${l}: ${difs} soldados com pesos diferentes`);
    // os dentes: a normal média da componente para baixo (os de cima, mandíbula 0) e para cima (os de baixo, 1); tecido 0
    if (l === 0) {
      const C = an.comp, porComp = new Map();
      for (let v = 0; v < cab.nv; v++) if (C.rot[v] !== C.pele) { const c = porComp.get(C.rot[v]) ?? { ny: 0, n: 0, vs: [] }; c.ny += cab.nor[v * 3 + 1]; c.n++; c.vs.push(v); porComp.set(C.rot[v], c); }
      let cima = null, baixo = null;
      for (const c of porComp.values()) { const m = c.ny / c.n; if (m < -0.5) cima = c; if (m > 0.5) baixo = c; }
      if (!cima || !baixo) ruins.push('os dentes não achados');
      else {
        if (cima.vs.some(v => w.vivo[v * 4 + 2] > 0 || w.vivo[v * 4] > 0)) ruins.push('os dentes de cima com peso');
        if (baixo.vs.some(v => w.vivo[v * 4 + 2] < 255 || w.vivo[v * 4] > 0)) ruins.push('os dentes de baixo fora da mandíbula');
      }
    }
  }
  reg('V1 a anatomia e os pesos: 2 globos, a abertura, a fenda; tecido, lábios, mandíbula, pálpebras e globos nas LOD0–1; zero no crânio-base e nos dentes; soldados iguais',
    `${an ? `globos ${an.olhos.map(o => fmt(o.r * 1000)).join('/')} mm, abertura ${fmt(an.fechar * GRAU)}°, fenda ${an.boca.deBaixo.length}/${an.boca.deCima.length}; ` : ''}${resumo.join('; ')}${ruins.length ? ' — ' + ruins.slice(0, 4).join('; ') : ''}`,
    '0 problemas', !ruins.length);
}
if (!an) { console.log(tabelaTexto(linhas)); process.exit(1); }

// matrizes de pele sintéticas: só o osso da cabeça importa para o rosto vivo (a rotação R e a translação t)
function matCabeca(S, off, yaw, pitch, tx, ty, tz, J = [0.0354, 1.653, 0]) {
  // R = Ry(yaw) · Rz(pitch) (pitch > 0 olha para cima), aplicada em volta da junta da cabeça do repouso (ou do pivô J)
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const R = [cy * cp, -cy * sp, -sy, sp, cp, 0, sy * cp, -sy * sp, cy];
  const b = off + 48;
  for (let r = 0; r < 3; r++) {
    S[b + r * 4] = R[r * 3]; S[b + r * 4 + 1] = R[r * 3 + 1]; S[b + r * 4 + 2] = R[r * 3 + 2];
    S[b + r * 4 + 3] = [tx, ty, tz][r] + J[r] - (R[r * 3] * J[0] + R[r * 3 + 1] * J[1] + R[r * 3 + 2] * J[2]);
  }
}
const UM = [{ chave: 7, v: 0, grito: 0, estiloCabelo: -1 }];
const ALT = new Float32Array([500]), ESC = new Uint8Array([0]);

// ------------------------------------------------------------------------------------------------------------ V2
{
  // o mesmo movimento: a cabeça sobe e desce 4 cm a 3 Hz por 1,5 s (a passada, com começo e fim suaves) e fica parada 1 s
  const traj = t => (t < 1.5 ? 0.04 * Math.sin(2 * Math.PI * 3 * t) * Math.sin(Math.PI * t / 1.5) ** 2 : 0);
  const pico = {}, finais = {};
  for (const fps of [240, 30, 60, 120, 144]) {
    const vv = V.criarRostoVivo(an), S = new Float64Array(NOS * 12);
    let mx = 0;
    const dt = 1 / fps;
    for (let i = 0; i <= Math.round(2.5 * fps); i++) {
      matCabeca(S, 0, 0, 0, 0, traj(i * dt), 0);
      const o = vv.quadro(dt, 1, UM, S, ESC, ALT, null, false);
      mx = Math.max(mx, Math.hypot(o[0], o[1], o[2]));
      finais[fps] = Math.hypot(o[0], o[1], o[2]);
    }
    pico[fps] = mx;
  }
  const desv = Math.max(...[30, 60, 120, 144].map(f => Math.abs(pico[f] / pico[240] - 1)));
  // parado, de pé e inclinado (a cabeça 25° para baixo: a gravidade puxa o tecido para a frente) — sem tremor
  const parado = pitch => {
    const vv = V.criarRostoVivo(an), S = new Float64Array(NOS * 12);
    matCabeca(S, 0, 0, pitch, 0, 0, 0);
    const v = [];
    for (let i = 0; i < 600; i++) { const o = vv.quadro(1 / 60, 1, UM, S, ESC, ALT, null, false); if (i >= 300) v.push(Math.hypot(o[0], o[1], o[2])); }
    return { med: q(v, 0.5), var: Math.max(...v) - Math.min(...v) };
  };
  const pe = parado(0), inc = parado(-25 / GRAU);
  reg('V2 a mola independente do quadro (pico a 30/60/120/144 qps ±10% do de 240) e sem tremor parado (de pé zero; inclinado, constante: Δ ≤ 1 µm)',
    `pico ${[240, 30, 60, 120, 144].map(f => `${f}: ${fmt(pico[f] * 1000, 2)}`).join(', ')} mm (desvio ${fmt(desv * 100)}%); parado de pé ${fmt(pe.med * 1e6, 2)} µm (Δ ${fmt(pe.var * 1e6, 3)}), inclinado 25° ${fmt(inc.med * 1000, 2)} mm (Δ ${fmt(inc.var * 1e6, 3)} µm)`,
    '≤ 10%; 0; ≤ 1 µm', desv <= 0.1 && pe.med < 1e-6 && pe.var <= 1e-6 && inc.var <= 1e-6 && pico[240] > 0.0005);
}

// ------------------------------------------------------------------------------------------------------------ V3
{
  const casos = [];
  for (const caso of ['salto', 'dt', 'corte']) {
    const vv = V.criarRostoVivo(an), S = new Float64Array(NOS * 12);
    let x = 0, mx = 0;
    for (let i = 0; i < 240; i++) {
      x += 7 / 60;                    // correndo a 7 m/s
      let dt = 1 / 60, corte = false;
      if (i === 120) { if (caso === 'salto') x += 5; if (caso === 'dt') dt = 0.5; if (caso === 'corte') corte = true; }
      matCabeca(S, 0, 0, 0, x, 0, 0);
      const o = vv.quadro(dt, 1, UM, S, ESC, ALT, null, corte);
      if (i > 120 && i <= 150) mx = Math.max(mx, Math.hypot(o[0], o[1], o[2]), Math.hypot(o[4], o[5], o[6]));
    }
    casos.push([caso, mx]);
  }
  reg('V3 o corte e o teletransporte assentam (correndo a 7 m/s: um salto de 5 m, um quadro de 0,5 s, o corte): ≤ 0,3 mm nos 30 quadros seguintes',
    casos.map(([c, m]) => `${c} ${fmt(m * 1000, 3)} mm`).join(', '), '≤ 0,3 mm', casos.every(([, m]) => m <= 0.0003));
}

// ------------------------------------------------------------------------------------------------------------ V4 (as poses do jogo)
const P = await imp('partida.js');
const A = await imp('anim.js');
const E = ES.criarEsqueleto(corpo.repouso);
const CLASSES = { 4: 'curto', 10: 'medio', 11: 'longo', 13: 'dreads', 9: 'black' };
const EST = Object.keys(CLASSES).map(Number);
const jogo = { tec: {}, lab: {}, cab: {}, imp: [], err: [], foraLim: 0, n: 0, ms: [] };
{
  const add = (o, k, v) => { (o[k] ??= []).push(v); };
  for (let sem = 1; sem <= N_SEM; sem++) {
    const m = P.criarPartida({ semente: 410 + sem, minutosPorTempo: 1 });
    const n = m.jogadores.length, S = new Float32Array(n * NOS * 12), po = new Float32Array(A.NJ * 3);
    const vv = V.criarRostoVivo(an);
    vv.definirCabelos({ 4: { classe: 'curto', ancora: [-0.03, 1.66, 0] }, 10: { classe: 'medio', ancora: [-0.04, 1.62, 0] }, 11: { classe: 'longo', ancora: [-0.05, 1.58, 0] },
      13: { classe: 'dreads', ancora: [-0.06, 1.58, 0] }, 9: { classe: 'black', ancora: [0, 1.72, 0] } });
    const itens = m.jogadores.map((j, p) => ({ chave: j.id, v: 0, grito: 0, estiloCabelo: EST[p % EST.length] }));
    const esc = new Uint8Array(n), alt = new Float32Array(n).fill(400);
    for (let i = 0; i < 3600; i++) {
      P.passoPartida(m, P.entradaDemoPartida(m), null);
      m.jogadores.forEach((j, p) => { A.pose(j, m, po); const v = Math.hypot(j.vx, j.vz); E.pele(po, S, p * NOS * 12, v, j.posicao === 'GOL' ? 0.4 : 1); itens[p].v = v; });
      const b = m.bola.p, t0 = performance.now();
      const o = vv.quadro(1 / 60, n, itens, S, esc, alt, { x: b.x, y: b.y, z: b.z }, false);
      jogo.ms.push(performance.now() - t0);
      if (i < 120) continue;
      m.jogadores.forEach((j, p) => {
        const k = j.cab ? 'cab' : j.mergulho ? 'merg' : itens[p].v < 0.3 ? 'parado' : itens[p].v < 4 ? 'trote' : 'corre';
        const s = p * 16;
        add(jogo.tec, k, Math.hypot(o[s], o[s + 1], o[s + 2]));
        add(jogo.lab, k, Math.hypot(o[s + 4], o[s + 5], o[s + 6]));
        add(jogo.cab, CLASSES[EST[p % EST.length]] + (k === 'corre' ? '_corre' : ''), Math.hypot(o[s + 12], o[s + 13], o[s + 14]));
        // o olhar: o erro para a bola quando ela está dentro dos limites do olho na cabeça
        const est = vv.estadoDe(j.id), bb = p * NOS * 12 + 48;
        const ex = S[bb] * 0.097 + S[bb + 1] * 1.657 + S[bb + 3], ey = S[bb + 4] * 0.097 + S[bb + 5] * 1.657 + S[bb + 7], ez = S[bb + 8] * 0.097 + S[bb + 9] * 1.657 + S[bb + 11];
        let dx = b.x - ex, dy = b.y - ey, dz = b.z - ez; const dl = Math.hypot(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl;
        const lx = S[bb] * dx + S[bb + 4] * dy + S[bb + 8] * dz, ly = S[bb + 1] * dx + S[bb + 5] * dy + S[bb + 9] * dz, lz = S[bb + 2] * dx + S[bb + 6] * dy + S[bb + 10] * dz;
        const yaw = Math.atan2(lz, lx), pitch = Math.atan2(ly, Math.hypot(lx, lz));
        const O = V.VIVO.olhar;
        if (dl > 2 && Math.abs(yaw) < O.yaw && pitch < O.cima && pitch > -O.baixo) {
          const g = est.olhar;
          jogo.err.push(Math.acos(Math.max(-1, Math.min(1, g[0] * dx + g[1] * dy + g[2] * dz))) * GRAU);
        }
        if (Math.abs(o[s + 8]) > O.yaw + 1e-6 || Math.abs(o[s + 9]) > O.yaw + 1e-6 || o[s + 10] > O.cima + 1e-6 || o[s + 10] < -O.baixo - 1e-6) jogo.foraLim++;
        jogo.n++;
      });
    }
  }
  // o impulso (a aceleração filtrada × o ganho) correndo, pela mesma conta do módulo (o passa-baixa crítico de 6 Hz)
  {
    const m = P.criarPartida({ semente: 430, minutosPorTempo: 1 });
    const S = new Float64Array(NOS * 12), po = new Float32Array(A.NJ * 3), st = new Map();
    const wf = 2 * Math.PI * V.VIVO.impulso.fc, G0 = V.VIVO.impulso.ganho, pt = V.VIVO.impulso.ponto;
    for (let i = 0; i < 2400; i++) {
      P.passoPartida(m, P.entradaDemoPartida(m), null);
      for (const j of m.jogadores) {
        A.pose(j, m, po); const v = Math.hypot(j.vx, j.vz); E.pele(po, S, 0, v, j.posicao === 'GOL' ? 0.4 : 1);
        const w = [0, 1, 2].map(r => S[48 + r * 4] * pt[0] + S[48 + r * 4 + 1] * pt[1] + S[48 + r * 4 + 2] * pt[2] + S[48 + r * 4 + 3]);
        let s = st.get(j.id);
        if (!s || Math.hypot(w[0] - s.ant[0], w[1] - s.ant[1], w[2] - s.ant[2]) > 0.5) { s = { y: w.slice(), u: [0, 0, 0], ant: w.slice(), n: 0 }; st.set(j.id, s); continue; }
        const a = [0, 0, 0];
        for (let k = 1; k <= 4; k++) for (let c = 0; c < 3; c++) { const al = s.ant[c] + (w[c] - s.ant[c]) * k / 4, ac = wf * wf * (al - s.y[c]) - 2 * wf * s.u[c]; s.u[c] += ac / 240; s.y[c] += s.u[c] / 240; a[c] = ac; }
        s.ant = w; s.n++;
        if (s.n > 30 && v > 4) jogo.imp.push(Math.min(V.VIVO.impulso.aMax, Math.hypot(...a) * G0) / 9.81);
      }
    }
  }
  // a frequência do tecido: a cabeça gira 30° para baixo de uma vez em volta do ponto do rosto (a âncora não anda: só a
  // gravidade muda — o degrau entra direto na mola) e o tecido oscila em volta do equilíbrio novo; os cruzamentos dele
  const vv = V.criarRostoVivo(an), S = new Float64Array(NOS * 12), ys = [];
  for (let i = 0; i < 2400; i++) {
    matCabeca(S, 0, 0, i < 600 ? 0 : -0.52, 0, 0, 0, V.VIVO.impulso.ponto);
    const o = vv.quadro(1 / 1200, 1, UM, S, ESC, ALT, null, false);
    if (i >= 600) ys.push(o[0]);
  }
  const eq = ys[ys.length - 1], zeros = [];
  for (let i = 1; i < ys.length; i++) if ((ys[i - 1] > eq) !== (ys[i] > eq)) zeros.push(i / 1200);
  const fMed = zeros.length >= 3 ? 1 / (2 * (zeros[2] - zeros[1])) : NaN;
  const T = V.VIVO.tecido, fEsp = T.f * Math.sqrt(1 - T.zeta * T.zeta);
  const tc = jogo.tec, cb2 = jogo.cab;
  const ok = q(tc.parado, 0.5) <= 0.0005 && q(tc.corre, 0.5) >= 0.0008 && q(tc.corre, 0.5) <= 0.0025 && q(tc.corre, 0.99) <= 0.006
    && q(Object.values(jogo.lab).flat(), 0.99) <= 0.003 && q(jogo.imp, 0.5) >= 0.3 && q(jogo.imp, 0.5) <= 1.2 && q(jogo.imp, 0.9) <= 2.5
    && Math.abs(fMed / fEsp - 1) <= 0.05 && q(cb2.curto, 0.9) <= 0.0015 && q(cb2.longo_corre, 0.5) >= 0.004 && q(cb2.dreads_corre, 0.5) >= 0.004;
  reg(`V4 nas poses do jogo (${N_SEM} partidas IA × IA): o tecido parado ≤ 0,5 mm e correndo 0,8–2,5 mm (mediana; p99 ≤ 6), os lábios ≤ 3 mm, o impulso correndo 0,3–1,2 g (p90 ≤ 2,5 g), a frequência ±5%, o cabelo (curtos p90 ≤ 1,5 mm; longos e dreads ≥ 4 mm correndo)`,
    `tecido (mm, mediana/p90/p99): ${['parado', 'trote', 'corre', 'cab', 'merg'].filter(k => tc[k]).map(k => `${k} ${fmt(q(tc[k], 0.5) * 1000, 2)}/${fmt(q(tc[k], 0.9) * 1000, 2)}/${fmt(q(tc[k], 0.99) * 1000, 2)}`).join(', ')}; lábios p99 ${fmt(q(Object.values(jogo.lab).flat(), 0.99) * 1000, 2)} mm; impulso correndo ${fmt(q(jogo.imp, 0.5), 2)} g (p90 ${fmt(q(jogo.imp, 0.9), 2)}); f do tecido ${fmt(fMed, 2)} Hz (esperada ${fmt(fEsp, 2)}); cabelo (mm, mediana/p90): ${Object.keys(cb2).sort().map(k => `${k} ${fmt(q(cb2[k], 0.5) * 1000, 1)}/${fmt(q(cb2[k], 0.9) * 1000, 1)}`).join(', ')}`,
    'as faixas', ok);
}

// ------------------------------------------------------------------------------------------------------------ V5 (o piscar)
{
  const n = 22, S = new Float64Array(n * NOS * 12);
  for (let p = 0; p < n; p++) matCabeca(S, p * NOS * 12, 0, 0, p * 3, 0, 0);
  const rodar = (fadiga, seg) => {
    const vv = V.criarRostoVivo(an);
    const itens = Array.from({ length: n }, (_, p) => ({ chave: 100 + p, v: 0, grito: 0, estiloCabelo: -1 }));
    const esc = new Uint8Array(n), alt = new Float32Array(n).fill(400);
    // a fadiga: 60 s correndo antes (o esforço lento sobe) — sem as molas (de longe)
    // (a fadiga: 2 min correndo antes e correndo durante a medida — o esforço lento perto de 1)
    // (a cabeça anda: o esforço vem da velocidade da cabeça desenhada — o v do item só vale até ela + 1,5 m/s)
    let xa = 0;
    const anda = dt => { if (!fadiga) return; xa += 7 * dt; for (let p = 0; p < n; p++) matCabeca(S, p * NOS * 12, 0, 0, p * 3 + xa, 0, 0); };
    if (fadiga) { const a2 = new Float32Array(n).fill(0); for (const it of itens) it.v = 7; for (let i = 0; i < 60 * 60 * 2; i++) { anda(1 / 60); vv.quadro(1 / 60, n, itens, S, esc, a2, null, false); } }
    const ev = Array.from({ length: n }, () => ({ ini: [], desce: [], total: [], parcial: 0, ant: 0, t0: -1, tPico: -1, pico: 0 }));
    const dt = 1 / 240;
    for (let i = 0; i < seg / dt; i++) {
      anda(dt);
      const o = vv.quadro(dt, n, itens, S, esc, alt, null, false), t = i * dt;
      for (let p = 0; p < n; p++) {
        const b = o[p * 16 + 7], e = ev[p];
        if (b > 0 && e.ant === 0) { e.t0 = t; e.pico = 0; e.tPico = t; }
        if (b > e.pico) { e.pico = b; e.tPico = t; }
        if (b === 0 && e.ant > 0 && e.t0 >= 0) {
          e.ini.push(e.t0); e.total.push(t - e.t0); e.desce.push(e.tPico - e.t0); if (e.pico < 0.95) e.parcial++;
        }
        e.ant = b;
      }
    }
    return ev;
  };
  const SEG = 300;
  const ev = rodar(false, SEG), evF = rodar(true, SEG);
  const taxa = ev.map(e => e.ini.length / (SEG / 60)), taxaF = evF.map(e => e.ini.length / (SEG / 60));
  const desce = ev.flatMap(e => e.desce), total = ev.flatMap(e => e.total), nPisc = ev.reduce((a, e) => a + e.ini.length, 0);
  const parcial = ev.reduce((a, e) => a + e.parcial, 0) / Math.max(1, nPisc);
  // a subida/descida: a média da subida (total − descida − fechado) contra a da descida
  const sobe = total.map((t, i) => t - desce[i]);
  const razao = q(sobe, 0.5) / q(desce, 0.5);
  // nada sincronizado: os começos de dois jogadores a ≤ 100 ms, contra o acaso (2 × 0,1 s × as taxas)
  let juntos = 0, acaso = 0;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    for (const t of ev[a].ini) if (ev[b].ini.some(u => Math.abs(u - t) <= 0.1)) juntos++;
    acaso += ev[a].ini.length * ev[b].ini.length * 0.2 / SEG;
  }
  const sobeF = q(taxaF, 0.5) / q(taxa, 0.5) - 1;
  reg('V5 o piscar: a taxa 8–26/min (mediana 12–22), a descida 70–110 ms, o total 230–450 ms, a subida ≥ 1,8× a descida, 10–25% parciais, sem sincronia (≤ 2× o acaso) e a fadiga +≥ 15%',
    `${nPisc} piscadas; taxa ${fmt(q(taxa, 0))}–${fmt(q(taxa, 1))} (mediana ${fmt(q(taxa, 0.5))}); descida ${fmt(q(desce, 0.5) * 1000, 0)} ms (p5–p95 ${fmt(q(desce, 0.05) * 1000, 0)}–${fmt(q(desce, 0.95) * 1000, 0)}); total ${fmt(q(total, 0.5) * 1000, 0)} ms (${fmt(q(total, 0.05) * 1000, 0)}–${fmt(q(total, 0.95) * 1000, 0)}); subida/descida ${fmt(razao, 2)}; parciais ${fmt(parcial * 100)}%; juntos ${juntos} × acaso ${fmt(acaso)}; fadiga ${fmt(q(taxaF, 0.5))}/min (+${fmt(sobeF * 100)}%)`,
    'as faixas', q(taxa, 0) >= 8 && q(taxa, 1) <= 26 && q(taxa, 0.5) >= 12 && q(taxa, 0.5) <= 22 && q(desce, 0.05) >= 0.07 && q(desce, 0.95) <= 0.11
      && q(total, 0.05) >= 0.23 && q(total, 0.95) <= 0.45 && razao >= 1.8 && parcial >= 0.1 && parcial <= 0.25 && juntos <= 2 * acaso && sobeF >= 0.15);
}

// ------------------------------------------------------------------------------------------------------------ V6 (o olhar)
{
  const O = V.VIVO.olhar;
  // a cabeça parada na origem olhando +x; a bola cruzando de z = −8 a +8 a 10 m, a 2, 6 e 12 m/s
  const erros = [], sacadas = [];
  let foraLim = 0, pico = 0;
  for (const vb of [2, 6, 12]) {
    const vv = V.criarRostoVivo(an), S = new Float64Array(NOS * 12);
    matCabeca(S, 0, 0, 0, 0, 0, 0);
    const dt = 1 / 480;
    let ant = null, emSac = false, tSac = 0, aSac = 0, g0 = null;
    for (let i = 0; i < (16 / vb) / dt + 60; i++) {
      const bz = -8 + vb * i * dt, bola = { x: 10, y: 1.4, z: Math.min(8, bz) };
      const o = vv.quadro(dt, 1, UM, S, ESC, ALT, bola, false);
      const st = vv.estadoDe(7), g = st.olhar;
      if (Math.abs(o[8]) > O.yaw + 1e-6 || o[10] > O.cima + 1e-6 || o[10] < -O.baixo - 1e-6) foraLim++;
      const ex = 0.097, ey = 1.657;
      let dx = bola.x - ex, dy = bola.y - ey, dz = bola.z; const dl = Math.hypot(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl;
      if (Math.abs(Math.atan2(dz, dx)) < O.yaw && i > 120) erros.push(Math.acos(Math.max(-1, Math.min(1, g[0] * dx + g[1] * dy + g[2] * dz))) * GRAU);
      if (ant) pico = Math.max(pico, Math.acos(Math.max(-1, Math.min(1, ant[0] * g[0] + ant[1] * g[1] + ant[2] * g[2]))) * GRAU / dt);
      if (st.sacada && !emSac) { emSac = true; tSac = 0; g0 = ant ?? g; }
      if (emSac) tSac += dt;
      if (!st.sacada && emSac) { emSac = false; aSac = Math.acos(Math.max(-1, Math.min(1, g0[0] * g[0] + g0[1] * g[1] + g0[2] * g[2]))) * GRAU; if (aSac > 1) sacadas.push([aSac, tSac]); }
      ant = g.slice();
    }
  }
  const desvSeq = sacadas.map(([a, t]) => Math.abs(t - (0.021 + 0.0022 * a)));
  // o reflexo vestíbulo-ocular: a cabeça girando 60°/s (±25°), a bola parada à frente a 10 m
  const vv = V.criarRostoVivo(an), S = new Float64Array(NOS * 12), errVor = [];
  for (let i = 0; i < 480; i++) {
    const yaw = 0.42 * Math.sin(i / 120 * 2 * Math.PI * 0.4);
    matCabeca(S, 0, yaw, 0, 0, 0, 0);
    vv.quadro(1 / 120, 1, UM, S, ESC, ALT, { x: 10, y: 1.6, z: 0 }, false);
    const g = vv.estadoDe(7).olhar;
    let dx = 10 - 0.097, dy = 1.6 - 1.657; const dl = Math.hypot(dx, dy); dx /= dl; dy /= dl;
    if (i > 120) errVor.push(Math.acos(Math.max(-1, Math.min(1, g[0] * dx + g[1] * dy))) * GRAU);
  }
  reg('V6 o olhar: a bola cruzando a 10 m (2–12 m/s) com erro mediano ≤ 3° e p90 ≤ 12°; as sacadas na sequência principal (±10 ms) e o pico ≤ 800°/s; nunca fora dos limites; o reflexo vestíbulo-ocular ≤ 3°; no jogo, o erro mediano ≤ 6°',
    `erro ${fmt(q(erros, 0.5), 2)}° (p90 ${fmt(q(erros, 0.9), 1)}°); ${sacadas.length} sacadas, desvio da sequência principal mediano ${fmt(q(desvSeq, 0.5) * 1000, 1)} ms (máx ${fmt(q(desvSeq, 1) * 1000, 1)}); pico ${fmt(pico, 0)}°/s; fora dos limites ${foraLim}; vestíbulo-ocular ${fmt(q(errVor, 0.5), 2)}° (máx ${fmt(q(errVor, 1), 2)}°); no jogo ${fmt(q(jogo.err, 0.5), 1)}° (p90 ${fmt(q(jogo.err, 0.9), 1)}°), fora dos limites ${jogo.foraLim} de ${jogo.n}`,
    'as faixas', q(erros, 0.5) <= 3 && q(erros, 0.9) <= 12 && sacadas.length >= 3 && q(desvSeq, 1) <= 0.01 && pico <= 800 && !foraLim && q(errVor, 1) <= 3
      && q(jogo.err, 0.5) <= 6 && !jogo.foraLim);
}

// ------------------------------------------------------------------------------------------------------------ V7 (a boca)
{
  const S = new Float64Array(NOS * 12);
  const it = [{ chave: 9, v: 0, grito: 0, estiloCabelo: -1 }];
  const vv = V.criarRostoVivo(an);
  let x = 0;
  const passo = (v, grito = 0, seg = 1) => {
    const out = [];
    for (let i = 0; i < seg * 60; i++) { x += v / 60; matCabeca(S, 0, 0, 0, x, 0, 0); it[0].v = v; it[0].grito = grito; const o = vv.quadro(1 / 60, 1, it, S, ESC, ALT, null, false); out.push(o[3]); }
    return out;
  };
  const repouso = [...passo(0, 0, 20), ...passo(1.3, 0, 10)];
  const resp0 = vv.estadoDe(9);
  // a respiração em repouso: a frequência pela fase (rad/s)
  let f0 = 0; { const a = vv.estadoDe(9).resp; passo(0, 0, 1); let d = vv.estadoDe(9).resp - a; if (d < 0) d += 2 * Math.PI; f0 = d / (2 * Math.PI) * 60; }
  const corre = passo(7.5, 0, 6);
  let fMax = 0; { const a = vv.estadoDe(9).resp; passo(7.5, 0, 1); let d = vv.estadoDe(9).resp - a; if (d < 0) d += 2 * Math.PI; fMax = d / (2 * Math.PI) * 60; }
  const depois = passo(0, 0, 12);
  const grito = passo(0, 1, 4);
  const max = a => Math.max(...a);
  // a abertura entre os incisivos: a ponta (o x máximo) dos dentes de cima e a dos de baixo pela conta do shader — quanto a
  // distância entre elas cresce
  const w0 = pesos[0], C = an.comp, porC = new Map();
  for (let v = 0; v < CAB0.nv; v++) if (C.rot[v] !== C.pele) { const c = porC.get(C.rot[v]) ?? { ny: 0, n: 0, vs: [] }; c.ny += CAB0.nor[v * 3 + 1]; c.n++; c.vs.push(v); porC.set(C.rot[v], c); }
  let dc = null, db = null;
  for (const c of porC.values()) { if (c.ny / c.n < -0.5) dc = c; if (c.ny / c.n > 0.5) db = c; }
  const ponta = c => c.vs.reduce((b, v) => (CAB0.pos[v * 3] > CAB0.pos[b * 3] ? v : b), c.vs[0]);
  const pc = ponta(dc), pb = ponta(db);
  const onde = (v, th) => { const T = new Float32Array(16); T[15] = 1; T[3] = th; return V.deformarRosto([CAB0.pos[v * 3], CAB0.pos[v * 3 + 1], CAB0.pos[v * 3 + 2]], [0, 0, 1], [0, 1, 2, 3].map(k => w0.vivo[v * 4 + k] / 255), [0, 1, 2, 3].map(k => w0.olho[v * 4 + k] / 255), T, an).p; };
  const dist = th => { const a = onde(pc, th), b = onde(pb, th); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
  const mm = th => (dist(th) - dist(0)) * 1000;
  const resumo = `repouso e andando máx ${fmt(max(repouso) * GRAU, 2)}°; correndo forte ${fmt(q(corre.slice(240), 0.5) * GRAU)}° (máx ${fmt(max(corre) * GRAU)}°, ${fmt(mm(max(corre)), 0)} mm); 12 s depois ${fmt(depois[depois.length - 1] * GRAU, 2)}°; respiração ${fmt(f0, 0)} → ${fmt(fMax, 0)}/min; o grito ${fmt(max(grito) * GRAU)}° (${fmt(mm(max(grito)), 0)} mm)`;
  void resp0;
  reg('V7 a boca: fechada de pé e andando (0), correndo forte 3–8° (máx; 5–14 mm entre os incisivos), ≤ 1,5° 12 s depois de parar; a respiração 12–18 → 40–55 por minuto; o grito 17–26° (25–40 mm: ~50–75% da abertura máxima)', resumo, 'as faixas',
    max(repouso) === 0 && max(corre) >= 3 / GRAU && max(corre) <= 8 / GRAU && mm(max(corre)) >= 5 && mm(max(corre)) <= 14 && depois[depois.length - 1] <= 1.5 / GRAU && f0 >= 12 && f0 <= 18 && fMax >= 40 && fMax <= 55
      && max(grito) >= 17 / GRAU && max(grito) <= 26 / GRAU && mm(max(grito)) >= 25 && mm(max(grito)) <= 40);
}

// ------------------------------------------------------------------------------------------------------------ V8 (nada atravessa)
{
  const ruins = [], res = [];
  const T = (o = {}) => { const t = new Float32Array(16); t[15] = 1; t[3] = o.boca ?? 0; t[7] = o.piscar ?? 0; t[8] = t[9] = o.yaw ?? 0; t[10] = o.pitch ?? 0; if (o.tec) { t[0] = o.tec[0]; t[1] = o.tec[1]; t[2] = o.tec[2]; } if (o.lab) { t[4] = o.lab[0]; t[5] = o.lab[1]; t[6] = o.lab[2]; } return t; };
  const deformar = (cab, w, t, dp = null, dpc = null) => {
    const out = new Float64Array(cab.nv * 3);
    for (let v = 0; v < cab.nv; v++) {
      const p = [cab.pos[v * 3] + (dp ? dp[v * 3] : 0), cab.pos[v * 3 + 1] + (dp ? dp[v * 3 + 1] : 0), cab.pos[v * 3 + 2] + (dp ? dp[v * 3 + 2] : 0)];
      const r = V.deformarRosto(p, [cab.nor[v * 3], cab.nor[v * 3 + 1], cab.nor[v * 3 + 2]], [0, 1, 2, 3].map(k => w.vivo[v * 4 + k] / 255), [0, 1, 2, 3].map(k => w.olho[v * 4 + k] / 255), t, an, dpc);
      out[v * 3] = r.p[0]; out[v * 3 + 1] = r.p[1]; out[v * 3 + 2] = r.p[2];
    }
    return out;
  };
  const cab = CAB0, w = pesos[0], C = an.comp;
  // (a) o piscar total: a fresta entre as pálpebras no meio (pela margem deformada: o de cima mais baixo × o de baixo mais alto)
  {
    const D = deformar(cab, w, T({ piscar: 1 }));
    for (const o of an.olhos) {
      let cima = Infinity, baixo = -Infinity;
      for (let v = 0; v < cab.nv; v++) {
        if (C.rot[v] !== C.pele) continue;
        const r0 = Math.hypot(cab.pos[v * 3] - o.c[0], cab.pos[v * 3 + 1] - o.c[1], cab.pos[v * 3 + 2] - o.c[2]);
        if (Math.abs(r0 - o.r) > 0.0015 || cab.pos[v * 3] - o.c[0] < 0.6 * o.r) continue;
        const azi = Math.atan2((cab.pos[v * 3 + 2] - o.c[2]) * o.sinal, cab.pos[v * 3] - o.c[0]);
        if (Math.abs(azi - 0.1) > 0.12) continue;     // a coluna do meio da abertura
        const qy = D[v * 3 + 1] - o.c[1], qx = D[v * 3] - o.c[0], el = Math.atan2(qy, Math.hypot(qx, D[v * 3 + 2] - o.c[2]));
        if (w.olho[v * 4] > w.olho[v * 4 + 1]) cima = Math.min(cima, el); else if (w.olho[v * 4 + 1] > 0) baixo = Math.max(baixo, el);
      }
      const fresta = (cima - baixo) * o.r * 1000;
      res.push(`fresta ${fmt(fresta, 2)} mm`);
      if (!(fresta >= -0.5 && fresta <= 1.5)) ruins.push(`a fresta do piscar ${fmt(fresta, 2)} mm`);
    }
  }
  // (b) os extremos do olhar: a borda de trás do globo (a mais de 75° da frente) nunca entra na abertura
  {
    let entra = 0;
    const O = V.VIVO.olhar;
    for (const yaw of [-O.yaw, 0, O.yaw]) for (const pitch of [-O.baixo, 0, O.cima]) {
      const D = deformar(cab, w, T({ yaw, pitch }));
      for (const o of an.olhos) for (const v of o.vert) {
        const ang0 = Math.acos(Math.max(-1, Math.min(1, (cab.pos[v * 3] - o.c[0]) / o.r)));
        if (ang0 < 75 / GRAU) continue;
        const qx = D[v * 3] - o.c[0], qy = D[v * 3 + 1] - o.c[1], qz = (D[v * 3 + 2] - o.c[2]) * o.sinal;
        const azi = Math.atan2(qz, qx), el = Math.atan2(qy, Math.hypot(qx, qz));
        const x = (azi - o.az0) / o.daz;
        if (x <= 0 || x >= o.h.length - 1 || qx <= 0) continue;
        const b = Math.floor(x), f = x - b, cima = o.cima[b] * (1 - f) + o.cima[b + 1] * f, baixo = o.baixo[b] * (1 - f) + o.baixo[b + 1] * f;
        if (el < cima - 0.02 && el > baixo + 0.02) entra++;
      }
    }
    res.push(`a borda do globo na abertura ${entra}`);
    if (entra) ruins.push(`${entra} vértices da borda do globo na abertura`);
  }
  // (c) com as formas: a pálpebra gira em volta do centro do globo DELA — o raio ao globo deformado não muda no piscar
  {
    const molde = JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/rostos-reais/forma-molde.json'), 'utf8'));
    const l0 = molde.lods.find(l => l.nivel === 0), onde = new Map(l0.mexem.map((v, j) => [v, j]));
    const dir = path.join(RAIZ, 'assets/rostos-reais/br');
    const arqs = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.forma.bin')) : [];
    let piorEntra = 0, nForm = 0;
    for (const f of arqs) {
      const b = fs.readFileSync(path.join(dir, f));
      const dp = new Float64Array(cab.nv * 3);
      for (const [v, j] of onde) for (let k = 0; k < 3; k++) dp[v * 3 + k] = b.readInt8(8 + j * 6 + k) * 0.000125;
      const dpc = an.olhos.map(o => {
        const pts = []; for (const v of o.vert) pts.push(cab.pos[v * 3] + dp[v * 3], cab.pos[v * 3 + 1] + dp[v * 3 + 1], cab.pos[v * 3 + 2] + dp[v * 3 + 2]);
        const e = V.ajustarEsfera(pts); return [0, 1, 2].map(k => Math.round((e.c[k] - o.c[k]) / 0.000125) * 0.000125);
      });
      const Dp = deformar(cab, w, T({ piscar: 1, pitch: -0.3 }), dp, dpc);
      for (const [e, o] of an.olhos.entries()) {
        const c = [o.c[0] + dpc[e][0], o.c[1] + dpc[e][1], o.c[2] + dpc[e][2]];
        for (let v = 0; v < cab.nv; v++) {
          if (!(w.olho[v * 4] || w.olho[v * 4 + 1]) || (w.olho[v * 4 + 3] > 127) !== (o.lado === 1)) continue;
          const r0 = Math.hypot(cab.pos[v * 3] + dp[v * 3] - c[0], cab.pos[v * 3 + 1] + dp[v * 3 + 1] - c[1], cab.pos[v * 3 + 2] + dp[v * 3 + 2] - c[2]);
          const r1 = Math.hypot(Dp[v * 3] - c[0], Dp[v * 3 + 1] - c[1], Dp[v * 3 + 2] - c[2]);
          piorEntra = Math.max(piorEntra, r0 - r1);
        }
      }
      nForm++;
    }
    res.push(`${nForm} formas, o raio ao globo muda ${fmt(piorEntra * 1000, 4)} mm`);
    if (nForm < 100 || piorEntra > 1e-5) ruins.push(`as formas (${nForm}): ${fmt(piorEntra * 1000, 3)} mm`);
  }
  // (d) o grito e os extremos do tecido: nenhum triângulo do rosto vira e nenhuma pele entra no globo; os lábios na frente dos dentes
  {
    const casos = [{ boca: V.VIVO.boca.grito[1] }, { boca: V.VIVO.boca.grito[1], piscar: 1 }, { boca: V.VIVO.boca.abre[1] }];
    const m = V.VIVO.tecido.max, ml = V.VIVO.labio.max;
    // (o lábio para trás só até o recuo: ele encosta nos dentes — VIVO.labio.recuo, o que o módulo deixa sair)
    for (const d of [[m, 0, 0], [-m, 0, 0], [0, m, 0], [0, -m, 0], [0, 0, m], [0, 0, -m]]) casos.push({ tec: d, lab: d.map((x, i) => Math.max(x * ml / m, i ? -ml : -V.VIVO.labio.recuo)) });
    let viram = 0, noGlobo = 0, atrasDente = 0;
    const N0 = new Float64Array(cab.ntri * 3);
    const normal = (P, t, out, o) => {
      const a = cab.idx[t * 3] * 3, b = cab.idx[t * 3 + 1] * 3, c = cab.idx[t * 3 + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      out[o] = uy * vz - uz * vy; out[o + 1] = uz * vx - ux * vz; out[o + 2] = ux * vy - uy * vx;
    };
    for (let t = 0; t < cab.ntri; t++) normal(cab.pos, t, N0, t * 3);
    // a frente dos dentes de cima e de baixo (o x máximo de cada um)
    let xDente = -Infinity;
    for (let v = 0; v < cab.nv; v++) if (C.rot[v] !== C.pele && Math.abs(cab.nor[v * 3 + 1]) > 0 && Math.abs(cab.pos[v * 3 + 2]) < 0.01 && w.vivo[v * 4] === 0 && w.olho[v * 4 + 2] === 0 && cab.pos[v * 3 + 1] > 1.57 && cab.pos[v * 3 + 1] < 1.6) xDente = Math.max(xDente, cab.pos[v * 3]);
    for (const cs of casos) {
      const D = deformar(cab, w, T(cs)), N1 = [0, 0, 0];
      for (let t = 0; t < cab.ntri; t++) {
        const v0 = cab.idx[t * 3];
        if (C.rot[v0] !== C.pele) continue;
        if (![0, 1, 2].some(k => { const v = cab.idx[t * 3 + k]; return w.vivo[v * 4] || w.vivo[v * 4 + 1] || w.vivo[v * 4 + 2]; })) continue;
        normal(D, t, N1, 0);
        const l0 = Math.hypot(N0[t * 3], N0[t * 3 + 1], N0[t * 3 + 2]), l1 = Math.hypot(...N1);
        if (l0 > 1e-10 && (N0[t * 3] * N1[0] + N0[t * 3 + 1] * N1[1] + N0[t * 3 + 2] * N1[2]) / (l0 * l1) < 0) viram++;
      }
      for (let v = 0; v < cab.nv; v++) {
        if (C.rot[v] !== C.pele) continue;
        for (const o of an.olhos) {
          const r0 = Math.hypot(cab.pos[v * 3] - o.c[0], cab.pos[v * 3 + 1] - o.c[1], cab.pos[v * 3 + 2] - o.c[2]);
          const r1 = Math.hypot(D[v * 3] - o.c[0], D[v * 3 + 1] - o.c[1], D[v * 3 + 2] - o.c[2]);
          if (r0 >= o.r && r1 < o.r - 1e-5) noGlobo++;
        }
        if (w.vivo[v * 4 + 1] > 64 && Math.abs(cab.pos[v * 3 + 2]) < 0.012 && cab.pos[v * 3] > xDente && D[v * 3] < xDente && !cs.boca) atrasDente++;
      }
    }
    res.push(`triângulos virados ${viram}, pele no globo ${noGlobo}, lábios atrás dos dentes ${atrasDente}`);
    if (viram || noGlobo || atrasDente) ruins.push(`viram ${viram}, globo ${noGlobo}, dentes ${atrasDente}`);
  }
  reg('V8 nada atravessa (a conta do shader): o piscar total fecha (a fresta −0,5–1,5 mm), a borda do globo nunca entra na abertura, com as formas o raio ao globo não muda, no grito e nos extremos do tecido nenhum triângulo vira nem pele entra no globo, os lábios na frente dos dentes',
    res.join('; ') + (ruins.length ? ' — ' + ruins.join('; ') : ''), '0 problemas', !ruins.length);
}

// ------------------------------------------------------------------------------------------------------------ V9 (custo e pureza)
{
  const fonte = fs.readFileSync(path.join(RAIZ, 'js/render/rosto-vivo.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const puro = !/from\s+['"]three['"]/.test(fonte) && !/\bdocument\.|\bwindow\./.test(fonte) && !/Math\.random/.test(fonte) && !/^import /m.test(fonte);
  // o mesmo resultado em duas rodadas (a mesma sequência de poses)
  const rodada = () => {
    const m = P.criarPartida({ semente: 450, minutosPorTempo: 1 });
    const n = m.jogadores.length, S = new Float32Array(n * NOS * 12), po = new Float32Array(A.NJ * 3), vv = V.criarRostoVivo(an);
    const itens = m.jogadores.map(j => ({ chave: j.id, v: 0, grito: 0, estiloCabelo: -1 }));
    let h = 0;
    for (let i = 0; i < 600; i++) {
      P.passoPartida(m, P.entradaDemoPartida(m), null);
      m.jogadores.forEach((j, p) => { A.pose(j, m, po); itens[p].v = Math.hypot(j.vx, j.vz); E.pele(po, S, p * NOS * 12, itens[p].v, 1); });
      const o = vv.quadro(1 / 60, n, itens, S, new Uint8Array(n), new Float32Array(n).fill(400), { x: m.bola.p.x, y: m.bola.p.y, z: m.bola.p.z }, false);
      for (let k = 0; k < n * 16; k++) h = (Math.imul(h, 31) + Math.round(o[k] * 1e7)) | 0;
    }
    return h;
  };
  const h1 = rodada(), h2 = rodada();
  const ms = q(jogo.ms, 0.5), ms95 = q(jogo.ms, 0.95);
  reg('V9 o custo (≤ 0,25 ms por quadro com 22, mediana), determinístico (duas rodadas iguais) e puro (sem three.js, DOM, import nem Math.random)',
    `${fmt(ms, 3)} ms (p95 ${fmt(ms95, 3)}); rodadas ${h1 === h2 ? 'iguais' : 'DIFERENTES'}; puro ${puro}`, '≤ 0,25; iguais; sim', ms <= 0.25 && h1 === h2 && puro);
}

// ------------------------------------------------------------------------------------------------------------ V10 (o replay)
{
  // 3 s de um jogador correndo na partida (a matriz do osso da cabeça a cada passo) tocados como no jogo (1×: um passo por
  // quadro) e como no replay a 0,5× e a 0,35× (o quadro entre dois passos interpolado e o dt × a velocidade: o tempo do
  // replay). A mesma resposta em câmera lenta, sem tremer: a curva do tecido no tempo do lance a ±12% (RMS) da de 1× e a
  // aspereza (a 2ª diferença no tempo do lance) ≤ 1,3× a de 1×
  const m = P.criarPartida({ semente: 470, minutosPorTempo: 1 });
  const po = new Float32Array(A.NJ * 3), Sj = new Float64Array(NOS * 12), passos = [];
  let alvoId = null;
  for (let i = 0; i < 4000 && passos.length < 180; i++) {
    P.passoPartida(m, P.entradaDemoPartida(m), null);
    const j = alvoId == null ? m.jogadores.find(x => x.posicao !== 'GOL' && Math.hypot(x.vx, x.vz) > 5) : m.jogadores.find(x => x.id === alvoId);
    if (!j) continue;
    alvoId = j.id;
    A.pose(j, m, po); E.pele(po, Sj, 0, Math.hypot(j.vx, j.vz), 1);
    passos.push(Float64Array.from(Sj.subarray(48, 60)));
  }
  const tocar = vel => {
    const vv = V.criarRostoVivo(an), S = new Float64Array(NOS * 12), t = [], y = [];
    const qpp = Math.round(1 / vel * 100) / 100; // quadros por passo
    let tl = 0;
    for (let f = 0; tl < passos.length - 1.001; f++) {
      tl = f * vel;
      const k = Math.floor(tl), a = tl - k, A0 = passos[k], A1 = passos[Math.min(k + 1, passos.length - 1)];
      for (let i = 0; i < 12; i++) S[48 + i] = A0[i] + (A1[i] - A0[i]) * a;
      const o = vv.quadro(vel / 60, 1, UM, S, ESC, ALT, null, false);
      t.push(tl / 60); y.push(o[1]);
    }
    void qpp;
    return { t, y };
  };
  const um = tocar(1), meio = tocar(0.5), lento = tocar(0.35);
  const amostra = (r, tt) => { const i = Math.min(r.t.length - 2, Math.max(0, Math.floor(tt / (r.t[1] - r.t[0])))); const a = (tt - r.t[i]) / (r.t[i + 1] - r.t[i]); return r.y[i] + (r.y[i + 1] - r.y[i]) * a; };
  const comp = r => {
    let se = 0, sr = 0;
    for (let k = 30; k < um.t.length - 2; k++) { const d = amostra(r, um.t[k]) - um.y[k]; se += d * d; sr += um.y[k] * um.y[k]; }
    return Math.sqrt(se / Math.max(sr, 1e-12));
  };
  // a aspereza: a 2ª diferença na grade de 1/60 s do lance (a curva reamostrada)
  const asp = r => { let s2 = 0, n = 0; for (let k = 31; k < um.t.length - 3; k++) { const a = amostra(r, um.t[k - 1]), b = amostra(r, um.t[k]), c = amostra(r, um.t[k + 1]); s2 += (a - 2 * b + c) ** 2; n++; } return Math.sqrt(s2 / n); };
  const e5 = comp(meio), e35 = comp(lento), a1 = asp(um), a5 = asp(meio), a35 = asp(lento);
  reg('V10 o replay a 0,5× e a 0,35× (o tempo do replay): a curva do tecido no tempo do lance a ±12% da de 1× e a aspereza ≤ 1,3× (sem tremer)',
    `${passos.length} passos; diferença 0,5× ${fmt(e5 * 100)}%, 0,35× ${fmt(e35 * 100)}%; aspereza 1× ${fmt(a1 * 1e6, 2)} µm, 0,5× ${fmt(a5 * 1e6, 2)}, 0,35× ${fmt(a35 * 1e6, 2)}`,
    '≤ 12%; ≤ 1,3×', passos.length >= 150 && e5 <= 0.12 && e35 <= 0.12 && a5 <= 1.3 * a1 && a35 <= 1.3 * a1);
}

console.log(tabelaTexto(linhas));
process.exit(falhas ? 1 : 0);
