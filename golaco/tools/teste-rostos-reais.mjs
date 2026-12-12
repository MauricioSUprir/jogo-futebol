// Rostos REAIS (Etapa 5.2, a versão de teste da edição pro do Total Match): o que vai para o site em
// assets/rostos-reais/ (gerado por tools/rostos-reais/processar_liga.py a partir da foto livre mais recente e neutra de
// cada jogador — tools/rostos-reais/fotos_html.py).
//   R1 índice: cada chave "<liga>-<clube>__<jogador>" tem nome, pele '#rrggbb' e a foto (título, data, licença, página);
//   R2 cada chave tem a textura <liga>/<chave>.webp, WebP de 512 × 512, ≤ 64 KB; nenhuma textura sobrando sem chave;
//   R3 a licença de toda foto é LIVRE (CC0, CC BY, CC BY-SA, domínio público) e os créditos (CREDITOS-<liga>.md) citam
//      cada chave com o autor, a licença e a página (a textura é obra derivada da foto);
//   R4 a chave é a foto do jogador no TM (legacy-total-match/assets/jogadores/<chave>.jpg): é por ela que o jogo acha o
//      rosto (main.js ligarRostosReais);
//   R5 a pele de cada um é um tom de pele (L* 20–80, matiz 30–75°) — a foto escura, de flash ou de luz verde não passa;
//   R6 o tamanho da pasta da liga ≤ 8 MB (baixado só na edição pro, só os rostos de quem está em campo);
//   R7 a foto é de frente e neutra (|yaw| ≤ 22°, pitch −13…16°, sorriso ≤ 0,65, boca ≤ 0,15, bico ≤ 0,45, olhos abertos).
// A FORMA da cabeça (Etapa 5.2c, processo v3: tools/rostos-reais/molde.py + forma.py; humano3d.js "A forma"):
//   F1 o molde (assets/rostos-reais/forma-molde.json) bate com o corpo (assets/jogador: o nº de vértices da cabeça nas LOD0–1),
//      os índices são válidos, sem repetir, e o crânio-base não fica de fora: todo vértice da pele com y ≥ 1,72 m (acima da
//      linha do cabelo da cabeça base, 1,725–1,738 na testa), x < 0,035 m (da frente da orelha para trás: orelhas, nuca,
//      topo) ou a ≤ 1,2 cm da costura do pescoço está na lista `cranio` — a conta feita AQUI, pela malha;
//   F2 cada rosto tem a sua forma (<liga>/<chave>.forma.bin: 'FRM1', n0 e n1 do molde, 6 bytes por vértice) e nenhuma sobra;
//   F3 ZERO no crânio-base (o contrato com o cabelo 3D): em toda forma, o deslocamento de todo vértice do `cranio` que a
//      forma mexe é exatamente 0;
//   F4 os limites: o maior deslocamento de cada um entre 1 e 15,9 mm (a forma existe e não estoura o int8), a mediana entre
//      2 e 10 mm; a normal muda ≤ 0,6; nenhum triângulo da pele vira (normal com o sinal trocado) nem estica além de 2,5× ou
//      encolhe abaixo de 0,25× da área (LOD0 e LOD1; os de menos de 1 mm² — as lascas da fenda da boca, menores que a
//      quantização de 0,125 mm — só não podem virar);
//   F5 os olhos não rasgam: a pálpebra (a pele a ≤ 6 mm do globo) e o globo andam juntos — a translação e a escala do globo
//      (o centro e a distância média ao centro) levam a pálpebra ao lugar dela a ≤ 0,35 mm (a quantização é 0,125 mm por eixo);
//      a boca fica fechada: os vértices da pele a ≤ 1,5 mm um do outro no repouso, na boca (a fenda entre os lábios), se
//      afastam ≤ 0,5 mm;
//   F6 determinismo do caminho da GPU: o byte do arquivo levado à textura RGBA8 (+128) e lido como o shader lê
//      (floor(t·255 + 0,5) − 128) dá o MESMO int8 em todos os vértices de todas as formas; a mesma forma lida duas vezes,
//      os mesmos vértices;
//   F7 cobertura: ≥ 120 rostos (a v2 tinha 112) e pasta ≤ 8 MB com as formas e os rostos em resolução maior.
// O "COPIA E COLA" (v4, 29/11: o dono, "pega uma foto do jogador, tenta fazer um copia e cola"):
//   R8 cada chave tem o RETÂNGULO DO ROSTO em resolução maior (<liga>/<chave>.rosto.webp, WebP 512 × 512, ≤ 64 KB) e o molde
//      diz onde ele fica na UV (forma-molde.json rosto.ret: dentro de [0, 1], com as regiões de pele lisa do detector de
//      manchas — rosto.testa e rosto.macas — dentro dele); nenhum sobrando;
//   R9 o processo v4 no índice: a foto guarda a NITIDEZ e o tamanho do rosto que a escolheram (foto.qualidade) — informativo.
// (o detector de manchas escuras na testa e nas maçãs roda no navegador, que decodifica o WebP: teste-corpo-tela C20)
// Na versão sem os rostos reais reprova (R1: o índice não existe); sem a forma (a v2), reprova no F1.
// Item 54 (as outras ligas, uma por PR): cada liga de main.js LIGAS_ROSTOS (o br, a Premier League, a La Liga, a Serie A, a Bundesliga, a Liga Portugal, a Ligue 1, a Liga Argentina, a Eredivisie) passa por tudo acima, com a
// cobertura mínima dela no F7 (MIN_ROSTOS); na versão sem a liga, ela reprova no R1 (o índice dela não existe).
//   node tools/teste-rostos-reais.mjs [--liga br]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tabelaTexto } from './lib/medidas.mjs';
import { lerCorpo } from '../js/render/corpo-dados.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
// as ligas: a MESMA lista que o jogo carrega (main.js LIGAS_ROSTOS; item 54: uma liga por PR) — o teste cobra cada uma; --liga
// testa só uma. A cobertura mínima de cada liga (F7) é a do PR que a entregou
const ML = /const LIGAS_ROSTOS = \[([^\]]*)\]/.exec(fs.readFileSync(path.join(RAIZ, 'js/main.js'), 'utf8'));
const LIGAS_JOGO = ML ? [...ML[1].matchAll(/'([a-z0-9]+)'/g)].map(x => x[1]) : [];
const LIGAS = args.includes('--liga') ? [args[args.indexOf('--liga') + 1]] : LIGAS_JOGO;
const MIN_ROSTOS = { br: 120, en: 120, es: 70, it: 55, de: 45, pt: 10, fr: 22, ar: 15, nl: 13 };
const PASTA = path.join(RAIZ, 'assets/rostos-reais');
const FOTOS_TM = path.join(RAIZ, '../legacy-total-match/assets/jogadores');
const linhas = [['teste', 'medido', 'meta', 'resultado']];
let falhas = 0;
const regBase = (nome, medido, meta, ok) => { linhas.push([nome, medido, meta, ok ? 'PASSOU' : 'REPROVOU']); if (!ok) falhas++; };
if (!LIGAS.length) regBase('as ligas dos rostos reais (main.js LIGAS_ROSTOS)', 'a lista não foi achada', 'existe', false);
for (const [n, LIGA] of LIGAS.entries()) testarLiga(LIGA, n === 0);

function testarLiga(LIGA, primeira) {
// (com mais de uma liga, cada linha da tabela diz de qual é)
const reg = (nome, ...r) => regBase(LIGAS.length > 1 ? `[${LIGA}] ${nome}` : nome, ...r);
const arqIndice = path.join(PASTA, LIGA + '.json');
if (!fs.existsSync(arqIndice)) {
  reg(`R1 índice dos rostos reais (assets/rostos-reais/${LIGA}.json)`, 'não existe', 'existe', false);
  return;
}
const indice = JSON.parse(fs.readFileSync(arqIndice, 'utf8'));
const chaves = Object.keys(indice);

// R1
const ruinsR1 = chaves.filter(k => {
  const v = indice[k];
  return !new RegExp(`^${LIGA}-[a-z0-9-]+__[a-z0-9-]+$`).test(k) || !v.nome || !/^#[0-9a-f]{6}$/i.test(v.pele ?? '') ||
    !v.foto?.titulo || !Array.isArray(v.foto?.data) || !v.foto?.licenca || !/^https:\/\/commons\.wikimedia\.org\//.test(v.foto?.pagina ?? '');
});
reg('R1 índice: chave, nome, pele e a foto (título, data, licença, página) de cada um', `${chaves.length} rostos; ${ruinsR1.length} incompletos${ruinsR1.length ? ' (ex.: ' + ruinsR1[0] + ')' : ''}`,
  '≥ 1; 0 incompletos', chaves.length >= 1 && ruinsR1.length === 0);

// R2: dimensões do WebP pelo cabeçalho (VP8 / VP8L / VP8X)
function webpTamanho(b) {
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
  const t = b.toString('ascii', 12, 16);
  if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (t === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  if (t === 'VP8X') return [1 + (b[24] | (b[25] << 8) | (b[26] << 16)), 1 + (b[27] | (b[28] << 8) | (b[29] << 16))];
  return null;
}
const pastaLiga = path.join(PASTA, LIGA);
const arquivos = fs.existsSync(pastaLiga) ? fs.readdirSync(pastaLiga).filter(f => f.endsWith('.webp') && !f.endsWith('.rosto.webp')) : [];
let ruinsR2 = [], maior = 0, total = 0;
for (const k of chaves) {
  const f = path.join(pastaLiga, k + '.webp');
  if (!fs.existsSync(f)) { ruinsR2.push(k + ' (falta)'); continue; }
  const b = fs.readFileSync(f); total += b.length; maior = Math.max(maior, b.length);
  const d = webpTamanho(b);
  if (!d || d[0] !== 512 || d[1] !== 512 || b.length > 64 * 1024) ruinsR2.push(`${k} (${d ? d.join('×') : 'não é WebP'}, ${Math.round(b.length / 1024)} KB)`);
}
const sobrando = arquivos.filter(f => !indice[f.slice(0, -5)]);
reg('R2 textura de cada rosto: WebP 512 × 512, ≤ 64 KB; nenhuma sobrando', `${ruinsR2.length} ruins${ruinsR2.length ? ' (ex.: ' + ruinsR2[0] + ')' : ''}; maior ${Math.round(maior / 1024)} KB; ${sobrando.length} sobrando`,
  '0; 0', ruinsR2.length === 0 && sobrando.length === 0);

// R8: o retângulo do rosto (v4)
{
  const molde0 = fs.existsSync(path.join(PASTA, 'forma-molde.json')) ? JSON.parse(fs.readFileSync(path.join(PASTA, 'forma-molde.json'), 'utf8')) : null;
  const ret = molde0?.rosto?.ret, ro = molde0?.rosto;
  const dentroRet = ([u, v]) => ret && u > ret[0] && u < ret[0] + ret[2] && v > ret[1] && v < ret[1] + ret[3];
  const retOk = Array.isArray(ret) && ret.length === 4 && ret.every(x => x >= 0 && x <= 1) && ret[0] + ret[2] <= 1 && ret[1] + ret[3] <= 1 && ret[2] > 0.2 && ret[3] > 0.2
    && Array.isArray(ro.testa) && ro.testa.length >= 3 && ro.testa.every(dentroRet) && Array.isArray(ro.macas) && ro.macas.length === 2 && ro.macas.every(m => m.length >= 3 && m.every(dentroRet));
  const ruinsD = []; let totD = 0, maiorD = 0;
  for (const k of chaves) {
    const f = path.join(pastaLiga, k + '.rosto.webp');
    if (!fs.existsSync(f)) { ruinsD.push(k + ' (falta)'); continue; }
    const b = fs.readFileSync(f); totD += b.length; maiorD = Math.max(maiorD, b.length);
    const d = webpTamanho(b);
    if (!d || d[0] !== 512 || d[1] !== 512 || b.length > 64 * 1024) ruinsD.push(`${k} (${d ? d.join('×') : 'não é WebP'}, ${Math.round(b.length / 1024)} KB)`);
  }
  const sobraD = (fs.existsSync(pastaLiga) ? fs.readdirSync(pastaLiga) : []).filter(f => f.endsWith('.rosto.webp') && !indice[f.slice(0, -11)]);
  total += totD;
  reg('R8 o retângulo do rosto em resolução maior: <chave>.rosto.webp 512 × 512, ≤ 64 KB, de cada chave; rosto.ret no molde (com a testa e as maçãs dentro); nenhum sobrando',
    `${ruinsD.length} ruins${ruinsD.length ? ' (ex.: ' + ruinsD[0] + ')' : ''}; maior ${Math.round(maiorD / 1024)} KB; ret ${ret ? ret.join(', ') : 'não existe'} (${retOk ? 'certo' : 'ERRADO'}); ${sobraD.length} sobrando`,
    '0; certo; 0', ruinsD.length === 0 && retOk && sobraD.length === 0);
}

// R3
const LIVRE = /^(cc0|cc[ -]by(-sa)?( \d\.\d)?( [a-z]{2,3})?|public domain|pd.*|attribution.*|fal)$/i;
const naoLivres = chaves.filter(k => !LIVRE.test(String(indice[k].foto?.licenca ?? '').trim()));
const arqCred = path.join(PASTA, `CREDITOS-${LIGA}.md`);
const cred = fs.existsSync(arqCred) ? fs.readFileSync(arqCred, 'utf8') : '';
const semCredito = chaves.filter(k => { const l = cred.split('\n').find(x => x.includes('`' + k + '`')); return !l || !l.includes(indice[k].foto.licenca) || !l.includes(indice[k].foto.pagina); });
reg('R3 licença livre e créditos (autor, licença, página) de cada foto', `${naoLivres.length} não livres${naoLivres.length ? ' (ex.: ' + naoLivres[0] + ': ' + indice[naoLivres[0]].foto?.licenca + ')' : ''}; ${semCredito.length} sem crédito`,
  '0; 0', naoLivres.length === 0 && semCredito.length === 0 && cred.length > 0);

// R4
const semFotoTM = fs.existsSync(FOTOS_TM) ? chaves.filter(k => !fs.existsSync(path.join(FOTOS_TM, k + '.jpg'))) : null;
reg('R4 a chave é a foto do jogador no TM (é por ela que o jogo acha o rosto)', semFotoTM == null ? 'pasta do TM não encontrada' : `${semFotoTM.length} sem foto no TM${semFotoTM.length ? ' (ex.: ' + semFotoTM[0] + ')' : ''}`,
  '0', semFotoTM != null && semFotoTM.length === 0);

// R5: L* e matiz da pele (sRGB → Lab D65)
function lab(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(x => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  const X = (0.4124 * c[0] + 0.3576 * c[1] + 0.1805 * c[2]) / 0.95047, Y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], Z = (0.0193 * c[0] + 0.1192 * c[1] + 0.9505 * c[2]) / 1.08883;
  const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
const foraDaPele = chaves.filter(k => { const [L, a, b] = lab(indice[k].pele); const h = Math.atan2(b, a) * 180 / Math.PI; return L < 20 || L > 80 || h < 30 || h > 75; });
reg('R5 a pele de cada um é um tom de pele (L* 20–80, matiz 30–75°)', `${foraDaPele.length} fora${foraDaPele.length ? ' (ex.: ' + foraDaPele[0] + ' ' + indice[foraDaPele[0]].pele + ')' : ''}`, '0', foraDaPele.length === 0);

// R7: a foto é de frente e com o rosto neutro (o rosto vira a pele da cabeça: a expressão fica para sempre)
const naoNeutra = chaves.filter(k => {
  const a = indice[k].foto?.av;
  return !a || a.sorriso == null || Math.abs(a.yaw) > 22 || a.pitch < -13 || a.pitch > 16 || Math.abs(a.roll ?? 0) > 15 || a.sorriso > 0.65 || a.boca > 0.15 || a.bico > 0.45 || a.piscada >= 0.5;
});
reg('R7 foto de frente e com o rosto neutro (sem sorriso aberto, boca aberta, bico, olho fechado)', `${naoNeutra.length} fora${naoNeutra.length ? ' (ex.: ' + naoNeutra[0] + ')' : ''}`, '0', naoNeutra.length === 0);

// R6
reg('R6 tamanho da pasta da liga (a cabeça e o rosto)', `${(total / 1048576).toFixed(2).replace('.', ',')} MB em ${arquivos.length} cabeças + os rostos`, '≤ 8 MB', total <= 8 * 1048576);
// R9 (informativo): a nitidez e o tamanho do rosto na foto (v4)
{
  const q = chaves.map(k => indice[k].foto?.qualidade).filter(Boolean);
  const nit = q.map(x => x.nitidez).sort((a, b) => a - b);
  console.log(`R9 (informativo): ${q.length} fotos com a qualidade medida; nitidez p10 ${nit[Math.floor(0.1 * (nit.length - 1))] ?? '-'} mediana ${nit[nit.length >> 1] ?? '-'}`);
}

// ---------------------------------------------------------------------------------------------------- a FORMA (F1–F7)
const arqMolde = path.join(PASTA, 'forma-molde.json');
const corpoInd = JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/jogador/corpo.json'), 'utf8'));
const corpoBin = fs.readFileSync(path.join(RAIZ, 'assets/jogador/corpo.bin'));
const corpo = lerCorpo(corpoInd, corpoBin.buffer.slice(corpoBin.byteOffset, corpoBin.byteOffset + corpoBin.byteLength));
const molde = fs.existsSync(arqMolde) ? JSON.parse(fs.readFileSync(arqMolde, 'utf8')) : null;
/** A pele e os dois globos dos olhos de uma cabeça (componentes soldando pela posição). */
function partesCabeca(h) {
  const n = h.nv, pai = Int32Array.from({ length: n }, (_, i) => i);
  const raiz = i => { while (pai[i] !== i) { pai[i] = pai[pai[i]]; i = pai[i]; } return i; };
  const une = (a, b) => { a = raiz(a); b = raiz(b); if (a !== b) pai[a] = b; };
  for (let t = 0; t < h.idx.length; t += 3) { une(h.idx[t], h.idx[t + 1]); une(h.idx[t + 1], h.idx[t + 2]); }
  const visto = new Map();
  for (let i = 0; i < n; i++) {
    const k = [0, 1, 2].map(c => Math.round(h.pos[i * 3 + c] / 1e-5)).join(',');
    if (visto.has(k)) une(i, visto.get(k)); else visto.set(k, i);
  }
  const comp = Array.from({ length: n }, (_, i) => raiz(i)), cont = new Map();
  for (const c of comp) cont.set(c, (cont.get(c) ?? 0) + 1);
  const pele = [...cont].sort((a, b) => b[1] - a[1])[0][0];
  const globos = [...cont.keys()].filter(c => c !== pele).map(c => comp.flatMap((x, i) => (x === c ? [i] : [])));
  return { pele: comp.map(c => c === pele), globos };
}
const P = (h, i) => [h.pos[i * 3], h.pos[i * 3 + 1], h.pos[i * 3 + 2]];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
if (!molde) reg('F1 o molde da forma (assets/rostos-reais/forma-molde.json)', 'não existe', 'existe', false);
else {
  // F1 (o molde é um só para todas as ligas: conferido na 1ª)
  const cab = [0, 1].map(nv => corpo.lods[nv].partes.cabeca);
  const prob = [];
  const partes = cab.map(partesCabeca);
  [0, 1].forEach(nv => {
    const l = molde.lods?.find(x => x.nivel === nv), h = cab[nv];
    if (!l || l.nv !== h.nv) { prob.push(`LOD${nv}: nv ${l?.nv} × corpo ${h.nv}`); return; }
    for (const nome of ['mexem', 'cranio']) {
      const v = l[nome] ?? [];
      if (new Set(v).size !== v.length || v.some(i => !Number.isInteger(i) || i < 0 || i >= h.nv)) prob.push(`LOD${nv}: ${nome} com índice ruim`);
    }
    // a costura do pescoço: as arestas da pele (soldada) com um triângulo só, abaixo de 1,56 m
    const chave = i => [0, 1, 2].map(c => Math.round(h.pos[i * 3 + c] / 1e-5)).join(',');
    const ar = new Map();
    for (let t = 0; t < h.idx.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
      const i = h.idx[t + a], j = h.idx[t + b];
      if (!partes[nv].pele[i]) continue;
      const k = [chave(i), chave(j)].sort().join('|');
      ar.set(k, { n: (ar.get(k)?.n ?? 0) + 1, i, j });
    }
    const borda = [];
    for (const { n, i, j } of ar.values()) if (n === 1 && h.pos[i * 3 + 1] < 1.56) for (let s = 0; s <= 10; s++) { const a = P(h, i), b = P(h, j); borda.push(a.map((x, c) => x + (b[c] - x) * s / 10)); }
    const cranio = new Set(l.cranio ?? []);
    let fora = 0, ex = '';
    for (let i = 0; i < h.nv; i++) {
      if (!partes[nv].pele[i]) continue;
      const p = P(h, i);
      const deve = p[1] >= 1.72 || p[0] < 0.035 || borda.some(b => dist(b, p) <= 0.012);
      if (deve && !cranio.has(i)) { fora++; ex ||= `LOD${nv} v${i} (${p.map(x => x.toFixed(3)).join(', ')})`; }
    }
    if (fora) prob.push(`${fora} do crânio-base fora da lista (ex.: ${ex})`);
  });
  if (primeira) reg('F1 o molde bate com o corpo (LOD0–1) e o crânio-base (y ≥ 1,72 m, x < 0,035 m, a ≤ 1,2 cm da costura do pescoço) está todo na lista',
    prob.length ? prob.slice(0, 2).join('; ') : `mexem ${molde.lods.map(l => l.mexem.length).join(' + ')}; crânio ${molde.lods.map(l => l.cranio?.length).join(' + ')}`, 'sem problema', prob.length === 0);
  // F2–F6
  const n0 = molde.lods[0].mexem.length, n1 = molde.lods[1].mexem.length;
  const lerForma = k => {
    const f = path.join(pastaLiga, k + '.forma.bin');
    if (!fs.existsSync(f)) return null;
    const b = fs.readFileSync(f);
    if (b.toString('ascii', 0, 4) !== 'FRM1' || b.readUInt16LE(4) !== n0 || b.readUInt16LE(6) !== n1 || b.length !== 8 + 6 * (n0 + n1)) return 'ruim';
    return new Int8Array(b.buffer, b.byteOffset + 8, 6 * (n0 + n1));
  };
  const sobraF = fs.existsSync(pastaLiga) ? fs.readdirSync(pastaLiga).filter(f => f.endsWith('.forma.bin') && !indice[f.slice(0, -10)]) : [];
  const formas = Object.fromEntries(chaves.map(k => [k, lerForma(k)]));
  const semForma = chaves.filter(k => !(formas[k] instanceof Int8Array));
  reg('F2 cada rosto tem a sua forma (FRM1, n0/n1 do molde, 6 bytes por vértice); nenhuma sobrando',
    `${chaves.length - semForma.length}/${chaves.length}; ${semForma.length} sem ou ruins${semForma.length ? ' (ex.: ' + semForma[0] + ')' : ''}; ${sobraF.length} sobrando`, 'todos; 0', semForma.length === 0 && sobraF.length === 0);
  // os deslocamentos por LOD (vértice da cabeça → [dx, dy, dz] em m; normal → [nx, ny, nz])
  const PASSO = 0.000125;
  const desloc = q => [0, 1].map(nv => {
    const l = molde.lods[nv], base = nv ? n0 : 0, dp = new Float64Array(cab[nv].nv * 3), dn = new Float64Array(cab[nv].nv * 3);
    l.mexem.forEach((v, j) => { for (let c = 0; c < 3; c++) { dp[v * 3 + c] = q[(base + j) * 6 + c] * PASSO; dn[v * 3 + c] = q[(base + j) * 6 + 3 + c] / 127; } });
    return { dp, dn };
  });
  const cranioSet = [0, 1].map(nv => new Set(molde.lods[nv].cranio ?? []));
  let naoZero = 0, exZ = '', dmax = [], dnMax = 0, viram = 0, esticam = 0, exT = '', olhoMax = 0, exO = '', bocaMax = 0, exB = '', gpuDif = 0, duasVezes = 0;
  // os vizinhos dos globos (a pálpebra) e os pares da boca (a pele a ≤ 3 mm no repouso, na região da boca), por LOD
  const geo = [0, 1].map(nv => {
    const h = cab[nv], pt = partes[nv];
    const anel = pt.globos.map(g => { const s = []; for (let i = 0; i < h.nv; i++) if (pt.pele[i] && g.some(j => dist(P(h, i), P(h, j)) < 0.006)) s.push(i); return s; });
    const boca = [];
    for (let i = 0; i < h.nv; i++) {
      const p = P(h, i);
      if (!pt.pele[i] || p[0] < 0.1 || Math.abs(p[2]) > 0.03 || p[1] < 1.57 || p[1] > 1.6) continue;
      for (let j = i + 1; j < h.nv; j++) { const q = P(h, j); if (pt.pele[j] && q[0] > 0.1 && dist(p, q) > 1e-5 && dist(p, q) <= 0.0015) boca.push([i, j, dist(p, q)]); }
    }
    return { anel, boca };
  });
  for (const k of chaves) {
    const q = formas[k];
    if (!(q instanceof Int8Array)) continue;
    // F6: o caminho da GPU (o byte +128 na textura RGBA8, lido como o shader lê) dá o mesmo int8
    for (let i = 0; i < q.length; i++) { const u = ((q[i] & 255) + 128) & 255; const t = u / 255; if (Math.floor(t * 255 + 0.5) - 128 !== q[i]) gpuDif++; }
    const D = desloc(q), D2 = desloc(lerForma(k));
    for (let nv = 0; nv < 2; nv++) for (let i = 0; i < D[nv].dp.length; i++) if (D[nv].dp[i] !== D2[nv].dp[i] || D[nv].dn[i] !== D2[nv].dn[i]) duasVezes++;
    let m = 0;
    for (let nv = 0; nv < 2; nv++) {
      const h = cab[nv], { dp, dn } = D[nv];
      for (const v of molde.lods[nv].mexem) {
        const d = Math.hypot(dp[v * 3], dp[v * 3 + 1], dp[v * 3 + 2]);
        if (cranioSet[nv].has(v) && d !== 0) { naoZero++; exZ ||= `${k} LOD${nv} v${v} ${(d * 1000).toFixed(2)} mm`; }
        if (nv === 0) m = Math.max(m, d);
        dnMax = Math.max(dnMax, Math.hypot(dn[v * 3], dn[v * 3 + 1], dn[v * 3 + 2]));
      }
      // os triângulos da pele: a normal não troca de sinal e a área fica em [0,45; 2,2]×
      const Q = i => [h.pos[i * 3] + dp[i * 3], h.pos[i * 3 + 1] + dp[i * 3 + 1], h.pos[i * 3 + 2] + dp[i * 3 + 2]];
      const nor = (A, B, C) => { const u = B.map((x, c) => x - A[c]), w = C.map((x, c) => x - A[c]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
      for (let t = 0; t < h.idx.length; t += 3) {
        const [a, b, c] = [h.idx[t], h.idx[t + 1], h.idx[t + 2]];
        if (!partes[nv].pele[a]) continue;
        const n0_ = nor(P(h, a), P(h, b), P(h, c)), n1_ = nor(Q(a), Q(b), Q(c));
        const a0 = Math.hypot(...n0_), a1 = Math.hypot(...n1_);
        if (a0 < 1e-12) continue;
        const lasca = a0 / 2 < 1e-6; // < 1 mm²
        if (n0_[0] * n1_[0] + n0_[1] * n1_[1] + n0_[2] * n1_[2] <= 0) { viram++; exT ||= `${k} LOD${nv} t${t / 3}`; }
        else if (!lasca && (a1 / a0 > 2.5 || a1 / a0 < 0.25)) { esticam++; exT ||= `${k} LOD${nv} t${t / 3} ×${(a1 / a0).toFixed(2)}`; }
      }
      // F5: a pálpebra e o globo juntos — a translação e a escala do globo levam a pálpebra ao lugar dela
      partes[nv].globos.forEach((g, gi) => {
        const c0 = [0, 1, 2].map(c => g.reduce((a, j) => a + P(h, j)[c], 0) / g.length), c1 = [0, 1, 2].map(c => g.reduce((a, j) => a + Q(j)[c], 0) / g.length);
        const e = g.reduce((a, j) => a + dist(Q(j), c1), 0) / Math.max(1e-12, g.reduce((a, j) => a + dist(P(h, j), c0), 0));
        for (const i of geo[nv].anel[gi]) {
          const pr = [0, 1, 2].map(c => c1[c] + e * (P(h, i)[c] - c0[c])), r = dist(pr, Q(i));
          if (r > olhoMax) { olhoMax = r; exO = `${k} LOD${nv}`; }
        }
      });
      for (const [i, j, d0] of geo[nv].boca) { const e = dist(Q(i), Q(j)) - d0; if (e > bocaMax) { bocaMax = e; exB = `${k} LOD${nv}`; } }
    }
    dmax.push(m);
  }
  reg('F3 ZERO no crânio-base (o cabelo, as orelhas, a nuca, o topo e a costura do pescoço) em toda forma', `${naoZero} deslocamentos ≠ 0${exZ ? ' (ex.: ' + exZ + ')' : ''}`, '0', naoZero === 0 && dmax.length > 0);
  const ds = [...dmax].sort((a, b) => a - b), med = ds[ds.length >> 1] ?? 0;
  reg('F4 os limites: o maior deslocamento de cada um 1–15,9 mm (mediana 2–10), a normal ≤ 0,6, nenhum triângulo virado nem esticado (0,25–2,5× a área)',
    `maior ${((ds[0] ?? 0) * 1000).toFixed(1)}–${((ds[ds.length - 1] ?? 0) * 1000).toFixed(1)} mm (mediana ${(med * 1000).toFixed(1)}); normal ${dnMax.toFixed(2)}; ${viram} virados, ${esticam} esticados${exT ? ' (ex.: ' + exT + ')' : ''}`,
    'sim; ≤ 0,6; 0; 0', ds.length > 0 && ds[0] >= 0.001 && ds[ds.length - 1] <= 0.0159 && med >= 0.002 && med <= 0.010 && dnMax <= 0.6 && viram === 0 && esticam === 0);
  reg('F5 os olhos e a boca não rasgam: a pálpebra vai com o globo (≤ 0,35 mm), a fenda da boca fechada (abre ≤ 0,5 mm)',
    `olho ${(olhoMax * 1000).toFixed(2)} mm${exO ? ' (' + exO + ')' : ''}; boca ${(bocaMax * 1000).toFixed(2)} mm${exB ? ' (' + exB + ')' : ''} em ${geo[0].boca.length + geo[1].boca.length} pares`,
    '≤ 0,35; ≤ 0,5', dmax.length > 0 && olhoMax <= 0.00035 && bocaMax <= 0.0005 && geo[0].boca.length > 0);
  reg('F6 determinismo: o byte da forma pelo caminho da GPU (RGBA8 +128, lido como o shader) = o int8 do arquivo; a mesma forma lida duas vezes = os mesmos vértices',
    `${gpuDif} bytes diferentes; ${duasVezes} diferenças entre as duas leituras`, '0; 0', gpuDif === 0 && duasVezes === 0 && dmax.length > 0);
  let totalF = 0;
  for (const k of chaves) { const f = path.join(pastaLiga, k + '.forma.bin'); if (fs.existsSync(f)) totalF += fs.statSync(f).size; }
  const minR = MIN_ROSTOS[LIGA] ?? 1;
  reg(`F7 cobertura: ≥ ${minR} rostos com textura e forma (o br: 120, a v2 tinha 112); a pasta com as formas ≤ 8 MB`,
    `${chaves.length - semForma.length} rostos; ${((total + totalF) / 1048576).toFixed(2).replace('.', ',')} MB (formas ${(totalF / 1048576).toFixed(2).replace('.', ',')} MB)`, `≥ ${minR}; ≤ 8 MB`,
    chaves.length - semForma.length >= minR && total + totalF <= 8 * 1048576);
}

// informativo: a idade das fotos
const anos = chaves.map(k => indice[k].foto.data?.[0]).filter(Boolean);
const recentes = anos.filter(a => a >= 2024).length;
console.log(`teste-rostos-reais (${LIGA}): ${chaves.length} rostos; fotos de 2024 em diante: ${recentes} (${Math.round(100 * recentes / Math.max(1, anos.length))}%), mediana ${[...anos].sort((a, b) => a - b)[anos.length >> 1] ?? '-'}`);
}

console.log(tabelaTexto(linhas));
process.exit(falhas ? 1 : 0);
