// Robôs: jogam pelos MESMOS pedidos de uma pessoa (nada de atalho). Servem para o treino offline e para completar sala privada,
// sempre identificados como BOT na tela.
import { BASE, MINIJOGOS, SABOTAGENS, SEM_REUNIAO } from './config.js';
export class Robos {
  constructor(jogo, rng) { this.g = jogo; this.r = rng; this.m = new Map(); }
  mem(p) { if (!this.m.has(p.id)) this.m.set(p.id, { prox: 0, alvo: null, susp: new Map(), voto: 0, viu: new Map() }); return this.m.get(p.id); }
  tick() {
    const g = this.g;
    for (const p of g.js) {
      if (!p.bot || p.fora) continue;
      const m = this.mem(p); if (g.t < m.prox) continue; m.prox = g.t + 0.25 + this.r() * 0.2;
      if (g.fase === 'lobby') { if (!p.cam.length && this.r() < 0.05) g.pede(p.id, { a: 'andar', x: 3 + this.r() * 20, y: 5 + this.r() * 7 }); }
      else if (g.fase === 'jogo') { m.vota = 0; this.joga(p, m); } else if (g.votando()) this.vota(p, m);
    }
  }
  ir(p, m, pt) { if (!p.cam.length || m.dest !== pt) { m.dest = pt; this.g.pede(p.id, { a: 'andar', x: pt[0], y: pt[1] }); } }
  joga(p, m) {
    const g = this.g, vistos = g.vivos().filter((q) => q !== p && g.enxerga(p, q));
    if (p.funcao === 'copiador' && !p.copiada) { const c = g.copiaveis(); if (c.length) g.pede(p.id, { a: 'copiar', f: this.r.pick(c) }); }
    if (p.vivo) {
      const c = g.corpos.find((z) => Math.hypot(z.x - p.x, z.y - p.y) < BASE.alcanceReportar && g.nav.ve(p.x, p.y, z.x, z.y));
      if (c && !(c.por === p.i && this.r() < 0.97)) { for (const q of vistos) if (Math.hypot(q.x - c.x, q.y - c.y) < 4) m.susp.set(q.i, (m.susp.get(q.i) || 0) + 2); if (this.r() < 0.5) return g.pede(p.id, { a: 'reportar', n: c.n }); }
    }
    if (p.equipe === 'inf' && p.vivo) return this.infiltra(p, m, vistos);
    if (g.modo === 'esconde' || g.modo === 'infeccao') {
      const mau = p.vivo && vistos.find((q) => q.equipe === 'inf' && Math.hypot(q.x - p.x, q.y - p.y) < 5);
      if (mau) { const a = Math.atan2(p.y - mau.y, p.x - mau.x) + (this.r() - 0.5); g.pede(p.id, { a: 'andar', x: p.x + Math.cos(a) * 7, y: p.y + Math.sin(a) * 7 }); m.dest = null; return; }
    }
    if (p.vivo) for (const k of Object.keys(g.sab)) { // consertar
      if (SABOTAGENS[k].fim !== 'reparo') continue;
      const s = g.sab[k], L = g.pontosReparo(k).map((z, n) => [z, n]).filter(([, n]) => !s.ok.includes(n) && !(s.quem?.[n] || []).includes(p.i)); if (!L.length) continue;
      const [pt, n] = L[(p.i + (s.em | 0)) % L.length];
      if (p.fazendo?.rep === k) { if (g.t - p.fazendo.em > MINIJOGOS.critica + 1) g.pede(p.id, { a: 'reparou', k, n: p.fazendo.n }); return; }
      if (g.perto(p, pt)) return g.pede(p.id, { a: 'reparar', k, n });
      return this.ir(p, m, pt);
    }
    this.fazTarefa(p, m);
    const f = g.habDe(p); if (f && this.r() < 0.03 && ['analista', 'medico', 'rastreador', 'anjo'].includes(f)) this.usa(p, f, vistos);
  }
  usa(p, f, vistos) {
    const g = this.g, q = vistos.length ? this.r.pick(vistos) : null, algum = this.r.pick(g.vivos().filter((z) => z !== p) || []);
    const m = { a: 'hab' }; if (f === 'medico') { if (!q) return; m.e = q.eid; } else if (algum) m.i = algum.i;
    if (f === 'teletransportador') m.n = this.r.int(g.mapa.teleportes.length);
    g.pede(p.id, m);
  }
  fazTarefa(p, m) {
    const g = this.g;
    if (p.fazendo?.id) { if (!p.fazendo.coop && g.t - p.fazendo.em > MINIJOGOS[p.fazendo.jogo] + 1 + this.r() * 3) g.pede(p.id, { a: 'feita', id: p.fazendo.id }); return; }
    if (g.sab.sobrecarga) return;
    let x = m.tar && p.tarefas.find((z) => z.id === m.tar && !z.feita);
    if (!x) { const L = p.tarefas.filter((z) => !z.feita); if (!L.length || (!p.vivo && !g.cfg.tarefasMortos)) { if (!p.cam.length) this.passeia(p, m); return; } x = this.r.pick(L); m.tar = x.id; }
    const ps = g.defTarefa(x.id).passos[x.passo], pt = [ps[1], ps[2]];
    if (g.perto(p, pt, BASE.alcanceUsar - 0.2)) g.pede(p.id, { a: 'tarefa', id: x.id }); else { if (m.ptk !== x.id + x.passo) { m.ptk = x.id + x.passo; m.pt = pt; } this.ir(p, m, m.pt); }
  }
  passeia(p, m) { const s = this.r.pick(this.g.mapa.salas).r; m.dest = null; this.g.pede(p.id, { a: 'andar', x: s[0] + 1 + this.r() * (s[2] - 2), y: s[1] + 1 + this.r() * (s[3] - 2) }); }
  infiltra(p, m, vistos) {
    const g = this.g, presas = vistos.filter((q) => q.equipe !== 'inf'), caca = SEM_REUNIAO.includes(g.modo);
    if (g.t >= p.recMatar && presas.length) {
      const q = presas.sort((a, z) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(z.x - p.x, z.y - p.y))[0];
      if (caca || presas.length === 1 || this.r() < 0.02) {
        if (Math.hypot(q.x - p.x, q.y - p.y) <= BASE.alcanceMatar[g.cfg.distanciaMatar]) { m.dest = null; return g.pede(p.id, { a: 'matar', e: q.eid }); }
        m.dest = null; p.fazendo = null; return g.pede(p.id, { a: 'andar', x: q.x, y: q.y });
      }
    }
    if (g.t >= g.sabPronta && this.r() < 0.02) { const L = g.listaSab(); if (L.length) { const k = this.r.pick(L); g.pede(p.id, { a: 'sabotar', k, sala: this.r.pick(g.mapa.salas).k }); } }
    const f = g.habDe(p); if (f && this.r() < 0.03) this.usa(p, f, vistos);
    if (caca) { if (!p.cam.length) this.passeia(p, m); return; }
    this.fazTarefa(p, m);
  }
  vota(p, m) {
    const g = this.g, r = g.reuniao; if (!p.vivo || r.votos.has(p.i)) return;
    if (!m.vota) { m.vota = g.t + 3 + this.r() * 10; return; } if (g.t < m.vota) return; m.vota = 0;
    let alvo = -1, max = 1;
    for (const [i, s] of m.susp) { const q = g.js.find((z) => z.i === i); if (q?.vivo && (!r.cand || r.cand.includes(i)) && !(p.equipe === 'inf' && q.equipe === 'inf') && s > max) { max = s; alvo = i; } }
    if (alvo < 0 && this.r() < 0.25) { const L = g.vivos().filter((q) => q !== p && !(p.equipe === 'inf' && q.equipe === 'inf') && (!r.cand || r.cand.includes(q.i))); if (L.length) alvo = this.r.pick(L).i; }
    if (alvo < 0 && !g.cfg.podePular && r.etapa === 'votacao') alvo = this.r.pick(g.vivos()).i;
    g.pede(p.id, { a: 'votar', i: alvo });
  }
}
