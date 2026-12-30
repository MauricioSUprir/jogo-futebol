// O ar em movimento sobre a areia: fluido de verdade (Navier–Stokes 2D incompressível, "Stable Fluids" de Stam, na placa de vídeo).
// O vento sopra em rajadas, o jato rasante empurra e enrola o ar, e o ar levanta e carrega a areia: véus rentes ao chão, grãos e
// o próprio chão da praia e do deserto escorrendo. A janela de 480 m anda com o avião; as texturas dão a volta (toroidais).
import * as THREE from 'three';
import { altura, biomaEm } from './terreno.js';
import { urbano } from './cidade.js';
import { AR } from './materiais.js';
export const JANELA = 480; const T = 48, CEL = JANELA / T, H = THREE.HalfFloatType, h16 = THREE.DataUtils.toHalfFloat;
const NO = `float hN(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float rN(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(hN(i),hN(i+vec2(1,0)),q.x),mix(hN(i+vec2(0,1)),hN(i+vec2(1,1)),q.x),q.y);}`;
export function criarAreia(gl, leve) {
  const N = leve ? 128 : 224, U = x => ({ value: x }), op = { type: H, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping };
  const par = () => { const p = [new THREE.WebGLRenderTarget(N, N, op), new THREE.WebGLRenderTarget(N, N, op)]; return { get le() { return p[0]; }, get escreve() { return p[1]; }, troca() { p.reverse(); } }; };
  const vel = par(), po = par(), pre = par(), div = new THREE.WebGLRenderTarget(N, N, op);
  const dados = new Uint16Array(T * T * 4), solo = new THREE.DataTexture(dados, T, T, THREE.RGBAFormat, H); solo.wrapS = solo.wrapT = THREE.RepeatWrapping; solo.magFilter = solo.minFilter = THREE.LinearFilter; solo.generateMipmaps = false;
  const uV = U(null), uD = U(null), uP = U(null), uS = U(solo), uC = U(new THREE.Vector2()), uT = U(0), uDt = U(1 / 60), uJ = U(new THREE.Vector4()), uJd = U(new THREE.Vector2(0, 1)), uW = U(new THREE.Vector2(8.6, 3.4)), uX = U(1 / N);
  const un = { V: uV, D: uD, P: uP, S: uS, C: uC, t: uT, dt: uDt, J: uJ, Jd: uJd, W: uW, x: uX };
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), ce = new THREE.Scene(); q.frustumCulled = false; ce.add(q);
  const m = fs => new THREE.ShaderMaterial({ uniforms: un, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D V,D,P,S;uniform vec2 C,W,Jd;uniform vec4 J;uniform float t,dt,x;const float L=${JANELA}.;${NO}
      vec2 rel(){vec2 r=u*L-C;return r-L*floor(r/L+.5);}                       // posição em relação ao meio da janela
      float borda(){vec2 r=abs(rel());return 1.-smoothstep(L*.42,L*.49,max(r.x,r.y));}
      float jato(vec2 p,out vec2 f){vec2 r=p-J.xy,n=vec2(-Jd.y,Jd.x);float a=dot(r,Jd),s=dot(r,n),g=exp(-(s*s)/(11.*11.)-(a*a)/(14.*14.))*J.z;f=(n*s/11.*34.-Jd*13.+n*sin(a*.35+t*9.)*9.)*g;return g;}
      ${fs}` });
  const mVel = m(`void main(){vec2 p=rel()+C,v=texture2D(V,u-texture2D(V,u).xy*dt/L).xy,f;
      vec2 a=(p-W*t*1.15)/70.;float r=rN(a)*.65+rN(a*2.7+4.)*.35;vec2 alvo=W*(.35+1.5*r*r);
      vec2 b=(p-W*t*.8)/17.;float e=.35;alvo+=vec2(rN(b+vec2(0.,e))-rN(b-vec2(0.,e)),rN(b-vec2(e,0.))-rN(b+vec2(e,0.)))*7.;      // redemoinhos (rotacional de um ruído)
      v+=(alvo-v)*min(dt*.9,1.);jato(p,f);v+=f*min(dt*14.,1.);gl_FragColor=vec4(mix(W,v,borda()),0.,1.);}`);
  const mDiv = m('void main(){float d=texture2D(V,u+vec2(x,0.)).x-texture2D(V,u-vec2(x,0.)).x+texture2D(V,u+vec2(0.,x)).y-texture2D(V,u-vec2(0.,x)).y;gl_FragColor=vec4(d*.5,0.,0.,1.);}');
  const mPre = m('void main(){float p=texture2D(P,u+vec2(x,0.)).x+texture2D(P,u-vec2(x,0.)).x+texture2D(P,u+vec2(0.,x)).x+texture2D(P,u-vec2(0.,x)).x;gl_FragColor=vec4((p-texture2D(D,u).x)*.25*borda(),0.,0.,1.);}');
  const mGra = m('void main(){vec2 g=vec2(texture2D(P,u+vec2(x,0.)).x-texture2D(P,u-vec2(x,0.)).x,texture2D(P,u+vec2(0.,x)).x-texture2D(P,u-vec2(0.,x)).x)*.5;gl_FragColor=vec4(texture2D(V,u).xy-g,0.,1.);}');
  const mPo = m(`void main(){vec2 p=rel()+C,v=texture2D(V,u).xy,f;float d=texture2D(D,u-v*dt/L).x*exp(-dt*.42),a=texture2D(S,u+.5/${T}.).y,g=jato(p,f),w=length(v);
      d+=a*dt*(smoothstep(6.5,14.,w)*2.4*(.3+rN(p/6.))+smoothstep(.02,.6,g)*14.);gl_FragColor=vec4(min(d,2.5)*borda(),0.,0.,1.);}`);
  const passa = (mat, alvo) => { q.material = mat; gl.setRenderTarget(alvo); gl.render(ce, cam); };
  // o véu: três folhas onduladas que seguem o relevo
  const uPo = U(null), uO = U(new THREE.Vector2()), pos = [], ix = [];
  for (let k = 0; k < 3; k++) for (let i = 0; i <= T - 2; i++) for (let j = 0; j <= T - 2; j++) { pos.push(i - T / 2 + 1, k, j - T / 2 + 1); if (i < T - 2 && j < T - 2) { const a = k * (T - 1) ** 2 + i * (T - 1) + j; ix.push(a, a + 1, a + T - 1, a + 1, a + T, a + T - 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix);
  const LUZ = `vec3 graos(vec3 V){float u=dot(V,SOL_A);return vec3(.86,.7,.5)*(vec3(1.,.72,.44)*(.62+1.5*pow(max(u,0.),6.))+vec3(.3,.36,.42));}`;
  const comum = { D: uPo, S: uS, C: uC, O: uO, t: uT, W: uW };
  const veu = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: comum, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `uniform sampler2D S;uniform vec2 O;varying vec3 p;varying float k;void main(){k=position.y;vec2 q=O+position.xz*${CEL}.;float h=texture2D(S,(q/${CEL}.+.5)/${T}.).x;p=vec3(q.x,max(h,0.)+.35+k*k*.55+k*.45,q.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform sampler2D D;uniform vec2 C,W;uniform float t;varying vec3 p;varying float k;${NO}${AR}${LUZ}
      void main(){vec2 u=p.xz/${JANELA}.;float d=texture2D(D,u-W*k*.0016).x;vec2 a=(p.xz-W*t*(1.+k*.25))/vec2(4.2)+k*7.;vec2 e=normalize(W);a=vec2(dot(a,e)*.33,dot(a,vec2(-e.y,e.x)));a+=rN(a*.7+t*.3)*1.4;
        float n=rN(a)*.6+rN(a*2.3+3.)*.4;d*=smoothstep(.28,.85,n)*1.6;vec3 V=p-cameraPosition;float L=length(V),al=(1.-exp(-d*(1.7-k*.42)))*.72*smoothstep(1.5,7.,L);
        vec2 r=abs(p.xz-C);al*=1.-smoothstep(${JANELA * .36},${JANELA * .46},max(r.x,r.y));if(al<.004)discard;gl_FragColor=vec4(comAr(graos(V/L),V,cameraPosition.y),al);}` }));
  // os grãos: pontos que andam com o vento, visíveis onde o fluido carrega areia
  const G = leve ? 3500 : 12000, gp = new Float32Array(G * 3); for (let i = 0; i < gp.length; i++) gp[i] = Math.random(); const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); const uE = U(1);
  const graos = new THREE.Points(gg, new THREE.ShaderMaterial({ uniforms: { ...comum, E: uE }, transparent: true, depthWrite: false,
    vertexShader: `uniform sampler2D S,D;uniform vec2 C,W;uniform float t,E;varying float al;varying vec3 p;${NO}void main(){const float B=130.;float v=.8+position.y*.9;vec2 q=position.xz*B+W*t*v+vec2(sin(t*2.+position.x*90.),cos(t*1.7+position.z*80.))*1.3,m=C-(C-cameraPosition.xz)*.55;q=m+mod(q-m+B*.5,B)-B*.5;
      float d=texture2D(D,q/${JANELA}.).x,h=max(texture2D(S,(q/${CEL}.+.5)/${T}.).x,0.);p=vec3(q.x,h+.15+position.y*position.y*3.2,q.y);vec4 e=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;float s=.11*E/max(-e.z,1.);gl_PointSize=clamp(s,1.2,5.);al=smoothstep(.05,.6,d)*(1.-position.y*.6)*min(1.,s)*smoothstep(1.,5.,-e.z)*.9;if(al<.01)gl_Position=vec4(2.);}`,
    fragmentShader: `varying float al;varying vec3 p;${AR}${LUZ}void main(){vec3 V=p-cameraPosition;gl_FragColor=vec4(comAr(graos(normalize(V))*1.15,V,cameraPosition.y),al);}` }));
  veu.frustumCulled = graos.frustumCulled = false; veu.renderOrder = 3; graos.renderOrder = 4; const grupo = new THREE.Group(); grupo.add(veu, graos);
  let linha = 0;
  // o mapa do chão: altura e onde há areia solta (praia e deserto, fora das ruas); poucas linhas por quadro
  function mapa(cx, cz, linhas) { const i0 = Math.floor(cx / CEL) - T / 2, j0 = Math.floor(cz / CEL) - T / 2; for (; linhas-- > 0; linha = (linha + 1) % T) { const j = j0 + ((linha - j0) % T + T) % T, z = j * CEL; let ant = altura((i0 - 1) * CEL, z);
      for (let a = 0; a < T; a++) { const i = i0 + a, x = i * CEL, y = altura(x, z), o = (linha * T + ((i % T) + T) % T) * 4, inc = Math.abs(y - ant); ant = y; let s = y > .25 && y < 6.5 && inc < 3 ? 1 : 0; if (y >= 6.5 && inc < 5 && biomaEm(x, z) === 1) s = .85; if (s && urbano(x, z) && y > 4.6) s = 0; dados[o] = h16(y); dados[o + 1] = h16(s); } } solo.needsUpdate = true; }
  const estado = { grupo, textura: uPo, centro: uC, ligada: false,
    anda(dt, t, jato, dir, alto, camera, px) {
      estado.ligada = alto < 420; grupo.visible = estado.ligada; if (!estado.ligada) return; if (dt <= 0) return;
      const cx = jato.x + dir.x * 85, cz = jato.z + dir.z * 85, longe = Math.hypot(cx - uC.value.x, cz - uC.value.y) > 100; uC.value.set(cx, cz); mapa(cx, cz, longe ? T : 6); uO.value.set(Math.floor(cx / CEL) * CEL, Math.floor(cz / CEL) * CEL); uE.value = px;
      uT.value = t; uDt.value = Math.min(dt, 1 / 30); const h = Math.hypot(dir.x, dir.z) || 1; uJ.value.set(jato.x + dir.x / h * 16, jato.z + dir.z / h * 16, Math.max(0, 1 - alto / 75) ** 1.3, 0); uJd.value.set(dir.x / h, dir.z / h);
      const alvo = gl.getRenderTarget(); uV.value = vel.le.texture; passa(mVel, vel.escreve); vel.troca(); uV.value = vel.le.texture; passa(mDiv, div); uD.value = div.texture;
      for (let i = 0; i < (leve ? 8 : 16); i++) { uP.value = pre.le.texture; passa(mPre, pre.escreve); pre.troca(); }
      uP.value = pre.le.texture; passa(mGra, vel.escreve); vel.troca(); uV.value = vel.le.texture; uD.value = po.le.texture; passa(mPo, po.escreve); po.troca(); uPo.value = po.le.texture; gl.setRenderTarget(alvo);
    } };
  uPo.value = po.le.texture; return estado;
}
