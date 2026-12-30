// Grade do mapa: colisão, linha de visão, busca de caminho (A*) e deslocamento sobre o caminho.
// Puro: o servidor usa para mandar no jogo e o cliente usa a MESMA conta para prever o próprio passo.
export const RAIO = 0.32;

export class Nav {
  constructor(mapa) {
    this.w = mapa.w; this.h = mapa.h;
    this.solido = new Uint8Array(this.w * this.h); // não se anda
    this.opaco = new Uint8Array(this.w * this.h); // não se vê através
    this.porta = new Int8Array(this.w * this.h).fill(-1); // índice da sala da porta
    this.esteiras = mapa.esteiras || [];
    this.fechadas = new Set();
    this.solido.set(mapa.solido); this.opaco.set(mapa.opaco); this.porta.set(mapa.porta);
  }
  idx(x, y) { return y * this.w + x; }
  fora(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h; }
  bloqueia(cx, cy) {
    if (this.fora(cx, cy)) return true;
    const i = this.idx(cx, cy);
    return this.solido[i] === 1 || (this.porta[i] >= 0 && this.fechadas.has(this.porta[i]));
  }
  tapa(cx, cy) {
    if (this.fora(cx, cy)) return true;
    const i = this.idx(cx, cy);
    return this.opaco[i] === 1 || (this.porta[i] >= 0 && this.fechadas.has(this.porta[i]));
  }
  // Percorre as células do segmento (DDA). Devolve a fração [0,1] até a primeira célula em que teste() é verdadeiro.
  raio(ax, ay, bx, by, teste) {
    let cx = Math.floor(ax), cy = Math.floor(ay);
    const fx = Math.floor(bx), fy = Math.floor(by);
    const dx = bx - ax, dy = by - ay;
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
    const tdx = dx ? Math.abs(1 / dx) : Infinity, tdy = dy ? Math.abs(1 / dy) : Infinity;
    let tx = dx ? (sx > 0 ? cx + 1 - ax : ax - cx) * tdx : Infinity;
    let ty = dy ? (sy > 0 ? cy + 1 - ay : ay - cy) * tdy : Infinity;
    let t = 0;
    for (let n = 0; n < 400; n++) {
      if (teste(cx, cy)) return t;
      if (cx === fx && cy === fy) return 1;
      if (tx < ty) { t = tx; tx += tdx; cx += sx; } else { t = ty; ty += tdy; cy += sy; }
      if (t > 1) return 1;
    }
    return 1;
  }
  ve(ax, ay, bx, by) { return this.raio(ax, ay, bx, by, (x, y) => this.tapa(x, y)) >= 1; }
  // Passagem livre para o corpo: três linhas paralelas (centro e as duas beiradas).
  livre(ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay);
    if (d < 1e-6) return !this.bloqueia(Math.floor(ax), Math.floor(ay));
    const nx = (-(by - ay) / d) * RAIO, ny = ((bx - ax) / d) * RAIO;
    const t = (x, y) => this.bloqueia(x, y);
    return this.raio(ax, ay, bx, by, t) >= 1 && this.raio(ax + nx, ay + ny, bx + nx, by + ny, t) >= 1 &&
      this.raio(ax - nx, ay - ny, bx - nx, by - ny, t) >= 1;
  }
  // Célula livre mais perto do ponto (clicar numa parede leva até a beirada dela).
  livrePerto(x, y) {
    const cx = Math.floor(x), cy = Math.floor(y);
    if (!this.bloqueia(cx, cy)) return [cx, cy];
    let melhor = null, md = Infinity;
    for (let r = 1; r < 14; r++) {
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r || this.bloqueia(cx + i, cy + j)) continue;
        const d = Math.hypot(cx + i + 0.5 - x, cy + j + 0.5 - y);
        if (d < md) { md = d; melhor = [cx + i, cy + j]; }
      }
      if (melhor && r > md) break;
      if (melhor && r >= 2) break;
    }
    return melhor;
  }
  // Prende o ponto dentro da célula, longe das paredes vizinhas.
  assenta(x, y) {
    const cx = Math.floor(x), cy = Math.floor(y), m = RAIO + 0.02;
    if (this.bloqueia(cx - 1, cy)) x = Math.max(x, cx + m);
    if (this.bloqueia(cx + 1, cy)) x = Math.min(x, cx + 1 - m);
    if (this.bloqueia(cx, cy - 1)) y = Math.max(y, cy + m);
    if (this.bloqueia(cx, cy + 1)) y = Math.min(y, cy + 1 - m);
    return [x, y];
  }
  caminho(ax, ay, bx, by) {
    const ini = this.livrePerto(ax, ay), fim = this.livrePerto(bx, by);
    if (!ini || !fim) return [];
    let alvo = fim[0] === Math.floor(bx) && fim[1] === Math.floor(by) ? [bx, by] : [
      Math.min(Math.max(bx, fim[0] + 0.05), fim[0] + 0.95), Math.min(Math.max(by, fim[1] + 0.05), fim[1] + 0.95)];
    alvo = this.assenta(alvo[0], alvo[1]);
    if (this.livre(ax, ay, alvo[0], alvo[1])) return [alvo];
    const W = this.w, N = W * this.h, s = this.idx(...ini), g = this.idx(...fim);
    const custo = new Float32Array(N).fill(Infinity), pai = new Int32Array(N).fill(-1), feito = new Uint8Array(N);
    const h = (i) => { const dx = Math.abs((i % W) - fim[0]), dy = Math.abs(((i / W) | 0) - fim[1]); return Math.max(dx, dy) + 0.4142 * Math.min(dx, dy); };
    const heap = [[h(s), s]]; custo[s] = 0;
    let perto = s, pertoH = h(s);
    const sobe = (n) => { heap.push(n); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const tira = () => {
      const r = heap[0], u = heap.pop();
      if (heap.length) { heap[0] = u; let i = 0; for (;;) { const l = 2 * i + 1, d = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (d < heap.length && heap[d][0] < heap[m][0]) m = d; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } }
      return r;
    };
    while (heap.length) {
      const [, i] = tira();
      if (feito[i]) continue;
      feito[i] = 1;
      if (i === g) { perto = g; break; }
      if (h(i) < pertoH) { pertoH = h(i); perto = i; }
      const x = i % W, y = (i / W) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        if (this.bloqueia(x + dx, y + dy)) continue;
        if (dx && dy && (this.bloqueia(x + dx, y) || this.bloqueia(x, y + dy))) continue;
        const j = this.idx(x + dx, y + dy), c = custo[i] + (dx && dy ? 1.4142 : 1);
        if (c < custo[j]) { custo[j] = c; pai[j] = i; sobe([c + h(j), j]); }
      }
    }
    const pts = [];
    for (let i = perto; i !== -1 && i !== s; i = pai[i]) pts.push([(i % W) + 0.5, ((i / W) | 0) + 0.5]);
    pts.reverse();
    if (perto === g) { if (pts.length) pts[pts.length - 1] = alvo; else pts.push(alvo); }
    // estica o fio: tira os pontos que dá para pular em linha reta
    const out = []; let px = ax, py = ay, k = 0;
    while (k < pts.length) {
      let j = Math.min(pts.length - 1, k + 28);
      while (j > k && !this.livre(px, py, pts[j][0], pts[j][1])) j--;
      out.push(pts[j]); [px, py] = pts[j]; k = j + 1;
    }
    return out;
  }
  fatorEsteira(x, y, dx, dy) {
    for (const e of this.esteiras) if (x >= e.x && x < e.x + e.w && y >= e.y && y < e.y + e.h) return 1 + 0.4 * (dx * e.dx + dy * e.dy);
    return 1;
  }
  // Anda `dist` pelo caminho; muda corpo {x, y, cam, dir} no lugar. Devolve true se andou. Porta que fechou na frente para o corpo.
  anda(c, dist, fantasma) {
    let andou = false;
    while (dist > 1e-6 && c.cam && c.cam.length) {
      const [tx, ty] = c.cam[0], dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
      if (d < 1e-4) { c.cam.shift(); continue; }
      const f = fantasma ? 1 : this.fatorEsteira(c.x, c.y, dx / d, dy / d);
      const p = Math.min(d, dist * f);
      const nx = c.x + (dx / d) * p, ny = c.y + (dy / d) * p;
      if (!fantasma && this.bloqueia(Math.floor(nx), Math.floor(ny)) && !this.bloqueia(Math.floor(c.x), Math.floor(c.y))) { c.cam = []; break; }
      c.x = nx; c.y = ny; andou = true;
      if (Math.abs(dx) > 0.02) c.dir = dx > 0 ? 1 : -1;
      dist -= p / f;
      if (p >= d - 1e-6) c.cam.shift();
    }
    return andou;
  }
}
