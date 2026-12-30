// Ondas de Gerstner (GPU Gems 1, cap. 1): cada ponto da água anda em círculo, então a crista afina e o vale alarga.
// [direção x, z, comprimento (m), amplitude (m), inclinação 0–1]. A mesma lista vale para o mar, os barcos e os testes. Puro.
export const ONDAS = [[-.42, .91, 92, .52, .55], [.18, .98, 57, .34, .6], [-.77, .64, 34, .2, .7], [.52, .85, 21, .125, .75], [-.12, .99, 13.7, .08, .8], [.83, .56, 8.6, .05, .8], [-.9, .43, 5.3, .03, .8]];
const n = ONDAS.length, f = x => x.toFixed(4);
/** Altura da água (aproximação sem o deslocamento lateral). */
export function alturaOnda(x, z, t) { let h = 0; for (const [a, b, l, A] of ONDAS) { const k = 2 * Math.PI / l, m = Math.hypot(a, b); h += A * Math.sin(k * (a * x + b * z) / m - Math.sqrt(9.81 * k) * t); } return h; }
/** onda(p, t, esp, G, J): deslocamento; esp = tamanho do triângulo ali (onda menor que ele some), G = inclinação, J = aperto da crista (< 1 = espuma). */
export const ONDA_GLSL = `const vec4 OD[${n}]=vec4[${n}](${ONDAS.map(([a, b, l, A]) => { const m = Math.hypot(a, b); return `vec4(${f(a / m)},${f(b / m)},${f(2 * Math.PI / l)},${f(A)})`; }).join(',')});
const float OQ[${n}]=float[${n}](${ONDAS.map(o => f(o[4])).join(',')});
vec3 onda(vec2 p,float t,float esp,out vec2 G,out float J){vec3 o=vec3(0.);G=vec2(0.);J=1.;
  for(int i=0;i<${n};i++){vec4 w=OD[i];float k=w.z,A=w.w*(1.-smoothstep(.18,.45,esp*k/6.2832));if(A<=0.)continue;float a=k*dot(w.xy,p)-sqrt(9.81*k)*t,s=sin(a),c=cos(a),Q=OQ[i]/(k*w.w*${n}.);
    o+=vec3(Q*A*w.x*c,A*s,Q*A*w.y*c);G+=w.xy*k*A*c;J-=Q*k*A*s;}return o;}`;
/** Faz o barco subir, descer e inclinar com a água. */
export function boiar(mat, tempo) {
  mat.onBeforeCompile = s => { s.uniforms.tOnda = tempo; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float tOnda;${ONDA_GLSL}`)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n{mat4 W=modelMatrix*instanceMatrix;vec2 c=W[3].xz,G;float J,k=length(W[1].xyz);vec3 o=onda(c,tOnda,k*.5,G,J);vec2 d=(W*vec4(position,0.)).xz;transformed.y+=(o.y+dot(d,G)*.8)/k;}'); };
  return mat;
}
