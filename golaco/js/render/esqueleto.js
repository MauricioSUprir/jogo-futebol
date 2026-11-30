// Esqueleto do corpo humano (Etapa 5) a partir das 19 juntas da pose do jogo (anim.js). SÓ DESENHO: está fora do passo
// da simulação (nada daqui entra no hash; tools/fecho-hash.mjs confere). Puro: sem three.js nem DOM, sem alocar por quadro.
// Para cada boneco, escreve as matrizes de PELE (3×4 por linhas: 12 floats por osso) dos 25 ossos — os 19 principais e
// os 6 ajudantes de meio-giro — que o shader da pele lê (render/humano3d.js; o mesmo cálculo roda em Node nos testes).
//
// Como cada osso sai das juntas (protótipo medido na pesquisa da Etapa 5, v3: 86 saltos > 40° em 316.664 amostras):
//  - tronco e cabeça pelas LINHAS do corpo: X = quadril E→D / ombro E→D (a lombar com a média das duas: a torção do
//    tronco dividida), Y = a coluna. Bem definido em qualquer pose, também deitado (o mergulho do goleiro);
//  - membros: BALANÇO = o menor arco que leva o eixo "parado em relação ao pai" (o do descanso) ao de agora; TORÇÃO só da
//    coxa e do braço, pelo plano da dobra do joelho/cotovelo, misturada à referência de reta quando o membro está quase
//    reto (na perna, pé × membro: o joelho aponta para onde o pé aponta). O menor arco só degenera com o membro invertido
//    em relação ao pai (impossível no joelho, no cotovelo, no pé e no quadril);
//  - ajudantes (joelho, cotovelo e quadril): o meio caminho (nlerp) entre as rotações de pele do osso de cima e do de
//    baixo, levando a junta do descanso à de agora: a dobra não murcha (tools/humano/pesos.py dá a eles o peso de perto);
//  - escala ao longo do osso = |B − A| ÷ o do descanso, limitada a [0,9; 1,1].
// O OMBRO do desenho fica `queda` abaixo (inteira com o braço solto, nada com ele erguido) e `abre` para fora do ombro do
// jogo, no referencial do peito (o "ombro" do jogo
// está acima da articulação de verdade; tools/humano/encaixar.py encaixa a malha com as mesmas constantes, gravadas no
// repouso.json), e o COTOVELO do desenho sai de uma IK com esse ombro, a MÃO do jogo (as luvas na bola) e o lado da
// dobra do braço do jogo. O TORNOZELO do desenho fica `sobeTornozelo` acima do do jogo, ao longo da canela (o pé do
// Rocketbox gira 11,8 cm acima da sola; o do jogo apoiado, a 8 cm).
// A MÃO DE APOIO do carrinho deitado (item 77; render/apoio-mao.js): o punho desce até o chão (a IK refaz o cotovelo) e a
// palma vira para o chão — 70% da pronação vai no osso do ANTEBRAÇO (torção em volta do eixo dele, como o rádio sobre a
// ulna) e no punho fica a dobra (extensão) e o resto: girar a mão sozinha ~90° em volta do antebraço fazia o "embrulho de
// bala" da pele linear no punho (Kavan et al. 2007), e a pronação inteira no antebraço murchava o cotovelo (o ajudante
// dele leva metade: a seção a 86%; com 70%, cotovelo 92% e punho 95% — teste-carrinho P6).
// A POSE ESTENDIDA (Etapa 5.3d; js/pose-estendida.js): com os pontos da cabeça, o osso da cabeça gira sobre o pescoço pela
// guinada, a arfagem e a rolagem deles (os ângulos lidos da pose do JOGO e postos no pescoço do desenho, que a postura
// endireita) e o do pescoço leva a metade da guinada (a torção do pescoço dividida, sem o "papel de bala" na nuca); com os
// pontos das palmas, a mão gira em volta do antebraço até a normal da palma de lá, pelo peso deles (a distância à mão) — 70%
// da torção no osso do antebraço (a pronação, como na mão de apoio do carrinho). Sem os pontos (NaN), o desenho de sempre.
// Coordenadas do jogo: x = comprimento, z = largura, y para cima (as mesmas da pose).
import { pesoApoio, maoNoChao } from './apoio-mao.js';
import { angulosCabeca, cabecaEm, pesoPalma } from '../pose-estendida-contas.js';

export const JUNTAS_ESQ = [
  'pelve', 'lombar', 'peito', 'pescoco', 'cabeca',
  'ombroE', 'cotoveloE', 'maoE', 'ombroD', 'cotoveloD', 'maoD',
  'quadrilE', 'joelhoE', 'tornozeloE', 'pontaE',
  'quadrilD', 'joelhoD', 'tornozeloD', 'pontaD',
];
const JE = Object.fromEntries(JUNTAS_ESQ.map((n, i) => [n, i]));
const NJE = JUNTAS_ESQ.length;
/** [junta da origem, junta do eixo Y (null = o referencial do pai na junta)] — 19 principais + 6 ajudantes. */
export const OSSOS = [
  ['pelve', 'lombar'], ['lombar', 'peito'], ['peito', 'pescoco'], ['pescoco', 'cabeca'], ['cabeca', null],
  ['peito', 'ombroE'], ['ombroE', 'cotoveloE'], ['cotoveloE', 'maoE'], ['maoE', null],
  ['peito', 'ombroD'], ['ombroD', 'cotoveloD'], ['cotoveloD', 'maoD'], ['maoD', null],
  ['quadrilE', 'joelhoE'], ['joelhoE', 'tornozeloE'], ['tornozeloE', 'pontaE'],
  ['quadrilD', 'joelhoD'], ['joelhoD', 'tornozeloD'], ['tornozeloD', 'pontaD'],
  ['joelhoE', null], ['joelhoD', null], ['cotoveloE', null], ['cotoveloD', null], ['quadrilE', null], ['quadrilD', null],
];
export const NOMES_OSSOS = [
  'pelve', 'lombar', 'peito', 'pescoco', 'cabeca', 'claviculaE', 'bracoE', 'antebracoE', 'maoE',
  'claviculaD', 'bracoD', 'antebracoD', 'maoD', 'coxaE', 'canelaE', 'peE', 'coxaD', 'canelaD', 'peD',
  'ajJoelhoE', 'ajJoelhoD', 'ajCotoveloE', 'ajCotoveloD', 'ajQuadrilE', 'ajQuadrilD',
];
export const NOSSOS = OSSOS.length;
export const PAI = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 2, 9, 10, 11, 0, 13, 14, 0, 16, 17, 14, 17, 7, 11, 0, 0];
export const N_PRINC = 19;
/** Ajudante h (19 + h): [osso de cima, osso de baixo]. */
export const AJ_PAR = [[13, 14], [16, 17], [6, 7], [10, 11], [0, 13], [0, 16]];
// membros: [osso, pai, junta da dobra (torção) ou -1, junta da ponta da dobra ou -1]
const MEMBROS = [
  [5, 2, -1, -1], [6, 2, JE.cotoveloE, JE.maoE], [7, 6, -1, -1],
  [9, 2, -1, -1], [10, 2, JE.cotoveloD, JE.maoD], [11, 10, -1, -1],
  [13, 0, JE.joelhoE, JE.tornozeloE], [14, 13, -1, -1], [15, 14, -1, -1],
  [16, 0, JE.joelhoD, JE.tornozeloD], [17, 16, -1, -1], [18, 17, -1, -1],
];
const ESC_MIN = 0.9, ESC_MAX = 1.1;
/** Alguma largura do físico diferente de 1? */
const temLargura = a => { for (let i = 0; i < a.length; i++) if (a[i] !== 1) return true; return false; };
/**
 * O VOLUME NA DOBRA FORTE (Etapa 5.4, item 49 da FILA: "volume na dobra ≥ 80%", o joelho a 120° do chute): a pele linear
 * murcha a junta que dobra muito (o "efeito papel de bala": a seção perto do joelho guardava 77% da área a 120°). O ajudante de
 * meio giro de cada joelho e cotovelo (os ossos 19–22) cresce em volta da junta pela dobra: × (1 + `ganho` × suave(de, ate)),
 * de `de` (nada até lá: a corrida e o andar ficam como antes) a `ate` graus. A junta não sai do lugar (a escala é em volta
 * dela); só os vértices divididos entre os dois ossos da dobra (os do ajudante) incham.
 */
export const VOLUME_DOBRA = { de: 70, ate: 140, ganho: 0.10 };
const sq = Math.sqrt;

/**
 * repouso: o JSON de tools/humano/encaixar.py ({queda, abre, braco, antebraco, juntas: {nome: [x, y, z]}}), com as juntas
 * do JOGO em pé. Devolve {pele(pose, out, off), juntasDesenho(pose, out), mundo(pose, out), bind}.
 */
export function criarEsqueleto(repouso) {
  // as medidas do corpo de hoje; as de agora (o físico de cada jogador, render/fisico.js: × s, o fator da altura) em escalar()
  const QUEDA0 = repouso.queda, ABRE0 = repouso.abre, L10 = repouso.braco, L20 = repouso.antebraco;
  let QUEDA = QUEDA0, ABRE = ABRE0, L1 = L10, L2 = L20;
  const SOBE_TORN = repouso.sobeTornozelo ?? 0;
  const IA = new Int32Array(OSSOS.map(o => JE[o[0]]));
  const IB = new Int32Array(OSSOS.map(o => (o[1] ? JE[o[1]] : -1)));
  const rel = new Float64Array(NOSSOS * 9);      // rotação do filho no referencial do pai, no descanso (Rpᵀ·Rc)
  const compr = new Float64Array(NOSSOS);        // comprimento de cada osso no descanso (desenho)
  let temBind = false;
  const D = new Float64Array(NJE * 3);           // juntas do desenho do quadro
  const PG = new Float64Array(NJE * 3);          // as do JOGO do mesmo quadro (a torção da perna sai delas)
  const W = new Float64Array(NOSSOS * 12);       // matrizes de mundo do quadro
  const v = new Float64Array(3), u = new Float64Array(3), vg = new Float64Array(3), Rr = new Float64Array(9), Q = new Float64Array(9);
  const alvo = new Float64Array(3);
  const XQ = new Float64Array(3), XS = new Float64Array(3), XM = new Float64Array(3);
  const qa = new Float64Array(4), qb = new Float64Array(4);

  /** Juntas do desenho: a pose do jogo com o ombro descido/aberto no referencial do peito e o cotovelo pela IK. */
  function juntasDesenho(po, o) {
    for (let k = 0; k < NJE * 3; k++) { o[k] = po[k]; PG[k] = po[k]; }
    const p = JE.peito * 3, n = JE.pescoco * 3, e = JE.ombroE * 3, d = JE.ombroD * 3;
    let yx = po[n] - po[p], yy = po[n + 1] - po[p + 1], yz = po[n + 2] - po[p + 2];
    let l = sq(yx * yx + yy * yy + yz * yz) || 1e-9; yx /= l; yy /= l; yz /= l;
    let xx = po[d] - po[e], xy = po[d + 1] - po[e + 1], xz = po[d + 2] - po[e + 2];
    const dd = xx * yx + xy * yy + xz * yz; xx -= dd * yx; xy -= dd * yy; xz -= dd * yz;
    l = sq(xx * xx + xy * xy + xz * xz) || 1e-9; xx /= l; xy /= l; xz /= l;
    // a queda acompanha o braço: inteira com o braço solto (como no repouso), nenhuma com ele erguido — o ombro de
    // verdade sobe junto quando o braço sobe; com a queda fixa, a mão erguida ficava longe demais do ombro do desenho, o
    // cotovelo esticava e a torção do braço virava de uma vez
    const qe = QUEDA * elevacao(po, JE.ombroE, JE.cotoveloE, yx, yy, yz) / Q_REP, qd = QUEDA * elevacao(po, JE.ombroD, JE.cotoveloD, yx, yy, yz) / Q_REP;
    o[e] = po[e] - qe * yx - ABRE * xx; o[e + 1] = po[e + 1] - qe * yy - ABRE * xy; o[e + 2] = po[e + 2] - qe * yz - ABRE * xz;
    o[d] = po[d] - qd * yx + ABRE * xx; o[d + 1] = po[d + 1] - qd * yy + ABRE * xy; o[d + 2] = po[d + 2] - qd * yz + ABRE * xz;
    // o braço SOLTO e quase reto (andando, parado): a mão desce junto com o ombro o que falta para o cotovelo do desenho ficar
    // com a dobra do jogo (item 61, A1 da revisão: com o ombro descido e a mão do jogo no lugar, o cotovelo ficava a 48–63°
    // a passada inteira — o antebraço à frente, "segurando uma bandeja"). Com o braço erguido, dobrado ou nas mãos juntas
    // (a bola, o cartão, a cintura), a mão do jogo fica onde está
    maoSolta(po, o, JE.ombroE, JE.cotoveloE, JE.maoE, yx, yy, yz);
    maoSolta(po, o, JE.ombroD, JE.cotoveloD, JE.maoD, yx, yy, yz);
    // para trás do peito (Z = X × Y): o cotovelo de um braço solto aponta para trás
    const zx = xy * yz - xz * yy, zy = xz * yx - xx * yz, zz = xx * yy - xy * yx;
    ikBraco(po, o, JE.ombroE, JE.cotoveloE, JE.maoE, zx - 0.35 * xx, zy - 0.35 * xy, zz - 0.35 * xz);
    ikBraco(po, o, JE.ombroD, JE.cotoveloD, JE.maoD, zx + 0.35 * xx, zy + 0.35 * xy, zz + 0.35 * xz);
    // o tornozelo do desenho: preso ao PÉ (o pé do Rocketbox gira mais alto que o do jogo), no referencial do pé — eixo
    // tornozelo→ponta e "cima" = a canela sem a parte ao longo do pé; com o pé apoiado, ele não sai do lugar quando a
    // canela inclina (a sola fica no chão)
    for (let p = 0; p < 2; p++) {
      const a = (p ? JE.joelhoD : JE.joelhoE) * 3, t = (p ? JE.tornozeloD : JE.tornozeloE) * 3, q = (p ? JE.pontaD : JE.pontaE) * 3;
      if (!temPeRep) { o[t] = po[t]; o[t + 1] = po[t + 1]; o[t + 2] = po[t + 2]; continue; }
      basePe(po, a, t, q);
      const k = p * 3;
      o[t] = po[t] + PE_REP[k] * BP[0] + PE_REP[k + 1] * BP[3] + PE_REP[k + 2] * BP[6];
      o[t + 1] = po[t + 1] + PE_REP[k] * BP[1] + PE_REP[k + 1] * BP[4] + PE_REP[k + 2] * BP[7];
      o[t + 2] = po[t + 2] + PE_REP[k] * BP[2] + PE_REP[k + 1] * BP[5] + PE_REP[k + 2] * BP[8];
    }
    return o;
  }
  // referencial do pé em BP: [eixo f (tornozelo→ponta), cima c, lado l = f × c]. "Cima" = o do MUNDO sem a parte ao longo
  // do pé (o pé apoiado fica de sola no chão, qualquer que seja a inclinação da canela); com o pé quase vertical (a ponta
  // para baixo, no chute), mistura com a canela
  const BP = new Float64Array(9), PE_REP = new Float64Array(6);
  let temPeRep = false;
  let LC = 0.45, LK = 0.45; // coxa e canela do JOGO (do repouso; a postura do desenho refaz o joelho com elas)
  let LC0 = LC, LK0 = LK, ES = 1;
  /**
   * O físico do boneco (render/fisico.js; a pose já vem no corpo dele — ajustarPose): os comprimentos do desenho (o ombro, o
   * braço, a coxa e a canela) × s. Sem ele (ou s 1), os de hoje, bit a bit.
   */
  function escalar(corpo) {
    // (o da pose: deitado o fator volta a 1 — render/fisico.js ajustarPose)
    const s = corpo ? (corpo.sPose > 0 ? corpo.sPose : corpo.s > 0 ? corpo.s : 1) : 1;
    if (s === ES) return;
    ES = s;
    QUEDA = QUEDA0 * s; ABRE = ABRE0 * s; L1 = L10 * s; L2 = L20 * s; LC = LC0 * s; LK = LK0 * s;
  }
  function basePe(po, a, t, q) {
    let fx = po[q] - po[t], fy = po[q + 1] - po[t + 1], fz = po[q + 2] - po[t + 2];
    let l = sq(fx * fx + fy * fy + fz * fz) || 1e-9; fx /= l; fy /= l; fz /= l;
    let ux = -fy * fx, uy = 1 - fy * fy, uz = -fy * fz;
    let lu = sq(ux * ux + uy * uy + uz * uz) || 1e-9; ux /= lu; uy /= lu; uz /= lu;
    let cx = po[a] - po[t], cy = po[a + 1] - po[t + 1], cz = po[a + 2] - po[t + 2];
    const d = cx * fx + cy * fy + cz * fz; cx -= d * fx; cy -= d * fy; cz -= d * fz;
    l = sq(cx * cx + cy * cy + cz * cz) || 1e-9; cx /= l; cy /= l; cz /= l;
    const k = Math.min(1, Math.max(0, (Math.abs(fy) - 0.85) / 0.1));
    cx = ux * (1 - k) + cx * k; cy = uy * (1 - k) + cy * k; cz = uz * (1 - k) + cz * k;
    l = sq(cx * cx + cy * cy + cz * cz) || 1;
    BP[0] = fx; BP[1] = fy; BP[2] = fz; BP[3] = cx; BP[4] = cy; BP[5] = cz;
    BP[6] = fy * cz - fz * cy; BP[7] = fz * cx - fx * cz; BP[8] = fx * cy - fy * cx;
  }
  /** (1 − cos) ÷ 2 do braço do jogo com a coluna do peito: 1 com o braço para baixo, 0 com ele para cima. */
  function elevacao(po, io, ic, yx, yy, yz) {
    const a = io * 3, c = ic * 3;
    const bx = po[c] - po[a], by = po[c + 1] - po[a + 1], bz = po[c + 2] - po[a + 2];
    const l = sq(bx * bx + by * by + bz * bz) || 1e-9;
    return (1 - (bx * yx + by * yy + bz * yz) / l) / 2;
  }
  let Q_REP = 1;
  const DOBRA_MIN = 15; // ° — a dobra mínima do cotovelo do braço solto no desenho (maoSolta)
  /**
   * A mão do desenho do braço solto (juntasDesenho): o deslocamento do ombro (a queda e a abertura) também na mão, na fração
   * que leva a distância ombro → mão do desenho à do braço do corpo com a dobra do cotovelo do JOGO (L1, L2) — só com o braço
   * para baixo (elevação ≥ ~0,95) e o cotovelo do jogo até ~50° (nem a mão na cintura, nem a bola nas mãos, nem a corrida).
   */
  function maoSolta(po, o, io, ic, im, yx, yy, yz) {
    const a = io * 3, c = ic * 3, m = im * 3;
    const sv = (x0, x1, x) => { const t = Math.min(1, Math.max(0, (x - x0) / (x1 - x0))); return t * t * (3 - 2 * t); };
    const w = sv(0.93, 0.97, elevacao(po, io, ic, yx, yy, yz)) * (1 - sv(40, 60, angJunta(po, io, ic, im)));
    if (!(w > 0)) return;
    const dx = o[a] - po[a], dy = o[a + 1] - po[a + 1], dz = o[a + 2] - po[a + 2];
    const Ld = sq((po[m] - o[a]) ** 2 + (po[m + 1] - o[a + 1]) ** 2 + (po[m + 2] - o[a + 2]) ** 2);
    const Lg = sq((po[m] - po[a]) ** 2 + (po[m + 1] - po[a + 1]) ** 2 + (po[m + 2] - po[a + 2]) ** 2);
    // (a dobra do desenho nunca abaixo de DOBRA_MIN: com o braço quase reto, o lado da dobra — a torção do braço na pele —
    // fica mal definido e pula; o cotovelo de verdade anda a 10–20° na volta do balanço)
    const cb = Math.cos(Math.max(DOBRA_MIN, angJunta(po, io, ic, im)) * Math.PI / 180);
    const Lt = Math.min(sq(L1 * L1 + L2 * L2 + 2 * L1 * L2 * cb), L1 + L2);
    if (!(Lt > Ld) || !(Lg > Ld + 1e-6)) return;
    const f = w * Math.min(1, (Lt - Ld) / (Lg - Ld));
    o[m] = po[m] + dx * f; o[m + 1] = po[m + 1] + dy * f; o[m + 2] = po[m + 2] + dz * f;
  }
  /**
   * Cotovelo do desenho: IK de dois ossos (L1, L2) do ombro do desenho à mão do jogo. O lado da dobra é o do braço do jogo
   * (o cotovelo do jogo fora da reta ombro→mão do JOGO); com o braço do jogo quase reto (seno < 0,087 ≈ 5°), mistura com o
   * polo anatômico (ax, ay, az: para trás e um pouco para fora) até 20° — sem isso, com o braço reto, o lado da dobra
   * dependia só da diferença entre os dois ombros e virava de um quadro para o outro.
   */
  function ikBraco(po, o, io, ic, im, ax, ay, az) {
    const a = io * 3, c = ic * 3, m = im * 3;
    let ex = o[m] - o[a], ey = o[m + 1] - o[a + 1], ez = o[m + 2] - o[a + 2];
    const L = sq(ex * ex + ey * ey + ez * ez);
    if (L < 1e-6) return;
    ex /= L; ey /= L; ez /= L;
    if (L >= L1 + L2 - 1e-6) { // esticado: o cotovelo na reta (o braço estica até 1,1 pela escala)
      const f = L * L1 / (L1 + L2);
      o[c] = o[a] + ex * f; o[c + 1] = o[a + 1] + ey * f; o[c + 2] = o[a + 2] + ez * f;
      return;
    }
    const x = (L1 * L1 - L2 * L2 + L * L) / (2 * L);
    const y = sq(Math.max(L1 * L1 - x * x, 0));
    // a dobra do braço do jogo, no referencial do braço do jogo
    let gx = po[m] - po[a], gy = po[m + 1] - po[a + 1], gz = po[m + 2] - po[a + 2];
    const lg = sq(gx * gx + gy * gy + gz * gz) || 1e-9; gx /= lg; gy /= lg; gz /= lg;
    let px = po[c] - po[a], py = po[c + 1] - po[a + 1], pz = po[c + 2] - po[a + 2];
    let pe = px * gx + py * gy + pz * gz; px -= pe * gx; py -= pe * gy; pz -= pe * gz;
    let lp = sq(px * px + py * py + pz * pz);
    const sn = lp / L1;
    const w = Math.min(1, Math.max(0, (sn - 0.087) / (0.342 - 0.087)));
    if (lp > 1e-9) { px /= lp; py /= lp; pz /= lp; }
    px = px * w + ax * (1 - w); py = py * w + ay * (1 - w); pz = pz * w + az * (1 - w);
    pe = px * ex + py * ey + pz * ez; px -= pe * ex; py -= pe * ey; pz -= pe * ez;
    lp = sq(px * px + py * py + pz * pz);
    if (lp < 1e-9) { px = ax; py = ay; pz = az; pe = px * ex + py * ey + pz * ez; px -= pe * ex; py -= pe * ey; pz -= pe * ez; lp = sq(px * px + py * py + pz * pz) || 1; }
    px /= lp; py /= lp; pz /= lp;
    o[c] = o[a] + ex * x + px * y; o[c + 1] = o[a + 1] + ey * x + py * y; o[c + 2] = o[a + 2] + ez * x + pz * y;
  }

  /** Base com Y = eixo dado e X ≈ x dado (ortogonalizado); Z = X × Y. Escreve rotação + origem em o[ob..]. */
  function baseYX(yx, yy, yz, xx, xy, xz, o, ob, tx, ty, tz) {
    let l = sq(yx * yx + yy * yy + yz * yz) || 1e-9; yx /= l; yy /= l; yz /= l;
    const d = xx * yx + xy * yy + xz * yz; xx -= d * yx; xy -= d * yy; xz -= d * yz;
    l = sq(xx * xx + xy * xy + xz * xz) || 1e-9; xx /= l; xy /= l; xz /= l;
    const zx = xy * yz - xz * yy, zy = xz * yx - xx * yz, zz = xx * yy - xy * yx;
    o[ob] = xx; o[ob + 1] = yx; o[ob + 2] = zx; o[ob + 3] = tx;
    o[ob + 4] = xy; o[ob + 5] = yy; o[ob + 6] = zy; o[ob + 7] = ty;
    o[ob + 8] = xz; o[ob + 9] = yz; o[ob + 10] = zz; o[ob + 11] = tz;
  }
  const d3 = (po, a, b, out) => { out[0] = po[b * 3] - po[a * 3]; out[1] = po[b * 3 + 1] - po[a * 3 + 1]; out[2] = po[b * 3 + 2] - po[a * 3 + 2]; return out; };
  /** Menor arco que leva a (unitário) a b (unitário), como 3×3 por linhas (Rodrigues). */
  function arco(ax, ay, az, bx, by, bz, R) {
    const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
    const c = ax * bx + ay * by + az * bz;
    const k = 1 / (1 + Math.max(c, -0.999999));
    R[0] = c + cx * cx * k; R[1] = cx * cy * k - cz; R[2] = cx * cz * k + cy;
    R[3] = cy * cx * k + cz; R[4] = c + cy * cy * k; R[5] = cy * cz * k - cx;
    R[6] = cz * cx * k - cy; R[7] = cz * cy * k + cx; R[8] = c + cz * cz * k;
  }
  /** Tronco e cabeça pelas linhas do corpo. */
  function tronco(po, o) {
    d3(po, JE.quadrilE, JE.quadrilD, XQ); d3(po, JE.ombroE, JE.ombroD, XS);
    const lq = sq(XQ[0] * XQ[0] + XQ[1] * XQ[1] + XQ[2] * XQ[2]) || 1, ls = sq(XS[0] * XS[0] + XS[1] * XS[1] + XS[2] * XS[2]) || 1;
    for (let k = 0; k < 3; k++) { XQ[k] /= lq; XS[k] /= ls; XM[k] = XQ[k] + XS[k]; }
    const P = (a, b, X, ob, j) => { d3(po, a, b, v); baseYX(v[0], v[1], v[2], X[0], X[1], X[2], o, ob, po[j * 3], po[j * 3 + 1], po[j * 3 + 2]); };
    P(JE.pelve, JE.lombar, XQ, 0, JE.pelve);
    P(JE.lombar, JE.peito, XM, 12, JE.lombar);
    P(JE.peito, JE.pescoco, XS, 24, JE.peito);
    if (!OLHAR.ok) {
      P(JE.pescoco, JE.cabeca, XS, 36, JE.pescoco);
      P(JE.pescoco, JE.cabeca, XS, 48, JE.cabeca);
      return;
    }
    // o olhar (a pose estendida): o referencial do pescoço do desenho (X = os ombros sem a parte de Y; F = Y × X), a cabeça
    // pelos ângulos da pose do jogo (cabecaEm + a rolagem em volta da frente) e o pescoço com a metade da direita da cabeça
    d3(po, JE.pescoco, JE.cabeca, v);
    let l = sq(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1e-9; v[0] /= l; v[1] /= l; v[2] /= l;
    let xx = XS[0], xy = XS[1], xz = XS[2];
    const d = xx * v[0] + xy * v[1] + xz * v[2]; xx -= d * v[0]; xy -= d * v[1]; xz -= d * v[2];
    l = sq(xx * xx + xy * xy + xz * xz) || 1e-9; xx /= l; xy /= l; xz /= l;
    const fx = v[1] * xz - v[2] * xy, fy = v[2] * xx - v[0] * xz, fz = v[0] * xy - v[1] * xx;
    cabecaEm(OLHAR.a, OLHAR.e, xx, xy, xz, v[0], v[1], v[2], fx, fy, fz, CF, CU);
    if (OLHAR.r !== 0) {
      const c = Math.cos(OLHAR.r), s = Math.sin(OLHAR.r);
      const kx = CF[1] * CU[2] - CF[2] * CU[1], ky = CF[2] * CU[0] - CF[0] * CU[2], kz = CF[0] * CU[1] - CF[1] * CU[0];
      CU[0] = CU[0] * c + kx * s; CU[1] = CU[1] * c + ky * s; CU[2] = CU[2] * c + kz * s;
    }
    // a direita da cabeça: F × U
    const hx = CF[1] * CU[2] - CF[2] * CU[1], hy = CF[2] * CU[0] - CF[0] * CU[2], hz = CF[0] * CU[1] - CF[1] * CU[0];
    const ci = JE.cabeca * 3;
    baseYX(CU[0], CU[1], CU[2], hx, hy, hz, o, 48, po[ci], po[ci + 1], po[ci + 2]);
    P(JE.pescoco, JE.cabeca, XH(xx + hx, xy + hy, xz + hz), 36, JE.pescoco);
  }
  const CF = new Float64Array(3), CU = new Float64Array(3), XH3 = new Float64Array(3);
  const XH = (x, y, z) => { XH3[0] = x; XH3[1] = y; XH3[2] = z; return XH3; };
  /** O olhar da pose do jogo de agora (pele: angulosCabeca) e as palmas (pesoPalma). */
  const OLHAR = { ok: false, a: 0, e: 0, r: 0 }, _ang = new Float64Array(3);
  const PALMA_W = new Float64Array(2), PALMA_N = [new Float64Array(3), new Float64Array(3)];
  function lerExtras(po) {
    OLHAR.ok = angulosCabeca(po, _ang);
    if (OLHAR.ok) { OLHAR.a = _ang[0]; OLHAR.e = _ang[1]; OLHAR.r = _ang[2]; }
    PALMA_W[0] = pesoPalma(po, 0, PALMA_N[0]); PALMA_W[1] = pesoPalma(po, 1, PALMA_N[1]);
  }
  /**
   * A palma da mão `l` para a normal PALMA_N[l] (no mundo) com o peso PALMA_W[l]: a mão (a cópia do antebraço) gira em volta
   * do eixo do antebraço o ângulo que leva a normal da palma do descanso (PALMA_L, no osso da mão) à de lá (as duas sem a
   * parte ao longo do eixo); APOIO_PUNHO.torcao dele vai também no osso do antebraço (a pronação; o punho fica com o resto).
   */
  function torcerPalma(o, l) {
    const w = PALMA_W[l], n = PALMA_N[l], nl = PALMA_L[l];
    if (!(w > 0) || !nl) return;
    const b = (l ? 12 : 8) * 12, fa = (l ? 11 : 7) * 12;
    const yx = o[fa + 1], yy = o[fa + 5], yz = o[fa + 9];
    // a palma de agora (a do descanso no osso da mão) e a de lá, sem a parte do eixo
    let ax = o[b] * nl[0] + o[b + 1] * nl[1] + o[b + 2] * nl[2], ay = o[b + 4] * nl[0] + o[b + 5] * nl[1] + o[b + 6] * nl[2], az = o[b + 8] * nl[0] + o[b + 9] * nl[1] + o[b + 10] * nl[2];
    let d = ax * yx + ay * yy + az * yz; ax -= d * yx; ay -= d * yy; az -= d * yz;
    let bx = n[0], by = n[1], bz = n[2];
    d = bx * yx + by * yy + bz * yz; bx -= d * yx; by -= d * yy; bz -= d * yz;
    if (ax * ax + ay * ay + az * az < 1e-8 || bx * bx + by * by + bz * bz < 1e-8) return;
    const th = Math.atan2((ay * bz - az * by) * yx + (az * bx - ax * bz) * yy + (ax * by - ay * bx) * yz, ax * bx + ay * by + az * bz) * w;
    for (const [ob, k] of [[b, th], [fa, th * APOIO_PUNHO.torcao]]) {
      const c = Math.cos(k), s = Math.sin(k);
      for (let r = 0; r < 3; r++) {
        const X = o[ob + r * 4], Z = o[ob + r * 4 + 2];
        o[ob + r * 4] = X * c - Z * s; o[ob + r * 4 + 2] = X * s + Z * c;
      }
    }
  }
  const perna = b => b === 13 || b === 16;
  /**
   * Para onde vai o X (a dobradiça) do membro b: a normal do plano da dobra n = membro × segmento seguinte, com o sinal
   * natural; quase reto (seno < 0,087 ≈ 5°) mistura com a referência de reta — na perna, pé × membro; no braço, o X dado.
   * Tudo pelas juntas do JOGO (PG). O descanso usa a MESMA conta (torção zero no descanso por construção).
   */
  function alvoTorcao(po, b, jk, jt, rx, ry, rz) {
    // na perna, o plano da dobra e o pé saem das juntas do JOGO: com o tornozelo do desenho (preso ao pé), o joelho quase
    // reto do jogo podia parecer dobrado para a frente e a torção virava de um quadro para o outro
    if (perna(b)) po = PG;
    d3(po, IA[b], IB[b], vg);
    let l = sq(vg[0] * vg[0] + vg[1] * vg[1] + vg[2] * vg[2]) || 1e-9; vg[0] /= l; vg[1] /= l; vg[2] /= l;
    d3(po, jk, jt, u);
    l = sq(u[0] * u[0] + u[1] * u[1] + u[2] * u[2]) || 1e-9; u[0] /= l; u[1] /= l; u[2] /= l;
    let nx = vg[1] * u[2] - vg[2] * u[1], ny = vg[2] * u[0] - vg[0] * u[2], nz = vg[0] * u[1] - vg[1] * u[0];
    const sn = sq(nx * nx + ny * ny + nz * nz);
    const w = Math.min(1, Math.max(0, (sn - 0.087) / (0.342 - 0.087)));
    if (perna(b)) {
      const t = b === 13 ? JE.tornozeloE : JE.tornozeloD, pt = b === 13 ? JE.pontaE : JE.pontaD;
      const fx = po[pt * 3] - po[t * 3], fy = po[pt * 3 + 1] - po[t * 3 + 1], fz = po[pt * 3 + 2] - po[t * 3 + 2];
      const cx = fy * vg[2] - fz * vg[1], cy = fz * vg[0] - fx * vg[2], cz = fx * vg[1] - fy * vg[0];
      const lc = sq(cx * cx + cy * cy + cz * cz);
      if (lc > 1e-4) { rx = cx / lc; ry = cy / lc; rz = cz / lc; }
    }
    if (sn > 1e-9) { nx /= sn; ny /= sn; nz /= sn; }
    alvo[0] = nx * w + rx * (1 - w); alvo[1] = ny * w + ry * (1 - w); alvo[2] = nz * w + rz * (1 - w);
  }
  /** Membro b: balanço a partir do pai (+ torção pela dobra). */
  function membro(po, o, b, p, jk, jt) {
    const ip = p * 12, ir = b * 9;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++)
      Rr[r * 3 + c] = o[ip + r * 4] * rel[ir + c] + o[ip + r * 4 + 1] * rel[ir + 3 + c] + o[ip + r * 4 + 2] * rel[ir + 6 + c];
    d3(po, IA[b], IB[b], v);
    const l = sq(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1e-9; v[0] /= l; v[1] /= l; v[2] /= l;
    arco(Rr[1], Rr[4], Rr[7], v[0], v[1], v[2], Q);
    const ob = b * 12;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++)
      o[ob + r * 4 + c] = Q[r * 3] * Rr[c] + Q[r * 3 + 1] * Rr[3 + c] + Q[r * 3 + 2] * Rr[6 + c];
    if (jk >= 0) {
      alvoTorcao(po, b, jk, jt, o[ob], o[ob + 4], o[ob + 8]);
      const Xx = o[ob], Xy = o[ob + 4], Xz = o[ob + 8], Zx = o[ob + 2], Zy = o[ob + 6], Zz = o[ob + 10];
      const th = Math.atan2(alvo[0] * Zx + alvo[1] * Zy + alvo[2] * Zz, alvo[0] * Xx + alvo[1] * Xy + alvo[2] * Xz);
      const c = Math.cos(th), s = Math.sin(th);
      o[ob] = Xx * c + Zx * s; o[ob + 4] = Xy * c + Zy * s; o[ob + 8] = Xz * c + Zz * s;
      o[ob + 2] = Zx * c - Xx * s; o[ob + 6] = Zy * c - Xy * s; o[ob + 10] = Zz * c - Xz * s;
    }
    o[ob + 3] = po[IA[b] * 3]; o[ob + 7] = po[IA[b] * 3 + 1]; o[ob + 11] = po[IA[b] * 3 + 2];
  }
  function copiarNaJunta(po, o, b, de) {
    const ob = b * 12, os = de * 12;
    for (let k = 0; k < 12; k++) o[ob + k] = o[os + k];
    o[ob + 3] = po[IA[b] * 3]; o[ob + 7] = po[IA[b] * 3 + 1]; o[ob + 11] = po[IA[b] * 3 + 2];
  }
  /** Matrizes de mundo (rígidas, sem a escala) dos 19 ossos principais a partir das juntas do DESENHO po. */
  function mundoDesenho(po, o) {
    tronco(po, o);
    for (let i = 0; i < MEMBROS.length; i++) {
      const b = MEMBROS[i][0], p = MEMBROS[i][1], jk = MEMBROS[i][2], jt = MEMBROS[i][3];
      if (!temBind) {
        d3(po, IA[b], IB[b], v);
        const l = sq(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1e-9; v[0] /= l; v[1] /= l; v[2] /= l;
        let rx = o[p * 12], ry = o[p * 12 + 4], rz = o[p * 12 + 8];
        if (jk >= 0) { alvoTorcao(po, b, jk, jt, rx, ry, rz); rx = alvo[0]; ry = alvo[1]; rz = alvo[2]; }
        baseYX(v[0], v[1], v[2], rx, ry, rz, o, b * 12, po[IA[b] * 3], po[IA[b] * 3 + 1], po[IA[b] * 3 + 2]);
      } else membro(po, o, b, p, jk, jt);
    }
    // o pé: eixo tornozelo do desenho → ponta e o lado pelo referencial BP (sola no chão), não pelo balanço da canela (que
    // trazia a torção da perna para o pé e enterrava a borda da sola)
    for (let p = 0; p < 2; p++) {
      const b = p ? 18 : 15, a = (p ? JE.joelhoD : JE.joelhoE) * 3, t = (p ? JE.tornozeloD : JE.tornozeloE) * 3, q = (p ? JE.pontaD : JE.pontaE) * 3;
      basePe(po, a, t, q);
      baseYX(BP[0], BP[1], BP[2], -BP[6], -BP[7], -BP[8], o, b * 12, po[t], po[t + 1], po[t + 2]);
    }
    copiarNaJunta(po, o, 8, 7); copiarNaJunta(po, o, 12, 11);
    // a palma da pose estendida (antes da mão de apoio do carrinho, que manda quando age)
    if (temBind) for (let l = 0; l < 2; l++) if (PALMA_W[l] > 0) torcerPalma(o, l);
    for (let l = 0; l < 2; l++) if (WAP[l] > 0 && PALMA_L[l]) palmaNoChao(po, o, l, WAP[l]);
    return o;
  }
  // ---- a mão de apoio (item 77): o peso de cada lado (da última postura), a normal da palma no referencial do osso da mão
  const APOIO_PUNHO = { alvo: 0.04, torcao: 0.7 };
  const WAP = new Float64Array(2);
  const PALMA_L = [null, null];
  const R3 = new Float64Array(9), RT = new Float64Array(9), RH = new Float64Array(9), qh = new Float64Array(4), qt = new Float64Array(4);
  /** 3×3 por linhas da rotação de o[ob..] (3×4). */
  const rot = (o, ob, R) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) R[r * 3 + c] = o[ob + r * 4 + c]; return R; };
  function quat3(R, q) {
    const m00 = R[0], m01 = R[1], m02 = R[2], m10 = R[3], m11 = R[4], m12 = R[5], m20 = R[6], m21 = R[7], m22 = R[8];
    const tr = m00 + m11 + m22;
    if (tr > 0) { const s = sq(tr + 1) * 2; q[3] = 0.25 * s; q[0] = (m21 - m12) / s; q[1] = (m02 - m20) / s; q[2] = (m10 - m01) / s; }
    else if (m00 > m11 && m00 > m22) { const s = sq(1 + m00 - m11 - m22) * 2; q[3] = (m21 - m12) / s; q[0] = 0.25 * s; q[1] = (m01 + m10) / s; q[2] = (m02 + m20) / s; }
    else if (m11 > m22) { const s = sq(1 + m11 - m00 - m22) * 2; q[3] = (m02 - m20) / s; q[0] = (m01 + m10) / s; q[1] = 0.25 * s; q[2] = (m12 + m21) / s; }
    else { const s = sq(1 + m22 - m00 - m11) * 2; q[3] = (m10 - m01) / s; q[0] = (m02 + m20) / s; q[1] = (m12 + m21) / s; q[2] = 0.25 * s; }
  }
  function mat3(q, R) {
    const x = q[0], y = q[1], z = q[2], w = q[3];
    R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - w * z); R[2] = 2 * (x * z + w * y);
    R[3] = 2 * (x * y + w * z); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - w * x);
    R[6] = 2 * (x * z - w * y); R[7] = 2 * (y * z + w * x); R[8] = 1 - 2 * (x * x + y * y);
  }
  /**
   * A palma da mão `l` no chão com o peso w: a mão (osso 8/12, até aqui a cópia do antebraço) vai, pelo nlerp, à rotação que
   * leva a normal da palma a −Y e o eixo da mão à direção do antebraço no chão (os dedos para fora, como na mão espalmada
   * do apoio); a torção dessa rotação em volta do eixo do antebraço passa ao osso do antebraço (a pronação, a fração
   * APOIO_PUNHO.torcao) e no punho fica a dobra com o resto.
   */
  function palmaNoChao(D, o, l, w) {
    const b = l ? 12 : 8, fa = l ? 11 : 7, jc = (l ? JE.cotoveloD : JE.cotoveloE) * 3, jm = (l ? JE.maoD : JE.maoE) * 3;
    const n = PALMA_L[l];
    // o eixo da mão no osso (Y) sem a parte da normal; o terceiro eixo
    let yx = -n[1] * n[0], yy = 1 - n[1] * n[1], yz = -n[1] * n[2];
    let ly = sq(yx * yx + yy * yy + yz * yz) || 1e-9; yx /= ly; yy /= ly; yz /= ly;
    const cx = n[1] * yz - n[2] * yy, cy = n[2] * yx - n[0] * yz, cz = n[0] * yy - n[1] * yx;
    // no mundo: N = −Y, F = o antebraço desenhado no chão (sem o y), C = N × F
    let fx = D[jm] - D[jc], fz = D[jm + 2] - D[jc + 2];
    let lf = sq(fx * fx + fz * fz);
    if (lf < 1e-6) { rot(o, b * 12, R3); fx = R3[1]; fz = R3[7]; lf = sq(fx * fx + fz * fz) || 1; }
    fx /= lf; fz /= lf;
    const Cx = -fz, Cy = 0, Cz = fx; // (0, −1, 0) × (fx, 0, fz)
    // RT = [N F C] [n y c]ᵀ
    for (let r = 0; r < 3; r++) {
      const Nr = r === 1 ? -1 : 0, Fr = r === 0 ? fx : r === 2 ? fz : 0, Kr = r === 0 ? Cx : r === 1 ? Cy : Cz;
      RT[r * 3] = Nr * n[0] + Fr * yx + Kr * cx;
      RT[r * 3 + 1] = Nr * n[1] + Fr * yy + Kr * cy;
      RT[r * 3 + 2] = Nr * n[2] + Fr * yz + Kr * cz;
    }
    quat3(rot(o, b * 12, R3), qh); quat3(RT, qt);
    const sg = qh[0] * qt[0] + qh[1] * qt[1] + qh[2] * qt[2] + qh[3] * qt[3] < 0 ? -1 : 1;
    for (let k = 0; k < 4; k++) qh[k] += (sg * qt[k] - qh[k]) * w;
    const lq = sq(qh[0] * qh[0] + qh[1] * qh[1] + qh[2] * qh[2] + qh[3] * qh[3]) || 1;
    for (let k = 0; k < 4; k++) qh[k] /= lq;
    mat3(qh, RH);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[b * 12 + r * 4 + c] = RH[r * 3 + c];
    // a torção da mão em volta do eixo (Y) do antebraço: Δ = Rfaᵀ · RH; o ângulo da parte em volta de Y vai ao antebraço
    rot(o, fa * 12, R3);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) RT[r * 3 + c] = R3[r] * RH[c] + R3[3 + r] * RH[3 + c] + R3[6 + r] * RH[6 + c];
    quat3(RT, qt);
    let th = 2 * Math.atan2(qt[1], qt[3]);
    if (th > Math.PI) th -= 2 * Math.PI; else if (th < -Math.PI) th += 2 * Math.PI;
    th *= APOIO_PUNHO.torcao;
    const c = Math.cos(th), s = Math.sin(th), ob = fa * 12;
    for (let r = 0; r < 3; r++) {
      const X = o[ob + r * 4], Z = o[ob + r * 4 + 2];
      o[ob + r * 4] = X * c - Z * s; o[ob + r * 4 + 2] = X * s + Z * c;
    }
  }
  function quat(o, i, q) {
    const m00 = o[i], m01 = o[i + 1], m02 = o[i + 2], m10 = o[i + 4], m11 = o[i + 5], m12 = o[i + 6], m20 = o[i + 8], m21 = o[i + 9], m22 = o[i + 10];
    const tr = m00 + m11 + m22;
    if (tr > 0) { const s = sq(tr + 1) * 2; q[3] = 0.25 * s; q[0] = (m21 - m12) / s; q[1] = (m02 - m20) / s; q[2] = (m10 - m01) / s; }
    else if (m00 > m11 && m00 > m22) { const s = sq(1 + m00 - m11 - m22) * 2; q[3] = (m21 - m12) / s; q[0] = 0.25 * s; q[1] = (m01 + m10) / s; q[2] = (m02 + m20) / s; }
    else if (m11 > m22) { const s = sq(1 + m11 - m00 - m22) * 2; q[3] = (m02 - m20) / s; q[0] = (m01 + m10) / s; q[1] = 0.25 * s; q[2] = (m12 + m21) / s; }
    else { const s = sq(1 + m22 - m00 - m11) * 2; q[3] = (m10 - m01) / s; q[0] = (m02 + m20) / s; q[1] = (m12 + m21) / s; q[2] = 0.25 * s; }
  }
  /** Rotação do meio caminho (nlerp) entre as rotações 3×3 de o[a..] e o[b..] (sem escala), escrita em o[ob..]. */
  function meio(o, a, b, ob) {
    quat(o, a, qa); quat(o, b, qb);
    const sg = qa[0] * qb[0] + qa[1] * qb[1] + qa[2] * qb[2] + qa[3] * qb[3] < 0 ? -1 : 1;
    let x = qa[0] + sg * qb[0], y = qa[1] + sg * qb[1], z = qa[2] + sg * qb[2], w = qa[3] + sg * qb[3];
    const l = sq(x * x + y * y + z * z + w * w) || 1; x /= l; y /= l; z /= l; w /= l;
    o[ob] = 1 - 2 * (y * y + z * z); o[ob + 1] = 2 * (x * y - w * z); o[ob + 2] = 2 * (x * z + w * y);
    o[ob + 4] = 2 * (x * y + w * z); o[ob + 5] = 1 - 2 * (x * x + z * z); o[ob + 6] = 2 * (y * z - w * x);
    o[ob + 8] = 2 * (x * z - w * y); o[ob + 9] = 2 * (y * z + w * x); o[ob + 10] = 1 - 2 * (x * x + y * y);
  }

  // ---- descanso: as juntas do jogo em pé → as do desenho → matrizes de mundo e as inversas
  const R0 = new Float64Array(NJE * 3);
  JUNTAS_ESQ.forEach((n, i) => { const p = repouso.juntas[n]; R0[i * 3] = p[0]; R0[i * 3 + 1] = p[1]; R0[i * 3 + 2] = p[2]; });
  // o tornozelo do desenho no descanso: SOBE_TORN acima do do jogo, ao longo da canela (como tools/humano/encaixar.py); o
  // deslocamento guardado no referencial do pé (PE_REP), que acompanha o pé em toda pose
  for (let p = 0; p < 2; p++) {
    const a = (p ? JE.joelhoD : JE.joelhoE) * 3, t = (p ? JE.tornozeloD : JE.tornozeloE) * 3, q = (p ? JE.pontaD : JE.pontaE) * 3;
    let dx = R0[a] - R0[t], dy = R0[a + 1] - R0[t + 1], dz = R0[a + 2] - R0[t + 2];
    const l = sq(dx * dx + dy * dy + dz * dz) || 1e-9; dx *= SOBE_TORN / l; dy *= SOBE_TORN / l; dz *= SOBE_TORN / l;
    basePe(R0, a, t, q);
    PE_REP[p * 3] = dx * BP[0] + dy * BP[1] + dz * BP[2];
    PE_REP[p * 3 + 1] = dx * BP[3] + dy * BP[4] + dz * BP[5];
    PE_REP[p * 3 + 2] = dx * BP[6] + dy * BP[7] + dz * BP[8];
  }
  temPeRep = true;
  LC = sq((R0[JE.joelhoE * 3] - R0[JE.quadrilE * 3]) ** 2 + (R0[JE.joelhoE * 3 + 1] - R0[JE.quadrilE * 3 + 1]) ** 2 + (R0[JE.joelhoE * 3 + 2] - R0[JE.quadrilE * 3 + 2]) ** 2);
  LK = sq((R0[JE.tornozeloE * 3] - R0[JE.joelhoE * 3]) ** 2 + (R0[JE.tornozeloE * 3 + 1] - R0[JE.joelhoE * 3 + 1]) ** 2 + (R0[JE.tornozeloE * 3 + 2] - R0[JE.joelhoE * 3 + 2]) ** 2);
  LC0 = LC; LK0 = LK;
  {
    const p = JE.peito * 3, n = JE.pescoco * 3;
    let yx = R0[n] - R0[p], yy = R0[n + 1] - R0[p + 1], yz = R0[n + 2] - R0[p + 2];
    const l = sq(yx * yx + yy * yy + yz * yz) || 1;
    Q_REP = elevacao(R0, JE.ombroE, JE.cotoveloE, yx / l, yy / l, yz / l);
  }
  const D0 = juntasDesenho(R0, new Float64Array(NJE * 3));
  const W0 = mundoDesenho(D0, new Float64Array(NOSSOS * 12));
  // a normal da palma (corpo-dados.js, do descanso) no referencial do osso da mão: nₗ = R₀ᵀ n
  for (let l = 0; l < 2; l++) {
    const n = repouso.palma?.[l ? 'D' : 'E'];
    if (!n) continue;
    const ob = (l ? 12 : 8) * 12, v3 = [0, 0, 0];
    for (let k = 0; k < 3; k++) v3[k] = W0[ob + k] * n[0] + W0[ob + 4 + k] * n[1] + W0[ob + 8 + k] * n[2];
    const lv = sq(v3[0] * v3[0] + v3[1] * v3[1] + v3[2] * v3[2]) || 1;
    PALMA_L[l] = [v3[0] / lv, v3[1] / lv, v3[2] / lv];
  }
  for (let i = 0; i < MEMBROS.length; i++) {
    const b = MEMBROS[i][0], p = MEMBROS[i][1];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      let s = 0;
      for (let k = 0; k < 3; k++) s += W0[p * 12 + k * 4 + r] * W0[b * 12 + k * 4 + c]; // Rpᵀ · Rc
      rel[b * 9 + r * 3 + c] = s;
    }
  }
  for (let b = 0; b < NOSSOS; b++) {
    if (IB[b] < 0) { compr[b] = 0; continue; }
    const a = IA[b] * 3, c = IB[b] * 3;
    compr[b] = sq((D0[c] - D0[a]) ** 2 + (D0[c + 1] - D0[a + 1]) ** 2 + (D0[c + 2] - D0[a + 2]) ** 2);
  }
  temBind = true;
  // os ajudantes no descanso: a orientação do osso de cima, na junta (servem só para a inversa: a pele deles é montada)
  for (let h = 0; h < AJ_PAR.length; h++) copiarNaJunta(D0, W0, N_PRINC + h, AJ_PAR[h][0]);
  const INV = inverterRigidas(W0, NOSSOS);

  // ---- POSTURA (dono, 22/10: "os jogadores parecem meio curvados, estranhos"): a pose do jogo dobra o joelho ~42° mesmo
  // parado (a altura do quadril é da simulação: anim.js, sim.js alturaQuadril — não dá para mexer sem mudar o hash), o
  // tronco vai a ~22° correndo e a cabeça cai ~30°. Só no DESENHO, antes das juntas do desenho:
  //  - joelho: o quadril e tudo acima sobem até POSTURA.sobe, com os PÉS NO LUGAR (a IK refaz o joelho; nenhum joelho
  //    passa de flexMin), inteiro até vJoelho[0] e nada a partir de vJoelho[1] (a corrida fica como a do jogo);
  //  - tronco: a inclinação acima de inclMin cai 60% (gira em volta da pelve; 55% até o D6, que tem mais arrancadas
  //    na recomposição: a mediana correndo ia a 17,2°);
  //  - cabeça: o que ela cai à frente do tronco acima de cabecaMax cai a metade (gira em volta do pescoço);
  //  - nada no ar (pulo do cabeceio, mergulho: o tornozelo mais baixo acima de ar[0]..ar[1]), deitado (tronco acima de
  //    inclMax) nem ajoelhado (joelho a < 0,3 m do chão ou dobrado > 65–85°); com as duas mãos juntas (a bola nas mãos
  //    do goleiro e do lateral) elas ficam onde o jogo as põe; o goleiro com peso menor (a base de espera dele é dobrada
  //    de verdade).
  // Contínua em tudo (mínimo e misturas de funções contínuas): nenhum salto novo (teste-ossos O2 e O7).
  const POSTURA = { sobe: 0.065, flexMin: 10, vJoelho: [2.4, 5.6], inclMin: 9, inclK: 0.6, inclMax: [32, 48], cabecaMax: 17, cabecaK: 0.6, ar: [0.13, 0.22] };
  // as mãos à parte (a IK do braço do desenho vai até a mão do jogo): com as duas juntas — a bola nas mãos do goleiro e
  // do lateral — elas não saem do lugar
  const ACIMA = ['pelve', 'lombar', 'peito', 'pescoco', 'cabeca', 'ombroE', 'cotoveloE', 'ombroD', 'cotoveloD', 'quadrilE', 'quadrilD'].map(n => JE[n]);
  const TRONCO = ['lombar', 'peito', 'pescoco', 'cabeca', 'ombroE', 'cotoveloE', 'ombroD', 'cotoveloD'].map(n => JE[n]);
  const MAOS = [[JE.ombroE, JE.maoE], [JE.ombroD, JE.maoD]];
  const PM = new Float64Array(6), WM = new Float64Array(2);
  const MAOS_JUNTAS = [0.3, 0.45]; // distância entre as mãos (m): até a 1ª, segurando; a partir da 2ª, soltas
  const PS = new Float64Array(NJE * 3);
  const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  /** Dobra (°) na junta b entre a→b e b→c (0 = reta). */
  function angJunta(po, a, b, c) {
    const ux = po[b * 3] - po[a * 3], uy = po[b * 3 + 1] - po[a * 3 + 1], uz = po[b * 3 + 2] - po[a * 3 + 2];
    const wx = po[c * 3] - po[b * 3], wy = po[c * 3 + 1] - po[b * 3 + 1], wz = po[c * 3 + 2] - po[b * 3 + 2];
    const l = sq((ux * ux + uy * uy + uz * uz) * (wx * wx + wy * wy + wz * wz)) || 1e-9;
    return Math.acos(Math.max(-1, Math.min(1, (ux * wx + uy * wy + uz * wz) / l))) * 180 / Math.PI;
  }
  /** Gira o ponto j de o em volta de c (eixo unitário k) por th. */
  function girar(o, j, cx, cy, cz, kx, ky, kz, th) {
    const i = j * 3, x = o[i] - cx, y = o[i + 1] - cy, z = o[i + 2] - cz;
    const c = Math.cos(th), s = Math.sin(th), d = kx * x + ky * y + kz * z;
    o[i] = cx + x * c + (ky * z - kz * y) * s + kx * d * (1 - c);
    o[i + 1] = cy + y * c + (kz * x - kx * z) * s + ky * d * (1 - c);
    o[i + 2] = cz + z * c + (kx * y - ky * x) * s + kz * d * (1 - c);
  }
  /** Joelho por IK (LC, LK) do quadril ao tornozelo, dobrando para o lado do joelho de antes (po). */
  function ikJoelho(o, po, ih, ij, it) {
    const h = ih * 3, k = ij * 3, t = it * 3;
    let ex = o[t] - o[h], ey = o[t + 1] - o[h + 1], ez = o[t + 2] - o[h + 2];
    const L = sq(ex * ex + ey * ey + ez * ez) || 1e-9; ex /= L; ey /= L; ez /= L;
    const Lc = Math.min(L, LC + LK - 1e-6);
    const x = (LC * LC - LK * LK + Lc * Lc) / (2 * Lc), y = sq(Math.max(LC * LC - x * x, 0));
    let px = po[k] - po[h], py = po[k + 1] - po[h + 1], pz = po[k + 2] - po[h + 2];
    const pe = px * ex + py * ey + pz * ez; px -= pe * ex; py -= pe * ey; pz -= pe * ez;
    const lp = sq(px * px + py * py + pz * pz);
    if (lp < 1e-9) return; // perna do jogo reta: o joelho fica onde estava (já reto)
    px /= lp; py /= lp; pz /= lp;
    o[k] = o[h] + ex * x + px * y; o[k + 1] = o[h + 1] + ey * x + py * y; o[k + 2] = o[h + 2] + ez * x + pz * y;
  }
  /**
   * A pose po com a postura corrigida, em o. v: velocidade do boneco (m/s); peso: 0–1 (0 = como a do jogo). Por cima, a
   * mão de apoio do carrinho deitado (item 77): o punho no chão (render/apoio-mao.js); o peso de cada lado fica para a palma
   * (mundoDesenho).
   */
  function postura(po, v, peso, o, corpo = null) {
    escalar(corpo);
    posturaCorpo(po, v, peso, o);
    WAP[0] = WAP[1] = 0;
    if (peso > 0) for (let l = 0; l < 2; l++) {
      const w = pesoApoio(po, l);
      WAP[l] = w;
      if (w > 0) maoNoChao(o, o, l, w, APOIO_PUNHO.alvo);
    }
    return o;
  }
  function posturaCorpo(po, v, peso, o) {
    for (let k = 0; k < NJE * 3; k++) o[k] = po[k];
    if (!(peso > 0)) return o;
    const yMin = Math.min(po[JE.tornozeloE * 3 + 1], po[JE.tornozeloD * 3 + 1]);
    const w = peso * (1 - suave(POSTURA.ar[0], POSTURA.ar[1], yMin));
    if (w <= 0) return o;
    // as mãos vão junto com o corpo (o braço inteiro se move rígido: a IK do braço não muda); com as DUAS mãos juntas
    // (segurando a bola: goleiro, lateral) elas ficam onde o jogo as pôs
    const me = JE.maoE * 3, md = JE.maoD * 3;
    const juntas = 1 - suave(MAOS_JUNTAS[0], MAOS_JUNTAS[1], sq((po[me] - po[md]) ** 2 + (po[me + 1] - po[md + 1]) ** 2 + (po[me + 2] - po[md + 2]) ** 2));
    for (let i = 0; i < 2; i++) {
      const m3 = MAOS[i][1] * 3;
      WM[i] = 1 - juntas;
      PM[i * 3] = po[m3]; PM[i * 3 + 1] = po[m3 + 1]; PM[i * 3 + 2] = po[m3 + 2];
    }
    // ajoelhado, deitado, carrinho: nada (o joelho no chão não pode subir; o tronco deitado não "endireita"). No carrinho
    // (carrinho.js; a pose copia as pernas do quadro) a perna dobrada passa de 85° ou o joelho fica a ≤ 0,22 m do chão de
    // ~0,15 s depois do aperto até os últimos ~0,1 s do levantar, e os dois portões abaixo zeram; nas pontas, quase de pé, a
    // postura age como na pose de sempre (teste-carrinho P3)
    const flexMax = Math.max(angJunta(po, JE.quadrilE, JE.joelhoE, JE.tornozeloE), angJunta(po, JE.quadrilD, JE.joelhoD, JE.tornozeloD));
    const joelhoChao = Math.min(po[JE.joelhoE * 3 + 1], po[JE.joelhoD * 3 + 1]);
    // 1) joelho: sobe o quadril com os pés no lugar
    const wk = w * (1 - suave(POSTURA.vJoelho[0], POSTURA.vJoelho[1], Number.isFinite(v) ? v : 1.5))
      * (1 - suave(65, 85, flexMax)) * suave(0.22, 0.32, joelhoChao);
    if (wk > 0) {
      const f = POSTURA.flexMin * Math.PI / 180;
      const dmax = sq(LC * LC + LK * LK + 2 * LC * LK * Math.cos(f));
      let d = POSTURA.sobe * wk;
      for (const [ih, it] of [[JE.quadrilE, JE.tornozeloE], [JE.quadrilD, JE.tornozeloD]]) {
        const h = ih * 3, t = it * 3;
        const h2 = (po[h] - po[t]) ** 2 + (po[h + 2] - po[t + 2]) ** 2, dy = po[h + 1] - po[t + 1];
        d = Math.min(d, dmax * dmax > h2 ? sq(dmax * dmax - h2) - dy : 0);
      }
      if (d > 1e-5) {
        for (const j of ACIMA) o[j * 3 + 1] += d;
        PM[1] += d * WM[0]; PM[4] += d * WM[1];
        ikJoelho(o, po, JE.quadrilE, JE.joelhoE, JE.tornozeloE);
        ikJoelho(o, po, JE.quadrilD, JE.joelhoD, JE.tornozeloD);
      }
    }
    // 2) tronco: a inclinação acima de inclMin cai pela metade (eixo horizontal ⟂ à inclinação, na pelve)
    const p = JE.pelve * 3, n = JE.pescoco * 3;
    let tx = o[n] - o[p], ty = o[n + 1] - o[p + 1], tz = o[n + 2] - o[p + 2];
    let lt = sq(tx * tx + ty * ty + tz * tz) || 1e-9;
    const incl = Math.acos(Math.max(-1, Math.min(1, ty / lt))) * 180 / Math.PI;
    if (incl > POSTURA.inclMin) {
      let kx = tz, kz = -tx; const lk = sq(kx * kx + kz * kz); // cima × inclinação = (tz, 0, −tx)
      if (lk > 1e-6) {
        kx /= lk; kz /= lk;
        // deitado (mergulho, queda, carrinho — os mesmos portões do passo 1) ou ajoelhado: nada. A cabeça do carrinho já vem
        // a ≤ 16° da linha do tronco (anim.js poseCarrinho): o passo 3, abaixo, não age nele
        const wt = w * (1 - suave(POSTURA.inclMax[0], POSTURA.inclMax[1], incl)) * (1 - suave(65, 85, flexMax)) * suave(0.22, 0.32, joelhoChao);
        const th = -(incl - POSTURA.inclMin) * POSTURA.inclK * wt * Math.PI / 180;
        if (th !== 0) {
          for (const j of TRONCO) girar(o, j, o[p], o[p + 1], o[p + 2], kx, 0, kz, th);
          for (let i = 0; i < 2; i++) if (WM[i] > 0) girar(PM, i, o[p], o[p + 1], o[p + 2], kx, 0, kz, th * WM[i]);
        }
      }
    }
    for (let i = 0; i < 2; i++) { const m3 = MAOS[i][1] * 3; o[m3] = PM[i * 3]; o[m3 + 1] = PM[i * 3 + 1]; o[m3 + 2] = PM[i * 3 + 2]; }
    // 3) cabeça: o que cai à frente do tronco (peito → pescoço) acima de cabecaMax cai pela metade, no pescoço
    const c = JE.cabeca * 3, ch = JE.peito * 3;
    tx = o[n] - o[ch]; ty = o[n + 1] - o[ch + 1]; tz = o[n + 2] - o[ch + 2]; lt = sq(tx * tx + ty * ty + tz * tz) || 1e-9;
    let hx = o[c] - o[n], hy = o[c + 1] - o[n + 1], hz = o[c + 2] - o[n + 2];
    const lh = sq(hx * hx + hy * hy + hz * hz) || 1e-9;
    const ang = Math.acos(Math.max(-1, Math.min(1, (tx * hx + ty * hy + tz * hz) / (lt * lh)))) * 180 / Math.PI;
    if (ang > POSTURA.cabecaMax) {
      let kx = ty * hz - tz * hy, ky = tz * hx - tx * hz, kz = tx * hy - ty * hx;
      const lk = sq(kx * kx + ky * ky + kz * kz);
      if (lk > 1e-9) {
        kx /= lk; ky /= lk; kz /= lk;
        girar(o, JE.cabeca, o[n], o[n + 1], o[n + 2], kx, ky, kz, -(ang - POSTURA.cabecaMax) * POSTURA.cabecaK * w * Math.PI / 180);
      }
    }
    return o;
  }

  /**
   * Matrizes de PELE (S = W × inversa do descanso) dos 25 ossos da pose po (as 19 juntas do jogo, Float32Array como a
   * do anim.js), escritas em out (Float32Array ou Float64Array) a partir de off: 12 floats por osso (3×4 por linhas).
   * v: a velocidade do boneco (m/s; sem ela, 1,5 = andando); peso 0–1 da postura do desenho (0 = a pose do jogo).
   */
  function pele(po, out, off = 0, v = 1.5, peso = 1, corpo = null) {
    lerExtras(po);
    postura(po, v, peso, PS, corpo);
    juntasDesenho(PS, D);
    mundoDesenho(D, W);
    // escala ao longo do eixo Y de cada osso com eixo
    for (let b = 0; b < N_PRINC; b++) {
      if (IB[b] < 0 || b === 15 || b === 18) continue; // o pé é rígido (o tornozelo do desenho preso a ele)
      const a = IA[b] * 3, c = IB[b] * 3;
      let k = sq((D[c] - D[a]) ** 2 + (D[c + 1] - D[a + 1]) ** 2 + (D[c + 2] - D[a + 2]) ** 2) / compr[b];
      // (o limite em volta do comprimento do físico: o pescoço não escala — a cabeça vai junto dele sem escalar)
      if (ES !== 1 && b !== 3) { k /= ES; k = (k < ESC_MIN ? ESC_MIN : k > ESC_MAX ? ESC_MAX : k) * ES; }
      else k = k < ESC_MIN ? ESC_MIN : k > ESC_MAX ? ESC_MAX : k;
      const i = b * 12;
      W[i + 1] *= k; W[i + 5] *= k; W[i + 9] *= k;
    }
    multiplicar(W, INV, N_PRINC, out, off);
    // o físico (render/fisico.js): a largura e a espessura de cada osso (o X e o Z do referencial dele, em volta do eixo); os
    // ajudantes de meio giro (abaixo) saem das rotações SEM ela (a conta de sempre) e levam a média das duas regiões
    const larg = corpo && corpo.ossos && temLargura(corpo.ossos) ? corpo.ossos : null;
    for (let h = 0; h < AJ_PAR.length; h++) {
      const b = N_PRINC + h, ia = IA[b], ob = off + b * 12;
      meio(out, off + AJ_PAR[h][0] * 12, off + AJ_PAR[h][1] * 12, ob);
      // o volume na dobra forte (joelhos e cotovelos: h 0–3): a escala em volta da junta pela dobra (VOLUME_DOBRA)
      if (h < 4) {
        const a0 = IA[AJ_PAR[h][0]] * 3, j1 = ia * 3, a2 = IB[AJ_PAR[h][1]] * 3;
        const ux = D[j1] - D[a0], uy = D[j1 + 1] - D[a0 + 1], uz = D[j1 + 2] - D[a0 + 2];
        const vx = D[a2] - D[j1], vy = D[a2 + 1] - D[j1 + 1], vz = D[a2 + 2] - D[j1 + 2];
        const cs = (ux * vx + uy * vy + uz * vz) / (sq((ux * ux + uy * uy + uz * uz) * (vx * vx + vy * vy + vz * vz)) || 1);
        const g = (Math.acos(cs < -1 ? -1 : cs > 1 ? 1 : cs) * 180) / Math.PI;
        let t = (g - VOLUME_DOBRA.de) / (VOLUME_DOBRA.ate - VOLUME_DOBRA.de);
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const k = (1 + VOLUME_DOBRA.ganho * t * t * (3 - 2 * t)) * (larg ? larg[b] : 1);
        if (k !== 1) for (const q of [0, 1, 2, 4, 5, 6, 8, 9, 10]) out[ob + q] *= k;
      } else if (larg && larg[b] !== 1) for (const q of [0, 1, 2, 4, 5, 6, 8, 9, 10]) out[ob + q] *= larg[b];
      const jx = D0[ia * 3], jy = D0[ia * 3 + 1], jz = D0[ia * 3 + 2];
      out[ob + 3] = D[ia * 3] - (out[ob] * jx + out[ob + 1] * jy + out[ob + 2] * jz);
      out[ob + 7] = D[ia * 3 + 1] - (out[ob + 4] * jx + out[ob + 5] * jy + out[ob + 6] * jz);
      out[ob + 11] = D[ia * 3 + 2] - (out[ob + 8] * jx + out[ob + 9] * jy + out[ob + 10] * jz);
    }
    if (larg) {
      for (let b = 0; b < N_PRINC; b++) {
        const f = larg[b];
        if (f === 1) continue;
        const i = b * 12;
        W[i] *= f; W[i + 4] *= f; W[i + 8] *= f; W[i + 2] *= f; W[i + 6] *= f; W[i + 10] *= f;
      }
      multiplicar(W, INV, N_PRINC, out, off);
    }
    return out;
  }
  return {
    pele,
    juntasDesenho(po, o, corpo = null) { escalar(corpo); return juntasDesenho(po, o); },
    postura,
    POSTURA,
    /** Matrizes de mundo da última pele (com a escala), para os testes. */
    get mundo() { return W; },
    /** As juntas do desenho da última pele e as do descanso. */
    get desenho() { return D; },
    get desenhoRepouso() { return D0; },
    /** A normal da palma do descanso no referencial do osso de cada mão (null sem ela no repouso): os testes. */
    get palmaDescanso() { return PALMA_L; },
    get comprimentos() { return compr; },
  };
}

/** Inversa de cada 3×4 rígida (rotação ortonormal + translação). */
export function inverterRigidas(w, n) {
  const o = new Float64Array(n * 12);
  for (let b = 0; b < n; b++) {
    const i = b * 12;
    const r00 = w[i], r01 = w[i + 1], r02 = w[i + 2], r10 = w[i + 4], r11 = w[i + 5], r12 = w[i + 6], r20 = w[i + 8], r21 = w[i + 9], r22 = w[i + 10];
    const tx = w[i + 3], ty = w[i + 7], tz = w[i + 11];
    o[i] = r00; o[i + 1] = r10; o[i + 2] = r20; o[i + 3] = -(r00 * tx + r10 * ty + r20 * tz);
    o[i + 4] = r01; o[i + 5] = r11; o[i + 6] = r21; o[i + 7] = -(r01 * tx + r11 * ty + r21 * tz);
    o[i + 8] = r02; o[i + 9] = r12; o[i + 10] = r22; o[i + 11] = -(r02 * tx + r12 * ty + r22 * tz);
  }
  return o;
}

/** S = W × inv (3×4 × 3×4) dos n primeiros ossos, escrito em out a partir de off (12 floats por osso). */
export function multiplicar(w, inv, n, out, off) {
  for (let b = 0; b < n; b++) {
    const i = b * 12, o = off + i;
    for (let r = 0; r < 3; r++) {
      const w0 = w[i + r * 4], w1 = w[i + r * 4 + 1], w2 = w[i + r * 4 + 2], w3 = w[i + r * 4 + 3];
      out[o + r * 4] = w0 * inv[i] + w1 * inv[i + 4] + w2 * inv[i + 8];
      out[o + r * 4 + 1] = w0 * inv[i + 1] + w1 * inv[i + 5] + w2 * inv[i + 9];
      out[o + r * 4 + 2] = w0 * inv[i + 2] + w1 * inv[i + 6] + w2 * inv[i + 10];
      out[o + r * 4 + 3] = w0 * inv[i + 3] + w1 * inv[i + 7] + w2 * inv[i + 11] + w3;
    }
  }
}

/** Pele linear de um vértice (para os testes e a conferência GPU = JS): p' = Σ wᵢ Sᵢ p. */
export function peleVertice(S, off, ossos, pesos, x, y, z, out) {
  let ox = 0, oy = 0, oz = 0;
  for (let k = 0; k < 4; k++) {
    const w = pesos[k];
    if (!w) continue;
    const i = off + ossos[k] * 12;
    ox += w * (S[i] * x + S[i + 1] * y + S[i + 2] * z + S[i + 3]);
    oy += w * (S[i + 4] * x + S[i + 5] * y + S[i + 6] * z + S[i + 7]);
    oz += w * (S[i + 8] * x + S[i + 9] * y + S[i + 10] * z + S[i + 11]);
  }
  out[0] = ox; out[1] = oy; out[2] = oz;
  return out;
}
