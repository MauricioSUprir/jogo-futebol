// Materiais PBR: chão de 9 camadas (cor, normal e rugosidade), árvores fotografadas, céu HDR, mar que reflete o céu e a névoa.
import * as THREE from 'three';
import { ONDA_GLSL } from './ondas.js';
export const SOL = new THREE.Vector3(-.55, .4, -.77).normalize();
const f = x => x.toFixed(4), V = v => `vec3(${v.map(f).join(',')})`;
// Dispersão atmosférica: Rayleigh (azul, camada de 8 km) + Mie (bruma, 1,2 km), densidade exponencial integrada no caminho do
// olhar, fase de cada uma e a luz do sol baixo. A bruma é mais densa que a real porque o mundo tem ~9 km de vista.
export const AR = `const vec3 SOL_A=${V([SOL.x, SOL.y, SOL.z])};
float ot(float y,float vy,float D,float H){float k=vy*D/H;return exp(-max(y,-50.)/H)*D*(abs(k)<1e-3?1.:(1.-exp(-k))/k);}
void ar(vec3 v,float y,float D,out vec3 T,out vec3 I){
  vec3 r=vec3(1.6e-5,3.7e-5,8.6e-5)*ot(y,v.y,D,8000.);float m=2.05e-4*ot(y,v.y,D,1200.);vec3 tau=r+m*1.1;
  float u=dot(v,SOL_A),pR=.0597*(1.+u*u),pM=.0336/pow(max(1.5776-1.52*u,1e-3),1.5);
  vec3 sol=vec3(1.,.62,.3);T=exp(-tau);I=(r*(pR*sol*4.+vec3(.34,.42,.5))+m*(pM*sol*2.7+vec3(.47,.5,.56)))/max(tau,vec3(1e-6))*(1.-T);}
vec3 comAr(vec3 c,vec3 d,float y){float D=length(d);vec3 v=d/max(D,1e-3),T,I;ar(v,y,D,T,I);float f=smoothstep(7600.,9500.,D);if(f>0.){vec3 T2,I2;ar(vec3(v.x,max(v.y,-.02),v.z),y,60000.,T2,I2);T=mix(T,vec3(0.),f);I=mix(I,I2,f);}return c*T+I;}`;
export function ligarNevoa() {
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vNev;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\nvNev=mvPosition.xyz;\n#endif';
  C.fog_pars_fragment = `#ifdef USE_FOG\nvarying vec3 vNev;\n${AR}\n#endif`; C.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb=comAr(gl_FragColor.rgb,(vec4(vNev,0.)*viewMatrix).xyz,cameraPosition.y);\n#endif';
}
const RUIDO = `float hN(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float rN(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(hN(i),hN(i+vec2(1,0)),q.x),mix(hN(i+vec2(0,1)),hN(i+vec2(1,1)),q.x),q.y);}`;
export function chao(cor, nor, leve, cidCor, cidNor, areia) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 1.55 });
  m.onBeforeCompile = s => {
    s.uniforms.tC = { value: cor }; s.uniforms.tN = { value: nor }; s.uniforms.tU = { value: cidCor }; s.uniforms.tV = { value: cidNor }; s.uniforms.tF = areia.poeira; s.uniforms.uF = areia.centro; s.uniforms.uT = areia.tempo;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 bio;varying vec4 vB;varying vec3 vP,vNW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=bio;vP=(modelMatrix*vec4(position,1.)).xyz;vNW=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray;uniform sampler2DArray tC,tN,tU,tV;uniform sampler2D tF;uniform vec2 uF;uniform float uT;varying vec4 vB;varying vec3 vP,vNW;${RUIDO}
      vec3 gN;float gR;vec3 gE;vec3 dX,dY;
      void pega(vec2 uv,vec2 a,vec2 b,float c,out vec3 k,out vec3 n){k=textureGrad(tC,vec3(uv,c),a,b).rgb;n=textureGrad(tN,vec3(uv,c),a,b).rgb;n.xy=n.xy*2.-1.;}
      void soma(float w,float c,bool pedra,float longe,vec3 N,vec3 t,inout vec3 C,inout vec3 P,inout float R){
        if(w<.02)return;vec3 k,n,k2,n2,o;float e=pedra?1./38.:1./16.,g=e/7.3;
        if(!pedra){pega(vP.xz*e,dX.xz*e,dY.xz*e,c,k,n);if(longe>.02){pega(vP.zx*g,dX.zx*g,dY.zx*g,c,k2,n2);k=mix(k,k2,longe*.75);n=mix(n,vec3(n2.y,n2.x,n2.z),longe*.75);}o=vec3(n.x,0.,-n.y);}
        else{float a=N.x*N.x,b=N.z*N.z;a=clamp((a/(a+b+1e-4)-.5)*3.+.5,0.,1.);float h=smoothstep(.72,.88,N.y);a*=1.-h;b=1.-h-a;vec3 q=vP*vec3(1.,-1.,1.),x=dX*vec3(1.,-1.,1.),y=dY*vec3(1.,-1.,1.);k=vec3(0.);o=vec3(0.);float r=0.;
          if(a>.01){pega(q.zy*e,x.zy*e,y.zy*e,c,k2,n2);k+=k2*a;o+=vec3(0.,n2.y,n2.x)*a;r+=n2.z*a;}if(h>.01){pega(q.xz*e,x.xz*e,y.xz*e,c,k2,n2);k+=k2*h;o+=vec3(n2.x,0.,-n2.y)*h;r+=n2.z*h;}if(b>.01){pega(q.xy*e,x.xy*e,y.xy*e,c,k2,n2);k+=k2*b;o+=vec3(n2.x,n2.y,0.)*b;r+=n2.z*b;}n.z=r;if(longe>.02){vec3 G=q*g,gx=x*g,gy=y*g;vec3 A=textureGrad(tC,vec3(G.zy,c),gx.zy,gy.zy).rgb,Z=textureGrad(tC,vec3(G.xy,c),gx.xy,gy.xy).rgb;k=mix(k,mix(Z,A,a/(a+b+1e-3)),longe*.7);o*=1.-longe*.4;}}
        C+=w*k*t;P+=w*o;R+=w*n.z;}`)
      .replace('#include <map_fragment>', `
        dX=dFdx(vP);dY=dFdy(vP);vec3 N=normalize(vNW);float D=length(vP-cameraPosition),longe=smoothstep(120.,900.,D);
        float a=rN(vP.xz/9.),b=rN(vP.xz/53.+7.),c=rN(vP.xz/260.+3.),y=vP.y+(a-.5)*3.;
        float ro=smoothstep(.82,.68,N.y+(a-.5)*.1+(b-.5)*.1),pr=(1.-smoothstep(4.5,9.5,y+b*4.))*(1.-ro),gr=max(0.,1.-ro-pr);
        gE=vec3(0.);vec3 C=vec3(0.),P=vec3(0.);float R=0.,mg=smoothstep(.35,.65,b*.6+c*.4),nv=smoothstep(55.,105.,vP.y+(b-.5)*70.+(a-.5)*14.),ve=smoothstep(.5,.66,c*.6+b*.4)*(1.-smoothstep(90.,170.,vP.y));
        const vec3 U=vec3(1.),V1=vec3(.62,.98,.75),V2=vec3(.85,1.3,1.);
        soma(pr*(vB.x+vB.z*.6),0.,false,longe,N,vec3(1.35,1.2,.98),C,P,R);
        soma(gr*(vB.x*mg),1.,false,longe,N,V1,C,P,R);
        soma(gr*(vB.x*(1.-mg)+vB.z*(1.-nv)+vB.w*ve),2.,false,longe,N,V2,C,P,R);
        soma(ro*vB.x,3.,true,longe,N,vec3(.8,.85,.88),C,P,R);
        soma((pr+gr)*vB.y,4.,false,longe,N,mix(vec3(1.25,1.02,.8),vec3(1.5,1.3,1.1),pr),C,P,R);
        soma(ro*vB.y,5.,true,longe,N,vec3(1.25,1.05,.95),C,P,R);
        soma(gr*vB.z*nv+ro*vB.z*nv*smoothstep(.5,.75,N.y)*.8,6.,false,longe,N,vec3(1.75),C,P,R);
        soma((pr+gr*(1.-ve)+ro)*vB.w,7.,true,longe,N,vec3(3.3,3.2,3.3),C,P,R);
        soma(ro*vB.z*(1.-nv*smoothstep(.5,.75,N.y)*.8)+pr*vB.z*.4,8.,true,longe,N,vec3(.62,.64,.68),C,P,R);
        C*=.78+.44*c;
        {float perto=(1.-smoothstep(60.,420.,D))*pr*(1.-vB.w),um=1.-smoothstep(.6,2.2,vP.y+(a-.5)*.6);                       // areia de perto: grãos secos em cima, molhada junto da água
          vec3 k=mix(texture(tU,vec3(vP.xz/3.1,6.)).rgb,texture(tU,vec3(vP.xz/4.3,7.)).rgb,um)*3.33,n=mix(texture(tV,vec3(vP.xz/3.1,6.)).rgb,texture(tV,vec3(vP.xz/4.3,7.)).rgb,um);
          C*=mix(vec3(1.),k,perto*.8);P+=vec3(n.x*2.-1.,0.,1.-n.y*2.)*perto*.8;
          float rg=sin(vP.x*3.6+vP.z*8.9+rN(vP.xz*.35)*7.)*perto*(1.-um)*(1.-smoothstep(12.,70.,D));P+=vec3(.12,0.,.3)*rg;                 // marcas de vento
          vec2 e=abs(vP.xz-uF);float ja=1.-smoothstep(170.,225.,max(e.x,e.y)),d=texture2D(tF,vP.xz/480.).x*ja;if(d>.01){vec2 q=vec2(dot(vP.xz,vec2(.93,.368))-uT*9.5,dot(vP.xz,vec2(-.368,.93)))/vec2(9.,1.7);float f=rN(q+rN(q*.6)*2.);C=mix(C,vec3(.62,.5,.35),clamp(d*smoothstep(.35,.85,f)*.75,0.,.7));}}
        {vec2 o=vec2(vP.x,2700.-vP.z);float ro2=length(o),s=ro2-1500.,t=atan(o.x,o.y);if(s>-10.&&s<720.&&abs(t)<.76){
          float pl=smoothstep(62.,66.,s)*(1.-smoothstep(676.,692.,s))*(1.-smoothstep(.738,.748,abs(t))),A=t*ro2,w=max(fwidth(s),.05);
          float ks=(s-100.)/92.,ds=abs(ks-floor(ks+.5))*92.,kt=t/.0533,dt=abs(kt-floor(kt+.5))*.0533*ro2,m=min(ds,dt)+(s<92.?99.:0.);
          float asf=1.-smoothstep(6.5-w,6.5+w,m),cal=1.-smoothstep(10.5-w,10.5+w,m),fx=(1.-smoothstep(.12,.12+w,min(ds,dt)))*step(.5,fract((ds<dt?A:s)/9.))*step(7.,max(ds,dt))*asf*(1.-smoothstep(.3,1.5,w));
          vec3 Ta=texture(tU,vec3(vP.xz/7.,4.)).rgb*3.33,Tp=texture(tU,vec3(vec2(A,s)/2.6,5.)).rgb*3.33,Tg=texture(tU,vec3(vP.xz/5.,2.)).rgb*3.33,na=texture(tV,vec3(vP.xz/7.,4.)).rgb,np=texture(tV,vec3(vec2(A,s)/2.6,5.)).rgb;
          vec3 cc=mix(mix(C*.8,vec3(.3,.29,.27)*Tg,.55+.35*step(.5,b)),vec3(.44,.42,.39)*Tp,cal);cc=mix(cc,vec3(.05,.052,.056)*mix(vec3(1.),Ta,.8)*(.85+.3*a),asf);cc=mix(cc,vec3(.75)*min(Ta,1.1),fx);
          float nw=1.-smoothstep(40.,260.,D);vec3 nc=mix(np,na,asf);
          float onda=smoothstep(-w*.4,w*.4,sin((s+2.2*sin(A*.55))*.95));vec3 mos=mix(mix(vec3(.09),vec3(.66,.64,.6),onda),vec3(.4),smoothstep(.8,3.,w));cc=mix(cc,mos*mix(vec3(1.),Tg,.7),smoothstep(66.,66.5,s)*(1.-smoothstep(91.5,92.,s)));
          C=mix(C,cc,pl);R=mix(R,mix(.85,.6,asf),pl);P=mix(P,vec3(nc.x*2.-1.,0.,1.-nc.y*2.)*nw,pl);gE=vec3(0.);}}
        float mo=1.-smoothstep(.3,3.2,vP.y);C*=1.-.45*mo;R=mix(R,.34,mo*.8);P*=1.-mo*.7;
        if(vB.w>.5&&vP.y>50.){float v=abs(rN(vP.xz/34.+a*.5)-.5)+abs(rN(vP.zx/15.+9.)-.5)*.35,L=smoothstep(.075,.0,v)*smoothstep(50.,120.,vP.y)*smoothstep(.4,.65,c)*smoothstep(.45,.75,N.y);gE=vec3(5.,.9,.1)*L*L;C*=1.-.7*L;}
        diffuseColor.rgb=C;gR=clamp(R,.12,1.);gN=normalize(N+P*mix(1.1,.75,longe));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;');
  };
  return m;
}
export function arvore(tex, tempo) {
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .42, side: THREE.DoubleSide, roughness: .95, metalness: 0, envMapIntensity: .55 });
  m.onBeforeCompile = s => { if (tempo) { s.uniforms.uT = tempo; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec2 o=instanceMatrix[3].xz;float y=transformed.y,r=.6+.4*sin(uT*.7+o.x*.03+o.y*.02);transformed.xz+=vec2(sin(uT*1.9+o.x*.7),cos(uT*1.5+o.y*.9))*.028*y*y*r;}'); }
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
    .replace('#include <map_fragment>', '#include <map_fragment>\n{vec2 q=vMapUv*1024.,x=dFdx(q),y=dFdy(q);diffuseColor.a*=1.+.28*max(0.,.5*log2(max(dot(x,x),dot(y,y))));}'); };   // longe, a folhagem não some no mip
  return m;
}
/** Três fotos em pé cruzadas + a de cima, com normais de copa. */
export function cartoes(razao, topo) {
  const p = [], n = [], u = [], x = [], R = razao / 2, q = (P, u0, v0) => { const b = p.length / 3; P.forEach(([a, c, d], i) => { p.push(a, c, d); const N = new THREE.Vector3(a * 1.1 / razao, .75 + c * .6, d * 1.1 / razao).normalize(); n.push(N.x, N.y, N.z); u.push(u0 + (i === 1 || i === 2 ? .5 : 0), v0 + (i > 1 ? .5 : 0)); }); x.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3, c = Math.cos(a) * R, s = -Math.sin(a) * R; q([[-c, 0, -s], [c, 0, s], [c, 1, s], [-c, 1, -s]], (i % 2) * .5, i < 2 ? .5 : 0); }
  q([[-R, topo, R], [R, topo, R], [R, topo, -R], [-R, topo, -R]], .5, 0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(x); return g;
}
const EQ = 'vec2 eq(vec3 d){return vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);}';
export const ceu = tex => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: tex } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform sampler2D t;${EQ}${AR}void main(){vec3 n=normalize(d),e=min(texture2D(t,eq(n)).rgb,vec3(.8)),c=e/(1.-e),T,I,T0,I0;   // a foto guarda c/(1+c)
    float y=max(cameraPosition.y,0.);ar(vec3(n.x,max(n.y,-.02),n.z),y,60000.,T,I);ar(vec3(0.,1.,0.),y,60000.,T0,I0);T=min(T/T0,1.);gl_FragColor=vec4(c*T+I*clamp((1.-T)/(1.-T*T0+1e-4),0.,1.),1.);}` });
/** A malha do mar: anéis que abrem com a distância (fina debaixo do avião). */
export function malhaMar(leve) {
  const A = leve ? 176 : 288, R = leve ? 120 : 190, k = Math.pow(15000 / 2, 1 / (R - 1)), p = [0, 0, 0], x = []; for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) { const r = 2 * k ** i, a = (j + (i % 2) / 2) / A * Math.PI * 2; p.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
  const v = (i, j) => 1 + i * A + j % A; for (let j = 0; j < A; j++) x.push(0, v(0, j + 1), v(0, j)); for (let i = 0; i < R - 1; i++) for (let j = 0; j < A; j++) { const o = i % 2; x.push(v(i, j), v(i, j + 1), v(i + 1, j + o), v(i, j + 1), v(i + 1, j + 1 + o), v(i + 1, j + o)); if (o) { x.length -= 6; x.push(v(i, j), v(i, j + 1), v(i + 1, j + 1), v(i, j), v(i + 1, j + 1), v(i + 1, j)); x.length -= 6; x.push(v(i, j), v(i, j + 1), v(i + 1, j + 1), v(i, j), v(i + 1, j + 1), v(i + 1, j)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(x); g.userData.passo = Math.max(k - 1, 2 * Math.PI / A); return g;
}
const PRAIA = `float bC(vec2 q){return length(q-vec2(0.,2700.))-1500.;}float naC(vec2 q){return smoothstep(-.1,.35,(2700.-q.y)/2000.)*step(bC(q),60.);}
  // perto da praia: a ondulação baixa e entram as ondas de arrebentação, que correm para a areia
  float quebra(vec2 q,float t,out float cr){float b=bC(q),f=b*.2417-t*1.25+sin(q.x*.011+t*.07)*1.4+sin(q.x*.037)*.6,c=pow(.5+.5*sin(f),6.),m=smoothstep(-120.,-45.,b)*(1.-smoothstep(-6.,18.,b))*naC(q);cr=c*m;return c*m*.62;}`;
/** Mar: ondas de Gerstner na malha e no pixel, ondinhas do mapa de normais, reflexo planar, Fresnel, brilho do sol e espuma. */
export const mar = (reflexo, matriz, ondas, tempo, passo) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { e: { value: reflexo }, M: { value: matriz }, o: { value: ondas }, t: tempo, esp: { value: passo } },
  vertexShader: `uniform mat4 M;uniform float t,esp;varying vec3 p;varying vec2 q0;varying vec4 q4;${ONDA_GLSL}${PRAIA}
    void main(){vec4 w=modelMatrix*vec4(position,1.);q0=w.xz;vec2 G;float J,cr;float d=length(position.xz);vec3 o=onda(q0,t,max(d*esp,.05),G,J);o*=mix(1.,.22,smoothstep(-260.,-30.,bC(q0))*naC(q0));o.y+=quebra(q0,t,cr)*(1.-smoothstep(200.,420.,d));
      q4=M*vec4(w.x,0.,w.z,1.);w.xyz+=o;p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `varying vec3 p;varying vec2 q0;varying vec4 q4;uniform sampler2D e,o;uniform float t;${AR}${ONDA_GLSL}${PRAIA}
    vec2 w(vec2 q,float s,vec2 v,float a){mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));return r*(texture2D(o,q*r/s+v*t).xy*2.-1.);}   // cada escala girada: a repetição não alinha
    void main(){vec3 V=cameraPosition-p;float D=length(V);V/=D;vec2 q=q0,G;float J,cr,b=bC(q),cid=naC(q),ab=mix(1.,.22,smoothstep(-260.,-30.,b)*cid);
      onda(q,t,max(length(fwidth(q))*.8,.05),G,J);G*=ab;quebra(q,t,cr);
      vec2 g=w(q,23.,vec2(.045,.03),.4)*.5+w(q,61.,vec2(-.02,.028),1.9)*.6+w(q,223.,vec2(.006,-.01),2.7)*.6+w(q,1370.,vec2(.002,.0015),.95)*.35,m=w(q,7.,vec2(.09,-.07),1.2)*(1.-smoothstep(30.,220.,D));
      float calmo=1./(1.+D*.0011);vec3 n=normalize(vec3(-G.x+(g.x*.13+m.x*.08)*calmo,1.,-G.y+(g.y*.13+m.y*.08)*calmo));float c=max(dot(n,V),0.),F=.02+.9*pow(1.-c,5.);
      vec2 r=q4.xy/q4.w+n.xz*vec2(.35,.7)/(1.+D*.002);vec3 s=min(texture2D(e,clamp(r,.002,.998)).rgb,vec3(5.));
      float raso=smoothstep(-330.,-10.,b)*cid;
      vec3 agua=mix(vec3(.004,.045,.075),vec3(.01,.12,.15),clamp(g.x*.26+.45,0.,1.));agua=mix(agua,vec3(.05,.36,.34),raso*.75);
      agua+=vec3(.02,.13,.11)*smoothstep(-.1,1.3,p.y)*(.35+.65*pow(max(dot(-V,SOL_A),0.),3.));                                 // a luz atravessa a crista
      float ruido=texture2D(o,q/31.+vec2(0.,t*.02)).x*.6+texture2D(o,q/9.-vec2(t*.03,0.)).x*.4;
      float esp1=smoothstep(.62,1.1,cr*(.55+.45*smoothstep(.35,.65,texture2D(o,q/83.+vec2(t*.004,0.)).x))+ruido*.62-.16)+smoothstep(-16.+5.*sin(t*.62+p.x*.012),2.,b)*cid*smoothstep(.3,.62,ruido);
      float esp2=smoothstep(.62,.3,J+(1.-ruido)*.55)*(1.-smoothstep(150.,900.,D));float esp=clamp(esp1+esp2*.8,0.,1.);
      vec3 h=normalize(V+SOL_A);float R=.14+min(D*.00003,.12),a2=R*R*R*R,nh=max(dot(n,h),0.),den=nh*nh*(a2-1.)+1.;
      vec3 k=agua*(1.-F)+s*F+vec3(1.,.8,.55)*min(a2/(3.14159*den*den)*.035,2.)*(.25+F);k=mix(k,vec3(.8,.83,.84),esp*.8);
      gl_FragColor=vec4(comAr(k,-V*D,cameraPosition.y),0.);}` });   // alfa 0: a oclusão não vale na água
