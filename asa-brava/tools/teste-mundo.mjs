// node asa-brava/tools/teste-mundo.mjs — a geometria procedural em Node.
import { semear, altura, bruta, saida } from '../js/terreno.js';
import { relevo, objetos, arcosDoBloco } from '../js/gerador.js';
import { MUNDO } from '../js/config.js';
let ruim = 0; const ok = (c, t) => { console.log((c ? '  ok  ' : 'FALHA ') + t); if (!c) ruim++; };
const soma = m => (m ? JSON.stringify(m) : 0);
let maxT = 0, nan = 0, terra = 0, tot = 0, arcos = 0, costura = 0, inicio = -99, biomas = new Set(), tR = 0, nR = 0, pior = 0, vira = 0, faces = 0, solto = 0, maxO = 0, arcoVira = 0; const tipos = new Set();
for (const s of [1, 2, 1234, 9999]) {
  semear(s); for (let i = 0; i < 300; i++) { const r = Math.random() * 500, a = Math.random() * 6.28; inicio = Math.max(inicio, altura(MUNDO.x0 + Math.cos(a) * r, MUNDO.z0 + Math.sin(a) * r)); }
  for (let i = -7; i < 8; i++) for (let j = -7; j < 8; j++) {
    const t = performance.now(), m = relevo(i, j, 40); const d = performance.now() - t; tR += d; nR++; pior = Math.max(pior, d); tot++; if (m) terra++;
    if (bruta(i * 1200, j * 1200) > 0) biomas.add(saida.bioma); const o = objetos(i, j), c = arcosDoBloco(i, j); if (c) arcos++;
    for (const x of [m, c]) if (x) { maxT = Math.max(maxT, x.idx.length / 3); const V = x.pos.length / 3; if (x.pos.some(q => !Number.isFinite(q)) || x.nor.some(q => !Number.isFinite(q)) || x.bio.length !== V * 4 || x.idx.some(q => q >= V)) nan++; }
    for (const t in o) { const d = o[t]; if (d.some(q => !Number.isFinite(q)) || d.length % 6) nan++; tipos.add(t); maxO = Math.max(maxO, d.length / 6); for (let k = 0; k < d.length; k += 6) if (t !== 'veleiro' && Math.abs(altura(i * 1200 + d[k], j * 1200 + d[k + 2]) - d[k + 1]) > 7) solto++; }
    if (c) for (let k = 0; k < c.idx.length; k += 3) { const [A, E, D] = [0, 1, 2].map(q => c.pos.slice(c.idx[k + q] * 3, c.idx[k + q] * 3 + 3)), n = c.nor.slice(c.idx[k] * 3, c.idx[k] * 3 + 3), u = E.map((q, w) => q - A[w]), v = D.map((q, w) => q - A[w]); if ((u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] < 0) arcoVira++; }
    if (m) for (let k = 0; k < 41 * 41; k += 7) { const x = m.pos[k * 3], y = m.pos[k * 3 + 1], z = m.pos[k * 3 + 2]; costura = Math.max(costura, Math.abs(altura(i * 1200 + x + 1e-7, j * 1200 + z + 1e-7) - y)); if (m.nor[k * 3 + 1] <= 0) vira++; faces++; }
  }
}
semear(7); const a = [soma(relevo(3, 2, 20)), soma(objetos(3, 2)), altura(900000.5, -700000.5)]; semear(8); const b = [soma(relevo(3, 2, 20)), soma(objetos(3, 2))]; semear(7); objetos(9, 9);
ok(JSON.stringify(a) === JSON.stringify([soma(relevo(3, 2, 20)), soma(objetos(3, 2)), altura(900000.5, -700000.5)]), 'mesma semente = mesmo mundo, em qualquer ordem'); ok(a[0] !== b[0], 'outra semente = outro mundo');
ok(!nan, 'sem NaN'); ok(!solto, 'todo modelo no chão'); ok(!arcoVira, 'arcos virados para fora (' + arcoVira + ')'); ok(tipos.size === 11, 'os 11 modelos aparecem: ' + [...tipos]); ok(inicio < 0, `a partida é sobre o mar (${inicio.toFixed(0)} m)`); ok(costura < .01, `desenho = física (${costura.toFixed(4)} m)`); ok(!vira, `${faces} normais do chão para cima`);
ok(terra / tot > .25 && terra / tot < .85, `${(100 * terra / tot).toFixed(0)}% dos blocos com terra`); ok(biomas.size === 4, 'os 4 biomas aparecem'); ok(arcos > 20, `${arcos} arcos em ${tot} blocos`);
{ const { predios, urbano, orla, CID } = await import('../js/cidade.js'), { sorteioDe } = await import('../js/terreno.js'); semear(1234); const P = predios(sorteioDe(5, 5, 5)); let fora = 0, alto = 0; for (const p of P) { if (!urbano(p.x, p.z) || Math.abs(altura(p.x, p.z) - CID.piso) > .6) fora++; alto = Math.max(alto, p.y + p.h); }
  ok(P.length > 250 && !fora, `cidade: ${P.length} volumes de prédio no plano (${fora} fora), o mais alto com ${alto | 0} m`); ok(altura(0, 2000) < 0 && altura(0, 1170) > 0 && altura(0, 1170) < 5, 'enseada com praia'); }
{ const { ONDAS, alturaOnda } = await import('../js/ondas.js'); let m = 0; for (let i = 0; i < 20000; i++) m = Math.max(m, Math.abs(alturaOnda(i * 7.3, i * 3.1, i * .13))); ok(m > .6 && m < 1.6, `ondas de Gerstner: crista até ${m.toFixed(2)} m (o jato não passa abaixo de 7)`); ok(ONDAS.every(o => o[4] <= 1), 'nenhuma onda dá laço (inclinação ≤ 1)'); }
console.log(`  bloco de perto: ${(tR / nR).toFixed(1)} ms em média, pior ${pior.toFixed(0)} ms; até ${maxT | 0} triângulos`); process.exit(ruim ? 1 : 0);
