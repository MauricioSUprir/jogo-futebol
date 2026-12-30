// Asa Brava: só pilotar um jato por um arquipélago ao entardecer.
import * as THREE from 'three';
import { MUNDO, VOO } from './config.js';
import { grade, altura } from './terreno.js';
import { criarAviao, voar, rumoPara, iniciarGiro } from './voo.js';
import { sorteio, norm, v } from './mat.js';

const $ = id => document.getElementById(id), rng = sorteio(3);
const toque = matchMedia('(pointer: coarse)').matches; document.body.classList.toggle('toque', toque);
const gl = new THREE.WebGLRenderer({ antialias: true }); gl.setPixelRatio(Math.min(devicePixelRatio, toque ? 1.5 : 2));
gl.toneMapping = THREE.ACESFilmicToneMapping; document.body.prepend(gl.domElement);
const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, 1, 24000), COR = new THREE.Color('#f6c49a');
cena.fog = new THREE.Fog(COR, 1500, 9500);
const solDir = new THREE.Vector3(-0.55, 0.32, -0.77).normalize();
const sol = new THREE.DirectionalLight('#ffd9a8', 3.4); sol.position.copy(solDir); cena.add(sol, new THREE.HemisphereLight('#a9d4ea', '#5d6f5a', 1.7));

// céu
const ceu = new THREE.Mesh(new THREE.SphereGeometry(15000, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
  uniforms: { s: { value: solDir }, h: { value: COR } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 s,h;void main(){vec3 n=normalize(d);float y=max(n.y,0.),g=max(dot(n,s),0.);
    vec3 c=mix(h,vec3(.12,.36,.58),pow(smoothstep(0.,.75,y),.6));c+=vec3(1.,.55,.25)*pow(g,7.)*.35+vec3(1.,.85,.6)*(pow(g,90.)*.6+smoothstep(.9988,.9993,g)*3.);
    gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
cena.add(ceu);

// ilhas: só os quadrados que aparecem
{ const N = MUNDO.n, C = MUNDO.tam / N, pos = [], cor = [], c = new THREE.Color(), areia = new THREE.Color('#ecd3a0'), mato = new THREE.Color('#3f7d3a'), mata = new THREE.Color('#24572f'), pedra = new THREE.Color('#8a7a70');
  const P = (i, j) => [i * C - MUNDO.tam / 2, grade[j * (N + 1) + i], j * C - MUNDO.tam / 2];
  const tri = (a, b, d) => { const y = (a[1] + b[1] + d[1]) / 3, inc = (Math.max(a[1], b[1], d[1]) - Math.min(a[1], b[1], d[1])) / C;
    c.copy(y < 9 ? areia : inc > 1.05 ? pedra : mato); if (y >= 9 && inc <= 1.05) c.lerp(mata, Math.min(1, y / 260 + rng() * .3)); c.multiplyScalar(.9 + rng() * .2);
    for (const p of [a, b, d]) { pos.push(...p); cor.push(c.r, c.g, c.b); } };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = P(i, j), b = P(i + 1, j), d = P(i, j + 1), e = P(i + 1, j + 1); if (Math.max(a[1], b[1], d[1], e[1]) < -8) continue; tri(a, d, b); tri(b, d, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); g.computeVertexNormals();
  cena.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
  // árvores
  const arv = new THREE.InstancedMesh(new THREE.ConeGeometry(5, 17, 5), new THREE.MeshStandardMaterial({ color: '#2f6b35', flatShading: true, roughness: 1 }), 2600), M = new THREE.Matrix4(); let n = 0;
  for (let k = 0; k < 90000 && n < 2600; k++) { const x = (rng() - .5) * 11000, z = (rng() - .5) * 11000, h = altura(x, z); if (h < 14 || h > 330 || Math.abs(altura(x + 15, z) - h) > 12) continue; const s = .7 + rng() * .9; arv.setMatrixAt(n++, M.makeScale(s, s, s).setPosition(x, h + 7 * s, z)); }
  arv.count = n; cena.add(arv); }

// mar
const tempo = { value: 0 }, mar = new THREE.Mesh(new THREE.PlaneGeometry(30000, 30000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { t: tempo, s: { value: solDir }, h: { value: COR } },
  vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `varying vec3 p;uniform float t;uniform vec3 s,h;
    vec2 o(vec2 q,vec2 d,float f,float v){return d*cos(dot(q,d)*f+t*v);}
    void main(){vec3 V=cameraPosition-p;float D=length(V);V/=D;vec2 q=p.xz+sin(p.zx*.021)*9.;float k=1./(1.+D*.0012);
    vec2 g=(o(q,vec2(.8,.6),.09,1.1)+o(q,vec2(-.5,.86),.16,1.5)+o(q,vec2(.95,-.3),.31,2.1)+o(q,vec2(.2,-.98),.57,2.9))*.055*k;
    vec3 n=normalize(vec3(g.x,1.,g.y));float F=.04+.8*pow(1.-max(dot(n,V),0.),4.);
    vec3 c=mix(vec3(.012,.17,.23),mix(h,vec3(.3,.5,.62),.35),F);c+=vec3(1.,.7,.4)*pow(max(dot(reflect(-V,n),s),0.),140.)*2.;
    c=mix(c,h,smoothstep(1500.,9500.,D));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
cena.add(mar);

// nuvens
{ const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
  for (let i = 0; i < 26; i++) { const a = rng() * 6.28, r = rng() * 30, X = 64 + Math.cos(a) * r, Y = 70 + Math.sin(a) * r * .6, R = 14 + rng() * 18, g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, '#ffffff55'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  const m = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color: '#ffe9da', depthWrite: false, opacity: .85 });
  for (let i = 0; i < 38; i++) { const X = (rng() - .5) * 13000, Y = 650 + rng() * 500, Z = (rng() - .5) * 13000; for (let k = 0; k < 5; k++) { const s = new THREE.Sprite(m), w = 300 + rng() * 260; s.scale.set(w, w * .6, 1); s.position.set(X + (rng() - .5) * 480, Y + (rng() - .5) * 60, Z + (rng() - .5) * 300); cena.add(s); } } }

// o jato (nariz em −Z)
const jato = new THREE.Group(), fogos = [];
{ const mt = c => new THREE.MeshStandardMaterial({ color: c, roughness: .42, metalness: .25, side: THREE.DoubleSide, flatShading: true }), claro = mt('#eef1f2'), verm = mt('#f04a2e'), esc = mt('#29343b');
  const casco = new THREE.LatheGeometry([[0, -9.5], [.35, -8.4], [.8, -6], [1.15, -3], [1.3, 0], [1.25, 4], [1, 7]].map(([r, y]) => new THREE.Vector2(r, y)), 18).rotateX(Math.PI / 2); casco.scale(1.05, .85, 1);
  const suave = new THREE.MeshStandardMaterial({ color: '#eef1f2', roughness: .38, metalness: .25, side: THREE.DoubleSide }); jato.add(new THREE.Mesh(casco, suave));
  // chapas com espessura: contorno no plano [x, z]
  const chapa = (pts, m, e = .22) => { const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))); return new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: false }).rotateX(Math.PI / 2), m); };
  for (const l of [-1, 1]) {
    const add = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); jato.add(o); return o; };
    add(chapa([[.7 * l, -4.6], [2 * l, -1.4], [6.1 * l, 2.6], [6.1 * l, 4], [.7 * l, 4.4]], claro)); add(chapa([[6.1 * l, 2.6], [7 * l, 3.45], [7 * l, 4.1], [6.1 * l, 4]], verm));
    add(chapa([[.8 * l, 5], [3.4 * l, 7.3], [3.4 * l, 8.3], [.8 * l, 7.6]], claro, .16));
    const d = chapa([[0, 3.6], [2.9, 6.4], [2.9, 7.5], [0, 6.8]], verm, .16); d.rotation.z = Math.PI / 2 - l * .32; add(d, .95 * l, .5, 0);
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.15, 7.5), claro); add(b, 1.25 * l, -.35, 1.6); add(new THREE.Mesh(new THREE.BoxGeometry(.9, .95, .1), esc), 1.25 * l, -.35, -2.17);
    add(new THREE.Mesh(new THREE.CylinderGeometry(.62, .5, 2.2, 14, 1, true).rotateX(-Math.PI / 2), esc), .72 * l, 0, 7.6);
    const f = new THREE.Mesh(new THREE.ConeGeometry(.46, 5, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, 2.5), new THREE.MeshBasicMaterial({ color: '#ff9a4a', transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false })); fogos.push(add(f, .72 * l, 0, 8.4)); }
  const vid = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshStandardMaterial({ color: '#12333f', roughness: .08, metalness: .6 })); vid.scale.set(.62, .72, 2.1); vid.position.set(0, .72, -4.1); jato.add(vid); cena.add(jato); }

// controles: teclado, toque e controle
const T = {}, st = { id: null, x0: 0, y0: 0, x: 0, y: 0 }, bt = { bt: 0, bf: 0, bg: 0 }; let voando = false, camera = 0, som = null;
// tela cheia de verdade (o iPhone não tem: lá o jogo já ocupa a página inteira)
const raiz = document.documentElement, cheia = () => document.fullscreenElement || document.webkitFullscreenElement, pede = raiz.requestFullscreen || raiz.webkitRequestFullscreen;
const podeCheia = !!pede && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled) !== false;
async function telaCheia() { if (!podeCheia || cheia()) return; try { await pede.call(raiz, { navigationUI: 'hide' }); if (toque) await screen.orientation?.lock?.('landscape'); } catch { /* recusada: segue na página */ } }
const botaoCheia = () => { $('tc').hidden = !podeCheia || !voando || !!cheia(); };
$('tc').onclick = telaCheia; for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, botaoCheia);
function comecar() { if (voando) return; voando = true; $('ini').remove(); telaCheia().then(botaoCheia);
  try { const A = new AudioContext(), b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; g.gain.value = 0; s.connect(f).connect(g).connect(A.destination); s.start(); som = { A, f, g }; } catch { /* sem som */ } }
$('ini').onclick = comecar;
addEventListener('keydown', e => { if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (!voando) return comecar(); T[e.code] = 1; if (e.code === 'KeyF') telaCheia(); if (e.code === 'KeyC') camera = (camera + 1) % 3; });
addEventListener('keyup', e => { T[e.code] = 0; }); addEventListener('blur', () => { for (const k in T) T[k] = 0; });
for (const k in bt) { const e = $(k), solta = () => { bt[k] = 0; e.classList.remove('on'); }; e.onpointerdown = () => { bt[k] = 1; e.classList.add('on'); }; e.onpointerup = e.onpointercancel = solta; }
const cv = gl.domElement;
cv.onpointerdown = e => { if (st.id !== null || !voando || e.pointerType === 'mouse') return; Object.assign(st, { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 }); $('an').style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; };
addEventListener('pointermove', e => { if (e.pointerId !== st.id) return; const x = (e.clientX - st.x0) / 50, y = (st.y0 - e.clientY) / 50, k = Math.max(1, Math.hypot(x, y)); st.x = x / k; st.y = y / k; $('an').firstChild.style.transform = `translate(${st.x * 38}px,${-st.y * 38}px)`; });
const larga = e => { if (e.pointerId === st.id) { st.id = null; st.x = st.y = 0; $('an').style.display = 'none'; $('an').firstChild.style.transform = ''; } }; addEventListener('pointerup', larga); addEventListener('pointercancel', larga);

const a = criarAviao(VOO, v(0, 260, 4300)); let ult = performance.now(), resto = 0;
function passo(dt) {
  const g = navigator.getGamepads?.().find(Boolean), z = n => { const q = g?.axes[n] ?? 0; return Math.abs(q) < .15 ? 0 : q; }, B = n => g?.buttons[n]?.pressed;
  let c = { x: (T.ArrowRight || T.KeyD || 0) - (T.ArrowLeft || T.KeyA || 0) + st.x + z(0), y: (T.ArrowUp || T.KeyW || 0) - (T.ArrowDown || T.KeyS || 0) + st.y - z(1),
    turbo: T.ShiftLeft || T.ShiftRight || bt.bt || B(7), freio: T.Space || bt.bf || B(6), nivela: true };
  if (!voando) c = { x: Math.sin(performance.now() / 5000) * .3, y: 0, nivela: true };
  const raio = Math.hypot(a.pos.x, a.pos.z);
  if (raio > MUNDO.raio) Object.assign(c, rumoPara(a, norm(v(-a.pos.x, 0, -a.pos.z)), 2));   // no fim do mapa ele volta sozinho
  if (a.pos.y > MUNDO.teto) c.y = Math.min(c.y, -.4);
  const lado = T.KeyE || bt.bg || B(0) ? 1 : T.KeyQ ? -1 : 0; if (lado) iniciarGiro(a, lado);
  voar(a, c, dt); a.turbo = !!c.turbo;
  const h = Math.max(0, altura(a.pos.x, a.pos.z)) + 7;                                        // encostou: sobe de novo, sem explodir
  if (a.pos.y < h) { a.pos.y = h; if (Math.cos(a.p) < 0) { a.h += Math.PI; a.p = Math.PI - a.p; a.r += Math.PI; } a.p = Math.max(a.p, h > 8 ? .9 : .12); a.ay = Math.max(a.ay, 0); }
}
const qc = new THREE.Quaternion(), qa = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), w = new THREE.Vector3(); let pronta = false, abre = 0, fovBase = 62;
function quadro(t) {
  requestAnimationFrame(quadro); const dt = Math.min(.1, (t - ult) / 1000); ult = t; resto += dt; while (resto >= 1 / 60) { passo(1 / 60); resto -= 1 / 60; }
  const k = resto * 60, o = a.antes; jato.position.set(o.pos.x + (a.pos.x - o.pos.x) * k, o.pos.y + (a.pos.y - o.pos.y) * k, o.pos.z + (a.pos.z - o.pos.z) * k); jato.quaternion.copy(o.q).slerp(qa.copy(a.q), k);
  for (const f of fogos) f.scale.set(1, 1, (a.turbo ? 1.7 : .7) * (.85 + Math.random() * .3));
  qa.setFromEuler(e.set(a.p, a.h, a.r * .35)); if (pronta) qc.slerp(qa, 1 - Math.exp(-4.5 * dt)); else { qc.copy(qa); pronta = true; }
  if (!voando) { const s = t / 9000; cam.position.copy(jato.position).add(w.set(Math.cos(s) * 27, 7, Math.sin(s) * 27)); cam.lookAt(jato.position); }
  else if (camera === 2) { cam.position.copy(jato.position).add(w.set(0, 1.25, -5.6).applyQuaternion(jato.quaternion)); cam.quaternion.copy(jato.quaternion); }
  else { const L = camera ? 42 : 25; cam.quaternion.copy(qc); cam.position.copy(jato.position).add(w.set(0, L * .17, L).applyQuaternion(qc)); cam.position.y = Math.max(cam.position.y, Math.max(0, altura(cam.position.x, cam.position.z)) + 3); }
  abre += ((a.turbo ? 16 : 0) - abre) * Math.min(1, dt * 3); cam.fov = fovBase + abre; cam.updateProjectionMatrix();
  ceu.position.copy(cam.position); mar.position.set(cam.position.x, 0, cam.position.z); tempo.value = t / 1000;
  $('hud').textContent = voando ? `${Math.round(a.vel * 3.6)} km/h · ${Math.round(a.pos.y)} m` : '';
  if (som) { som.f.frequency.value = 250 + a.vel * 4; som.g.gain.setTargetAtTime(document.hidden ? 0 : a.turbo ? .16 : .08, som.A.currentTime, .2); }
  gl.render(cena, cam);
}
// o desenho segue o tamanho real do canvas (barra do navegador, giro do celular, tela cheia); em pé, abre a lente para o jato caber
const tam = () => { const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; gl.setSize(W, H, false); cam.aspect = W / H; fovBase = Math.min(95, Math.max(62, 2 * Math.atan(Math.tan(.48) / cam.aspect) * 180 / Math.PI)); cam.fov = fovBase + abre; cam.updateProjectionMatrix(); };
new ResizeObserver(tam).observe(cv); tam();
document.addEventListener('visibilitychange', () => { if (document.hidden && som) som.g.gain.value = 0; });
globalThis.__asa = { a, jogo: () => voando }; requestAnimationFrame(quadro);
