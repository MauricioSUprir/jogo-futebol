// Cabelos 3D do corpo humano (Etapa 5; render/cabelos-dados.js, render/cabelos3d.js; assets/jogador/cabelos.*, gerados por
// tools/humano/cabelos.py; assets/rostos-reais/br-cabelo.json, de tools/humano/cabelos_fotos.py). Em Node, SÓ DESENHO:
//   A1 os assets: o índice e o .bin (sha256 e tamanho), os penteados na ordem de ESTILOS_CABELO, a malha de cada um com cards
//      ou casco nas LODs (o careca e o raspado sem malha: só o couro), o couro de cada um no atlas (o careca sem), os 2 atlas
//      WebP do tamanho do índice (Alta e metade), as UVs dentro do bloco do penteado;
//   A2 as LODs: os tetos (LOD1 ≤ 650, LOD2 ≤ 160, LOD3 ≤ 60 triângulos) e cada uma ≤ a de cima; na LOD3 só os volumosos;
//   A3 o cabelo FORA da pele: todo vértice de toda LOD a ≥ 2,9 mm da pele da cabeça (corpo.bin, a LOD0 da cabeça; a folga
//      é 3 mm) e a ≥ 10 mm do corpo no repouso; e SEM FLUTUAR: a borda do casco (a linha do cabelo) a ≤ 6 mm da pele em
//      ≥ 90% dos vértices dela, e a mediana dos curtos ≤ 12 mm;
//   A4 a escolha determinística: o mesmo jogador dá o mesmo penteado e a mesma cor (foto, look do TM, sorteio do id) em duas
//      chamadas; o `look.hair` do TM cobre os 7 valores; os fictícios cobrem ≥ 10 penteados em 2000 ids e a mistura pelo tom
//      de pele (o black power e os dreads só nos escuros); o 'nenhum' dos testes dá null;
//   A5 a cobertura: em CADA liga dos rostos reais (main.js LIGAS_ROSTOS; item 54: o br, a Premier League, a La Liga, a Serie A, a Bundesliga, a Liga Portugal, a Ligue 1, a Liga Argentina e a Eredivisie) TODA foto da liga
//      no TM (legacy-total-match/assets/jogadores/<liga>-*.jpg) tem penteado e cor no <liga>-cabelo.json (penteado da lista,
//      cor '#rrggbb', a origem; conferido nas folhas de contato), toda chave dos rostos reais (<liga>.json) também, e nenhuma
//      chave sobrando sem foto;
//   A6 nas poses do JOGO (partidas IA × IA com os cabeceios e os mergulhos do goleiro, a pose do anim.js, a pele do
//      esqueleto.js como no shader): o cabelo rígido no osso da cabeça (o vértice do cabelo a distância constante dos vértices
//      da cabeça presos no osso: |Δ| ≤ 0,5 mm) e sem atravessar o corpo: a pior penetração no tronco, no pescoço e nos ombros
//      (a distância com sinal à pele desenhada, a LOD2 do corpo) ≤ 15 mm, e em ≤ 0,5% das poses além de 5 mm. Desde a Etapa
//      5.3 (o rosto vivo) com a MOLA do cabelo: cada penteado que desce com o deslocamento da mola simulada quadro a quadro
//      na partida (render/rosto-vivo.js, a mesma conta do shader: molaCabelo) — a rigidez vale para a raiz (o peso 0);
//   A7 a mola do cabelo (Etapa 5.3): o peso de cada vértice (0–1; zero no alto da cabeça e na frente das orelhas nos que
//      descem; a ponta de baixo dos longos e dos dreads, atrás, ≥ 0,6 — o peso 1 fica na ponta mais baixa, que nos longos é a
//      do lado —; os curtos quase parados pelo teto deles) e, com a mola no máximo em 14 direções e o plano da pele de cada
//      vértice (aPele), todo vértice a ≥ 2 mm da pele da cabeça (a folga é 3 mm parada) e nada abaixo da base do pescoço que
//      já não estivesse lá.
// Na main reprova (A1: os assets não existem); na base do rosto vivo, o A7 (a mola não existe).
//   node tools/teste-cabelos.mjs [--sementes 4]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tabelaTexto } from './lib/medidas.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const N_SEM = args.includes('--sementes') ? Number(args[args.indexOf('--sementes') + 1]) : 4;
const linhas = [['teste', 'medido', 'meta', 'resultado']];
let falhas = 0;
const reg = (nome, medido, meta, ok) => { linhas.push([nome, medido, meta, ok ? 'PASSOU' : 'REPROVOU']); if (!ok) falhas++; };
const imp = f => import(pathToFileURL(path.join(RAIZ, 'js', f)).href);
const PJ = path.join(RAIZ, 'assets/jogador');
const arqJ = path.join(PJ, 'cabelos.json'), arqB = path.join(PJ, 'cabelos.bin');
let CD;
try { CD = await imp('render/cabelos-dados.js'); } catch (_) { CD = null; }
if (!CD || !fs.existsSync(arqJ) || !fs.existsSync(arqB)) {
  reg('A1 a biblioteca de cabelos (js/render/cabelos-dados.js, assets/jogador/cabelos.*)', 'não existe', 'existe', false);
  console.log(tabelaTexto(linhas)); process.exit(1);
}
const ind = JSON.parse(fs.readFileSync(arqJ, 'utf8'));
const buf = fs.readFileSync(arqB);
const bin = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
const dados = CD.lerCabelos(ind, bin);
const fmt = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d).replace('.', ',') : '-');

// ------------------------------------------------------------------------------------------------------------ A1
function webpTamanho(b) {
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
  const t = b.toString('ascii', 12, 16);
  if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (t === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  if (t === 'VP8X') return [1 + (b[24] | (b[25] << 8) | (b[26] << 16)), 1 + (b[27] | (b[28] << 8) | (b[29] << 16))];
  return null;
}
{
  const ruins = [];
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  if (sha !== ind.bin.sha256) ruins.push('sha256 do .bin');
  const ids = dados.estilos.map(e => e.id);
  if (ids.join() !== CD.ESTILOS_CABELO.join()) ruins.push(`ordem ${ids.join()}`);
  const SEM_MALHA = ['careca', 'raspado'];
  for (const e of dados.estilos) {
    const temMalha = !!e.lods[0];
    if (SEM_MALHA.includes(e.id) === temMalha) ruins.push(`${e.id}: malha ${temMalha}`);
    if ((e.id === 'careca') !== !e.couro) ruins.push(`${e.id}: couro ${!!e.couro}`);
    // a UV de cada vértice dentro do atlas
    for (const g of e.lods) if (g) for (let i = 0; i < g.uv.length; i++) if (!(g.uv[i] >= 0 && g.uv[i] <= 1)) { ruins.push(`${e.id}: uv fora`); break; }
  }
  for (const [q, div] of [['alta', 1], ['media', 2]]) {
    const a = path.join(PJ, ind.atlas[q]);
    const d = fs.existsSync(a) ? webpTamanho(fs.readFileSync(a)) : null;
    if (!d || d[0] !== ind.atlas.largura / div || d[1] !== ind.atlas.altura / div) ruins.push(`atlas ${q} ${d ? d.join('×') : 'falta'}`);
  }
  const kb = f => Math.round(fs.statSync(path.join(PJ, f)).size / 1024);
  reg('A1 os assets: sha256, a ordem dos penteados, malha e couro de cada um, os 2 atlas, as UVs',
    `${dados.estilos.length} penteados; ${ruins.length} problemas${ruins.length ? ' (' + ruins.slice(0, 3).join('; ') + ')' : ''}; .bin ${kb('cabelos.bin')} KB, atlas ${kb(ind.atlas.alta)} + ${kb(ind.atlas.media)} KB`,
    '0 problemas', ruins.length === 0);
}

// ------------------------------------------------------------------------------------------------------------ A2
{
  const TETO = [Infinity, 650, 160, 60], ruins = [];
  const VOLUMOSOS = ['curto_cacheado', 'cacheado', 'black_power', 'medio', 'longo', 'longo_preso', 'dreads'];
  for (const e of dados.estilos) {
    if (!e.lods[0]) continue;
    for (let l = 0; l < 4; l++) {
      const t = e.lods[l]?.ntri ?? 0;
      if (t > TETO[l]) ruins.push(`${e.id} LOD${l} ${t}`);
      if (l && t > (e.lods[l - 1]?.ntri ?? 0)) ruins.push(`${e.id} LOD${l} > LOD${l - 1}`);
    }
    if (!!e.lods[3] !== VOLUMOSOS.includes(e.id)) ruins.push(`${e.id} LOD3 ${!!e.lods[3]}`);
  }
  const maior = l => Math.max(...dados.estilos.map(e => e.lods[l]?.ntri ?? 0));
  reg('A2 as LODs: LOD1 ≤ 650, LOD2 ≤ 160, LOD3 ≤ 60 triângulos, cada uma ≤ a de cima, LOD3 só nos volumosos',
    `maiores por LOD ${[0, 1, 2, 3].map(maior).join(' / ')}; ${ruins.length} fora${ruins.length ? ' (' + ruins.slice(0, 3).join('; ') + ')' : ''}`, '0 fora', ruins.length === 0);
}

// ------------------------------------------------------------------------------------------------------------ A3
// distância de ponto a triângulo (Ericson, "Real-Time Collision Detection" §5.1.5), com o sinal pela normal do triângulo
function pontoTri(px, py, pz, P, a, b, c, out) {
  const ax = P[a], ay = P[a + 1], az = P[a + 2], bx = P[b], by = P[b + 1], bz = P[b + 2], cx = P[c], cy = P[c + 1], cz = P[c + 2];
  const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  let qx, qy, qz, f;   // f: a feição mais perto — 0/1/2 os vértices a/b/c, 3 a aresta ab, 4 ac, 5 bc, 6 a face
  if (d1 <= 0 && d2 <= 0) { qx = ax; qy = ay; qz = az; f = 0; } else {
    const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
    if (d3 >= 0 && d4 <= d3) { qx = bx; qy = by; qz = bz; f = 1; } else {
      const vc = d1 * d4 - d3 * d2;
      if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); qx = ax + v * abx; qy = ay + v * aby; qz = az + v * abz; f = 3; } else {
        const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
        if (d6 >= 0 && d5 <= d6) { qx = cx; qy = cy; qz = cz; f = 2; } else {
          const vb = d5 * d2 - d1 * d6;
          if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); qx = ax + w * acx; qy = ay + w * acy; qz = az + w * acz; f = 4; } else {
            const va = d3 * d6 - d5 * d4;
            if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); qx = bx + w * (cx - bx); qy = by + w * (cy - by); qz = bz + w * (cz - bz); f = 5; } else {
              const den = 1 / (va + vb + vc), v = vb * den, w = vc * den;
              qx = ax + abx * v + acx * w; qy = ay + aby * v + acy * w; qz = az + abz * v + acz * w; f = 6;
            }
          }
        }
      }
    }
  }
  const dx = px - qx, dy = py - qy, dz = pz - qz, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const nx = aby * acz - abz * acy, ny = abz * acx - abx * acz, nz = abx * acy - aby * acx;
  out[0] = d; out[1] = dx * nx + dy * ny + dz * nz >= 0 ? 1 : -1; out[2] = f; out[3] = dx; out[4] = dy; out[5] = dz;
  return d;
}
/** A menor distância (sem sinal) e a com sinal do ponto à malha P/idx (os triângulos da lista `tris`, ou todos). */
function distMalha(px, py, pz, P, idx, tris) {
  let best = Infinity, sinal = 1;
  const o = [0, 0, 0, 0, 0, 0];
  const n = tris ? tris.length : idx.length / 3;
  for (let k = 0; k < n; k++) {
    const t = (tris ? tris[k] : k) * 3;
    const d = pontoTri(px, py, pz, P, idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3, o);
    if (d < best) { best = d; sinal = o[1]; }
  }
  return [best, best * sinal];
}
const CDp = await imp('render/corpo-dados.js');
const corpoBuf = fs.readFileSync(path.join(PJ, 'corpo.bin'));
const corpo = CDp.lerCorpo(JSON.parse(fs.readFileSync(path.join(PJ, 'corpo.json'), 'utf8')), corpoBuf.buffer.slice(corpoBuf.byteOffset, corpoBuf.byteOffset + corpoBuf.byteLength));
const CAB = corpo.lods[0].partes.cabeca, CORPO0 = corpo.lods[0].partes.corpo;
const CURTOS = ['degrade', 'moicano', 'curto_liso', 'curto_espetado', 'topete'];
{
  const ruins = [], resumo = [];
  let piorPele = Infinity, piorCorpo = Infinity;
  for (const e of dados.estilos) {
    if (!e.lods[0]) continue;
    const ds = [];
    const vistos = new Set();
    for (const g of e.lods) {
      if (!g || vistos.has(g)) continue;
      vistos.add(g);
      for (let v = 0; v < g.nv; v++) {
        const x = g.pos[v * 3], y = g.pos[v * 3 + 1], z = g.pos[v * 3 + 2];
        const [dp] = distMalha(x, y, z, CAB.pos, CAB.idx);
        if (g === e.lods[0]) ds.push(dp);
        piorPele = Math.min(piorPele, dp);
        if (dp < 0.0029) { ruins.push(`${e.id} ${fmt(dp * 1000)} mm da pele`); }
        if (y < 1.6) {
          const [, sc] = distMalha(x, y, z, CORPO0.pos, CORPO0.idx);
          piorCorpo = Math.min(piorCorpo, sc);
          if (sc < 0.010) ruins.push(`${e.id} ${fmt(sc * 1000)} mm do corpo`);
        }
      }
    }
    // a BORDA do casco (a linha do cabelo, as arestas de um triângulo só) encosta na pele: a borda desce até a folga em 2
    // anéis — um casco solto teria a borda no ar
    const g0 = e.lods[0], nc = g0.ncasco, cont = new Map();
    for (let t = 0; t < g0.idx.length; t += 3) {
      const I = [g0.idx[t], g0.idx[t + 1], g0.idx[t + 2]];
      if (I.some(v => v >= nc)) continue;
      for (const [u, w] of [[I[0], I[1]], [I[0], I[2]], [I[1], I[2]]]) { const c = Math.min(u, w) * 65536 + Math.max(u, w); cont.set(c, (cont.get(c) ?? 0) + 1); }
    }
    const borda = new Set();
    for (const [c, n] of cont) if (n === 1) { borda.add(Math.floor(c / 65536)); borda.add(c % 65536); }
    let rente = 0;
    for (const v of borda) if (ds[v] <= 0.006) rente++;
    const fr = borda.size ? rente / borda.size : 1;
    if (borda.size && fr < 0.9) ruins.push(`${e.id}: só ${fmt(fr * 100, 0)}% da borda a ≤ 6 mm`);
    const ord = [...ds].sort((a, b) => a - b), med = ord[ord.length >> 1];
    if (CURTOS.includes(e.id) && med > 0.012) ruins.push(`${e.id}: mediana ${fmt(med * 1000)} mm`);
    resumo.push(`${e.id} ${borda.size ? fmt(fr * 100, 0) + '%' : 'sem casco'}/${fmt(med * 1000)}`);
  }
  reg('A3 fora da pele (≥ 2,9 mm de toda LOD) e do corpo (≥ 10 mm), sem flutuar (a borda do casco a ≤ 6 mm da pele em ≥ 90%; mediana dos curtos ≤ 12 mm)',
    `pior à pele ${fmt(piorPele * 1000)} mm, ao corpo ${fmt(piorCorpo * 1000)} mm; borda rente/mediana (mm): ${resumo.join(', ')}${ruins.length ? ' — ' + ruins.slice(0, 3).join('; ') : ''}`,
    '0 fora', ruins.length === 0);
}

// ------------------------------------------------------------------------------------------------------------ A4
{
  const ruins = [];
  const cores = ['#16100c', '#2a1e16', '#a07a48'];
  const casos = [];
  for (let id = 1; id <= 2000; id++) casos.push({ id, peleIdx: id % 8, corId: cores[id % 3] });
  casos.push({ id: 7, foto: { estilo: 'dreads', cor: '#101010' }, corId: '#000000' });
  for (const h of Object.keys(CD.LOOK_TM)) casos.push({ id: 1001, tmId: 'tm' + h, look: { hair: h, hairColor: '#4d321e' }, corId: '#000000' });
  for (const c of casos) {
    const a = CD.cabeloDoJogador(c), b = CD.cabeloDoJogador({ ...c });
    if (!a || a.estilo !== b.estilo || a.cor !== b.cor) ruins.push(`id ${c.id}`);
    if (!a || CD.IDX_ESTILO[a.estilo] == null || !/^#[0-9a-f]{6}$/i.test(a.cor)) ruins.push(`id ${c.id} inválido`);
  }
  const TM_HAIR = ['short', 'buzz', 'curly', 'afro', 'bald', 'bun', 'long'];
  const faltaLook = TM_HAIR.filter(h => !CD.LOOK_TM[h]);
  const fic = casos.slice(0, 2000).map(c => CD.cabeloDoJogador(c));
  const variedade = new Set(fic.map(c => c.estilo)).size;
  const claroVolumoso = casos.slice(0, 2000).filter((c, i) => c.peleIdx < 4 && ['black_power', 'dreads'].includes(fic[i].estilo)).length;
  const fotoOk = CD.cabeloDoJogador({ id: 7, foto: { estilo: 'dreads', cor: '#101010' } }).origem === 'foto';
  const lookOk = CD.cabeloDoJogador({ id: 1, tmId: 'x', look: { hair: 'afro', hairColor: '#15110e' } }).estilo === 'black_power';
  const nenhum = CD.cabeloDoJogador({ id: 1, foto: { estilo: 'nenhum' } }) === null;
  // a cor do cabelo da FOTO do TM (look.hairColor com hairFoto: tm3d.js aparencia, as cores de cores-jogadores.json) e a pele da
  // foto (peleDoLook: só com skinFoto — o look sem ele é o sorteio do TM)
  const corFoto = CD.cabeloDoJogador({ id: 1, tmId: 'y', look: { hair: 'short', hairColor: '#5a3c22', hairFoto: true } }).cor === '#5a3c22';
  const pl = typeof CD.peleDoLook === 'function'
    ? [CD.peleDoLook({ skin: '#8A5A3C', skinFoto: true }) === '#8a5a3c', CD.peleDoLook({ skin: '#8a5a3c' }) === null, CD.peleDoLook({ skin: 'x', skinFoto: true }) === null, CD.peleDoLook(null) === null].every(Boolean)
    : false;
  reg('A4 a escolha determinística (2 chamadas iguais), o look do TM nos 7 valores, os fictícios (≥ 10 penteados; black power e dreads só nos escuros), a foto antes do look, o "nenhum"; a cor e a pele da foto do TM (peleDoLook)',
    `${ruins.length} diferentes; look sem mapa: ${faltaLook.join(',') || 'nenhum'}; fictícios: ${variedade} penteados, ${claroVolumoso} claros volumosos; foto ${fotoOk}; look ${lookOk}; nenhum ${nenhum}; cor da foto ${corFoto}; peleDoLook ${pl}`,
    '0; nenhum; ≥ 10, 0; sim', ruins.length === 0 && !faltaLook.length && variedade >= 10 && claroVolumoso === 0 && fotoOk && lookOk && nenhum && corFoto && pl);
}

// ------------------------------------------------------------------------------------------------------------ A5
{
  const FOTOS = path.join(RAIZ, '../legacy-total-match/assets/jogadores');
  // as ligas dos rostos reais: a MESMA lista que o jogo carrega (main.js LIGAS_ROSTOS); o mínimo de fotos de cada uma no TM
  const ml = /const LIGAS_ROSTOS = \[([^\]]*)\]/.exec(fs.readFileSync(path.join(RAIZ, 'js/main.js'), 'utf8'));
  const LIGAS = ml ? [...ml[1].matchAll(/'([a-z0-9]+)'/g)].map(x => x[1]) : [];
  const MIN_FOTOS = { br: 273, en: 440, es: 250, it: 280, de: 270, pt: 100, fr: 240, ar: 115, nl: 183 };
  for (const lg of LIGAS) {
    const arqC = path.join(RAIZ, `assets/rostos-reais/${lg}-cabelo.json`), arqR = path.join(RAIZ, `assets/rostos-reais/${lg}.json`);
    const ok = fs.existsSync(arqC) && fs.existsSync(FOTOS);
    const C = ok ? JSON.parse(fs.readFileSync(arqC, 'utf8')).jogadores : {};
    const fotos = ok ? fs.readdirSync(FOTOS).filter(f => f.startsWith(lg + '-') && f.endsWith('.jpg')).map(f => f.slice(0, -4)) : [];
    const rostos = fs.existsSync(arqR) ? JSON.parse(fs.readFileSync(arqR, 'utf8')) : {};
    const faltam = fotos.filter(k => !C[k]), sobram = Object.keys(C).filter(k => !fotos.includes(k));
    const ruins = Object.entries(C).filter(([, v]) => CD.IDX_ESTILO[v.estilo] == null || !/^#[0-9a-f]{6}$/i.test(v.cor ?? '') || !v.origem);
    const semRosto = Object.keys(rostos).filter(k => !C[k]);
    const conta = {};
    for (const v of Object.values(C)) conta[v.estilo] = (conta[v.estilo] ?? 0) + 1;
    const min = MIN_FOTOS[lg] ?? 1;
    reg(`A5 a cobertura (${lg}): toda foto da liga no TM tem penteado e cor (${lg}-cabelo.json), os rostos reais também, nenhuma sobrando`,
      `${fotos.length} fotos, ${Object.keys(C).length} no arquivo; faltam ${faltam.length}${faltam.length ? ' (ex.: ' + faltam[0] + ')' : ''}, sobram ${sobram.length}, inválidos ${ruins.length}, rostos sem ${semRosto.length}; ${Object.entries(conta).sort((a, b) => b[1] - a[1]).map(([e, n]) => `${e} ${n}`).join(', ')}`,
      `≥ ${min} fotos; 0; 0; 0; 0`, ok && fotos.length >= min && !faltam.length && !sobram.length && !ruins.length && !semRosto.length);
  }
  if (!LIGAS.length) reg('A5 a cobertura: as ligas dos rostos reais (main.js LIGAS_ROSTOS)', 'a lista não foi achada', 'existe', false);
}

// ------------------------------------------------------------------------------------------------------------ A6
{
  const ES = await imp('render/esqueleto.js');
  const P = await imp('partida.js');
  const A = await imp('anim.js');
  let RV = null;
  try { RV = await imp('render/rosto-vivo.js'); } catch (_) { RV = null; }
  const E = ES.criarEsqueleto(corpo.repouso);
  const { NOSSOS } = ES;
  const S = new Float64Array(NOSSOS * 12);
  const po = new Float32Array(A.NJ * 3);
  // o corpo de perto (a LOD2: o pescoço, o tronco e os ombros — os vértices presos no lombar, no peito, no pescoço e nas
  // clavículas) e as cabeças presas no osso 4 (para conferir a rigidez)
  const C2 = corpo.lods[2].partes.corpo;
  // a metade de cima do corpo (no repouso acima de 1,15 m: o tronco, o pescoço, os ombros e os braços), soldada pela posição
  // (a malha tem vértices repetidos na costura da UV): a borda que sobra é a gola (onde entra a cabeça) e o corte de baixo
  const tris = [];
  for (let t = 0; t < C2.idx.length / 3; t++) if ([0, 1, 2].every(k => C2.pos[C2.idx[t * 3 + k] * 3 + 1] > 1.15)) tris.push(t);
  const BRACO = new Set([6, 7, 8, 10, 11, 12, 21, 22]);
  const ossoDom = new Uint8Array(C2.nv);
  for (let v = 0; v < C2.nv; v++) { let w = -1; for (let k = 0; k < 4; k++) if (C2.pesos[v * 4 + k] > w) { w = C2.pesos[v * 4 + k]; ossoDom[v] = C2.ossos[v * 4 + k]; } }
  const canon = new Int32Array(C2.nv), porPos = new Map();
  for (let v = 0; v < C2.nv; v++) {
    const k = [0, 1, 2].map(q => Math.round(C2.pos[v * 3 + q] * 1e4)).join();
    if (!porPos.has(k)) porPos.set(k, v);
    canon[v] = porPos.get(k);
  }
  const posCorpo = new Float32Array(C2.nv * 3);
  const usados = new Set(); for (const t of tris) for (let k = 0; k < 3; k++) usados.add(C2.idx[t * 3 + k]);
  const listaUs = [...usados];
  const OSS = [], PES = [];
  for (const v2 of listaUs) { OSS[v2] = [0, 1, 2, 3].map(k => C2.ossos[v2 * 4 + k]); PES[v2] = [0, 1, 2, 3].map(k => C2.pesos[v2 * 4 + k] / 255); }
  const ancora = []; // vértices da cabeça (LOD2) 100% no osso 4
  const H2 = corpo.lods[2].partes.cabeca;
  for (let v = 0; v < H2.nv; v++) if (H2.ossos[v * 4] === 4 && H2.pesos[v * 4] === 255) ancora.push(v);
  // os penteados que descem (na nuca e nos ombros); a LOD2 de cada (a do corpo de perto) e os vértices abaixo da orelha
  const longos = dados.estilos.filter(e => e.lods[2]).map(e => {
    const g = e.lods[2], baixos = [];
    for (let v = 0; v < g.nv; v++) if (g.pos[v * 3 + 1] < 1.64) baixos.push(v);
    // a mola do penteado (o rosto vivo): o peso de cada vértice e a âncora — a mesma conta do render/cabelos3d.js
    const classe = RV ? RV.classeCabelo(e.id) : null, pm = RV ? RV.pesosMolaCabelo(g, classe, dados.centro, CAB) : null;
    const a0 = RV && e.lods[0] ? RV.pesosMolaCabelo(e.lods[0], classe, dados.centro, CAB).ancora : null;
    return { id: e.id, idx: CD.IDX_ESTILO[e.id], g, baixos, w: pm?.w ?? null, pele: pm?.pele ?? null, classe, ancora: a0 };
  }).filter(x => x.baixos.length);
  const out = [0, 0, 0], aux = [0, 0, 0];
  // o sinal pela PSEUDO-NORMAL da feição mais perto (Bærentzen e Aanæs 2005: a do vértice pelos ângulos, a da aresta pelas
  // duas faces) — a normal da face engana quando o ponto mais perto é uma aresta ou um vértice (a ponta do ombro, a gola)
  const NT = tris.length, fn = new Float64Array(NT * 3), vn = new Float64Array(C2.nv * 3);
  const arestas = new Map();   // a aresta (u, v) → os triângulos da lista dela
  const chave = (u, v) => (u < v ? u * 65536 + v : v * 65536 + u);
  for (let k = 0; k < NT; k++) {
    const t = tris[k] * 3, I = [canon[C2.idx[t]], canon[C2.idx[t + 1]], canon[C2.idx[t + 2]]];
    for (const [u, v] of [[I[0], I[1]], [I[0], I[2]], [I[1], I[2]]]) {
      const c = chave(u, v); if (!arestas.has(c)) arestas.set(c, []); arestas.get(c).push(k);
    }
  }
  const naBorda = new Uint8Array(C2.nv);   // (os vértices soldados da borda)
  let nBorda = 0;
  for (const [c, ks] of arestas) if (ks.length === 1) { naBorda[Math.floor(c / 65536)] = 1; naBorda[c % 65536] = 1; nBorda++; }
  const normais = () => {
    vn.fill(0);
    for (let k = 0; k < NT; k++) {
      const t = tris[k] * 3, I = [C2.idx[t] * 3, C2.idx[t + 1] * 3, C2.idx[t + 2] * 3], P = posCorpo;
      const ux = P[I[1]] - P[I[0]], uy = P[I[1] + 1] - P[I[0] + 1], uz = P[I[1] + 2] - P[I[0] + 2];
      const wx = P[I[2]] - P[I[0]], wy = P[I[2] + 1] - P[I[0] + 1], wz = P[I[2] + 2] - P[I[0] + 2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      fn[k * 3] = nx; fn[k * 3 + 1] = ny; fn[k * 3 + 2] = nz;
      for (let q = 0; q < 3; q++) {   // o ângulo do triângulo em cada vértice
        const a = I[q], b = I[(q + 1) % 3], c = I[(q + 2) % 3];
        const e1x = P[b] - P[a], e1y = P[b + 1] - P[a + 1], e1z = P[b + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
        const cs = (e1x * e2x + e1y * e2y + e1z * e2z) / ((Math.hypot(e1x, e1y, e1z) * Math.hypot(e2x, e2y, e2z)) || 1);
        const ang = Math.acos(Math.max(-1, Math.min(1, cs))), cv = canon[a / 3] * 3;
        vn[cv] += ang * nx; vn[cv + 1] += ang * ny; vn[cv + 2] += ang * nz;
      }
    }
  };
  const o6 = [0, 0, 0, 0, 0, 0];
  let noBraco = false;   // (a última distSinal achou o braço mais perto)
  /** A distância com sinal do ponto à pele desenhada da metade de cima do corpo (negativa = dentro). */
  const distSinal = (px, py, pz) => {
    let best = Infinity, bk = -1, bf = 6, dx = 0, dy = 0, dz = 0;
    for (let k = 0; k < NT; k++) {
      const t = tris[k] * 3;
      const d = pontoTri(px, py, pz, posCorpo, C2.idx[t] * 3, C2.idx[t + 1] * 3, C2.idx[t + 2] * 3, o6);
      if (d < best) { best = d; bk = k; bf = o6[2]; dx = o6[3]; dy = o6[4]; dz = o6[5]; }
    }
    const t = tris[bk] * 3, v = [canon[C2.idx[t]], canon[C2.idx[t + 1]], canon[C2.idx[t + 2]]];
    noBraco = BRACO.has(ossoDom[C2.idx[t]]) && BRACO.has(ossoDom[C2.idx[t + 1]]) && BRACO.has(ossoDom[C2.idx[t + 2]]);
    let nx, ny, nz;
    if (bf < 3) {
      if (naBorda[v[bf]]) return best;   // o mais perto na borda (a gola, o corte): fora (dali para lá é a cabeça)
      const a = v[bf] * 3; nx = vn[a]; ny = vn[a + 1]; nz = vn[a + 2];
    } else if (bf < 6) {
      const [u, w] = bf === 3 ? [v[0], v[1]] : bf === 4 ? [v[0], v[2]] : [v[1], v[2]];
      const ks = arestas.get(chave(u, w));
      if (ks.length < 2) return best;
      nx = ny = nz = 0;
      for (const k of ks) { nx += fn[k * 3]; ny += fn[k * 3 + 1]; nz += fn[k * 3 + 2]; }
    } else { nx = fn[bk * 3]; ny = fn[bk * 3 + 1]; nz = fn[bk * 3 + 2]; }
    return dx * nx + dy * ny + dz * nz >= 0 ? best : -best;
  };
  // o braço que encosta na cabeça (o mergulho, a mão na cabeça): conta à parte, com o quanto ele entra na PELE da cabeça na
  // mesma pose (sem o cabelo) — o cabelo não tem como desviar dele, e a cabeça também não
  const st = { poses: 0, pen5: 0, pior: 0, piorEx: '', rig: 0, repouso: null, braco: 0, bracoEx: '', bracoCabeca: 0 };
  const pelePeso = [0, 0, 0, 0], peleOsso = [0, 0, 0, 0];
  const cabecaNoBraco = () => {
    let pior = 0;
    for (let v = 0; v < H2.nv; v++) {
      if (H2.pos[v * 3 + 1] < 1.62) continue;
      for (let k = 0; k < 4; k++) { peleOsso[k] = H2.ossos[v * 4 + k]; pelePeso[k] = H2.pesos[v * 4 + k] / 255; }
      ES.peleVertice(S, 0, peleOsso, pelePeso, H2.pos[v * 3], H2.pos[v * 3 + 1], H2.pos[v * 3 + 2], aux);
      const sd = distSinal(aux[0], aux[1], aux[2]);
      if (noBraco && -sd > pior) pior = -sd;
    }
    return pior;
  };
  // o deslocamento da mola de cada penteado para o jogador medido agora (repouso da cabeça; zeros sem o rosto vivo)
  const desloc = new Map();
  const qm = [0, 0, 0];
  const comMola = (L, v2) => {
    const x = L.g.pos[v2 * 3], y = L.g.pos[v2 * 3 + 1], z = L.g.pos[v2 * 3 + 2], d = desloc.get(L.id);
    if (!RV || !d || !L.w) { qm[0] = x; qm[1] = y; qm[2] = z; return qm; }
    const r = RV.molaCabelo([x, y, z], L.w[v2], d, dados.centro, RV.MOLA_LIMITES, RV.peleDe(L.pele, v2));
    qm[0] = r[0]; qm[1] = r[1]; qm[2] = r[2];
    return qm;
  };
  const medir = (pose, v, peso, rotulo, Spre = null) => {
    if (Spre) S.set(Spre); else E.pele(pose, S, 0, v, peso);
    for (const v2 of listaUs) {
      ES.peleVertice(S, 0, OSS[v2], PES[v2], C2.pos[v2 * 3], C2.pos[v2 * 3 + 1], C2.pos[v2 * 3 + 2], out);
      posCorpo[v2 * 3] = out[0]; posCorpo[v2 * 3 + 1] = out[1]; posCorpo[v2 * 3 + 2] = out[2];
    }
    normais();
    const o4 = 4 * 12;
    const rig = (x, y, z, o) => { o[0] = S[o4] * x + S[o4 + 1] * y + S[o4 + 2] * z + S[o4 + 3]; o[1] = S[o4 + 4] * x + S[o4 + 5] * y + S[o4 + 6] * z + S[o4 + 7]; o[2] = S[o4 + 8] * x + S[o4 + 9] * y + S[o4 + 10] * z + S[o4 + 11]; return o; };
    // rigidez: a distância de um vértice do cabelo a 3 âncoras da cabeça, no repouso e agora
    const g0 = longos[0].g;
    for (const a of [ancora[0], ancora[ancora.length >> 1], ancora[ancora.length - 1]]) {
      const hx = H2.pos[a * 3], hy = H2.pos[a * 3 + 1], hz = H2.pos[a * 3 + 2], cx = g0.pos[0], cy = g0.pos[1], cz = g0.pos[2];
      const d0 = Math.hypot(hx - cx, hy - cy, hz - cz);
      rig(hx, hy, hz, out); rig(cx, cy, cz, aux);
      st.rig = Math.max(st.rig, Math.abs(Math.hypot(out[0] - aux[0], out[1] - aux[1], out[2] - aux[2]) - d0));
    }
    st.poses++;
    let piorPose = Infinity, piorBraco = 0, exBraco = '';
    for (const L of longos) for (const v2 of L.baixos) {
      const pm = comMola(L, v2);
      rig(pm[0], pm[1], pm[2], out);
      const sd = distSinal(out[0], out[1], out[2]);
      if (noBraco) { if (-sd > piorBraco) { piorBraco = -sd; exBraco = `${rotulo} ${L.id}`; } continue; }
      if (sd < piorPose) piorPose = sd;
      if (-sd > st.pior) { st.pior = -sd; st.piorEx = `${rotulo} ${L.id}`; }
    }
    if (piorPose < -0.005) st.pen5++;
    if (piorBraco > st.braco) { st.braco = piorBraco; st.bracoEx = exBraco; st.bracoCabeca = cabecaNoBraco(); }
    return piorPose;
  };
  // (a conferência da medida: no repouso nada entra — a pose de pé do jogo, sem a postura)
  {
    const m0 = P.criarPartida({ semente: 200 });
    const j0 = m0.jogadores.find(j => j.posicao !== 'GOL');
    A.pose(j0, m0, po);
    st.repouso = medir(po, 0, 1, 'repouso');
    st.poses = 0; st.pen5 = 0; st.pior = 0; st.piorEx = ''; st.braco = 0;
  }
  const t0 = Date.now();
  let molaMax = 0;
  for (let sem = 1; sem <= N_SEM; sem++) {
    const m = P.criarPartida({ semente: 200 + sem, minutosPorTempo: 1 });
    const nj = m.jogadores.length, Sall = new Float32Array(nj * NOSSOS * 12);
    // a mola de cada penteado que desce, simulada quadro a quadro para todos (um gerente por penteado: todos com ele)
    const gerentes = RV ? longos.map(L => {
      const vv = RV.criarRostoVivo(null);
      vv.definirCabelos({ [L.idx]: { classe: L.classe, ancora: L.ancora } });
      return { L, vv, itens: m.jogadores.map(j => ({ chave: j.id, v: 0, grito: 0, estiloCabelo: L.idx })) };
    }) : [];
    const esc0 = new Uint8Array(nj), alt0 = new Float32Array(nj).fill(400);
    for (let i = 0; i < 3600; i++) {
      P.passoPartida(m, P.entradaDemoPartida(m), null);
      if (RV) {
        m.jogadores.forEach((j, p) => { A.pose(j, m, po); E.pele(po, Sall, p * NOSSOS * 12, Math.hypot(j.vx, j.vz), j.posicao === 'GOL' ? 0.4 : 1); });
        for (const G of gerentes) G.out = G.vv.quadro(1 / 60, nj, G.itens, Sall, esc0, alt0, null, false);
      }
      if (i % 12) continue;
      m.jogadores.forEach((j, p) => {
        // (todo cabeceio e todo mergulho entram; dos outros, 1 em 4)
        const especial = j.cab || j.mergulho;
        if (!especial && (j.id + i / 12) % 4) return;
        A.pose(j, m, po);
        for (const G of gerentes) {
          const d = [G.out[p * 16 + 12], G.out[p * 16 + 13], G.out[p * 16 + 14]];
          desloc.set(G.L.id, d); molaMax = Math.max(molaMax, Math.hypot(...d));
        }
        medir(po, Math.hypot(j.vx, j.vz), j.posicao === 'GOL' ? 0.4 : 1, `s${sem} t${i} j${j.id}${j.cab ? ' cabeceio' : j.mergulho ? ' mergulho' : ''}`,
          RV ? Sall.subarray(p * NOSSOS * 12, (p + 1) * NOSSOS * 12) : null);
      });
    }
  }
  reg(`A6 nas poses do jogo (${N_SEM} partidas IA × IA, cabeceios e mergulhos): fora do corpo parado, rígido no osso da cabeça (|Δ| ≤ 0,5 mm) e sem atravessar o tronco, o pescoço e os ombros (pior ≤ 15 mm, > 5 mm em ≤ 0,5% das poses)`,
    `${st.poses} poses em ${((Date.now() - t0) / 1000).toFixed(0)} s (${NT} triângulos, ${nBorda} arestas de borda; a mola ${RV ? `até ${fmt(molaMax * 1000)} mm` : 'ausente'}); parado ${fmt(st.repouso * 1000)} mm do corpo; rigidez ${fmt(st.rig * 1000, 2)} mm; pior penetração ${fmt(st.pior * 1000)} mm${st.piorEx ? ' (' + st.piorEx + ')' : ''}; > 5 mm em ${fmt(100 * st.pen5 / Math.max(1, st.poses), 2)}%; o braço (informativo): ${fmt(st.braco * 1000)} mm no cabelo, ${fmt(st.bracoCabeca * 1000)} mm na pele da cabeça na mesma pose${st.bracoEx ? ' (' + st.bracoEx + ')' : ''}`,
    '> 0; ≤ 0,5 mm; ≤ 15 mm; ≤ 0,5%', st.repouso > 0 && st.rig <= 0.0005 && st.pior <= 0.015 && st.pen5 <= 0.005 * st.poses);
}

// ------------------------------------------------------------------------------------------------------------ A7
{
  let RV = null;
  try { RV = await imp('render/rosto-vivo.js'); } catch (_) { RV = null; }
  if (!RV) reg('A7 a mola do cabelo (render/rosto-vivo.js)', 'não existe', 'existe', false);
  else {
    const ruins = [], resumo = [];
    const DIRS = [];
    for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) DIRS.push(d);
    for (const a of [1, -1]) for (const b of [1, -1]) for (const c of [1, -1]) DIRS.push([a / Math.sqrt(3), b / Math.sqrt(3), c / Math.sqrt(3)]);
    let piorPele = Infinity, piorEx = '';
    for (const e of dados.estilos) {
      if (!e.lods[0]) continue;
      const classe = RV.classeCabelo(e.id), cls = RV.VIVO.cabelo[classe];
      let pontaMin = 1, n = 0;
      const vistos = new Set();
      for (const g of e.lods) {
        if (!g || vistos.has(g)) continue;
        vistos.add(g);
        const { w, pele } = RV.pesosMolaCabelo(g, classe, dados.centro, CAB);
        let ymin = Infinity, yminAtras = Infinity;
        for (let v = 0; v < g.nv; v++) { ymin = Math.min(ymin, g.pos[v * 3 + 1]); if (g.pos[v * 3] < -0.02) yminAtras = Math.min(yminAtras, g.pos[v * 3 + 1]); }
        for (let v = 0; v < g.nv; v++) {
          const x = g.pos[v * 3], y = g.pos[v * 3 + 1], z = g.pos[v * 3 + 2];
          if (!(w[v] >= 0 && w[v] <= 1)) ruins.push(`${e.id}: peso ${w[v]}`);
          if (classe !== 'black' && (y >= 1.70 || x >= 0.075) && w[v] > 0) { ruins.push(`${e.id}: peso no alto ou na frente`); break; }
          if ((classe === 'longo' || classe === 'dreads') && x < -0.02 && y < yminAtras + 0.01) pontaMin = Math.min(pontaMin, w[v]);
          // a mola no máximo: a pele e a base do pescoço (só a LOD0 contra a pele: a mais detalhada; as outras pela base)
          if (w[v] <= 0) continue;
          for (const dd of DIRS) {
            const d = [dd[0] * cls.max, dd[1] * cls.max, dd[2] * cls.max];
            const q2 = RV.molaCabelo([x, y, z], w[v], d, dados.centro, RV.MOLA_LIMITES, RV.peleDe(pele, v));
            if (q2[1] < Math.min(y, RV.MOLA_LIMITES.baseY) - 1e-9) ruins.push(`${e.id}: abaixo da base`);
            if (g === e.lods[0] && n++ % 3 === 0) {
              const [dp] = distMalha(q2[0], q2[1], q2[2], CAB.pos, CAB.idx);
              if (dp < piorPele) { piorPele = dp; piorEx = `${e.id} (${fmt(dp * 1000, 2)} mm)`; }
            }
          }
        }
      }
      if ((classe === 'longo' || classe === 'dreads') && pontaMin < 0.6) ruins.push(`${e.id}: a ponta com peso ${fmt(pontaMin, 2)}`);
      resumo.push(`${e.id} ${classe} ${fmt(cls.max * 1000)} mm${classe === 'longo' || classe === 'dreads' ? ` (a ponta de trás ${fmt(pontaMin, 2)})` : ''}`);
    }
    if (piorPele < 0.002) ruins.push(`a pele a ${fmt(piorPele * 1000, 2)} mm (${piorEx})`);
    reg('A7 a mola do cabelo: os pesos (0–1; zero no alto e na frente das orelhas; a ponta de trás dos longos e dos dreads ≥ 0,6) e, com a mola no máximo em 14 direções e o plano da pele, ≥ 2 mm da pele da cabeça e nada abaixo da base do pescoço',
      `pior à pele ${fmt(piorPele * 1000, 2)} mm (${piorEx}); ${resumo.join(', ')}${ruins.length ? ' — ' + [...new Set(ruins)].slice(0, 4).join('; ') : ''}`, '0 fora', !ruins.length);
  }
}

console.log(tabelaTexto(linhas));
process.exit(falhas ? 1 : 0);
