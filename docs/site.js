// Het e-mailadres komt van het formulier, zodat het niet leesbaar in de broncode staat.
fetch('https://formulier.jokken.be/adres').then(r => r.json()).then(({ mail }) => {
  if (!mail) return;
  for (const a of document.querySelectorAll('a[data-mail]')) { a.href = 'mailto:' + mail; a.textContent = mail; }
  for (const p of document.querySelectorAll('[data-metmail]')) p.hidden = false;
}).catch(() => {});

if (document.getElementById('formulier')) {
  const uitslag = document.getElementById('uitslag');
  const regels = [...document.querySelectorAll('.bon button')];
  const tekst = {
    ok: 'Deze regel klopt. Kijk nog eens verder.',
    gevolg: 'Bijna. Het totaal is fout, maar dat is een gevolg. De oorzaak staat in een andere regel.',
    fout: 'Gevonden! De korting wordt opgeteld in plaats van afgetrokken. De klant betaalt € 42,40, maar dat moet € 35,60 zijn. Zo’n fout zoek, beschrijf en hertest ik.'
  };
  for (const r of regels) r.addEventListener('click', () => {
    const soort = r.dataset.r;
    r.classList.add(soort === 'fout' ? 'raak' : 'gezien');
    uitslag.textContent = tekst[soort];
  });

  const form = document.getElementById('formulier');
  const status = document.getElementById('status');
  const knop = document.getElementById('verstuur');
  const toon = (klasse, t) => { status.className = klasse; status.textContent = t; };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    knop.disabled = true;
    toon('', 'Bezig met versturen…');
    try {
      const antwoord = await fetch(form.action, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      });
      const uit = await antwoord.json();
      if (!antwoord.ok) throw new Error(uit.fout);
      form.reset();
      toon('goed', 'Bedankt, uw bericht is verstuurd. Ik antwoord u per e-mail.');
    } catch (err) {
      const eigen = err instanceof TypeError || err instanceof SyntaxError ? '' : err.message;
      toon('slecht', eigen || 'Versturen is niet gelukt. Probeer het later opnieuw; uw tekst staat nog in het formulier.');
    } finally {
      knop.disabled = false;
    }
  });
}
