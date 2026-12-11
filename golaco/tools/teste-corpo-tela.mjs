// Corpo humano no jogo (Etapa 5.1b, ?corpo=humano): no navegador, celular 844×390 na Média (a régua) e PC 1280×720 Alta.
//   C0 o corpo carrega sozinho (sob demanda) e desenha TODOS os bonecos da lista (os 22 e os treinadores): a soma dos
//      níveis = os bonecos; o manequim some (0 cápsulas);
//   C1 chamadas de desenho na TV do celular com o corpo humano ≤ as do manequim + 1 (os 4 níveis, no máximo 3 com gente);
//   C2 triângulos dos jogadores ≤ o teto da qualidade (Média 60 mil, Alta 120 mil) em todo quadro de 10 s de jogo;
//   C3 sem o ?corpo=humano nada muda: o corpo não é baixado (nenhum pedido a assets/jogador nem a humano3d.js);
//   C4 rostos reais (Etapa 5.2, a versão de teste da edição PRO do TM): num pedido pro com jogadores do índice
//      (assets/rostos-reais/br.json), cada um com rosto real pede a textura dele e todas carregam (carregados = pedidos ≥ 3);
//   C4b os rostos de DUAS LIGAS no mesmo jogo (item 54: cada liga na sua pasta, assets/rostos-reais/<liga>/): um pedido pro com
//      um clube da Premier League em casa e um do Brasileirão fora — todos os rostos pedidos carregam (cada um com a forma),
//      cada um da pasta da liga dele (nenhum pedido a assets/rostos-reais respondido com erro) e um jogador achado só pela FOTO
//      do pedido (o nome trocado, a foto do TM no `foto`: o transferido que leva a foto do clube de origem) tem o rosto dele;
//      todos com a foto no pedido (como o TM pro manda) e, das outras ligas de LIGAS_ROSTOS, nenhum índice pedido (a L6 do
//      "Depende do dono" 56, desde a 3ª liga: só os índices das ligas das fotos do pedido);
//   C5 na edição PÚBLICA (o mesmo pedido) e sem o TM nada de rosto real é pedido (nenhum pedido a assets/rostos-reais);
//   C6 patrocínios (só a versão de teste da pro): no mesmo pedido pro, as máscaras dos logos das camisas reais são
//      pedidas e todas carregam (carregados = pedidos ≥ 3); C7 na pública nada de patrocínio é pedido;
//   C8 sem erro no console (shader, textura, carga) nas duas telas;
//   C9 a NUCA de costas (item 62: "linha escura na nuca dos jogadores vistos de costas"): no mesmo pedido pro, a câmera a
//      1 m atrás (e a 3/4 atrás) da cabeça de um jogador com rosto real, a página parada, o MESMO quadro desenhado com o
//      mapa de normais do pano (normalScale 0,8, o de sempre) e sem ele (0): no disco do meio da tela (só cabeça), o |ΔL*|
//      p99 ≤ 2 — a cabeça não usa o mapa de normais do CORPO (lido pela UV da cabeça, ele punha um arco escuro de orelha a
//      orelha, uma faixa e um "V" na nuca e rugas no rosto; na base: p99 ~11–28).
//   C10 as MÁSCARAS dos patrocínios (item 63: "retângulos tracejados brancos em volta dos números e patrocínios"), lidas no
//      navegador como o jogo lê (o alfa do WebP): em cada uma das do índice, contra a caixa que o shader recorta
//      (humano3d.js decalLogo; tools/patrocinios/borda.mjs) — o desenho (α > 8) a ≥ 8 px da borda (2³: limpa até o mip 3;
//      encostado, o borrão do mip grosso e o próprio desenho saíam cortados retos), a névoa (0 < α ≤ 36 longe do desenho:
//      na mistura em cor linear, α 12 de branco numa camisa preta leva o L* de 0 a 25 — um retângulo sujo) ≤ 0,25% da caixa
//      e nada fora da caixa. Na base: 161 de 161 sem a margem.
//   C9b a nuca até a GOLA (R1-4 da revisão: o disco do C9 só pega o occipital; a malha da cabeça desce até a base do
//      pescoço): a câmera a 0,8 m atrás da junta do pescoço, com e sem o mapa de normais, |ΔL*| p99 ≤ 2 nos pixels da PARTE
//      da cabeça (a máscara da parte por uma variante do shader); informativos o degrau na emenda cabeça–corpo e a costura do
//      meio (a linha vertical u ≈ 0 / u ≈ 1 da ilha da cabeça, FILA: pendência do item 62).
//   C11 as BORDAS dos decalques (item 63; R1-2 da revisão: o P6 do teste-patrocinios é só a regra estática): o mesmo quadro
//      com o shader de sempre, com a derivada implícita (textureGrad/textureLod → texture()) e com a caixa cheia e vazia
//      (textureGrad → 1 / 0): C11a longe da borda das caixas, no corpo dos jogadores, o de sempre = o implícito (o gradiente
//      de cada projeção e o nível da cabeça certos); C11b nos pontos da faixa de ±2 px da borda de cada logo onde o implícito escurece (o
//      tracejado no canto da caixa e na manga; ≥ 5), o de sempre = a camisa (fora as caixas vistas de quina, mais finas que a
//      faixa: o traço do logo cai nela). O alvo é um jogador de LINHA da casa (sem o goleiro, pela posição). Ver bordasDecalques.
//   C12–C16 o CABELO 3D (Etapa 5; contrato "Cabelos 3D — Etapa 5"): C12a no pedido pro os jogadores com foto desenham o
//      penteado do br-cabelo.json; C12b o close de frente com o black power forçado × sem o cabelo (o penteado 'nenhum'):
//      ≥ 4000 px mudam e ≥ 97% a ≤ 8 cm da cabeça (a máscara da parte); C13 no cabeceio e no mergulho (achados andando a
//      partida) a MALHA do curto liso forçado a ≤ 2,5 cm da cabeça desenhada em 2 vistas (as que mostram o couro dele); C14
//      com OCULTA.cabeca a instância some e, na 1ª pessoa do replay, o quadro com o cabelo = o sem ele; C16 na TV do celular
//      +1 a +2 chamadas no mesmo quadro. O C1 passa a comparar o humano SEM o cabelo com o manequim; o C3 confere também os
//      módulos do cabelo. As vistas da nuca (C9, C9b) e dos decalques (C11) medem a pele e a camisa: sem o cabelo 3D por cima.
//   A FORMA da cabeça (Etapa 5.2c; humano3d.js "A forma"), no mesmo pedido pro:
//   C4 também: cada rosto carregado chega com a sua forma (formas = carregados) e o molde (vértices > 0);
//   C17 a forma aplicada: o close de FRENTE do rosto de um jogador com rosto real, o mesmo quadro com e sem a forma (uma
//      variante do vertex shader com o deslocamento zero): ≥ 3% dos pixels da cabeça mudam mais de 3 L*; de COSTAS (o
//      crânio-base: o cabelo, a nuca, as orelhas) nada muda (|ΔL*| p99 ≤ 1 nos pixels da cabeça);
//   C18 os olhos e a boca sem rasgo: no close de frente e a 3/4, a máscara da parte (a cabeça em vermelho) sem buraco dentro
//      da silhueta da cabeça (o fundo aparecendo pela fresta entre a pálpebra e o olho ou pela boca): buracos com a forma ≤
//      os sem a forma + 3 px;
//   C19 as chamadas do corpo novo (as malhas humano-lod, com a sombra) iguais com e sem a forma no mesmo quadro e a textura da
//      forma ≤ 1 MB (a VRAM a mais na partida).
//   O "COPIA E COLA" (v4 dos rostos reais, 29/11: o dono, "pega uma foto do jogador, tenta fazer um copia e cola"), no mesmo
//   pedido pro:
//   C20 nenhuma MANCHA escura na pele lisa do rosto (a testa e as maçãs; o "V" do cacho de cabelo na testa do Gustavo Gómez):
//      o detector de tools/lib/manchas-rosto.mjs nas texturas de TODOS os rostos do índice, decodificadas aqui;
//   C21 o RETÂNGULO DO ROSTO em resolução maior: cada rosto carregado chega com o dele (detalhes = carregados) e o molde com o
//      retângulo; no close de frente de CADA jogador de linha da casa com a cabeça em pé (e o rosto real; ≥ 3) o rosto fica
//      mais nítido com ele que sem ele (a variante do shader que não o lê): a MEDIANA da energia do Laplaciano do L* no meio
//      do rosto, sem o globo do olho (a máscara do vOlho + 3 px), ≥ 1,15× (desde 11/12; a mediana com o globo, informativa);
//      a VRAM dos rostos ≤ 1,5× a de antes (Média: 40 camadas de 256²);
//   C22 o PISO DE LUZ da cabeça: no close de frente de um jogador de linha da casa com o rosto na sombra (de costas para o sol
//      ou na sombra do estádio, achado no instante — sem nenhum, a partida anda até um: condição do teste desde 02/12),
//      o L* mediano do meio do rosto com o piso ≥ 30 e ≥ o sem ele + 8 (a variante sem o PISO_F); o corpo (os pixels da parte
//      do corpo no mesmo quadro) igual com e sem (|ΔL*| p99 ≤ 1); na edição pública o piso fica 0 (C5).
//   O ROSTO VIVO (Etapa 5.3; contrato "O rosto vivo — Etapa 5.3"), no mesmo pedido pro:
//   C23 ligado no corpo novo; a física (rosto-vivo.js quadro) por quadro desenhado ≤ 0,3 ms na TV e com a câmera perto da bola
//      (≥ 3 rostos com mola no pico) e a memória de vídeo a mais (os pesos das LODs, os 4 texels do kit, a mola do cabelo) ≤ 1 MB;
//   C24 com o estado forçado (estadio.vivo.forcar) e a página parada, a 0,85 m de frente e a 3/4: o piscar, o olhar de lado e
//      para baixo, a boca ofegando e no grito e o tecido no máximo mudam os pixels da cabeça (|ΔL*| > 3, mínimos por estado);
//   C25 nenhum desses estados abre buraco na silhueta da cabeça (a máscara da parte, como o C18): ≤ o rosto parado + 3 px;
//   C26 a mola do cabelo (o longo forçado, 3/4 atrás, o máximo da classe): para trás e para o lado o cabelo mexe (≥ 300 px),
//      para dentro nenhum buraco a mais, e sem o cabelo a mola não mexe nada (≤ 20 px);
//   C27 as chamadas das malhas do corpo novo e do cabelo (com a sombra) iguais com e sem a conta do rosto vivo e da mola no
//      vertex shader (variantes), no mesmo quadro.
//   As medidas de antes do rosto vivo no pedido pro (C9–C11, C17–C22) rodam com o rosto PARADO (rostoParado: o repouso forçado),
//   como foram desenhadas.
//   A PELE DOS CLOSES (Etapa 5.4; contrato "A pele dos closes — Etapa 5.4"), no mesmo pedido pro (o rosto parado, sem o cabelo
//   3D; a pele ligada e desligada pelo material — mat.userData.pele —, no MESMO quadro):
//   C28 a pele pronta: a LUT, os poros e o mapa montados nas fatias do tempo ocioso (a maior fatia, informativa) e a memória de
//      vídeo deles na Média (a página do teste) ≤ 0,8 MB (a Alta, com o mapa em 512², ~1,8 MB);
//   C29 o rosto ao sol (o jogador de fora no começo, de frente para o sol) com a pele SECA (o suor forçado em 0): o brilho como
//      sem a pele — o realce (L* p99 − p50 no meio do rosto) muda ≤ 1,5 e o L* mediano ≤ 2 (o lóbulo largo é o de sempre e o
//      fino só vem com o suor: todo brilho a mais com a pele seca baixava a semelhança com as fotos, PESQUISA-ETAPA5.md §4);
//   C30 a costura de tom cabeça–pescoço na sombra (o jogador da casa: o piso de luz em toda a pele), pela LUZ (o albedo cinza
//      no mesmo quadro): |L* do meio do rosto − L* do pescoço (a malha da cabeça nos 18% de baixo, até a gola)| ≤ 7 e o maior
//      degrau entre faixas de 3% do pescoço ≤ 4; na base o piso parava no queixo (o pescoço ~38 L* abaixo do rosto);
//   C31 a cintilação do relevo de longe: a câmera a 5 m e a 12 m de um jogador ao sol andando 1/4 de pixel por quadro (12
//      quadros): a variação no tempo do L* nos pixels da cabeça com a pele ≤ 1,25× a sem ela + 0,3;
//   C32 o suor: no rosto ao sol, o suor 1 × 0 sobe o realce ≥ 1,5 (o lóbulo fino da oleosidade); na sombra (sem luz direta) o
//      L* mediano muda ≤ 1;
//   C33 as chamadas das malhas do corpo novo (com a sombra) iguais com e sem a pele, no mesmo quadro da TV.
// O v5 dos rostos reais (30/11; dono: "nas faces dos jogadores, tem algumas manchas ... as cores e rostos tem que ser iguais"):
//   C34 as MANCHAS v2 no retângulo do rosto de cada rosto do índice (tools/lib/manchas-rosto.mjs manchasRosto2: a pele lisa sem
//      olhos, sobrancelhas, boca e nariz; mancha = ΔE*ab > 8 da pele em volta em pedaço ≥ 4 mm; o salpicado = o grão do L*): a
//      mediana ≤ 3% e o p90 ≤ 8% (na base 3,11% e 9,38%: reprova);
//   C35 a COR da pele do rosto (a mediana da pele de cima no retângulo) = a do corpo (o `pele` do índice, o kit(11)) em ΔE00: a
//      mediana ≤ 1 e o pior ≤ 2 (na base 2,91 e 8,64: reprova).
//   C22 desde a Etapa 5.4: a ROUPA (os pixels do corpo fora da pele) igual com e sem o piso — o piso vale agora na pele toda.
// Na versão sem o corpo humano reprova (C0); na base dos itens 62 e 63 (7cb052ad) reprovam o C9, o C9b, o C10 e o C11b; na
// base do cabelo 3D e da forma (71c3035c) reprovam o C4 (sem formas), o C12a–C14, o C16 e o C17; na do v3 (73c85c01), o C20
// (9 rostos com mancha), o C21 e o C22; na do rosto vivo (3c230e3e), o C23–C27 (não há estadio.vivo); na da pele dos closes
// (9bc23b0e), o C28–C33 (não há a pele no material) — o C30 com o pescoço ~38 L* abaixo do rosto pela luz.
// O C4b (item 54) reprova na base: lá não há o índice da Premier League (e, com ele, a textura da en era pedida na pasta do br);
// com a 3ª liga (a La Liga), na base os índices de todas as ligas são pedidos em toda partida pro (o índice de fora reprova).
// O C20, o C34 e o C35 medem os rostos de TODAS as ligas de main.js LIGAS_ROSTOS.
//   node tools/teste-corpo-tela.mjs [--so-pro] [--so-cabelo] [--so-vivo] [--so-pele] [--so-manchas] [--so-ligas] [--prints <pasta>]   (--so-ligas: só o C4b e o C8; --so-pro: só o pedido pro — C4, C4b,
//   C6, C8–C14, C17–C27; --so-cabelo: só o cabelo — C1, C3, C8, C12–C16; --so-vivo: só o rosto vivo — C4, C8, C23–C27;
//   --so-pele: só a pele dos closes — C4, C8, C22, C28–C33; --so-manchas: só as manchas e a cor das texturas — C20, C34, C35; --prints: grava os closes do C9, do C13, da forma, do C21/C22, do rosto
//   vivo e da pele)
import fs from 'node:fs';
import path from 'node:path';
import { servidor, abrir, RAIZ } from './lib/navegador.mjs';
import { timeTM } from './lib/pedidos-tm.mjs';
import { medirMascara, lerAlfa, BORDA } from './patrocinios/borda.mjs';

const res = [];
const meta = (nome, medido, alvo, ok) => res.push({ nome, medido, alvo, ok: !!ok });
const srv = await servidor(0, RAIZ);
const CEL = { largura: 844, altura: 390, dpr: 1, toque: true };
const URL0 = '?demo=1&semente=4&hora=dia&replay=0&comemoracao=0';
const SO_VIVO = process.argv.includes('--so-vivo');    // só o rosto vivo (C4, C8, C23–C27)
const SO_PELE = process.argv.includes('--so-pele');    // só a pele dos closes (C4, C8, C22, C28–C33)
const SO_MANCHAS = process.argv.includes('--so-manchas');   // só as manchas e a cor das texturas dos rostos (C20, C34, C35)
const SO_LIGAS = process.argv.includes('--so-ligas');   // só os rostos de duas ligas no mesmo jogo (C4b, C8)
const SO_PRO = process.argv.includes('--so-pro') || SO_VIVO || SO_PELE || SO_MANCHAS || SO_LIGAS;
// as ligas dos rostos reais: a MESMA lista que o jogo carrega (main.js LIGAS_ROSTOS)
const LIGAS_ROSTOS = (() => {
  const m = /const LIGAS_ROSTOS = \[([^\]]*)\]/.exec(fs.readFileSync(path.join(RAIZ, 'js/main.js'), 'utf8'));
  return m ? [...m[1].matchAll(/'([a-z0-9]+)'/g)].map(x => x[1]) : ['br'];
})();
const SO_CABELO = process.argv.includes('--so-cabelo');   // só o cabelo 3D (C1, C3, C8, C12–C16)
const PRINTS = process.argv.includes('--prints') ? process.argv[process.argv.indexOf('--prints') + 1] : null; // os closes do C9 (conferência)

async function abrirPagina(opc, url) {
  const nav = await abrir(opc);
  const pedidos = [];
  nav.pagina.on('request', r => pedidos.push(r.url()));
  await nav.pagina.goto(srv.url + url, { waitUntil: 'load' });
  await nav.pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto, null, { timeout: 180000 });
  return { ...nav, pedidos };
}
async function medir(nav, quadros = 600) {
  return nav.pagina.evaluate(async q => {
    const g = window.__golaco;
    g.relogio.usarManual(true);
    let maxTri = 0, maxCham = 0, somaOk = true, bonecosMin = 99, n = 0;
    const cham = [];
    for (let i = 0; i < q; i++) {
      g.relogio.avancar(1000 / 60, { desenhar: i % 10 === 0 });
      if (i % 10) continue;
      const e = g.estado(), c = g.estadio.corpo;
      cham.push(e.desenhoChamadas);
      if (c?.pronto) {
        n++;
        maxTri = Math.max(maxTri, c.triangulos);
        if (c.niveis.reduce((a, b) => a + b, 0) !== c.bonecos) somaOk = false;
        bonecosMin = Math.min(bonecosMin, c.bonecos);
      }
    }
    cham.sort((a, b) => a - b);
    return { maxTri, somaOk, bonecosMin, n, chamMed: cham[cham.length >> 1], chamMax: cham[cham.length - 1], corpo: g.estadio.corpo, jogadores: g.estado().jogadores };
  }, quadros);
}

/**
 * C16: as chamadas de desenho e o tempo do quadro com o cabelo × sem ele (todos os desenhados com o penteado 'nenhum'), no
 * MESMO quadro: a cada 25 passos, o quadro desenhado com e sem (a ordem alterna; o 1º desenho depois da troca reescreve as
 * linhas do kit e não conta).
 */
async function chamadasCabelo(pg) {
  return pg.evaluate(() => {
    const g = window.__golaco, c = g.estadio.cabelos;
    g.relogio.usarManual(true);
    const dch = [], dms = [], vis = [], sem = [];
    for (let k = 0; k < 24; k++) {
      for (let i = 0; i < 25; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
      const nenhum = Object.fromEntries((c.lista() ?? []).map(x => [x.id, { estilo: 'nenhum' }]));
      const um = m => { c.forcar(m); g.desenhar(); const t = performance.now(); g.desenhar(); return { ms: performance.now() - t, ch: g.estado().desenhoChamadas, vis: g.estadio.corpo?.cabelos?.visiveis ?? 0 }; };
      const [A, B] = k % 2 ? [um(null), um(nenhum)] : (() => { const b = um(nenhum); return [um(null), b]; })();
      dch.push(A.ch - B.ch); dms.push(A.ms - B.ms); vis.push(A.vis); sem.push(B.ch);
    }
    c.forcar(null);
    const med = a => { const o = [...a].sort((p, q) => p - q); return o[o.length >> 1]; };
    return { dMin: Math.min(...dch), dMax: Math.max(...dch), dMed: med(dch), msMed: med(dms), visMin: Math.min(...vis), visMed: med(vis), semMed: med(sem), estado: g.estadio.corpo?.cabelos ?? null };
  });
}
const erros = [];
let humanoCel = null, maneqCel = null, cabCel = null;
if (!SO_PRO) try {
  const A = await abrirPagina(CEL, URL0 + '&q=media&toque=1&corpo=humano');
  await A.pagina.waitForFunction(() => window.__golaco.estadio.corpo?.pronto || window.__golaco.estadio.corpo?.erro, null, { timeout: 120000 }).catch(() => {});
  humanoCel = await medir(A, SO_CABELO ? 300 : 600);
  // (o cabelo 3D chega sob demanda DEPOIS do corpo: com o runner cheio, a medida do C16 saía antes dele — "0 visíveis, multiDraw
  // undefined" no CI do #664; espera a biblioteca dele pronta, ou o erro, andando o relógio manual do medir, como o rostoVivoNaTela)
  await A.pagina.waitForFunction(() => { const g = window.__golaco; g.relogio.avancar(1000 / 60); const c = g.estadio.corpo?.cabelos; return c?.pronto || c?.erro; }, null, { timeout: 60000, polling: 200 }).catch(() => {});
  cabCel = await chamadasCabelo(A.pagina);
  erros.push(...A.erros.map(e => 'celular humano: ' + e));
  await A.navegador.close();
} catch (e) { erros.push('celular humano: ' + e.message); }
if (!SO_PRO) try {
  const B = await abrirPagina(CEL, URL0 + '&q=media&toque=1');
  await B.pagina.waitForTimeout(1500);
  maneqCel = await medir(B, 300);
  const baixou = B.pedidos.filter(u => /assets\/jogador\/|assets\/rostos-reais\/|forma-molde\.json|\.forma\.bin|humano3d\.js|esqueleto\.js|corpo-dados\.js|cabelos3d\.js|cabelos-dados\.js/.test(u));
  const semCab = await B.pagina.evaluate(() => window.__golaco.estadio.cabelos.lista() === null && !window.__golaco.estadio.corpo?.pedido && !window.__golaco.estadio.corpo?.cabelos);
  meta('C3 sem ?corpo=humano o corpo e o cabelo não são baixados (o manequim como antes: sem a lista de cabelos)', `${baixou.length ? baixou.map(u => u.split('/').pop()).join(', ') : 'nenhum pedido'}; lista de cabelos ${semCab ? 'nula' : 'EXISTE'}`, 'nenhum pedido; nula', baixou.length === 0 && semCab);
  erros.push(...B.erros.map(e => 'celular manequim: ' + e));
  await B.navegador.close();
} catch (e) { erros.push('celular manequim: ' + e.message); }
let pc = null;
if (!SO_PRO && !SO_CABELO) try {
  const C = await abrirPagina({ largura: 1280, altura: 720 }, URL0 + '&q=alta&corpo=humano');
  await C.pagina.waitForFunction(() => window.__golaco.estadio.corpo?.pronto || window.__golaco.estadio.corpo?.erro, null, { timeout: 120000 }).catch(() => {});
  pc = await medir(C, 300);
  erros.push(...C.erros.map(e => 'PC humano: ' + e));
  await C.navegador.close();
} catch (e) { erros.push('PC humano: ' + e.message); }

// rostos reais: um pedido do TM (pro e pública) com os jogadores de um clube do índice (o nome do clube e o do jogador
// dão a chave "br-<clube>__<jogador>", como as fotos do TM)
const arqIndice = path.join(RAIZ, 'assets/rostos-reais/br.json');
const indice = fs.existsSync(arqIndice) ? JSON.parse(fs.readFileSync(arqIndice, 'utf8')) : {};
const porClube = {};
for (const [k, v] of Object.entries(indice)) { const [cl] = k.slice(3).split('__'); (porClube[cl] ??= []).push(v.nome); }
const [clube, nomes] = Object.entries(porClube).sort((a, b) => b[1].length - a[1].length)[0] ?? ['', []];
function pedidoRostos(edicao) {
  const casa = timeTM(clube.replace(/-/g, ' '), 'CAS', '4-3-3', 80, 11), fora = timeTM('Visitante Teste', 'VIS', '4-2-3-1', 80, 23);
  casa.players.forEach((p, i) => { if (nomes[i]) p.nomeCompleto = nomes[i]; });
  return { v: 2, id: 'rr' + edicao, titulo: 'R', origem: 'teste', userSide: 'home', controle: null, edicao,
    partida: { neutro: true, publico: 0.8, classico: false, nomeClassico: null, competicao: 'Teste' }, home: casa, away: fora };
}
/**
 * Troca o shader do corpo novo por uma VARIANTE (C9b e C11): o texto `pref` antes do fragment shader (macros e funções) e,
 * se `troca` = [de, para], a troca dele; `null` volta ao shader de sempre. Os materiais das malhas humano-lod*, achados na
 * cena pela torcida; o customProgramCacheKey novo força o three.js a compilar de novo.
 */
async function varianteCorpo(pg, nome, pref = '', troca = null) {
  return pg.evaluate(([nome, pref, troca]) => {

    const g = window.__golaco;
    let o = g.estadio.torcidaObj?.mesh ?? null;
    while (o && o.parent) o = o.parent;
    const mats = [];
    o?.traverse(x => { if (/^humano-lod/.test(x.name) && x.material && !mats.includes(x.material)) mats.push(x.material); });
    for (const mat of mats) {
      mat.__orig ??= { obc: mat.onBeforeCompile, chave: mat.customProgramCacheKey };
      const { obc, chave } = mat.__orig;
      if (!nome) { mat.onBeforeCompile = obc; mat.customProgramCacheKey = chave; }
      else {
        mat.onBeforeCompile = (sh, r) => { obc(sh, r); if (troca) sh.fragmentShader = sh.fragmentShader.replace(troca[0], troca[1]); sh.fragmentShader = pref + sh.fragmentShader; };
        mat.customProgramCacheKey = () => 'teste-corpo-' + nome;
      }
      mat.needsUpdate = true;
    }
    g.relogio.avancar(0.01); g.desenhar();
    return mats.length;
  }, [nome, pref, troca]);
}
// a máscara da parte (a cabeça em vermelho puro, o corpo em verde puro), no fim do fragment shader
const MASCARA_PARTE = ['#include <dithering_fragment>', '#include <dithering_fragment>\n\tgl_FragColor = vec4(vParte, 1.0 - vParte, 0.0, 1.0);'];
// a máscara da parte com o COURO do penteado (o cabelo pintado na pele da cabeça, gCobCabelo) em azul: a cabeça em vermelho,
// o couro em magenta
const MASCARA_COURO = ['#include <dithering_fragment>', '#include <dithering_fragment>\n\tgl_FragColor = vec4(vParte, 1.0 - vParte, vParte * step(0.5, gCobCabelo), 1.0);'];

/**
 * C9: closes da cabeça de costas de um jogador com rosto real, o mesmo quadro com e sem o mapa de normais do pano (o
 * normalScale do material do corpo, achado na cena pela torcida): o |ΔL*| no disco do meio da tela (só cabeça). C9b: a
 * NUCA até a gola (a câmera a 0,8 m atrás da junta do pescoço): o mesmo |ΔL*| nos pixels da PARTE da cabeça (a malha da
 * cabeça desce até a base do pescoço; a máscara da parte vem de uma variante do shader) e, informativos, o degrau de tom na
 * emenda cabeça–corpo (a gola) e a costura do meio (a linha vertical u ≈ 0 / u ≈ 1 da ilha da cabeça).
 */
async function nucaDeCostas(pg) {
  await pg.evaluate(() => {
    const g = window.__golaco;
    g.relogio.usarManual(true);
    g.pausar(true);
    document.documentElement.classList.add('sem-hud');
  });
  // um jogador de linha da casa (os rostos reais) — o 6º da lista; a câmera olha a CABEÇA da pose do jogo (anim.js)
  const alvo = await pg.evaluate(async () => {
    const g = window.__golaco, A = await import(new URL('js/anim.js', location.href).href);
    const js = g.mundo.jogadores.filter(j => j.time === 0 && j.posicao !== 'GOL');
    const j = js[Math.min(5, js.length - 1)];
    if (!j) return null;
    const po = A.pose(j, g.mundo, new Float32Array(A.NJ * 3)), c = A.J.cabeca * 3;
    const n = A.J.pescoco * 3;
    return { id: j.id, x: po[c], y: po[c + 1], z: po[c + 2], rumo: j.rumo, pescoco: [po[n], po[n + 1], po[n + 2]] };
  });
  if (!alvo) return { erro: 'sem jogador' };
  const vistas = [];
  for (const [nome, ang] of [['costas', Math.PI], ['3/4 atrás', Math.PI * 0.78]]) {
    const a = alvo.rumo + ang;
    const ok = await pg.evaluate(([de, para]) => {
      const g = window.__golaco;
      g.cameraLivre({ de, para, fov: 22 });
      // o material do corpo novo: a cena pela torcida (subindo até a raiz)
      let o = g.estadio.torcidaObj?.mesh ?? null;
      while (o && o.parent) o = o.parent;
      const malha = o?.getObjectByName?.('humano-lod0');
      window.__matCorpo = malha?.material ?? null;
      g.relogio.avancar(0.01); g.desenhar();
      return !!window.__matCorpo?.normalScale;
    }, [[alvo.x + Math.cos(a), alvo.y + 0.06, alvo.z + Math.sin(a)], [alvo.x, alvo.y, alvo.z]]);
    if (!ok) return { erro: 'material do corpo não achado' };
    // (a captura do Chromium sem GPU é lenta com a máquina carregada: o prazo largo, como no teste-cenas-tela)
    const com = (await pg.screenshot({ type: 'png', timeout: 180000 })).toString('base64');
    await pg.evaluate(() => { const m = window.__matCorpo; m.__ns = m.normalScale.x; m.normalScale.set(0, 0); window.__golaco.desenhar(); });
    const sem = (await pg.screenshot({ type: 'png', timeout: 180000 })).toString('base64');
    if (PRINTS) { fs.mkdirSync(PRINTS, { recursive: true }); const n = nome.replace(/\W+/g, '-'); fs.writeFileSync(path.join(PRINTS, `nuca-${n}-com.png`), Buffer.from(com, 'base64')); fs.writeFileSync(path.join(PRINTS, `nuca-${n}-sem.png`), Buffer.from(sem, 'base64')); }
    await pg.evaluate(() => { const m = window.__matCorpo; m.normalScale.set(m.__ns, m.__ns); window.__golaco.desenhar(); });
    const r = await pg.evaluate(async ([a, b]) => {
      const ler = async s => {
        const img = new Image(); img.src = 'data:image/png;base64,' + s; await img.decode();
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
        const g2 = c.getContext('2d'); g2.drawImage(img, 0, 0);
        return { d: g2.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
      };
      const A = await ler(a), B = await ler(b);
      const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const L = (d, i) => { const Y = 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]); return Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y; };
      // o disco do meio: 0,065 m em volta do ponto olhado (a 1 m com 22° de campo: ~120 px na altura de 720)
      const cx = A.w / 2, cy = A.h / 2, raio = 0.065 / Math.tan(11 * Math.PI / 180) * (A.h / 2);
      const dl = [];
      for (let y = Math.floor(cy - raio); y <= cy + raio; y++) for (let x = Math.floor(cx - raio); x <= cx + raio; x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 > raio * raio) continue;
        const i = (y * A.w + x) * 4;
        dl.push(Math.abs(L(A.d, i) - L(B.d, i)));
      }
      dl.sort((p, q) => p - q);
      const pc = f => dl[Math.min(dl.length - 1, Math.floor(f * dl.length))];
      return { n: dl.length, p50: pc(0.5), p95: pc(0.95), p99: pc(0.99), max: dl[dl.length - 1] };
    }, [com, sem]);
    vistas.push({ nome, ...r });
  }
  // C9b: a nuca até a gola — a câmera a 0,8 m atrás da junta do pescoço (com e sem o mapa de normais e a máscara da parte)
  {
    const a = alvo.rumo + Math.PI, [nx, ny, nz] = alvo.pescoco;
    await pg.evaluate(([de, para]) => { const g = window.__golaco; g.cameraLivre({ de, para, fov: 22 }); g.relogio.avancar(0.01); g.desenhar(); },
      [[nx + Math.cos(a) * 0.8, ny + 0.02, nz + Math.sin(a) * 0.8], [nx, ny, nz]]);
    const com = (await pg.screenshot({ type: 'png', timeout: 180000 })).toString('base64');
    await pg.evaluate(() => { const m = window.__matCorpo; m.__ns = m.normalScale.x; m.normalScale.set(0, 0); window.__golaco.desenhar(); });
    const sem = (await pg.screenshot({ type: 'png', timeout: 180000 })).toString('base64');
    await pg.evaluate(() => { const m = window.__matCorpo; m.normalScale.set(m.__ns, m.__ns); window.__golaco.desenhar(); });
    await varianteCorpo(pg, 'parte', '', MASCARA_PARTE);
    const parte = (await pg.screenshot({ type: 'png', timeout: 180000 })).toString('base64');
    await varianteCorpo(pg, null);
    if (PRINTS) { fs.mkdirSync(PRINTS, { recursive: true }); for (const [n, b] of [['com', com], ['sem', sem], ['parte', parte]]) fs.writeFileSync(path.join(PRINTS, `pescoco-${n}.png`), Buffer.from(b, 'base64')); }
    const r = await pg.evaluate(async ([a, b, c]) => {
      const ler = async s => {
        const img = new Image(); img.src = 'data:image/png;base64,' + s; await img.decode();
        const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
        const g2 = cv.getContext('2d'); g2.drawImage(img, 0, 0);
        return { d: g2.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height };
      };
      const A = await ler(a), B = await ler(b), M = await ler(c), W = A.w, H = A.h;
      const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const L = (d, i) => { const Y = 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]); return Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y; };
      const parte = new Int8Array(W * H); // 1 cabeça, 2 corpo, 0 o resto
      for (let i = 0; i < W * H; i++) { const r2 = M.d[i * 4], g2 = M.d[i * 4 + 1], b2 = M.d[i * 4 + 2]; parte[i] = r2 > 230 && g2 < 25 && b2 < 25 ? 1 : g2 > 230 && r2 < 25 && b2 < 25 ? 2 : 0; }
      // os pixels da cabeça com e sem o mapa de normais
      const dl = [];
      for (let i = 0; i < W * H; i++) if (parte[i] === 1) dl.push(Math.abs(L(A.d, i * 4) - L(B.d, i * 4)));
      dl.sort((p, q) => p - q);
      const pc = (l, f) => l.length ? l[Math.min(l.length - 1, Math.floor(f * l.length))] : NaN;
      // a emenda cabeça → corpo (de cima para baixo em cada coluna): o tom 2–4 px acima × 2–4 px abaixo (informativo). Entre a
      // cabeça e o corpo da máscara cabem até 2 pixels de nenhuma das duas cores (item 45, C15: com o MSAA da Média o pixel da
      // fronteira mistura o vermelho e o verde — a coluna com os dois colados caía de ~410 para ~110, e a medida, para a metade)
      const em = [];
      const vaoAte = (i, y) => { for (let g = 0; g <= 2 && y + 1 + g < H; g++) { const k = parte[i + (1 + g) * W]; if (k === 2) return g; if (k !== 0) return -1; } return -1; };
      for (let x = 0; x < W; x++) for (let y = 4; y < H - 7; y++) {
        const i = y * W + x;
        if (parte[i] !== 1) continue;
        const g = vaoAte(i, y);
        if (g < 0) continue;
        let ac = 0, ab = 0;
        for (let k = 2; k <= 4; k++) { ac += L(A.d, (i - k * W) * 4); ab += L(A.d, (i + (k + 1 + g) * W) * 4); }
        em.push(Math.abs(ac - ab) / 3);
      }
      em.sort((p, q) => p - q);
      // a costura do meio (informativo): na faixa da cabeça logo acima da emenda, a mediana de 9 linhas por coluna e o
      // maior degrau entre colunas vizinhas no meio da tela (±60 px)
      let yEm = 0, nEm = 0;
      for (let y = 0; y < H - 3; y++) for (let x = (W >> 1) - 60; x < (W >> 1) + 60; x++) if (parte[y * W + x] === 1 && vaoAte(y * W + x, y) >= 0) { yEm += y; nEm++; }
      let costura = NaN;
      if (nEm) {
        const y0 = Math.round(yEm / nEm) - 40, col = [];
        for (let x = (W >> 1) - 60; x < (W >> 1) + 60; x++) { const v = []; for (let y = y0 - 4; y <= y0 + 4; y++) if (parte[y * W + x] === 1) v.push(L(A.d, (y * W + x) * 4)); v.sort((p, q) => p - q); col.push(v.length ? v[v.length >> 1] : NaN); }
        costura = 0;
        for (let k = 1; k < col.length; k++) if (Number.isFinite(col[k]) && Number.isFinite(col[k - 1])) costura = Math.max(costura, Math.abs(col[k] - col[k - 1]));
      }
      return { n: dl.length, p50: pc(dl, 0.5), p95: pc(dl, 0.95), p99: pc(dl, 0.99), max: dl[dl.length - 1] ?? NaN, emenda: { n: em.length, p50: pc(em, 0.5), p90: pc(em, 0.9) }, costura };
    }, [com, sem, parte]);
    vistas.push({ nome: 'nuca até a gola', pescoco: true, ...r });
  }
  return { id: alvo.id, vistas };
}

/**
 * C11: as BORDAS dos decalques (item 63: "retângulos tracejados brancos em volta dos números e patrocínios"; R1-2 da
 * revisão). No mesmo pedido pro, closes do 6º jogador da casa (frente e lado a 1 m: peito, fornecedor, ombro e manga; costas
 * a 2,5 m: o número e os de cima/baixo dele; sem NENHUM outro jogador no quadro das 3 vistas — senão o 1º de linha depois dele
 * que cumpre, ou a partida anda até um), a página parada, o MESMO quadro com 4 variantes do shader:
 *   A o de sempre; B as leituras com derivada IMPLÍCITA (textureGrad e textureLod viram texture(): a derivada de dentro do
 *   desvio, o que o item 63 tirou); Dch/Dvz a caixa CHEIA e VAZIA (textureGrad → 1 e → 0: a caixa de cada decalque e de
 *   cada célula de dígito na tela, a cor do decalque sobre a camisa).
 * Medidas: (a) longe da borda das caixas (a mais de 2 px), A = B: |ΔL*| > 2 em ≤ 0,01% dos pixels — o gradiente analítico
 * de cada projeção dá o mesmo mip da derivada implícita (um fator errado — o kk do logo, a célula 2 × 1 do dígito, o 0,1 do
 * atlas — muda o mip dentro das caixas; a cabeça entra aqui também: o textureLod com o nível da conta = o texture());
 * (b) nas vistas de 1 m (sem o número), na faixa de ±2 px da borda da caixa de cada logo, o B difere do A (o texture()
 * implícito dentro do desvio pega o mip errado nos quads da borda — o SwiftShader mostra uma parte: os PONTOS mais escuros,
 * o pontinho cinza no canto da caixa e a linha pontilhada na manga, e os BLOCOS mais claros, o decalque de cima apagando o
 * de baixo em quads): ≥ 5 px diferentes (a sonda mostra o defeito neste navegador) e, nos pontos, o A = a camisa (= Dvz,
 * |ΔL*| ≤ 3). Voltar ao texture() faz A = B: nada difere — reprova; na base (7cb052ad), o mesmo (o shader dela é o
 * implícito). (02/12) A faixa conta só dentro do corpo de um jogador (a parte, P, a ≥ 2 px da silhueta): o fundo não tem logo
 * e a torcida que muda um pixel entre as fotos punha "sujos" nela. (A faixa inteira
 * NÃO se compara com a caixa vazia: de perto a margem de 8 texels da máscara é 1–2 px na tela e o mip grosso traz o logo
 * até a borda.) O logo encostado na borda da máscara é o C10.
 */
async function bordasDecalques(pg) {
  // a vista SEM COINCIDÊNCIA é condição do teste: nenhum OUTRO jogador no quadro das 3 vistas. Um corpo ao fundo tem os
  // decalques de 1–3 px, inteiros dentro da faixa de ±2 px da borda da caixa, e ali o implícito pega outro mip DO LOGO (não o
  // tracejado da caixa: o ponto mais escuro com o de sempre ≠ a camisa) — com as regras da B a partida chegou aqui com um
  // companheiro a ~30 m atrás do peito do 6º e o C11b achou 1 "sujo" nele (no CI e aqui, o mesmo pixel). O 6º jogador da casa
  // primeiro, depois os outros de linha; sem nenhum livre, a partida anda 0,5 s e procura de novo (até 2 min de jogo).
  const alvo = await pg.evaluate(async () => {
    const g = window.__golaco, A = await import(new URL('js/anim.js', location.href).href);
    const tv = Math.tan((22 * Math.PI) / 360), th = (tv * innerWidth) / innerHeight;
    const montar = j => {
      const po = A.pose(j, g.mundo, new Float32Array(A.NJ * 3)), J = A.J;
      const m = (a, b) => [0, 1, 2].map(k => (po[a * 3 + k] + po[b * 3 + k]) / 2);
      return { id: j.id, rumo: j.rumo, costas: m(J.peito, J.lombar), peito: m(J.peito, J.pescoco), ombro: [0, 1, 2].map(k => po[J.ombroD * 3 + k]) };
    };
    // quantos outros jogadores entram no quadro da vista (a câmera da foto: o corpo de 0 a 1,9 m, com 0,4 m de folga)
    const noQuadro = (al, ang, p, d) => {
      const a = al.rumo + ang, de = [p[0] + Math.cos(a) * d, p[1] + 0.05, p[2] + Math.sin(a) * d];
      let f = [p[0] - de[0], p[1] - de[1], p[2] - de[2]];
      const lf = Math.hypot(...f); f = f.map(x => x / lf);
      let r = [-f[2], 0, f[0]];
      const lr = Math.hypot(...r); r = r.map(x => x / lr);
      const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      return g.mundo.jogadores.filter(o => o.id !== al.id && [0.1, 0.95, 1.8].some(y => {
        const v = [o.x - de[0], y - de[1], o.z - de[2]], z = v[0] * f[0] + v[1] * f[1] + v[2] * f[2];
        if (z < 0.2) return false;
        return Math.abs(v[0] * r[0] + v[1] * r[1] + v[2] * r[2]) <= z * th + 0.4 && Math.abs(v[0] * u[0] + v[1] * u[1] + v[2] * u[2]) <= z * tv + 0.4;
      })).length;
    };
    const livre = al => noQuadro(al, 0, al.peito, 1) + noQuadro(al, Math.PI / 2, al.ombro, 1) + noQuadro(al, Math.PI, al.costas, 2.5) === 0;
    const sexto = js => (js.length ? js[Math.min(5, js.length - 1)] : null);
    let passos = 0;
    for (let volta = 0; volta <= 240; volta++) {
      const js = g.mundo.jogadores.filter(j => j.time === 0 && j.posicao !== 'GOL');
      if (!js.length) return null;
      const ordem = [...js.slice(5), ...js.slice(0, 5)];
      for (const j of ordem) { const al = montar(j); if (livre(al)) return { ...al, passos, sexto: j === sexto(js) }; }
      g.pausar(false);
      for (let k = 0; k < 30; k++) { g.relogio.avancar(1000 / 60, { desenhar: false }); passos++; }
      g.pausar(true);
    }
    return { erro: `nenhuma vista sem outro jogador no quadro em ${passos} passos` };
  });
  if (!alvo) return { erro: 'sem jogador' };
  if (alvo.erro) return { erro: alvo.erro };
  const vistas = [
    { nome: 'frente 1 m', ang: 0, alvo: alvo.peito, d: 1, borda: true },
    { nome: 'lado 1 m', ang: Math.PI / 2, alvo: alvo.ombro, d: 1, borda: true },
    { nome: 'costas 2,5 m', ang: Math.PI, alvo: alvo.costas, d: 2.5, borda: false },
  ];
  const foto = async v => {
    const a = alvo.rumo + v.ang;
    await pg.evaluate(([de, para]) => { const g = window.__golaco; g.cameraLivre({ de, para, fov: 22 }); g.relogio.avancar(0.01); g.desenhar(); },
      [[v.alvo[0] + Math.cos(a) * v.d, v.alvo[1] + 0.05, v.alvo[2] + Math.sin(a) * v.d], v.alvo]);
    return (await pg.screenshot({ type: 'png', timeout: 180000 })).toString('base64');
  };
  const VARIANTES = [
    ['A', null],
    ['B', '#define textureGrad(s, p, dx, dy) texture(s, p)\n#define textureLod(s, p, l) texture(s, p)\n'],
    ['Dch', '#define textureGrad(s, p, dx, dy) vec4(1.0)\n'],
    ['Dvz', '#define textureGrad(s, p, dx, dy) vec4(0.0)\n'],
  ];
  const img = Object.fromEntries(vistas.map(v => [v.nome, {}]));
  for (const [nome, pref] of VARIANTES) {
    await varianteCorpo(pg, pref ? 'c11-' + nome : null, pref ?? '');
    for (const v of vistas) img[v.nome][nome] = await foto(v);
  }
  // (02/12) e a parte (P): os pixels dos jogadores — a faixa da borda dos logos fica no corpo
  await varianteCorpo(pg, 'c11-P', '', MASCARA_PARTE);
  for (const v of vistas) img[v.nome].P = await foto(v);
  await varianteCorpo(pg, null);
  if (PRINTS) { fs.mkdirSync(PRINTS, { recursive: true }); for (const v of vistas) for (const [n, b] of Object.entries(img[v.nome])) fs.writeFileSync(path.join(PRINTS, `decal-${v.nome.replace(/\W+/g, '-')}-${n}.png`), Buffer.from(b, 'base64')); }
  const res = [];
  for (const v of vistas) {
    const r = await pg.evaluate(async ([a, b, ch, vz, pm, borda]) => {
      const ler = async s => {
        const im = new Image(); im.src = 'data:image/png;base64,' + s; await im.decode();
        const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
        const g2 = cv.getContext('2d'); g2.drawImage(im, 0, 0);
        return { d: g2.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height };
      };
      const A = await ler(a), B = await ler(b), CH = await ler(ch), VZ = await ler(vz), PM = await ler(pm), W = A.w, H = A.h;
      // (02/12) a faixa da borda dos logos conta só DENTRO do corpo de um jogador (a parte, P; a ≥ 2 px da silhueta): o fundo
      // não tem logo, e a torcida que muda um pixel entre a 1ª foto (o de sempre) e as outras punha "sujos" na faixa (o 1001
      // do #673: (307, 45), a borda de uma faixa da torcida, |ΔL*| 26,9 — e a caixa cheia × vazia também difere ali)
      const corpo = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) {
        const r0 = PM.d[i * 4], g0 = PM.d[i * 4 + 1], b0 = PM.d[i * 4 + 2];
        if (((r0 > 200 && g0 < 60) || (g0 > 200 && r0 < 60)) && b0 < 60) corpo[i] = 1;
      }
      let foraCorpo = 0;
      const noCorpo = i => {
        const x = i % W, y = (i / W) | 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const yy = y + dy, xx = x + dx;
          if (yy >= 0 && yy < H && xx >= 0 && xx < W && !corpo[yy * W + xx]) return false;
        }
        return true;
      };
      const lin = x => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
      const L = (d, i) => { const Y = 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]); return Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y; };
      const caixa = new Uint8Array(W * H);
      let nCaixa = 0;
      for (let i = 0; i < W * H; i++) if (Math.abs(L(CH.d, i * 4) - L(VZ.d, i * 4)) > 3) { caixa[i] = 1; nCaixa++; }
      // a faixa da borda: a menos de 2 px (Chebyshev) de um pixel do outro lado
      const perto = new Uint8Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x;
        let mud = false;
        for (let dy = -2; dy <= 2 && !mud; dy++) for (let dx = -2; dx <= 2; dx++) {
          const yy = y + dy, xx = x + dx;
          if (yy < 0 || yy >= H || xx < 0 || xx >= W) continue;
          if (caixa[yy * W + xx] !== caixa[i]) { mud = true; break; }
        }
        if (mud) perto[i] = 1;
      }
      // (11/12) as caixas vistas de QUINA ficam fora da faixa: uma caixa mais fina que a faixa (o miolo a ≥ 3 px da borda com
      // < 10% dela) é toda faixa, e o desenho do logo (a ≥ 8 texels da caixa na máscara, < 1 px na tela de quina) cai nela —
      // o de sempre ali é o próprio traço do logo, não a camisa. Com o goleiro fora do filtro (o alvo passou a ser um da casa
      // de branco), o logo da gola do 1002 de lado: 202 px de caixa, 1 px de miolo, 4 pontos e 1 "sujo" (|ΔL*| 3,6: a ponta
      // do traço; o implícito só o borra). As outras caixas do mesmo quadro: 0 sujos
      const dist = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) dist[i] = caixa[i] ? 1e9 : 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x; if (!dist[i]) continue;
        let v = dist[i];
        if (x > 0) v = Math.min(v, dist[i - 1] + 1); if (y > 0) v = Math.min(v, dist[i - W] + 1);
        if (x > 0 && y > 0) v = Math.min(v, dist[i - W - 1] + 1); if (x < W - 1 && y > 0) v = Math.min(v, dist[i - W + 1] + 1);
        dist[i] = v;
      }
      for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
        const i = y * W + x; if (!dist[i]) continue;
        let v = dist[i];
        if (x < W - 1) v = Math.min(v, dist[i + 1] + 1); if (y < H - 1) v = Math.min(v, dist[i + W] + 1);
        if (x < W - 1 && y < H - 1) v = Math.min(v, dist[i + W + 1] + 1); if (x > 0 && y < H - 1) v = Math.min(v, dist[i + W - 1] + 1);
        dist[i] = v;
      }
      const rot = new Int32Array(W * H), tam = [0], mio = [0];
      for (let i0 = 0; i0 < W * H; i0++) {
        if (!caixa[i0] || rot[i0]) continue;
        const k = tam.length; tam.push(0); mio.push(0);
        const pilha = [i0]; rot[i0] = k;
        while (pilha.length) {
          const i = pilha.pop(); tam[k]++; if (dist[i] >= 4) mio[k]++;
          const x = i % W, y = (i / W) | 0;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const xx = x + dx, yy = y + dy, j = yy * W + xx;
            if (xx >= 0 && yy >= 0 && xx < W && yy < H && caixa[j] && !rot[j]) { rot[j] = k; pilha.push(j); }
          }
        }
      }
      const deQuina = k => mio[k] < 0.1 * tam[k];
      // perto (≤ 2 px) de uma caixa de quina e de nenhuma outra
      const soQuina = new Uint8Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x; if (!perto[i]) continue;
        let q = false, boa = false;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const k = rot[yy * W + xx]; if (!k) continue;
          if (deQuina(k)) q = true; else boa = true;
        }
        if (q && !boa) soQuina[i] = 1;
      }
      let quina = 0;
      // (10/12) longe da borda também só DENTRO do corpo (a ≥ 2 px da silhueta), como a faixa: as variantes só trocam o shader
      // do corpo, e fora dele o que difere é a torcida entre as fotos — no #675, com o mesmo código e o mesmo instante, 74/33/10
      // px numa rodada e 12/105/32 na outra (o lado reprovava: ≤ 0,01% = 91 px), todos no alto do quadro, 0 no corpo
      let longe = 0, longeRuim = 0, longeMax = 0, longeFora = 0, faixa = 0, difer = 0, apaga = 0, pontos = 0, sujos = 0, sujoMax = 0, ex = '';
      for (let i = 0; i < W * H; i++) {
        const la = L(A.d, i * 4), lb = L(B.d, i * 4);
        if (!perto[i]) {
          const dd = Math.abs(la - lb);
          if (!corpo[i] || !noCorpo(i)) { if (dd > 2) longeFora++; continue; }
          longe++;
          if (dd > 2) longeRuim++;
          if (dd > longeMax) longeMax = dd;
        } else if (borda) {
          if (!noCorpo(i)) { foraCorpo++; continue; }
          if (soQuina[i]) { quina++; continue; }
          faixa++;
          // o defeito do implícito na faixa: onde o B difere do A — os PONTOS (o B mais escuro: ali o A tem de ser a camisa,
          // = a caixa vazia) e os BLOCOS (o B mais claro: o decalque de cima lido no mip errado apaga o de baixo em blocos de
          // 2 × 2, o "retângulo branco")
          if (Math.abs(la - lb) > 4) difer++;
          if (lb > la + 4) apaga++;
          if (lb < la - 4) {
            pontos++;
            const dd = Math.abs(la - L(VZ.d, i * 4));
            if (dd > 3) { sujos++; ex ||= `(${i % W}, ${Math.floor(i / W)})`; }
            if (dd > sujoMax) sujoMax = dd;
          }
        }
      }
      return { nCaixa, longe, longeRuim, longeMax, longeFora, faixa, difer, apaga, pontos, sujos, sujoMax, ex, foraCorpo, quina };
    }, [img[v.nome].A, img[v.nome].B, img[v.nome].Dch, img[v.nome].Dvz, img[v.nome].P, v.borda]);
    res.push({ nome: v.nome, borda: v.borda, ...r });
  }
  return { id: alvo.id, sexto: alvo.sexto, passos: alvo.passos, vistas: res };
}
/**
 * C17–C19: a FORMA da cabeça. O close de frente (a 1,1 m, 15° de campo) e a 3/4 e de costas do rosto de um jogador da casa
 * com rosto real, a página parada, o MESMO quadro com a forma e sem ela (a variante do vertex shader que zera o
 * deslocamento: `formaLe` → zero) e a máscara da parte (a cabeça em vermelho). Mede: os pixels da cabeça que mudam (frente),
 * o |ΔL*| de costas, os buracos dentro da silhueta da cabeça e as chamadas.
 */
async function formaNoRosto(pg) {
  await pg.evaluate(() => {
    const g = window.__golaco;
    g.relogio.usarManual(true);
    g.pausar(true);
    document.documentElement.classList.add('sem-hud');
  });
  const alvo = await pg.evaluate(async () => {
    const g = window.__golaco, A = await import(new URL('js/anim.js', location.href).href);
    const js = g.mundo.jogadores.filter(j => j.time === 0 && j.posicao !== 'GOL');
    const j = js[Math.min(2, js.length - 1)];
    if (!j) return null;
    const po = A.pose(j, g.mundo, new Float32Array(A.NJ * 3)), c = A.J.cabeca * 3;
    return { id: j.id, x: po[c], y: po[c + 1], z: po[c + 2], rumo: j.rumo };
  });
  if (!alvo) return { erro: 'sem jogador' };
  const variante = async nome => pg.evaluate(nome => {
    const g = window.__golaco;
    let o = g.estadio.torcidaObj?.mesh ?? null; while (o && o.parent) o = o.parent;
    const mats = []; o?.traverse(x => { if (/^humano-lod/.test(x.name) && x.material && !mats.includes(x.material)) mats.push(x.material); });
    for (const mat of mats) {
      mat.__origF ??= { obc: mat.onBeforeCompile, chave: mat.customProgramCacheKey };
      const { obc, chave } = mat.__origF;
      if (!nome) { mat.onBeforeCompile = obc; mat.customProgramCacheKey = chave; }
      else {
        mat.onBeforeCompile = (sh, r) => {
          obc(sh, r);
          if (nome.includes('sem')) sh.vertexShader = sh.vertexShader.replace('formaLe(_dp, _dn);', '_dp = vec3(0.0); _dn = vec3(0.0);');
          if (nome.includes('parte')) sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n\tgl_FragColor = vec4(vParte, 1.0 - vParte, 0.0, 1.0);');
        };
        mat.customProgramCacheKey = () => 'teste-forma-' + nome;
      }
      mat.needsUpdate = true;
    }
    // as chamadas das malhas do corpo novo num quadro (o onAfterRender de cada humano-lod, também o da sombra): o total do
    // quadro varia com o que chega sozinho (a torcida, um logo, a sombra refeita depois da troca do programa) e não serve
    // para comparar a forma; o que a forma não pode fazer é desenhar o corpo mais vezes
    g.relogio.avancar(0.01); g.desenhar();
    let n = 0;
    const malhas = []; o?.traverse(x => { if (/^humano-lod/.test(x.name)) malhas.push(x); });
    for (const m of malhas) { m.__oar ??= m.onAfterRender; m.onAfterRender = (...a) => { n++; m.__oar?.(...a); }; }
    g.desenhar();
    for (const m of malhas) m.onAfterRender = m.__oar;
    return { n: mats.length, chamadas: n };
  }, nome);
  const vistas = [['frente', 0, 1.1], ['3/4', 0.65, 1.1], ['costas', Math.PI, 1.2]];
  const img = {}, cham = {};
  for (const [nome, ang, D] of vistas) {
    const a = alvo.rumo + ang;
    await pg.evaluate(([de, para]) => { const g = window.__golaco; g.cameraLivre({ de, para, fov: 15 }); g.relogio.avancar(0.01); g.desenhar(); },
      [[alvo.x + Math.cos(a) * D, alvo.y + 0.06, alvo.z + Math.sin(a) * D], [alvo.x, alvo.y + 0.03, alvo.z]]);
    img[nome] = {};
    for (const v of ['com', 'sem', 'parte-com', 'parte-sem']) {
      const r = await variante(v === 'com' ? null : v);
      cham[nome + v] = r.chamadas;
      img[nome][v] = (await pg.screenshot({ type: 'png', timeout: 180000 })).toString('base64');
    }
    // o de sempre de novo DEPOIS das variantes: o que chega sozinho entre um quadro e outro (a torcida, um logo) não conta
    // como diferença da forma — as chamadas comparadas são as do de sempre logo depois e as sem a forma
    cham[nome + 'com'] = (await variante(null)).chamadas;
  }
  if (PRINTS) { fs.mkdirSync(PRINTS, { recursive: true }); for (const [n, o] of Object.entries(img)) for (const [m, b] of Object.entries(o)) fs.writeFileSync(path.join(PRINTS, `forma-${n.replace(/\W+/g, '-')}-${m}.png`), Buffer.from(b, 'base64')); }
  const res = {};
  for (const [nome] of vistas) {
    res[nome] = await pg.evaluate(async ([a, b, ma, mb]) => {
      const ler = async s => {
        const im = new Image(); im.src = 'data:image/png;base64,' + s; await im.decode();
        const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
        const g2 = cv.getContext('2d'); g2.drawImage(im, 0, 0);
        return { d: g2.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height };
      };
      const A = await ler(a), B = await ler(b), MA = await ler(ma), MB = await ler(mb), W = A.w, H = A.h;
      const lin = x => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
      const L = (d, i) => { const Y = 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]); return Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y; };
      const cab = M => { const m = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) { const r = M.d[i * 4], g = M.d[i * 4 + 1], bb = M.d[i * 4 + 2]; m[i] = r > 200 && g < 60 && bb < 60 ? 1 : 0; } return m; };
      const ca = cab(MA), cb = cab(MB);
      // os buracos: pixels fora da cabeça que a borda da imagem não alcança andando por fora da cabeça (e do corpo)
      const buracos = (m, M) => {
        const corpo = i => M.d[i * 4 + 1] > 200 && M.d[i * 4] < 60;
        const vis = new Uint8Array(W * H), fila = [];
        for (let x = 0; x < W; x++) for (const y of [0, H - 1]) { const i = y * W + x; if (!m[i]) { vis[i] = 1; fila.push(i); } }
        for (let y = 0; y < H; y++) for (const x of [0, W - 1]) { const i = y * W + x; if (!m[i] && !vis[i]) { vis[i] = 1; fila.push(i); } }
        while (fila.length) {
          const i = fila.pop(), x = i % W, y = (i / W) | 0;
          for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && !vis[j] && !m[j]) { vis[j] = 1; fila.push(j); }
        }
        let n = 0; for (let i = 0; i < W * H; i++) if (!m[i] && !vis[i] && !corpo(i)) n++;
        return n;
      };
      let nCab = 0, mudam = 0; const dl = [];
      for (let i = 0; i < W * H; i++) {
        if (!(ca[i] && cb[i])) continue;
        nCab++;
        const d = Math.abs(L(A.d, i * 4) - L(B.d, i * 4));
        dl.push(d); if (d > 3) mudam++;
      }
      let silh = 0; for (let i = 0; i < W * H; i++) if (ca[i] !== cb[i]) silh++;
      dl.sort((p, q) => p - q);
      return { nCab, mudam, p99: dl.length ? dl[Math.floor(0.99 * (dl.length - 1))] : NaN, silh, burCom: buracos(ca, MA), burSem: buracos(cb, MB) };
    }, [img[nome].com, img[nome].sem, img[nome]['parte-com'], img[nome]['parte-sem']]);
  }
  return { id: alvo.id, res, cham };
}
/**
 * C20: as manchas escuras na pele lisa de cada rosto do índice (a textura da cabeça decodificada na página; o detector puro de
 * tools/lib/manchas-rosto.mjs com as regiões do molde).
 */
async function manchasNosRostos(pg) {
  return pg.evaluate(async ligas => {
    const { manchasRosto, manchasRosto2, marcosNoRetangulo, corDaPele, deltaE00, hexLab } = await import(new URL('tools/lib/manchas-rosto.mjs', location.href).href);
    const base = new URL('assets/rostos-reais/', location.href);
    // (item 54: os rostos de todas as ligas; cada chave na pasta da liga dela)
    const molde = await fetch(new URL('forma-molde.json', base)).then(r => r.json()), ind = {}, ligaDe = {};
    for (const l of ligas) {
      const t = await fetch(new URL(l + '.json', base)).then(r => (r.ok ? r.json() : {}));
      for (const [k, v] of Object.entries(t)) { ind[k] = v; ligaDe[k] = l; }
    }
    if (!molde.rosto?.testa) return { erro: 'o molde sem as regiões do rosto (rosto.testa, rosto.macas)' };
    const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
    const com = []; let n = 0;
    // C34/C35 (v5): as manchas v2 e a cor da pele no RETÂNGULO DO ROSTO (o que o close mostra), com os marcos do molde
    const v2 = molde.rosto.marcos ? [] : null, marcos = molde.rosto.marcos ? marcosNoRetangulo(molde.rosto.marcos, molde.rosto.ret, 512) : null;
    for (const k of Object.keys(ind)) {
      const im = new Image(); im.src = new URL(ligaDe[k] + '/' + k + '.webp', base).href; await im.decode();
      cv.width = im.width; cv.height = im.height; g.drawImage(im, 0, 0);
      const r = manchasRosto(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, molde.rosto);
      n++;
      if (r.pior > 0) com.push(`${k.slice(3)} (${r.regioes.filter(x => x.manchas.length).map(x => x.nome + ' ' + x.manchas.map(m => (100 * m.frac).toFixed(1) + '%/' + m.prof).join(',')).join('; ')})`);
      if (v2) {
        const id = new Image(); id.src = new URL(ligaDe[k] + '/' + k + '.rosto.webp', base).href; await id.decode();
        cv.width = 512; cv.height = 512; g.drawImage(id, 0, 0, 512, 512);
        const px = g.getImageData(0, 0, 512, 512).data, m2 = manchasRosto2(px, 512, marcos), cor = corDaPele(px, 512, marcos);
        v2.push({ k: k.slice(3), liga: ligaDe[k], frac: m2.frac, n: m2.n, salp: m2.salpicado, de: deltaE00(cor, hexLab(ind[k].pele)), cor: cor.map(x => +x.toFixed(1)), pele: ind[k].pele });
      }
    }
    return { n, com, v2 };
  }, LIGAS_ROSTOS);
}
/**
 * C4b (item 54): os rostos de DUAS LIGAS no mesmo jogo — um clube da 2ª liga da lista (a Premier League) em casa e um do br
 * fora, edição pro. Um jogador da casa vai com o nome trocado e a FOTO do TM no `foto` (o transferido: o main.js acha o rosto
 * pela foto antes do clube e do nome). Devolve o estado dos rostos, os endereços pedidos e os que responderam com erro.
 */
async function rostosDuasLigas() {
  const lerInd = l => { const a = path.join(RAIZ, `assets/rostos-reais/${l}.json`); return fs.existsSync(a) ? JSON.parse(fs.readFileSync(a, 'utf8')) : {}; };
  const maior = (ind, l) => {
    const pc = {};
    for (const k of Object.keys(ind)) (pc[k.slice(l.length + 1).split('__')[0]] ??= []).push(k);
    return Object.entries(pc).sort((a, b) => b[1].length - a[1].length)[0] ?? null;
  };
  const l2 = LIGAS_ROSTOS.find(l => l !== 'br') ?? 'en';
  const i1 = lerInd('br'), i2 = lerInd(l2), c1 = maior(i1, 'br'), c2 = maior(i2, l2);
  if (!c1 || !c2) return { erro: `sem o índice ${!c2 ? 'da ' + l2 : 'do br'} (assets/rostos-reais/${!c2 ? l2 : 'br'}.json)` };
  const casa = timeTM(c2[0].replace(/-/g, ' '), 'CAS', '4-3-3', 80, 11), fora = timeTM(c1[0].replace(/-/g, ' '), 'VIS', '4-2-3-1', 80, 23);
  // (a foto de cada um, como o TM pro manda — de OUTRA origem: o tm-fotos.js não a pede, o servidor do teste não serve o TM)
  const fotoDe = k => `http://outra-origem.invalid/legacy-total-match/assets/jogadores/${k}.jpg`;
  casa.players.forEach((p, i) => { if (c2[1][i]) { p.nomeCompleto = i2[c2[1][i]].nome; p.foto = fotoDe(c2[1][i]); } });
  fora.players.forEach((p, i) => { if (c1[1][i]) { p.nomeCompleto = i1[c1[1][i]].nome; p.foto = fotoDe(c1[1][i]); } });
  // o transferido: o nome trocado, a foto do TM no pedido (a chave só pela foto)
  const kFoto = c2[1][Math.min(2, c2[1].length - 1)], iFoto = Math.min(2, c2[1].length - 1);
  casa.players[iFoto].nomeCompleto = 'Nome Trocado Teste';
  // (o main.js só lê a chave do endereço)
  casa.players[iFoto].foto = fotoDe(kFoto);
  const ped = { v: 2, id: 'rr2l', titulo: 'R', origem: 'teste', userSide: 'home', controle: null, edicao: 'pro',
    partida: { neutro: true, publico: 0.8, classico: false, nomeClassico: null, competicao: 'Teste' }, home: casa, away: fora };
  const nav = await abrir({ largura: 1280, altura: 720 });
  await nav.contexto.addInitScript(([id, j]) => { localStorage.setItem('tm3d:pedido:' + id, j); }, [ped.id, JSON.stringify(ped)]);
  const pedidos = [], ruins = [];
  nav.pagina.on('request', r => pedidos.push(r.url()));
  nav.pagina.on('response', r => { if (r.status() >= 400 && /assets\/rostos-reais\//.test(r.url())) ruins.push(`${r.status()} ${r.url().replace(/^.*rostos-reais\//, '')}`); });
  nav.pagina.on('requestfailed', r => { if (/assets\/rostos-reais\//.test(r.url())) ruins.push(`falhou ${r.url().replace(/^.*rostos-reais\//, '')}`); });
  await nav.pagina.goto(srv.url + `index.html?tm=${ped.id}&q=media&replay=0&comemoracao=0&prejogo=0&hora=dia&corpo=humano&mocap=0&fisico=0`, { waitUntil: 'load' });
  await nav.pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto, null, { timeout: 180000 });
  await nav.pagina.waitForFunction(() => window.__golaco.estadio.corpo?.pronto || window.__golaco.estadio.corpo?.erro, null, { timeout: 120000 }).catch(() => {});
  await nav.pagina.evaluate(() => { const g = window.__golaco; g.relogio.usarManual(true); for (let i = 0; i < 60; i++) g.relogio.avancar(1000 / 60); });
  // (um quadro por segundo, com a página livre entre eles: com a máquina carregada, o waitForFunction que desenha a cada 100 ms
  // deixava a página sem folga e o molde não chegava em 90 s; com folga, os 19 chegam em ~10 s)
  let r = null;
  for (let t = 0; t < 120; t++) {
    r = await nav.pagina.evaluate(() => { window.__golaco.relogio.avancar(1000 / 60); return window.__golaco.estadio.corpo?.rostos ?? null; });
    if (r && r.pedidos > 0 && r.carregados >= r.pedidos && r.formas >= r.carregados) break;
    await new Promise(ok => setTimeout(ok, 1000));
  }
  const lista = await nav.pagina.evaluate(() => window.__golaco.estadio.cabelos.lista() ?? []);
  const err = nav.erros.slice();
  await nav.navegador.close();
  const rr = pedidos.filter(u => /assets\/rostos-reais\/[a-z0-9]+\/[^/]+\.webp$/.test(u) && !/\.rosto\.webp$/.test(u)).map(u => u.replace(/^.*rostos-reais\//, ''));
  const foraDaPasta = rr.filter(u => { const [pasta, arq] = u.split('/'); return !arq.startsWith(pasta + '-'); });
  // os índices das ligas que o pedido não tem (L6): nenhum pedido
  const outras = LIGAS_ROSTOS.filter(l => l !== 'br' && l !== l2);
  const indicesFora = pedidos.filter(u => outras.some(l => new RegExp(`assets/rostos-reais/${l}(-cabelo)?\\.json$`).test(u))).map(u => u.replace(/^.*rostos-reais\//, ''));
  return { r, l2, c1: c1[0], c2: c2[0], kFoto, chaveFoto: lista.find(x => x.chave === kFoto)?.chave ?? null, ruins, err, foraDaPasta,
    porLiga: Object.fromEntries(['br', l2].map(l => [l, rr.filter(u => u.startsWith(l + '/')).length])), outras, indicesFora };
}
/**
 * C21 e C22: o close de FRENTE (a 1,1 m e 15°) com o shader de sempre e com as variantes sem o retângulo do rosto (C21) e sem o
 * piso de luz (C22), e a máscara da parte. Mede, no meio do rosto (a caixa de 40% no meio da máscara da cabeça): o L* mediano
 * e a energia do Laplaciano do L*; no corpo, o |ΔL*| com e sem o piso. Cada um no rosto que serve a ele (abaixo); quando é o
 * mesmo jogador, um close só.
 */
async function rostoCopiaECola(pg) {
  // (itens 26 e 27, 02/12) o rosto NA SOMBRA é condição do C22, não premissa do instante (como o C32): esta seção roda depois
  // do cabelo, que anda a partida até o lance que serve ao C13, e o 3º da casa "de costas para o sol no começo" já estava ao
  // sol (o 1003: L* 66,9 com o piso, 64,8 sem). Na sombra: o rosto de costas para o sol (o rumo a ≥ 120° dele no chão) ou a
  // cabeça na sombra do estádio (sombra-estadio.js solEm, a máscara do chão). O 3º da casa quando ele serve; senão o que mais serve
  // (10/12) o goleiro sai pela posição ('GOL': o campo j.goleiro do filtro de antes não existe no jogador, e o 3º "de linha"
  // era o 3º com o goleiro). Sem ele, quando nenhum rosto da casa está na sombra no instante, a partida anda (pausada entre
  // as buscas) de 30 em 30 passos até um servir — no #675 o único na sombra era o goleiro 1001 deitado no mergulho do C13
  // (11/12) o C21 pela MEDIANA dos rostos da casa em pé (o pescoço → a cabeça da pose do jogo com y ≥ 0,8 do comprimento; ≥ 3,
  // com a foto do rosto real), não por um rosto só: no mesmo instante do #675 os da casa em pé iam de 1,13× a 1,80×, e o
  // goleiro deitado dava 1,06× (a caixa do meio do rosto pegava um olho inteiro). E sem o GLOBO do olho na caixa (a máscara
  // do vOlho, + 3 px): a borda da pálpebra no globo é a mesma geometria com e sem o retângulo e levava 88% da energia do
  // Laplaciano no goleiro (1,06× → 1,33× sem ele); a mediana com o globo fica informativa
  const alvos = await pg.evaluate(async () => {
    const g = window.__golaco, A = await import(new URL('js/anim.js', location.href).href);
    const { SOL_DIA, solEm } = await import(new URL('js/sombra-estadio.js', location.href).href);
    const M = g.sombraEstadio?.estado?.mascara ?? null, c = A.J.cabeca * 3, p = A.J.pescoco * 3;
    const sl = Math.hypot(SOL_DIA[0], SOL_DIA[2]), sx = SOL_DIA[0] / sl, sz = SOL_DIA[2] / sl;
    const fotos = new Set((g.estadio.cabelos?.lista?.() ?? []).filter(x => x.chave).map(x => x.id));
    const cands = () => g.mundo.jogadores.filter(j => j.time === 0 && j.posicao !== 'GOL').map(j => {
      const po = A.pose(j, g.mundo, new Float32Array(A.NJ * 3)), x = po[c], y = po[c + 1], z = po[c + 2];
      const dot = Math.cos(j.rumo) * sx + Math.sin(j.rumo) * sz, sol = M ? solEm(M, x, y, z) : 1;
      const uy = (y - po[p + 1]) / Math.max(1e-6, Math.hypot(x - po[p], y - po[p + 1], z - po[p + 2]));
      return { id: j.id, x, y, z, rumo: j.rumo, serve: dot <= -0.5 || sol < 0.5, nota: -dot + (sol < 0.5 ? 1 : 0), dot: +dot.toFixed(2), sol: +sol.toFixed(2), uy: +uy.toFixed(2), foto: fotos.has(j.id) };
    });
    let cand = cands(), passos = 0;
    if (!cand.length) return null;
    for (let volta = 0; volta < 240 && !cand.some(x => x.serve); volta++) {
      g.pausar(false);
      for (let k = 0; k < 30; k++) { g.relogio.avancar(1000 / 60, { desenhar: false }); passos++; }
      g.pausar(true);
      cand = cands();
    }
    g.relogio.avancar(0.01); g.desenhar();
    const terceiro = cand[Math.min(2, cand.length - 1)];
    const sombra = terceiro.serve ? terceiro : cand.reduce((a, b) => (b.nota > a.nota ? b : a));
    return { sombra: { ...sombra, terceiro: sombra === terceiro, passos }, emPe: cand.filter(x => x.uy >= 0.8 && x.foto), n: cand.length };
  });
  if (!alvos) return { erro: 'sem jogador' };
  const variante = nome => pg.evaluate(nome => {
    const g = window.__golaco;
    let o = g.estadio.torcidaObj?.mesh ?? null; while (o && o.parent) o = o.parent;
    const mats = []; o?.traverse(x => { if (/^humano-lod/.test(x.name) && x.material && !mats.includes(x.material)) mats.push(x.material); });
    for (const mat of mats) {
      mat.__origR ??= { obc: mat.onBeforeCompile, chave: mat.customProgramCacheKey };
      const { obc, chave } = mat.__origR;
      if (!nome) { mat.onBeforeCompile = obc; mat.customProgramCacheKey = chave; }
      else {
        mat.onBeforeCompile = (sh, r) => {
          obc(sh, r);
          if (nome === 'semDetalhe') sh.fragmentShader = sh.fragmentShader.replace('if (wd > 0.0) cor = mix(', 'if (false) cor = mix(');
          if (nome === 'semPiso') sh.fragmentShader = sh.fragmentShader.replace('if (gPiso > 0.0) {', 'if (false) {');
          // a parte (a cabeça em vermelho, o corpo em verde) e, em azul, a pele com o piso (Etapa 5.4: o piso vale na pele toda)
          if (nome === 'parte') sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n\tgl_FragColor = vec4(vParte, 1.0 - vParte, step(0.001, gPiso), 1.0);');
          // a parte com o globo do olho em azul (o C21)
          if (nome === 'olho') sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n\tgl_FragColor = vec4(vParte, 1.0 - vParte, step(0.5, vOlho), 1.0);');
        };
        mat.customProgramCacheKey = () => 'teste-copia-' + nome;
      }
      mat.needsUpdate = true;
    }
    g.relogio.avancar(0.01); g.desenhar();
    return mats.length;
  }, nome);
  // o close de frente de um alvo (a 1,1 m e 15°)
  const mirarRosto = alvo => pg.evaluate(([de, para]) => { const g = window.__golaco; g.cameraLivre({ de, para, fov: 15 }); g.relogio.avancar(0.01); g.desenhar(); },
    [[alvo.x + Math.cos(alvo.rumo) * 1.1, alvo.y + 0.06, alvo.z + Math.sin(alvo.rumo) * 1.1], [alvo.x, alvo.y + 0.03, alvo.z]]);
  const tirar = async () => (await pg.screenshot({ type: 'png', timeout: 180000 })).toString('base64');
  // os closes de vários alvos com as variantes pedidas (null = o shader de sempre, por último): uma troca de shader por variante
  const closes = async (lista, vs, pref) => {
    const img = lista.map(() => ({}));
    for (const v of vs) {
      await variante(v);
      for (let k = 0; k < lista.length; k++) { await mirarRosto(lista[k]); img[k][v ?? 'com'] = await tirar(); }
    }
    if (PRINTS) { fs.mkdirSync(PRINTS, { recursive: true }); lista.forEach((al, k) => { for (const [n, b] of Object.entries(img[k])) fs.writeFileSync(path.join(PRINTS, `${pref(al)}${n}.png`), Buffer.from(b, 'base64')); }); }
    return img;
  };
  const medir = im => pg.evaluate(async im => {
    const ler = async s => {
      const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode();
      const cv = document.createElement('canvas'); cv.width = i.width; cv.height = i.height;
      const g2 = cv.getContext('2d'); g2.drawImage(i, 0, 0);
      return { d: g2.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height };
    };
    const C = await ler(im.com), SD = im.semDetalhe ? await ler(im.semDetalhe) : null, SP = im.semPiso ? await ler(im.semPiso) : null, M = await ler(im.parte), W = C.w, H = C.h;
    const lin = x => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
    const Lm = d => { const o = new Float32Array(W * H); for (let i = 0; i < W * H; i++) { const Y = 0.2126 * lin(d[i * 4]) + 0.7152 * lin(d[i * 4 + 1]) + 0.0722 * lin(d[i * 4 + 2]); o[i] = Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y; } return o; };
    const LC = Lm(C.d), LSD = SD ? Lm(SD.d) : null, LSP = SP ? Lm(SP.d) : null;
    const cab = new Uint8Array(W * H), corpo = new Uint8Array(W * H);
    let x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (let i = 0; i < W * H; i++) {
      const r = M.d[i * 4], g = M.d[i * 4 + 1], b = M.d[i * 4 + 2];
      if (r > 200 && g < 60) { cab[i] = 1; const x = i % W, y = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      else if (g > 200 && r < 60 && b < 60) corpo[i] = 1; // (o corpo fora da pele: a roupa — a pele do corpo tem o piso)
    }
    // o meio do rosto: a caixa de 40% no meio da caixa da cabeça (sem o cabelo do couro, as orelhas e o pescoço)
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = 0.2 * (x1 - x0), hy = 0.2 * (y1 - y0);
    const meio = [], lap = [0, 0];
    for (let y = Math.ceil(cy - hy); y <= cy + hy; y++) for (let x = Math.ceil(cx - hx); x <= cx + hx; x++) {
      const i = y * W + x;
      if (!cab[i] || !cab[i - 1] || !cab[i + 1] || !cab[i - W] || !cab[i + W]) continue;
      meio.push(i);
      if (!LSD) continue;
      const l = (L) => 4 * L[i] - L[i - 1] - L[i + 1] - L[i - W] - L[i + W];
      lap[0] += l(LC) ** 2; lap[1] += l(LSD) ** 2;
    }
    const med = L => { const v = meio.map(i => L[i]).sort((a, b) => a - b); return v.length ? v[v.length >> 1] : NaN; };
    const dc = []; if (LSP) for (let i = 0; i < W * H; i++) if (corpo[i]) dc.push(Math.abs(LC[i] - LSP[i]));
    dc.sort((a, b) => a - b);
    return { n: meio.length, Lcom: med(LC), LsemPiso: LSP ? med(LSP) : NaN, nitidez: LSD ? lap[0] / Math.max(1e-9, lap[1]) : NaN, corpoN: dc.length, corpoP99: dc.length ? dc[Math.floor(0.99 * (dc.length - 1))] : NaN };
  }, im);
  // C21: a nitidez de um rosto — a caixa do meio do rosto (como a do C22) com e sem os pixels a ≤ 3 px do globo do olho
  const nitidez = im => pg.evaluate(async im => {
    const ler = async s => {
      const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode();
      const cv = document.createElement('canvas'); cv.width = i.width; cv.height = i.height;
      const g2 = cv.getContext('2d'); g2.drawImage(i, 0, 0);
      return { d: g2.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height };
    };
    const C = await ler(im.com), SD = await ler(im.semDetalhe), O = await ler(im.olho), W = C.w, H = C.h;
    const lin = x => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
    const Lm = d => { const o = new Float32Array(W * H); for (let i = 0; i < W * H; i++) { const Y = 0.2126 * lin(d[i * 4]) + 0.7152 * lin(d[i * 4 + 1]) + 0.0722 * lin(d[i * 4 + 2]); o[i] = Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y; } return o; };
    const LC = Lm(C.d), LSD = Lm(SD.d);
    const cab = new Uint8Array(W * H), perto = new Uint8Array(W * H);
    let x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (let i = 0; i < W * H; i++) {
      if (O.d[i * 4] > 200 && O.d[i * 4 + 1] < 60) { cab[i] = 1; const x = i % W, y = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      if (O.d[i * 4] > 200 && O.d[i * 4 + 1] < 60 && O.d[i * 4 + 2] > 200) {
        const x = i % W, y = (i / W) | 0;
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H) perto[yy * W + xx] = 1; }
      }
    }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = 0.2 * (x1 - x0), hy = 0.2 * (y1 - y0);
    let n = 0, nOlho = 0;
    const lap = [0, 0], lapS = [0, 0];
    for (let y = Math.ceil(cy - hy); y <= cy + hy; y++) for (let x = Math.ceil(cx - hx); x <= cx + hx; x++) {
      const i = y * W + x;
      if (!cab[i] || !cab[i - 1] || !cab[i + 1] || !cab[i - W] || !cab[i + W]) continue;
      n++;
      const l = (L) => 4 * L[i] - L[i - 1] - L[i + 1] - L[i - W] - L[i + W];
      const a = l(LC) ** 2, b = l(LSD) ** 2;
      lap[0] += a; lap[1] += b;
      if (perto[i]) nOlho++; else { lapS[0] += a; lapS[1] += b; }
    }
    return { n, nOlho, comGlobo: lap[0] / Math.max(1e-9, lap[1]), semGlobo: lapS[0] / Math.max(1e-9, lapS[1]) };
  }, im);
  const { sombra, emPe } = alvos;
  const [is] = await closes([sombra], ['semPiso', 'parte', null], () => 'copia-');
  const rs = await medir(is);
  const im21 = emPe.length ? await closes(emPe, ['semDetalhe', 'olho', null], al => `copia-c21-${al.id}-`) : [];
  const rostos = [];
  for (let k = 0; k < emPe.length; k++) rostos.push({ id: emPe[k].id, uy: emPe[k].uy, ...(await nitidez(im21[k])) });
  await variante(null);
  const mediana = v => { const o = v.slice().sort((a, b) => a - b); return o.length ? (o.length % 2 ? o[o.length >> 1] : (o[o.length / 2 - 1] + o[o.length / 2]) / 2) : NaN; };
  const val = rostos.filter(x => x.n > 500);
  return { id: sombra.id, sombra: { serve: sombra.serve, dot: sombra.dot, sol: sombra.sol, terceiro: sombra.terceiro, passos: sombra.passos }, Lcom: rs.Lcom, LsemPiso: rs.LsemPiso, corpoN: rs.corpoN, corpoP99: rs.corpoP99,
    nitido: { rostos, n: val.length, deLinha: alvos.n, mediana: mediana(val.map(x => x.semGlobo)), medianaComGlobo: mediana(val.map(x => x.comGlobo)),
      min: Math.min(...val.map(x => x.semGlobo)), max: Math.max(...val.map(x => x.semGlobo)), minComGlobo: Math.min(...val.map(x => x.comGlobo)), maxComGlobo: Math.max(...val.map(x => x.comGlobo)) } };
}
/** O cabelo 3D de todos os desenhados desligado (o penteado 'nenhum': a cabeça como antes) — os testes da PELE da cabeça. */
/**
 * O rosto vivo PARADO (o repouso: sem piscar, os olhos à frente, a boca fechada, o tecido e o cabelo sem mola) em todos os
 * desenhados, por cima da física (estadio.vivo.forcar), ou de volta (false). As medidas de antes do rosto vivo (a forma, o
 * copia e cola, a nuca, os decalques) comparam variantes do shader no MESMO quadro: com o rosto parado elas medem o que
 * mediam (o queixo da boca ofegante de quem a pausa pegou correndo caía na faixa da borda de um logo da gola no C11b).
 */
async function rostoParado(pg, sim = true) {
  await pg.evaluate(sim => {
    const g = window.__golaco, V = g.estadio.vivo;
    if (!V) return;
    if (!sim) { V.forcar(null); return; }
    const z = { piscar: 0, boca: 0, olhar: [0, 0], tecido: [0, 0, 0], labio: [0, 0, 0], cabelo: [0, 0, 0] };
    const ids = new Set([...g.mundo.jogadores.map(j => j.id), ...(g.estadio.cabelos.lista() ?? []).map(x => x.id)]);
    V.forcar(Object.fromEntries([...ids].map(id => [id, z])));
  }, sim);
}
async function semCabelo(pg) {
  await pg.evaluate(() => {
    const c = window.__golaco.estadio.cabelos, ls = c?.lista?.() ?? [];
    c?.forcar?.(Object.fromEntries(ls.map(x => [x.id, { estilo: 'nenhum' }])));
  });
}
/**
 * As imagens de uma captura comparadas na página: hair = os pixels em que A ≠ B (soma |ΔRGB| > 30), head = os vermelhos puros
 * da máscara M (a parte da cabeça, sem o cabelo), e quantos dos de A ≠ B caem na cabeça dilatada por r px.
 */
async function compararCabelo(pg, A, B, M, r) {
  return pg.evaluate(async ([a, b, mm, r]) => {
    const ler = async s => {
      const img = new Image(); img.src = 'data:image/png;base64,' + s; await img.decode();
      const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
      const g2 = cv.getContext('2d'); g2.drawImage(img, 0, 0);
      return { d: g2.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height };
    };
    const IA = await ler(a), IB = await ler(b), IM = mm ? await ler(mm) : null, W = IA.w, H = IA.h;
    const dif = new Uint8Array(W * H);
    let n = 0, sy = 0;
    for (let i = 0; i < W * H; i++) {
      const k = i * 4;
      if (Math.abs(IA.d[k] - IB.d[k]) + Math.abs(IA.d[k + 1] - IB.d[k + 1]) + Math.abs(IA.d[k + 2] - IB.d[k + 2]) > 30) { dif[i] = 1; n++; sy += Math.floor(i / W); }
    }
    if (!IM) return { n, yMed: n ? sy / n / H : NaN };
    // a cabeça dilatada: a distância (em px, por linhas e colunas: a transformada de distância por chanfro 3-4) até a máscara
    const D = new Float32Array(W * H).fill(1e9);
    let nc = 0;
    for (let i = 0; i < W * H; i++) { const k = i * 4; if (IM.d[k] > 200 && IM.d[k + 1] < 60 && IM.d[k + 2] < 60) { D[i] = 0; nc++; } }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; let v = D[i];
      if (x > 0) v = Math.min(v, D[i - 1] + 3); if (y > 0) v = Math.min(v, D[i - W] + 3);
      if (x > 0 && y > 0) v = Math.min(v, D[i - W - 1] + 4); if (x < W - 1 && y > 0) v = Math.min(v, D[i - W + 1] + 4);
      D[i] = v;
    }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x; let v = D[i];
      if (x < W - 1) v = Math.min(v, D[i + 1] + 3); if (y < H - 1) v = Math.min(v, D[i + W] + 3);
      if (x < W - 1 && y < H - 1) v = Math.min(v, D[i + W + 1] + 4); if (x > 0 && y < H - 1) v = Math.min(v, D[i + W - 1] + 4);
      D[i] = v;
    }
    let dentro = 0;
    const ds = [];
    for (let i = 0; i < W * H; i++) if (dif[i]) { ds.push(D[i] / 3); if (D[i] / 3 <= r) dentro++; }
    ds.sort((p, q) => p - q);
    // a distância (px) dos pixels que mudam até a cabeça: o p99 e o máximo
    return { n, dentro, cabeca: nc, p99: ds.length ? ds[Math.min(ds.length - 1, Math.floor(0.99 * ds.length))] : NaN, max: ds.length ? ds[ds.length - 1] : NaN };
  }, [A, B, M, r]);
}
/**
 * C12–C14: o cabelo 3D no pedido pro (os jogadores com foto). C12a os penteados da lista = os do br-cabelo.json (a chave da
 * foto); C12b o close de frente de um jogador da casa com um penteado volumoso forçado (o black power: o maior) × o mesmo
 * quadro sem o cabelo; C13 o cabeceio e o mergulho (achados andando a partida passo a passo; a câmera na cabeça DESENHADA, nas
 * 2 vistas em que ela e o couro do curto liso aparecem): o curto liso forçado com a malha × sem ela (o couro fica nos dois) × a máscara da parte da
 * cabeça (sem o cabelo) — os pixels da MALHA a ≤ 2,5 cm da cabeça (o casco dele fica a 3–9 mm da pele; uma malha que não
 * acompanha a cabeça sai do raio: a do osso do pescoço reprova);
 * C14 com OCULTA.cabeca (a 1ª pessoa do replay) o quadro com o cabelo = o sem ele.
 */
async function cabelosNaTela(pg) {
  const out = {};
  await pg.evaluate(() => { const g = window.__golaco; g.relogio.usarManual(true); document.documentElement.classList.add('sem-hud'); });
  const cab = JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/rostos-reais/br-cabelo.json'), 'utf8')).jogadores;
  // (um quadro DESENHADO por volta, sem andar o relógio: o lance do C12b e do C14 não depende de quanto a carga demorou — item 54)
  for (let i = 0; i < 120; i++) {
    const ok = await pg.evaluate(() => { const g = window.__golaco, c = g.estadio.corpo?.cabelos; g.desenhar(); return !!(c?.pronto || c?.erro); });
    if (ok) break;
    await new Promise(ok2 => setTimeout(ok2, 500));
  }
  const lista = await pg.evaluate(() => window.__golaco.estadio.cabelos?.lista?.() ?? null);
  out.estado = await pg.evaluate(() => window.__golaco.estadio.corpo?.cabelos ?? null);
  const fotos = (lista ?? []).filter(x => x.origem === 'foto');
  out.lista = { n: lista?.length ?? 0, foto: fotos.length, certos: fotos.filter(x => cab[x.chave]?.estilo === x.estilo).length, ex: fotos.find(x => cab[x.chave]?.estilo !== x.estilo) ?? null,
    estilos: [...new Set((lista ?? []).map(x => x.estilo))].length };
  // a câmera na cabeça DESENHADA do jogador id (a postura do corpo humano), a d m, no ângulo ang do rumo dele
  const mirar = (id, ang, d, fov) => pg.evaluate(async ([id, ang, d, fov]) => {
    const g = window.__golaco, A = await import(new URL('js/anim.js', location.href).href);
    const j = g.mundo.jogadores.find(x => x.id === id), po = g.estadio.cabelos.pose(id);
    if (!j || !po) return false;
    const c = A.J.cabeca * 3;
    const x = po[c], y = po[c + 1] + 0.03, z = po[c + 2], a = j.rumo + ang;
    g.cameraLivre({ de: [x + Math.cos(a) * d, y + 0.02, z + Math.sin(a) * d], para: [x, y, z], fov });
    g.relogio.avancar(0.01); g.desenhar();
    return true;
  }, [id, ang, d, fov]);
  const foto = async () => (await pg.screenshot({ type: 'png', timeout: 180000 })).toString('base64');
  // o PAR conferido (C12b, C14): o quadro A, o B e o A de novo; se o A mudou sozinho, algo chegou no meio (o que chega depois do
  // pronto: um módulo sob demanda, o impostor da torcida) e o par se refaz. Com o índice da 2ª liga dos rostos reais (item 54) a
  // carga mudou de tempo e a torcida inteira mudava entre o A e o B do C14 (250 mil px; o cabelo, nada)
  const par = async (fazA, fazB) => {
    let A, B;
    for (let t = 0; t < 4; t++) {
      await fazA(); A = await foto(); await fazB(); B = await foto(); await fazA();
      if ((await foto()) === A) break;
      await new Promise(r => setTimeout(r, 1500));
    }
    await fazB();   // (termina no B, como antes: a máscara da parte do C12b é tirada sem o cabelo forçado)
    return [A, B];
  };
  // (só desenha: sem avançar o relógio, a torcida e as bandeiras ficam no mesmo quadro — o que muda é só o cabelo)
  const forcar = m => pg.evaluate(m => { window.__golaco.estadio.cabelos.forcar(m); window.__golaco.desenhar(); }, m);
  // (cores claras: o cabelo pintado na textura do rosto é escuro, a diferença fica nítida)
  const BP = { estilo: 'black_power', cor: '#c9a46a' };
  // o curto liso (o casco a 3–9 mm da pele): o raio de 2,5 cm em volta da cabeça pega um cabelo que não acompanha a cabeça
  const CL = { estilo: 'curto_liso', cor: '#c9a46a' };
  // a escala na tela: px por metro a d m com fov (a altura de 720)
  const pxm = (d, fov) => 360 / (d * Math.tan(fov * Math.PI / 360));
  // C12b o close de frente
  {
    const alvo = await pg.evaluate(() => { const g = window.__golaco; return g.mundo.jogadores.filter(j => j.time === 0 && j.posicao !== 'GOL')[3]?.id ?? null; });
    await pg.evaluate(() => window.__golaco.pausar(true));
    if (alvo != null && await mirar(alvo, 0, 0.9, 26)) {
      const [A, B] = await par(() => forcar({ [alvo]: BP }), () => forcar({ [alvo]: { estilo: 'nenhum' } }));
      await varianteCorpo(pg, 'parte', '', MASCARA_PARTE); const M = await foto(); await varianteCorpo(pg, null);
      out.close = { id: alvo, ...(await compararCabelo(pg, A, B, M, 0.08 * pxm(0.9, 26))) };
      // C14: OCULTA no mesmo jogador. (a) só a cabeça: a instância do cabelo dele some (as visíveis caem 1); (b) a cabeça e o
      // tronco, como na 1ª pessoa do replay: com e sem o cabelo, o mesmo quadro (o couro pinta a pele da cabeça, que some junto)
      await forcar({ [alvo]: BP });
      const visCom = await pg.evaluate(() => window.__golaco.estadio.corpo.cabelos.visiveis);
      await pg.evaluate(id => { const c = window.__golaco.estadio.cabelos; c.ocultar({ [id]: c.OCULTA.cabeca }); window.__golaco.desenhar(); }, alvo);
      const visOc = await pg.evaluate(() => window.__golaco.estadio.corpo.cabelos.visiveis);
      await pg.evaluate(id => { const c = window.__golaco.estadio.cabelos; c.ocultar({ [id]: c.OCULTA.cabeca | c.OCULTA.tronco }); }, alvo);
      const [OA, OB] = await par(() => forcar({ [alvo]: BP }), () => forcar({ [alvo]: { estilo: 'nenhum' } }));
      await pg.evaluate(() => window.__golaco.estadio.cabelos.ocultar(null));
      out.oculta = { visCom, visOc, ...(await compararCabelo(pg, OA, OB, null, 0)) };
      if (PRINTS) { fs.mkdirSync(PRINTS, { recursive: true }); fs.writeFileSync(path.join(PRINTS, 'cabelo-oculta-com.png'), Buffer.from(OA, 'base64')); fs.writeFileSync(path.join(PRINTS, 'cabelo-oculta-sem.png'), Buffer.from(OB, 'base64')); }
      await forcar(null);
    }
    await pg.evaluate(() => window.__golaco.pausar(false));
  }
  // C13 o cabeceio e o mergulho: a partida anda até o 1º de cada (no máximo 3 tempos de jogo × 4 min) em que há 2 vistas com
  // a cabeça à vista e SEM A CABEÇA DE OUTRO JOGADOR no quadro (condição do teste, não premissa da semente: a malha comparada é
  // a de TODOS os cabelos — o quadro com ela × sem ela —, e o cabelo do adversário que disputa ombro com ombro contava como
  // "longe da cabeça". Na partida dos itens 26 e 27 o 1º cabeceio, o 2006 no tick 2466, era assim: 29 mil px, 59% em volta,
  // p99 11 cm de lado), sem o PRÓPRIO braço na frente da cabeça e com o couro do curto liso à vista (COURO_MIN, abaixo). Sem
  // vista livre, a busca segue para o próximo lance (até 8)
  const ANGS = [Math.PI / 2, -Math.PI / 2, 0, Math.PI, Math.PI / 4, -Math.PI / 4, 3 * Math.PI / 4, -3 * Math.PI / 4];
  // (a MALHA do cabelo sozinha: o quadro com ela × o mesmo com ela escondida — o couro, pintado na própria pele da cabeça,
  // segue a cabeça por construção e ficaria "em volta" mesmo com a malha no lugar errado)
  const malhaVisivel = v => pg.evaluate(v => {
    let o = window.__golaco.estadio.torcidaObj?.mesh ?? null; while (o && o.parent) o = o.parent;
    const m = o?.getObjectByName?.('cabelos'); if (m) m.visible = v; window.__golaco.desenhar(); return !!m;
  }, v);
  // (10/12) a vista que SERVE mostra o couro do curto liso (MASCARA_COURO, com a malha escondida) em ≥ 5000 px: o couro segue a
  // cabeça por construção e fica fora da medida, e com a malha no lugar ela cobre de 0,33 a 0,66 dele nas vistas medidas (os
  // lances do #675) — ≥ 1650 px, acima dos 1500 da meta. Sem isso a vista "com a cabeça à vista" pegava o mergulho 1001 do tick
  // 8452 a 0,79 rad: a cabeça deitada mostra o ROSTO e o curto liso fica do outro lado (couro 2303 px, malha 1308 px, 100% em
  // volta); a −1,57 rad, o alto da cabeça (couro 33963, malha 16338)
  const COURO_MIN = 5000;
  for (const tipo of ['cabeceio', 'mergulho']) {
    let achou = null, vistas = [], lances = 0, depois = -1, busca = null, recusadas = [];
    const raio = 0.09 * pxm(1.2, 30);
    while (lances < 8) {
      achou = await pg.evaluate(async ([tipo, depois, ANGS]) => {
        const g = window.__golaco, A = await import(new URL('js/anim.js', location.href).href);
        const tv = Math.tan((30 * Math.PI) / 360), th = (tv * innerWidth) / innerHeight;
        // os ângulos (os de mirar: a câmera a 1,2 m da cabeça desenhada, 30°) sem a cabeça de outro jogador no quadro (+ 0,25 m)
        let vistos = 0, maxLivres = 0;
        const BRACOS = tipo === 'mergulho' ? [[A.J.cotoveloE, A.J.maoE], [A.J.cotoveloD, A.J.maoD]] : [];
        // (a pose do jogo de agora: a do desenho, g.estadio.cabelos.pose, é a do último quadro desenhado — a busca anda sem
        // desenhar — e o braço dela não está onde o corpo está)
        const livres = j => {
          const po = A.pose(j, g.mundo, new Float32Array(A.NJ * 3));
          const c = A.J.cabeca * 3, x = po[c], y = po[c + 1] + 0.03, z = po[c + 2];
          const cabecas = g.mundo.jogadores.filter(o => o.id !== j.id).map(o => { const q = A.pose(o, g.mundo, new Float32Array(A.NJ * 3)); return [q[c], q[c + 1], q[c + 2]]; });
          return ANGS.filter(ang => {
            const a = j.rumo + ang, de = [x + Math.cos(a) * 1.2, y + 0.02, z + Math.sin(a) * 1.2];
            let f = [x - de[0], y - de[1], z - de[2]]; const lf = Math.hypot(...f); f = f.map(v => v / lf);
            let r = [-f[2], 0, f[0]]; const lr = Math.hypot(...r); r = r.map(v => v / lr);
            const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
            const outra = cabecas.some(h => {
              const v = [h[0] - de[0], h[1] - de[1], h[2] - de[2]], zz = v[0] * f[0] + v[1] * f[1] + v[2] * f[2];
              if (zz < 0.05) return false;
              return Math.abs(v[0] * r[0] + v[1] * r[1] + v[2] * r[2]) <= zz * th + 0.25 && Math.abs(v[0] * u[0] + v[1] * u[1] + v[2] * u[2]) <= zz * tv + 0.25;
            });
            // (02/12) no mergulho, nem o PRÓPRIO antebraço na frente da cabeça (a ≤ 0,16 m da reta da lente até ela — o raio da
            // cabeça com o cabelo e o do braço): o cabelo atrás do antebraço ficava a ~7 cm da parte da cabeça à vista (a máscara
            // não passa por trás do braço) — o mergulho 1001 do tick 4194 a −45°, na partida dos itens 26 e 27: 96,3% em volta com
            // a malha no lugar. (No cabeceio o braço de lado cobre a cabeça nas vistas de lado e a conta dá 100%: fica como antes)
            const hz = (x - de[0]) * f[0] + (y - de[1]) * f[1] + (z - de[2]) * f[2];
            const braco = BRACOS.some(([p0, p1]) => {
              for (let k = 0; k <= 5; k++) {
                const w = k / 5, q = [0, 1, 2].map(i => po[p0 * 3 + i] + (po[p1 * 3 + i] - po[p0 * 3 + i]) * w);
                const zz = (q[0] - de[0]) * f[0] + (q[1] - de[1]) * f[1] + (q[2] - de[2]) * f[2];
                if (zz <= 0.05 || zz >= hz - 0.03) continue;
                const raio = [0, 1, 2].map(i => de[i] + ([x, y, z][i] - de[i]) * (zz / hz) - q[i]);
                if (Math.hypot(...raio) <= 0.16) return true;
              }
              return false;
            });
            return !outra && !braco;
          });
        };
        for (let i = 0; i < 3 * 4 * 60 * 60; i++) {
          g.relogio.avancar(1000 / 60, { desenhar: false });
          const m = g.mundo, t = m.tick;
          if (t <= depois) continue;
          for (const j of m.jogadores) {
            const ok = (tipo === 'cabeceio' && j.cab && j.cab.h > 0.05 && t >= j.cab.tc - 1 && t <= j.cab.tc + 2)
              || (tipo === 'mergulho' && j.mergulho && j.mergulho.tipo === 'mergulho' && t >= j.mergulho.tp && t <= j.mergulho.tp + 3);
            if (!ok) continue;
            const angs = livres(j);
            vistos++; maxLivres = Math.max(maxLivres, angs.length);
            if (angs.length >= 2) return { id: j.id, tick: t, angs };
          }
        }
        return { nada: true, vistos, maxLivres };
      }, [tipo, depois, ANGS]);
      if (achou?.nada) { busca = achou; achou = null; }
      if (!achou) break;
      lances++; depois = achou.tick + 30;
      await pg.evaluate(() => { window.__golaco.pausar(true); window.__golaco.relogio.avancar(0.01); window.__golaco.desenhar(); });
      // as 2 vistas em que a cabeça aparece (outro jogador, a mão ou o próprio corpo do goleiro deitado tapam a câmera de lado):
      // a máscara da parte da cabeça (sem o cabelo) com ≥ 40% do disco de 9 cm em volta do meio da tela
      vistas = [];
      const cands = [];
      await forcar({ [achou.id]: { estilo: 'nenhum' } });
      await varianteCorpo(pg, 'parte', '', MASCARA_PARTE);
      for (const ang of achou.angs) {
        if (!(await mirar(achou.id, ang, 1.2, 30))) continue;
        const M = await foto();
        const k = await pg.evaluate(async ([s, raio]) => {
          const img = new Image(); img.src = 'data:image/png;base64,' + s; await img.decode();
          const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
          const g2 = cv.getContext('2d'); g2.drawImage(img, 0, 0);
          const d = g2.getImageData(0, 0, cv.width, cv.height).data, W = cv.width, H = cv.height;
          let n = 0, t = 0;
          for (let y = Math.max(0, Math.floor(H / 2 - raio)); y < Math.min(H, H / 2 + raio); y++) for (let x = Math.max(0, Math.floor(W / 2 - raio)); x < Math.min(W, W / 2 + raio); x++) {
            if ((x - W / 2) ** 2 + (y - H / 2) ** 2 > raio * raio) continue;
            t++; const i = (y * W + x) * 4; if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] < 60) n++;
          }
          return n / Math.max(1, t);
        }, [M, raio]);
        if (k >= 0.4) cands.push({ ang, M });
      }
      await varianteCorpo(pg, null);
      // e o couro do curto liso à vista (a malha escondida)
      await forcar({ [achou.id]: CL });
      await malhaVisivel(false);
      await varianteCorpo(pg, 'couro', '', MASCARA_COURO);
      for (const v of cands) {
        if (vistas.length === 2) break;
        await mirar(achou.id, v.ang, 1.2, 30);
        v.couro = await pg.evaluate(async s => {
          const img = new Image(); img.src = 'data:image/png;base64,' + s; await img.decode();
          const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
          const g2 = cv.getContext('2d'); g2.drawImage(img, 0, 0);
          const d = g2.getImageData(0, 0, cv.width, cv.height).data;
          let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] > 200) n++;
          return n;
        }, await foto());
        if (v.couro >= COURO_MIN) vistas.push(v); else recusadas.push({ tick: achou.tick, ang: +v.ang.toFixed(2), couro: v.couro });
      }
      await varianteCorpo(pg, null);
      await malhaVisivel(true);
      await forcar(null);
      if (vistas.length === 2) break;
      await pg.evaluate(() => window.__golaco.pausar(false));
    }
    if (!achou || vistas.length < 2) { out[tipo] = { erro: `não achou (${lances} lances com 2 vistas sem outra cabeça no quadro, nenhum com a cabeça e o couro do curto liso à vista nas duas${busca ? `; na última busca ${busca.vistos} instantes, no máximo ${busca.maxLivres} vistas livres` : ''}${recusadas.length ? `; recusadas pelo couro: ${recusadas.map(x => `${x.tick}/${x.ang} ${x.couro} px`).join(', ')}` : ''})` }; await pg.evaluate(() => window.__golaco.pausar(false)); continue; }
    const r = [];
    for (const v of vistas) {
      await mirar(achou.id, v.ang, 1.2, 30);
      await forcar({ [achou.id]: CL }); const A = await foto();
      await malhaVisivel(false); const B = await foto(); await malhaVisivel(true);
      const c = await compararCabelo(pg, A, B, v.M, 0.025 * pxm(1.2, 30));
      r.push({ ang: +v.ang.toFixed(2), couro: v.couro, ...c, p99cm: c.p99 / pxm(1.2, 30) * 100, maxcm: c.max / pxm(1.2, 30) * 100 });
      if (PRINTS) { fs.mkdirSync(PRINTS, { recursive: true }); fs.writeFileSync(path.join(PRINTS, `cabelo-${tipo}-${r.length}.png`), Buffer.from(A, 'base64')); fs.writeFileSync(path.join(PRINTS, `cabelo-${tipo}-${r.length}-sem.png`), Buffer.from(B, 'base64')); }
    }
    await forcar(null);
    await pg.evaluate(() => window.__golaco.pausar(false));
    out[tipo] = { ...achou, vistas: r, recusadas };
  }
  return out;
}
/**
 * C23–C27: o ROSTO VIVO (Etapa 5.3; contrato "O rosto vivo — Etapa 5.3") no pedido pro. C23 o custo com o jogo andando (a TV
 * e a câmera perto da bola: os rostos com mola; antes, a partida anda até o lance com ≥ 4 jogadores a ≤ 12 m dela) e a
 * memória; C24–C25 um jogador da casa com rosto real, a página parada e o
 * estado do rosto FORÇADO (estadio.vivo.forcar): de frente e a 3/4, o piscar, o olhar e a boca mudam os pixels da cabeça e
 * nenhum deles abre buraco na silhueta (a máscara da parte, como o C18); C26 a mola do cabelo (o longo forçado) mexe o cabelo
 * e, sem o cabelo, não mexe nada; C27 as chamadas das malhas do corpo e do cabelo iguais com e sem o rosto vivo (as variantes
 * do vertex shader sem a conta) no mesmo quadro.
 */
async function rostoVivoNaTela(pg) {
  const out = {};
  // (o cabelo chega depois do corpo: a mola dele também)
  await pg.waitForFunction(() => { const g = window.__golaco; g.relogio.avancar(1000 / 60); return g.estadio.corpo?.cabelos?.pronto; }, null, { timeout: 30000, polling: 200 }).catch(() => {});
  out.custo = await pg.evaluate(() => {
    const g = window.__golaco, V = g.estadio.vivo;
    if (!V) return null;
    g.pausar(false); g.cameraLivre(null); g.relogio.usarManual(true);
    const med = (n, perto) => {
      const e0 = V.estado();
      let at = 0, atMax = 0;
      for (let i = 0; i < n; i++) {
        if (perto) { const b = g.mundo.bola.p; g.cameraLivre({ de: [b.x - 5, 1.7, b.z + 5], para: [b.x, 1.1, b.z], fov: 40 }); }
        g.relogio.avancar(1000 / 60, { desenhar: true });
        const e = V.estado(); at += e.ativos; atMax = Math.max(atMax, e.ativos);
      }
      const e1 = V.estado();
      return { ms: (e1.ms - e0.ms) / Math.max(1, e1.quadros - e0.quadros), quadros: e1.quadros - e0.quadros, ativos: at / n, ativosMax: atMax };
    };
    const tv = med(60, false);
    // o lance com os rostos perto é CONDIÇÃO do teste, não premissa da semente: a partida anda (sem desenhar) até o instante
    // com ≥ 4 jogadores a ≤ 12 m da câmera perto da bola (a 1280 × 720 e 40° de campo, 1,8 m a 12 m = ~148 px: a LOD1 e o
    // rosto vivo ligado, que liga de 108 a 140 px). Sem isso o pico dependia de quantos estavam perto da bola nos 1,5 s
    // medidos — as regras da B mudaram a partida e o pico, que era 3, caiu a 2 no CI.
    const camPerto = () => { const b = g.mundo.bola.p; return [b.x - 5, b.z + 5]; };
    const nPerto = () => { const [cx, cz] = camPerto(); return g.mundo.jogadores.filter(j => Math.hypot(j.x - cx, j.z - cz) <= 12).length; };
    let busca = 0;
    while (busca < 5400 && nPerto() < 4) { g.relogio.avancar(1000 / 60, { desenhar: false }); busca++; }
    const achou = nPerto();
    const perto = med(90, true);
    g.cameraLivre(null);
    const e = V.estado();
    return { ligado: e?.ligado, tv, perto, busca, achou, bytes: e?.bytes ?? 0, bytesMola: g.estadio.corpo?.cabelos?.bytesMola ?? 0 };
  });
  if (!out.custo?.ligado) return out;
  // o jogador: o 3º da casa com rosto real (de linha)
  const id = await pg.evaluate(() => {
    const g = window.__golaco, ls = g.estadio.cabelos.lista() ?? [];
    const com = ls.filter(x => x.chave && g.mundo.jogadores.find(j => j.id === x.id && j.time === 0 && j.posicao !== 'GOL'));
    g.pausar(true);
    document.documentElement.classList.add('sem-hud');
    return (com[2] ?? com[0] ?? ls[1])?.id ?? null;
  });
  if (id == null) return { ...out, erro: 'sem jogador' };
  out.id = id;
  // a câmera no rosto (a pose DESENHADA; a frente pelos ombros) e o estado forçado; dois desenhos (o kit da vaga é reescrito)
  const quadro = async (f, v, estilo = null) => {
    await pg.evaluate(async ([id, f, v, estilo]) => {
      const g = window.__golaco, A = await import(new URL('js/anim.js', location.href).href);
      g.estadio.cabelos.forcar({ [id]: { estilo: estilo ?? 'nenhum', cor: '#1d140e' } });
      g.estadio.vivo.forcar({ [id]: f });
      g.desenhar();
      const po = g.estadio.cabelos.pose(id), c = A.J.cabeca * 3, e = A.J.ombroE * 3, d = A.J.ombroD * 3;
      let rx = po[d] - po[e], rz = po[d + 2] - po[e + 2];
      const l = Math.hypot(rx, rz) || 1; rx /= l; rz /= l;
      const fx = rz, fz = -rx, h = Math.atan2(fz, fx) + v.ang;
      const cx = po[c] + fx * 0.06, cy = po[c + 1] - 0.045, cz = po[c + 2] + fz * 0.06;
      g.cameraLivre({ de: [cx + Math.cos(h) * v.d, cy + v.dy, cz + Math.sin(h) * v.d], para: [cx, cy, cz], fov: v.fov });
      g.desenhar(); g.desenhar();
    }, [id, f, v, estilo]);
    return (await pg.screenshot({ type: 'png', timeout: 180000 })).toString('base64');
  };
  const NEUTRO = { piscar: 0, boca: 0, olhar: [0, 0], tecido: [0, 0, 0], labio: [0, 0, 0], cabelo: [0, 0, 0] };
  const ESTADOS = {
    neutro: NEUTRO, piscar: { ...NEUTRO, piscar: 1 }, olhar: { ...NEUTRO, olhar: [0.44, 0] }, olharBaixo: { ...NEUTRO, olhar: [0, -0.4] },
    ofega: { ...NEUTRO, boca: 0.09 }, grito: { ...NEUTRO, boca: 0.38 }, tecido: { ...NEUTRO, tecido: [0, -0.006, 0], labio: [0, -0.003, 0] },
  };
  const VISTAS = { frente: { ang: 0, d: 0.85, dy: 0, fov: 17 }, '3/4': { ang: 0.6, d: 0.85, dy: 0, fov: 17 } };
  const img = {};
  for (const [nv, v] of Object.entries(VISTAS)) {
    img[nv] = {};
    for (const [ne, f] of Object.entries(ESTADOS)) img[nv][ne] = await quadro(f, v);
    await varianteCorpo(pg, 'vivo-parte', '', MASCARA_PARTE);
    for (const [ne, f] of Object.entries(ESTADOS)) img[nv]['parte-' + ne] = await quadro(f, v);
    await varianteCorpo(pg, null);
  }
  // a mola do cabelo: o longo de 3/4 atrás, parado × deslocado (o máximo da classe para trás e para o lado); sem o cabelo
  const VC = { ang: 2.0, d: 1.0, dy: 0.05, fov: 22 };
  const cab = {
    parado: await quadro(NEUTRO, VC, 'longo'), tras: await quadro({ ...NEUTRO, cabelo: [-0.024, 0, 0] }, VC, 'longo'),
    lado: await quadro({ ...NEUTRO, cabelo: [0, 0, 0.024] }, VC, 'longo'), dentro: await quadro({ ...NEUTRO, cabelo: [0.024, 0, 0] }, VC, 'longo'),
    semParado: await quadro(NEUTRO, VC, 'nenhum'), semLado: await quadro({ ...NEUTRO, cabelo: [0, 0, 0.024] }, VC, 'nenhum'),
  };
  await varianteCorpo(pg, 'vivo-parte', '', MASCARA_PARTE);
  cab.parteParado = await quadro(NEUTRO, VC, 'longo'); cab.parteDentro = await quadro({ ...NEUTRO, cabelo: [0.024, 0, 0] }, VC, 'longo');
  await varianteCorpo(pg, null);
  if (PRINTS) { fs.mkdirSync(PRINTS, { recursive: true }); for (const [n, o] of Object.entries(img)) for (const [m, b] of Object.entries(o)) fs.writeFileSync(path.join(PRINTS, `vivo-${n.replace(/\W+/g, '-')}-${m}.png`), Buffer.from(b, 'base64')); for (const [m, b] of Object.entries(cab)) fs.writeFileSync(path.join(PRINTS, `vivo-cabelo-${m}.png`), Buffer.from(b, 'base64')); }
  // as contas na página (as do C18: a cabeça pela máscara da parte; os buracos = fora da cabeça e do corpo sem chegar à borda)
  const contas = async (pares) => pg.evaluate(async pares => {
    const ler = async s => {
      const im = new Image(); im.src = 'data:image/png;base64,' + s; await im.decode();
      const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
      const g2 = cv.getContext('2d'); g2.drawImage(im, 0, 0);
      return { d: g2.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height };
    };
    const lin = x => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
    const L = (d, i) => { const Y = 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]); return Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y; };
    const res = {};
    for (const [nome, a, b, ma, mb] of pares) {
      const A = await ler(a), B = await ler(b), W = A.w, H = A.h;
      const MA = ma ? await ler(ma) : null, MB = mb ? await ler(mb) : null;
      const cabM = M => { const m = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) m[i] = M.d[i * 4] > 200 && M.d[i * 4 + 1] < 60 && M.d[i * 4 + 2] < 60 ? 1 : 0; return m; };
      const buracos = (m, M) => {
        const corpo = i => M.d[i * 4 + 1] > 200 && M.d[i * 4] < 60;
        const vis = new Uint8Array(W * H), fila = [];
        for (let x = 0; x < W; x++) for (const y of [0, H - 1]) { const i = y * W + x; if (!m[i]) { vis[i] = 1; fila.push(i); } }
        for (let y = 0; y < H; y++) for (const x of [0, W - 1]) { const i = y * W + x; if (!m[i] && !vis[i]) { vis[i] = 1; fila.push(i); } }
        while (fila.length) {
          const i = fila.pop(), x = i % W, y = (i / W) | 0;
          for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && !vis[j] && !m[j]) { vis[j] = 1; fila.push(j); }
        }
        let n = 0; for (let i = 0; i < W * H; i++) if (!m[i] && !vis[i] && !corpo(i)) n++;
        return n;
      };
      let mudam = 0, nCab = 0, rgb = 0; const dl = [];
      const ca = MA ? cabM(MA) : null, cb = MB ? cabM(MB) : null;
      for (let i = 0; i < W * H; i++) {
        const d = Math.abs(L(A.d, i * 4) - L(B.d, i * 4));
        dl.push(d);
        if (Math.abs(A.d[i * 4] - B.d[i * 4]) + Math.abs(A.d[i * 4 + 1] - B.d[i * 4 + 1]) + Math.abs(A.d[i * 4 + 2] - B.d[i * 4 + 2]) > 30) rgb++;
        if (ca && cb && (ca[i] || cb[i])) { nCab++; if (d > 3) mudam++; }
      }
      dl.sort((p, q) => p - q);
      let cabA = 0, cabB = 0; if (ca) for (let i = 0; i < W * H; i++) { cabA += ca[i]; cabB += cb[i]; }
      res[nome] = { mudam, nCab, rgb, p99: dl[Math.floor(0.99 * (dl.length - 1))], burA: ca ? buracos(ca, MA) : null, burB: cb ? buracos(cb, MB) : null, cabA, cabB };
    }
    return res;
  }, pares);
  out.rosto = {};
  for (const nv of Object.keys(VISTAS)) {
    const I = img[nv];
    out.rosto[nv] = await contas(Object.keys(ESTADOS).filter(e => e !== 'neutro').map(e => [e, I.neutro, I[e], I['parte-neutro'], I['parte-' + e]]));
  }
  out.cabelo = await contas([['tras', cab.parado, cab.tras], ['lado', cab.parado, cab.lado], ['dentro', cab.parado, cab.dentro, cab.parteParado, cab.parteDentro],
    ['semLado', cab.semParado, cab.semLado]]);
  // C27: as chamadas das malhas do corpo novo e do cabelo num quadro (o onAfterRender de cada uma, também o da sombra), com e
  // sem a conta do rosto vivo e da mola no vertex shader, no mesmo quadro da TV
  out.chamadas = await pg.evaluate(() => {
    const g = window.__golaco;
    g.estadio.vivo.forcar(null); g.estadio.cabelos.forcar(null); g.cameraLivre(null);
    let o = g.estadio.torcidaObj?.mesh ?? null; while (o && o.parent) o = o.parent;
    const malhas = []; o?.traverse(x => { if (/^humano-lod|^cabelos$/.test(x.name)) malhas.push(x); });
    const mats = [...new Set(malhas.flatMap(m => [m.material, m.customDepthMaterial]).filter(Boolean))];
    const variante = sem => {
      for (const mat of mats) {
        mat.__origV ??= { obc: mat.onBeforeCompile, chave: mat.customProgramCacheKey };
        const { obc, chave } = mat.__origV;
        if (!sem) { mat.onBeforeCompile = obc; mat.customProgramCacheKey = chave; }
        else {
          mat.onBeforeCompile = (sh, r) => {
            obc(sh, r);
            sh.vertexShader = sh.vertexShader.replace('rostoVivo(_pR, _nR);', '').replace('if (dot(_md, _md) > 0.0) transformed = molaCabelo(', 'if (false) transformed = molaCabelo(');
          };
          mat.customProgramCacheKey = () => 'teste-vivo-sem-' + (chave?.() ?? '');
        }
        mat.needsUpdate = true;
      }
      g.desenhar(); g.desenhar();
      let n = 0;
      for (const m of malhas) { m.__oarV ??= m.onAfterRender; m.onAfterRender = (...a) => { n++; m.__oarV?.(...a); }; }
      g.desenhar();
      for (const m of malhas) m.onAfterRender = m.__oarV;
      return n;
    };
    const sem = variante(true), com = variante(false);
    return { com, sem, malhas: malhas.length };
  });
  return out;
}
/**
 * C28–C33: A PELE DOS CLOSES (Etapa 5.4) no pedido pro (o rosto parado e sem o cabelo 3D). A pele liga e desliga pelo material
 * das malhas humano-lod (mat.userData.pele.definir: a luz e o relevo da pele de agora × a luz e a normal da malha de antes), no
 * MESMO quadro; a máscara (a cabeça em vermelho, o corpo em verde, a pele com o piso em azul) é uma variante do shader. Os
 * jogadores: o da casa (de costas para o sol no começo: o rosto na sombra) e o de fora (de frente para o sol).
 */
async function peleNaTela(pg) {
  const out = {};
  await pg.evaluate(() => { const g = window.__golaco; g.pausar(true); g.relogio.avancar(0.01); g.desenhar(); });
  const pronta = await pg.waitForFunction(() => {
    let o = window.__golaco.estadio.torcidaObj?.mesh ?? null; while (o && o.parent) o = o.parent;
    let p = null; o?.traverse(x => { if (!p && /^humano-lod/.test(x.name)) p = x.material?.userData?.pele; });
    window.__golaco.relogio.avancar(0.01); window.__golaco.desenhar();
    return !p ? 'sem' : p.estado().relevo ? 'pronta' : false;
  }, null, { timeout: 30000, polling: 200 }).then(h => h.jsonValue()).catch(() => 'tempo');
  // sem a pele (a base): só o close da sombra, para a costura do pescoço (C30)
  const temPele = pronta === 'pronta';
  if (!temPele) out.erro = pronta === 'sem' ? 'sem a pele no material (mat.userData.pele)' : 'a pele não ficou pronta em 30 s';
  if (temPele) out.estado = await pg.evaluate(() => {
    let o = window.__golaco.estadio.torcidaObj?.mesh ?? null; while (o && o.parent) o = o.parent;
    let p = null; o?.traverse(x => { if (!p && /^humano-lod/.test(x.name)) p = x.material.userData.pele; });
    return p.estado();
  });
  // liga/desliga a pele; o suor de todos; a máscara
  const pele = lig => !temPele ? null : pg.evaluate(lig => {
    const g = window.__golaco; let o = g.estadio.torcidaObj?.mesh ?? null; while (o && o.parent) o = o.parent;
    const ps = new Set(); o?.traverse(x => { if (/^humano-lod/.test(x.name)) ps.add(x.material.userData.pele); });
    for (const p of ps) p.definir(lig);
    g.relogio.avancar(0.01); g.desenhar();
  }, lig);
  const suor = sv => pg.evaluate(sv => {
    const g = window.__golaco, z = { piscar: 0, boca: 0, olhar: [0, 0], tecido: [0, 0, 0], labio: [0, 0, 0], cabelo: [0, 0, 0], suor: sv };
    const ids = new Set([...g.mundo.jogadores.map(j => j.id), ...(g.estadio.cabelos.lista() ?? []).map(x => x.id)]);
    g.estadio.vivo.forcar(Object.fromEntries([...ids].map(id => [id, z]))); g.relogio.avancar(0.01); g.desenhar();
  }, sv);
  // a máscara (on = true) ou o ALBEDO CINZA (on = 'cinza': a cor de tudo 0,45 — o L* é só a luz: a costura da LUZ no pescoço)
  const mascara = on => pg.evaluate(on => {
    const g = window.__golaco; let o = g.estadio.torcidaObj?.mesh ?? null; while (o && o.parent) o = o.parent;
    const mats = []; o?.traverse(x => { if (/^humano-lod/.test(x.name) && x.material && !mats.includes(x.material)) mats.push(x.material); });
    for (const mat of mats) {
      mat.__origP ??= { obc: mat.onBeforeCompile, chave: mat.customProgramCacheKey };
      const { obc, chave } = mat.__origP;
      if (!on) { mat.onBeforeCompile = obc; mat.customProgramCacheKey = chave; }
      else {
        mat.onBeforeCompile = (sh, r) => {
          obc(sh, r);
          if (on === 'cinza') sh.fragmentShader = sh.fragmentShader.replace('diffuseColor.rgb = cor;', 'diffuseColor.rgb = vec3(0.45);');
          else sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n\tgl_FragColor = vec4(vParte, 1.0 - vParte, step(0.001, gPiso), 1.0);');
        };
        mat.customProgramCacheKey = () => 'teste-pele-' + on;
      }
      mat.needsUpdate = true;
    }
    g.relogio.avancar(0.01); g.desenhar();
  }, on);
  // (itens 26 e 27, 02/12) o rosto "ao sol" e o "na sombra" são CONDIÇÃO do teste, não premissa do instante: esta seção roda
  // depois das outras, que andam a partida (o C13 até o cabeceio e o mergulho, o C23 até o lance com 4 rostos perto), e o 3º de
  // fora de "frente para o sol no começo" já estava de costas para ele (o suor 1 × 0 não mudava nada: o lóbulo fino só vem com a
  // luz direta). Ao sol: o rosto virado para o sol (o rumo a ≤ 60° dele no chão) e a cabeça fora da sombra do estádio (a máscara
  // do chão, item 46); na sombra: o rosto de costas para o sol (≥ 120°) ou a cabeça na sombra do estádio. O 3º de linha do time
  // quando ele serve; senão, o que mais serve
  const alvoDe = (time, quer) => pg.evaluate(async ([time, quer]) => {
    const g = window.__golaco, A = await import(new URL('js/anim.js', location.href).href), c = A.J.cabeca * 3;
    const { SOL_DIA } = await import(new URL('js/sombra-estadio.js', location.href).href);
    const M = g.sombraEstadio?.estado?.mascara ?? null;
    const luz = (x, y, z) => {
      if (!M) return 1;
      const gx = x + y * M.k[0], gz = z + y * M.k[1];
      const i = Math.floor((gx - M.x0) / M.passo), j = Math.floor((gz - M.z0) / (M.passoZ ?? M.passo));
      if (i < 0 || j < 0 || i >= M.nx || j >= M.nz) return 1;
      return M.dados[j * M.nx + i] / 255;
    };
    const sl = Math.hypot(SOL_DIA[0], SOL_DIA[2]), sx = SOL_DIA[0] / sl, sz = SOL_DIA[2] / sl;
    const js = g.mundo.jogadores.filter(j => j.time === time && j.posicao !== 'GOL');
    const cand = js.map((j, k) => {
      const po = g.estadio.cabelos.pose(j.id) ?? A.pose(j, g.mundo, new Float32Array(A.NJ * 3));
      const dot = Math.cos(j.rumo) * sx + Math.sin(j.rumo) * sz, l = luz(po[c], po[c + 1], po[c + 2]);
      const serve = quer === 'sol' ? dot >= 0.5 && l > 0.6 : dot <= -0.5 || l < 0.4;
      return { id: j.id, x: po[c], y: po[c + 1], z: po[c + 2], rumo: j.rumo, k, serve, nota: quer === 'sol' ? dot + (l > 0.6 ? 1 : 0) : -dot + (l < 0.4 ? 1 : 0), dot: +dot.toFixed(2), luz: +l.toFixed(2) };
    });
    const terceiro = cand[Math.min(2, cand.length - 1)];
    const j = terceiro.serve ? terceiro : cand.reduce((a, b) => (b.nota > a.nota ? b : a));
    return { id: j.id, x: j.x, y: j.y, z: j.z, rumo: j.rumo, serve: j.serve, dot: j.dot, luz: j.luz, terceiro: j === terceiro };
  }, [time, quer]);
  // (dy: a altura do ponto mirado em relação à junta da cabeça — o close do rosto e do pescoço mira 8 cm abaixo dela)
  const camera = (al, d, fov, lado = 0, el = 0.06, dy = 0.02) => pg.evaluate(([al, d, fov, lado, el, dy]) => {
    const g = window.__golaco, a = al.rumo, px = -Math.sin(a), pz = Math.cos(a);
    g.cameraLivre({ de: [al.x + Math.cos(a) * d + px * lado, al.y + dy + el, al.z + Math.sin(a) * d + pz * lado], para: [al.x + px * lado, al.y + dy, al.z + pz * lado], fov });
    g.relogio.avancar(0.01); g.desenhar();
  }, [al, d, fov, lado, el, dy]);
  const foto = async () => (await pg.screenshot({ type: 'png', timeout: 180000 })).toString('base64');
  // as contas na página (o L* de cada imagem; as máscaras pela variante)
  const contas = (imgs, tipo) => pg.evaluate(async ([imgs, tipo]) => {
    const ler = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const cv = document.createElement('canvas'); cv.width = i.width; cv.height = i.height; const g2 = cv.getContext('2d'); g2.drawImage(i, 0, 0); return { d: g2.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height }; };
    const lin = x => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
    const Lm = d => { const o = new Float32Array(d.length / 4); for (let i = 0; i < o.length; i++) { const Y = 0.2126 * lin(d[i * 4]) + 0.7152 * lin(d[i * 4 + 1]) + 0.0722 * lin(d[i * 4 + 2]); o[i] = Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y; } return o; };
    const q = (a, p) => { const o = [...a].sort((x, y) => x - y); return o.length ? o[Math.min(o.length - 1, Math.floor(p * (o.length - 1)))] : NaN; };
    const M = await ler(imgs.mascara), W = M.w, H = M.h;
    const cab = new Uint8Array(W * H), pc = new Uint8Array(W * H);
    let x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (let i = 0; i < W * H; i++) {
      const r = M.d[i * 4], g = M.d[i * 4 + 1], b = M.d[i * 4 + 2];
      if (r > 200 && g < 60) { cab[i] = b > 200 ? 2 : 1; const x = i % W, y = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      else if (g > 200 && r < 60) pc[i] = b > 200 ? 2 : 1; // o corpo: 2 = a pele
    }
    // o meio do rosto (a caixa de 40% no meio da cabeça, só a pele)
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = 0.2 * (x1 - x0), hy = 0.2 * (y1 - y0), meio = [];
    for (let y = Math.ceil(cy - hy); y <= cy + hy; y++) for (let x = Math.ceil(cx - hx); x <= cx + hx; x++) { const i = y * W + x; if (cab[i] === 2 && cab[i - 1] && cab[i + 1] && cab[i - W] && cab[i + W]) meio.push(i); }
    const res = { n: meio.length };
    if (tipo === 'rosto') {
      for (const [k, s] of Object.entries(imgs)) {
        if (k === 'mascara' || k === 'cinza') continue;
        const L = Lm((await ler(s)).d), v = meio.map(i => L[i]);
        res[k] = { p50: q(v, 0.5), realce: q(v, 0.99) - q(v, 0.5) };
      }
      // o PESCOÇO: a malha da cabeça desce até a gola — os pixels de pele dela entre a gola (a borda de baixo da máscara em
      // cada coluna, menos 3 px) e 18% da altura da cabeça acima dela, no meio (± 15% da largura); e o perfil do L* do queixo à
      // gola (o degrau: a maior diferença entre faixas vizinhas de 3% da altura da cabeça)
      const L = Lm((await ler(imgs.cinza ?? imgs.com)).d), pesc = [], hh = y1 - y0, faixas = [];
      for (let x = Math.ceil(cx - 0.15 * (x1 - x0)); x <= cx + 0.15 * (x1 - x0); x++) {
        let yb = -1;
        for (let y = y1; y > cy; y--) if (cab[y * W + x]) { yb = y - 3; break; }
        if (yb < 0) continue;
        for (let y = Math.round(yb - 0.18 * hh); y <= yb; y++) {
          const i = y * W + x;
          if (!cab[i]) continue; // (toda a cabeça: na base o piso some no pescoço e a máscara da pele não o marca)
          pesc.push(L[i]);
          const k = Math.floor((yb - y) / (0.03 * hh)); (faixas[k] ??= []).push(L[i]);
        }
      }
      const fm = faixas.map(v => (v && v.length >= 20 ? q(v, 0.5) : NaN)).filter(Number.isFinite);
      let degrau = 0; for (let k = 1; k < fm.length; k++) degrau = Math.max(degrau, Math.abs(fm[k] - fm[k - 1]));
      res.pescoco = { n: pesc.length, p50: q(pesc, 0.5), degrau, nDeg: fm.length, perfil: fm.map(v => +v.toFixed(1)) };
      res.rostoCom = q(meio.map(i => L[i]), 0.5); // (no albedo cinza: só a luz)
    } else if (tipo === 'tempo') {
      // a variação no tempo do L* nos pixels da cabeça (erodidos 1 px): a média do desvio-padrão por pixel
      const Ls = [];
      for (const s of imgs.quadros) Ls.push(Lm((await ler(s)).d));
      let soma = 0, n = 0;
      for (let i = W + 1; i < W * H - W - 1; i++) {
        if (!cab[i] || !cab[i - 1] || !cab[i + 1] || !cab[i - W] || !cab[i + W]) continue;
        let m = 0; for (const L of Ls) m += L[i]; m /= Ls.length;
        let v = 0; for (const L of Ls) v += (L[i] - m) ** 2;
        soma += Math.sqrt(v / Ls.length); n++;
      }
      res.cintila = n ? soma / n : NaN; res.nCab = n;
    }
    return res;
  }, [imgs, tipo]);
  const fora = await alvoDe(1, 'sol'), casa = await alvoDe(0, 'sombra');
  out.alvos = { fora, casa };
  out.rosto = {};
  for (const [nome, al] of [['sol', fora], ['sombra', casa]]) {
    await camera(al, 1.1, 22, 0, 0.04, -0.08);
    const I = {};
    await suor(0); await pele(true); I.com = await foto();
    if (temPele) {
      await pele(false); I.sem = await foto();
      await pele(true); await suor(1); I.suor1 = await foto(); await suor(0);
    }
    await mascara('cinza'); I.cinza = await foto();
    await mascara(true); I.mascara = await foto(); await mascara(false);
    if (PRINTS) { fs.mkdirSync(PRINTS, { recursive: true }); for (const [n, b] of Object.entries(I)) fs.writeFileSync(path.join(PRINTS, `pele-${nome}-${n}.png`), Buffer.from(b, 'base64')); }
    out.rosto[nome] = { id: al.id, ...(await contas(I, 'rosto')) };
  }
  if (!temPele) { await pg.evaluate(() => { const g = window.__golaco; g.estadio.vivo.forcar(null); g.cameraLivre(null); }); return out; }
  // C31: a cintilação de longe (o jogador ao sol; a câmera anda 1/4 de pixel por quadro, de lado)
  out.cintila = {};
  for (const d of [5, 12]) {
    const fov = 22, px = (2 * d * Math.tan((fov * Math.PI) / 360)) / 720;
    await camera(fora, d, fov, 0, 0.3);
    await mascara(true); const masc = await foto(); await mascara(false);
    const r = {};
    for (const lig of [true, false]) {
      await pele(lig);
      const quadros = [];
      for (let k = 0; k < 12; k++) { await camera(fora, d, fov, (k * px) / 4, 0.3); quadros.push(await foto()); }
      r[lig ? 'com' : 'sem'] = (await contas({ mascara: masc, quadros }, 'tempo'));
    }
    await pele(true);
    out.cintila[d] = { com: r.com.cintila, sem: r.sem.cintila, n: r.com.nCab };
  }
  // C33: as chamadas do corpo novo (com a sombra) num quadro da TV, com e sem a pele
  out.chamadas = await pg.evaluate(() => {
    const g = window.__golaco; g.cameraLivre(null);
    let o = g.estadio.torcidaObj?.mesh ?? null; while (o && o.parent) o = o.parent;
    const malhas = []; o?.traverse(x => { if (/^humano-lod/.test(x.name)) malhas.push(x); });
    const ps = new Set(malhas.map(m => m.material.userData.pele));
    const conta = lig => {
      for (const p of ps) p.definir(lig);
      g.desenhar(); g.desenhar();
      let n = 0;
      for (const m of malhas) { m.__oarP ??= m.onAfterRender; m.onAfterRender = (...a) => { n++; m.__oarP?.(...a); }; }
      g.desenhar();
      for (const m of malhas) m.onAfterRender = m.__oarP;
      return n;
    };
    const com = conta(true), sem = conta(false); conta(true);
    return { com, sem, malhas: malhas.length };
  });
  await suor(null).catch(() => {});
  await pg.evaluate(() => { const g = window.__golaco; g.estadio.vivo.forcar(null); g.cameraLivre(null); });
  return out;
}
async function rostosNoPedido(edicao) {
  const ped = pedidoRostos(edicao);
  const nav = await abrir({ largura: 1280, altura: 720 });
  await nav.contexto.addInitScript(([id, j]) => { localStorage.setItem('tm3d:pedido:' + id, j); }, [ped.id, JSON.stringify(ped)]);
  const pedidos = [];
  nav.pagina.on('request', r => pedidos.push(r.url()));
  // (?mocap=0: os closes das variantes do shader no MESMO quadro medem o shader — com o mocap, que chega sob demanda a qualquer
  // hora, a pose do 6º jogador mudava de uma rodada para outra, e o braço da captura no close de lado pôs um ponto da faixa da
  // borda do logo da manga a 4,9 L* da camisa no C11b; o corpo com o mocap fica nos C0–C2 e no teste-mocap)
  // (?fisico=0 pelo mesmo motivo: o físico de cada um também chega sob demanda e muda o corpo — a altura, a largura — entre as
  // variantes do mesmo close (o C12b via 376 mil px mudarem com o cabelo, o C9 a camisa na nuca); o corpo com o físico fica nos
  // C0–C2 e no teste-fisico)
  await nav.pagina.goto(srv.url + `index.html?tm=${ped.id}&q=media&replay=0&comemoracao=0&prejogo=0&hora=dia&corpo=humano&mocap=0&fisico=0`, { waitUntil: 'load' });
  await nav.pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto, null, { timeout: 180000 });
  await nav.pagina.waitForFunction(() => window.__golaco.estadio.corpo?.pronto || window.__golaco.estadio.corpo?.erro, null, { timeout: 120000 }).catch(() => {});
  await nav.pagina.evaluate(() => { const g = window.__golaco; g.relogio.usarManual(true); for (let i = 0; i < 60; i++) g.relogio.avancar(1000 / 60); });
  // as texturas entram uma a uma, a cada quadro: espera todas (ou 30 s). Um quadro DESENHADO por volta, sem andar o relógio (item
  // 54): antes cada volta da espera andava um passo da partida, e o lance medido embaixo (a pose, quem está perto da câmera)
  // dependia de quanto a carga demorava — com o índice da 2ª liga a carga mudou de tempo e o C11a e o C12b passaram a medir outro
  // lance. Assim o lance é sempre o dos 60 passos de cima
  for (let i = 0; i < 120; i++) {
    const ok = await nav.pagina.evaluate(() => { const g = window.__golaco, c = g.estadio.corpo, r = c?.rostos, l = c?.logos; g.desenhar(); return !!(r && r.pedidos > 0 && r.carregados >= r.pedidos && l && l.pedidos > 0 && l.carregados >= l.pedidos); });
    if (ok) break;
    await new Promise(ok2 => setTimeout(ok2, 250));
  }
  // (as medidas de baixo comparam quadros e variantes do shader no MESMO quadro: o que chega sozinho depois do pronto — os módulos
  // sob demanda que desenham, as cadeiras com o torcedor 3D e os fotógrafos — não pode chegar no meio delas. Com o índice da 2ª
  // liga dos rostos reais (item 54) a carga mudou de tempo e eles chegavam entre o A e o B do C12b e do C14 (a torcida inteira,
  // 250 mil px). Espera com a página livre: pedidos já, e prontos os que esta página carrega (o mocap e o físico estão desligados)
  for (let i = 0; i < 60; i++) {
    const ok = await nav.pagina.evaluate(() => {
      const g = window.__golaco; g.sobDemanda.ja(); const e = g.sobDemanda.estado;
      return e.replay && e.editor && e.cenas && e.cadeiras && e.pausa && e.fotografos;
    });
    if (ok) break;
    await new Promise(ok2 => setTimeout(ok2, 1000));
  }
  await nav.pagina.evaluate(() => window.__golaco.desenhar());
  const r = await nav.pagina.evaluate(() => window.__golaco.estadio.corpo?.rostos ?? null);
  const lg = await nav.pagina.evaluate(() => window.__golaco.estadio.corpo?.logos ?? null);
  let nuca = null;
  let decais = null;
  let cabelos = null, forma = null, manchas = null, copia = null, vivo = null, pele = null;
  if (edicao === 'pro') {
    if (SO_MANCHAS) { try { manchas = await manchasNosRostos(nav.pagina); } catch (e) { manchas = { erro: e.message }; } }
    else {
    if (!SO_VIVO && !SO_PELE) try { cabelos = await cabelosNaTela(nav.pagina); } catch (e) { cabelos = { erro: e.message }; }
    await semCabelo(nav.pagina);   // (a forma, a nuca e os decalques medem a PELE e a camisa: sem o cabelo 3D por cima)
    if (!SO_CABELO && !SO_VIVO && !SO_PELE) {
      await rostoParado(nav.pagina);
      try { forma = await formaNoRosto(nav.pagina); } catch (e) { forma = { erro: e.message }; }
      try { copia = await rostoCopiaECola(nav.pagina); } catch (e) { copia = { erro: e.message }; }
      try { manchas = await manchasNosRostos(nav.pagina); } catch (e) { manchas = { erro: e.message }; }
      try { nuca = await nucaDeCostas(nav.pagina); } catch (e) { nuca = { erro: e.message }; }
      try { decais = await bordasDecalques(nav.pagina); } catch (e) { decais = { erro: e.message }; }
      await rostoParado(nav.pagina, false);
    }
    if (!SO_CABELO && !SO_PELE) try { vivo = await rostoVivoNaTela(nav.pagina); } catch (e) { vivo = { erro: e.message }; }
    if (!SO_CABELO && !SO_VIVO) {
      await semCabelo(nav.pagina); await rostoParado(nav.pagina);
      if (SO_PELE) {
        await nav.pagina.evaluate(() => { const g = window.__golaco; g.pausar(true); g.relogio.avancar(0.01); g.desenhar(); });
        try { copia = await rostoCopiaECola(nav.pagina); } catch (e) { copia = { erro: e.message }; }
      }
      try { pele = await peleNaTela(nav.pagina); } catch (e) { pele = { erro: e.message }; }
      await rostoParado(nav.pagina, false);
    }
    }
  }
  const err = nav.erros.slice();
  await nav.navegador.close();
  return { r, lg, nuca, decais, forma, cabelos, manchas, copia, vivo, pele, err, baixou: pedidos.filter(u => /assets\/rostos-reais\//.test(u)), baixouPat: pedidos.filter(u => /assets\/tm\/patrocinios/.test(u)) };
}
let rPro = null, rPub = null, r2l = null;
if (!SO_LIGAS) try { rPro = await rostosNoPedido('pro'); erros.push(...rPro.err.map(e => 'rostos pro: ' + e)); } catch (e) { erros.push('rostos pro: ' + e.message); }
if (!SO_PRO && !SO_CABELO) try { rPub = await rostosNoPedido('publica'); erros.push(...rPub.err.map(e => 'rostos pública: ' + e)); } catch (e) { erros.push('rostos pública: ' + e.message); }
if (!SO_MANCHAS && !SO_VIVO && !SO_PELE && !SO_CABELO) {
  try { r2l = await rostosDuasLigas(); erros.push(...(r2l.err ?? []).map(e => 'rostos de duas ligas: ' + e)); } catch (e) { r2l = { erro: e.message }; }
  const r = r2l?.r;
  meta('C4b os rostos de duas ligas no mesmo jogo: todos carregam com a forma, cada um da pasta da liga dele, nenhum pedido com erro; o jogador achado pela foto do pedido tem o rosto; nenhum índice das outras ligas (L6)',
    r ? `${r2l.c2} (${r2l.l2}) × ${r2l.c1} (br): ${r.carregados}/${r.pedidos} carregados, ${r.formas} formas; texturas por liga ${Object.entries(r2l.porLiga).map(([l, n]) => l + ' ' + n).join(', ')}; fora da pasta ${r2l.foraDaPasta.length}; com erro ${r2l.ruins.length}${r2l.ruins.length ? ' (' + r2l.ruins.slice(0, 2).join(', ') + ')' : ''}; pela foto ${r2l.chaveFoto ? 'sim' : 'não'} (${r2l.kFoto}); índices de fora (${r2l.outras.join(', ') || '-'}) ${r2l.indicesFora.length}${r2l.indicesFora.length ? ' (' + r2l.indicesFora.join(', ') + ')' : ''}` : (r2l?.erro ?? 'não abriu'),
    'carregados = pedidos = formas; ≥ 3 de cada liga; 0; 0; sim; 0',
    r && r.pedidos >= 6 && r.carregados === r.pedidos && r.formas === r.carregados && Object.values(r2l.porLiga).every(n => n >= 3) && !r2l.foraDaPasta.length && !r2l.ruins.length && r2l.chaveFoto === r2l.kFoto && !r2l.indicesFora.length);
}
if (!SO_LIGAS) meta('C4 rostos reais na edição pro: cada jogador com rosto pede a textura e todas carregam, cada uma com a sua forma',
  rPro?.r ? `${clube}: índice ${rPro.r.indice ? 'sim' : 'não'}; ${rPro.r.carregados}/${rPro.r.pedidos} carregados (${nomes.length} no índice); ${rPro.r.formas ?? 0} formas, ${rPro.r.vertices ?? 0} vértices no molde` : 'sem índice ou não abriu',
  'carregados = pedidos ≥ 3; formas = carregados', rPro?.r && rPro.r.indice && rPro.r.pedidos >= 3 && rPro.r.carregados === rPro.r.pedidos && rPro.r.formas === rPro.r.carregados && rPro.r.vertices > 0);
{
  const f = rPro?.forma, r = f?.res;
  const fr = r?.frente, co = r?.costas, tq = r?.['3/4'];
  meta('C17 a forma aplicada: de frente ≥ 3% dos pixels da cabeça mudam > 3 L* com e sem a forma; de costas (o crânio-base) nada muda (p99 ≤ 1)',
    fr && co ? `jogador ${f.id}: frente ${fr.mudam} de ${fr.nCab} px (${(100 * fr.mudam / Math.max(1, fr.nCab)).toFixed(1)}%, a silhueta muda ${fr.silh} px); costas p99 ${co.p99.toFixed(2)} (${co.nCab} px)` : (f?.erro ?? 'não mediu'),
    '≥ 3%; ≤ 1', fr && co && fr.nCab > 2000 && fr.mudam >= 0.03 * fr.nCab && co.nCab > 2000 && co.p99 <= 1);
  meta('C18 os olhos e a boca sem rasgo: buracos dentro da silhueta da cabeça com a forma ≤ sem ela + 3 px (frente e 3/4)',
    fr && tq ? `frente ${fr.burCom} (sem a forma ${fr.burSem}); 3/4 ${tq.burCom} (sem ${tq.burSem})` : (f?.erro ?? 'não mediu'),
    '≤ sem + 3', fr && tq && fr.burCom <= fr.burSem + 3 && tq.burCom <= tq.burSem + 3);
  const ch = f?.cham ?? {};
  const iguais = ['frente', '3/4', 'costas'].every(n => ch[n + 'com'] != null && ch[n + 'com'] === ch[n + 'sem']);
  meta('C19 as chamadas do corpo novo iguais com e sem a forma (o mesmo quadro) e a textura da forma ≤ 1 MB',
    f?.cham ? `chamadas ${['frente', '3/4', 'costas'].map(n => `${ch[n + 'com']}/${ch[n + 'sem']}`).join(', ')}; textura da forma ${((rPro?.r?.bytesFormas ?? 0) / 1048576).toFixed(2)} MB` : 'não mediu',
    'iguais; ≤ 1 MB', iguais && (rPro?.r?.bytesFormas ?? 0) > 0 && rPro.r.bytesFormas <= 1048576);
}
{
  const m = rPro?.manchas;
  meta('C20 nenhuma mancha escura na pele lisa do rosto (a testa e as maçãs) em nenhum rosto do índice',
    m?.n ? `${m.com.length} de ${m.n} com mancha${m.com.length ? ' (ex.: ' + m.com.slice(0, 3).join(' | ') + ')' : ''}` : (m?.erro ?? 'não mediu'), '0', m?.n >= 120 && m.com.length === 0);
  // C34/C35 (v5 dos rostos reais, 30/11: "nas faces dos jogadores, tem algumas manchas ... as cores e rostos tem que ser iguais")
  const v2 = m?.v2;
  if (!v2) {
    meta('C34 as manchas v2 (a órbita escura, o reflexo, a cor da foto, o salpicado) no retângulo do rosto de cada um', m?.erro ?? 'o molde sem rosto.marcos (versão de antes)', 'existe', false);
    meta('C35 a cor da pele do rosto = a do corpo (o pele do índice)', 'não mediu', 'existe', false);
  } else {
    const ord = (a, f) => a.map(f).sort((x, y) => x - y), pct = (a, p) => a[Math.min(a.length - 1, Math.floor(p * (a.length - 1)))];
    const fr = ord(v2, x => x.frac), sp = ord(v2, x => x.salp), de = ord(v2, x => x.de);
    const piores = v2.slice().sort((a, b) => b.frac - a.frac).slice(0, 3).map(x => `${x.k} ${(100 * x.frac).toFixed(1)}%`);
    // a pele de verdade: testa × bochecha ΔE 1–4 (Xiao 2017); mancha = ΔE > 8 em ≥ 4 mm. A meta é a do v5 (o que sai sem custar a
    // semelhança: a cor, o espelho e o extremo — o brilho com mancha que sobra é da FOTO; README dos rostos reais, 4c): a mediana
    // ≤ 3% e o p90 ≤ 8% (a base, o v4: 3,11% e 9,38%; o v5: 2,76% e 7,81%). O pior e o salpicado são informativos (o Pablo Maia:
    // a foto pequena com a luz dura; o grão do brilho não sai — sair custava o SFace)
    meta('C34 as manchas v2 no retângulo do rosto de cada um: a fração da pele com mancha (ΔE*ab > 8 da pele em volta, em ≥ 4 mm) e o salpicado',
      `${v2.length} rostos: mancha mediana ${(100 * pct(fr, 0.5)).toFixed(2)}%, p90 ${(100 * pct(fr, 0.9)).toFixed(2)}%, máx ${(100 * fr[fr.length - 1]).toFixed(2)}% (${piores.join(', ')}); salpicado mediana ${pct(sp, 0.5).toFixed(2)}, máx ${sp[sp.length - 1].toFixed(2)} L*`,
      'mediana ≤ 3%; p90 ≤ 8%', v2.length >= 120 && pct(fr, 0.5) <= 0.03 && pct(fr, 0.9) <= 0.08);
    const piorDe = v2.slice().sort((a, b) => b.de - a.de).slice(0, 3).map(x => `${x.k} ${x.de.toFixed(1)}`);
    // o corpo (pescoço, braços, pernas, mãos: o kit(11) = o pele do índice) e o rosto na mesma cor: ΔE00 ≤ 2 (a diferença que
    // mal se vê lado a lado; a base: mediana 2,9, máx 8,6 — o rosto até 10 L* mais claro que o corpo)
    meta('C35 a cor da pele do rosto (a mediana da pele de cima no retângulo) = a do corpo (o pele do índice): ΔE00',
      `mediana ${pct(de, 0.5).toFixed(2)}, p90 ${pct(de, 0.9).toFixed(2)}, máx ${de[de.length - 1].toFixed(2)} (${piorDe.join(', ')})`, 'mediana ≤ 1; máx ≤ 2', pct(de, 0.5) <= 1 && de[de.length - 1] <= 2);
  }
  const c = rPro?.copia, r = rPro?.r;
  // a VRAM dos rostos (as 40 camadas sem os mips): antes 40 × 256² × 4 na Média (a página do teste)
  const antes = 40 * 256 * 256 * 4;
  const cn = c?.nitido;
  const f2 = x => (Number.isFinite(x) ? x.toFixed(2) : '-');
  meta('C21 o retângulo do rosto em resolução maior: detalhes = carregados, o retângulo no molde, os rostos da casa em pé (a mediana, ≥ 3) ≥ 1,15× mais nítidos com ele (Laplaciano do L* no meio do rosto, sem o globo do olho) e a VRAM dos rostos ≤ 1,5× a de antes',
    r && c && !c.erro && cn ? `${r.detalhes ?? '-'} de ${r.carregados} com o retângulo (${(r.retangulo ?? []).join(', ')}); ${cn.n} rostos em pé de ${cn.deLinha} de linha: mediana ${f2(cn.mediana)}× (de ${f2(cn.min)} a ${f2(cn.max)}; com o globo do olho ${f2(cn.medianaComGlobo)}×, de ${f2(cn.minComGlobo)} a ${f2(cn.maxComGlobo)}) [${cn.rostos.map(x => `${x.id} ${f2(x.semGlobo)}/${f2(x.comGlobo)}`).join(', ')}]; VRAM ${((r.bytesRostos ?? 0) / 1048576).toFixed(1)} MB (antes ${(antes / 1048576).toFixed(1)}; cabeça ${r.ladoCabeca}², rosto ${r.ladoRosto}²)` : (c?.erro ?? 'não mediu'),
    '= carregados; mediana ≥ 1,15× (≥ 3 rostos); ≤ 1,5×', r && c && !c.erro && cn && r.detalhes === r.carregados && r.carregados >= 3 && r.retangulo?.[2] > 0 && cn.n >= 3 && cn.mediana >= 1.15 && r.bytesRostos > 0 && r.bytesRostos <= 1.5 * antes);
  meta('C22 o piso de luz da cabeça: o rosto na sombra (um jogador de linha da casa de costas para o sol ou na sombra do estádio) com L* mediano ≥ 30 e ≥ o sem o piso + 8; a roupa (o corpo fora da pele) igual com e sem (|ΔL*| p99 ≤ 1)',
    c && !c.erro ? `jogador ${c.id}${c.sombra ? ` (${c.sombra.terceiro ? 'o 3º, ' : ''}o rosto a ${c.sombra.dot} do sol, sol na cabeça ${c.sombra.sol}${c.sombra.serve ? '' : ', NÃO SERVE'}${c.sombra.passos ? `; achado ${c.sombra.passos} passos depois` : ''})` : ''}: L* ${c.Lcom.toFixed(1)} (sem o piso ${c.LsemPiso.toFixed(1)}); a roupa p99 ${c.corpoP99.toFixed(2)} (${c.corpoN} px); piso ${r?.piso}` : (c?.erro ?? 'não mediu'),
    '≥ 30 e ≥ sem + 8; ≤ 1 (o rosto na sombra achado)', c && !c.erro && c.Lcom >= 30 && c.Lcom >= c.LsemPiso + 8 && c.corpoN > 300 && c.corpoP99 <= 1 && r?.piso > 0 && (!c.sombra || c.sombra.serve));
}
{
  const v = rPro?.vivo, c = v?.custo, R = v?.rosto, H = v?.cabelo, ch = v?.chamadas;
  const ms = x => (x ? x.ms.toFixed(3) : '-');
  meta('C23 o rosto vivo ligado no corpo novo: a física por quadro desenhado (os 22 e os treinadores) ≤ 0,3 ms na TV e com a câmera perto da bola (rostos com mola: ≥ 3 ativos no pico) e a memória de vídeo a mais ≤ 1 MB',
    c ? `ligado ${c.ligado}; TV ${ms(c.tv)} ms (${c.tv.ativos.toFixed(1)} ativos); perto ${ms(c.perto)} ms (${c.perto.ativos.toFixed(1)} ativos, pico ${c.perto.ativosMax}; o lance com ${c.achou ?? '-'} jogadores a ≤ 12 m da câmera, ${c.busca ?? '-'} passos depois); memória ${((c.bytes + c.bytesMola) / 1024).toFixed(0)} KB (corpo ${(c.bytes / 1024).toFixed(0)}, cabelo ${(c.bytesMola / 1024).toFixed(0)})` : (v?.erro ?? 'sem o rosto vivo'),
    '≤ 0,3 ms; ≥ 3; ≤ 1 MB', c && c.ligado && c.tv.quadros >= 30 && c.perto.quadros >= 30 && c.tv.ms <= 0.3 && c.perto.ms <= 0.3 && c.achou >= 4 && c.perto.ativosMax >= 3 && c.bytes > 0 && c.bytesMola > 0 && c.bytes + c.bytesMola <= 1048576);
  // os mínimos de pixels que mudam na cabeça (a 0,85 m, fov 17): ~metade do medido na 1ª rodada
  const MIN = { piscar: 400, olhar: 150, olharBaixo: 150, ofega: 40, grito: 800, tecido: 40 };
  const linha = nv => (R?.[nv] ? Object.entries(R[nv]).map(([e, x]) => `${e} ${x.mudam}`).join(', ') : '-');
  const okMuda = R && ['frente', '3/4'].every(nv => R[nv] && Object.entries(MIN).every(([e, m]) => R[nv][e]?.mudam >= m));
  meta('C24 o rosto vivo na tela (o estado forçado, a página parada; 0,85 m, frente e 3/4): o piscar, o olhar (de lado e para baixo), a boca (ofegando e no grito) e o tecido mudam os pixels da cabeça (|ΔL*| > 3)',
    R ? `jogador ${v.id}: frente ${linha('frente')}; 3/4 ${linha('3/4')}` : (v?.erro ?? 'não mediu'),
    Object.entries(MIN).map(([e, m]) => `${e} ≥ ${m}`).join(', '), okMuda);
  const bur = nv => (R?.[nv] ? Object.entries(R[nv]).map(([e, x]) => `${e} ${x.burB}`).join(', ') + ` (neutro ${Object.values(R[nv])[0]?.burA})` : '-');
  const okBur = R && ['frente', '3/4'].every(nv => R[nv] && Object.values(R[nv]).every(x => x.burB <= x.burA + 3));
  meta('C25 nada rasga: com o olho fechado, o olhar no limite, a boca no grito e o tecido no máximo, os buracos dentro da silhueta da cabeça ≤ os do rosto parado + 3 px (frente e 3/4)',
    R ? `frente ${bur('frente')}; 3/4 ${bur('3/4')}` : (v?.erro ?? 'não mediu'), '≤ neutro + 3', okBur);
  meta('C26 a mola do cabelo (o longo forçado, 3/4 atrás, o máximo da classe): para trás e para o lado o cabelo mexe (≥ 300 px); para dentro, nenhum buraco a mais; sem o cabelo, a mola não mexe nada (≤ 20 px)',
    H ? `trás ${H.tras.rgb}, lado ${H.lado.rgb}, para dentro ${H.dentro.rgb} px (buracos ${H.dentro.burA} → ${H.dentro.burB}); sem o cabelo ${H.semLado.rgb} px` : (v?.erro ?? 'não mediu'),
    '≥ 300; ≤ +3; ≤ 20', H && H.tras.rgb >= 300 && H.lado.rgb >= 300 && H.dentro.burB <= H.dentro.burA + 3 && H.semLado.rgb <= 20);
  meta('C27 as chamadas das malhas do corpo novo e do cabelo (com a sombra) iguais com e sem a conta do rosto vivo e da mola no vertex shader, no mesmo quadro da TV',
    ch ? `${ch.com} com, ${ch.sem} sem (${ch.malhas} malhas)` : (v?.erro ?? 'não mediu'), 'iguais', ch && ch.malhas >= 2 && ch.com > 0 && ch.com === ch.sem);
}
{
  const pe = rPro?.pele, e = pe?.estado, so = pe?.rosto?.sol, sb = pe?.rosto?.sombra, ci = pe?.cintila, ch = pe?.chamadas;
  const n1 = x => (Number.isFinite(x) ? x.toFixed(1) : '-'), n2 = x => (Number.isFinite(x) ? x.toFixed(2) : '-');
  meta('C28 a pele pronta (a LUT, os poros e o mapa do rosto nas fatias do tempo ocioso) e a memória de vídeo dela na Média ≤ 0,8 MB',
    e ? `ligada ${e.ligada}, LUT ${e.lut}, relevo ${e.relevo}; ${(e.bytes / 1048576).toFixed(2)} MB (poros ${e.ladoPoros}², mapa ${e.ladoMapa}²); ${e.fatias} fatias, a maior ${n1(e.maior)} ms, ${n1(e.ms)} ms no total` : (pe?.erro ?? 'não mediu'),
    'pronta; ≤ 0,8 MB', e && e.ligada && e.lut && e.relevo && e.ativa && e.relevoAtivo && e.bytes > 0 && e.bytes <= 0.8 * 1048576);
  meta('C29 o rosto ao sol (o jogador de fora) com a pele SECA (o suor 0): o brilho como sem a pele — o realce (L* p99 − p50 no meio do rosto) muda ≤ 1,5 e o L* mediano ≤ 2 (um brilho a mais com a pele seca baixava a semelhança com as fotos: o brilho vem do suor, C32)',
    so?.sem ? `jogador ${so.id}: realce ${n1(so.sem.realce)} → ${n1(so.com.realce)}; L* ${n1(so.sem.p50)} → ${n1(so.com.p50)} (${so.n} px)` : (pe?.erro ?? 'não mediu'),
    '≤ 1,5; ≤ 2', so?.sem && so.n > 1500 && Math.abs(so.com.realce - so.sem.realce) <= 1.5 && Math.abs(so.com.p50 - so.sem.p50) <= 2);
  meta('C30 a costura de tom cabeça–pescoço na sombra (o jogador da casa; a LUZ: o albedo cinza no mesmo quadro): |L* do meio do rosto − L* do pescoço (do queixo à gola)| ≤ 7 e o maior degrau entre faixas de 3% do pescoço ≤ 4 (ao sol, informativo)',
    sb?.pescoco ? `jogador ${sb.id}: rosto ${n1(sb.rostoCom)}, pescoço ${n1(sb.pescoco.p50)} (${sb.pescoco.n} px), degrau ${n1(sb.pescoco.degrau)} (perfil da gola ao queixo ${sb.pescoco.perfil.join(' ')}); ao sol: rosto ${n1(so?.rostoCom)}, pescoço ${n1(so?.pescoco?.p50)}, degrau ${n1(so?.pescoco?.degrau)}` : (pe?.erro ?? 'não mediu'),
    '≤ 7; ≤ 4', sb?.pescoco && sb.pescoco.n > 300 && sb.pescoco.nDeg >= 4 && Math.abs(sb.rostoCom - sb.pescoco.p50) <= 7 && sb.pescoco.degrau <= 4 && !pe?.erro);
  meta('C31 a cintilação do relevo de longe (a câmera a 5 e a 12 m de um jogador ao sol, 1/4 de pixel por quadro): a variação do L* na cabeça com a pele ≤ 1,25× a sem ela + 0,3',
    ci?.[5] ? [5, 12].map(d => `${d} m: ${n2(ci[d].sem)} → ${n2(ci[d].com)} (${ci[d].n} px)`).join('; ') : (pe?.erro ?? 'não mediu'),
    '≤ 1,25× + 0,3', ci?.[5] && [5, 12].every(d => ci[d].n > 30 && ci[d].com <= 1.25 * ci[d].sem + 0.3));
  meta('C32 o suor: no rosto ao sol o suor 1 × 0 sobe o realce ≥ 1,5; na sombra o L* mediano muda ≤ 1',
    so?.suor1 && sb?.suor1 ? `sol: realce ${n1(so.com.realce)} → ${n1(so.suor1.realce)}; sombra: L* ${n1(sb.com.p50)} → ${n1(sb.suor1.p50)}${pe.alvos ? ` (ao sol o ${pe.alvos.fora.id}${pe.alvos.fora.terceiro ? ', o 3º' : ''}: o rosto a ${pe.alvos.fora.dot} do sol, luz ${pe.alvos.fora.luz}${pe.alvos.fora.serve ? '' : ', NÃO SERVE'}; na sombra o ${pe.alvos.casa.id}${pe.alvos.casa.terceiro ? ', o 3º' : ''}: ${pe.alvos.casa.dot}, luz ${pe.alvos.casa.luz}${pe.alvos.casa.serve ? '' : ', NÃO SERVE'})` : ''}` : (pe?.erro ?? 'não mediu'),
    '≥ +1,5; ≤ 1 (o rosto ao sol e o na sombra achados)', so?.suor1 && sb?.suor1 && so.suor1.realce >= so.com.realce + 1.5 && Math.abs(sb.suor1.p50 - sb.com.p50) <= 1 && (!pe.alvos || (pe.alvos.fora.serve && pe.alvos.casa.serve)));
  meta('C33 as chamadas das malhas do corpo novo (com a sombra) iguais com e sem a pele, no mesmo quadro da TV',
    ch ? `${ch.com} com, ${ch.sem} sem (${ch.malhas} malhas)` : (pe?.erro ?? 'não mediu'), 'iguais', ch && ch.malhas >= 1 && ch.com > 0 && ch.com === ch.sem);
}
meta('C5 na edição pública nada de rosto real é pedido (e o piso de luz da cabeça fica desligado)',
  rPub ? `${rPub.baixou.length} pedidos a assets/rostos-reais; rostos ${JSON.stringify(rPub.r)}` : 'não abriu', '0; piso 0', rPub && rPub.baixou.length === 0 && !(rPub.r?.pedidos > 0) && !(rPub.r?.piso > 0));
meta('C6 patrocínios na edição pro (versão de teste): os logos das camisas reais são pedidos e carregam',
  rPro?.lg ? `${rPro.lg.carregados}/${rPro.lg.pedidos} logos carregados` : 'não abriu', 'carregados = pedidos ≥ 3', rPro?.lg && rPro.lg.pedidos >= 3 && rPro.lg.carregados === rPro.lg.pedidos);
{
  const nc = rPro?.nuca, vs = (nc?.vistas ?? []).filter(v => !v.pescoco), vp = (nc?.vistas ?? []).find(v => v.pescoco);
  meta('C9 a nuca de costas: o mesmo quadro com e sem o mapa de normais do pano, |ΔL*| p99 na cabeça',
    vs.length ? `jogador ${nc.id}: ` + vs.map(v => `${v.nome} p50 ${v.p50.toFixed(1)} p95 ${v.p95.toFixed(1)} p99 ${v.p99.toFixed(1)} máx ${v.max.toFixed(1)} (${v.n} px)`).join('; ') : (nc?.erro ?? 'não mediu'),
    '≤ 2 em cada vista', vs.length === 2 && vs.every(v => v.n > 1000 && v.p99 <= 2));
  meta('C9b a nuca até a gola (0,8 m atrás do pescoço): com e sem o mapa de normais, |ΔL*| p99 nos pixels da parte da cabeça',
    vp ? `p50 ${vp.p50.toFixed(1)} p95 ${vp.p95.toFixed(1)} p99 ${vp.p99.toFixed(1)} máx ${vp.max.toFixed(1)} (${vp.n} px); informativos: a emenda cabeça–corpo |ΔL*| p50 ${vp.emenda.p50?.toFixed(1)} p90 ${vp.emenda.p90?.toFixed(1)} (${vp.emenda.n} colunas), a costura do meio (o maior degrau entre colunas) ${vp.costura?.toFixed(1)}` : (nc?.erro ?? 'não mediu'),
    '≤ 2 (≥ 5000 px)', vp && vp.n >= 5000 && vp.p99 <= 2);
}
{
  const dc = rPro?.decais, vs = dc?.vistas ?? [];
  const okA = vs.length === 3 && vs.every(v => v.nCaixa > 500 && v.longe > 20000 && v.longeRuim <= 1e-4 * v.longe);
  const vb = vs.filter(v => v.borda), difer = vb.reduce((a, v) => a + v.difer, 0);
  const okB = vs.length === 3 && vb.every(v => v.faixa > 200 && v.sujos === 0) && difer >= 5;
  meta('C11a longe da borda dos decalques, nos jogadores: o shader de sempre = o com a derivada implícita (o gradiente de cada projeção certo; a cabeça pelo textureLod)',
    vs.length ? vs.map(v => `${v.nome}: ${v.longeRuim} de ${v.longe} px do corpo com |ΔL*| > 2 (máx ${v.longeMax.toFixed(1)}; caixas ${v.nCaixa} px; fora do corpo, a torcida entre as fotos: ${v.longeFora})`).join('; ') : (dc?.erro ?? 'não mediu'),
    '≤ 0,01% em cada vista', okA);
  meta('C11b o tracejado: na faixa de ±2 px da borda de cada logo o de sempre ≠ o implícito (≥ 5 px nas vistas de 1 m) e, nos pontos que o implícito escurece, = a camisa',
    vs.length ? `jogador ${dc.id} (${dc.sexto ? 'o 6º' : 'outro'} da casa, sem outro jogador no quadro, ${dc.passos} passos depois): ` + vb.map(v => `${v.nome}: ${v.difer} de ${v.faixa} px da faixa diferem (${v.pontos} pontos, ${v.apaga} em blocos), ${v.sujos} sujos no de sempre (máx |ΔL*| ${v.sujoMax.toFixed(1)}; ${v.foraCorpo ?? 0} px da faixa fora do corpo; ${v.quina ?? 0} nas caixas vistas de quina)${v.ex ? ' ex. ' + v.ex : ''}`).join('; ') : (dc?.erro ?? 'não mediu'),
    '≥ 5 px; 0 sujos', okB);
}
meta('C7 na edição pública nada de patrocínio é pedido',
  rPub ? `${rPub.baixouPat.length} pedidos a assets/tm/patrocinios*; logos ${JSON.stringify(rPub.lg)}` : 'não abriu', '0', rPub && rPub.baixouPat.length === 0 && !(rPub.lg?.pedidos > 0));

// C10: as máscaras dos patrocínios (o alfa lido no navegador; as contas do borda.mjs)
if (!SO_CABELO) try {
  const idx = JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/tm/patrocinios.json'), 'utf8'));
  const asp = new Map();
  for (const kits of Object.values(idx.clubes)) for (const lista of Object.values(kits)) for (const d of lista) asp.set(d.logo, d.asp);
  const nav = await abrir({ largura: 600, altura: 400 });
  let semMargem = 0, nevoa = 0, fora = 0, pior = Infinity, piorN = 0, exM = '', exN = '';
  for (const [rel, a] of asp) {
    const buf = fs.readFileSync(path.join(RAIZ, 'assets/tm/patrocinios', rel));
    const m = medirMascara(await lerAlfa(nav.pagina, 'data:image/webp;base64,' + buf.toString('base64')), a);
    if (m.margem !== null && m.margem < BORDA.margem) { semMargem++; exM ||= `${rel} ${m.margem.toFixed(1)} px`; }
    if (m.margem !== null) pior = Math.min(pior, m.margem);
    if (m.nevoa > 0.0025) { nevoa++; exN ||= `${rel} ${(m.nevoa * 100).toFixed(1)}%`; }
    piorN = Math.max(piorN, m.nevoa);
    if (m.fora > 0) fora++;
  }
  erros.push(...nav.erros.map(e => 'máscaras: ' + e));
  await nav.navegador.close();
  meta('C10 as máscaras dos patrocínios: o desenho a ≥ 8 px da caixa do shader, névoa ≤ 0,25%, nada fora da caixa',
    `${asp.size} máscaras: ${semMargem} sem a margem${exM ? ' (ex.: ' + exM + ')' : ''} (pior ${pior.toFixed(1)} px); ${nevoa} com névoa${exN ? ' (ex.: ' + exN + ')' : ''} (pior ${(piorN * 100).toFixed(2)}%); ${fora} com alfa fora`,
    '0; 0; 0', asp.size > 0 && semMargem === 0 && nevoa === 0 && fora === 0);
} catch (e) { erros.push('máscaras: ' + e.message); meta('C10 as máscaras dos patrocínios', e.message, 'medidas', false); }

const h = humanoCel;
meta('C0 o corpo humano carrega e desenha todos os bonecos (soma dos níveis = bonecos; ≥ 22)',
  h ? `pronto ${!!h.corpo?.pronto}${h.corpo?.erro ? ' erro ' + h.corpo.erro : ''}; ${h.n} quadros medidos; bonecos ≥ ${h.bonecosMin}; soma ${h.somaOk ? 'certa' : 'ERRADA'}` : 'não abriu',
  'pronto; soma certa; ≥ 22', h && h.corpo?.pronto && h.somaOk && h.bonecosMin >= 22 && h.n > 10);
// (o C1 é o corpo: o humano SEM o cabelo — a mediana com ele menos a diferença pareada do C16 — contra o manequim)
const hSem = h && cabCel ? h.chamMed - cabCel.dMed : NaN;
meta('C1 chamadas de desenho na TV do celular: humano (sem o cabelo 3D) ≤ manequim + 1',
  h && maneqCel ? `humano mediana ${h.chamMed} (máx ${h.chamMax}), sem o cabelo ${hSem}; manequim ${maneqCel.chamMed} (máx ${maneqCel.chamMax})` : 'sem medida',
  '≤ manequim + 1', h && maneqCel && hSem <= maneqCel.chamMed + 1);
{
  const c = cabCel;
  meta('C16 o cabelo 3D na TV do celular (Média): +1 a +2 chamadas no mesmo quadro (a malha em lote; a da sombra dela fica fora da conta do renderer.info, como todo o mapa de sombra; na LOD3 só os volumosos têm malha)',
    c ? `+${c.dMin} a +${c.dMax} (mediana +${c.dMed}); ${c.visMin}–${c.visMed} cabelos visíveis; o quadro ${c.msMed >= 0 ? '+' : ''}${c.msMed.toFixed(2)} ms (informativo, SwiftShader); multiDraw ${c.estado?.multiDraw}, a2c ${c.estado?.a2c}, sombra ${c.estado?.sombra}` : 'sem medida',
    '+1 a +2; ≥ 1 visível', c && c.dMin >= 1 && c.dMax <= 2 && c.visMin >= 1);
  const cb = rPro?.cabelos ?? {};
  const L = cb.lista;
  meta('C12a o pedido pro: cada jogador com foto desenha o penteado do br-cabelo.json (a chave da foto); a biblioteca pronta',
    L ? `${L.foto} com foto de ${L.n} desenhados; ${L.certos} certos${L.ex ? ' (ex. errado: ' + JSON.stringify(L.ex) + ')' : ''}; ${L.estilos} penteados na tela; ${JSON.stringify(cb.estado)}` : (cb.erro ?? 'não mediu'),
    '≥ 11 com foto; todos certos; pronto', L && L.foto >= 11 && L.certos === L.foto && cb.estado?.pronto);
  const cl = cb.close;
  meta('C12b o close de frente (0,9 m): o cabelo aparece (≥ 4000 px mudam com ele) e fica em volta da cabeça (≥ 97% a ≤ 8 cm da cabeça)',
    cl ? `${cl.n} px mudam; ${(100 * cl.dentro / Math.max(1, cl.n)).toFixed(1)}% em volta da cabeça (${cl.cabeca} px de cabeça)` : (cb.erro ?? 'não mediu'),
    '≥ 4000; ≥ 97%', cl && cl.n >= 4000 && cl.dentro >= 0.97 * cl.n);
  const segue = ['cabeceio', 'mergulho'].map(t => {
    const x = cb[t], vs = x?.vistas ?? [];
    return { t, x, ok: vs.length === 2 && vs.every(v => v.n >= 1500 && v.dentro >= 0.97 * v.n),
      txt: vs.length ? `${t} (id ${x.id}, tick ${x.tick}): ${vs.map(v => `${v.n} px, ${(100 * v.dentro / Math.max(1, v.n)).toFixed(1)}% em volta, p99 ${v.p99cm.toFixed(2)} cm, máx ${v.maxcm.toFixed(2)} cm (câmera a ${v.ang} rad, couro ${v.couro} px)`).join(' / ')}${x.recusadas?.length ? ` [recusadas pelo couro < 5000 px: ${x.recusadas.map(q => `${q.tick}/${q.ang} ${q.couro} px`).join(', ')}]` : ''}` : `${t}: ${x?.erro ?? 'não mediu'}` };
  });
  // (o p99 e o máximo da distância, informativos: a franja e as pontas do curto liso passam ~2 cm do contorno da cabeça. A
  // mutação "a matriz da vaga vizinha" reprova — 0 px no mergulho; as do osso do pescoço e do peito no lugar da cabeça passam:
  // nas poses do jogo a cabeça anda quase rígida com o tronco, a diferença na tela fica abaixo da franja)
  meta('C13 a malha do cabelo segue a cabeça no cabeceio (no contato) e no mergulho (no pico): o curto liso em 2 vistas (com o couro dele à vista em ≥ 5000 px), ≥ 1500 px da malha e ≥ 97% a ≤ 2,5 cm da cabeça desenhada',
    segue.map(x => x.txt).join('; '), '≥ 1500; ≥ 97% a ≤ 2,5 cm', segue.every(x => x.ok));
  const oc = cb.oculta;
  meta('C14 com OCULTA.cabeca o cabelo some (as instâncias visíveis caem 1); na 1ª pessoa do replay (cabeça e tronco) o quadro com o cabelo = o sem ele',
    oc ? `visíveis ${oc.visCom} → ${oc.visOc}; ${oc.n} px diferentes` : (cb.erro ?? 'não mediu'), '−1; ≤ 20 px', oc && oc.visOc === oc.visCom - 1 && oc.n <= 20);
}
meta('C2 triângulos dos jogadores ≤ o teto (Média 60 mil no celular, Alta 120 mil no PC)',
  `celular ${h?.maxTri ?? '-'}; PC ${pc?.maxTri ?? '-'}`, '≤ 60000; ≤ 120000', h && pc && h.maxTri <= 6e4 && pc.maxTri <= 1.2e5 && pc.corpo?.pronto);
meta('C8 sem erro no console', erros.length ? erros.slice(0, 3).join(' | ').slice(0, 300) : '0', '0', erros.length === 0);

if (SO_PRO) for (let i = res.length - 1; i >= 0; i--) if (!/^C([4689]|4b|9b|10|11[ab]|12[ab]|13|14|1[789]|2[0-9]|3[0-5]) /.test(res[i].nome)) res.splice(i, 1);
if (SO_LIGAS) for (let i = res.length - 1; i >= 0; i--) if (!/^C(4b|8) /.test(res[i].nome)) res.splice(i, 1);
if (SO_MANCHAS) for (let i = res.length - 1; i >= 0; i--) if (!/^C(20|34|35) /.test(res[i].nome)) res.splice(i, 1);
if (SO_PELE) for (let i = res.length - 1; i >= 0; i--) if (!/^C([48]|22|2[89]|3[0-3]) /.test(res[i].nome)) res.splice(i, 1);
if (SO_VIVO) for (let i = res.length - 1; i >= 0; i--) if (!/^C([48]|2[3-7]) /.test(res[i].nome)) res.splice(i, 1);
if (SO_CABELO) for (let i = res.length - 1; i >= 0; i--) if (!/^C(1|3|8|12[ab]|13|14|16) /.test(res[i].nome)) res.splice(i, 1);
const L = Math.max(...res.map(r => r.nome.length));
for (const r of res) console.log(`${r.ok ? 'PASSOU  ' : 'REPROVOU'}  ${r.nome.padEnd(L)}  ${r.medido}   (alvo: ${r.alvo})`);
const falhou = res.some(r => !r.ok);
console.log(`\nteste-corpo-tela: ${falhou ? 'REPROVOU' : 'PASSOU'}`);
srv.fechar?.();
process.exit(falhou ? 1 : 0);
