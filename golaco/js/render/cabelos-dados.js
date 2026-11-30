// Cabelos do corpo humano (Etapa 5): o leitor da biblioteca (assets/jogador/cabelos.json + cabelos.bin, gravados por
// tools/humano/cabelos.py) e a escolha do penteado e da cor de cada jogador. PURO: sem three.js nem DOM — o mesmo código roda
// no navegador (render/cabelos3d.js, sob demanda com o corpo humano) e em Node (tools/teste-cabelos.mjs). SÓ DESENHO: nada
// daqui entra na simulação nem no hash.
//
// A escolha, em ordem:
//  1. a FOTO (edição pro do Total Match, os jogadores com foto: assets/rostos-reais/<liga>-cabelo.json — o penteado e a cor
//     tirados da foto pela segmentação, conferidos olhando; tools/humano/cabelos_fotos.py);
//  2. o `look` do pedido do TM (`hair` short/buzz/curly/afro/bald/bun/long e `hairColor`: sorteado lá, fixo por jogador);
//  3. sem nenhum dos dois (os fictícios do jogo, os árbitros, os treinadores): pelo id, como o manequim — a cor é a que o
//     manequim já sorteia (render/jogador3d.js CABELOS, sorteio(id, 2)) e o penteado sai de outro sorteio do id, com a
//     mistura pelo tom de pele (o mesmo sorteio(id, 1) do manequim).

/** Os penteados, na ordem do índice (cabelos.json `estilos`): os testes conferem que é a mesma. */
export const ESTILOS_CABELO = ['careca', 'raspado', 'degrade', 'moicano', 'curto_liso', 'curto_espetado', 'topete', 'curto_cacheado',
  'cacheado', 'black_power', 'medio', 'longo', 'longo_preso', 'dreads'];
export const IDX_ESTILO = Object.fromEntries(ESTILOS_CABELO.map((e, i) => [e, i]));

/**
 * O `look.hair` do TM → os penteados daqui. Os de vários (o "short" do TM é o curto de todo tipo) saem de um sorteio fixo pelo
 * jogador (o tmId), sempre o mesmo.
 */
export const LOOK_TM = {
  short: ['degrade', 'curto_liso', 'curto_espetado', 'topete', 'moicano', 'degrade'],
  buzz: ['raspado'],
  curly: ['curto_cacheado', 'cacheado'],
  afro: ['black_power'],
  bald: ['careca'],
  bun: ['longo_preso'],
  long: ['medio', 'longo'],
};

// os fictícios: a mistura de penteados do futebol brasileiro de hoje (pesos em %), pela faixa do tom de pele do manequim
// (render/jogador3d.js PELES: 0–3 claros, 4–7 escuros) — o degradê e o raspado na frente, o volumoso mais nos escuros
const MISTURA = {
  claro: { degrade: 22, curto_liso: 14, raspado: 12, curto_espetado: 10, topete: 9, moicano: 5, medio: 8, longo: 4, longo_preso: 3,
    curto_cacheado: 5, cacheado: 5, careca: 3 },
  escuro: { degrade: 22, raspado: 20, curto_cacheado: 14, moicano: 7, black_power: 7, dreads: 6, cacheado: 6, careca: 5, curto_liso: 4,
    curto_espetado: 4, topete: 3, longo_preso: 2 },
};
const MISTURA_ARBITRO = { raspado: 30, degrade: 25, curto_liso: 25, careca: 20 };
const MISTURA_TECNICO = { curto_liso: 30, topete: 25, raspado: 20, careca: 25 };

/** O mesmo sorteio fixo pelo id do manequim (render/jogador3d.js): id inteiro, s = o canal. [0, 1). */
export function sorteio(id, s) {
  let h = Math.imul((id | 0) + 0x9e37, 0x85ebca6b) ^ Math.imul(s, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
/** Hash de texto → [0, 1) (FNV-1a): a escolha entre os penteados de um `look` pelo tmId. */
export function hashTexto(t) {
  let h = 0x811c9dc5;
  const s = String(t);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 12)) >>> 0) / 4294967296;
}
function porPeso(mistura, r) {
  const ent = Object.entries(mistura), tot = ent.reduce((a, [, p]) => a + p, 0);
  let x = r * tot;
  for (const [e, p] of ent) { if (x < p) return e; x -= p; }
  return ent[ent.length - 1][0];
}

/**
 * O penteado e a cor de um jogador: {estilo (nome), cor '#rrggbb' (sRGB), origem 'foto' | 'look' | 'id'} (null: o `foto.estilo`
 * 'nenhum' dos testes).
 * j = {id, tecnico?, arbitro?, foto?: {estilo, cor} (o do <liga>-cabelo.json), look?: {hair, hairColor}, tmId?, peleIdx (0–7, o
 * do manequim), corId '#rrggbb' (a do manequim)}.
 */
export function cabeloDoJogador(j) {
  if (j.foto?.estilo === 'nenhum') return null;   // (testes e medidas: o jogador sem o cabelo 3D, como antes)
  if (j.foto && IDX_ESTILO[j.foto.estilo] != null && /^#[0-9a-f]{6}$/i.test(j.foto.cor ?? '')) return { estilo: j.foto.estilo, cor: j.foto.cor, origem: 'foto' };
  const lk = j.look;
  if (lk && LOOK_TM[lk.hair]) {
    const op = LOOK_TM[lk.hair];
    const estilo = op[Math.floor(hashTexto('cabelo:' + (j.tmId ?? j.id)) * op.length)];
    const cor = /^#[0-9a-f]{6}$/i.test(lk.hairColor ?? '') ? lk.hairColor : j.corId;
    return { estilo, cor, origem: 'look' };
  }
  const mistura = j.tecnico ? MISTURA_TECNICO : j.arbitro ? MISTURA_ARBITRO : (j.peleIdx ?? 0) >= 4 ? MISTURA.escuro : MISTURA.claro;
  return { estilo: porPeso(mistura, sorteio(j.id, 3)), cor: j.corId, origem: 'id' };
}

/**
 * A pele tirada da FOTO do jogador no TM (o `look` do pedido: skin '#rrggbb' com skinFoto — tm3d.js aparencia, as cores de
 * legacy-total-match/assets/cores-jogadores.json; dono, 30/11: "as cores e rostos tem que ser iguais"), ou null: sem o rosto
 * real, o corpo e a cabeça do jogador usam ela (render/jogador3d.js linhaKit); o look sem skinFoto é o SORTEIO do TM e fica de
 * fora (o sorteio pelo id do manequim, como antes).
 */
export function peleDoLook(look) {
  return look && look.skinFoto === true && /^#[0-9a-f]{6}$/i.test(look.skin ?? '') ? look.skin.toLowerCase() : null;
}

/**
 * Lê a biblioteca: indice = o JSON de cabelos.json, bin = ArrayBuffer de cabelos.bin. Devolve {estilos: [{id, couro: [u0, v0,
 * du, dv] | null, lods: [{nv, ntri, ncasco, pos, uv, nor, idx, esfera} | null] × 4}], d, vcouro, centro, atlas}. Uma LOD igual à
 * anterior é o MESMO objeto (a mesma geometria).
 */
export function lerCabelos(indice, bin) {
  if (bin.byteLength !== indice.bin.bytes) throw new Error(`cabelos.bin com ${bin.byteLength} bytes (o índice diz ${indice.bin.bytes})`);
  const mn = indice.caixa.min, mx = indice.caixa.max, C = indice.centro;
  const cache = new Map();
  const estilos = indice.estilos.map(e => ({
    id: e.id,
    couro: e.couro ?? null,
    lods: (e.lods ?? [null, null, null, null]).map(l => {
      if (!l) return null;
      if (cache.has(l.pos)) return cache.get(l.pos);
      const q = new Int16Array(bin, l.pos, l.nv * 3), pos = new Float32Array(l.nv * 3);
      for (let i = 0; i < l.nv * 3; i++) { const k = i % 3; pos[i] = mn[k] + ((q[i] + 32767) / 65534) * (mx[k] - mn[k]); }
      const qu = new Uint16Array(bin, l.uv, l.nv * 2), uv = new Float32Array(l.nv * 2);
      for (let i = 0; i < l.nv * 2; i++) uv[i] = qu[i] / 65535;
      const idx = new Uint16Array(bin, l.idx, l.ntri * 3);
      const g = { nv: l.nv, ntri: l.ntri, ncasco: l.ncasco, pos, uv, idx, nor: normaisCabelo(pos, idx, l.ncasco, C), esfera: l.esfera };
      cache.set(l.pos, g);
      return g;
    }),
  }));
  return { estilos, d: indice.d, vcouro: indice.vcouro, centro: C, atlas: indice.atlas, folga: indice.folga };
}

/**
 * As normais de iluminação do cabelo (a mesma conta de tools/humano/cabelos.py normal_radial): o raio a partir do centro do
 * crânio + k × a normal da superfície (no sentido do raio) — o casco com k 0,6, os cards com 0,35. Com o raio na frente, os
 * cards de dois lados ganham a luz do volume do penteado (o recorte de cada tira some).
 */
export function normaisCabelo(pos, idx, ncasco, C) {
  const n = pos.length / 3, sup = new Float32Array(n * 3), out = new Float32Array(n * 3);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const v of [a, b, c]) {
      // (o sentido de cada face pelo raio: os cards não têm frente)
      const rx = pos[v] - C[0], ry = pos[v + 1] - C[1], rz = pos[v + 2] - C[2], s = nx * rx + ny * ry + nz * rz >= 0 ? 1 : -1;
      sup[v] += s * nx; sup[v + 1] += s * ny; sup[v + 2] += s * nz;
    }
  }
  for (let v = 0; v < n; v++) {
    const i = v * 3;
    let rx = pos[i] - C[0], ry = pos[i + 1] - C[1], rz = pos[i + 2] - C[2];
    const lr = Math.hypot(rx, ry, rz) || 1; rx /= lr; ry /= lr; rz /= lr;
    let sx = sup[i], sy = sup[i + 1], sz = sup[i + 2];
    const ls = Math.hypot(sx, sy, sz) || 1; sx /= ls; sy /= ls; sz /= ls;
    const k = v < ncasco ? 0.6 : 0.35;
    let x = rx + k * sx, y = ry + k * sy, z = rz + k * sz;
    const l = Math.hypot(x, y, z) || 1;
    out[i] = x / l; out[i + 1] = y / l; out[i + 2] = z / l;
  }
  return out;
}
