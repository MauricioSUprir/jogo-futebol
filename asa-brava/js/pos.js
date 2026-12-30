// Pós-processamento: cena em HDR com antisserrilhado → oclusão ambiente (da profundidade) → bloom do que passa do branco → tela.
// E o reflexo planar: a cena vista por uma câmera espelhada no nível do mar.
import * as THREE from 'three';
import { SOL } from './materiais.js';
// Color grading (ASC CDL + split toning) por região: [ganho, sombra, gama, saturação, contraste, tinta da sombra, tinta da luz]
export const TONS = { cidade: [[1.05, 1.01, .96], [-.012, -.004, .012], 1.02, 1.2, .42, [-.02, .004, .03], [.035, .012, -.03]], tropical: [[1.03, 1.01, .97], [-.012, -.002, .008], 1.02, 1.2, .4, [-.018, .008, .022], [.03, .014, -.024]],
  deserto: [[1.08, 1., .9], [-.01, -.006, .006], 1.03, 1.14, .42, [-.008, .01, .03], [.05, .014, -.045]], nevado: [[.98, 1.01, 1.05], [-.008, 0, .014], 1.03, 1.02, .36, [-.024, .002, .04], [.022, .01, -.012]], vulcanico: [[1.05, .97, .95], [-.016, -.012, -.002], .98, 1.1, .5, [-.012, -.004, .024], [.05, 0, -.04]] };
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', H = THREE.HalfFloatType;
export function criarPos(gl, leve) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tela = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), cena = new THREE.Scene(); tela.frustumCulled = false; cena.add(tela);
  const mat = (fs, un) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u;\n' + fs, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false });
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
  // luz volumétrica: os raios que passam entre prédios e morros. Longe, pela máscara do céu a partir do sol; perto (PC), marchando pela sombra
  const vol = new THREE.WebGLRenderTarget(4, 4, { type: H, depthBuffer: false }), uSol = U(new THREE.Vector3()), uSh = U(null), uSM = U(new THREE.Matrix4()), uIV = U(new THREE.Matrix4()), uPerto = U(0), uCam = U(new THREE.Vector3());
  const mVol = mat(`#include <packing>
    uniform sampler2D c,d,m;uniform mat4 I,W,S;uniform vec3 sol,o;uniform float perto;
    void main(){float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),L=0.;vec3 r=vec3(0.);
      if(sol.z>0.){vec2 a=(sol.xy-u);float comp=length(a);a*=min(1.,.75/max(comp,1e-3))/${leve ? '18.' : '30.'};vec2 q=u+a*g;float w=1.;for(int i=0;i<${leve ? 18 : 30};i++){if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&texture2D(d,q).r>=.99999){vec3 k=texture2D(c,q).rgb;L+=min(max(dot(k,vec3(.3,.5,.2))-.55,0.),1.6)*w;}w*=${leve ? '.93' : '.958'};q+=a;}
        r+=vec3(1.,.8,.56)*L/${leve ? '18.' : '30.'}*.3*sol.z*(1.-smoothstep(.2,1.25,comp));}
      if(perto>.01){float z=texture2D(d,u).r;vec4 v=I*vec4(vec3(u,z)*2.-1.,1.);vec3 e=v.xyz/v.w;float D=min(length(e),620.);vec3 V=normalize((W*vec4(e,0.)).xyz);float f=dot(V,vec3(${[SOL.x, SOL.y, SOL.z].map(x => x.toFixed(4))})),fase=.09+.42/pow(1.62-1.56*f,1.5),s=0.,pa=D/22.;
        for(int i=0;i<22;i++){vec3 p=o+V*(float(i)+g)*pa;vec4 h=S*vec4(p,1.);vec3 q=h.xyz/h.w;vec2 b=min(q.xy,1.-q.xy);float k=smoothstep(0.,.08,min(b.x,b.y));if(k>0.)s+=k*step(q.z-.0015,unpackRGBAToDepth(texture2D(m,q.xy)))*exp(-max(p.y,0.)/160.);}
        r+=vec3(1.,.74,.46)*s*pa*fase*.0006*perto;}
      gl_FragColor=vec4(r,1.);}`, { c: U(alvo.texture), d: uD, m: uSh, I: uI, W: uIV, S: uSM, sol: uSol, o: uCam, perto: uPerto });
  const uGr = { gG: U(new THREE.Vector3(1, 1, 1)), gL: U(new THREE.Vector3()), gT: U(new THREE.Vector3()), gH: U(new THREE.Vector3()), gK: U(new THREE.Vector3(1, 1, 0)) }, s3 = new THREE.Vector4();
  const uA = U(ao.texture), uC = U(alvo.texture), uG = U(C[0].texture), uL = U(1), mFim = mat(`uniform sampler2D c,a,g,d,v;uniform vec2 t;uniform float l;uniform mat4 I;uniform vec3 gG,gL,gT,gH,gK;
    float Z(vec2 q){vec4 p=I*vec4(0.,0.,texture2D(d,q).r*2.-1.,1.);return -p.z/p.w;}
    void main(){vec4 k4=texture2D(c,u);vec3 k=k4.rgb;float z=Z(u),s=0.,w=0.;if(l>.5){for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 q=u+(vec2(i,j)+.5)*t;float e=exp(-abs(Z(q)-z)/(z*.012+.05));s+=texture2D(a,q).r*e;w+=e;}k*=mix(1.,s/max(w,1e-3),k4.a*step(1e-3,w)*(1.-smoothstep(1.2,2.4,max(k.r,k.g))));}
      vec3 vo=vec3(0.);for(int i=0;i<4;i++)for(int j=0;j<4;j++)vo+=texture2D(v,u+(vec2(i,j)-1.5)*t*2.).rgb;k+=vo/16.;k+=texture2D(g,u).rgb*.22;gl_FragColor=vec4(k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\nvec3 h=gl_FragColor.rgb;h=pow(max(h*gG+gL*(1.-h),0.),vec3(1./gK.x));float Y=dot(h,vec3(.2126,.7152,.0722));h=max(mix(vec3(Y),h,gK.y),0.);h=mix(h,h*h*(3.-2.*h),gK.z);h+=gT*(1.-smoothstep(0.,.55,Y))*smoothstep(0.,.12,Y)+gH*smoothstep(.45,1.,Y)*(1.-smoothstep(.93,1.,Y)*.6);
      vec2 q=u-.5;h*=1.-dot(q,q)*.42;gl_FragColor.rgb=h;
      gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;}`, { c: uC, a: uA, g: uG, d: uD, t: uT, l: uL, I: uI, v: U(vol.texture), ...uGr });
  mFim.toneMapped = true;
  // reflexo
  const rf = new THREE.WebGLRenderTarget(4, 4, { type: H, samples: leve ? 0 : 2 }), vc = new THREE.PerspectiveCamera(), M = new THREE.Matrix4(), rot = new THREE.Matrix4(), alvoV = new THREE.Vector3(), pl = new THREE.Plane(), c4 = new THREE.Vector4(), q4 = new THREE.Vector4(), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  const estado = { ao: true, escala: 1 };
  return { tom(n, k) { const T = TONS[n], v = (u, a) => { u.value.x += (a[0] - u.value.x) * k; u.value.y += (a[1] - u.value.y) * k; u.value.z += (a[2] - u.value.z) * k; }; v(uGr.gG, T[0]); v(uGr.gL, T[1]); v(uGr.gK, [T[2], T[3], T[4]]); v(uGr.gT, T[5]); v(uGr.gH, T[6]); },
    reflexo: rf.texture, matriz: M, estado, alvo,
    tamanho(w, h) { alvo.setSize(w, h); ao.setSize(w >> 1, h >> 1); vol.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2)); uT.value.set(2 / w, 2 / h); let a = w >> 1, b = h >> 1; for (let i = 0; i < N; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); B[i].setSize(a, b); C[i].setSize(a, b); } const k = leve ? .34 : .5; rf.setSize(Math.max(2, w * k | 0), Math.max(2, h * k | 0)); },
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
    desenhar(cenaM, cm, luz, perto = 0) {
      gl.setRenderTarget(alvo); gl.render(cenaM, cm); uP.value.copy(cm.projectionMatrix); uI.value.copy(cm.projectionMatrixInverse); uL.value = estado.ao ? 1 : 0;
      if (estado.ao) passa(mAO, ao);
      s3.set(SOL.x, SOL.y, SOL.z, 0).applyMatrix4(cm.matrixWorldInverse); const fr = -s3.z; s3.applyMatrix4(cm.projectionMatrix); uSol.value.set(s3.x / s3.w * .5 + .5, s3.y / s3.w * .5 + .5, fr > .05 ? Math.min(1, (fr - .05) * 2.2) : 0);
      const sm = luz?.shadow?.map; uPerto.value = sm && !leve ? perto : 0; uSh.value = sm ? sm.texture : ao.texture; if (sm) uSM.value.copy(luz.shadow.matrix); uIV.value.copy(cm.matrixWorld); uCam.value.copy(cm.position); passa(mVol, vol);
      let s = alvo; for (let i = 0; i < N; i++) { uS.value = s.texture; uX.value.set(1 / s.width, 1 / s.height); passa(i ? mDesce : mBrilho, B[i]); s = B[i]; }
      for (let i = N - 2; i >= 0; i--) { uS.value = (i === N - 2 ? B[N - 1] : C[i + 1]).texture; uB.value = B[i].texture; uX.value.set(1 / B[i + 1].width, 1 / B[i + 1].height); passa(mSobe, C[i]); }
      passa(mFim, null);
    } };
}
