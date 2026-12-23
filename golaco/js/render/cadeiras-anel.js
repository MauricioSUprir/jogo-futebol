// A grade de cadeiras em volta de um ANEL (item 152: saiu do cadeiras-dados.js SEM mudar uma conta): o Maracanã (estadio-planta.js) e
// as famílias genéricas (estadio-generico.js) — só com um estádio de forma própria. PURO: sem three.js nem DOM. A explicação inteira
// está no cadeiras-dados.js, que reexporta tudo daqui.
import { CADEIRA, NO_PISO, FAIXA_PISO, CADEIRAS3D, sorteioCelula, blocoDe } from './cadeiras-golaco.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// a profundidade por metro de uma fileira (criarGradeAnel: dS = a·s + (b − a)·s²/2 com q = b − a, e a inversa) — funções do
// módulo no lugar das que cada chamada criava (a mesma conta)
const dSde = (a, q, s) => a * s + (q * s * s) / 2;

function sDde(a, q, d) {
  if (Math.abs(q) < 1e-9 * Math.max(1, a)) return d / Math.max(1e-9, a);
  const disc = a * a + 2 * q * d;
  return disc <= 0 ? -a / q : (-a + Math.sqrt(disc)) / q;
}

// ------------------------------------------------------------------ as plantas curvas (anel)
// o maior giro da fileira na largura de uma cadeira (por metro; ~raio de 5 m): a quina da 1ª fileira fica sem cadeira
const GIRO_MAX = (6 * Math.PI) / 180;

/** Quantas fileiras de `CADEIRA.fileira` cabem numa faixa de d m (a última fica com o que sobra: 0,6–1,4 m). */
export const nFileirasEm = d => (d < 0.75 * CADEIRA.fileira ? 0 : Math.floor((d + 0.25 * CADEIRA.fileira) / CADEIRA.fileira));

/**
 * A grade de uma planta CURVA (a tigela do Maracanã, as genéricas): as fileiras em faixas de s (a fração da profundidade)
 * e, em cada fileira, as cadeiras pelo u da textura (ladrilhos: cada ladrilho tem 2 metades; a metade que começa com a
 * escada tem a fração `corredor` dela de escada; `n` cadeiras iguais por metade). A = {
 *   faixas: [[s0, s1]…] as faixas de cadeira,
 *   profMedia: m (a profundidade média da arquibancada, para o número de fileiras de cada faixa — sem `metrico`),
 *   metrico (as genéricas, item 69 PR 4): {dS(th, s) → m da 1ª fileira até s pela perpendicular da fileira, sD(th, d) → a
 *     inversa, dp(th) → [a, b] (dS = a·s + (b − a)·s²/2: a mesma conta, de uma vez), amostras: [θ…] onde há
 *     arquibancada} — as fileiras POR METRO: na faixa, a fileira j vai de j·0,8 a
 *     (j + 1)·0,8 m da frente dela em cada θ; a última de cada θ fica com o que sobra (0,6–1,4 m) e, onde a faixa é mais
 *     rasa, as de trás não existem (o lado raso tem menos fileiras, não fileiras mais finas),
 *   perfil(s, th) → y, ponto(th, s) → [x, z], vDe(s) → v (linear em cada faixa),
 *   trechos: [{uDe(th, s), thDe(u, s), u0, u1}] (a volta inteira ou cada lado reto),
 *   corredor (fração da metade do ladrilho) ou corredorDe(r) (a da fileira r: a escada de largura fixa em metros),
 *   escadasPorLadrilho: 2 (cada metade começa com a escada) ou 1 (só a 1ª),
 *   meiaMedia(s) → m de uma metade de ladrilho na fileira s,
 *   existe(th, fileira, x, z, yPiso, lim) → a cadeira existe ali (tem arquibancada, é cadeira e não é a boca do túnel; lim
 *     = [s0, s1, sAssento] da fileira em th),
 *   setor(x, z)
 * }. Devolve a mesma interface da gradeGolaco (fileiras = a lista; cada uma {k (índice da frente), f (0 = a de cima), s0,
 * s1, sAssento (por metro: os de uma volta típica), v0, vm, v1, n (cadeiras por metade de ladrilho; nh: por metade), c
 * (o corredor), faixa, iFaixa (da frente, na faixa), nFaixa}) e mais `limites(r, th)` → [s0, s1, sAssento] da fileira em
 * th (null: não existe ali).
 */
export function criarGradeAnel(A) {
  const M = A.metrico ?? null, PF = CADEIRA.fileira;
  // (o ponto das bordas da cadeira: A.pontoBorda(th, s, out) — a mesma conta do A.ponto, escrita em out e sem mexer no θ que
  // ele guarda — ou o A.ponto)
  const pontoBorda = A.pontoBorda ?? A.ponto;
  const e2 = (A.escadasPorLadrilho ?? 2) === 2;
  const fileiras = [], faixas = [];
  A.faixas.forEach(([s0, s1], fx) => {
    const F = { s0, s1, n: 0, k0: fileiras.length, dTip: 0 };
    faixas.push(F);
    if (M) {
      // o maior número de fileiras da faixa pela volta; as fileiras típicas pela profundidade mediana
      const ds = M.amostras.map(th => M.dS(th, s1) - M.dS(th, s0)).sort((a, b) => a - b);
      for (const d of ds) F.n = Math.max(F.n, nFileirasEm(d));
      F.dTip = ds.length ? ds[ds.length >> 1] : 0;
      for (let k = 0; k < F.n; k++) {
        const fr = d => s0 + (s1 - s0) * clamp(d / Math.max(1e-6, F.dTip), 0, 1);
        fileiras.push({ s0: fr(k * PF), s1: k + 1 >= F.n ? s1 : fr((k + 1) * PF), sAssento: fr((k + NO_PISO) * PF), faixa: fx, iFaixa: k, nFaixa: F.n });
      }
      return;
    }
    // (uma faixa mais rasa que ~3/4 de fileira fica sem cadeira: o corredor entre os anéis de uma arquibancada que divide
    // o perfil das outras)
    if ((s1 - s0) * A.profMedia < 0.75 * CADEIRA.fileira) return;
    const n = Math.max(1, Math.round(((s1 - s0) * A.profMedia) / CADEIRA.fileira));
    F.n = n;
    for (let k = 0; k < n; k++) {
      const a = s0 + ((s1 - s0) * k) / n, b = s0 + ((s1 - s0) * (k + 1)) / n;
      fileiras.push({ s0: a, s1: b, faixa: fx, iFaixa: k, nFaixa: n });
    }
  });
  const NF = fileiras.length;
  fileiras.forEach((r, k) => {
    r.k = k; r.f = NF - 1 - k;
    if (M) {
      // a textura: cada faixa em fileiras de altura igual (de vDe(s0) a vDe(s1) da faixa)
      const F = faixas[r.faixa], va = A.vDe(F.s0), vb = A.vDe(F.s1);
      r.v0 = va + ((vb - va) * r.iFaixa) / F.n; r.v1 = va + ((vb - va) * (r.iFaixa + 1)) / F.n;
    } else {
      r.v0 = A.vDe(r.s0); r.v1 = A.vDe(r.s1);
      r.sAssento = r.s0 + NO_PISO * (r.s1 - r.s0);
    }
    r.vm = r.v0 + FAIXA_PISO * (r.v1 - r.v0);
    // a escada: a fração da metade (fixa, ou a de 1,2 m nesta fileira) e as cadeiras por metade — a largura ≥ 0,5 m na
    // fileira média (≤ 28 entre escadas)
    r.c = A.corredorDe ? A.corredorDe(r) : A.corredor;
    const ch = h => (e2 || h === 0 ? r.c : 0);
    r.nh = [0, 1].map(h => clamp(Math.floor((A.meiaMedia(r.sAssento) * (1 - ch(h))) / CADEIRA.largura + 1e-6), 1, CADEIRA.entreEscadas));
    r.n = r.nh[0];
  });
  const corredorDe = (r, h) => (e2 || h === 0 ? r.c : 0);
  /** [s0, s1, sAssento] da fileira r no ângulo th (null: por metro, a fileira não existe ali). */
  function limites(r, th) { return limitesEm(r, th, [0, 0, 0]); }
  /** limites(r, th) escritos em `out` (devolve out, ou null). */
  function limitesEm(r, th, out) {
    if (!M) { out[0] = r.s0; out[1] = r.s1; out[2] = r.sAssento; return out; }
    // (a profundidade em th uma vez só: M.dp(th) → [a, b], dS = a·s + (b − a)·s²/2 e a inversa)
    const [a, b] = M.dp(th), q = b - a;
    const F = faixas[r.faixa], d0 = dSde(a, q, F.s0), n = nFileirasEm(dSde(a, q, F.s1) - d0), j = r.iFaixa;
    if (j >= n) return null;
    out[0] = sDde(a, q, d0 + j * PF); out[1] = j + 1 >= n ? F.s1 : sDde(a, q, d0 + (j + 1) * PF); out[2] = sDde(a, q, d0 + (j + NO_PISO) * PF);
    return out;
  }
  // (a conta de cada cadeira em espaços guardados: os limites dela, o ponto das bordas e o rumo/largura — lidos ali mesmo e
  // no existe, que não os guarda; a cadeira devolvida é sempre um objeto novo. Menos lixo por cadeira, as mesmas contas)
  const _L = [0, 0, 0], _pb = [0, 0], _geo = { rumo: 0, larg: 0, giro: 0 };
  /** Só o sAssento dos limites (o 3º): a mesma conta, sem as outras duas inversas; null onde a fileira não existe. */
  function sAssentoEm(r, th) {
    const [a, b] = M.dp(th), q = b - a;
    const F = faixas[r.faixa], d0 = dSde(a, q, F.s0), n = nFileirasEm(dSde(a, q, F.s1) - d0), j = r.iFaixa;
    return j >= n ? null : sDde(a, q, d0 + (j + NO_PISO) * PF);
  }
  /** A fileira que contém s (no ângulo th, por metro; null fora das faixas de cadeira). */
  function fileiraDe(s, th = 0) {
    if (M) {
      for (const F of faixas) {
        if (!F.n || s < F.s0 - 1e-9 || s > F.s1 + 1e-9) continue;
        const d0 = M.dS(th, F.s0), n = nFileirasEm(M.dS(th, F.s1) - d0);
        if (!n) return null;
        return fileiras[F.k0 + clamp(Math.floor((M.dS(th, s) - d0) / PF), 0, n - 1)];
      }
      return null;
    }
    let lo = 0, hi = NF - 1;
    if (!NF || s < fileiras[0].s0 || s > fileiras[NF - 1].s1) return null;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (fileiras[m].s0 <= s) lo = m; else hi = m - 1; }
    const r = fileiras[lo];
    return s <= r.s1 + 1e-9 ? r : null;
  }
  /** u do centro da cadeira (ladrilho t, metade h, cadeira i) na fileira r. */
  const uCentro = (r, t, h, i) => { const c = corredorDe(r, h); return t + h / 2 + (c + ((i + 0.5) * (1 - c)) / r.nh[h]) / 2; };
  /** O rumo da cadeira (perpendicular à fileira, para dentro: a tangente da fileira em th) e a largura de verdade dela. */
  function rumoLargura(tr, r, h, u, th, sA, x, z) {
    // as bordas dela estão a ±(1 − c)/(4n) do centro em u; o ponto da fileira em cada uma: por metro o s dela muda com o
    // ângulo (a fileira não é a curva de s constante; o sAssento dos limites ali, ou sA onde ela não existe)
    const du = (1 - corredorDe(r, h)) / (4 * r.nh[h]);
    const t1 = tr.thDe(u - du, sA), [x1, z1] = pontoBorda(t1, M ? (sAssentoEm(r, t1) ?? sA) : sA, _pb);
    const t2 = tr.thDe(u + du, sA), [x2, z2] = pontoBorda(t2, M ? (sAssentoEm(r, t2) ?? sA) : sA, _pb);
    // a direção da fileira: a tangente no centro (nas plantas por fração, como antes) ou, por metro, a corda entre as bordas
    // (a tangente pontual pegava as quinas da fileira por metro e virava a cadeira até 80° da vizinha)
    let tx, tz;
    if (M) { tx = x2 - x1; tz = z2 - z1; } else { const e = 1e-3, [xa, za] = A.ponto(th - e, sA), [xb, zb] = A.ponto(th + e, sA); tx = xb - xa; tz = zb - za; }
    const lt = Math.hypot(tx, tz) || 1; tx /= lt; tz /= lt;
    let nx = -tz, nz = tx;
    if (nx * -x + nz * -z < 0) { nx = -nx; nz = -nz; }
    // (por metro: o dobro da MENOR meia largura, com 6% de folga — onde a curva aperta a fileira, a meia largura da vizinha
    // é menor que a desta e a cadeira 3D passava dela 1 cm; nas plantas por fração, a distância entre as bordas, como antes)
    // (as duas meias cordas uma vez só: a largura e o giro usam as mesmas)
    const ax = x - x1, az = z - z1, bx = x2 - x, bz = z2 - z, la = Math.hypot(ax, az), lb = Math.hypot(bx, bz);
    const larg = M ? 1.88 * Math.min(la, lb) : Math.hypot(x2 - x1, z2 - z1);
    // o quanto a fileira vira na largura da cadeira (o ângulo entre as duas meias cordas)
    const giro = Math.acos(clamp((ax * bx + az * bz) / ((la * lb) || 1), -1, 1));
    _geo.rumo = Math.atan2(nz, nx); _geo.larg = larg; _geo.giro = giro;
    return _geo;
  }
  /**
   * A cadeira da fileira r no trecho tr com u (o centro), ou null (não existe ali). leve: sem o rumo e a largura (os
   * lugares da torcida só precisam de onde ela fica: 2 inversas de u a menos por lugar; por metro, a conta é feita igual).
   */
  function assentoU(tr, ti, r, t, h, i, leve = false) {
    const u = uCentro(r, t, h, i), nh = r.nh[h];
    if (u < tr.u0 || u > tr.u1) return null;
    // o θ e os limites da fileira r no u (por metro, nos lados abertos o θ depende do s: duas voltas)
    let th = tr.thDe(u, r.sAssento), L = limitesEm(r, th, _L);
    if (M && L && tr.k !== -1) { th = tr.thDe(u, L[2]); L = limitesEm(r, th, _L); }
    if (!L) return null;
    const sA = L[2];
    const [x, z] = A.ponto(th, sA);
    const y = A.perfil(L[0], th);
    // (por metro, o rumo e a largura entram na conta de onde a cadeira existe: o mesmo resultado leve ou não)
    const geo = M || !leve ? rumoLargura(tr, r, h, u, th, sA, x, z) : null;
    // (por metro: na quina da 1ª fileira a fileira vira em poucos metros — nenhuma cadeira onde ela vira mais que
    // GIRO_MAX na largura de uma cadeira: a 3D passava da vizinha e a borda dela entrava na escada)
    if (M && geo.giro > GIRO_MAX) return null;
    if (!A.existe(th, r, x, z, y, L, geo)) return null;
    const chave = ((ti * NF + r.k) * 100003 + (t + 50000) * 2 + h) * 32 + i;
    if (leve) return { setor: A.setor(x, z), f: r.f, a: (t * 2 + h) * CADEIRA.entreEscadas + i, k: r.k, t, h, i, n: nh, x, y, z, chave, th, s: sA };
    return { setor: A.setor(x, z), f: r.f, a: (t * 2 + h) * CADEIRA.entreEscadas + i, k: r.k, t, h, i, n: nh, x, y, z, rumo: geo.rumo, larg: geo.larg, chave, th, s: sA };
  }
  // os blocos: em cada trecho, cada metade de ladrilho × 4 fileiras da mesma faixa (só as cadeiras que existem)
  const blocos = [], ref = [], visto = [];
  const NB = CADEIRAS3D.fileirasBloco;
  A.trechos.forEach((tr, ti) => {
    const tA = Math.floor(tr.u0), tB = Math.ceil(tr.u1);
    for (let k0 = 0; k0 < NF;) {
      let k1 = k0;
      while (k1 < NF && k1 - k0 < NB && fileiras[k1].faixa === fileiras[k0].faixa) k1++;
      for (let t = tA; t < tB; t++) for (let h = 0; h < 2; h++) {
        // a caixa pelas 4 quinas (a lista de cadeiras só quando o bloco chega perto: assentosDoBloco)
        const quinas = [];
        // (a mesma cadeira pedida de novo no bloco — o bloco de 1 fileira, a metade com 1 ou 2 cadeiras, o meio da 1ª e da
        // última fileira de novo na volta pelo meio — sai da conta já feita: as mesmas cadeiras na mesma ordem)
        visto.length = 0;
        const quina = (k, i) => { for (let v = 0; v < visto.length; v += 2) if (visto[v] === k * 64 + i) return visto[v + 1]; const q = assentoU(tr, ti, fileiras[k], t, h, i); visto.push(k * 64 + i, q); return q; };
        // (as 4 quinas e o meio da 1ª e da última fileira: a fileira curva estufa no meio)
        for (const k of [k0, k1 - 1]) { const nn = fileiras[k].nh[h]; for (const i of [0, nn >> 1, nn - 1]) { const q = quina(k, i); if (q) quinas.push(q); } }
        if (!quinas.length) {
          // a metade pode existir só no meio (a ponta de um lado aberto, o túnel; por metro: as de trás só onde é fundo)
          const ks = M ? Array.from({ length: k1 - k0 }, (_, j) => k0 + j) : [(k0 + k1 - 1) >> 1];
          for (const k of ks) { const q = quina(k, fileiras[k].nh[h] >> 1); if (q) { quinas.push(q); break; } }
          if (!quinas.length) continue;
        }
        let n = 0;
        for (let k = k0; k < k1; k++) n += fileiras[k].nh[h];
        const b = blocoDe(quinas, { trecho: ti, k0, k1, t, h });
        b.n = n;
        b.setor = A.setor(b.c[0], b.c[2]);
        delete b._as;
        blocos.push(b); ref.push(null);
      }
      k0 = k1;
    }
  });
  function assentosDoBloco(i) {
    if (ref[i]) return ref[i];
    const b = blocos[i], tr = A.trechos[b.trecho], as = [];
    for (let k = b.k0; k < b.k1; k++) { const r = fileiras[k]; for (let ii = 0; ii < r.nh[b.h]; ii++) { const q = assentoU(tr, b.trecho, r, b.t, b.h, ii); if (q) as.push(q); } }
    ref[i] = as;
    // a caixa da máscara por TODAS as cadeiras do bloco (a das quinas deixava de fora as do meio quando faltava uma quina:
    // o vomitório, o túnel, a ponta de um lado aberto)
    if (as.length) b.caixa = blocoDe(as).caixa;
    return as;
  }
  /** Todas as cadeiras (lento: ~0,1 s para 80 mil; os testes e a capacidade). */
  function iterar(cb) {
    A.trechos.forEach((tr, ti) => {
      for (const r of fileiras) for (let t = Math.floor(tr.u0); t < Math.ceil(tr.u1); t++) for (let h = 0; h < 2; h++) for (let i = 0; i < r.nh[h]; i++) { const q = assentoU(tr, ti, r, t, h, i); if (q) cb(q); }
    });
  }
  /**
   * A cadeira em que cai o ponto (th, s) do trecho ti (o lugar de um torcedor puxado para a cadeira da grade): null na
   * escada, fora das fileiras ou onde a cadeira não existe. leve: sem o rumo e a largura (assentoU).
   */
  function assentoEm(th, s, ti = 0, leve = false) {
    const r = fileiraDe(s, th), tr = A.trechos[ti];
    if (!r || !tr) return null;
    const L = limites(r, th);
    if (!L) return null;
    const u = tr.uDe(th, L[2]), t = Math.floor(u), w = u - t, h = w >= 0.5 ? 1 : 0, q = (w - h / 2) * 2;
    const c = corredorDe(r, h);
    if (q < c) return null;
    const i = Math.min(r.nh[h] - 1, Math.floor(((q - c) / (1 - c)) * r.nh[h]));
    return assentoU(tr, ti, r, t, h, i, leve);
  }
  return {
    tipo: 'anel', fileiras, NF, corredor: A.corredor ?? null, corredorDe, trechos: A.trechos, metrico: !!M, faixas,
    escadasPorLadrilho: e2 ? 2 : 1, limites, fileiraDe, blocos, assentosDoBloco, iterar, assentoEm,
    get capacidade() { let n = 0; iterar(() => { n++; }); return n; },
  };
}

/**
 * Os anéis de uma faixa de cadeiras em ESCADA (as plantas curvas): [s, sY, v] — y = perfil(sY, th) na coluna th. O
 * bico da fileira (s0, s0), o fundo do piso (s1, s0) e o topo do espelho (s1, s1): a mesma ordem de perfilEmDegraus.
 */
export function aneisEmDegraus(fileiras) {
  const out = [];
  for (const r of fileiras) out.push([r.s0, r.s0, r.v0], [r.s1, r.s0, r.vm], [r.s1, r.s1, r.v1]);
  return out;
}

/**
 * Os anéis da malha em ESCADA de uma planta curva a partir dos nós do perfil `base` (os s dela, em ordem): cada faixa de
 * cadeiras da grade vira os degraus das fileiras dela (aneisEmDegraus); os nós de fora das faixas (as faces, os corredores
 * entre os anéis) ficam como estão ([s, s, vDe(s)]); os de dentro de uma faixa saem (o degrau segue o perfil pelos bicos).
 * Na grade POR METRO cada anel de uma fileira é [s(th), sY(th), v, sRep] (as funções da coluna th: onde a fileira não
 * existe, o anel cai no fim da faixa e o degrau some — área zero; sRep, o s típico, para as colunas e o tipo do trecho).
 */
export function aneisEscada(grade, base, vDe) {
  const corridas = [];
  for (const r of grade.fileiras) {
    const u = corridas[corridas.length - 1];
    if (u && u.faixa === r.faixa) { u.rows.push(r); u.s1 = r.s1; } else corridas.push({ faixa: r.faixa, s0: r.s0, s1: r.s1, rows: [r] });
  }
  if (grade.metrico) for (const c of corridas) { const F = grade.faixas[c.faixa]; c.s0 = F.s0; c.s1 = F.s1; }
  const itens = [];
  for (const s of base) if (!corridas.some(c => s > c.s0 + 1e-9 && s < c.s1 - 1e-9)) itens.push({ s, ordem: s, run: null });
  for (const c of corridas) if (c.s1 > base[0] - 1e-9 && c.s0 < base[base.length - 1] + 1e-9) itens.push({ s: c.s0, ordem: c.s0 + 1e-12, run: c });
  itens.sort((a, b) => a.ordem - b.ordem);
  const out = [];
  const empurra = a => { const l = out[out.length - 1]; if (!l || typeof a[0] === 'function' || typeof l[0] === 'function' || Math.abs(l[0] - a[0]) > 1e-7 || Math.abs(l[1] - a[1]) > 1e-7) out.push(a); };
  for (const it of itens) {
    if (!it.run) { empurra([it.s, it.s, vDe(it.s)]); continue; }
    if (!grade.metrico) { for (const a of aneisEmDegraus(it.run.rows)) empurra(a); continue; }
    const fim = grade.faixas[it.run.faixa].s1;
    for (const r of it.run.rows) {
      const s0 = th => grade.limites(r, th)?.[0] ?? fim, s1 = th => grade.limites(r, th)?.[1] ?? fim;
      out.push([s0, s0, r.v0, r.s0], [s1, s0, r.vm, r.s1], [s1, s1, r.v1, r.s1]);
    }
  }
  return out;
}

/**
 * A malha LISA (de longe) passa pelos assentos: y = perfil(s − NO_PISO·Δs) dentro de uma faixa de cadeiras (Δs = a
 * profundidade de uma fileira dela) — o torcedor sentado no piso fica em cima dela como ficava na rampa de antes. Na
 * grade por metro, no ângulo th.
 */
export function sLiso(grade, s, th = 0) {
  const r = grade.fileiraDe(s, th);
  if (!r) return s;
  if (grade.metrico) {
    const L = grade.limites(r, th);
    return L ? Math.max(grade.faixas[r.faixa].s0, s - (L[2] - L[0])) : s;
  }
  let k = r.k;
  while (k > 0 && grade.fileiras[k - 1].faixa === r.faixa) k--;
  return Math.max(grade.fileiras[k].s0, s - NO_PISO * (r.s1 - r.s0));
}

/**
 * O v da textura na fração s (no ângulo th) da malha LISA: na grade por metro, a fileira de th (a célula dela na textura:
 * do bico ao topo do espelho); fora das faixas, ou na grade por fração, vDe(s).
 */
export function vLiso(grade, s, th, vDe) {
  if (!grade.metrico) return vDe(s);
  const r = grade.fileiraDe(s, th);
  if (!r) return vDe(s);
  const L = grade.limites(r, th);
  if (!L) return vDe(s);
  return r.v0 + clamp((s - L[0]) / Math.max(1e-9, L[1] - L[0]), 0, 1) * (r.v1 - r.v0);
}

const tomHex = (h, k) => '#' + [1, 3, 5].map(i => clamp(Math.round(parseInt(h.slice(i, i + 2), 16) * k), 0, 255).toString(16).padStart(2, '0')).join('');

/**
 * A cor de cada cadeira de uma planta curva, por fileira (k, da frente) e pela posição no ladrilho (metade h, cadeira i
 * de n): o padrão da pesquisa — 'tigela-maracana' (amarelo, azul e branco sorteados, mais azul em cima), 'liso', 'misto',
 * 'faixas' (uma cor por anel), 'mosaico' (blocos), 'setores' (as metades alternadas), 'raios' (faixas finas da 2ª cor).
 * opc: {padrao, cores: [c1, c2, c3?], NF (fileiras), faixaDe(k) (o anel da fileira), semente}.
 */
export function pintorAnel(opc) {
  const cs = opc.cores, pal = cs.length >= 2 ? cs : [cs[0], tomHex(cs[0], 0.82)];
  const NF = opc.NF, sem = opc.semente | 0;
  return (k, h, i, n) => {
    const r = sorteioCelula(k, h * 64 + i, sem);
    const xs = h / 2 + ((i + 0.5) / n) / 2;      // posição no ladrilho (0–1), como o xs de antes
    switch (opc.padrao) {
      case 'tigela-maracana': {
        const pes = opc.faixaDe(k) === 0 ? [0.46, 0.24, 0.30] : [0.27, 0.52, 0.21];
        return r < pes[0] ? pal[0] : r < pes[0] + pes[1] ? pal[1] : pal[2] ?? '#e9e9e4';
      }
      case 'misto': return r < 0.56 ? pal[0] : r < 0.86 ? pal[1] : pal[2] ?? pal[0];
      case 'faixas': return pal[Math.min(pal.length - 1, Math.floor((k / NF) * Math.min(3, pal.length)))];
      case 'mosaico': return ((Math.floor(xs * 4) + Math.floor(k / 5)) % 3 === 0) ? pal[1] : pal[0];
      case 'setores': return xs < 0.5 ? pal[0] : pal[1];
      case 'raios': return xs % 0.5 < 0.1 ? pal[1] : pal[0];
      default: return r < 0.9 ? pal[0] : tomHex(pal[0], 0.86);
    }
  };
}
