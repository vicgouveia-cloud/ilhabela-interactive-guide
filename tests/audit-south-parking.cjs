const assert = require('node:assert/strict');
const fs = require('node:fs');
const visitorNotices=require('../scripts/visitor-notices.cjs');
const south = require('../scripts/south-parking-notice.cjs');
const vila = require('../scripts/vila-parking-notice.cjs');
const marker = 'data-south-parking-season="2026-2027"';
const source = 'https://www.ilhabela.sp.gov.br/portal/noticias/0/3/18734/';
const terms = {
  pt: ['24/12/2026', '10/02/2027', '10h às 17h', 'R$ 5 por hora', '15 minutos', '5 horas', 'público sinalizado'],
  en: ['December 24, 2026', 'February 10, 2027', '10 a.m. to 5 p.m.', 'R$ 5 per hour', '15 minutes', '5-hour', 'marked public'],
  es: ['24 de diciembre de 2026', '10 de febrero de 2027', '10:00 a 17:00', 'R$ 5 por hora', '15 minutos', '5 horas', 'público señalizado'],
  fr: ['24 décembre 2026', '10 février 2027', '10 h à 17 h', 'R$ 5 par heure', '15 minutes', '5 heures', 'public signalé'],
  he: ['24 בדצמבר 2026', '10 בפברואר 2027', '10:00 עד 17:00', '5 ריאל לשעה', '15 דקות', '5 שעות', 'הציבורי המסומן'],
};
function read(file) { return fs.readFileSync(file,'utf8'); }
for (const [lang, expected] of Object.entries(terms)) {
  const prefix=lang==='pt'?'':lang+'/';
  const notice=south.notice('mirante-do-piuva',lang);
  assert(notice.includes(source));
  for(const term of expected) assert(notice.includes(term),lang+' '+term);
  for(const id of south.ids) {
    const file=prefix+'lugares/'+id+'/index.html';
    const html=read('public/'+file);
    const access=[...html.matchAll(/<section class="card">[\s\S]*?<\/section>/g)][1];
    assert.equal(html.split(marker).length,2,file);
    assert(access?.[0].includes(notice),file+' access');
    assert.equal(html.replace(notice,'').replace(visitorNotices.forRoute('/'+prefix+'lugares/'+id+'/'),''),read(file),file);
    assert(!html.includes('data-vila-parking-season'),file);
  }
  for(const days of [2,3]) {
    const file=prefix+'roteiros/'+days+'-dias/index.html';
    const html=read('public/'+file);
    const cards=[...html.matchAll(/<article(?:\s[^>]*)?>[\s\S]*?<\/article>/g)];
    for(const id of ['mirante-do-piuva','praia-da-feiticeira']) {
      const found=cards.filter(card=>card[0].includes('href="/'+prefix+'lugares/'+id+'/"'));
      assert.equal(found.length,1,file+' '+id);
      assert(found[0][0].includes('</p>'+notice),file+' '+id);
    }
    assert.equal(html.split(marker).length,3,file);
    assert.equal(html.replaceAll(notice,'').replace(vila('centro-historico-vila',lang),''),read(file),file);
  }
  assert(!read('public/'+prefix+'lugares/praia-do-curral/index.html').includes(marker));
}
console.log('South summer parking: four attractions and both itinerary routes verified in all five languages.');
