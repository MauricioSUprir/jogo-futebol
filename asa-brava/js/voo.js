// Voo arcade: guinada/arfagem/rolagem com suavização exponencial; soltar de cabeça para baixo faz a meia-volta sozinho.
import { v, frente, quat, volta, lim } from './mat.js';
import { GIRO } from './config.js';

export function criarAviao(P, pos, h = 0) {
  const a = { P, pos: { ...pos }, h, p: 0, r: 0, ax: 0, ay: 0, vel: P.vel, giro: null, espera: 0 };
  atualizar(a); a.antes = { pos: { ...a.pos }, q: a.q };
  return a;
}
function atualizar(a) {
  a.f = frente(a.h, a.p);
  a.v = v(a.f.x * a.vel, a.f.y * a.vel, a.f.z * a.vel);
  a.q = quat(a.h, a.p, a.r + (a.giro ? -a.giro.lado * 2 * Math.PI * a.giro.t / GIRO.dur : 0));
}
/** Comando {x, y} que leva o nariz para a direção `d` (unitária). */
export function rumoPara(a, d, ganho = 2.6) {
  const p = Math.asin(lim(d.y, -1, 1)), h = Math.atan2(-d.x, -d.z), perto = Math.hypot(d.x, d.z);
  return { x: lim(-volta(h - a.h) * ganho * Math.min(1, perto * 3), -1, 1), y: lim(volta(p - a.p) * ganho, -1, 1) };
}
export function iniciarGiro(a, lado) {
  if (a.giro || a.espera > 0) return false;
  a.giro = { lado, t: 0 }; a.espera = GIRO.dur + GIRO.espera;
  return true;
}
/** c: {x, y (−1..1; y > 0 sobe), turbo, freio, nivela} */
export function voar(a, c, dt) {
  const P = a.P;
  a.antes.pos = { ...a.pos }; a.antes.q = a.q;
  const k = 1 - Math.exp(-P.resp * dt);
  a.ax += (lim(c.x, -1, 1) - a.ax) * k; a.ay += (lim(c.y, -1, 1) - a.ay) * k;
  const alvo = c.turbo ? P.turbo : c.freio ? P.freio : P.vel;
  a.vel += (alvo - 14 * a.f.y - a.vel) * (1 - Math.exp(-P.acel * dt));
  const agil = lim(1.25 - 0.45 * (a.vel - P.freio) / (P.turbo - P.freio + 1), 0.75, 1.25);
  a.p += a.ay * P.arfa * agil * dt;
  const de = Math.cos(a.p);
  a.h = volta(a.h - a.ax * P.curva * agil * dt * (de < 0 ? -1 : 1));
  if (c.nivela && Math.abs(c.y) < 0.05 && de > 0) a.p *= Math.exp(-0.45 * dt);
  // de cabeça para baixo e sem puxar: vira a mesma atitude escrita "de pé" (r + 180°) e a rolagem desvira (Immelmann)
  if (de < 0 && Math.abs(c.y) < 0.3) { a.h = volta(a.h + Math.PI); a.p = volta(Math.PI - a.p); a.r = volta(a.r + Math.PI); }
  a.p = volta(a.p);
  a.r = volta(a.r + lim(volta(-a.ax * P.inclina - a.r) * 4.2, -5.2, 5.2) * dt);
  if (a.espera > 0) a.espera -= dt;
  if (a.giro) {
    a.giro.t += dt;
    const lat = a.giro.lado * 55 * Math.sin(Math.PI * Math.min(1, a.giro.t / GIRO.dur)) * dt;
    a.pos.x += Math.cos(a.h) * lat; a.pos.z += -Math.sin(a.h) * lat;
    if (a.giro.t >= GIRO.dur) a.giro = null;
  }
  atualizar(a);
  a.pos.x += a.v.x * dt; a.pos.y += a.v.y * dt; a.pos.z += a.v.z * dt;
}
