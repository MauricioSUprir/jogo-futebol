// Estádio no navegador (Chromium): rede que balança, efeito de gol, torcida e som.
//   1) a página abre sem erro no console, com a torcida na cena (≤ 3 chamadas de desenho a mais) e mais gente na
//      Alta que na Média e na Baixa (sem animação na Baixa); trocar a qualidade não remonta a torcida (≤ 25 ms
//      com a CPU 4× mais lenta) e não vaza geometria nem textura;
//   2) a torcida APARECE (os pixels da arquibancada mudam com ela) de dia e de noite;
//   3) som: nada de AudioContext antes do primeiro gesto; o apito do início fica pendente e toca no gesto; um
//      clique cria e retoma (running); 11 gravações (os cantos são decodificados sob demanda) e os 3 laços do leito
//      (murmúrio, agitado, batucada); o grito do gol já sai alto (≤ 0,3 s até 6 dB do pico);
//   4) um GOL ROTEIRIZADO (tools/lib/gol-roteirizado.mjs: não depende da IA nem do goleiro — contraprova B1): a
//      rede estufa ≥ 0,2 m, a bola desenhada vai junto, a câmera CORTA para a câmera do gol (a rede mexe na tela e
//      a torcida enche o fundo do quadro), só "GOL!" (sem autor nem minuto: sem narração — dono, 10/10), placar pulsando, câmera sem tranco entre
//      os cortes, o "GOL!" sai na saída de bola, que sai no mesmo tick de sempre; gol, chuá e apito tocam;
//   5) gol do VISITANTE: a casa cala (barulho ≤ 0,15) e só o setor visitante comemora (contraprova I4);
//   6) treino de condução: o "GOL!" e o efeito da câmera acabam quando a bola volta (contraprova M8);
//   7) som desligado: ganho 0, contexto suspenso, nada toca e fica salvo; abrindo a página já desligada, o gesto
//      não cria AudioContext e nada baixa (contraprova M7); religado em 50%;
//   8) "GOL!" no celular (568×320, 667×375, 844×390), na tela e com tamanho (sem o `?prints=1`, que o esconde — item 71;
//      `--gol-prints` abre como antes e o item reprova), não encosta no analógico, nos botões, no placar nem no
//      minimapa (contraprova M2);
//   9) as contas da GPU são as mesmas do JS: pose da torcida e deslocamento da rede avaliados no shader de verdade
//      (WebGL2, float) × torcida-dados.js/rede-onda.js (contraprova M9; a rede véu de noiva: o vetor redeDesloc(vec3)); o
//      estado de cada torcedor (a pose com a ola e o bandeirão: torcedor-pose.js, o mesmo nos dois shaders) e o vértice do
//      torcedor 3D lido da textura de animação nas 8 poses (torcedor-dados.js; item 69, PR 2); a ONDA da reação (item 47:
//      onda-reacao.js, dentro do estado) com 3 lances em andamento — e, na página, a onda do gol nasce no gol (item 4) e os
//      uniforms do estado são os mesmos objetos no quadro, no torcedor 3D (item 14b) e no impostor (item 14d);
//  10) a torcida DURANTE O JOGO no celular deitado (844×390, Média; dono, 10/10): 20 instantes de uma partida IA×IA,
//      cada um desenhado com e sem a torcida — ela ocupa ≥ 1% da tela em ≥ 90% deles, e o jogador controlado não
//      fica menor na tela (≥ 33 px de altura: a câmera antiga dava 36 px; ≤ 10% a menos); 10b) o canvas fica OPACO com a A2C
//      da torcida e dos finos (alfa 255 em todo pixel do buffer; item 45, a revisão do bloco 3: render/util.js alfaDoCanvas);
//  11) o LADO DE CÁ (11/10): fora do desenho na câmera de TV (celular e PC, 20 instantes), visível do outro lado do
//      campo com a torcida e o túnel no meio; os bancos de reservas (na mesma malha) fora da TV com a bola perto da
//      linha de cá (no celular a cobertura deles aparecia no canto de baixo);
//  12) a FESTA (11/10): faixas/bandeiras/bandeirões e sinalizadores ≤ 2 chamadas de desenho no jogo; onda da bandeira
//      GPU = JS; "debaixo do bandeirão" GPU = JS (12/10); a bandeira abaixa perto da lente da câmera da bola parada GPU = JS
//      (revisão R2 do item 65), e o fogo e a fumaça dos sinalizadores somem perto dela GPU = JS (a mesma revisão); no gol da
//      casa a organizada muda na câmera do gol (bandeirão e sinalizadores); overdraw ≤ 0,5
//      tela;
//  13) tiro de meta (Regra 16) com adversários na área: saem na montagem e a câmera CORTA (evento corteBolaParada);
//  14) cadeiras e degraus (item 69, PR 1; celular e PC): o degrau em escada nas arquibancadas, as cadeiras 3D de perto
//      nunca na câmera de TV (20 instantes), perto da arquibancada de lá ≥ 1 bloco, +1 chamada e 18 triângulos por cadeira;
//      o torcedor 3D (PR 2) nunca na TV e, perto, sentado nas cadeiras 3D, fora do quadro e no teto de triângulos;
//   9c) o IMPOSTOR octaédrico (item 69, PR 3): as contas do vertex shader dele (render/impostor-dados.js IMPOSTOR_GLSL) na
//      GPU = as de JS;
//  14d) o impostor na página (celular e PC): assado em fatias, na TV da Média nenhum (o programa de hoje), de perto com o
//      mesmo custo e outra imagem, a Baixa no quadro SDF, a densidade real perto no orçamento; 14e) o programa que não
//      compila volta ao quadro SDF; 15) sem o modelo do torcedor (o assamento não acontece), o quadro SDF;
//  16) a SOMBRA DO ESTÁDIO (item 46; js/sombra-estadio.js + render/sombra-estadio-gpu.js; celular 844×390 Média de dia): (a) a
//      leitura da máscara no shader de verdade = solNoChao do JS (GPU = JS); (b) num estádio coberto (o Allianz Arena da
//      edição pro), no MESMO quadro com a força 1 e 0, o gramado que a máscara diz na sombra escurece e o que está ao sol não
//      muda; (c) os jogadores também; (d) a sombra do jogador DENTRO da sombra do estádio não escurece de novo (com a força
//      0 ela aparece); (e) de noite nada; (f) no Estádio Golaço, a sombra do painel da torre do canto −x de cá no gramado, o
//      cálculo em fatias no tempo ocioso e as mesmas chamadas de desenho e triângulos que com ?sombra=0. `--so-sombra` roda só
//      ele (e não abre as outras páginas).
//  17) os FOTÓGRAFOS atrás do gol (item 48; render/fotografos.js sob demanda; celular 844×390 Média): (a) chegam pela pré-carga
//      (20 na Média); (b) na TV da saída nenhum é desenhado (+0 chamadas: o 1º quadro não chega neles); (c) de perto, atrás das
//      placas do fundo, aparecem (pixels com × sem no mesmo quadro), +1 chamada e os triângulos da malha = os do modelo; (d) os
//      vértices da malha = a conta do JS (render/fotografos-dados.js montarFotografo); (e) de longe a LOD baixa (30 triângulos);
//      (f) de noite o flash (forçado) acende o brilho: +1 chamada só com ele e o ponto do flash clareia; de dia, sem o forçado,
//      nenhum brilho; (g) na partida IA × IA ao vivo (TV, 20 instantes) ≤ +2 chamadas e a câmera sobe com a bola perto do gol;
//      (h) ?fotografos=0 nada baixa; 0 erros. `--so-fotografos` roda só ele.
//  14c) o ORÇAMENTO de triângulos por quadro do 3D de perto (PR 2; render/cadeiras-dados.js criarOrcamento3D) na página:
//      medido (o renderer.info), na TV gasto 0; perto, o total do quadro = o resto medido + o gasto do 3D de perto
//      (cadeiras × 18 + os triângulos do torcedor), o gasto ≤ o orçamento − a margem e o orçamento = o alvo da qualidade −
//      o resto; o quadro do corte de câmera sem 3D de perto e o seguinte com a escolha inteira.
// As páginas abrem com ?replay=0&comemoracao=0: o replay automático (testado em tools/teste-replay.mjs) e a comemoração
// do gol (tools/teste-comemoracao-tela.mjs) segurariam a simulação ~10 s e ~7,5 s depois do gol, e os itens 4 e 10 andam
// o relógio atravessando a saída — o que eles medem é a câmera do gol do jogo (com a comemoração ligada ela é o plano da
// rede, os primeiros 1,2 s da cena).
//  18) o FORRO da cobertura das plantas genéricas (revisão do lote 2 do item 55: "o forro do teto visto de dentro sai
//      verde-escuro em todo estádio"; render/estadio-generico.js comForroNeutro): no plano 'dentro' do pré-jogo da Amex (pro, de
//      dia, 844×390 Média), no MESMO quadro com o forro neutro (1) e como antes (0): o forro (os pixels que mudam) ≥ 2% da tela,
//      o excesso de verde dele (G − (R + B)/2) ≥ 6 antes e ≤ 2 com ele, o brilho igual (0,9–1,1), o resto da tela igual, as
//      mesmas chamadas de desenho e nenhum erro no console. `--so-forro` roda só o item 18.
//   node tools/teste-estadio.mjs [--raiz <pasta do jogo>] [--so-sombra] [--so-fotografos] [--so-forro]
import fs from 'node:fs';
import path from 'node:path';
import { servidor, abrir, RAIZ } from './lib/navegador.mjs';
import { golRoteirizado } from './lib/gol-roteirizado.mjs';

const args = process.argv.slice(2);
const raiz = path.resolve(args.includes('--raiz') ? args[args.indexOf('--raiz') + 1] : RAIZ);
const res = [];
const meta = (nome, medido, alvo, ok) => res.push({ nome, medido, alvo, ok: !!ok });
const f2 = v => (Number.isFinite(v) ? v.toFixed(2) : String(v));

/** Diferença entre dois PNG numa região (px CSS): média (0–255) ou fração de pixels que mudam > 20. */
async function diferenca(contexto, a, b, reg) {
  const aux = await contexto.newPage();
  await aux.setContent('<canvas id="c"></canvas>');
  const r = await aux.evaluate(async ({ a, b, reg }) => {
    const ler = async src => { const i = new Image(); i.src = 'data:image/png;base64,' + src; await i.decode(); return i; };
    const [ia, ib] = [await ler(a), await ler(b)];
    const c = document.getElementById('c'); c.width = ia.width; c.height = ia.height;
    const g = c.getContext('2d');
    // a escala da captura pela largura CSS da página capturada (dpr 2 no celular: 1688 / 844), nunca pelo innerWidth desta página:
    // num contexto de celular (toque) o canvas largo faz a página auxiliar se afastar (innerWidth 980 → 1697) e a região era lida
    // na metade da escala, em cima e à esquerda do lugar medido (o 17f lia a torcida acima do flash: 0,00 com ela parada)
    const k = reg.larguraCss ? ia.width / reg.larguraCss : 1;
    const R = { x: Math.round(reg.x * k), y: Math.round(reg.y * k), w: Math.max(1, Math.round(reg.w * k)), h: Math.max(1, Math.round(reg.h * k)) };
    const dados = img => { g.drawImage(img, 0, 0); return g.getImageData(R.x, R.y, R.w, R.h).data; };
    const da = dados(ia), db = dados(ib);
    let soma = 0, n = 0, mudou = 0;
    for (let i = 0; i < da.length; i += 4) {
      const d = (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2])) / 3;
      soma += d; n++;
      if (d > 20) mudou++;
    }
    return reg.fracao ? mudou / Math.max(1, n) : soma / Math.max(1, n);
  }, { a: a.toString('base64'), b: b.toString('base64'), reg });
  await aux.close();
  return r;
}

const srv = await servidor(0, raiz);
const SO_SOMBRA = args.includes('--so-sombra');
const SO_FORRO = args.includes('--so-forro');
// `--so-gol` roda só o item 8 (o "GOL!" no celular; item 71 da FILA)
const SO_GOL = args.includes('--so-gol');
const SO_FOT = args.includes('--so-fotografos');
if (!SO_SOMBRA && !SO_FOT && !SO_FORRO) {
if (!SO_GOL) {
const { navegador, contexto, pagina: pg, erros } = await abrir({ largura: 1280, altura: 720 });
// contagem de AudioContext criados e de sons baixados (nada antes do gesto; nada com o som desligado)
await contexto.addInitScript(() => {
  window.__ctxCriados = 0;
  const C = window.AudioContext;
  if (C) window.AudioContext = class extends C { constructor(...a) { super(...a); window.__ctxCriados++; } };
});
const mp3 = [];
contexto.on('request', r => { if (/\.mp3(\?|$)/.test(r.url())) mp3.push(r.url().split('/').pop()); });
try {
  await pg.goto(`${srv.url}?q=alta&hora=dia&semente=5&replay=0&comemoracao=0`, { waitUntil: 'load' });
  await pg.waitForFunction(() => window.__golaco && window.__golaco.pronto && (window.__golaco.sobDemanda?.ja() ?? true), null, { timeout: 120000 });
  const tem = await pg.evaluate(() => !!window.__golaco.estadio);
  meta('A página tem o estádio (torcida, rede, som)', String(tem), 'true', tem);
  if (!tem) throw new Error('página sem o estádio (versão publicada)');
  await pg.evaluate(() => window.__golaco.relogio.usarManual(true));
  // som: antes de qualquer gesto, nenhum AudioContext
  const somAntes = await pg.evaluate(() => ({ estado: window.__golaco.estadio.som?.estado ?? 'sem som', criados: window.__ctxCriados }));
  meta('Som: nada antes do primeiro gesto (política de reprodução automática)', `${somAntes.estado}, ${somAntes.criados} AudioContext`, 'sem-contexto, 0', somAntes.estado === 'sem-contexto' && somAntes.criados === 0);

  // 1) torcida por qualidade e chamadas de desenho
  const q = await pg.evaluate(() => {
    const g = window.__golaco, r = {};
    for (const nome of ['baixa', 'media', 'alta']) {
      g.definirQualidade(nome);
      g.relogio.avancar(1000 / 60, { desenhar: true });
      r[nome] = { ...g.estadio.torcida };
    }
    // a mesma câmera, com e sem a torcida: quantas chamadas ela custa
    g.cameraLivre({ de: [0, 14, 12], para: [0, 8, -55], fov: 45 });
    g.desenhar(); const com = g.estado().desenhoChamadas;
    g.estadio.mostrarTorcida(false); g.desenhar(); const sem = g.estado().desenhoChamadas;
    g.estadio.mostrarTorcida(true); g.desenhar();
    // a câmera de TV no meio-campo: quantas malhas da torcida vão para a GPU
    g.cameraLivre({ de: [0, 18.3, 40], para: [0, 0, 0], fov: 32 });
    g.desenhar(); const comTV = g.estado().desenhoChamadas;
    g.estadio.mostrarTorcida(false); g.desenhar(); const semTV = g.estado().desenhoChamadas;
    g.estadio.mostrarTorcida(true); g.desenhar();
    g.cameraLivre(null);
    return { ...r, com, sem, meio: comTV - semTV };
  });
  meta('Torcida: Baixa < Média < Alta (Baixa sem animação)', `baixa ${q.baixa.n} (${q.baixa.animada ? 'animada' : 'parada'}) · média ${q.media.n} · alta ${q.alta.n}`, 'crescente; Baixa parada; Média e Alta animadas',
    q.baixa.n < q.media.n && q.media.n < q.alta.n && !q.baixa.animada && q.media.animada && q.alta.animada && q.alta.visivel);
  meta('Torcida: no máximo 3 chamadas de desenho (uma malha instanciada por arquibancada)', `com ${q.com} · sem ${q.sem} (olhando o lado de lá)`, '1 a 3 a mais', q.com - q.sem >= 1 && q.com - q.sem <= 3);
  meta('Torcida: os fundos saem do desenho quando a câmera de TV está no meio-campo (corte pela câmera)', `meio-campo: ${q.meio} chamadas da torcida`, '1 (só o lado de lá)', q.meio === 1);
  // contraprova M4: trocar a qualidade no meio do jogo (a Automática faz isso sozinha) com a CPU 4× mais lenta —
  // a parte da torcida (antes ela era remontada: ~300 ms); a troca do renderizador (sombras, antialias) é a de antes
  {
    const cdp = await contexto.newCDPSession(pg);
    // o que chega sozinho DEPOIS (o modelo do torcedor 3D, pedido no quadro seguinte ao das cadeiras, e o impostor assado em
    // fatias ociosas entre os desenhos) assenta ANTES da contagem, desenhando até lá: senão chegava no meio da medida e parecia
    // vazamento (a revisão do bloco 3 do item 45: geometrias 26 → 29 e texturas 14 → 15 numa rodada da main, sem vazar nada)
    // (item 137) A espera NÃO desenha a cada volta: o impostor assa em fatias do tempo OCIOSO (~0,3 s de CPU) e um quadro da Alta
    // no SwiftShader leva até ~1 s com a máquina carregada — desenhando a cada 100 ms o ocioso sumia, o assamento andava ~1,5% por
    // volta e a espera estourava os 60 s com ele em ~88%; ele acabava no meio da medida (geometrias 29 → 30, texturas 16 → 18,
    // sem vazar nada; reproduzido com a carga ~6). Agora: um quadro a cada 2 s (o modelo do torcedor chega pelo quadro), até
    // 180 s, e a base só quando a contagem fica igual em 3 leituras seguidas, cada uma com um quadro e 0,4 s ocioso (o C15 do
    // item 45). Sem o impostor pronto no prazo, a medida reprova dizendo isso (não parece vazamento)
    const espera = await pg.evaluate(async () => {
      const g = window.__golaco, t0 = performance.now();
      const ok = () => {
        const e = g.estadio, tor = e?.cadeiras?.torcedores, io = e?.impostorObj, imp = io ? io.estado : null;
        return !e?.torcida || e.torcida.qualidade === 'baixa' || (!!tor?.carregado && (!imp || imp.pronto || imp.falhou));
      };
      let ult = -1e9;
      while (!ok() && performance.now() - t0 < 180000) {
        if (performance.now() - ult > 2000) { g.desenhar(); ult = performance.now(); }
        await new Promise(res => setTimeout(res, 100));
      }
      const pronto = ok();
      let n0 = null, iguais = 0;
      for (let k = 0; k < 20 && iguais < 3; k++) {
        g.relogio.avancar(1000 / 60, { desenhar: true });
        await new Promise(res => setTimeout(res, 400));
        const e = g.estado(), n = `${e.geometrias}/${e.texturas}`;
        iguais = n === n0 ? iguais + 1 : 1; n0 = n;
      }
      return { pronto, s: (performance.now() - t0) / 1000, iguais, assando: g.estadio?.impostor?.assando ?? null };
    });
    const mem0 = await pg.evaluate(() => { const e = window.__golaco.estado(); return { geo: e.geometrias, tex: e.texturas }; });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const trocas = await pg.evaluate(() => {
      const g = window.__golaco;
      if (!g.estadio.trocarTorcida) return null;
      // cada troca 3 vezes, vale a menor: uma pausa do coletor de lixo do navegador (7–9 ms numa troca só, com as
      // outras em 0,0 — CI de 13/10) não é remontar; remontar custa ~300 ms em TODAS as vezes e continua reprovando
      return ['baixa', 'media', 'alta', 'media', 'baixa', 'alta'].map(q => Math.min(...[0, 1, 2].map(() => g.estadio.trocarTorcida(q))));
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await pg.evaluate(() => { const g = window.__golaco; for (let i = 0; i < 3; i++) g.relogio.avancar(1000 / 60, { desenhar: true }); });
    const mem1 = await pg.evaluate(() => { const e = window.__golaco.estado(); return { geo: e.geometrias, tex: e.texturas, n: window.__golaco.estadio.torcida.n }; });
    const pior = trocas ? Math.max(...trocas) : Infinity;
    const base = espera.pronto && espera.iguais >= 3 ? `base depois de ${f2(espera.s)} s (o impostor pronto, 3 leituras iguais)`
      : `a base NÃO assentou em ${f2(espera.s)} s (impostor ${espera.pronto ? 'pronto' : `assando ${f2(espera.assando)}`}, ${espera.iguais} leituras iguais)`;
    meta('Trocar a qualidade não remonta a torcida (CPU 4× mais lenta)', trocas ? `pior troca da torcida ${f2(pior)} ms (${trocas.map(t => t.toFixed(1)).join(' · ')}); geometrias ${mem0.geo}→${mem1.geo}, texturas ${mem0.tex}→${mem1.tex}; ${base}` : 'sem medida (a troca remonta a torcida)', '≤ 5 ms; sem vazamento',
      trocas && pior <= 5 && mem1.geo <= mem0.geo && mem1.tex <= mem0.tex && mem1.n === q.alta.n && espera.pronto && espera.iguais >= 3);
  }

  // 2) torcida aparece (pixels da arquibancada) de dia e de noite
  for (const hora of ['dia', 'noite']) {
    await pg.evaluate(h => { const g = window.__golaco; g.definirHora(h); g.cameraLivre({ de: [0, 14, 12], para: [0, 8, -55], fov: 45 }); g.estadio.mostrarTorcida(true); g.desenhar(); }, hora);
    await pg.evaluate(() => document.documentElement.classList.add('sem-hud'));
    const com = await pg.screenshot({ type: 'png' });
    await pg.evaluate(() => { const g = window.__golaco; g.estadio.mostrarTorcida(false); g.desenhar(); });
    const sem = await pg.screenshot({ type: 'png' });
    await pg.evaluate(() => { const g = window.__golaco; g.estadio.mostrarTorcida(true); g.cameraLivre(null); g.desenhar(); document.documentElement.classList.remove('sem-hud'); });
    const d = await diferenca(contexto, com, sem, { x: 0, y: 120, w: 1280, h: 330, larguraCss: 1280 });
    meta(`Torcida visível na arquibancada (${hora})`, `diferença média ${f2(d)} (0–255)`, '≥ 12', d >= 12);
  }
  await pg.evaluate(() => window.__golaco.definirHora('dia'));

  // 3) o apito do começo da partida: chega antes de qualquer gesto, fica pendente e toca no primeiro gesto
  //    (contraprova I5: o 1º passo limpava o 'saida' e não havia contexto; nunca tocava)
  await pg.evaluate(() => window.__golaco.reiniciar({ modo: 'partida', semente: 5 }));
  const pend = await pg.evaluate(() => window.__golaco.estadio.som?.pendente ?? null);
  await pg.mouse.click(640, 400);
  await pg.waitForFunction(() => { const s = window.__golaco.estadio.som; return s && s.decodificados.filter(n => !n.startsWith('canto')).length >= 11 && s.lacos.length >= 3; }, null, { timeout: 30000 }).catch(() => {});
  await pg.evaluate(() => { const g = window.__golaco; for (let i = 0; i < 30; i++) g.relogio.avancar(1000 / 60, { desenhar: false }); });
  await pg.waitForTimeout(1200);
  const som1 = await pg.evaluate(() => ({ ...window.__golaco.estadio.som, criados: window.__ctxCriados }));
  meta('Som: o clique cria e retoma o AudioContext', `${som1.estado} (${som1.criados} contexto)`, 'rodando, 1', som1.estado === 'rodando' && som1.criados === 1);
  const fixos = som1.decodificados.filter(n => !n.startsWith('canto'));
  meta('Som: 11 gravações decodificadas (cantos sob demanda) e os 3 laços do leito tocando', `decodificados [${som1.decodificados}] · laços [${som1.lacos}] · níveis ${JSON.stringify(som1.niveis)}`, '11 e 3, murmúrio > 0',
    fixos.length === 11 && som1.lacos.length === 3 && som1.niveis.ambiente > 0.05);
  meta('Apito do início da partida (pendente até o 1º gesto, toca no gesto)', `antes do gesto: pendente ${pend ?? 'nada'}; depois: apito tocou ${som1.tocados.apito ?? 0}×`, 'pendente apito; tocou ≥ 1', pend === 'apito' && (som1.tocados.apito ?? 0) >= 1);
  const apitoReinicio = await pg.evaluate(() => { const g = window.__golaco, a = g.estadio.som.tocados.apito ?? 0; g.reiniciar({ modo: 'partida', semente: 5 }); return (g.estadio.som.tocados.apito ?? 0) - a; });
  meta('Apito no "Reiniciar partida"', `${apitoReinicio} apito`, '1', apitoReinicio === 1);
  // contraprova I1: o grito gravado do gol já sai alto (antes ficava ~15 dB abaixo do murmúrio por 4 s)
  const env = await pg.evaluate(() => window.__golaco.estadio.analisarSom?.('gol') ?? null);
  meta('Grito do gol sai na hora (gravação)', env ? `chega a 6 dB do pico em ${f2(env.t6dB)} s; média dos 2,5 s ${f2(env.media0a2_5Db)} dB (pico ${f2(env.picoDb)} dB)` : 'sem análise',
    '≤ 0,3 s; média ≥ pico − 9 dB', env && env.t6dB <= 0.3 && env.media0a2_5Db >= env.picoDb - 9);

  // 4) gol roteirizado do time 0 (Golaço FC): o caminho todo do jogo até o "GOL!"
  const tocados0 = await pg.evaluate(() => ({ ...(window.__golaco.estadio.som?.tocados ?? {}) }));
  const gol = await golRoteirizado(pg, { semente: 5, time: 0 });
  meta('Gol roteirizado (sem depender da IA nem do goleiro)', gol.ok ? `autor ${gol.autor}, gol no tick ${gol.golTick} (${gol.golTick - gol.tickChute} passos depois do chute), ${gol.movidos} tirados do caminho` : `sem gol (${JSON.stringify(gol)})`, 'gol', gol.ok);
  if (!gol.ok) throw new Error('o gol roteirizado não saiu');
  const hudGol = await pg.evaluate(() => {
    const g = window.__golaco;
    const el = document.getElementById('gol-tela');
    const r0 = el.getBoundingClientRect();
    const debaixo = document.elementFromPoint(r0.left + r0.width / 2, r0.top + r0.height / 2);
    // nenhum outro texto na tela durante o gol (sem narração): o aviso de lance não aparece
    const aviso = document.getElementById('aviso');
    return {
      visivel: el.classList.contains('visivel'), texto: el.textContent.replace(/\s+/g, ' ').trim(),
      aviso: aviso.classList.contains('visivel') ? aviso.textContent : '',
      pulso: document.querySelector('.placar').classList.contains('gol-pulso'), plano: g.estadio.planoCamera ?? (g.estadio.efeitoCamera ? 'leve' : 'jogo'),
      pega: el.contains(debaixo),
    };
  });
  meta('Gol: só "GOL!" na tela (sem autor, minuto nem aviso de lance: sem narração)', `"${hudGol.texto}"${hudGol.aviso ? `, aviso "${hudGol.aviso}"` : ''}`, 'GOL!', hudGol.visivel && hudGol.texto === 'GOL!' && !hudGol.aviso);
  meta('Gol: placar pulsa e a câmera CORTA para a câmera do gol', `placar ${hudGol.pulso ? 'pulsando' : 'parado'}, câmera ${hudGol.plano}`, 'pulsando, fechado (câmera do gol)', hudGol.pulso && hudGol.plano === 'fechado');
  meta('Gol: o aviso não pega toque nem clique', hudGol.pega ? 'pega' : 'passa direto para o jogo', 'passa direto', !hudGol.pega);
  // a rede: até 0,25 s depois da 1ª batida, a maior bolsa e o quanto a bola desenhada entra (câmera do jogo)
  const somGol0 = await pg.evaluate(() => ({ ...(window.__golaco.estadio.som?.tocados ?? {}) }));
  const lance = await pg.evaluate(() => {
    const g = window.__golaco;
    let n = 0;
    while (g.estadio.rede.batidas === 0 && n < 60) { g.relogio.avancar(1000 / 60, { desenhar: false }); n++; }
    let melhor = { desloc: 0, imp: null, k: -1 }, entra = 0;
    const t0 = g.mundo.tick;
    for (let k = 0; k < 15; k++) {
      g.relogio.avancar(1000 / 60, { desenhar: false });
      for (const imp of g.estadio.rede.impactos) {
        const d = g.estadio.deslocamentoRede(imp.plano, imp.x, imp.y, imp.z);
        if (d > melhor.desloc) melhor = { desloc: d, imp, k, tick: g.mundo.tick };
      }
      const bolaD = g.estadio.bolaDesenhada, bolaF = g.render.bola;
      entra = Math.max(entra, Math.hypot(bolaD.x - bolaF.x, bolaD.y - bolaF.y, bolaD.z - bolaF.z));
    }
    return { n, t0, ...melhor, entra, batidas: g.estadio.rede.batidas };
  });
  meta('A rede estufa no ponto da batida', lance.imp ? `${f2(lance.desloc)} m para fora (amplitude ${f2(lance.imp.amp)} m, pano ${lance.imp.plano}), ${lance.k + 1} passo(s) depois` : 'sem batida', '≥ 0,2 m', lance.desloc >= 0.2);
  meta('A bola desenhada entra na rede junto', `${f2(lance.entra)} m além do ponto da física`, '≥ 0,12 m', lance.entra >= 0.12);
  // o mesmo instante (o da maior bolsa) com e sem a onda, na câmera do JOGO no gol (a câmera do gol): pixels da
  // caixa do gol que mudam e quanto o ponto da bolsa anda na tela
  const golGeo = await golRoteirizado(pg, { semente: 5, time: 0 });
  const quadroRede = await pg.evaluate(alvo => {
    const g = window.__golaco;
    while (g.mundo.tick < alvo) g.relogio.avancar(1000 / 60, { desenhar: false });
    g.desenhar();
    document.documentElement.classList.add('sem-hud');
    const im = g.estadio.rede.impactos[0];
    const s = im.x > 0 ? 1 : -1;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const x of [52.5, 55.2]) for (const y of [0, 3]) for (const z of [-4.4, 4.4]) { const p = g.naTela(s * x, y, z); x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    const cl = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));
    const caixa = { x: cl(x0, 0, 1279), y: cl(y0, 0, 719), w: cl(x1, 1, 1280) - cl(x0, 0, 1279), h: cl(y1, 1, 720) - cl(y0, 0, 719) };
    // ponto da bolsa: parado × estufado (pela direção da bolsa: a normal do véu ou da lateral no ponto da batida)
    const d = g.estadio.deslocamentoRede(im.plano, im.x, im.y, im.z);
    const n = im.dx !== undefined ? [im.dx, im.dy, im.dz] : im.plano % 4 === 0 ? [s, 0, 0] : im.plano % 4 === 1 ? [0, 1, 0] : [0, 0, im.plano % 4 === 2 ? -1 : 1];
    const a = g.naTela(im.x, im.y, im.z), b = g.naTela(im.x + n[0] * d, im.y + n[1] * d, im.z + n[2] * d);
    return { caixa, px: Math.hypot(b.x - a.x, b.y - a.y), d, plano: g.estadio.planoCamera };
  }, golGeo.golTick + ((lance.tick ?? gol.golTick) - gol.golTick));
  const cheia = await pg.screenshot({ type: 'png' });
  await pg.evaluate(() => { const g = window.__golaco; g.estadio.redeOnda(false); g.desenhar(); });
  const parada = await pg.screenshot({ type: 'png' });
  await pg.evaluate(() => { const g = window.__golaco; g.estadio.redeOnda(true); g.desenhar(); });
  const dRede = await diferenca(contexto, cheia, parada, { ...quadroRede.caixa, fracao: true, larguraCss: 1280 });
  meta('A rede mexe na tela no gol (câmera do jogo: o mesmo instante com × sem a onda)', `câmera ${quadroRede.plano}: a bolsa anda ${f2(quadroRede.px)} px na tela; ${f2(dRede * 100)}% dos pixels da caixa do gol mudam (${quadroRede.caixa.w}×${quadroRede.caixa.h} px)`, '≥ 25 px e ≥ 1%', quadroRede.px >= 25 && dRede >= 0.01);
  // a torcida no quadro da câmera do gol (com × sem ela)
  await pg.evaluate(() => { const g = window.__golaco; g.estadio.mostrarTorcida(false); g.desenhar(); });
  const semTorcida = await pg.screenshot({ type: 'png' });
  await pg.evaluate(() => { const g = window.__golaco; g.estadio.mostrarTorcida(true); g.desenhar(); document.documentElement.classList.remove('sem-hud'); });
  const dTorc = await diferenca(contexto, cheia, semTorcida, { x: 0, y: 0, w: 1280, h: 720, fracao: true, larguraCss: 1280 });
  meta('Câmera do gol: a torcida enche o fundo do quadro', `${f2(dTorc * 100)}% da tela é torcida`, '≥ 20%', dTorc >= 0.2);
  // a câmera de verdade (quadros da página) do gol até a saída de bola: cortes e tranco; e o apito da saída
  const somGol1 = await pg.evaluate(() => ({ ...(window.__golaco.estadio.som?.tocados ?? {}) }));
  const golCam = await golRoteirizado(pg, { semente: 5, time: 0 });
  const somSaida0 = await pg.evaluate(() => ({ ...(window.__golaco.estadio.som?.tocados ?? {}) }));
  const camEf = await pg.evaluate(async golTick => {
    const g = window.__golaco;
    const ps = [], planos = [];
    let saidaTick = null, visivelNaSaida = null;
    for (let i = 0; i < 260 && (saidaTick == null || g.mundo.tick < saidaTick + 12); i++) {
      g.relogio.avancar(1000 / 60, { desenhar: false });
      ps.push({ ...g.render.camera }); planos.push(g.estadio.planoCamera);
      if (saidaTick == null && g.mundo.partida.estado !== 'gol') { saidaTick = g.mundo.tick; visivelNaSaida = document.getElementById('gol-tela').classList.contains('visivel'); }
    }
    let cortes = 0, maxPasso = 0, maxAcel = 0;
    for (let i = 1; i < ps.length; i++) {
      const p = Math.hypot(ps[i].x - ps[i - 1].x, ps[i].y - ps[i - 1].y, ps[i].z - ps[i - 1].z);
      if (p > 1) { cortes++; continue; }
      maxPasso = Math.max(maxPasso, p);
      if (i >= 2 && Math.hypot(ps[i - 1].x - ps[i - 2].x, ps[i - 1].y - ps[i - 2].y, ps[i - 1].z - ps[i - 2].z) <= 1) maxAcel = Math.max(maxAcel, Math.hypot(ps[i].x - 2 * ps[i - 1].x + ps[i - 2].x, ps[i].y - 2 * ps[i - 1].y + ps[i - 2].y, ps[i].z - 2 * ps[i - 1].z + ps[i - 2].z));
    }
    return { cortes, maxPasso, maxAcel, ultimo: planos[planos.length - 1], efeito: g.estadio.efeitoCamera, golTick, saidaTick, visivelNaSaida, fechado: planos.filter(p => p === 'fechado').length };
  }, golCam.golTick);
  const somSaida1 = await pg.evaluate(() => ({ ...(window.__golaco.estadio.som?.tocados ?? {}) }));
  meta('Câmera do gol sem enjoar: só cortes (nada de travelling rápido) e volta na saída', `${camEf.cortes} corte(s); entre eles maior passo ${f2(camEf.maxPasso * 100)} cm/quadro, maior tranco ${f2(camEf.maxAcel * 100)} cm; depois da saída: ${camEf.ultimo}`, '≤ 2 cortes; ≤ 15 cm e ≤ 10 cm; jogo',
    camEf.cortes <= 2 && camEf.maxPasso <= 0.15 && camEf.maxAcel <= 0.1 && camEf.ultimo === 'jogo' && !camEf.efeito);
  meta('O "GOL!" sai na saída de bola', camEf.visivelNaSaida ? 'ainda na tela na saída' : 'saiu', 'saiu', camEf.visivelNaSaida === false);
  // a saída de bola, passo a passo (exato), no mesmo gol roteirizado
  await golRoteirizado(pg, { semente: 5, time: 0 });
  const saida = await pg.evaluate(() => {
    const g = window.__golaco, m = g.mundo, golTick = m.golTick;
    let saidaTick = null;
    for (let i = 0; i < 400 && saidaTick === null; i++) { g.rodarPassos(1, 'demo'); if (m.partida.estado !== 'gol') saidaTick = m.tick; }
    return { golTick, saidaTick };
  });
  meta('A saída de bola não atrasa (o mesmo tick: PARTIDA.golPausa)', `saída ${saida.saidaTick - saida.golTick} ticks depois do gol`, '150 ticks (2,5 s)', saida.saidaTick - saida.golTick === 150);
  await pg.waitForTimeout(300);
  const som2 = await pg.evaluate(() => window.__golaco.estadio.som);
  const dif = (a, b, k) => (a[k] ?? 0) - (b[k] ?? 0);
  // gol e chuá: no 1º gol roteirizado (do gol até 0,25 s depois da batida); apito: na saída de bola do 3º
  const nGol = dif(somGol1, tocados0, 'gol'), nRede = dif(somGol1, tocados0, 'rede'), nApito = dif(somSaida1, somSaida0, 'apito');
  meta('Som: gol, chuá da rede e apito da saída tocaram', `gol ${nGol} · rede ${nRede} · apito na saída ${nApito}`, '≥ 1 cada (gol, rede, apito)', nGol >= 1 && nRede >= 1 && nApito >= 1);
  const torc = await pg.evaluate(() => window.__golaco.estadio.emocao);
  meta('Torcida da casa explodiu no gol', `gols contados ${torc.contagem.gol ?? 0}`, '≥ 1', (torc.contagem.gol ?? 0) >= 1);
  // a ONDA da reação na página (item 47): no gol, a onda mais nova dos uniforms da torcida nasce na bola dentro do gol e a
  // idade anda com o relógio do estádio; os uniforms do estado (render/torcedor-pose.js NOMES_ESTADO) existem no quadro
  const golOnda = await golRoteirizado(pg, { semente: 5, time: 0 });
  const onda = await pg.evaluate(async () => {
    const g = window.__golaco, T = g.estadio.torcidaObj;
    const { NOMES_ESTADO } = await import('./js/render/torcedor-pose.js');
    const O = T?.uniforms?.uOndaO?.value;
    if (!O) return { erro: 'sem os uniforms da onda (uOndaO)' };
    g.relogio.avancar(1000 / 60, { desenhar: false });
    const a = Array.from(T.uniforms.uOndaO.value.slice(0, 4));
    for (let i = 0; i < 30; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
    const b = Array.from(T.uniforms.uOndaO.value.slice(0, 4));
    return { a, b, faltam: (NOMES_ESTADO ?? []).filter(n => !T.uniforms[n]) };
  });
  meta('Gol: a onda da reação nasce no gol (a mais nova dos uniforms da torcida com a origem na bola dentro do gol; a idade anda 0,5 s em 30 quadros)',
    onda.erro ?? `origem (${f2(onda.a[0])}, ${f2(onda.a[1])}), idade ${f2(onda.a[2])} → ${f2(onda.b[2])} s; uniforms do estado que faltam no quadro: ${onda.faltam.length ? onda.faltam.join(', ') : 'nenhum'}`,
    '|x| 52–56,5 e |z| < 4; idade < 0,5 → +0,5 ± 0,05; nenhum',
    golOnda.ok && !onda.erro && onda.a[3] === 1 && Math.abs(onda.a[0]) >= 52 && Math.abs(onda.a[0]) <= 56.5 && Math.abs(onda.a[1]) < 4 && onda.a[2] < 0.5
      && onda.b[0] === onda.a[0] && Math.abs(onda.b[2] - onda.a[2] - 0.5) < 0.05 && onda.faltam.length === 0);

  // 5) gol do visitante: a casa cala
  const golFora = await golRoteirizado(pg, { semente: 5, time: 1 });
  const fora = await pg.evaluate(() => {
    const g = window.__golaco;
    for (let i = 0; i < 90; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
    return { agito: g.estadio.emocao.agito, casa: g.estadio.emocao.torcida[0], visit: g.estadio.emocao.torcida[1], niveis: g.estadio.som.niveis };
  });
  meta('Gol do visitante: a casa cala, só o setor deles comemora', golFora.ok ? `barulho ${f2(fora.agito)} (laço agitado ${f2(fora.niveis.agito)}); casa lamento ${f2(fora.casa.lamento)}, visitante excita ${f2(fora.visit.excita)}` : 'sem gol',
    'barulho ≤ 0,15; casa lamenta; visitante comemora', golFora.ok && fora.agito <= 0.15 && fora.casa.lamento > 0.3 && fora.visit.excita > 0.8);

  // 6) treino de condução: a bola entra, o "GOL!" e o efeito da câmera acabam quando ela volta ao pé (1 s)
  const treino = await pg.evaluate(async () => {
    const g = window.__golaco;
    const { criarBola } = await import('./js/bola.js');
    g.reiniciar({ modo: 'conducao', semente: 5 });
    for (let i = 0; i < 30; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
    const m = g.mundo;
    m.posse = null;
    Object.assign(m.bola, criarBola(51.5, 0.5));
    m.bola.v.x = 9;
    let golT = null, voltaT = null, depois = null;
    for (let i = 0; i < 200 && depois == null; i++) {
      g.relogio.avancar(1000 / 60, { desenhar: false });
      if (golT == null && document.getElementById('gol-tela').classList.contains('visivel')) golT = g.mundo.tick;
      if (golT != null && voltaT == null && g.mundo.eventos.some(e => e.tipo === 'recomeco')) {
        voltaT = g.mundo.tick;
        depois = { visivel: document.getElementById('gol-tela').classList.contains('visivel'), efeito: g.estadio.efeitoCamera, plano: g.estadio.planoCamera };
      }
    }
    return { golT, voltaT, depois };
  });
  meta('Treino de condução: o "GOL!" e a câmera acabam quando a bola volta', treino.depois ? `bola de volta ${treino.voltaT - treino.golT} ticks depois do gol; "GOL!" ${treino.depois.visivel ? 'ainda na tela' : 'saiu'}, câmera ${treino.depois.efeito ? 'com efeito' : 'normal'}` : `sem gol/recomeço (${JSON.stringify(treino)})`,
    'saiu e normal', treino.depois && !treino.depois.visivel && !treino.depois.efeito);

  // 7) som desligado: ganho 0, contexto suspenso, nada toca, salvo; religado em 50%
  await pg.evaluate(() => window.__golaco.reiniciar({ modo: 'partida', semente: 5 }));
  await pg.evaluate(() => window.__golaco.definirSom(false));
  await pg.waitForTimeout(600);
  const mudo = await pg.evaluate(() => {
    const g = window.__golaco;
    const antes = { ...g.estadio.som.tocados };
    const pedidos0 = Object.values(g.estadio.emocao.contagem).reduce((a, v) => a + v, 0);
    g.reiniciar({ modo: 'partida', semente: 6 });
    g.rodarPassos(1500, 'demo');
    const s = g.estadio.som;
    const soma = o => Object.values(o).reduce((a, v) => a + v, 0);
    return { ganho: s.ganhoMestre, contexto: s.contexto, estado: s.estado, tocou: soma(s.tocados) - soma(antes), pedidos: Object.values(g.estadio.emocao.contagem).reduce((a, v) => a + v, 0) - pedidos0, salvo: JSON.parse(localStorage.getItem('golaco.prefs.v1') || '{}').som };
  });
  meta('Som desligado: ganho 0, contexto SUSPENSO, nada toca, fica salvo', `ganho ${f2(mudo.ganho)}, contexto ${mudo.contexto}, ${mudo.tocou} sons (de ${mudo.pedidos} pedidos), salvo ${mudo.salvo}`, 'ganho ≤ 0,01, suspended, 0 sons, salvo false',
    mudo.ganho <= 0.01 && mudo.contexto === 'suspended' && mudo.tocou === 0 && mudo.pedidos > 0 && mudo.salvo === false);
  // a página aberta já com o som desligado: o gesto não cria contexto e nada baixa (nem depois dos 4 s)
  const mp3Antes = mp3.length;
  await pg.reload({ waitUntil: 'load' });
  await pg.waitForFunction(() => window.__golaco && window.__golaco.pronto && (window.__golaco.sobDemanda?.ja() ?? true), null, { timeout: 120000 });
  await pg.mouse.click(640, 400);
  await pg.keyboard.press('ArrowLeft');
  await pg.waitForTimeout(5500);
  const desl = await pg.evaluate(() => ({ criados: window.__ctxCriados, estado: window.__golaco.estadio.som?.estado, info: document.getElementById('info-som')?.textContent }));
  meta('Aberta com o som desligado: o gesto não liga o Web Audio e nada baixa', `${desl.criados} AudioContext, ${mp3.length - mp3Antes} MP3 baixados em 5,5 s, estado ${desl.estado} ("${desl.info}")`, '0, 0, desligado', desl.criados === 0 && mp3.length === mp3Antes && desl.estado === 'desligado');
  await pg.evaluate(() => { window.__golaco.definirSom(true); window.__golaco.definirVolume(0.5); });
  await pg.waitForTimeout(800);
  const volta2 = await pg.evaluate(() => ({ ganho: window.__golaco.estadio.som.ganhoMestre, contexto: window.__golaco.estadio.som.contexto, vol: JSON.parse(localStorage.getItem('golaco.prefs.v1') || '{}').volume }));
  meta('Religado em 50% (salvo)', `ganho ${f2(volta2.ganho)}, contexto ${volta2.contexto}, salvo ${volta2.vol}`, '≈ 0,5, running e 0.5', Math.abs(volta2.ganho - 0.5) < 0.03 && volta2.contexto === 'running' && volta2.vol === 0.5);

  // 13) tiro de meta (Regra 16): os adversários que estavam na área vão para fora na montagem — a câmera CORTA (evento
  // corteBolaParada; contraprova da frente "regras e controles": o evento saía e ninguém o lia, os jogadores pulavam
  // para fora da área com a câmera andando)
  const tm = await pg.evaluate(() => {
    const g = window.__golaco;
    g.reiniciar({ modo: 'partida', semente: 3 }); g.relogio.usarManual(true);
    for (let i = 0; i < 400 && !(g.mundo.partida.estado === 'jogo' && !g.mundo.parada); i++) g.relogio.avancar(1000 / 60, { desenhar: false });
    const m = g.mundo, lado1 = m.ataca[1], gx1 = -lado1 * 52.5, ctrl = m.controlado[0];
    // 4 do time do humano (não o controlado) dentro da área do adversário; a bola sai pela linha de fundo tocada por eles
    const meus = m.jogadores.filter(o => o.time === 0 && o.posicao !== 'GOL' && o.id !== ctrl).slice(0, 4);
    meus.forEach((o, k) => { o.x = gx1 + lado1 * (6 + 2.5 * k); o.z = -6 + 4 * k; });
    m.posse = null; m.voo = null; m.naMao = null;
    const b = m.bola; b.p.x = gx1 + lado1 * 1.5; b.p.z = 12; b.p.y = 0.11; b.v.x = -lado1 * 4; b.v.y = 0; b.v.z = 0; b.rolando = true;
    m.partida.ultimoTime = 0; m.partida.ultimoId = meus[0].id; m.partida.ultimoTick = m.tick;
    m.ultimoToque = { id: meus[0].id, time: 0, tick: m.tick };
    let ant = { ...g.render.camera }, tmTick = null, salto = 0, dentro = -1;
    for (let i = 0; i < 400 && (tmTick == null || m.tick <= tmTick + 5); i++) {
      g.relogio.avancar(1000 / 60, { desenhar: true });
      const c = { ...g.render.camera };
      if (tmTick == null && m.parada?.tipo === 'tiroDeMeta' && m.parada.cobrador != null) {
        tmTick = m.tick;
        salto = Math.hypot(c.x - ant.x, c.y - ant.y, c.z - ant.z);
        dentro = m.jogadores.filter(o => o.time === 0 && Math.abs(o.x - gx1) < 16.5 && Math.abs(o.z) < 20.16).length;
      }
      ant = c;
    }
    return { tmTick, salto, dentro };
  });
  meta('Tiro de meta com adversários na área: saem na montagem e a câmera corta', tm.tmTick == null ? 'sem tiro de meta' : `${tm.dentro} na área depois da montagem; a câmera pula ${f2(tm.salto)} m no quadro da montagem`, '0 na área; corte (> 1 m)', tm.tmTick != null && tm.dentro === 0 && tm.salto > 1);

  // 9) as contas da GPU = as do JS (o shader de verdade, em float)
  const gpu = await pg.evaluate(async () => {
    const TD = await import('./js/render/torcida-dados.js');
    const RO = await import('./js/render/rede-onda.js');
    if (!TD.POSE_GLSL) return { erro: 'sem POSE_GLSL (a pose do shader é escrita à mão)' };
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl2');
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) return { erro: 'sem WebGL2 com textura float' };
    const N = 4096;
    cv.width = N; cv.height = 1;
    const prog = (frag) => {
      const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 v = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0); }'));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, frag));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      return p;
    };
    const texDados = (dados, largura, altura) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, largura, altura, 0, gl.RGBA, gl.FLOAT, dados); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; };
    const alvo = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, alvo); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 1, 0, gl.RGBA, gl.FLOAT, null);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, alvo, 0);
    const rodar = (p, entrada, linhas) => {
      gl.useProgram(p); gl.viewport(0, 0, N, 1);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texDados(entrada, N, linhas)); gl.uniform1i(gl.getUniformLocation(p, 'uEntrada'), 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const out = new Float32Array(4 * N); gl.readPixels(0, 0, N, 1, gl.RGBA, gl.FLOAT, out); return out;
    };
    let semente = 12345;
    const rnd = () => { semente = (semente * 1664525 + 1013904223) >>> 0; return semente / 4294967296; };
    // pose: (ex, te, la, pa) e (h, h2, org, t) e (animada)
    const ent = new Float32Array(4 * N * 3);
    for (let i = 0; i < N; i++) {
      const r = [rnd(), rnd(), rnd(), rnd()].map(v => (v < 0.15 ? 0 : v));
      ent.set([r[0], r[1], r[2], r[3]], 4 * i);
      ent.set([rnd(), rnd(), rnd() < 0.2 ? 1 : 0, rnd() * 30], 4 * (N + i));
      ent.set([rnd() < 0.8 ? 1 : 0, 0, 0, 0], 4 * (2 * N + i));
    }
    const pPose = prog(`#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uEntrada; out vec4 cor;
${TD.POSE_GLSL}
void main() { int i = int(gl_FragCoord.x); vec4 a = texelFetch(uEntrada, ivec2(i, 0), 0), b = texelFetch(uEntrada, ivec2(i, 1), 0), c = texelFetch(uEntrada, ivec2(i, 2), 0);
  cor = vec4(torcidaPose(a.x, a.y, a.z, a.w, b.x, b.y, b.z, b.w, c.x), 0.0, 1.0); }`);
    const oPose = rodar(pPose, ent, 3);
    let poseDif = 0, puloDif = 0;
    for (let i = 0; i < N; i++) {
      const a = ent.subarray(4 * i, 4 * i + 4), b = ent.subarray(4 * (N + i), 4 * (N + i) + 4), c = ent[4 * (2 * N + i)];
      const r = TD.poseDoTorcedor({ excita: a[0], tensao: a[1], lamento: a[2], palmas: a[3] }, b[0], b[1], b[2] > 0.5, b[3], c > 0.5);
      if (r.pose !== Math.round(oPose[4 * i])) poseDif++;
      puloDif = Math.max(puloDif, Math.abs(r.pulo - oPose[4 * i + 1]));
    }
    // rede (véu de noiva, campo vetorial): 4 batidas de verdade (véu por dentro, lateral, véu por fora, o outro gol) e
    // pontos sorteados no véu e nas laterais dos dois gols, em τ variados; a fixação é atributo do vértice (fixo() do JS)
    const RF = await import('./js/rede-forma.js');
    const est = RO.criarOndas();
    const bat = [{ plano: 4, x: 54.0, y: 0.9, z: -1.2, vel: 24, sinal: 1 }, { plano: 7, x: 53.6, y: 1.2, z: 3.66, vel: 12, sinal: 1 }, { plano: 4, x: 53.4, y: 2.0, z: 0.8, vel: 9, sinal: -1 }, { plano: 0, x: -54.5, y: 0.5, z: 2.0, vel: 18, sinal: 1 }];
    bat.forEach((b, k) => RO.registrarImpacto(est, b, 1 + 0.05 * k));
    const t = 1.32;
    const ua = new Float32Array(16), ub = new Float32Array(16);
    RO.uniformsRede(est, t, ua, ub);
    const entR = new Float32Array(4 * N);
    const MX = 52.5, ZL = 3.66, HG = 2.44, o = {};
    for (let i = 0; i < N; i++) {
      const s = rnd() < 0.5 ? -1 : 1, u = rnd(), v = rnd();
      let x, y, z;
      if (rnd() < 0.6) { RF.pontoPerfil(v * RF.COMPRIMENTO_PERFIL, o); x = s * (MX + o.X); y = o.y; z = -ZL + 2 * ZL * u; }
      else { y = v * HG; x = s * (MX + u * RF.profundidadeVeu(y)); z = rnd() < 0.5 ? -ZL : ZL; }
      entR.set([x, y, z, 0], 4 * i);
    }
    const pRede = prog(`#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uEntrada; out vec4 cor;
${RO.REDE_GLSL}
void main() { vec4 a = texelFetch(uEntrada, ivec2(int(gl_FragCoord.x), 0), 0);
  cor = vec4(redeDesloc(a.xyz), 1.0); }`);
    gl.useProgram(pRede);
    gl.uniform4fv(gl.getUniformLocation(pRede, 'uRedeA'), ua);
    gl.uniform4fv(gl.getUniformLocation(pRede, 'uRedeB'), ub);
    const oRede = rodar(pRede, entR, 1);
    let redeDif = 0, maxD = 0;
    const dv = { x: 0, y: 0, z: 0 };
    for (let i = 0; i < N; i++) {
      const [x, y, z] = entR.subarray(4 * i, 4 * i + 3);
      RO.deslocamentoVetor(est, x, y, z, t, dv);
      const f = RO.fixo(x, y, z);
      maxD = Math.max(maxD, Math.hypot(dv.x, dv.y, dv.z) * f);
      redeDif = Math.max(redeDif, f * Math.hypot(dv.x - oRede[4 * i], dv.y - oRede[4 * i + 1], dv.z - oRede[4 * i + 2]));
    }
    return { N, poseDif, puloDif, redeDif, maxD };
  });
  meta('GPU = JS: pose da torcida (4096 torcedores sorteados)', gpu.erro ?? `${gpu.poseDif} poses diferentes; pulo difere até ${(gpu.puloDif * 1000).toFixed(2)} mm`, '≤ 0,2% (limiar no float) e ≤ 1 mm', !gpu.erro && gpu.poseDif <= 0.002 * gpu.N && gpu.puloDif <= 0.001);
  meta('GPU = JS: deslocamento da rede (4096 pontos do véu e das laterais, 4 batidas; vetor × fixação)', gpu.erro ?? `difere até ${(gpu.redeDif * 1000).toFixed(3)} mm (bolsa até ${f2(gpu.maxD)} m)`, '≤ 0,1 mm', !gpu.erro && gpu.redeDif <= 1e-4 && gpu.maxD > 0.1);
  // 9b) o TORCEDOR 3D (item 69, PR 2): (a) o estado de cada torcedor (render/torcedor-pose.js ESTADO_GLSL — a pose da regra,
  //     a ola e o bandeirão; o MESMO código nos dois shaders) na GPU = estadoTorcedor() no JS, com a ola passando e os dois
  //     bandeirões abertos; (b) o vértice da VAT nas 8 poses (render/torcedor-dados.js TORCEDOR_GLSL: a pose lida da
  //     textura, a escala, o pulo, o balanço, a cadeira e o rumo) na GPU = torcedorLocal/torcedorMundo no JS
  const gpu3 = await pg.evaluate(async () => {
    const TP = await import('./js/render/torcedor-pose.js');
    const TQ = await import('./js/render/torcedor-dados.js');
    const BD = await import('./js/render/bandeiras-dados.js');
    if (!TP.ESTADO_GLSL || !TQ.TORCEDOR_GLSL) return { erro: 'sem ESTADO_GLSL/TORCEDOR_GLSL' };
    const buf = await (await fetch('./' + TQ.TORCEDOR3D.arquivo)).arrayBuffer();
    const mod = TQ.lerModelo(buf), vat = TQ.vatDados(mod);
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl2');
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) return { erro: 'sem WebGL2 com textura float' };
    const N = 4096;
    const prog = frag => {
      const sh = (tipo, src) => { const x = gl.createShader(tipo); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 v = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0); }'));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, frag));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      return p;
    };
    const tex = (dados, w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, dados); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; };
    const alvo = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, alvo); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 1, 0, gl.RGBA, gl.FLOAT, null);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, alvo, 0);
    const rodar = (p, texs) => {
      gl.useProgram(p); gl.viewport(0, 0, N, 1);
      texs.forEach(([nome, t], k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(gl.getUniformLocation(p, nome), k); });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const out = new Float32Array(4 * N); gl.readPixels(0, 0, N, 1, gl.RGBA, gl.FLOAT, out); return out;
    };
    let semente = 777;
    const rnd = () => { semente = (semente * 1664525 + 1013904223) >>> 0; return semente / 4294967296; };
    // (a) o estado: ânimo dos 2 times, a ola no meio da crista, os 2 bandeirões abertos; lugares em volta deles e da volta
    const B = BD.bandeiroes();
    const U = { tempo: 37.3, tempoOrg: 12.9, animada: 1, ola: { theta: 1.1, largura: 0.18, forca: 0.9, ativa: true }, bandeiroes: B, abre: [0.8, 1] };
    const niveis = [{ excita: 0.3, tensao: 0.4, lamento: 0.1, palmas: 0.5 }, { excita: 0.05, tensao: 0.7, lamento: 0.45, palmas: 0.2 }];
    // a ONDA da reação (item 47; render/onda-reacao.js, dentro do ESTADO_GLSL): 3 lances em andamento (a defesa, o chute e
    // um lance do outro lado), cada um com os níveis de antes — os lugares sorteados caem em todos os casos (a mais nova já
    // chegou, com a volta do atraso; só a do meio; só a mais velha; nenhuma)
    const OR = await import('./js/render/onda-reacao.js').catch(() => null);
    if (OR && TP.NOMES_ESTADO?.includes('uOndaO')) {
      U.ondaO = Float32Array.from([51, 1, 0.65, 1, 36.5, 2, 0.9, 1, -53, 0, 1.1, 1]);
      U.ondaA = Float32Array.from([0.1, 0.6, 0.9, 0.2, 0.8, 0.05, 0.1, 0.7, 0.5, 0.0, 0.3, 0.95, 0.0, 0.6, 0.65, 0.2, 0.9, 0.35, 0.0, 0.25, 0.4, 0.1, 0.5, 0.05]);
      niveis[0].excita = 0.18; niveis[0].lamento = 0.35;   // perto dos limiares: a volta do atraso (e^(atraso/τ)) decide
    }
    const ent = new Float32Array(4 * N * 2);
    for (let i = 0; i < N; i++) {
      let p;
      const r = rnd();
      if (r < 0.35) { const b = B[i % 2], u = rnd() * 1.2 - 0.1, v = rnd() * 1.2 - 0.1; p = [0, 1, 2].map(k => b.A[k] + b.U[k] * u + b.V[k] * v - b.N[k] * BD.BANDEIRAS.bandeirao.altura); }
      else { const th = (r < 0.7 ? 1.1 : rnd() * 6.283) + (rnd() - 0.5) * 0.5, R = 50 + rnd() * 25; p = [R * Math.cos(th), 1.4 + rnd() * 18, R * Math.sin(th)]; }
      ent.set([p[0], p[1], p[2], Math.floor(rnd() * 256) / 255], 4 * i);
      ent.set([rnd() < 0.5 ? 0 : 1, Math.floor(rnd() * 4) * 85 / 255, rnd() < 0.2 ? 1 : 0, Math.floor(rnd() * 256) / 255], 4 * (N + i));
    }
    const pE = prog(`#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uEntrada; out vec4 cor;
${TP.ESTADO_GLSL}
void main() { int i = int(gl_FragCoord.x); vec4 a = texelFetch(uEntrada, ivec2(i, 0), 0), b = texelFetch(uEntrada, ivec2(i, 1), 0);
  cor = vec4(torcedorEstado(a.xyz, a.w, b), 1.0); }`);
    gl.useProgram(pE);
    const u1 = (n, v) => gl.uniform1f(gl.getUniformLocation(pE, n), v), u2 = (n, a, b) => gl.uniform2f(gl.getUniformLocation(pE, n), a, b);
    u1('uTempo', U.tempo); u1('uTempoOrg', U.tempoOrg); u1('uAnimada', 1);
    u2('uExcita', niveis[0].excita, niveis[1].excita); u2('uTensao', niveis[0].tensao, niveis[1].tensao);
    u2('uLamento', niveis[0].lamento, niveis[1].lamento); u2('uPalmas', niveis[0].palmas, niveis[1].palmas);
    gl.uniform4f(gl.getUniformLocation(pE, 'uOla'), U.ola.theta, U.ola.largura, U.ola.forca, 1);
    gl.uniform3fv(gl.getUniformLocation(pE, 'uBandA'), B.flatMap(b => b.A)); gl.uniform3fv(gl.getUniformLocation(pE, 'uBandU'), B.flatMap(b => b.U));
    gl.uniform3fv(gl.getUniformLocation(pE, 'uBandV'), B.flatMap(b => b.V)); u2('uAbre', U.abre[0], U.abre[1]);
    if (U.ondaO) { gl.uniform4fv(gl.getUniformLocation(pE, 'uOndaO'), U.ondaO); gl.uniform4fv(gl.getUniformLocation(pE, 'uOndaA'), U.ondaA); }
    const oE = rodar(pE, [['uEntrada', tex(ent, N, 2)]]);
    let poseDif = 0, puloDif = 0, balDif = 0, sob = 0, ola = 0;
    const casosOnda = [0, 0, 0, 0];   // a mais nova chegou · só a do meio · só a mais velha · nenhuma
    for (let i = 0; i < N; i++) {
      const a = ent.subarray(4 * i, 4 * i + 4), b = ent.subarray(4 * (N + i), 4 * (N + i) + 4);
      if (U.ondaO) {
        const r0 = OR.reacaoTorcedor(a[3], b[3]), O = U.ondaO;
        const k = [0, 1, 2].findIndex(j => O[4 * j + 2] >= OR.atrasoOnda(a[0], a[2], O[4 * j], O[4 * j + 1], r0));
        casosOnda[k < 0 ? 3 : k]++;
      }
      const r = TP.estadoTorcedor(niveis, [a[0], a[1], a[2]], a[3], [b[0], b[1], b[2], b[3]], U);
      if (r.pose !== Math.round(oE[4 * i])) poseDif++;
      puloDif = Math.max(puloDif, Math.abs(r.pulo - oE[4 * i + 1])); balDif = Math.max(balDif, Math.abs(r.bal - oE[4 * i + 2]));
      if (B.some((bb, k) => BD.sobBandeirao([a[0], a[1], a[2]], bb, U.abre[k], BD.BANDEIRAS.sob.torcedor))) sob++;
      else if (r.pulo > 0.1 && r.pose === 4) ola++;
    }
    // (b) a VAT: 4 malhas (homem/mulher × 2 níveis), cada uma com N/4 vértices sorteados nas 8 poses
    const tVat = tex(vat.dados, vat.largura, vat.altura);
    let vatDif = 0, n8 = new Set();
    const pV = prog(`#version 300 es
precision highp float; precision highp sampler2D; precision highp int;
uniform sampler2D uEntrada; out vec4 cor;
${TQ.TORCEDOR_GLSL}
void main() { int i = int(gl_FragCoord.x); vec4 a = texelFetch(uEntrada, ivec2(i, 0), 0), b = texelFetch(uEntrada, ivec2(i, 1), 0), c = texelFetch(uEntrada, ivec2(i, 2), 0);
  vec3 nl; vec3 q = torcedorLocal(int(a.x), a.y, a.z, a.w, b.x, nl);
  cor = vec4(torcedorMundo(q, c, b.y), 1.0); }`);
    for (let v = 0; v < mod.nVar; v++) for (let l = 0; l < mod.nLod; l++) {
      const m = mod.malhas[v][l], e = new Float32Array(4 * N * 3), js = [];
      for (let i = 0; i < N; i++) {
        const vi = Math.floor(rnd() * m.nV), pose = i % 8, esc = 0.9 + rnd() * 0.2, pulo = rnd() * 0.3, bal = (rnd() - 0.5) * 0.07;
        const rumo = rnd() * 6.283, cad = [(rnd() - 0.5) * 200, (rnd() - 0.5) * 150, Math.cos(rumo), Math.sin(rumo)], y = rnd() * 20;
        e.set([vi, pose, esc, pulo], 4 * i); e.set([bal, y, 0, 0], 4 * (N + i)); e.set(cad, 4 * (2 * N + i));
        js.push(TQ.torcedorMundo(TQ.torcedorLocal(vat, vat.linha(v, l), vi, pose, esc, pulo, bal).p, cad, y));
        n8.add(pose);
      }
      gl.useProgram(pV); gl.uniform1f(gl.getUniformLocation(pV, 'uLinha'), vat.linha(v, l));
      const o = rodar(pV, [['uEntrada', tex(e, N, 3)], ['uVat', tVat]]);
      for (let i = 0; i < N; i++) vatDif = Math.max(vatDif, Math.hypot(o[4 * i] - js[i][0], o[4 * i + 1] - js[i][1], o[4 * i + 2] - js[i][2]));
    }
    return { N, poseDif, puloDif, balDif, sob, ola, vatDif, poses: n8.size, malhas: mod.nVar * mod.nLod, casosOnda: U.ondaO ? casosOnda : null };
  });
  meta('GPU = JS: estado do torcedor (quadro e 3D: a pose, a ola, o bandeirão e a onda da reação; 4096 sorteados)', gpu3.erro ?? `${gpu3.poseDif} poses diferentes; pulo até ${(gpu3.puloDif * 1000).toFixed(2)} mm, balanço até ${(gpu3.balDif * 1000).toFixed(2)} mm (${gpu3.sob} debaixo do bandeirão, ${gpu3.ola} levantados pela ola; a onda: ${gpu3.casosOnda ? `a mais nova chegou ${gpu3.casosOnda[0]}, só a do meio ${gpu3.casosOnda[1]}, só a mais velha ${gpu3.casosOnda[2]}, nenhuma ${gpu3.casosOnda[3]}` : 'NÃO existe'})`,
    '≤ 0,2%, ≤ 1 mm; ≥ 400 debaixo e ≥ 100 na ola; a onda com ≥ 100 em cada caso', !gpu3.erro && gpu3.poseDif <= 0.002 * gpu3.N && gpu3.puloDif <= 0.001 && gpu3.balDif <= 0.001 && gpu3.sob >= 400 && gpu3.ola >= 100
      && !!gpu3.casosOnda && gpu3.casosOnda.every(c => c >= 100));
  meta('GPU = JS: torcedor 3D — a textura de animação (VAT) nas 8 poses (4 malhas × 4096 vértices; escala, pulo, balanço, cadeira e rumo)', gpu3.erro ?? `difere até ${(gpu3.vatDif * 1000).toFixed(3)} mm (${gpu3.poses} poses, ${gpu3.malhas} malhas)`, '≤ 0,1 mm, 8 poses, 4 malhas', !gpu3.erro && gpu3.vatDif <= 1e-4 && gpu3.poses === 8 && gpu3.malhas === 4);
  // 9c) o IMPOSTOR octaédrico (item 69, PR 3): as contas do vertex shader dele (render/impostor-dados.js IMPOSTOR_GLSL — o
  //     mapa hemi-octaédrico de polo inclinado, as 3 fotos e os pesos, a direção e a base de cada foto, a projeção virtual)
  //     na GPU = as de JS, nas grades da Média e da Alta (4096 direções sorteadas, também abaixo do horizonte inclinado)
  const gpuImp = await pg.evaluate(async () => {
    const IM = await import('./js/render/impostor-dados.js').catch(() => null);
    if (!IM || !IM.IMPOSTOR_GLSL) return { erro: 'sem IMPOSTOR_GLSL (o quadro SDF)' };
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl2');
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) return { erro: 'sem WebGL2 com textura float' };
    const N = 4096;
    const sh = (tipo, src) => { const x = gl.createShader(tipo); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const prog = corpo => {
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 v = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0); }'));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; precision highp sampler2D; precision highp int;
uniform sampler2D uEntrada; uniform float uN; out vec4 cor;
${IM.IMPOSTOR_GLSL}
void main() { int i = int(gl_FragCoord.x); vec3 d = texelFetch(uEntrada, ivec2(i, 0), 0).xyz, lp = texelFetch(uEntrada, ivec2(i, 1), 0).xyz;
  vec2 uv = impCodifica(d); vec2 f0, f1, f2; vec3 w; impQuadros(uv, uN, f0, f1, f2, w); vec3 d1 = impDirecao(f1, uN);
  vec3 bx, by, bx1, by1; impBase(d, bx, by); impBase(d1, bx1, by1);
  ${corpo} }`));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      return p;
    };
    const ent = new Float32Array(4 * N * 2);
    let s = 4242;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < N; i++) {
      let d = [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1]; const l = Math.hypot(...d); d = d.map(v => v / l);
      ent.set([...d, 0], 4 * i); ent.set([rnd() * 2 - 1, rnd() * 2.2 - 0.2, rnd() * 2 - 1, 0], 4 * (N + i));
    }
    const tE = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 2, 0, gl.RGBA, gl.FLOAT, ent);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const alvo = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, alvo); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 1, 0, gl.RGBA, gl.FLOAT, null);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, alvo, 0);
    const saidas = ['cor = vec4(uv, w.xy);', 'cor = vec4(f0, f1);', 'cor = vec4(f2, w.z, 0.0);', 'cor = vec4(d1, 0.0);', 'cor = vec4(bx, 0.0);', 'cor = vec4(by, 0.0);', 'cor = vec4(impReprojeta(lp, d, d1, bx1, by1), 0.0, 0.0);'];
    const progs = saidas.map(prog);
    const r = { uv: 0, w: 0, quadro: 0, dir: 0, base: 0, rep: 0, n: 0, abaixo: 0 };
    for (const nG of [IM.IMPOSTOR.qual.media.N, IM.IMPOSTOR.qual.alta.N]) {
      const o = progs.map(p => {
        gl.useProgram(p); gl.viewport(0, 0, N, 1);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tE); gl.uniform1i(gl.getUniformLocation(p, 'uEntrada'), 0); gl.uniform1f(gl.getUniformLocation(p, 'uN'), nG);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        const out = new Float32Array(4 * N); gl.readPixels(0, 0, N, 1, gl.RGBA, gl.FLOAT, out); return out;
      });
      for (let i = 0; i < N; i++) {
        const d = [ent[4 * i], ent[4 * i + 1], ent[4 * i + 2]], lp = [ent[4 * (N + i)], ent[4 * (N + i) + 1], ent[4 * (N + i) + 2]];
        if (IM.paraInclinado(d)[1] < 0) r.abaixo++;
        const uv = IM.codificar(d), q = IM.quadros(uv, nG);
        r.uv = Math.max(r.uv, Math.abs(uv[0] - o[0][4 * i]), Math.abs(uv[1] - o[0][4 * i + 1]));
        const fg = [[o[1][4 * i], o[1][4 * i + 1]], [o[1][4 * i + 2], o[1][4 * i + 3]], [o[2][4 * i], o[2][4 * i + 1]]];
        if (fg.some((f, k) => f[0] !== q.f[k][0] || f[1] !== q.f[k][1])) { r.quadro++; continue; }
        r.w = Math.max(r.w, Math.abs(q.w[0] - o[0][4 * i + 2]), Math.abs(q.w[1] - o[0][4 * i + 3]), Math.abs(q.w[2] - o[2][4 * i + 2]));
        const d1 = IM.direcaoDoQuadro(q.f[1][0], q.f[1][1], nG), B = IM.base(d), B1 = IM.base(d1);
        r.dir = Math.max(r.dir, ...d1.map((v, k) => Math.abs(v - o[3][4 * i + k])));
        r.base = Math.max(r.base, ...B.bx.map((v, k) => Math.abs(v - o[4][4 * i + k])), ...B.by.map((v, k) => Math.abs(v - o[5][4 * i + k])));
        const st = IM.reprojetar(lp, d, d1, B1.bx, B1.by);
        r.rep = Math.max(r.rep, Math.abs(st[0] - o[6][4 * i]), Math.abs(st[1] - o[6][4 * i + 1]));
        r.n++;
      }
    }
    return r;
  });
  meta('GPU = JS: o impostor octaédrico (o mapa de polo inclinado, as 3 fotos e os pesos, a direção e a base de cada foto, a projeção virtual; Média e Alta, 4096 direções)',
    gpuImp.erro ?? `uv até ${gpuImp.uv.toExponential(1)}, pesos ${gpuImp.w.toExponential(1)}, direção ${gpuImp.dir.toExponential(1)}, base ${gpuImp.base.toExponential(1)}, projeção ${gpuImp.rep.toExponential(1)} m; ${gpuImp.quadro} fotos diferentes (na divisa da grade) de ${gpuImp.n + gpuImp.quadro}; ${gpuImp.abaixo} abaixo do horizonte inclinado`,
    '≤ 1e-5, ≤ 1e-4, ≤ 1e-5, ≤ 1e-5, ≤ 1e-4 m; ≤ 0,5%; ≥ 500 abaixo',
    !gpuImp.erro && gpuImp.uv <= 1e-5 && gpuImp.w <= 1e-4 && gpuImp.dir <= 1e-5 && gpuImp.base <= 1e-5 && gpuImp.rep <= 1e-4 && gpuImp.quadro <= 0.005 * (gpuImp.n + gpuImp.quadro) && gpuImp.abaixo >= 500);
  // 12) FESTA (pedido de 11/10: "bandeirões, sinalizadores"): (a) as faixas/bandeiras/bandeirões e os sinalizadores
  //     custam no máximo 2 chamadas de desenho a mais no jogo (20 instantes, inclusive a saída com sinalizadores); (b) a
  //     onda da bandeira na GPU = no JS (4096 pontos); (c) no gol da casa, a organizada atrás do gol muda na câmera do
  //     gol (bandeirão abrindo e sinalizadores: o mesmo quadro com × sem a festa); (d) overdraw da fumaça ≤ 0,5 tela.
  {
    const cham = await pg.evaluate(() => {
      const g = window.__golaco;
      g.reiniciar({ modo: 'partida', semente: 4 });
      const dif = [], tot = [];
      for (let k = 0; k < 20; k++) {
        for (let i = 0; i < (k < 4 ? 30 : 90); i++) g.relogio.avancar(1000 / 60, { desenhar: false });
        g.estadio.mostrarFesta(true); g.desenhar(); const a = g.estado().desenhoChamadas;
        g.estadio.mostrarFesta(false); g.desenhar(); const b = g.estado().desenhoChamadas;
        g.estadio.mostrarFesta(true);
        dif.push(a - b); tot.push(a);
      }
      return { dif, tot, max: Math.max(...dif) };
    });
    const s = [...cham.tot].sort((a, b) => a - b);
    meta('Festa: faixas, bandeiras, bandeirões e sinalizadores custam ≤ 2 chamadas de desenho no jogo', `a mais: [${cham.dif.join(' ')}] (máx ${cham.max}); total no jogo: mediana ${s[10]}, máx ${s[19]} (publicada sem a festa, mesma medida: 26–27)`,
      '≤ 2; mediana ≤ 33', cham.max <= 2 && s[10] <= 33);
    const gpuB = await pg.evaluate(async () => {
      const BD = await import('./js/render/bandeiras-dados.js');
      const cv = document.createElement('canvas');
      const gl = cv.getContext('webgl2');
      if (!gl || !gl.getExtension('EXT_color_buffer_float')) return { erro: 'sem WebGL2 com textura float' };
      const N = 4096;
      cv.width = N; cv.height = 1;
      const sh = (tipo, src) => { const o = gl.createShader(tipo); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 v = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0); }'));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uEntrada; out vec4 cor;
${BD.BANDEIRA_GLSL}
void main() { int i = int(gl_FragCoord.x); vec4 a = texelFetch(uEntrada, ivec2(i, 0), 0), b = texelFetch(uEntrada, ivec2(i, 1), 0);
  cor = vec4(bandeiraPonto(a.x, a.y, a.z, a.w, b.x), 1.0); }`));
      gl.linkProgram(p);
      let semente = 777;
      const rnd = () => { semente = (semente * 1664525 + 1013904223) >>> 0; return semente / 4294967296; };
      const ent = new Float32Array(4 * N * 2);
      for (let i = 0; i < N; i++) {
        ent.set([rnd() * BD.BANDEIRAS.largura, rnd() * BD.BANDEIRAS.altura, rnd() * 6.283, rnd() * 600], 4 * i);
        ent.set([rnd() < 0.85 ? 1 : 0, 0, 0, 0], 4 * (N + i));
      }
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 2, 0, gl.RGBA, gl.FLOAT, ent);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      const alvo = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, alvo); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 1, 0, gl.RGBA, gl.FLOAT, null);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, alvo, 0);
      gl.useProgram(p); gl.viewport(0, 0, N, 1);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(gl.getUniformLocation(p, 'uEntrada'), 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const out = new Float32Array(4 * N); gl.readPixels(0, 0, N, 1, gl.RGBA, gl.FLOAT, out);
      let dif = 0, maxOnda = 0;
      for (let i = 0; i < N; i++) {
        const a = ent.subarray(4 * i, 4 * i + 4), an = ent[4 * (N + i)];
        const r = BD.pontoBandeira(a[0], a[1], a[2], a[3], an);
        maxOnda = Math.max(maxOnda, Math.abs(r.ln));
        dif = Math.max(dif, Math.abs(r.la - out[4 * i]), Math.abs(r.lb - out[4 * i + 1]), Math.abs(r.ln - out[4 * i + 2]));
      }
      return { N, dif, maxOnda };
    });
    meta('GPU = JS: onda e balanço da bandeira (4096 pontos do pano)', gpuB.erro ?? `difere até ${(gpuB.dif * 1000).toFixed(2)} mm (onda até ${f2(gpuB.maxOnda)} m)`, '≤ 2 mm (seno de t grande no float)', !gpuB.erro && gpuB.dif <= 0.002 && gpuB.maxOnda > 0.1);
    // debaixo do bandeirão aberto (contraprova de 12/10: bandeiras e torcedores furavam o pano) — a conta da GPU
    // (SOB_GLSL, em torcida.js e bandeiras.js) = a do JS (sobBandeirao) em 4096 pontos em volta dos dois bandeirões
    const gpuS = await pg.evaluate(async () => {
      const BD = await import('./js/render/bandeiras-dados.js');
      if (!BD.SOB_GLSL) return { erro: 'não existe (bandeiras e torcedores furam o bandeirão aberto)' };
      const cv = document.createElement('canvas');
      const gl = cv.getContext('webgl2');
      if (!gl || !gl.getExtension('EXT_color_buffer_float')) return { erro: 'sem WebGL2 com textura float' };
      const N = 4096, ban = BD.bandeiroes(), mg = BD.BANDEIRAS.sob.bandeira;
      cv.width = N; cv.height = 1;
      const v3 = a => `vec3(${a.map(x => x.toFixed(6)).join(', ')})`;
      const sh = (tipo, src) => { const o = gl.createShader(tipo); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 v = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0); }'));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uEntrada; out vec4 cor;
${BD.SOB_GLSL}
void main() { int i = int(gl_FragCoord.x); vec4 a = texelFetch(uEntrada, ivec2(i, 0), 0);
  vec2 mg = vec2(${mg[0].toFixed(3)}, ${mg[1].toFixed(3)});
  float s = (i % 2 == 0) ? sobBandeirao(a.xyz, ${v3(ban[0].A)}, ${v3(ban[0].U)}, ${v3(ban[0].V)}, a.w, mg)
                         : sobBandeirao(a.xyz, ${v3(ban[1].A)}, ${v3(ban[1].U)}, ${v3(ban[1].V)}, a.w, mg);
  cor = vec4(s, 0.0, 0.0, 1.0); }`));
      gl.linkProgram(p);
      let semente = 4242;
      const rnd = () => { semente = (semente * 1664525 + 1013904223) >>> 0; return semente / 4294967296; };
      const ent = new Float32Array(4 * N);
      for (let i = 0; i < N; i++) {
        const b = ban[i % 2], c = [b.A[0] + b.U[0] / 2 + b.V[0] / 2, b.A[1] + b.V[1] / 2, b.A[2] + b.U[2] / 2 + b.V[2] / 2];
        ent.set([c[0] + (rnd() - 0.5) * 50, c[1] + (rnd() - 0.5) * 16, c[2] + (rnd() - 0.5) * 50, rnd() < 0.1 ? 0 : rnd()], 4 * i);
      }
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 1, 0, gl.RGBA, gl.FLOAT, ent);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      const alvo = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, alvo); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 1, 0, gl.RGBA, gl.FLOAT, null);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, alvo, 0);
      gl.useProgram(p); gl.viewport(0, 0, N, 1);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(gl.getUniformLocation(p, 'uEntrada'), 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const out = new Float32Array(4 * N); gl.readPixels(0, 0, N, 1, gl.RGBA, gl.FLOAT, out);
      let dif = 0, dentro = 0;
      for (let i = 0; i < N; i++) {
        const a = ent.subarray(4 * i, 4 * i + 4);
        const js = BD.sobBandeirao([a[0], a[1], a[2]], ban[i % 2], a[3], mg) ? 1 : 0;
        if (js) dentro++;
        if (js !== Math.round(out[4 * i])) dif++;
      }
      return { N, dif, dentro };
    });
    meta('GPU = JS: debaixo do bandeirão aberto (4096 pontos em volta dos dois)', gpuS.erro ?? `${gpuS.dif} diferentes (${gpuS.dentro} debaixo do pano)`, '≤ 0,2% (beirada no float), ≥ 400 debaixo', !gpuS.erro && gpuS.dif <= 0.002 * gpuS.N && gpuS.dentro >= 400);
    // perto da lente da câmera da bola parada (revisão R2 do item 65: no escanteio de lá a lente alta ficava colada a uma
    // bandeira de mastro) — a conta da GPU (LENTE_GLSL, em bandeiras.js) = a do JS (alturaPelaLente) em 4096 mãos a 0–16 m de
    // uma lente, ligada e desligada
    const gpuL = await pg.evaluate(async () => {
      const BD = await import('./js/render/bandeiras-dados.js');
      if (!BD.LENTE_GLSL) return { erro: 'não existe (a bandeira de mastro fica inteira colada na lente)' };
      const cv = document.createElement('canvas');
      const gl = cv.getContext('webgl2');
      if (!gl || !gl.getExtension('EXT_color_buffer_float')) return { erro: 'sem WebGL2 com textura float' };
      const N = 4096;
      cv.width = N; cv.height = 1;
      const sh = (tipo, src) => { const o = gl.createShader(tipo); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 v = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0); }'));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uEntrada; out vec4 cor;
${BD.LENTE_GLSL}
void main() { int i = int(gl_FragCoord.x); vec4 a = texelFetch(uEntrada, ivec2(i, 0), 0), b = texelFetch(uEntrada, ivec2(i, 1), 0);
  cor = vec4(alturaPelaLente(a.xyz, b), 0.0, 0.0, 1.0); }`));
      gl.linkProgram(p);
      let semente = 9091;
      const rnd = () => { semente = (semente * 1664525 + 1013904223) >>> 0; return semente / 4294967296; };
      const ent = new Float32Array(4 * N * 2);
      for (let i = 0; i < N; i++) {
        const L = [-60 + 120 * rnd(), 4 + 10 * rnd(), -55 + 110 * rnd(), rnd() < 0.15 ? 0 : 1];
        const r = 16 * rnd(), th = 6.283 * rnd(), fi = Math.acos(2 * rnd() - 1);
        ent.set([L[0] + r * Math.sin(fi) * Math.cos(th), L[1] + r * Math.cos(fi), L[2] + r * Math.sin(fi) * Math.sin(th), 0], 4 * i);
        ent.set(L, 4 * (N + i));
      }
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 2, 0, gl.RGBA, gl.FLOAT, ent);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      const alvo = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, alvo); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 1, 0, gl.RGBA, gl.FLOAT, null);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, alvo, 0);
      gl.useProgram(p); gl.viewport(0, 0, N, 1);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(gl.getUniformLocation(p, 'uEntrada'), 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const out = new Float32Array(4 * N); gl.readPixels(0, 0, N, 1, gl.RGBA, gl.FLOAT, out);
      let dif = 0, zero = 0, meio = 0;
      for (let i = 0; i < N; i++) {
        const a = ent.subarray(4 * i, 4 * i + 3), L = Array.from(ent.subarray(4 * (N + i), 4 * (N + i) + 4));
        const js = BD.alturaPelaLente([a[0], a[1], a[2]], L);
        if (js === 0) zero++; else if (js < 1) meio++;
        dif = Math.max(dif, Math.abs(js - out[4 * i]));
      }
      return { N, dif, zero, meio };
    });
    meta('GPU = JS: a bandeira de mastro abaixa perto da lente da câmera da bola parada (4096 mãos a 0–16 m dela)', gpuL.erro ?? `difere até ${gpuL.dif.toExponential(1)} (${gpuL.zero} abaixadas, ${gpuL.meio} subindo)`, '≤ 1e-4; ≥ 400 abaixadas, ≥ 200 subindo', !gpuL.erro && gpuL.dif <= 1e-4 && gpuL.zero >= 400 && gpuL.meio >= 200);
    // os sinalizadores perto da mesma lente (revisão R2 do item 65: a quina da festa ficava a 3–4 m da lente alta e a fumaça
    // dela passava por ela) — a conta da GPU (LENTE_FUMACA_GLSL, em sinalizadores.js) = a do JS (forcaPelaLente) em 4096
    // quadros (centro a 0–20 m de uma lente, raio 0–3 m: o núcleo, o halo e as partículas), ligada e desligada
    const gpuF = await pg.evaluate(async () => {
      const FU = await import('./js/render/fumaca.js');
      if (!FU.LENTE_FUMACA_GLSL) return { erro: 'não existe (o fogo e a fumaça ficam inteiros colados na lente)' };
      const cv = document.createElement('canvas');
      const gl = cv.getContext('webgl2');
      if (!gl || !gl.getExtension('EXT_color_buffer_float')) return { erro: 'sem WebGL2 com textura float' };
      const N = 4096;
      cv.width = N; cv.height = 1;
      const sh = (tipo, src) => { const o = gl.createShader(tipo); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 v = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0); }'));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uEntrada; out vec4 cor;
${FU.LENTE_FUMACA_GLSL}
void main() { int i = int(gl_FragCoord.x); vec4 a = texelFetch(uEntrada, ivec2(i, 0), 0), b = texelFetch(uEntrada, ivec2(i, 1), 0);
  cor = vec4(forcaPelaLente(a.xyz, a.w, b), 0.0, 0.0, 1.0); }`));
      gl.linkProgram(p);
      let semente = 6061;
      const rnd = () => { semente = (semente * 1664525 + 1013904223) >>> 0; return semente / 4294967296; };
      const ent = new Float32Array(4 * N * 2);
      for (let i = 0; i < N; i++) {
        const L = [-60 + 120 * rnd(), 4 + 10 * rnd(), -55 + 110 * rnd(), rnd() < 0.15 ? 0 : 1];
        const r = 20 * rnd(), th = 6.283 * rnd(), fi = Math.acos(2 * rnd() - 1);
        ent.set([L[0] + r * Math.sin(fi) * Math.cos(th), L[1] + r * Math.cos(fi), L[2] + r * Math.sin(fi) * Math.sin(th), 3 * rnd()], 4 * i);
        ent.set(L, 4 * (N + i));
      }
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 2, 0, gl.RGBA, gl.FLOAT, ent);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      const alvo = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, alvo); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 1, 0, gl.RGBA, gl.FLOAT, null);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, alvo, 0);
      gl.useProgram(p); gl.viewport(0, 0, N, 1);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(gl.getUniformLocation(p, 'uEntrada'), 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const out = new Float32Array(4 * N); gl.readPixels(0, 0, N, 1, gl.RGBA, gl.FLOAT, out);
      let dif = 0, zero = 0, meio = 0, um = 0;
      for (let i = 0; i < N; i++) {
        const a = ent.subarray(4 * i, 4 * i + 4), L = Array.from(ent.subarray(4 * (N + i), 4 * (N + i) + 4));
        const js = FU.forcaPelaLente([a[0], a[1], a[2]], a[3], L);
        if (js === 0) zero++; else if (js < 1) meio++; else um++;
        dif = Math.max(dif, Math.abs(js - out[4 * i]));
      }
      return { N, dif, zero, meio, um };
    });
    meta('GPU = JS: o fogo e a fumaça dos sinalizadores somem perto da lente da câmera da bola parada (4096 quadros a 0–20 m dela)', gpuF.erro ?? `difere até ${gpuF.dif.toExponential(1)} (${gpuF.zero} apagados, ${gpuF.meio} voltando, ${gpuF.um} inteiros)`, '≤ 1e-4; ≥ 400 apagados, ≥ 200 voltando', !gpuF.erro && gpuF.dif <= 1e-4 && gpuF.zero >= 400 && gpuF.meio >= 200);
    // (c) e (d): gol da casa, 2,2 s depois (ainda na câmera do gol, antes da saída de bola)
    const golF = await golRoteirizado(pg, { semente: 5, time: 0 });
    const festaGol = await pg.evaluate(() => {
      const g = window.__golaco;
      for (let i = 0; i < 132; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
      const cv = document.querySelector('canvas');
      const off = document.createElement('canvas'); off.width = 320; off.height = 180;
      const cx = off.getContext('2d', { willReadFrequently: true });
      const ler = () => { cx.drawImage(cv, 0, 0, off.width, off.height); return cx.getImageData(0, 0, off.width, off.height).data; };
      g.estadio.mostrarFesta(true); g.desenhar(); const a = ler();
      const fv = g.estadio.festaVisual, plano = g.estadio.planoCamera, acesos = g.estadio.festa.flares.length;
      const ov = g.estadio.overdrawFumaca();
      g.estadio.mostrarFesta(false); g.desenhar(); const b = ler();
      g.estadio.mostrarFesta(true); g.desenhar();
      let n = 0;
      for (let i = 0; i < a.length; i += 4) if ((Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) / 3 > 20) n++;
      return { frac: n / (a.length / 4), fv, plano, acesos, ov };
    });
    meta('Gol da casa: a organizada muda na câmera do gol (bandeirão abrindo e sinalizadores)', golF.ok ? `câmera ${festaGol.plano}; bandeirão ${f2(festaGol.fv.abre)} aberto, ${festaGol.acesos} sinalizadores; ${f2(100 * festaGol.frac)}% dos pixels mudam com a festa` : 'o gol roteirizado não saiu',
      'câmera do gol; ≥ 0,8 aberto, ≥ 3 acesos, ≥ 8% da tela', golF.ok && festaGol.plano === 'fechado' && festaGol.fv.abre >= 0.8 && festaGol.acesos >= 3 && festaGol.frac >= 0.08);
    meta('Overdraw da fumaça e do brilho dos sinalizadores no pico do gol (câmera do gol, PC Alta)', `${f2(festaGol.ov)} tela(s) cheia(s)`, '≤ 0,5', festaGol.ov != null && festaGol.ov <= 0.5);
  }
  meta('Sem erro no console', erros.length ? erros.slice(0, 3).join(' | ') : '0', '0', erros.length === 0);
} catch (e) {
  meta('Execução', e.message, 'sem exceção', false);
} finally {
  await navegador.close();
}
}

// 8) "GOL!" no celular: não encosta no analógico, nos botões (ataque e defesa), no placar, no minimapa nem no menu. Sem o
// `?prints=1` (item 71 da FILA: o modo-prints esconde a `.gol-tela`, e o "GOL!" de 0×0 passava sem medir nada) e cobrando o
// "GOL!" com tamanho (`--gol-prints` abre como antes, para a prova de que o item reprova com ele escondido)
try {
  const GOL_PRINTS = args.includes('--gol-prints');
  for (const [w, h] of [[568, 320], [667, 375], [844, 390]]) {
    const { navegador: nav, pagina, erros: errosCel } = await abrir({ largura: w, altura: h, dpr: 2, toque: true });
    try {
      await pagina.goto(`${srv.url}?q=baixa&toque=1&entalhe=1&semente=5${GOL_PRINTS ? '&prints=1' : ''}&replay=0&comemoracao=0`, { waitUntil: 'load' });
      await pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto && (window.__golaco.sobDemanda?.ja() ?? true), null, { timeout: 120000 });
      const r = await pagina.evaluate(async () => {
        const g = window.__golaco;
        g.mostrarEvento({ tipo: 'gol', time: 0 }, { fixo: true });
        for (const a of document.getAnimations()) { a.currentTime = 2000; a.pause(); }
        await new Promise(ok => setTimeout(ok, 200));
        const rr = el => { const b = el.getBoundingClientRect(); return { x0: b.left, y0: b.top, x1: b.right, y1: b.bottom }; };
        const partes = ['.gol-palavra'].map(s => document.querySelector(s)).filter(el => el && el.getBoundingClientRect().width > 0);
        const cruza = [];
        for (const fase of ['ataque', 'defesa']) {
          const tq = document.getElementById('toque');
          tq.classList.toggle('fase-ataque', fase === 'ataque'); tq.classList.toggle('fase-defesa', fase === 'defesa');
          const alvos = [...document.querySelectorAll('.toque .btn-toque, #analogico .analogico-base, .placar, #minimapa, .btn-menu')]
            .filter(b => { const s = getComputedStyle(b); const q = b.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && q.width > 0 && !b.closest('[hidden]'); });
          for (const p of partes) for (const b of alvos) {
            const a = rr(p), c = rr(b);
            const ix = Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0), iy = Math.min(a.y1, c.y1) - Math.max(a.y0, c.y0);
            if (ix > 1 && iy > 1) cruza.push(`${p.className || p.id} × ${(b.id || b.className).slice(0, 20)} (${fase}, ${Math.round(ix)}×${Math.round(iy)} px)`);
          }
        }
        const pal = document.querySelector('.gol-palavra'), b = pal ? pal.getBoundingClientRect() : null;
        return { cruza, texto: document.getElementById('gol-tela').textContent.replace(/\s+/g, ' ').trim(), medido: partes.length, tam: b ? [Math.round(b.width), Math.round(b.height)] : null };
      });
      // o "GOL!" tem de estar na tela com tamanho (≥ 40 × 30 px: a palavra a 44 px no menor celular), senão não mediu nada
      const temTamanho = r.medido === 1 && r.tam && r.tam[0] >= 40 && r.tam[1] >= 30;
      meta(`"GOL!" no celular ${w}×${h} na tela e longe dos controles`,
        !temTamanho ? `o "GOL!" não está na tela (${r.tam ? r.tam.join('×') : 'sem elemento'} px): nada medido`
          : r.cruza.length ? r.cruza.slice(0, 4).join('; ') : `nada encosta ("${r.texto}", ${r.tam.join('×')} px)`,
        'com tamanho; nada encosta', temTamanho && r.cruza.length === 0 && errosCel.length === 0);
    } finally { await nav.close(); }
  }
} catch (e) {
  meta('Execução (celular)', e.message, 'sem exceção', false);
}
if (!SO_GOL) {
// 10) torcida durante o jogo no celular deitado (câmera de TV do celular: CAMERA.celular)
try {
  const { navegador: nav, pagina, erros: errosCel } = await abrir({ largura: 844, altura: 390, dpr: 2, toque: true });
  try {
    await pagina.goto(`${srv.url}?q=media&demo=1&semente=4&toque=1&hora=dia&replay=0&comemoracao=0`, { waitUntil: 'load' });
    await pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto && (window.__golaco.sobDemanda?.ja() ?? true), null, { timeout: 120000 });
    const r = await pagina.evaluate(() => {
      const g = window.__golaco;
      g.relogio.usarManual(true);
      const cv = document.querySelector('canvas');
      const off = document.createElement('canvas'); off.width = 211; off.height = 98; // amostra reduzida (1/4)
      const cx = off.getContext('2d', { willReadFrequently: true });
      const ler = () => { cx.drawImage(cv, 0, 0, off.width, off.height); return cx.getImageData(0, 0, off.width, off.height).data; };
      const fr = [], alt = [];
      // 10b) o canvas OPACO (item 45, a revisão do bloco 3): a A2C da torcida e dos finos (a Média tem MSAA) escreve o alfa da
      // cobertura e o three r170 pede o contexto com alpha true — sem a mistura própria do canal alfa (render/util.js
      // alfaDoCanvas) o buffer ficava com alfa < 1 nas bordas e qualquer cópia do canvas saía translúcida (o V8 do
      // teste-tecnicos-tela). Lido do buffer logo depois do desenho (o mesmo evaluate: o buffer ainda não foi apresentado).
      const gl = cv.getContext('webgl2');
      const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, buf = new Uint8Array(W * H * 4);
      let transl = 0, minA = 255;
      for (let k = 0; k < 20; k++) {
        for (let i = 0; i < 90; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
        g.estadio.mostrarTorcida(true); g.desenhar();
        gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf);
        for (let i = 3; i < buf.length; i += 4) if (buf[i] < 255) { transl++; if (buf[i] < minA) minA = buf[i]; }
        const a = ler();
        g.estadio.mostrarTorcida(false); g.desenhar(); const b = ler();
        g.estadio.mostrarTorcida(true);
        let n = 0;
        for (let i = 0; i < a.length; i += 4) if ((Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) / 3 > 24) n++;
        fr.push(n / (a.length / 4));
        const j = g.render.jogador;
        if (j) { const p0 = g.naTela(j.x, 0, j.z), p1 = g.naTela(j.x, 1.8, j.z); if (p0 && p1) alt.push(Math.abs(p0.y - p1.y)); }
      }
      return { fr, alt, transl, minA, a2c: !!g.estadio.torcidaObj?.aa?.a2c, amostras: gl.getParameter(gl.SAMPLES) };
    });
    meta('Celular deitado: o canvas opaco com a A2C da torcida e dos finos (alfa 255 em todo pixel, 20 instantes)',
      `${r.transl} px com alfa < 255 (mínimo ${r.minA}; A2C da torcida ${r.a2c ? 'ligada' : 'DESLIGADA'}, SAMPLES ${r.amostras})`, '0 px (com a A2C ligada)', r.a2c && r.transl === 0);
    const vis = r.fr.filter(f => f >= 0.01).length;
    const med = v => { const s = [...v].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
    meta('Celular deitado: a torcida aparece durante o jogo (20 instantes, ≥ 1% da tela)', `${vis}/${r.fr.length} (mediana ${f2(med(r.fr) * 100)}% da tela)`, '≥ 18/20', vis >= 18 && errosCel.length === 0);
    meta('Celular deitado: o jogador controlado não fica menor', `mediana ${f2(med(r.alt))} px de altura`, '≥ 33 px (antes 36)', med(r.alt) >= 33);
  } finally { await nav.close(); }
} catch (e) {
  meta('Execução (torcida no celular)', e.message, 'sem exceção', false);
}
// 11) LADO DE CÁ (pedido de 11/10): a câmera de TV fica DENTRO da arquibancada do lado de cá — em 20 instantes do jogo
//     (celular Média e PC Alta) nem ela nem a torcida dela vão para a GPU (o teste da caixa daria verdadeiro e os
//     torcedores cobririam a tela); de uma câmera do outro lado do campo, ela e a torcida dela aparecem (os pixels da
//     arquibancada mudam com a torcida) e o túnel fica no meio, na posição de config.js ESTADIO.tunel.
for (const [nome, o, q] of [['celular', { largura: 844, altura: 390, dpr: 2, toque: true }, 'media&toque=1'], ['PC', { largura: 1280, altura: 720 }, 'alta']]) {
  try {
    const { navegador: nav, pagina, erros: errosCa } = await abrir(o);
    try {
      await pagina.goto(`${srv.url}?q=${q}&demo=1&semente=4&hora=dia&replay=0&comemoracao=0`, { waitUntil: 'load' });
      await pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto && (window.__golaco.sobDemanda?.ja() ?? true), null, { timeout: 120000 });
      // o modelo do torcedor 3D (PR 2) chega depois do módulo das cadeiras (pedido no 1º quadro desenhado)
      await pagina.evaluate(() => window.__golaco.desenhar());
      await pagina.waitForFunction(() => window.__golaco.estadio.cadeiras?.torcedores?.carregado, null, { timeout: 60000 }).catch(() => {});
      const r = await pagina.evaluate(() => {
        const g = window.__golaco;
        g.relogio.usarManual(true);
        let viu = 0, n = 0, cad = 0, tor = 0, gastoTV = 0, medido = true;
        for (let k = 0; k < 20; k++) {
          for (let i = 0; i < 90; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
          g.desenhar();
          const t = g.estadio.torcida;
          if (t.ladoDeCa || t.grupos.some(x => x.nome.startsWith('torcida-ca') && x.visivel)) viu++;
          // 14) as cadeiras 3D de perto nunca na câmera de TV
          cad = Math.max(cad, g.estadio.cadeiras?.instancias ?? 0);
          // 14b) nem o torcedor 3D (PR 2)
          tor = Math.max(tor, g.estadio.cadeiras?.torcedores?.torcedores ?? 0, g.estadio.cadeiras?.torcedores?.ocultos ?? 0);
          // 14c) o orçamento: medido e, na TV, nada gasto
          const o = g.estadio.cadeiras?.orcamento;
          gastoTV = Math.max(gastoTV, o?.gasto?.total ?? 0); medido = medido && !!o?.medido;
          n++;
        }
        return { viu, n, cad, tor, gastoTV, medido, carregado: !!g.estadio.cadeiras?.torcedores?.carregado };
      });
      // do outro lado do campo, olhando para o lado de cá (o túnel no meio): o mesmo quadro com × sem a torcida, lido
      // direto do canvas (a 1/4; a faixa de cima, 5–60% da altura)
      const vis = await pagina.evaluate(async () => {
        const g = window.__golaco;
        g.cameraLivre({ de: [0, 9, -30], para: [0, 6, 55], fov: 40 });
        g.estadio.mostrarTorcida(true); g.desenhar();
        const t = g.estadio.torcida;
        const { ESTADIO } = await import('./js/config.js');
        const tun = g.naTela(ESTADIO.tunel.x, ESTADIO.tunel.altura / 2, ESTADIO.tunel.z);
        const cv = document.querySelector('canvas');
        const off = document.createElement('canvas'); off.width = 211; off.height = 98;
        const cx = off.getContext('2d', { willReadFrequently: true });
        const y0 = Math.round(off.height * 0.05), h = Math.round(off.height * 0.55);
        const ler = () => { cx.drawImage(cv, 0, 0, off.width, off.height); return cx.getImageData(0, y0, off.width, h).data; };
        const a = ler();
        g.estadio.mostrarTorcida(false); g.desenhar(); const b = ler();
        g.estadio.mostrarTorcida(true); g.cameraLivre(null); g.desenhar();
        let n = 0;
        for (let i = 0; i < a.length; i += 4) if ((Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) / 3 > 20) n++;
        return { ladoDeCa: t.ladoDeCa, ca: t.grupos.filter(x => x.nome.startsWith('torcida-ca') && x.visivel).map(x => x.nome), tunelX: tun.x / window.innerWidth, d: n / (a.length / 4) };
      });
      const d = vis.d;
      const bancos = await pagina.evaluate(() => {
        const g = window.__golaco;
        // os bancos de reservas (atrás das placas de cá): com a bola perto da linha de cá, a TV do celular (mais alta e
        // mais atrás) pegava a cobertura deles no canto de baixo — uma placa lisa. Instantes com a cobertura na tela E
        // desenhada (versões sem `bancosVisiveis`: os bancos iam com as placas, sempre desenhados)
        const B = { x: [5, 17], z: [41, 43.6], altura: 2.3 };
        let bancoNaTela = 0, perto = 0;
        for (let k = 0; k < 12000 && perto < 6; k++) {
          g.relogio.avancar(1000 / 60, { desenhar: false });
          const b = g.estado().bola;
          if (!(b.z > 22 && g.estado().parada == null)) continue;
          perto++;
          g.desenhar();
          let naTela = false;
          for (const s of [-1, 1]) for (const x of B.x) for (const z of B.z) {
            const p = g.naTela(s * x, B.altura, z);
            if (p.x >= 0 && p.x <= window.innerWidth && p.y >= 0 && p.y <= window.innerHeight) naTela = true;
          }
          if (naTela && (g.estadio.bancosVisiveis ?? true)) bancoNaTela++;
          for (let i = 0; i < 60; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
        }
        return { bancoNaTela, perto };
      });
      meta(`Lado de cá (${nome}): fora do desenho na câmera de TV, visível do outro lado`, `${r.viu}/${r.n} instantes do jogo com algo do lado de cá no desenho · do outro lado: arquibancada ${vis.ladoDeCa ? 'sim' : 'não'}, torcida [${vis.ca}], ${(100 * d).toFixed(0)}% da faixa de cima é torcida, túnel a ${(100 * vis.tunelX).toFixed(0)}% da largura`,
        '0 no jogo; do outro lado: arquibancada, as 2 faixas da torcida, ≥ 20% e o túnel no meio (45–55%)', r.viu === 0 && vis.ladoDeCa && vis.ca.length === 2 && d >= 0.2 && Math.abs(vis.tunelX - 0.5) <= 0.05 && errosCa.length === 0);
      meta(`Bancos de reservas fora da TV (${nome}): bola perto da linha de cá`, `${bancos.bancoNaTela}/${bancos.perto} instantes com a cobertura dos bancos na tela e desenhada`, '0 (e ≥ 3 instantes medidos)', bancos.bancoNaTela === 0 && bancos.perto >= 3);
      // 14) cadeiras e degraus (item 69, PR 1): o degrau em escada nas 4 arquibancadas; as cadeiras 3D (sob demanda) só perto:
      //     na TV nenhuma (os 20 instantes de cima), perto da arquibancada de lá ≥ 1 bloco com +1 chamada de desenho e
      //     18 triângulos por cadeira (o mesmo quadro com e sem elas), dentro do teto da qualidade
      const cad = await pagina.evaluate(() => {
        const g = window.__golaco;
        const arq = g.estadio.arquibancadas ?? [];
        g.cameraLivre({ de: [0, 3, -40], para: [0, 8, -60], fov: 55 });
        g.estadio.mostrarTorcida(false);
        g.desenhar(); g.desenhar();
        const com = { ...g.estadio.cadeiras, c: g.estado().desenhoChamadas, t: g.estado().desenhoTriangulos };
        g.estadio.mostrarCadeiras(false); g.desenhar(); g.desenhar();
        const sem = { c: g.estado().desenhoChamadas, t: g.estado().desenhoTriangulos, inst: g.estadio.cadeiras.instancias };
        g.estadio.mostrarCadeiras(true); g.estadio.mostrarTorcida(true); g.cameraLivre(null); g.desenhar();
        return { arq: arq.map(a => `${a.nome.replace('arquibancada-', '')} ${a.emDegrau ? 'escada' : 'lisa'}`), com, sem };
      });
      meta(`Cadeiras e degraus (${nome}): o degrau em escada; as cadeiras 3D nunca na TV; perto ≥ 1 bloco, +1 chamada e 18 triângulos por cadeira, no teto`,
        `${cad.arq.join(', ')}; TV: máx ${r.cad} cadeiras em 20 instantes; perto: ${cad.com.blocos} blocos, ${cad.com.instancias} cadeiras (teto ${cad.com.teto}), +${cad.com.c - cad.sem.c} chamada, +${cad.com.t - cad.sem.t} triângulos`,
        'todas em escada; 0; ≥ 1, +1, 18/cadeira, ≤ teto',
        cad.arq.length === 3 && cad.arq.every(a => a.endsWith('escada')) && r.cad === 0 && cad.com.carregado && cad.com.blocos >= 1 && cad.com.instancias > 0 && cad.com.instancias <= cad.com.teto && cad.com.c - cad.sem.c === 1 && cad.com.t - cad.sem.t === 18 * cad.com.instancias && cad.sem.inst === 0);
      // 14b) o TORCEDOR 3D (item 69, PR 2): na TV nenhum (os 20 instantes de cima); perto da arquibancada de lá, com a
      //      torcida: ≥ 1 torcedor 3D sentado nas cadeiras 3D, cada um FORA do quadro (o mesmo número saiu da torcida), no
      //      teto de triângulos da qualidade, e o mesmo quadro sem as cadeiras 3D tira o torcedor 3D junto (≤ 4 chamadas a
      //      mais: uma por malha — homem/mulher × 2 níveis — e os triângulos dele)
      const tor = await pagina.evaluate(async () => {
        const g = window.__golaco;
        const { TORCEDOR3D } = await import('./js/render/torcedor-dados.js');
        g.cameraLivre({ de: [8, 3.2, -41.5], para: [9, 4.6, -47], fov: 50 });
        // 14c) o quadro do corte (a câmera livre longe da anterior): sem 3D de perto; o seguinte, a escolha inteira
        g.desenhar();
        const oc = g.estadio.cadeiras.orcamento, corte = { corte: oc.corte, esperando: oc.esperando, gasto: oc.gasto.total, inst: g.estadio.cadeiras.instancias };
        g.desenhar();
        const o1 = g.estadio.cadeiras.orcamento, depois = { novo: o1.novo, esperando: o1.esperando };
        g.desenhar();
        const com = { ...g.estadio.cadeiras.torcedores, cadeiras: g.estadio.cadeiras.instancias, c: g.estado().desenhoChamadas, t: g.estado().desenhoTriangulos, malhas: (g.estadio.torcedor3d?.malhas ?? []).filter(m => m.visible).length, orc: g.estadio.cadeiras.orcamento, corte, depois };
        g.estadio.mostrarCadeiras(false); g.desenhar(); g.desenhar();
        const sem = { c: g.estado().desenhoChamadas, t: g.estado().desenhoTriangulos, tor: g.estadio.cadeiras.torcedores.torcedores, ocultos: g.estadio.cadeiras.torcedores.ocultos };
        g.estadio.mostrarCadeiras(true); g.cameraLivre(null); g.desenhar();
        // a onda da reação (item 47) nas três representações: os uniforms do estado (o ânimo, a ola, o bandeirão e a onda)
        // são os MESMOS objetos no quadro, no torcedor 3D e no programa do impostor
        const { NOMES_ESTADO } = await import('./js/render/torcedor-pose.js');
        const T = g.estadio.torcidaObj, mt = (g.estadio.torcedor3d?.malhas ?? []).map(m => m.material), mi = T.impostor?.material;
        const mesmos = (NOMES_ESTADO ?? []).length > 0 && [...mt, ...(mi ? [mi] : [])].every(m => NOMES_ESTADO.every(n => m.uniforms[n] === T.uniforms[n]));
        return { com, sem, teto: TORCEDOR3D.qual[g.estadio.torcida.qualidade].teto, estado: { mesmos, malhas3d: mt.length, impostor: !!mi, nomes: (NOMES_ESTADO ?? []).length } };
      });
      meta(`A onda da reação no torcedor 3D (${nome}): os uniforms do estado são os mesmos objetos no quadro e nas malhas 3D (o impostor, no 14d)`,
        `${tor.estado.nomes} uniforms; ${tor.estado.malhas3d} malhas do torcedor 3D${tor.estado.impostor ? ' e o impostor' : ''}: ${tor.estado.mesmos ? 'os mesmos' : 'DIFERENTES'}`,
        'os mesmos, ≥ 1 malha 3D', tor.estado.mesmos && tor.estado.malhas3d >= 1);
      meta(`Torcedor 3D (${nome}): nunca na TV; perto, sentado nas cadeiras 3D, fora do quadro, no teto de triângulos`,
        `TV: máx ${r.tor} em 20 instantes (modelo ${r.carregado ? 'carregado' : 'NÃO carregado'}); perto: ${tor.com.torcedores} torcedores (níveis ${tor.com.lods?.join('/')}), ${tor.com.ocultos} fora do quadro (${tor.com.pessoas} pessoas com a densidade real, ${tor.com.perto} na malha perto), ${tor.com.triangulos} triângulos (teto ${tor.teto}); sem as cadeiras 3D: ${tor.sem.tor} e ${tor.sem.ocultos} fora, −${tor.com.c - tor.sem.c} chamadas, −${tor.com.t - tor.sem.t} triângulos`,
        '0 na TV; perto ≥ 1, os desenhados dos blocos fora do quadro (≥ os em 3D), ≤ teto; sem cadeiras 0 e 0, −(1 + malhas + a malha perto) chamadas e −(18/cadeira + os dele + 2/pessoa da malha perto)',
        r.carregado && r.tor === 0 && tor.com.torcedores >= 1 && tor.com.ocultos >= tor.com.torcedores && tor.com.ocultos <= tor.com.pessoas && tor.com.triangulos <= tor.teto && tor.sem.tor === 0 && tor.sem.ocultos === 0
          && tor.com.c - tor.sem.c === 1 + tor.com.malhas + (tor.com.perto > 0 ? 1 : 0) && tor.com.malhas >= 1 && tor.com.malhas <= 4 && tor.com.t - tor.sem.t === 18 * tor.com.cadeiras + tor.com.triangulos + 2 * tor.com.perto);
      // 14c) o orçamento de triângulos por quadro na página (a câmera parada: o resto medido no quadro anterior é o deste)
      const O = tor.com.orc, gc = 18 * tor.com.cadeiras + tor.com.triangulos + 2 * (tor.com.perto ?? 0);
      meta(`Orçamento do 3D de perto (${nome}): medido; na TV nada gasto; perto, o total = o resto + o gasto, o gasto ≤ o orçamento − a margem, o orçamento = o alvo − o resto; o corte sem 3D e o seguinte de uma vez`,
        `${r.medido && O?.medido ? 'medido' : 'SEM medida'}; TV: gasto máx ${r.gastoTV}; perto: alvo ${O?.alvo}, resto ${O?.resto}, orçamento ${O?.orcamento}, gasto ${O?.gasto?.total} (cadeiras ${O?.gasto?.cadeiras} + torcedores ${O?.gasto?.torcedores} + a malha perto ${O?.gasto?.perto ?? 0}; a conta dá ${gc}), total ${tor.com.t}; quadro do corte: ${tor.com.corte.corte ? 'corte' : 'SEM corte'}, gasto ${tor.com.corte.gasto}, ${tor.com.corte.inst} cadeiras; o seguinte ${tor.com.depois.novo ? 'de uma vez' : 'aos poucos'}`,
        'medido; 0; total = resto + gasto; gasto = a conta ≤ orçamento − 2 mil; orçamento = alvo − resto; corte com 0 e 0; de uma vez',
        r.medido && !!O?.medido && r.gastoTV === 0 && O.gasto.total === gc && O.gasto.total > 0 && tor.com.t === O.resto + O.gasto.total && O.gasto.total <= O.orcamento - 2000
          && O.orcamento === Math.max(0, O.alvo - O.resto) && tor.com.corte.corte && tor.com.corte.esperando && tor.com.corte.gasto === 0 && tor.com.corte.inst === 0 && tor.com.depois.novo && !tor.com.depois.esperando);
      // 14d) o IMPOSTOR octaédrico (item 69, PR 3) na página: o atlas assado em fatias (pronto, sem falha); na TV de jogo da
      //      Média nenhum torcedor em impostor e o programa de hoje em todo grupo (na TV do celular nada fica mais caro); na
      //      câmera de perto da arquibancada atrás do gol, blocos em impostor com o programa de dois ramos e o MESMO custo (as
      //      chamadas e os triângulos com × sem o impostor) e a imagem da torcida diferente; a Baixa no quadro SDF; a
      //      densidade real perto (a malha perto: 2 triângulos por pessoa no orçamento)
      await pagina.waitForFunction(() => { const i = window.__golaco.estadio.impostor; return i && (i.pronto || i.falhou); }, null, { timeout: 90000, polling: 100 }).catch(() => {});
      const im = await pagina.evaluate(async () => {
        const g = window.__golaco, E = g.estadio;
        const est0 = E.impostor;
        // a TV de jogo (a câmera do jogo de verdade: 10 instantes)
        let tvTor = 0, tvGrupos = 0;
        for (let k = 0; k < 10; k++) {
          for (let i = 0; i < 60; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
          g.desenhar();
          tvTor = Math.max(tvTor, E.impostor.torcida.torcedores); tvGrupos = Math.max(tvGrupos, E.impostor.torcida.grupos.length);
        }
        // de perto (atrás do gol, a arquibancada visitante): com × sem o impostor no mesmo quadro
        g.cameraLivre({ de: [-56, 6, -8], para: [-70, 10, 6], fov: 55 });
        g.desenhar(); g.desenhar(); g.desenhar();
        const cv = document.querySelector('canvas'), off = document.createElement('canvas'); off.width = 240; off.height = 120;
        const cx = off.getContext('2d', { willReadFrequently: true });
        const ler = () => { cx.drawImage(cv, 0, 0, off.width, off.height); return cx.getImageData(0, 0, off.width, off.height).data; };
        const com = { c: g.estado().desenhoChamadas, t: g.estado().desenhoTriangulos, imp: E.impostor, cad: E.cadeiras, px: ler() };
        // a onda da reação (item 47) também no ramo do impostor: os uniforms do estado do programa dele são os do quadro
        const { NOMES_ESTADO } = await import('./js/render/torcedor-pose.js');
        const mi = E.torcidaObj?.impostor?.material ?? null;
        const ondaImp = { ligado: !!mi, mesmos: !!mi && (NOMES_ESTADO ?? []).length > 0 && NOMES_ESTADO.every(n => mi.uniforms[n] === E.torcidaObj.uniforms[n]), nomes: (NOMES_ESTADO ?? []).length };
        E.impostorObj?.pausar(true); g.desenhar(); g.desenhar();
        const sem = { c: g.estado().desenhoChamadas, t: g.estado().desenhoTriangulos, imp: E.impostor, px: ler() };
        E.impostorObj?.pausar(false); g.desenhar(); g.desenhar();
        let dif = 0;
        for (let i = 0; i < com.px.length; i += 4) if ((Math.abs(com.px[i] - sem.px[i]) + Math.abs(com.px[i + 1] - sem.px[i + 1]) + Math.abs(com.px[i + 2] - sem.px[i + 2])) / 3 > 20) dif++;
        // a Baixa: o quadro SDF (sem atlas, sem 3D)
        const q0 = g.qualidade;
        g.definirQualidade('baixa'); for (let i = 0; i < 4; i++) g.desenhar();
        const baixa = { tor: E.impostor.torcida.torcedores, grupos: E.impostor.torcida.grupos.length, perto: E.impostor.torcida.perto };
        g.definirQualidade(q0); for (let i = 0; i < 4; i++) g.desenhar();
        g.cameraLivre(null); g.desenhar();
        const o = com.cad.orcamento, tq = com.cad.torcedores;
        return { ondaImp, est0, tvTor, tvGrupos, com: { c: com.c, t: com.t, imp: com.imp, perto: tq?.perto ?? 0, pessoas: tq?.pessoas ?? 0, gasto: o?.gasto, orc: o?.orcamento }, sem: { c: sem.c, t: sem.t, tor: sem.imp.torcida.torcedores, grupos: sem.imp.torcida.grupos.length }, dif: dif / (com.px.length / 4), baixa, q0 };
      });
      const media = nome === 'celular';
      meta(`A onda da reação no ramo do impostor (${nome}): os uniforms do estado do programa dele são os mesmos objetos do quadro`,
        im.ondaImp.ligado ? `${im.ondaImp.nomes} uniforms: ${im.ondaImp.mesmos ? 'os mesmos' : 'DIFERENTES'}` : 'o programa do impostor não ligou', 'ligado; os mesmos', im.ondaImp.ligado && im.ondaImp.mesmos);
      meta(`Impostor octaédrico (${nome}): assado em fatias, na TV ${media ? 'da Média nenhum (o programa de hoje)' : 'da Alta, sim'}; de perto o impostor com o mesmo custo (chamadas e triângulos) e outra imagem; a Baixa no quadro SDF; a densidade real perto no orçamento`,
        `pronto ${im.est0?.pronto ? 'sim' : 'NÃO'}${im.est0?.falhou ? ' (FALHOU)' : ''} (${Math.round(im.est0?.ms ?? 0)} ms de assamento, ${im.est0?.spec ? `${im.est0.spec.N}×${im.est0.spec.N} fotos de ${im.est0.spec.celula.join('×')}` : 'sem atlas'}, ${im.est0?.mapeados} torcedores nos blocos); TV: ${im.tvTor} em impostor, ${im.tvGrupos} grupos no programa dele; perto: ${im.com.imp.blocos} blocos, ${im.com.imp.torcida.torcedores} torcedores, grupos [${im.com.imp.torcida.grupos.join(', ')}], ${im.com.c}/${im.com.t} × sem ${im.sem.c}/${im.sem.t} (chamadas/triângulos), ${(100 * im.dif).toFixed(1)}% da imagem muda; densidade real: ${im.com.pessoas} pessoas (${im.com.perto} na malha perto, ${im.com.gasto?.perto} triângulos no gasto); Baixa: ${im.baixa.tor} em impostor, ${im.baixa.grupos} grupos, ${im.baixa.perto} perto`,
        `pronto; TV ${media ? '0 e 0' : '≥ 1'}; perto ≥ 1 bloco, ≥ 100 torcedores, ≥ 1 grupo, chamadas e triângulos iguais, ≥ 2% muda; perto = 2/pessoa; Baixa 0, 0, 0`,
        im.est0?.pronto && !im.est0.falhou && (media ? im.tvTor === 0 && im.tvGrupos === 0 : im.tvTor >= 1) && im.com.imp.blocos >= 1 && im.com.imp.torcida.torcedores >= 100 && im.com.imp.torcida.grupos.length >= 1
          && im.com.c === im.sem.c && im.com.t === im.sem.t && im.sem.tor === 0 && im.sem.grupos === 0 && im.dif >= 0.02 && im.com.gasto?.perto === 2 * im.com.perto && im.baixa.tor === 0 && im.baixa.grupos === 0 && im.baixa.perto === 0);
      // 14e) a QUEDA para o quadro SDF quando o programa do impostor não compila (o celular sem algo do GLSL 3): a torcida
      //      confere o programa no quadro depois da pré-carga e volta ao de hoje, para sempre (o erro do shader no console é
      //      o esperado aqui — os outros itens já conferiram o console)
      if (media) {
        const qd = await pagina.evaluate(() => {
          const g = window.__golaco, T = g.estadio.torcidaObj;
          T.desligarImpostor();
          const ok = T.ligarImpostor({ vertPars: '', vertMain: 'ISTO NAO E GLSL;', fragPars: '', fragMain: '', uniforms: {}, rumo: new Int8Array(2 * T.dados.n) });
          g.cameraLivre({ de: [-56, 6, -8], para: [-70, 10, 6], fov: 55 });
          for (let i = 0; i < 4; i++) g.desenhar();
          const r = { ok, ...T.impostor, material: undefined };
          for (let i = 0; i < 2; i++) g.desenhar();
          r.depois = g.estadio.impostor.torcida;
          g.cameraLivre(null); g.desenhar();
          return r;
        });
        meta('Impostor: o programa que não compila volta ao quadro SDF (para sempre nesta página)', `ligou ${qd.ok ? 'sim' : 'não'}; depois: falhou ${qd.depois.falhou ? 'sim' : 'NÃO'}, ligado ${qd.depois.ligado ? 'SIM' : 'não'}, ${qd.depois.torcedores} em impostor, grupos [${qd.depois.grupos}]`,
          'sim; sim, não, 0, []', qd.ok && qd.depois.falhou && !qd.depois.ligado && qd.depois.torcedores === 0 && qd.depois.grupos.length === 0);
      }
    } finally { await nav.close(); }
  } catch (e) {
    meta(`Execução (lado de cá, ${nome})`, e.message, 'sem exceção', false);
  }
}
// ------------------------------------------------------------------------------------------------------------------
// 15) sem o modelo do torcedor (o assets/torcedor/torcedor.bin não veio: a rede caiu), nada é assado — a torcida fica no
//     quadro SDF de hoje, sem erro de página, e o jogo segue (celular Média)
try {
  const { navegador: nav, pagina, erros: errosSem } = await abrir({ largura: 844, altura: 390, dpr: 2, toque: true });
  try {
    await pagina.route('**/torcedor.bin', r => r.abort());
    await pagina.goto(`${srv.url}?q=media&toque=1&demo=1&semente=4&hora=dia&replay=0&comemoracao=0&prejogo=0`, { waitUntil: 'load' });
    await pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto && (window.__golaco.sobDemanda?.ja() ?? true), null, { timeout: 120000 });
    const r = await pagina.evaluate(async () => {
      const g = window.__golaco;
      g.relogio.usarManual(true);
      g.cameraLivre({ de: [-56, 6, -8], para: [-70, 10, 6], fov: 55 });
      for (let k = 0; k < 20; k++) { g.desenhar(); await new Promise(ok => setTimeout(ok, 100)); }
      const i = g.estadio.impostor, c = g.estadio.cadeiras;
      g.cameraLivre(null);
      return { pronto: !!i?.pronto, ligado: !!i?.torcida?.ligado, tor: i?.torcida?.torcedores ?? 0, modelo: !!c?.torcedores?.carregado, cad: c?.instancias ?? 0, torcida: g.estadio.torcida?.visivel };
    });
    // o único erro esperado é o do pedido do modelo cortado
    const outros = errosSem.filter(e => !/torcedor\.bin|ERR_FAILED|Failed to load resource/i.test(e));
    meta('Impostor: sem o modelo do torcedor, nada assado — a torcida no quadro SDF, as cadeiras 3D de perto ficam, sem erro de página',
      `impostor ${r.pronto ? 'PRONTO' : 'não'}, programa ${r.ligado ? 'LIGADO' : 'de hoje'}, ${r.tor} em impostor; modelo ${r.modelo ? 'CARREGADO' : 'não'}; ${r.cad} cadeiras 3D; torcida ${r.torcida ? 'no desenho' : 'FORA'}; erros: ${outros.length ? outros.slice(0, 2).join(' | ') : 'nenhum'}`,
      'não, de hoje, 0; não; ≥ 1; no desenho; nenhum', !r.pronto && !r.ligado && r.tor === 0 && !r.modelo && r.cad >= 1 && r.torcida && outros.length === 0);
  } finally { await nav.close(); }
} catch (e) {
  meta('Execução (impostor sem o modelo)', e.message, 'sem exceção', false);
}
// ------------------------------------------------------------------------------------------------------------------
// Etapa 4 (bolas paradas): no lateral do humano, a bola fica nas mãos acima da cabeça e as opções aparecem marcadas no
// gramado; com o analógico solto, a 1ª opção é a destacada (pedido do dono, seção 8: "três opções de passe e marcadores")
try {
  const { navegador: nav, pagina, erros: errosLat } = await abrir({ largura: 1280, altura: 720 });
  try {
    await pagina.goto(`${srv.url}?q=media&semente=3&hora=dia&replay=0&comemoracao=0`, { waitUntil: 'load' });
    await pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto && (window.__golaco.sobDemanda?.ja() ?? true), null, { timeout: 120000 });
    const r = await pagina.evaluate(() => {
      const g = window.__golaco;
      g.relogio.usarManual(true);
      for (let i = 0; i < 150; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
      g.bolaParadaDeTeste('lateral');
      for (let i = 0; i < 400; i++) {
        const pr = g.mundo.parada;
        if (pr && pr.tipo === 'lateral' && pr.cobrador != null && g.mundo.tick >= pr.pronta) break;
        g.relogio.avancar(1000 / 60, { desenhar: false });
      }
      g.relogio.avancar(1000 / 60, { desenhar: true });
      g.relogio.avancar(1000 / 60, { desenhar: true });
      const pr = g.mundo.parada, c = g.mundo.jogadores.find(j => j.id === pr?.cobrador);
      return { tipo: pr?.tipo, meu: c?.time === 0 && g.mundo.controlado[0] === c?.id, y: g.mundo.bola.p.y, marcas: g.marcasLateral };
    });
    meta('Lateral do humano: bola nas mãos e as opções marcadas no gramado (a 1ª em destaque)',
      `${r.tipo}, humano cobra ${r.meu ? 'sim' : 'não'}, bola a ${f2(r.y)} m · ${r.marcas?.visivel ? `${r.marcas.ids.length} marcador(es), destaque na ${r.marcas.mirada + 1}ª` : 'sem marcadores'}`,
      'lateral, sim, ≥ 1,75 m · 1–3, a 1ª', r.tipo === 'lateral' && r.meu && r.y >= 1.75 && r.marcas?.visivel && r.marcas.ids.length >= 1 && r.marcas.ids.length <= 3 && r.marcas.mirada === 0 && errosLat.length === 0);
  } finally { await nav.close(); }
} catch (e) {
  meta('Execução (lateral: marcadores)', e.message, 'sem exceção', false);
}
}
}

// ------------------------------------------------------------------------------------------------------------------
// 16) a SOMBRA DO ESTÁDIO (item 46): ver o cabeçalho
if (!SO_GOL && !SO_FOT && !SO_FORRO) {
  const ESTADIOS = JSON.parse(fs.readFileSync(path.join(raiz, 'assets/tm/estadios.json'), 'utf8'));
  const { PED_A } = await import(new URL('./lib/pedidos-tm.mjs', import.meta.url).href);
  const lum = c => (c ? 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] : NaN);
  const mediana = v => { const a = v.filter(Number.isFinite).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : NaN; };
  // abre uma página do celular Média de dia, parada (relógio manual), com a máscara pronta; `est` = a chave do estádio (null = o Golaço)
  async function pagina(est, extra = '') {
    const ab = await abrir({ largura: 844, altura: 390, dpr: 2, toque: true });
    // (item 152: ?substituicao=1 = a placa do quarto árbitro desde o pronto; sob demanda, a textura dela chegava só na página que demora
    // mais — a da máscara em fatias — e contava como mais uma no 16h)
    let url = `${srv.url}?q=media&toque=1&semente=7&hora=dia&replay=0&comemoracao=0&prejogo=0&substituicao=1${extra}`;
    if (est) {
      await ab.contexto.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch (_) { /* nada */ } }, ['tm3d:pedido:sombra', JSON.stringify({ ...PED_A, id: 'sombra', edicao: 'pro', home: { ...PED_A.home, stadium: ESTADIOS.estadios[est].nome } })]);
      url += '&tm=sombra';
    }
    await ab.pagina.goto(url, { waitUntil: 'load' });
    await ab.pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto, null, { timeout: 120000 });
    const tem = await ab.pagina.evaluate(async () => {
      const g = window.__golaco;
      if (!g.sombraEstadio) return false;
      await g.sombraEstadio.esperar();
      g.relogio.usarManual(true);
      for (let i = 0; i < 90; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
      g.relogio.avancar(1000 / 60, { desenhar: true });
      return true;
    });
    return { ...ab, tem };
  }
  try {
    // ------------------------------------------------------------------ (a)–(e) no Allianz Arena (cobertura total)
    const A = await pagina('allianz arena', '&sombra=sync');
    try {
      if (!A.tem) throw new Error('a página não tem a sombra do estádio (__golaco.sombraEstadio)');
      // (a) GPU = JS: a função do shader (SOMBRA_GLSL_F_DECL) na textura da máscara da página, num contexto WebGL2 à parte
      const gpu = await A.pagina.evaluate(async () => {
        const S = await import('./js/sombra-estadio.js');
        const m = window.__golaco.sombraEstadio.estado.mascara;
        const cv = document.createElement('canvas'), gl = cv.getContext('webgl2');
        if (!gl || !gl.getExtension('EXT_color_buffer_float')) return { erro: 'sem WebGL2 com textura float' };
        const N = 4096; cv.width = N; cv.height = 1;
        const sh = (tipo, src) => { const o = gl.createShader(tipo); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
        const p = gl.createProgram();
        gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 v = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0); }'));
        const decl = S.SOMBRA_GLSL_F_DECL.replace(/varying[^;]*;/g, '');
        gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uEntrada; out vec4 cor;
${decl}
void main() { vec4 e = texelFetch(uEntrada, ivec2(int(gl_FragCoord.x), 0), 0); cor = vec4(sombraSol(e.xy, e.z), 0.0, 0.0, 1.0); }`));
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
        gl.useProgram(p);
        const tex = (u, i, f) => { gl.activeTexture(gl.TEXTURE0 + i); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); f(); gl.uniform1i(gl.getUniformLocation(p, u), i); return t; };
        let semente = 4646;
        const rnd = () => { semente = (semente * 1664525 + 1013904223) >>> 0; return semente / 4294967296; };
        const ent = new Float32Array(4 * N), pts = [];
        const [X0, Z0] = [m.x0, m.z0], LX = m.nx * m.passo, LZ = m.nz * m.passo;
        for (let i = 0; i < N; i++) {
          // metade perto da borda (|d| < 1 m), metade em qualquer lugar (e um pouco fora da caixa)
          let x, z, k = 0;
          do { x = X0 - 4 + (LX + 8) * rnd(); z = Z0 - 4 + (LZ + 8) * rnd(); k++; } while (i % 2 === 0 && k < 200 && Math.abs(S.distanciaNoChao(m, x, z)) > 1);
          const w = rnd() < 0.5 ? 0 : 0.3 * rnd();
          ent.set([x, z, w, 0], 4 * i); pts.push([x, z, w]);
        }
        tex('uEntrada', 0, () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 1, 0, gl.RGBA, gl.FLOAT, ent); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); });
        tex('uSombraMapa', 1, () => {
          gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, m.nx, m.nz, 0, gl.RED, gl.UNSIGNED_BYTE, m.dados);
          for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
        });
        const U = S.uniformsDaMascara(m);
        gl.uniform4f(gl.getUniformLocation(p, 'uSombraCaixa'), ...U.caixa);
        gl.uniform1f(gl.getUniformLocation(p, 'uSombraFaixa'), U.faixa);
        gl.uniform1f(gl.getUniformLocation(p, 'uSombraBorda'), U.borda);
        gl.uniform1f(gl.getUniformLocation(p, 'uSombraForca'), 1);
        const alvo = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, alvo); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 1, 0, gl.RGBA, gl.FLOAT, null);
        const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, alvo, 0);
        gl.viewport(0, 0, N, 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
        const out = new Float32Array(4 * N); gl.readPixels(0, 0, N, 1, gl.RGBA, gl.FLOAT, out);
        let dif = 0, nBorda = 0;
        pts.forEach(([x, z, w], i) => { const js = S.solNoChao(m, x, z, w); dif = Math.max(dif, Math.abs(js - out[4 * i])); if (js > 0.02 && js < 0.98) nBorda++; });
        return { dif, nBorda, N };
      });
      meta('16a Sombra do estádio: a leitura da máscara no shader de verdade (a bilinear da GPU e a borda) = solNoChao do JS',
        gpu.erro ?? `${gpu.N} pontos (${gpu.nBorda} na borda): maior diferença ${gpu.dif.toFixed(4)}`, '≤ 0,01', !gpu.erro && gpu.dif <= 0.01 && gpu.nBorda >= 200);
      // (b)–(e): no mesmo quadro, força 1 e 0
      const r = await A.pagina.evaluate(async () => {
        const g = window.__golaco, S = await import('./js/sombra-estadio.js'), m = g.sombraEstadio.estado.mascara;
        const k = m.k, est = g.sombraEstadio.estado;
        // o chão do campo que aparece: uma grade de 2 m, longe da borda da sombra (|d| > 1,5 m)
        const chao = { sol: [], som: [] };
        for (let x = -50; x <= 50; x += 2) for (let z = -32; z <= 32; z += 2) {
          const d = S.distanciaNoChao(m, x, z);
          if (Math.abs(d) > 1.5) (d > 0 ? chao.sol : chao.som).push([x, 0.02, z]);
        }
        // os jogadores: o peito (1,2 m) na sombra ou ao sol; a sombra do PRÓPRIO jogador no chão (o chão do raio pelo ombro, 1,3 m de
        // altura) e o chão do lado dela (1,5 m para o lado), os dois bem dentro da sombra do estádio
        const js = g.mundo.jogadores, peito = { sol: [], som: [] }, dupla = [];
        for (const j of js) {
          const s = S.solEm(m, j.x, 1.2, j.z);
          if (s > 0.98) peito.sol.push([j.x, 1.2, j.z]); else if (s < 0.02) peito.som.push([j.x, 1.2, j.z]);
          // (o chão do lado: 1,5 m para o lado de cá no MESMO x — a mesma faixa de corte, que muda com o x — e a ~0,95 m da linha
          // da sombra do corpo, fora dela)
          const sx = j.x + 1.3 * k[0], sz = j.z + 1.3 * k[1], rx = sx, rz = sz + 1.5;
          // longe dos outros jogadores (1,2 m), dentro da sombra do estádio (≤ −1 m)
          const livre = (x, z) => js.every(o => o === j || Math.hypot(o.x - x, o.z - z) > 1.2);
          if (S.distanciaNoChao(m, sx, sz) < -1 && S.distanciaNoChao(m, rx, rz) < -1 && livre(sx, sz) && livre(rx, rz) && Math.hypot(j.vx ?? 0, j.vz ?? 0) < 9) dupla.push([[sx, 0.02, sz], [rx, 0.02, rz]]);
        }
        const ler = pts => g.sombraEstadio.lerPontos(pts, 1).map(p => p.rgb);
        const lerTudo = () => ({ sol: ler(chao.sol), som: ler(chao.som), psol: ler(peito.sol), psom: ler(peito.som), dupla: dupla.map(par => ler(par)) });
        g.sombraEstadio.forcar(1); const com = lerTudo();
        g.sombraEstadio.forcar(0); const sem = lerTudo();
        g.sombraEstadio.forcar(null);
        // (e) de noite: a força da regra é 0 e o quadro é o da força 0
        g.definirHora('noite'); g.relogio.avancar(1000 / 60, { desenhar: false });
        const fNoite = g.sombraEstadio.estado.forca;
        const noiteRegra = ler(chao.som);
        g.sombraEstadio.forcar(0); const noite0 = ler(chao.som); g.sombraEstadio.forcar(null);
        g.definirHora('dia');
        return { com, sem, n: { sol: chao.sol.length, som: chao.som.length, psol: peito.sol.length, psom: peito.som.length, dupla: dupla.length }, fNoite, noiteRegra, noite0, ms: est.ms, sombra: est.sombra };
      });
      const L = c => (c ? 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] : NaN);
      const razoes = (a, b) => a.map((c, i) => (c && b[i] && L(b[i]) > 4 ? L(c) / L(b[i]) : NaN));
      const rSol = mediana(razoes(r.com.sol, r.sem.sol)), rSom = mediana(razoes(r.com.som, r.sem.som));
      const nSol = r.com.sol.filter(Boolean).length, nSom = r.com.som.filter(Boolean).length;
      meta('16b Sombra do estádio no gramado (Allianz Arena, TV do celular, o mesmo quadro com a força 1 ÷ 0): o chão na sombra escurece, o ao sol fica',
        `na sombra ${rSom.toFixed(3)} (${nSom} pontos); ao sol ${rSol.toFixed(3)} (${nSol} pontos); a máscara ${r.ms.toFixed(0)} ms, ${(100 * r.sombra).toFixed(0)}% da caixa`,
        'sombra ≤ 0,75 com ≥ 30 pontos; sol 0,98–1,02 com ≥ 30', nSom >= 30 && nSol >= 30 && rSom <= 0.75 && rSol >= 0.98 && rSol <= 1.02);
      const pSol = mediana(razoes(r.com.psol, r.sem.psol)), pSom = mediana(razoes(r.com.psom, r.sem.psom));
      meta('16c Os jogadores: o peito de quem está na sombra do estádio escurece, o de quem está ao sol fica',
        `na sombra ${pSom.toFixed(3)} (${r.n.psom}); ao sol ${pSol.toFixed(3)} (${r.n.psol})`, 'sombra ≤ 0,85 com ≥ 2; sol 0,97–1,03 com ≥ 2',
        r.n.psom >= 2 && r.n.psol >= 2 && pSom <= 0.85 && pSol >= 0.97 && pSol <= 1.03);
      const dCom = mediana(r.com.dupla.map(([a, b]) => (a && b && L(b) > 4 ? L(a) / L(b) : NaN))), dSem = mediana(r.sem.dupla.map(([a, b]) => (a && b && L(b) > 4 ? L(a) / L(b) : NaN)));
      meta('16d A sombra do jogador DENTRO da sombra do estádio não escurece de novo (o chão dela ÷ o chão ao lado); sem a do estádio ela aparece',
        `com a do estádio ${dCom.toFixed(3)}; sem ${dSem.toFixed(3)} (${r.n.dupla} jogadores)`, 'com ≥ 0,94; sem ≤ 0,85; ≥ 2 jogadores',
        r.n.dupla >= 2 && dCom >= 0.94 && dSem <= 0.85);
      const difNoite = Math.max(0, ...r.noiteRegra.map((c, i) => (c && r.noite0[i] ? Math.max(...c.map((v, k) => Math.abs(v - r.noite0[i][k]))) : 0)));
      meta('16e De noite (refletores) nada: a força da regra é 0 e o quadro é o da força 0', `força ${r.fNoite}; maior diferença ${difNoite.toFixed(2)}`, '0; ≤ 0,5', r.fNoite === 0 && difNoite <= 0.5);
      meta('16 Sem erro no console (Allianz Arena)', A.erros.length ? A.erros.slice(0, 3).join(' | ') : '0', '0', A.erros.length === 0);
    } finally { await A.navegador.close(); }

    // ------------------------------------------------------------------ (f) o Estádio Golaço: o painel da torre, as fatias, o custo
    const B = await pagina(null, '&sombra=fatias');
    const C = await pagina(null, '&sombra=0');
    try {
      if (!B.tem) throw new Error('a página não tem a sombra do estádio (__golaco.sombraEstadio)');
      const rb = await B.pagina.evaluate(async () => {
        const g = window.__golaco, S = await import('./js/sombra-estadio.js'), m = g.sombraEstadio.estado.mascara, est = g.sombraEstadio.estado;
        // a câmera no canto −x de cá, olhando o gramado da sombra do painel (a máscara diz onde)
        const dentro = [], fora = [];
        for (let x = -58; x <= -44; x += 0.5) for (let z = 20; z <= 34; z += 0.5) {
          const d = S.distanciaNoChao(m, x, z);
          if (d < -0.6) dentro.push([x, 0.02, z]); else if (d > 1.5 && d < 4) fora.push([x, 0.02, z]);
        }
        g.cameraLivre({ de: [-38, 16, 48], para: [-51, 0, 27], fov: 50 });
        g.sombraEstadio.forcar(1); const c1 = g.sombraEstadio.lerPontos([...dentro, ...fora], 1).map(p => p.rgb);
        g.sombraEstadio.forcar(0); const c0 = g.sombraEstadio.lerPontos([...dentro, ...fora], 1).map(p => p.rgb);
        g.sombraEstadio.forcar(null);
        g.cameraLivre(null);
        g.desenhar();
        const e = g.estado();
        // o custo do desenho (informativo: o SwiftShader é a CPU): 30 quadros da TV
        const t0 = performance.now(); for (let i = 0; i < 30; i++) g.desenhar(); const ms = (performance.now() - t0) / 30;
        return { nd: dentro.length, c1, c0, chamadas: e.desenhoChamadas, tri: e.desenhoTriangulos, texturas: e.texturas, ms, pronta: est.pronta, fatias: est.fatias, maior: est.maiorFatia, calc: est.ms };
      });
      const rc = await C.pagina.evaluate(() => {
        const g = window.__golaco; g.desenhar();
        const e = g.estado(), est = g.sombraEstadio?.estado;
        const t0 = performance.now(); for (let i = 0; i < 30; i++) g.desenhar(); const ms = (performance.now() - t0) / 30;
        return { chamadas: e.desenhoChamadas, tri: e.desenhoTriangulos, texturas: e.texturas, ms, ligada: est?.ligada };
      });
      const L = c => (c ? 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] : NaN);
      const rr = rb.c1.map((c, i) => (c && rb.c0[i] && L(rb.c0[i]) > 4 ? L(c) / L(rb.c0[i]) : NaN));
      const rDentro = mediana(rr.slice(0, rb.nd)), rFora = mediana(rr.slice(rb.nd));
      meta('16f Estádio Golaço: a sombra do painel da torre do canto −x de cá no gramado (força 1 ÷ 0)', `dentro ${rDentro.toFixed(3)} (${rb.nd} pontos); fora ${rFora.toFixed(3)}`, 'dentro ≤ 0,8 com ≥ 20; fora 0,98–1,02', rb.nd >= 20 && rDentro <= 0.8 && rFora >= 0.98 && rFora <= 1.02);
      meta('16g A máscara em fatias no tempo ocioso (?sombra=fatias: o padrão sem webdriver): pronta, e a maior fatia', `pronta ${rb.pronta}; ${rb.fatias} fatias, a maior ${rb.maior.toFixed(1)} ms; ${rb.calc.toFixed(0)} ms do pedido ao fim`, 'pronta; ≤ 150 ms', rb.pronta && rb.maior <= 150);
      meta('16h O custo: as mesmas chamadas de desenho e triângulos que com ?sombra=0 (a TV do celular); +1 textura (a máscara)',
        `chamadas ${rc.chamadas} → ${rb.chamadas}; triângulos ${rc.tri} → ${rb.tri}; texturas ${rc.texturas} → ${rb.texturas}; o quadro no SwiftShader ${rc.ms.toFixed(1)} → ${rb.ms.toFixed(1)} ms (informativo); ?sombra=0 desliga: ${rc.ligada === false}`,
        'iguais; iguais; +1', rb.chamadas === rc.chamadas && rb.tri === rc.tri && rb.texturas === rc.texturas + 1 && rc.ligada === false);
      meta('16 Sem erro no console (Golaço, com e sem a sombra)', [...B.erros, ...C.erros].length ? [...B.erros, ...C.erros].slice(0, 3).join(' | ') : '0', '0', B.erros.length + C.erros.length === 0);
    } finally { await B.navegador.close(); await C.navegador.close(); }
  } catch (e) {
    meta('16 Execução (sombra do estádio)', e.message, 'sem exceção', false);
  }
}
// ------------------------------------------------------------------------------------------------------------------
// 17) os FOTÓGRAFOS atrás do gol (item 48): ver o cabeçalho
if (!SO_GOL && !SO_SOMBRA && !SO_FORRO) {
  // abre o celular Média (dia ou noite), parado, com os módulos sob demanda; extra: parâmetros a mais
  async function paginaFot(hora, extra = '') {
    const ab = await abrir({ largura: 844, altura: 390, dpr: 2, toque: true });
    const pedidos = [];
    ab.contexto.on('request', r => pedidos.push(r.url()));
    await ab.pagina.goto(`${srv.url}?q=media&toque=1&semente=7&hora=${hora}&replay=0&comemoracao=0&prejogo=0${extra}`, { waitUntil: 'load' });
    await ab.pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto && (window.__golaco.sobDemanda?.ja() ?? true), null, { timeout: 120000 });
    // o impostor da torcida assado (em fatias ociosas, ~4–6 s depois do pronto): assado entre as duas capturas de uma comparação
    // (com × sem os fotógrafos, com × sem o flash), a torcida inteira muda de desenho e a diferença deixa de ser deles
    await ab.pagina.waitForFunction(() => { const i = window.__golaco.estadio?.impostor; return !i || i.pronto || i.falhou; }, null, { timeout: 90000, polling: 100 }).catch(() => {});
    await ab.pagina.evaluate(() => { const g = window.__golaco; g.relogio.usarManual(true); for (let i = 0; i < 30; i++) g.relogio.avancar(1000 / 60, { desenhar: false }); g.desenhar(); });
    return { ...ab, pedidos };
  }
  const PERTO = { de: [55.5, 1.5, 12.5], para: [59.6, 0.9, 9.5], fov: 45 }, LONGE = { de: [38.5, 13.04, 48.76], para: [46, 0, 5], fov: 26 };
  const PERTO_GOL = { alvo: { x: 45, y: 0.11, z: 4 }, comemora: 0, prejogo: false };
  try {
    const A = await paginaFot('dia');
    try {
      const r = await A.pagina.evaluate(async ([PERTO, LONGE, PERTO_GOL]) => {
        const g = window.__golaco, Fo = g.estadio.fotografos;
        if (!Fo) return { erro: 'sem __golaco.estadio.fotografos' };
        const o = {}, est = () => g.estado();
        // (b) a TV da saída
        Fo.obj.mostrar(true); g.desenhar();
        const tv1 = est(), infoTv = Fo.obj.info;
        Fo.obj.mostrar(false); g.desenhar(); const tv0 = est(); Fo.obj.mostrar(true);
        o.tv = { n: Fo.info.n, desenhados: infoTv.desenhados.length, cham: tv1.desenhoChamadas - tv0.desenhoChamadas };
        // (c) de perto, com a bola perto do gol (a câmera no olho)
        Fo.obj.mirar(PERTO_GOL);
        g.cameraLivre(PERTO); g.desenhar(); g.desenhar();
        const p1 = est(), ip = Fo.obj.info;
        Fo.obj.mostrar(false); g.desenhar(); const p0 = est(); Fo.obj.mostrar(true); g.desenhar();
        o.perto = { perto: ip.perto, longe: ip.longe, cham: p1.desenhoChamadas - p0.desenhoChamadas, tri: p1.desenhoTriangulos - p0.desenhoTriangulos, triInfo: ip.triangulos, brilhos: ip.brilhos };
        // (d) os vértices da malha = a conta do JS (os mesmos quadros e o mesmo estado)
        const D = await import('./js/render/fotografos-dados.js');
        const V = Fo.vertices, L = Fo.lista, E = Fo.estado, Q = D.criarQuadros();
        let nv = 0, dif = 0;
        for (let k = 0; k < ip.desenhados.length; k++) {
          const i = ip.desenhados[k], M = D.modeloFotografo(L[i], ip.niveis[k]);
          const pos = new Float64Array(M.nv * 3), nrm = new Float64Array(M.nv * 3);
          D.quadrosFotografo(L[i], E.y[i], E.q[i], E.e[i], Q); D.montarFotografo(M, Q, pos, nrm, 0);
          for (let j = 0; j < M.nv * 3; j++) dif = Math.max(dif, Math.abs(pos[j] - V.pos[nv * 3 + j]));
          nv += M.nv;
        }
        o.vert = { nv, dif, ergueram: ip.desenhados.filter(i => E.e[i] >= 0.999).length };
        // (e) de longe: a LOD baixa
        g.cameraLivre(LONGE); g.desenhar(); g.desenhar();
        const il = Fo.obj.info;
        o.longe = { perto: il.perto, longe: il.longe, tri: il.triangulos };
        // (f, dia) sem o flash forçado, nenhum brilho de dia
        g.cameraLivre(PERTO); g.desenhar();
        o.diaBrilhos = Fo.obj.info.brilhos;
        g.cameraLivre(null);
        return o;
      }, [PERTO, LONGE, PERTO_GOL]);
      if (r.erro) throw new Error(r.erro);
      meta('17a Os fotógrafos chegam sob demanda: 20 na Média', `${r.tv.n}`, '20', r.tv.n === 20);
      meta('17b Na TV da saída nenhum fotógrafo desenhado: +0 chamadas (o quadro do jogo de sempre)', `${r.tv.desenhados} desenhados; +${r.tv.cham} chamadas`, '0; +0', r.tv.desenhados === 0 && r.tv.cham === 0);
      meta('17c De perto (atrás das placas do fundo, a bola perto do gol): desenhados de perto, +1 chamada, os triângulos da malha = os do modelo, a câmera no olho',
        `${r.perto.perto} de perto e ${r.perto.longe} de longe; +${r.perto.cham} chamada; +${r.perto.tri} triângulos (a malha: ${r.perto.triInfo}); ${r.vert.ergueram} com a câmera no olho`,
        '≥ 3; +1; iguais; todos', r.perto.perto >= 3 && r.perto.cham === 1 && r.perto.tri === r.perto.triInfo && r.vert.ergueram === r.perto.perto + r.perto.longe);
      meta('17d Os vértices da malha = a conta do JS (fotografos-dados.js montarFotografo, o mesmo estado)', `${r.vert.nv} vértices; diferença até ${(r.vert.dif * 1000).toFixed(3)} mm`, '≤ 0,05 mm', r.vert.nv > 0 && r.vert.dif <= 5e-5);
      meta('17e De longe (a TV perto do gol): a LOD baixa, 30 triângulos cada', `${r.longe.perto} de perto, ${r.longe.longe} de longe; ${r.longe.tri} triângulos`, '0; ≥ 3; 30 × de longe', r.longe.perto === 0 && r.longe.longe >= 3 && r.longe.tri === 30 * r.longe.longe);
      // (c) os pixels: com × sem os fotógrafos no mesmo quadro de perto
      // (a tela inteira e a caixa deles na tela — os vértices da malha projetados: o que muda com × sem eles fica dentro dela)
      const caixa = await A.pagina.evaluate(p => {
        const g = window.__golaco;
        // (8 quadros: o 3D de perto das cadeiras entra alguns quadros depois do corte, como no 17f)
        g.cameraLivre(p); g.estadio.fotografos.obj.mostrar(true); for (let k = 0; k < 8; k++) g.desenhar();
        const W = g.estadio.fotografos.vertices;
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (let k = 0; k < W.n; k++) {
          const v = W.idx[k], t = g.naTela(W.pos[3 * v], W.pos[3 * v + 1], W.pos[3 * v + 2]);
          if (t.atras) continue;
          x0 = Math.min(x0, t.x); x1 = Math.max(x1, t.x); y0 = Math.min(y0, t.y); y1 = Math.max(y1, t.y);
        }
        x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(844, x1); y1 = Math.min(390, y1);
        return x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
      }, PERTO);
      const com = await A.pagina.screenshot({ timeout: 120000 });
      await A.pagina.evaluate(() => { const g = window.__golaco; g.estadio.fotografos.obj.mostrar(false); g.desenhar(); });
      const sem = await A.pagina.screenshot({ timeout: 120000 });
      await A.pagina.evaluate(() => { const g = window.__golaco; g.estadio.fotografos.obj.mostrar(true); g.cameraLivre(null); });
      const frTela = await diferenca(A.contexto, com, sem, { x: 0, y: 0, w: 844, h: 390, larguraCss: 844, fracao: true });
      const frCaixa = caixa ? await diferenca(A.contexto, com, sem, { ...caixa, larguraCss: 844, fracao: true }) : NaN;
      const dentro = caixa && frTela > 0 ? (frCaixa * caixa.w * caixa.h) / (frTela * 844 * 390) : 0;
      meta('17c Os fotógrafos aparecem de perto (pixels que mudam com × sem eles, no mesmo quadro) e só onde eles estão (a caixa deles na tela)',
        `${(frTela * 100).toFixed(2)}% da tela; ${f2(Math.min(1, dentro) * 100)}% deles dentro da caixa (${caixa ? `${Math.round(caixa.w)} × ${Math.round(caixa.h)} px` : 'nenhuma'})`,
        '≥ 1%; ≥ 90%', frTela >= 0.01 && dentro >= 0.9);
      meta('17f De dia, sem o flash forçado, nenhum brilho', `${r.diaBrilhos}`, '0', r.diaBrilhos === 0);
      // (g) a partida IA × IA ao vivo na TV: ≤ +2 chamadas com × sem e a câmera sobe com a bola perto do gol
      const vivo = await A.pagina.evaluate(async () => {
        const g = window.__golaco, Fo = g.estadio.fotografos;
        let pior = 0, desenhados = 0, sobe = 0, perto = 0;
        for (let k = 0; k < 20; k++) {
          for (let i = 0; i < 300; i++) g.relogio.avancar(1000 / 60, { desenhar: i % 30 === 0 });
          Fo.obj.mostrar(true); g.desenhar(); const a = g.estado().desenhoChamadas, inf = Fo.obj.info;
          Fo.obj.mostrar(false); g.desenhar(); const b = g.estado().desenhoChamadas; Fo.obj.mostrar(true);
          pior = Math.max(pior, a - b); desenhados += inf.desenhados.length;
          // a bola perto de um gol (a menos de 20 m do meio dele): os dessa ponta com a câmera no olho
          const bp = g.render.bola, L = Fo.lista, E = Fo.estado;
          for (const s of [1, -1]) if (Math.hypot(bp.x - s * 52.5, bp.z) < 20) { perto++; if (L.every((f, i) => f.lado !== s || E.e[i] > 0.5)) sobe++; }
        }
        return { pior, desenhados, sobe, perto };
      });
      meta('17g Na partida ao vivo (a TV, 20 instantes): ≤ +2 chamadas; com a bola a < 20 m de um gol, os dessa ponta com a câmera erguida',
        `pior +${vivo.pior}; ${vivo.desenhados} desenhados no total; ${vivo.sobe} de ${vivo.perto} instantes perto do gol`, '≤ +2; todos', vivo.pior <= 2 && vivo.sobe === vivo.perto);
      meta('17 Sem erro no console (dia)', A.erros.length ? A.erros.slice(0, 3).join(' | ') : '0', '0', A.erros.length === 0);
    } finally { await A.navegador.close(); }
    // (f) de noite: o flash forçado (a câmera de perto já assentada: o 3D de perto das cadeiras entra alguns quadros depois do corte)
    const B = await paginaFot('noite');
    try {
      const r = await B.pagina.evaluate(async ([PERTO, PERTO_GOL]) => {
        const g = window.__golaco, Fo = g.estadio.fotografos, D = await import('./js/render/fotografos-dados.js');
        Fo.obj.mirar(PERTO_GOL);
        g.cameraLivre(PERTO);
        for (let k = 0; k < 8; k++) g.desenhar();
        Fo.obj.acender(1); g.desenhar(); g.desenhar();
        const c1 = g.estado().desenhoChamadas, b1 = Fo.obj.info.brilhos;
        Fo.obj.acender(0); g.desenhar(); g.desenhar();
        const c0 = g.estado().desenhoChamadas, b0 = Fo.obj.info.brilhos;
        // a região dos pontos do flash na tela (os desenhados que têm flash)
        const L = Fo.lista, E = Fo.estado, Q = D.criarQuadros();
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (const i of Fo.obj.info.desenhados) {
          if (!L[i].temFlash) continue;
          D.quadrosFotografo(L[i], E.y[i], E.q[i], E.e[i], Q);
          const p = D.pontoFlash(Q), t = g.naTela(p[0], p[1], p[2]);
          if (t.atras) continue;
          x0 = Math.min(x0, t.x); x1 = Math.max(x1, t.x); y0 = Math.min(y0, t.y); y1 = Math.max(y1, t.y);
        }
        Fo.obj.acender(1); g.desenhar(); g.desenhar();
        const reg = { x: Math.max(0, x0 - 5), y: Math.max(0, y0 - 5), w: Math.min(844, x1 + 5) - Math.max(0, x0 - 5), h: Math.min(390, y1 + 5) - Math.max(0, y0 - 5) };
        return { c1, b1, c0, b0, reg };
      }, [PERTO, PERTO_GOL]);
      const com = await B.pagina.screenshot({ timeout: 120000 });
      await B.pagina.evaluate(() => { const g = window.__golaco; g.estadio.fotografos.obj.acender(0); g.desenhar(); g.desenhar(); });
      const sem = await B.pagina.screenshot({ timeout: 120000 });
      await B.pagina.evaluate(() => { const g = window.__golaco; g.estadio.fotografos.obj.acender(null); g.cameraLivre(null); });
      const dl = r.reg.w > 0 && r.reg.h > 0 ? await diferenca(B.contexto, com, sem, { ...r.reg, larguraCss: 844 }) : NaN;
      meta('17f De noite, o flash (forçado): o brilho entra (+1 chamada só com ele) e o ponto do flash clareia', `${r.b1} brilhos (${r.b0} sem); chamadas ${r.c0} → ${r.c1}; a região do flash (${Math.round(r.reg.w)} × ${Math.round(r.reg.h)} px) muda ${f2(dl)} de 255 em média`,
        '≥ 1 (0); +1; ≥ 25', r.b1 >= 1 && r.b0 === 0 && r.c1 - r.c0 === 1 && dl >= 25);
      meta('17 Sem erro no console (noite)', B.erros.length ? B.erros.slice(0, 3).join(' | ') : '0', '0', B.erros.length === 0);
    } finally { await B.navegador.close(); }
    // (h) ?fotografos=0: nada baixa
    const C = await paginaFot('dia', '&fotografos=0');
    try {
      const r = await C.pagina.evaluate(() => ({ tem: !!window.__golaco.estadio.fotografos, ok: window.__golaco.sobDemanda.estado.fotografos }));
      const baixou = C.pedidos.filter(u => /\/render\/fotografos/.test(u));
      meta('17h ?fotografos=0: nenhum fotógrafo e nada baixado', `${r.tem ? 'TEM' : 'nenhum'}; ${baixou.length} pedidos`, 'nenhum; 0', !r.tem && baixou.length === 0 && C.erros.length === 0);
    } finally { await C.navegador.close(); }
  } catch (e) {
    meta('17 Execução (fotógrafos)', e.message, 'sem exceção', false);
  }
}
// ------------------------------------------------------------------------------------------------------------------
// 18) o FORRO da cobertura das plantas genéricas: ver o cabeçalho
if (!SO_GOL && !SO_SOMBRA && !SO_FOT) {
  try {
    const { PED_A } = await import(new URL('./lib/pedidos-tm.mjs', import.meta.url).href);
    const ab = await abrir({ largura: 844, altura: 390, dpr: 1, toque: true });
    try {
      await ab.contexto.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch (_) { /* nada */ } }, ['tm3d:pedido:forro', JSON.stringify({ ...PED_A, id: 'forro', edicao: 'pro', home: { ...PED_A.home, stadium: 'Amex Stadium' } })]);
      await ab.pagina.goto(`${srv.url}?tm=forro&prejogo=1&semente=7&q=media&hora=dia&toque=1&replay=0&comemoracao=0`, { waitUntil: 'load' });
      await ab.pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto && (window.__golaco.sobDemanda?.ja() ?? true), null, { timeout: 180000 });
      const r = await ab.pagina.evaluate(async () => {
        const g = window.__golaco, id = g.identidade;
        g.relogio.usarManual(true); g.relogio.avancar(16); g.relogio.avancar(16);
        if (!g.prejogo) return { erro: 'sem pré-jogo' };
        g.prejogo.comecar(); g.relogio.avancar(16);
        const pl = g.prejogo.planos.find(p => p.id === 'dentro');
        if (!pl) return { erro: 'sem o plano dentro' };
        g.prejogo.irPara(pl.t0 + (pl.t1 - pl.t0) * 0.6); g.relogio.avancar(16); g.relogio.avancar(16);
        let M;
        try { M = await import('./js/render/estadio-generico.js'); } catch (_) { M = null; }
        if (!M || !M.FORRO) return { erro: 'render/estadio-generico.js sem o FORRO', forma: id?.forma3d?.planta?.familia ?? null };
        const cv = document.querySelector('canvas'), gl = cv.getContext('webgl2');
        const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
        const ler = v => { M.FORRO.uNeutro.value = v; g.desenhar(); const b = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, b); return { b, cham: g.estado().desenhoChamadas }; };
        const com = ler(1), sem = ler(0), com2 = ler(1);
        M.FORRO.uNeutro.value = 1;
        let n = 0, igual12 = true, eCom = 0, eSem = 0, lCom = 0, lSem = 0;
        const lum = (b, i) => 0.2126 * b[i] + 0.7152 * b[i + 1] + 0.0722 * b[i + 2];
        const exc = (b, i) => b[i + 1] - (b[i] + b[i + 2]) / 2;
        for (let i = 0; i < com.b.length; i += 4) {
          if (com.b[i] !== com2.b[i] || com.b[i + 1] !== com2.b[i + 1] || com.b[i + 2] !== com2.b[i + 2]) igual12 = false;
          const d = Math.abs(com.b[i] - sem.b[i]) + Math.abs(com.b[i + 1] - sem.b[i + 1]) + Math.abs(com.b[i + 2] - sem.b[i + 2]);
          if (d < 4) continue;
          n++; eCom += exc(com.b, i); eSem += exc(sem.b, i); lCom += lum(com.b, i); lSem += lum(sem.b, i);
        }
        return { forma: id?.forma3d?.planta?.familia ?? null, frac: n / (W * H), eCom: eCom / Math.max(1, n), eSem: eSem / Math.max(1, n), rLum: lCom / Math.max(1, lSem), igual12, cham: [com.cham, sem.cham] };
      });
      if (r.erro) {
        meta('18 O forro da cobertura (render/estadio-generico.js FORRO)', r.erro, 'existe', false);
      } else {
        meta('18a Amex (planta genérica), plano de dentro: o forro (os pixels que mudam) e o verde dele antes → com o forro neutro', `forma ${r.forma}; ${(100 * r.frac).toFixed(1)}% da tela; excesso de verde ${r.eSem.toFixed(1)} → ${r.eCom.toFixed(1)}`, '≥ 2%; ≥ 6 → ≤ 2', r.forma && r.frac >= 0.02 && r.eSem >= 6 && r.eCom <= 2);
        meta('18b O brilho do forro igual (a luz de baixo vira cinza com a mesma luminância); o mesmo quadro desenhado 2× igual', `brilho com ÷ sem ${r.rLum.toFixed(3)}; repetido ${r.igual12 ? 'igual' : 'diferente'}`, '0,9–1,1; igual', r.rLum >= 0.9 && r.rLum <= 1.1 && r.igual12);
        meta('18c As mesmas chamadas de desenho com e sem', `${r.cham[0]} e ${r.cham[1]}`, 'iguais', r.cham[0] === r.cham[1]);
      }
      meta('18 Sem erro no console (o forro)', ab.erros.length ? ab.erros.slice(0, 3).join(' | ') : '0', '0', ab.erros.length === 0);
    } finally { await ab.navegador.close(); }
  } catch (e) {
    meta('18 Execução (o forro)', e.message, 'sem exceção', false);
  }
}
await srv.fechar();

const larg = Math.max(...res.map(r => r.nome.length));
for (const r of res) console.log(`${r.ok ? 'PASSOU  ' : 'REPROVOU'}  ${r.nome.padEnd(larg)}  ${r.medido}   (alvo: ${r.alvo})`);
const ok = res.length > 0 && res.every(r => r.ok);
console.log(ok ? '\nteste-estadio: PASSOU' : '\nteste-estadio: REPROVOU');
process.exit(ok ? 0 : 1);
