// Motor da partida. Quem manda é ele: o cliente só pede (andar, usar, votar) e recebe o que pode saber.
// Não depende de rede nem de tela: o servidor o usa nas salas e o navegador no treino offline.
import { Nav } from './nav.js';
import { mapa } from './maps/index.js';
import { criarRng } from './rng.js';
import { BASE, FUNCOES, SEM_HABILIDADE, SABOTAGENS, SAB_UNIVERSAIS, SEM_REUNIAO, SIMBOLOS, MINIJOGOS, MODOS } from './config.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const r2 = (v) => Math.round(v * 100) / 100;
const CICLO_DIA = 90, CICLO_NOITE = 45, CICLO_GRAV = 60, DUR_GRAV = 15;

export class Partida {
  // jogadores: [{id, nome, visual, bot}]; envia(id, msg) entrega uma mensagem particular
  constructor({ config, jogadores = [], semente = 1, envia = () => {}, lobby = false, treino = null }) {
    this.cfg = config; this.envia = envia; this.rng = criarRng(semente); this.treino = treino;
    this.t = 0; this.passo = 0; this.lobby = lobby; this.fase = lobby ? 'lobby' : 'revelacao'; this.faseAte = lobby ? Infinity : 6;
    this.modo = config.modo === 'aleatorio' ? this.rng.pick(MODOS.filter((m) => m !== 'aleatorio')) : config.modo;
    this.mapa = mapa(lobby ? 'lobby' : config.mapa); this.nav = new Nav(this.mapa);
    this.js = []; this.porId = new Map(); this.corpos = []; this.iscas = []; this.nc = 1;
    this.sab = {}; this.sabPronta = 20; this.sabUsos = 0; this.camuflado = 0; this.eventosVis = [];
    this.reuniao = null; this.reunioes = []; this.botaoLivre = config.esperaReuniao; this.fim = null; this.acesas = new Set(); this.coop = new Map();
    this.registro = []; this.sujo = true;
    for (const j of jogadores) this.entra(j);
    if (!lobby) { this.distribui(); this.daTarefas(); this.posiciona(); }
  }
  // ---------- jogadores ----------
  entra(d) {
    const i = this.js.length ? Math.max(...this.js.map((p) => p.i)) + 1 : 0;
    const p = { id: d.id, i, nome: d.nome, visual: d.visual, bot: !!d.bot, eid: this.novoEid(), x: this.mapa.inicio[0] + (this.rng() - 0.5) * 6, y: this.mapa.inicio[1] + (this.rng() - 0.5) * 3, dir: 1, cam: [], andando: false,
      vivo: true, fora: false, on: true, caiu: 0, ultimo: 0, equipe: 'ino', funcao: 'tripulante', copiada: null, tarefas: [], recMatar: 0, hab: { rec: 0, ate: 0, usos: Infinity }, bloqAte: 0, escudo: 0, forma: null, formaAte: 0, invisAte: 0, distorAte: 0,
      duto: null, dutoAte: 0, reunioes: this.cfg.reunioes, painel: null, hist: [], rastro: null, sujo: true, fazendo: null, est: { tarefas: 0, mortes: 0, sab: 0, consertos: 0, hab: 0, votosCertos: 0, votosErrados: 0, pulos: 0, reunioes: 0, reportes: 0 } };
    const c = this.nav.livrePerto(p.x, p.y); if (c && this.nav.bloqueia(Math.floor(p.x), Math.floor(p.y))) { p.x = c[0] + 0.5; p.y = c[1] + 0.5; }
    this.js.push(p); this.porId.set(p.id, p); this.sujo = true; return p;
  }
  sai(id) { // saguão: some; partida: conta como desconectado definitivo
    const p = this.porId.get(id); if (!p) return;
    if (this.lobby) { this.js = this.js.filter((q) => q !== p); this.porId.delete(id); this.sujo = true; } else this.abandona(p);
  }
  conexao(id, on) { const p = this.porId.get(id); if (!p || p.fora) return; p.on = on; p.caiu = on ? 0 : this.t; p.ultimo = this.t; if (on) p.sujo = true; else p.cam = []; this.sujo = true; }
  abandona(p) {
    if (p.fora) return;
    p.fora = true; p.on = false; p.vivo = false; p.cam = []; p.duto = null; this.sujo = true;
    this.anota('saiu', p.i); if (!this.lobby) this.confereVitoria(); if (this.reuniao) this.talvezEncerra();
  }
  novoEid() { let e; do e = 1 + this.rng.int(60000); while (this.js.some((p) => p.eid === e)); return e; }
  trocaEids() { for (const p of this.js) p.eid = this.novoEid(); }
  vivos(eq) { return this.js.filter((p) => p.vivo && !p.fora && (!eq || p.equipe === eq)); }
  anota(tipo, ...d) { this.registro.push([r2(this.t), tipo, ...d]); }
  todos(msg, f) { for (const p of this.js) if (!p.fora && !p.bot && (!f || f(p))) this.envia(p.id, msg); }

  // ---------- começo ----------
  distribui() {
    const js = this.rng.shuffle(this.js), c = this.cfg;
    const simples = SEM_REUNIAO.includes(this.modo);
    let ninf = this.modo === 'infeccao' ? 1 : Math.min(c.infiltrados, Math.max(1, Math.ceil(js.length / 2) - 1));
    if (this.treino?.funcao) { // treino: a pessoa escolhe a própria função
      const eu = js.find((p) => !p.bot), f = this.treino.funcao || 'tripulante';
      const eq = FUNCOES[f].eq === 'ambas' ? this.treino.equipe || 'ino' : FUNCOES[f].eq;
      js.splice(js.indexOf(eu), 1); if (eq === 'inf') js.unshift(eu); else js.push(eu);
      eu.fixa = f;
    }
    js.forEach((p, i) => { p.equipe = i < ninf ? 'inf' : 'ino'; p.funcao = i < ninf ? 'impostor' : 'tripulante'; });
    if (!simples) {
      const usados = {}; let copEq = null;
      for (const p of js) if (p.fixa) { p.funcao = p.fixa; usados[p.fixa] = 1; if (p.fixa === 'copiador') copEq = p.equipe; }
      for (const eq of ['inf', 'ino']) {
        const vagas = js.filter((p) => p.equipe === eq && !p.fixa);
        const sorte = [];
        for (const [f, x] of Object.entries(c.funcoes)) {
          const fe = FUNCOES[f].eq;
          if (!x.on || (fe !== eq && fe !== 'ambas')) continue;
          for (let k = 0; k < (c.repetirFuncoes ? x.max : 1); k++) if (this.rng() * 100 < x.ch) sorte.push([x.ch === 100 ? 0 : 1, this.rng(), f]);
        }
        sorte.sort((a, z) => a[0] - z[0] || a[1] - z[1]);
        // balanceamento: sobra pelo menos um terço de tripulantes comuns
        let max = eq === 'ino' && c.balancear ? Math.ceil(vagas.length * 0.67) : vagas.length;
        for (const [, , f] of sorte) {
          if (!vagas.length || max <= 0) break;
          if (usados[f] && !c.repetirFuncoes) continue;
          if (f === 'copiador') { if (copEq && copEq !== eq) continue; copEq = eq; } // nunca um Copiador de cada lado
          vagas.pop().funcao = f; usados[f] = 1; max--;
        }
      }
    }
    for (const p of this.js) this.preparaHab(p, p.funcao);
    this.existentes = [...new Set(this.js.map((p) => p.funcao))]; // o que o Copiador pode escolher
    for (const p of this.js) p.recMatar = Math.min(10, this.cfg.recargaMatar);
  }
  cfgHab(f) { return { ...FUNCOES[f], ...(this.cfg.funcoes[f] || {}) }; }
  preparaHab(p, f, copiada) {
    const d = this.cfgHab(f);
    p.hab = { rec: this.t + (copiada ? 0 : d.rec ? Math.min(10, d.rec) : 0), ate: 0, usos: copiada ? 1 : (d.usos ?? Infinity) };
  }
  habDe(p) { return p.funcao === 'copiador' ? p.copiada : p.funcao; }
  daTarefas() {
    const L = this.mapa.tarefas, comuns = this.rng.shuffle(L.filter((t) => t.cat === 'comum')), resto = L.filter((t) => t.cat !== 'comum');
    const n = Math.min(this.cfg.tarefas, L.length);
    for (const p of this.js) {
      const s = this.rng.shuffle(resto), l = [];
      if (n >= 3) l.push(...comuns.slice(0, 1));
      // garante uma visual quando há espaço, e mistura curtas e longas
      const vis = s.find((t) => t.visual); if (n >= 4 && vis) { l.push(vis); s.splice(s.indexOf(vis), 1); }
      while (l.length < n && s.length) l.push(s.shift());
      while (l.length < n) l.push(comuns[l.length % comuns.length]);
      p.tarefas = l.slice(0, n).map((t) => ({ id: t.id, passo: 0, tot: t.passos.length, sem: this.rng.int(1e6), feita: false }));
    }
  }
  posiciona() {
    const [cx, cy] = this.mapa.inicio, n = this.js.length;
    this.js.forEach((p, k) => {
      const a = (k / n) * Math.PI * 2; let x = cx + Math.cos(a) * 3.4, y = cy + Math.sin(a) * 2.2;
      const c = this.nav.livrePerto(x, y); if (Math.floor(x) !== c[0] || Math.floor(y) !== c[1]) { x = c[0] + 0.5; y = c[1] + 0.5; }
      p.x = x; p.y = y; p.cam = []; p.dir = x < cx ? 1 : -1; p.duto = null; p.painel = null; p.hist = []; p.fazendo = null;
    });
    this.salto = (this.salto || 0) + 1;
  }

  // ---------- relógio ----------
  tick(dt) {
    this.t += dt; this.passo++;
    const t = this.t;
    if (this.fase === 'fim') return;
    if (this.fase === 'revelacao' && t >= this.faseAte) { this.fase = 'jogo'; this.inicioJogo = t; this.botaoLivre = t + this.cfg.esperaReuniao; this.sabPronta = t + 10; for (const p of this.js) { p.recMatar = t + Math.min(10, this.cfg.recargaMatar); p.ultimo = t; if (p.hab.rec) p.hab.rec = t + Math.min(10, p.hab.rec || 0); } this.sujo = true; }
    if (this.fase === 'jogo' || this.fase === 'lobby') this.anda(dt);
    if (this.fase === 'reuniao') this.tickReuniao();
    if (this.fase === 'jogo') this.tickJogo(dt);
    if (!this.lobby) for (const p of this.js) {
      if (p.fora || p.bot) continue;
      if (!p.on && t - p.caiu > 60) this.abandona(p);
      else if (p.on && this.cfg.inatividade && p.vivo && this.fase === 'jogo') {
        const q = t - p.ultimo;
        if (q > 120) { this.envia(p.id, { t: 'aviso', k: 'inativoSaiu' }); this.abandona(p); }
        else if (q > 90 && !p.avisado) { p.avisado = true; this.envia(p.id, { t: 'aviso', k: 'inativo' }); }
      }
    }
  }
  velocidade(p) {
    let v = BASE.vel * (this.lobby ? 1 : this.cfg.velocidade);
    if (p.vivo && this.gravBaixa()) v *= 0.75;
    if (p.vivo && this.sab.oxigenio && p.equipe === 'ino') v *= 0.88;
    return v;
  }
  anda(dt) {
    for (const p of this.js) {
      if (p.fora || p.duto || p.painel) { p.andando = false; continue; }
      p.andando = this.nav.anda(p, this.velocidade(p) * dt, !p.vivo);
      if (this.passo % 5 === 0) { p.hist.push([this.t, p.x, p.y]); if (p.hist.length > 28) p.hist.shift(); }
    }
  }
  noite() {
    if (this.lobby || this.mapa.id !== 'condominio') return 0;
    const f = this.t % (CICLO_DIA + CICLO_NOITE); return f > CICLO_DIA ? 1 : 0;
  }
  gravBaixa() { return !this.lobby && this.mapa.id === 'estacao' && this.t % CICLO_GRAV > CICLO_GRAV - DUR_GRAV; }
  visao(p) {
    if (this.lobby || !p.vivo) return 99;
    let v = BASE.visao * (p.equipe === 'inf' ? this.cfg.visaoInf : this.cfg.visaoIno);
    const s = this.mapa.salaEm(p.x, p.y);
    if (this.cfg.noturno) v *= 0.7;
    if (p.equipe !== 'inf') {
      if (this.noite() && (!s || s.aberta)) v *= 0.75;
      if (this.sab.luz || this.sab.energia) v *= 0.35;
      else if (this.modo === 'blackout' && !(s && this.acesas.has(s.k))) v *= 0.42;
    }
    return v;
  }
  tickJogo(dt) {
    const t = this.t;
    for (const [k, s] of Object.entries(this.sab)) if (s.ate && t >= s.ate) {
      if (SABOTAGENS[k].critica) { this.termina('inf', 'critica'); return; }
      this.encerraSab(k);
    }
    if (this.camuflado && t >= this.camuflado) { this.camuflado = 0; this.trocaEids(); }
    for (const p of this.js) {
      if (p.formaAte && t >= p.formaAte) { p.formaAte = 0; p.forma = null; p.eid = this.novoEid(); p.sujo = true; }
      if (p.duto && p.dutoAte && t >= p.dutoAte) this.saiDuto(p);
      if (p.painel?.ate && t >= p.painel.ate) { p.painel = null; p.sujo = true; }
      if (p.rastro && t >= p.rastro.ate) { p.rastro = null; p.sujo = true; }
    }
    for (const c of this.corpos) if (c.some && t >= c.some) c.sumiu = true;
    if (this.corpos.some((c) => c.sumiu)) this.corpos = this.corpos.filter((c) => !c.sumiu);
    for (const i of this.iscas) { this.nav.anda(i, BASE.vel * this.cfg.velocidade * dt); i.andando = i.cam.length > 0; }
    this.iscas = this.iscas.filter((i) => t < i.ate);
    // cooperativas: o progresso anda com a soma de quem está segurando (sozinho também termina, mais devagar)
    const juntos = new Map();
    for (const p of this.js) if (p.fazendo?.coop && !this.sab.sobrecarga) { const l = juntos.get(p.fazendo.id) || []; l.push(p); juntos.set(p.fazendo.id, l); }
    for (const [id, l] of juntos) {
      const v = (this.coop.get(id) || 0) + dt * (l.length >= 2 ? l.length : 0.7);
      if (v >= 10) { this.coop.set(id, 0); for (const p of l) this.concluiPasso(p, p.tarefas.find((x) => x.id === id)); } else this.coop.set(id, v);
      if (this.passo % 6 === 0) for (const p of l) if (!p.bot) this.envia(p.id, { t: 'coop', n: l.length, v: Math.min(1, v / 10) });
    }
    if (this.passo % 20 === 0) this.confereRelogio();
  }
  limiteTempo() {
    const m = this.cfg.duracaoMax * 60;
    if (SEM_REUNIAO.includes(this.modo)) return (m || (this.modo === 'esconde' ? 240 : 180)) - (this.bonusTempo || 0);
    return m;
  }
  confereRelogio() {
    const L = this.limiteTempo(); if (!L) return;
    if (this.t - this.inicioJogo >= L) this.termina(SEM_REUNIAO.includes(this.modo) ? 'ino' : 'inf', 'tempo');
  }

  // ---------- vitória ----------
  progresso() { // só conta tarefa de inocente que ainda participa
    let f = 0, n = 0;
    for (const p of this.js) {
      if (p.equipe !== 'ino' || p.fora || (!p.vivo && !this.cfg.tarefasMortos)) continue;
      for (const x of p.tarefas) { n += x.tot; f += x.passo; }
    }
    return n ? f / n : 0;
  }
  confereVitoria() {
    if (this.fim || this.fase === 'fim' || this.lobby) return;
    const inf = this.vivos('inf').length, ino = this.vivos('ino').length;
    if (this.treino?.livre) return;
    if (!inf) return this.termina('ino', this.js.some((p) => p.equipe === 'inf' && !p.fora) ? 'expulsos' : 'desistencia');
    if (this.progresso() >= 1 && ino > 0) return this.termina('ino', 'tarefas');
    if (SEM_REUNIAO.includes(this.modo) ? ino === 0 : inf >= ino) return this.termina('inf', this.modo === 'infeccao' ? 'infeccao' : 'maioria');
  }
  termina(equipe, motivo) {
    if (this.fim) return;
    this.fim = { equipe, motivo, dur: Math.round(this.t - (this.inicioJogo || 0)), modo: this.modo, mapa: this.mapa.id,
      js: this.js.map((p) => ({ i: p.i, nome: p.nome, visual: p.visual, equipe: p.equipe, funcao: p.funcao, copiada: p.copiada, vivo: p.vivo, fora: p.fora, bot: p.bot, venceu: !p.fora && p.equipe === equipe, tarefas: p.tarefas.filter((x) => x.feita).length, est: p.est })), reunioes: this.reunioes };
    this.fase = 'fim'; this.reuniao = null; this.sujo = true; this.anota('fim', equipe, motivo);
  }

  // ---------- pedidos do jogador ----------
  pede(id, m) {
    const p = this.porId.get(id); if (!p || p.fora) return;
    p.ultimo = this.t; p.avisado = false;
    const f = this['q_' + m.a]; if (typeof f === 'function') return f.call(this, p, m);
  }
  q_andar(p, m) {
    if (this.fase !== 'jogo' && this.fase !== 'lobby') return;
    if (!Number.isFinite(m.x) || !Number.isFinite(m.y) || p.duto) return;
    if (p.painel) { p.painel = null; p.sujo = true; }
    p.fazendo = null;
    const x = Math.min(this.mapa.w - 0.5, Math.max(0.5, m.x)), y = Math.min(this.mapa.h - 0.5, Math.max(0.5, m.y));
    p.cam = p.vivo ? this.nav.caminho(p.x, p.y, x, y) : [[x, y]];
  }
  q_parar(p) { p.cam = []; }
  alvoDe(p, m) { // alvo por entidade à vista (e) ou por índice da lista (i)
    if (Number.isInteger(m.e)) { const q = this.js.find((z) => z.eid === m.e); return q && this.enxerga(p, q) ? q : null; }
    if (Number.isInteger(m.i)) return this.js.find((q) => q.i === m.i) || null;
    return null;
  }
  perto(p, pt, d = BASE.alcanceUsar) { return Math.hypot(p.x - pt[0], p.y - pt[1]) <= d; }
  q_matar(p, m) {
    if (this.fase !== 'jogo' || p.equipe !== 'inf' || !p.vivo || p.duto || this.t < p.recMatar) return;
    const q = this.alvoDe(p, { e: m.e }); if (!q || q === p || !q.vivo || q.fora || q.duto || q.equipe === 'inf') return;
    if (dist(p, q) > BASE.alcanceMatar[this.cfg.distanciaMatar] + 0.35 || !this.nav.ve(p.x, p.y, q.x, q.y)) return;
    const rec = this.cfg.recargaMatar * (SEM_REUNIAO.includes(this.modo) ? 0.4 : 1);
    if (p.invisAte > this.t) { p.invisAte = 0; p.sujo = true; }
    if (q.escudo > this.t) {
      q.escudo = 0; p.recMatar = this.t + rec / 2; p.sujo = true; this.envia(p.id, { t: 'aviso', k: 'protegido' });
      if (q.escudoDe) { const d = this.js.find((z) => z.i === q.escudoDe.i); if (d) { d.est.hab++; this.envia(d.id, { t: 'aviso', k: 'protecaoUsada' }); } }
      return;
    }
    p.recMatar = this.t + rec; p.est.mortes++; p.x = q.x; p.y = q.y; p.cam = []; p.sujo = true; this.anota('matou', p.i, q.i, r2(q.x), r2(q.y));
    if (this.modo === 'infeccao') { q.equipe = 'inf'; q.funcao = 'impostor'; q.infectado = true; q.recMatar = this.t + 5; q.fazendo = null; q.cam = []; this.envia(q.id, { t: 'aviso', k: 'infectado' }); this.sujo = true; for (const z of this.js) z.sujo = true; }
    else {
      this.elimina(q);
      if (this.modo !== 'esconde') {
        const c = { n: this.nc++, i: q.i, x: q.x, y: q.y, t: this.t, por: p.i, viu: this.vivos().filter((z) => z !== p && z !== q && dist(z, q) < 5).length };
        if (this.habDe(p) === 'vibora' && p.hab.usos > 0 && !(p.bloqAte > this.t)) { c.some = this.t + this.cfgHab('vibora').dur; c.ini = this.t; if (p.funcao === 'copiador') p.hab.usos--; p.est.hab++; }
        this.corpos.push(c);
      }
      if (this.habDe(q) === 'barulhento' && q.bloqAte < this.t) { this.todos({ t: 'alerta', x: r2(q.x), y: r2(q.y), dur: this.cfgHab('barulhento').dur }, (z) => z.vivo); q.est.hab++; }
      this.envia(q.id, { t: 'morto', por: this.modo === 'misterio' ? -1 : p.i });
    }
    this.confereVitoria();
  }
  elimina(q) {
    q.vivo = false; q.cam = []; q.painel = null; q.fazendo = null; q.forma = null; q.formaAte = 0; q.invisAte = 0; q.duto = null;
    for (const z of this.js) if (!z.vivo) z.sujo = true; // só os eliminados ficam sabendo; avisar todo mundo entregaria a hora da eliminação
    const h = this.habDe(q); if (h && FUNCOES[h].morto) q.hab.rec = this.t + 5;
  }
  q_reportar(p, m) {
    if (this.fase !== 'jogo' || !p.vivo || p.duto || SEM_REUNIAO.includes(this.modo)) return;
    const c = this.corpos.find((z) => z.n === m.n); if (!c || dist(p, c) > BASE.alcanceReportar || !this.nav.ve(p.x, p.y, c.x, c.y)) return;
    p.est.reportes++; this.abreReuniao(p, c);
  }
  q_botao(p) {
    if (this.fase !== 'jogo' || !p.vivo || p.duto || p.reunioes <= 0 || SEM_REUNIAO.includes(this.modo) || !this.perto(p, this.mapa.botao, 2.6)) return;
    if (this.t < this.botaoLivre) return this.envia(p.id, { t: 'aviso', k: 'botaoEspera' });
    if (Object.keys(this.sab).some((k) => SABOTAGENS[k].critica || k === 'energia')) return this.envia(p.id, { t: 'aviso', k: 'botaoSab' });
    p.reunioes--; p.est.reunioes++; this.abreReuniao(p, null);
  }

  // ---------- tarefas ----------
  tarefa(p, id) { return p.tarefas.find((x) => x.id === id); }
  defTarefa(id) { return this.mapa.tarefas.find((x) => x.id === id); }
  q_tarefa(p, m) { // abrir o minijogo
    if (this.fase !== 'jogo' || p.duto || (!p.vivo && !this.cfg.tarefasMortos)) return;
    const x = this.tarefa(p, m.id), d = this.defTarefa(m.id); if (!x || x.feita) return;
    if (this.sab.sobrecarga) return this.envia(p.id, { t: 'aviso', k: 'sobrecarga' });
    const ps = d.passos[x.passo]; if (!this.perto(p, [ps[1], ps[2]])) return;
    p.cam = []; p.fazendo = { id: x.id, em: this.t, coop: ps[0] === 'coop', jogo: ps[0] };
    if (d.visual && this.cfg.tarefasVisuais && p.vivo && p.equipe === 'ino') p.fazendo.vis = d.visual; // infiltrado nunca mostra a animação
    this.envia(p.id, { t: 'minijogo', id: x.id, jogo: ps[0], sem: x.sem + x.passo * 977, dif: this.cfg.dificuldade });
  }
  q_largar(p) { p.fazendo = null; }
  q_feita(p, m) {
    const z = p.fazendo; if (this.fase !== 'jogo' || !z || z.id !== m.id || z.coop || this.sab.sobrecarga) return;
    const x = this.tarefa(p, m.id), ps = this.defTarefa(m.id).passos[x.passo];
    if (!this.perto(p, [ps[1], ps[2]]) || this.t - z.em < MINIJOGOS[z.jogo] * 0.9) return this.envia(p.id, { t: 'aviso', k: 'tarefaRecusada' });
    this.concluiPasso(p, x);
  }
  concluiPasso(p, x) {
    if (!x || x.feita) { p.fazendo = null; return; }
    const d = this.defTarefa(x.id), sala = this.mapa.salaEm(d.passos[x.passo][1], d.passos[x.passo][2]);
    const vis = p.fazendo?.vis; p.fazendo = null; x.passo++; x.feita = x.passo >= x.tot; p.sujo = true;
    if (vis) this.visual(vis, p.i, 3);
    this.envia(p.id, { t: 'tarefaOk', id: x.id, feita: x.feita });
    if (p.equipe !== 'ino') return; // tarefa falsa: não conta
    if (x.feita) p.est.tarefas++;
    if (this.modo === 'blackout' && sala) { this.acesas.add(sala.k); this.sujo = true; }
    if (x.feita && SEM_REUNIAO.includes(this.modo)) this.bonusTempo = (this.bonusTempo || 0) + 4;
    if (this.cfg.barra === 'instante') this.sujo = true;
    this.confereVitoria();
  }
  visual(v, i, dur) { this.eventosVis.push({ v, i, ate: this.t + dur }); }

  // ---------- sabotagens ----------
  listaSab() { return [...SAB_UNIVERSAIS, this.mapa.tema_sab].filter((k) => this.cfg.sabotagens[k].on); }
  q_sabotar(p, m) {
    if (this.fase !== 'jogo' || p.equipe !== 'inf' || (!p.vivo && !this.cfg.sabMortos) || this.t < this.sabPronta || !this.listaSab().includes(m.k)) return;
    if (this.modo === 'infeccao' || this.sab[m.k]) return;
    const grande = (k) => SABOTAGENS[k].fim === 'reparo';
    if (!this.cfg.sabSimultaneas && grande(m.k) && Object.keys(this.sab).some(grande)) return;
    const d = SABOTAGENS[m.k], s = { em: this.t, ok: [] }; const dur = this.cfg.sabotagens[m.k].dur;
    if (m.k === 'portas') {
      const sala = this.mapa.salas.find((z) => z.k === m.sala && z.portas?.length); if (!sala) return;
      s.sala = sala.k; this.nav.fechadas.add(sala.k);
      for (const q of this.js) if (q.vivo && this.nav.bloqueia(Math.floor(q.x), Math.floor(q.y))) { const c = this.nav.livrePerto(q.x, q.y); q.x = c[0] + 0.5; q.y = c[1] + 0.5; q.cam = []; }
    }
    if (dur) s.ate = this.t + dur;
    if (d.fim === 'reparo') s.precisa = m.k === 'critica' || m.k === 'oxigenio' || m.k === 'energia' ? 2 : 1;
    if (['monitor', 'energia'].includes(m.k)) for (const q of this.js) if (q.painel) { q.painel = null; q.sujo = true; }
    if (m.k === 'sobrecarga') for (const q of this.js) if (q.fazendo) { q.fazendo = null; this.envia(q.id, { t: 'fechaMini' }); }
    this.sab[m.k] = s; this.sabPronta = this.t + this.cfg.sabRecarga; p.est.sab++; this.sujo = true; for (const q of this.js) q.sujo = true; this.anota('sabotou', p.i, m.k);
  }
  encerraSab(k) { const s = this.sab[k]; if (!s) return; if (k === 'portas') this.nav.fechadas.delete(s.sala); delete this.sab[k]; this.sabPronta = Math.max(this.sabPronta, this.t + 10); this.sujo = true; for (const q of this.js) q.sujo = true; }
  pontosReparo(k) { return this.mapa.reparos[k === this.mapa.tema_sab ? 'tema' : k] || []; }
  q_reparar(p, m) {
    const s = this.sab[m.k]; if (this.fase !== 'jogo' || !s || !p.vivo || SABOTAGENS[m.k].fim !== 'reparo') return;
    const pt = this.pontosReparo(m.k)[m.n]; if (!pt || s.ok.includes(m.n) || !this.perto(p, pt)) return;
    p.cam = []; p.fazendo = { rep: m.k, n: m.n, em: this.t };
    this.envia(p.id, { t: 'minijogo', rep: m.k, n: m.n, jogo: ['luz', 'com', 'critica'].includes(m.k) ? m.k : 'tema', sem: this.rng.int(1e6), dif: this.cfg.sabDificuldade });
  }
  q_reparou(p, m) {
    const z = p.fazendo, s = this.sab[m.k]; if (!z || z.rep !== m.k || z.n !== m.n || !s) return;
    const jogo = ['luz', 'com', 'critica'].includes(m.k) ? m.k : 'tema';
    if (!this.perto(p, this.pontosReparo(m.k)[m.n]) || this.t - z.em < MINIJOGOS[jogo] * 0.9) return;
    p.fazendo = null; (s.quem ||= {})[m.n] ||= []; if (!s.quem[m.n].includes(p.i)) s.quem[m.n].push(p.i);
    // com 2 participantes exigidos, cada painel precisa de duas pessoas (cai para 1 se só restar uma viva)
    if (s.quem[m.n].length < Math.min(this.cfg.sabParticipantes, this.vivos().length)) { this.envia(p.id, { t: 'aviso', k: 'maisUm' }); return; }
    if (!s.ok.includes(m.n)) s.ok.push(m.n); p.est.consertos++; this.sujo = true; for (const q of this.js) q.sujo = true;
    if (s.ok.length >= s.precisa) { this.encerraSab(m.k); this.anota('consertou', p.i, m.k); }
  }

  // ---------- dutos, painéis, teleporte ----------
  podeDuto(p) { return p.vivo && (p.equipe === 'inf' ? !SEM_REUNIAO.includes(this.modo) : this.habDe(p) === 'engenheiro'); }
  dutoPerto(p) { for (let g = 0; g < this.mapa.dutos.length; g++) for (let n = 0; n < this.mapa.dutos[g].length; n++) if (this.perto(p, this.mapa.dutos[g][n], 1.3)) return [g, n]; return null; }
  q_duto(p, m) {
    if (this.fase !== 'jogo' || !this.podeDuto(p)) return;
    if (p.duto) {
      if (Number.isInteger(m.n)) { const g = this.mapa.dutos[p.duto[0]]; if (!g[m.n]) return; p.duto = [p.duto[0], m.n]; [p.x, p.y] = g[m.n]; p.sujo = true; } else this.saiDuto(p);
      return;
    }
    const d = this.dutoPerto(p); if (!d) return;
    if (p.equipe !== 'inf' && !this.gasta(p, 'engenheiro')) return;
    p.duto = d; [p.x, p.y] = this.mapa.dutos[d[0]][d[1]]; p.cam = []; p.fazendo = null; p.sujo = true;
    p.dutoAte = p.equipe === 'inf' ? 0 : this.t + this.cfgHab('engenheiro').dur;
    this.anota('duto', p.i);
  }
  saiDuto(p) { p.duto = null; p.dutoAte = 0; const c = this.nav.assenta(p.x, p.y); [p.x, p.y] = c; p.sujo = true; }
  q_painel(p, m) {
    if (this.fase !== 'jogo' || !p.vivo || p.duto) return;
    if (m.k === null) { p.painel = null; p.sujo = true; return; }
    if (this.sab.monitor || this.sab.energia) return this.envia(p.id, { t: 'aviso', k: 'semMonitor' });
    if (p.painel && p.painel.k === m.k) { if (m.k === 'cameras' && this.mapa.cameras[m.n]) { p.painel.n = m.n; p.sujo = true; } return; }
    const pt = this.mapa.paineis[m.k]; if (!pt) return;
    let ate = 0;
    if (!this.perto(p, pt)) { // de longe, só com a função
      const f = m.k === 'vitais' ? 'cientista' : m.k === 'cameras' ? 'seguranca' : null;
      if (!f || this.habDe(p) !== f || !this.gasta(p, f)) return;
      ate = this.t + this.cfgHab(f).dur;
    }
    p.painel = { k: m.k, n: 0, ate }; p.cam = []; p.sujo = true;
  }

  // ---------- habilidades ----------
  podeHab(p, f) {
    if (this.habDe(p) !== f || SEM_REUNIAO.includes(this.modo)) return false;
    if (p.bloqAte > this.t) { this.envia(p.id, { t: 'aviso', k: 'bloqueado' }); return false; }
    return p.hab.usos > 0 && this.t >= p.hab.rec && !!FUNCOES[f].morto === !p.vivo;
  }
  gasta(p, f) {
    if (!this.podeHab(p, f)) return false;
    const d = this.cfgHab(f); p.hab.rec = this.t + (d.rec || 0) + (d.dur && f !== 'anjo' ? d.dur : 0); p.hab.ate = d.dur ? this.t + d.dur : 0; p.hab.usos--; p.est.hab++; p.sujo = true; this.anota('hab', p.i, f); return true;
  }
  q_copiar(p, m) { // regras 1–12 do Copiador (README, "Copiador")
    if (p.funcao !== 'copiador' || p.copiada || !this.copiaveis().includes(m.f)) return;
    p.copiada = m.f; this.preparaHab(p, m.f, true); p.sujo = true; this.anota('copiou', p.i, m.f);
  }
  copiaveis() { return this.existentes.filter((f) => !SEM_HABILIDADE.includes(f)); }
  q_hab(p, m) {
    const f = this.habDe(p); if (!f || this.fase !== 'jogo' || p.duto || !this.podeHab(p, f)) return;
    const h = this['h_' + f]; if (h) h.call(this, p, m);
  }
  alvoLista(p, m) { const q = this.js.find((z) => z.i === m.i); return q && q !== p && !q.fora ? q : null; }
  alvoPerto(p, m) { const q = this.alvoDe(p, { e: m.e }); return q && q !== p && q.vivo && !q.fora && dist(p, q) <= 2.6 ? q : null; }
  h_anjo(p, m) { const q = this.alvoLista(p, m); if (q?.vivo && this.gasta(p, 'anjo')) { q.escudo = this.t + this.cfgHab('anjo').dur; q.escudoDe = p; } }
  h_medico(p, m) { const q = this.alvoPerto(p, m); if (q && this.gasta(p, 'medico')) { q.escudo = this.t + this.cfgHab('medico').dur; q.escudoDe = p; this.envia(p.id, { t: 'aviso', k: 'escudoDado' }); } }
  h_rastreador(p, m) { const q = this.alvoLista(p, m); if (q?.vivo && this.gasta(p, 'rastreador')) p.rastro = { i: q.i, ate: this.t + this.cfgHab('rastreador').dur }; }
  h_influenciador(p, m) { const q = this.alvoLista(p, m); if (q?.vivo && SIMBOLOS.includes(m.s) && this.gasta(p, 'influenciador')) this.envia(q.id, { t: 'simbolo', s: m.s }); }
  h_revelador(p, m) { const q = this.alvoPerto(p, m); if (q && this.gasta(p, 'revelador')) this.envia(p.id, { t: 'revelou', i: q.i, eq: q.equipe }); }
  h_analista(p) { if (this.gasta(p, 'analista')) this.envia(p.id, { t: 'analise', n: this.vivos('inf').length }); }
  h_detetive(p, m) {
    const c = this.corpos.find((z) => z.n === m.n); if (!c || dist(p, c) > BASE.alcanceReportar || !this.gasta(p, 'detetive')) return;
    const k = this.js.find((z) => z.i === c.por), h = k.hist.find((z) => z[0] > c.t + 1.5);
    let rumo = null; if (h) { const a = Math.atan2(h[2] - c.y, h[1] - c.x); if (Math.hypot(h[2] - c.y, h[1] - c.x) > 0.8) rumo = (Math.round(a / (Math.PI / 4)) + 8) % 8; }
    if (c.rumo === undefined) c.rumo = rumo;
    this.envia(p.id, { t: 'pericia', seg: Math.round(this.t - c.t), rumo: c.rumo, perto: c.viu });
  }
  h_metamorfo(p, m) { const q = this.alvoLista(p, m); if (q && this.gasta(p, 'metamorfo')) { p.forma = q.i; p.formaAte = this.t + this.cfgHab('metamorfo').dur; p.eid = this.novoEid(); } }
  h_fantasma(p) { if (this.gasta(p, 'fantasma')) p.invisAte = this.t + this.cfgHab('fantasma').dur; }
  h_ilusionista(p) {
    if (!this.gasta(p, 'ilusionista')) return;
    const i = { eid: this.novoEid(), dono: p, x: p.x, y: p.y, dir: p.dir, cam: [], ate: this.t + this.cfgHab('ilusionista').dur };
    const a = this.rng() * Math.PI * 2; i.cam = this.nav.caminho(p.x, p.y, p.x + Math.cos(a) * 9, p.y + Math.sin(a) * 9); this.iscas.push(i);
  }
  h_hacker(p, m) { const q = this.alvoLista(p, m); if (q && this.gasta(p, 'hacker')) { q.bloqAte = this.t + this.cfgHab('hacker').dur; q.sujo = true; if (q.painel?.ate) q.painel = null; } }
  h_teletransportador(p, m) {
    const L = this.mapa.teleportes; if (!L.some((z) => this.perto(p, z)) || !L[m.n] || this.perto(p, L[m.n])) return;
    if (this.gasta(p, 'teletransportador')) { [p.x, p.y] = L[m.n]; p.cam = []; p.salto = (p.salto || 0) + 1; }
  }
  h_camuflador(p) { if (this.gasta(p, 'camuflador')) { this.camuflado = this.t + this.cfgHab('camuflador').dur; this.trocaEids(); } }
  h_cronomante(p) {
    const h = p.hist.find((z) => z[0] >= this.t - 5.05); if (!h || !this.gasta(p, 'cronomante')) return;
    p.x = h[1]; p.y = h[2]; p.cam = []; p.hist = []; p.salto = (p.salto || 0) + 1;
    if (this.nav.bloqueia(Math.floor(p.x), Math.floor(p.y))) { const c = this.nav.livrePerto(p.x, p.y); p.x = c[0] + 0.5; p.y = c[1] + 0.5; }
  }
  h_distorcedor(p) { if (this.gasta(p, 'distorcedor')) for (const q of this.vivos()) if (q !== p && dist(p, q) < 6.5) { q.distorAte = this.t + this.cfgHab('distorcedor').dur; q.sujo = true; } }

  // ---------- reunião e votação ----------
  abreReuniao(p, corpo) {
    for (const k of Object.keys(this.sab)) if (SABOTAGENS[k].critica || SABOTAGENS[k].fim === 'tempo') this.encerraSab(k);
    for (const q of this.js) { q.painel = null; if (q.fazendo) this.envia(q.id, { t: 'fechaMini' }); q.fazendo = null; q.duto = null; q.dutoAte = 0; q.forma = null; q.formaAte = 0; q.invisAte = 0; q.distorAte = 0; q.rastro = null; q.escudo = 0; q.sujo = true; }
    this.camuflado = 0; this.iscas = []; this.eventosVis = [];
    const mortos = this.corpos.map((c) => c.i); this.corpos = []; this.trocaEids(); this.posiciona();
    this.fase = 'reuniao';
    this.reuniao = { n: this.reunioes.length + 1, por: p.i, corpo: corpo ? corpo.i : null, sala: corpo ? this.mapa.salaEm(corpo.x, corpo.y)?.id ?? null : null, mortos, etapa: 'discussao', ate: this.t + 3 + this.cfg.discussao, votos: new Map(), duplo: null, cand: null };
    if (!this.cfg.discussao) this.reuniao.ate = this.t + 3;
    this.anota('reuniao', p.i, corpo ? corpo.i : -1); this.sujo = true;
  }
  etapa(e, dur, cand) { const r = this.reuniao; r.etapa = e; r.ate = this.t + dur; if (cand) { r.cand = cand; r.votos = new Map(); } this.sujo = true; }
  votando() { return this.reuniao && ['votacao', 'turno2', 'decisao'].includes(this.reuniao.etapa); }
  q_votar(p, m) {
    const r = this.reuniao; if (!this.votando() || !p.vivo) return;
    if (r.votos.has(p.i) && !this.cfg.votosEditaveis) return;
    if (m.i === -1) { if (!this.cfg.podePular && r.etapa === 'votacao') return; }
    else { const q = this.js.find((z) => z.i === m.i); if (!q || !q.vivo || q.fora || (r.cand && !r.cand.includes(m.i))) return; }
    r.votos.set(p.i, m.i); this.sujo = true; this.talvezEncerra();
  }
  q_duplo(p) { // Prefeito: um voto duplo por partida
    if (!this.votando() || !p.vivo || this.reuniao.duplo === p.i || this.habDe(p) !== 'prefeito' || !this.gastaReuniao(p)) return;
    (this.reuniao.duplos ||= new Set()).add(p.i); p.sujo = true;
  }
  gastaReuniao(p) { if (p.bloqAte > this.t) { this.envia(p.id, { t: 'aviso', k: 'bloqueado' }); return false; } if (p.hab.usos <= 0) return false; p.hab.usos--; p.est.hab++; p.sujo = true; return true; }
  juizPronto(p) { // inocente: tarefas feitas; Copiador infiltrado (tarefas falsas): a partir da 2ª reunião
    if (p.equipe === 'inf') return this.reunioes.length >= 1;
    return p.tarefas.filter((x) => x.feita).length >= Math.min(this.cfg.funcoes.juiz.tarefas, p.tarefas.length);
  }
  q_julgar(p, m) {
    if (!this.votando() || !p.vivo || this.habDe(p) !== 'juiz' || !this.juizPronto(p)) return;
    const q = this.js.find((z) => z.i === m.i); if (!q || q === p || !q.vivo || !this.gastaReuniao(p)) return;
    this.resolve(q.equipe === 'inf' ? q : p, { juiz: true });
  }
  talvezEncerra() {
    if (!this.votando()) return;
    const f = this.vivos().filter((p) => p.on && !this.reuniao.votos.has(p.i));
    if (!f.length) this.reuniao.ate = Math.min(this.reuniao.ate, this.t + 1);
  }
  tickReuniao() {
    const r = this.reuniao; if (!r || this.t < r.ate) return;
    if (r.etapa === 'discussao') return this.etapa('votacao', this.cfg.votacao);
    if (r.etapa === 'defesa') return this.etapa('decisao', 20, [r.acusado]);
    if (r.etapa === 'resultado') return this.fechaReuniao();
    this.apura();
  }
  apura() {
    const r = this.reuniao, soma = new Map(); let total = 0;
    for (const p of this.vivos()) {
      const v = r.votos.get(p.i), peso = r.duplos?.has(p.i) ? 2 : 1;
      if (v === undefined) continue;
      total += peso; soma.set(v, (soma.get(v) || 0) + peso);
    }
    const aptos = this.vivos().length, ord = [...soma].sort((a, z) => z[1] - a[1]);
    r.apurado = { soma: ord, votos: [...r.votos], duplos: [...(r.duplos || [])] };
    if (r.etapa === 'decisao') { const sim = soma.get(r.acusado) || 0, nao = soma.get(-1) || 0; return this.resolve(sim > nao ? this.js.find((q) => q.i === r.acusado) : null, {}); }
    const [a, z] = ord; let alvo = null, empate = false;
    if (a) { empate = !!z && z[1] === a[1]; if (!empate && a[0] !== -1 && (this.cfg.maioria === 'simples' || a[1] > aptos / 2)) alvo = this.js.find((q) => q.i === a[0]); }
    if (empate && this.cfg.segundoTurno && r.etapa === 'votacao') {
      const c = ord.filter((o) => o[1] === a[1] && o[0] !== -1).map((o) => o[0]);
      if (c.length >= 2) { this.contaVotos(); return this.etapa('turno2', Math.max(15, Math.round(this.cfg.votacao / 2)), c); }
    }
    if (alvo && this.cfg.defesa) { r.acusado = alvo.i; return this.etapa('defesa', this.cfg.tempoDefesa); }
    this.resolve(alvo, { empate });
  }
  contaVotos() { for (const [i, v] of this.reuniao.votos) { const p = this.js.find((q) => q.i === i); if (!p) continue; if (v === -1) p.est.pulos++; else { const q = this.js.find((z) => z.i === v); if (q?.equipe === 'inf') p.est.votosCertos++; else p.est.votosErrados++; } } }
  resolve(alvo, { empate = false, juiz = false }) {
    const r = this.reuniao, c = this.cfg; this.contaVotos();
    if (alvo) { this.elimina(alvo); alvo.expulso = true; this.anota('expulso', alvo.i); }
    const mist = this.modo === 'misterio';
    r.resultado = { i: c.confirmaExpulsao || juiz ? alvo?.i ?? -1 : alvo ? alvo.i : -1, empate, juiz, equipe: alvo && c.confirmaExpulsao && c.confirmaEquipe && !mist ? alvo.equipe : null, funcao: alvo && c.confirmaExpulsao && c.confirmaFuncao && !mist ? alvo.funcao : null, restam: alvo && c.confirmaExpulsao && c.confirmaEquipe && !mist ? this.vivos('inf').length : null };
    this.reunioes.push({ n: r.n, por: r.por, corpo: r.corpo, expulso: alvo?.i ?? -1, juiz, votos: c.votosAnonimos ? null : (r.apurado?.votos || []), soma: r.apurado?.soma || [] });
    this.etapa('resultado', 8);
  }
  fechaReuniao() {
    this.reuniao = null; this.fase = 'jogo'; const t = this.t; this.botaoLivre = t + this.cfg.esperaReuniao; this.sabPronta = Math.max(this.sabPronta, t + 10);
    for (const p of this.js) { p.recMatar = t + this.cfg.recargaMatar; p.ultimo = t; const h = this.habDe(p); if (h && this.cfgHab(h).rec) p.hab.rec = Math.max(p.hab.rec, t + Math.min(10, this.cfgHab(h).rec)); p.sujo = true; }
    this.sujo = true; this.confereVitoria();
  }
  canalChat(id) { // quem pode falar, e para quem
    const p = this.porId.get(id); if (!p || p.fora) return null;
    if (this.fase === 'lobby' || this.fase === 'fim') return 'todos';
    if (!p.vivo) return this.cfg.chatMortos ? 'mortos' : null;
    if (this.fase !== 'reuniao') return null;
    const r = this.reuniao; if (r.etapa === 'defesa') return p.i === r.acusado ? 'todos' : null;
    return 'todos';
  }

  // ---------- o que cada um vê ----------
  enxerga(p, q) { // q visível para p?
    if (q.fora || q.duto) return false;
    if (p === q) return true;
    if (!q.vivo) return !p.vivo && !this.lobby;
    if (!p.vivo || this.lobby) return true;
    if (q.invisAte > this.t && p.equipe !== 'inf') return false;
    return dist(p, q) <= this.visao(p) && this.nav.ve(p.x, p.y, q.x, q.y);
  }
  cumplice(p, q) { // no Mistério os infiltrados só se reconhecem à vista: ninguém sabe quantos são
    if (p.equipe !== 'inf' || q.equipe !== 'inf') return false;
    if (this.modo !== 'misterio' || p === q) return true;
    return !!p.conhece?.has(q.i);
  }
  ent(q, p) {
    const camu = this.camuflado > this.t && !p?.semCamu;
    const f = (q.andando ? 1 : 0) | (q.dir > 0 ? 2 : 0) | (q.vivo ? 0 : 4) | (q.invisAte > this.t ? 8 : 0) | (q.on || q.bot ? 0 : 16);
    return [q.eid, camu && q.vivo ? -1 : q.forma ?? q.i, r2(q.x), r2(q.y), f];
  }
  quadro(id) { // posições, ~10 por segundo
    const p = this.porId.get(id); return p && !p.fora ? this.quadroDe(p) : null;
  }
  quadroDe(p) {
    const L = [];
    for (const q of this.js) if (q !== p && this.enxerga(p, q)) {
      L.push(this.ent(q, p));
      if (this.modo === 'misterio' && p.equipe === 'inf' && q.equipe === 'inf' && !(p.conhece ||= new Set()).has(q.i)) { p.conhece.add(q.i); p.sujo = true; }
    }
    for (const i of this.iscas) if (i.dono === p || !p.vivo || (dist(p, i) <= this.visao(p) && this.nav.ve(p.x, p.y, i.x, i.y))) L.push([i.eid, this.camuflado > this.t ? -1 : i.dono.i, r2(i.x), r2(i.y), (i.andando ? 1 : 0) | (i.dir > 0 ? 2 : 0)]);
    const ve = (c) => !p.vivo || (dist(p, c) <= this.visao(p) && this.nav.ve(p.x, p.y, c.x, c.y));
    const m = { t: 'q', r: r2(this.t), eu: [...this.ent(p, p), p.salto || 0, this.salto || 0], j: L, v: r2(Math.min(99, this.visao(p))) };
    const c = this.corpos.filter(ve).map((z) => [z.n, z.i, r2(z.x), r2(z.y), z.some ? r2(Math.max(0, (z.some - this.t) / (z.some - z.ini))) : 1]); if (c.length) m.c = c;
    this.eventosVis = this.eventosVis.filter((z) => z.ate > this.t);
    const vis = [...this.eventosVis.map((z) => z.v), ...this.js.filter((q) => q.fazendo?.vis && q !== p && this.enxerga(p, q)).map((q) => q.fazendo.vis)]; if (vis.length) m.vis = vis;
    if (p.painel?.k === 'cameras') { const k = this.mapa.cameras[p.painel.n]; m.cam = this.js.filter((q) => q.vivo && !q.fora && !q.duto && !(q.invisAte > this.t) && Math.hypot(q.x - k.x, q.y - k.y) <= k.r).map((q) => this.ent(q)); m.camc = this.corpos.filter((q) => Math.hypot(q.x - k.x, q.y - k.y) <= k.r).map((z) => [z.n, z.i, r2(z.x), r2(z.y), 1]); }
    if (p.painel?.k === 'vitais') m.vit = this.js.map((q) => [q.i, q.fora ? 2 : q.vivo ? 0 : 1]);
    if (p.painel?.k === 'ocupacao') { const o = {}; for (const q of this.vivos()) { if (q.duto) continue; const s = this.mapa.salaEm(q.x, q.y); if (s) o[s.id] = (o[s.id] || 0) + 1; } m.ocu = o; }
    if (p.rastro && !this.sab.interferencia) { const q = this.js.find((z) => z.i === p.rastro.i); if (q) m.ras = [q.i, r2(q.x), r2(q.y)]; }
    return m;
  }
  // Plateia: vê tudo o que é público, nada de funções. Só enxerga o que um eliminado enxergaria, sem os fantasmas.
  quadroPlateia() { return { t: 'q', r: r2(this.t), j: this.js.filter((q) => !q.fora && q.vivo && !q.duto && !(q.invisAte > this.t)).map((q) => this.ent(q)), c: this.corpos.map((z) => [z.n, z.i, r2(z.x), r2(z.y), 1]), v: 99 }; }
  publico(p) { // comum a todos; "vivo" de quem morreu só aparece quando se torna público
    const r = this.reuniao, mist = this.modo === 'misterio', sabe = (q) => !p || !p.vivo || this.fase === 'reuniao' || this.fase === 'fim' || q === p;
    const o = { t: 'estado', fase: this.fase, faseAte: r2(this.faseAte), r: r2(this.t), modo: this.modo, mapa: this.mapa.id,
      js: this.js.map((q) => { if (!q.vivo && sabe(q)) q.publicoMorto = this.fase === 'reuniao' ? true : q.publicoMorto; return { i: q.i, n: q.nome, v: q.visual, b: q.bot ? 1 : 0, m: !q.vivo && (sabe(q) || q.publicoMorto) ? 1 : 0, off: q.fora ? 2 : q.on || q.bot ? 0 : 1 }; }) };
    if (this.lobby) return o;
    const sc = {}; for (const [k, s] of Object.entries(this.sab)) sc[k] = { ate: s.ate ? r2(s.ate) : 0, ok: s.ok, precisa: s.precisa, sala: s.sala };
    o.sab = sc; if (this.cfg.barra === 'instante' || (this.cfg.barra === 'reunioes' && this.fase === 'reuniao')) this.barra = this.progresso();
    o.barra = this.cfg.barra === 'oculta' || this.sab.com ? null : r2(this.barra || 0);
    if (this.modo === 'blackout') o.acesas = [...this.acesas];
    const L = this.limiteTempo(); if (L && this.inicioJogo) o.limite = r2(this.inicioJogo + L);
    if (!mist) o.ninf = this.js.filter((q) => q.equipe === 'inf').length;
    if (SEM_REUNIAO.includes(this.modo)) o.infs = this.js.filter((q) => q.equipe === 'inf').map((q) => q.i);
    if (r) {
      o.re = { n: r.n, por: r.por, corpo: r.corpo, sala: r.sala, mortos: r.mortos, etapa: r.etapa, ate: r2(r.ate), votou: [...r.votos.keys()], cand: r.cand, acusado: r.acusado };
      if (r.etapa === 'resultado') { o.re.res = r.resultado; o.re.soma = r.apurado?.soma; if (!this.cfg.votosAnonimos) { o.re.votos = r.apurado?.votos; o.re.duplos = r.apurado?.duplos; } }
      if (r.etapa === 'turno2') o.re.soma = r.apurado?.soma;
    }
    if (this.fim) o.fim = this.fim;
    return o;
  }
  estado(id) {
    const p = this.porId.get(id); if (!p) return null;
    const o = this.publico(p); if (this.lobby) { o.eu = { i: p.i }; return o; }
    const f = this.habDe(p), inf = p.equipe === 'inf';
    o.eu = { i: p.i, eq: p.equipe, f: p.funcao, vivo: p.vivo, fora: p.fora, vel: r2(this.velocidade(p)),
      ta: this.sab.com && this.fase === 'jogo' ? null : p.tarefas.map((x) => ({ id: x.id, p: x.passo, n: x.tot, ok: x.feita ? 1 : 0 })),
      hab: f && !SEM_HABILIDADE.includes(f) && !SEM_REUNIAO.includes(this.modo) ? { f, rec: r2(p.hab.rec), ate: r2(p.hab.ate), usos: p.hab.usos === Infinity ? -1 : p.hab.usos, bloq: p.bloqAte > this.t ? r2(p.bloqAte) : 0 } : null,
      reu: p.reunioes, botao: r2(this.botaoLivre), distor: p.distorAte > this.t ? r2(p.distorAte) : 0, inv: p.invisAte > this.t ? r2(p.invisAte) : 0, forma: p.forma, painel: p.painel, duto: p.duto };
    if (inf) { o.eu.matar = r2(p.recMatar); o.eu.cum = this.js.filter((q) => q !== p && this.cumplice(p, q)).map((q) => q.i); o.eu.sabPronta = r2(this.sabPronta); o.eu.sabs = this.modo === 'infeccao' ? [] : this.listaSab(); }
    if (p.funcao === 'copiador') { o.eu.copiada = p.copiada; if (!p.copiada) o.eu.copiaveis = this.copiaveis(); }
    if (f === 'juiz') o.eu.juiz = this.juizPronto(p);
    if (this.reuniao) { o.eu.voto = this.reuniao.votos.get(p.i) ?? null; o.eu.duplo = !!this.reuniao.duplos?.has(p.i); }
    return o;
  }
  // Entrega estado a quem mudou (o servidor chama algumas vezes por segundo).
  despacha() {
    // passagens de tempo que mudam a velocidade também contam como mudança
    const g = this.gravBaixa(); if (g !== this._g) { this._g = g; this.sujo = true; }
    for (const p of this.js) if (!p.bot && !p.fora && (this.sujo || p.sujo)) { p.sujo = false; this.envia(p.id, this.estado(p.id)); }
    const s = this.sujo; this.sujo = false; return s;
  }
}
