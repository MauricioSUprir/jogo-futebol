// As cadeiras do 1º quadro (item 152: saíram do cadeiras-dados.js SEM mudar uma conta): as medidas da pesquisa, a grade e a pintura do
// ESTÁDIO GOLAÇO (render/campo.js, a textura e os lugares da torcida). PURO: sem three.js nem DOM. A explicação inteira da grade (as
// quatro coisas que saem dela, as fontes) está no cadeiras-dados.js, que reexporta tudo daqui; a grade em volta de um anel (as plantas
// de cada clube) mora no cadeiras-anel.js.
import { ESTADIO } from '../config.js';

// ------------------------------------------------------------------ medidas (a pesquisa)
export const CADEIRA = Object.freeze({
  largura: 0.5,          // m entre centros (FIFA 2022: 500 mm mínimo; Green Guide: 460 mínimo, 500 recomendado)
  fileira: 0.8,          // m de profundidade da fileira (FIFA 2022 e Green Guide 12.12: 800 mm; 700 mínimo)
  entreEscadas: 28,      // cadeiras no máximo entre duas escadas (FIFA 2022: "28 seats between gangways"; 14 com uma só)
  escada: 1.2,           // m da escada radial (SGSA SG02; o Estádio Golaço tem 1,0 m — 2 células de 0,5 —, PR 4 calibra)
  passagem: 0.4,         // m livres na frente do assento (FIFA 2022 e Green Guide: clearway ≥ 400 mm)
  caimentoMax: 34,       // graus (Green Guide: o caimento de uma arquibancada de cadeiras não passa de 34°)
  // a cadeira rebatível (concha + encosto): largura 0,46 m (OMSI 45–50 cm), assento 0,40 m de fundo (38–40 cm) a 0,43 m
  // do piso, encosto 0,36 m acima do assento (UEFA ≥ 30 cm; OMSI 35–40 cm), o encosto a `recuo` m do espelho de trás
  assento: Object.freeze({ largura: 0.46, fundo: 0.4, altura: 0.43, encosto: 0.36, recuo: 0.08 }),
});

// onde o centro do assento fica no piso (fração da profundidade, a partir do bico do degrau): o encosto encostado no
// espelho de trás e a passagem livre na frente (0,64 × 0,8 m = 0,51 m do bico; a frente do assento a 0,31 m dele)
export const NO_PISO = 0.64;

// a célula de cada fileira na textura: a faixa de baixo (v menor) é o PISO, do bico até o espelho; a de cima, o ESPELHO
export const FAIXA_PISO = 0.6;

// ------------------------------------------------------------------ cadeiras 3D de perto (escolha por bloco)
export const CADEIRAS3D = Object.freeze({
  fileirasBloco: 4,      // fileiras por bloco (o bloco é a faixa entre duas escadas × 4 fileiras)
  pxEntra: 10,           // px (CSS) da cadeira na tela para o bloco ENTRAR em 3D
  pxSai: 7.5,            // ... e para SAIR (histerese: abaixo disto volta à textura)
  distMax: 42,           // m: nunca além disto (= DEGRAU_LOD.entra: o degrau das plantas curvas vira geometria até ali)
  favorAnterior: 1.2,    // no ranking do teto, quem já está em 3D vale 20% mais (não pisca na borda do teto)
  // teto de instâncias por qualidade (Baixa: só a textura) e de blocos (a máscara do material das arquibancadas): o MÁXIMO
  // da qualidade; quanto cabe em cada quadro quem decide é o orçamento de triângulos (ORCAMENTO3D, mais abaixo: o 3D de
  // perto ganha o alvo da qualidade menos o resto do quadro). (Média 320 desde o PR 1: com 480 o placar do pós-jogo no
  // celular ia de 122 a 131 mil triângulos, antes do orçamento)
  teto: Object.freeze({ baixa: 0, media: 320, alta: 3072 }),
  blocosMax: 20,
});

// LOD do degrau das plantas CURVAS (o Maracanã e as genéricas): cada setor tem a malha lisa (a de antes, com a textura
// nova) e a em escada; a escada só com a câmera a menos de `entra` m da caixa do setor (sai além de `sai`). `entra` =
// `CADEIRAS3D.distMax`: toda cadeira 3D cai num setor em escada (a caixa do setor está mais perto que a do bloco) e o degrau
// não paga triângulos onde a cadeira não aparece (com 52 m o pré-jogo do San Siro chegava a 135 mil no celular: a meta é
// 130 mil). O Estádio Golaço (arquibancadas retas: o degrau custa ~1 mil triângulos) fica sempre em escada.
export const DEGRAU_LOD = Object.freeze({ entra: 42, sai: 50 });

// ------------------------------------------------------------------ o Estádio Golaço (as 4 arquibancadas retas)
// (as medidas de render/campo.js; torcida-dados.js reexporta como ARQUIBANCADA)
export const ARQ_GOLACO = Object.freeze({
  frenteZ: 44.5,          // z da frente do lado de lá (CAMPO.meioZ + entorno + 4,5)
  profLado: 30, yBase: 1.4, yTopoLado: 20,
  meioComprimento: 62.5,  // ±x do lado de lá
  fundoX0: 62.5,          // x da frente dos fundos (CAMPO.meioX + entorno + 4)
  profFundo: 26, yTopoFundo: 17,
  fileiras: 36, assento: 0.5, comprimento: 125, corredor: 26,
  vMax: 1 - 24 / 512,     // v do topo da textura (a faixa de cima é a parede)
  vFundo: 0.82,           // os fundos usam até 82% da altura da textura
});

// o túnel do lado de cá (config.js ESTADIO.tunel): sem cadeira em cima da boca (a largura mais as paredes; o teto com a
// laje e 0,3 m de folga)
export const TUNEL = Object.freeze({ meiaLargura: ESTADIO.tunel.largura / 2 + 0.4, topo: ESTADIO.tunel.altura + ESTADIO.tunel.laje + 0.3 });

/** Sorteio fixo por célula (inteiros i, j e a semente): 0–1, o mesmo em toda abertura (a textura e a cadeira 3D casam). */
export function sorteioCelula(i, j, semente = 0) {
  let t = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(semente | 0, 2246822519);
  t = Math.imul(t ^ (t >>> 13), 1274126177);
  t ^= t >>> 16;
  return (t >>> 0) / 4294967296;
}

/**
 * As fileiras do Estádio Golaço: lado ('lado': o lado de lá e o de cá, 36 × 0,833 m × 0,517 m) ou 'fundo' (os dois atrás
 * dos gols, 30 × 0,867 m × 0,52 m). j = 0 é a da frente; f = 35 − j é a fileira da textura (0 = a de cima). Cada uma:
 * {j, f, d0, d1 (m de profundidade a partir da frente), y (o piso), y1 (o piso da de trás = o topo do espelho), v0, vm, v1
 * (a célula na textura: v0–vm o piso, vm–v1 o espelho)}.
 */
export function fileirasGolaco(tipo) {
  const A = ARQ_GOLACO, nF = A.fileiras;
  const n = tipo === 'fundo' ? 30 : nF;
  const prof = tipo === 'fundo' ? A.profFundo : A.profLado, yT = tipo === 'fundo' ? A.yTopoFundo : A.yTopoLado;
  const p = prof / n, h = (yT - A.yBase) / n;
  const out = [];
  for (let j = 0; j < n; j++) {
    const v0 = (j / nF) * A.vMax, v1 = ((j + 1) / nF) * A.vMax;
    out.push({ j, f: nF - 1 - j, d0: j * p, d1: (j + 1) * p, y: A.yBase + j * h, y1: A.yBase + (j + 1) * h, v0, vm: v0 + FAIXA_PISO * (v1 - v0), v1, p, h });
  }
  return out;
}

/**
 * O perfil em escada de uma lista de fileiras ({d0, d1, y, y1, v0, vm, v1}): os nós [d, y, v] na ordem (bico → fundo do
 * piso → topo do espelho → bico da próxima...). O 1º nó é o bico da 1ª fileira; o último, o topo do espelho da última.
 */
export function perfilEmDegraus(fileiras) {
  const out = [];
  for (const r of fileiras) {
    out.push([r.d0, r.y, r.v0], [r.d1, r.y, r.vm], [r.d1, r.y1, r.v1]);
  }
  return out;
}

/** A cadeira do Golaço em cima da boca do túnel (lado de cá)? O piso da fileira abaixo do topo do túnel (com a folga). */
export function sobreTunelGolaco(rl, x) {
  return Math.abs(x) < TUNEL.meiaLargura && rl.y < TUNEL.topo;
}

// item 69, PR 4 (auditoria de 01/11): nas fileiras do lado de cá ao lado da boca do túnel, a fileira ia do túnel até a
// escada da célula 156 (23 cadeiras com escada de um lado só; FIFA 2022 §5.2 e Green Guide §12.16: ≤ 14) — as células
// 115–116 e 133–134 viram escada nelas (a malha do lado de cá pinta o concreto ali: render/campo.js criarLadoDeCa)
export const ESCADA_TUNEL = Object.freeze([115, 116, 133, 134]);

// as torres de refletor do Estádio Golaço (render/campo.js criarRefletores, estadio-forma.js): as de z −56 caem dentro dos
// fundos (o poste de 0,45 m de raio passava por dentro de 4 cadeiras com gente sentada) — o poste fica numa ESCADA de
// 2 células (1,0 m, como as outras) de cima a baixo do fundo: as células em volta dele (as de z ≈ −56) não têm cadeira e a
// malha dos fundos pinta o concreto da escada ali (render/campo.js)
export const REFLETORES_GOLACO = Object.freeze({ pontos: Object.freeze([[72, 56], [72, -56], [-72, 56], [-72, -56]]) });

/** As 2 células (a) da escada do poste no fundo do setor 1 (+x) ou 2 (−x) do Golaço, ou null (o poste fora do fundo). */
export function escadaDoPoste(setor) {
  const A = ARQ_GOLACO, nA = Math.round(A.comprimento / A.assento), sx = setor === 1 ? 1 : -1;
  const u1 = (A.frenteZ + A.frenteZ + A.profLado) / A.comprimento;
  const za = sx > 0 ? A.frenteZ : -(A.frenteZ + A.profLado), zb = sx > 0 ? -(A.frenteZ + A.profLado) : A.frenteZ;
  for (const [px, pz] of REFLETORES_GOLACO.pontos) {
    if (Math.sign(px) !== sx || Math.abs(px) < A.fundoX0 || Math.abs(px) > A.fundoX0 + A.profFundo || pz > Math.max(za, zb) || pz < Math.min(za, zb)) continue;
    const a = Math.round(((pz - za) / (zb - za)) * u1 * nA);
    return [a - 1, a];
  }
  return null;
}

const ESCADA_POSTE = [null, escadaDoPoste(1), escadaDoPoste(2), null];

/**
 * A grade do Estádio Golaço: as 4 arquibancadas retas com as cadeiras da textura (36 fileiras × 250 células de 0,5 m,
 * 2 células de escada a cada 26). setor: 0 lado de lá (z −), 1 fundo +x, 2 fundo −x, 3 lado de cá (z +, sem a boca do
 * túnel). Devolve {tipo, fileiras: {lado, fundo}, nA, assento(setor, f, a), iterar(cb), blocos, assentosDoBloco(i),
 * assentoEm(x, z, setor), capacidade}. Cada assento: {setor, f, a, x, y (o piso), z, rumo (para onde a cadeira olha:
 * (cos, sin) no plano xz), larg, chave}.
 */
export function gradeGolaco() {
  const A = ARQ_GOLACO, nA = Math.round(A.comprimento / A.assento), nF = A.fileiras;
  const FL = fileirasGolaco('lado'), FF = fileirasGolaco('fundo');
  const u1 = (A.frenteZ + A.frenteZ + A.profLado) / A.comprimento;   // 119/125: o comprimento dos fundos (z)
  const corredor = a => a % A.corredor < 2;
  /**
   * A cadeira (setor, f, a) ou null (escada, fora do fundo, em cima do túnel). fantasma: devolve também as que o PR 4
   * tirou (a escada ao lado do túnel, o poste do refletor) marcadas `fantasma` — a torcida gasta os sorteios delas e o
   * resto da torcida fica com os mesmos.
   */
  function assento(setor, f, a, fantasma = false) {
    if (a < 0 || a >= nA || f < 0 || f >= nF || corredor(a)) return null;
    const j = nF - 1 - f;
    if (setor === 0 || setor === 3) {
      const r = FL[j], x = -A.meioComprimento + A.assento * (a + 0.5), d = r.d0 + NO_PISO * r.p;
      if (setor === 3 && sobreTunelGolaco(r, x)) return null;
      const fora = setor === 3 && r.y < TUNEL.topo && ESCADA_TUNEL.includes(a);
      if (fora && !fantasma) return null;
      const sz = setor === 0 ? -1 : 1;
      return { setor, f, a, x, y: r.y, z: sz * (A.frenteZ + d), rumo: setor === 0 ? Math.PI / 2 : -Math.PI / 2, larg: A.assento, chave: (setor * nF + f) * nA + a, ...(fora ? { fantasma: true } : {}) };
    }
    if (j >= FF.length) return null;
    const u = (a + 0.5) / nA;
    if (u > u1) return null;
    const r = FF[j], s = setor === 1 ? 1 : -1, d = r.d0 + NO_PISO * r.p;
    const za = s > 0 ? A.frenteZ : -(A.frenteZ + A.profLado), zb = s > 0 ? -(A.frenteZ + A.profLado) : A.frenteZ;
    const x = s * (A.fundoX0 + d), z = za + (zb - za) * (u / u1), fora = !!ESCADA_POSTE[setor]?.includes(a);
    if (fora && !fantasma) return null;
    return { setor, f, a, x, y: r.y, z, rumo: s > 0 ? Math.PI : 0, larg: A.assento, chave: (setor * nF + f) * nA + a, ...(fora ? { fantasma: true } : {}) };
  }
  /**
   * Todas as cadeiras na ordem de sempre (f de cima para baixo; a; setores 0, 1, 2, 3) — a da torcida-dados.js.
   * fantasmas: também as tiradas no PR 4 (marcadas `fantasma`: a torcida só gasta os sorteios delas).
   */
  function iterar(cb, fantasmas = false) {
    for (let f = 0; f < nF; f++) {
      for (let a = 0; a < nA; a++) {
        if (corredor(a)) continue;
        for (const st of [0, 1, 2, 3]) { const c = assento(st, f, a, fantasmas); if (c) cb(c); }
      }
    }
  }
  /** A célula (setor, f, a) é escada (as de 26 em 26, a do poste nos fundos, as do lado do túnel nas fileiras de baixo)? */
  function escadaEm(setor, f, a) {
    if (corredor(a)) return true;
    if (ESCADA_POSTE[setor]?.includes(a)) return true;
    if (setor === 3 && ESCADA_TUNEL.includes(a)) { const r = FL[nF - 1 - f]; return !!r && r.y < TUNEL.topo; }
    return false;
  }
  // blocos: a faixa entre duas escadas (24 cadeiras) × 4 fileiras, em cada setor
  const blocos = [];
  const NB = CADEIRAS3D.fileirasBloco;
  for (const st of [0, 1, 2, 3]) {
    const nFil = st === 0 || st === 3 ? FL.length : FF.length;
    for (let j0 = 0; j0 < nFil; j0 += NB) {
      const j1 = Math.min(nFil, j0 + NB);
      for (let c0 = 0; c0 < nA; c0 += A.corredor) {
        const as = [];
        for (let j = j0; j < j1; j++) for (let a = c0; a < Math.min(nA, c0 + A.corredor); a++) { const c = assento(st, nF - 1 - j, a); if (c) as.push(c); }
        if (as.length) blocos.push(blocoDe(as, { setor: st, j0, j1, c0 }));
      }
    }
  }
  const lista = blocos.map(b => b._as);
  for (const b of blocos) delete b._as;
  let capacidade = 0;
  iterar(() => { capacidade++; });
  return {
    tipo: 'golaco', nA, nF, fileiras: { lado: FL, fundo: FF }, u1,
    assento, iterar, blocos, capacidade, escadaEm,
    assentosDoBloco: i => lista[i],
    /** A cadeira mais perto do ponto (x, z) da arquibancada `setor` (null fora dela ou na escada). */
    assentoEm(x, z, setor) {
      let f, a;
      if (setor === 0 || setor === 3) {
        const d = Math.abs(z) - A.frenteZ, j = Math.floor(d / FL[0].p);
        f = nF - 1 - j; a = Math.floor((x + A.meioComprimento) / A.assento);
      } else {
        const d = Math.abs(x) - A.fundoX0, j = Math.floor(d / FF[0].p);
        const s = setor === 1 ? 1 : -1, za = s > 0 ? A.frenteZ : -(A.frenteZ + A.profLado), zb = s > 0 ? -(A.frenteZ + A.profLado) : A.frenteZ;
        f = nF - 1 - j; a = Math.floor(((z - za) / (zb - za)) * u1 * nA);
      }
      return assento(setor, f, a);
    },
  };
}

/** O bloco de uma lista de cadeiras: centro, raio, a caixa orientada (ao longo da fileira, de lado, em y) e quantas. */
export function blocoDe(as, extra = {}) {
  let cx = 0, cy = 0, cz = 0;
  for (const c of as) { cx += c.x; cy += c.y; cz += c.z; }
  cx /= as.length; cy /= as.length; cz /= as.length;
  // eixo ao longo da fileira: perpendicular ao rumo médio das cadeiras
  let rx = 0, rz = 0;
  for (const c of as) { rx += Math.cos(c.rumo); rz += Math.sin(c.rumo); }
  const l = Math.hypot(rx, rz) || 1;
  rx /= l; rz /= l;
  const ax = -rz, az = rx;
  let ea = 0, er = 0, ey0 = Infinity, ey1 = -Infinity, raio = 0;
  for (const c of as) {
    const dx = c.x - cx, dz = c.z - cz;
    ea = Math.max(ea, Math.abs(dx * ax + dz * az) + c.larg / 2 + 0.05);
    er = Math.max(er, Math.abs(dx * rx + dz * rz) + 0.5);
    ey0 = Math.min(ey0, c.y - 0.05); ey1 = Math.max(ey1, c.y + 0.95);
    raio = Math.max(raio, Math.hypot(dx, c.y - cy, dz));
  }
  const ym = (ey0 + ey1) / 2;
  return {
    ...extra, n: as.length, c: [cx, cy, cz], raio: raio + 0.8,
    // a caixa da máscara (o material das arquibancadas troca a cadeira pintada pelo concreto dentro dela)
    caixa: { c: [cx, ym, cz], eixo: [ax, az], e: [ea, (ey1 - ey0) / 2, er] },
    _as: as,
  };
}

// ------------------------------------------------------------------ cores das cadeiras (a textura e a 3D, iguais)
/**
 * A cor de cada cadeira do Estádio Golaço (o mesmo pintor na textura e nas cadeiras 3D). opc: {comTexto (o lado de lá:
 * o mosaico do nome), cores (identidade.js arquibancada, só com ?tm: {mosaico, cadeira, tom, tom2, corCadeira, padrao}),
 * mascara (Uint8Array das células do mosaico, já a do mandante ou a do GOLAÇO)}. Devolve (f, a) → {cor, mosaico} ou null
 * (escada).
 */
export function pintorGolaco(opc = {}) {
  const A = ARQ_GOLACO, nF = A.fileiras, nA = Math.round(A.comprimento / A.assento);
  const cores = opc.cores ?? null, real = cores?.corCadeira ?? null;
  const mascara = opc.comTexto && !(real && cores.padrao !== 'mosaico') ? (opc.mascara ?? null) : null;
  const semente = opc.comTexto ? 5 : 9;
  return (f, a) => {
    if (a % A.corredor < 2) return null;
    if (mascara && mascara[a + f * nA] === 1) return { cor: cores?.mosaico ?? '#0d8447', mosaico: true };
    const r = sorteioCelula(f, a, semente);
    const cor = real ? real(cores, f, a, nF, r) : cores ? (r < 0.06 ? cores.tom : r < 0.12 ? cores.tom2 : cores.cadeira) : r < 0.06 ? '#2a3033' : r < 0.12 ? '#0f5233' : '#14181a';
    return { cor, mosaico: false };
  };
}
