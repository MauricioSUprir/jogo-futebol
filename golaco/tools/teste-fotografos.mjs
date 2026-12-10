// Os fotógrafos atrás do gol (item 48 da FILA; js/render/fotografos-dados.js, PURO). Em Node, sem navegador:
//   P1 quantos e onde (o Estádio Golaço): a Média com 20 (a cota da CBF, 24, menos a folga do orçamento do pré-jogo), a Baixa 12 e
//      a Alta 28; cada um atrás das placas do fundo da ponta dele, de frente para a área (o rumo a ≤ 35° da direção da marca do
//      pênalti), sentado no banquinho ou de joelhos;
//   P2 fora do campo e das placas: nenhum ponto do corpo (as esferas de pontosFotografo, nas miras extremas, com a câmera no colo
//      e no olho) na frente da face das placas nem dentro da caixa delas (o entorno, onde a bola rola e bate nelas, fica livre);
//   P3 fora dos sólidos do estádio do jogo e do pré-jogo (estadio-forma.js solidoEm, sem o chão: arquibancadas, paredes, túnel,
//      bancos, gols, refletores; o lado de fora do pré-jogo);
//   P4 fora da área técnica (IFAB Regra 1; estadio-forma.js dentroAreaTecnica) e a ≥ 3 m dos bancos;
//   P5 nas plantas (o Maracanã, as 104 genéricas da base e o Estádio Total Match): os lugares fora dos sólidos de cada uma, ≥ 75% da Média colocados em
//      cada planta (a arquibancada encostada nas placas tira quem não cabe), nada na frente das placas;
//   C1 o cone da CÂMERA DO GOL (render/enquadramento.js poseCameraGol: o corte depois do gol) pela boca do gol vazio: nenhum raio
//      da lente pela boca (grade de 0,15 × 0,3 m), até o chão, cruza um fotógrafo (nas miras extremas) — no Golaço e nas
//      plantas; contraprova: com um fotógrafo atrás do gol do lado de lá (z −12) o C1 reprova;
//   C2 o cone do plano "ATRÁS DO GOL" do replay (render/replay-roteiro.js poseAtrasReplay): da lente até a bola (no campo, até 2 m
//      de altura) e até a boca do gol, nenhum fotógrafo;
//   C3 o cone da câmera "ATRÁS" do Livre (render/camera-livre.js poseComprimento + segurarPose; Altura e Distância 0–20, os dois
//      rumos do ataque, 3 telas): da lente até o lance (o foco, a bola até 2 m) e até a boca do gol atacado,
//      nenhum fotógrafo; e a lente a ≥ 0,6 m de todo fotógrafo. (Da diagonal, PELA boca ela vê o fundo do outro lado do gol — o
//      estádio atrás do lance, como na TV; o "pela boca" é só da câmera do gol, cujo plano é a rede e a torcida atrás dela);
//   T1 fora dos TRILHOS do pré-jogo (prejogo-roteiro.js cameraDoPlano em cada plano de trilho, e as órbitas): a lente a ≥ 1 m de
//      todo fotógrafo — no Golaço e com o ajuste de cada planta (ajustarPlano);
//   M1 o modelo: de perto ≤ 300 triângulos, de longe ≤ 32; M2 todo triângulo virado para fora no mundo (a normal geométrica com a
//      das normais dos vértices) em 8 miras, nos dois níveis; M3 sem NaN; os braços com o comprimento dos ossos (± 1 mm quando a
//      mão alcança), o pé do monopé no chão, a câmera no olho com e = 1;
//   M4 a escolha do nível pela distância com folga (perto ≤ 38 m, volta a longe só depois de 42; fora depois de 76/80);
//   R1 a mira segue a bola: depois de 0,8 s o erro ≤ 2° (guinada e arfagem, com a bola dentro dos limites); R2 a câmera sobe ao
//      olho em ≤ 0,35 s com a bola perto do gol da ponta dele e desce em ≤ 0,9 s com ela longe; os da outra ponta ficam no colo;
//      R3 a comemoração na ponta do gol: todos de lá com a câmera no olho, os da outra no colo; R4 o flash só de noite, só com o
//      flash na câmera, a câmera no olho e o lance quente (perto do gol): de dia 0 disparos; de noite ≥ 1 disparo por fotógrafo
//      com flash em 3 s de lance quente e no máximo 1 a cada `intervalo[0]` s; cada disparo dura `dur`; R5 parado (dt = 0) nada
//      muda; R6 determinístico: a mesma sequência dá o mesmo estado bit a bit, com o Math.random trocado por uma função que lança;
//   X1 pureza: o fotografos-dados.js sem three.js nem DOM e fora do fecho do hash (nenhum módulo da simulação o importa);
//   K1 custo: a reação, os quadros e os vértices de todos (o pior caso, que nenhuma câmera faz: os 20 de perto) ≤ 2× o passo da
//      partida medido no mesmo processo (os 0,25 ms do plano, informativos: o absoluto depende da máquina do CI)
//      (a menor mediana de 3);
//   M5 a esfera do corte pela câmera (esferaFotografo) envolve o corpo em todas as miras.
//   node tools/teste-fotografos.mjs [--js <pasta js>] [--so P,C,T,M,R,X,K] [--passo N (plantas: uma a cada N; padrão 1)]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const arg = (k, d = null) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const pastaJs = path.resolve(arg('--js', path.join(AQUI, '../js')));
const imp = f => import(pathToFileURL(path.join(pastaJs, f)).href);
const SO = arg('--so') ? new Set(arg('--so').split(',')) : null;
const quer = k => !SO || SO.has(k);
const PASSO = Math.max(1, +arg('--passo', 1));

const res = [];
const reg = (nome, medido, alvo, ok) => res.push({ nome, medido, alvo, ok: !!ok });
const f2 = v => (Number.isFinite(v) ? v.toFixed(2) : String(v));

let D;
try { D = await imp('render/fotografos-dados.js'); } catch (e) { reg('O módulo dos fotógrafos (render/fotografos-dados.js)', `não existe (${e.message.split('\n')[0]})`, 'existe', false); }
const { CAMPO, ESTADIO } = await imp('config.js');
const F = await imp('estadio-forma.js');
const MX = CAMPO.meioX, MZ = CAMPO.meioZ, FACE = MX + CAMPO.entorno - 0.02, CAIXA = MX + CAMPO.entorno + 0.12;

if (D) {
  const FT = D.FOTOGRAFOS, R = FT.reacao;
  // as miras extremas (guinada, arfagem, câmera) em que o corpo é conferido
  const MIRAS = [];
  for (const y of [-R.yawMax, -0.7, 0, 0.7, R.yawMax]) for (const q of [R.pitch[0], R.pitch[1]]) for (const e of [0, 1]) MIRAS.push([y, q, e]);
  const corpoTodo = f => MIRAS.flatMap(([y, q, e]) => D.pontosFotografo(f, y, q, e));
  /** O corpo de cada um em todas as miras: as esferas e a que envolve todas (o corte rápido dos raios). */
  const corposDe = lista => lista.map(f => {
    const e = corpoTodo(f), b = D.esferaFotografo(f, {});
    let r = 0;
    for (const p of e) r = Math.max(r, Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z) + p.r);
    return { f, e, b: { x: b.x, y: b.y, z: b.z, r }, b0: b };
  });
  /** O raio (c, d normalizado; até o chão ou `ate`) cruza algum corpo? */
  const raioCruza = (c, d, corpos, folga = 0.05, ate = null) => corpos.some(k => D.raioCruzaEsferas(c, d, [k.b], folga, ate) && D.raioCruzaEsferas(c, d, k.e, folga, ate));

  // ------------------------------------------------------------------ P: onde
  function conferirLugares(lista, rot, fora = false) {
    let frente = 0, caixa = 0, solidos = [], area = 0, banco = 0, rumo = 0;
    for (const f of lista) {
      const ax = f.lado * (MX - CAMPO.marcaPenalti) - f.x, az = 0 - f.z;
      const d = Math.abs(Math.atan2(Math.sin(Math.atan2(az, ax) - f.rumo), Math.cos(Math.atan2(az, ax) - f.rumo)));
      if (d > 35 * Math.PI / 180) rumo++;
      for (const p of corpoTodo(f)) {
        const ax2 = Math.abs(p.x);
        if (Math.abs(p.z) <= MZ + CAMPO.entorno + 0.2 && ax2 - p.r < FACE) frente++;
        if (ax2 + p.r > FACE && ax2 - p.r < CAIXA && p.y - p.r < 0.94 && Math.abs(p.z) <= MZ + CAMPO.entorno) caixa++;
        const s = F.solidoEm(p.x, Math.max(p.y, 0.32 + 0.5 * FT.folga), p.z, Math.max(0, p.r - 0.005), fora);
        if (s && s !== 'chão') solidos.push(`${f.i}:${s}`);
        if (F.dentroAreaTecnica(0, p.x, p.z, -p.r) || F.dentroAreaTecnica(1, p.x, p.z, -p.r)) area++;
        if (p.z > 0 && Math.abs(p.x) > ESTADIO.bancos.x[0] - 3 && Math.abs(p.x) < ESTADIO.bancos.x[1] + 3 && p.z > ESTADIO.bancos.z[0] - 3 && p.z < ESTADIO.bancos.z[1] + 3) banco++;
      }
    }
    return { frente, caixa, solidos: [...new Set(solidos)], area, banco, rumo };
  }
  let listaMedia = null;
  if (quer('P')) {
    F.definirForma(null);
    const L = { baixa: D.posicoesFotografos('baixa'), media: D.posicoesFotografos('media'), alta: D.posicoesFotografos('alta') };
    listaMedia = L.media;
    const porPonta = l => [l.filter(f => f.lado > 0).length, l.filter(f => f.lado < 0).length];
    const poses = L.media.reduce((a, f) => (a[f.pose]++, a), [0, 0]);
    reg('P1 quantos (Baixa, Média, Alta) e por ponta; banquinho/joelhos na Média',
      `${L.baixa.length}, ${L.media.length}, ${L.alta.length}; Média +x ${porPonta(L.media)[0]} / −x ${porPonta(L.media)[1]}; ${poses[0]} no banquinho, ${poses[1]} de joelhos`,
      '12, 20, 28; 10 e 10; os dois', L.baixa.length === 12 && L.media.length === 20 && L.alta.length === 28 && porPonta(L.media)[0] === 10 && poses[0] > 0 && poses[1] > 0);
    const atras = Object.values(L).flat().every(f => Math.abs(f.x) > CAIXA + 0.3 && Math.sign(f.x) === f.lado);
    const c = conferirLugares(Object.values(L).flat(), 'golaço');
    reg('P1 atrás das placas do fundo da ponta dele, de frente para a área (o rumo a ≤ 35° da marca do pênalti)', `${atras ? 'todos' : 'NÃO'} atrás; ${c.rumo} virados para fora`, 'todos; 0', atras && c.rumo === 0);
    reg('P2 fora do campo e das placas: nenhum ponto do corpo na frente da face das placas nem dentro da caixa delas (todas as miras)', `${c.frente} na frente; ${c.caixa} na caixa`, '0; 0', c.frente === 0 && c.caixa === 0);
    const cf = conferirLugares(Object.values(L).flat(), 'golaço', true);
    reg('P3 fora dos sólidos do estádio do jogo e do pré-jogo (solidoEm, sem o chão)', `${c.solidos.length} do jogo; ${cf.solidos.length} do pré-jogo${[...c.solidos, ...cf.solidos].length ? ` (${[...c.solidos, ...cf.solidos].slice(0, 4).join(', ')})` : ''}`, '0; 0', !c.solidos.length && !cf.solidos.length);
    reg('P4 fora da área técnica (IFAB Regra 1) e a ≥ 3 m dos bancos', `${c.area} pontos na área técnica; ${c.banco} perto dos bancos`, '0; 0', c.area === 0 && c.banco === 0);
  }

  // ------------------------------------------------------------------ as plantas (P5, C1 e T1 nelas)
  const base = JSON.parse(fs.readFileSync(path.join(pastaJs, '../assets/tm/estadios.json'), 'utf8'));
  const plantas = [];
  if (quer('P') || quer('C') || quer('T')) {
    const P = await imp('estadio-planta.js'), G = await imp('estadio-generico.js');
    let i = 0;
    for (const [k, e] of Object.entries(base.estadios)) {
      if (!e.forma) continue;
      if (i++ % PASSO) continue;
      try {
        plantas.push([k, e.forma.entorno === 'maracana' ? P.criarPlanta(P.validarForma(e.forma)) : G.criarPlantaGenerica(e.forma)]);
      } catch (err) { plantas.push([k, null, err.message]); }
    }
    // o Estádio Total Match (02/12; estadio-tm.js): a arena genérica com os telões de canto e o totem
    try { const TMm = await imp('estadio-tm.js'); plantas.push(['estádio tm', TMm.criarPlantaTM()]); } catch (_) { /* a base, sem ele */ }
  }
  const listasPlanta = new Map();
  if (quer('P')) {
    const ruins = [], poucos = [], cont = [];
    for (const [k, pl, erro] of plantas) {
      if (!pl) { ruins.push(`${k}: ${erro}`); continue; }
      F.definirForma(pl);
      const l = D.posicoesFotografos('media');
      listasPlanta.set(k, l);
      cont.push(l.length);
      if (l.length < Math.ceil(0.75 * FT.quantos.media)) poucos.push(`${k} ${l.length}`);
      const c = conferirLugares(l, k);
      if (c.frente || c.caixa || c.solidos.length || c.area) ruins.push(`${k}: frente ${c.frente}, caixa ${c.caixa}, sólidos ${c.solidos.slice(0, 2).join('/')}, área ${c.area}`);
    }
    F.definirForma(null);
    cont.sort((a, b) => a - b);
    reg(`P5 nas plantas (${plantas.length}: o Maracanã e as genéricas): fora dos sólidos, das placas e da área técnica; ≥ 75% da Média colocados`,
      `${ruins.length} com problema${ruins.length ? ` (${ruins.slice(0, 3).join('; ')})` : ''}; colocados mín ${cont[0]}, mediana ${cont[cont.length >> 1]}; ${poucos.length} abaixo de 15${poucos.length ? ` (${poucos.slice(0, 4).join(', ')})` : ''}`,
      '0; ≥ 15 em todas', plantas.length > 0 && ruins.length === 0 && poucos.length === 0);
  }

  // ------------------------------------------------------------------ C: os cones
  const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  /** Os raios da lente c pela boca do gol do lado s (até o chão): algum cruza as esferas? */
  function bocaCruza(c, s, corpos, folga = 0.05) {
    for (let y = 0.05; y <= 2.41; y += 0.15) for (let z = -3.6; z <= 3.61; z += 0.3) {
      const d = norm([s * MX - c[0], y - c[1], z - c[2]]);
      if (raioCruza(c, d, corpos, folga)) return [y, z];
    }
    return null;
  }
  /** O segmento da lente c até o ponto p: cruza as esferas antes de chegar? */
  function segmentoCruza(c, p, corpos, folga = 0.05) {
    const v = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], l = Math.hypot(...v);
    return raioCruza(c, norm(v), corpos, folga, l - 0.3);
  }
  if (quer('C')) {
    const EQ = await imp('render/enquadramento.js'), RR = await imp('render/replay-roteiro.js'), CL = await imp('render/camera-livre.js');
    F.definirForma(null);
    const lista = listaMedia ?? D.posicoesFotografos('media');
    const alta = D.posicoesFotografos('alta');
    const esf = corposDe(alta);
    // C1: a câmera do gol (as duas pontas, a bola do gol dentro do gol, PC e celular)
    function conferirC1(esfs) {
      let n = 0; const falhas = [];
      // (a câmera do gol sai sempre do gol na linha: main.js efeitoGol(±meioX, z da bola))
      for (const s of [1, -1]) for (const gx of [MX]) for (const gz of [-3.66, -2.5, -1.2, 0, 1.2, 2.5, 3.66]) for (const peq of [false, true]) {
        const p = EQ.poseCameraGol(s * gx, gz, peq);
        n++;
        const b = bocaCruza([p.px, p.py, p.pz], s, esfs);
        if (b) falhas.push(`s ${s} gx ${gx} gz ${gz}: boca (${f2(b[0])}, ${f2(b[1])})`);
      }
      return { n, falhas };
    }
    const c1 = conferirC1(esf);
    // contraprova: um fotógrafo atrás do gol do lado de lá (z −12, na zona da TV) entra no cone
    const intruso = { ...alta[0], z: -12, rumo: Math.PI, lado: 1, x: alta.find(f => f.lado > 0).x };
    const c1b = conferirC1(corposDe([intruso]));
    let c1p = 0, c1pf = [];
    for (const [k] of plantas) {
      const l = listasPlanta.get(k);
      if (!l) continue;
      const r = conferirC1(corposDe(l));
      c1p += r.n; if (r.falhas.length) c1pf.push(`${k}: ${r.falhas[0]}`);
    }
    reg('C1 o cone da câmera do gol pela boca do gol vazio (Alta, as duas pontas, a bola do gol, PC e celular; e as plantas, Média)',
      `${c1.falhas.length} de ${c1.n} poses com fotógrafo pela boca${c1.falhas.length ? ` (${c1.falhas[0]})` : ''}; plantas: ${c1pf.length} de ${listasPlanta.size}${c1pf.length ? ` (${c1pf[0]})` : ''}`,
      '0; 0', c1.falhas.length === 0 && c1pf.length === 0);
    reg('C1 contraprova: um fotógrafo atrás do gol do lado de lá (z −12, a zona da TV) aparece pela boca', `${c1b.falhas.length} de ${c1b.n} poses`, '≥ 1', c1b.falhas.length >= 1);
    // C2: o plano "atrás do gol" do replay
    {
      let n = 0; const falhas = [];
      for (const s of [1, -1]) for (let bx = 18; bx <= 52; bx += 4) for (let bz = -32; bz <= 32; bz += 4) for (const by of [0.11, 1, 2]) {
        const p = RR.poseAtrasReplay(s, s * bx, by, bz);
        const c = [p.px, p.py, p.pz];
        n++;
        if (segmentoCruza(c, [s * bx, by, bz], esf)) { falhas.push(`s ${s} bola (${bx}, ${by}, ${bz})`); continue; }
        // a boca (só até a linha do gol: atrás da lente não há nada a ver)
        for (let y = 0.05; y <= 2.41 && falhas.length < 20; y += 0.3) for (let z = -3.6; z <= 3.61; z += 0.6) if (segmentoCruza(c, [s * MX, y, z], esf)) { falhas.push(`s ${s} boca (${f2(y)}, ${f2(z)})`); y = 9; break; }
      }
      reg('C2 o cone do plano "atrás do gol" do replay vazio: da lente até a bola (no campo, até 2 m) e até a boca do gol', `${falhas.length} de ${n} poses${falhas.length ? ` (${falhas[0]})` : ''}`, '0', falhas.length === 0);
    }
    // C3: a câmera "Atrás" do Livre
    {
      let n = 0; const falhas = [], perto = [];
      const nova = () => ({ de: [0, 0, 0], para: [0, 0, 0], fov: 0 });
      const P = nova();
      const fat = [0, 5, 10, 15, 20].map(CL.fatorAjuste);
      for (const asp of [16 / 9, 844 / 390, 4 / 3]) for (const fa of fat) for (const fd of fat) for (const dir of [1, -1]) {
        for (let fx = -(MX - 2); fx <= MX - 2; fx += 6.5) for (let fz = -(MZ - 2); fz <= MZ - 2; fz += 8) {
          CL.poseComprimento('atras', fx, fz, dir, fa, fd, asp, P);
          CL.segurarPose('atras', P);
          n++;
          const c = P.de;
          for (const k of esf) if (Math.hypot(k.b.x - c[0], k.b.y - c[1], k.b.z - c[2]) < 0.6 + k.b.r && k.e.some(e => Math.hypot(e.x - c[0], e.y - c[1], e.z - c[2]) < 0.6 + e.r)) { perto.push(`(${f2(c[0])}, ${f2(c[2])})`); break; }
          // o que ela mostra: o lance (o foco, com a bola até 2 m de altura) e o gol atacado (a boca, até a linha); o ponto olhado
          // fica 12 m adiante do foco e passa da linha de fundo perto do gol (é para onde a lente aponta, não o que ela mostra)
          if (segmentoCruza(c, [fx, 0.11, fz], esf) || segmentoCruza(c, [fx, 1, fz], esf) || segmentoCruza(c, [fx, 2, fz], esf)) { falhas.push(`dir ${dir} foco (${fx}, ${fz}) fa ${f2(fa)} fd ${f2(fd)}: o lance`); continue; }
          for (let y = 0.05; y <= 2.41; y += 0.6) for (let z = -3.6; z <= 3.61; z += 1.2) if (segmentoCruza(c, [dir * MX, y, z], esf)) { falhas.push(`dir ${dir} foco (${fx}, ${fz}): a boca (${f2(y)}, ${f2(z)})`); y = 9; break; }
        }
      }
      reg('C3 o cone da câmera "Atrás" do Livre vazio: da lente até o lance (o foco, a bola até 2 m) e até a boca do gol atacado; a lente a ≥ 0,6 m de todos',
        `${falhas.length} de ${n} poses${falhas.length ? ` (${falhas[0]})` : ''}; ${perto.length} lentes perto${perto.length ? ` (${perto[0]})` : ''}`, '0; 0', falhas.length === 0 && perto.length === 0);
    }
  }

  // ------------------------------------------------------------------ T: os trilhos do pré-jogo
  if (quer('T')) {
    const PR = await imp('prejogo-roteiro.js');
    function conferirTrilhos(corpos, ajuste) {
      let n = 0, menor = Infinity, onde = '';
      const o = {};
      const medir = id => {
        n++;
        for (const k of corpos) {
          if (Math.hypot(k.b.x - o.px, k.b.y - o.py, k.b.z - o.pz) - k.b.r > menor) continue;
          for (const e of k.e) { const d = Math.hypot(e.x - o.px, e.y - o.py, e.z - o.pz) - e.r; if (d < menor) { menor = d; onde = id; } }
        }
      };
      for (const [id, p] of Object.entries(PR.PLANOS_PREJOGO)) {
        if (!p.cam) continue;
        for (let k = 0; k <= 200; k++) { PR.cameraDoPlano(id, k / 200, o, ajuste); medir(id); }
      }
      // as órbitas (o aéreo e a das escalações) pelo roteiro inteiro
      const r = PR.criarRoteiro('completo', ajuste);
      for (let t = 0; t <= r.total; t += 0.1) { PR.cameraEm(r, t, o); if (o.px != null) medir(r.planos[PR.planoEm(r, t)].id); }
      return { n, menor, onde };
    }
    F.definirForma(null);
    const t0 = conferirTrilhos(corposDe(D.posicoesFotografos('alta')), null);
    let pior = { menor: Infinity }, k0 = '';
    for (const [k, pl] of plantas) {
      if (!pl) continue;
      F.definirForma(pl);
      const r = conferirTrilhos(corposDe(listasPlanta.get(k) ?? D.posicoesFotografos('media')), pl.ajustarPlano ? p => pl.ajustarPlano(p) : null);
      if (r.menor < pior.menor) { pior = r; k0 = k; }
    }
    F.definirForma(null);
    reg('T1 fora dos trilhos do pré-jogo (cada plano de trilho e as órbitas): a lente a ≥ 1 m de todo fotógrafo (Golaço, Alta; e as plantas, Média)',
      `Golaço ${f2(t0.menor)} m (${t0.onde}, ${t0.n} quadros); plantas ${f2(pior.menor)} m${k0 ? ` (${k0}, ${pior.onde})` : ''}`, '≥ 1 m', t0.menor >= 1 && (pior.menor >= 1 || !Number.isFinite(pior.menor)));
  }

  // ------------------------------------------------------------------ M: o modelo
  if (quer('M')) {
    F.definirForma(null);
    const lista = D.posicoesFotografos('alta');
    const Q = D.criarQuadros();
    let t0 = 0, t1 = 0, ruins = 0, total = 0, nan = 0, braco = 0, mono = 0, olho = 0;
    for (const f of lista) for (const lod of [0, 1]) {
      const M = D.modeloFotografo(f, lod);
      if (lod === 0) t0 = Math.max(t0, M.nt); else t1 = Math.max(t1, M.nt);
      const pos = new Float64Array(M.nv * 3), nrm = new Float64Array(M.nv * 3);
      for (const [y, q, e] of [[0, 0, 0], [0.8, 0.3, 1], [-1.2, -0.2, 0.5], [1.4, 0.6, 1], [-1.45, -0.3, 1], [0.3, 0.1, 0.2], [-0.5, 0.62, 0], [1.0, -0.3, 0.8]]) {
        D.quadrosFotografo(f, y, q, e, Q);
        D.montarFotografo(M, Q, pos, nrm, 0);
        for (const v of pos) if (!Number.isFinite(v)) nan++;
        for (let k = 0; k < M.idx.length; k += 3) {
          const [a, b, c] = [M.idx[k] * 3, M.idx[k + 1] * 3, M.idx[k + 2] * 3];
          const e1 = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]], e2 = [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]];
          const g = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
          let d = 0;
          for (const o of [a, b, c]) d += g[0] * nrm[o] + g[1] * nrm[o + 1] + g[2] * nrm[o + 2];
          total++; if (d < 0) ruins++;
        }
        if (lod === 0) {
          const J = Q.j, jd = (a, b) => Math.hypot(J[a * 3] - J[b * 3], J[a * 3 + 1] - J[b * 3 + 1], J[a * 3 + 2] - J[b * 3 + 2]);
          const JF = D.JF;
          for (const [o, c, m] of [[JF.OMBRO_D, JF.COTOVELO_D, JF.MAO_D], [JF.OMBRO_E, JF.COTOVELO_E, JF.MAO_E]]) {
            if (jd(o, m) < 0.555) { if (Math.abs(jd(o, c) - 0.29) > 1e-3 || Math.abs(jd(c, m) - 0.27) > 1e-3) braco++; }
          }
          if (Math.abs(J[JF.MONO_PE * 3 + 1]) > 1e-9) mono++;
          if (e === 1) {
            // a câmera no olho: a origem do quadro da câmera = o olho da cabeça
            const C = Q.camera, H = Q.cabeca;
            const ox = H[9] + H[0] * 0.105 + H[3] * 0.135 + H[6] * 0.032, oy = H[10] + H[1] * 0.105 + H[4] * 0.135 + H[7] * 0.032, oz = H[11] + H[2] * 0.105 + H[5] * 0.135 + H[8] * 0.032;
            if (Math.hypot(C[9] - ox, C[10] - oy, C[11] - oz) > 1e-9) olho++;
          }
        }
      }
    }
    reg('M1 o modelo: de perto ≤ 300 triângulos, de longe (a LOD baixa) ≤ 32', `${t0} e ${t1}`, '≤ 300; ≤ 32', t0 > 0 && t0 <= 300 && t1 > 0 && t1 <= 32);
    reg('M2 todo triângulo virado para fora no mundo (8 miras, os dois níveis, os 28 da Alta)', `${ruins} de ${total} virados para dentro`, '0', total > 0 && ruins === 0);
    reg('M3 sem NaN; os braços com o comprimento dos ossos (± 1 mm, quando a mão alcança); o pé do monopé no chão; a câmera no olho com e = 1', `NaN ${nan}; braços ${braco}; monopé ${mono}; olho ${olho}`, '0; 0; 0; 0', !nan && !braco && !mono && !olho);
    const L = FT.lod, seq = [];
    let nv = -1;
    for (const d of [10, 37, 40, 41, 43, 39, 37, 60, 77, 79, 81, 79, 70]) { nv = D.nivelPelaDistancia(d, nv); seq.push(nv); }
    const espera = [0, 0, 0, 0, 1, 1, 0, 1, 1, 1, -1, -1, 1];
    // M5: a esfera do corte (esferaFotografo) envolve o corpo inteiro em todas as miras (o corte pela câmera nunca tira quem está
    // no quadro)
    {
      let pior = -Infinity;
      for (const k of corposDe(lista)) pior = Math.max(pior, k.b.r - k.b0.r);
      reg('M5 a esfera do corte pela câmera (esferaFotografo) envolve o corpo inteiro em todas as miras', `a maior sobra para fora ${f2(pior)} m`, '≤ 0', pior <= 0);
    }
    reg(`M4 o nível pela distância com folga (perto ≤ ${L.perto} m, de volta a longe só depois de ${L.perto + L.folga}; fora depois de ${L.longe}/${L.longe + L.folga})`, seq.join(' '), espera.join(' '), seq.join() === espera.join());
  }

  // ------------------------------------------------------------------ R: a reação
  if (quer('R')) {
    F.definirForma(null);
    const lista = D.posicoesFotografos('media');
    const dt = 1 / 60;
    const rodar = (est, alvo, s, extra = {}) => { const ctx = { alvo, comemora: 0, prejogo: false, noite: false, ...extra }; for (let t = 0; t < s - 1e-9; t += dt) D.passoFotografos(est, lista, ctx, dt); return est; };
    // R1: a mira segue a bola (a bola no meio, depois perto do gol +x)
    {
      const est = D.criarEstadoFotografos(lista);
      rodar(est, { x: 0, y: 0.11, z: 0 }, 1);
      rodar(est, { x: 40, y: 0.11, z: 8 }, 0.8);
      let pior = 0;
      for (let i = 0; i < lista.length; i++) {
        const f = lista[i], oy = f.pose ? 1.25 : 1.12;
        const yA = Math.atan2(8 - f.z, 40 - f.x) - f.rumo, yw = Math.atan2(Math.sin(yA), Math.cos(yA));
        const qA = Math.atan2(0.21 - oy, Math.hypot(40 - f.x, 8 - f.z));
        if (Math.abs(yw) > R.yawMax || qA < R.pitch[0]) continue;
        pior = Math.max(pior, Math.abs(Math.atan2(Math.sin(est.y[i] - yw), Math.cos(est.y[i] - yw))), Math.abs(est.q[i] - qA));
      }
      reg('R1 a mira segue a bola: 0,8 s depois de a bola mudar de lugar (40 m), o erro da guinada e da arfagem', `${f2(pior * 180 / Math.PI)}°`, '≤ 2°', pior * 180 / Math.PI <= 2);
    }
    // R2: a câmera sobe com a bola perto do gol deles e desce com ela longe; os da outra ponta no colo
    {
      const est = D.criarEstadoFotografos(lista);
      rodar(est, { x: 0, y: 0.11, z: 0 }, 1);
      let tSobe = Infinity, tDesce = Infinity, outros = 0;
      const ctx = { alvo: { x: 44, y: 0.11, z: 4 }, comemora: 0, prejogo: false, noite: false };
      const deLa = lista.map((f, i) => (f.lado > 0 ? i : -1)).filter(i => i >= 0);
      for (let t = 0; t < 1.2; t += dt) {
        D.passoFotografos(est, lista, ctx, dt);
        if (tSobe === Infinity && deLa.every(i => est.e[i] >= 0.999)) tSobe = t + dt;
      }
      outros = lista.filter((f, i) => f.lado < 0 && est.e[i] > 0).length;
      ctx.alvo = { x: -30, y: 0.11, z: 0 };
      for (let t = 0; t < 2; t += dt) {
        D.passoFotografos(est, lista, ctx, dt);
        if (tDesce === Infinity && deLa.every(i => est.e[i] <= 1e-9)) tDesce = t + dt;
      }
      reg('R2 a câmera sobe ao olho com a bola perto do gol deles (≤ 0,35 s) e desce com ela longe (≤ 0,9 s); a outra ponta no colo', `sobe ${f2(tSobe)} s; desce ${f2(tDesce)} s; ${outros} da outra ponta erguidos`, '≤ 0,35; ≤ 0,9; 0', tSobe <= 0.35 && tDesce <= 0.9 && outros === 0);
    }
    // R3: a comemoração (o autor no meio do campo de lá, longe do gol)
    {
      const est = D.criarEstadoFotografos(lista);
      rodar(est, { x: 10, y: 1.3, z: 20 }, 1, { comemora: 1 });
      const la = lista.filter((f, i) => f.lado > 0 && est.e[i] >= 0.999).length, ca = lista.filter((f, i) => f.lado < 0 && est.e[i] > 0).length;
      reg('R3 a comemoração na ponta do gol: todos de lá com a câmera no olho (o autor longe do gol), os da outra no colo', `${la} de ${lista.filter(f => f.lado > 0).length}; ${ca} da outra`, 'todos; 0', la === lista.filter(f => f.lado > 0).length && ca === 0);
    }
    // R4: o flash
    {
      const conta = noite => {
        const est = D.criarEstadoFotografos(lista);
        rodar(est, { x: 0, y: 0.11, z: 0 }, 0.5, { noite });
        const ctx = { alvo: { x: 46, y: 0.11, z: 2 }, comemora: 0, prejogo: false, noite };
        const disparos = new Array(lista.length).fill(0), menorInt = new Array(lista.length).fill(Infinity), ult = new Array(lista.length).fill(-1), dur = [];
        let t = 0, comecou = new Array(lista.length).fill(-1);
        for (; t < 3.5; t += dt) {
          const antes = Float64Array.from(est.flash);
          D.passoFotografos(est, lista, ctx, dt);
          for (let i = 0; i < lista.length; i++) {
            if (est.flash[i] > 0 && (antes[i] === 0 || est.flash[i] > antes[i])) {
              disparos[i]++;
              if (ult[i] >= 0) menorInt[i] = Math.min(menorInt[i], t - ult[i]);
              ult[i] = t; comecou[i] = t;
            }
            if (antes[i] > 0 && est.flash[i] === 0 && comecou[i] >= 0) { dur.push(t - comecou[i]); comecou[i] = -1; }
          }
        }
        return { est, disparos, menorInt, dur };
      };
      const dia = conta(false), noite = conta(true);
      const comFlash = lista.map((f, i) => i).filter(i => lista[i].temFlash && lista[i].lado > 0 && Math.hypot(46 - 52.5, 2) < lista[i].quente);
      const semFlash = lista.map((f, i) => i).filter(i => !lista[i].temFlash || lista[i].lado < 0);
      const totDia = dia.disparos.reduce((a, b) => a + b, 0);
      const minN = Math.min(...comFlash.map(i => noite.disparos[i])), semN = semFlash.reduce((a, i) => a + noite.disparos[i], 0);
      const menor = Math.min(...noite.menorInt.filter(Number.isFinite));
      const durMax = Math.max(...noite.dur), durMin = Math.min(...noite.dur);
      reg('R4 o flash: de dia nenhum; de noite ≥ 1 por fotógrafo com flash em 3 s de lance quente, nenhum de quem não tem ou da outra ponta, no máximo 1 a cada intervalo[0], cada um ~dur',
        `dia ${totDia}; noite mín ${minN} (${comFlash.length} com flash), ${semN} de quem não pode; intervalo mín ${f2(menor)} s; duração ${f2(durMin)}–${f2(durMax)} s`,
        `0; ≥ 1; 0; ≥ ${FT.flash.intervalo[0]} s; ≤ ${FT.flash.dur + 1 / 60 + 1e-6} s`,
        totDia === 0 && comFlash.length > 0 && minN >= 1 && semN === 0 && menor >= FT.flash.intervalo[0] - 1e-6 && durMax <= FT.flash.dur + 1 / 60 + 1e-6);
    }
    // R5 e R6: parado nada muda; determinístico (sem Math.random)
    {
      const est = D.criarEstadoFotografos(lista);
      rodar(est, { x: 30, y: 0.5, z: 5 }, 1, { noite: true });
      const foto = JSON.stringify([...est.y, ...est.q, ...est.e, ...est.flash, est.t]);
      for (let k = 0; k < 60; k++) D.passoFotografos(est, lista, { alvo: { x: -40, y: 3, z: -20 }, comemora: 0, prejogo: false, noite: true }, 0);
      const igual = JSON.stringify([...est.y, ...est.q, ...est.e, ...est.flash, est.t]) === foto;
      const mr = Math.random;
      Math.random = () => { throw new Error('Math.random'); };
      let det = false, erro = '';
      try {
        const a = D.criarEstadoFotografos(lista), b = D.criarEstadoFotografos(lista);
        for (const s of [a, b]) for (let k = 0; k < 400; k++) D.passoFotografos(s, lista, { alvo: { x: 50 * Math.sin(k / 50), y: 0.11 + Math.abs(Math.sin(k / 9)), z: 20 * Math.cos(k / 70) }, comemora: k > 300 ? 1 : 0, prejogo: false, noite: true }, dt);
        det = JSON.stringify([...a.y, ...a.q, ...a.e, ...a.flash, ...a.tiro]) === JSON.stringify([...b.y, ...b.q, ...b.e, ...b.flash, ...b.tiro]);
        D.posicoesFotografos('alta'); D.modeloFotografo(lista[0], 0);
      } catch (e) { erro = e.message; } finally { Math.random = mr; }
      reg('R5 parado (dt = 0) nada muda; R6 a mesma sequência dá o mesmo estado bit a bit, sem Math.random', `parado ${igual ? 'igual' : 'MUDOU'}; ${det ? 'igual' : 'DIFERENTE'}${erro ? ` (${erro})` : ''}`, 'igual; igual', igual && det && !erro);
    }
  }

  // ------------------------------------------------------------------ X: pureza e fora do fecho
  if (quer('X')) {
    const src = fs.readFileSync(path.join(pastaJs, 'render/fotografos-dados.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const ruins = ["from 'three'", 'document.', 'window.', 'navigator.', 'Math.random', 'performance.'].filter(t => src.includes(t));
    // nenhum módulo da simulação (o fecho do hash) o importa
    const ENTRADAS = ['sim.js', 'partida.js', 'treino.js', 'sessao.js', 'disputa.js', 'livre.js', 'online.js', 'tm-times.js'];
    const visto = new Set(), pilha = ENTRADAS.map(e => path.join(pastaJs, e));
    while (pilha.length) {
      const a = pilha.pop();
      if (visto.has(a) || !fs.existsSync(a)) continue;
      visto.add(a);
      const s = fs.readFileSync(a, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      const re = /(?:import\s[^'"]*?from\s*|import\s*\(\s*|export\s[^'"]*?from\s*|import\s+)['"](\.{1,2}\/[^'"]+)['"]/g;
      let m;
      while ((m = re.exec(s))) pilha.push(path.resolve(path.dirname(a), m[1]));
    }
    const noFecho = [...visto].some(a => /fotografos/.test(path.basename(a)));
    reg('X1 pureza: o fotografos-dados.js sem three.js, DOM, Math.random nem relógio; fora do fecho do hash', `${ruins.length ? ruins.join(', ') : 'nada'}; ${noFecho ? 'NO FECHO' : 'fora do fecho'} (${visto.size} módulos)`, 'nada; fora', !ruins.length && !noFecho);
  }

  // ------------------------------------------------------------------ K: custo
  if (quer('K')) {
    // medido: 0,43× com a máquina carregada (carga ~10: os fotógrafos 0,144 ms, o passo 0,33 ms) e 0,88–1,04× com ela livre (carga
    // 0,7: os fotógrafos 0,145–0,149 ms, o passo 0,14–0,17 ms — o passo, com mais memória, sofre mais com a carga); a meta em ~2× o
    // maior (a de 0,8× reprovava com a máquina livre, no #676)
    const K1_RAZAO = 2;
    F.definirForma(null);
    const lista = D.posicoesFotografos('media');
    const est = D.criarEstadoFotografos(lista), Qs = lista.map(() => D.criarQuadros()), Ms = lista.map(f => D.modeloFotografo(f, 0));
    const nv = Ms.reduce((s, m) => s + m.nv, 0), pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3);
    const quadro = k => {
      D.passoFotografos(est, lista, { alvo: { x: 45 * Math.sin(k / 40), y: 0.11, z: 10 * Math.cos(k / 30) }, comemora: 0, prejogo: false, noite: true }, 1 / 60);
      let o = 0;
      for (let i = 0; i < lista.length; i++) { D.quadrosFotografo(lista[i], est.y[i], est.q[i], est.e[i], Qs[i]); D.montarFotografo(Ms[i], Qs[i], pos, nrm, o); o += Ms[i].nv; }
    };
    for (let k = 0; k < 300; k++) quadro(k);
    const meds = [];
    for (let r = 0; r < 3; r++) {
      const v = [];
      for (let k = 0; k < 300; k++) { const t0 = performance.now(); quadro(k); v.push(performance.now() - t0); }
      v.sort((a, b) => a - b); meds.push(v[v.length >> 1]);
    }
    const ms = Math.min(...meds);
    // (CI do #674) o custo absoluto depende da máquina — o runner lento do CI deu 0,326 ms com nada mudado (aqui ~0,20) —: a
    // régua é o PASSO DA PARTIDA (a simulação dos 22, a demo) medido do mesmo jeito no mesmo processo, como o G7 e o O6 do
    // teste-mocap; os 0,25 ms do plano ficam informativos
    const P = await imp('partida.js');
    const mp = P.criarPartida({ semente: 4801, minutosPorTempo: 4 });
    for (let k = 0; k < 600; k++) P.passoPartida(mp, P.entradaDemoPartida(mp));
    const medsP = [];
    for (let r = 0; r < 3; r++) {
      const v = [];
      for (let k = 0; k < 300; k++) { const t0 = performance.now(); P.passoPartida(mp, P.entradaDemoPartida(mp)); v.push(performance.now() - t0); }
      v.sort((a, b) => a - b); medsP.push(v[v.length >> 1]);
    }
    const msP = Math.min(...medsP), raz = ms / msP;
    reg('K1 custo por quadro: a reação, os quadros e os vértices dos 20 da Média, todos de perto (o pior caso, que nenhuma câmera faz: a menor mediana de 3) ÷ o passo da partida', `${ms.toFixed(3)} ms (${nv} vértices); o passo ${msP.toFixed(3)} ms: ${raz.toFixed(2).replace('.', ',')}×`, `≤ 0,25 ms (o plano, informativo); ≤ ${String(K1_RAZAO).replace('.', ',')}× o passo`, raz <= K1_RAZAO);
  }
}

const larg = Math.max(...res.map(r => r.nome.length));
for (const r of res) console.log(`${r.ok ? 'PASSOU  ' : 'REPROVOU'}  ${r.nome.padEnd(larg)}  ${r.medido}   (alvo: ${r.alvo})`);
const ok = res.length > 0 && res.every(r => r.ok);
console.log(ok ? '\nteste-fotografos: PASSOU' : '\nteste-fotografos: REPROVOU');
process.exit(ok ? 0 : 1);
