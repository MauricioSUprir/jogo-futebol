// Pós-processamento: cena em HDR com antisserrilhado → oclusão ambiente (da profundidade) → bloom do que passa do branco → tela.
// E o reflexo planar: a cena vista por uma câmera espelhada no nível do mar.
import * as THREE from 'three';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', H = THREE.HalfFloatType;
export function criarPos(gl, leve) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tela = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), cena = new THREE.Scene(); tela.frustumCulled = false; cena.add(tela);
  const mat = (fs, un) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u;' + fs, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false });
  const passa = (m, alvo) => { tela.material = m; gl.setRenderTarget(alvo); gl.render(cena, cam); };
  const U = x => ({ value: x }), alvo = new THREE.WebGLRenderTarget(4, 4, { type: H, samples: 4 }); alvo.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const ao = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), N = 6, B = Array.from({ length: N }, () => new THREE.WebGLRenderTarget(4, 4, { type: H, depthBuffer: false })), C = B.map(() => new THREE.WebGLRenderTarget(4, 4, { type: H, depthBuffer: false }));
  const uD = U(alvo.depthTexture), uP = U(new THREE.Matrix4()), uI = U(new THREE.Matrix4()), uT = U(new THREE.Vector2());
  const mAO = mat(`uniform sampler2D d;uniform mat4 P,I;uniform vec2 t;
    vec3 V(vec2 q){float z=texture2D(d,q).r;vec4 p=I*vec4(vec3(q,z)*2.-1.,1.);return p.xyz/p.w;}
    void main(){float z0=texture2D(d,u).r;if(z0>=.99999){gl_FragColor=vec4(1.);return;}
      vec3 p=V(u);float D=-p.z;if(D>2600.){gl_FragColor=vec4(1.);return;}
      vec3 r=V(u+vec2(t.x,0.))-p,l=p-V(u-vec2(t.x,0.)),a=V(u+vec2(0.,t.y))-p,b=p-V(u-vec2(0.,t.y));
      vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(a.z)<abs(b.z)?a:b));
      float R=clamp(D*.045,.9,16.),px=R*P[1][1]*.5/D,g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,s=0.;px=min(px,.12);
      for(int i=0;i<${leve ? 8 : 14};i++){float k=(float(i)+.5)/${leve ? '8.' : '14.'},an=g+float(i)*2.39996;vec2 o=vec2(cos(an)*P[0][0]/P[1][1],sin(an))*sqrt(k)*px;vec3 v=V(u+o)-p;float vv=dot(v,v),vn=dot(v,n)-.012*R-.0012*D;s+=max(0.,vn)/sqrt(vv+1e-4)*(1.-smoothstep(R*R*.4,R*R*1.6,vv));}
      float A=clamp(1.-s*${leve ? '.26' : '.15'},0.,1.);gl_FragColor=vec4(vec3(mix(A*A,1.,smoothstep(900.,2500.,D))),1.);}`, { d: uD, P: uP, I: uI, t: uT });
  const uS = U(null), uX = U(new THREE.Vector2());
  const mBrilho = mat('uniform sampler2D s;uniform vec2 x;void main(){vec3 c=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec3 k=texture2D(s,u+x*(vec2(i%2,i/2)*2.-1.)).rgb;float m=max(k.r,max(k.g,k.b));k*=smoothstep(1.35,2.6,m);float q=1./(1.+m);c+=min(k,vec3(12.))*q;w+=q;}gl_FragColor=vec4(c/w,1.);}', { s: uS, x: uX });
  const mDesce = mat('uniform sampler2D s;uniform vec2 x;void main(){vec3 c=texture2D(s,u).rgb*4.;for(int i=0;i<4;i++)c+=texture2D(s,u+x*(vec2(i%2,i/2)*2.-1.)).rgb;gl_FragColor=vec4(c/8.,1.);}', { s: uS, x: uX });
  const uB = U(null), mSobe = mat('uniform sampler2D s,b;uniform vec2 x;void main(){vec3 c=texture2D(s,u).rgb*4.;for(int i=0;i<4;i++){vec2 q=vec2(i%2,i/2)*2.-1.;c+=texture2D(s,u+x*q).rgb*2.+texture2D(s,u+x*vec2(i<2?q.x:0.,i<2?0.:q.x)*1.4).rgb;}gl_FragColor=vec4(texture2D(b,u).rgb+c/16.*.85,1.);}', { s: uS, b: uB, x: uX });
  const uA = U(ao.texture), uC = U(alvo.texture), uG = U(C[0].texture), uL = U(1), mFim = mat(`uniform sampler2D c,a,g,d;uniform vec2 t;uniform float l;uniform mat4 I;
    float Z(vec2 q){vec4 p=I*vec4(0.,0.,texture2D(d,q).r*2.-1.,1.);return -p.z/p.w;}
    void main(){vec4 k4=texture2D(c,u);vec3 k=k4.rgb;float z=Z(u),s=0.,w=0.;if(l>.5){for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 q=u+(vec2(i,j)+.5)*t;float e=exp(-abs(Z(q)-z)/(z*.012+.05));s+=texture2D(a,q).r*e;w+=e;}k*=mix(1.,s/max(w,1e-3),k4.a*step(1e-3,w)*(1.-smoothstep(1.2,2.4,max(k.r,k.g))));}
      k+=texture2D(g,u).rgb*.22;gl_FragColor=vec4(k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;}`, { c: uC, a: uA, g: uG, d: uD, t: uT, l: uL, I: uI });
  mFim.toneMapped = true;
  // reflexo
  const rf = new THREE.WebGLRenderTarget(4, 4, { type: H, samples: leve ? 0 : 2 }), vc = new THREE.PerspectiveCamera(), M = new THREE.Matrix4(), rot = new THREE.Matrix4(), alvoV = new THREE.Vector3(), pl = new THREE.Plane(), c4 = new THREE.Vector4(), q4 = new THREE.Vector4(), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  const estado = { ao: true, escala: 1 };
  return { reflexo: rf.texture, matriz: M, estado, alvo,
    tamanho(w, h) { alvo.setSize(w, h); ao.setSize(w >> 1, h >> 1); uT.value.set(2 / w, 2 / h); let a = w >> 1, b = h >> 1; for (let i = 0; i < N; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); B[i].setSize(a, b); C[i].setSize(a, b); } const k = leve ? .34 : .5; rf.setSize(Math.max(2, w * k | 0), Math.max(2, h * k | 0)); },
    espelhar(cenaM, cm, some) {
      cm.updateMatrixWorld(); rot.extractRotation(cm.matrixWorld); const P = cm.position;
      alvoV.set(0, 0, -1).applyMatrix4(rot).add(P); alvoV.y *= -1; vc.position.set(P.x, -P.y, P.z); vc.up.set(0, 1, 0).applyMatrix4(rot); vc.up.y *= -1; vc.lookAt(alvoV); vc.far = cm.far; vc.near = cm.near; vc.updateMatrixWorld(); vc.projectionMatrix.copy(cm.projectionMatrix);
      vc.layers.set(0); if (!leve) vc.layers.enable(1);
      M.copy(bias).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
      // o plano de perto vira a água: nada do fundo do mar aparece no reflexo
      pl.setFromNormalAndCoplanarPoint(alvoV.set(0, 1, 0), c4.set(0, -.15, 0)); pl.applyMatrix4(vc.matrixWorldInverse); c4.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = vc.projectionMatrix.elements;
      q4.set((Math.sign(c4.x) + e[8]) / e[0], (Math.sign(c4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c4.multiplyScalar(2 / c4.dot(q4)); e[2] = c4.x; e[6] = c4.y; e[10] = c4.z + 1; e[14] = c4.w; vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
      for (const o of some) o.visible = false; const s = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false; gl.setRenderTarget(rf); gl.render(cenaM, vc); gl.shadowMap.autoUpdate = s; for (const o of some) o.visible = true; gl.setRenderTarget(null);
    },
    desenhar(cenaM, cm) {
      gl.setRenderTarget(alvo); gl.render(cenaM, cm); uP.value.copy(cm.projectionMatrix); uI.value.copy(cm.projectionMatrixInverse); uL.value = estado.ao ? 1 : 0;
      if (estado.ao) passa(mAO, ao);
      let s = alvo; for (let i = 0; i < N; i++) { uS.value = s.texture; uX.value.set(1 / s.width, 1 / s.height); passa(i ? mDesce : mBrilho, B[i]); s = B[i]; }
      for (let i = N - 2; i >= 0; i--) { uS.value = (i === N - 2 ? B[N - 1] : C[i + 1]).texture; uB.value = B[i].texture; uX.value.set(1 / B[i + 1].width, 1 / B[i + 1].height); passa(mSobe, C[i]); }
      passa(mFim, null);
    } };
}
