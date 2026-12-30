// Monta a versão só com robôs para um site sem servidor (GitHub Pages). Uso: node publicar-estatico.mjs <pasta> </base/>
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const [dest, base = '/infiltrated/'] = process.argv.slice(2), raiz = path.dirname(fileURLToPath(import.meta.url));
if (!dest || !/^\/.*\/$/.test(base)) { console.error('uso: node publicar-estatico.mjs <pasta> </base/>'); process.exit(1); }
fs.mkdirSync(dest, { recursive: true }); fs.cpSync(path.join(raiz, 'client'), dest, { recursive: true }); fs.cpSync(path.join(raiz, 'shared'), path.join(dest, 'shared'), { recursive: true });
const troca = (s, de, por) => { if (!s.includes(de)) throw new Error('não achei: ' + de); return s.replaceAll(de, por); };
for (const f of fs.readdirSync(dest, { recursive: true })) {
  if (!/\.(js|css|html|webmanifest)$/.test(f)) continue; const p = path.join(dest, f); let s = fs.readFileSync(p, 'utf8').replace(/(['"`(])\/(js|shared|fonts|icone|manifest|estilo|sw)(?=[/.-])/g, `$1${base}$2`);
  if (f === 'index.html') s = troca(s, '<head>', '<head>\n<meta name="infiltrated" content="sem-servidor">');
  if (f === 'sw.js') s = troca(troca(s, "['/',", `['${base}',`), "? '/' :", `? '${base}' :`);
  if (f.endsWith('.webmanifest')) s = troca(s, '"/"', `"${base}"`);
  if (f === path.join('js', 'app.js')) s = troca(s, "null, '', '/'", `null, '', '${base}'`);
  fs.writeFileSync(p, s);
}
