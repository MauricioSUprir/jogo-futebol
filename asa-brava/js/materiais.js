// Materiais PBR: chão de 9 camadas (cor, normal e rugosidade), árvores fotografadas, céu HDR, mar que reflete o céu e a névoa.
import * as THREE from 'three';
export const SOL = new THREE.Vector3(-.55, .4, -.77).normalize();
const f = x => x.toFixed(4), V = v => `vec3(${v.map(f).join(',')})`;
// a névoa tem a cor do horizonte do céu: dourada do lado do sol, azulada do outro
export const NEVOA = `vec3 corNevoa(vec3 d){float g=max(dot(normalize(d.xz+vec2(1e-5)),${`vec2(${f(SOL.x / Math.hypot(SOL.x, SOL.z))},${f(SOL.z / Math.hypot(SOL.x, SOL.z))})`}),0.);return mix(${V([.56, .57, .6])},${V([1.75, 1.12, .68])},pow(g,4.));}
float quantoNevoa(float D){float k=D/9400.;return clamp(1.-exp(-k*k*k*2.2-k*.55),0.,1.)*step(D,1e6)+smoothstep(7600.,9400.,D)*exp(-k*k*k*2.2-k*.55);}`;
export function ligarNevoa() {
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vNev;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\nvNev=mvPosition.xyz;\n#endif';
  C.fog_pars_fragment = `#ifdef USE_FOG\nvarying vec3 vNev;\n${NEVOA}\n#endif`; C.fog_fragment = '#ifdef USE_FOG\n{vec3 dN=(vec4(vNev,0.)*viewMatrix).xyz;gl_FragColor.rgb=mix(gl_FragColor.rgb,corNevoaTela(dN),quantoNevoa(length(vNev)));}\n#endif';
  // a névoa entra depois do tone mapping no three: a cor dela passa pela mesma conta
  C.fog_pars_fragment = C.fog_pars_fragment.replace('\n#endif', '\nvec3 corNevoaTela(vec3 d){vec3 c=corNevoa(d);\n#if defined(TONE_MAPPING)\nc=toneMapping(c);\n#endif\nreturn linearToOutputTexel(vec4(c,1.)).rgb;}\n#endif');
}
const RUIDO = `float hN(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float rN(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(hN(i),hN(i+vec2(1,0)),q.x),mix(hN(i+vec2(0,1)),hN(i+vec2(1,1)),q.x),q.y);}`;
export function chao(cor, nor, leve) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 1.55 });
  m.onBeforeCompile = s => {
    s.uniforms.tC = { value: cor }; s.uniforms.tN = { value: nor };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 bio;varying vec4 vB;varying vec3 vP,vNW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=bio;vP=(modelMatrix*vec4(position,1.)).xyz;vNW=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray;uniform sampler2DArray tC,tN;varying vec4 vB;varying vec3 vP,vNW;${RUIDO}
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
        vec3 C=vec3(0.),P=vec3(0.);float R=0.,mg=smoothstep(.35,.65,b*.6+c*.4),nv=smoothstep(55.,105.,vP.y+(b-.5)*70.+(a-.5)*14.),ve=smoothstep(.5,.66,c*.6+b*.4)*(1.-smoothstep(90.,170.,vP.y));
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
        C*=.78+.44*c;float mo=1.-smoothstep(.3,3.2,vP.y);C*=1.-.45*mo;R=mix(R,.25,mo*.7);
        gE=vec3(0.);if(vB.w>.5&&vP.y>50.){float v=abs(rN(vP.xz/34.+a*.5)-.5)+abs(rN(vP.zx/15.+9.)-.5)*.35,L=smoothstep(.075,.0,v)*smoothstep(50.,120.,vP.y)*smoothstep(.35,.6,c);gE=vec3(5.,.9,.1)*L*L;C*=1.-.7*L;}
        diffuseColor.rgb=C;gR=clamp(R,.12,1.);gN=normalize(N+P*mix(1.1,.75,longe));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;');
  };
  return m;
}
export function arvore(tex) {
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .42, side: THREE.DoubleSide, roughness: .95, metalness: 0, envMapIntensity: .55 });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
    .replace('#include <map_fragment>', '#include <map_fragment>\n{vec2 q=vMapUv*1024.,x=dFdx(q),y=dFdy(q);diffuseColor.a*=1.+.28*max(0.,.5*log2(max(dot(x,x),dot(y,y))));}'); };   // longe, a folhagem não some no mip
  return m;
}
/** Três fotos em pé cruzadas + a de cima, com normais de copa. */
export function cartoes(razao, topo) {
  const p = [], n = [], u = [], x = [], R = razao / 2, q = (P, u0, v0) => { const b = p.length / 3; P.forEach(([a, c, d], i) => { p.push(a, c, d); const N = new THREE.Vector3(a * 1.6 / razao, .35 + c * .5, d * 1.6 / razao).normalize(); n.push(N.x, N.y, N.z); u.push(u0 + (i === 1 || i === 2 ? .5 : 0), v0 + (i > 1 ? .5 : 0)); }); x.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3, c = Math.cos(a) * R, s = -Math.sin(a) * R; q([[-c, 0, -s], [c, 0, s], [c, 1, s], [-c, 1, -s]], (i % 2) * .5, i < 2 ? .5 : 0); }
  q([[-R, topo, R], [R, topo, R], [R, topo, -R], [-R, topo, -R]], .5, 0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(x); return g;
}
const EQ = 'vec2 eq(vec3 d){return vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);}';
export const ceu = tex => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: tex } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform sampler2D t;${EQ}${NEVOA}void main(){vec3 n=normalize(d);vec3 f=corNevoa(n);\n#if defined(TONE_MAPPING)\nf=toneMapping(f);\n#endif\ngl_FragColor=vec4(mix(f,texture2D(t,eq(n)).rgb,smoothstep(.005,.075,n.y)),1.);\n#include <colorspace_fragment>\n}` });
export const mar = (hdr, ondas, tempo) => new THREE.ShaderMaterial({ uniforms: { e: { value: hdr }, o: { value: ondas }, t: tempo }, vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `varying vec3 p;uniform sampler2D e,o;uniform float t;${EQ}${NEVOA}
    vec2 w(vec2 q,float s,vec2 v){return texture2D(o,q/s+v*t).xy*2.-1.;}
    void main(){vec3 V=cameraPosition-p;float D=length(V);V/=D;vec2 q=p.xz;
      vec2 g=w(q,23.,vec2(.045,.03))*.5+w(q.yx,61.,vec2(-.02,.028))*.6+w(q,210.,vec2(.006,-.01))*.7+w(q.yx+q*.3,900.,vec2(.002,.0015))*.5;
      g*=.16/(1.+D*.0011);vec3 n=normalize(vec3(g.x,1.,g.y));float c=max(dot(n,V),.0),F=.02+.98*pow(1.-c,5.)*.85;
      vec3 r=reflect(-V,n);r.y=abs(r.y)+.02;r=normalize(r);vec3 s=min(texture2D(e,eq(r)).rgb,vec3(4.));
      vec3 agua=mix(vec3(.004,.045,.075),vec3(.01,.12,.15),clamp(g.x*1.6+.45,0.,1.));
      vec3 S=${V([SOL.x, SOL.y, SOL.z])},h=normalize(V+S);float R=.16+min(D*.00003,.12),a2=R*R*R*R,nh=max(dot(n,h),0.),den=nh*nh*(a2-1.)+1.;
      vec3 k=agua+s*F+vec3(1.,.8,.55)*min(a2/(3.14159*den*den)*.035,2.5)*(.3+F);
      k=mix(k,corNevoa(-V),quantoNevoa(D));gl_FragColor=vec4(k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
