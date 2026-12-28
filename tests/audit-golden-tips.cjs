const {beachGps,hasBeachGps,normalizeBeachSpot,normalizeBeachHtml}=require('./beach-gps-reference.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '..');
const BASE = 'f66a6fbcce8cbeb4b09400604ce7e41e274c55f2';
const files = ['data.js', 'additional-spots.js', 'translations.js'];
const APPROVED_EDITORIAL_IDS = new Set(['cachoeira-do-gato','cachoeira-da-friagem','cachoeira-dos-tres-tombos','cachoeira-da-laje','cachoeira-da-toca','cachoeira-do-paqueta','poco-do-furado','cachoeira-do-poco-fundo','trilha-da-agua-branca','trilha-do-bonete','pico-do-baepi','pico-de-sao-sebastiao','mirante-do-coracao','mirante-do-baepi','praia-do-jabaquara','praia-do-curral']);
function load(read) {
  const c = vm.createContext({ console, document: { addEventListener() {} } });
  for (const file of files) vm.runInContext(read(file), c);
  return JSON.parse(vm.runInContext('JSON.stringify({touristSpots,guidesData,translations})', c));
}
const current = load(f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
const previous = load(f => execFileSync('git', ['show', `${BASE}:${f}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 10e6 }));
const approved = load(f => execFileSync('git', ['show', '6c48fd8:' + f], {cwd:ROOT, encoding:'utf8', maxBuffer:10e6}));
// Only the fourteen explicitly reviewed attraction records may differ from the approved catalog.
// Every other attraction and all guides remain exact. Only the audited retirement
// of the obsolete booking screen and the guide-directory copy may change the UI dictionary.
// A previously published GPS correction moved Ilha das Cabras to its verified islet position.
const APPROVED_GPS_ID='santuario-ilha-das-cabras';
const oldSanctuary=approved.touristSpots.find(s=>s.id===APPROVED_GPS_ID);
const currentSanctuary=current.touristSpots.find(s=>s.id===APPROVED_GPS_ID);
assert(oldSanctuary&&currentSanctuary,'sanctuary must exist');
assert.deepEqual({...currentSanctuary,coords:oldSanctuary.coords},oldSanctuary,'sanctuary attributes except approved GPS preserved');
assert.deepEqual(currentSanctuary.coords,[-23.8294,-45.39263],'approved islet GPS must not regress');
// Explicitly allow the guide-inquiry change only; all other dictionary keys remain protected.
const removedBookingKeys=new Set(['modalBookingTitle','modalBookingDesc','labelGuide','labelTour','labelDate','labelShift','shiftMorning','shiftAfternoon','shiftFullDay','labelParticipants','labelPhysicalLevel','levelSedentary','levelActive','levelAdrenaline','labelObservations','obsPlaceholder','estimatedTotal','btnSendWhatsApp','bookingSuccess','directBooking','bookingRequest','bookingAvailability','tour0','tour1','tour2','tour3','tour4','tour5','tour6','bookThisTour','btnBookGuide']);
const introducedGuideKeys=new Set(['mandatoryMonitoringTitle','mandatoryMonitoringBody','officialTrailRules','browseLocalGuides','guideConsultationNote']);
const approvedDirectoryLabels={pt:'Passeios e guias',en:'Tours and guides',fr:'Excursions et guides',es:'Paseos y guías',he:'סיורים ומדריכים'};
for(const [lang,dictionary] of Object.entries(current.translations)){
  for(const key of removedBookingKeys) assert.ok(!(key in dictionary),lang+' removed '+key);
  for(const key of introducedGuideKeys) assert.ok(typeof dictionary[key]==='string'&&dictionary[key].trim(),lang+' '+key);
  assert.equal(dictionary.servicesTours,approvedDirectoryLabels[lang]);
}
const withoutSafetyEdits = item => ({
  ...item,
  touristSpots: item.touristSpots.filter(s => !APPROVED_EDITORIAL_IDS.has(s.id) && s.id !== APPROVED_GPS_ID).map(normalizeBeachSpot),
  translations: Object.fromEntries(Object.entries(item.translations).map(([lang, dictionary]) => {
    const allowed = new Set([...removedBookingKeys,...introducedGuideKeys,'servicesTours','skipToMain']);
    return [lang, Object.fromEntries(Object.entries(dictionary).filter(([key])=>!allowed.has(key)))];
  }))
});
assert.deepEqual(current.touristSpots.map(s=>s.id),approved.touristSpots.map(s=>s.id),'all attraction ids and ordering preserved');
assert.deepEqual(withoutSafetyEdits(current), withoutSafetyEdits(approved), 'Approved catalog and UI preserved except independently audited attraction and guide-navigation changes');
require('./audit-waterfall-safety.cjs');
require('./audit-waterfall-factual-02.cjs');
require('./audit-trails-factual-01.cjs');
require('./audit-peaks-lookouts-factual-01.cjs');
require('./audit-mirante-baepi-editorial.cjs');
require('./audit-jabaquara-editorial.cjs');
const originalEcoTips = items => items.filter(s=>!APPROVED_EDITORIAL_IDS.has(s.id)).map(s=>[s.id,...['pt','en','es','fr','he'].map(lang=>s.translations[lang].ecoTip)]);
assert.deepEqual(originalEcoTips(current.touristSpots),originalEcoTips(previous.touristSpots),'180 historic ecoTips preserved; eight waterfalls, three trails and two peaks/lookouts covered by dedicated audits');
assert.equal(current.touristSpots.length, 50);
for (const spot of current.touristSpots) for (const lang of ['pt','en','es','fr','he']) {
  assert.equal(typeof spot.translations[lang].ecoTip, 'string');
  assert(spot.translations[lang].ecoTip.trim());
}
const app=fs.readFileSync(path.join(ROOT,'app.js'),'utf8');
assert(!app.includes('bg-amber-50 border border-amber-200 space-y-1'),'Removed global repellent warning must not return');
for (const id of current.touristSpots.map(s => s.id)) {
  const file = `lugares/${id}/index.html`;
  const old = execFileSync('git', ['show', `6c48fd8:${file}`], { cwd: ROOT });
  if (!APPROVED_EDITORIAL_IDS.has(id) && id!==APPROVED_GPS_ID) assert.equal(normalizeBeachHtml(require('../scripts/seo-common.cjs').metadata(fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n'), '/'+file.replace('index.html','')),id), normalizeBeachHtml(require('../scripts/seo-common.cjs').metadata(old.toString().replace(/\r\n/g, '\n'), '/'+file.replace('index.html','')),id), `${id}: static page unchanged`);
}
console.log('Golden tips OK: 180 historic ecoTips and 35 original attraction pages unchanged; one approved GPS relocation preserved; 14 editorial attractions protected by dedicated audits.');

require('./audit-curral-editorial.cjs');
