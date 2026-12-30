// Salas: saguão, partida, reconexão, anfitrião, plateia e chat. Uma sala = um laço de 20 passos por segundo.
import { randomBytes, randomInt } from 'node:crypto';
import { Partida } from '../shared/game.js'; import { Robos } from '../shared/bots.js'; import { criarRng } from '../shared/rng.js';
import { limpaConfig, limpaVisual, LISTA_FUNCOES, MAPAS, CORES } from '../shared/config.js'; import { validaRapido } from '../shared/chatrapido.js'; import { aplica } from '../shared/progresso.js';
import { limpaTexto } from './filtro.js';
const PASSO = 0.05, LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ', NOMES_BOT = ['Ana', 'Beto', 'Caio', 'Duda', 'Enzo', 'Fabi', 'Gil', 'Hugo', 'Iara', 'Jade', 'Kiko', 'Lia', 'Mila', 'Nico', 'Olga', 'Pedro', 'Rita', 'Saulo', 'Tina'];

export class Salas {
  constructor({ banco, relogio = true, ritmo = 1 }) { this.banco = banco; this.m = new Map(); this.ritmo = ritmo; if (relogio) { this.ult = performance.now(); this.timer = setInterval(() => this.roda(), 25); } }
  fecha() { clearInterval(this.timer); }
  roda() {
    const a = performance.now(); let d = Math.min(0.5, (a - this.ult) / 1000) * this.ritmo; this.ult = a; this.sobra = (this.sobra || 0) + d;
    while (this.sobra >= PASSO) { this.sobra -= PASSO; for (const s of [...this.m.values()]) { try { s.tick(PASSO); } catch (e) { console.error('sala', s.codigo, e); s.quebrou(); } } }
  }
  codigo() { let c; do c = Array.from({ length: 6 }, () => LETRAS[randomInt(LETRAS.length)]).join(''); while (this.m.has(c)); return c; }
  cria(cfg, publica) { if (this.m.size >= 200) return null; const s = new Sala(this, this.codigo(), limpaConfig(cfg), !!publica); this.m.set(s.codigo, s); return s; }
  lista(f = {}) {
    return [...this.m.values()].filter((s) => s.publica && s.estado === 'saguao' && s.jogadores().length < s.cfg.jogadores && s.humanos().length && (!f.mapa || s.cfg.mapa === f.mapa) && (!f.modo || s.cfg.modo === f.modo) && (!f.infiltrados || s.cfg.infiltrados === f.infiltrados))
      .sort((a, b) => b.jogadores().length - a.jogadores().length).slice(0, 50).map((s) => ({ codigo: s.codigo, anfitriao: s.anfitriaoM()?.nome, n: s.jogadores().length, max: s.cfg.jogadores, mapa: s.cfg.mapa, modo: s.cfg.modo, inf: s.cfg.modo === 'misterio' ? null : s.cfg.infiltrados }));
  }
  resumo() { const l = [...this.m.values()]; return { salas: l.length, partidas: l.filter((s) => s.estado === 'jogo').length, jogadores: l.reduce((n, s) => n + s.humanos().filter((m) => m.on).length, 0) }; }
}

export class Sala {
  constructor(g, codigo, cfg, publica) { this.g = g; this.codigo = codigo; this.cfg = cfg; this.publica = publica; this.membros = new Map(); this.anfitriao = null; this.estado = 'saguao'; this.vazia = 0; this.log = []; this.novoSaguao(); }
  novoSaguao() { this.jogo = new Partida({ config: this.cfg, lobby: true, envia: (id, m) => this.manda(id, m) }); this.robos = new Robos(this.jogo, criarRng(randomInt(2 ** 31))); for (const m of this.membros.values()) if (!m.plateia) this.jogo.entra(m); }
  jogadores() { return [...this.membros.values()].filter((m) => !m.plateia); }
  humanos() { return [...this.membros.values()].filter((m) => !m.bot); }
  anfitriaoM() { return this.membros.get(this.anfitriao); }
  manda(id, msg) { const m = this.membros.get(id); if (m?.con) m.con.manda(msg); }
  todos(msg) { for (const m of this.membros.values()) if (m.con) m.con.manda(msg); }
  // u: {id, nome, visual, conta, faixa, con}
  entra(u, plateia) {
    if (this.membros.has(u.id)) return this.volta(u);
    if (this.banidos?.has(u.id)) return 'e_banido';
    if (this.estado !== 'saguao') plateia = true;
    if (plateia && !this.cfg.espectadores) return this.estado === 'saguao' ? 'e_plateia' : 'e_andamento';
    if (!plateia && this.jogadores().length >= this.cfg.jogadores) return 'e_cheia';
    if (plateia && [...this.membros.values()].filter((m) => m.plateia).length >= 10) return 'e_cheia';
    const m = { id: u.id, nome: this.nomeLivre(u.nome), visual: this.corLivre(u.visual), conta: u.conta, faixa: u.faixa, con: u.con, on: true, pronto: false, plateia: !!plateia, bot: false };
    this.membros.set(m.id, m); if (!this.anfitriao) this.anfitriao = m.id;
    if (this.estado === 'saguao' && !plateia) this.jogo.entra(m);
    this.avisa(); m.con.manda({ t: 'entrou', codigo: this.codigo }); if (plateia) this.estadoPlateia(m); return null;
  }
  volta(u) { const m = this.membros.get(u.id); if (m.con && m.con !== u.con) m.con.manda({ t: 'outraAba' }); m.con = u.con; m.on = true; m.caiu = 0; this.jogo.conexao(m.id, true); if (!this.anfitriao || !this.anfitriaoM()?.on) this.passaAnfitriao(); u.con.manda({ t: 'entrou', codigo: this.codigo, volta: true }); this.avisa(); if (m.plateia) this.estadoPlateia(m); return null; }
  nomeLivre(n) { const L = new Set([...this.membros.values()].map((m) => m.nome.toLowerCase())); let x = n, k = 2; while (L.has(x.toLowerCase())) x = n.slice(0, 12) + k++; return x; }
  corLivre(v, eu) { const L = new Set(this.jogadores().filter((m) => m !== eu).map((m) => m.visual.cor)); v = { ...v }; if (L.has(v.cor)) { const l = CORES.map((_, i) => i).filter((i) => !L.has(i)); v.cor = l[randomInt(l.length)]; } return v; }
  caiu(id, con) {
    const m = this.membros.get(id); if (!m || (con && m.con !== con)) return; m.con = null; m.on = false; m.caiu = Date.now(); this.jogo.conexao(id, false);
    if (this.anfitriao === id) this.passaAnfitriao(); this.avisa();
  }
  sai(id) { const m = this.membros.get(id); if (!m) return; this.membros.delete(id); this.jogo.sai(id); if (this.anfitriao === id) this.passaAnfitriao(); if (this.humanos().length) this.avisa(); else this.apaga(); }
  apaga() { this.g.m.delete(this.codigo); }
  quebrou() { this.todos({ t: 'erro', k: 'e_sala' }); this.apaga(); }
  passaAnfitriao() { const c = this.humanos().filter((m) => m.on && !m.plateia)[0] || this.humanos().filter((m) => m.on)[0]; if (c) { this.anfitriao = c.id; this.todos({ t: 'aviso', k: 'novoAnfitriao', nome: c.nome }); } }
  avisa() { this.sujo = true; }
  info() { return { t: 'sala', codigo: this.codigo, publica: this.publica, estado: this.estado, anfitriao: this.anfitriao, config: this.cfg, contagem: this.contagem ? Math.ceil(this.contagem) : 0, membros: [...this.membros.values()].map((m) => ({ id: m.id, nome: m.nome, visual: m.visual, pronto: m.pronto, bot: m.bot, on: m.on, plateia: m.plateia, i: this.jogo.porId.get(m.id)?.i ?? null })) }; }
  // ---------- pedidos ----------
  pede(m, d) {
    const dono = m.id === this.anfitriao, sag = this.estado === 'saguao';
    switch (d.t) {
      case 'a': if (!m.plateia) this.jogo.pede(m.id, d); return;
      case 'sair': return this.sai(m.id);
      case 'pronto': if (sag && !m.plateia) { m.pronto = !!d.v; this.avisa(); } return;
      case 'visual': if (sag) { m.visual = this.corLivre(limpaVisual(d.visual), m); const p = this.jogo.porId.get(m.id); if (p) { p.visual = m.visual; this.jogo.sujo = true; } this.avisa(); } return;
      case 'plateia': if (!sag || m.bot) return; if (m.plateia && this.jogadores().length < this.cfg.jogadores) { m.plateia = false; m.visual = this.corLivre(m.visual, m); this.jogo.entra(m); } else if (!m.plateia && this.cfg.espectadores) { m.plateia = true; m.pronto = false; this.jogo.sai(m.id); this.estadoPlateia(m); } return this.avisa();
      case 'chat': return this.chat(m, d); case 'rapido': return this.rapido(m, d); case 'denunciar': return this.denuncia(m, d);
    }
    if (!dono) return;
    switch (d.t) {
      case 'config': if (sag) { const c = limpaConfig(d.config, this.cfg); c.jogadores = Math.max(c.jogadores, this.jogadores().length); this.cfg = c; this.jogo.cfg = c; for (const x of this.membros.values()) if (!x.bot && x !== m) x.pronto = false; this.avisa(); } return;
      case 'publica': this.publica = !!d.v; if (this.publica) for (const x of [...this.membros.values()]) if (x.bot) this.sai(x.id); return this.avisa();
      case 'expulsar': { const x = this.membros.get(d.id); if (!x || x === m) return; if (!x.bot) { (this.banidos ||= new Set()).add(x.id); x.con?.manda({ t: 'expulsoSala' }); if (x.con) x.con.sala = null; } return this.sai(x.id); }
      case 'bot': { // robôs só em sala privada, sempre marcados
        if (!sag || this.publica) return; const n = Math.min(this.cfg.jogadores - this.jogadores().length, Math.max(1, d.n | 0 || 1));
        for (let k = 0; k < n; k++) { const L = NOMES_BOT.filter((x) => ![...this.membros.values()].some((y) => y.nome === x)); const b = { id: 'bot' + randomBytes(4).toString('hex'), nome: L[randomInt(L.length)], visual: this.corLivre(limpaVisual({})), bot: true, on: true, pronto: true, plateia: false }; this.membros.set(b.id, b); this.jogo.entra(b); } return this.avisa(); }
      case 'comecar': return this.comecar(m);
      case 'parar': this.contagem = 0; return this.avisa();
      case 'voltarSaguao': if (this.jogo.fase === 'fim') this.voltaSaguao(); return;
    }
  }
  podeComecar() { const j = this.jogadores().filter((m) => m.on); if (j.length < 4) return 'e_poucos'; if (j.some((m) => !m.bot && !m.pronto && m.id !== this.anfitriao)) return 'e_prontos'; if (this.cfg.modo !== 'infeccao' && this.cfg.infiltrados >= j.length / 2) return 'e_infiltrados'; return null; }
  comecar(m) { if (this.estado !== 'saguao' || this.contagem) return; const e = this.podeComecar(); if (e) return m.con?.manda({ t: 'erro', k: e }); this.contagem = 3; this.avisa(); }
  inicia() {
    this.contagem = 0; for (const m of [...this.membros.values()]) if (!m.on && !m.bot) this.sai(m.id);
    if (this.podeComecar()) return this.avisa();
    this.estado = 'jogo'; this.log = []; this.jogo = new Partida({ config: this.cfg, jogadores: this.jogadores(), semente: randomInt(2 ** 31), envia: (id, x) => this.manda(id, x) }); this.robos = new Robos(this.jogo, criarRng(randomInt(2 ** 31)), (p, m) => this.falaBot(p, m)); this.fimEm = 0; this.avisa();
  }
  voltaSaguao() {
    this.estado = 'saguao'; for (const m of [...this.membros.values()]) { m.pronto = m.bot; if (!m.on && !m.bot) this.membros.delete(m.id); }
    if (this.cfg.rotacao) this.cfg.mapa = MAPAS[(MAPAS.indexOf(this.cfg.mapa) + 1) % MAPAS.length];
    if (!this.humanos().length) return this.apaga(); if (!this.membros.has(this.anfitriao)) this.passaAnfitriao(); this.novoSaguao(); this.avisa();
  }
  estadoPlateia(m) { m.con?.manda({ ...this.jogo.publico(null), plateia: true, eu: null }); }
  tick(dt) {
    if (!this.humanos().some((m) => m.on)) { this.vazia += dt; if (this.vazia > 75) return this.apaga(); } else this.vazia = 0;
    if (this.estado === 'saguao') {
      for (const m of this.humanos()) if (!m.on && Date.now() - m.caiu > 45000) this.sai(m.id);
      if (this.contagem) { const a = Math.ceil(this.contagem); this.contagem -= dt; if (this.podeComecar()) { this.contagem = 0; this.avisa(); } else if (this.contagem <= 0) this.inicia(); else if (Math.ceil(this.contagem) !== a) this.avisa(); }
      else if (this.cfg.inicioAuto && this.jogadores().length >= this.cfg.jogadores && !this.podeComecar() && this.anfitriaoM()?.pronto) { this.contagem = 5; this.avisa(); }
    }
    const j = this.jogo; j.tick(dt); this.robos.tick();
    if (this.estado === 'jogo' && j.fase === 'fim') { if (!this.fimEm) { this.fimEm = j.t; this.fimReal = 0; this.premia(); } this.fimReal += dt; if (this.fimReal > 60) return this.voltaSaguao(); }
    this.n = (this.n || 0) + 1;
    if (this.n % 2 === 0) {
      const plat = this.humanos().filter((m) => m.plateia && m.con); if (j.sujo) for (const m of plat) this.estadoPlateia(m);
      j.despacha();
      if (j.fase === 'jogo' || j.fase === 'lobby' || j.fase === 'revelacao') { for (const m of this.membros.values()) if (m.con && !m.plateia) { const q = j.quadro(m.id); if (q) m.con.quadro(q); } if (plat.length) { const q = j.quadroPlateia(); for (const m of plat) m.con.quadro(q); } }
      if (this.sujo) { this.sujo = false; this.todos(this.info()); }
    }
  }
  // Só partida de gente de verdade dá XP: robô na sala = partida de treino.
  async premia() {
    const f = this.jogo.fim, hum = this.jogadores().filter((m) => !m.bot); const vale = hum.length >= 4 && hum.length === f.js.length && f.dur >= 45;
    for (const m of hum) {
      const j = f.js.find((x) => x.i === this.jogo.porId.get(m.id)?.i); if (!j || j.fora) continue;
      if (!m.conta || !vale) { m.con?.manda({ t: 'ganho', motivo: !vale ? 'g_naovale' : 'g_semconta' }); continue; }
      try {
        let g; await this.g.banco.mudaConta(m.conta, (c) => { g = aplica(c, f, j); });
        await this.g.banco.guardaPartida(m.conta, { em: Date.now(), dur: f.dur, mapa: f.mapa, modo: f.modo, funcao: j.funcao, equipe: j.equipe, venceu: j.venceu, motivo: f.motivo, tarefas: j.tarefas, hab: j.est.hab, xp: g.xp, ic: g.ic, participantes: f.js.map((x) => x.nome), votacoes: f.reunioes.map((r) => ({ n: r.n, expulso: r.expulso >= 0 ? f.js.find((x) => x.i === r.expulso)?.nome : null })) });
        m.con?.manda({ t: 'ganho', ...g });
      } catch (e) { console.error('premiação', e); m.con?.manda({ t: 'ganho', motivo: 'g_erro' }); }
    }
  }
  // ---------- chat ----------
  canal(m) { if (m.plateia) return this.estado === 'saguao' ? 'todos' : 'plateia'; return this.jogo.canalChat(m.id); }
  espalha(m, canal, msg, livre) {
    const reg = { em: Date.now(), de: m.id, nome: m.nome, canal, txt: msg.txt, k: msg.k }; this.log.push(reg); if (this.log.length > 120) this.log.shift();
    for (const x of this.humanos()) {
      if (!x.con || (livre && x.faixa === 'menor' && x !== m)) continue; // menores de 13: só o chat rápido, enviando e recebendo
      if (canal === 'mortos' && (x.plateia || this.jogo.porId.get(x.id)?.vivo !== false)) continue; if (canal === 'plateia' && !x.plateia) continue;
      x.con.manda({ t: 'chat', de: this.jogo.porId.get(m.id)?.i ?? -1, id: m.id, nome: m.nome, canal, ...msg });
    }
  }
  freio(m) { const a = Date.now(); if (a - (m.falou || 0) < 1200) { m.con?.manda({ t: 'aviso', k: 'devagar' }); return true; } m.falou = a; return false; }
  chat(m, d) { if (m.faixa === 'menor') return m.con?.manda({ t: 'aviso', k: 'soRapido' }); const c = this.canal(m); if (!c || this.freio(m)) return; const txt = limpaTexto(d.txt); if (txt) this.espalha(m, c, { txt }, true); }
  rapido(m, d) { const c = this.canal(m); if (!c) return; const o = validaRapido(d.m, this.jogo, LISTA_FUNCOES); if (!o || this.freio(m)) return; this.espalha(m, c, o, false); if (c === 'todos') this.robos.ouve(this.jogo.porId.get(m.id)?.i ?? -1, o); }
  falaBot(p, msg) { const m = this.membros.get(p.id); if (m) { this.espalha(m, 'todos', msg, false); this.robos.ouve(p.i, msg); } }
  denuncia(m, d) { const x = this.membros.get(d.id); if (!x || x.bot || x === m || (m.den ||= new Set()).has(x.id)) return; m.den.add(x.id); this.g.banco.denuncia({ em: Date.now(), sala: this.codigo, de: m.conta || 'visitante', contra: x.conta || 'visitante', nome: x.nome, motivo: ['ofensa', 'trapaca', 'nome', 'spam', 'outro'].includes(d.motivo) ? d.motivo : 'outro', contexto: this.log.filter((l) => l.de === x.id).slice(-20) }).catch((e) => console.error('denúncia', e)); m.con?.manda({ t: 'aviso', k: 'denunciado' }); }
}
