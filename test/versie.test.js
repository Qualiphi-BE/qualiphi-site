import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { metVersies, paginas } from '../versie.js';
for (const p of paginas) test('juiste versies in ' + p.pathname.split('/').pop(), () => {
  const html = readFileSync(p, 'utf8');
  assert.equal(html, metVersies(html), 'voer npm run versie uit');
});
