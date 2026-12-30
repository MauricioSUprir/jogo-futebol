// Preferências do aparelho (localStorage) e leitura simples.
const PAD = { lingua: null, musica: 0.5, efeitos: 0.8, ambiente: 0.5, texto: 1, daltonico: false, menosMov: false, menosFlash: false, minSimples: false, qualidade: 'auto', fps: false, nome: '', faixa: '', visual: null, visuais: [], token: '', conta: '', mudos: [], viuNov: '' };
export const prefs = { ...PAD };
try { Object.assign(prefs, JSON.parse(localStorage.getItem('infiltrated') || '{}')); } catch { /* sem armazenamento: segue com o padrão */ }
if (prefs.menosMov === false && matchMedia('(prefers-reduced-motion: reduce)').matches && !localStorage.getItem('infiltrated')) prefs.menosMov = prefs.menosFlash = true;
const ouv = new Set();
export function salva(o = {}) { Object.assign(prefs, o); try { localStorage.setItem('infiltrated', JSON.stringify(prefs)); } catch { /* cheio ou bloqueado */ } for (const f of ouv) f(o); }
export const aoMudar = (f) => ouv.add(f);
