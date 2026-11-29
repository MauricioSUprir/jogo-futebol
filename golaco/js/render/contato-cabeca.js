// O CONTATO DA CABEÇA COM A BOLA NO DESENHO (Etapa 5.4, item 49 da FILA: "folga cabeça–bola p95 ≤ 2,5 cm ... compensar só no
// desenho, nunca no RAIO_CABECA"). PURO (sem three.js nem DOM; o teste-ossos usa as mesmas contas em Node). Só desenho: a
// simulação não muda (o hash igual). A física encosta a bola na ESFERA da cabeça do jogo (anim.js RAIO_CABECA 0,115 m em volta
// da junta da cabeça); a cabeça DESENHADA do corpo humano não é essa esfera (a testa fica mais perto da junta, o alto mais
// longe): no toque do cabeceio a bola ficava a −9 a +6 cm da pele (folga mediana −2,8 cm, p95 +5,8 cm nos 55 toques do canhão
// do teste-cabeceio). Aqui, com a bola dentro da zona do toque (a distância da junta da cabeça do JOGO até a bola até TOQUE, e a
// rampa até + ZONA), a cabeça desenhada anda até a pele encostar na bola — a junta da cabeça inteira e o pescoço pela
// metade (as matrizes de pele dos ossos 4 e 3), no máximo MAX para cada lado. A forma da cabeça vem da malha (a LOD0 no
// repouso): o raio da pele por direção numa tabela de latitude × longitude em volta do centro do crânio.
//   criarContatoCabeca(cabeca) → {raio(dx, dy, dz) (o raio da pele numa direção do repouso), aplicar(S, off, pose, bola, J)}.

/** As constantes do contato (m). */
export const CONTATO = {
  // o peso 1 até `toque` da junta da cabeça do JOGO à bola e 0 a toque + zona. A física encosta a 0,225 m (RAIO_CABECA 0,115 +
  // o raio da bola 0,11) em algum instante do passo; no quadro do toque a bola (a de antes do passo) fica a até 0,30 m da
  // junta da pose (a cabeça anda no passo: o canhão do teste-cabeceio, 55 toques, p95 0,295 m)
  toque: 0.30,
  zona: 0.08,
  max: 0.06,       // o quanto a cabeça anda no máximo (para cada lado)
  pescoco: 0.5,    // a fração do deslocamento no osso do pescoço (a pele entre o peito e a cabeça estica sem degrau)
  maos: 0.30,      // com as DUAS mãos a menos disto da bola (segurando: o lateral, o goleiro), nada
  baixo: -0.55,    // a bola abaixo do queixo (o y da direção do centro à bola), nada: o peito e o ombro não puxam a cabeça
  raioBola: 0.11,
  lat: 24, lon: 48,
};
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * cabeca: a parte da cabeça da LOD0 (corpo-dados.js lerCorpo: pos no repouso). Os ossos: 3 = o pescoço, 4 = a cabeça
 * (render/esqueleto.js OSSOS); as juntas da pose do jogo pelo índice J (anim.js: cabeca, maoE, maoD).
 */
export function criarContatoCabeca(cabeca) {
  const { lat: NA, lon: NO } = CONTATO;
  // o centro do crânio: o meio da caixa dos vértices acima do pescoço (y ≥ 1,55 m no repouso)
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < cabeca.nv; i++) {
    const x = cabeca.pos[i * 3], y = cabeca.pos[i * 3 + 1], z = cabeca.pos[i * 3 + 2];
    if (y < 1.55) continue;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
  }
  const c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
  // o raio da pele por direção (o maior dos vértices que caem na célula; as vazias pelo maior das vizinhas)
  const R = new Float32Array(NA * NO);
  const celula = (dx, dy, dz) => {
    const l = Math.hypot(dx, dy, dz) || 1, a = Math.acos(Math.max(-1, Math.min(1, dy / l))), o = Math.atan2(dz, dx);
    return Math.min(NA - 1, Math.floor((a / Math.PI) * NA)) * NO + (Math.floor(((o + Math.PI) / (2 * Math.PI)) * NO) % NO);
  };
  for (let i = 0; i < cabeca.nv; i++) {
    const dx = cabeca.pos[i * 3] - c[0], dy = cabeca.pos[i * 3 + 1] - c[1], dz = cabeca.pos[i * 3 + 2] - c[2];
    if (cabeca.pos[i * 3 + 1] < 1.50) continue; // o pescoço (a costura com o corpo) não é a cabeça
    const k = celula(dx, dy, dz), r = Math.hypot(dx, dy, dz);
    if (r > R[k]) R[k] = r;
  }
  for (let passo = 0; passo < 4; passo++) {
    const T = Float32Array.from(R);
    for (let a = 0; a < NA; a++) for (let o = 0; o < NO; o++) {
      if (R[a * NO + o]) continue;
      let m = 0;
      for (let da = -1; da <= 1; da++) for (let d0 = -1; d0 <= 1; d0++) { const aa = a + da; if (aa < 0 || aa >= NA) continue; m = Math.max(m, R[aa * NO + ((o + d0 + NO) % NO)]); }
      T[a * NO + o] = m;
    }
    R.set(T);
  }
  const raio = (dx, dy, dz) => R[celula(dx, dy, dz)];
  const est = { aplicados: 0, maior: 0 };
  return {
    centro: c, raio, tabela: R, estado: est,
    /**
     * A cabeça desenhada encosta na bola: S (as matrizes de pele de um boneco a partir de off, 12 floats por osso, 3×4 por
     * linhas), pose (as juntas do jogo), bola {x, y, z} (o centro), J (os índices das juntas: cabeca, maoE, maoD). Escreve
     * nas matrizes do pescoço e da cabeça e devolve o deslocamento (m) da cabeça (0: fora do toque).
     */
    aplicar(S, off, pose, bola, J) {
      if (!bola) return 0;
      const jc = J.cabeca * 3, dj = Math.hypot(bola.x - pose[jc], bola.y - pose[jc + 1], bola.z - pose[jc + 2]);
      if (dj >= CONTATO.toque + CONTATO.zona) return 0;
      // segurando a bola com as duas mãos (o lateral, o goleiro com a bola): nada
      const me = J.maoE * 3, md = J.maoD * 3;
      if (Math.hypot(bola.x - pose[me], bola.y - pose[me + 1], bola.z - pose[me + 2]) < CONTATO.maos
        && Math.hypot(bola.x - pose[md], bola.y - pose[md + 1], bola.z - pose[md + 2]) < CONTATO.maos) return 0;
      const w = 1 - sm(CONTATO.toque, CONTATO.toque + CONTATO.zona, dj);
      if (w <= 0) return 0;
      // o centro do crânio desenhado (a matriz da cabeça: rígida, sem escala) e a direção até a bola no repouso (a transposta)
      const h = off + 4 * 12;
      const cx = S[h] * c[0] + S[h + 1] * c[1] + S[h + 2] * c[2] + S[h + 3];
      const cy = S[h + 4] * c[0] + S[h + 5] * c[1] + S[h + 6] * c[2] + S[h + 7];
      const cz = S[h + 8] * c[0] + S[h + 9] * c[1] + S[h + 10] * c[2] + S[h + 11];
      const bx = bola.x - cx, by = bola.y - cy, bz = bola.z - cz, d = Math.hypot(bx, by, bz);
      if (d < 1e-6 || by / d < CONTATO.baixo) return 0;
      const rx = S[h] * bx + S[h + 4] * by + S[h + 8] * bz, ry = S[h + 1] * bx + S[h + 5] * by + S[h + 9] * bz, rz = S[h + 2] * bx + S[h + 6] * by + S[h + 10] * bz;
      const folga = d - CONTATO.raioBola - raio(rx, ry, rz);
      const k = w * Math.max(-CONTATO.max, Math.min(CONTATO.max, folga)) / d;
      if (!k) return 0;
      const tx = bx * k, ty = by * k, tz = bz * k, p = off + 3 * 12;
      S[h + 3] += tx; S[h + 7] += ty; S[h + 11] += tz;
      S[p + 3] += tx * CONTATO.pescoco; S[p + 7] += ty * CONTATO.pescoco; S[p + 11] += tz * CONTATO.pescoco;
      const m = Math.hypot(tx, ty, tz);
      est.aplicados++; if (m > est.maior) est.maior = m;
      return m;
    },
  };
}
