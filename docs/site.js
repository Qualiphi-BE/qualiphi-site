const EN = document.documentElement.lang.startsWith('en');
const t = (nl, en) => EN ? en : nl;

// Foutzoekspel
{
  const uitslag = document.getElementById('uitslag');
  const regels = [...document.querySelectorAll('.bon button')];
  const tekst = {
    ok: t('Deze regel klopt. Kijk nog eens verder.', 'This line is correct. Keep looking.'),
    gevolg: t('Bijna. Het totaal is fout, maar dat is een gevolg. De oorzaak staat in een andere regel.', 'Almost. The total is wrong, but that is a consequence. The cause is in another line.'),
    fout: t('Gevonden! De korting wordt opgeteld in plaats van afgetrokken. De klant betaalt € 42,40, maar dat moet € 35,60 zijn. Zo’n fout zoek, beschrijf en hertest ik.', 'Found it! The discount is added instead of subtracted. The customer pays €42.40, but it should be €35.60. This is the kind of bug I find, describe and retest.')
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
  const toon = (klasse, melding) => { status.className = klasse; status.textContent = melding; };
  const meld = (veld, melding) => {
    document.getElementById('fout-' + veld.id).textContent = melding;
    if (melding) veld.setAttribute('aria-invalid', 'true'); else veld.removeAttribute('aria-invalid');
  };
  const controle = {
    naam: v => v ? '' : t('Vul uw naam in.', 'Please enter your name.'),
    email: v => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(v) ? '' : t('Vul een volledig e-mailadres in, zoals naam@voorbeeld.be.', 'Please enter a full email address, such as name@example.com.'),
    bericht: v => v ? '' : t('Schrijf een bericht.', 'Please write a message.')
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
    toon('', t('Bezig met versturen…', 'Sending…'));
    try {
      const antwoord = await fetch(form.action, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      });
      const uit = await antwoord.json();
      if (antwoord.ok) {
        form.reset();
        toon('goed', t('Bedankt, uw bericht is verstuurd. Ik antwoord u per e-mail.', 'Thank you, your message has been sent. I will reply by email.'));
      } else {
        const veld = velden.find(v => v.id === uit.veld);
        if (veld) { toon('', ''); meld(veld, uit.fout); veld.focus(); }
        else toon('slecht', uit.fout);
      }
    } catch {
      toon('slecht', t(`Versturen is niet gelukt. Uw tekst staat nog in het formulier. U kunt ook mailen naar ${mail}.`, `Your message could not be sent. Your text is still in the form. You can also email ${mail}.`));
    } finally {
      bezig = false;
      knop.removeAttribute('aria-disabled');
    }
  });
}
