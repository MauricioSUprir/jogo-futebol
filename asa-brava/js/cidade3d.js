// O desenho da cidade: fachadas PBR no shader (lajes, sacadas, vidro, janelas acesas), calçadão, carros, roda-gigante e bondinho.
import * as THREE from 'three';
import { CID, naOrla, predios } from './cidade.js';
import { altura } from './terreno.js';
import { boiar } from './ondas.js';

const cantos = (a, b, r, n = 5) => { const p = []; for (const [x, z, g] of [[a - r, b - r, 0], [r - a, b - r, 1], [r - a, r - b, 2], [a - r, r - b, 3]]) for (let i = 0; i <= n; i++) { const q = (g + i / n) * Math.PI / 2; p.push([x + Math.cos(q) * r, z + Math.sin(q) * r]); } return p; };
const elipse = (a, b, n = 28) => Array.from({ length: n }, (_, i) => { const q = i / n * 6.2832; return [Math.cos(q) * a, Math.sin(q) * b]; });
const PLANTAS = [cantos(13, 10, 3), elipse(17, 10), [[13, 5], [6, 5], [6, 12], [-6, 12], [-6, 5], [-13, 5], [-13, -5], [-6, -5], [-6, -12], [6, -12], [6, -5], [13, -5]], cantos(12, 12, 7, 2), cantos(14, 8, .6, 1), cantos(37, 32, 5)];
/** Prisma de altura 1; fa = metros ao longo da parede. */
function prisma(P) {
  const p = [], n = [], f = [], x = []; let d = 0; const N = P.length;
  for (let i = 0; i < N; i++) { const [a, b] = P[i], [c, e] = P[(i + 1) % N], l = Math.hypot(c - a, e - b), nx = (e - b) / l, nz = -(c - a) / l, k = p.length / 3; for (const [X, Y, Z, F] of [[a, 0, b, d], [c, 0, e, d + l], [c, 1, e, d + l], [a, 1, b, d]]) { p.push(X, Y, Z); n.push(nx, 0, nz); f.push(F); } x.push(k, k + 2, k + 1, k, k + 3, k + 2); d += l; }
  const k = p.length / 3; for (const [a, b] of P) { p.push(a, 1, b); n.push(0, 1, 0); f.push(0); } for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(P.map(([a, b]) => new THREE.Vector2(a, b)), [])) x.push(k + a, k + c, k + b);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('fa', new THREE.Float32BufferAttribute(f, 1)); g.setIndex(x); return g;
}
/** Um andar com sacada: laje que passa da parede e guarda-corpo de vidro (metros). */
function sacada(P) {
  const L = prisma(P), n = L.attributes.position.count, V = L.attributes.position; for (let i = 0; i < n; i++) V.setY(i, V.getY(i) * .24); const G = prisma(P), g = G.attributes.position; for (let i = 0; i < g.count; i++) g.setY(i, .24 + g.getY(i) * .95);
  const junta = (k, t) => { const a = L.attributes[k].array, b = G.attributes[k].array, o = new Float32Array(a.length + P.length * 4 * t); o.set(a); o.set(b.subarray(0, P.length * 4 * t), a.length); return new THREE.Float32BufferAttribute(o, t); }, r = new THREE.BufferGeometry(), c = [];
  for (let i = 0; i < n; i++) c.push(.86, .85, .82); for (let i = 0; i < P.length * 4; i++) c.push(.2, .3, .33);
  r.setAttribute('position', junta('position', 3)); r.setAttribute('normal', junta('normal', 3)); r.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); r.setIndex([...L.index.array, ...Array.from(G.index.array.subarray(0, P.length * 6), i => i + n)]); return r;
}
/** Muitas cópias de um modelo: a malha boa só perto da câmera, a simples depois, nada além do alcance. */
class Lote {
  constructor(G, pecas, [perto, longe], mat, corte, alcance, sombra, matLonge = mat) { this.n = pecas.length; this.p = pecas; this.corte = corte; this.alcance = alcance; this.M = new Float32Array(this.n * 16); this.C = null; pecas.forEach((o, i) => this.poe(i, o));
    if (pecas[0]?.cor) { this.C = new Float32Array(this.n * 3); pecas.forEach((o, i) => o.cor.toArray(this.C, i * 3)); }
    this.m = [perto, longe].map((g, k) => { const m = new THREE.InstancedMesh(g, k ? matLonge : mat, Math.max(1, this.n)); m.frustumCulled = false; m.castShadow = sombra && !k; m.receiveShadow = sombra; m.count = 0; if (this.C) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, this.n) * 3), 3); G.add(m); return m; }); if (!sombra) this.m[0].layers.set(1); }
  poe(i, { x, y, z, r = 0, e = 1 }) { const c = Math.cos(r) * e, s = Math.sin(r) * e, M = this.M, k = i * 16; M[k] = c; M[k + 1] = 0; M[k + 2] = -s; M[k + 3] = 0; M[k + 4] = 0; M[k + 5] = e; M[k + 6] = 0; M[k + 7] = 0; M[k + 8] = s; M[k + 9] = 0; M[k + 10] = c; M[k + 11] = 0; M[k + 12] = x; M[k + 13] = y; M[k + 14] = z; M[k + 15] = 1; }
  separa(cam, f) { const n = [0, 0], M = this.M, a = this.alcance ** 2, c = this.corte ** 2; for (let i = 0; i < this.n; i++) { const k = i * 16, x = M[k + 12] - cam.x, y = M[k + 13] - cam.y, z = M[k + 14] - cam.z, d = x * x + y * y + z * z; if (d > a || (d > 8100 && x * f.x + y * f.y + z * f.z < 0)) continue; const w = d < c ? 0 : 1, m = this.m[w], j = n[w]++; m.instanceMatrix.array.set(M.subarray(k, k + 16), j * 16); if (this.C) m.instanceColor.array.set(this.C.subarray(i * 3, i * 3 + 3), j * 3); }
    this.m.forEach((m, w) => { m.count = n[w]; m.visible = n[w] > 0; if (n[w]) { m.instanceMatrix.needsUpdate = true; if (this.C) m.instanceColor.needsUpdate = true; } }); }
}
function fachada(cor, nor) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: 1.25 });
  m.onBeforeCompile = s => {
    s.uniforms.tU = { value: cor }; s.uniforms.tV = { value: nor };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float fa;attribute vec3 iA;varying vec3 vF;varying vec3 vI;varying vec2 vT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=vec3(fa,position.y*length(instanceMatrix[1].xyz),normal.y);vI=iA;vT=position.xz*length(instanceMatrix[0].xyz);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray tU,tV;varying vec3 vF,vI;varying vec2 vT;vec3 fN;float hF(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}\nfloat fR,fM;vec3 fE;')
      .replace('#include <map_fragment>', `{
        float teto=step(.5,vF.z),cam=teto>.5?2.:floor(fract(vI.x*.7317)*3.);vec2 uw=teto>.5?vT/4.:vF.xy/(cam<.5?3.4:cam<1.5?2.4:4.);vec3 tx=texture(tU,vec3(uw,cam)).rgb*3.33;fN=texture(tV,vec3(uw,cam)).rgb;float rg=fN.z;fN=vec3(fN.xy*2.-1.,0.);
        vec3 parede=diffuseColor.rgb*mix(vec3(1.),tx,.75);fE=vec3(0.);
        if(vF.z>.5){diffuseColor.rgb=vec3(.34,.33,.31)*tx;fR=.75+.2*rg;fM=0.;}
        else{
          float loja=step(vF.y,4.2)*step(.5,vI.z),A=vF.y/3.2,B=vF.x/(vI.y>.7?1.7:3.3),a=fract(A),b=fract(B),wa=clamp(fwidth(A),.001,1.),wb=clamp(fwidth(B),.001,1.);vec3 id=vec3(floor(A),floor(B),vI.x);
          float longe=smoothstep(.35,.9,max(wa,wb)),v=step(.7,vI.y),laje=1.-smoothstep(.0,wa,a-mix(.17,.05,v)),pil=1.-smoothstep(0.,wb,b-mix(.13,.05,v));
          float var=step(.45,hF(vec3(floor(B/2.),7.,vI.x)))*(1.-v),guarda=var*(1.-smoothstep(0.,wa,a-.46)),fundo=var*(1.-guarda);
          float solido=max(laje,pil*(1.-var*.7)),peitoril=(1.-v)*(1.-var)*(1.-smoothstep(0.,wa,a-.38));solido=max(solido,peitoril);solido=mix(solido,mix(.52,.12,v),longe);
          vec3 vidro=mix(vec3(.3,.42,.46),mix(vec3(.24,.4,.5),vec3(.5,.44,.36),step(.75,fract(vI.x*.37))),v);
          float sombra=mix(mix(.42,1.,smoothstep(1.,.55,a)),.8,longe)*mix(1.,.6,fundo*(1.-longe));
          diffuseColor.rgb=mix(vidro*sombra,parede*mix(1.,.93+.07*hF(id.yxz),1.-longe),solido);
          fN*=solido*(1.-longe);fR=mix(.09+.12*fundo,.5+.45*rg,solido);fM=mix(.92,0.,solido);
          float h=hF(id),ac=step(h,.075);vec3 luz=mix(vec3(1.,.62,.28),vec3(1.,.8,.55),step(.75,fract(h*97.)))*(.5+fract(h*41.)*1.1);
          fE=luz*mix(ac*(1.-solido)*(.4+.6*smoothstep(.1,.6,a)),.035,longe)*1.15;
          fE=mix(fE,vec3(1.,.74,.42)*(.6+hF(vec3(floor(vF.x/7.),3.,vI.x)))*(1.-pil)*step(.6,vF.y)*.85,loja);
          
        }}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=fR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=fM;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=fE;')
      .replace('#include <normal_fragment_maps>', '{vec3 cima=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),tg=abs(dot(cima,normal))>.9?normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz):normalize(cross(cima,normal));normal=normalize(normal+(tg*fN.x+cross(normal,tg)*fN.y)*.9);}');
  };
  return m;
}
const CORES = ['#f4f1ea', '#e9e2d3', '#d9dde0', '#efe9e4', '#c9b79f', '#b9c6cf', '#f7f6f3', '#a8b0b5'];
/** Monta tudo num grupo. Devolve { grupo, lista (colisão), anda(t, cam) }. */
export function criarCidade(rng, A, palmeira, tempo, sombra, leve) {
  const MD = A.modelos, lotes = [], lote = (n, pecas, corte, alcance, s = false, mat = MD[n].mat) => { const l = new Lote(G, pecas, MD[n].geos, mat, corte, alcance, s && sombra); lotes.push(l); return l; };
  const G = new THREE.Group(), L = predios(rng), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), e = new THREE.Vector3(), c = new THREE.Color();
  const luz = (cor, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(k) }), poe = (m, i, x, y, z, r, a, b = a, d = a) => m.setMatrixAt(i, M.compose(p.set(x, y, z), q.setFromAxisAngle(Y, r), e.set(a, b, d)));
  const inst = (g, m, n, s = false) => { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = o.receiveShadow = s && sombra; G.add(o); return o; };
  const mat = fachada(A.cidCor, A.cidNor);
  PLANTAS.forEach((P, t) => { const D = L.filter(o => o.tipo === t), g = prisma(P), m = inst(g, mat, D.length, true), A = new Float32Array(D.length * 3);
    D.forEach((o, i) => { poe(m, i, o.x, o.y, o.z, o.r, o.l, o.h, o.l); m.setColorAt(i, c.set(CORES[o.cor * CORES.length | 0]).multiplyScalar(.82)); A.set([o.n, o.vidro, o.topo ? 0 : 1], i * 3); }); g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 3)); m.computeBoundingSphere(); });
  for (const k of [6, 7, 8]) lote('predio' + (k - 5), L.filter(o => o.tipo === k).map(o => ({ ...o, e: o.h, cor: new THREE.Color(CORES[o.cor * CORES.length | 0]).multiplyScalar(.95) })), 330, 5200, true);
  // sacadas de verdade, andar por andar, nas torres residenciais mais perto da câmera
  const mSac = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .1, envMapIntensity: 1.2 });
  PLANTAS.forEach((P, t) => { const D = []; for (const o of L) if (o.tipo === t && t < 5 && !o.topo && o.vidro < .7 && o.h > 55) for (let y = 9.6; y < o.h - 2; y += 3.2) D.push({ x: o.x, z: o.z, y: o.y + y - .12, r: o.r, e: o.l }); if (!D.length) return;
    const g = sacada(P.map(([a, b]) => { const l = Math.hypot(a, b); return [a * (1 + 1.25 / l), b * (1 + 1.25 / l)]; })); const lt = new Lote(G, D, [g, g], mSac, 1e5, leve ? 230 : 480, sombra); lt.sac = true; lotes.push(lt); });
  // luz vermelha no alto das torres
  const T = L.filter(o => o.topo), alerta = inst(new THREE.SphereGeometry(.9, 8, 6), luz('#ff2a18', 5), T.length); T.forEach((o, i) => poe(alerta, i, o.x, o.y + o.h + 1, o.z, 0, 1));
  // calçadão: postes, palmeiras e guarda-sóis
  const arco = (s, passo, f) => { const n = Math.floor((CID.borda - .02) * 2 * (CID.R + s) / passo); for (let i = 0; i <= n; i++) f(-(CID.borda - .02) + i / n * (CID.borda - .02) * 2, i, n + 1); };
  const pontos = (s, passo) => { const o = []; arco(s, passo, t => o.push([naOrla(s, t), t])); return o; };
  const po = [...pontos(91, 34), ...pontos(CID.rua + 9, 34), ...pontos(CID.rua + CID.quadra + 9, 40)], EP = 9, lamp = inst(new THREE.BoxGeometry(.5, .12, 1.3), luz('#ffb566', 4.5), po.length);
  po.forEach((p, i) => { const [o, t] = p, y = altura(o.x, o.z), r = -t + (i % 2 ? 0 : Math.PI); p.peca = { x: o.x, y, z: o.z, r, e: EP }; poe(lamp, i, o.x + Math.sin(r) * EP * .13, y + EP * .945, o.z + Math.cos(r) * EP * .13, r, 1); });
  lote('poste', po.map(p => p.peca), 110, 900);
  const pa = [...pontos(86, 17), ...pontos(69, 23)], pm = inst(palmeira[0], palmeira[2], pa.length, true); pm.receiveShadow = false; pa.forEach(([o], i) => { const h = 10 + rng() * 5; poe(pm, i, o.x, altura(o.x, o.z) - .3, o.z, rng() * 6, h); pm.setColorAt(i, c.setRGB(.42, .56, .34)); });
  // na areia: guarda-sóis com espreguiçadeiras, postos de salva-vidas e quiosques no calçadão; no mar, iates, veleiros e o barco pirata
  const GC = ['#ff5a45', '#ffd23b', '#3f9bf0', '#ffffff', '#35c490', '#ff9440'], S = [], E = [], NS = leve ? 380 : 900;
  for (let i = 0; i < NS; i++) { const s = 17 + rng() * 40, t = (rng() - .5) * 1.38, o = naOrla(s, t), y = altura(o.x, o.z), r = -t + (rng() - .5) * .5; S.push({ x: o.x, y: y - .12, z: o.z, r, e: 2.7 + rng() * .4, cor: new THREE.Color(GC[rng() * 6 | 0]) }); const m = rng() * 3 | 0; for (let k = 0; k < m; k++) { const d = k ? -1.2 : 1.2; E.push({ x: o.x + Math.cos(r) * d, y, z: o.z - Math.sin(r) * d, r: r + (rng() - .5) * .2, e: .92 }); } }
  lotes.push(new Lote(G, S, [MD.sombrinha.geos[0], new THREE.ConeGeometry(.49, .3, 9, 1, true).translate(0, .85, 0)], MD.sombrinha.mat, 85, 1700, sombra, new THREE.MeshStandardMaterial({ color: '#d8cfba', roughness: .8, side: THREE.DoubleSide }))); lote('cadeira', E, 80, 420, true);
  const SV = [], Q = []; for (let k = -6; k <= 6; k++) { const t = k * .108 + .03, o = naOrla(40, t); SV.push({ x: o.x, y: altura(o.x, o.z) - .2, z: o.z, r: -t, e: 6.4 }); } for (let k = -13; k <= 13; k++) { const t = k * .0533, o = naOrla(80, t); Q.push({ x: o.x, y: altura(o.x, o.z), z: o.z, r: -t, e: 4 }); }
  lote('salvavidas', SV, 160, 2200, true); lote('quiosque', Q, 150, 1500, true);
  for (const n of ['iate', 'pirata']) boiar(MD[n].mat, tempo);
  const noMar = (n, a, b) => Array.from({ length: n }, () => { const o = naOrla(-a - rng() * b, (rng() - .5) * 1.3); return { x: o.x, z: o.z, r: rng() * 6.28 }; });
  lote('iate', noMar(9, 190, 620).map(o => ({ ...o, y: -2.1, e: 11 + rng() * 5 })), 260, 3500, true); lote('veleiro', noMar(12, 170, 700).map(o => ({ ...o, y: -.9, e: 17 + rng() * 9 })), 260, 3000, true);
  { const o = naOrla(-210, .1); lote('pirata', [{ x: o.x, z: o.z, y: -3.4, r: 1.1, e: 30 }], 420, 4000, true); }
  // trânsito: carros e ônibus de verdade, farol branco na frente e lanterna vermelha atrás
  const NC = leve ? 90 : 220, TC = ['carro1', 'carro2', 'carro3', 'carro4', 'onibus'], frota = TC.map(() => []), CA = [], far = inst(new THREE.BoxGeometry(1.35, .16, .1), luz('#fff1d0', 5), NC), lan = inst(new THREE.BoxGeometry(1.4, .14, .1), luz('#ff1d10', 3.2), NC);
  for (let i = 0; i < NC; i++) { const q = rng(), n = q < .08 ? 4 : q < .22 ? 2 : [0, 1, 3][rng() * 3 | 0], comp = n === 4 ? 11.6 : 4.5; const o = { k: rng() < .5 ? 0 : 1 + (rng() * 4 | 0), t: (rng() - .5) * 1.4, d: rng() < .5 ? 1 : -1, v: 9 + rng() * 7, n, i: frota[n].length, comp, e: comp / MD[TC[n]].razao[1] }; CA.push(o); frota[n].push({ x: 0, y: 0, z: 0, e: o.e }); }
  const frotas = frota.map((f, n) => lote(TC[n], f, 130, 1500, true)); for (const m of [far, lan]) m.frustumCulled = false;
  // roda-gigante na ponta norte
  const RG = new THREE.Group(), gira = new THREE.Group(), branco = new THREE.MeshStandardMaterial({ color: '#f1f3f4', roughness: .35, metalness: .4 }), R = 40, or = naOrla(60, CID.borda - .045); RG.position.set(or.x, altura(or.x, or.z), or.z); RG.rotation.y = -(CID.borda - .045);
  for (const z of [-2.2, 2.2]) { const a = new THREE.Mesh(new THREE.TorusGeometry(R, .45, 6, 72), branco); a.position.z = z; const l = new THREE.Mesh(new THREE.TorusGeometry(R - 1.3, .22, 5, 90), luz(z > 0 ? '#38d5ff' : '#ff4fb4', 4)); l.position.z = z; gira.add(a, l); }
  const raio = new THREE.InstancedMesh(new THREE.CylinderGeometry(.12, .12, R, 4).translate(0, R / 2, 0), branco, 48), Z = new THREE.Vector3(0, 0, 1); for (let i = 0; i < 48; i++) raio.setMatrixAt(i, M.compose(p.set(0, 0, i % 2 ? 2.2 : -2.2), q.setFromAxisAngle(Z, i / 48 * 6.2832), e.set(1, 1, 1))); gira.add(raio);
  gira.position.y = R + 7; const cab = new THREE.InstancedMesh(new THREE.SphereGeometry(1.7, 10, 8), new THREE.MeshStandardMaterial({ color: '#dfe9ee', roughness: .1, metalness: .7, emissive: '#ffca80', emissiveIntensity: .9 }), 30); cab.frustumCulled = false; RG.add(gira, cab);
  for (const z of [-6, 6]) for (const x of [-17, 17]) { const a = new THREE.Vector3(x, 0, z), b = new THREE.Vector3(0, R + 7, z * .5), o = new THREE.Mesh(new THREE.CylinderGeometry(.6, .9, a.distanceTo(b), 8), branco); o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize()); RG.add(o); }
  RG.traverse(o => { if (o.isMesh) o.castShadow = sombra; }); G.add(RG);
  // bondinho: da praia ao alto do morro da ponta sul
  const E1 = naOrla(50, -CID.borda + .03), E2 = naOrla(260, -.99), ya = altura(E1.x, E1.z) + 14, yb = altura(E2.x, E2.z) + 14, cabo = u => { const x = E1.x + (E2.x - E1.x) * u, z = E1.z + (E2.z - E1.z) * u; return new THREE.Vector3(x, Math.max(ya + (yb - ya) * u - Math.sin(Math.PI * u) * 9, altura(x, z) + 16), z); };
  const fio = new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => cabo(i / 13))), lado = new THREE.Vector3(E2.z - E1.z, 0, E1.x - E2.x).normalize().multiplyScalar(3), escuro = new THREE.MeshStandardMaterial({ color: '#33383c', roughness: .6 });
  for (const k of [-1, 1]) { const o = new THREE.Mesh(new THREE.TubeGeometry(fio, 60, .14, 4), escuro); o.position.copy(lado).multiplyScalar(k); G.add(o); }
  for (const u of [0, .33, .66, 1]) { const o = fio.getPoint(u), y = altura(o.x, o.z), t = new THREE.Mesh(new THREE.CylinderGeometry(.6, 1.1, o.y - y + 2, 8), branco); t.position.set(o.x, (o.y + y) / 2, o.z); const b = new THREE.Mesh(new THREE.BoxGeometry(8, .7, .9), branco); b.position.copy(o); b.lookAt(o.x + E2.x - E1.x, o.y, o.z + E2.z - E1.z); G.add(t, b); }
  const gon = lote('gondola', Array.from({ length: 14 }, () => ({ x: 0, y: 0, z: 0, e: 4.6 })), 200, 2600);
  for (const o of [lamp, alerta, pm]) o.computeBoundingSphere();
  let q0 = 0; const salto = new THREE.Vector3(1e6, 0, 0), rumoB = Math.atan2(E2.x - E1.x, E2.z - E1.z);
  return { grupo: G, lista: L.filter(o => !o.topo).map(o => ({ x: o.x, z: o.z, y: o.y + o.h, r: o.tipo > 5 ? o.h * .4 : [15, 14, 12, 13, 14, 36][o.tipo] * o.l })),
    anda(t, dt, cam, f) {
      G.visible = cam.distanceTo(p.set(CID.x, 0, CID.z - CID.R)) < 11000; if (cam.distanceTo(p) > 5500) return; q0++;
      CA.forEach((o, i) => { const s = CID.rua + o.k * CID.quadra + (o.d > 0 ? 2.9 : -2.9); o.t += o.d * o.v * dt / (CID.R + s); if (Math.abs(o.t) > CID.borda - .03) o.t = -Math.sign(o.t) * (CID.borda - .031); const g = naOrla(s, o.t), r = -o.t + (o.d > 0 ? Math.PI / 2 : -Math.PI / 2), sx = Math.sin(r), cz = Math.cos(r), h = o.comp / 2 - .02; g.y = CID.piso + .02; g.r = r; g.e = o.e; frotas[o.n].poe(o.i, g); poe(far, i, g.x + sx * h, CID.piso + .72, g.z + cz * h, r, 1); poe(lan, i, g.x - sx * h, CID.piso + .85, g.z - cz * h, r, 1); });
      for (const m of [far, lan]) m.instanceMatrix.needsUpdate = true;
      gira.rotation.z = t * .05; for (let i = 0; i < 30; i++) { const a = i / 30 * 6.2832 + t * .05; cab.setMatrixAt(i, M.makeTranslation(Math.cos(a) * (R + .4), R + 7 + Math.sin(a) * (R + .4) - 1.6, 0)); } cab.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 14; i++) { const u = (i / 14 + t * .012) % 1, ida = u < .5, o = fio.getPoint(ida ? u * 2 : 2 - u * 2), k = ida ? 1 : -1; gon.poe(i, { x: o.x + lado.x * k, y: o.y - 4.5, z: o.z + lado.z * k, r: rumoB, e: 4.6 }); }
      lotes.forEach((l, i) => { if (frotas.includes(l) || l === gon || (q0 + i) % 8 === 0 || q0 === 1 || salto.distanceToSquared(cam) > 2500) l.separa(cam, f); }); salto.copy(cam);
      alerta.visible = t % 1.6 < .9;
    } };
}
