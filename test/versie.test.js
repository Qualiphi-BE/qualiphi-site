import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { metVersies, paginas } from '../versie.js';
for (const p of paginas) test('juiste versies in ' + p.pathname.split('/docs/').pop(), () => {
  const html = readFileSync(p, 'utf8');
  assert.equal(html, metVersies(html), 'voer npm run versie uit');
  const links = html.match(/<a data-mail[^>]*>[^<]*/g);
  assert.ok(links.length);
  for (const l of links) assert.match(l, /href="mailto:([^"]+@[^"]+)">\1$/, 'e-mailadres ontbreekt');
});
