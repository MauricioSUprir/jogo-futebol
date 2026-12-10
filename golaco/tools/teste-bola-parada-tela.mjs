// teste-bola-parada-tela: a câmera atrás do cobrador e a mira da cobrança mirada no navegador (pedido do dono, 16/10, com a
// imagem do EA FC; render/plano-bola-parada.js, render/bola-parada.js, js/mira.js, js/mira-linha.js; contratos "Cobrança mirada"
// e "Câmera da bola parada" no CONTRATOS.md). Relógio manual (o laço da página, quadro a quadro). Em PC 1280×720, celular 844×390
// e 568×320 com o entalhe (toque; a tela em que o painel antigo da mira encostava no CORRER):
//  1  Nos 4 tipos (escanteio — do lado de cá e do lado de LÁ, revisão R2 do item 65 —, tiro livre, tiro de meta, pênalti) do
//     humano e no pênalti CONTRA: a câmera vai para trás do
//     cobrador (a lente do lado de trás da bola, a 2–8 m dela, a 1,8–4 m de altura; no escanteio, alta — item 66,
//     render/plano-bola-parada.js CAMERA_ESCANTEIO —: a 8–18 m dela e a 5–10 m de altura), o cobrador inteiro no quadro e
//     na metade de baixo (a cabeça abaixo de 40% da altura), o alvo (a área / o gol) no quadro e fora da caixa do cobrador.
//  2  Nada sólido na lente: fora de placas, gol, arquibancada (estadio-forma.js solidoEm, folga 0,3 m) e a ≥ 0,8 m de
//     todo jogador. 2b (revisão R2 do item 65: no escanteio do lado de lá a lente alta ficava colada a uma bandeira de mastro
//     da torcida — uma placa verde e preta de 12–19% do quadro encostada na bola e no arco da curva): nos dois escanteios, as
//     32 bandeiras de mastro (as da Alta; render/bandeiras-dados.js, o pano e o mastro pela conta do shader, em todo o
//     balanço, com o abaixar que o uniform uLente da página manda — alturaPelaLente) a ≥ 6 m da lente, cada uma ≤ 5% do
//     quadro e a ≥ 40 px da bola; e em PIXELS, com a malha da festa desenhando as 32 (o mesmo quadro com × sem ela): a maior
//     mancha ≤ 5% do quadro (no de cá, as faixas da mureta de lá emendadas: 2,3–3,0%) e nenhum pixel dela a menos de 25% da
//     altura da tela da bola. E de noite, no escanteio de lá (a mesma revisão: a quina da festa ficava a 3–4 m da lente alta e
//     a fumaça dela passava pela lente — 11–13% do quadro por cima da bola com a festa forçada), os SINALIZADORES (por
//     último, em escanteios de lá montados de novo): 8 acesos (a quina mais perto da lente garantida; a fumaça da Alta), em
//     3 instantes da queima (~3, ~10 e ~17 s: um escanteio por medida — a cobrança da pessoa espera só 6 s), a festa a menos
//     de 3 m e a menos de 6 m da lente (o quadro × o mesmo com near 3 / 6; o par sem a festa tira o resto) ≤ 1% do quadro e
//     nenhum pixel dela no disco da bola — com o abaixar do fogo e da fumaça que o uniform uLente dos sinalizadores manda
//     (fumaca.js forcaPelaLente).
//  3  A mira: visível no escanteio, no tiro livre e no tiro de meta (não no pênalti), mexe ≥ 150 px do quadro (com × sem
//     ela) e custa ≤ +1 chamada de desenho; sem painel e sem texto na tela (item 65: o rótulo ALTA/CHUTE saiu) e o minimapa
//     escondido (html.mira-visivel); some no chute.
//  4  A volta para a TV no chute: a mistura cai até 0 em ≤ 1,3 s, sem salto (nenhum quadro anda mais que 2,5 m nem 3× a
//     mediana dos passos da câmera); no escanteio de lá, que olha para o lado oposto da TV, a volta é um CORTE (camera.js
//     oposta, item 66): a mistura já 0 no 1º quadro depois do chute.
//  5  Controles: no PC (teclado, a entrada da página) D gira a mira para a direita da tela e X/Z põem curva (2 apertos = 0,5)
//     e o arco verde junto da bola mostra 56° no MESMO quadro em que o mundo muda; no celular (item 65) a curva é o ARRASTO no
//     CHUTE e no LANÇAMENTO, com toque de verdade (CDP): +40 px = 0,75, de volta = 0, só o lado conta (80 px na vertical = 0),
//     −60 px no LANÇAMENTO = −1, a borda da tela repete (844×390: o toque a 20 px dela), soltar bate com a curva mostrada (nada
//     muda depois); os chevrons só na cobrança mirada (curva-arrasto) e nenhum botão CURVA; tiro de meta e pênalti sem arrasto;
//     o CHUTE apertado na montagem da falta (antes da mira e dos chevrons) e arrastado +40 px depois deles = 0,75.
//  5b (item 90) A fase dos botões na MONTAGEM: vindo da defesa, na falta e no escanteio da pessoa a fase visível é a do ATAQUE
//     em todos os quadros da parada (no celular, o CHUTE à vista) — antes, com a posse sem dono até o cobrador pegar a bola
//     (~1 s), eram os da defesa; na falta do adversário a defesa continua.
//  6  Nenhum erro no console.
//  7  (item 65) A mira nova, medida pelos pixels (q=media; celular dpr 2 com o entalhe; dia e noite; com × sem a mira no
//     MESMO quadro) — L1 largura da linha pela máscara (tiras de 6 px ao longo da parte cheia: área ÷ comprimento) p95 ≤ 4,8 px
//     no celular e ≤ 7,5 px no PC; L2 constante (p95/p5 ≤ 1,35 por tipo); L4 a área da mira ≤ 75% da de antes no escanteio e
//     no tiro de meta e ≤ 110% na falta no 844×390 e no PC (as de antes: o mapa do item 65, 2a13ca14, a mesma régua; em
//     568×320, informativo, ≤ 100%); L5 o miolo (o pixel mais claro da tira) × o mesmo ponto sem a mira, sobre o gramado (os pixels
//     com linha do campo no fundo, pela geometria — o mesmo quadro sem a malha 'linhas' —, ficam fora: são do L5b; a malha
//     achada é uma linha própria, sem ela a régua voltaria calada à cor), ≥ 3:1 em ≥ 95% das tiras, e L5b em qualquer fundo o miolo ou o contorno ≥ 3:1; L6 nenhum pixel amarelo nem azul que a mira tenha
//     posto; A2 o anel do alvo no escanteio ≥ 20 × 6 px e ≥ 95% fora do HUD; C1 com curva 0 nenhum pixel verde junto da bola,
//     e o arco cresce ≥ 4 px (celular) / 8 px (PC) por degrau; ≤ +1 chamada, ≤ +500 triângulos e nenhum programa WebGL novo
//     quando a mira aparece pela 1ª vez (compilado na carga do módulo: a 1ª contagem com a mira nunca desenhada, a 2ª com ela
//     acesa).
//  8  (item 88) O tiro de meta da pessoa nas telas do celular (844×390, 667×375 e 568×320 com e sem o entalhe, 640×360): a
//     bola (o disco + 6 px) e os primeiros 3 m da linha da mira fora dos botões de toque e das caixas do HUD, com o cobrador
//     inteiro e o alvo no quadro (nas telas de até 375 px de altura o quadro sobe: render/plano-bola-parada.js CAMERA_META_BAIXA).
//  9  (item 91) As outras marcas no gramado com a cara da mira (as 3 opções do lateral da pessoa e a marca de queda da bola alta
//     do time dela; PC e celular 844×390 dpr 2, dia e noite; com × sem elas no mesmo quadro): ≤ 1 chamada de desenho cada,
//     nenhum pixel amarelo, o miolo ou o contorno ≥ 3:1 com o fundo em ≥ 95% dos pontos à vista em volta dos anéis, a escolhida
//     do lateral verde e as outras sem verde.
//  0  O módulo (render/bola-parada.js) não está no download inicial: carregado sob demanda.
//   node tools/teste-bola-parada-tela.mjs [--prints <pasta>] [--raiz <pasta do jogo>] [--so 7 | 5 | 5b | 8 | 9] [--lista-tiras]
import path from 'node:path';
import { servidor, abrir, RAIZ } from './lib/navegador.mjs';

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const PRINTS = args.includes('--prints') ? path.resolve(arg('--prints')) : null;
const RAIZ_JOGO = path.resolve(arg('--raiz', RAIZ));
const SO = arg('--so', null);
const res = [];
const meta = (nome, medido, ok) => { res.push({ nome, medido, ok: !!ok }); console.log(`${ok ? 'PASSOU  ' : 'REPROVOU'}  ${nome} — ${medido}`); };
const srv = await servidor(0, RAIZ_JOGO);
const f1 = v => (v == null || !Number.isFinite(v) ? '-' : v.toFixed(1).replace('.', ','));
const f2 = v => (v == null || !Number.isFinite(v) ? '-' : v.toFixed(2).replace('.', ','));
const TELAS = [
  { nome: 'PC 1280×720', largura: 1280, altura: 720, toque: false, q: 'baixa' },
  { nome: 'celular 844×390', largura: 844, altura: 390, toque: true, q: 'baixa' },
  // (com o entalhe: em 568×320 o painel antigo da mira encostava no CORRER, −11 px)
  { nome: 'celular 568×320 com entalhe', largura: 568, altura: 320, toque: true, q: 'baixa', entalhe: true },
];
const TIPOS = ['escanteio', 'escanteio-la', 'falta', 'meta', 'penalti', 'contra'];
const AVANCAR = k => { const g = window.__golaco; for (let i = 0; i < k; i++) g.relogio.avancar(1000 / 60, { desenhar: false }); return g.mundo.parada?.mira?.curva ?? null; };

/** Monta a bola parada `tipo` (os ganchos de teste da página) e anda até a câmera estar atrás do cobrador. */
async function montar(pg, tipo) {
  return pg.evaluate(tipo => {
    const g = window.__golaco;
    g.forcarEntrada(null);
    if (tipo === 'escanteio') g.bolaParadaDeTeste('escanteio', { lado: 'ca' });
    else if (tipo === 'escanteio-la') g.bolaParadaDeTeste('escanteio', { lado: 'la' });
    else if (tipo === 'meta') g.bolaParadaDeTeste('tiroDeMeta');
    else if (tipo === 'falta') g.faltaDeTeste({ u: 22, w: 4 });
    else if (tipo === 'penalti') g.faltaDeTeste({ area: true });
    else g.faltaDeTeste({ doMeu: true, area: true });
    let e = null;
    for (let i = 0; i < 600; i++) {
      g.relogio.avancar(1000 / 60, { desenhar: false });
      e = g.bolaParada.estado;
      const pronta = g.mundo.parada && g.mundo.tick >= g.mundo.parada.pronta;
      if (e.ativa && e.mistura >= 1 && pronta) break;
    }
    for (let i = 0; i < 12; i++) g.relogio.avancar(1000 / 60, { desenhar: i === 11 });
    return g.bolaParada.estado;
  }, tipo);
}
/** Termina a cobrança (LANÇAMENTO segurado e solto) e deixa o jogo andar (a próxima montagem começa com a bola rolando). */
async function terminar(pg) {
  await pg.evaluate(() => { const g = window.__golaco; g.forcarEntrada({ x: 0, z: 0, botoes: 16 }); for (let i = 0; i < 20; i++) g.relogio.avancar(1000 / 60, { desenhar: false }); g.forcarEntrada(null); for (let i = 0; i < 200; i++) g.relogio.avancar(1000 / 60, { desenhar: false }); });
}
/** Medidas do quadro: lente, cobrador, alvo, sólidos e jogadores perto (na página). */
async function medir(pg) {
  await pg.evaluate(f => { window.MEDIR_BANDEIRAS = eval(`(${f})`); }, MEDIR_BANDEIRAS.toString());
  return pg.evaluate(async () => {
    const g = window.__golaco, e = g.bolaParada.estado;
    const { solidoEm } = await import('./js/estadio-forma.js');
    const W = window.innerWidth, H = window.innerHeight, c = e.camera;
    const m = g.mundo, pr = m.parada;
    const cob = m.jogadores.find(o => o.id === pr.cobrador);
    const cab = g.naTela(cob.x, 1.85, cob.z), pes = g.naTela(cob.x, 0.03, cob.z);
    const lados = [-0.35, 0.35].map(d => g.naTela(cob.x + d * Math.cos(e.yaw + Math.PI / 2), 1, cob.z + d * Math.sin(e.yaw + Math.PI / 2)));
    const ty = pr.tipo === 'penalti' || (pr.tipo === 'tiroLivre' && pr.direto) ? 1.0 : 0;
    const alvo = g.naTela(e.alvo.x, ty, e.alvo.z);
    const bx = { l: Math.min(...lados.map(p => p.x), cab.x, pes.x) - 4, r: Math.max(...lados.map(p => p.x), cab.x, pes.x) + 4, t: cab.y - 4, b: pes.y + 4 };
    let perto = Infinity;
    for (const o of m.jogadores) perto = Math.min(perto, Math.hypot(o.x - c.x, o.z - c.z) + Math.max(0, c.y - 1.9));
    const dxB = c.x - e.bola.x, dzB = c.z - e.bola.z, dxA = e.alvo.x - e.bola.x, dzA = e.alvo.z - e.bola.z;
    return {
      W, H, tipo: pr.tipo, atras: (dxB * dxA + dzB * dzA) < 0, dist: Math.hypot(dxB, dzB), altura: c.y,
      cab, pes, alvo, caixa: bx, solido: solidoEm(c.x, c.y, c.z, 0.3, false), perto,
      linha: e.linha, classe: e.classe, bandeiras: pr.tipo === 'escanteio' ? await MEDIR_BANDEIRAS() : null,
    };
  });
}
/**
 * No navegador (2b): as 32 bandeiras de mastro (as da Alta: a Baixa e a Média desenham as primeiras) com a lente de agora — o
 * pano (9 × 5 pontos) e o mastro pela conta do vertex shader de bandeiras.js em todo o balanço (1,7 s), vezes o abaixar que o
 * uniform uLente manda (bandeiras-dados.js alturaPelaLente; sem ele — a base —, inteiras): {dMin (m da lente), caixa (fração do
 * quadro da maior), bolaPx (px da bola à mais perto)}.
 */
async function MEDIR_BANDEIRAS() {
  const g = window.__golaco, c = g.bolaParada.estado.camera, bo = g.bolaParada.estado.bola;
  const BD = await import('./js/render/bandeiras-dados.js');
  const B = BD.BANDEIRAS, O = B.onda, L = g.estadio.festaVisual?.lente ?? null;
  const W = window.innerWidth, H = window.innerHeight, nb = g.naTela(bo.x, 0.11, bo.z);
  let dMin = Infinity, caixa = 0, bolaPx = Infinity;
  for (const b of BD.bandeiras()) {
    const k = L && BD.alturaPelaLente ? BD.alturaPelaLente([b.x, b.y, b.z], L) : 1;
    if (k <= 0) continue;
    const nx = -b.ez, nz = b.ex;
    for (let t = 0; t < 1.7; t += 0.1) {
      const pts = [];
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) {
        const l = BD.pontoBandeira(B.largura * i / 8, B.altura * j / 4, b.fase, t, 1);
        pts.push([b.x + k * (b.ex * l.la + nx * l.ln), b.y + k * l.lb, b.z + k * (b.ez * l.la + nz * l.ln)]);
      }
      const th = O.bal * Math.sin(2 * Math.PI * O.balHz * t + b.fase), cs = Math.cos(th), sn = Math.sin(th);
      for (let h = 0; h <= B.mastro + 0.1; h += 0.3) pts.push([b.x - k * b.ex * sn * h, b.y + k * cs * h, b.z - k * b.ez * sn * h]);
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, vis = false;
      for (const p of pts) {
        dMin = Math.min(dMin, Math.hypot(p[0] - c.x, p[1] - c.y, p[2] - c.z));
        const q = g.naTela(p[0], p[1], p[2]);
        if (q.atras) continue;
        x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y);
        if (q.x >= 0 && q.x <= W && q.y >= 0 && q.y <= H) { vis = true; bolaPx = Math.min(bolaPx, Math.hypot(q.x - nb.x, q.y - nb.y)); }
      }
      if (vis) caixa = Math.max(caixa, Math.max(0, Math.min(W, x1) - Math.max(0, x0)) * Math.max(0, Math.min(H, y1) - Math.max(0, y0)) / (W * H));
    }
  }
  return { dMin, caixa, bolaPx, lente: !!(L && L[3] > 0) };
}
/**
 * No navegador (2b, pixels): a malha da festa (faixas, bandeiras, bandeirões) desenhando as 32 bandeiras da Alta, o mesmo quadro
 * com × sem ela (metade da resolução): a maior mancha conexa (fração do quadro) e o pixel dela mais perto da bola (fração da
 * altura da tela). Volta a malha à qualidade de antes.
 */
async function FESTA_PIXELS(q) {
  const g = window.__golaco, ban = g.estadio.torcidaObj.bandeiras, bo = g.bolaParada.estado.bola;
  ban.definirQualidade('alta');
  const cv = document.querySelector('canvas');
  const off = document.createElement('canvas'); off.width = Math.round(cv.width / 2); off.height = Math.round(cv.height / 2);
  const cx = off.getContext('2d', { willReadFrequently: true });
  const ler = () => { cx.drawImage(cv, 0, 0, off.width, off.height); return cx.getImageData(0, 0, off.width, off.height).data; };
  g.desenhar(); const a = ler();
  g.estadio.mostrarFesta(false); g.desenhar(); const b = ler();
  g.estadio.mostrarFesta(true); ban.definirQualidade(q); g.desenhar();
  const w = off.width, h = off.height, m = new Uint8Array(w * h), k = off.width / window.innerWidth;
  const nb = g.naTela(bo.x, 0.11, bo.z), bx = nb.x * k, by = nb.y * k;
  let perto = Infinity;
  for (let i = 0; i < w * h; i++) {
    if ((Math.abs(a[i * 4] - b[i * 4]) + Math.abs(a[i * 4 + 1] - b[i * 4 + 1]) + Math.abs(a[i * 4 + 2] - b[i * 4 + 2])) / 3 > 18) {
      m[i] = 1; perto = Math.min(perto, Math.hypot(i % w - bx, Math.floor(i / w) - by));
    }
  }
  // a maior mancha (4-vizinhos)
  let maior = 0;
  const pilha = new Int32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (m[i] !== 1) continue;
    let n = 0, topo = 0; pilha[topo++] = i; m[i] = 2;
    while (topo) {
      const j = pilha[--topo]; n++;
      const x = j % w, y = (j - x) / w;
      if (x > 0 && m[j - 1] === 1) { m[j - 1] = 2; pilha[topo++] = j - 1; }
      if (x < w - 1 && m[j + 1] === 1) { m[j + 1] = 2; pilha[topo++] = j + 1; }
      if (y > 0 && m[j - w] === 1) { m[j - w] = 2; pilha[topo++] = j - w; }
      if (y < h - 1 && m[j + w] === 1) { m[j + w] = 2; pilha[topo++] = j + w; }
    }
    maior = Math.max(maior, n);
  }
  return { mancha: maior / (w * h), perto: perto / h };
}
/**
 * No navegador (2b, de noite, só no escanteio de lá): os SINALIZADORES perto da lente (revisão R2 do item 65: a quina da
 * festa.js ficava a 3–4 m da lente alta e a fumaça dela passava por ela). ACENDER_NOITE, com a câmera do escanteio de lá
 * parada: a noite, a fumaça da Alta e a festa forçada como na saída de um tempo (8 acesos da organizada e das quinas), com a
 * quina mais perto DESTA lente garantida (as 6 vagas da organizada passam, só na hora de acender, para ela: ≥ 3 acesos ali,
 * com o sorteio de ±0,6 m — o pior ponto do canto). Devolve a distância do fogo dela à lente.
 */
async function ACENDER_NOITE() {
  const g = window.__golaco, si = g.estadio.torcidaObj.sinalizadores, c = g.bolaParada.estado.camera;
  const FE = await import('./js/render/festa.js'), PS = FE.PONTOS_SINALIZADOR;
  const dl = p => Math.hypot(p[0] - c.x, p[1] + 1.9 - c.y, p[2] - c.z);
  const perto = [...PS.quinas].sort((a, b) => dl(a) - dl(b))[0], salva = PS.organizada.map(p => [...p]);
  g.definirHora('noite'); si.definirQualidade('alta');
  PS.organizada.forEach(p => p.splice(0, 3, ...perto));
  g.estadio.forcarFesta({ sinalizadores: 8 });
  PS.organizada.forEach((p, i) => p.splice(0, 3, ...salva[i]));
  window.__noite = { t0: g.estadio.festa.t, perto };
  return dl(perto);
}
/**
 * No navegador (2b, de noite): com a câmera do escanteio de lá parada, o quadro de agora × o mesmo com a lente cortando tudo
 * a menos de 3 m e de 6 m (near 3 e 6; o par sem a festa tira o resto: o fogo da quina ficava a 4 m e o corte de 3 m não
 * pega o halo dele): a fração do quadro e a maior mancha da festa a menos de 3 m e de 6 m, e os pixels da festa (o quadro com
 * × sem ela) no disco da bola; o instante da queima, o fogo aceso mais perto e o uLente do quadro desenhado.
 */
async function MEDIR_NOITE() {
  const g = window.__golaco, si = g.estadio.torcidaObj.sinalizadores, e = g.bolaParada.estado, c = e.camera;
  const so = si.medirOverdraw; let cam = null;
  si.medirOverdraw = (r, cc) => { cam = cc; return null; }; g.estadio.overdrawFumaca(); si.medirOverdraw = so;
  const cv = document.querySelector('canvas');
  const off = document.createElement('canvas'); off.width = Math.round(cv.width / 2); off.height = Math.round(cv.height / 2);
  const cx = off.getContext('2d', { willReadFrequently: true });
  const w = off.width, h = off.height, k = w / window.innerWidth;
  const ler = () => { g.desenhar(); cx.drawImage(cv, 0, 0, w, h); return cx.getImageData(0, 0, w, h).data; };
  const dif = (a, b) => { const m = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { const j = 4 * i; if ((Math.abs(a[j] - b[j]) + Math.abs(a[j + 1] - b[j + 1]) + Math.abs(a[j + 2] - b[j + 2])) / 3 > 18) m[i] = 1; } return m; };
  const mancha = m => {
    const mm = Uint8Array.from(m), pilha = new Int32Array(w * h); let maior = 0, n = 0;
    for (let i = 0; i < w * h; i++) {
      if (mm[i] !== 1) continue;
      let q = 0, t = 0; pilha[t++] = i; mm[i] = 2;
      while (t) {
        const j = pilha[--t]; q++; const x = j % w, y = (j - x) / w;
        if (x > 0 && mm[j - 1] === 1) { mm[j - 1] = 2; pilha[t++] = j - 1; }
        if (x < w - 1 && mm[j + 1] === 1) { mm[j + 1] = 2; pilha[t++] = j + 1; }
        if (y > 0 && mm[j - w] === 1) { mm[j - w] = 2; pilha[t++] = j - w; }
        if (y < h - 1 && mm[j + w] === 1) { mm[j + w] = 2; pilha[t++] = j + w; }
      }
      n += q; maior = Math.max(maior, q);
    }
    return { frac: n / (w * h), maior: maior / (w * h) };
  };
  const bo = e.bola, nb = g.naTela(bo.x, 0.11, bo.z), nb2 = g.naTela(bo.x, 0.22, bo.z);
  const bx = nb.x * k, by = nb.y * k, rB = (Math.max(3, Math.hypot(nb2.x - nb.x, nb2.y - nb.y)) + 3) * k;
  const near0 = cam.near;
  const F1 = ler(); g.estadio.mostrarFesta(false); const F0 = ler(); g.estadio.mostrarFesta(true);
  // (o uniform que a página mandou no quadro desenhado: o desenharQuadro o põe a cada desenho)
  const lente = si.uniforms.uLente ? si.uniforms.uLente.value.toArray() : null;
  const perto = N => {
    cam.near = N; cam.updateProjectionMatrix();
    const G1 = ler(); g.estadio.mostrarFesta(false); const G0 = ler(); g.estadio.mostrarFesta(true);
    cam.near = near0; cam.updateProjectionMatrix();
    const a = dif(F1, G1), b = dif(F0, G0), m = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) if (a[i] && !b[i]) m[i] = 1;
    return mancha(m);
  };
  const m3 = perto(3), m6 = perto(6);
  g.desenhar();
  const fs = dif(F1, F0);
  let naBola = 0, dBola = Infinity;
  for (let i = 0; i < w * h; i++) if (fs[i]) { const d = Math.hypot(i % w - bx, Math.floor(i / w) - by); dBola = Math.min(dBola, d); if (d <= rB) naBola++; }
  const dl = p => Math.hypot(p[0] - c.x, p[1] + 1.9 - c.y, p[2] - c.z), f = g.estadio.festa;
  const acesos = f.flares.filter(s => f.t >= s.t0 && f.t <= s.t0 + s.dur).map(s => dl([s.x, s.y, s.z])).sort((x, y) => x - y);
  return { t: f.t - window.__noite.t0, frac3: m3.frac, maior3: m3.maior, frac6: m6.frac, maior6: m6.maior, naBola, dBola: dBola / h, fogo: acesos[0] ?? null, nFogo: acesos.length, lente: !!(lente && lente[3] > 0), quina: dl(window.__noite.perto) };
}
/**
 * No navegador: o que a cobrança mostra no HUD — o painel antigo, texto visível no #hud fora do placar, do nome e da dica de
 * teclas do PC (#dica: aparece no começo da partida e some sozinha; não é da cobrança — teste-hud-minimo H5), o minimapa.
 */
const HUD_COBRANCA = () => {
  const vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  const txt = [];
  for (const e of document.querySelectorAll('#hud *')) {
    if (!vis(e) || e.closest('.placar') || e.closest('#nome-condutor') || e.closest('#dica')) continue;
    for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim()) txt.push(n.textContent.trim());
  }
  const mm = document.querySelector('.minimapa');
  return { painel: !!document.getElementById('mira'), texto: [...new Set(txt)], minimapa: vis(mm), miraVisivel: document.documentElement.classList.contains('mira-visivel') };
};

/**
 * No navegador (5b, item 90): a fase dos botões na MONTAGEM de uma bola parada. Começa na defesa (o adversário com a bola no
 * pé, 30 quadros: a fase visível já 'defesa'), monta a bola parada `tipo` ('falta' e 'escanteio' da pessoa; 'contra' = a falta
 * do adversário) e anda quadro a quadro até a bola rolar ou 4 s: em cada quadro com a parada montada, a fase visível (o
 * data-fase do #toque no celular; a da página, g.fase, no PC) e o CHUTE à vista. Devolve {q (quadros montados), ataque (quadros
 * com a fase de ataque), defesaDesde (o 1º quadro com a da defesa), chute (quadros com o CHUTE à vista), cobrador (o quadro em
 * que o cobrador pegou a bola), fim (a fase no último quadro montado)}.
 */
const FASE_MONTAGEM = tipo => {
  const g = window.__golaco, t = document.getElementById('toque'), b = document.getElementById('btn-chute');
  const toque = document.documentElement.classList.contains('com-toque');
  const vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  g.forcarEntrada(null);
  // (10/12, #675) a premissa "vindo da defesa" é condição do próprio teste: com o carrinho da IA e as faltas novas a bola dada ao
  // adversário às vezes voltava ao time da pessoa nos 30 quadros (a fase visível ainda 'ataque') — dá a bola de novo, até 5 vezes
  let antes = null;
  for (let tent = 0; tent < 5 && antes !== 'defesa'; tent++) {
    g.bolaComAdversario();
    for (let i = 0; i < 30; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
    antes = toque ? t.dataset.fase : g.fase;
  }
  if (tipo === 'falta') g.faltaDeTeste({ u: 22, w: 4 });
  else if (tipo === 'escanteio') g.bolaParadaDeTeste('escanteio', { lado: 'ca' });
  else g.faltaDeTeste({ doMeu: true, u: 22, w: 4 });
  const r = { antes, q: 0, ataque: 0, defesaDesde: -1, chute: 0, cobrador: -1, fim: null };
  for (let i = 1; i <= 240; i++) {
    g.relogio.avancar(1000 / 60, { desenhar: false });
    const pr = g.mundo.parada;
    if (!pr || pr.rolou) { if (r.q) break; continue; }
    r.q++;
    const f = toque ? t.dataset.fase : g.fase;
    if (f === 'ataque') r.ataque++; else if (r.defesaDesde < 0) r.defesaDesde = r.q;
    if (toque && vis(b)) r.chute++;
    if (r.cobrador < 0 && g.mundo.posse != null) r.cobrador = r.q;
    r.fim = f;
  }
  return r;
};

// (--so 5, 5b: só a 5 e/ou a 5b nas 3 telas, sem as seções 1–4 e a 2b de noite; --so 8: só a seção 8, nas telas baixas)
const SECOES = SO ? SO.split(',') : null;
const SO_5B = !!SECOES && SECOES.every(x => ['5', '5b', '7', '8', '9'].includes(x));
const roda5 = s => !SO_5B || SECOES.includes(s);
if (!SECOES || SECOES.some(x => !['7', '8', '9'].includes(x))) for (const tela of TELAS) {
  const s = await abrir({ largura: tela.largura, altura: tela.altura, toque: tela.toque });
  const pg = s.pagina;
  await pg.goto(`${srv.url}?semente=5&q=${tela.q}&replay=0&comemoracao=0&fisico=0${tela.entalhe ? '&entalhe=1' : ''}`, { waitUntil: 'load' });
  await pg.waitForFunction(() => window.__golaco && window.__golaco.pronto, null, { timeout: 180000 });
  await pg.evaluate(() => window.__golaco.relogio.usarManual(true));
  // o módulo da bola parada é carregado sob demanda (fora do download inicial): antes, nada dele na página
  const antes = await pg.evaluate(() => ({ mod: performance.getEntriesByType('resource').some(r => /bola-parada\.js/.test(r.name)), painel: !!document.getElementById('mira') }));
  await pg.evaluate(() => window.__golaco.bolaParada.carregar());
  await pg.evaluate(() => { const g = window.__golaco; for (let i = 0; i < 300; i++) g.relogio.avancar(1000 / 60, { desenhar: false }); });
  meta(`0 ${tela.nome}: o módulo da bola parada fica fora do download inicial (sob demanda)`, `antes: módulo ${antes.mod ? 'baixado' : 'não'}, painel ${antes.painel ? 'existe' : 'não'}`, !antes.mod && !antes.painel);
  const q1 = [], q2 = [], q3 = [], qb = [];
  if (!SO_5B) for (const tipo of TIPOS) {
    const e = await montar(pg, tipo);
    if (!e.ativa) { q1.push(`${tipo}: câmera não veio`); continue; }
    const md = await medir(pg);
    const dentro = (p, f = 0) => !p.atras && p.x >= f * md.W && p.x <= (1 - f) * md.W && p.y >= f * md.H && p.y <= (1 - f) * md.H;
    // (a régua da lente por tipo: o escanteio alto do item 66; os outros como antes)
    const R = tipo.startsWith('escanteio') ? { d: [8, 18], h: [5, 10] } : { d: [2, 8], h: [1.8, 4] };
    const okCam = md.atras && md.dist >= R.d[0] && md.dist <= R.d[1] && md.altura >= R.h[0] && md.altura <= R.h[1];
    // (no tiro de meta das telas baixas com toque o quadro sobe 12 pontos — a bola de 0,76 a 0,64 da altura, item 88, seção 8 —
    // e a cabeça do cobrador, à esquerda, sobe junto: abaixo de 28%)
    const cabMin = tipo === 'meta' && tela.toque && tela.altura <= 375 ? 0.28 : 0.4;
    const okCob = dentro(md.cab) && dentro(md.pes) && md.cab.y >= cabMin * md.H && md.pes.y <= 0.985 * md.H;
    const okAlvo = dentro(md.alvo, 0.03) && !(md.alvo.x > md.caixa.l && md.alvo.x < md.caixa.r && md.alvo.y > md.caixa.t && md.alvo.y < md.caixa.b);
    q1.push(`${tipo}: ${okCam && okCob && okAlvo ? 'ok' : `câmera ${okCam ? 'ok' : `atrás ${md.atras} ${f1(md.dist)} m alt ${f1(md.altura)}`} · cobrador ${okCob ? 'ok' : `cabeça ${f1(md.cab.y / md.H * 100)}% pés ${f1(md.pes.y / md.H * 100)}%`} · alvo ${okAlvo ? 'ok' : JSON.stringify(md.alvo)}`}`);
    q2.push(`${tipo}: ${md.solido ?? 'livre'}, jogador a ${f1(md.perto)} m`);
    if (!(okCam && okCob && okAlvo)) q1.ok = false;
    if (md.solido || md.perto < 0.8) q2.ok = false;
    // 2b) as bandeiras de mastro (pela conta do shader) e a festa em pixels, nos dois escanteios
    if (md.bandeiras) {
      const fp = await pg.evaluate(([f, q]) => eval(`(${f})`)(q), [FESTA_PIXELS.toString(), tela.q]);
      const b = md.bandeiras, ok = b.dMin >= 6 && b.caixa <= 0.05 && !(b.bolaPx < 40) && fp.mancha <= 0.05 && fp.perto >= 0.25;
      qb.push(`${tipo}: a mais perto a ${f1(b.dMin)} m da lente (uLente ${b.lente ? 'ligado' : 'desligado'}), ${f1(100 * b.caixa)}% do quadro, ${f1(b.bolaPx)} px da bola; festa: mancha ${f1(100 * fp.mancha)}%, a ${f1(100 * fp.perto)}% da altura da bola`);
      if (!ok) qb.ok = false;
    }
    // 3) a mira (não no pênalti) e o HUD da cobrança
    const comLinha = tipo !== 'penalti' && tipo !== 'contra';
    const px = await pg.evaluate(HC => {
      const g = window.__golaco, cv = document.querySelector('canvas');
      const off = document.createElement('canvas'); off.width = Math.round(cv.width / 2); off.height = Math.round(cv.height / 2);
      const cx = off.getContext('2d', { willReadFrequently: true });
      const ler = () => { cx.drawImage(cv, 0, 0, off.width, off.height); return cx.getImageData(0, 0, off.width, off.height).data; };
      // (o par com × sem a mira no MESMO instante: g.desenhar() não anda o relógio, só a mira muda entre os dois quadros — com o
      // relógio andando 1 quadro entre eles, um grupo da torcida que entrava no quadro somava +1 chamada a um dos dois: a falta
      // e o tiro de meta depois do escanteio de lá, revisão R2 do item 65)
      g.bolaParada.linha(true); g.relogio.avancar(1000 / 60); g.desenhar(); const a = ler(); const ca = g.estado().desenhoChamadas;
      g.bolaParada.linha(false); g.desenhar(); const b = ler(); const cb = g.estado().desenhoChamadas;
      g.bolaParada.linha(true); g.relogio.avancar(1000 / 60);
      let n = 0;
      for (let i = 0; i < a.length; i += 4) if ((Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) / 3 > 18) n++;
      return { n: n * 4, ca, cb, vis: g.bolaParada.estado.linha.visivel, hud: eval(HC)() };
    }, HUD_COBRANCA.toString());
    // prints (a linha acende em 0,15 s depois de religada: 20 quadros)
    if (PRINTS && (tela.largura === 844 || tela.largura === 1280) && (tipo.startsWith('escanteio') || tipo === 'falta')) {
      await pg.evaluate(() => { const g = window.__golaco; for (let i = 0; i < 20; i++) g.relogio.avancar(1000 / 60, { desenhar: i === 19 }); });
      await pg.screenshot({ path: path.join(PRINTS, `bola-parada-${tipo}-${tela.largura}x${tela.altura}.png`) });
    }
    // chute (LANÇAMENTO; no pênalti o CHUTE; no contra o goleiro espera) e a volta para a TV
    const volta = await pg.evaluate(tipo => {
      const g = window.__golaco, B = tipo === 'penalti' ? 32 : 16;
      const pos = [], mist = [];
      if (tipo !== 'contra') { g.forcarEntrada({ x: 0, z: 0, botoes: B }); for (let i = 0; i < 30; i++) g.relogio.avancar(1000 / 60, { desenhar: false }); g.forcarEntrada({ x: 0, z: 0, botoes: 0 }); }
      let chute = -1, linhaDepois = null, cortou = false;
      for (let i = 0; i < 600; i++) {
        g.relogio.avancar(1000 / 60, { desenhar: false });
        const e = g.bolaParada.estado;
        if (chute < 0 && (!e.ativa)) { chute = i; linhaDepois = e.linha.visivel; }
        // (o gol corta para a câmera do gol: um corte de propósito — a medida da volta para ali)
        if (chute >= 0 && g.estadio.planoCamera !== 'jogo') { cortou = true; break; }
        if (chute >= 0) { pos.push([e.camera.x, e.camera.y, e.camera.z]); mist.push(e.mistura); if (e.mistura === 0 && pos.length > 5) break; }
      }
      g.forcarEntrada(null);
      for (let i = 0; i < 200; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
      return { pos, mist, chute, linhaDepois, cortou };
    }, tipo);
    const passos = volta.pos.slice(1).map((p, i) => Math.hypot(p[0] - volta.pos[i][0], p[1] - volta.pos[i][1], p[2] - volta.pos[i][2]));
    const med = [...passos].sort((a, b) => a - b)[Math.floor(passos.length / 2)] ?? 0;
    const maxP = Math.max(0, ...passos);
    const tVolta = volta.mist.findIndex(x => x === 0) / 60;
    q3.push({ tipo, comLinha, px, volta: { t: tVolta, maxP, med, chute: volta.chute, linhaDepois: volta.linhaDepois, cortou: volta.cortou, passos: passos.length } });
  }
  if (!SO_5B) {
    meta(`1 ${tela.nome}: câmera atrás do cobrador, o cobrador inteiro na metade de baixo, o alvo no quadro e livre dele`, q1.join(' · '), q1.ok !== false && q1.length === TIPOS.length);
    meta(`2 ${tela.nome}: nada sólido na lente e nenhum jogador a < 0,8 m`, q2.join(' · '), q2.ok !== false && q2.length === TIPOS.length);
    meta(`2b ${tela.nome}: nos escanteios de cá e de lá, as 32 bandeiras de mastro a ≥ 6 m da lente, ≤ 5% do quadro e a ≥ 40 px da bola; a festa em pixels: a maior mancha ≤ 5% do quadro e a ≥ 25% da altura da tela da bola`,
      qb.join(' · '), qb.ok !== false && qb.length === 2);
    // (sem o painel e sem texto: o rótulo ALTA/CHUTE e as teclas Z/X saíram com o item 65; o minimapa sai com a mira)
    const okHud = h => !h.painel && h.texto.length === 0 && !h.minimapa && h.miraVisivel;
    const l = q3.map(x => `${x.tipo}: ${x.comLinha ? `${x.px.vis ? 'visível' : 'não'} ${x.px.n} px +${x.px.ca - x.px.cb} chamada; painel ${x.px.hud.painel ? 'sim' : 'não'}, texto ${x.px.hud.texto.length ? JSON.stringify(x.px.hud.texto) : 'nenhum'}, minimapa ${x.px.hud.minimapa ? 'visível' : 'escondido'}` : (x.px.vis ? 'linha no pênalti!' : 'sem linha')}; some no chute ${x.volta.linhaDepois === false ? 'sim' : 'não'}`);
    meta(`3 ${tela.nome}: a mira (visível ≥ 150 px, ≤ +1 chamada; sem painel nem texto, o minimapa escondido; nada no pênalti) e some no chute`, l.join(' · '),
      q3.every(x => (x.comLinha ? x.px.vis && x.px.n >= 150 && x.px.ca - x.px.cb <= 1 && okHud(x.px.hud) : !x.px.vis) && x.volta.linhaDepois === false));
    // (a cobrança que vira gol corta para a câmera do gol antes do fim da volta: conta o que andou até o corte, ≥ 3 sem gol)
    const semCorte = q3.filter(x => !x.volta.cortou);
    // (o escanteio de lá: a câmera dele olha para o lado oposto da TV — a volta é um corte, a mistura 0 já no 1º quadro)
    const corteLa = x => x.tipo === 'escanteio-la';
    meta(`4 ${tela.nome}: a volta para a TV no chute sem salto (no escanteio de lá, um corte)`, q3.map(x => `${x.tipo}: ${x.volta.cortou ? `gol (corte) depois de ${x.volta.passos} quadros, ` : corteLa(x) ? `${x.volta.t === 0 ? 'corte' : `${f1(x.volta.t)} s (sem o corte!)`}, ` : `${f1(x.volta.t)} s, `}maior passo ${f1(x.volta.maxP)} m (mediana ${f1(x.volta.med)})`).join(' · '),
      semCorte.length >= 3 && q3.every(x => (x.volta.cortou || (corteLa(x) ? x.volta.t === 0 : (x.volta.t > 0 && x.volta.t <= 1.3))) && x.volta.maxP <= 2.5 && x.volta.maxP <= Math.max(3 * x.volta.med, 0.3)));
  }
  // 5) controles
  if (roda5('5')) {
    if (!tela.toque) {
      await montar(pg, 'escanteio');
      const a0 = await pg.evaluate(() => window.__golaco.bolaParada.estado.mira);
      await pg.keyboard.down('KeyD');
      await pg.evaluate(AVANCAR, 30);
      await pg.keyboard.up('KeyD');
      // X duas vezes; o arco no MESMO quadro em que o mundo muda (quadro a quadro, desenhando)
      const lat = [];
      for (let k = 0; k < 2; k++) {
        await pg.keyboard.down('KeyX');
        lat.push(await pg.evaluate(() => {
          const g = window.__golaco, c0 = g.mundo.parada.mira.curva;
          for (let i = 1; i <= 6; i++) {
            g.relogio.avancar(1000 / 60, { desenhar: true });
            const c = g.mundo.parada.mira.curva, a = g.bolaParada.estado.linha.arco;
            if (c !== c0) return { q: i, mundo: c, arco: a ? a.curva : 0 };
          }
          return { q: -1 };
        }));
        await pg.keyboard.up('KeyX'); await pg.evaluate(AVANCAR, 3);
      }
      const r = await pg.evaluate(HC => {
        const g = window.__golaco, e = g.bolaParada.estado;
        g.relogio.avancar(1000 / 60, { desenhar: true });
        return { mira: e.mira, arco: g.bolaParada.estado.linha.arco, hud: eval(HC)() };
      }, HUD_COBRANCA.toString());
      const giro = r.mira.ang - a0.ang;
      meta(`5 ${tela.nome}: D gira a mira para a direita da tela, X põe curva (2 apertos = 0,5) e o arco verde junto da bola mostra 56° no quadro em que o mundo muda; sem painel nem texto`,
        `giro ${f1(giro * 180 / Math.PI)}° · curva ${r.mira.curva} · arco ${r.arco ? `${f1(r.arco.graus)}° à ${r.arco.lado} (raio ${f1(r.arco.raioPx)} px)` : 'nenhum'} · latência ${lat.map(x => `${x.q} quadro (mundo ${x.mundo}, arco ${x.arco})`).join(', ')} · painel ${r.hud.painel ? 'sim' : 'não'}, texto ${r.hud.texto.length}`,
        giro > 0.25 && giro < 0.45 && r.mira.curva === 0.5 && r.arco && Math.abs(r.arco.graus - 56) < 1e-6 && r.arco.lado === 'direita'
        && lat.length === 2 && lat.every(x => x.q === 1 && x.arco === x.mundo) && !r.hud.painel && r.hud.texto.length === 0);
      await terminar(pg);
    } else {
      // o toque de verdade (CDP Input.dispatchTouchEvent: o Chromium gera pointerdown/move/up com pointerType touch)
      const cdp = await s.contexto.newCDPSession(pg);
      const toque = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
      const centro = id => pg.evaluate(id => { const b = document.getElementById(id); return { x: b.offsetLeft + b.offsetWidth / 2, y: b.offsetTop + b.offsetHeight / 2, r: b.offsetWidth / 2 }; }, id);
      const chevrons = () => pg.evaluate(() => {
        const ch = id => { const b = document.getElementById(id), a = getComputedStyle(b, '::before'), d = getComputedStyle(b, '::after'); return a.content !== 'none' && a.display !== 'none' && d.content !== 'none' && getComputedStyle(b).display !== 'none'; };
        return { classe: document.getElementById('toque').classList.contains('curva-arrasto'), chute: ch('btn-chute'), lanc: ch('btn-lancamento'), curvas: document.querySelectorAll('[id^="btn-efeito"]').length };
      });
      const arrastar = async (x0, y0, x1, y1, passos = 4) => { for (let k = 1; k <= passos; k++) { await toque('touchMove', x0 + (x1 - x0) * k / passos, y0 + (y1 - y0) * k / passos); await pg.evaluate(AVANCAR, 1); } };
      const fora = await chevrons();
      const passos = [];
      // A) escanteio, o CHUTE: +40 px = 0,75; de volta = 0; 80 px na vertical = 0; +52 px = 1; soltar: a batida com a curva mostrada
      await montar(pg, 'escanteio');
      const na = await chevrons();
      const c = await centro('btn-chute');
      await toque('touchStart', c.x, c.y); await pg.evaluate(AVANCAR, 2);
      const ativo = await pg.evaluate(() => window.__golaco.bolaParada.arrasto);
      await arrastar(c.x, c.y, c.x + 40, c.y); const c40 = await pg.evaluate(AVANCAR, 8);
      await arrastar(c.x + 40, c.y, c.x, c.y); const c0 = await pg.evaluate(AVANCAR, 8);
      await arrastar(c.x, c.y, c.x, c.y - 80, 8); const cv = await pg.evaluate(AVANCAR, 8);
      await arrastar(c.x, c.y - 80, c.x + 52, c.y, 6); const c52 = await pg.evaluate(AVANCAR, 10);
      const mostrada = await pg.evaluate(() => { const g = window.__golaco; g.relogio.avancar(1000 / 60, { desenhar: true }); return { mundo: g.mundo.parada.mira.curva, arco: g.bolaParada.estado.linha.arco?.curva ?? 0 }; });
      await toque('touchEnd');
      const depois = await pg.evaluate(() => { const g = window.__golaco, v = []; for (let i = 0; i < 40 && g.mundo.parada && !g.mundo.parada.rolou; i++) { g.relogio.avancar(1000 / 60, { desenhar: false }); v.push(g.mundo.parada?.mira?.curva); } return { v: [...new Set(v.filter(x => x != null))], corrida: document.getElementById('toque').classList.contains('curva-arrasto') }; });
      passos.push(`CHUTE: ${ativo ? 'arrasto ligado' : 'SEM arrasto'}; +40 px ${c40} · de volta ${c0} · 80 px na vertical ${cv} · +52 px ${c52}; mostrada ${mostrada.mundo} (arco ${mostrada.arco}) → depois de soltar ${depois.v.join(', ')}${depois.corrida ? ' (chevrons na corrida!)' : ''}`);
      const okA = !!ativo && c40 === 0.75 && c0 === 0 && cv === 0 && c52 === 1 && mostrada.arco === mostrada.mundo && depois.v.length <= 1 && (depois.v[0] ?? mostrada.mundo) === mostrada.mundo && !depois.corrida;
      await pg.evaluate(AVANCAR, 240);
      // B) o LANÇAMENTO, −60 px = −1
      await montar(pg, 'escanteio');
      const l = await centro('btn-lancamento');
      await toque('touchStart', l.x, l.y); await pg.evaluate(AVANCAR, 2);
      await arrastar(l.x, l.y, l.x - 60, l.y, 6); const cl = await pg.evaluate(AVANCAR, 10);
      await toque('touchEnd'); await pg.evaluate(AVANCAR, 240);
      passos.push(`LANÇAMENTO −60 px ${cl}`);
      // C) a borda: o toque perto da borda direita, o dedo nela (≤ 8 px): o degrau repete a cada 0,15 s até +1
      await montar(pg, 'escanteio');
      const W = await pg.evaluate(() => innerWidth);
      const xb = Math.min(W - 20, c.x + c.r - 4);
      await toque('touchStart', xb, c.y); await pg.evaluate(AVANCAR, 2);
      await toque('touchMove', W - 3, c.y);
      const borda = await pg.evaluate(() => { const g = window.__golaco; for (let i = 1; i <= 60; i++) { g.relogio.avancar(1000 / 60, { desenhar: false }); if (g.mundo.parada.mira.curva === 1) return i / 60; } return null; });
      const nivel0 = Math.min(4, Math.floor((W - 3 - xb - 10) / 14) + 1);
      await toque('touchEnd'); await pg.evaluate(AVANCAR, 240);
      passos.push(`borda: toque a ${f1(W - xb)} px dela, +1 em ${borda == null ? '-' : f2(borda)} s (${4 - nivel0} degraus da borda)`);
      // (os degraus da borda a cada 0,15 s; os pulsos a 30 por s; + 3 quadros)
      const okBorda = borda != null && borda <= Math.max(0.15 * (4 - nivel0), 4 * 2 / 60) + 3 / 60;
      // D) tiro de meta e pênalti: sem arrasto, sem chevrons
      const semArrasto = [];
      for (const tp of ['meta', 'penalti']) {
        await montar(pg, tp);
        const ch = await chevrons();
        const b = await centro('btn-chute');
        await toque('touchStart', b.x, b.y); await pg.evaluate(AVANCAR, 2);
        await arrastar(b.x, b.y, b.x - 50, b.y);
        const r = await pg.evaluate(() => ({ arrasto: window.__golaco.bolaParada.arrasto, curva: window.__golaco.mundo.parada?.mira?.curva ?? null }));
        await toque('touchEnd'); await pg.evaluate(AVANCAR, 300);
        semArrasto.push(`${tp}: arrasto ${r.arrasto ? 'LIGADO' : 'não'}, chevrons ${ch.classe ? 'SIM' : 'não'}, curva ${r.curva ?? '-'}`);
        if (r.arrasto || ch.classe || (r.curva ?? 0) !== 0) semArrasto.ok = false;
      }
      // E) o CHUTE apertado na MONTAGEM da falta e arrastado depois que os chevrons aparecem: o arrasto começa do ponto onde o dedo
      // está quando a cobrança liga (entrada.js definirCurva). Antes ele não começava com o dedo já no botão: a curva ficava em 0
      // com os chevrons no botão segurado, e soltar batia. A falta sofrida com a bola do meu time (a fase visível 'ataque': desde o
      // item 90 em toda montagem da bola parada da pessoa, 5b; antes só na 2ª falta seguida — os botões da montagem eram os da
      // defesa até o cobrador pegar a bola, ~1 s): o dedo no CHUTE no 2º quadro, antes da mira e dos chevrons (~1 s; com o dedo no botão a fase visível não troca)
      await montar(pg, 'falta');
      const tarde = await pg.evaluate(() => {
        const g = window.__golaco, t = document.getElementById('toque');
        g.forcarEntrada(null); g.faltaDeTeste({ u: 22, w: 4 });
        for (let i = 0; i < 2; i++) g.relogio.avancar(1000 / 60, { desenhar: true });
        return { fase: t.dataset.fase, classe: t.classList.contains('curva-arrasto'), mira: !!g.mundo.parada?.mira };
      });
      const ce = await centro('btn-chute');
      await toque('touchStart', ce.x, ce.y);
      const ligou = await pg.evaluate(() => { const g = window.__golaco; for (let i = 1; i <= 300; i++) { g.relogio.avancar(1000 / 60, { desenhar: true }); if (document.getElementById('toque').classList.contains('curva-arrasto')) return { q: i, segurado: document.getElementById('btn-chute').classList.contains('ativo') }; } return null; });
      await pg.evaluate(AVANCAR, 2);
      await arrastar(ce.x, ce.y, ce.x + 40, ce.y); const cTarde = await pg.evaluate(AVANCAR, 8);
      const arrTarde = await pg.evaluate(() => window.__golaco.bolaParada.arrasto);
      await toque('touchEnd'); await pg.evaluate(AVANCAR, 300);
      const okTarde = tarde.fase === 'ataque' && !tarde.classe && !tarde.mira && !!ligou?.segurado && cTarde === 0.75 && !!arrTarde;
      passos.push(`CHUTE apertado na montagem da falta (fase ${tarde.fase}, chevrons ${tarde.classe ? 'já' : 'ainda não'}), os chevrons ${ligou ? `${ligou.q} quadros depois${ligou.segurado ? ' com ele segurado' : ' (SOLTO?)'}` : 'NÃO vieram'}, +40 px depois deles ${cTarde} (arrasto ${arrTarde ? 'ligado' : 'NÃO'})`);
      meta(`5 ${tela.nome}: a curva por arrasto no CHUTE e no LANÇAMENTO (toque de verdade): os chevrons só na cobrança mirada e nenhum botão CURVA; tiro de meta e pênalti sem arrasto; o CHUTE segurado desde antes dos chevrons também arrasta`,
        `fora da cobrança: chevrons ${fora.classe || fora.chute ? 'SIM' : 'não'}; na cobrança: chevrons ${na.classe && na.chute && na.lanc ? 'no CHUTE e no LANÇAMENTO' : JSON.stringify(na)}, botões CURVA ${na.curvas} · ${passos.join(' · ')} · ${semArrasto.join(' · ')}`,
        !fora.classe && !fora.chute && na.classe && na.chute && na.lanc && na.curvas === 0 && okA && cl === -1 && okBorda && semArrasto.ok !== false && semArrasto.length === 2 && okTarde);
    }
  }
  // 5b) (item 90) a fase dos botões na montagem: na falta e no escanteio da pessoa, o ataque (o CHUTE no botão grande) desde o
  // 1º quadro da parada — antes a posse ficava sem dono até o cobrador pegar a bola (~1 s) e, passada a histerese de 0,25 s, os
  // botões eram os da defesa (o grande, TROCAR); na falta do adversário a defesa continua
  if (roda5('5b')) {
    const fm = {};
    for (const tp of ['falta', 'escanteio', 'contra']) { fm[tp] = await pg.evaluate(FASE_MONTAGEM, tp); await terminar(pg); }
    const txt = tp => { const x = fm[tp]; return `${tp === 'contra' ? 'falta do adversário' : tp}: antes ${x.antes}, ${x.q} quadros montados, ataque em ${x.ataque}${x.defesaDesde >= 0 ? `, defesa desde o ${x.defesaDesde}º` : ''}${tela.toque ? `, CHUTE à vista em ${x.chute}` : ''}, o cobrador com a bola no ${x.cobrador}º, no fim ${x.fim}`; };
    const meu = x => x.antes === 'defesa' && x.q >= 60 && x.ataque === x.q && (!tela.toque || x.chute === x.q);
    meta(`5b ${tela.nome}: (item 90) na montagem da falta e do escanteio da pessoa os botões do ATAQUE (o CHUTE) desde o 1º quadro, com a fase visível vindo da defesa; na falta do adversário, a defesa`,
      ['falta', 'escanteio', 'contra'].map(txt).join(' · '),
      meu(fm.falta) && meu(fm.escanteio) && fm.contra.q >= 30 && fm.contra.fim === 'defesa' && fm.contra.ataque <= 16);
  }
  // 2b de noite (por último: os sinalizadores acesos não mexem nas seções 1–5): acende com a câmera do escanteio de lá parada
  // e mede em 3 escanteios de lá montados de novo ao longo da queima (a cobrança da pessoa espera só PARTIDA.cobrancaHumanoMax,
  // 6 s: depois a IA bate e a câmera volta para a TV — cada medida no seu escanteio)
  if (!SO_5B) {
    const r = [];
    let txt = 'a câmera não veio', okN = false, quina = null;
    const e0 = await montar(pg, 'escanteio-la');
    if (e0.ativa) {
      quina = await pg.evaluate(ACENDER_NOITE);
      await terminar(pg);
      for (let k = 0; k < 3; k++) {
        const e = await montar(pg, 'escanteio-la');
        r.push(e.ativa ? await pg.evaluate(MEDIR_NOITE) : null);
        await terminar(pg);
      }
      await pg.evaluate(q => { const g = window.__golaco; g.definirHora('dia'); g.estadio.torcidaObj.sinalizadores.definirQualidade(q); g.desenhar(); }, tela.q);
      okN = r.every(x => x && x.fogo != null && x.frac3 <= 0.01 && x.frac6 <= 0.01 && x.naBola === 0);
      txt = `a quina a ${f1(quina)} m da lente; ${r.map(x => (!x ? 'a câmera não veio' : `${f1(x.t)} s da queima (${x.nFogo} acesos, o mais perto a ${f1(x.fogo)} m; uLente ${x.lente ? 'ligado' : 'desligado'}): a < 3 m ${f2(100 * x.frac3)}% (mancha ${f2(100 * x.maior3)}%), a < 6 m ${f2(100 * x.frac6)}% (mancha ${f2(100 * x.maior6)}%), ${x.naBola} px na bola, a festa a ${f1(100 * x.dBola)}% da altura da bola`)).join(' · ')}`;
    }
    meta(`2b ${tela.nome}: de noite no escanteio de lá, 8 sinalizadores acesos (a quina mais perto da lente garantida, a fumaça da Alta), em 3 instantes da queima: a festa a menos de 3 m e a menos de 6 m da lente ≤ 1% do quadro e nada dela no disco da bola`, txt, okN);
  }
  meta(`6 ${tela.nome}: nenhum erro no console`, s.erros.length ? s.erros.slice(0, 3).join(' | ') : 'nenhum', !s.erros.length);
  await s.navegador.close();
}

// ---------------------------------------------------------------------------------------------------------------- 8
// (item 88) O tiro de meta da pessoa nas telas baixas: a bola (o disco + 6 px) e os primeiros 3 m da linha da mira fora das
// formas do HUD (os círculos dos botões de toque e as caixas [data-caixa] do #hud), com o cobrador inteiro e o alvo no quadro.
// Antes (base a25c2233) a bola ficava debaixo do CORRER em 667×375 e 568×320 com o entalhe (−17 e −6 px de folga) e a 2 px
// dele em 568×320 sem o entalhe. No PC e no 844×390 a câmera é a de sempre.
const MEDIR_META = () => {
  const g = window.__golaco, W = innerWidth, H = innerHeight, pr = g.mundo.parada;
  const formas = [];
  for (const e of document.querySelectorAll('#toque:not([hidden]) .btn-toque')) if (getComputedStyle(e).display !== 'none' && e.offsetWidth) formas.push({ id: e.id, c: [e.offsetLeft + e.offsetWidth / 2, e.offsetTop + e.offsetHeight / 2, e.offsetWidth / 2] });
  for (const e of document.querySelectorAll('#hud [data-caixa]')) { const r = e.getBoundingClientRect(); if (r.width > 1 && r.height > 1 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden') formas.push({ id: e.dataset.caixa, r: [r.left, r.top, r.right, r.bottom] }); }
  // a folga (px) de um disco (x, y, raio) à forma mais perto (negativa = por baixo dela) e qual
  const folga = (x, y, rr) => {
    let f = Infinity, id = null;
    for (const s of formas) {
      const d = s.c ? Math.hypot(x - s.c[0], y - s.c[1]) - s.c[2] - rr : Math.max(s.r[0] - x, x - s.r[2], s.r[1] - y, y - s.r[3]) - rr;
      if (d < f) { f = d; id = s.id; }
    }
    return { f, id };
  };
  const nb = g.naTela(pr.x, 0.11, pr.z), nb2 = g.naTela(pr.x, 0.22, pr.z), rb = Math.max(3, Math.hypot(nb2.x - nb.x, nb2.y - nb.y));
  const bola = { x: nb.x, y: nb.y, r: rb, ...folga(nb.x, nb.y, rb) };
  const pts = g.bolaParada.pontos(), L = g.bolaParada.estado.linha;
  const meia = L.larguraPx ? L.larguraPx.miolo / 2 + L.larguraPx.contorno : 2;
  // (a linha a cada 0,25 m pelos pontos da física, de 0,25 m — onde ela começa — a 3 m)
  let linha = { f: Infinity, id: null, n: 0 };
  for (let i = 1, d0 = 0, alvoD = 0.25; i < pts.length && alvoD <= 3; i++) {
    const a = pts[i - 1], b = pts[i], seg = Math.hypot(b[0] - a[0], b[2] - a[2]);
    while (alvoD <= Math.min(3, d0 + seg)) {
      const t = seg > 0 ? (alvoD - d0) / seg : 0, q = g.naTela(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
      const fl = folga(q.x, q.y, meia), n = linha.n + 1;
      linha = fl.f < linha.f ? { ...fl, n } : { ...linha, n };
      alvoD += 0.25;
    }
    d0 += seg;
  }
  const cob = g.mundo.jogadores.find(o => o.id === pr.cobrador);
  const cab = g.naTela(cob.x, 1.85, cob.z), pes = g.naTela(cob.x, 0.03, cob.z), al = g.bolaParada.estado.alvo, na = g.naTela(al.x, 0, al.z);
  const dentro = p => !p.atras && p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H;
  return { W, H, bola, linha, cab: cab.y / H, pes: pes.y / H, cobDentro: dentro(cab) && dentro(pes), alvoDentro: dentro(na) && na.x >= 0.03 * W && na.x <= 0.97 * W && na.y >= 0.03 * H && na.y <= 0.97 * H, fov: g.bolaParada.estado.camera.fov };
};
const TELAS8 = [
  { nome: 'celular 844×390', largura: 844, altura: 390 },
  { nome: 'celular 667×375', largura: 667, altura: 375 },
  { nome: 'celular 667×375 com entalhe', largura: 667, altura: 375, entalhe: true },
  { nome: 'celular 640×360', largura: 640, altura: 360 },
  { nome: 'celular 568×320', largura: 568, altura: 320 },
  { nome: 'celular 568×320 com entalhe', largura: 568, altura: 320, entalhe: true },
];
if (!SECOES || SECOES.includes('8')) {
  const r8 = [];
  for (const T of TELAS8) {
    const s = await abrir({ largura: T.largura, altura: T.altura, toque: true });
    const pg = s.pagina;
    await pg.goto(`${srv.url}?semente=5&q=baixa&replay=0&comemoracao=0&fisico=0${T.entalhe ? '&entalhe=1' : ''}`, { waitUntil: 'load' });
    await pg.waitForFunction(() => window.__golaco && window.__golaco.pronto, null, { timeout: 180000 });
    await pg.evaluate(async () => { const g = window.__golaco; g.relogio.usarManual(true); await g.bolaParada.carregar(); for (let i = 0; i < 120; i++) g.relogio.avancar(1000 / 60, { desenhar: false }); });
    const e = await montar(pg, 'meta');
    // (a linha acende em 0,15 s: 20 quadros)
    await pg.evaluate(() => { const g = window.__golaco; for (let i = 0; i < 20; i++) g.relogio.avancar(1000 / 60, { desenhar: i === 19 }); });
    const r = e.ativa ? await pg.evaluate(MEDIR_META) : null;
    if (PRINTS) await pg.screenshot({ path: path.join(PRINTS, `tiro-de-meta-${T.largura}x${T.altura}${T.entalhe ? '-entalhe' : ''}.png`) });
    r8.push({ T, r, erros: s.erros.slice(0, 2).join(' | ') });
    await s.navegador.close();
  }
  const ok = x => x.r && x.r.bola.f >= 6 && x.r.linha.n >= 11 && x.r.linha.f >= 4 && x.r.cobDentro && x.r.alvoDentro && !x.erros;
  meta('8 (item 88) o tiro de meta da pessoa nas telas do celular: a bola (o disco + 6 px) e os primeiros 3 m da linha (+ 4 px) fora dos botões e das caixas do HUD, com o cobrador inteiro e o alvo no quadro, sem erro no console',
    r8.map(x => !x.r ? `${x.T.nome}: a câmera não veio` : `${x.T.nome}: bola ${f1(x.r.bola.f)} px (${x.r.bola.id}; a ${f1(100 * x.r.bola.y / x.r.H)}% da altura), linha ${f1(x.r.linha.f)} px (${x.r.linha.id}, ${x.r.linha.n} pontos); cobrador ${x.r.cobDentro ? `cabeça ${Math.round(100 * x.r.cab)}%–pés ${Math.round(100 * x.r.pes)}%` : 'FORA'}, alvo ${x.r.alvoDentro ? 'no quadro' : 'FORA'}, fov ${f1(x.r.fov)}°${x.erros ? `, erro: ${x.erros}` : ''}`).join(' · '),
    r8.length === TELAS8.length && r8.every(ok));
}

// ---------------------------------------------------------------------------------------------------------------- 9
// (item 91) As outras marcas no gramado com a cara da mira nova: as 3 opções do lateral da pessoa e a marca de queda da bola alta
// do time da pessoa (a do cruzamento do escanteio dela). Pela régua da seção 7: o mesmo quadro com × sem as marcas (o material
// delas escondido: a atualização da página não o toca), a máscara = a diferença média > 10 nos canais. A) as chamadas de desenho
// a mais por marca ≤ 1 (antes: 4 no lateral — 3 anéis e a onda — e 3 na queda); B) nenhum pixel AMARELO (matiz 40–70°,
// saturação > 0,35) posto por elas — amarelo com elas e não sem elas (antes a opção escolhida do lateral era amarela, 0xffd84a); C) em ≥ 95% dos pontos à vista
// em volta de cada anel (24 por anel, numa janela de ±6 px), algum pixel da marca — o miolo ou o contorno — ≥ 3:1 com o próprio
// fundo (o "casing" da L5b); D) a escolhida do lateral VERDE (o matiz do verde do TM, 120–165°) e as outras sem verde.
const MEDIR_MARCAS = async ([tipo, raios]) => {
  const g = window.__golaco, cv = document.querySelector('canvas');
  const W = innerWidth, CW = cv.width, CH = cv.height, k = CW / W;
  const THREE = await import('three');
  const cenas = new Set();
  THREE.Scene.prototype.onBeforeRender = function (r) { if (r.domElement === cv) cenas.add(this); };
  try { g.desenhar(); } finally { delete THREE.Scene.prototype.onBeforeRender; }
  const re = tipo === 'lateral' ? /^opco?(es|ao)-lateral/ : /^queda-da-bola$/;
  const mats = [];
  for (const c of cenas) c.traverse(o => { if (re.test(o.name) || (o.parent && re.test(o.parent.name))) if (o.material && !mats.includes(o.material)) mats.push(o.material); });
  const off = document.createElement('canvas'); off.width = CW; off.height = CH;
  const cx = off.getContext('2d', { willReadFrequently: true });
  const ler = () => { cx.clearRect(0, 0, CW, CH); cx.drawImage(cv, 0, 0); return cx.getImageData(0, 0, CW, CH).data; };
  const ver = v => { for (const m of mats) m.visible = v; };
  ver(true); g.desenhar(); g.desenhar(); const A = ler(), cA = g.estado().desenhoChamadas;
  ver(false); g.desenhar(); g.desenhar(); const B = ler(), cB = g.estado().desenhoChamadas;
  ver(true); g.desenhar();
  const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const lum = (D, i) => 0.2126 * lin(D[i]) + 0.7152 * lin(D[i + 1]) + 0.0722 * lin(D[i + 2]);
  const muda = i => (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2])) / 3 > 10;
  const matiz = (i, D = A) => {
    const r = D[i] / 255, gg = D[i + 1] / 255, bb = D[i + 2] / 255, mx = Math.max(r, gg, bb), mn = Math.min(r, gg, bb);
    if (mx - mn <= 0.35 * mx || mx <= 0.25) return -1;
    let h = mx === r ? 60 * (((gg - bb) / (mx - mn)) % 6) : mx === gg ? 60 * ((bb - r) / (mx - mn) + 2) : 60 * ((r - gg) / (mx - mn) + 4);
    return h < 0 ? h + 360 : h;
  };
  let n = 0, amarelo = 0;
  // (amarelo POSTO pela marca: o pixel amarelo com ela e não sem ela — o anel branco translúcido por cima de um uniforme amarelo
  // não conta; nem o fundo de cor parecida que só clareou — o mesmo filtro do L6 da seção 7: o fundo sem cor ou com a matiz a
  // > 20° da nova; sem ele, o anel por cima de uma sombra amarelada, escura demais para ter matiz, contava 1 px no CI do #675)
  const amar = h => h >= 40 && h <= 70;
  const crua = (D, i) => {
    const r = D[i] / 255, gg = D[i + 1] / 255, bb = D[i + 2] / 255, mx = Math.max(r, gg, bb), mn = Math.min(r, gg, bb), d = mx - mn;
    let h = 0;
    if (d > 0) h = mx === r ? 60 * (((gg - bb) / d) % 6) : mx === gg ? 60 * ((bb - r) / d + 2) : 60 * ((r - gg) / d + 4);
    return { h: (h + 360) % 360, s: mx ? d / mx : 0 };
  };
  const difH = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
  for (let i = 0; i < A.length; i += 4) {
    if (!muda(i)) continue;
    n++;
    const ha = matiz(i);
    if (!amar(ha) || amar(matiz(i, B))) continue;
    const cb = crua(B, i);
    if (cb.s < 0.15 || difH(ha, cb.h) > 20) amarelo++;
  }
  // C e D: em volta de cada anel (o centro e o raio de cada um, do chamador)
  const aneis = [];
  for (const r of raios) {
    let verdes = 0, px = 0;
    const pts = [];
    for (let j = 0; j < 24; j++) {
      const t = j / 24 * 2 * Math.PI, p = g.naTela(r.x + r.raio * Math.cos(t), 0.03, r.z + r.raio * Math.sin(t));
      if (p.atras) continue;
      const bx = Math.round(p.x * k), by = Math.round(p.y * k), R = Math.round(6 * k);
      let melhor = 0, cnt = 0;
      for (let y = by - R; y <= by + R; y++) for (let x = bx - R; x <= bx + R; x++) {
        if (x < 0 || y < 0 || x >= CW || y >= CH) continue;
        const i = (y * CW + x) * 4;
        if (!muda(i)) continue;
        cnt++; px++;
        const la = lum(A, i), lb = lum(B, i), c = (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
        if (c > melhor) melhor = c;
        const h = matiz(i); if (h >= 120 && h <= 165) verdes++;
      }
      if (cnt) pts.push({ cnt, melhor });
    }
    // (os pontos abaixo de 3:1 vão na saída: quantos pixels da marca e o contraste)
    aneis.push({ escolhida: !!r.escolhida, vistos: pts.length, bons: pts.filter(q => q.melhor >= 3).length,
      piores: pts.filter(q => q.melhor < 3).map(q => `${q.cnt}px/${q.melhor.toFixed(2)}`), verdes: verdes / Math.max(1, px) });
  }
  return { n: n / (k * k), amarelo: amarelo / (k * k), chamadas: cA - cB, nMats: mats.length, aneis };
};
const TELAS9 = [
  { id: 'pc', nome: 'PC 1280×720', largura: 1280, altura: 720, dpr: 1, toque: false },
  { id: '844', nome: 'celular 844×390', largura: 844, altura: 390, dpr: 2, toque: true },
];
if (!SECOES || SECOES.includes('9')) {
  for (const T of TELAS9) {
    const s = await abrir({ largura: T.largura, altura: T.altura, dpr: T.dpr, toque: T.toque });
    const pg = s.pagina;
    await pg.goto(`${srv.url}?semente=5&q=media&replay=0&comemoracao=0&fisico=0${T.toque ? '&toque=1&entalhe=1' : ''}`, { waitUntil: 'load' });
    await pg.waitForFunction(() => window.__golaco && window.__golaco.pronto, null, { timeout: 240000 });
    await pg.evaluate(async () => { const g = window.__golaco; g.relogio.usarManual(true); await g.bolaParada.carregar(); for (let i = 0; i < 120; i++) g.relogio.avancar(1000 / 60, { desenhar: false }); });
    const R = [];
    for (const hora of ['dia', 'noite']) {
      await pg.evaluate(h => window.__golaco.definirHora(h), hora);
      // o lateral da pessoa: as opções à vista (a bola nas mãos do cobrador)
      const lat = await pg.evaluate(() => {
        const g = window.__golaco;
        g.forcarEntrada(null); g.bolaParadaDeTeste('lateral');
        for (let i = 0; i < 400; i++) { g.relogio.avancar(1000 / 60, { desenhar: false }); const e = g.marcasLateral; if (e?.visivel && g.mundo.tick >= (g.mundo.parada?.pronta ?? 1e9)) break; }
        for (let i = 0; i < 20; i++) g.relogio.avancar(1000 / 60, { desenhar: i === 19 });
        const e = g.marcasLateral, m = g.mundo;
        // (os raios em volta das opções: as outras 0,63 m, a escolhida 0,8 m — os de antes e os de agora)
        return e?.visivel ? e.ids.map((id, i) => { const j = m.jogadores.find(o => o.id === id); return { x: j.x, z: j.z, raio: i === e.mirada ? 0.8 : 0.63, escolhida: i === e.mirada }; }) : null;
      });
      const mLat = lat ? await pg.evaluate(MEDIR_MARCAS, ['lateral', lat]) : null;
      await terminar(pg);
      // a marca de queda: o cruzamento do escanteio da pessoa (LANÇAMENTO), no meio do voo, na TV
      const qd = await pg.evaluate(() => {
        const g = window.__golaco;
        g.forcarEntrada(null); g.bolaParadaDeTeste('escanteio', { lado: 'ca' });
        for (let i = 0; i < 600; i++) { g.relogio.avancar(1000 / 60, { desenhar: false }); const e = g.bolaParada.estado; if (e?.ativa && e.mistura >= 1 && g.mundo.parada && g.mundo.tick >= g.mundo.parada.pronta) break; }
        g.forcarEntrada({ x: 0, z: 0, botoes: 16 }); for (let i = 0; i < 20; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
        g.forcarEntrada({ x: 0, z: 0, botoes: 0 });
        // (a marca no meio do voo: 20 quadros depois da batida, com a bola ainda longe da queda)
        let nq = 0;
        for (let i = 0; i < 240; i++) {
          g.relogio.avancar(1000 / 60, { desenhar: false });
          const v = g.mundo.voo;
          if (g.render.queda && v && v.tickChegada != null && v.tickChegada - g.mundo.tick > 8 && ++nq >= 20) break;
        }
        g.relogio.avancar(1000 / 60, { desenhar: true });
        const q = g.render.queda;
        return q ? [{ x: q.x, z: q.z, raio: 0.9 }] : null;
      });
      const mQd = qd ? await pg.evaluate(MEDIR_MARCAS, ['queda', qd]) : null;
      await pg.evaluate(() => { const g = window.__golaco; g.forcarEntrada(null); for (let i = 0; i < 300; i++) g.relogio.avancar(1000 / 60, { desenhar: false }); });
      R.push({ hora, mLat, mQd });
      if (PRINTS) await pg.screenshot({ path: path.join(PRINTS, `marcas-${T.id}-${hora}.png`) });
    }
    await pg.evaluate(() => window.__golaco.definirHora('dia'));
    const txt = (m, rot) => !m ? `${rot}: não apareceu` : `${rot}: ${Math.round(m.n)} px, +${m.chamadas} chamada(s), ${Math.round(m.amarelo)} px amarelos, contraste ≥ 3:1 em ${m.aneis.map(a => `${a.bons}/${a.vistos}${a.piores.length ? ` [abaixo de 3:1: ${a.piores.join(' ')}]` : ''}${a.escolhida ? ` (escolhida, ${Math.round(100 * a.verdes)}% verde)` : rot === 'lateral' ? ` (${Math.round(100 * a.verdes)}% verde)` : ''}`).join(', ')}`;
    const okM = (m, lateral) => !!m && m.n >= 50 && m.chamadas <= 1 && m.amarelo === 0
      && m.aneis.length >= 1 && m.aneis.reduce((a, x) => a + x.bons, 0) >= 0.95 * m.aneis.reduce((a, x) => a + x.vistos, 0) && m.aneis.reduce((a, x) => a + x.vistos, 0) >= 12
      && (!lateral || m.aneis.every(a => (a.escolhida ? a.verdes >= 0.2 : a.verdes <= 0.05)));
    meta(`9 ${T.nome}: (item 91) as marcas no gramado com a cara da mira — as opções do lateral e a marca de queda da bola alta: ≤ 1 chamada cada, nenhum pixel amarelo, o miolo ou o contorno ≥ 3:1 com o fundo em ≥ 95% dos pontos à vista dos anéis (dia e noite), a escolhida do lateral verde e as outras não; sem erro no console`,
      R.map(r => `${r.hora}: ${txt(r.mLat, 'lateral')} · ${txt(r.mQd, 'queda')}`).join(' · ') + (s.erros.length ? ` · erro: ${s.erros.slice(0, 2).join(' | ')}` : ''),
      R.length === 2 && R.every(r => okM(r.mLat, true) && okM(r.mQd, false)) && !s.erros.length);
    await s.navegador.close();
  }
}

// ---------------------------------------------------------------------------------------------------------------- 7
// A mira nova pelos pixels (item 65; a régua do mapa do item 65: com × sem a mira no MESMO quadro — g.desenhar() não avança
// nada —, a máscara = a diferença média > 10 nos canais).
const MEDIR_MIRA = async () => {
  const g = window.__golaco, cv = document.querySelector('canvas');
  const W = innerWidth, H = innerHeight, CW = cv.width, CH = cv.height, k = CW / W;
  const off = document.createElement('canvas'); off.width = CW; off.height = CH;
  const cx = off.getContext('2d', { willReadFrequently: true });
  const ler = () => { cx.clearRect(0, 0, CW, CH); cx.drawImage(cv, 0, 0); return cx.getImageData(0, 0, CW, CH).data; };
  g.bolaParada.linha(true); g.desenhar(); g.desenhar(); g.desenhar();
  const A = ler(), eA = g.estado(), est = g.bolaParada.estado, L = est.linha;
  const pts = g.bolaParada.pontos();
  g.bolaParada.linha(false); g.desenhar(); g.desenhar();
  const B = ler(), eB = g.estado();
  // C: o mesmo quadro sem a mira e sem as LINHAS DO CAMPO (a malha 'linhas' escondida) — onde B ≠ C o fundo tem linha do campo
  let C = null;
  {
    const THREE = await import('three');
    const cenas = new Set();
    THREE.Scene.prototype.onBeforeRender = function (r) { if (r.domElement === cv) cenas.add(this); };
    try { g.desenhar(); } finally { delete THREE.Scene.prototype.onBeforeRender; }
    const lin = [...cenas].map(c => c.getObjectByName('linhas')).find(Boolean);
    if (lin) { const v0 = lin.visible; lin.visible = false; g.desenhar(); g.desenhar(); C = ler(); lin.visible = v0; g.desenhar(); }
  }
  // (a mira religada acende em 0,15 s do relógio: g.desenhar() não anda o tempo)
  g.bolaParada.linha(true); for (let i = 0; i < 12; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
  const dif = i => (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2])) / 3;
  const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const lum = (D, i) => 0.2126 * lin(D[i]) + 0.7152 * lin(D[i + 1]) + 0.0722 * lin(D[i + 2]);
  const hsv = (D, i) => {
    const r = D[i] / 255, gg = D[i + 1] / 255, b = D[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), d = mx - mn;
    let h = 0;
    if (d > 0) h = mx === r ? 60 * (((gg - b) / d) % 6) : mx === gg ? 60 * ((b - r) / d + 2) : 60 * ((r - gg) / d + 4);
    return { h: (h + 360) % 360, s: mx ? d / mx : 0, v: mx };
  };
  // L4 e L6: a máscara inteira
  let nm = 0, amAz = 0;
  const amarelaAzul = c => c.s > 0.35 && ((c.h >= 40 && c.h <= 70) || (c.h >= 190 && c.h <= 230));
  // (amarelo/azul POSTO pela mira: a cor nova, não o fundo escurecido pelo contorno — o preto a α 0,8 sobre a pele ou a camisa
  // laranja muda a matiz uns graus no sRGB)
  const difH = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
  for (let i = 0; i < A.length; i += 4) {
    if (dif(i) <= 10) continue;
    nm++;
    const ca = hsv(A, i), cb = hsv(B, i);
    if (amarelaAzul(ca) && !amarelaAzul(cb) && (cb.s < 0.15 || difH(ca.h, cb.h) > 20)) amAz++;
  }
  // L1, L2, L5: tiras de 6 px de comprimento ao longo da parte cheia da linha (do fim da entrada + 0,2 m ao começo do
  // esmaecimento − 0,2 m)
  // (a mira de antes do item 65 não tem o plano: a linha inteira — a régua mede a base com --raiz)
  const fv = L.fimVisivel ?? { inicio: 0, esmaece: Infinity }, s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const tiras = [];
  const META = 3, LADO = 9;
  for (let i = 1; i < pts.length - 1; i++) {
    if (s[i] < fv.inicio + 0.35 + 0.2 || s[i] > fv.esmaece - 0.2) continue;
    const p = g.naTela(...pts[i]), q = g.naTela(...pts[i + 1]);
    if (p.atras || q.atras) continue;
    let tx = q.x - p.x, ty = q.y - p.y; const tl = Math.hypot(tx, ty); if (tl < 1e-3) continue; tx /= tl; ty /= tl;
    const nx = -ty, ny = tx;
    if (p.x < LADO || p.y < LADO || p.x > W - LADO || p.y > H - LADO) continue;
    const x0 = Math.floor((p.x - LADO - META) * k), x1 = Math.ceil((p.x + LADO + META) * k), y0 = Math.floor((p.y - LADO - META) * k), y1 = Math.ceil((p.y + LADO + META) * k);
    let n = 0, borda = false, melhor = -1, contraste = 0, maxC = 0, grama = true, nLinha = 0;
    let melhorV = -1, contrasteV = 0, gramaV = true; // a régua de antes (a cor do fundo, com as linhas do campo): só a lista
    for (let y = Math.max(0, y0); y < Math.min(CH, y1); y++) for (let x = Math.max(0, x0); x < Math.min(CW, x1); x++) {
      const ux = (x + 0.5) / k - p.x, uy = (y + 0.5) / k - p.y, al = ux * tx + uy * ty, at = ux * nx + uy * ny;
      if (Math.abs(al) > META || Math.abs(at) > LADO) continue;
      const i = (y * CW + x) * 4;
      if (dif(i) <= 10) continue;
      n++;
      if (Math.abs(at) > LADO - 1.5) borda = true;
      const la = lum(A, i), lb = lum(B, i), c = (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
      // o miolo: o pixel mais claro da tira × o fundo dele sem a mira; maxC: o maior contraste de um pixel da mira com o próprio
      // fundo (o miolo OU o contorno: o "casing"); grama: o fundo da tira é gramado (não a barreira, as placas, a torcida)
      if (c > maxC) maxC = c;
      const f = hsv(B, i), corDeGrama = f.h >= 60 && f.h <= 140 && f.s >= 0.2 && f.v >= 0.12 && f.v <= 0.8;
      if (la > melhorV) { melhorV = la; contrasteV = c; }
      if (!corDeGrama) gramaV = false;
      // (C15) o pixel com LINHA DO CAMPO no fundo (B ≠ C além do limiar da máscara) fica fora do L5 pela geometria: é o L5b. Pela
      // cor, a linha de longe misturada com a grama ficava na saturação do limiar (0,17–0,26) e a tira com ela entrava ou não no
      // "gramado" pelo tom (o pior da main, 2,90:1 no 844×390, e o do item 45, 2,73:1 no 568×320, eram o miolo sobre a linha)
      if (C && (Math.abs(B[i] - C[i]) + Math.abs(B[i + 1] - C[i + 1]) + Math.abs(B[i + 2] - C[i + 2])) / 3 > 10) { nLinha++; continue; }
      if (la > melhor) { melhor = la; contraste = c; }
      if (!corDeGrama) grama = false;
    }
    if (!n || borda) continue;
    tiras.push({ i, larg: n / (k * k) / (2 * META), contraste, maxC, grama: grama && melhor >= 0, nLinha, contrasteV, gramaV });
  }
  // A2: o anel (os pontos do anel na tela, a caixa com o traço) e a parte dele fora do HUD
  let anel = null;
  if (L.anel) {
    const ps = [];
    for (let j = 0; j < 32; j++) { const t = j / 32 * 2 * Math.PI; ps.push(g.naTela(L.anel.x + L.anel.raio * Math.cos(t), 0.03, L.anel.z + L.anel.raio * Math.sin(t))); }
    const tr = 2 * (L.verdePx.miolo / 2 + L.verdePx.contorno);
    const xs = ps.map(p => p.x), ys = ps.map(p => p.y);
    const formas = [];
    for (const e of document.querySelectorAll('#toque:not([hidden]) .btn-toque')) if (getComputedStyle(e).display !== 'none' && e.offsetWidth) formas.push({ c: [e.offsetLeft + e.offsetWidth / 2, e.offsetTop + e.offsetHeight / 2, e.offsetWidth / 2] });
    for (const e of document.querySelectorAll('#hud [data-caixa]')) { const r = e.getBoundingClientRect(); if (r.width > 1 && r.height > 1 && getComputedStyle(e).display !== 'none') formas.push({ r: [r.left, r.top, r.right, r.bottom] }); }
    const noHud = p => formas.some(f => (f.c ? Math.hypot(p.x - f.c[0], p.y - f.c[1]) <= f.c[2] : p.x >= f.r[0] && p.x <= f.r[2] && p.y >= f.r[1] && p.y <= f.r[3]));
    const naTela = ps.filter(p => !p.atras && p.x >= 0 && p.y >= 0 && p.x <= W && p.y <= H);
    anel = { w: Math.max(...xs) - Math.min(...xs) + tr, h: Math.max(...ys) - Math.min(...ys) + tr, fora: naTela.filter(p => !noHud(p)).length / 32 };
  }
  return {
    W, H, k, nm: nm / (k * k), pct: nm / (CW * CH), amAz, tiras, anel, linha: L, linhasAchada: !!C,
    chamadas: eA.desenhoChamadas - eB.desenhoChamadas, triangulos: eA.desenhoTriangulos - eB.desenhoTriangulos, programas: eA.programas,
    hora: document.documentElement.classList.contains('noite') ? 'noite' : 'dia',
  };
};
/** C1: pixels verdes que a mira põe num anel em volta da bola (raio ≤ 3× o do arco) com a curva c (o mundo restaurado depois). */
const VERDE_BOLA = async curvas => {
  const g = window.__golaco, cv = document.querySelector('canvas');
  const W = innerWidth, CW = cv.width, CH = cv.height, k = CW / W;
  const off = document.createElement('canvas'); off.width = CW; off.height = CH;
  const cx = off.getContext('2d', { willReadFrequently: true });
  const ler = () => { cx.clearRect(0, 0, CW, CH); cx.drawImage(cv, 0, 0); return cx.getImageData(0, 0, CW, CH).data; };
  const mi = g.mundo.parada.mira, c0 = mi.curva, b = g.mundo.bola.p, out = [];
  for (const c of curvas) {
    mi.curva = c;
    // (a mira religada acende em 0,15 s do relógio: g.desenhar() não anda o tempo)
    g.bolaParada.linha(true); for (let i = 0; i < 12; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
    g.desenhar(); g.desenhar();
    const A = ler(), arco = g.bolaParada.estado.linha.arco, L = g.bolaParada.estado.linha;
    g.bolaParada.linha(false); g.desenhar();
    const Bq = ler();
    g.bolaParada.linha(true);
    const p = g.naTela(b.x, b.y, b.z), R = 3 * Math.max(arco?.raioPx ?? 0, 0.026 * innerHeight);
    let n = 0;
    for (let y = Math.max(0, Math.floor((p.y - R) * k)); y < Math.min(CH, Math.ceil((p.y + R) * k)); y++) for (let x = Math.max(0, Math.floor((p.x - R) * k)); x < Math.min(CW, Math.ceil((p.x + R) * k)); x++) {
      if (Math.hypot((x + 0.5) / k - p.x, (y + 0.5) / k - p.y) > R) continue;
      const i = (y * CW + x) * 4;
      if ((Math.abs(A[i] - Bq[i]) + Math.abs(A[i + 1] - Bq[i + 1]) + Math.abs(A[i + 2] - Bq[i + 2])) / 3 <= 10) continue;
      const r = A[i] / 255, gg = A[i + 1] / 255, bb = A[i + 2] / 255, mx = Math.max(r, gg, bb), mn = Math.min(r, gg, bb);
      if (mx === gg && mx - mn > 0.35 * mx && mx > 0.35) { const h = 60 * ((bb - r) / (mx - mn) + 2); if (h >= 120 && h <= 165) n++; }
    }
    out.push({ curva: c, px: n / (k * k), arco: arco ?? null, miolo: L.verdePx?.miolo ?? 2.5 });
  }
  mi.curva = c0; for (let i = 0; i < 12; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
  return out;
};
// as áreas de antes (o mapa do item 65 na 2a13ca14, q=media, celular dpr 2 com entalhe: a máscara com × sem, % da tela)
const AREA_ANTES = { pc: { escanteio: 0.42, falta: 0.15, meta: 0.40 }, 844: { escanteio: 0.34, falta: 0.13, meta: 0.33 }, 568: { escanteio: 0.42, falta: 0.16, meta: 0.40 } };
const TELAS7 = [
  { id: 'pc', nome: 'PC 1280×720', largura: 1280, altura: 720, dpr: 1, toque: false },
  { id: '844', nome: 'celular 844×390', largura: 844, altura: 390, dpr: 2, toque: true },
  { id: '568', nome: 'celular 568×320', largura: 568, altura: 320, dpr: 2, toque: true },
];
const pct = (v, p) => { const o = [...v].sort((a, b) => a - b); return o.length ? o[Math.min(o.length - 1, Math.floor(p * (o.length - 1) + 0.5))] : NaN; };
if (!SO || SO.split(',').includes('7')) for (const T of TELAS7) {
  const s = await abrir({ largura: T.largura, altura: T.altura, dpr: T.dpr, toque: T.toque });
  const pg = s.pagina;
  await pg.goto(`${srv.url}?semente=5&q=media&replay=0&comemoracao=0&fisico=0${T.toque ? '&toque=1&entalhe=1' : ''}`, { waitUntil: 'load' });
  await pg.waitForFunction(() => window.__golaco && window.__golaco.pronto, null, { timeout: 240000 });
  await pg.evaluate(() => { const g = window.__golaco; g.relogio.usarManual(true); for (let i = 0; i < 240; i++) g.relogio.avancar(1000 / 60, { desenhar: false }); });
  // a 1ª cobrança mirada: os programas WebGL antes e depois de a mira aparecer (compilada na carga do módulo — main.js
  // carregarBP, renderer.compileAsync —: nenhum novo). A mira fica DESLIGADA da carga até a 1ª contagem (nenhum quadro a desenha
  // antes dela: o montar desenha um quadro) e depois liga e ACENDE (0,15 s do relógio: g.desenhar() não anda o tempo, os quadros
  // andam). Antes a mira desenhada no montar já tinha compilado o programa e a meta passava também sem o compileAsync
  await pg.evaluate(() => window.__golaco.bolaParada.linha(false));
  await pg.evaluate(() => window.__golaco.bolaParada.carregar());
  await pg.evaluate(async () => { const g = window.__golaco; for (let i = 0; i < 30; i++) { g.relogio.avancar(1000 / 60, { desenhar: true }); await new Promise(ok => setTimeout(ok, 5)); } });
  await montar(pg, 'escanteio');
  const prog = await pg.evaluate(() => {
    const g = window.__golaco;
    g.desenhar(); g.desenhar(); const p1 = g.estado().programas, vis1 = g.bolaParada.estado.linha.visivel;
    g.bolaParada.linha(true); for (let i = 0; i < 12; i++) g.relogio.avancar(1000 / 60, { desenhar: true });
    const p2 = g.estado().programas, vis2 = g.bolaParada.estado.linha.visivel;
    return { p1, p2, vis1, vis2 };
  });
  await terminar(pg);
  const L = [], arcos = [];
  for (const hora of ['dia', 'noite']) {
    await pg.evaluate(h => window.__golaco.definirHora(h), hora);
    for (const tipo of ['escanteio', 'falta', 'meta']) {
      const e = await montar(pg, tipo);
      if (!e.ativa) { L.push({ hora, tipo, erro: 'a câmera não veio' }); continue; }
      await pg.evaluate(AVANCAR, 20);
      const r = await pg.evaluate(MEDIR_MIRA);
      L.push({ hora, tipo, ...r });
      if (PRINTS) await pg.evaluate(() => window.__golaco.desenhar()), await pg.screenshot({ path: path.join(PRINTS, `mira-${tipo}-${T.id}-${hora}.png`) });
      if (tipo === 'escanteio' && hora === 'dia') arcos.push(...await pg.evaluate(VERDE_BOLA, [0, 0.25, 0.5, 0.75, 1, -0.25]));
      await terminar(pg);
    }
  }
  await pg.evaluate(() => window.__golaco.definirHora('dia'));
  const cel = T.toque, lim = cel ? 4.8 : 7.5;
  const okL = L.filter(x => !x.erro);
  // L1/L2
  const larg = okL.flatMap(x => x.tiras.map(t => t.larg));
  const porTipo = ['escanteio', 'falta', 'meta'].map(tp => { const v = okL.filter(x => x.tipo === tp).flatMap(x => x.tiras.map(t => t.larg)); return { tp, n: v.length, p5: pct(v, 0.05), p95: pct(v, 0.95) }; });
  meta(`7 L1 ${T.nome}: a largura da linha pela máscara (tiras de 6 px na parte cheia; 3 tipos, dia e noite), p95`,
    porTipo.map(x => `${x.tp} ${f1(x.p95)} px (${x.n} tiras)`).join(' · '), okL.length === 6 && porTipo.every(x => x.n >= 10 && x.p95 <= lim));
  meta(`7 L2 ${T.nome}: a largura constante ao longo da linha (p95 / p5 por tipo)`,
    porTipo.map(x => `${x.tp} ${f2(x.p95 / x.p5)} (${f1(x.p5)}–${f1(x.p95)} px)`).join(' · '), porTipo.every(x => x.n >= 10 && x.p95 / x.p5 <= 1.35));
  // L4 (a meta da especificação é a do 844×390 — e o PC —; em 568×320 a linha de largura fixa em px ocupa mais da tela pequena:
  // informativo, só ≥ 150 px e ≤ 100% da de antes)
  const area = okL.filter(x => x.hora === 'dia').map(x => { const a0 = AREA_ANTES[T.id][x.tipo], f = x.pct * 100 / a0; return { tp: x.tipo, pct: x.pct * 100, f, px: x.nm, ok: x.nm >= 150 && f <= (T.id === '568' ? 1.0 : x.tipo === 'falta' ? 1.10 : 0.75) }; });
  meta(`7 L4 ${T.nome}: a área da mira (linha + anel + arco) / tela, dia: ${T.id === '568' ? '≤ 100% da de antes (informativo: a meta é a do 844×390 e do PC)' : '≤ 75% da de antes no escanteio e no tiro de meta, ≤ 110% na falta'}, ≥ 150 px`,
    area.map(x => `${x.tp} ${f2(x.pct)}% (${Math.round(x.f * 100)}% da de antes; ${Math.round(x.px)} px)`).join(' · '), area.length === 3 && area.every(x => x.ok));
  // L5 (o miolo sobre o GRAMADO, a régua da especificação) e L5b (em qualquer fundo — a barreira, as placas, a torcida, as
  // linhas do campo —: o miolo OU o contorno ≥ 3:1, o "casing")
  const fr = okL.map(x => {
    const g = x.tiras.filter(t => t.grama);
    return { rot: `${x.tipo} ${x.hora}`, n: g.length, ok: g.filter(t => t.contraste >= 3).length / Math.max(1, g.length), min: Math.min(...g.map(t => t.contraste)),
      nb: x.tiras.length, okb: x.tiras.filter(t => t.maxC >= 3).length / Math.max(1, x.tiras.length), minb: Math.min(...x.tiras.map(t => t.maxC)) };
  });
  // --lista-tiras: cada tira (G = gramado; L = px com linha do campo no fundo; c = o miolo; a régua de antes: cor e miolo com a linha)
  if (args.includes('--lista-tiras')) for (const x of okL) console.log(`      ${T.id} ${x.tipo} ${x.hora}: ` + x.tiras.map(t => `[${t.i} ${t.grama ? 'G' : '-'} L ${t.nLinha} c ${f2(t.contraste)} cb ${f2(t.maxC)} antes ${t.gramaV ? 'G' : '-'} ${f2(t.contrasteV)}]`).join(' '));
  // (as correções do fechamento) sem a malha 'linhas' o C fica nulo e o L5 voltaria calado à régua pela cor: a estrutura da régua
  meta(`7 L5 ${T.nome}: a malha 'linhas' achada (a régua do L5 pela geometria: o mesmo quadro sem as linhas do campo)`,
    okL.map(x => `${x.tipo} ${x.hora} ${x.linhasAchada ? 'sim' : 'NÃO'}`).join(' · '), okL.length === 6 && okL.every(x => x.linhasAchada));
  meta(`7 L5 ${T.nome}: o contraste do miolo (o pixel mais claro da tira × o mesmo ponto sem a mira) sobre o gramado (o fundo da tira; os pixels com linha do campo ficam no L5b) ≥ 3:1 em ≥ 95% das tiras, dia e noite`,
    fr.map(x => `${x.rot} ${Math.round(x.ok * 100)}% de ${x.n} (pior ${f2(x.min)}:1)`).join(' · '), fr.length === 6 && fr.every(x => x.n >= 3 && x.ok >= 0.95));
  meta(`7 L5b ${T.nome}: em qualquer fundo (a barreira, as placas, a torcida, as linhas do campo), algum pixel da mira (o miolo ou o contorno) ≥ 3:1 com o próprio fundo em ≥ 95% das tiras`,
    fr.map(x => `${x.rot} ${Math.round(x.okb * 100)}% de ${x.nb} (pior ${f2(x.minb)}:1)`).join(' · '), fr.length === 6 && fr.every(x => x.nb >= 5 && x.okb >= 0.95));
  // L6
  meta(`7 L6 ${T.nome}: nenhum pixel amarelo nem azul que a mira tenha posto (matiz 40–70° ou 190–230°, saturação > 0,35)`,
    okL.map(x => `${x.tipo} ${x.hora} ${x.amAz}`).join(' · '), okL.length === 6 && okL.every(x => x.amAz === 0));
  // A2 (só no celular 844×390)
  if (T.id === '844') {
    const an = okL.filter(x => x.tipo === 'escanteio').map(x => x.anel);
    meta(`7 A2 ${T.nome}: o anel do alvo no escanteio ≥ 20 × 6 px e ≥ 95% fora do HUD (dia e noite)`,
      an.map(a => (a ? `${f1(a.w)} × ${f1(a.h)} px, ${Math.round(a.fora * 100)}% fora do HUD` : 'sem anel')).join(' · '), an.length === 2 && an.every(a => a && a.w >= 20 && a.h >= 6 && a.fora >= 0.95));
  }
  // C1
  {
    const z = arcos.find(a => a.curva === 0), por = arcos.filter(a => a.curva > 0).sort((a, b) => a.curva - b.curva);
    // (os pixels verdes são o miolo do traço: o comprimento do arco ≈ pixels ÷ a largura do miolo)
    const cresc = por.slice(1).map((a, i) => (a.px - por[i].px) / a.miolo);
    const minC = cel ? 4 : 8, esq = arcos.find(a => a.curva < 0);
    meta(`7 C1 ${T.nome}: com curva 0 nenhum pixel verde junto da bola; o arco cresce ≥ ${minC} px por degrau (os pixels verdes ÷ o miolo do traço) e vai para o lado da curva`,
      `curva 0: ${f1(z?.px)} px verdes · ${por.map(a => `${a.curva}: ${f1(a.px)} px (${a.arco ? `${f1(a.arco.graus)}°, raio ${f1(a.arco.raioPx)} px` : 'sem arco'})`).join(' · ')} · por degrau ${cresc.map(f1).join(', ')} px · −0,25 à ${esq?.arco?.lado ?? '-'}`,
      !!z && z.px === 0 && por.length === 4 && cresc.length === 3 && cresc.every(c => c >= minC) && esq?.arco?.lado === 'esquerda' && por.every(a => a.arco?.lado === 'direita'));
  }
  // custo
  meta(`7 custo ${T.nome}: ≤ +1 chamada e ≤ +500 triângulos com a mira; nenhum programa WebGL novo quando ela aparece pela 1ª vez (compilado na carga do módulo)`,
    `${okL.map(x => `${x.tipo} ${x.hora} +${x.chamadas}/+${x.triangulos}`).join(' · ')} · programas ${prog.p1} (a mira ${prog.vis1 ? 'JÁ desenhada' : 'nunca desenhada'}) → ${prog.p2} (a mira ${prog.vis2 ? 'desenhada' : 'NÃO desenhada'})`,
    okL.length === 6 && okL.every(x => x.chamadas <= 1 && x.triangulos <= 500) && !prog.vis1 && prog.vis2 && prog.p2 === prog.p1);
  meta(`7 ${T.nome}: nenhum erro no console`, s.erros.length ? s.erros.slice(0, 3).join(' | ') : 'nenhum', !s.erros.length);
  await s.navegador.close();
}
await srv.fechar?.();
const falhas = res.filter(r => !r.ok).length;
console.log(falhas ? `\nteste-bola-parada-tela: REPROVOU (${falhas} de ${res.length})` : `\nteste-bola-parada-tela: PASSOU (${res.length})`);
process.exit(falhas ? 1 : 0);
