const assert = require('node:assert/strict');
const fs = require('node:fs');
const visitorNotices=require('../scripts/visitor-notices.cjs');
const notice = require('../scripts/vila-parking-notice.cjs');
const south = require('../scripts/south-parking-notice.cjs');

const id = 'centro-historico-vila';
const source = 'https://www.ilhabela.sp.gov.br/portal/noticias/0/3/18734/ilhabela-regulamenta-estacionamento-rotativo-zona-verde-azul-para-a-temporada-20262027/';
const terms = {
  "pt": [
    "24 de dezembro",
    "R$ 5 por hora"
  ],
  "en": [
    "December 24",
    "R$ 5 per hour"
  ],
  "es": [
    "24 de diciembre",
    "R$ 5 por hora"
  ],
  "fr": [
    "24 décembre",
    "R$ 5 par heure"
  ],
  "he": [
    "24 בדצמבר",
    "5 ריאל לשעה"
  ]
};
const marker = 'data-vila-parking-season="2026-2027"';
for (const lang of ['pt', 'en', 'es', 'fr', 'he']) {
  const file = (lang === 'pt' ? '' : lang + '/') + 'lugares/' + id + '/index.html';
  const html = fs.readFileSync('public/' + file, 'utf8');
  const before = fs.readFileSync(file, 'utf8');
  const copy = notice(id, lang);
  assert.equal(html.split(marker).length, 2, lang + ': exactly one seasonal note');
  assert(copy.includes(source), lang + ': municipal reference missing');
  for (const term of terms[lang]) assert(copy.includes(term), lang + ': missing updated detail: ' + term);
  assert.match(copy, /2026.*2027.*4/);
  const accessSection = [...html.matchAll(/<section class="card">[\s\S]*?<\/section>/g)][1];
  assert(accessSection?.[0].includes(copy), lang + ': notice must appear in the access section');
  assert.equal(html.replace(copy, '').replace(visitorNotices.forRoute('/'+file.replace('index.html','')),''), before, lang + ': all other attraction content is preserved');
  for (const days of [2, 3]) {
    const prefix = lang === 'pt' ? '' : lang + '/';
    const itinerary = prefix + 'roteiros/' + days + '-dias/index.html';
    const page = fs.readFileSync('public/' + itinerary, 'utf8');
    const original = fs.readFileSync(itinerary, 'utf8');
    assert.equal(page.split(marker).length, 2, itinerary + ': exactly one seasonal note');
    const card = [...page.matchAll(/<article(?:\s[^>]*)?>[\s\S]*?<\/article>/g)]
      .find(entry => entry[0].includes('href="/' + prefix + 'lugares/' + id + '/"'));
    assert(card?.[0].includes('</p>' + copy), itinerary + ': show the notice inside the Vila card');
    assert.equal(page.replace(copy, '').replaceAll(south.notice('mirante-do-piuva', lang), ''), original, itinerary + ': preserve the entire rest of the itinerary');
  }
}
assert.equal(notice('praia-do-curral', 'pt'), '');
console.log('Vila seasonal parking: attraction and both itineraries verified in all five languages.');
