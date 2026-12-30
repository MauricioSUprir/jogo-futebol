// O desenho da cidade: fachadas PBR no shader (lajes, sacadas, vidro, janelas acesas), calçadão, carros, roda-gigante e bondinho.
import * as THREE from 'three';
import { CID, naOrla, predios } from './cidade.js';
import { altura } from './terreno.js';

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
function fachada() {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: 1.25 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float fa;attribute vec3 iA;varying vec3 vF;varying vec3 vI;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=vec3(fa,position.y*length(instanceMatrix[1].xyz),normal.y);vI=iA;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vF,vI;float hF(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}\nfloat fR,fM;vec3 fE;')
      .replace('#include <map_fragment>', `{
        vec3 parede=diffuseColor.rgb;fE=vec3(0.);
        if(vF.z>.5){diffuseColor.rgb=vec3(.3,.29,.28);fR=.9;fM=0.;}
        else{
          float loja=step(vF.y,4.2)*step(.5,vI.z),A=vF.y/3.2,B=vF.x/(vI.y>.7?1.7:3.3),a=fract(A),b=fract(B),wa=clamp(fwidth(A),.001,1.),wb=clamp(fwidth(B),.001,1.);vec3 id=vec3(floor(A),floor(B),vI.x);
          float longe=smoothstep(.35,.9,max(wa,wb)),v=step(.7,vI.y),laje=1.-smoothstep(.0,wa,a-mix(.17,.05,v)),pil=1.-smoothstep(0.,wb,b-mix(.13,.05,v));
          float var=step(.45,hF(vec3(floor(B/2.),7.,vI.x)))*(1.-v),guarda=var*(1.-smoothstep(0.,wa,a-.46)),fundo=var*(1.-guarda);
          float solido=max(laje,pil*(1.-var*.7)),peitoril=(1.-v)*(1.-var)*(1.-smoothstep(0.,wa,a-.38));solido=max(solido,peitoril);solido=mix(solido,mix(.52,.12,v),longe);
          vec3 vidro=mix(vec3(.3,.42,.46),mix(vec3(.24,.4,.5),vec3(.5,.44,.36),step(.75,fract(vI.x*.37))),v);
          float sombra=mix(mix(.42,1.,smoothstep(1.,.55,a)),.8,longe)*mix(1.,.6,fundo*(1.-longe));
          diffuseColor.rgb=mix(vidro*sombra,parede*mix(1.,.93+.07*hF(id.yxz),1.-longe),solido);
          fR=mix(.09+.12*fundo,.78,solido);fM=mix(.92,0.,solido);
          float h=hF(id),ac=step(h,.075);vec3 luz=mix(vec3(1.,.62,.28),vec3(1.,.8,.55),step(.75,fract(h*97.)))*(.5+fract(h*41.)*1.1);
          fE=luz*mix(ac*(1.-solido)*(.4+.6*smoothstep(.1,.6,a)),.035,longe)*1.15;
          fE=mix(fE,vec3(1.,.74,.42)*(.6+hF(vec3(floor(vF.x/7.),3.,vI.x)))*(1.-pil)*step(.6,vF.y)*1.5,loja);
          
        }}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=fR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=fM;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=fE;');
  };
  return m;
}
const CORES = ['#f4f1ea', '#e9e2d3', '#d9dde0', '#efe9e4', '#c9b79f', '#b9c6cf', '#f7f6f3', '#a8b0b5'];
/** Monta tudo num grupo. Devolve { grupo, lista (colisão), anda(t, cam) }. */
export function criarCidade(rng, palmeira, veleiro, sombra, leve) {
  const G = new THREE.Group(), L = predios(rng), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), e = new THREE.Vector3(), c = new THREE.Color();
  const luz = (cor, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(k) }), poe = (m, i, x, y, z, r, a, b = a, d = a) => m.setMatrixAt(i, M.compose(p.set(x, y, z), q.setFromAxisAngle(Y, r), e.set(a, b, d)));
  const inst = (g, m, n, s = false) => { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = o.receiveShadow = s && sombra; G.add(o); return o; };
  const mat = fachada();
  PLANTAS.forEach((P, t) => { const D = L.filter(o => o.tipo === t), g = prisma(P), m = inst(g, mat, D.length, true), A = new Float32Array(D.length * 3);
    D.forEach((o, i) => { poe(m, i, o.x, o.y, o.z, o.r, o.l, o.h, o.l); m.setColorAt(i, c.set(CORES[o.cor * CORES.length | 0]).multiplyScalar(.82)); A.set([o.n, o.vidro, o.topo ? 0 : 1], i * 3); }); g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 3)); m.computeBoundingSphere(); });
  // luz vermelha no alto das torres
  const T = L.filter(o => o.topo), alerta = inst(new THREE.SphereGeometry(.9, 8, 6), luz('#ff2a18', 5), T.length); T.forEach((o, i) => poe(alerta, i, o.x, o.y + o.h + 1, o.z, 0, 1));
  // calçadão: postes, palmeiras e guarda-sóis
  const arco = (s, passo, f) => { const n = Math.floor((CID.borda - .02) * 2 * (CID.R + s) / passo); for (let i = 0; i <= n; i++) f(-(CID.borda - .02) + i / n * (CID.borda - .02) * 2, i, n + 1); };
  const pontos = (s, passo) => { const o = []; arco(s, passo, t => o.push([naOrla(s, t), t])); return o; };
  const po = [...pontos(91, 34), ...pontos(CID.rua + 9, 34), ...pontos(CID.rua + CID.quadra + 9, 40)], poste = inst(new THREE.CylinderGeometry(.09, .16, 8, 5).translate(0, 4, 0), new THREE.MeshStandardMaterial({ color: '#50565a', roughness: .5, metalness: .7 }), po.length), lamp = inst(new THREE.SphereGeometry(.55, 8, 6), luz('#ffb566', 4.5), po.length);
  po.forEach(([o], i) => { const y = altura(o.x, o.z); poe(poste, i, o.x, y, o.z, 0, 1); poe(lamp, i, o.x, y + 8.2, o.z, 0, 1); });
  const pa = [...pontos(86, 17), ...pontos(69, 23)], pm = inst(palmeira[0], palmeira[2], pa.length, true); pm.receiveShadow = false; pa.forEach(([o], i) => { const h = 10 + rng() * 5; poe(pm, i, o.x, altura(o.x, o.z) - .3, o.z, rng() * 6, h); pm.setColorAt(i, c.setRGB(.42, .56, .34)); });
  const gs = inst(new THREE.ConeGeometry(1.7, .8, 8).translate(0, 2.3, 0), new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide }), leve ? 350 : 800, true), GC = ['#e8412f', '#f7c52b', '#2f86d6', '#ffffff', '#23a37a', '#ef7d2b'];
  for (let i = 0; i < gs.count; i++) { const o = naOrla(16 + rng() * 42, (rng() - .5) * 1.38); poe(gs, i, o.x, altura(o.x, o.z), o.z, 0, .9 + rng() * .4); gs.setColorAt(i, c.set(GC[rng() * 6 | 0])); }
  const bar = inst(veleiro[0], veleiro[2], 14, true); for (let i = 0; i < 14; i++) { const o = naOrla(-170 - rng() * 700, (rng() - .5) * 1.3); poe(bar, i, o.x, -.9, o.z, rng() * 6, 17 + rng() * 9); }
  // carros nas avenidas: farol branco na frente, lanterna vermelha atrás
  const NC = leve ? 90 : 220, carro = inst(new THREE.BoxGeometry(1.8, 1.35, 4.3).translate(0, .8, 0), new THREE.MeshStandardMaterial({ roughness: .3, metalness: .5 }), NC), far = inst(new THREE.BoxGeometry(1.5, .28, .12).translate(0, .75, 2.2), luz('#fff1d0', 5), NC), lan = inst(new THREE.BoxGeometry(1.5, .25, .12).translate(0, .85, -2.2), luz('#ff1d10', 3.2), NC), CA = [];
  for (let i = 0; i < NC; i++) { CA.push({ k: rng() < .5 ? 0 : 1 + (rng() * 4 | 0), t: (rng() - .5) * 1.4, d: rng() < .5 ? 1 : -1, v: 9 + rng() * 7 }); carro.setColorAt(i, c.set(['#f2f2f0', '#1c1f22', '#8d949a', '#b3271e', '#274b78'][rng() * 5 | 0])); }
  for (const m of [carro, far, lan]) m.frustumCulled = false;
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
  const gon = inst(new THREE.CapsuleGeometry(1.1, 1.1, 4, 10).translate(0, -3.2, 0), new THREE.MeshStandardMaterial({ color: '#e23b2c', roughness: .25, metalness: .3, emissive: '#ffb060', emissiveIntensity: .25 }), 14); gon.frustumCulled = false;
  for (const o of [poste, lamp, alerta, pm, gs, bar]) o.computeBoundingSphere();
  return { grupo: G, lista: L.filter(o => !o.topo).map(o => ({ x: o.x, z: o.z, y: o.y + o.h, r: [15, 14, 12, 13, 14, 36][o.tipo] * o.l })),
    anda(t, dt, cam) {
      if (cam.distanceTo(p.set(CID.x, 0, CID.z - CID.R)) > 4500) return;
      CA.forEach((o, i) => { const s = CID.rua + o.k * CID.quadra + (o.d > 0 ? 2.4 : -2.4); o.t += o.d * o.v * dt / (CID.R + s); if (Math.abs(o.t) > CID.borda - .03) o.t = -Math.sign(o.t) * (CID.borda - .031); const g = naOrla(s, o.t), r = -o.t + (o.d > 0 ? Math.PI / 2 : -Math.PI / 2); for (const m of [carro, far, lan]) poe(m, i, g.x, CID.piso, g.z, r, 1); });
      for (const m of [carro, far, lan]) m.instanceMatrix.needsUpdate = true;
      gira.rotation.z = t * .05; for (let i = 0; i < 30; i++) { const a = i / 30 * 6.2832 + t * .05; cab.setMatrixAt(i, M.makeTranslation(Math.cos(a) * (R + .4), R + 7 + Math.sin(a) * (R + .4) - 1.6, 0)); } cab.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 14; i++) { const u = (i / 14 + t * .012) % 1, ida = u < .5, o = fio.getPoint(ida ? u * 2 : 2 - u * 2), k = ida ? 1 : -1; poe(gon, i, o.x + lado.x * k, o.y, o.z + lado.z * k, 0, 1); } gon.instanceMatrix.needsUpdate = true;
      alerta.visible = t % 1.6 < .9;
    } };
}
