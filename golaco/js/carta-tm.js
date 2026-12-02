// GOLAÇO — a CARTA DO TM nas telas (a tela antes do jogo, item 64, e o Editar time, item 105): a raridade pela nota exibida (os
// cortes do ultimate.js rarOf do Total Match) e o busto da ficha vestido na cor da camisa (a silhueta da carta do TM, ultimate.js
// silhueta). Puro (só texto: nem DOM nem three.js), fora do fecho do hash (nenhum módulo da simulação importa este). As cores de
// cada raridade moram no CSS de cada tela (as classes r-b, r-s, r-g, r-l e r-n).

/** A raridade pela nota exibida (os cortes do ultimate.js rarOf): bronze, prata, ouro e o verde do TM. */
export function raridade(nota) { return nota >= 85 ? 'l' : nota >= 75 ? 'g' : nota >= 65 ? 's' : 'b'; }

const esc = t => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A luminância relativa (WCAG) de "#rrggbb" (inválida: 1, a clara). */
export function luminancia(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex ?? ''));
  if (!m) return 1;
  const v = parseInt(m[1], 16);
  const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(v >> 16) + 0.7152 * lin((v >> 8) & 255) + 0.0722 * lin(v & 255);
}
/** A camisa escura (o Golaço FC, #15191b; azul-marinho, preto) some no fundo preto da tela e da carta: < 2,2:1 contra ele. */
export const escura = hex => luminancia(hex) < 0.07;
/** "#rrggbb" misturado com o cinza claro (t de 0 a 1): o ombro da camisa escura aparece sem mudar de cor. */
export function clarear(hex, t) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex ?? ''));
  if (!m) return hex;
  const v = parseInt(m[1], 16), c = [v >> 16, (v >> 8) & 255, v & 255].map(x => Math.round(x + (0xc9 - x) * t));
  return `#${c.map(x => x.toString(16).padStart(2, '0')).join('')}`;
}
/** O busto da ficha (a silhueta da carta do TM, ultimate.js silhueta) com os ombros vestidos na cor da camisa c = {corpo, acento};
 * a camisa escura clareia 32% e ganha um contorno mais forte (sumia no miolo preto e sobrava uma cabeça solta: revisão V12 do item
 * 64). A cabeça em currentColor (a cor da raridade, no CSS). classe: a classe do <svg> na tela que o usa. */
export function svgBusto(c, classe = 'pp-busto') {
  const corpo0 = c?.corpo ?? '#2a2f33', ac = c?.acento ?? '#4ade80';
  const esc0 = escura(corpo0), corpo = esc0 ? clarear(corpo0, 0.32) : corpo0;
  return `<svg class="${esc(classe)}" viewBox="0 0 100 120" aria-hidden="true"><ellipse cx="50" cy="43" rx="18.5" ry="22.5" fill="currentColor"/>`
    + `<path d="M6 120C8 93 27 81 50 81S92 93 94 120Z" fill="${esc(corpo)}" stroke="rgba(255,255,255,${esc0 ? '.6' : '.4'})" stroke-width="${esc0 ? 4 : 2}"/>`
    + `<path d="M40 82l10 13 10-13" fill="none" stroke="${esc(ac)}" stroke-width="5" stroke-linejoin="round"/></svg>`;
}
