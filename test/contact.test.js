import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

const goed = { naam: 'An Peeters', email: 'an@example.com', onderwerp: 'Softwaretesting', bericht: 'Hallo' };
async function stuur(data, { faalt, limiet = true, headers = {}, method = 'POST', adres = 'info@example.com', taal = '' } = {}) {
  const mails = [];
  const env = {
    AFZENDER_DOMEIN: 'formulier.jokken.be', CONTACT_MAIL: adres,
    EMAIL: { send: async m => { if (faalt) throw new Error('stuk'); mails.push(m); } },
    LIMIET: { limit: async () => ({ success: limiet }) }
  };
  const form = data instanceof URLSearchParams;
  const body = method === 'POST' ? (form ? data : JSON.stringify(data)) : undefined;
  const h = { origin: 'https://qualiphi.be', ...(form ? {} : { 'content-type': 'application/json' }), ...headers };
  const res = await worker.fetch(new Request('https://formulier.jokken.be/contact' + (taal && '?taal=' + taal), { method, body, headers: h }), env);
  return { res, mails };
}
test('geldig bericht wordt gemaild met antwoordadres', async () => {
  const { res, mails } = await stuur(goed);
  assert.equal(res.status, 200);
  assert.equal(mails[0].to, 'info@example.com');
  assert.equal(mails[0].replyTo, 'an@example.com');
  assert.match(mails[0].text, /Hallo/);
});
test('werkt zonder JavaScript', async () => {
  const { res, mails } = await stuur(new URLSearchParams(goed));
  assert.equal(res.status, 200); assert.equal(mails.length, 1);
  assert.match(await res.text(), /Bedankt/);
});
for (const [n, d] of [['lege naam', { naam: ' ' }], ['fout e-mailadres', { email: 'an@' }], ['regeleinde in e-mailadres', { email: 'an@example.com\nbcc:x@y.be' }], ['leeg bericht', { bericht: '' }], ['te lang bericht', { bericht: 'x'.repeat(5001) }], ['geen tekst', { naam: 5 }]])
  test('weigert ' + n, async () => { const { res, mails } = await stuur({ ...goed, ...d }); assert.equal(res.status, 400); assert.equal(mails.length, 0); });
test('regeleinde in naam komt niet in het onderwerp', async () => { const { mails } = await stuur({ ...goed, naam: 'An\r\nBcc: x' }); assert.doesNotMatch(mails[0].subject, /[\r\n]/); });
test('lokveld: geen mail', async () => { const { res, mails } = await stuur({ ...goed, website: 'x' }); assert.equal(res.status, 200); assert.equal(mails.length, 0); });
test('mislukte mail wordt gemeld', async () => assert.equal((await stuur(goed, { faalt: true })).res.status, 502));
test('ontbrekend contactadres wordt gemeld', async () => assert.equal((await stuur(goed, { adres: '' })).res.status, 502));
test('limiet', async () => assert.equal((await stuur(goed, { limiet: false })).res.status, 429));
test('andere herkomst geweigerd', async () => assert.equal((await stuur(goed, { headers: { origin: 'https://kwaad.example' } })).res.status, 403));
test('GET geweigerd', async () => assert.equal((await stuur(goed, { method: 'GET' })).res.status, 405));
test('browser op qualiphi.be krijgt toestemming, andere sites niet', async () => {
  const vraag = o => worker.fetch(new Request('https://formulier.jokken.be/contact', { method: 'OPTIONS', headers: { origin: o } }), {});
  const ja = await vraag('https://qualiphi.be'), nee = await vraag('https://kwaad.example');
  assert.equal(ja.status, 204); assert.equal(ja.headers.get('access-control-allow-origin'), 'https://qualiphi.be');
  assert.equal(nee.status, 403); assert.equal(nee.headers.get('access-control-allow-origin'), null);
});
test('foutmelding noemt het veld', async () => {
  const { res } = await stuur({ ...goed, email: 'an@bedrijf' });
  assert.equal((await res.json()).veld, 'email');
});
test('mislukte mail geeft het adres als alternatief', async () => {
  const { res } = await stuur(goed, { faalt: true });
  assert.match((await res.json()).fout, /info@example\.com/);
});
test('onderwerp audit komt in de mail', async () => {
  const { mails } = await stuur({ ...goed, onderwerp: 'Audit van het testproces' });
  assert.match(mails[0].subject, /^Audit van het testproces/);
});

test('Engels formulier: Engelse antwoorden, mail vermeldt de taal', async () => {
  const fout = await stuur({ ...goed, naam: '' }, { taal: 'en' });
  assert.deepEqual(await fout.res.json(), { fout: 'Please enter your name.', veld: 'naam' });
  const { res, mails } = await stuur(new URLSearchParams(goed), { taal: 'en' });
  const html = await res.text();
  assert.match(html, /Thank you/); assert.match(html, /qualiphi\.be\/en\//);
  assert.match(mails[0].text, /Taal: Engels/);
});
