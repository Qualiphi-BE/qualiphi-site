// Contactformulier van qualiphi.be. Draait op formulier.jokken.be, zodat aan het domein qualiphi.be niets hoeft te veranderen.
// Het contactadres staat niet in de code: het komt uit de instelling CONTACT_MAIL (Cloudflare-secret).
const ONDERWERPEN = ['Softwaretesting', 'Audit van het testproces', 'Website of webtoepassing', 'Jokken.be', 'Iets anders'];
const HERKOMST = ['https://qualiphi.be', 'https://www.qualiphi.be', 'http://qualiphi.be', 'http://www.qualiphi.be'];

export default {
  async fetch(request, env) {
    const pad = new URL(request.url).pathname;
    const origin = request.headers.get('origin');
    const bekend = HERKOMST.includes(origin);
    let res;
    if (request.method === 'OPTIONS') res = new Response(null, { status: bekend ? 204 : 403 });
    else if (pad !== '/contact') res = Response.redirect('https://qualiphi.be/', 302);
    else if (request.method !== 'POST') res = new Response('Alleen POST', { status: 405, headers: { allow: 'POST' } });
    else res = await contact(request, env, bekend);

    const uit = new Response(res.body, res);
    uit.headers.set('vary', 'Origin');
    uit.headers.set('x-content-type-options', 'nosniff');
    uit.headers.set('x-robots-tag', 'noindex');
    if (bekend) {
      uit.headers.set('access-control-allow-origin', origin);
      uit.headers.set('access-control-allow-methods', 'POST');
      uit.headers.set('access-control-allow-headers', 'content-type');
      uit.headers.set('access-control-max-age', '86400');
    }
    return uit;
  }
};

async function contact(request, env, bekend) {
  const isJson = (request.headers.get('content-type') || '').includes('application/json');
  const antwoord = (code, tekst, veld) => isJson
    ? Response.json(code === 200 ? { ok: true } : { fout: tekst, veld }, { status: code })
    : new Response(`<!doctype html><html lang="nl-BE"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Contact | QualiPhi</title><style>body{margin:0;padding:10vh 6vw;background:#00394a;color:#fdf3d3;font:18px/1.6 system-ui,sans-serif}h1{font-family:Georgia,serif;font-weight:500}a{color:inherit}</style><h1>${code === 200 ? 'Bedankt' : 'Niet verstuurd'}</h1><p>${tekst}</p><p><a href="https://qualiphi.be/">Terug naar qualiphi.be</a></p></html>`,
      { status: code, headers: { 'content-type': 'text/html; charset=utf-8' } });

  if (!bekend) return antwoord(403, 'Dit formulier werkt alleen vanaf qualiphi.be.');
  if (Number(request.headers.get('content-length')) > 40000) return antwoord(413, 'Uw bericht is te lang.');

  let ruw;
  try {
    ruw = isJson ? await request.json() : Object.fromEntries(await request.formData());
  } catch {
    return antwoord(400, 'Het formulier kon niet gelezen worden.');
  }
  const veld = n => typeof ruw?.[n] === 'string' ? ruw[n].trim() : '';
  const bedankt = 'Uw bericht is verstuurd. Ik antwoord u per e-mail.';
  if (veld('website')) return antwoord(200, bedankt); // lokveld: alleen robots vullen dit in

  const naam = veld('naam').replace(/\s+/g, ' ');
  const email = veld('email');
  const bericht = veld('bericht');
  const onderwerp = ONDERWERPEN.includes(veld('onderwerp')) ? veld('onderwerp') : 'Iets anders';
  if (!naam || naam.length > 100) return antwoord(400, 'Vul uw naam in.', 'naam');
  if (email.length > 200 || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) return antwoord(400, 'Vul een volledig e-mailadres in, zoals naam@voorbeeld.be.', 'email');
  if (!bericht || bericht.length > 5000) return antwoord(400, 'Schrijf een bericht van hoogstens 5000 tekens.', 'bericht');

  const { success } = await env.LIMIET.limit({ key: request.headers.get('cf-connecting-ip') || 'onbekend' });
  if (!success) return antwoord(429, 'U hebt net al enkele berichten verstuurd. Wacht een minuut en probeer opnieuw.');

  try {
    if (!env.CONTACT_MAIL) throw new Error('CONTACT_MAIL is niet ingesteld');
    await env.EMAIL.send({
      from: { email: `website@${env.AFZENDER_DOMEIN}`, name: 'Website QualiPhi' },
      to: env.CONTACT_MAIL,
      replyTo: email,
      subject: `${onderwerp}: bericht van ${naam}`,
      text: `Naam: ${naam}\nE-mail: ${email}\nOnderwerp: ${onderwerp}\n\n${bericht}\n`
    });
  } catch (e) {
    console.error('Mail niet verstuurd', e?.code, e?.message);
    return antwoord(502, 'Versturen is niet gelukt. Probeer het later opnieuw' + (env.CONTACT_MAIL ? ` of mail naar ${env.CONTACT_MAIL}.` : '.'));
  }
  return antwoord(200, bedankt);
}
