// Tela da partida. Sem botões fixos de ação: tocar no chão anda, tocar num objeto vai até ele e usa, e as ações
// aparecem como balões em cima do que está ao alcance. Tocar em si mesmo abre as próprias ações.
import { h, poe, tela, bt, icone, janela, aviso, local, fechaTudo, pergunta, temJanela } from './ui.js'; import { ic } from './icones.js'; import { t, TEXTOS } from '/shared/i18n.js';
import { BASE, FUNCOES, SABOTAGENS, SIMBOLOS, MINIJOGOS, SEM_REUNIAO } from '/shared/config.js'; import { retrato } from './arte.js'; import { abreMinijogo } from './minijogos.js'; import { Chat } from './chat.js'; import { prefs } from './loja.js'; import { som } from './som.js'; import { icCanvas } from './icones.js';
const CORMK = ['#8b8f9a', '#3ddc84', '#ffd23f', '#ff4d5e'], ICMK = ['menu', 'check', 'olho', 'alerta'];
export class TelaPartida {
  constructor(o) { // o: {vista, envia, sair, config(), codigo(), dono(), meuId(), membros(), treino()}
    this.o = o; this.v = o.vista; this.el = h('div#hud'); this.cont = h('div#baloes'); this.tarefas = h('section.tar'); this.faixa = h('div.faixa', { role: 'status' }); this.painel = h('div.painel'); this.topo = h('div.topo', bt('', () => this.abreMapa(), { ic: 'mapa', rot: t('verMapa') }), this.btChat = bt('', () => this.abreChat(), { ic: 'chat', rot: t('chat') }), bt('', () => o.menu(), { ic: 'menu', rot: t('config') })); this.eu2 = h('div.proprio'); this.centro = h('div.centro'); this.el.append(this.tarefas, this.topo, this.faixa, this.painel, this.cont, this.eu2, this.centro);
    this.chat = new Chat({ envia: o.envia, js: () => this.e?.js || [], mapaId: () => this.e?.mapa, eu: () => this.e?.eu?.i, livre: () => !o.treino() && prefs.faixaReal !== 'menor' }); this.bal = new Map(); this.marcas = {}; this.notas = ''; this.aberta = true; this.pend = null;
  }
  a(m) { this.o.envia({ t: 'a', ...m }); }
  J(i) { return this.e.js.find((j) => j.i === i); }
  agora() { return this.v.rel || this.e.r; }
  novaPartida() { fechaTudo(); this.chat.limpa(); this.marcas = {}; this.notas = ''; this.revelado = false; this.fimVisto = false; this.reu = null; poe(this.centro, ); poe(this.painel, ); this.pk = null; this.mini = null; this.histRe = []; this.ganho = null; this.eMorto = false; try { const s = JSON.parse(sessionStorage.getItem('inf_caderno') || '{}'); if (s.k === this.chave()) { this.marcas = s.m; this.notas = s.n; } } catch { /* nada guardado */ } }
  chave() { return this.e.js.map((j) => j.n).join('|') + this.e.eu?.f; }
  guarda() { try { sessionStorage.setItem('inf_caderno', JSON.stringify({ k: this.chave(), m: this.marcas, n: this.notas })); } catch { /* cheio */ } }
  // ---------- estado ----------
  estado(e) {
    const ant = this.e; this.e = e; const nova = !ant || ant.fase === 'fim' || (ant.fase !== 'revelacao' && e.fase === 'revelacao') || ant.mapa !== e.mapa; if (nova) this.novaPartida(); this.plat = !!e.plateia;
    if (e.fase === 'revelacao' && !this.revelado && !this.plat) { this.revelado = true; this.telaFuncao(); } if (e.fase !== 'revelacao') this.centro.querySelector('.revela')?.remove();
    if (e.fase === 'reuniao') this.telaReuniao(!this.reu); else if (this.reu) { this.reu.el.remove(); this.reu = null; fechaTudo(); this.centro.classList.remove('on'); }
    const eu = e.eu; if (eu && !eu.vivo && !this.eMorto && ant?.eu?.vivo) { this.eMorto = true; if (e.fase !== 'reuniao') { fechaTudo(); this.mini = null; } }
    for (const k of Object.keys(e.sab || {})) if (!ant?.sab?.[k]) { som.toque('sabotagem'); if (k === 'mapa') this.jmapa?.fecha(); }
    this.desenhaTarefas(); this.faixaSab(); this.painelEst(); poe(this.eu2, ); this.marcaPontos(); if (e.fase === 'fim' && !this.fimVisto) { this.fimVisto = true; setTimeout(() => this.telaFim(), 300); }
    this.btChat.style.display = this.plat || (eu && !eu.vivo && this.o.config().chatMortos) ? '' : 'none'; this.topo.style.display = this.tarefas.style.display = e.fase === 'jogo' ? '' : 'none'; if (e.fase !== 'jogo') poe(this.cont, ), this.bal.clear();
  }
  marcaPontos() {
    const e = this.e, M = []; const m = this.v.mapa; if (e.fase === 'jogo' && e.eu) {
      for (const x of e.eu.ta || []) if (!x.ok && (e.eu.vivo || this.o.config().tarefasMortos)) { const p = m.tarefas.find((z) => z.id === x.id).passos[x.p]; M.push({ x: p[1], y: p[2], cor: e.eu.eq === 'inf' ? '#c9ccd6' : '#ffd23f', ic: 'tarefas', tipo: 'tarefa', id: x.id }); }
      for (const k of Object.keys(e.sab)) if (SABOTAGENS[k].fim === 'reparo') this.pontos(k).forEach((p, n) => { if (!e.sab[k].ok.includes(n)) M.push({ x: p[0], y: p[1], cor: '#ff4d5e', ic: 'reparar', guia: true, tipo: 'reparo', k, n }); });
    } this.v.marcas = M;
  }
  pontos(k) { const r = this.v.mapa.reparos; return r[k === this.v.mapa.tema_sab ? 'tema' : k] || []; }
  desenhaTarefas() {
    const e = this.e, eu = e.eu; if (!eu) { poe(this.tarefas, h('div.pil', icone('olho'), t('plateia'))); return; } const L = []; const inf = eu.eq === 'inf';
    if (e.barra !== null && e.barra !== undefined) L.push(h('div.barra', { role: 'progressbar', 'aria-valuenow': Math.round(e.barra * 100), 'aria-label': t('tarefasT') }, h('i', { estilo: `width:${e.barra * 100}%` })));
    const cab = h('button.func.' + eu.eq, { type: 'button', 'aria-expanded': this.aberta, onclick: () => { this.aberta = !this.aberta; this.desenhaTarefas(); } }, icone(eu.f), h('b', t('f_' + eu.f)), this.sth = h('span')); L.push(cab);
    if (this.aberta) { if (!eu.ta) L.push(h('p.sem', icone('com'), t('semCom'))); else L.push(h('ul', inf && h('li.leg', t('falsas')), eu.ta.map((x) => { const p = this.v.mapa.tarefas.find((z) => z.id === x.id), pt = p.passos[Math.min(x.p, x.n - 1)], s = this.v.mapa.salaEm(pt[1], pt[2]); return h('li' + (x.ok ? '.ok' : ''), t('t_' + x.id), x.n > 1 && ` ${x.p}/${x.n}`, !x.ok && h('small', s ? t('s_' + s.id) : t('fora'))); }))); }
    poe(this.tarefas, ...L); this.tickHab();
  }
  habEst() { // situação da habilidade em palavras
    const eu = this.e.eu; if (!eu) return ''; if (eu.f === 'copiador' && !eu.copiada) return t('copiarF'); const b = eu.hab; if (!b) return ''; const T = this.agora(), f = FUNCOES[b.f]; const pre = eu.f === 'copiador' ? t('f_' + b.f) + ' · ' : ''; if (b.bloq > T) return pre + t('bloqueada', { n: Math.ceil(b.bloq - T) }); if (b.usos === 0) return pre + t('semUsos'); if (f.morto && eu.vivo) return pre + t('soMorto'); if (f.tipo === 'reuniao') return pre + t('soReuniao'); if (f.tipo === 'passiva') return pre + t('passivaT'); if (b.rec > T) return pre + Math.ceil(b.rec - T) + 's'; return pre + t('prontaHab');
  }
  tickHab() { if (this.sth) { const s = this.habEst(); if (this.sth.textContent !== s) this.sth.textContent = s; } }
  habOk(f) { const eu = this.e.eu, b = eu?.hab; if (!b || (f && b.f !== f)) return false; const T = this.agora(); return b.usos !== 0 && b.rec <= T && !(b.bloq > T) && !!FUNCOES[b.f].morto === !eu.vivo; }
  faixaSab() {
    const e = this.e, L = []; for (const [k, s] of Object.entries(e.sab || {})) { const sv = s.ate ? h('b.cron', { 'data-ate': s.ate }) : null; const crit = SABOTAGENS[k].critica || k === 'alarme'; L.push(h('div' + (crit ? '.crit' : ''), icone(k === 'mapa' ? 'mapa' : k), h('span', t('sa_' + k, { s: s.sala !== undefined ? t('s_' + this.v.mapa.salas[s.sala].id) : '' })), sv, s.precisa > 1 && h('em', `${s.ok.length}/${s.precisa}`))); }
    if (e.limite) L.push(h('div.limite', icone('relogio'), h('b.cron', { 'data-ate': e.limite }))); if (e.eu?.inv) L.push(h('div', icone('fantasma'), h('b.cron', { 'data-ate': e.eu.inv }))); poe(this.faixa, ...L);
  }
  cronometros() { const T = this.agora(); for (const c of this.el.querySelectorAll('.cron')) { const s = Math.max(0, Math.ceil(c.dataset.ate - T)), x = s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s); if (c.textContent !== x) { c.textContent = x; if (c.closest('.crit') && s) som.toque('sirene'); } } }
  // ---------- toque no mundo ----------
  toque(e) {
    if (!this.e || temJanela() || this.e.fase !== 'jogo') return; const p = local(e), w = this.v.mundo(p.x, p.y), eu = this.v.eu; if (this.plat || !this.e.eu) { this.v.livre = true; this.v.cam.x = w.x; this.v.cam.y = w.y; return; }
    if (this.e.eu.duto || !eu) return; if (e.type === 'pointerdown') { this.fechaMeu(); if (Math.abs(w.x - eu.x) < 0.55 && w.y < eu.y + 0.25 && w.y > eu.y - 1.7) { this.abreMeu(); return 'meu'; } }
    if (this.e.eu.painel) this.a({ a: 'painel', k: null }); this.pend = null;
    if (e.type === 'pointerdown') { const P = this.alvos(true).filter((z) => z.auto && Math.hypot(z.x - w.x, z.y - w.y) < 0.9).sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y))[0]; if (P) { this.pend = P.id; w.x = P.x; w.y = P.y; if (P.d <= P.r) { this.pend = null; return P.faz(); } } }
    if (this.v.andaPara(w.x, w.y)) { this.a({ a: 'andar', x: +w.x.toFixed(2), y: +w.y.toFixed(2) }); this.mexeu = true; }
  }
  // Tudo o que dá para usar; todos=true inclui o que está longe (para o "ir até lá e usar").
  alvos(todos) {
    const e = this.e, eu = e.eu, p = this.v.eu, m = this.v.mapa, L = []; if (!eu || !p || e.fase !== 'jogo') return L; const T = this.agora(), vivo = eu.vivo, caca = SEM_REUNIAO.includes(e.modo); const add = (id, x, y, r, icn, txt, faz, o = {}) => { const d = Math.hypot(p.x - x, p.y - y); if (todos || d <= r) L.push({ id, x, y, r, d, ic: icn, txt, faz, ...o }); };
    if (eu.duto) { const g = m.dutos[eu.duto[0]], [ox, oy] = g[eu.duto[1]]; L.push({ id: 'sai', x: ox, y: oy + 0.3, d: 0, r: 9, ic: 'porta', txt: t('sairPass'), faz: () => this.a({ a: 'duto' }) }); g.forEach(([x, y], n) => { if (n !== eu.duto[1]) { const a = Math.atan2(y - oy, x - ox); L.push({ id: 'd' + n, x: ox + Math.cos(a) * 2.4, y: oy + Math.sin(a) * 2, d: 0, r: 9, ic: 'duto', txt: t(m.salaEm(x, y) ? 's_' + m.salaEm(x, y).id : 'fora'), faz: () => { som.toque('duto'); this.a({ a: 'duto', n }); } }); } }); return L; }
    if (vivo) {
      if (!caca) for (const [n, , x, y] of this.v.corpos || []) { add('c' + n, x, y, BASE.alcanceReportar, 'megafone', t('reportar'), () => this.a({ a: 'reportar', n }), { c: 'per', auto: true }); if (this.habOk('detetive')) add('x' + n, x + 1.3, y, BASE.alcanceReportar + 1, 'detetive', t('examinar'), () => this.a({ a: 'hab', n })); }
      if (eu.eq === 'inf' && eu.matar <= T) { const R = BASE.alcanceMatar[this.o.config().distanciaMatar]; let b = null; for (const z of this.v.ents.values()) { if (z.sai || z.f & 4 || eu.cum?.includes(z.look)) continue; const d = Math.hypot(z.x - p.x, z.y - p.y); if (d <= R && (!b || d < b.d)) b = { z, d }; } if (b) add('mata', b.z.x, b.z.y - 1.2, 9, 'impostor', t('eliminar'), () => { this.a({ a: 'matar', e: b.z.eid }); }, { c: 'per' }); }
      const pr = this.habOk('medico') ? ['medico', 'proteger'] : this.habOk('revelador') ? ['revelador', 'revelar'] : null; if (pr) { let b = null; for (const z of this.v.ents.values()) { if (z.sai || z.f & 4) continue; const d = Math.hypot(z.x - p.x, z.y - p.y); if (d < 2.4 && (!b || d < b.d)) b = { z, d }; } if (b) add('perto', b.z.x, b.z.y - 1.2, 9, pr[0], t(pr[1]), () => this.a({ a: 'hab', e: b.z.eid })); }
      for (const k of Object.keys(e.sab)) if (SABOTAGENS[k].fim === 'reparo') this.pontos(k).forEach(([x, y], n) => { if (!e.sab[k].ok.includes(n)) add('r' + k + n, x, y, BASE.alcanceUsar, 'reparar', t('consertar'), () => this.a({ a: 'reparar', k, n }), { c: 'per', auto: true }); });
      if (!caca && eu.reu > 0 && m.botao) add('botao', m.botao[0], m.botao[1], 2.6, 'sino', t('reuniaoB') + (eu.botao > T ? ` ${Math.ceil(eu.botao - T)}s` : ''), () => this.a({ a: 'botao' }), { auto: true, off: eu.botao > T });
      const pd = eu.eq === 'inf' ? !caca : this.habOk('engenheiro'); if (pd) for (const g of m.dutos) for (const [x, y] of g) add('v' + x + y, x, y, 1.3, 'duto', t('passagem'), () => { som.toque('duto'); this.a({ a: 'duto' }); }, { auto: true });
      if (!e.sab.monitor && !e.sab.energia) for (const [k, [x, y]] of Object.entries(m.paineis)) add('p' + k, x, y, BASE.alcanceUsar, k === 'cameras' ? 'camera' : k, t(k), () => this.a({ a: 'painel', k }), { auto: true });
      if (this.habOk('teletransportador')) m.teleportes.forEach(([x, y]) => add('t' + x, x, y, BASE.alcanceUsar, 'teletransportador', t('teleportar'), () => this.escolhePonto(), { auto: true }));
    }
    if (vivo || this.o.config().tarefasMortos) for (const x of eu.ta || []) if (!x.ok) { const ps = m.tarefas.find((z) => z.id === x.id).passos[x.p]; add('k' + x.id, ps[1], ps[2], BASE.alcanceUsar, 'mao', t('usarT'), () => this.a({ a: 'tarefa', id: x.id }), { auto: true, off: !!e.sab.sobrecarga }); }
    return L;
  }
  quadro() { // a cada quadro: balões seguem o mundo
    if (!this.e) return; this.n = (this.n || 0) + 1; if (this.n % 10 === 0) { this.cronometros(); this.tickHab(); } if (this.e.fase !== 'jogo') return;
    const L = this.e.eu?.painel || temJanela() ? [] : this.alvos(false); if (this.pend && this.e.eu) { const P = this.alvos(true).find((z) => z.id === this.pend); if (!P) this.pend = null; else if (P.d <= Math.min(P.r, 1.4) && !P.off) { this.pend = null; P.faz(); } else if (P.d <= P.r && !this.v.eu.cam.length) { this.pend = null; P.faz(); } }
    const vis = new Set(), pos = []; for (const z of L.sort((a, b) => (b.c ? 1 : 0) - (a.c ? 1 : 0)).slice(0, 5)) {
      vis.add(z.id); let b = this.bal.get(z.id); if (!b) { b = h('button.balao', { type: 'button' }, h('span.i', { html: ic(z.ic) }), h('span.x')); b.addEventListener('click', () => { som.toque('clique'); b._faz(); }); this.bal.set(z.id, b); this.cont.append(b); } b._faz = z.faz; b.className = 'balao ' + (z.c || ''); b.disabled = !!z.off; if (b.lastChild.textContent !== z.txt) b.lastChild.textContent = z.txt;
      const s = this.v.naTela(z.x, z.y); let y = s.y - this.v.k * 1.05; for (const q of pos) if (Math.abs(q[0] - s.x) < 112 && Math.abs(q[1] - y) < 42) y = q[1] - 44; const W = this.el.clientWidth, H = this.el.clientHeight; const x = Math.min(W - 70, Math.max(70, s.x)); y = Math.min(H - 26, Math.max(30, y)); pos.push([x, y]); b.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
    } for (const [id, b] of this.bal) if (!vis.has(id)) { b.remove(); this.bal.delete(id); }
    if (this.eu2.firstChild && this.v.eu) { const s = this.v.naTela(this.v.eu.x, this.v.eu.y - 0.7); this.eu2.style.transform = `translate(${s.x}px,${s.y}px)`; if (this.v.eu.cam.length) this.fechaMeu(); }
  }
  // ---------- próprias ações ----------
  fechaMeu() { poe(this.eu2, ); }
  abreMeu() {
    const eu = this.e.eu, A = []; if (eu.f === 'copiador' && !eu.copiada) A.push([t('copiarF'), 'copiador', () => this.copiar()]);
    else if (eu.hab) { const f = eu.hab.f, tp = FUNCOES[f].tipo; if (['si', 'lista', 'painel'].includes(tp)) A.push([`${t(({ anjo: 'proteger', rastreador: 'rastrear', metamorfo: 'imitar', hacker: 'bloquear' })[f] || 'f_' + f)} · ${this.habEst().split(' · ').at(-1)}`, f, () => this.usaHab(), !this.habOk()]); }
    if (eu.eq === 'inf' && eu.sabs?.length && (eu.vivo || this.o.config().sabMortos)) A.push([t('sabotar'), 'sobrecarga', () => this.abreMapa(true)]); A.push([t('verMapa'), 'mapa', () => this.abreMapa()]); A.push([t('f_' + eu.f), 'caderno', () => this.explica(eu)]);
    poe(this.eu2, ...A.map(([x, i, f, off], k) => { const n = A.length, an = Math.PI + (n > 1 ? (k / (n - 1)) * Math.PI : Math.PI / 2); return h('button.balao', { type: 'button', disabled: !!off, estilo: `transform:translate(${Math.cos(an) * 128}px,${Math.sin(an) * 74}px) translate(-50%,-50%)`, onclick: () => { this.fechaMeu(); som.toque('clique'); f(); } }, h('span.i', { html: ic(i) }), h('span.x', x)); })); this.quadro();
  }
  explica(eu) { janela(t('f_' + eu.f), h('div.col', h('p', t('fd_' + eu.f)), eu.hab && h('p.dica', this.habEst()), h('p', h('b', t('objetivo') + ': '), t('obj_' + eu.eq))), { c: 'peq' }); }
  copiar() { const eu = this.e.eu; const j = janela(t('copiarF'), h('div.col', h('p.dica', t('copiarA')), h('div.gradeF', eu.copiaveis.map((f) => bt(t('f_' + f), () => pergunta(t('fd_' + f), () => { this.a({ a: 'copiar', f }); j.fecha(); }, { titulo: t('f_' + f), sim: t('copiar').split(' ')[0] }), { ic: f }))))); }
  usaHab() {
    const f = this.e.eu.hab.f; if (f === 'cientista') return this.a({ a: 'painel', k: 'vitais' }); if (f === 'seguranca') return this.a({ a: 'painel', k: 'cameras' }); if (FUNCOES[f].tipo === 'si') { som.toque('habilidade'); return this.a({ a: 'hab' }); }
    this.escolheJogador(f, (i) => { if (f === 'influenciador') { const j = janela(t('escolhaSimb'), h('div.simbs', SIMBOLOS.map((s) => h('button.bt', { type: 'button', 'aria-label': s, onclick: () => { this.a({ a: 'hab', i, s }); j.fecha(); } }, icone(s, 'gg')))), { c: 'peq' }); } else { som.toque('habilidade'); this.a({ a: 'hab', i }); } });
  }
  escolheJogador(f, faz) { const L = this.e.js.filter((j) => j.i !== this.e.eu.i && j.off < 2 && (f === 'metamorfo' || !j.m)); const w = janela(t('escolhaJog'), h('div.gradeJ', L.map((j) => { const c = h('canvas'); setTimeout(() => retrato(c, j.v, { w: 44, h: 44 })); return h('button.bt', { type: 'button', onclick: () => { w.fecha(); faz(j.i); } }, c, h('span', j.n)); }))); }
  escolhePonto() { const m = this.v.mapa; const w = janela(t('escolhaPonto'), h('div.col', m.teleportes.map(([x, y], n) => Math.hypot(x - this.v.eu.x, y - this.v.eu.y) > 2 && bt(m.salaEm(x, y) ? t('s_' + m.salaEm(x, y).id) : `${t('fora')} ${n + 1}`, () => { w.fecha(); som.toque('habilidade'); this.a({ a: 'hab', n }); }, { ic: 'teletransportador' }))), { c: 'peq' }); }
  // ---------- painéis ----------
  painelEst() {
    const p = this.e.eu?.painel; if (!p) { if (this.pk) { this.pk = null; poe(this.painel, ); this.painel.className = 'painel'; } return; } if (this.pk === p.k + p.n) return; this.pk = p.k + p.n; this.painel.className = 'painel on ' + p.k; const cab = h('header', icone(p.k === 'cameras' ? 'camera' : p.k), h('b', t(p.k)), p.ate ? h('b.cron', { 'data-ate': p.ate }) : null, bt('', () => this.a({ a: 'painel', k: null }), { ic: 'fechar', c: 'nu', rot: t('fechar') }));
    if (p.k === 'cameras') poe(this.painel, cab, h('div.cams', this.v.mapa.cameras.map((c, n) => bt(String(n + 1), () => this.a({ a: 'painel', k: 'cameras', n }), { c: n === p.n ? 'p' : '' })))); else poe(this.painel, cab, this.pc = h('div.pc')); this.atualizaPainel(this.v.ultQ || {});
  }
  atualizaPainel(q) {
    const p = this.e?.eu?.painel; if (!p || !this.pc) return; const sig = JSON.stringify([q.vit, q.ocu]); if (sig === this.psig && this.pc.firstChild) return; this.psig = sig;
    if (p.k === 'vitais' && q.vit) poe(this.pc, ...q.vit.map(([i, s]) => { const j = this.J(i), c = h('canvas'); setTimeout(() => retrato(c, j.v, { w: 34, h: 34 })); return h('div.vit.s' + s, c, h('span', j.n), h('b', icone(s ? 'fechar' : 'vitais'), t(['vivo', 'morto', 'saiuP'][s]))); })); if (p.k === 'ocupacao' && q.ocu) poe(this.pc, ...this.v.mapa.salas.map((s) => h('div.ocu' + (q.ocu[s.id] ? '.on' : ''), h('span', t('s_' + s.id)), h('b', String(q.ocu[s.id] || 0)))));
  }
  alvoCamera() { const p = this.e?.eu?.painel; if (p?.k !== 'cameras' || this.e.fase !== 'jogo') return null; const c = this.v.mapa.cameras[p.n], q = this.v.ultQ || {}; return { ...c, ents: q.cam || [], corpos: q.camc || [] }; }
  // ---------- mapa e sabotagem ----------
  abreMapa(sab) {
    if (this.jmapa || !this.v.fundo) return; if (this.e.sab?.mapa) return aviso(t('sa_mapa')); const m = this.v.mapa, cv = h('canvas.mapa', { role: 'img', 'aria-label': t('verMapa') }); let portas = false; const lado = h('div.sabs'); const eu = this.e.eu;
    const des = () => { if (!cv.isConnected) return; const e = this.e, W = (cv.width = 1000), k = W / m.w, H = (cv.height = Math.round(m.h * k)), c = cv.getContext('2d'); c.globalAlpha = 0.62; c.drawImage(this.v.fundo, 0, 0, W, H); c.globalAlpha = 1; c.textAlign = 'center'; c.lineJoin = 'round'; for (const s of m.salas) { const [x, y, w, hh] = s.r; if (portas && s.portas?.length) { c.fillStyle = 'rgba(217,4,41,.4)'; c.fillRect(x * k, y * k, w * k, hh * k); } if (e.acesas) { c.fillStyle = e.acesas.includes(s.k) ? 'rgba(255,220,90,.35)' : 'rgba(0,0,10,.45)'; c.fillRect(x * k, y * k, w * k, hh * k); } c.font = '700 22px Outfit'; c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,.8)'; const tx = t('s_' + s.id); c.strokeText(tx, (x + w / 2) * k, (y + hh / 2) * k); c.fillStyle = '#fff'; c.fillText(tx, (x + w / 2) * k, (y + hh / 2) * k); }
      for (const z of this.v.marcas) { c.fillStyle = z.cor; c.strokeStyle = '#111'; c.lineWidth = 3; c.beginPath(); c.arc(z.x * k, z.y * k, 13, 0, 7); c.fill(); c.stroke(); icCanvas(c, z.ic, z.x * k, z.y * k, 17, '#111', 3); } if (this.v.ras) { c.fillStyle = '#4cc9f0'; c.beginPath(); c.arc(this.v.ras[1] * k, this.v.ras[2] * k, 12, 0, 7); c.fill(); }
      if (this.v.eu && !e.sab?.interferencia) { const p = this.v.eu; c.fillStyle = '#fff'; c.strokeStyle = '#d90429'; c.lineWidth = 6; c.beginPath(); c.arc(p.x * k, p.y * k, 11 + Math.sin(performance.now() / 200) * 2, 0, 7); c.fill(); c.stroke(); } if (sab) atual(); setTimeout(des, 200); };
    const atual = () => { const T = this.agora(), esp = Math.ceil(this.e.eu.sabPronta - T), sig = Math.max(0, esp) + JSON.stringify(Object.keys(this.e.sab)) + portas; if (lado.dataset.s === sig) return; lado.dataset.s = sig; const foc = [...lado.querySelectorAll('button')].indexOf(document.activeElement); poe(lado, h('p.dica', portas ? t('escolhaSala') : esp > 0 ? t('esperaSab', { n: esp }) : t('sabotar')), ...this.e.eu.sabs.map((k) => bt(t('sb_' + k), () => { if (k === 'portas') { portas = !portas; atual(); } else { this.a({ a: 'sabotar', k }); j.fecha(); } }, { ic: k, off: esp > 0 || !!this.e.sab[k], c: portas && k === 'portas' ? 'p' : '' }))); if (foc >= 0) lado.querySelectorAll('button')[foc]?.focus(); };
    cv.addEventListener('pointerdown', async (e) => { const { posEm } = await import('./minijogos.js'); const p = posEm(e, cv), s = m.salaEm(p.x * m.w, p.y * m.h); if (portas && s?.portas?.length) { this.a({ a: 'sabotar', k: 'portas', sala: s.k }); j.fecha(); } });
    const j = (this.jmapa = janela(t(sab ? 'sabotar' : 'mapa_' + m.id), h('div.mapbox', cv, sab && lado), { c: 'larga', aoFechar: () => { this.jmapa = null; } })); const f0 = j.fecha; j.fecha = (x) => { this.jmapa = null; f0(x); }; void eu; des();
  }
  // ---------- mensagens ----------
  recebe(m) {
    const N = (i) => this.J(i)?.n || '?'; switch (m.t) {
      case 'chat': this.chat.recebe(m); if (!this.chat.el.isConnected) this.btChat.classList.add('nova'); break;
      case 'minijogo': { const ti = m.rep ? t('sb_' + m.rep) : t('t_' + m.id); this.mini?.fecha(); this.mini = abreMinijogo({ jogo: m.jogo, sem: m.sem, dif: m.dif, titulo: ti, aoFim: () => { this.mini = null; this.a(m.rep ? { a: 'reparou', k: m.rep, n: m.n } : { a: 'feita', id: m.id }); }, aoFechar: () => { this.mini = null; this.a({ a: 'largar' }); } }); this.v.eu.cam = []; break; }
      case 'coop': this.mini?.coop(m); break; case 'fechaMini': this.mini?.fecha(); this.mini = null; break; case 'tarefaOk': if (this.mini) { this.mini.fecha(); this.mini = null; som.toque('tarefa'); } break;
      case 'morto': this.telaMorte(m.por); break; case 'alerta': som.toque('alerta'); aviso(t('alertaR'), 'per'); this.v.efeitos.push({ k: 'alerta', x: m.x, y: m.y, t: this.v.tempo, dur: m.dur }); break;
      case 'simbolo': som.toque('simbolo'); janela(t('f_influenciador'), h('div.col.cen', icone(m.s, 'xg'), h('p', t('simboloR'))), { c: 'peq' }); break; case 'revelou': som.toque('habilidade'); janela(t('f_revelador'), h('p.gr.' + m.eq, icone(m.eq === 'inf' ? 'impostor' : 'check'), ' ', t('revelouE', { n: N(m.i), e: t('eq_' + m.eq) })), { c: 'peq' }); break;
      case 'analise': janela(t('f_analista'), h('p.gr', t('analiseN', { n: m.n })), { c: 'peq' }); break; case 'pericia': janela(t('f_detetive'), h('p', t('periciaT', { s: m.seg, p: m.perto, r: m.rumo === null ? t('rumoX') : t('rumoT', { d: t('d' + m.rumo) }) })), { c: 'peq' }); break; case 'ganho': this.ganho = m; this.mostraGanho(); break;
    }
  }
  telaMorte(por) { som.toque('morte'); this.mini?.fecha(); this.mini = null; fechaTudo(); const c = h('canvas.g'), j = this.J(por); const el = h('div.cheia.morte', h('h1', t('foiEliminado')), c, j && h('p', t('porQuem', { n: j.n })), h('p.dica', t('foiEliminadoD'))); this.centro.append(el); if (j) retrato(c, j.v, { w: 120, h: 150, inteiro: true }); else c.remove(); setTimeout(() => el.remove(), 3400); }
  telaFuncao() {
    const e = this.e, eu = e.eu; som.toque('revela'); const c = h('canvas.g'); const L = [eu.f]; const el = h('div.cheia.revela.' + eu.eq, h('div.lado', c, h('div', h('small', t('um_' + eu.eq)), h('h1', icone(eu.f), t('f_' + eu.f)), h('p', t('fd_' + eu.f)), h('p.obj', h('b', t('objetivo') + ': '), t(SEM_REUNIAO.includes(e.modo) ? 'md_' + e.modo : 'obj_' + eu.eq)), eu.cum?.length ? h('p.par', t('seusParceiros', { n: eu.cum.map((i) => this.J(i).n).join(', ') })) : null, h('p.dica', e.ninf ? t('haInf', { n: e.ninf }) : t('haInfX'))))); this.centro.append(el); retrato(c, this.J(eu.i).v, { w: 170, h: 215, inteiro: true }); void L;
  }
  abreChat() { this.btChat.classList.remove('nova'); this.chat.novas = 0; janela(t('chat'), this.chat.el, { c: 'chatj' }); }
  // ---------- reunião ----------
  telaReuniao(nova) {
    const e = this.e, r = e.re, eu = e.eu; if (nova) { som.toque('reuniao'); fechaTudo(); this.mini = null; this.jmapa = null; this.fechaMeu(); this.sel = null; const g = h('div.cartoes'), cab = h('header'), pe = h('footer'), lat = h('aside'); this.reu = { el: h('div.cheia.reu', cab, h('div.mesa', g, lat), pe), g, cab, pe, lat, aba: 'chat' }; this.centro.append(this.reu.el); this.chat.sistema(r.corpo !== null ? t('reportou', { n: this.J(r.por)?.n, m: this.J(r.corpo)?.n, s: r.sala ? t('s_' + r.sala) : t('fora') }) : t('convocou', { n: this.J(r.por)?.n })); this.histRe.push({ n: r.n, por: r.por, corpo: r.corpo }); }
    const R = this.reu, vota = ['votacao', 'turno2', 'decisao'].includes(r.etapa), res = r.etapa === 'resultado'; if (R.etapa !== r.etapa) { this.sel = null; R.etapa = r.etapa; if (vota) som.toque('voto'); if (res) { const h0 = this.histRe.at(-1); h0.res = r.res; } }
    const ac = r.acusado !== undefined ? this.J(r.acusado)?.n : ''; poe(R.cab, h('b', t('et_' + r.etapa, { n: ac })), h('span', r.corpo !== null ? t('reportou', { n: this.J(r.por)?.n, m: this.J(r.corpo)?.n, s: r.sala ? t('s_' + r.sala) : t('fora') }) : t('convocou', { n: this.J(r.por)?.n })), h('b.cron', { 'data-ate': r.ate }));
    const pode = vota && eu?.vivo && (eu.voto === null || this.o.config().votosEditaveis), soma = new Map(r.soma || []), quem = new Map(); for (const [a, b] of r.votos || []) quem.set(b, [...(quem.get(b) || []), a]);
    const cart = (j) => { const c = h('canvas'), mk = this.marcas[j.i] || 0, el = h('div.cj' + (j.m ? '.m' : '') + (this.sel === j.i ? '.sel' : '') + (eu?.voto === j.i ? '.meu' : ''), h('button.alvo', { type: 'button', disabled: j.m || !eu?.vivo || (!pode && !this.julgando) || (r.cand && !r.cand.includes(j.i)), onclick: () => { som.toque('clique'); this.sel = this.sel === j.i ? null : j.i; this.telaReuniao(); } }, c, h('span.n', j.n, j.b ? h('i', 'BOT') : null, eu?.i === j.i || eu?.cum?.includes(j.i) ? h('em.' + eu.eq, eu.eq === 'inf' ? '◆' : '●') : null), j.m ? h('small', t('morto')) : j.off ? h('small', t(j.off === 2 ? 'saiuP' : 'desconectado')) : vota && r.votou.includes(j.i) ? h('small.vt', icone('check'), t('votou')) : null), eu && j.i !== eu.i && h('button.mk', { type: 'button', estilo: `--c:${CORMK[mk]}`, 'aria-label': `${j.n}: ${t('mk_' + mk)}`, title: t('mk_' + mk), onclick: () => { this.marcas[j.i] = (mk + 1) % 4; this.guarda(); this.telaReuniao(); } }, icone(ICMK[mk])));
      if (res && soma.get(j.i)) el.append(h('div.votos', quem.size ? (quem.get(j.i) || []).map((v) => { const x = h('canvas', { title: this.J(v)?.n }); setTimeout(() => retrato(x, this.J(v).v, { w: 20, h: 20 })); return x; }) : null, h('b', String(soma.get(j.i))))); if (this.sel === j.i) el.append(h('div.conf', pode && bt(t('votarB'), () => { this.a({ a: 'votar', i: j.i }); som.toque('voto'); this.sel = null; }, { c: 'p', ic: 'check' }), this.podeJulgar() && j.i !== eu.i && bt(t('julgar'), () => pergunta(t('fd_juiz'), () => this.a({ a: 'julgar', i: j.i }), { titulo: `${t('julgar')}: ${j.n}`, sim: t('julgar') }), { c: 'per', ic: 'juiz' }))); const Z = tela.h > 560 ? 58 : 40; setTimeout(() => retrato(c, j.v, { w: Z, h: Z, caido: !!j.m })); return el; };
    if (res) { const x = r.res, a = x.i >= 0 ? this.J(x.i) : null; const c = h('canvas.g'); R.g.classList.add('res'); const jr = h('div.exp', a && c, h('h2', a ? t('expulsoR', { n: a.n }) : t(x.empate ? 'empateR' : 'ninguemR')), x.juiz && h('p', t(x.equipe === 'ino' || (x.equipe === null && false) ? 'juizErrado' : 'juizCerto')), x.equipe && h('p.gr.' + x.equipe, t('eraEq', { e: t('eq_' + x.equipe) })), x.funcao && h('p', t('eraFu', { f: t('f_' + x.funcao) })), x.restam !== null && h('p.dica', t('restam', { n: x.restam })), soma.get(-1) ? h('p.dica', `${t('pular')}: ${soma.get(-1)}`) : null); poe(R.g, jr, h('div.cartoes.mini', e.js.filter((j) => soma.get(j.i)).map(cart))); if (a) retrato(c, a.v, { w: 90, h: 115, inteiro: true, triste: true }); }
    else { R.g.classList.remove('res'); poe(R.g, ...[...e.js].sort((a, b) => a.m - b.m || a.i - b.i).map(cart)); }
    const pes = []; if (vota && eu?.vivo) { const pulo = r.etapa === 'decisao' ? t('manter') : t('pular'); if (this.o.config().podePular || r.etapa !== 'votacao') pes.push(bt(pulo + (eu.voto === -1 ? ' ✓' : ''), () => { this.a({ a: 'votar', i: -1 }); som.toque('voto'); }, { off: !pode, c: eu.voto === -1 ? 'p' : '' })); if (eu.hab?.f === 'prefeito' && (eu.hab.usos !== 0 || eu.duplo)) pes.push(bt(t(eu.duplo ? 'duploAtivo' : 'votoDuplo'), () => this.a({ a: 'duplo' }), { ic: 'prefeito', off: eu.duplo, c: eu.duplo ? 'p' : '' })); if (eu.hab?.f === 'juiz' && eu.hab.usos !== 0 && !eu.juiz) pes.push(h('span.dica', t('julgarN'))); }
    poe(R.pe, ...pes); this.lateral(); this.cronometros();
  }
  get julgando() { return this.podeJulgar(); }
  podeJulgar() { const e = this.e, eu = e.eu; return eu?.vivo && eu.hab?.f === 'juiz' && eu.hab.usos !== 0 && eu.juiz && ['votacao', 'turno2', 'decisao'].includes(e.re?.etapa); }
  lateral() {
    const R = this.reu; if (R.latAba === R.aba && R.lat.firstChild) return; R.latAba = R.aba; const ab = (k, n, i) => bt(t(n), () => { R.aba = k; this.lateral(); }, { ic: i, c: R.aba === k ? 'p' : '' }); let corpo;
    if (R.aba === 'chat') { corpo = this.chat.el; this.chat.ajusta(); } else corpo = h('div.cad', h('p.dica', t('cadernoD')), h('textarea', { maxLength: 1500, 'aria-label': t('caderno'), oninput: (e) => { this.notas = e.target.value; this.guarda(); } }, this.notas), h('b', t('historicoR')), ...this.histRe.slice(0, -1).map((x) => h('p', `${x.n}. ${this.J(x.por)?.n}: ${x.res ? (x.res.i >= 0 ? t('expulsoR', { n: this.J(x.res.i)?.n }) : t('ninguemR')) : '—'}`)));
    poe(R.lat, h('div.abas', ab('chat', 'chat', 'chat'), this.e.eu && ab('cad', 'caderno', 'caderno')), corpo); this.chat.lista.scrollTop = 1e9;
  }
  // ---------- fim ----------
  telaFim() {
    const f = this.e.fim, eu = this.e.eu, meu = f.js.find((j) => j.i === eu?.i), v = meu?.venceu; fechaTudo(); this.mini = null; som.toque(!meu || v ? 'vitoria' : 'derrota'); const g = h('div.elenco'), el = h('div.cheia.fim.' + f.equipe, h('h1', meu ? t(v ? 'vitoria' : 'derrota') : t('venceram', { e: t('eq_' + f.equipe) })), h('p', meu && t('venceram', { e: t('eq_' + f.equipe) }) + '. ', t('fm_' + f.motivo)), g, this.elG = h('div.ganho', { role: 'status' }), h('footer', this.o.treino() ? bt(t('voltar'), () => this.o.sair(), { c: 'p' }) : [this.o.dono() ? bt(t('voltarSaguao'), () => this.o.envia({ t: 'voltarSaguao' }), { c: 'p' }) : h('span.dica', t('esperaSaguao')), bt(t('sair'), () => this.o.sair())]));
    for (const j of [...f.js].sort((a, b) => (b.equipe === f.equipe) - (a.equipe === f.equipe))) { const c = h('canvas'); g.append(h('div.fj.' + j.equipe + (j.venceu ? '.v' : ''), c, h('b', j.nome), h('small', icone(j.funcao), t('f_' + j.funcao) + (j.copiada ? ` → ${t('f_' + j.copiada)}` : '')), h('small', j.fora ? t('saiuP') : `${j.equipe === 'ino' ? `${t('tarefasT')}: ${j.tarefas}` : `${t('st_eliminacoes')}: ${j.est.mortes}`}`))); retrato(c, j.visual, { w: tela.h > 480 ? 72 : 44, h: tela.h > 480 ? 92 : 56, inteiro: true, gesto: j.venceu ? 'comemora' : null, triste: !j.venceu, fase: j.i }); }
    this.centro.append(el); this.mostraGanho(); el.querySelector('footer button')?.focus();
  }
  mostraGanho() { const m = this.ganho; if (!m || !this.elG) return; poe(this.elG, m.motivo ? h('span.dica', t(m.motivo)) : h('b', t('ganhou', { x: m.xp, i: m.ic })), m.subiu ? h('b.sobe', t('subiuNivel', { n: m.nivel })) : ''); }
}
void MINIJOGOS; void TEXTOS;
