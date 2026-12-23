# qualiphi.be

- `docs/`: de website, gratis gehost via GitHub Pages (branch `main`, map `/docs`).
- `src/worker.js`: het contactformulier, een Cloudflare Worker op formulier.jokken.be.

**Naamservers, DNSSEC en mailrecords (MX, SPF, autodiscover voor Microsoft 365) van qualiphi.be blijven bij one.com en worden nooit aangepast voor deze website.** Alleen de webrecords (A en AAAA van qualiphi.be, en www) wijzen naar GitHub Pages.

- `npm test`: het contactformulier testen
- `npm run versie`: uitvoeren na elke wijziging aan `style.css` of `site.js`, zodat browsers geen oude versie tonen. Een nieuw contactadres in de pagina's zetten: `CONTACT_MAIL=... npm run versie`
- `npm run deploy`: het contactformulier publiceren

Het formulier mailt via Cloudflare Email Service naar het adres in het secret `CONTACT_MAIL`. Dat adres moet in Cloudflare bevestigd zijn als bestemmingsadres, en `formulier.jokken.be` moet er als afzenderdomein ingesteld zijn.

## Talen
Nederlands staat in `docs/`, Engels in `docs/en/`. Pas teksten altijd in beide aan; `npm test` controleert of de opbouw gelijk blijft. De meldingen van het formulier staan in beide talen in `docs/site.js` en `src/worker.js`.
