// A POSE ESTENDIDA do desenho (Etapa 5.3d): as 19 juntas do anim.js + 4 pontos no fim (19 cabecaFrente, 20 cabecaCima, 21
// palmaE, 22 palmaD); NaN = o desenho de sempre. As contas e o que cada ponto é: js/pose-estendida-contas.js (sob demanda).
export const NJ0 = 19, NJX = 23, L_CABECA = 0.1, L_PALMA = 0.05;
export const JX = { cabecaFrente: 19, cabecaCima: 20, palmaE: 21, palmaD: 22 };
/** Os pontos de P (a partir da junta 19) viram NaN: o desenho de sempre. */
export function semExtras(P) { for (let i = NJ0 * 3; i < P.length; i++) P[i] = NaN; return P; }
/** P traz a orientação da cabeça? */
export function temCabeca(P) { return P.length >= NJX * 3 && P[57] === P[57] && P[60] === P[60]; }
