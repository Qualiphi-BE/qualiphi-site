// Zet een vingerafdruk achter style.css en site.js in elke pagina, zodat browsers na een wijziging nooit een oude versie gebruiken.
// Uitvoeren na elke wijziging aan die bestanden: npm run versie (npm test controleert het).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const map = new URL('./docs/', import.meta.url);
export const metVersies = html => html.replace(/"\/(style\.css|site\.js)(\?v=\w*)?"/g, (_, f) =>
  `"/${f}?v=${createHash('sha256').update(readFileSync(new URL(f, map))).digest('hex').slice(0, 10)}"`);
export const paginas = readdirSync(map).filter(f => f.endsWith('.html')).map(f => new URL(f, map));
if (process.argv[2] === 'schrijf') for (const p of paginas) writeFileSync(p, metVersies(readFileSync(p, 'utf8')));
