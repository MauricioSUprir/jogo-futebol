// Monta a grade de um mapa a partir de uma descrição de salas, muros, portas e móveis.
// Cada mapa descreve a própria planta; aqui só ficam as contas comuns.
export function montar(d) {
  const N = d.w * d.h;
  const m = { ...d, solido: new Uint8Array(N), opaco: new Uint8Array(N), porta: new Int8Array(N).fill(-1), piso: new Array(N).fill(null), muro: new Uint8Array(N) };
  const cada = (x, y, w, h, f) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < d.w && j < d.h) f(j * d.w + i, i, j); };
  const parede = (i) => { m.solido[i] = 1; m.opaco[i] = 1; m.muro[i] = 1; m.piso[i] = null; };
  const chao = (piso) => (i) => { m.solido[i] = 0; m.opaco[i] = 0; m.muro[i] = 0; m.piso[i] = piso; };
  if (d.fundo) { cada(0, 0, d.w, d.h, chao(d.fundo)); cada(0, 0, d.w, d.h, (i, x, y) => { if (!x || !y || x === d.w - 1 || y === d.h - 1) parede(i); }); }
  else cada(0, 0, d.w, d.h, (i) => { m.solido[i] = 1; m.opaco[i] = 1; });
  for (const c of d.corredores || []) cada(c[0], c[1], c[2], c[3], chao(c[4] || 'metal'));
  m.salas = d.salas.map((s, k) => {
    const [x, y, w, h] = s.r;
    if (s.aberta) cada(x, y, w, h, (i) => { if (s.piso) m.piso[i] = s.piso; });
    else {
      cada(x, y, w, h, (i, cx, cy) => { if (cx === x || cy === y || cx === x + w - 1 || cy === y + h - 1) parede(i); else chao(s.piso)(i); });
      for (const p of s.portas || []) cada(p[0], p[1], p[2], p[3], (i) => { chao(s.piso)(i); m.porta[i] = k; });
    }
    return { ...s, k };
  });
  // cerca: não se atravessa, mas se vê através
  for (const c of d.cercas || []) cada(c[0], c[1], c[2], c[3], (i) => { m.solido[i] = 1; });
  for (const p of d.moveis || []) if (!p.vazado) cada(p.x, p.y, p.w, p.h, (i) => { m.solido[i] = 1; });
  // muros que só contornam o vazio (nos mapas sem fundo)
  if (!d.fundo) cada(0, 0, d.w, d.h, (i, x, y) => {
    if (!m.opaco[i]) return;
    let v = false;
    cada(x - 1, y - 1, 3, 3, (j) => { if (!m.opaco[j]) v = true; });
    m.muro[i] = v ? 1 : 0;
  });
  m.salaEm = (x, y) => { for (const s of m.salas) { const r = s.r; if (x >= r[0] && y >= r[1] && x < r[0] + r[2] && y < r[1] + r[3]) return s; } return null; };
  return m;
}
