// Fotos dos jogadores do pedido do Total Match (item 31: o cartão do autor na comemoração e as fichas da tela antes do jogo).
// SÓ da edição pro ("Season Update"), lidas do PRÓPRIO pedido pelo LADO + tmId — o tm-times.js (do fecho do hash) copia campos
// explícitos e não vê o campo `foto`: a foto nunca chega ao elenco nem ao mundo. Pelo lado + tmId (e não pelo índice nem só pelo
// tmId): o travado do Rumo ao Estrelato reordena os jogadores (tm-times.js travadoTitular) e o mesmo tmId aparece nos DOIS lados
// no online com o mesmo clube e no Ultimate — o mesmo caminho do ligarRostosReais (main.js). Puro: sem DOM nem three.js (Node:
// teste-ponte-tm P10). Entra só por import() com ?tm na edição pro (main.js agendarFotosTM): nunca no download inicial.

export const FOTO = {
  /** teto de uma foto importada (data:), em caracteres — o mesmo do TM (legacy-total-match/js/tm3d.js FOTO_MAX) */
  dataMax: 48000,
};

const DATA_OK = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;

/**
 * O endereço aceito (normalizado) ou null: `data:image/(jpeg|png|webp);base64,…` até FOTO.dataMax caracteres, ou http(s)
 * ABSOLUTO da MESMA origem da página (o pedido do online vem de outro aparelho: um endereço de fora seria um rastreador).
 * Relativo, outro esquema (javascript:, blob:), SVG e qualquer coisa que não seja texto → null.
 */
export function fotoAceita(u, origem) {
  if (typeof u !== 'string' || !u) return null;
  if (/^data:/i.test(u)) return u.length <= FOTO.dataMax && DATA_OK.test(u) ? u : null;
  let url;
  try { url = new URL(u); } catch (_) { return null; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (typeof origem !== 'string' || url.origin !== origem) return null;
  return url.href;
}

/**
 * Map<id do mundo, endereço> das fotos aceitas — vazio fora da edição pro. mapa = TM.mapa do tm-times.js (id → {tmId, nome,
 * lado}); origem = location.origin da página.
 */
export function fotosDoPedido(pedido, mapa, origem) {
  const out = new Map();
  if (!pedido || pedido.edicao !== 'pro' || !mapa) return out;
  for (const [id, e] of Object.entries(mapa)) {
    if (!e || e.tmId == null) continue;
    const t = e.lado === 1 ? pedido.away : pedido.home;
    const ps = Array.isArray(t?.players) ? t.players : [];
    const p = ps.find(q => q && q.tmId === e.tmId);
    const u = fotoAceita(p?.foto, origem);
    if (u) out.set(+id, u);
  }
  return out;
}

// ---- o ENQUADRAMENTO FOTO A FOTO (item 112; revisão V2 do item 31): a caixa do rosto de cada foto do TM, tirada fora do jogo
// (tools/rostos-reais/quadro_fotos.py: o YuNet do OpenCV Zoo) em assets/tm/fotos-quadro/<liga>.json — {"clubes": {"<clube>":
// {"<jogador>": "xxqqww"}}} pela foto "assets/jogadores/<liga>-<clube>__<jogador>.jpg" (xx o centro do rosto em x, qq o queixo em
// y, ww a largura do rosto; 2 dígitos hexadecimais cada, 0–255 = 0–1 do lado da foto, que é quadrada). O cartão do autor do gol e
// as fichas da tela antes do jogo põem o rosto a QUADRO.largura da largura e o queixo a QUADRO.queixo da altura do quadro — o
// "cabeça e pescoço" das cartas da EA —: a camisa (muitas fotos do Commons são de jogos por OUTRO clube) sai quase toda sem
// cortar a cabeça. A foto sem o quadro (a importada da carreira própria, a que o detector não achou, a de fora do índice) fica
// como antes (o CSS de sempre).
export const QUADRO = {
  /** a largura da caixa do rosto do YuNet / a do quadro: 0,40 ≈ 50% na régua da pesquisa da FILA (a caixa do Haar, ~1,24× a do
   *  YuNet; mediana de 233 fotos) — o "~50–55% da largura" das cartas da EA no lado de baixo: com 0,42 e o queixo a 0,70 o alto do
   *  cabelo saía do quadro na maioria das fotos (a folha de contato do PR) */
  largura: 0.40,
  /** o queixo (o fundo da caixa do YuNet: no queixo do MediaPipe, mediana 1,00 em 300 fotos) a esta fração da ALTURA do quadro (o
   *  "~70%" das cartas; o degradê do pé do cartão começa em 0,74) */
  queixo: 0.72,
  /** o rosto alto na foto (o queixo acima do alvo com a largura de cima) cresce até esta largura para o queixo descer ao alvo — a
   *  camisa sai; acima disso, o queixo fica mais alto */
  larguraMax: 0.52,
  /** o maior aproximar (× o lado maior do quadro): o rosto pequeno não vira um borrão (a JPG tem 220 px; o quadro do cartão ~76 px
   *  no PC: 2,4× = ~1,2 px da foto por px da tela) — acima disso o rosto fica menor que o alvo */
  zoomMax: 2.4,
};

/** A chave da foto do TM ("<liga>-<clube>__<jogador>", de .../assets/jogadores/<chave>.jpg) ou null (data:, outra pasta). */
export function chaveDaFoto(u) {
  const m = typeof u === 'string' ? /\/assets\/jogadores\/([a-z0-9]+-[a-z0-9-]+__[a-z0-9-]+)\.jpg(?:[?#]|$)/.exec(u) : null;
  return m ? m[1] : null;
}
/** A liga da chave ("br" de "br-flamengo__pedro") ou null. */
export function ligaDaChave(k) {
  const i = typeof k === 'string' ? k.indexOf('-') : -1;
  return i > 0 ? k.slice(0, i) : null;
}
/** As ligas das fotos (Map id → endereço): os índices que a partida precisa baixar (ordenadas). */
export function ligasDasFotos(urls) {
  const ls = new Set();
  for (const u of urls?.values?.() ?? []) { const l = ligaDaChave(chaveDaFoto(u)); if (l) ls.add(l); }
  return [...ls].sort();
}
/**
 * O quadro {x, q, w} (frações do lado da foto: o centro do rosto em x, o queixo em y e a largura do rosto) da foto `u` no índice da
 * liga dela (indice = o JSON de assets/tm/fotos-quadro/<liga>.json) ou null — sem chave, sem índice, fora dele, o texto torto ou um
 * rosto fora da faixa que o detector grava (largura 0,10–1).
 */
export function quadroDaFoto(u, indice) {
  const k = chaveDaFoto(u);
  if (!k || !indice || typeof indice !== 'object') return null;
  const i = k.indexOf('__'), clube = k.slice(k.indexOf('-') + 1, i), jog = k.slice(i + 2);
  const s = indice.clubes?.[clube]?.[jog];
  if (typeof s !== 'string' || !/^[0-9a-f]{6}$/.test(s)) return null;
  const v = j => parseInt(s.slice(j, j + 2), 16) / 255;
  const q = { x: v(0), q: v(2), w: v(4) };
  return q.w >= 0.1 ? q : null;
}
/**
 * Onde a foto (quadrada) fica num quadro de largura/altura `aspecto`: {l, t, lw, lh} em % do quadro (a esquerda, o topo, a largura
 * e a altura da foto). O lado da foto: o rosto a QUADRO.largura da largura — ou maior, até QUADRO.larguraMax, quando só assim o
 * queixo desce ao alvo (o rosto alto na foto) —, nunca menor que o lado maior do quadro (a foto sempre o COBRE: nada vazio; o close
 * já fica com o rosto maior) nem maior que QUADRO.zoomMax × ele. O rosto no meio e o queixo a QUADRO.queixo da altura, até a borda
 * da foto encostar na do quadro (aí ela para: nunca aparece o fundo — no rosto baixo na foto não há camisa para tirar). null sem
 * quadro.
 */
export function enquadrar(qd, aspecto) {
  if (!qd || !(qd.w > 0) || !(aspecto > 0)) return null;
  const W = aspecto, H = 1, lado = Math.max(W, H);
  // o queixo no alvo pede o topo da foto acima do do quadro: S ≥ queixo / q (até a largura máxima do rosto)
  const sQueixo = qd.q > 0 ? Math.min(QUADRO.queixo * H / qd.q, QUADRO.larguraMax * W / qd.w) : 0;
  const S = Math.min(Math.max(QUADRO.largura * W / qd.w, sQueixo, lado), QUADRO.zoomMax * lado);
  const l = Math.min(0, Math.max(W - S, 0.5 * W - qd.x * S)), t = Math.min(0, Math.max(H - S, QUADRO.queixo * H - qd.q * S));
  return { l: 100 * l / W, t: 100 * t / H, lw: 100 * S / W, lh: 100 * S / H };
}
/**
 * Os índices dos quadros por liga, pedidos a `base` (a URL da pasta assets/tm/fotos-quadro/) pelo `buscar` (o fetch da página):
 * {indice(l) — uma promessa por liga, nunca rejeitada (null sem o índice ou depois de `prazoMs`), ligas() — as pedidas, quadro(u) —
 * Promise<{x, q, w} | null> da foto `u`}. A página pede as ligas das fotos do pedido junto com elas e só dá a foto por pronta com o
 * quadro dela resolvido (main.js garantirFoto): ela nunca entra com o enquadramento de antes e pula depois.
 */
export function criarQuadros(base, prazoMs = 4000, buscar = globalThis.fetch) {
  const ix = new Map();
  const indice = l => {
    let p = ix.get(l);
    if (!p) {
      const j = Promise.resolve().then(() => buscar(new URL(`${l}.json`, base))).then(r => (r && r.ok ? r.json() : null)).catch(() => null);
      p = Promise.race([j, new Promise(ok => setTimeout(() => ok(null), prazoMs))]);
      ix.set(l, p);
    }
    return p;
  };
  return {
    indice,
    ligas: () => [...ix.keys()],
    quadro(u) { const l = ligaDaChave(chaveDaFoto(u)); return l ? indice(l).then(i => quadroDaFoto(u, i)) : Promise.resolve(null); },
  };
}
/** O mesmo enquadrar() como o estilo da <img> (absoluta no quadro; o CSS da classe .fq tira o object-fit e o scale), ou null. */
export function estiloQuadro(qd, aspecto) {
  const e = enquadrar(qd, aspecto);
  const p = v => `${+v.toFixed(3)}%`;
  return e ? `left:${p(e.l)};top:${p(e.t)};width:${p(e.lw)};height:${p(e.lh)}` : null;
}
