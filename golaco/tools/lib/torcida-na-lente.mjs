// As peças da TORCIDA na frente da lente nos planos do pré-jogo (item 149), pela geometria (puro, em Node): quanto do quadro
// cada bandeira de mastro, cada faixa, o pedaço do bandeirão perto da câmera, o torcedor em 3D e o fogo e a fumaça dos
// sinalizadores cobrem em cada instante de cada plano. O desenho de verdade: o pano da bandeira pela conta do vertex shader
// (bandeiras-dados.js pontoBandeira, com a onda e o balanço no relógio do estádio do pré-jogo, t + 2 s), a festa tocada como o
// render/prejogo.js toca (os eventos do roteiro), o que está debaixo do bandeirão aberto abaixado e, com ele, o que o pré-jogo
// esconde no plano (render/bandeiras-lente.js, pela planta; a versão sem ele — --js da main — não esconde nada). Usado pelo
// teste-torcida-na-lente.mjs (a base inteira, com e sem a torcida dividida do clássico).
//
//   pecasNosPlanos(M, P, opc) → a pior de cada peça em cada plano e tela: [{plano, tela, peca, fr, d (m), txt}]
//   (M = os módulos do jogo: {R, BD, FE, FU, LF, TD}; P = a planta já ligada, ou null no Estádio Golaço; soBandeiras: só as
//   bandeiras de mastro, também as que o bandeirão aberto abaixaria — mais rápido: sem os lugares da torcida, de que a altura do
//   bandeirão precisa)
import { LETTERBOX, TELAS } from './colunas-plano.mjs';

// o bandeirão é cenário de longe (nas filas, atrás dos jogadores): só conta o pedaço a menos disto (m) da lente
export const PERTO = 15;
// o plano de perto da câmera nos planos de dentro (render/prejogo.js entrarPlano): mais perto que isto nada é desenhado
const NEAR = 0.3;
// o torcedor: a caixa de um em pé com os braços erguidos (m), na cadeira a menos de `raio` m da lente
export const TORCEDOR = { largura: 0.6, altura: 2.15, raio: 7 };

/** A câmera do plano como projeção: (x, y, z) do mundo → [X, Y, w] (Y de −1 a 1 na altura inteira do quadro, X × o aspecto) ou null antes do plano de perto. */
function projecao(c) {
  let zx = c.px - c.lx, zy = c.py - c.ly, zz = c.pz - c.lz; const l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
  const h = Math.hypot(zz, zx) || 1, xx = zz / h, xz = -zx / h, yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
  const f = 1 / Math.tan((c.fov * Math.PI) / 360);
  return (X, Y, Z) => {
    const x = X - c.px, y = Y - c.py, z = Z - c.pz, w = -(zx * x + zy * y + zz * z);
    return w < NEAR ? null : [(f * (xx * x + xz * z)) / w, (f * (yx * x + yy * y + yz * z)) / w, w];
  };
}
/** A área (no plano da projeção) do quadrilátero dentro do quadro |X| ≤ asp, |Y| ≤ vis, por 2 × 2 amostras. */
function dentro(A, B, C, D, asp, vis) {
  if (!A || !B || !C || !D) return 0;
  let n = 0;
  for (const u of [0.25, 0.75]) for (const v of [0.25, 0.75]) {
    const a = (1 - u) * (1 - v), b = u * (1 - v), c = u * v, d = (1 - u) * v;
    if (Math.abs(a * A[0] + b * B[0] + c * C[0] + d * D[0]) <= asp && Math.abs(a * A[1] + b * B[1] + c * C[1] + d * D[1]) <= vis) n++;
  }
  return n ? (Math.abs((C[0] - A[0]) * (D[1] - B[1]) - (C[1] - A[1]) * (D[0] - B[0])) / 2) * (n / 4) : 0;
}
const disco = (o, r, asp, vis) => { const w = Math.min(asp, o[0] + r) - Math.max(-asp, o[0] - r), h = Math.min(vis, o[1] + r) - Math.max(-vis, o[1] - r); return w > 0 && h > 0 ? (w * h * Math.PI) / 4 : 0; };

export function pecasNosPlanos({ R, BD, FE, FU, LF, TD }, P, { passo = 0.2, modo = 'completo', soBandeiras = false } = {}) {
  const B = BD.BANDEIRAS, band = BD.bandeiras(), panos = soBandeiras ? [] : BD.bandeiroes(), faixas = BD.faixas(), melhor = new Map();
  const r = R.criarRoteiro(modo, P ? P.ajustarPlano : null), festa = FE.criarFesta(), c = {}, feitos = new Set();
  const lug = soBandeiras ? null : P ? P.lugares : TD.gerarTorcidaNiveis(), lugares = [];
  if (!lug) { /* sem os torcedores */ } else if (P) lug.iterar((st, f, a, x, y, z) => lugares.push([x, y, z])); else for (let i = 0; i < lug.n; i++) lugares.push([lug.pos[4 * i], lug.pos[4 * i + 1], lug.pos[4 * i + 2]]);
  r.planos.forEach((p, i) => {
    if (p.fora) return;
    const fora = new Set(P?.bandeirasLente?.bandeirasForaDoPlano(r, i, band) ?? []), trilho = R.pontosDoPlano(r, i, 9).map(q => q.p);
    const perto = (x, y, z, raio) => trilho.some(q => Math.hypot(q[0] - x, q[1] - y, q[2] - z) < raio);
    const bs = band.map((b, k) => [b, k]).filter(([b, k]) => !fora.has(k) && perto(b.x, b.y, b.z, 24));
    const sentados = lugares.filter(l => Math.abs(l[0] - trilho[4][0]) < 40 && perto(l[0], l[1] + 1.2, l[2], TORCEDOR.raio));
    for (let tau = 0, volta = 0; tau < p.dur - 1e-6; tau += passo, volta++) {
      const t = p.t0 + tau, te = t + 2;
      festa.t = te;
      (p.eventos ?? []).forEach((ev, k) => { if (tau >= ev.em && !feitos.has(i + ':' + k)) { feitos.add(i + ':' + k); if (ev.festa) FE.forcarFesta(festa, ev.festa); } });
      R.cameraEm(r, t, c);
      const abre = FE.aberturaBandeirao(festa, te), pj = projecao(c), dist = (x, y, z) => Math.hypot(x - c.px, y - c.py, z - c.pz);
      const telas = TELAS.map(([tela, asp]) => ({ tela, asp, vis: p.bloco === 'cenas' ? Math.min(1, asp / LETTERBOX) : 1 }));
      const nota = (tl, peca, area, d, txt) => {
        const fr = area / (4 * tl.asp * tl.vis), k = `${p.id}|${tl.tela}|${peca}`;
        if (fr > (melhor.get(k)?.fr ?? 0)) melhor.set(k, { plano: p.id, tela: tl.tela, peca, fr, d, txt: `${txt} aos ${tau.toFixed(1)} s` });
      };
      const malha = (g, nu, nv, tl) => { let a = 0; for (let u = 0; u < nu; u++) for (let v = 0; v < nv; v++) { const e = u * (nv + 1) + v; a += dentro(g[e], g[e + nv + 1], g[e + nv + 2], g[e + 1], tl.asp, tl.vis); } return a; };
      for (const [b, k] of bs) {
        if (panos.some(q => !q.vazio && BD.sobBandeirao([b.x, b.y, b.z], q, abre, B.sob.bandeira))) continue;
        // (as 6 primeiras também na Baixa, paradas)
        for (const anim of k < B.bandeiras.baixa ? [1, 0] : [1]) {
          let g, d = Infinity;
          const pano = (nu, nv) => {
            g = [];
            for (let u = 0; u <= nu; u++) for (let v = 0; v <= nv; v++) {
              const o = BD.pontoBandeira((B.largura * u) / nu, (B.altura * v) / nv, b.fase, te % 3600, anim);
              const x = b.x + b.ex * o.la - b.ez * o.ln, y = b.y + o.lb, z = b.z + b.ez * o.la + b.ex * o.ln;
              d = Math.min(d, dist(x, y, z)); g.push(pj(x, y, z));
            }
          };
          pano(6, 3);
          // colada na lente, parte do pano fica atrás dela: a malha fina (com a grossa, as células cortadas sumiam da conta)
          const fina = d < 4;
          if (fina) pano(24, 16);
          for (const tl of telas) nota(tl, 'bandeira', fina ? malha(g, 24, 16, tl) : malha(g, 6, 3, tl), d, `bandeira ${k}, o pano a ${d.toFixed(1)} m`);
        }
      }
      if (abre > 0) for (const b of panos) {
        if (b.vazio) continue;
        const areas = telas.map(() => 0); let d = Infinity;
        for (let u = 0; u < 20; u++) for (let v = 0; v < 8; v++) {
          const pt = (a, q) => { const w = Math.min(q / 8, abre), o = BD.ondaBandeirao(a / 20, w, b.larg, te, 1) * abre; return [0, 1, 2].map(e => b.A[e] + (b.U[e] * a) / 20 + b.V[e] * w + b.N[e] * o); };
          const m = pt(u + 0.5, v + 0.5), dm = dist(...m);
          if (dm > PERTO) continue;
          d = Math.min(d, dm);
          const q = [pt(u, v), pt(u + 1, v), pt(u + 1, v + 1), pt(u, v + 1)].map(e => pj(...e));
          telas.forEach((tl, e) => { areas[e] += dentro(...q, tl.asp, tl.vis); });
        }
        telas.forEach((tl, e) => nota(tl, 'bandeirão', areas[e], d, `bandeirão ${b.nome}, a ${d.toFixed(1)} m`));
      }
      // o resto anda devagar no quadro: de 3 em 3
      if (soBandeiras || volta % 3) continue;
      for (const f of faixas) {
        const y0 = B.faixaY, y1 = y0 + B.faixaAlt, em = k => (f.setor === 0 ? [f.centro + k * f.larg, f.z] : [f.x, f.centro + k * f.larg]);
        const d = dist(em(0)[0], y0 + 0.5, em(0)[1]);
        if (d > 40) continue;
        for (const tl of telas) { let a = 0; for (let k = 0; k < 6; k++) { const q = em(k / 6 - 0.5), s = em((k + 1) / 6 - 0.5); a += dentro(pj(q[0], y0, q[1]), pj(s[0], y0, s[1]), pj(s[0], y1, s[1]), pj(q[0], y1, q[1]), tl.asp, tl.vis); } nota(tl, 'faixa', a, d, `faixa "${f.texto}", a ${d.toFixed(1)} m`); }
      }
      for (const l of sentados) {
        const dx = c.px - l[0], dz = c.pz - l[2], dd = Math.hypot(dx, dz) || 1, ex = ((dz / dd) * TORCEDOR.largura) / 2, ez = ((-dx / dd) * TORCEDOR.largura) / 2, d = dist(l[0], l[1] + 1.2, l[2]);
        const g = []; for (const s of [-1, 1]) for (let v = 0; v <= 4; v++) g.push(pj(l[0] + s * ex, l[1] + (TORCEDOR.altura * v) / 4, l[2] + s * ez));
        for (const tl of telas) nota(tl, 'torcedor', malha(g, 1, 4, tl), d, `torcedor a ${d.toFixed(1)} m`);
      }
      const K = Math.tan((c.fov * Math.PI) / 360);
      for (const s of festa.flares) {
        if (!s.ativo) continue;
        if (FE.fogoSinalizador(s, te) > 0) { const o = pj(s.x, s.y + LF.LUZ_FALSA.altura, s.z); if (o) for (const tl of telas) nota(tl, 'fogo', disco(o, 2.1 / (o[2] * K), tl.asp, tl.vis), o[2], `sinalizador a ${o[2].toFixed(1)} m`); }
        for (let k = 0; k < 14; k++) { const q = FU.fumacaParticula(s, k, 14, te); if (!q || q.alfa < 0.1) continue; const o = pj(q.x, q.y, q.z); if (o) for (const tl of telas) nota(tl, 'fogo', disco(o, q.tam / 2 / (o[2] * K), tl.asp, tl.vis), o[2], `fumaça a ${o[2].toFixed(1)} m`); }
      }
    }
  });
  return [...melhor.values()];
}
