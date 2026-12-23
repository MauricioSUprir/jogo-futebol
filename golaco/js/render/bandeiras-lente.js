// As BANDEIRAS DE MASTRO da torcida na frente da lente nos planos de cinema do PRÉ-JOGO (item 149 da FILA; contrato "Estádios de
// forma genérica", parte "A torcida na frente da lente nos planos do pré-jogo"): no plano `alto` a câmera anda por cima da
// arquibancada de lá, no meio delas, e o pano de uma cobria de 5% à tela inteira em 188 dos 525 estádios. A bandeira cujo pano
// passa do limite em algum instante do plano nem aparece nele: sai no corte, inteira (nada encolhe à vista), e volta no corte
// seguinte. A torcida do jogo e das cenas não muda; a câmera da bola parada tem o mecanismo dela (bandeiras-dados.js `lente`).
//
// Só os estádios de forma genérica precisam (no Estádio Golaço e no Maracanã nenhuma passa do limite: tools/teste-torcida-na-lente),
// então isto chega com a planta deles (js/estadio-generico.js `bandeirasLente`), nunca no download inicial; quem chama é o
// diretor (render/prejogo.js). PURO: nada de three nem de DOM — recolher() só escreve no atributo da malha (testes em Node).
import { BANDEIRAS } from './bandeiras-dados.js';
import { PREJOGO, pontosDoPlano } from '../prejogo-roteiro.js';

export const LENTE_PLANOS = {
  // a fração do quadro que o pano de UMA bandeira pode cobrir: a torcida não é o assunto do plano (o alto, o geral, as filas...)
  // ou é (`daTorcida`; hoje não tira nenhuma: a maior, 11,3%). 90% dos 5% e dos 15% que o teste-torcida-na-lente (L1 e L2)
  // cobra pelo pano desenhado
  limite: 0.045, limiteTorcida: 0.135,
  daTorcida: ['organizada', 'ladoDeLa', 'visitantes'],
  perto: 3.5,                  // m — com o meio do pano a menos disto da lente, sai sempre
};

/**
 * Quais bandeiras de mastro da lista (bandeiras-dados.js bandeiras()) ficam na frente da lente: os índices das que têm, em
 * alguma das câmeras cams [{px, py, pz, lx, ly, lz, fov (vertical, 16:9)}] e em algum ponto do balanço do mastro, o pano com
 * mais de `limite` do quadro (celular 19,5:9 e PC 16:9; faixas = a proporção das faixas de cinema, 0 sem elas) ou com o meio a
 * menos de LENTE_PLANOS.perto da lente. Sem o tempo (o balanço inteiro, o pano liso): vale em qualquer fase e com o bandeirão
 * aberto ou não. Só conta quem está perto: longe, nem o pano de frente chega ao limite.
 */
export function bandeirasNaLente(lista, cams, limite, faixas = 0) {
  const B = BANDEIRAS, fora = [], NA = 4, NB = 3, pts = [];
  const meioA = B.largura / 2, meioB = B.mastro - B.altura / 2;
  for (let i = 0; i < lista.length; i++) if (cams.some(c => naLente(lista[i], c))) fora.push(i);
  return fora;
  function naLente(b, c) {
    const k = Math.tan((c.fov * Math.PI) / 360), dx = b.x - c.px, dy = b.y - c.py, dz = b.z - c.pz;
    const alcance = Math.sqrt((B.largura * B.altura) / (4 * limite * k * k * (16 / 9) * visivel(16 / 9)));
    if (Math.hypot(dx, dy, dz) > alcance + B.mastro + 1) return false;
    // a base da câmera: z para trás, x para a direita (sem inclinar), y para cima
    let zx = c.px - c.lx, zy = c.py - c.ly, zz = c.pz - c.lz; const l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    const lx = Math.hypot(zz, zx), xx = zz / lx, xz = -zx / lx, yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
    for (let q = -2; q <= 2; q++) {
      const th = (B.onda.bal * q) / 2, co = Math.cos(th), se = Math.sin(th);
      const ponto = (a, h) => { const la = co * a - se * h; return [dx + b.ex * la, dy + se * a + co * h, dz + b.ez * la]; };
      if (Math.hypot(...ponto(meioA, meioB)) < LENTE_PLANOS.perto) return true;
      let n = 0;
      for (let u = 0; u <= NA; u++) for (let v = 0; v <= NB; v++) {
        const p = ponto((B.largura * u) / NA, B.mastro - (B.altura * v) / NB), w = -(zx * p[0] + zy * p[1] + zz * p[2]);
        pts[n++] = w < 0.1 ? null : [(xx * p[0] + xz * p[2]) / (w * k), (yx * p[0] + yy * p[1] + yz * p[2]) / (w * k)];
      }
      for (const asp of [16 / 9, 19.5 / 9]) {
        const vis = visivel(asp); let area = 0;
        for (let u = 0; u < NA; u++) for (let v = 0; v < NB; v++) {
          const e = u * (NB + 1) + v, P = pts[e], Q = pts[e + NB + 1], R = pts[e + NB + 2], S = pts[e + 1];
          if (!P || !Q || !R || !S) continue;
          const x = (P[0] + Q[0] + R[0] + S[0]) / 4, y = (P[1] + Q[1] + R[1] + S[1]) / 4;
          if (Math.abs(x) < asp && Math.abs(y) < vis) area += Math.abs((R[0] - P[0]) * (S[1] - Q[1]) - (R[1] - P[1]) * (S[0] - Q[0])) / 2;
        }
        if (area / (4 * asp * vis) > limite) return true;
      }
    }
    return false;
  }
  function visivel(asp) { return faixas ? Math.min(1, asp / faixas) : 1; }
}

/**
 * As bandeiras que não aparecem no plano i do roteiro r: os índices em `lista` das que ficariam na frente da lente em algum
 * instante dele (13 pontos do trilho). Nos planos de fora, nenhuma (a torcida nem está no quadro).
 */
export function bandeirasForaDoPlano(r, i, lista) {
  const p = r.planos[i], L = LENTE_PLANOS;
  if (!p || p.fora) return [];
  const cams = pontosDoPlano(r, i, 13).map(q => ({ px: q.p[0], py: q.p[1], pz: q.p[2], lx: q.l[0], ly: q.l[1], lz: q.l[2], fov: q.fov }));
  return bandeirasNaLente(lista, cams, L.daTorcida.includes(p.id) ? L.limiteTorcida : L.limite, p.bloco === 'cenas' ? PREJOGO.letterbox : 0);
}

/** O que cada malha tem recolhido: índice → os vértices de antes. */
const GUARDADAS = new WeakMap();
/**
 * Entra no plano i do roteiro r (sem r: nenhum, tudo de volta): recolhe na mão as bandeiras fora dele — os vértices de cada uma
 * em (0, 0), triângulos sem área, como debaixo do bandeirão, sem mexer no shader — e devolve as outras. `bandeiras` =
 * criarBandeiras() (render/bandeiras.js): {mesh, lista, trechos: [[1º vértice, quantos] de cada uma]}.
 */
export function entrarNoPlano(bandeiras, r = null, i = 0) {
  const quais = new Set(r ? bandeirasForaDoPlano(r, i, bandeiras.lista) : []), at = bandeiras.mesh.geometry.attributes.aLocal;
  let g = GUARDADAS.get(bandeiras);
  if (!g) GUARDADAS.set(bandeiras, g = new Map());
  let mudou = false;
  for (const [k, v] of g) if (!quais.has(k)) { at.array.set(v, 2 * bandeiras.trechos[k][0]); g.delete(k); mudou = true; }
  for (const k of quais) {
    const t = bandeiras.trechos[k];
    if (!t || g.has(k)) continue;
    const a = 2 * t[0], z = a + 2 * t[1];
    g.set(k, at.array.slice(a, z)); at.array.fill(0, a, z); mudou = true;
  }
  if (mudou) at.needsUpdate = true;
}
/** As bandeiras recolhidas AGORA na malha (os vértices delas todos em zero): testes. */
export function recolhidas(bandeiras) {
  const a = bandeiras.mesh.geometry.attributes.aLocal.array, out = [];
  bandeiras.trechos.forEach(([v0, n], i) => { for (let k = 2 * v0; k < 2 * (v0 + n); k++) if (a[k]) return; out.push(i); });
  return out;
}
