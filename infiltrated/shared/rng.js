// Sorteio com semente (mulberry32): a mesma semente repete a mesma partida nos testes.
export function criarRng(semente) {
  let a = semente >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.int = (n) => Math.floor(r() * n);
  r.pick = (l) => l[r.int(l.length)];
  r.shuffle = (l) => {
    const c = l.slice();
    for (let i = c.length - 1; i > 0; i--) { const j = r.int(i + 1); [c[i], c[j]] = [c[j], c[i]]; }
    return c;
  };
  return r;
}
