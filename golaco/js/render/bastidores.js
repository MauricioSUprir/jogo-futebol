// A câmera de "bastidores" da pausa (item 95; dono, 13/12: o "vai" da alternativa do "Depende do dono" 18 — "o fundo da pausa com
// a câmera de bastidores do FC 24"; contrato "Pausa (item 58)", parte "Bastidores"; PESQUISA-ESTADIO.md §7.4.1). Com a pausa
// aberta FORA do online (lá o jogo anda), o fundo deixa de ser o quadro parado da TV: um plano de LENTE LONGA no controlado, de
// perto e da altura do peito, com a torcida ao fundo — como os "Matchday Menus" do EA FC 24 (um close de um jogador com o estádio
// atrás). A distância e a lente longa (≈ 14° na vertical, ~95 mm no full frame) achatam o fundo: a arquibancada de lá enche o
// quadro atrás dele, grande e macia (os torcedores são impostores de baixa resolução, ampliados) — nada de desfoque de tela
// (`backdrop-filter`) nem passada a mais (o MSAA do celular não aceita render target depois da principal: item 45). Ao fechar, a
// TV volta por CORTE (camera.js definirCinema(null) + o corte do main.js).
//
// PURO: nada de three nem de DOM (o teste em Node usa as mesmas contas). O main.js monta o assunto (o controlado desenhado: x, z,
// rumo e a altura da cabeça), os outros desenhados (quem pode tapar), a fração da tela onde ele deve ficar (o meio da janela entre a
// faixa da lista e o cartão do time, pela página) e o `solidoEm` do estádio da partida (estadio-forma.js; injetado). Só desenho: o
// mundo está parado com a pausa aberta (hash igual).
//
// A lente: na frente dele (para ver o rosto), num dos rumos de BASTIDORES.rumos em volta da frente — o 1º em que a lente fica fora
// de qualquer sólido (placas, gols, bancos, arquibancada), os raios até o peito e até os joelhos não atravessam nada (as placas
// tapariam as pernas; a trave e a rede, o corpo) e ninguém fica no caminho; sem um assim, o de menos gente no caminho; sem nenhum
// lugar livre, null (a TV fica). O ponto olhado gira de lado para ele cair na fração `sx` da largura da tela.

export const BASTIDORES = Object.freeze({
  fov: 14,            // ° — o fov vertical em 16:9 (camera.js fovFixo: mais estreito, a mesma largura)
  altura: 2.4,        // m — a altura do quadro no plano dele: o corpo inteiro com um palmo de gramado (com 1,9 m, o "plano
                      // americano", o corpo enchia a tela do PC e a bola no pé saía cortada embaixo)
  cabeca: 1.75,       // m — a altura da cabeça de pé (a régua do enquadramento)
  abaixoCabeca: 0.72, // m — o meio do quadro fica isto abaixo da cabeça (o alto da cabeça a ~13% do alto do quadro)
  centroMin: 0.6, centroMax: 1.3,
  lente: 1.25,        // m — a altura da lente (o peito: a torcida ao fundo, não o céu)
  // ° em volta da FRENTE dele (o rumo do corpo), na ordem de preferência: o três-quartos dos dois lados, depois abrindo
  rumos: Object.freeze([35, -35, 55, -55, 15, -15, 80, -80, 110, -110, 145, -145, 180]),
  folga: 0.4,         // m — a lente longe de qualquer sólido
  passo: 0.12,        // m entre as amostras de cada raio lente → peito e lente → joelhos (nada sólido no caminho: a placa tem 0,14 m)
  perto: 0.6,         // m — o fim do raio, junto dele, fica de fora (o goleiro na linha: a caixa sólida do gol começa nela)
  peito: 1.25, joelho: 0.5, // m
  raio: 0.55,         // m — outro jogador a menos disto do raio (no chão) tapa o assunto
  limiteX: 62, limiteZ: 44, // m — a lente nunca além disto (na frente das arquibancadas de qualquer estádio)
  sxMin: 0.3, sxMax: 0.75,
});

/** A distância da lente ao assunto (m): o quadro de `altura` m na vertical com o fov de 16:9. */
export const distanciaBastidores = (B = BASTIDORES) => B.altura / (2 * Math.tan((B.fov * Math.PI) / 360));

const ASPECTO_TV = 16 / 9;

/**
 * Quantos de `outros` ficam no caminho da lente (cx, cz) até o assunto (sx0, sz0), no chão: perto do segmento (a menos de `raio`)
 * e entre os dois (não atrás dele nem atrás da lente).
 */
export function tapando(cx, cz, sx0, sz0, outros, raio = BASTIDORES.raio) {
  const dx = sx0 - cx, dz = sz0 - cz, L2 = dx * dx + dz * dz || 1;
  let n = 0;
  for (const o of outros) {
    const t = ((o.x - cx) * dx + (o.z - cz) * dz) / L2;
    if (t <= 0.04 || t >= 0.97) continue;
    const px = cx + dx * t, pz = cz + dz * t;
    if (Math.hypot(o.x - px, o.z - pz) < raio) n++;
  }
  return n;
}

/** Algum ponto do raio (a, b) dentro de algo sólido? (amostras a cada `passo` m, sem a lente e sem os últimos `perto` m). */
function raioBate(solidoEm, ax, ay, az, bx, by, bz, passo, perto) {
  const L = Math.hypot(bx - ax, by - ay, bz - az), n = Math.max(2, Math.ceil(L / passo)), tMax = 1 - perto / (L || 1);
  for (let k = 1; k < n; k++) {
    const t = k / n;
    if (t > tMax) break;
    if (solidoEm(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t, 0.05, false)) return true;
  }
  return false;
}

/**
 * O plano de bastidores: {nome: 'bastidores', de: [x, y, z], para: [x, y, z], fov, rumo (° em volta da frente), tapando} ou null.
 * suj = {x, z, rumo (rad), cabecaY?}; outros = [{x, z}] (os outros desenhados); opc = {aspecto (largura/altura), sx (0–1: onde
 * ele fica na largura da tela), solidoEm (x, y, z, folga, fora) → nome | null}. `saida` é reaproveitado (o plano é o mesmo objeto
 * a cada chamada: camera.js corta quando o NOME muda, e o nome é sempre 'bastidores' — o main.js corta na entrada e na saída).
 */
export function planoBastidores(suj, outros, opc, saida = {}) {
  const B = BASTIDORES, D = distanciaBastidores(B);
  const solidoEm = opc.solidoEm ?? (() => null);
  const cab = Number.isFinite(suj.cabecaY) ? suj.cabecaY : B.cabeca;
  const cy = Math.min(B.centroMax, Math.max(B.centroMin, cab - B.abaixoCabeca));
  const yPeito = Math.min(B.peito, cab - 0.4), yJoelho = Math.min(B.joelho, cab * 0.3);
  let melhor = null, melhorN = Infinity;
  for (const o of B.rumos) {
    const a = suj.rumo + (o * Math.PI) / 180;
    const cx = suj.x + Math.cos(a) * D, cz = suj.z + Math.sin(a) * D;
    if (Math.abs(cx) > B.limiteX || Math.abs(cz) > B.limiteZ) continue;
    if (solidoEm(cx, B.lente, cz, B.folga, false)) continue;
    if (raioBate(solidoEm, cx, B.lente, cz, suj.x, yPeito, suj.z, B.passo, B.perto) || raioBate(solidoEm, cx, B.lente, cz, suj.x, yJoelho, suj.z, B.passo, B.perto)) continue;
    const n = tapando(cx, cz, suj.x, suj.z, outros, B.raio);
    if (n < melhorN) { melhor = { o, cx, cz }; melhorN = n; if (n === 0) break; }
  }
  if (!melhor) return null;
  // o ponto olhado: o rumo até ele girado de θ para ele cair em `sx` da largura (a direita da lente = o rumo + 90° no plano x–z)
  const sx = Math.min(B.sxMax, Math.max(B.sxMin, Number.isFinite(opc.sx) ? opc.sx : 0.5));
  const tanHh = Math.tan((B.fov * Math.PI) / 360) * Math.max(opc.aspecto || ASPECTO_TV, ASPECTO_TV);
  const th = Math.atan((2 * sx - 1) * tanHh);
  const phi = Math.atan2(suj.z - melhor.cz, suj.x - melhor.cx) - th;
  const dist = Math.hypot(suj.x - melhor.cx, suj.z - melhor.cz) * Math.cos(th);
  saida.nome = 'bastidores';
  saida.de = [melhor.cx, B.lente, melhor.cz];
  saida.para = [melhor.cx + Math.cos(phi) * dist, cy, melhor.cz + Math.sin(phi) * dist];
  saida.fov = B.fov;
  saida.rumo = melhor.o;
  saida.tapando = melhorN;
  return saida;
}

/**
 * O assunto do close na lista desenhada do `main.js` ({id, x, z, rumo, pose, tecnico}): o de `id` (o controlado; no Rumo ao Estrelato
 * o travado) e, sem ele (assistindo, o travado expulso), o jogador mais perto da `bola` ({x, z}); os treinadores nunca. Ou null.
 */
export function assuntoBastidores(lista, id, bola) {
  let suj = null, dMin = Infinity;
  for (const it of lista) if (!it.tecnico && it.id === id) return it;
  for (const it of lista) {
    if (it.tecnico) continue;
    const d = Math.hypot(it.x - bola.x, it.z - bola.z);
    if (d < dMin) { dMin = d; suj = it; }
  }
  return suj;
}

/**
 * A fração da largura da tela em que ele fica: o meio da JANELA entre a faixa da lista (da metade do degradê: `faixaDir` + `fade`/2)
 * e o cartão do time (`cartaoEsq` − 8; sem ele, a borda útil da direita) — no PC ~0,5, no celular deitado de 844 a 932 px ~0,47.
 * Sem janela (≤ 40 px: de 667 px para baixo a faixa encosta no cartão; os submenus do celular cobrem a tela): o meio entre o fim da
 * parte cheia da faixa e o cartão — o close fica atrás do degradê, como o jogo de antes —, ou o meio da tela.
 */
export function fracaoBastidores(W, faixaDir, fade, cartaoEsq, saR = 0) {
  if (!W || faixaDir == null) return 0.5;
  const a = faixaDir + fade / 2, b = cartaoEsq != null ? cartaoEsq - 8 : W - saR - 16;
  if (b - a > 40) return (a + b) / 2 / W;
  return faixaDir < W * 0.9 && b > faixaDir ? (faixaDir + b) / 2 / W : 0.5;
}

/**
 * A caixa do assunto na tela (px) pela pose desenhada `p` (as juntas × 3; `J` os índices) e `projetar(x, y, z)` → {x, y, z} em NDC
 * (a câmera de agora): {x0, x1, y0, y1, cabeca, peito, W, H, frente} — os testes (teste-pausa-tela P3b).
 */
export function caixaNaTela(p, J, W, H, projetar) {
  const pts = [J.cabeca, J.peito, J.pelve, J.tornozeloE, J.tornozeloD, J.maoE, J.maoD].map(j => {
    const v = projetar(p[j * 3], p[j * 3 + 1], p[j * 3 + 2]);
    return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H, v.z];
  });
  const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), cabeca: pts[0], peito: pts[1], W, H, frente: pts.every(q => q[2] < 1) };
}
