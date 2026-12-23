/* A carreira do Total Match inteira em Node, pelas TELAS de verdade: os scripts do index.html (menos os dos outros modos e o 3D)
   num vm com um DOM de mentira — criar, pendurar, clicar e ler o texto; nada de desenho. O jogo é jogado na hora
   (TM.matchview.play chama o onDone com o placar de `jogo.placar`), e o mundo, as telas e as contas são os do jogo.

     const X = carrega(raiz, "pro" | "public", { semente, rapido, guardado })
       X.TM            o TM desta "página"
       X.jogo.placar   (cfg) → [mandante, visitante] de cada partida; null = o placar do motor
       X.tela          botao(/texto/), botoes(), texto(), limpaFolhas() (as janelas de confirmação)
       X.erros         o que a página mandou para o console.error (uma tela que não abriu)
       X.guardado      o localStorage; recarregada(X, semente) = a página aberta de novo com o mesmo jogo salvo (outro mundo na memória)
       X.relogio(ms)   os setTimeout até lá (o exame da apresentação, um aviso com hora); sem chamar, nenhum corre
     modos           os arquivos de outros modos que entram também: /^rae/, /^(ultimate|ut-)/ (a carreira vem sempre)
     agora           a hora do aparelho (Date.now e new Date()), em ms: X.agora(ms) muda; sem ela, a de verdade
     rapido (padrão): o placar dos outros jogos sorteado pela força no lugar do motor (o que se mede é o calendário e o fim)
   O jogo salvo passa pelo JSON como no aparelho, menos o worldEvo (a idade e a nota de 16 mil jogadores, 85% do tamanho: vai por
   referência; na página recarregada, por cópia). */
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";

const FORA = /^(vendor\/|net|license|matchview|tm3d|pitch2d|penaltis3d|livre3d|online|online3d|sala3d|copa|leilao|account|coins|groupcomp|editor|app|ultimate|ut-|utonline|arena|build|rae|quick|settings|saves)/;
const dado = s => () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export { dado };

class No {
  constructor(tag) {
    Object.assign(this, { tagName: tag, childNodes: [], attrs: {}, dataset: {}, ouvintes: {}, className: "", parentNode: null, scrollLeft: 0, offsetLeft: 0, offsetWidth: 0, clientWidth: 0, _t: "" });
    this.style = { setProperty() {} };
    const n = this, tem = c => n.className.split(/\s+/).includes(c);
    this.classList = { contains: tem, add(...cs) { cs.forEach(c => { if (!tem(c)) n.className += " " + c; }); }, remove(...cs) { n.className = n.className.split(/\s+/).filter(x => !cs.includes(x)).join(" "); }, toggle(c, v) { const t = v ?? !tem(c); this[t ? "add" : "remove"](c); return t; } };
  }
  get firstChild() { return this.childNodes[0] ?? null; }
  get lastChild() { return this.childNodes.at(-1) ?? null; }
  get children() { return this.childNodes.filter(n => n.tagName !== "#text"); }
  get textContent() { return this._t + this.childNodes.map(n => n.textContent).join(""); }
  set textContent(v) { this.childNodes = []; this._t = String(v ?? ""); }
  get innerHTML() { return this._h ?? ""; }
  set innerHTML(v) { this.childNodes = []; this._t = ""; this._h = v; }
  appendChild(k) {
    if (k == null) throw new TypeError("appendChild de " + k);
    if (k.tagName === "#frag") { k.childNodes.slice().forEach(x => this.appendChild(x)); return k; }
    if (k.parentNode) k.remove();
    k.parentNode = this; this.childNodes.push(k); return k;
  }
  append(...ks) { ks.forEach(k => this.appendChild(typeof k === "string" ? texto(k) : k)); }
  prepend(...ks) { ks.reverse().forEach(k => this.insertBefore(k, this.firstChild)); }
  insertBefore(k, r) { if (k.parentNode) k.remove(); k.parentNode = this; const i = r ? this.childNodes.indexOf(r) : -1; if (i < 0) this.childNodes.push(k); else this.childNodes.splice(i, 0, k); return k; }
  removeChild(k) { const i = this.childNodes.indexOf(k); if (i >= 0) this.childNodes.splice(i, 1); k.parentNode = null; return k; }
  remove() { this.parentNode?.removeChild(this); }
  replaceWith(n) { const p = this.parentNode; if (p) { p.insertBefore(n, this); this.remove(); } }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "class") this.className = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  hasAttribute(k) { return k in this.attrs; }
  addEventListener(e, f) { (this.ouvintes[e] ??= []).push(f); }
  removeEventListener() {}
  dispatchEvent() { return true; }
  click() { const ev = { target: this, currentTarget: this, preventDefault() {}, stopPropagation() {} }; (this.ouvintes.click ?? []).slice().forEach(f => f.call(this, ev)); if (this.onclick) this.onclick(ev); }
  querySelector() { return null; }
  querySelectorAll() { return []; }
  closest() { return null; }
  contains() { return false; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 }; }
  scrollIntoView() {}
  scrollTo() {}
  focus() {}
  blur() {}
  cloneNode() { return new No(this.tagName); }
  getContext() { return null; }
}
const texto = t => { const n = new No("#text"); n._t = String(t); return n; };
const todos = (n, f, out = []) => { if (f(n)) out.push(n); n.childNodes.forEach(k => todos(k, f, out)); return out; };

export function carrega(raiz, edicao, { semente = 1, rapido = true, guardado = new Map(), modos = null, agora = null } = {}) {
  const erros = [], app = new No("div"), nada = () => {}, fila = [];
  let tempo = 0, hora = agora, nT = 0;
  class Data extends Date { constructor(...a) { if (a.length || hora == null) super(...a); else super(hora); } static now() { return hora ?? Date.now(); } }
  const document = { createElement: t => new No(t), createElementNS: (_, t) => new No(t), createTextNode: texto, createDocumentFragment: () => new No("#frag"), body: new No("body"), documentElement: new No("html"), head: new No("head"),
    getElementById: id => (id === "app" ? app : null), querySelector: () => null, querySelectorAll: () => [], addEventListener: nada, readyState: "loading", hidden: false };
  const M = {}; Object.getOwnPropertyNames(Math).forEach(k => { M[k] = Math[k]; }); M.random = dado(semente);
  const ctx = { console: { log: nada, warn: nada, info: nada, error: (...a) => erros.push(a.map(x => (x && x.stack ? x.stack.split("\n").slice(0, 3).join(" | ") : String(x))).join(" ")) },
    Math: M, Date: agora == null ? Date : Data, JSON, Promise, setTimeout: (f, ms = 0) => { fila.push({ n: ++nT, em: tempo + ms, f }); return nT; }, clearTimeout: n => { const i = fila.findIndex(x => x.n === n); if (i >= 0) fila.splice(i, 1); }, setInterval: () => 0, clearInterval: nada, requestAnimationFrame: () => 0, document, navigator: { onLine: true, userAgent: "node", language: "pt-BR" },
    location: { href: "http://tm/", search: "", hash: "", hostname: "tm" }, sessionStorage: { getItem: () => null, setItem: nada, removeItem: nada }, scrollTo: nada, addEventListener: nada, removeEventListener: nada,
    localStorage: { getItem: k => guardado.get(k) ?? null, setItem: (k, v) => { guardado.set(k, String(v)); }, removeItem: k => { guardado.delete(k); }, key: i => [...guardado.keys()][i] ?? null, get length() { return guardado.size; } },
    matchMedia: () => ({ matches: false, addEventListener: nada, addListener: nada }), Image: class { set src(v) { /* nunca carrega */ } }, NodeFilter: { SHOW_TEXT: 4 }, innerWidth: 390, innerHeight: 844, URL, URLSearchParams };
  ctx.window = ctx.self = ctx; vm.createContext(ctx);
  if (edicao === "pro") guardado.set("totalmatch:__edition", "pro");
  for (const m of fs.readFileSync(path.join(raiz, "index.html"), "utf8").matchAll(/<script[^>]*\bsrc="([^"?]+)[^"]*"/g)) {
    const f = m[1];
    if (/^https?:/.test(f) || !/^(js|assets)\//.test(f) || (f.startsWith("js/") && FORA.test(f.slice(3)) && !(modos && modos.test(f.slice(3))))) continue;
    vm.runInContext(fs.readFileSync(path.join(raiz, f), "utf8"), ctx, { filename: f });
  }
  const { TM } = ctx, chave = (edicao === "pro" ? "totalmatch:pro:" : "totalmatch:") + "coach", jogo = { placar: null };
  // o jogo salvo da carreira, sem o worldEvo no JSON
  let evo = null, dentro = { t: null, c: null };
  if (guardado.has(chave)) { const c = JSON.parse(guardado.get(chave)); evo = c.worldEvo ?? null; delete c.worldEvo; guardado.set(chave, JSON.stringify(c)); }
  const poe = c => { if (c && evo) c.worldEvo = evo; return c; };
  TM.storage.saveCoachCareer = c => { evo = c.worldEvo ?? null; guardado.set(chave, JSON.stringify(c, (k, v) => (k === "worldEvo" ? undefined : v))); };
  TM.storage.coachCareer = () => (guardado.has(chave) ? poe(JSON.parse(guardado.get(chave))) : null);
  TM.ui.init(); TM.ui.register("modes", nada);
  TM.matchview = { play: (_, cfg) => { if (jogo.placar) cfg.result.score = jogo.placar(cfg); cfg.onDone(); } };
  if (rapido) {
    const forca = t => t.players.slice(0, 11).reduce((s, p) => s + p.overall, 0) / Math.min(11, t.players.length);
    TM.engine.simulate = (a, b) => {
      for (const t of [a, b]) if (!t || (t.players || []).length < 11) throw new Error(`${t ? t.name : "um time"} com ${t ? (t.players || []).length : 0} jogadores`);
      const d = (forca(a) - forca(b)) / 10, gols = m => { const L = Math.exp(-Math.max(0.2, m)); let k = 0, p = 1; do { k++; p *= M.random(); } while (p > L); return Math.min(9, k - 1); };
      return { score: [gols(1.4 + d), gols(1.1 - d)], events: [], goals: [], ratings: {}, stats: {} };
    };
  }
  const botoes = () => [document.body, app].flatMap(r => todos(r, n => n.tagName === "button"));
  const tela = { app, texto: () => app.textContent, botoes: () => botoes().map(n => n.textContent), botao: re => botoes().find(n => re.test(n.textContent)) ?? null, limpaFolhas() { document.body.childNodes = []; } };
  return { TM, tela, jogo, erros, guardado, raiz, edicao, rapido, modos, ctx, body: document.body,
    relogio(ms) { const fim = tempo + ms; for (;;) { fila.sort((a, b) => a.em - b.em || a.n - b.n); if (!fila.length || fila[0].em > fim) break; const x = fila.shift(); tempo = x.em; x.f(); } tempo = fim; },
    agora(ms) { if (ms != null) hora = ms; return hora; },
    /** O jogo salvo, só para ler (o mesmo objeto enquanto ninguém grava). */
    salvo() { const t = guardado.get(chave) ?? null; if (dentro.t !== t) dentro = { t, c: t ? poe(JSON.parse(t)) : null }; return dentro.c; },
    /** O localStorage com o jogo salvo inteiro, para outra página. */
    copia() { const g = new Map(guardado); if (g.has(chave)) { const c = JSON.parse(g.get(chave)); if (evo) c.worldEvo = JSON.parse(JSON.stringify(evo)); g.set(chave, JSON.stringify(c)); } return g; } };
}
/** A página fechada e aberta de novo: o mundo de fábrica na memória e o mesmo jogo salvo. */
export function recarregada(X, semente) { const Y = carrega(X.raiz, X.edicao, { semente, rapido: X.rapido, guardado: X.copia(), modos: X.modos, agora: X.agora() }); Y.jogo.placar = X.jogo.placar; return Y; }
