// Ligação com o servidor: WebSocket com volta automática, e a API de contas.
import { VERSAO } from '/shared/config.js'; import { prefs, salva } from './loja.js';
// site sem servidor (GitHub Pages): só o jogo com robôs
export const SEM = !!document.querySelector('meta[name=infiltrated][content=sem-servidor]');
export class Rede {
  constructor(aoReceber, aoEstado) { this.rec = aoReceber; this.est = aoEstado; this.ws = null; this.tenta = 0; this.quer = false; this.ok = false; setInterval(() => this.ok && this.envia({ t: 'ping', c: performance.now() }), 3000); }
  liga() { if (SEM) return; this.quer = true; if (!this.ws) this.abre(); }
  abre() {
    clearTimeout(this.tm); this.est(this.ok || this.tenta ? 'volta' : 'indo', this.tenta); let ws; try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'); } catch { return; } this.ws = ws; const lim = setTimeout(() => ws.readyState === 0 && ws.close(), 25000);
    ws.onopen = () => { clearTimeout(lim); this.apresenta(); }; ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'oi') { this.ok = true; this.tenta = 0; if (m.token) salva({ token: m.token }); this.est('ok'); } if (m.t === 'pong') { this.ping = performance.now() - m.c; return; } this.rec(m); };
    ws.onclose = () => { clearTimeout(lim); if (this.ws !== ws) return; this.ws = null; const era = this.ok; this.ok = false; if (!this.quer) return; this.tenta++; this.est(era ? 'caiu' : 'volta', this.tenta); this.tm = setTimeout(() => this.quer && this.abre(), Math.min(8000, 500 * 1.7 ** this.tenta)); };
  }
  apresenta() { this.envia({ t: 'oi', versao: VERSAO, token: prefs.token || undefined, conta: prefs.conta || undefined, nome: prefs.nome, visual: prefs.visual, faixa: prefs.faixa }); }
  desliga() { this.quer = false; clearTimeout(this.tm); const w = this.ws; this.ws = null; this.ok = false; w?.close(); }
  envia(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
}
export async function api(r, corpo, token = prefs.conta) {
  if (SEM) throw new Error('soRobos'); let x; try { x = await fetch('/api/' + r, { method: corpo ? 'POST' : 'GET', headers: { ...(corpo && { 'content-type': 'application/json' }), ...(token && { authorization: 'Bearer ' + token }) }, body: corpo ? JSON.stringify(corpo) : undefined }); } catch { throw new Error('semServidor'); }
  const j = await x.json().catch(() => ({})); if (!x.ok) throw new Error(j.erro || 'e_servidor'); return j;
}
