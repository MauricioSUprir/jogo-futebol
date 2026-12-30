// Chat da sala e da reunião: livre (filtrado no servidor) e rápido (frases que cada um lê no próprio idioma).
import { h, poe, bt, icone, janela, aviso } from './ui.js'; import { t } from '/shared/i18n.js'; import { RAPIDO } from '/shared/chatrapido.js'; import { LISTA_FUNCOES } from '/shared/config.js'; import { mapa } from '/shared/maps/index.js'; import { retrato } from './arte.js'; import { prefs, salva } from './loja.js'; import { som } from './som.js';
export class Chat {
  constructor(o) { // o: {envia, js() -> [{i,n,v}], mapaId(), eu(), livre()}
    this.o = o; this.lista = h('div.msgs', { role: 'log', 'aria-live': 'polite' }); this.inp = h('input', { maxLength: 140, placeholder: t('escreva'), 'aria-label': t('escreva'), autocomplete: 'off' }); this.novas = 0;
    this.form = h('form.fala', { onsubmit: (e) => { e.preventDefault(); const v = this.inp.value.trim(); if (v) { o.envia({ t: 'chat', txt: v }); this.inp.value = ''; } } }, bt('', () => this.rapido(), { ic: 'megafone', rot: t('rapidoT') }), this.inp, h('button.bt', { type: 'submit', 'aria-label': t('enviar') }, icone('enviar')));
    this.el = h('div.chat', this.lista, this.form); this.ajusta();
  }
  ajusta() { const l = this.o.livre(); this.inp.style.display = l ? '' : 'none'; this.form.lastChild.style.display = l ? '' : 'none'; this.form.classList.toggle('so', !l); if (!l && !this.sr) { this.sr = h('span.leg', t('avisoFaixa')); this.form.append(this.sr); } }
  texto(m) { const J = (i) => this.o.js().find((j) => j.i === i)?.n || '?'; return m.k ? t(m.k, { j: m.j !== undefined ? J(m.j) : '', l: m.l ? t('s_' + m.l) : '', f: m.f ? t('f_' + m.f) : '' }) : m.txt; }
  recebe(m) { if (prefs.mudos.includes(m.id)) return; const j = this.o.js().find((x) => x.i === m.de), cv = h('canvas'); const l = h('div.msg' + (m.de === this.o.eu() ? '.eu' : '') + (m.canal !== 'todos' ? '.morto' : ''), cv, h('div', h('b', m.nome, m.canal === 'mortos' && h('i', t('eliminados')), m.canal === 'plateia' && h('i', t('plateia'))), h('span', this.texto(m)))); this.lista.append(l); if (j) retrato(cv, j.v, { w: 30, h: 30 }); else cv.remove(); while (this.lista.children.length > 80) this.lista.firstChild.remove(); this.lista.scrollTop = 1e9; if (m.de !== this.o.eu()) som.toque('msg'); if (!this.el.isConnected) this.novas++; }
  sistema(tx) { this.lista.append(h('div.sis', tx)); this.lista.scrollTop = 1e9; }
  limpa() { poe(this.lista, ); this.novas = 0; }
  rapido() {
    let cat = 'acusacao'; const cats = h('div.abas'), corpo = h('div.frases'); const j = janela(t('rapidoT'), [cats, corpo], { c: 'larga' });
    const manda = (m) => { this.o.envia({ t: 'rapido', m }); j.fecha(); };
    const escolhe = (k, args, m) => { if (!args) return manda({ k, ...m }); const a = args[0], r = args.slice(1); const L = a === 'j' ? this.o.js().filter((x) => x.i !== this.o.eu()).map((x) => [x.i, x.n]) : a === 'l' ? mapa(this.o.mapaId()).salas.map((s) => [s.id, t('s_' + s.id)]) : LISTA_FUNCOES.map((f) => [f, t('f_' + f)]); poe(corpo, h('p.dica', t(k, { j: '…', l: '…', f: '…' })), ...L.map(([v, n]) => bt(n, () => escolhe(k, r, { ...m, [a]: v })))); };
    const mostra = () => { poe(cats, ...Object.keys(RAPIDO).map((c) => bt(t('cr_' + c), () => { cat = c; mostra(); }, { c: c === cat ? 'p' : '' }))); poe(corpo, ...RAPIDO[cat].map(([k, a]) => bt(t(k, { j: '…', l: '…', f: '…' }), () => escolhe(k, a || '', {})))); }; mostra();
  }
}
// Menu de um jogador da sala: silenciar, denunciar e (anfitrião) remover.
export function menuJogador(m, o) {
  const mudo = prefs.mudos.includes(m.id); const j = janela(m.nome, h('div.col', !m.bot && bt(t(mudo ? 'reativar' : 'silenciar'), () => { salva({ mudos: mudo ? prefs.mudos.filter((x) => x !== m.id) : [...prefs.mudos, m.id].slice(-200) }); j.fecha(); }, { ic: mudo ? 'som' : 'mudo' }), !m.bot && bt(t('denunciar'), () => { j.fecha(); const k = janela(t('denunciar') + ': ' + m.nome, h('div.col', ['ofensa', 'trapaca', 'nome', 'spam', 'outro'].map((x) => bt(t('m_' + x), () => { o.envia({ t: 'denunciar', id: m.id, motivo: x }); k.fecha(); }))), { c: 'peq' }); }, { ic: 'bandeira' }), o.dono && bt(t('expulsar'), () => { o.envia({ t: 'expulsar', id: m.id }); j.fecha(); }, { ic: 'fechar', c: 'per' })), { c: 'peq' });
}
void aviso;
