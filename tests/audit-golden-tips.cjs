const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '..');
const BASE = 'f66a6fbcce8cbeb4b09400604ce7e41e274c55f2';
const files = ['data.js', 'additional-spots.js', 'translations.js'];
const APPROVED_EDITORIAL_IDS = new Set(['cachoeira-do-gato','cachoeira-da-friagem','cachoeira-dos-tres-tombos','cachoeira-da-laje','cachoeira-da-toca','cachoeira-do-paqueta','poco-do-furado','cachoeira-do-poco-fundo','trilha-da-agua-branca','trilha-do-bonete','pico-do-baepi','pico-de-sao-sebastiao','mirante-do-coracao']);
function load(read) {
  const c = vm.createContext({ console, document: { addEventListener() {} } });
  for (const file of files) vm.runInContext(read(file), c);
  return JSON.parse(vm.runInContext('JSON.stringify({touristSpots,guidesData,translations})', c));
}
const current = load(f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
const previous = load(f => execFileSync('git', ['show', `${BASE}:${f}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 10e6 }));
const approved = load(f => execFileSync('git', ['show', '6c48fd8:' + f], {cwd:ROOT, encoding:'utf8', maxBuffer:10e6}));
// Only the thirteen explicitly reviewed attraction records may differ from the approved catalog.
// Every other attraction, all guides and the historic UI locale dictionary remain exact; skipToMain is independently validated.
// A previously published GPS correction moved Ilha das Cabras to its verified islet position.
const APPROVED_GPS_ID='santuario-ilha-das-cabras';
const oldSanctuary=approved.touristSpots.find(s=>s.id===APPROVED_GPS_ID);
const currentSanctuary=current.touristSpots.find(s=>s.id===APPROVED_GPS_ID);
assert(oldSanctuary&&currentSanctuary,'sanctuary must exist');
assert.deepEqual({...currentSanctuary,coords:oldSanctuary.coords},oldSanctuary,'sanctuary attributes except approved GPS preserved');
assert.deepEqual(currentSanctuary.coords,[-23.8294,-45.39263],'approved islet GPS must not regress');
// The only new UI locale field is the keyboard skip-link label, checked in audit-ux-20261208.
const withoutSafetyEdits = item => ({
  ...item,
  touristSpots: item.touristSpots.filter(s => !APPROVED_EDITORIAL_IDS.has(s.id) && s.id !== APPROVED_GPS_ID),
  translations: Object.fromEntries(Object.entries(item.translations).map(([lang, dictionary]) => {
    const {skipToMain, ...approvedDictionary} = dictionary;
    return [lang, approvedDictionary];
  }))
});
assert.deepEqual(current.touristSpots.map(s=>s.id),approved.touristSpots.map(s=>s.id),'all attraction ids and ordering preserved');
assert.deepEqual(withoutSafetyEdits(current), withoutSafetyEdits(approved), 'Approved catalog and UI preserved except thirteen independently audited attraction entries');
require('./audit-waterfall-safety.cjs');
require('./audit-waterfall-factual-02.cjs');
require('./audit-trails-factual-01.cjs');
require('./audit-peaks-lookouts-factual-01.cjs');
const originalEcoTips = items => items.filter(s=>!APPROVED_EDITORIAL_IDS.has(s.id)).map(s=>[s.id,...['pt','en','es','fr','he'].map(lang=>s.translations[lang].ecoTip)]);
assert.deepEqual(originalEcoTips(current.touristSpots),originalEcoTips(previous.touristSpots),'185 historic ecoTips preserved; eight waterfalls, three trails and two peaks/lookouts covered by dedicated audits');
assert.equal(current.touristSpots.length, 50);
for (const spot of current.touristSpots) for (const lang of ['pt','en','es','fr','he']) {
  assert.equal(typeof spot.translations[lang].ecoTip, 'string');
  assert(spot.translations[lang].ecoTip.trim());
}
const app=fs.readFileSync(path.join(ROOT,'app.js'),'utf8');
assert(!app.includes('bg-amber-50 border border-amber-200 space-y-1'),'Removed global repellent warning must not return');
// Only the shared, explicitly tested visual shell may differ in historic
// attraction pages. All editorial markup and image attributions remain frozen.
const withoutEditorialShell = html => html
  .replace('<link rel="stylesheet" href="/editorial-ui.css?v=1"></head>', '</head>')
  .replace('<body class="editorial-shell">', '<body>');
for (const id of current.touristSpots.map(s => s.id)) {
  const file = `lugares/${id}/index.html`;
  const old = execFileSync('git', ['show', `6c48fd8:${file}`], { cwd: ROOT });
  if (!APPROVED_EDITORIAL_IDS.has(id) && id!==APPROVED_GPS_ID) assert.equal(require('../scripts/seo-common.cjs').metadata(withoutEditorialShell(fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n')), '/'+file.replace('index.html','')), require('../scripts/seo-common.cjs').metadata(old.toString().replace(/\r\n/g, '\n'), '/'+file.replace('index.html','')), `${id}: static editorial page unchanged apart from approved styling`);
}
console.log('Golden tips OK: 185 historic ecoTips and 36 original attraction pages unchanged; one approved GPS relocation preserved; 13 editorial attractions protected by dedicated audits.');
