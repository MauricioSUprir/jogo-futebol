// Moderação de texto: nomes e chat livre. Lista curta de raízes ofensivas (pt/en/es) + dados pessoais (link, e-mail, telefone).
// Não substitui moderação humana: é a primeira barreira; as denúncias guardam o contexto para revisão.
const RAIZES = ['caralh', 'porra', 'buceta', 'boceta', 'cuzao', 'cuzinho', 'foder', 'fodase', 'fodido', 'fudid', 'fuder', 'arrombad', 'piranha', 'putari', 'putinha', 'filhodaput', 'filhadaput', 'vagabund', 'retardad', 'macaco', 'crioulo', 'estupr', 'pedofil', 'nazist', 'hitler', 'punhet', 'boquet', 'xoxota', 'piroca', 'sematar', 'sematem', 'fuck', 'shit', 'bitch', 'cunt', 'nigger', 'nigga', 'faggot', 'retard', 'whore', 'slut', 'rapist', 'pussy', 'dickhead', 'kysnow', 'mierda', 'pendej', 'cabron', 'maricon', 'chinga', 'verga', 'conio', 'gilipoll', 'hijodeput'];
const INTEIRAS = new Set(['puta', 'puto', 'putas', 'putos', 'cu', 'pnc', 'viado', 'viados', 'viadinho', 'fdp', 'vsf', 'vtnc', 'tnc', 'krl', 'pqp', 'kys', 'sexo', 'nude', 'nudes', 'porn', 'porno', 'dick', 'cock', 'ass', 'rape', 'nazi', 'pau', 'pika', 'gore', 'punheta', 'bicha', 'whore', 'joder', 'culo', 'zorra']);
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i', '+': 't' };
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[013457@$!+]/g, (c) => LEET[c] || c);
const INTEIRAS_JUNTAS = (w) => INTEIRAS.has(w) || INTEIRAS.has(w.replace(/(.)\1+/g, '$1'));
export function ofensivo(s) {
  // cada palavra sozinha, mais as letras soltas coladas ("p u t a"); colar palavras inteiras daria falso alarme ("por razão")
  const ps = norm(s).split(/\s+/).map((w) => w.replace(/[^a-z]/g, '')).filter(Boolean), soltas = []; let k = '';
  for (const w of [...ps, '  ']) if (w.length === 1) k += w; else { if (k.length > 2) soltas.push(k); k = ''; }
  return [...ps, ...soltas, ...norm(s).split(/[^a-z]+/)].some((w) => {
    if (!w) return false; const um = w.replace(/(.)\1+/g, '$1');
    return INTEIRAS_JUNTAS(w) || RAIZES.some((r) => w.includes(r) || (r.length > 3 && um.includes(r.replace(/(.)\1+/g, '$1')) && um !== w));
  });
}
const PESSOAL = [/https?:\/\/\S+/gi, /\bwww\.\S+/gi, /\b[a-z0-9-]+\.(com|net|org|br|gg|io|me|tv|xyz)(\/\S*)?\b/gi, /[\w.+-]+@[\w-]+\.\w+/g, /(?:\+?\d[\s().-]*){8,}/g];
export function limpaTexto(s, max = 140) {
  let t = String(s ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
  for (const r of PESSOAL) t = t.replace(r, '***');
  if (!t) return '';
  if (!ofensivo(t)) return t;
  const m = t.split(' ').map((w) => (ofensivo(w) ? '*'.repeat(Math.max(3, w.length)) : w)).join(' ');
  return ofensivo(m) ? '***' : m; // ofensa espalhada por várias palavras: some tudo
}
export function limpaNome(s) {
  const t = String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N} _.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
  if (t.length < 2 || ofensivo(t) || /^(bot|admin|moderador|infiltrated)\b/i.test(t)) return null;
  return t;
}
