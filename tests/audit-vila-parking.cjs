const assert = require('node:assert/strict');
const fs = require('node:fs');
const notice = require('../scripts/vila-parking-notice.cjs');

const id = 'centro-historico-vila';
const source = 'https://www.ilhabela.sp.gov.br/portal/noticias/0/3/18654/prefeitura-de-ilhabela-define-regras-da-zona-verde-azul-para-a-temporada-20262027';
const marker = 'data-vila-parking-season="2026-2027"';
for (const lang of ['pt', 'en', 'es', 'fr', 'he']) {
  const file = (lang === 'pt' ? '' : lang + '/') + 'lugares/' + id + '/index.html';
  const html = fs.readFileSync('public/' + file, 'utf8');
  const before = fs.readFileSync(file, 'utf8');
  const copy = notice(id, lang);
  assert.equal(html.split(marker).length, 2, lang + ': exactly one seasonal note');
  assert(copy.includes(source), lang + ': municipal reference missing');
  assert.match(copy, /2026.*2027.*4/);
  const accessSection = [...html.matchAll(/<section class="card">[\s\S]*?<\/section>/g)][1];
  assert(accessSection?.[0].includes(copy), lang + ': notice must appear in the access section');
  assert.equal(html.replace(copy, ''), before, lang + ': all other attraction content is preserved');
}
assert.equal(notice('praia-do-curral', 'pt'), '');
console.log('Vila seasonal parking: approved access content preserved in all five languages.');
