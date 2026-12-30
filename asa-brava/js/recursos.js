// Carrega os modelos (glTF) e as texturas PBR. Créditos em assets/CREDITOS.md.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const A = 'assets/';
export const ARVORES = { palmeira: [.581, .8], cacto: [.412, .5], copa: [1.383, .68], jacaranda: [1.254, .62], abeto: [1.14, .3], nevada: [1.14, .3] };
// casas, farol e veleiro também têm fotos: é o que aparece de longe
export const LONGE = { casa1: [1.263, .72], casa2: [1.694, .6], farol: [.368, .85], veleiro: [1.022, .08] };
export async function carregar(leve, passo) {
  let feitos = 0, total = 0; const conta = p => { total++; return p.then(x => { passo(++feitos / total); return x; }); };
  const T = new THREE.TextureLoader(), gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), aniso = leve ? 4 : 8;
  const tex = (n, srgb) => conta(T.loadAsync(A + 'texturas/' + n)).then(t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; });
  // a tira de 9 camadas vira uma textura em camadas
  const pilha = (n, srgb, L = 9) => tex(n, srgb).then(t => { const S = leve ? 512 : 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d', { willReadFrequently: true }), d = new Uint8Array(S * S * 4 * L), im = t.image, H = im.height / L;
    for (let i = 0; i < L; i++) { x.drawImage(im, 0, i * H, im.width, H, 0, 0, S, S); d.set(x.getImageData(0, 0, S, S).data, i * S * S * 4); }
    const a = new THREE.DataArrayTexture(d, S, S, L); a.wrapS = a.wrapT = THREE.RepeatWrapping; a.minFilter = THREE.LinearMipmapLinearFilter; a.magFilter = THREE.LinearFilter; a.generateMipmaps = true; a.anisotropy = aniso; if (srgb) a.colorSpace = THREE.SRGBColorSpace; a.needsUpdate = true; t.dispose(); return a; });
  // geometria em metros "por altura": base no chão, centrada, altura 1
  const modelo = n => conta(gltf.loadAsync(A + 'modelos/' + n + '.glb')).then(g => { g.scene.updateMatrixWorld(true); const M = []; g.scene.traverse(o => { if (o.isMesh) M.push(o); });
    const geos = M.map(o => { const s = o.geometry, r = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const a = s.attributes[k], z = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) z[i * a.itemSize + c] = a.getComponent(i, c); r.setAttribute(k, new THREE.BufferAttribute(z, a.itemSize)); } r.setIndex(s.index); return r.applyMatrix4(o.matrixWorld); });
    if (n === 'caca') return { geos, mat: M[0].material };   // o caça fica nas medidas do arquivo: o main.js endireita
    geos.sort((a, b) => b.index.count - a.index.count); geos[0].computeBoundingBox(); const b = geos[0].boundingBox, e = 1 / (b.max.y - b.min.y), c = b.getCenter(new THREE.Vector3());
    for (const q of geos) q.translate(-c.x, -b.min.y, -c.z).scale(e, e, e); const mat = M[0].material; for (const k of ['map', 'normalMap', 'roughnessMap']) if (mat[k]) mat[k].anisotropy = aniso; return { geos, mat, razao: [(b.max.x - b.min.x) * e, (b.max.z - b.min.z) * e] }; });
  const M = {}, F = {}, nomes = ['caca', 'casa1', 'casa2', 'farol', 'veleiro', 'pedra', 'carro1', 'carro2', 'carro3', 'carro4', 'onibus', 'sombrinha', 'cadeira', 'poste', 'salvavidas', 'quiosque', 'iate', 'pirata', 'gondola', 'predio1', 'predio2', 'predio3'];
  const [cor, nor, cidCor, cidNor, ceu, ondas, hdr] = await Promise.all([pilha('chao-cor.webp', true), pilha('chao-normal.webp'), pilha('cid-cor.webp', true, 8), pilha('cid-normal.webp', false, 8), tex('ceu.webp', true), tex('ondas.webp'), conta(new RGBELoader().loadAsync(A + 'texturas/ceu.hdr')),
    ...nomes.map(async n => { M[n] = await modelo(n); }), ...Object.keys({ ...ARVORES, ...LONGE }).map(async n => { F[n] = await tex('arv-' + n + '.webp', true); })]);
  ondas.wrapS = ondas.wrapT = hdr.wrapS = THREE.RepeatWrapping; ceu.wrapS = THREE.RepeatWrapping; ceu.generateMipmaps = false; ceu.minFilter = THREE.LinearFilter; hdr.mapping = THREE.EquirectangularReflectionMapping;
  return { cor, nor, cidCor, cidNor, ceu, ondas, hdr, modelos: M, fotos: F };
}
