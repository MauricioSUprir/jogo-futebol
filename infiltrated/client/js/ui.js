// Peças de interface. h('button.p', {onclick}, filhos) cria o elemento; texto de jogador entra sempre como texto, nunca como HTML.
import { t } from '/shared/i18n.js'; import { ic } from './icones.js'; import { som } from './som.js';
export function h(sel, props, ...fil) {
  const [ini, ...cls] = sel.split('.'), [tag, id] = ini.split('#'); const e = document.createElement(tag || 'div'); if (id) e.id = id; if (cls.length) e.className = cls.join(' ');
  if (props && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) { fil.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else if (k === 'estilo') e.style.cssText = v; else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  for (const f of fil.flat(9)) if (f !== null && f !== undefined && f !== false) e.append(f instanceof Node ? f : document.createTextNode(f)); return e;
}
export const poe = (e, ...f) => e.replaceChildren(...f.flat(9).filter((x) => x !== null && x !== undefined && x !== false));
export const icone = (n, c) => { const s = document.createElement('span'); s.className = 'i' + (c ? ' ' + c : ''); s.innerHTML = ic(n); return s; };
export const bt = (txt, faz, o = {}) => h('button.bt' + (o.c ? '.' + o.c : ''), { type: 'button', disabled: !!o.off, 'aria-label': o.rot, title: o.rot, onclick: (e) => { som.toque('clique'); faz(e); } }, o.ic && icone(o.ic), txt && h('span', txt));
export const app = document.getElementById('app'), camadas = document.getElementById('camadas');
let ta; export function aviso(txt, c = '') { const a = document.getElementById('aviso'); a.textContent = txt; a.className = 'on ' + c; clearTimeout(ta); ta = setTimeout(() => { a.className = ''; }, 3600); }
// Janela: devolve {el, fecha}. Uma por vez em cada camada; Esc fecha.
const pilha = [];
export function janela(titulo, corpo, o = {}) {
  const foco = document.activeElement; let ativo = true;
  const fecha = (deFora) => { if (!ativo) return; ativo = false; el.remove(); pilha.splice(pilha.indexOf(j), 1); foco?.isConnected && foco.focus({ preventScroll: true }); if (deFora !== 'mudo') o.aoFechar?.(); };
  const el = h('div.veu', { onpointerdown: (e) => { if (e.target === el && !o.presa) fecha(); } }, h('div.jan' + (o.c ? '.' + o.c : ''), { role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo }, h('header', h('h2', titulo), !o.presa && bt('', () => fecha(), { ic: 'fechar', c: 'nu', rot: t('fechar') })), h('div.corpo', corpo), o.pe && h('footer', o.pe)));
  const j = { el, fecha, presa: o.presa }; pilha.push(j); camadas.append(el); (el.querySelector('.corpo button:not(:disabled), .corpo input') || el.querySelector('button'))?.focus({ preventScroll: true }); return j;
}
export const temJanela = () => pilha.length > 0;
export const fechaTudo = () => { for (const j of [...pilha]) j.fecha('mudo'); };
addEventListener('keydown', (e) => {
  const j = pilha.at(-1); if (!j) return; if (e.key === 'Escape' && !j.presa) { e.stopPropagation(); j.fecha(); }
  if (e.key === 'Tab') { const L = [...j.el.querySelectorAll('button:not(:disabled),input,select,textarea,[tabindex="0"]')].filter((x) => x.offsetParent); if (!L.length) return; const a = document.activeElement; if (!j.el.contains(a)) { e.preventDefault(); L[0].focus(); } else if (e.shiftKey && a === L[0]) { e.preventDefault(); L.at(-1).focus(); } else if (!e.shiftKey && a === L.at(-1)) { e.preventDefault(); L[0].focus(); } }
}, true);
export const pergunta = (txt, faz, o = {}) => { const j = janela(o.titulo || t('confirmar'), h('p', txt), { c: 'peq', pe: [bt(t('cancelar'), () => j.fecha()), bt(o.sim || t('confirmar'), () => { j.fecha(); faz(); }, { c: 'p' })] }); return j; };

// ---------- orientação ----------
// Celular em pé: em vez de pedir para girar, o jogo inteiro é desenhado deitado (única saída no iPhone, que não deixa travar a tela).
export const tela = { rot: false, w: 0, h: 0 };
export function local(e) { return tela.rot ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY }; }
export function ajustaTela() {
  const toque = matchMedia('(pointer: coarse)').matches, W = innerWidth, H = innerHeight; const digitando = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '');
  if (digitando && toque && tela.w) return; // teclado aberto muda a altura: não vira o jogo no meio da digitação
  tela.rot = toque && H > W * 1.05; tela.w = tela.rot ? H : W; tela.h = tela.rot ? W : H;
  app.style.width = tela.w + 'px'; app.style.height = tela.h + 'px'; app.style.setProperty('--vh', tela.h / 100 + 'px'); app.style.transform = tela.rot ? `translateX(${W}px) rotate(90deg)` : '';
  app.classList.toggle('peq', tela.h < 520); app.classList.toggle('mini', tela.h < 345 || tela.w < 700); for (const f of aoAjustar) f();
}
export const aoAjustar = new Set();
addEventListener('resize', ajustaTela); addEventListener('orientationchange', () => setTimeout(ajustaTela, 120)); addEventListener('focusout', () => setTimeout(ajustaTela, 250));
export async function telaCheia() { try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); } catch { /* recusado */ } try { await screen.orientation?.lock?.('landscape'); } catch { /* iPhone e PC não têm trava */ } ajustaTela(); }
