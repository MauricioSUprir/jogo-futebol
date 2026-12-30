// Ponto de partida: junta rede, treino e telas, e roda o laço de desenho.
import { definirLingua, t } from '/shared/i18n.js'; import { OFICIAL, limpaVisual, limpaConfig, VERSAO } from '/shared/config.js'; import { prefs, salva } from './loja.js'; import { h, poe, bt, icone, app, aviso, ajustaTela, aoAjustar, telaCheia, fechaTudo, temJanela, janela } from './ui.js'; import { Vista } from './vista.js'; import { Rede, api, SEM } from './rede.js'; import { Treino } from './treino.js'; import { TelaPartida } from './partida.js'; import { TelaSala } from './sala.js'; import { Menu } from './menus.js'; import { som } from './som.js'; import { logoSVG } from './marca.js';
if (!prefs.lingua) salva({ lingua: { pt: 'pt', es: 'es' }[(navigator.language || 'pt').slice(0, 2)] || 'en' });
const lingua = () => { definirLingua(prefs.lingua); document.documentElement.lang = prefs.lingua === 'pt' ? 'pt-BR' : prefs.lingua; }, texto = () => app.style.setProperty('--tx', prefs.texto); lingua(); texto(); prefs.faixaReal = prefs.faixa;
if (prefs.visual) prefs.visual = limpaVisual(prefs.visual);
const cv = document.getElementById('jogo'), palco = document.getElementById('palco'), lig = document.getElementById('ligacao'), vista = new Vista(cv);
let onde = 'menu', treino = null, sala = null, meuId = null, conta = null, est = null, espera = null, instala = null;
const envia = (m) => (treino ? treino.envia(m) : rede.envia(m));
const menu = new Menu({ conta: () => conta, poeConta: (c) => { conta = c; if (c) prefs.faixaReal = c.faixa; }, envia, online, treinar, sair, lingua: () => { lingua(); refaz(); }, texto: () => { texto(); }, instalar: () => instala, recomeca: () => { if (rede.ws) rede.apresenta(); } });
const meuI = () => meuId;
const partida = () => new TelaPartida({ vista, envia, sair, menu: () => menu.config(true), config: () => (treino ? treino.g.cfg : sala?.config || limpaConfig()), dono: () => sala?.anfitriao === meuId, meuId: meuI, treino: () => !!treino, ping: () => (treino ? 0 : rede.ping) }); const saguao = () => new TelaSala({ vista, envia, sair, meuId: meuI, visual: () => menu.visual() });
let tp = partida(), ts = saguao();
function refaz() { if (onde === 'menu') menu.mostra(); }
function vai(x) { if (onde === x && palco.firstChild) return; onde = x; fechaTudo(); vista.livre = false; poe(palco, x === 'menu' ? menu.el : x === 'sala' ? ts.el : tp.el); if (x === 'menu') { menu.mostra(); vista.limpa(); est = null; } cv.style.display = x === 'menu' ? 'none' : ''; som.musica(x === 'menu' ? 'menu' : x === 'sala' ? 'lobby' : est?.mapa || 'menu'); }
// ---------- mensagens ----------
function recebe(m) {
  switch (m.t) {
    case 'oi': meuId = m.id; if (m.conta) { conta = m.conta; salva({ visual: conta.visual, nome: conta.nome }); } else if (m.contaInvalida) { conta = null; salva({ conta: '' }); } prefs.faixaReal = m.faixa; if (onde === 'menu') menu.mostra(); if (espera) { const f = espera; espera = null; f(); } return;
    case 'entrou': return; case 'semSala': if (!treino && (onde === 'sala' || onde === 'partida')) { sala = null; vai('menu'); } return;
    case 'sala': if (treino) return; sala = m; if (m.anfitriao === meuId) salva({ regras: m.config }); if (onde === 'menu') { vai(m.estado === 'saguao' ? 'sala' : 'partida'); } ts.sala(m); return;
    case 'treino': return; case 'lista': return menu.lista?.(m); case 'aviso': aviso(m.k === 'novoAnfitriao' ? t('a_novoAnfitriao', { n: m.nome }) : t('a_' + m.k)); if (m.k === 'protegido' || m.k === 'protecaoUsada' || m.k === 'escudoDado') som.toque('escudo'); return; case 'erro': return aviso(t(m.k), 'per');
    case 'expulsoSala': sala = null; vai('menu'); return aviso(t('expulsoSala'), 'per'); case 'manutencao': sala = null; vai('menu'); return aviso(t('manutencao'), 'per'); case 'outraAba': rede.desliga(); { const j = janela('INFILTRATED', h('p', t('outraAba')), { presa: true, c: 'peq', pe: [bt(t('usarAqui'), () => { j.fecha(); rede.liga(); }, { c: 'p' })] }); } return;
    case 'estado': { est = m; const lob = m.fase === 'lobby'; if (vista.mapaId !== m.mapa) vista.limpa(); vista.estado(m); if (lob) { ts.estado(m); vai('sala'); } else { tp.estado(m); vai('partida'); const crit = m.fase === 'jogo' && (m.sab?.critica || m.sab?.oxigenio || m.sab?.energia); som.musica(m.fase === 'fim' ? 'lobby' : m.fase === 'reuniao' || crit ? 'tensa' : m.mapa); } if (m.fase === 'fim' && conta && !treino) setTimeout(() => api('eu').then((r) => { conta = r.conta; }).catch(() => {}), 2500); return; }
    case 'q': vista.quadro(m); if (onde === 'partida') tp.atualizaPainel(m); return;
    case 'chat': return onde === 'sala' ? ts.recebe(m) : tp.recebe(m); default: tp.recebe(m);
  }
}
let acorda; const rede = new Rede(recebe, (s, n) => { clearTimeout(acorda); if (s === 'ok') { lig.className = ''; return; } const mostra = (k) => { lig.className = 'on'; poe(lig, h('span.gira'), t(k), bt(t('cancelar'), () => { espera = null; rede.desliga(); lig.className = ''; sala = null; vai('menu'); })); }; if (s === 'caiu' || (sala && s === 'volta')) mostra('reconectando'); else if (espera) { mostra(n > 1 ? 'acordando' : 'conectando'); acorda = setTimeout(() => espera && mostra('acordando'), 5000); if (n > 14) { espera = null; rede.desliga(); lig.className = ''; aviso(t('semServidor'), 'per'); } } });
function online(f) { if (SEM) return aviso(t('soRobos')); if (rede.ok) return f(); espera = f; rede.liga(); if (rede.ws && !rede.ok) rede.est('indo', rede.tenta); }
function treinar(o) { rede.desliga(); sala = null; vista.limpa(); tp = partida(); treino = new Treino(o, recebe); }
function sair() { fechaTudo(); if (treino) { treino.desliga(); treino = null; vai('menu'); rede.liga(); } else { rede.envia({ t: 'sair' }); sala = null; vai('menu'); } }
// ---------- toque ----------
let ap = false, ultA = 0; cv.addEventListener('pointerdown', (e) => { if (e.button > 0) return; ap = true; ultA = performance.now(); try { cv.setPointerCapture(e.pointerId); } catch { /* evento sintético */ } if ((onde === 'sala' ? ts : tp).toque(e) === 'meu') ap = false; e.preventDefault(); }); cv.addEventListener('pointermove', (e) => { if (!ap || performance.now() - ultA < 160) return; ultA = performance.now(); (onde === 'sala' ? ts : tp).toque(e); }); for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { ap = false; }); cv.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (temJanela() || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || onde !== 'partida') return; if (e.key === 'Escape') menu.config(true); if (e.key === 'm' && est?.fase === 'jogo') tp.abreMapa(); });
// no celular, o primeiro toque entra em tela cheia deitada (onde o navegador deixa)
addEventListener('pointerup', () => { if (matchMedia('(pointer: coarse)').matches && !matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) telaCheia(); }, { once: true });
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instala = () => { e.prompt(); instala = null; }; });
// ---------- laço ----------
const fps = document.getElementById('fps'); let ult = performance.now(), qf = 0; aoAjustar.add(() => {}); ajustaTela();
function laco(a) { requestAnimationFrame(laco); const dt = Math.min(0.1, (a - ult) / 1000); ult = a; try { if (onde === 'menu') menu.desenha(dt); else { if (est?.fase === 'reuniao' || est?.fase === 'fim') { if (++qf % 6 === 0) vista.desenha(dt * 6); else return; } else { vista.trabalhando = !!tp.mini; vista.flutua = est?.mapa === 'estacao' && vista.rel % 60 > 45; vista.desenha(dt, onde === 'partida' ? tp.alvoCamera() : null); } if (onde === 'partida') tp.quadro(); } fps.textContent = prefs.fps && onde !== 'menu' ? Math.round(vista.fps) + ' FPS' : ''; } catch (e) { if (!window.__err) { window.__err = e; console.error(e); } } }
// ---------- começo ----------
document.querySelector('#abertura .marca').innerHTML = logoSVG() + `<p>${t('lemaL')}</p>`;
document.fonts?.load('700 20px Rajdhani').catch(() => {}); vai('menu'); setTimeout(() => document.getElementById('abertura').classList.add('fim'), prefs.menosMov ? 200 : 1500);
const convite = new URLSearchParams(location.search).get('sala'); const segue = () => { menu.mostra(); rede.liga(); if (convite && /^[A-Za-z]{6}$/.test(convite)) { history.replaceState(null, '', '/'); online(() => rede.envia({ t: 'entrar', codigo: convite })); } };
if (!prefs.nome || !prefs.visual || !prefs.faixa) { prefs.visual = limpaVisual(prefs.visual || OFICIAL); menu.boasVindas(segue); } else segue(); requestAnimationFrame(laco);
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('/sw.js').catch(() => {});
if (new URLSearchParams(location.search).has('teste')) window.__inf = { vista, get tp() { return tp; }, get ts() { return ts; }, get est() { return est; }, get treino() { return treino; }, get sala() { return sala; }, rede, menu, prefs, envia }; void icone; void VERSAO;
