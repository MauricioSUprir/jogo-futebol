// Estádios de FORMA GENÉRICA (js/estadio-generico.js, pura; pedido do dono de 21/10: "quero isso com todos os estádios do
// jogo"): cada estádio da base (assets/tm/estadios.json) com `forma` de uma das famílias — tigela, inglesa, arena, pista,
// pequeno — e os 5 de exemplo (um de cada família, com o pior caso de cada uma) contra as metas do Maracanã
// (tools/teste-estadio-forma.mjs) e o que já existe (o gramado e a simulação não mudam):
//   G1) a forma é válida e a família é a da pesquisa; a 1ª fileira contém a quina das placas (≥ 1,5 m) e a do lado de cá
//       passa pela boca do túnel em x = 0 (na pista, mais longe e com a caixa do túnel por cima da pista);
//   G2) os lugares da torcida: no degrau (≤ 5 cm; o piso da fileira da grade: item 69), nenhum na boca do túnel, a cabeça fora dos sólidos, entre 3 mil e
//       30 mil (G.TETO_LUGARES: o teto da Alta desde o item 69, PR 4; antes 26 mil), em todo setor que tem arquibancada; o piso
//       é 3 mil ou metade da capacidade real, o menor (o lote 5 do item 55: nos de 2.500 a 4.000 lugares a grade de verdade
//       dá ~1.700 a 2.900 torcedores — um por cadeira, menos as brechas e as escadas —, e o piso de 3 mil vinha dos grandes);
//   G3) a festa no lugar: as n bandeiras de mastro (bandeiras.js lê sempre as n) no degrau, sinalizadores no degrau,
//       faixas do lado de lá sem se encostar e na frente da mureta, bandeirões sem furar cabeça;
//   G4) a câmera de TV (PC e celular, a bola em qualquer lugar) fora dos sólidos que ficam no desenho: atrás da 1ª fileira
//       do lado de cá só com ele escondido (cameraNoLadoDeCa: a arquibancada, o túnel e a cobertura de cá);
//   G5) os trilhos do pré-jogo (3 modos + abertura) fora dos sólidos com 0,5 m de folga, inclinação −60…+20° e fov
//       20–60°, o túnel por dentro do corredor;
//   G6) clássico: cada metade com a sua torcida; G7) desempenho: a planta ≤ 120 ms e os lugares ≤ 900 ms (Node);
//   G8) sem forma nada muda (os sólidos num grid e a torcida de hoje);
//   G9) os homônimos (item 8 da FILA: o jogo acha o homônimo pelo clube mandante, identidade.js acharEstadio): o da MESMA
//       cidade de um estádio com forma tem a MESMA forma (o Centenário de Montevidéu do Montevideo City Torque) e todo homônimo
//       do Brasil tem forma válida (o Centenário de Caxias do Sul); os de OUTRA cidade com forma entram nos casos G1–G7
//       como "<chave>|<cidade>";
//   G10) os lotes do item 55 da FILA (tools/estadios/lotes.json: a lista FIXA de cada lote; os entregues): cada estádio do
//       lote com a forma válida (e, com ela, nos casos G1–G7) e toda entrada da base acima do PISO do menor lote entregue
//       (o `piso` de cada lote: 30 mil no lote 2, 20 mil no lote 3, 10 mil no lote 4 e 0 no lote 5, a base inteira) com forma;
//   G11) as colunas nos planos do pré-jogo (lib/colunas-plano.mjs, a conta nas 3 qualidades e nas 2 telas): nenhum pilar da
//       cobertura e nenhuma torre ou poste de refletor na frente do assunto do plano, no terço do meio do quadro, com ≥ 2% da
//       largura e ≥ 35% da altura (no plano geral a câmera anda dentro da arquibancada de cá, com o pilar a 5–10 m da lente; na
//       fachada, a torre do meio cobria o nome), e a câmera nunca a menos de 1 m de um pilar. Conserto: o vão no meio do lado
//       (`cob.vao: {ca, la}`; na torre, `vao` na marca) no tools/estadios/ajustes-forma.json. Os mastros que seguram a cobertura
//       (a marca do estádio) ficam: só informados.
//   node tools/teste-estadio-generico.mjs [--js <pasta js>] [--so chave1,chave2] [--rapido (só os 5 de exemplo)] [--extra <json>]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { tabelaTexto, fmt } from './lib/medidas.mjs';

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const pastaJs = args.includes('--js') ? path.resolve(arg('--js')) : path.resolve(path.dirname(new URL(import.meta.url).pathname), '../js');
const imp = f => import(pathToFileURL(path.join(pastaJs, f)).href);
const linhas = [['teste', 'medido', 'meta', 'resultado']];
let falhas = 0;
function reg(nome, medido, meta, ok) { linhas.push([nome, medido, meta, ok ? 'PASSOU' : 'REPROVOU']); if (!ok) falhas++; }

// os 5 de exemplo: o pior caso de cada família (o pequeno sem um fundo, a pista com a caixa do túnel, a inglesa de cantos
// abertos com os lados bem diferentes, a tigela funda com montanhas e lago, a arena com telões e a pele de LED)
export const EXEMPLOS = {
  'ex inglesa': { familia: 'inglesa', planta: 'retangular', cantos: 'abertos', recuo: [7.5, 9], lados: { la: [38, 22, 2, 1, 1], ca: [44, 28, 2, 1, 1], fa: [32, 18, 1, 1, 0], fb: [26, 14, 1, 1, 0] }, cob: { tipo: 'por_arquibancada', sust: 'pilares', vao: { ca: 16, la: 12 } }, capacidade: 61000, entorno: { tipo: 'residencial' } },
  'ex arena': { familia: 'arena', planta: 'retangular_cantos_curvos', cantos: 'fechados', recuo: [8, 10], lados: { la: [40, 30, 2, 1, 1], ca: [40, 30, 2, 1, 1], fa: [36, 27, 2, 1, 0], fb: [36, 27, 2, 1, 0] }, cob: { tipo: 'total', sust: 'trelica' }, capacidade: 43000, marcas: [{ tipo: 'telao' }, { tipo: 'pele_led', cor: '#e3262e' }], entorno: { tipo: 'urbano_denso' } },
  'ex tigela': { familia: 'tigela', planta: 'oval', recuo: [14, 20], lados: { la: [60, 30, 2, 1, 1], ca: [60, 30, 2, 1, 1], fa: [55, 28, 2, 1, 0], fb: [55, 28, 2, 1, 0] }, cob: { tipo: 'anel' }, capacidade: 66000, marcas: [{ tipo: 'rampas_espiral', n: 11 }, { tipo: 'mastros', n: 8 }, { tipo: 'arco', lado: 'la' }], entorno: { tipo: 'parque', relevo: 'montanhas', agua: 'lago', lado: 'fa' } },
  'ex pista': { familia: 'pista', lados: { la: [40, 22, 2, 1, 0], ca: [42, 24, 2, 1, 1], fa: [30, 15, 1, 0, 0], fb: [30, 15, 1, 0, 0] }, cob: { tipo: 'parcial' }, capacidade: 46000, entorno: { tipo: 'campo_aberto', relevo: 'morros', agua: 'rio', lado: 'la' } },
  'ex pequeno': { familia: 'pequeno', lados: { la: [16, 7, 1, 0, 0], ca: [22, 10, 1, 1, 0], fa: [0], fb: [8, 3, 1, 0, 0] }, cob: { tipo: 'parcial', sust: 'pilares', vao: { ca: 16 } }, capacidade: 12000, entorno: { tipo: 'residencial', agua: 'mar', lado: 'fb' } },
};

let G = null;
try { G = await imp('estadio-generico.js'); } catch (_) { G = null; }
if (!G) {
  reg('forma genérica do estádio (js/estadio-generico.js)', 'não existe (só o Maracanã tem forma própria)', 'existe', false);
} else {
  const { CAMPO, ESTADIO, CAMERA } = await imp('config.js');
  const F = await imp('estadio-forma.js');
  const TD = await imp('render/torcida-dados.js');
  const BD = await imp('render/bandeiras-dados.js');
  const R = await imp('prejogo-roteiro.js');
  const CP = await import('./lib/colunas-plano.mjs');
  const COL_LARG = 0.02;   // G11: a coluna que atrapalha (2% da largura do quadro: 17 px no celular 844×390)
  const base = JSON.parse(fs.readFileSync(path.join(pastaJs, '../assets/tm/estadios.json'), 'utf8'));
  // --extra <json>: estádios a mais por cima da base ({chave: {nome, forma}}; as formas novas antes de irem para a base)
  if (arg('--extra', null)) Object.assign(base.estadios, JSON.parse(fs.readFileSync(path.resolve(arg('--extra')), 'utf8')));
  const SO = arg('--so', null)?.split(',') ?? null;
  const casos = Object.entries(EXEMPLOS).map(([k, f]) => [k, f, null]);
  if (!args.includes('--rapido')) for (const [k, e] of Object.entries(base.estadios)) if (e.forma && e.forma.entorno !== 'maracana') casos.push([k, e.forma, e]);
  // os homônimos de OUTRA cidade com a forma própria (os da mesma cidade têm a forma da principal: G9)
  if (!args.includes('--rapido')) {
    for (const [k, l] of Object.entries(base.homonimos ?? {})) for (const h of l) {
      if (h.forma && h.forma.entorno !== 'maracana' && h.cidade !== base.estadios[k]?.cidade) casos.push([`${k}|${h.cidade}`, h.forma, h]);
    }
  }
  // G8 antes de ligar qualquer forma
  const grid = [];
  for (let x = -110; x <= 110; x += 7.3) for (let z = -100; z <= 100; z += 6.1) for (const y of [0.5, 2, 6, 14, 24, 31]) grid.push([x, y, z]);
  const antes = grid.map(([x, y, z]) => F.solidoEm(x, y, z, 0.3, true) + '|' + F.solidoEm(x, y, z, 0.3, false));
  const tAntes = TD.gerarTorcidaNiveis();
  const PX = CAMPO.meioX + CAMPO.entorno + 0.14, PZ = CAMPO.meioZ + CAMPO.entorno + 0.14, T = ESTADIO.tunel;
  const res = { g1: [], g2: [], g3: [], g4: [], g5: [], g6: [], g7: [], g11: [], mastros: [] }, nLug = [];
  let tPlanta = 0, tLug = 0, nCasos = 0;
  // G7 com a máquina dividida (o CI roda vários testes juntos; 22/10: lugares 960 ms numa rodada com a meta 900): o caso que
  // passou da meta é medido mais 2 vezes, numa planta nova, e vale o MENOR dos 3 — a espera na fila do escalonador só soma
  // tempo, nunca tira. Com P, mede os lugares (a planta nova ligada no lugar dela e P religada depois); sem P, a planta.
  const medirDeNovo = (t, meta, bruta, P) => {
    for (let k = 0; k < 2 && t > meta; k++) {
      const t0 = performance.now();
      const Q = G.criarPlantaGenerica(bruta);
      if (!P) { t = Math.min(t, performance.now() - t0); continue; }
      F.definirForma(Q); TD.definirLadoDeCa(Q.cameraNoLadoDeCa); BD.definirFormaBandeiras(Q);
      const t1 = performance.now();
      void Q.lugares;
      t = Math.min(t, performance.now() - t1);
      F.definirForma(P); TD.definirLadoDeCa(P.cameraNoLadoDeCa); BD.definirFormaBandeiras(P);
    }
    return t;
  };
  for (const [chave, bruta] of casos) {
    if (SO && !SO.includes(chave)) continue;
    nCasos++;
    const t0 = performance.now();
    const P = G.criarPlantaGenerica(bruta);
    const t1 = performance.now();
    if (!P) { res.g1.push(`${chave}: inválida`); continue; }
    tPlanta = Math.max(tPlanta, medirDeNovo(t1 - t0, 120, bruta, null));
    // G1
    const folgaQuina = P.rF(Math.atan2(PZ, PX)) - Math.hypot(PX, PZ);
    const frCa = P.rF(Math.PI / 2);
    if (bruta.familia && P.familia !== bruta.familia && !(bruta.pista && P.familia === 'pista')) res.g1.push(`${chave}: família ${P.familia} ≠ ${bruta.familia}`);
    if (folgaQuina < 1.5) res.g1.push(`${chave}: quina ${fmt(folgaQuina, 2)} m`);
    if (frCa < T.z - 0.01 || (!P.forma.pista && Math.abs(frCa - T.z) > 0.01 && P.forma.frente.ca === T.z)) res.g1.push(`${chave}: frente de cá ${fmt(frCa, 2)}`);
    // liga a forma (como render/estadio-generico.js ligarForma, sem o desenho)
    F.definirForma(P); TD.definirLadoDeCa(P.cameraNoLadoDeCa); BD.definirFormaBandeiras(P);
    // G2 lugares
    const t2 = performance.now();
    const L = P.lugares;
    tLug = Math.max(tLug, medirDeNovo(performance.now() - t2, 900, bruta, P));
    nLug.push(L.n);
    let fora = 0, tunel = 0, cabeca = 0, maxErr = 0, k = 0;
    const porSetor = [0, 0, 0, 0], ex = [];
    L.iterar((st, f, a, x, y, z, esc) => {
      porSetor[st]++;
      // o degrau: desde o item 69 (o degrau em escada) o lugar é uma cadeira da grade, no PISO da fileira (P.pisoEm)
      const th = Math.atan2(z, x), s = P.sDe(x, z), e = Math.abs((P.pisoEm ? P.pisoEm(x, z) : P.perfil(s, th)) - y);
      maxErr = Math.max(maxErr, e);
      if (e > 0.05) fora++;
      if (z > 0 && Math.abs(x) < T.largura / 2 + 0.4 && y < T.altura + T.laje + 0.3) tunel++;
      if (k++ % 5 === 0) { const sol = F.solidoEm(x, y + 1.7 * esc, z, 0, true); if (sol) { cabeca++; if (ex.length < 2) ex.push(`${sol} (${fmt(x, 1)}, ${fmt(y, 1)}, ${fmt(z, 1)})`); } }
    });
    const setoresVazios = [0, 1, 2, 3].filter(i => P.forma.lados[G.LADOS[i]].prof > 0 && porSetor[i] < 150);
    // o piso: 3 mil ou metade da capacidade real (a da forma, antes do limite de 3 mil da validação), o menor
    const capReal = Number(bruta.capacidade), pisoLug = Number.isFinite(capReal) && capReal > 0 ? Math.min(3000, 0.5 * capReal) : 3000;
    if (fora || tunel || cabeca || L.n < pisoLug || L.n > (G.TETO_LUGARES ?? 26000) || setoresVazios.length) res.g2.push(`${chave}: ${L.n} (${porSetor.join('/')}) fora ${fora} (máx ${fmt(maxErr * 100, 0)} cm), túnel ${tunel}, cabeça ${cabeca}${ex.length ? ' ' + ex.join(', ') : ''}${setoresVazios.length ? ', setores vazios ' + setoresVazios.join(',') : ''}`);
    // G3 festa
    const band = BD.bandeiras(), errB = band.filter(b => Math.abs(P.perfil(P.sDe(b.x, b.z), Math.atan2(b.z, b.x)) + 1.45 - b.y) > 0.05 || P.sDe(b.x, b.z) < 0).length;
    const sinal = P.sinalizadores(), errS = [];
    for (const kk of ['organizada', 'quinas', 'visitante']) for (const [x, y, z] of sinal[kk]) if (Math.abs(P.perfil(P.sDe(x, z), Math.atan2(z, x)) - y) > 0.05) errS.push(kk);
    const fx = BD.faixas().filter(f => f.setor === 0).sort((a, b) => a.centro - b.centro);
    let encosta = 0, atras = 0;
    for (let i = 0; i < fx.length; i++) {
      if (i && fx[i].centro - fx[i].larg / 2 < fx[i - 1].centro + fx[i - 1].larg / 2 + 0.3) encosta++;
      for (const x of [fx[i].centro - fx[i].larg / 2, fx[i].centro, fx[i].centro + fx[i].larg / 2]) {
        let lo = -Math.PI + 0.01, hi = -0.01; for (let q = 0; q < 40; q++) { const m = (lo + hi) / 2; if (P.rF(m) * Math.cos(m) > x) hi = m; else lo = m; }
        const zF = P.rF(lo) * Math.sin(lo);
        if (fx[i].z - zF < -0.02) atras++;
      }
    }
    let furam = 0;
    for (const b of BD.bandeiroes()) L.iterar((st, f, a, x, y, z, esc) => {
      const d = [x - b.A[0], y - b.A[1], z - b.A[2]];
      const lu = (d[0] * b.U[0] + d[1] * b.U[1] + d[2] * b.U[2]) / (b.larg * b.larg), lv = (d[0] * b.V[0] + d[1] * b.V[1] + d[2] * b.V[2]) / (b.prof * b.prof);
      if (lu < 0 || lu > 1 || lv < 0 || lv > 1) return;
      if ((x - b.A[0]) * b.N[0] + (y + 2.15 * esc - b.A[1]) * b.N[1] + (z - b.A[2]) * b.N[2] > 0) furam++;
    });
    // os 2 bandeirões pelo slot (o shader da torcida e o das bandeiras leem 2: o Barradão, sem o lado de lá, quebrava a página)
    const bb = BD.bandeiroes(), slotsOk = bb.length === 2 && bb[0].slot === 0 && bb[1].slot === 1 && bb.every(b => Number.isFinite(b.larg));
    if (band.length !== 32 || errB || errS.length || encosta || atras || furam || !slotsOk) res.g3.push(`${chave}: bandeiras ${band.length - errB}/${band.length}, sinalizadores fora ${errS.length}, faixas encostadas ${encosta}/atrás ${atras}, cabeças no bandeirão ${furam}${slotsOk ? '' : `, bandeirões ${bb.length} (slots ${bb.map(b => b.slot).join('/')})`}`);
    // G4 câmera de TV
    const ruins = [];
    for (const perfil of [{ d: CAMERA.distancia, h: CAMERA.altura }, { d: CAMERA.celular.distancia, h: CAMERA.celular.altura }]) {
      for (let bx = -50; bx <= 50; bx += 5) for (let bz = -34; bz <= 34; bz += 4) {
        const p = { x: bx * 0.92, y: perfil.h, z: bz + perfil.d };
        const s = P.solido(p.x, p.y, p.z, 0.3, false, false);
        if (s && !P.cameraNoLadoDeCa(p)) ruins.push(`${s} (${fmt(p.x, 0)}, ${fmt(p.y, 1)}, ${fmt(p.z, 0)})`);
      }
    }
    if (ruins.length) res.g4.push(`${chave}: ${ruins.length} (${ruins.slice(0, 2).join(', ')})`);
    // G5 trilhos
    const blo = [], incl = [], tun = [];
    for (const modo of ['completo', 'curto', 'escalacao']) {
      const r = R.criarRoteiro(modo, P.ajustarPlano);
      r.planos.forEach((p, i) => {
        R.pontosDoPlano(r, i, 40).forEach((q, kk) => {
          const s = F.solidoEm(q.p[0], q.p[1], q.p[2], 0.5, true);
          if (s) blo.push(`${modo}/${p.id} #${kk} (${q.p.map(v => fmt(v, 0)).join(', ')}): ${s}`);
          const pitch = Math.atan2(q.l[1] - q.p[1], Math.hypot(q.l[0] - q.p[0], q.l[2] - q.p[2])) * 180 / Math.PI;
          if (pitch < -60 || pitch > 20 || q.fov < 20 || q.fov > 60) incl.push(`${p.id} ${fmt(pitch, 0)}°/${fmt(q.fov, 0)}`);
          if (p.id === 'tunel' && !F.noCorredorDoTunel(q.p[0], q.p[1], q.p[2])) tun.push(kk);
        });
      });
    }
    for (let t = 0; t < 120; t += 4) { const c = P.ajustarAbertura(R.cameraAbertura(t, {})); const s = F.solidoEm(c.px, c.py, c.pz, 0.5, true); if (s) blo.push(`abertura ${t} s: ${s}`); }
    if (blo.length || incl.length || tun.length) res.g5.push(`${chave}: ${blo.length} em sólido (${blo.slice(0, 2).join(' | ')}); ${incl.length} inclinação (${incl.slice(0, 2).join(', ')}); túnel ${tun.length}`);
    // G11 as colunas nos planos do pré-jogo
    for (const m of CP.colunasNosPlanos(R, P, F.DESENHO_TORRES)) {
      if (m.larg < COL_LARG) continue;
      const txt = `${chave}: ${m.tipo} a x ${fmt(m.x, 0)} no plano ${m.plano}, ${fmt(100 * m.larg, 1)}% da largura (${m.tela}, ${m.nCol} colunas)`;
      const lista = m.tipo === 'mastro' ? res.mastros : res.g11, i = lista.findIndex(o => o.chave === chave && o.plano === m.plano);
      if (i < 0) lista.push({ chave, plano: m.plano, larg: m.larg, txt }); else if (lista[i].larg < m.larg) lista[i] = { chave, plano: m.plano, larg: m.larg, txt };
    }
    { const m = CP.cameraPertoDePilar(R, P); if (m.d < 1) res.g11.push({ chave, plano: m.plano, larg: 1 - m.d, txt: `${chave}: a câmera do plano ${m.plano} a ${fmt(m.d, 2)} m do pilar a x ${fmt(m.x, 0)}` }); }
    // G6 clássico
    {
      const Pd = G.criarPlantaGenerica(bruta, { dividida: true });
      const td = TD.gerarTorcidaNiveis(null, null, Pd.lugares);
      const c = { casa: [0, 0], fora: [0, 0] };
      for (let i = 0; i < td.n; i++) { const x = td.pos[4 * i], tm = td.info[4 * i] > 127; if (Math.abs(x) < 3) continue; c[x > 0 ? 'casa' : 'fora'][tm === (x < 0) ? 0 : 1]++; }
      const fc = c.casa[0] / Math.max(1, c.casa[0] + c.casa[1]), ff = c.fora[0] / Math.max(1, c.fora[0] + c.fora[1]);
      if (fc < 0.95 || ff < 0.95) res.g6.push(`${chave}: +x ${fmt(100 * fc, 0)}%, −x ${fmt(100 * ff, 0)}%`);
    }
  }
  F.definirForma(null); TD.definirLadoDeCa(null); BD.definirFormaBandeiras(null);
  const lista = (r, n = 3) => (r.length ? `${r.length}: ${r.slice(0, n).join(' · ')}` : 'todos');
  reg(`G1 a forma é válida (${nCasos} estádios); a quina das placas (≥ 1,5 m) e a boca do túnel`, lista(res.g1), 'todos', res.g1.length === 0);
  nLug.sort((a, b) => a - b);
  reg(`G2 lugares no degrau, fora do túnel e dos sólidos, 3 mil (ou metade da capacidade, o menor)–${Math.round((G.TETO_LUGARES ?? 26000) / 1000)} mil, em todo setor com arquibancada`, `${lista(res.g2)} (de ${nLug[0] ?? 0} a ${nLug[nLug.length - 1] ?? 0} torcedores)`, 'todos', res.g2.length === 0);
  reg('G3 festa: 32 bandeiras e sinalizadores no degrau, faixas sem encostar e na frente da mureta, 2 bandeirões sem furar', lista(res.g3), 'todos', res.g3.length === 0);
  reg('G4 câmera de TV (PC e celular) fora dos sólidos do desenho (o lado de cá escondido atrás da 1ª fileira)', lista(res.g4), 'todos', res.g4.length === 0);
  reg('G5 trilhos do pré-jogo fora dos sólidos (0,5 m), −60…+20°, fov 20–60°, túnel por dentro', lista(res.g5, 2), 'todos', res.g5.length === 0);
  reg('G6 clássico: cada metade com a sua torcida (≥ 95%)', lista(res.g6), 'todos', res.g6.length === 0);
  reg('G7 desempenho em Node: a planta e os lugares (o pior estádio)', `planta ${fmt(tPlanta, 0)} ms; lugares ${fmt(tLug, 0)} ms`, '≤ 120 ms; ≤ 900 ms (Node, máquina dividida)', tPlanta <= 120 && tLug <= 900);
  {
    const L = res.g11.sort((a, b) => b.larg - a.larg), est = new Set(L.map(o => o.chave)).size;
    reg('G11 nenhum pilar nem torre na frente do assunto e no meio de um plano do pré-jogo (< 2% da largura), a câmera a ≥ 1 m deles',
      `${L.length ? `${est} estádios: ${L.slice(0, 3).map(o => o.txt).join(' · ')}` : 'nenhum'}${res.mastros.length ? ` (mastros da cobertura, informativo: ${res.mastros.map(o => o.chave).join(', ')})` : ''}`, 'nenhum', L.length === 0);
  }
  const depois = grid.map(([x, y, z]) => F.solidoEm(x, y, z, 0.3, true) + '|' + F.solidoEm(x, y, z, 0.3, false));
  const dif = depois.filter((v, i) => v !== antes[i]).length;
  const t2 = TD.gerarTorcidaNiveis();
  const igualT = t2.n === tAntes.n && t2.pos.every((v, i) => v === tAntes.pos[i]);
  reg('G8 sem forma nada muda (sólidos num grid e a torcida de hoje)', `${dif} de ${grid.length} pontos diferentes; torcida ${igualT ? 'igual' : 'diferente'}`, '0; igual', dif === 0 && igualT);
  // G9 os homônimos (item 8)
  const g9 = [];
  let nHom = 0;
  for (const [k, l] of Object.entries(base.homonimos ?? {})) {
    const t = base.estadios[k];
    for (const h of l) {
      nHom++;
      const nome = `${k} (${h.cidade})`;
      if (t?.forma && h.cidade === t.cidade && JSON.stringify(h.forma ?? null) !== JSON.stringify(t.forma)) g9.push(`${nome}: sem a forma da principal`);
      if (h.pais === 'Brazil' && !(h.forma && (h.forma.entorno === 'maracana' || G.validarFormaGenerica(h.forma)))) g9.push(`${nome}: sem forma válida`);
    }
  }
  reg(`G9 homônimos (${nHom}): o da mesma cidade com a forma da principal; os do Brasil com forma válida`, lista(g9), 'todos', g9.length === 0);
  // G10 os lotes entregues do item 55 (a lista fixa de cada um) e a faixa de cima da base inteira (acima do piso do menor lote
  // entregue: ≥ 30 mil com os lotes 1 e 2, ≥ 20 mil com o lote 3, ≥ 10 mil com o lote 4 e a base inteira com o lote 5)
  const arqLotes = path.join(path.dirname(new URL(import.meta.url).pathname), 'estadios', 'lotes.json');
  const LT = fs.existsSync(arqLotes) ? JSON.parse(fs.readFileSync(arqLotes, 'utf8')) : null;
  const g10 = [];
  let nLote = 0;
  const valida = e => !!(e?.forma && (e.forma.entorno === 'maracana' || G.validarFormaGenerica(e.forma)));
  if (!LT) g10.push('sem tools/estadios/lotes.json');
  for (const id of LT?.entregues ?? []) {
    for (const k of LT.lotes?.[id]?.chaves ?? []) {
      nLote++;
      const e = base.estadios[k];
      if (!e) g10.push(`lote ${id}: ${k} fora da base`);
      else if (!valida(e)) g10.push(`lote ${id}: ${k} sem forma válida`);
    }
  }
  const piso = Math.min(30000, ...(LT?.entregues ?? []).map(id => LT.lotes?.[id]?.piso ?? 30000));
  const mil = `${Math.round(piso / 1000)} mil`;
  const grandes = Object.entries(base.estadios).filter(([, e]) => (e.capacidade ?? 0) >= piso);
  for (const [k, e] of grandes) if (!valida(e)) g10.push(`≥ ${mil}: ${k} sem forma válida`);
  reg(`G10 lotes entregues do item 55 (${(LT?.entregues ?? []).join(', ') || 'nenhum'}: ${nLote} estádios) e ${piso > 0 ? `os ${grandes.length} da base com ≥ ${mil} lugares` : `os ${grandes.length} da base (todos)`} com forma válida`, lista(g10), 'todos', g10.length === 0);
}
console.log(tabelaTexto(linhas));
console.log(`\nteste-estadio-generico: ${falhas ? `REPROVOU (${falhas})` : 'PASSOU'}`);
process.exit(falhas ? 1 : 0);
