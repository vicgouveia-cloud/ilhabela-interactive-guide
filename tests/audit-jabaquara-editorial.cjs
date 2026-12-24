const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const id = 'praia-do-jabaquara';
const baseline = 'eb65c65069526f36d361a725ae6e2aa795202501';
function readSpot(old) {
 const context = vm.createContext({console});
 for (const file of ['data.js', 'additional-spots.js', 'attraction-photos.js']) {
   const src = old ? execFileSync('git', ['show', baseline+':'+file], {cwd:root,encoding:'utf8',maxBuffer:10*1024*1024}) : fs.readFileSync(path.join(root,file),'utf8');
   vm.runInContext(src,context,{filename:file});
 }
 return JSON.parse(vm.runInContext('JSON.stringify(touristSpots.find(s=>s.id==="praia-do-jabaquara"))',context));
}
const old=readSpot(true), spot=readSpot(false);
function fixedFacts(s) {
 const copy=structuredClone(s);
 for(const k of ['distance','duration','access','sea','structure']) delete copy.specs[k];
 for(const tr of Object.values(copy.translations)){
   for(const k of ['description','seoTitle','ecoTip']) delete tr[k];
   for(const k of ['distance','duration','access','sea','structure']) delete tr.specs[k];
 }
 return copy;
}
assert.deepEqual(fixedFacts(spot), fixedFacts(old),'Only editorial copy changes; route, coordinates, photos and tags preserved');
const access = require('../scripts/attraction-access-copy.json')[id];
assert.equal(access.copy, spot.translations.pt.specs.access);
assert.match(access.provenance.reference,/ilhabela\.sp\.gov\.br/);
const facts={
 pt:[/22,5 km/,/8 km de estrada de terra/,/sem tração 4×4/,/estacionamentos privados/,/chuvas fortes/,/Mar aberto/],
 en:[/22\.5 km/,/8 km of unpaved road/,/without four-wheel drive/,/Private car parks/,/heavy rain/,/Open sea/],
 fr:[/22,5 km/,/8 km de piste non goudronnée/,/sans 4×4/,/parkings privés/,/fortes pluies/,/Mer ouverte/],
 es:[/22,5 km/,/8 km de camino de tierra/,/sin tracción 4×4/,/aparcamientos privados/,/lluvias fuertes/,/Mar abierto/],
 he:[/22\.5 ק״מ/,/8 ק״מ של דרך עפר/,/ללא הנעה כפולה/,/חניונים פרטיים/,/גשמים חזקים/,/ים פתוח/]
};
for (const [lang, regexes] of Object.entries(facts)) {
 const tr=spot.translations[lang];
 const prefix=lang==='pt'?'':lang+'/';
 const html=fs.readFileSync(path.join(root,prefix,'lugares',id,'index.html'),'utf8');
 assert(html.includes('<title>'+tr.seoTitle+' | Ilhabela Trip</title>'),lang+' title');
 for(const r of regexes){assert.match(tr.specs.access+' '+tr.specs.sea,r,lang+' data');assert.match(html,r,lang+' public content');}
 assert(html.includes('https://ilhabelatrip.com/'+prefix+'lugares/'+id+'/'));
 assert(html.includes('?spot='+id+'&amp;add=trip'),lang+' planner');
 assert(!html.includes('(-23.736889822090436, -45.29377785097268)'),lang+' no raw coordinates in copy');
 assert(!html.includes('18 km'),lang+' outdated distance');
}
console.log('Jabaquara: five-language editorial content, preserved routing, canonicals and planner links verified.');
