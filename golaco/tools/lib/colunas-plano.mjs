// As COLUNAS do estádio (os pilares da cobertura antiga, as torres e os postes de refletor, os mastros da cobertura) nos planos
// do pré-jogo, pela geometria (puro, em Node): em cada instante de cada plano, quanto da tela uma coluna NA FRENTE do assunto
// cobre e se ela passa no meio do quadro. No plano geral a câmera anda dentro da arquibancada de cá (no pré-jogo ela é
// desenhada), com o pilar a 5–10 m da lente: 2,5 a 11% da largura, de cima a baixo do quadro. Usado pelo
// teste-estadio-generico.mjs (G11, a base inteira).
//
//   colunasDaPlanta(P, nCol, DESENHO_TORRES) → [{tipo, k (o lado: 0 lá, 1 +x, 2 −x, 3 cá), x, z, y0, y1, r0, r1}] (cilindros em pé)
//   projetar(cam, a) → coluna → {larg, meio, area}
//   colunasNosPlanos(R, P, DT, opc) → a pior coluna de cada plano e tela
//   cameraPertoDePilar(R, P) → {d (m), plano, nCol, k, x}: o pilar mais perto da lente
export const LETTERBOX = 2.39, ASPECTO_TV = 16 / 9;   // render/prejogo.js (as faixas de cinema; abaixo de 16:9 o plano abre)
export const TELAS = [['celular', 844 / 390], ['PC', 16 / 9]];
// as colunas de desenho na volta por qualidade (render/estadio-generico.js NCOL)
export const NCOL = { baixa: 96, media: 128, alta: 176 };

const ladoDe = (P, x, z) => P.setor(x, z), LADOS = ['la', 'fa', 'fb', 'ca'];
/** Os pilares do desenho; na planta de antes (sem P.pilares: medir a main com --js), pela conta do desenho dela. */
export function pilaresDe(P, nCol) {
  if (P.pilares) return P.pilares(nCol);
  const C = P.forma.cobertura, out = [];
  if (C.sust !== 'pilares' || C.tipo === 'nenhuma') return out;
  for (const tr of P.trechos(nCol)) {
    if (!P.cobContinua && !P.forma.lados[LADOS[tr.k]].coberta) continue;
    const fora = tr.fechado ? tr.cols(0) : tr.cols(1), frente = tr.cols(0);
    for (let j = 0; j + 1 < fora.length; j += 5) {
      const c = P.cobEm(fora[j]);
      if (!c || !P.cobEm(fora[j + 1])) continue;
      const [xb, zb] = tr.fechado ? [c.fora * Math.cos(fora[j]), c.fora * Math.sin(fora[j])] : P.ponto(fora[j], 1);
      const [xf, zf] = tr.fechado ? [c.dentro * Math.cos(fora[j]), c.dentro * Math.sin(fora[j])] : P.ponto(frente[j], 0);
      const l = tr.fechado ? Infinity : Math.hypot(xb - xf, zb - zf) || 1, nx = (xb - xf) / l, nz = (zb - zf) / l;
      const x = xb + nx * 1.6 + (xf - nx * 1.5 - xb - nx * 1.6) * 0.62, z = zb + nz * 1.6 + (zf - nz * 1.5 - zb - nz * 1.6) * 0.62;
      const s = Math.max(0.02, Math.min(0.98, P.sDe(x, z)));
      out.push({ k: tr.k, x, z, y0: tr.fechado ? P.perfil(s, Math.atan2(z, x)) : P.perfilLado(tr.k, s), y1: c.yFora + (c.yDentro - c.yFora) * 0.62 - 0.3, raio: 0.28 });
    }
  }
  return out;
}
export function colunasDaPlanta(P, nCol, DT) {
  const out = pilaresDe(P, nCol).map(c => ({ tipo: 'pilar', k: c.k, x: c.x, z: c.z, y0: c.y0, y1: c.y1, r0: c.raio, r1: c.raio }));
  for (const t of P.torres) {
    const k = ladoDe(P, t.x, t.z);
    if (t.poste) out.push({ tipo: 'poste', k, x: t.x, z: t.z, y0: t.alto - DT.poste.abaixo, y1: t.alto - 1, r0: DT.poste.raio, r1: 0.16 });
    else if (t.larga) for (const s of [-1, 1]) out.push({ tipo: 'torre larga', k, x: s * DT.larga.x, z: t.z, y0: 0, y1: t.alto, r0: DT.larga.raio[0], r1: DT.larga.raio[1] });
    else out.push({ tipo: 'torre', k, x: t.x, z: t.z, y0: 0, y1: t.alto - 3, r0: DT.torre.raio[0], r1: DT.torre.raio[1] });
  }
  for (const m of P.marcas) if (m.tipo === 'mastros') for (const t of m.mastros) out.push({ tipo: 'mastro', k: ladoDe(P, t.x, t.z), x: t.x, z: t.z, y0: 0, y1: t.alto, r0: 0.7, r1: 0.5 });
  // os mastros da sustentação (atrás da arquibancada; o desenho usa a marca quando ela existe)
  if (P.baiasCob && P.forma.cobertura.sust === 'mastros' && P.forma.cobertura.tipo !== 'nenhuma' && !P.marcas.some(m => m.tipo === 'mastros')) {
    for (const tr of P.trechos(nCol)) {
      if (!P.cobContinua && !P.forma.lados[LADOS[tr.k]].coberta) continue;
      const b = P.baiasCob(tr);
      for (let j = 3; j + 1 < b.length; j += 6) {
        const a = b[j];
        if (!a || !b[j + 1]) continue;
        const ex = a.fo[0] - a.de[0], ez = a.fo[1] - a.de[1], l = Math.hypot(ex, ez) || 1;
        out.push({ tipo: 'mastro', k: tr.k, x: a.fo[0] + (ex / l) * 4, z: a.fo[1] + (ez / l) * 4, y0: 0, y1: a.yf + 16, r0: 0.55, r1: 0.35 });
      }
    }
  }
  return out;
}

const NP = 48;
/**
 * A câmera do plano ({px, py, pz, lx, ly, lz, fov}) numa tela de largura ÷ altura `a` → coluna → {larg, meio, area}: a maior
 * largura dela no terço do meio (fração da largura do quadro), quanto da altura do quadro ela ocupa ali e a área que ela
 * cobre (fração do quadro, entre as faixas de cinema). Zero para a coluna que não está NA FRENTE do assunto (o alvo da
 * câmera, com 2 m de folga): o pilar atrás da fila de jogadores ou a torre atrás da arquibancada fazem parte do cenário.
 */
export function projetar(cam, a) {
  let fov = cam.fov;
  if (a < ASPECTO_TV) fov = (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * ASPECTO_TV / a) * 180) / Math.PI;
  const ty = Math.tan((fov * Math.PI) / 360), tx = ty * a, vis = Math.min(1, a / LETTERBOX);
  // a base da câmera: f para a frente, d para a direita, c para cima
  let fx = cam.lx - cam.px, fy = cam.ly - cam.py, fz = cam.lz - cam.pz;
  const alvo = Math.hypot(fx, fy, fz) || 1; fx /= alvo; fy /= alvo; fz /= alvo;
  let dx = -fz, dz = fx;
  const ld = Math.hypot(dx, dz) || 1; dx /= ld; dz /= ld;
  const cx = -dz * fy, cy = dz * fx - dx * fz, cz = dx * fy;
  return c => {
    let area = 0, larg = 0, meio = 0, ant = null;
    for (let i = 0; i <= NP; i++) {
      const t = i / NP, y = c.y0 + (c.y1 - c.y0) * t, r = c.r0 + (c.r1 - c.r0) * t;
      const vx = c.x - cam.px, vy = y - cam.py, vz = c.z - cam.pz;
      const w = vx * fx + vy * fy + vz * fz;
      const p = w < 0.25 || w > alvo - 2 ? null : { x: (vx * dx + vz * dz) / (w * tx), y: (vx * cx + vy * cy + vz * cz) / (w * ty), m: r / (w * tx) };
      if (p && ant) {
        // o pedaço entre duas alturas: a altura dele dentro do quadro × a largura dentro do quadro
        const h = Math.min(vis, Math.max(ant.y, p.y)) - Math.max(-vis, Math.min(ant.y, p.y));
        const xm = (ant.x + p.x) / 2, m = (ant.m + p.m) / 2, l = Math.min(1, xm + m) - Math.max(-1, xm - m);
        if (h > 0 && l > 0) {
          area += (h * l) / (4 * vis);
          if (xm - m < 1 / 3 && xm + m > -1 / 3) { larg = Math.max(larg, l / 2); meio += h / (2 * vis); }
        }
      }
      ant = p;
    }
    return { area, larg, meio };
  };
}

/**
 * As colunas nos planos do pré-jogo do estádio de planta P: por plano e tela, a pior coluna na frente do assunto e no meio do
 * quadro (a mais larga das que ocupam ≥ altMin da altura dele): [{plano, tela, tipo, k, x, z, larg, meio, area, nCol}].
 */
export function colunasNosPlanos(R, P, DT, opc = {}) {
  const { nCols = Object.values(NCOL), modos = ['completo'], amostras = 13, altMin = 0.35, planos = null } = opc;
  const out = new Map();
  const roteiros = modos.map(m => R.criarRoteiro(m, P.ajustarPlano));
  nCols.forEach((n, ni) => {
    // (só os pilares e os mastros da sustentação mudam com as colunas do desenho)
    const cols = colunasDaPlanta(P, n, DT).filter(c => ni === 0 || c.tipo === 'pilar' || c.tipo === 'mastro');
    if (!cols.length) return;
    for (const r of roteiros) r.planos.forEach((p, i) => {
      if (planos && !planos.includes(p.id)) return;
      const pts = R.pontosDoPlano(r, i, amostras);
      for (const [tela, a] of TELAS) {
        const chave = p.id + '|' + tela, m = out.get(chave) ?? { plano: p.id, tela, larg: 0, meio: 0, area: 0, tipo: null, k: null, x: 0, z: 0, nCol: 0 };
        pts.forEach(q => {
          const pr = projetar({ px: q.p[0], py: q.p[1], pz: q.p[2], lx: q.l[0], ly: q.l[1], lz: q.l[2], fov: q.fov }, a);
          for (const c of cols) {
            const v = pr(c);
            if (v.meio >= altMin && v.larg > m.larg) Object.assign(m, v, { tipo: c.tipo, k: c.k, x: c.x, z: c.z, nCol: n });
          }
        });
        out.set(chave, m);
      }
    });
  });
  return [...out.values()].filter(m => m.larg > 0);
}

/** O pilar mais perto da lente em todos os planos do pré-jogo (a câmera passando por dentro ou rente a ele): {d, plano, nCol, k, x}. */
export function cameraPertoDePilar(R, P, opc = {}) {
  const { nCols = Object.values(NCOL), amostras = 41 } = opc, m = { d: Infinity, plano: null, nCol: 0, k: null, x: 0 };
  const r = R.criarRoteiro('completo', P.ajustarPlano), pts = r.planos.map((p, i) => R.pontosDoPlano(r, i, amostras));
  for (const n of nCols) for (const c of pilaresDe(P, n)) pts.forEach((lista, i) => {
    for (const { p } of lista) {
      if (p[1] < c.y0 - 0.5 || p[1] > c.y1 + 0.5) continue;
      const d = Math.hypot(p[0] - c.x, p[2] - c.z);
      if (d < m.d) Object.assign(m, { d, plano: r.planos[i].id, nCol: n, k: c.k, x: c.x });
    }
  });
  return m;
}
