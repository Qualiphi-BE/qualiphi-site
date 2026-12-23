import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { paginas } from '../versie.js';
const docs = new URL('../docs/', import.meta.url);
for (const p of paginas) {
  const html = readFileSync(p, 'utf8'), naam = p.pathname.split('/').pop();
  test(naam + ': interne links en bestanden bestaan', () => {
    for (const [, u] of html.matchAll(/(?:href|src)="(\/[^"]*|#[^"]*)"/g)) {
      const [pad, anker] = u.split('?')[0].split('#');
      const bestand = pad === '' ? naam : pad === '/' ? 'index.html' : pad.slice(1);
      assert.ok(existsSync(new URL(bestand, docs)), u);
      if (anker) assert.match(readFileSync(new URL(bestand, docs), 'utf8'), new RegExp(`id="${anker}"`), u);
    }
  });
  test(naam + ': geen dubbele id, elke afbeelding heeft een beschrijving', () => {
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length);
    for (const [img] of html.matchAll(/<img [^>]*>/g)) assert.match(img, /alt="[^"]+"/);
  });
}
test('onderwerpen in de keuzelijst zijn gekend door het formulier', () => {
  const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
  for (const [, o] of readFileSync(new URL('index.html', docs), 'utf8').matchAll(/<option>([^<]+)</g)) assert.ok(worker.includes(`'${o}'`), o);
});
