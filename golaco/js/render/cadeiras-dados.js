// Cadeiras das arquibancadas (dados: conta PURA, sem three.js nem DOM; item 69 da FILA, PR 1 de 4 — a cadeira e o
// degrau; pedido do dono de 29/10: "cadeiras parecidas com as reais e torcida 3D, em todos os estádios").
// A GRADE de cadeiras de cada planta é a fonte única de quatro coisas:
//   1) a TEXTURA das cadeiras (de longe): cada fileira da textura é uma fileira da grade e cada célula, uma cadeira; a
//      célula tem duas faixas — o PISO (o assento visto de cima) e o ESPELHO (o encosto visto de frente) —, as duas na
//      cor da cadeira: de qualquer ângulo a mesma fração de cor (o desenho de longe não muda de cor nem de padrão);
//   2) o DEGRAU em geometria (espelho + piso): o perfil em escada sai das fileiras da grade (perfilEmDegraus);
//   3) os LUGARES da torcida: cada torcedor senta numa cadeira da grade (no piso, sobre o assento);
//   4) as CADEIRAS 3D de perto (render/cadeiras3d.js, sob demanda): a cadeira rebatível (concha + encosto) instanciada
//      nos BLOCOS perto da câmera — a escolha por bloco (px na tela, histerese, teto de instâncias) também mora aqui.
// Três malhas de estádio usam a mesma interface (grade.{fileiras, blocos, assentosDoBloco, assentoEm, iterar}): o
// Estádio Golaço (render/campo.js; o padrão, a edição pública e os estádios sem forma: gradeGolaco), a tigela do
// Maracanã (estadio-planta.js) e as 5 famílias genéricas (estadio-generico.js) — as duas pelo criarGradeAnel.
// Medidas (PESQUISA-ESTADIO.md §14): FIFA Stadium Guidelines 2022 §5.2 (fileira ≥ 800 mm, centros de cadeira ≥ 500 mm,
// ~28 cadeiras entre escadas, passagem ≥ 400 mm), Green Guide (6ª ed., 2018; caimento ≤ 34°; fileira 800 mm e cadeira
// 500 mm recomendadas; SGSA SG02: escada radial de 1,2 m), UEFA (cadeira individual, fixa, encosto ≥ 30 cm acima do
// assento) e fabricantes (OMSI: assento 45–50 cm de largura, 38–40 cm de fundo, encosto 35–40 cm, rebatível por mola).
// Só desenho: nada aqui toca a simulação (o hash não muda; fora do fecho de tools/fecho-hash.mjs).
// (item 152) Três arquivos, porque o 1º quadro só precisa de um: cadeiras-golaco.js (as medidas e a grade do Estádio Golaço),
// cadeiras-anel.js (a grade em volta de um anel: os estádios de forma própria) e este (o que só as cadeiras 3D de perto usam: a
// escolha dos blocos, o orçamento, a geometria e a matriz), que reexporta os dois — quem importava daqui continua.
import { CADEIRA, CADEIRAS3D } from './cadeiras-golaco.js';
export * from './cadeiras-golaco.js';
export * from './cadeiras-anel.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ------------------------------------------------------------------ escolha dos blocos de perto (pura)
/**
 * Quais blocos viram cadeira 3D neste quadro. cam = {x, y, z, fx, fy, fz (frente, unitário), fov (graus, vertical),
 * aspecto, alturaPx (CSS)}; anteriores: Set dos índices em 3D no quadro anterior; opc = {teto, pxEntra, pxSai, distMax,
 * blocosMax, favorAnterior, semSetor (o setor fora do desenho: o lado de cá, 3, com a câmera dentro dele)}. O tamanho é o da cadeira (0,5 m) a `d` m (a distância à esfera do bloco): px = 0,5 ·
 * alturaPx / (2 · d · tan(fov/2)). Entra com ≥ pxEntra, fica com ≥ pxSai (histerese); fora do cone da câmera não entra;
 * o teto conta instâncias e blocos (os de maior px primeiro; quem já estava vale `favorAnterior` mais). Devolve
 * {lista: [índices], instancias, px: Map(índice → px)}.
 */
export function escolherBlocos(blocos, cam, anteriores = new Set(), opc = {}) {
  const O = { ...CADEIRAS3D, ...opc };
  const teto = Number.isFinite(O.teto) ? O.teto : 0;
  if (teto <= 0 || !blocos.length) return { lista: [], instancias: 0, px: new Map() };
  const meio = (Math.min(170, Math.max(1, cam.fov)) * Math.PI) / 360, tg = Math.tan(meio);
  const diag = Math.atan(tg * Math.sqrt(1 + (cam.aspecto ?? 1) ** 2));
  const cands = [];
  for (let i = 0; i < blocos.length; i++) {
    const b = blocos[i];
    const dx = b.c[0] - cam.x, dy = b.c[1] - cam.y, dz = b.c[2] - cam.z, d = Math.hypot(dx, dy, dz);
    const dMin = Math.max(0.5, d - b.raio);
    if (dMin > O.distMax) continue;
    if (d > b.raio) {
      const cosA = (dx * cam.fx + dy * cam.fy + dz * cam.fz) / d, ang = Math.acos(clamp(cosA, -1, 1));
      if (ang - Math.asin(clamp(b.raio / d, 0, 1)) > diag) continue;
    }
    const px = (CADEIRA.largura * cam.alturaPx) / (2 * dMin * tg);
    const ja = anteriores.has(i);
    if (px < (ja ? O.pxSai : O.pxEntra)) continue;
    if (O.semSetor != null && b.setor === O.semSetor) continue;
    cands.push([i, px, px * (ja ? O.favorAnterior : 1)]);
  }
  cands.sort((p, q) => q[2] - p[2] || p[0] - q[0]);
  const lista = [], pxs = new Map();
  let inst = 0;
  for (const [i, px] of cands) {
    if (lista.length >= O.blocosMax) break;
    if (inst + blocos[i].n > teto) continue;
    lista.push(i); pxs.set(i, px); inst += blocos[i].n;
  }
  lista.sort((p, q) => p - q);
  return { lista, instancias: inst, px: pxs };
}

// ------------------------------------------------------------------ o ORÇAMENTO de triângulos por quadro (puro)
// O 3D de perto (as cadeiras 3D e os torcedores 3D: render/cadeiras3d.js e render/torcedor3d.js) ganha, a cada quadro, no
// máximo (alvo da qualidade − o RESTO do quadro): o resto é o total do último desenho (renderer.info.render.triangles) menos
// o que o próprio 3D de perto pôs nele — a parte que ele não controla, medida (reativa); a parte dele é conhecida antes de
// desenhar (preditiva: Funkhouser & Séquin, SIGGRAPH 1993). O que sobra vai primeiro às PESSOAS (as fileiras do torcedor 3D,
// as de mais px primeiro, com as cadeiras do bloco delas: o torcedor 3D sempre senta numa cadeira 3D) e depois às cadeiras
// sem ninguém. Histerese: só DESCE quando estoura o alvo (primeiro as cadeiras sem gente, depois o nível 0 vira 1, depois sai
// a fileira de menos px) e SOBE devagar (`sobe` unidades inteiras por quadro — a fileira, o nível ou o bloco — e só com
// `margem` de folga). No CORTE de câmera (a câmera nova: corteDeCamera) o resto de antes não vale: 1 quadro sem 3D de perto
// (o resto da câmera nova medido) e, no seguinte, a escolha inteira de uma vez, sem histerese — a troca fica colada no corte,
// onde a vista não a percebe (Smith & Henderson 2008, "Edit Blindness"; Shimamura et al. 2015). PESQUISA-ESTADIO.md §15.
export const ORCAMENTO3D = Object.freeze({
  // alvo do quadro inteiro (triângulos), por qualidade: a Média (o celular) ≤ 130 mil no pior plano (teste-cenas-tela
  // F8/C8/F9, teste-prejogo) com folga para a variação de um quadro para o outro; a Alta (o PC: sem meta de 130 mil) no que
  // o PC já desenha de perto; a Baixa sem 3D de perto
  alvo: Object.freeze({ baixa: 0, media: 127500, alta: 400000 }),
  margem: 2000,          // triângulos de folga para SUBIR (a histerese: desce acima do alvo, sobe só abaixo de alvo − margem)
  sobe: 1,               // unidades (fileira, nível ou bloco) que entram por quadro fora do corte
  // o corte de câmera entre dois quadros: outra câmera, entrou/saiu da câmera de jogo, pulou > `dist` m, virou > `ang`
  // graus ou mudou o campo de visão > `fov` (fração)
  corte: Object.freeze({ dist: 2.5, ang: 25, fov: 0.2 }),
});

/**
 * A câmera mudou de plano entre dois quadros? a (a do quadro anterior, ou null) e b = {obj (o objeto da câmera), x, y, z,
 * fx, fy, fz (frente, unitário), fov (graus), deJogo}. Sem a anterior é corte.
 */
export function corteDeCamera(a, b, opc = ORCAMENTO3D.corte) {
  if (!a) return true;
  if (a.obj !== b.obj || !!a.deJogo !== !!b.deJogo) return true;
  if (Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) > opc.dist) return true;
  const c = clamp(a.fx * b.fx + a.fy * b.fy + a.fz * b.fz, -1, 1);
  if ((Math.acos(c) * 180) / Math.PI > opc.ang) return true;
  return Math.abs(b.fov / Math.max(1e-6, a.fov) - 1) > opc.fov;
}

const maisPx = (a, b) => b.px - a.px || (String(a.k) < String(b.k) ? -1 : String(a.k) > String(b.k) ? 1 : 0);

/**
 * O 3D de perto de um quadro dentro do orçamento (puro). desejo = {blocos: [{i, px, n}] (escolherBlocos: px, histerese,
 * cone, distância e o teto da qualidade), fileiras: [{chave, bloco, px, n, nivel}] (escolherTorcedores: o teto da
 * qualidade, a histerese e o nível desejado), tri: [triângulos do torcedor no nível 0, no 1], triCadeira}; atual = o que o
 * quadro anterior desenhou {blocos: Set, fileiras: Map(chave → nível)}; opc = {orcamento (triângulos), margem, sobe, novo
 * (sem histerese: tudo de uma vez, partindo do nada)}. Devolve {blocos: Set, fileiras: Map, triCadeiras, triTorcedores,
 * total, desceu, subiu}.
 */
export function orcamentoPerto(desejo, atual, opc = {}) {
  const tri = desejo.tri ?? [0, 0], tc = desejo.triCadeira ?? 18;
  const B = Math.max(0, opc.orcamento ?? Infinity), margem = opc.margem ?? ORCAMENTO3D.margem;
  const novo = !!opc.novo || !atual;
  const blocos = new Map();
  for (const b of desejo.blocos ?? []) blocos.set(b.i, { ...b, k: b.i });
  const filas = [];
  for (const f of desejo.fileiras ?? []) if (f.n > 0 && blocos.has(f.bloco)) filas.push({ ...f, k: f.chave });
  const cB = b => b.n * tc, cF = (f, l) => f.n * tri[l];
  const kb = new Set(), kf = new Map(), nf = new Map();
  const poeFila = (f, l) => { kf.set(f.chave, l); nf.set(f.bloco, (nf.get(f.bloco) ?? 0) + 1); };
  let total = 0;
  // o que fica do quadro anterior (o nível desejado 1 rebaixa na hora; o 0 vindo do 1 é uma subida, mais abaixo)
  if (!novo) {
    for (const i of atual.blocos) { const b = blocos.get(i); if (b) { kb.add(i); total += cB(b); } }
    for (const f of filas) {
      const l = atual.fileiras.get(f.chave);
      if (l === undefined || !kb.has(f.bloco)) continue;
      const lv = Math.max(l, f.nivel);
      poeFila(f, lv); total += cF(f, lv);
    }
  }
  // desce só quando estoura: as cadeiras sem gente, o nível 0 (o de menos px) vira 1, a fileira de menos px sai
  let desceu = false;
  if (total > B) {
    desceu = true;
    const fs = filas.filter(f => kf.has(f.chave)).sort((a, b) => maisPx(b, a));
    const bs = [...kb].map(i => blocos.get(i)).sort((a, b) => maisPx(b, a));
    while (total > B) {
      const b = bs.find(x => kb.has(x.i) && !(nf.get(x.i) > 0));
      if (b) { kb.delete(b.i); total -= cB(b); continue; }
      const f0 = fs.find(f => kf.get(f.chave) === 0);
      if (f0) { kf.set(f0.chave, 1); total -= cF(f0, 0) - cF(f0, 1); continue; }
      const f1 = fs.find(f => kf.has(f.chave));
      if (!f1) break;
      kf.delete(f1.chave); nf.set(f1.bloco, nf.get(f1.bloco) - 1); total -= cF(f1, 1);
    }
  }
  // sobe devagar (novo: tudo de uma vez), só abaixo de orçamento − margem: as pessoas (fileira nova ou o nível 0) e depois
  // as cadeiras sem ninguém, as de mais px primeiro
  let n = novo ? Infinity : opc.sobe ?? ORCAMENTO3D.sobe, subiu = 0;
  const lim = B - margem;
  if (!desceu && n > 0 && lim > total) {
    const cands = [];
    for (const f of filas) {
      const l = kf.get(f.chave);
      if (l === undefined) cands.push({ f, nivel: false, px: f.px, k: f.chave });
      else if (l === 1 && f.nivel === 0) cands.push({ f, nivel: true, px: f.px, k: f.chave });
    }
    cands.sort(maisPx);
    for (const c of cands) {
      if (n <= 0) break;
      const f = c.f;
      if (c.nivel) {
        const d = cF(f, 0) - cF(f, 1);
        if (total + d <= lim) { kf.set(f.chave, 0); total += d; n--; subiu++; }
        continue;
      }
      const extra = kb.has(f.bloco) ? 0 : cB(blocos.get(f.bloco));
      for (const l of f.nivel === 0 ? [0, 1] : [1]) {
        const d = cF(f, l) + extra;
        if (total + d > lim) continue;
        if (extra) kb.add(f.bloco);
        poeFila(f, l); total += d; n--; subiu++;
        break;
      }
    }
    for (const b of [...blocos.values()].filter(x => !kb.has(x.i)).sort(maisPx)) {
      if (n <= 0) break;
      if (total + cB(b) <= lim) { kb.add(b.i); total += cB(b); n--; subiu++; }
    }
  }
  let triCadeiras = 0, triTorcedores = 0;
  for (const i of kb) triCadeiras += cB(blocos.get(i));
  for (const f of filas) { const l = kf.get(f.chave); if (l !== undefined) triTorcedores += cF(f, l); }
  return { blocos: kb, fileiras: kf, triCadeiras, triTorcedores, total, desceu, subiu };
}

/**
 * O orçamento do 3D de perto quadro a quadro (o estado; puro). opc = {qualidade, ...ORCAMENTO3D}. A cada quadro:
 * `inicio(info, cam)` com o último desenho (info = {frame, triangles}: renderer.info.render; null = sem medidor — sem
 * orçamento, como antes) e a câmera deste quadro ({obj, x, y, z, fx, fy, fz, fov, deJogo}) → {orcamento, novo,
 * semAnteriores, corte, resto, esperando}; `planejar(desejo, ctx)` → orcamentoPerto (guarda o plano como o atual);
 * `gastou(tri, {cadeiras, torcedores})`: os triângulos que o 3D de perto vai desenhar neste quadro (o resto do próximo é o
 * total menos eles).
 */
export function criarOrcamento3D(opc = {}) {
  const O = { ...ORCAMENTO3D, ...opc };
  let alvo = O.alvo[opc.qualidade] ?? O.alvo.media;
  const vazio = () => ({ blocos: new Set(), fileiras: new Map() });
  // pular: medidas a ignorar (a troca de qualidade: o desenho que vem a seguir ainda é o da qualidade de antes)
  let atual = vazio(), camAnt = null, frame = null, pendente = 0, resto = null, esperando = true, replanejar = true, pular = 0;
  let ultimo = { orcamento: 0, novo: true, semAnteriores: true, corte: true, resto: null, esperando: true }, gasto = { total: 0, cadeiras: 0, torcedores: 0 };
  return {
    inicio(info, cam) {
      const corte = corteDeCamera(camAnt, cam, O.corte);
      camAnt = { ...cam };
      if (!info) { ultimo = { orcamento: Infinity, novo: true, semAnteriores: false, corte, resto: null, esperando: false }; return ultimo; }
      // houve desenho desde o último quadro: o resto dele (o 3D de perto desse desenho é o `pendente`); o renderizador novo
      // (o contador voltou) ou o 1º quadro: sem medida
      let mediu = false;
      if (frame !== null && info.frame > frame) {
        if (pular > 0) pular--;
        else { resto = Math.max(0, info.triangles - pendente); mediu = true; }
      } else if (frame === null || info.frame < frame) esperando = true;
      frame = info.frame;
      if (esperando && mediu) { esperando = false; replanejar = true; }
      if (corte) esperando = true;
      if (esperando) ultimo = { orcamento: 0, novo: true, semAnteriores: true, corte, resto, esperando: true };
      else {
        const novo = replanejar;
        replanejar = false;
        ultimo = { orcamento: Math.max(0, alvo - resto), novo, semAnteriores: novo, corte, resto, esperando: false };
      }
      return ultimo;
    },
    planejar(desejo, ctx = ultimo) {
      const r = orcamentoPerto(desejo, ctx.novo ? null : atual, { orcamento: ctx.orcamento, margem: O.margem, sobe: O.sobe, novo: ctx.novo });
      atual = { blocos: r.blocos, fileiras: r.fileiras };
      return r;
    },
    /** O que o 3D de perto vai desenhar neste quadro: tri (o total) e o detalhe {cadeiras, torcedores, perto (a malha perto da torcida: a densidade real)}. */
    gastou(tri, det = {}) { pendente = tri; gasto = { total: tri, cadeiras: det.cadeiras ?? 0, torcedores: det.torcedores ?? 0, perto: det.perto ?? 0 }; },
    /**
     * A qualidade mudou: o alvo dela e o resto medido de novo (o próximo desenho ainda é o da qualidade de antes: ignorado;
     * até a medida nova, sem 3D de perto) e a escolha inteira de uma vez.
     */
    definirQualidade(q) { alvo = O.alvo[q] ?? alvo; esperando = true; pular = 1; replanejar = true; },
    /** Escolhe de novo, de uma vez (as cadeiras 3D religadas, o modelo do torcedor chegou, a torcida voltou). */
    replanejar() { replanejar = true; },
    get atual() { return atual; },
    get alvo() { return alvo; },
    get estado() { return { alvo, resto, orcamento: ultimo.orcamento, corte: ultimo.corte, esperando: ultimo.esperando, novo: ultimo.novo, gasto }; },
  };
}

// ------------------------------------------------------------------ a cadeira rebatível (geometria pura)
/**
 * A cadeira de estádio (concha + encosto) em ~18 triângulos, sem índice, normais por face. Local: x de lado (largura),
 * z para a FRENTE (o campo), y para cima; a origem no piso, no centro do assento. Devolve {posicao, normal: Float32Array,
 * triangulos}.
 */
export function geometriaCadeira() {
  const S = CADEIRA.assento, w = S.largura / 2, h = S.altura, f = S.fundo;
  const zf = f / 2, zt = -f / 2;                       // frente e fundo do assento
  const conc = 0.035;                                  // a concha: as bordas do assento e do encosto um pouco mais altas
  const yE0 = h + 0.03, yE1 = h + S.encosto, zE0 = zt - 0.02, zE1 = zt - 0.07;   // encosto inclinado para trás
  const P = [];
  const tri = (a, b, c2) => P.push(a, b, c2);
  const quad = (a, b, c2, d) => { tri(a, b, c2); tri(a, c2, d); };
  // assento: a concha (o meio mais fundo, as bordas de lado mais altas) em 2 faixas de lado a lado
  quad([-w, h + conc, zf], [0, h, zf], [0, h - 0.012, zt], [-w, h + conc * 0.6, zt]);
  quad([0, h, zf], [w, h + conc, zf], [w, h + conc * 0.6, zt], [0, h - 0.012, zt]);
  // a borda da frente do assento (o lábio, 4 cm)
  quad([-w, h + conc - 0.045, zf + 0.012], [w, h + conc - 0.045, zf + 0.012], [w, h + conc, zf], [-w, h + conc, zf]);
  // o encosto: 2 faixas na altura × 2 metades (a concha: as bordas de lado vêm 3 cm para a frente)
  const yEm = (yE0 + yE1) / 2, zEm = (zE0 + zE1) / 2;
  for (const s of [-1, 1]) {
    const bx = s * w, bz = 0.03;
    const A0 = [bx, yE0, zE0 + bz], A1 = [0, yE0, zE0], B0 = [bx, yEm, zEm + bz], B1 = [0, yEm, zEm], C0 = [bx, yE1, zE1 + bz * 0.6], C1 = [0, yE1, zE1];
    if (s < 0) { quad(A0, A1, B1, B0); quad(B0, B1, C1, C0); } else { quad(A1, A0, B0, B1); quad(B1, B0, C0, C1); }
  }
  // o topo do encosto (a espessura, 3 cm)
  quad([-w, yE1, zE1 + 0.018], [w, yE1, zE1 + 0.018], [w, yE1, zE1 - 0.012], [-w, yE1, zE1 - 0.012]);
  // o pé (a coluna que prende no piso, embaixo do meio do assento)
  quad([-0.04, 0, zt + 0.05], [0.04, 0, zt + 0.05], [0.04, h - 0.01, zt + 0.02], [-0.04, h - 0.01, zt + 0.02]);
  const posicao = new Float32Array(P.length * 3), normal = new Float32Array(P.length * 3);
  for (let i = 0; i < P.length; i += 3) {
    const [a, b, c2] = [P[i], P[i + 1], P[i + 2]];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c2[0] - a[0], vy = c2[1] - a[1], vz = c2[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const ln = Math.hypot(nx, ny, nz) || 1; nx /= ln; ny /= ln; nz /= ln;
    for (let k = 0; k < 3; k++) { posicao.set(P[i + k], (i + k) * 3); normal.set([nx, ny, nz], (i + k) * 3); }
  }
  return { posicao, normal, triangulos: P.length / 3 };
}

/**
 * A matriz (16 números, coluna a coluna, a de three.js Matrix4.elements) de uma cadeira: no ponto (x, y, z) virada para
 * (cos rumo, sin rumo) — o z local da cadeira vai para o rumo —, a largura escalada por `escX`.
 */
export function matrizCadeira(c, escX = 1, out = new Float32Array(16), o = 0) {
  // z local → (cos r, 0, sin r); x local → (sin r, 0, −cos r)·escX (mão direita: x × y = z)
  const cr = Math.cos(c.rumo), sr = Math.sin(c.rumo);
  out[o] = sr * escX; out[o + 1] = 0; out[o + 2] = -cr * escX; out[o + 3] = 0;
  out[o + 4] = 0; out[o + 5] = 1; out[o + 6] = 0; out[o + 7] = 0;
  out[o + 8] = cr; out[o + 9] = 0; out[o + 10] = sr; out[o + 11] = 0;
  out[o + 12] = c.x; out[o + 13] = c.y; out[o + 14] = c.z; out[o + 15] = 1;
  return out;
}

/** A escala de largura da cadeira 3D numa cadeira da grade de largura `larg` (entre 0,8 e 1,15). */
export const escalaLargura = larg => clamp(larg / CADEIRA.largura, 0.8, 1.15);
