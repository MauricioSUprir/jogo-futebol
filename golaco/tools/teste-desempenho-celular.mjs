// Desempenho no celular simulado (Etapa 3; plano 4.1, linha do celular): Chromium 844×390, qualidade
// Média, CPU 4× mais lenta (CDP Emulation.setCPUThrottlingRate), 30 s de partida 11×11 com a IA
// jogando pelo humano (?demo=1). Mede a CPU POR QUADRO sem o desenho da GPU (simulação + pose +
// atualização dos jogadores + câmera/HUD; window.__golaco.medirQuadro) — o Chromium daqui desenha
// por software, então o tempo de GPU não serve.
// Metas: CPU por quadro p95 ≤ 6 ms e média ≤ 3 ms (sobram ≥ 10 ms para a GPU a 60 qps); chamadas de
// desenho da partida ≤ as do treino + 2 (mesma câmera); geometrias e texturas iguais depois de 10
// substituições (5 por time; sem vazamento; a 2ª de duas rodadas iguais — a 1ª cria as peças que aparecem pela 1ª vez); a comemoração
// do gol POR FASE (item 128 e T1 do "Depende do dono" 44): os quadros da cena sozinha (a simulação segurada) com a régua do jogo (méd ≤
// a do jogo, p95 ≤ o do jogo + 1 ms) e os 149 passos até a saída (o gol + 149: o mundo, a pose dos 22 com o mocap e o anel do replay,
// mais a cena) com a régua do jogo + a cena, p95 ≤ o do jogo + 1 ms + o da cena (antes uma meta só, o quadro todo ≤ p95 do jogo + 1
// ms, que os 149 passos não cabiam: andando méd 6,1–7,6 ms, segurada 2,7–3,3, jogo 3,3–4,4); informativo: a CPU por quadro da análise semiautomática do impedimento no
// replay (12/10), a comemoração inteira pela régua de antes; (item 96) o
// quadro inteiro com a pausa fechada × aberta (o 3D parado com ela aberta); (item 83) o relógio do placar por quadro; (item 95, meta) os
// 2 quadros da abertura da pausa com a câmera de bastidores × com a TV parada (a CPU sem a GPU e as chamadas de desenho; o desenho do
// SwiftShader, informativo).
//   node tools/teste-desempenho-celular.mjs [--raiz <pasta do jogo>] [--segundos 30] [--cpu 4]
import path from 'node:path';
import { servidor, abrir, RAIZ } from './lib/navegador.mjs';
import { golRoteirizado } from './lib/gol-roteirizado.mjs';
import { acharImpedimento } from './lib/acha-impedimento.mjs';

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const raiz = path.resolve(arg('--raiz', RAIZ));
const SEG = +arg('--segundos', 30);
const CPU = +arg('--cpu', 4);
const DS = Math.max(0, Math.floor(+arg('--semente', 0) || 0)); // soma às sementes (outro conjunto)
const META = { p95: 6, media: 3, chamadas: 2 };
const res = [];
const meta = (nome, medido, alvo, ok) => res.push({ nome, medido, alvo, ok: !!ok });
const f2 = v => (Number.isFinite(v) ? v.toFixed(2) : String(v));

const srv = await servidor(0, raiz);
const { navegador, contexto, pagina: pg, erros } = await abrir({ largura: 844, altura: 390, dpr: 2, toque: true });
try {
  await pg.goto(`${srv.url}?q=media&demo=1&toque=1&entalhe=1&replay=0&comemoracao=0&semente=${4 + DS}`, { waitUntil: 'load' });
  await pg.waitForFunction(() => window.__golaco && window.__golaco.pronto && (window.__golaco.sobDemanda?.ja() ?? true), null, { timeout: 120000 });
  const info = await pg.evaluate(() => {
    const g = window.__golaco;
    return { partida: g.estado().modoTreino === 'partida' && typeof g.medirQuadro === 'function', jogadores: g.estado().jogadores, q: g.qualidade };
  });
  meta('A página abre na partida 11×11 com medirQuadro()', `modo partida ${info.partida}, ${info.jogadores} jogadores, qualidade ${info.q}`, 'partida, 22, media', info.partida && info.jogadores === 22 && info.q === 'media');
  if (!info.partida) throw new Error('a página não tem a partida (antes da Etapa 3)');

  // aquecimento (JIT) sem limitar a CPU, depois a CPU 4× mais lenta
  await pg.evaluate(() => { const g = window.__golaco; g.relogio.usarManual(true); for (let i = 0; i < 240; i++) g.relogio.avancar(1000 / 60, { desenhar: false }); });
  const cdp = await contexto.newCDPSession(pg);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const med = await pg.evaluate(n => {
    const g = window.__golaco;
    g.medirQuadro({ zerar: true });
    for (let i = 0; i < n; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
    const r = g.medirQuadro({ zerar: true });
    const e = g.estado();
    return { ...r, relogio: e.relogio, placar: e.placar };
  }, Math.round(SEG * 60));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const txt = k => `méd ${f2(med[k].media)} · p95 ${f2(med[k].p95)} · máx ${f2(med[k].max)}`;
  meta(`CPU por quadro sem a GPU (CPU ${CPU}×, ${SEG} s de partida)`, `${txt('cpu')} ms em ${med.quadros} quadros (${med.passos} passos)`, `méd ≤ ${META.media}, p95 ≤ ${META.p95} ms`, med.cpu.media <= META.media && med.cpu.p95 <= META.p95 && med.passos >= SEG * 60 - 2);
  console.log(`      simulação ${txt('sim')} | pose ${txt('pose')} | jogadores ${txt('jogadores')} ms (relógio ${med.relogio?.minuto}', placar ${med.placar.join('×')})`);

  // chamadas de desenho: a mesma câmera no treino de ataque e na partida. Os sinalizadores da torcida (1 chamada, só
  // nos ~30 s depois de um gol ou de uma saída de bola do tempo; nunca no treino) contam à parte: o custo deles é
  // medido no teste-estadio (item 12, festa ≤ 2 chamadas)
  const cham = await pg.evaluate(DS => {
    const g = window.__golaco;
    const medir = () => { g.cameraLivre({ de: [0, 34, 46], para: [0, 0, 0], fov: 55 }); g.desenhar(); g.desenhar(); const c = g.estado().desenhoChamadas; const sin = g.estadio?.festaVisual?.sinalizadores ? 1 : 0; g.cameraLivre(null); return [c, sin]; };
    const [partida, sinalizadores] = medir();
    g.reiniciar({ modo: 'ataque', semente: 4 + DS });
    g.relogio.avancar(1000 / 60, { desenhar: true });
    const [treino] = medir();
    return { partida, sinalizadores, treino };
  }, DS);
  meta('Chamadas de desenho: partida ≤ treino + 2 (mesma câmera)', `partida ${cham.partida}${cham.sinalizadores ? ` (${cham.sinalizadores} dos sinalizadores acesos neste instante, à parte)` : ''} · treino ${cham.treino}`, `≤ ${cham.treino + META.chamadas}`, cham.partida - cham.sinalizadores <= cham.treino + META.chamadas);

  // vazamento: 10 substituições (5 por time) e a memória da GPU igual. (item 45, C15) Em DUAS rodadas iguais (a mesma semente) e
  // a meta na 2ª: na 1ª a memória cresce com as peças que aparecem pela 1ª vez no caminho (uma geometria no quadro 540, com a bola
  // rolando e nenhuma troca feita, e a malha de perto da torcida — 'torcida-perto', 3 geometrias e 1 textura — no intervalo do
  // quadro 733: 33 → 37 geometrias e 15 → 16 texturas na main e no item 45) e fica parada depois; um vazamento de verdade (algo
  // criado por troca e nunca descartado) cresce nas duas. A 1ª rodada vai na linha, com o quadro de cada aumento e as trocas feitas
  // até ele
  const rodadaVaz = () => pg.evaluate(DS => {
    const g = window.__golaco;
    g.reiniciar({ modo: 'partida', semente: 6 + DS, minutosPorTempo: 0.2 });
    for (let i = 0; i < 4; i++) g.relogio.avancar(1000 / 60, { desenhar: true });
    const antes = { geo: g.estado().geometrias, tex: g.estado().texturas };
    const novas = []; // [quadro, geometrias, texturas, trocas feitas] a cada aumento
    const olhaMem = n => { const e = g.estado(), u = novas.length ? novas[novas.length - 1] : [0, antes.geo, antes.tex]; if (e.geometrias !== u[1] || e.texturas !== u[2]) novas.push([n, e.geometrias, e.texturas, g.estadoTime(0).subs.feitas + g.estadoTime(1).subs.feitas]); };
    const eds = [0, 1].map(t => {
      const s = g.estadoTime(t);
      const el = window.__golaco.mundo.times[t].elenco;
      const campo = new Set(Object.values(s.vagas));
      const vagas = { ...s.vagas };
      const sai = Object.keys(s.vagas).filter(v => v !== 'GOL').slice(0, 5).map(v => s.vagas[v]);
      // reservas do mesmo elenco (ids do time: 1–23 ou 101–123), na ordem dos ids, sem goleiros
      const base = el === 'golaco' ? 0 : 100;
      const reservas = [];
      for (let n = 12; n <= 23 && reservas.length < 5; n++) if (!campo.has(base + n) && n !== 12 && n !== 23) reservas.push(base + n);
      const subs = sai.map((id, k) => ({ sai: id, entra: reservas[k] }));
      for (const p of subs) { const v = Object.keys(vagas).find(k => vagas[k] === p.sai); vagas[v] = p.entra; }
      return { tipo: 'editarTime', time: t, base: s.versao, formacao: s.formacao, vagas, substituicoes: subs, tatica: s.tatica };
    });
    g.rodarPassos(1, [{ x: 0, z: 0, botoes: 0, acoes: eds }]);
    const pend = [0, 1].map(t => g.estadoTime(t).pendente?.substituicoes?.length ?? 0);
    let n = 0;
    while (n < 3600 && (g.estadoTime(0).subs.feitas < 5 || g.estadoTime(1).subs.feitas < 5)) { const d = n % 30 === 0; g.relogio.avancar(1000 / 60, { desenhar: d }); if (d) olhaMem(n); n++; }
    for (let i = 0; i < 30; i++) { g.relogio.avancar(1000 / 60, { desenhar: true }); olhaMem(n + i); }
    const e = g.estado();
    return { antes, depois: { geo: e.geometrias, tex: e.texturas }, pend, feitas: [g.estadoTime(0).subs.feitas, g.estadoTime(1).subs.feitas], quadros: n, jogadores: e.jogadores, novas };
  }, DS);
  const vaz1 = await rodadaVaz(), vaz = await rodadaVaz();
  const textoNovas = v => v.novas.length ? v.novas.map(([q, ge, te, t]) => `quadro ${q}: ${ge} geo, ${te} tex (${t} trocas feitas)`).join('; ') : 'nenhuma';
  meta('10 substituições (5 por time) feitas na parada', `pendentes ${vaz.pend.join('+')}, feitas ${vaz.feitas.join('+')} em ${vaz.quadros} quadros, ${vaz.jogadores} em campo`, '5 + 5, 22 em campo', vaz.feitas[0] === 5 && vaz.feitas[1] === 5 && vaz.jogadores === 22);
  meta('Sem vazamento: geometrias e texturas iguais depois das substituições (a 2ª rodada igual à 1ª)', `2ª rodada: geometrias ${vaz.antes.geo} → ${vaz.depois.geo} · texturas ${vaz.antes.tex} → ${vaz.depois.tex} (a 1ª, as peças que aparecem pela 1ª vez: ${vaz1.antes.geo} → ${vaz1.depois.geo} · ${vaz1.antes.tex} → ${vaz1.depois.tex}; ${textoNovas(vaz1)}; 10 + 10 trocas: ${vaz1.feitas.join('+')} e ${vaz.feitas.join('+')})`, 'iguais na 2ª', vaz.antes.geo === vaz.depois.geo && vaz.antes.tex === vaz.depois.tex && vaz1.feitas.every(f => f === 5));
  // comemoração do gol (CPU 4×): a página abre com ?comemoracao=0 (a cena seguraria a simulação nos 30 s medidos); aqui ela
  // é ligada e o quadro da cena (os 22 atores dela, junto com a simulação nos primeiros 2,5 s) é medido contra o p95 do jogo
  if (await pg.evaluate(() => !!window.__golaco.comemoracao)) {
    await pg.evaluate(() => window.__golaco.comemoracao.ligada(true));
    const golC = await golRoteirizado(pg, { semente: 5, time: 0 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    const mc = await pg.evaluate(() => {
      const g = window.__golaco;
      g.medirQuadro({ zerar: true }); g.comemoracao.zerarCusto();
      // (item 128) a CPU de cada quadro, separada pela fase: com a simulação ainda andando (até o gol + 149: o mundo, a pose dos
      // 22 com o mocap e o anel do replay, mais a cena) e com ela segurada (só a cena)
      // (a medida de cada quadro sozinha: medirQuadro zerado a cada um; o p95 de todos pela mesma conta do resumo do main.js)
      const andando = [], segura = [];
      let n = 0;
      while (g.comemoracao.ativa && g.comemoracao.estado.estado === 'rodando' && n < 700) {
        const t0 = g.mundo.tick;
        g.relogio.avancar(1000 / 60, { desenhar: false }); n++;
        const r = g.medirQuadro({ zerar: true });
        if (r.quadros) (g.mundo.tick !== t0 ? andando : segura).push(r.cpu.media);
      }
      const p95 = v => { const b = v.slice().sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * 0.95))] : NaN; };
      const med = v => v.reduce((s, x) => s + x, 0) / Math.max(1, v.length);
      const todos = [...andando, ...segura];
      return { q: { cpu: { media: med(todos), p95: p95(todos) } }, c: g.comemoracao.custo, n, fases: { andando: { n: andando.length, media: med(andando), p95: p95(andando) }, segura: { n: segura.length, media: med(segura), p95: p95(segura) } } };
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await pg.evaluate(() => window.__golaco.comemoracao.ligada(false));
    // (T1 do "Depende do dono" 44, a escolha recomendada: a meta POR FASE; nada muda para quem joga) os quadros da cena sozinha (a
    // simulação segurada) ≤ os do jogo — a média ≤ a do jogo e o p95 pela régua de antes, ≤ o do jogo + 1 ms —; os 149 passos até a
    // saída (o gol + 149: a simulação ainda anda, com a pose dos 22, o mocap e o anel do replay, E a cena junto) com a régua do jogo
    // + a cena: o p95 ≤ o do jogo + 1 ms + o da cena sozinha (a média só informada: o 1º quadro da cena — as cópias dos 22 e o plano —
    // e o lance guardado no gol pesam nela; numa rodada com a máquina dividida, 6,19 ms × 3,34 + 2,65)
    const fA = mc.fases.andando, fS = mc.fases.segura;
    meta(`Comemoração do gol (CPU ${CPU}×), a cena sozinha (a simulação segurada): a régua do jogo`,
      golC.ok ? `${fS.n} quadros: méd ${f2(fS.media)} · p95 ${f2(fS.p95)} ms × jogo méd ${f2(med.cpu.media)} · p95 ${f2(med.cpu.p95)} ms (a cena: ${f2(mc.c.msPorTick)} ms por tick)` : 'o gol roteirizado não saiu',
      'méd ≤ jogo méd; p95 ≤ jogo p95 + 1 ms', golC.ok && fS.n >= 200 && fS.media <= med.cpu.media && fS.p95 <= med.cpu.p95 + 1);
    meta(`Comemoração do gol (CPU ${CPU}×), os 149 passos até a saída (a simulação andando + a cena): a régua do jogo + a cena`,
      golC.ok ? `${fA.n} quadros: p95 ${f2(fA.p95)} ms × jogo p95 + 1 ms + cena p95 = ${f2(med.cpu.p95 + 1 + fS.p95)} ms (méd ${f2(fA.media)} × jogo + cena ${f2(med.cpu.media + fS.media)})` : 'o gol roteirizado não saiu',
      'p95 ≤ jogo p95 + 1 ms + cena p95 (a méd informada)', golC.ok && fA.n >= 140 && fA.p95 <= med.cpu.p95 + 1 + fS.p95);
    // (a régua de antes, o quadro todo da cena contra o p95 do jogo + 1 ms, só informada: os 149 passos levam o jogo E a cena)
    if (golC.ok) meta(`INFO comemoração inteira (CPU ${CPU}×): a régua de antes (p95 ≤ jogo p95 + 1 ms)`,
      `méd ${f2(mc.q.cpu.media)} · p95 ${f2(mc.q.cpu.p95)} ms em ${mc.n} quadros × jogo p95 ${f2(med.cpu.p95)} ms`, 'informativo', true);
  }
  // INFORMATIVO: a análise semiautomática do impedimento no replay (12/10), CPU 4×: o quadro da análise (só os jogadores
  // do lance, a parede e o plano; sem o desenho da GPU) — cada avanço do relógio cronometrado
  if (await pg.evaluate(() => typeof window.__golaco.replay?.saotDeTeste === 'function')) {
    // a semente de um impedimento de verdade, achada em Node como a página entrega a entrada (comoPagina): uma semente fixa
    // deixa de ter o lance quando a IA muda (com a semente 3 da versão de 12/10, nenhum impedimento em 20 mil quadros)
    const imp = await acharImpedimento({ pastaJs: path.join(raiz, 'js'), comoPagina: true });
    const achou = await pg.evaluate(sem => {
      const g = window.__golaco;
      g.reiniciar({ modo: 'partida', semente: sem });
      g.replay.automatico(true);
      let n = 0;
      for (; n < 20000; n++) { g.relogio.avancar(1000 / 60, { desenhar: false }); const e = g.replay.estado; if (e.ativo && e.tipo === 'impedimento') break; if (e.ativo) g.replay.pular(); }
      let q = 0;
      while (q < 900 && g.replay.estado.ativo && g.replay.estado.cam !== 'saot') { g.relogio.avancar(1000 / 60, { desenhar: false }); q++; }
      return { ok: g.replay.estado.ativo && g.replay.estado.cam === 'saot', n, sem };
    }, imp?.semente ?? 3);
    if (achou.ok) {
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
      const an = await pg.evaluate(() => {
        const g = window.__golaco, ms = [];
        while (g.replay.estado.ativo && g.replay.estado.cam === 'saot' && ms.length < 400) { const t0 = performance.now(); g.relogio.avancar(1000 / 60, { desenhar: false }); ms.push(performance.now() - t0); }
        ms.sort((a, b) => a - b);
        return { n: ms.length, media: ms.reduce((a, b) => a + b, 0) / Math.max(1, ms.length), p95: ms[Math.floor(ms.length * 0.95)] ?? NaN, des: g.replay.desenhados };
      });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      meta(`INFO análise do impedimento no replay (CPU ${CPU}×): CPU por quadro`, `méd ${f2(an.media)} · p95 ${f2(an.p95)} ms em ${an.n} quadros (${an.des} jogadores desenhados)`, `méd ≤ ${META.media}, p95 ≤ ${META.p95} ms (informativo)`, true);
    } else meta('INFO análise do impedimento no replay', `nenhum impedimento em ${achou.n} quadros (semente ${achou.sem}${imp ? `, lance de Node no tick ${imp.tick}` : ', nenhum em Node'})`, 'informativo', true);
    await pg.evaluate(() => window.__golaco.replay.automatico(false));
  }
  // INFORMATIVO (item 96): a pausa aberta com o 3D parado — o quadro INTEIRO (relogio.avancar com o desenho, pela parede: a
  // simulação parada, a pose, a câmera e o desenho por software) com a pausa fechada × aberta (os 2 primeiros quadros da abertura
  // desenham; depois, só o som). CPU 4×
  {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    const pz = await pg.evaluate(() => {
      const g = window.__golaco, ms = { fechada: [], aberta: [] };
      g.reiniciar({ modo: 'partida', semente: 4 });
      for (let i = 0; i < 10; i++) g.relogio.avancar(1000 / 60, { desenhar: true });
      for (let i = 0; i < 60; i++) { const t0 = performance.now(); g.relogio.avancar(1000 / 60, { desenhar: true }); ms.fechada.push(performance.now() - t0); }
      g.abrirMenu();
      for (let i = 0; i < 4; i++) g.relogio.avancar(1000 / 60, { desenhar: true });
      for (let i = 0; i < 60; i++) { const t0 = performance.now(); g.relogio.avancar(1000 / 60, { desenhar: true }); ms.aberta.push(performance.now() - t0); }
      g.fecharMenu();
      const r = v => { const b = v.slice().sort((a, c) => a - c); return { media: b.reduce((a, c) => a + c, 0) / b.length, p95: b[Math.floor(b.length * 0.95)] }; };
      return { fechada: r(ms.fechada), aberta: r(ms.aberta) };
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    meta(`INFO (item 96) a pausa aberta (CPU ${CPU}×): o quadro inteiro com o desenho, fechada × aberta`,
      `fechada méd ${f2(pz.fechada.media)} · p95 ${f2(pz.fechada.p95)} ms → aberta méd ${f2(pz.aberta.media)} · p95 ${f2(pz.aberta.p95)} ms`, 'informativo (a aberta ~0: só o som)', true);
  }
  // (item 95) a câmera de bastidores da pausa: os 2 quadros que a pausa desenha ao abrir (depois, o 3D parado do item 96) com o close
  // do controlado × com a TV parada (a de antes; ?bastidores=0), CPU 4×, 16 aberturas de cada, intercaladas: a CPU sem o desenho da GPU (a mesma
  // régua do 1º item: medirQuadro — a pose, a câmera, o plano dos bastidores, os jogadores, a torcida, as marcas) e, à parte, o desenho
  // (renderer.render: aqui o SwiftShader, CPU pura — cresce com os pixels pintados, não diz o custo numa GPU de verdade) e as chamadas
  // e os triângulos do quadro. Meta (16 pares; a mediana das diferenças de cada par): o quadro inteiro dos bastidores (a CPU + o desenho)
  // ≤ o da TV + 3 ms, a CPU sem a GPU ≤ a da TV + 3 ms (a CPU 4×: ~0,5 ms num celular de verdade, só nos 2 quadros de cada abertura) e as chamadas ≤ as da TV + 3. Medido
  // no PR (a máquina com outros testes), duas rodadas: a CPU 3,45 → 4,65 e 3,10 → 4,80 ms (o plano dos bastidores, 0,10–0,20 ms; o
  // resto é o assunto de perto e a torcida pela lente nova) e o desenho 8,80 → 6,50 e 4,40 → 3,95 ms: o quadro inteiro 12,25 → 11,15
  // e 7,50 → 8,75 ms (por isso a meta em ms: a proporção deu 0,91 e 1,17 ×)
  {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    const bt = await pg.evaluate(() => {
      const g = window.__golaco;
      if (!g.pausa?.ligarBastidores) return null;
      g.reiniciar({ modo: 'partida', semente: 4 });
      for (let i = 0; i < 120; i++) g.relogio.avancar(1000 / 60, { desenhar: i % 20 === 19 });
      // (as aberturas INTERCALADAS — TV, close, TV, close… —: a carga da máquina, que muda no meio da medida, pesa igual nos dois; a
      // meta é pela mediana das diferenças de cada PAR — o close menos a TV logo antes dele —, que tira a carga que anda devagar)
      const N = 32, M = [false, true].map(() => ({ cpu: [], des: [], plano: [], cham: 0, tri: 0, ativo: 0 }));
      for (let k = 0; k < N; k++) {
        const liga = k % 2 === 1, x = M[liga ? 1 : 0];
        g.pausa.ligarBastidores(liga);
        g.fecharMenu(); g.relogio.avancar(1000 / 60, { desenhar: true });
        g.abrirMenu();
        // (o layout da pausa que acabou de abrir fora da conta, nos dois: com a TV o navegador o faz depois do quadro; com o close a
        // página lê as caixas da faixa e do cartão — o lugar dele na tela — e o faria dentro dela)
        void document.body.offsetHeight;
        g.medirQuadro({ zerar: true });
        g.relogio.avancar(1000 / 60, { desenhar: true }); g.relogio.avancar(1000 / 60, { desenhar: true });
        const r = g.medirQuadro({ zerar: true }), b = g.pausa.bastidores;
        x.cpu.push(r.cpu.media); x.des.push(r.desenho.media); if (liga) x.plano.push(b?.ms ?? 0);
        const e = g.estado(); x.cham = e.desenhoChamadas; x.tri = e.desenhoTriangulos; x.ativo += b?.ativo ? 1 : 0;
      }
      g.fecharMenu();
      g.pausa.ligarBastidores(true);
      const res = v => { const b = v.slice().sort((a, c) => a - c); return b.length ? { media: b.reduce((a, c) => a + c, 0) / b.length, mediana: b[Math.floor(b.length / 2)], p95: b[Math.floor(b.length * 0.95)] } : null; };
      const fim = x => ({ cpu: res(x.cpu), des: res(x.des), plano: res(x.plano), cham: x.cham, tri: x.tri, ativo: x.ativo });
      const dif = (a, b) => res(a.map((v, i) => v - b[i]));
      const tot = x => x.cpu.map((v, i) => v + x.des[i]);
      return { n: N / 2, tv: fim(M[0]), ba: fim(M[1]), dCpu: dif(M[1].cpu, M[0].cpu), dTot: dif(tot(M[1]), tot(M[0])) };
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const tx = x => `CPU méd ${f2(x.cpu.media)} · mediana ${f2(x.cpu.mediana)} · p95 ${f2(x.cpu.p95)} ms${x.plano ? ` (o plano dos bastidores: mediana ${f2(x.plano.mediana)} ms)` : ''}, desenho (SwiftShader) mediana ${f2(x.des.mediana)} ms, ${x.cham} chamadas, ${(x.tri / 1000).toFixed(1)} mil triângulos`;
    if (!bt) meta('(item 95) a câmera de bastidores na pausa (CPU 4×)', 'sem a câmera (__golaco.pausa.ligarBastidores)', 'existe', false);
    else meta(`(item 95) a câmera de bastidores na pausa (CPU ${CPU}×): os 2 quadros da abertura com o close × com a TV parada`,
      `TV: ${tx(bt.tv)} → bastidores (${bt.ba.ativo}/${bt.n} aberturas, intercaladas com as da TV): ${tx(bt.ba)}; por par (o close − a TV): a CPU mediana ${f2(bt.dCpu.mediana)} ms, o quadro inteiro (CPU + desenho) mediana ${f2(bt.dTot.mediana)} ms`,
      `por par, as medianas: o quadro inteiro e a CPU ≤ + 3 ms; chamadas ≤ TV + 3; o close em ${bt.n}/${bt.n}`,
      // (em ms e por PAR, não a proporção das medianas: o desenho do SwiftShader muda de uma rodada para outra — 8,8 e 4,4 ms na TV
      // — e, com a máquina carregada, a CPU da TV ia de 2,4 a 3,5 ms entre rodadas; a proporção do quadro inteiro deu 0,91 e 1,17 ×.
      // Por par, a CPU do close fica +1,9 a +2,2 ms nos DOIS quadros — não é o corte —: o plano 0,2, os jogadores +0,1 a +0,4, o resto
      // a câmera e a torcida pela lente nova; ~0,5 ms num celular de verdade, uma vez por abertura: a meta deixa 1 ms de folga)
      bt.ba.ativo === bt.n && bt.ba.cham <= bt.tv.cham + 3 && bt.dCpu.mediana <= 3 && bt.dTot.mediana <= 3);
  }
  // INFORMATIVO (item 83): o custo do relógio do placar no celular (CPU 4×) — o hud.relogio a cada quadro, com o segundo andando
  // 11,25 por segundo real (a escrita no DOM ~11 vezes por segundo) e o layout que ela pede (forçado no mesmo quadro: o pior caso)
  {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    const rel = await pg.evaluate(() => {
      const g = window.__golaco, ms = [];
      let seg = 1200;
      for (let i = 0; i < 600; i++) {
        seg += 11.25 / 60;
        const t0 = performance.now();
        g.placarDeTeste(null, { segundo: Math.floor(seg), tempo: 1, estado: 'jogo', acrescimo: null });
        void document.body.offsetWidth;
        ms.push(performance.now() - t0);
      }
      // (o laço reescreve o relógio de verdade no próximo quadro: a chave do hud muda)
      const b = ms.slice().sort((a, c) => a - c);
      return { media: b.reduce((a, c) => a + c, 0) / b.length, p95: b[Math.floor(b.length * 0.95)], max: b[b.length - 1] };
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    meta(`INFO (item 83) o relógio do placar por quadro (CPU ${CPU}×, com o layout forçado)`, `méd ${f2(rel.media)} · p95 ${f2(rel.p95)} · máx ${f2(rel.max)} ms em 600 quadros`, 'méd ≤ 0,1 ms (informativo)', true);
  }
  meta('Sem erro no console', erros.length ? erros.slice(0, 3).join(' | ') : '0', '0', erros.length === 0);
} catch (e) {
  meta('Execução', e.message, 'sem exceção', false);
} finally {
  await navegador.close();
  await srv.fechar();
}

const larg = Math.max(...res.map(r => r.nome.length));
for (const r of res) console.log(`${r.ok ? 'PASSOU  ' : 'REPROVOU'}  ${r.nome.padEnd(larg)}  ${r.medido}   (alvo: ${r.alvo})`);
const ok = res.length > 0 && res.every(r => r.ok);
console.log(ok ? '\nteste-desempenho-celular: PASSOU' : '\nteste-desempenho-celular: REPROVOU');
process.exit(ok ? 0 : 1);
