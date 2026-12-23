// Teste de carga da página (navegador, PC 1280×720):
//   1) carrega sem erro no console;
//   2) o canvas não está vazio (print sem o HUD: variação de cor e gramado verde);
//   3) download inicial (nosso servidor + CDN) ≤ 4 MB, com folga ≥ 400 KB (FOLGA_MIN), numa página como a de QUEM JOGA
//      (navigator.webdriver falso; sem a tela antes do jogo nem o pré-jogo, como sempre se mediu: com eles, o E16 do
//      teste-prepartida-tela), e o código que não desenha o 1º quadro fora dele (SOB_DEMANDA_ARQ: o replay, o "Editar time", as
//      cenas das paradas, a comemoração, a substituição e o pré-jogo chegam por import() depois — main.js carregarSobDemanda); a
//      interface dos testes (js/api-testes.js) nunca baixada por ela, e a conta da sombra do estádio só depois do pronto; no fim (na
//      página dos testes), a pré-carga ociosa (sem gesto nenhum) trouxe tudo sem erro;
//   4) laço de passo fixo: 1 s de relógio manual a 60, 120 e 144 Hz = 60 passos;
//   5) determinismo Node = Chromium: 600 passos com o MESMO roteiro de entradas (correr,
//      modificador, pedalada, passe, chute, marcador e máquina de passes) no treino de ataque
//      (modo explícito: a página abre na partida) dão o mesmo hashMundo nos dois; o mesmo na
//      PARTIDA 11×11 (Etapa 3): 600 passos com uma edição do time no meio (troca de vaga, tática e
//      uma substituição, que entra no intervalo de um tempo curto) e a troca de lado; e a matemática
//      determinística (js/matdet.js) dá os mesmos bits nos dois motores;
//   6) interpolação: a 144 Hz o jogador desenhado anda a passos regulares (sem o "anda, para,
//      anda" de quem desenha só o último passo de simulação) — modo condução;
//   7) câmera sem tremor a 144 Hz (posição lisa, sem vai-e-volta) conduzindo em curva — modo
//      condução (sem adversário para roubar a bola no meio da medida).
// Saída com PASSOU/REPROVOU e código de saída 1 se reprovar.
//   node tools/teste-carga.mjs [--url http://...] [--raiz <pasta do jogo>] [--semente N]
//   (sem --url sobe o servidor da pasta; --raiz mede outra cópia, ex.: a base, com a lógica dela)
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { servidor, abrir, RAIZ } from './lib/navegador.mjs';

const LIMITE_BYTES = 4 * 1024 * 1024;
// folga mínima até os 4 MB (código novo cabe sem estourar a meta) e o que NÃO pode estar no download inicial (sob demanda: main.js
// SOB). (item 152) A folga era 120,9 KB, no piso de 120, e nada novo cabia no 1º quadro; com a comemoração, a substituição, o pré-jogo,
// as cadeiras 3D e a interface dos testes fora da carga ela foi a ~480, e o piso a 400: os ~80 KB são das próximas mudanças. Reprovou?
// Primeiro procurar o que a mudança pôs no 1º quadro sem precisar; o piso só desce dito no PR
const FOLGA_MIN = 400 * 1024;
// (as cenas das paradas, 22/10: a cena do cartão, os atores e as constantes dela, o cartão 3D e a tela das tarjas com o CSS;
// o guardador de lances do intervalo e do fim; a cena do fim de tempo — o intervalo. A súmula, js/sumula.js, entrou no
// download inicial com a cena do intervalo: ela lê cada passo da partida desde o 1º — PLANO-CENAS.md R4)
const SOB_DEMANDA_ARQ = ['js/render/replay.js', 'js/render/replay-roteiro.js', 'js/render/replay-olhos.js', 'js/render/replay-saot.js', 'js/editor-time.js', 'css/editor.css',
  'js/cena-cartao.js', 'js/cena-atores.js', 'js/cenas-config.js', 'js/render/cartao3d.js', 'js/cenas-tela.js', 'css/cenas.css', 'js/render/lances-guarda.js',
  'js/cena-fim.js',
  // (item 152) a comemoração do gol, os cortes dela e o cartão do autor (main.js SOB.gol), a cena de substituição e a placa (SOB.subst)
  'js/comemoracao.js', 'js/comemoracao-cortes.js', 'js/autor-cartao.js', 'js/substituicao.js', 'js/render/placa-subst.js',
  // (item 152) o pré-jogo (SOB.prejogo): na carga só com ele ligado (nesta página, desligado); a escalação é a do último bloco dele
  'js/render/prejogo.js', 'js/cortejo.js', 'js/prejogo-roteiro.js', 'js/prejogo-tela.js', 'js/escalacao-tela.js', 'js/campinho.js', 'js/letra-cond.js',
  'js/render/estadio-fora.js',
  // (item 105) a carta do TM (a raridade e o busto): com o Editar time e com a tela antes do jogo
  'js/carta-tm.js',
  // as cadeiras 3D de perto (item 69: a câmera de TV nunca chega perto da arquibancada) e o torcedor 3D que senta nelas
  // (PR 2: o módulo chega junto das cadeiras; o modelo com a textura de animação, depois dele — fora da qualidade Baixa)
  // (item 152: com elas, a escolha dos blocos e a cadeira, cadeiras-dados.js, e a grade em volta de um anel, cadeiras-anel.js)
  'js/render/cadeiras3d.js', 'js/render/cadeiras-dados.js', 'js/render/cadeiras-anel.js', 'js/render/torcedor3d.js', 'js/render/torcedor-dados.js',
  // o impostor octaédrico da torcida (item 69, PR 3): chega com as cadeiras 3D e assa quando o modelo do torcedor chega
  'js/render/impostor.js', 'js/render/impostor-dados.js',
  // a pausa do item 58: o cartão do meu time e as Estatísticas (a lista da pausa é do 1º quadro: abre no 1º Esc); a câmera de
  // bastidores dela (item 95: até chegar, a TV parada)
  'js/pausa-tela.js', 'css/pausa.css', 'js/render/bastidores.js',
  // o mocap da locomoção (Etapa 5.3: a camada e os ciclos capturados; até chegarem, a pose do jogo), os clipes das cenas (5.3c:
  // chegam juntos) e as contas da pose estendida (5.3d: com o mocap e o corpo humano; as constantes, js/pose-estendida.js, são do
  // 1º quadro — o main.js aloca as poses com elas)
  'js/mocap.js', 'assets/mocap/locomocao.js', 'assets/mocap/cenas.js', 'js/pose-estendida-contas.js',
  // o físico de cada jogador (a altura e a largura pelo look do TM ou pelo sorteio da posição; até chegar, o corpo de hoje, e
  // chegando entra numa rampa)
  'js/render/fisico.js',
  // os fotógrafos atrás do gol (item 48: a TV do 1º quadro, a saída no meio-campo, não chega neles; até chegarem, nenhum)
  'js/render/fotografos.js', 'js/render/fotografos-dados.js'];
// a fonte da cara do TM na pausa sem ?tm (item 58): só com a pausa na tela ou pela pré-carga dela (main.js SOB.pausa) — nunca no
// download inicial sem ?tm (com ?tm o tm.css a usa desde o 1º quadro)
const FONTES_PAUSA = ['assets/tm/fontes/inter-var.woff2'];
// a TM Cond do sistema tipográfico (item 125; o --f-disp do estilo.css: títulos, itens, nomes, números) — sem ?tm, como a da pausa:
// só pela pré-carga ociosa (main.js fontesPausa) ou com uma tela que a use; nunca no download inicial. MUDOU DE PROPÓSITO no item
// 125: antes ela estava no SO_COM_TELA ("nunca com webdriver, nem na pré-carga") — agora a pausa, as cenas e o cartão do autor
// também a usam e a pré-carga a traz. O latin-ext só com um nome em č/ł/ğ: nunca no inicial nem na pré-carga
const FONTES_DISP = ['assets/tm/fontes/tmcond-600-latin.woff2', 'assets/tm/fontes/tmcond-800-latin.woff2'];
const FONTES_DISP_EXT = ['assets/tm/fontes/tmcond-600-latin-ext.woff2', 'assets/tm/fontes/tmcond-800-latin-ext.woff2'];
// o que é baixado só DEPOIS de um módulo sob demanda chegar (nunca no download inicial; pedido depois da pré-carga)
const SOB_DEMANDA_DEPOIS = ['assets/torcedor/torcedor.bin'];
// só do estádio real da edição pro do Total Match (render/identidade-pagina.js por import()): nunca no download inicial
// e sem pré-carga (a página sem ?tm não os pede nunca)
const SO_TM_PRO_ARQ = ['js/estadio-planta.js', 'js/render/estadio-real.js', 'js/render/fachada-estilos.js'];
// só do TM (item 31: as fotos dos jogadores da edição pro, main.js agendarFotosTM por import() depois do pronto): nunca no download
// inicial e sem pré-carga (a página sem ?tm não o pede nunca)
// (02/12) o Estádio Total Match (render/identidade-pagina.js por import(), só com ?tm e o estádio do TM): a planta genérica e o
// desenho dela, a forma e o desenho do TM e a marca grande (item 136: a marca em WebP, com o PNG de reserva; o símbolo também)
const SO_TM_ARQ = ['js/tm-fotos.js', 'js/estadio-tm.js', 'js/render/estadio-tm.js', 'js/estadio-generico.js', 'js/render/estadio-generico.js', 'js/render/bandeiras-lente.js', 'assets/tm/logo.png',
  'assets/tm/logo.webp', 'assets/tm/simbolo.png', 'assets/tm/simbolo.webp'];
// a bola parada no estilo FIFA (render/bola-parada.js e o plano da câmera, render/plano-bola-parada.js do item 66): chega na
// 1ª bola parada da partida (main.js carregarBP), sem pré-carga — nunca no download inicial
const SO_BOLA_PARADA_ARQ = ['js/render/bola-parada.js', 'js/render/plano-bola-parada.js'];
// a tela antes do jogo (item 64): só com ela ligada (import() no topo do iniciar(); nunca com webdriver — este teste —, nem na
// pré-carga ociosa): o módulo DOM, as contas, o CSS e o padrão das abas (a TM Cond saiu daqui no item 125: FONTES_DISP)
const SO_COM_TELA = ['js/prepartida.js', 'js/prepartida-tela.js', 'css/prepartida.css', 'assets/tm/cartas-triangulos.svg'];
// só com o painel de quadros (item 45, PLANO-GRAFICOS.md passo 6: F3, ?qps=1, ?perf=1 ou o __golaco.perf()): o medidor chega por
// import() quando o painel aparece — nunca no download inicial e sem pré-carga (esta página abre sem o painel: nunca pedido). A
// lista mora aqui, não no SOB_DEMANDA do config.js (que é do fecho do hash)
const SO_COM_PAINEL = ['js/render/medidor-quadros.js'];
// só com o corpo humano (?corpo=humano ou a edição pro do TM; render/jogador3d.js por import()): o corpo, o esqueleto e os
// cabelos 3D (Etapa 5: a biblioteca de penteados e o atlas) — nunca no download inicial e sem pré-carga (esta página abre com
// o manequim: nunca pedidos)
const SO_CORPO_HUMANO = ['js/render/humano3d.js', 'js/render/esqueleto.js', 'js/render/corpo-dados.js', 'js/render/lod-humano.js', 'js/render/cabelos3d.js',
  'js/render/cabelos-dados.js', 'js/render/rosto-vivo.js', 'js/render/pele.js', 'js/render/contato-cabeca.js', 'assets/jogador/corpo.json', 'assets/jogador/corpo.bin', 'assets/jogador/cabelos.json',
  'assets/jogador/cabelos.bin', 'assets/jogador/cabelos-1024.webp', 'assets/jogador/cabelos-2048.webp'];
// (item 152) a interface inteira dos testes (window.__golaco): só com o teste automatizado, os prints ou ?api=1 — quem joga nunca a baixa
const SO_AUTOMATICO = ['js/api-testes.js'];
// (item 152) a conta da máscara da sombra do estádio: pedida DEPOIS do pronto (nesta medida ela entra, nos 2,5 s de jogo)
const DEPOIS_DO_PRONTO = ['js/sombra-estadio.js'];
const N_PASSOS = 600;
const args = process.argv.slice(2);
const urlExterna = args.includes('--url') ? args[args.indexOf('--url') + 1] : null;
const raiz = path.resolve(args.includes('--raiz') ? args[args.indexOf('--raiz') + 1] : RAIZ);
const imp = f => import(pathToFileURL(path.join(raiz, 'js', f)).href);
// --semente N: soma N às sementes (outro conjunto, para as 5 rodadas seguidas)
const DS = args.includes('--semente') ? Math.max(0, Math.floor(+args[args.indexOf('--semente') + 1] || 0)) : 0;
const SEMENTE = 7 + DS;
const { criarTreino, passoTreino } = await imp('sessao.js');
const { hashMundo } = await imp('sim.js');
const { BOTAO, SOB_DEMANDA } = await imp('config.js');
const { MD } = await imp('matdet.js');
const P = await imp('partida.js').catch(() => null);
const ESC = await imp('escalacao.js').catch(() => null);
const SEMENTE_PARTIDA = 11 + DS;
const MIN_PARTIDA = 0.1; // tempo de 6 s: o intervalo (com a substituição) cai dentro dos 600 passos

/**
 * Entrada no formato POR TIME ({0: {x, z, botoes}}), com x/z/botoes também no próprio objeto
 * (não enumeráveis) — o mesmo que main.js entrega ao passoTreino (os dois formatos valem).
 */
function entradaDoTime(e) {
  const t = { 0: { x: e.x, z: e.z, botoes: e.botoes } };
  Object.defineProperties(t, { x: { value: e.x }, z: { value: e.z }, botoes: { value: e.botoes } });
  return t;
}

/** Roteiro determinístico: curva, arrancada, modificador, pedalada, passe, chute, marcador e máquina. */
function roteiro(n) {
  const r = [];
  for (let i = 0; i < n; i++) {
    const t = i / 60;
    const ang = 0.5 * Math.sin(t * 0.8) + (i >= 330 ? 1.3 : 0);
    const mag = i < 60 ? 0.45 : 0.92;
    let botoes = 0;
    if (i >= 140 && i < 250) botoes |= BOTAO.CORRER;
    if (i >= 360 && i < 430) botoes |= BOTAO.MOD;
    // dois toques rápidos no modificador = pedalada
    if ((i >= 470 && i < 476) || (i >= 482 && i < 488)) botoes |= BOTAO.MOD;
    // passe (segurado ~0,3 s) e chute (~0,5 s): exercitam a carga, o pedido e o voo da Etapa 2
    if (i >= 100 && i < 118) botoes |= BOTAO.PASSE;
    if (i >= 540 && i < 570) botoes |= BOTAO.CHUTE;
    const e = { x: Math.cos(ang) * mag, z: Math.sin(ang) * mag, botoes };
    if (i === 300) e.acoes = ['marcador'];
    if (i === 520) e.acoes = ['maquina'];
    r.push(e);
  }
  return r;
}

function hashesNode(rot) {
  const m = criarTreino({ semente: SEMENTE, modo: 'ataque' });
  const hs = [hashMundo(m)];
  for (let i = 0; i < rot.length; i++) {
    const e = rot[i];
    passoTreino(m, entradaDoTime(e), e.acoes ?? null);
    if ((i + 1) % 100 === 0) hs.push(hashMundo(m));
  }
  return { hs, posse: m.posse, tick: m.tick, eventos: m.stats };
}

/** Assinatura (FNV-1a dos bits) de 30 mil resultados da matemática determinística. */
function assinaturaMat(MD) {
  const dv = new DataView(new ArrayBuffer(8));
  let h = 2166136261 >>> 0;
  const mis = v => { dv.setFloat64(0, v); for (let i = 0; i < 8; i++) { h ^= dv.getUint8(i); h = Math.imul(h, 16777619) >>> 0; } };
  for (let i = 1; i <= 3000; i++) {
    const x = i * 0.0137 - 20;
    mis(MD.sin(x)); mis(MD.cos(x)); mis(MD.atan2(x, 3.1 - i * 0.001)); mis(MD.exp(x * 0.5)); mis(MD.log(i * 0.37));
    mis(MD.pow(i * 0.011, 1.35)); mis(MD.asin(((i % 1999) / 1000) - 0.999)); mis(MD.hypot(x, i * 0.01)); mis(MD.atan(x)); mis(MD.acos(((i % 1997) / 1000) - 0.998));
  }
  return h >>> 0;
}

/**
 * Roteiro da partida: correr, conduzir, chutar e, no passo 300, uma edição do time 0 (PD ↔ PE,
 * tática mais ofensiva e a substituição 9 → 22, pendente até a parada).
 */
function roteiroPartida(n) {
  const base = ESC ? ESC.estadoInicialTime('golaco') : null;
  const ed = base ? {
    tipo: 'editarTime', time: 0, base: 0, formacao: base.formacao,
    vagas: { ...base.vagas, PD: base.vagas.PE, PE: base.vagas.PD, ATA: 22 },
    substituicoes: [{ sai: base.vagas.ATA, entra: 22 }], tatica: { mentalidade: 1, pressao: 2, largura: 2, linha: 2 },
  } : null;
  const r = [];
  for (let i = 0; i < n; i++) {
    const a = 0.7 * Math.sin(i / 45);
    const e = { x: Math.cos(a) * 0.9, z: Math.sin(a) * 0.9, botoes: (i >= 60 && i < 140 ? BOTAO.CORRER : 0) | (i >= 160 && i < 185 ? BOTAO.CHUTE : 0) | (i >= 470 && i < 490 ? BOTAO.PASSE : 0) };
    if (i === 300 && ed) e.acoes = [ed];
    r.push(e);
  }
  return r;
}
function hashesPartidaNode(rot) {
  if (!P) return null;
  const m = P.criarPartida({ semente: SEMENTE_PARTIDA, minutosPorTempo: MIN_PARTIDA });
  const hs = [hashMundo(m)];
  for (let i = 0; i < rot.length; i++) {
    const e = rot[i];
    P.passoPartida(m, entradaDoTime(e), e.acoes ?? null);
    if ((i + 1) % 100 === 0) hs.push(hashMundo(m));
  }
  return { hs, jogadores: m.jogadores.length };
}

const resultados = [];
let hexa = h => (h >>> 0).toString(16).padStart(8, '0');
function meta(nome, medido, alvo, ok) { resultados.push({ nome, medido, alvo, ok }); }

const srv = urlExterna ? null : await servidor(0, raiz);
const url = urlExterna ?? srv.url;
/** O download inicial numa página de QUEM JOGA: até o pronto e até os 2,5 s de jogo depois dele; fecha a página. */
async function medirPessoa() {
  const s = urlExterna ? null : await servidor(0, raiz), u = urlExterna ?? s.url;
  const { navegador: nav, contexto: ctx, pagina: pg, erros: errs, cdnBytes: cdn } = await abrir({ largura: 1280, altura: 720 });
  try {
    // (e a hora exata do pronto: o que a página pede logo depois dele não conta como pedido antes)
    await ctx.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false, configurable: true });
      let api;
      Object.defineProperty(window, '__golaco', { configurable: true, get: () => api, set(v) {
        api = v;
        let p = v.pronto;
        Object.defineProperty(v, 'pronto', { configurable: true, enumerable: true, get: () => p, set(x) { p = x; if (x) window.__tPronto = performance.now(); } });
      } });
    });
    const ped = [];
    pg.on('request', r => { const e = r.url(); if (e.startsWith(u)) ped.push(e.slice(u.length).split('?')[0]); });
    await pg.goto(`${u}?prepartida=0&prejogo=0`, { waitUntil: 'load' });
    await pg.waitForFunction(() => window.__golaco && window.__golaco.pronto, null, { timeout: 120000 });
    const t0 = Date.now();
    await pg.waitForTimeout(2500); // (os sons da torcida só no 1º gesto; a pré-carga ociosa vem depois: SOB_DEMANDA.esperaMs)
    const atePronto = await pg.evaluate(u => performance.getEntriesByType('resource').filter(r => r.name.startsWith(u) && r.startTime < window.__tPronto).map(r => r.name.slice(u.length).split('?')[0]), u);
    return { srv: s ? s.bytes() : 0, cdn: cdn(), pedidos: [...ped], atePronto, tMedida: (Date.now() - t0) / 1000, erros: errs, completa: await pg.evaluate(() => 'mundo' in window.__golaco) };
  } finally { await nav.close(); if (s) await s.fechar(); }
}
const pessoa = await medirPessoa();
const { navegador, contexto, pagina, erros, cdnBytes } = await abrir({ largura: 1280, altura: 720 });
// os arquivos do jogo pedidos (caminho relativo à página), na ordem
const pedidos = [];
pagina.on('request', r => { const u = r.url(); if (u.startsWith(url)) pedidos.push(u.slice(url.length).split('?')[0]); });
try {
  const t0 = Date.now();
  await pagina.goto(url, { waitUntil: 'load' });
  await pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto, null, { timeout: 120000 });
  const tPronto = Date.now();
  const tCarga = (tPronto - t0) / 1000;
  await pagina.waitForTimeout(2500); // alguns quadros no laço real
  // o download inicial: o da página de quem joga (medirPessoa), até os 2,5 s de jogo; a pré-carga ociosa do que fica sob demanda vem
  // depois (SOB_DEMANDA.esperaMs, sem gesto)
  const bytesSrv = pessoa.srv, bytesCdn = pessoa.cdn, tMedida = pessoa.tMedida;
  const pedidosIniciais = pessoa.pedidos;
  const quadrosReais = await pagina.evaluate(() => window.__golaco.render.quadros);

  // 1) erros no console
  meta('Erros no console', erros.length ? erros.slice(0, 3).join(' | ') : '0', '0', erros.length === 0);
  meta('Quadros desenhados no laço real (2,5 s)', String(quadrosReais), '≥ 2', quadrosReais >= 2);
  // texto solto no documento: um "<!--fim-->" dentro de um comentário do index.html fechava o comentário antes da hora e o resto
  // (") -->") virava texto no canto da tela, visível sempre que o canvas não estava pintado (revisão V10 do item 29)
  const soltos = await pagina.evaluate(() => {
    const r = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (n.textContent.trim() && /-->|<!--/.test(n.textContent)) r.push(n.textContent.trim().slice(0, 30));
    return r;
  });
  meta('Nenhum pedaço de comentário virando texto na página', soltos.length ? soltos.join(' | ') : '0', '0', soltos.length === 0);

  // 2) canvas não vazio (sem HUD)
  await pagina.evaluate(() => { document.documentElement.classList.add('sem-hud'); document.querySelector('.vinheta')?.remove(); window.__golaco.desenhar(); });
  const png = await pagina.screenshot({ type: 'png' });
  await pagina.evaluate(() => document.documentElement.classList.remove('sem-hud'));
  const aux = await contexto.newPage();
  await aux.setContent('<canvas id="c"></canvas>');
  const est = await aux.evaluate(async b64 => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.getElementById('c');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let n = 0, soma = 0, soma2 = 0, verdes = 0;
    const cores = new Set();
    for (let i = 0; i < d.length; i += 16) { // 1 a cada 4 pixels
      const r = d[i], gg = d[i + 1], b = d[i + 2];
      const l = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
      soma += l; soma2 += l * l; n++;
      if (gg > r + 15 && gg > b + 15) verdes++;
      cores.add((r >> 3) << 10 | (gg >> 3) << 5 | (b >> 3));
    }
    const media = soma / n;
    return { media, desvio: Math.sqrt(Math.max(0, soma2 / n - media * media)), cores: cores.size, verde: verdes / n };
  }, png.toString('base64'));
  await aux.close();
  const okCanvas = est.desvio > 8 && est.cores > 60 && est.verde > 0.3;
  meta('Canvas não vazio', `desvio ${est.desvio.toFixed(1)}, ${est.cores} cores, ${(est.verde * 100).toFixed(0)}% verde`, 'desvio > 8, > 60 cores, > 30% verde', okCanvas);

  // 3) bytes baixados (contados logo depois dos 2,5 s de jogo, na página de quem joga: medirPessoa)
  const total = bytesSrv + bytesCdn;
  meta('Download inicial', `${(total / 1048576).toFixed(2)} MB (nosso ${(bytesSrv / 1024).toFixed(0)} KB + CDN ${(bytesCdn / 1024).toFixed(0)} KB)`, '≤ 4 MB', total <= LIMITE_BYTES && (srv ? bytesSrv > 0 : true));
  meta('Folga no download inicial (até os 4 MB)', `${((LIMITE_BYTES - total) / 1024).toFixed(1)} KB (medido ${tMedida.toFixed(1)} s depois do 1º quadro)`, `≥ ${FOLGA_MIN / 1024} KB`, LIMITE_BYTES - total >= FOLGA_MIN);
  const naoInicial = [...SOB_DEMANDA_ARQ, ...SO_TM_PRO_ARQ, ...SO_TM_ARQ, ...SOB_DEMANDA_DEPOIS, ...SO_BOLA_PARADA_ARQ, ...FONTES_PAUSA, ...FONTES_DISP, ...FONTES_DISP_EXT, ...SO_COM_TELA, ...SO_COM_PAINEL, ...SO_CORPO_HUMANO];
  const noInicial = naoInicial.filter(a => pedidosIniciais.includes(a));
  meta('Sob demanda fora do download inicial (replay, Editar time, cenas das paradas, a comemoração, a substituição e o pré-jogo, cadeiras e torcedor 3D, o estádio real do TM, as fotos do TM, a bola parada, a pausa e as fontes dela sem ?tm — a Inter TM e a TM Cond —, a tela antes do jogo, o medidor do painel, o corpo humano, os cabelos 3D, o rosto vivo e a pele dos closes)', noInicial.length ? `baixados: ${noInicial.join(', ')}` : `nenhum dos ${naoInicial.length}`, 'nenhum', noInicial.length === 0);
  // (item 152) a página de quem joga: a interface dos testes nunca (só o núcleo do __golaco), a conta da sombra só depois do pronto, 0 erros
  const automatico = SO_AUTOMATICO.filter(a => pessoa.pedidos.includes(a)), cedo = DEPOIS_DO_PRONTO.filter(a => pessoa.atePronto.includes(a));
  meta('A página de quem joga: a interface dos testes nunca baixada (só o núcleo do __golaco), a conta da sombra do estádio só depois do pronto e 0 erros no console',
    `baixados: ${automatico.join(', ') || '—'}; interface inteira ${pessoa.completa}; antes do pronto (${pessoa.atePronto.length} arquivos): ${cedo.join(', ') || '—'}; ${pessoa.erros.length} erros${pessoa.erros.length ? ': ' + pessoa.erros.slice(0, 2).join(' | ') : ''}`,
    '—; false; —; 0', !automatico.length && !pessoa.completa && !cedo.length && pessoa.atePronto.length > 50 && pessoa.erros.length === 0);

  // 4) passo fixo a 60/120/144 Hz com relógio manual
  const laco = await pagina.evaluate(() => {
    const g = window.__golaco;
    const res = {};
    g.relogio.usarManual(true);
    for (const hz of [60, 120, 144]) {
      g.relogio.avancar(1000 / hz, { desenhar: false }); // primeiro quadro só marca o tempo
      const p0 = g.passos;
      for (let i = 0; i < hz; i++) g.relogio.avancar(1000 / hz, { desenhar: false });
      res[hz] = g.passos - p0;
    }
    g.relogio.usarManual(false);
    return res;
  });
  const okLaco = [60, 120, 144].every(hz => Math.abs(laco[hz] - 60) <= 1);
  meta('Passos em 1 s (60/120/144 Hz)', `${laco[60]} / ${laco[120]} / ${laco[144]}`, '60 ± 1 em todos', okLaco);

  // 5) determinismo Node = Chromium
  const rot = roteiro(N_PASSOS);
  const node = hashesNode(rot);
  const nav = await pagina.evaluate(({ rot, semente }) => {
    const g = window.__golaco;
    g.pausar(true);
    const hs = [g.reiniciar({ semente, modo: 'ataque' })];
    for (let k = 0; k < rot.length; k += 100) hs.push(g.rodarPassos(100, rot.slice(k, k + 100)));
    const m = g.mundo;
    const r = { hs, posse: m.posse, tick: m.tick, stats: { ...m.stats }, jogadores: m.jogadores.length };
    g.pausar(false);
    return r;
  }, { rot, semente: SEMENTE });
  let divergeEm = -1;
  for (let i = 0; i < node.hs.length; i++) if (node.hs[i] !== nav.hs[i]) { divergeEm = i * 100; break; }
  meta('Hash após 600 passos (Node = Chromium)', `Node ${hexa(node.hs.at(-1))} · Chromium ${hexa(nav.hs.at(-1))}${divergeEm >= 0 ? ` (diverge até o passo ${divergeEm})` : ''}`, 'iguais', divergeEm < 0);
  meta('Roteiro exercitado', `tick ${nav.tick}, posse ${nav.posse}, ${nav.jogadores} jogadores, passes ${nav.stats.passes ?? '-'}, chutes ${nav.stats.chutes ?? '-'}, roubadas ${nav.stats.roubadas}, perdas ${nav.stats.perdas}`, 'tick 600', nav.tick === N_PASSOS);

  // 5b) partida 11×11 (Etapa 3): Node = Chromium com edição, substituição, intervalo e troca de lado
  const rotP = roteiroPartida(N_PASSOS);
  const nodeP = hashesPartidaNode(rotP);
  const navP = await pagina.evaluate(({ rot, semente, min }) => {
    const g = window.__golaco;
    g.pausar(true);
    const hs = [g.reiniciar({ modo: 'partida', semente, minutosPorTempo: min })];
    for (let k = 0; k < rot.length; k += 100) hs.push(g.rodarPassos(100, rot.slice(k, k + 100)));
    const m = g.mundo;
    const t = m.times?.[0];
    const r = {
      hs, jogadores: m.jogadores.length, tick: m.tick, modo: m.modo ?? null,
      tempo: m.partida?.tempo ?? null, versao: t?.versao ?? null, saiu: t ? [...t.saiu] : [], pd: t?.vagas?.PD ?? null,
      em22: m.jogadores.some(j => j.id === 22), linha: t?.tatica?.linha ?? null,
    };
    g.pausar(false);
    return r;
  }, { rot: rotP, semente: SEMENTE_PARTIDA, min: MIN_PARTIDA });
  let divergeP = -1;
  if (nodeP) for (let i = 0; i < nodeP.hs.length; i++) if (nodeP.hs[i] !== navP.hs[i]) { divergeP = i * 100; break; }
  meta('Partida 11×11: 22 em campo no Chromium (reiniciar com modo partida)', `${navP.jogadores} jogadores, modo ${navP.modo}`, '22, partida', navP.jogadores === 22 && navP.modo === 'partida');
  meta('Partida: hash após 600 passos com edição e substituição (Node = Chromium)', nodeP
    ? `Node ${hexa(nodeP.hs.at(-1))} · Chromium ${hexa(navP.hs.at(-1))}${divergeP >= 0 ? ` (diverge até o passo ${divergeP})` : ''}`
    : 'sem partida.js na lógica', 'iguais', !!nodeP && divergeP < 0);
  meta('Partida: a edição e a substituição entraram (2º tempo, 9 → 22, PD = 11, linha Alta)', `tempo ${navP.tempo}, versão ${navP.versao}, saiu [${navP.saiu}], 22 em campo ${navP.em22}, PD ${navP.pd}, linha ${navP.linha}`,
    '2º tempo, saiu 9, PD 11, linha 2', navP.tempo === 2 && navP.saiu.includes(9) && navP.em22 && navP.pd === 11 && navP.linha === 2);

  // 5c) goleiro na defesa desenhada (pedido de 10/10): o mergulho entra no estado (pés plantados, bola nas mãos),
  // pelo MD — um chute forçado no treino de ataque, 240 passos, Node = Chromium (o roteiro do 5 exercita a
  // recepção assistida, mas não chega a um mergulho)
  const CHUTE = { x: 36, z: -2, vx: 22, vy: 2.2, vz: 1.8 };
  const forcarChute = (m, c) => {
    m.posse = null; m.naMao = null;
    for (const j of m.jogadores) { j.recebe = null; if (j.cond) j.cond.toque = null; }
    const b = m.bola;
    b.p.x = c.x; b.p.y = 0.11; b.p.z = c.z; b.v.x = c.vx; b.v.y = c.vy; b.v.z = c.vz; b.w.x = 0; b.w.y = 0; b.w.z = 0; b.rolando = false;
    m.voo = { tipo: 'chute', de: -1, time: 0, para: null, alvo: { x: 52.5, z: 0 }, tick0: m.tick, tickChave: m.tick, tickChegada: m.tick + 40, alto: false };
  };
  const zero = { x: 0, z: 0, botoes: 0 };
  const nodeM = (() => {
    const m = criarTreino({ semente: SEMENTE, modo: 'ataque' });
    for (let i = 0; i < 60; i++) passoTreino(m, entradaDoTime(zero), null);
    forcarChute(m, CHUTE);
    const hs = [];
    let merg = 0;
    for (let i = 0; i < 240; i++) {
      passoTreino(m, entradaDoTime(zero), null);
      if (m.jogadores.some(j => j.posicao === 'GOL' && j.mergulho && j.mergulho.tc != null && m.tick > j.mergulho.tick0 && m.tick <= j.mergulho.fim)) merg++;
      if ((i + 1) % 40 === 0) hs.push(hashMundo(m));
    }
    return { hs, merg };
  })();
  const navM = await pagina.evaluate(({ semente, c, forcar }) => {
    const g = window.__golaco;
    g.pausar(true);
    g.reiniciar({ semente, modo: 'ataque' });
    const z = Array.from({ length: 60 }, () => ({ x: 0, z: 0, botoes: 0 }));
    g.rodarPassos(60, z);
    new Function('m', 'c', forcar)(g.mundo, c);
    const hs = [];
    for (let k = 0; k < 6; k++) hs.push(g.rodarPassos(40, Array.from({ length: 40 }, () => ({ x: 0, z: 0, botoes: 0 }))));
    g.pausar(false);
    return { hs };
  }, { semente: SEMENTE, c: CHUTE, forcar: forcarChute.toString().replace(/^\(m, c\) => \{|\}$/g, '') });
  let divergeM = -1;
  for (let i = 0; i < nodeM.hs.length; i++) if (nodeM.hs[i] !== navM.hs[i]) { divergeM = (i + 1) * 40; break; }
  meta('Goleiro mergulhando: hash após 240 passos de um chute (Node = Chromium)', `Node ${hexa(nodeM.hs.at(-1))} · Chromium ${hexa(navM.hs.at(-1))} · ${nodeM.merg} passos com a defesa desenhada${divergeM >= 0 ? ` (diverge até o passo ${divergeM})` : ''}`,
    'iguais, com mergulho', divergeM < 0 && nodeM.merg > 20);

  const matNode = assinaturaMat(MD);
  const matNav = await pagina.evaluate(async src => {
    const { MD } = await import('./js/matdet.js');
    return new Function('MD', 'return (' + src + ')(MD)')(MD);
  }, assinaturaMat.toString());
  meta('matdet.js igual nos dois motores (30 mil valores)', `Node ${hexa(matNode)} · Chromium ${hexa(matNav)}`, 'iguais', matNode === matNav);

  // 6) interpolação a 144 Hz: deslocamento do jogador DESENHADO por quadro, correndo reto
  const interp = await pagina.evaluate(() => {
    const g = window.__golaco;
    g.reiniciar({ semente: 3, modo: 'conducao' });
    g.forcarEntrada({ x: 1, z: 0, botoes: 0 });
    g.relogio.usarManual(true);
    for (let i = 0; i < 240; i++) g.relogio.avancar(1000 / 60, { desenhar: false }); // embala (4 s)
    const xs = [];
    for (let i = 0; i < 145; i++) { g.relogio.avancar(1000 / 144, { desenhar: false }); xs.push(g.render.jogador.x); }
    g.relogio.usarManual(false);
    g.forcarEntrada(null);
    const d = [];
    for (let i = 1; i < xs.length; i++) d.push(xs[i] - xs[i - 1]);
    const med = d.reduce((a, b) => a + b, 0) / d.length;
    return { min: Math.min(...d), max: Math.max(...d), med, zeros: d.filter(v => Math.abs(v) < 1e-6).length };
  });
  const okInterp = interp.zeros === 0 && interp.min > interp.med * 0.6 && interp.max < interp.med * 1.4;
  meta('Interpolação a 144 Hz (deslocamento por quadro)', `méd ${(interp.med * 100).toFixed(2)} cm · mín ${(interp.min * 100).toFixed(2)} · máx ${(interp.max * 100).toFixed(2)} · quadros parados ${interp.zeros}`, 'sem quadro parado, ±40% da média', okInterp);

  // 7) câmera sem tremor: conduzindo em curva (com arrancada no meio) a 144 Hz, a posição da
  //    câmera tem que ser lisa — 2ª diferença por quadro pequena perto do quanto ela anda, e
  //    nenhum vai-e-volta curto (inversão de sentido seguida de outra em < 0,25 s)
  const tremor = await pagina.evaluate(() => {
    const g = window.__golaco;
    g.reiniciar({ semente: 5, modo: 'conducao' });
    g.relogio.usarManual(true);
    const cams = [];
    const n = 144 * 5;
    for (let i = 0; i < n; i++) {
      const t = i / 144;
      const a = 0.9 * t;
      g.forcarEntrada({ x: Math.cos(a), z: Math.sin(a), botoes: t > 1.5 && t < 3.2 ? 1 : 0 });
      g.relogio.avancar(1000 / 144, { desenhar: false });
      if (t > 0.5) cams.push({ ...g.render.camera });
    }
    g.forcarEntrada(null);
    g.relogio.usarManual(false);
    let d2 = 0, v = 0;
    const inv = { x: [], z: [] };
    for (let i = 2; i < cams.length; i++) {
      for (const k of ['x', 'z']) {
        d2 = Math.max(d2, Math.abs(cams[i][k] - 2 * cams[i - 1][k] + cams[i - 2][k]));
        const a = cams[i - 1][k] - cams[i - 2][k], b = cams[i][k] - cams[i - 1][k];
        if (Math.abs(a) > 1e-6 && Math.abs(b) > 1e-6 && Math.sign(a) !== Math.sign(b)) inv[k].push(i);
      }
      v += Math.hypot(cams[i].x - cams[i - 1].x, cams[i].z - cams[i - 1].z);
    }
    v /= cams.length - 2;
    let vaivem = 0;
    for (const k of ['x', 'z']) for (let i = 1; i < inv[k].length; i++) if (inv[k][i] - inv[k][i - 1] < 36) vaivem++;
    return { d2, v, vaivem, inversoes: inv.x.length + inv.z.length };
  });
  const okTremor = tremor.v > 0.005 && tremor.d2 < tremor.v * 0.1 && tremor.vaivem === 0;
  meta('Câmera sem tremor a 144 Hz (curva + arrancada)', `2ª dif. máx ${(tremor.d2 * 1000).toFixed(2)} mm/quadro² · anda ${(tremor.v * 1000).toFixed(1)} mm/quadro · vai-e-volta ${tremor.vaivem} (inversões ${tremor.inversoes})`, '2ª dif. < 10% do passo, 0 vai-e-volta', okTremor);

  // pré-carga ociosa: sem gesto nenhum, o replay e o "Editar time" chegam sozinhos depois do 1º quadro (SOB_DEMANDA.esperaMs)
  const espera = (SOB_DEMANDA?.esperaMs ?? 0) + 20000;
  // (as medidas de antes gastam boa parte do orçamento na máquina do CI: a espera nunca fica abaixo de 15 s — com 1 s
  // os dois chegavam logo depois do fim da espera e o item reprovava com o estado {replay: true, editor: true})
  const chegou = await pagina.waitForFunction(() => window.__golaco.sobDemanda?.carregado, null, { timeout: Math.max(15000, espera - (Date.now() - tPronto)) }).then(() => true, () => false);
  const tChegou = (Date.now() - tPronto) / 1000;
  // o modelo do torcedor 3D é pedido no quadro seguinte ao das cadeiras chegarem (até 5 s) — fora da Baixa (a qualidade
  // automática pode ter descido numa máquina lenta: na Baixa ele não é pedido)
  const qTorcida = await pagina.evaluate(() => window.__golaco.estadio?.torcida?.qualidade ?? null);
  if (chegou && qTorcida !== 'baixa') await pagina.waitForFunction(() => window.__golaco.estadio?.cadeiras?.torcedores?.carregado, null, { timeout: 5000 }).catch(() => {});
  const faltam = [...SOB_DEMANDA_ARQ, ...FONTES_PAUSA, ...FONTES_DISP, ...(qTorcida === 'baixa' ? [] : SOB_DEMANDA_DEPOIS)].filter(a => !pedidos.includes(a));
  const estSob = await pagina.evaluate(() => window.__golaco.sobDemanda?.estado ?? null);
  meta('Pré-carga ociosa: o replay, o Editar time e as cenas chegaram sem gesto', chegou && !faltam.length ? `sim (até ${tChegou.toFixed(1)} s depois do 1º quadro)` : `não (${JSON.stringify(estSob)}; faltam ${faltam.join(', ') || '—'})`, 'sim, sem erro', chegou && !faltam.length && erros.length === 0);
  // a tela antes do jogo nunca vem com webdriver (desligada): nem no inicial nem na pré-carga ociosa
  const telaBaixou = SO_COM_TELA.filter(a => pedidos.includes(a));
  meta('A tela antes do jogo desligada com webdriver: o código e o CSS dela nunca baixados (nem na pré-carga); a TM Cond só pela pré-carga, nunca no inicial, e o latin-ext nunca', telaBaixou.length || FONTES_DISP_EXT.some(a => pedidos.includes(a)) ? `baixados: ${[...telaBaixou, ...FONTES_DISP_EXT.filter(a => pedidos.includes(a))].join(', ')}` : `nenhum dos ${SO_COM_TELA.length + FONTES_DISP_EXT.length}`, 'nenhum', telaBaixou.length === 0 && !FONTES_DISP_EXT.some(a => pedidos.includes(a)));
  // (item 45) o medidor do painel: só com o painel à vista — sem F3, ?qps e ?perf nunca, nem na pré-carga ociosa
  const painelBaixou = SO_COM_PAINEL.filter(a => pedidos.includes(a));
  meta('Sem o painel (F3, ?qps, ?perf): o medidor dele nunca baixado, nem na pré-carga', painelBaixou.length ? `baixados: ${painelBaixou.join(', ')}` : `nenhum dos ${SO_COM_PAINEL.length}`, 'nenhum', painelBaixou.length === 0);
  // (item 31) as fotos do TM: só com ?tm na edição pro — sem ?tm nunca (nem na pré-carga), e nenhuma foto pedida
  // (item 112) os índices dos quadros das fotos (assets/tm/fotos-quadro/<liga>.json) também só com ?tm na pro
  const tmBaixou = [...SO_TM_ARQ, ...SO_TM_PRO_ARQ].filter(a => pedidos.includes(a)), fotosPedidas = pedidos.filter(a => /assets\/jogadores\/|__fotos\/|assets\/tm\/fotos-quadro\//.test(a));
  meta('Sem ?tm: o que é só do TM (as fotos da edição pro e os quadros delas, o estádio real) nunca baixado, nem na pré-carga; nenhuma foto de jogador', tmBaixou.length || fotosPedidas.length ? `baixados: ${[...tmBaixou, ...fotosPedidas].join(', ')}` : `nenhum dos ${SO_TM_ARQ.length + SO_TM_PRO_ARQ.length}; 0 fotos`, 'nenhum', !tmBaixou.length && !fotosPedidas.length);

  // a página continua viva depois de tudo
  await pagina.waitForTimeout(500);
  const fim = await pagina.evaluate(() => window.__golaco.render.quadros);
  meta('Sem erro no fim', erros.length ? erros.slice(0, 2).join(' | ') : `0 (carregou em ${tCarga.toFixed(1)} s, ${fim} quadros)`, '0', erros.length === 0);
} catch (e) {
  meta('Execução', e.message, 'sem exceção', false);
} finally {
  await navegador.close();
  if (srv) await srv.fechar();
}

const larg = Math.max(...resultados.map(r => r.nome.length));
for (const r of resultados) console.log(`${r.ok ? 'PASSOU  ' : 'REPROVOU'}  ${r.nome.padEnd(larg)}  ${r.medido}   (alvo: ${r.alvo})`);
const ok = resultados.length > 0 && resultados.every(r => r.ok);
console.log(ok ? '\nteste-carga: PASSOU' : '\nteste-carga: REPROVOU');
process.exit(ok ? 0 : 1);
