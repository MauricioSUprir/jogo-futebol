// As medidas da locomoção na pose de 19 juntas (Etapa 5.3, mocap): as MESMAS contas na captura (tools/mocap/gerar.mjs
// --medir, os marcos da fonte levados às 19 juntas) e na pose DESENHADA do jogo (tools/teste-mocap.mjs). PESQUISA-ETAPA5.md,
// "Etapa 5: captura de movimento", §2 (o método) e a seção "Etapa 5.3a/5.3b" (o que foi medido).
// Referencial: F = a frente do rumo (horizontal), U = cima, R = a direita (F × U). Ângulos em graus.
//  - braço: o úmero (ombro → cotovelo) no plano sagital (F, U): 0 = para baixo, + para a frente;
//  - cotovelo: o ângulo interno (ombro–cotovelo–mão; 180 = esticado);
//  - torção: a guinada da linha dos ombros menos a dos quadris;
//  - obliquidade: a inclinação da linha dos quadris (o lado D mais alto, +);
//  - rolagem do tronco: o tronco de cima (lombar → pescoço; a do tórax, como a da pesquisa: na CMU, de 2,7 a 4,2 m/s, 5,7–12,2°,
//    mediana 7,5, contra 3,5–8,2 da pelve ao pescoço) no plano frontal (R, U); flexão: no plano sagital;
//  - cabeça: pescoço → cabeça (a mesma conta do tronco).
// As faixas são p5–p95 dentro de cada trecho (pct).
export const GRAU = 180 / Math.PI;

export function pct(xs, p) {
  if (!xs.length) return NaN;
  const a = Float64Array.from(xs).sort();
  const i = (a.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i);
  return a[lo] + (a[hi] - a[lo]) * (i - lo);
}
export const faixa = xs => pct(xs, 0.95) - pct(xs, 0.05);
export const media = xs => xs.reduce((s, x) => s + x, 0) / (xs.length || 1);
export const mediana = xs => pct(xs, 0.5);

/** As medidas de um instante: P = pose (19×3, os índices J do anim.js), h = o rumo (rad). */
export function instanteLoco(P, J, h, o = {}) {
  const fx = Math.cos(h), fz = Math.sin(h), rx = -fz, rz = fx;
  const v = (a, b) => [P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]];
  const dF = d => d[0] * fx + d[2] * fz, dR = d => d[0] * rx + d[2] * rz;
  for (const [l, iO, iC, iM] of [['E', J.ombroE, J.cotoveloE, J.maoE], ['D', J.ombroD, J.cotoveloD, J.maoD]]) {
    const u = v(iO, iC), f = v(iC, iM);
    o['braco' + l] = Math.atan2(dF(u), -u[1]) * GRAU;
    const a = [-u[0], -u[1], -u[2]];
    const c = (a[0] * f[0] + a[1] * f[1] + a[2] * f[2]) / (Math.hypot(...a) * Math.hypot(...f) || 1);
    o['cot' + l] = Math.acos(Math.max(-1, Math.min(1, c))) * GRAU;
  }
  const lq = v(J.quadrilE, J.quadrilD), lo = v(J.ombroE, J.ombroD);
  const yaw = d => Math.atan2(d[2], d[0]);
  let t = yaw(lo) - yaw(lq);
  if (t > Math.PI) t -= 2 * Math.PI; else if (t < -Math.PI) t += 2 * Math.PI;
  o.torcao = t * GRAU;
  o.obliq = Math.asin(Math.max(-1, Math.min(1, lq[1] / (Math.hypot(...lq) || 1)))) * GRAU;
  const tr = v(J.lombar, J.pescoco), cb = v(J.pescoco, J.cabeca);
  o.rolagem = Math.atan2(dR(tr), tr[1]) * GRAU;
  o.flexao = Math.atan2(dF(tr), tr[1]) * GRAU;
  o.cabRol = Math.atan2(dR(cb), cb[1]) * GRAU;
  o.cabFlex = Math.atan2(dF(cb), cb[1]) * GRAU;
  return o;
}

/** As medidas de um TRECHO (uma lista de instantes). */
export function medidasTrecho(ins) {
  const s = k => ins.map(i => i[k]);
  const tronco = Math.max(faixa(s('rolagem')), faixa(s('flexao'))), cabeca = Math.max(faixa(s('cabRol')), faixa(s('cabFlex')));
  return {
    braco: (faixa(s('bracoE')) + faixa(s('bracoD'))) / 2,
    cotovelo: (media(s('cotE')) + media(s('cotD'))) / 2,
    torcao: faixa(s('torcao')),
    obliq: faixa(s('obliq')),
    rolagem: faixa(s('rolagem')),
    flexao: faixa(s('flexao')),
    cabeca, tronco,
    cabMenor: cabeca < tronco ? 1 : 0,
  };
}
