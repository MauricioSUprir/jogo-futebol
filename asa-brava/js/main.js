// Asa Brava: pilotar um caça por um mundo infinito — relevo procedural, modelos glTF, texturas PBR e uma cidade à beira-mar.
import * as THREE from 'three';
import { MUNDO, VOO } from './config.js';
import { altura, sorteioDe, semear, arcosPerto, biomaEm } from './terreno.js';
import { relevo, objetos, arcosDoBloco } from './gerador.js';
import { carregar, ARVORES, LONGE } from './recursos.js';
import { SOL, ligarNevoa, chao, arvore, cartoes, ceu as matCeu, mar as matMar, malhaMar } from './materiais.js';
import { criarPos } from './pos.js';
import { criarAreia } from './areia.js';
import { boiar } from './ondas.js';
import { criarCidade } from './cidade3d.js';
import { criarAviao, voar, iniciarGiro } from './voo.js';
import { sorteio, v } from './mat.js';

const $ = id => document.getElementById(id), rng = sorteio(3);
// cada mundo nasce de um número (#1234 no endereço abre o mesmo mundo)
const mundo = +(/^#(\d{1,6})$/.exec(location.hash)?.[1] ?? 1000 + Math.floor(Math.random() * 9000)); semear(mundo);
const toque = matchMedia('(pointer: coarse)').matches; document.body.classList.toggle('toque', toque);
const gl = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); 
gl.toneMapping = THREE.ACESFilmicToneMapping; document.body.prepend(gl.domElement);
ligarNevoa();
const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, 1.5, 24000);
cena.fog = new THREE.Fog('#fff', 1, 9000);   // só liga o USE_FOG: a conta é a de materiais.js
const A = await carregar(toque, k => { $('voar').textContent = `Carregando ${Math.round(k * 100)}%`; });
{ const P = new THREE.PMREMGenerator(gl); cena.environment = P.fromEquirectangular(A.hdr).texture; P.dispose(); }
const sol = new THREE.DirectionalLight('#ffd8a6', 3.6); cena.add(sol, sol.target);
const SOMBRA = !toque; if (SOMBRA) { gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0004; }
const pos = criarPos(gl, toque); cam.layers.enable(1);   // camada 1: o que o celular não põe no reflexo
const ceu = new THREE.Mesh(new THREE.SphereGeometry(15000, 48, 24), matCeu(A.ceu)); cena.add(ceu);

// o mundo em blocos: nascem em volta do avião (os mais perto antes) e somem para trás; o detalhe cai com a distância
const tempo = { value: 0 }, areia = criarAreia(gl, toque); cena.add(areia.grupo);
const matMundo = chao(A.cor, A.nor, toque, A.cidCor, A.cidNor, { poeira: areia.textura, centro: areia.centro, tempo }), blocos = new Map(), B = MUNDO.bloco;
const detalhe = d => (d < 2.2 ? 40 : d < 4.6 ? 20 : 10);
function malha(m, i, j) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(m.nor, 3)); g.setAttribute('bio', new THREE.BufferAttribute(new Uint8Array(m.bio), 4)); g.setIndex(m.idx); const o = new THREE.Mesh(g, matMundo); o.castShadow = o.receiveShadow = SOMBRA; o.position.set(i * B, 0, j * B); cena.add(o); return o; }
// os tipos de modelo: [geometria de perto, a de longe, material]; as árvores são fotos cruzadas
boiar(A.modelos.veleiro.mat, tempo); const TIPOS = {}; for (const n of ['casa1', 'casa2', 'farol', 'veleiro', 'pedra']) TIPOS[n] = [A.modelos[n].geos[0], A.modelos[n].geos.at(-1), A.modelos[n].mat, A.modelos[n].mat];
for (const n in LONGE) { TIPOS[n][1] = cartoes(...LONGE[n]); TIPOS[n][3] = arvore(A.fotos[n]); }
for (const n in ARVORES) { const g = cartoes(...ARVORES[n]); const m = arvore(A.fotos[n], tempo); TIPOS[n] = [g, g, m, m]; }
const TOM_PEDRA = [['#e0dccf', 1.5], ['#ffb98a', 1.6], ['#dfe6f2', 1.7], ['#8d8588', .9]].map(([c, k]) => new THREE.Color(c).multiplyScalar(k));
function plantar(o, i, j) { const L = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), e = new THREE.Vector3(), c = new THREE.Color();
  for (const t in o) { const d = o[t], n = d.length / 6, m = new THREE.InstancedMesh(TIPOS[t][1], TIPOS[t][3], n); m.position.set(i * B, 0, j * B); m.userData.t = t; m.layers.set(1); m.castShadow = m.receiveShadow = SOMBRA; if (t in ARVORES) m.receiveShadow = false;
    for (let k = 0; k < n; k++) { const [x, y, z, r, h, tom] = d.slice(k * 6, k * 6 + 6); M.compose(p.set(x, y, z), q.setFromAxisAngle(Y, r), e.set(h * (.9 + tom * .25), h, h * (.9 + tom * .25))); m.setMatrixAt(k, M);
      if (t in ARVORES) m.setColorAt(k, t === 'nevada' ? c.setScalar(.8) : c.setRGB(.36 + tom * .2, .5 + (tom * 7 % 1) * .16, .28 + tom * .1)); else if (t === 'pedra') m.setColorAt(k, c.copy(TOM_PEDRA[biomaEm(i * B + x, j * B + z)])); }
    m.computeBoundingSphere(); cena.add(m); L.push(m); }
  return L; }
const tira = o => { if (o) { cena.remove(o); o.geometry.dispose(); } }, arranca = L => { for (const m of L ?? []) { cena.remove(m); m.dispose(); } };
function gerar(x, z, ms) {
  const V = MUNDO.vista, ci = Math.floor(x / B), cj = Math.floor(z / B), falta = [];
  for (const [k, b] of blocos) if (Math.hypot(b.i + .5 - x / B, b.j + .5 - z / B) > V + 1.5) { tira(b.chao); arranca(b.obj); tira(b.arco); blocos.delete(k); }
  for (let a = -V - 1; a <= V + 1; a++) for (let c = -V - 1; c <= V + 1; c++) { const i = ci + a, j = cj + c, d = Math.hypot(i + .5 - x / B, j + .5 - z / B); if (d > V + .7) continue;
    const b = blocos.get(i + ',' + j), det = detalhe(d), quer = d < (toque ? 2.8 : 3.8); if (!b || b.det < det || (quer && !b.comObj)) falta.push([d, i, j, det, quer]); }
  falta.sort((p, q) => p[0] - q[0]); const t0 = performance.now();
  for (const [, i, j, det, quer] of falta) { const k = i + ',' + j; let b = blocos.get(k);
    if (!b) { b = { i, j, det: 0 }; const m = arcosDoBloco(i, j); if (m) b.arco = malha(m, i, j); blocos.set(k, b); }
    if (b.det < det) { const m = relevo(i, j, det); tira(b.chao); b.chao = m && malha(m, i, j); b.det = det; }
    if (quer && !b.comObj) { b.obj = plantar(objetos(i, j), i, j); b.comObj = true; }
    if (performance.now() - t0 > ms) break; }
  for (const b of blocos.values()) if (b.obj) { const l = Math.hypot(b.i + .5 - x / B, b.j + .5 - z / B) < 1.25 ? 0 : 1; if (b.l !== l) { b.l = l; for (const m of b.obj) { m.geometry = TIPOS[m.userData.t][l]; m.material = TIPOS[m.userData.t][2 + l]; } } }
  return falta.length;
}

const gMar = malhaMar(toque), mar = new THREE.Mesh(gMar, matMar(pos.reflexo, pos.matriz, A.ondas, tempo, gMar.userData.passo)); mar.frustumCulled = false; cena.add(mar);
const cidade = criarCidade(sorteioDe(5, 5, 5), A, TIPOS.palmeira, tempo, SOMBRA, toque); cena.add(cidade.grupo);

// nuvens: o mesmo lote dá a volta em torno do avião
const nuvens = [], LN = 20000;
{ const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
  for (let i = 0; i < 26; i++) { const a = rng() * 6.28, r = rng() * 30, X = 64 + Math.cos(a) * r, Y = 70 + Math.sin(a) * r * .6, R = 14 + rng() * 18, g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, '#ffffff55'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  const m = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color: '#ffffff', depthWrite: false, opacity: .55 });
  for (let i = 0; i < 45; i++) { const X = (rng() - .5) * LN, Y = 650 + rng() * 500, Z = (rng() - .5) * LN; for (let k = 0; k < 5; k++) { const s = new THREE.Sprite(m), w = 300 + rng() * 260; s.scale.set(w, w * .6, 1); s.position.set(X + (rng() - .5) * 480, Y + (rng() - .5) * 60, Z + (rng() - .5) * 300); nuvens.push(s); cena.add(s); } } }

// o caça: 17 m, nariz em −Z (no arquivo ele está ~32° torto)
const jato = new THREE.Group(), fogos = [], BOCAL = { x: .62, y: -.75, z: 7.7 };
{ const { geos, mat } = A.modelos.caca, k = 17 / 2.094, m = new THREE.Mesh(geos[0].rotateY(-36 * Math.PI / 180).translate(-.0865, 0, -.183).scale(k, k, k).rotateY(Math.PI + .0767).translate(.62, 0, 0), mat); mat.envMapIntensity = 1.25; m.castShadow = m.receiveShadow = SOMBRA; jato.add(m);
  const g = new THREE.CylinderGeometry(.05, .4, 6, 16, 6, true).rotateX(Math.PI / 2).translate(0, 0, 3), P = g.attributes.position, c = []; for (let i = 0; i < P.count; i++) { const q = 1 - P.getZ(i) / 6; c.push(q * q * 2.6, q * q * q * 1.05, q ** 5 * .3); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  for (const l of [-1, 1]) { const f = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); f.position.set(BOCAL.x * l, BOCAL.y, BOCAL.z); fogos.push(f); jato.add(f); }
  cena.add(jato); }

// controles: teclado, toque e controle
const T = {}, st = { id: null, x0: 0, y0: 0, x: 0, y: 0 }, bt = { bt: 0, bf: 0, bg: 0 }; let voando = false, pronto = false, camera = 0, som = null;
// tela cheia de verdade (o iPhone não tem: lá o jogo já ocupa a página inteira)
const raiz = document.documentElement, cheia = () => document.fullscreenElement || document.webkitFullscreenElement, pede = raiz.requestFullscreen || raiz.webkitRequestFullscreen;
const podeCheia = !!pede && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled) !== false;
async function telaCheia() { if (!podeCheia || cheia()) return; try { await pede.call(raiz, { navigationUI: 'hide' }); if (toque) await screen.orientation?.lock?.('landscape'); } catch { /* recusada: segue na página */ } }
const botaoCheia = () => { $('tc').hidden = !podeCheia || !voando || !!cheia(); };
$('tc').onclick = telaCheia; for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, botaoCheia);
function comecar() { if (voando || !pronto) return; voando = true; Object.assign(a, { h: 0, p: 0, r: 0, ax: 0, ay: 0 }); Object.assign(a.pos, { x: MUNDO.x0, y: 210, z: MUNDO.z0 }); pronta = false; $('ini').remove(); telaCheia().then(botaoCheia);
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

const a = criarAviao(VOO, v(MUNDO.x0, 260, MUNDO.z0)); let ult = performance.now(), resto = 0;
function passo(dt) {
  const g = navigator.getGamepads?.().find(Boolean), z = n => { const q = g?.axes[n] ?? 0; return Math.abs(q) < .15 ? 0 : q; }, B = n => g?.buttons[n]?.pressed;
  let c = { x: (T.ArrowRight || T.KeyD || 0) - (T.ArrowLeft || T.KeyA || 0) + st.x + z(0), y: (T.ArrowUp || T.KeyW || 0) - (T.ArrowDown || T.KeyS || 0) + st.y - z(1),
    turbo: T.ShiftLeft || T.ShiftRight || bt.bt || B(7), freio: T.Space || bt.bf || B(6), nivela: true };
  if (!voando) c = { x: Math.sin(performance.now() / 5000) * .3, y: 0, nivela: true };
  if (a.pos.y > MUNDO.teto) c.y = Math.min(c.y, -.4);
  const lado = T.KeyE || bt.bg || B(0) ? 1 : T.KeyQ ? -1 : 0; if (lado) iniciarGiro(a, lado);
  voar(a, c, dt); a.turbo = !!c.turbo;
  const h = Math.max(0, altura(a.pos.x, a.pos.z)) + 7;                                        // encostou: sobe de novo, sem explodir
  if (a.pos.y < h) { a.pos.y = h; if (Math.cos(a.p) < 0) { a.h += Math.PI; a.p = Math.PI - a.p; a.r += Math.PI; } a.p = Math.max(a.p, h > 8 ? .9 : .12); a.ay = Math.max(a.ay, 0); }
  for (const o of cidade.lista) { const dx = a.pos.x - o.x, dz = a.pos.z - o.z, R = o.r + 8; if (a.pos.y < o.y + 4 && Math.abs(dx) < R && Math.abs(dz) < R) { const d = Math.hypot(dx, dz); if (d < R && d > .1) { a.pos.x += dx / d * (R - d); a.pos.z += dz / d * (R - d); } } }   // desliza pelos prédios
  for (const o of arcosPerto(a.pos.x, a.pos.z)) {                                             // encostou no arco: escorrega para fora da pedra
    const c = Math.cos(o.h), s = Math.sin(o.h), dx = a.pos.x - o.x, dz = a.pos.z - o.z, u = dx * c + dz * s, w = -dx * s + dz * c, R = Math.hypot(u, a.pos.y / 1.15) || 1, k = R - o.R, d = Math.hypot(k, w), lim = o.r * 1.25 + 5;
    if (d < lim && d > .01) { const e = lim - d, m = k / d * e / R, n = w / d * e; a.pos.x += u * m * c - n * s; a.pos.z += u * m * s + n * c; a.pos.y += a.pos.y * m; }
  }
}
const qc = new THREE.Quaternion(), qa = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), w = new THREE.Vector3(); let tom = 'tropical', pronta = false, abre = 0, fovBase = 62;
function quadro(t) {
  requestAnimationFrame(quadro); const dt = Math.min(.1, (t - ult) / 1000); ult = t; resto += dt; while (resto >= 1 / 60) { passo(1 / 60); resto -= 1 / 60; }
  const k = resto * 60, o = a.antes; jato.position.set(o.pos.x + (a.pos.x - o.pos.x) * k, o.pos.y + (a.pos.y - o.pos.y) * k, o.pos.z + (a.pos.z - o.pos.z) * k); jato.quaternion.copy(o.q).slerp(qa.copy(a.q), k);
  for (const f of fogos) f.scale.set(1, 1, (a.turbo ? 1.5 : .45) * (.85 + Math.random() * .3));
  qa.setFromEuler(e.set(a.p, a.h, a.r * .35)); if (pronta) qc.slerp(qa, 1 - Math.exp(-4.5 * dt)); else { qc.copy(qa); pronta = true; }
  if (!voando) { const s = t / 9000; cam.position.copy(jato.position).add(w.set(Math.cos(s) * 27, 7, Math.sin(s) * 27)); cam.lookAt(jato.position); }
  else if (camera === 2) { cam.position.copy(jato.position).add(w.set(0, 1.25, -5.6).applyQuaternion(jato.quaternion)); cam.quaternion.copy(jato.quaternion); }
  else { const L = camera ? 42 : 25; cam.quaternion.copy(qc); cam.position.copy(jato.position).add(w.set(0, L * .17, L).applyQuaternion(qc)); cam.position.y = Math.max(cam.position.y, Math.max(0, altura(cam.position.x, cam.position.z)) + 3); }
  abre += ((a.turbo ? 16 : 0) - abre) * Math.min(1, dt * 3); cam.fov = fovBase + abre; cam.updateProjectionMatrix();
  ceu.position.copy(cam.position); mar.position.set(cam.position.x, 0, cam.position.z); tempo.value = t / 1000;
  $('hud').textContent = voando ? `${Math.round(a.vel * 3.6)} km/h · ${Math.round(a.pos.y)} m · mundo ${mundo}` : '';
  if (som) { som.f.frequency.value = 250 + a.vel * 4; som.g.gain.setTargetAtTime(document.hidden ? 0 : a.turbo ? .16 : .08, som.A.currentTime, .2); }
  gerar(a.pos.x + a.v.x * 4, a.pos.z + a.v.z * 4, 4);
  for (const n of nuvens) { n.position.x -= Math.round((n.position.x - cam.position.x) / LN) * LN; n.position.z -= Math.round((n.position.z - cam.position.z) / LN) * LN; }
  if (SOMBRA) sombra(); else sol.position.copy(SOL);
  cam.updateMatrixWorld(); w.set(0, 0, -1).applyQuaternion(cam.quaternion); cidade.anda(tempo.value, dt, cam.position, w); medir(dt);
  const chaoAqui = Math.max(0, altura(a.pos.x, a.pos.z)); areia.anda(dt, tempo.value, jato.position, a.f, a.pos.y - chaoAqui, cam, gl.domElement.height * cam.projectionMatrix.elements[5] / 2);
  if (Math.hypot(a.pos.x, a.pos.z - 1500) < 3200) tom = 'cidade'; else if (altura(a.pos.x, a.pos.z) > 2) tom = ['tropical', 'deserto', 'nevado', 'vulcanico'][biomaEm(a.pos.x, a.pos.z)]; pos.tom(tom, Math.min(1, dt * .7));
  if (cam.position.y > .5) pos.espelhar(cena, cam, [mar, areia.grupo]); pos.desenhar(cena, cam, sol, raioS > 99 ? 1 : 0);
}
// o desenho segue o tamanho real do canvas (barra do navegador, giro do celular, tela cheia); em pé, abre a lente para o jato caber
// a sombra: voando baixo cobre o chão em volta; alto, só o próprio avião. O alvo anda de texel em texel (não cintila)
const eX = new THREE.Vector3().crossVectors(SOL, new THREE.Vector3(0, 1, 0)).normalize(), eY = new THREE.Vector3().crossVectors(eX, SOL), alvo = new THREE.Vector3(); let raioS = 0;
function sombra() {
  const ch = Math.max(0, altura(a.pos.x, a.pos.z)), alto = a.pos.y - ch, R = alto < 260 ? 330 : 13; if (R !== raioS) { raioS = R; Object.assign(sol.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: R > 99 ? 2400 : 200 }); sol.shadow.normalBias = R > 99 ? .5 : .03; sol.shadow.camera.updateProjectionMatrix(); }
  alvo.copy(jato.position); if (R > 99) { alvo.x += a.f.x * 190; alvo.z += a.f.z * 190; alvo.y = (ch + a.pos.y) / 2; }
  const T = 2 * R / 2048, x = alvo.dot(eX), y = alvo.dot(eY); alvo.addScaledVector(eX, Math.round(x / T) * T - x).addScaledVector(eY, Math.round(y / T) * T - y);
  sol.target.position.copy(alvo); sol.position.copy(alvo).addScaledVector(SOL, R > 99 ? 1200 : 100); sol.target.updateMatrixWorld();
}
// se o aparelho não dá conta (< 40 quadros por segundo), baixa a resolução aos poucos e por fim tira a oclusão
const PR0 = Math.min(devicePixelRatio, toque ? 1.35 : 1.75); let escala = 1, soma = 0, nq = 0;
function medir(dt) { if (document.hidden || navigator.webdriver || !voando) return; soma += dt; if (++nq < 90) return; const m = soma / nq; soma = nq = 0; if (m > 1 / 40) { if (escala > .55) { escala -= .12; tam(); } else pos.estado.ao = false; } else if (m < 1 / 57 && escala < 1) { escala = Math.min(1, escala + .05); tam(); } }
const tam = () => { const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; gl.setPixelRatio(PR0 * escala); gl.setSize(W, H, false); pos.tamanho(gl.domElement.width, gl.domElement.height); cam.aspect = W / H; fovBase = Math.min(95, Math.max(62, 2 * Math.atan(Math.tan(.48) / cam.aspect) * 180 / Math.PI)); cam.fov = fovBase + abre; cam.updateProjectionMatrix(); };
new ResizeObserver(tam).observe(cv); tam();
document.addEventListener('visibilitychange', () => { if (document.hidden && som) som.g.gain.value = 0; });
pronto = true; $('voar').textContent = 'Voar'; $('nm').textContent = 'Mundo ' + mundo; $('outro').onclick = ev => { ev.stopPropagation(); const n = 1000 + Math.floor(Math.random() * 9000); try { history.replaceState(null, '', '#' + n); } catch { location.hash = n; } location.reload(); };
gerar(a.pos.x, a.pos.z, 700);
globalThis.__asa = { areia, sol, tom: n => { tom = n; pos.tom(n, 1); }, a, pos, gl, cena, cam, blocos, gerar, jogo: () => voando }; requestAnimationFrame(quadro);
