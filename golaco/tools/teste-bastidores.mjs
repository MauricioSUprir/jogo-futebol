// A câmera de "bastidores" da pausa (item 95; dono, 13/12: o "vai" da alternativa do "Depende do dono" 18 — "o fundo da pausa com a
// câmera de bastidores do FC 24"; contrato "Pausa (item 58)", parte "Bastidores"; PESQUISA-ESTADIO.md §7.4.1). A conta pura
// js/render/bastidores.js, sem navegador (a página: teste-pausa-tela P3b):
//  B1 o enquadramento: a lente na altura do peito, a BASTIDORES.distancia dele, fov 14°; o assunto (de pé, a cabeça a 1,75 m) cai
//     na fração `sx` pedida da largura (±0,01) em 16:9, 844×390 (2,16) e 4:3, com o corpo inteiro no quadro (o alto da cabeça e os
//     pés dentro, ≥ 75% da altura; ≥ 55% no 4:3) — a mesma conta de projeção da camera.js (o fov fixo de 16:9; mais estreito, a
//     mesma largura)
//  B2 o rosto: sem nada em volta, a lente fica no três-quartos da FRENTE dele (o 1º rumo, 35°)
//  B3 ninguém no caminho: com um jogador entre a lente do 1º rumo e ele, a lente vai a outro rumo sem ninguém (tapando 0)
//  B4 o estádio: em todo ponto do campo (de 3,5 em 3,5 m, até a linha e a 1 m fora dela; e o goleiro na linha do gol) × 8 rumos do
//     corpo, no Estádio Golaço, no
//     Maracanã e numa amostra das formas genéricas da base: há plano (≥ 99%), a lente fora de qualquer sólido e os raios até o peito
//     e até os joelhos sem atravessar nada (as placas, o gol, os bancos, a arquibancada) — o árbitro é o estadio-forma.js solidoEm,
//     contado aqui; nenhuma lente além de |x| 62 / |z| 44
//  B5 a pureza: o módulo não importa nada (nem three, nem DOM) e não está no fecho do hash (só desenho)
//  B6 as contas da página: o assunto (o controlado; sem ele, o mais perto da bola, nunca o treinador), a fração da largura (o meio da
//     janela entre a metade do degradê da faixa e o cartão; sem janela, atrás do degradê) e a caixa projetada
// Na base (sem o módulo) REPROVA: o import dentro de try/catch vira REPROVOU.
//   node tools/teste-bastidores.mjs [--js <pasta js>]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ia = process.argv.indexOf('--js');
const JS = ia > 0 ? path.resolve(process.argv[ia + 1]) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../js');
const imp = f => import(pathToFileURL(path.join(JS, f)).href);
const res = [];
const meta = (nome, medido, alvo, ok) => { res.push({ nome, medido, alvo, ok: !!ok }); console.log(`${ok ? 'PASSOU  ' : 'REPROVOU'}  ${nome}\n          ${medido}  (alvo: ${alvo})`); };
let BA = null, erro = null;
try { BA = await imp('render/bastidores.js'); } catch (e) { erro = e.code ?? String(e.message).split('\n')[0]; }
if (!BA) {
  meta('B0 o módulo js/render/bastidores.js', `não carregou (${erro})`, 'carrega', false);
  console.log('\nteste-bastidores: REPROVOU');
  process.exit(1);
}
const F = await imp('estadio-forma.js');
const { CAMPO } = await imp('config.js');
const B = BA.BASTIDORES, D = BA.distanciaBastidores();
const graus = r => (r * 180) / Math.PI;

/** A projeção de um ponto pela câmera {de, para, fov} na tela de aspecto `asp` (a conta da camera.js: fov fixo de 16:9). */
function projetar(pl, asp, X) {
  const [cx, cy, cz] = pl.de, f = norm([pl.para[0] - cx, pl.para[1] - cy, pl.para[2] - cz]);
  const r = norm(cruz(f, [0, 1, 0])), u = cruz(r, f);
  const v = [X[0] - cx, X[1] - cy, X[2] - cz];
  const xc = dot(v, r), yc = dot(v, u), zc = dot(v, f);
  const tv = Math.tan((pl.fov * Math.PI) / 360) * Math.max(1, 16 / 9 / asp);
  return { x: (xc / (zc * tv * asp) + 1) / 2, y: (1 - yc / (zc * tv)) / 2, z: zc };
}
function norm(a) { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }
function cruz(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

// ---- B1: o enquadramento
{
  const out = [], ruins = [];
  for (const [nome, asp] of [['16:9', 16 / 9], ['844×390', 844 / 390], ['4:3', 4 / 3]]) {
    for (const sx of [0.4, 0.5, 0.62]) {
      const suj = { x: 10, z: -5, rumo: 0.7, cabecaY: 1.75 };
      const pl = BA.planoBastidores(suj, [], { aspecto: asp, sx, solidoEm: F.solidoEm });
      if (!pl) { ruins.push(`${nome} sx ${sx}: sem plano`); continue; }
      const peito = projetar(pl, asp, [suj.x, 1.25, suj.z]), topo = projetar(pl, asp, [suj.x, 1.9, suj.z]), pe = projetar(pl, asp, [suj.x, 0, suj.z]);
      const dist = Math.hypot(pl.de[0] - suj.x, pl.de[2] - suj.z), h = pe.y - topo.y;
      out.push(`${nome} sx ${sx}: x ${peito.x.toFixed(3)}, cabeça ${topo.y.toFixed(2)}, pés ${pe.y.toFixed(2)}, ${(h * 100).toFixed(0)}% da altura`);
      if (Math.abs(peito.x - sx) > 0.01) ruins.push(`${nome} sx ${sx}: o peito em ${peito.x.toFixed(3)}`);
      if (topo.y < 0 || pe.y > 1 || h < (asp < 16 / 9 ? 0.55 : 0.75)) ruins.push(`${nome} sx ${sx}: o corpo ${topo.y.toFixed(2)}–${pe.y.toFixed(2)}`);
      if (Math.abs(dist - D) > 0.01 || Math.abs(pl.de[1] - B.lente) > 1e-9 || pl.fov !== B.fov) ruins.push(`${nome}: a lente a ${dist.toFixed(2)} m, ${pl.de[1]} m de altura, fov ${pl.fov}`);
    }
  }
  meta('B1 o enquadramento: o assunto na fração pedida da largura (±0,01), inteiro e com ≥ 75% da altura (≥ 55% no 4:3: a mesma largura de 16:9), a lente a D do peito, fov 14°',
    `D ${D.toFixed(2)} m; ${out.slice(0, 3).join(' · ')} …${ruins.length ? ` — ${ruins.slice(0, 4).join('; ')}` : ''}`, 'em 16:9, 844×390 e 4:3', !ruins.length);
}
// ---- B2: o rosto (o três-quartos da frente)
{
  const ruins = [], out = [];
  for (const rumo of [0, 1.2, Math.PI, -2]) {
    const suj = { x: -6, z: 4, rumo };
    const pl = BA.planoBastidores(suj, [], { aspecto: 16 / 9, sx: 0.5, solidoEm: F.solidoEm });
    if (!pl) { ruins.push(`rumo ${rumo}: sem plano`); continue; }
    const ang = Math.atan2(pl.de[2] - suj.z, pl.de[0] - suj.x) - rumo, a = graus(Math.atan2(Math.sin(ang), Math.cos(ang)));
    out.push(`${graus(rumo).toFixed(0)}° → ${a.toFixed(0)}°`);
    if (Math.abs(Math.abs(a) - 35) > 0.5 || pl.rumo !== 35) ruins.push(`rumo ${rumo}: a lente a ${a.toFixed(1)}° da frente`);
  }
  meta('B2 sem nada em volta, a lente no três-quartos da frente dele (35°)', out.join(', ') + (ruins.length ? ` — ${ruins.join('; ')}` : ''), '35°', !ruins.length);
}
// ---- B3: ninguém no caminho
{
  const suj = { x: 0, z: 0, rumo: 0 };
  const a = (35 * Math.PI) / 180, meio = [Math.cos(a) * D * 0.5, Math.sin(a) * D * 0.5];
  const pl0 = BA.planoBastidores(suj, [], { aspecto: 16 / 9, sx: 0.5, solidoEm: F.solidoEm });
  const pl = BA.planoBastidores(suj, [{ x: meio[0], z: meio[1] }], { aspecto: 16 / 9, sx: 0.5, solidoEm: F.solidoEm });
  const n0 = BA.tapando(pl0.de[0], pl0.de[2], 0, 0, [{ x: meio[0], z: meio[1] }]);
  meta('B3 com alguém entre a lente do 1º rumo e ele, outro rumo sem ninguém no caminho',
    `sem ninguém: ${pl0.rumo}° (com o outro ali, tapando ${n0}); com ele: ${pl?.rumo}°, tapando ${pl?.tapando}`, 'outro rumo, tapando 0', !!pl && n0 === 1 && pl.rumo !== 35 && pl.tapando === 0);
}
// ---- B4: o estádio (a lente fora dos sólidos e os raios livres) no Golaço, no Maracanã e numa amostra das formas da base
{
  const formas = [['Golaço', null]];
  try {
    const base = JSON.parse(fs.readFileSync(path.join(JS, '../assets/tm/estadios.json'), 'utf8'));
    const PL = await imp('estadio-planta.js'), GEN = await imp('estadio-generico.js');
    if (base.estadios.maracana?.forma) formas.push(['Maracanã', () => PL.criarPlanta(PL.validarForma(base.estadios.maracana.forma))]);
    const gen = Object.entries(base.estadios).filter(([, e]) => e.forma && e.forma.entorno !== 'maracana');
    for (let i = 0; i < gen.length; i += Math.max(1, Math.floor(gen.length / 6))) formas.push([gen[i][0], () => GEN.criarPlantaGenerica(gen[i][1].forma)]);
  } catch (e) { formas.push(['(a base dos estádios não carregou)', 'erro']); }
  const MX = CAMPO.meioX, MZ = CAMPO.meioZ;
  let n = 0, sem = 0;
  const ruins = [], semLista = [];
  // (o árbitro: 1 amostra a cada 5 cm, a folga de 2 cm — o módulo amostra a cada 12 cm com 5 cm de folga —, sem os últimos 0,6 m
  // junto dele: o goleiro na linha fica dentro da caixa sólida do gol)
  const bate = (x0, y0, z0, x1, y1, z1) => { const L = Math.hypot(x1 - x0, y1 - y0, z1 - z0), n = Math.ceil(L / 0.05); for (let k = 1; k < n; k++) { const t = k / n; if (t > 1 - B.perto / L) break; if (F.solidoEm(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, 0.02, false)) return true; } return false; };
  for (const [nome, criar] of formas) {
    if (criar === 'erro') { ruins.push(nome); continue; }
    F.definirForma(criar ? criar() : null);
    // (o campo de 3,5 em 3,5 m e o goleiro na linha do gol, dos dois lados: x ±52,3, z −3, 0 e 3)
    const pontos = [];
    for (let x = -MX - 1; x <= MX + 1; x += 3.5) for (let z = -MZ - 1; z <= MZ + 1; z += 3.5) pontos.push([x, z, false]);
    for (const x of [-(MX - 0.2), MX - 0.2]) for (const z of [-3, 0, 3]) pontos.push([x, z, true]);
    for (const [x, z, linha] of pontos) for (let k = 0; k < 8; k++) {
      const suj = { x, z, rumo: (k * Math.PI) / 4 + 0.2 };
      // (o assunto não pode estar dentro de um sólido: atrás do gol, nas placas — menos o goleiro na linha, dentro da caixa do gol)
      if (!linha && F.solidoEm(x, 1.2, z, 0.3, false)) continue;
      n++;
      const pl = BA.planoBastidores(suj, [], { aspecto: 844 / 390, sx: 0.47, solidoEm: F.solidoEm });
      if (!pl) { sem++; if (semLista.length < 4) semLista.push(`${nome} (${x}, ${z}) ${k * 45}°`); continue; }
      const [cx, cy, cz] = pl.de;
      if (F.solidoEm(cx, cy, cz, 0.3, false)) ruins.push(`${nome} (${x}, ${z}): a lente dentro de ${F.solidoEm(cx, cy, cz, 0.3, false)}`);
      else if (bate(cx, cy, cz, x, 1.25, z) || bate(cx, cy, cz, x, 0.5, z)) ruins.push(`${nome} (${x}, ${z}) ${k * 45}°: um raio atravessa algo`);
      else if (Math.abs(cx) > B.limiteX || Math.abs(cz) > B.limiteZ) ruins.push(`${nome} (${x}, ${z}): a lente em (${cx.toFixed(1)}, ${cz.toFixed(1)})`);
    }
  }
  F.definirForma(null);
  meta(`B4 o estádio: em todo ponto do campo × 8 rumos (${formas.length} estádios: o Golaço, o Maracanã e ${formas.length - 2} formas da base) há plano, a lente fora dos sólidos e os raios livres`,
    `${n} casos; sem plano ${sem} (${((sem / Math.max(1, n)) * 100).toFixed(2)}%${semLista.length ? `: ${semLista.join(', ')}` : ''}); problemas ${ruins.length}${ruins.length ? `: ${ruins.slice(0, 4).join(' | ')}` : ''}`,
    'plano em ≥ 99%; 0 problemas', n > 1000 && sem / n <= 0.01 && !ruins.length);
}
// ---- B6: o assunto e o lugar dele na tela (as contas da página, puras)
{
  const ruins = [];
  const L = [{ id: 7, x: 0, z: 0 }, { id: 9, x: 5, z: 1 }, { id: 210, x: 1, z: 1, tecnico: true }, { id: 3, x: 20, z: 0 }];
  if (BA.assuntoBastidores?.(L, 9, { x: 0, z: 0 })?.id !== 9) ruins.push('o controlado presente não é o assunto');
  if (BA.assuntoBastidores?.(L, 99, { x: 1.2, z: 1.1 })?.id !== 7) ruins.push('sem o controlado, não é o mais perto da bola (o treinador não conta)');
  const pc = BA.fracaoBastidores?.(1280, 358, 230, 805, 0), cel = BA.fracaoBastidores?.(844, 311, 101, 451, 47);
  const sem = BA.fracaoBastidores?.(667, 277, 80, 290, 47), semCartao = BA.fracaoBastidores?.(1280, 358, 230, null, 0), semFaixa = BA.fracaoBastidores?.(844, null, 101, 451, 47);
  if (Math.abs(pc - (473 + 797) / 2 / 1280) > 1e-9) ruins.push(`PC ${pc}`);
  if (Math.abs(cel - (361.5 + 443) / 2 / 844) > 1e-9) ruins.push(`celular ${cel}`);
  if (Math.abs(sem - (277 + 282) / 2 / 667) > 1e-9) ruins.push(`sem janela ${sem}`);
  if (Math.abs(semCartao - (473 + 1264) / 2 / 1280) > 1e-9 || semFaixa !== 0.5) ruins.push(`sem o cartão ${semCartao}, sem a faixa ${semFaixa}`);
  const cx = BA.caixaNaTela?.(new Float32Array(19 * 3).map((_, i) => (i % 3 === 1 ? 0.5 : 0)), { cabeca: 4, peito: 2, pelve: 0, tornozeloE: 13, tornozeloD: 17, maoE: 7, maoD: 10 }, 100, 50, () => ({ x: 0, y: 0, z: 0.5 }));
  if (!cx || cx.x0 !== 50 || cx.y0 !== 25 || !cx.frente) ruins.push('a caixa na tela');
  meta('B6 o assunto (o controlado; sem ele, o mais perto da bola, nunca o treinador) e a fração da tela (o meio da janela entre a faixa e o cartão; sem janela, atrás do degradê)',
    `PC ${pc?.toFixed(3)}, celular ${cel?.toFixed(3)}, sem janela ${sem?.toFixed(3)}, sem o cartão ${semCartao?.toFixed(3)}${ruins.length ? ` — ${ruins.join('; ')}` : ''}`, 'as contas certas', !ruins.length);
}
// ---- B5: a pureza
{
  const txt = fs.readFileSync(path.join(JS, 'render/bastidores.js'), 'utf8');
  const imports = [...txt.matchAll(/^\s*import\s.+$/gm)].map(m => m[0]);
  const dom = /\b(document|window|navigator|THREE)\b/.test(txt.replace(/\/\/.*$/gm, ''));
  let noFecho = null;
  try {
    const { execFileSync } = await import('node:child_process');
    const saida = execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), 'fecho-hash.mjs')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    noFecho = /bastidores/.test(saida);
  } catch (_) { noFecho = null; }
  meta('B5 a pureza: nenhum import (nem three, nem DOM) e fora do fecho do hash', `imports ${imports.length}; DOM/three ${dom ? 'SIM' : 'não'}; no fecho ${noFecho == null ? '(não conferido)' : noFecho ? 'SIM' : 'não'}`,
    '0 imports, sem DOM, fora do fecho', imports.length === 0 && !dom && noFecho !== true);
}
const ok = res.every(r => r.ok);
console.log(ok ? '\nteste-bastidores: PASSOU' : '\nteste-bastidores: REPROVOU');
process.exit(ok ? 0 : 1);
