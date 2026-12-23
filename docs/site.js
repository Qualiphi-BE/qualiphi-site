// Foutzoekspel
{
  const uitslag = document.getElementById('uitslag');
  const regels = [...document.querySelectorAll('.bon button')];
  const tekst = {
    ok: 'Deze regel klopt. Kijk nog eens verder.',
    gevolg: 'Bijna. Het totaal is fout, maar dat is een gevolg. De oorzaak staat in een andere regel.',
    fout: 'Gevonden! De korting wordt opgeteld in plaats van afgetrokken. De klant betaalt € 42,40, maar dat moet € 35,60 zijn. Zo’n fout zoek, beschrijf en hertest ik.'
  };
  let gevonden = false;
  for (const r of regels) r.addEventListener('click', () => {
    if (gevonden) return;
    const soort = r.dataset.r;
    gevonden = soort === 'fout';
    r.classList.add(gevonden ? 'raak' : 'gezien');
    uitslag.textContent = tekst[soort];
    if (gevonden) for (const x of regels) x.setAttribute('aria-disabled', 'true');
  });
}

// Contactformulier
{
  const form = document.getElementById('formulier');
  const status = document.getElementById('status');
  const knop = document.getElementById('verstuur');
  const velden = ['naam', 'email', 'bericht'].map(id => document.getElementById(id));
  const mail = document.querySelector('a[data-mail]').textContent;
  let bezig = false;
  const toon = (klasse, t) => { status.className = klasse; status.textContent = t; };
  const meld = (veld, t) => {
    document.getElementById('fout-' + veld.id).textContent = t;
    if (t) veld.setAttribute('aria-invalid', 'true'); else veld.removeAttribute('aria-invalid');
  };
  const controle = {
    naam: v => v ? '' : 'Vul uw naam in.',
    email: v => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(v) ? '' : 'Vul een volledig e-mailadres in, zoals naam@voorbeeld.be.',
    bericht: v => v ? '' : 'Schrijf een bericht.'
  };
  form.noValidate = true;
  for (const veld of velden) veld.addEventListener('input', () => {
    if (veld.hasAttribute('aria-invalid')) meld(veld, controle[veld.id](veld.value.trim()));
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (bezig) return;
    toon('', '');
    for (const veld of velden) meld(veld, controle[veld.id](veld.value.trim()));
    const eerste = velden.find(v => v.hasAttribute('aria-invalid'));
    if (eerste) return eerste.focus();

    bezig = true;
    knop.setAttribute('aria-disabled', 'true');
    toon('', 'Bezig met versturen…');
    try {
      const antwoord = await fetch(form.action, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      });
      const uit = await antwoord.json();
      if (antwoord.ok) {
        form.reset();
        toon('goed', 'Bedankt, uw bericht is verstuurd. Ik antwoord u per e-mail.');
      } else {
        const veld = velden.find(v => v.id === uit.veld);
        if (veld) { toon('', ''); meld(veld, uit.fout); veld.focus(); }
        else toon('slecht', uit.fout);
      }
    } catch {
      toon('slecht', `Versturen is niet gelukt. Uw tekst staat nog in het formulier. U kunt ook mailen naar ${mail}.`);
    } finally {
      bezig = false;
      knop.removeAttribute('aria-disabled');
    }
  });
}
