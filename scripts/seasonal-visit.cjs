const {esc} = require('./seo-common.cjs');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({console});
for (const file of ['data.js','additional-spots.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),context,{filename:file});
}
const event = vm.runInContext('ilhabelaSeasonalVisit',context);

function notice(id,lang) {
  if (id !== event.spotId) return '';
  const copy = event.copy[lang];
  if (!copy) throw new Error('Missing seasonal notice in '+lang);
  const until = Date.parse(event.expiresAt);
  if (!Number.isFinite(until)) throw new Error('Invalid seasonal expiry for '+id);
  return `<section class="card" data-seasonal-visit><h2>${esc(event.title)}</h2><p>${esc(copy[0])}</p><p><a href="${esc(event.url)}">${esc(copy[1])}</a></p></section><script>if(Date.now()>=${until})document.currentScript.previousElementSibling.hidden=true;</script>`;
};

module.exports = {id:event.spotId,notice};
