// Leitores das capturas de movimento (Etapa 5.3a, mocap): FBX binário (Microsoft Rocketbox, MIT), ASF/AMC (CMU Graphics
// Lab Motion Capture Database) e BVH (100STYLE, CC BY 4.0). Só LÊ dados (nenhum código baixado roda): o FBX pelo formato
// binário documentado (a árvore de nós com as propriedades, os vetores comprimidos com zlib), o ASF/AMC e o BVH pelo texto.
// Saída comum: um "clipe" = { nome, fps, quadros: [Map(nomeDoOsso → {p: [x, y, z] (m, no referencial do arquivo), R: matriz
// 3×3 global (linhas)})], cima: o eixo de cima do arquivo (0, 1 ou 2), escala }. Cinemática direta feita aqui.
// Nada daqui vai para o site (a pasta tools/ não é publicada).
import fs from 'node:fs';
import zlib from 'node:zlib';

// ------------------------------------------------------------------------------------------------- matrizes 3×3 (linhas)
export const I3 = () => [1, 0, 0, 0, 1, 0, 0, 0, 1];
export function mul3(a, b) {
  const o = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
  return o;
}
export function tr3(a) { return [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]]; }
export function apl3(a, v) { return [a[0] * v[0] + a[1] * v[1] + a[2] * v[2], a[3] * v[0] + a[4] * v[1] + a[5] * v[2], a[6] * v[0] + a[7] * v[1] + a[8] * v[2]]; }
const rad = g => g * Math.PI / 180;
export function rotX(g) { const c = Math.cos(rad(g)), s = Math.sin(rad(g)); return [1, 0, 0, 0, c, -s, 0, s, c]; }
export function rotY(g) { const c = Math.cos(rad(g)), s = Math.sin(rad(g)); return [c, 0, s, 0, 1, 0, -s, 0, c]; }
export function rotZ(g) { const c = Math.cos(rad(g)), s = Math.sin(rad(g)); return [c, -s, 0, s, c, 0, 0, 0, 1]; }
const ROT = { X: rotX, Y: rotY, Z: rotZ };
/** Euler em graus aplicado na ordem `ordem` (ex.: 'XYZ' = primeiro X, depois Y, depois Z: R = Rz·Ry·Rx). */
export function euler(ordem, ang) {
  let R = I3();
  for (let k = 0; k < 3; k++) R = mul3(ROT[ordem[k]](ang[ordem[k]] ?? 0), R);
  return R;
}

// ------------------------------------------------------------------------------------------------------------ FBX binário
function lerNos(buf, ini, fim, v64, out) {
  let p = ini;
  while (p < fim) {
    const fimNo = v64 ? Number(buf.readBigUInt64LE(p)) : buf.readUInt32LE(p);
    const nProp = v64 ? Number(buf.readBigUInt64LE(p + 8)) : buf.readUInt32LE(p + 4);
    const tamProp = v64 ? Number(buf.readBigUInt64LE(p + 16)) : buf.readUInt32LE(p + 8);
    const cab = v64 ? 25 : 13;
    const nNome = buf.readUInt8(p + cab - 1);
    if (fimNo === 0) break; // registro nulo: fim da lista
    const nome = buf.toString('latin1', p + cab, p + cab + nNome);
    let q = p + cab + nNome;
    const props = [];
    for (let k = 0; k < nProp; k++) {
      const t = String.fromCharCode(buf[q]); q++;
      switch (t) {
        case 'Y': props.push(buf.readInt16LE(q)); q += 2; break;
        case 'C': props.push(buf[q] !== 0); q += 1; break;
        case 'I': props.push(buf.readInt32LE(q)); q += 4; break;
        case 'F': props.push(buf.readFloatLE(q)); q += 4; break;
        case 'D': props.push(buf.readDoubleLE(q)); q += 8; break;
        case 'L': props.push(buf.readBigInt64LE(q)); q += 8; break;
        case 'S': case 'R': { const n = buf.readUInt32LE(q); q += 4; props.push(t === 'S' ? buf.toString('latin1', q, q + n) : buf.subarray(q, q + n)); q += n; break; }
        case 'f': case 'd': case 'l': case 'i': case 'b': {
          const n = buf.readUInt32LE(q), enc = buf.readUInt32LE(q + 4), cn = buf.readUInt32LE(q + 8); q += 12;
          let dados = buf.subarray(q, q + cn); q += cn;
          if (enc === 1) dados = zlib.inflateSync(dados);
          const tam = { f: 4, d: 8, l: 8, i: 4, b: 1 }[t];
          const arr = [];
          for (let e = 0; e < n; e++) {
            const o = e * tam;
            arr.push(t === 'f' ? dados.readFloatLE(o) : t === 'd' ? dados.readDoubleLE(o) : t === 'l' ? dados.readBigInt64LE(o) : t === 'i' ? dados.readInt32LE(o) : dados[o]);
          }
          props.push(arr);
          break;
        }
        default: throw new Error(`FBX: tipo de propriedade desconhecido ${t}`);
      }
    }
    const filhos = [];
    if (q < fimNo) lerNos(buf, q, fimNo, v64, filhos);
    out.push({ nome, props, filhos });
    p = fimNo;
  }
  return out;
}
const filho = (n, nome) => n.filhos.find(f => f.nome === nome);
function props70(n) {
  const o = {};
  const p = n && filho(n, 'Properties70');
  if (p) for (const e of p.filhos) if (e.nome === 'P') o[e.props[0]] = e.props.slice(4);
  return o;
}
const KTEMPO = 46186158000;

/** FBX binário → clipe (os ossos da animação, a cinemática direta pelo modelo de transformação do FBX). */
export function lerFBX(arquivo) {
  const buf = fs.readFileSync(arquivo);
  if (buf.toString('latin1', 0, 20) !== 'Kaydara FBX Binary  ') throw new Error('não é FBX binário');
  const versao = buf.readUInt32LE(23);
  const raiz = lerNos(buf, 27, buf.length, versao >= 7500, []);
  const gs = props70(raiz.find(n => n.nome === 'GlobalSettings'));
  const escala = (gs.UnitScaleFactor?.[0] ?? 1) / 100; // cm por unidade → m
  const cima = gs.UpAxis?.[0] ?? 1;
  const objs = raiz.find(n => n.nome === 'Objects');
  const modelos = new Map(), nosCurva = new Map(), curvas = new Map();
  for (const o of objs.filhos) {
    const id = o.props[0];
    if (o.nome === 'Model') {
      const p = props70(o);
      modelos.set(id, {
        id, nome: String(o.props[1]).split('\0')[0], tipo: o.props[2],
        T: p['Lcl Translation'] ?? [0, 0, 0], R: p['Lcl Rotation'] ?? [0, 0, 0], S: p['Lcl Scaling'] ?? [1, 1, 1],
        pre: p.PreRotation ?? [0, 0, 0], pos: p.PostRotation ?? [0, 0, 0], ordem: p.RotationOrder?.[0] ?? 0,
        pai: null, canais: {},
      });
    } else if (o.nome === 'AnimationCurveNode') {
      const p = props70(o);
      nosCurva.set(id, { id, tipo: String(o.props[1]).split('\0')[0], def: [p['d|X']?.[0] ?? 0, p['d|Y']?.[0] ?? 0, p['d|Z']?.[0] ?? 0], eixo: [null, null, null], alvo: null, prop: null });
    } else if (o.nome === 'AnimationCurve') {
      const kt = filho(o, 'KeyTime').props[0].map(t => Number(t) / KTEMPO), kv = filho(o, 'KeyValueFloat').props[0];
      curvas.set(id, { t: kt, v: kv });
    }
  }
  for (const c of raiz.find(n => n.nome === 'Connections').filhos) {
    const [tipo, a, b, prop] = c.props;
    if (tipo === 'OO' && modelos.has(a) && modelos.has(b)) modelos.get(a).pai = b;
    else if (tipo === 'OP' && nosCurva.has(a) && modelos.has(b)) { const n = nosCurva.get(a); n.alvo = b; n.prop = prop; }
    else if (tipo === 'OP' && curvas.has(a) && nosCurva.has(b)) { const k = { 'd|X': 0, 'd|Y': 1, 'd|Z': 2 }[prop]; if (k != null) nosCurva.get(b).eixo[k] = curvas.get(a); }
  }
  let tMax = 0, dtMin = Infinity;
  for (const n of nosCurva.values()) {
    if (n.alvo == null) continue;
    const m = modelos.get(n.alvo);
    if (n.prop === 'Lcl Translation') m.canais.T = n; else if (n.prop === 'Lcl Rotation') m.canais.R = n;
    for (const c of n.eixo) if (c) { tMax = Math.max(tMax, c.t[c.t.length - 1]); for (let i = 1; i < c.t.length; i++) dtMin = Math.min(dtMin, c.t[i] - c.t[i - 1]); }
  }
  const fps = Math.round(1 / dtMin);
  const nq = Math.round(tMax * fps) + 1;
  const ORDENS = ['XYZ', 'XZY', 'YZX', 'YXZ', 'ZXY', 'ZYX'];
  const avalia = (n, k, def, t) => {
    const c = n && n.eixo[k];
    if (!c) return n ? n.def[k] : def;
    const { t: ts, v } = c;
    if (t <= ts[0]) return v[0];
    if (t >= ts[ts.length - 1]) return v[v.length - 1];
    let lo = 0, hi = ts.length - 1;
    while (hi - lo > 1) { const md = (lo + hi) >> 1; if (ts[md] <= t) lo = md; else hi = md; }
    const u = (t - ts[lo]) / (ts[hi] - ts[lo]);
    return v[lo] + (v[hi] - v[lo]) * u;
  };
  const ordemM = [...modelos.values()];
  const quadros = [];
  for (let f = 0; f < nq; f++) {
    const t = f / fps, g = new Map();
    const resolver = m => {
      if (g.has(m.id)) return g.get(m.id);
      const T = [0, 1, 2].map(k => avalia(m.canais.T, k, m.T[k], t));
      const R = [0, 1, 2].map(k => avalia(m.canais.R, k, m.R[k], t));
      // local = T · Rpre · R · Rpost⁻¹ (sem pivôs nem escala: os ossos do Rocketbox não têm)
      const Rl = mul3(mul3(euler('XYZ', { X: m.pre[0], Y: m.pre[1], Z: m.pre[2] }), euler(ORDENS[m.ordem], { X: R[0], Y: R[1], Z: R[2] })),
        tr3(euler('XYZ', { X: m.pos[0], Y: m.pos[1], Z: m.pos[2] })));
      let out;
      if (m.pai != null && modelos.has(m.pai)) {
        const pg = resolver(modelos.get(m.pai));
        const d = apl3(pg.R, T);
        out = { p: [pg.p[0] + d[0] * escala, pg.p[1] + d[1] * escala, pg.p[2] + d[2] * escala], R: mul3(pg.R, Rl) };
      } else out = { p: [T[0] * escala, T[1] * escala, T[2] * escala], R: Rl };
      g.set(m.id, out);
      return out;
    };
    const q = new Map();
    for (const m of ordemM) q.set(m.nome, resolver(m));
    quadros.push(q);
  }
  return { nome: arquivo.split('/').pop(), fps, quadros, cima, escala };
}

// --------------------------------------------------------------------------------------------------------------- ASF/AMC
/** ASF (o esqueleto) + AMC (o movimento) da CMU → clipe a 120 qps (em metros: comprimento ÷ 0,45 polegada). */
export function lerASFAMC(asfArq, amcArq) {
  const linhas = fs.readFileSync(asfArq, 'utf8').split(/\r?\n/);
  let secao = '', escalaL = 1, rootOrdem = [], rootAxis = 'XYZ';
  const ossos = new Map([['root', { nome: 'root', dir: [0, 0, 0], comp: 0, axis: [0, 0, 0], ordemAxis: 'XYZ', dof: [], filhos: [] }]]);
  let cur = null;
  const hier = [];
  for (let l of linhas) {
    l = l.trim();
    if (!l || l.startsWith('#')) continue;
    if (l.startsWith(':')) { const [s, ...r] = l.split(/\s+/); secao = s; if (s === ':units') { /* nada */ } continue; }
    const w = l.split(/\s+/);
    if (secao === ':units' && w[0] === 'length') escalaL = parseFloat(w[1]);
    else if (secao === ':root') {
      if (w[0] === 'order') rootOrdem = w.slice(1);
      else if (w[0] === 'axis') rootAxis = w[1];
    } else if (secao === ':bonedata') {
      if (w[0] === 'begin') cur = { dof: [], axis: [0, 0, 0], ordemAxis: 'XYZ', filhos: [] };
      else if (w[0] === 'end') { ossos.set(cur.nome, cur); cur = null; }
      else if (cur) {
        if (w[0] === 'name') cur.nome = w[1];
        else if (w[0] === 'direction') cur.dir = w.slice(1, 4).map(Number);
        else if (w[0] === 'length') cur.comp = parseFloat(w[1]);
        else if (w[0] === 'axis') { cur.axis = w.slice(1, 4).map(Number); cur.ordemAxis = w[4]; }
        else if (w[0] === 'dof') cur.dof = w.slice(1);
      }
    } else if (secao === ':hierarchy') {
      if (w[0] !== 'begin' && w[0] !== 'end') hier.push(w);
    }
  }
  for (const [pai, ...fs] of hier) for (const f of fs) { ossos.get(pai).filhos.push(f); ossos.get(f).pai = pai; }
  const m2 = (1 / escalaL) * 0.0254;
  for (const o of ossos.values()) {
    o.C = euler(o.ordemAxis, { X: o.axis[0], Y: o.axis[1], Z: o.axis[2] });
    o.Ci = tr3(o.C);
  }
  // AMC
  const mov = fs.readFileSync(amcArq, 'utf8').split(/\r?\n/);
  const quadrosV = [];
  let q = null;
  for (let l of mov) {
    l = l.trim();
    if (!l || l.startsWith('#') || l.startsWith(':')) continue;
    if (/^\d+$/.test(l)) { q = new Map(); quadrosV.push(q); continue; }
    const w = l.split(/\s+/);
    q.set(w[0], w.slice(1).map(Number));
  }
  const quadros = [];
  for (const v of quadrosV) {
    const g = new Map();
    // raiz: TX TY TZ RX RY RZ (a ordem do ASF)
    const rv = v.get('root');
    const ang = {}, pos = [0, 0, 0];
    rootOrdem.forEach((c, k) => { if (c[0] === 'T') pos['XYZ'.indexOf(c[1])] = rv[k]; else ang[c[1]] = rv[k]; });
    const ordemR = rootOrdem.filter(c => c[0] === 'R').map(c => c[1]).join('');
    const Rr = euler(ordemR || 'XYZ', ang);
    g.set('root', { p: pos.map(x => x * m2), R: Rr, fim: pos.map(x => x * m2) });
    const fk = nome => {
      const o = ossos.get(nome), pai = g.get(o.pai);
      const vals = v.get(nome) ?? [];
      const a = {};
      o.dof.forEach((d, k) => { a[d[1].toUpperCase()] = vals[k] ?? 0; });
      const M = euler('XYZ', a);
      const L = mul3(mul3(o.C, M), o.Ci);
      const R = mul3(pai.R, L);
      // o ASF dá a direção no referencial global do DESCANSO e R = R_pai·C·M·C⁻¹ é a rotação desde o descanso
      const d = apl3(R, o.dir);
      const ini = pai.fim;
      const fim = [ini[0] + d[0] * o.comp * m2, ini[1] + d[1] * o.comp * m2, ini[2] + d[2] * o.comp * m2];
      g.set(nome, { p: ini, R, fim });
      for (const f of o.filhos) fk(f);
    };
    for (const f of ossos.get('root').filhos) fk(f);
    quadros.push(g);
  }
  return { nome: amcArq.split('/').pop(), fps: 120, quadros, cima: 1, escala: m2 };
}

// ------------------------------------------------------------------------------------------------------------------- BVH
/** BVH → clipe (os canais na ordem do arquivo; R = R_c1·R_c2·R_c3). Unidade: `escala` m por unidade do arquivo. */
export function lerBVH(arquivo, escala = 0.01, inicio = 0, fim = Infinity) {
  const txt = fs.readFileSync(arquivo, 'utf8');
  const [cabTxt, movTxt] = txt.split(/\bMOTION\b/);
  const tk = cabTxt.split(/\s+/).filter(Boolean);
  const juntas = [];
  const pilha = [];
  let i = 0;
  while (i < tk.length) {
    const t = tk[i];
    if (t === 'ROOT' || t === 'JOINT') { const j = { nome: tk[i + 1], pai: pilha.length ? pilha[pilha.length - 1] : null, off: [0, 0, 0], canais: [] }; juntas.push(j); pilha.push(j); i += 2; }
    else if (t === 'End') { const j = { nome: pilha[pilha.length - 1].nome + '_fim', pai: pilha[pilha.length - 1], off: [0, 0, 0], canais: [], fimSite: true }; juntas.push(j); pilha.push(j); i += 2; }
    else if (t === 'OFFSET') { pilha[pilha.length - 1].off = [+tk[i + 1], +tk[i + 2], +tk[i + 3]]; i += 4; }
    else if (t === 'CHANNELS') { const n = +tk[i + 1]; pilha[pilha.length - 1].canais = tk.slice(i + 2, i + 2 + n); i += 2 + n; }
    else if (t === '}') { pilha.pop(); i++; }
    else i++;
  }
  const ml = movTxt.trim().split(/\r?\n/);
  const nq = parseInt(ml[0].split(/\s+/).pop(), 10);
  const dt = parseFloat(ml[1].split(/\s+/).pop());
  const quadros = [];
  for (let f = Math.max(0, inicio); f < Math.min(nq, fim); f++) {
    const vals = ml[2 + f].trim().split(/\s+/).map(Number);
    let k = 0;
    const g = new Map();
    for (const j of juntas) {
      const pos = [...j.off], ang = {};
      let ordem = '';
      for (const c of j.canais) {
        const v = vals[k++];
        if (c.endsWith('position')) pos['XYZ'.indexOf(c[0])] = v;
        else { ang[c[0]] = v; ordem += c[0]; }
      }
      // R = R_c1·R_c2·R_c3: na notação de euler() (o 1º aplicado é o último da lista)
      const R = ordem ? euler(ordem.split('').reverse().join(''), ang) : I3();
      if (!j.pai) g.set(j.nome, { p: pos.map(x => x * escala), R });
      else {
        const pg = g.get(j.pai.nome), d = apl3(pg.R, pos);
        g.set(j.nome, { p: [pg.p[0] + d[0] * escala, pg.p[1] + d[1] * escala, pg.p[2] + d[2] * escala], R: mul3(pg.R, R) });
      }
    }
    quadros.push(g);
  }
  return { nome: arquivo.split('/').pop(), fps: Math.round(1 / dt), quadros, cima: 1, escala, inicio };
}
