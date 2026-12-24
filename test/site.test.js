import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { paginas } from '../versie.js';
const docs = new URL('../docs/', import.meta.url);
for (const p of paginas) {
  const html = readFileSync(p, 'utf8'), naam = p.pathname.split('/docs/').pop();
  test(naam + ': interne links en bestanden bestaan', () => {
    for (const [, u] of html.matchAll(/(?:href|src)="(\/[^"]*|#[^"]*)"/g)) {
      const [pad, anker] = u.split('?')[0].split('#');
      const bestand = pad === '' ? naam : pad.slice(1) + (pad.endsWith('/') ? 'index.html' : '');
      assert.ok(existsSync(new URL(bestand, docs)), u);
      if (anker) assert.match(readFileSync(new URL(bestand, docs), 'utf8'), new RegExp(`id="${anker}"`), u);
    }
  });
  test(naam + ': geen dubbele id, elke afbeelding heeft een beschrijving', () => {
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length);
    for (const [img] of html.matchAll(/<img [^>]*>/g)) assert.match(img, img.includes('/klanten/hziv') ? /alt=""/ : /alt="[^"]+"/); // bij HZIV staat de naam als tekst naast het logo
  });
}
test('onderwerpen in de keuzelijsten zijn gekend door het formulier', () => {
  const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
  for (const f of ['index.html', 'en/index.html']) {
    const opties = [...readFileSync(new URL(f, docs), 'utf8').matchAll(/<option value="([^"]+)"/g)];
    assert.equal(opties.length, 5);
    for (const [, o] of opties) assert.ok(worker.includes(`'${o}'`), o);
  }
});
for (const f of ['index.html', 'privacy.html']) test(f + ': Nederlands en Engels hebben dezelfde opbouw en verwijzen naar elkaar', () => {
  const [nl, en] = [f, 'en/' + f].map(p => readFileSync(new URL(p, docs), 'utf8'));
  const opbouw = h => [...h.slice(h.indexOf('<body>')).matchAll(/<(\w+)(?:[^>]*? id="([^"]+)")?/g)].map(m => m[1] + '#' + (m[2] || ''));
  assert.deepEqual(opbouw(en), opbouw(nl));
  const alternatief = h => h.match(/<link rel="alternate"[^>]*>/g).join();
  assert.equal(alternatief(en), alternatief(nl));
  assert.match(nl, /<html lang="nl-BE">/); assert.match(en, /<html lang="en-GB">/);
});
