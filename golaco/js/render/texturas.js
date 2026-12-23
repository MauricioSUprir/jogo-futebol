// Texturas procedurais (CanvasTexture), todas determinísticas e pequenas (≤ 2048 px):
// gramado com faixas de corte, grão da grama, rede, placas de publicidade (marcas FICTÍCIAS),
// cadeiras da arquibancada, bola, sombra de contato, bandeira de escanteio e indicador.
import { CAMPO } from '../config.js';
import { criarCanvas, texturaCanvas, hash2, ruido, gerador } from './util.js';
import { desenharEscudo } from './escudo-desenho.js';
import { ARQ_GOLACO, FAIXA_PISO, pintorGolaco } from './cadeiras-golaco.js';

// Área coberta pela textura do gramado (campo + entorno).
export const GRAMA = {
  x0: -(CAMPO.meioX + CAMPO.entorno),
  z0: -(CAMPO.meioZ + CAMPO.entorno),
  lx: CAMPO.comprimento + 2 * CAMPO.entorno,
  lz: CAMPO.largura + 2 * CAMPO.entorno,
  faixa: CAMPO.comprimento / 20,   // 20 faixas de corte de 5,25 m
};

/**
 * O gramado de ANTES do item 45 (faixas de corte de 5,25 m + manchas grandes + desgaste na boca do gol e no meio), intacto:
 * só o `?gfx=antigo` (render/graficos-opcoes.js) o usa. O de hoje é o gramado no shader (render/gramado.js + campo.js, com as
 * manchas e o desgaste de texManchasGramado). O grão fino fica na textura de detalhe (repetida).
 */
export function texGramadoAntigo(largura, aniso) {
  const W = largura, H = largura / 2;
  const c = criarCanvas(W, H);
  const g = c.getContext('2d');
  const pxm = W / GRAMA.lx, pzm = H / GRAMA.lz;
  const X = x => (x - GRAMA.x0) * pxm;
  const Z = z => (z - GRAMA.z0) * pzm;
  // faixas de corte (bordas levemente suaves)
  const claro = [96, 138, 64], escuro = [74, 114, 50];
  const n = Math.ceil(GRAMA.lx / GRAMA.faixa) + 2;
  const inicio = -Math.ceil(-GRAMA.x0 / GRAMA.faixa);
  for (let i = inicio; i < inicio + n; i++) {
    const a = i * GRAMA.faixa, b = a + GRAMA.faixa;
    const cor = (i & 1) ? escuro : claro;
    g.fillStyle = `rgb(${cor[0]},${cor[1]},${cor[2]})`;
    g.fillRect(Math.floor(X(a)), 0, Math.ceil(X(b) - X(a)) + 1, H);
  }
  // suaviza as bordas das faixas (1 px)
  g.filter = 'blur(0.8px)';
  g.drawImage(c, 0, 0);
  g.filter = 'none';
  // manchas grandes (ruído de baixa frequência ampliado): variação de tom do gramado
  const pw = 96, ph = 48;
  const p = criarCanvas(pw, ph);
  const pg = p.getContext('2d');
  const img = pg.createImageData(pw, ph);
  for (let y = 0; y < ph; y++) {
    for (let x = 0; x < pw; x++) {
      const v = ruido(x / 6, y / 6, 16, 8, 3) * 0.6 + ruido(x / 2.5, y / 2.5, 39, 20, 7) * 0.4;
      const k = (x + y * pw) * 4;
      const claro2 = v > 0.5;
      img.data[k] = claro2 ? 170 : 20;
      img.data[k + 1] = claro2 ? 205 : 40;
      img.data[k + 2] = claro2 ? 130 : 18;
      img.data[k + 3] = Math.round(Math.abs(v - 0.5) * 2 * 20);
    }
  }
  pg.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(p, 0, 0, W, H);
  // desgaste: boca dos gols, marca do pênalti e círculo central (grama mais clara/amarelada)
  const gasto = (x, z, rx, rz, a) => {
    const cx = X(x), cz = Z(z);
    const grd = g.createRadialGradient(cx, cz, 0, cx, cz, rx * pxm);
    grd.addColorStop(0, `rgba(150,140,80,${a})`);
    grd.addColorStop(0.6, `rgba(140,135,80,${a * 0.45})`);
    grd.addColorStop(1, 'rgba(140,135,80,0)');
    g.save();
    g.translate(cx, cz); g.scale(1, (rz * pzm) / (rx * pxm)); g.translate(-cx, -cz);
    g.fillStyle = grd;
    g.fillRect(cx - rx * pxm, cz - rx * pxm, rx * pxm * 2, rx * pxm * 2);
    g.restore();
  };
  for (const s of [-1, 1]) {
    gasto(s * (CAMPO.meioX - 2.2), 0, 3.4, 4.2, 0.32);
    gasto(s * (CAMPO.meioX - CAMPO.marcaPenalti), 0, 1.6, 1.4, 0.2);
    gasto(s * (CAMPO.meioX - 8), 0, 9, 7, 0.08);
  }
  gasto(0, 0, 3, 2.5, 0.14);
  // linha da faixa de corte nas laterais do campo (grama do entorno um pouco mais escura)
  g.fillStyle = 'rgba(10,30,8,0.12)';
  g.fillRect(0, 0, W, Z(-CAMPO.meioZ));
  g.fillRect(0, Z(CAMPO.meioZ), W, H - Z(CAMPO.meioZ));
  g.fillRect(0, 0, X(-CAMPO.meioX), H);
  g.fillRect(X(CAMPO.meioX), 0, W - X(CAMPO.meioX), H);
  return texturaCanvas(c, { aniso });
}

/**
 * As manchas do gramado no shader (item 45, `PLANO-GRAFICOS.md` passo 2): ruído de valor em METROS em três escalas (as
 * manchas de 2,5–10 m, o peso maior na de 10 m), normalizado pelo desvio (n = 0,5 + desvio·(v − média)/σ, cortado em [0, 1]:
 * a média fica em 0,504 e o shader faz × (1 + uManchas·(n − 0,5)), só luminância). Calibrado pela MEDIDA (a G6 do
 * teste-graficos-celular: o σL em blocos de 8 m, sem a média da faixa nem um plano; meta 0,010 ± 0,004): o peso na escala
 * grande e o desvio de 0,45 (29% dos texels no 0 ou no 1) deixam o uManchas em 0,17 (render/gramado.js); com o desvio de
 * 0,25 e as escalas de 9/4,5/2,2 m a G6 pedia ~0,36 (a reta medida: 0,0028 com 0,10 e 0,0056 com 0,20). O desgaste: as
 * mesmas manchas elípticas da textura de antes (o centro, 0,6 do raio com 0,45 da força e a borda em 0), a força composta
 * (1 − Π(1 − a)).
 */
export const MANCHAS_GRAMADO = Object.freeze({
  escalas: Object.freeze([[10, 0.6, 17], [5, 0.25, 40], [2.5, 0.15, 62]]),   // [m, peso, semente]
  desvio: 0.45,
  gasto: Object.freeze([
    // [x, z, raio em x, raio em z, força]: a boca dos gols, a marca do pênalti, a frente da área (dos dois lados) e o círculo central
    ...[-1, 1].flatMap(s => [[s * (CAMPO.meioX - 2.2), 0, 3.4, 4.2, 0.32], [s * (CAMPO.meioX - CAMPO.marcaPenalti), 0, 1.6, 1.4, 0.2], [s * (CAMPO.meioX - 8), 0, 9, 7, 0.08]]),
    [0, 0, 3, 2.5, 0.14],
  ]),
});

/**
 * As manchas e o desgaste do gramado no shader (item 45): DADOS lineares (sem sRGB) na área do GRAMA (campo + entorno), na
 * mesma disposição da textura de antes (a linha de cima do canvas = z0). R = as manchas n (média 0,5); G = o desgaste (0 a 1:
 * quanto a grama vai para a cor amarelada do desgaste, um valor do shader); B 0; A 255. As faixas, as cores e o entorno
 * escurecido viraram conta do shader (render/gramado.js, render/campo.js). `largura` 512 (Média e Alta) ou 256 (Baixa); a
 * altura é a metade.
 */
export function texManchasGramado(largura, aniso) {
  const W = largura, H = largura / 2;
  const c = criarCanvas(W, H);
  const g = c.getContext('2d');
  const img = g.createImageData(W, H);
  const M = MANCHAS_GRAMADO;
  const v = new Float64Array(W * H);
  let soma = 0, soma2 = 0;
  for (let y = 0; y < H; y++) {
    const zm = GRAMA.z0 + ((y + 0.5) * GRAMA.lz) / H;
    for (let x = 0; x < W; x++) {
      const xm = GRAMA.x0 + ((x + 0.5) * GRAMA.lx) / W;
      let a = 0;
      for (const [esc, peso, sem] of M.escalas) a += peso * ruido(xm / esc + 64, zm / esc + 64, 1024, 1024, sem);
      v[x + y * W] = a; soma += a; soma2 += a * a;
    }
  }
  const N = W * H, media = soma / N, sigma = Math.sqrt(Math.max(1e-12, soma2 / N - media * media));
  for (let y = 0; y < H; y++) {
    const zm = GRAMA.z0 + ((y + 0.5) * GRAMA.lz) / H;
    for (let x = 0; x < W; x++) {
      const xm = GRAMA.x0 + ((x + 0.5) * GRAMA.lx) / W;
      const i = x + y * W, k = 4 * i;
      const n = Math.min(1, Math.max(0, 0.5 + (M.desvio * (v[i] - media)) / sigma));
      let resto = 1;
      for (const [cx, cz, rx, rz, f] of M.gasto) {
        const r = Math.hypot((xm - cx) / rx, (zm - cz) / rz);
        const a = r < 0.6 ? f * (1 - (0.55 * r) / 0.6) : r < 1 ? f * 0.45 * (1 - (r - 0.6) / 0.4) : 0;
        resto *= 1 - a;
      }
      img.data[k] = Math.round(n * 255);
      img.data[k + 1] = Math.round((1 - resto) * 255);
      img.data[k + 2] = 0;
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return texturaCanvas(c, { aniso, cor: false });
}

/** Grão da grama: tons de cinza em torno de 0,5 (multiplicado por 2 no shader), repetível. */
export function texDetalheGrama(tam, aniso) {
  const c = criarCanvas(tam, tam);
  const g = c.getContext('2d');
  const img = g.createImageData(tam, tam);
  for (let y = 0; y < tam; y++) {
    for (let x = 0; x < tam; x++) {
      const v = 128 + (hash2(x, y, 11) - 0.5) * 40 + (ruido(x / 8, y / 8, tam / 8, tam / 8, 5) - 0.5) * 30;
      const k = (x + y * tam) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = v;
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // folhas: traços curtos claros e escuros (repetidos nas bordas para emendar sem costura)
  const rnd = gerador(77);
  const nTr = Math.round(tam * tam / 22);
  g.lineCap = 'round';
  for (let i = 0; i < nTr; i++) {
    const x = rnd() * tam, y = rnd() * tam;
    const a = rnd() * Math.PI * 2;
    const l = 2 + rnd() * 5;
    const claro = rnd() < 0.5;
    g.strokeStyle = claro ? `rgba(255,255,255,${0.10 + rnd() * 0.12})` : `rgba(0,0,0,${0.10 + rnd() * 0.12})`;
    g.lineWidth = 0.8 + rnd() * 0.8;
    for (const ox of [-tam, 0, tam]) for (const oy of [-tam, 0, tam]) {
      const x0 = x + ox, y0 = y + oy;
      if (x0 < -8 || x0 > tam + 8 || y0 < -8 || y0 > tam + 8) continue;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * l, y0 + Math.sin(a) * l); g.stroke();
    }
  }
  return texturaCanvas(c, { repetir: true, aniso, cor: false });
}

// (a malha da rede saiu daqui: a trama colmeia da rede véu de noiva é procedural, no shader de campo.js)

// Marcas FICTÍCIAS das placas (nada licenciado).
const PAINEIS = [
  { texto: 'VERDEX', fundo: '#050707', cor: '#19e07a', detalhe: 'barra' },
  { texto: 'GOLAÇO', fundo: '#19e07a', cor: '#050707', detalhe: 'nenhum' },
  { texto: 'NORTE SPORTS', fundo: '#0a0d0e', cor: '#f2f6f3', detalhe: 'seta' },
  { texto: 'GOLAÇO', fundo: '#050707', cor: '#f2f6f3', detalhe: 'verde' },
];
export const PLACA = { altura: 0.9, periodo: 24 }; // 4 painéis de 6 m

/**
 * Faixa de placas de LED: 4 painéis lado a lado (cada um 6 m × 0,9 m). paineis (identidade.js, só com ?tm): os do
 * Total Match ('TOTAL MATCH', o mandante, o escudo, a neutra); escudos: as imagens decodificadas dos times.
 */
export function texPlacas(aniso, paineis = PAINEIS, escudos = null) {
  const W = 2048, H = 80;
  const c = criarCanvas(W, H);
  const g = c.getContext('2d');
  const pw = W / paineis.length;
  paineis.forEach((p, i) => {
    const x0 = i * pw;
    g.fillStyle = p.fundo;
    g.fillRect(x0, 0, pw, H);
    // brilho sutil do LED
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, 'rgba(255,255,255,0.07)');
    grd.addColorStop(0.5, 'rgba(255,255,255,0)');
    grd.addColorStop(1, 'rgba(0,0,0,0.18)');
    g.fillStyle = grd;
    g.fillRect(x0, 0, pw, H);
    g.save();
    g.beginPath(); g.rect(x0, 0, pw, H); g.clip();
    if (p.detalhe === 'escudo') { painelEscudo(g, p, x0, pw, H, escudos?.[p.escudo ?? 0] ?? null); g.restore(); g.fillStyle = 'rgba(0,0,0,0.85)'; g.fillRect(x0, 0, 2, H); return; }
    g.fillStyle = p.cor;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const tam = p.texto.length > 8 ? 44 : 54;
    g.font = `italic 900 ${tam}px system-ui, "Segoe UI", Roboto, Arial, sans-serif`;
    const larg = Math.min(pw * 0.78, g.measureText(p.texto).width);
    const sx = larg / Math.max(1, g.measureText(p.texto).width);
    g.translate(x0 + pw / 2, H / 2 + 2);
    g.scale(sx, 1);
    g.fillText(p.texto, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (p.detalhe === 'barra') {
      g.fillStyle = p.cor;
      g.fillRect(x0 + 18, H - 12, pw - 36, 4);
    } else if (p.detalhe === 'seta') {
      g.fillStyle = p.seta ?? '#19e07a';
      g.beginPath(); g.moveTo(x0 + 20, 18); g.lineTo(x0 + 44, H / 2); g.lineTo(x0 + 20, H - 18); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(x0 + pw - 44, 18); g.lineTo(x0 + pw - 20, H / 2); g.lineTo(x0 + pw - 44, H - 18); g.closePath(); g.fill();
    } else if (p.detalhe === 'verde') {
      g.fillStyle = '#19e07a';
      g.fillRect(x0, 0, 10, H); g.fillRect(x0 + pw - 10, 0, 10, H);
    }
    g.restore();
    // separação entre painéis
    g.fillStyle = 'rgba(0,0,0,0.85)';
    g.fillRect(x0, 0, 2, H);
  });
  return texturaCanvas(c, { repetir: true, aniso });
}

/** Painel do escudo do mandante (Total Match): o escudo, a sigla e o escudo, com a cor do time nas bordas. */
function painelEscudo(g, p, x0, pw, H, img) {
  g.fillStyle = p.borda ?? '#22c55e';
  g.fillRect(x0, 0, 8, H); g.fillRect(x0 + pw - 8, 0, 8, H);
  const tamE = H - 14;
  const temImg = !!img;
  g.fillStyle = p.cor;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `900 50px system-ui, "Segoe UI", Roboto, Arial, sans-serif`;
  const larg = g.measureText(p.texto).width;
  const maxT = pw * (temImg ? 0.5 : 0.78);
  g.save();
  g.translate(x0 + pw / 2, H / 2 + 2);
  g.scale(Math.min(1, maxT / Math.max(1, larg)), 1);
  g.fillText(p.texto, 0, 0);
  g.restore();
  if (temImg) for (const cx of [x0 + pw * 0.14, x0 + pw * 0.86]) desenharEscudo(g, img, cx - tamE / 2, 7, tamE, tamE);
}

export const ARQ = { fileiras: ARQ_GOLACO.fileiras, assentoLarg: ARQ_GOLACO.assento, comprimento: ARQ_GOLACO.comprimento };

const _mascaras = new Map();
/**
 * Cadeiras do mosaico "GOLAÇO" do lado de lá: Uint8Array(nA × fileiras), 1 = cadeira do texto (fileira 0
 * = a de cima). Calculada uma vez (o texto vem do canvas: depende da fonte do aparelho, a mesma para a
 * textura das cadeiras e para a torcida).
 */
export function mascaraGolaco() { return mascaraTexto('GOLAÇO'); }
/**
 * Mosaico com outro texto (o nome do mandante do Total Match; identidade.js mosaico.texto), com a mesma conta; kMax
 * limita o quanto as letras esticam na largura (uma sigla curta não vira 3 letras de 60 m).
 */
export function mascaraTexto(texto, kMax = Infinity) {
  const chave = texto + '|' + kMax;
  const _mascara = _mascaras.get(chave);
  if (_mascara) return _mascara;
  const nA = Math.round(ARQ.comprimento / ARQ.assentoLarg), nF = ARQ.fileiras;
  const mk = criarCanvas(nA, nF);
  const mg = mk.getContext('2d');
  mg.fillStyle = '#000'; mg.fillRect(0, 0, nA, nF);
  mg.fillStyle = '#fff';
  mg.textAlign = 'center'; mg.textBaseline = 'middle';
  mg.font = '900 13px system-ui, "Segoe UI", Roboto, Arial, sans-serif';
  // largura do texto ~60 m (120 cadeiras), nas fileiras 1–11 (as que a câmera de TV vê)
  const larg = mg.measureText(texto).width;
  mg.save();
  mg.translate(nA / 2, nF - 6.2);
  mg.scale(Math.min(120 / larg, kMax), 1);
  mg.fillText(texto, 0, 0);
  mg.restore();
  const d = mg.getImageData(0, 0, nA, nF).data;
  const m = new Uint8Array(nA * nF);
  for (let i = 0; i < nA * nF; i++) m[i] = d[i * 4] > 110 ? 1 : 0;
  _mascaras.set(chave, m);
  return m;
}

/**
 * Cadeiras da arquibancada do Estádio Golaço, pintadas PELA GRADE (render/cadeiras-golaco.js gradeGolaco/pintorGolaco: a
 * mesma cor por cadeira na textura, na cadeira 3D de perto e no lugar da torcida): 36 fileiras × 250 células de 0,5 m
 * (2 de escada a cada 26) e o nome GOLAÇO em cadeiras verdes no meio. Cada fileira tem duas faixas, uma por face do
 * degrau (item 69: o degrau virou geometria): embaixo (v menor) o PISO — o assento visto de cima, encostado no espelho, e
 * a passagem na frente dele — e em cima o ESPELHO — o encosto e a frente do assento vistos de frente, com a sombra
 * embaixo do assento. As duas faces com ~a mesma fração de cor: de qualquer ângulo a arquibancada tem a cor de antes.
 * A faixa de cima (v > 0,95) é a cor das paredes.
 * cores (identidade.js arquibancada, só com ?tm): {friso, mosaico, cadeira, tom, tom2} pelo mandante; mascara: a do
 * mosaico do mandante (mascaraTexto) — sem elas, as de hoje. Estádio real: cores.corCadeira (fachada-estilos.js).
 */
export function texArquibancada(aniso, comTexto = true, W = 2048, cores = null, mascaraTm = null) {
  const H = W / 4;
  const c = criarCanvas(W, H);
  const g = c.getContext('2d');
  const topo = Math.round(H * 24 / 512); // faixa de parede (cinza-escuro), ~4,7% de cima
  // paredes: cinza-escuro com um friso verde em cima (parapeito)
  g.fillStyle = '#2b3235';
  g.fillRect(0, 0, W, topo);
  g.fillStyle = cores?.friso ?? '#12a95c';
  g.fillRect(0, 0, W, Math.max(2, Math.round(topo / 8)));
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fillRect(0, Math.max(2, Math.round(topo / 8)), W, 2);
  const nF = ARQ.fileiras;
  const hF = (H - topo) / nF;
  const nA = Math.round(ARQ.comprimento / ARQ.assentoLarg);
  const wA = W / nA;
  const hE = hF * (1 - FAIXA_PISO), hP = hF * FAIXA_PISO;   // espelho em cima, piso embaixo
  const pintor = pintorGolaco({ comTexto, cores, mascara: mascaraTm ?? mascaraGolaco() });
  for (let f = 0; f < nF; f++) {
    const y0 = topo + f * hF, yP = y0 + hE;
    // o degrau (concreto): o espelho na sombra, o piso mais claro
    g.fillStyle = '#3b4043'; g.fillRect(0, y0, W, hE);
    g.fillStyle = '#43494c'; g.fillRect(0, yP, W, hP);
    for (let a = 0; a < nA; a++) {
      const x0 = a * wA;
      const pc = pintor(f, a);
      if (!pc) {
        // a escada (concreto mais claro, os meios-degraus alternados)
        g.fillStyle = f % 2 ? '#4a4f52' : '#43484b';
        g.fillRect(x0, y0, wA, hF);
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.fillRect(x0, yP, wA, Math.max(1, hP * 0.12));
        continue;
      }
      if (pc.mosaico) {
        // cadeiras do mosaico: bloco cheio (as letras ficam legíveis de longe)
        g.fillStyle = pc.cor;
        g.fillRect(x0, y0, wA, hF);
        g.fillStyle = 'rgba(0,0,0,0.22)';
        g.fillRect(x0, y0 + hF * 0.82, wA, hF * 0.18);
        continue;
      }
      g.fillStyle = pc.cor;
      // espelho: o encosto e a frente do assento (a parte de baixo é a sombra debaixo do assento)
      g.fillRect(x0 + 0.6, y0, wA - 1.2, hE * 0.58);
      // piso: o assento visto de cima, encostado no espelho (a passagem livre na frente)
      g.fillRect(x0 + 0.6, yP, wA - 1.2, hP * 0.5);
      g.fillStyle = 'rgba(0,0,0,0.5)';
      g.fillRect(x0 + 0.6, y0, wA - 1.2, Math.max(1, hE * 0.1));
      g.fillRect(x0 + 0.6, yP + hP * 0.42, wA - 1.2, Math.max(1, hP * 0.08));
    }
  }
  return texturaCanvas(c, { aniso });
}

/**
 * Bola: 12 pentágonos e 20 hexágonos (icosaedro truncado, por Voronoi na esfera) com
 * costuras; pentágonos pretos com contorno verde. Projeção equirretangular da SphereGeometry.
 */
export function texBola(W) {
  const H = W / 2;
  const c = criarCanvas(W, H);
  const g = c.getContext('2d');
  const img = g.createImageData(W, H);
  const fi = (1 + Math.sqrt(5)) / 2;
  const centros = [];
  const add = (x, y, z, pent) => { const l = Math.hypot(x, y, z); centros.push([x / l, y / l, z / l, pent]); };
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    add(0, a, b * fi, 1); add(a, b * fi, 0, 1); add(b * fi, 0, a, 1);
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const d of [-1, 1]) add(a, b, d, 0);
  const ifi = 1 / fi;
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    add(0, a * ifi, b * fi, 0); add(a * ifi, b * fi, 0, 0); add(b * fi, 0, a * ifi, 0);
  }
  for (let py = 0; py < H; py++) {
    const th = Math.PI * (py + 0.5) / H;
    const st = Math.sin(th), ct = Math.cos(th);
    for (let px = 0; px < W; px++) {
      const ph = 2 * Math.PI * (px + 0.5) / W;
      const dx = -Math.cos(ph) * st, dy = ct, dz = Math.sin(ph) * st;
      let m1 = -2, m2 = -2, i1 = 0;
      for (let i = 0; i < centros.length; i++) {
        const cc = centros[i];
        const d = cc[0] * dx + cc[1] * dy + cc[2] * dz;
        if (d > m1) { m2 = m1; m1 = d; i1 = i; } else if (d > m2) m2 = d;
      }
      const borda = Math.acos(Math.min(1, m2)) - Math.acos(Math.min(1, m1)); // ~2× dist. à costura
      let r, gg, b;
      if (centros[i1][3]) {
        if (borda < 0.05) { r = 70; gg = 74; b = 72; }
        else if (borda < 0.13) { r = 25; gg = 224; b = 122; }
        else { r = 12; gg = 14; b = 15; }
      } else {
        const sombra = borda < 0.04 ? 0.62 : 1;
        r = 240 * sombra; gg = 243 * sombra; b = 240 * sombra;
      }
      const k = (px + py * W) * 4;
      img.data[k] = r; img.data[k + 1] = gg; img.data[k + 2] = b; img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return texturaCanvas(c, { aniso: 4 });
}

/** Sombra de contato (mancha radial suave). */
export function texMancha() {
  const t = 64;
  const c = criarCanvas(t, t);
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(t / 2, t / 2, 0, t / 2, t / 2, t / 2);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, t, t);
  return texturaCanvas(c, { cor: false });
}

/** Bandeira de escanteio (verde com faixa preta; com ?tm, as cores do mandante: identidade.js escanteio). */
export function texBandeira(cores = null) {
  const c = criarCanvas(64, 48);
  const g = c.getContext('2d');
  g.fillStyle = cores?.fundo ?? '#19e07a'; g.fillRect(0, 0, 64, 48);
  g.fillStyle = cores?.faixa ?? '#07090a';
  g.beginPath(); g.moveTo(0, 48); g.lineTo(64, 0); g.lineTo(64, 14); g.lineTo(14, 48); g.closePath(); g.fill();
  return texturaCanvas(c, {});
}

/** Indicador acima do jogador controlado (seta verde para baixo). */
export function texIndicador() {
  const c = criarCanvas(64, 64);
  const g = c.getContext('2d');
  g.fillStyle = '#19e07a';
  g.strokeStyle = '#07090a';
  g.lineWidth = 5;
  g.lineJoin = 'round';
  g.beginPath(); g.moveTo(8, 12); g.lineTo(56, 12); g.lineTo(32, 54); g.closePath();
  g.stroke(); g.fill();
  return texturaCanvas(c, {});
}

/**
 * Marca acima do companheiro chamado pelo botão PRESSÃO (defesa.js pressionadorVisivel): duas setas âmbar para baixo,
 * empilhadas — outra cor e outra forma que a seta verde do controlado (o EA FC marca quem foi chamado com uma seta).
 */
export function texIndicadorPressao() {
  const c = criarCanvas(64, 64);
  const g = c.getContext('2d');
  g.fillStyle = '#ffc23a';
  g.strokeStyle = '#07090a';
  g.lineWidth = 4;
  g.lineJoin = 'round';
  for (const y0 of [6, 28]) {
    g.beginPath(); g.moveTo(10, y0); g.lineTo(54, y0); g.lineTo(32, y0 + 28); g.closePath();
    g.stroke(); g.fill();
  }
  return texturaCanvas(c, {});
}

/** Brilho do refletor (sprite aditivo à noite). */
export function texBrilho() {
  const t = 64;
  const c = criarCanvas(t, t);
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(t / 2, t / 2, 0, t / 2, t / 2, t / 2);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.2, 'rgba(230,240,255,0.6)');
  grd.addColorStop(1, 'rgba(200,220,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, t, t);
  return texturaCanvas(c, {});
}

