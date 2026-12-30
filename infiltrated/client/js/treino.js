// Treino offline: o MESMO motor do servidor rodando aqui no navegador, com robôs. Nenhuma mensagem sai do aparelho.
import { Partida } from '/shared/game.js'; import { Robos } from '/shared/bots.js'; import { criarRng } from '/shared/rng.js'; import { limpaVisual } from '/shared/config.js'; import { prefs } from './loja.js';
const N = ['Ana', 'Beto', 'Caio', 'Duda', 'Enzo', 'Fabi', 'Gil', 'Hugo', 'Iara', 'Jade', 'Kiko', 'Lia', 'Mila', 'Nico'];
export class Treino {
  constructor(o, rec) { // o: {config, funcao, equipe, robos, livre}
    this.rec = rec; const s = (Math.random() * 2 ** 31) | 0, r = criarRng(s); const cores = r.shuffle([...Array(30).keys()].filter((c) => c !== prefs.visual?.cor));
    const js = [{ id: 'eu', nome: prefs.nome || 'Você', visual: prefs.visual }, ...r.shuffle(N).slice(0, o.robos).map((n, i) => ({ id: 'b' + i, nome: n, visual: { ...limpaVisual({}, r), cor: cores[i] }, bot: true }))];
    this.g = new Partida({ config: o.config, jogadores: js, semente: s, treino: { funcao: o.funcao, equipe: o.equipe, livre: o.livre }, envia: (id, m) => id === 'eu' && this.rec(JSON.parse(JSON.stringify(m))) }); this.b = new Robos(this.g, r, (p, m) => { this.rec({ t: 'chat', de: p.i, id: p.id, nome: p.nome, canal: 'todos', ...m }); this.b.ouve(p.i, m); }); this.sobra = 0; this.ult = performance.now(); this.tm = setInterval(() => this.roda(), 25); rec({ t: 'treino' });
  }
  roda() { const a = performance.now(); this.sobra += document.hidden ? 0 : Math.min(0.3, (a - this.ult) / 1000); this.ult = a; let n = false; while (this.sobra >= 0.05) { this.sobra -= 0.05; this.g.tick(0.05); this.b.tick(); n = !n || true; if (this.g.passo % 2 === 0) { this.g.despacha(); if (['jogo', 'revelacao'].includes(this.g.fase)) { const q = this.g.quadro('eu'); if (q) this.rec(q); } } } }
  envia(m) { if (m.t === 'a') this.g.pede('eu', m); else if (m.t === 'rapido' && this.g.canalChat('eu')) this.rec({ t: 'chat', de: 0, id: 'eu', nome: this.g.js[0].nome, canal: this.g.canalChat('eu'), ...m.m }), this.g.canalChat('eu') === 'todos' && this.b.ouve(this.g.porId.get('eu').i, m.m); }
  desliga() { clearInterval(this.tm); }
}
