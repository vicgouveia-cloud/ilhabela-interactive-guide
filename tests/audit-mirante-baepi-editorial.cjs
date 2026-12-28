const {normalizeAccessRecord,normalizeAccessHtml}=require('./access-copy-reference.cjs');
const {beachGps,hasBeachGps,normalizeBeachSpot,normalizeBeachHtml}=require('./beach-gps-reference.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const ROOT=path.resolve(__dirname,'..');
const BASE='3116372f1fcb194e89c0a28494b4ba2b5174522b';
const ID='mirante-do-baepi';
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const old=f=>execFileSync('git',['show',BASE+':'+f],{cwd:ROOT,encoding:'utf8',maxBuffer:15e6});
function load(reader){
  const c=vm.createContext({console});
  for(const f of ['data.js','additional-spots.js','attraction-photos.js'])vm.runInContext(reader(f),c);
  return JSON.parse(vm.runInContext('JSON.stringify(touristSpots)',c));
}
const before=load(old),after=load(read);
assert.deepEqual(after.filter(s=>s.id!==ID && s.id!=='praia-do-jabaquara' && s.id!=='cachoeira-da-toca' && s.id!=='praia-do-curral').map(normalizeBeachSpot),before.filter(s=>s.id!==ID && s.id!=='praia-do-jabaquara' && s.id!=='cachoeira-da-toca' && s.id!=='praia-do-curral').map(normalizeBeachSpot),'other attraction records unchanged');
const a=after.find(s=>s.id===ID),b=before.find(s=>s.id===ID);
assert(a&&b);
const stable=s=>{const {translations,specs,attributes,...rest}=s;return {...rest,attributes:{...attributes,isSunset:false}}};
assert.deepEqual(stable(a),stable(b),'original coordinates, photo, category, and routing preserved');
assert.equal(a.attributes.isSunset,false,'do not encourage sunset visits where access/return hours are unknown');
assert.equal(a.specs.difficulty,'moderate');
const access=JSON.parse(read('scripts/attraction-access-copy.json'));
const priorAccess=JSON.parse(old('scripts/attraction-access-copy.json'));
for(const id of Object.keys(priorAccess))if(id!==ID && id!=='praia-do-jabaquara'&&id!=='cachoeira-da-toca'&&id!=='praia-do-curral')assert.deepEqual(normalizeAccessRecord(access[id],id),priorAccess[id],id+' access unchanged');
assert.equal(access[ID].provenance.reference,'https://guiadeareasprotegidas.sp.gov.br/trilha/trilha-do-pico-do-baepi/');
assert(access[ID].provenance.verification.includes('15401'));
assert(access[ID].copy.includes('5h30 a 6h')&&access[ID].copy.includes('monitoria obrigatória')&&access[ID].copy.includes('Confirme'));
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for(const lang of ['pt','en','es','fr','he']){
  const tr=a.translations[lang],prefix=lang==='pt'?'':'/'+lang;
  assert.equal(tr.specs.difficulty,'moderate');
  assert(tr.description.includes('400')&&tr.description.includes('20')&&tr.specs.distance.includes('800'));
  assert.equal(tr.highlights.length,4);
  const route=prefix+'/lugares/'+ID+'/',h=read(route.slice(1)+'index.html');
  assert(h.includes('<h1>'+esc(tr.title)+'</h1><p>'+esc(tr.description)+'</p>'));
  assert(h.includes('name="description" content="'+esc(tr.description)+'"'));
  assert(h.includes('rel="canonical" href="https://ilhabelatrip.com'+route+'"'));
  assert(h.includes('spot='+ID)&&h.includes('add=trip'));
  for(const highlight of tr.highlights)assert(h.includes('<li>'+esc(highlight)+'</li>'));
  const schema=JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(schema.description,tr.description);
  assert.deepEqual([schema.geo.latitude,schema.geo.longitude],a.coords);
  assert(read(prefix.slice(1)+(prefix?'/':'')+'o-que-fazer/index.html').includes(esc(tr.subtitle)));
}
const pt=read('lugares/'+ID+'/index.html');
assert(pt.includes('<title>Mirante do Baepi em Ilhabela: como chegar e trilha | Ilhabela Trip</title>'));
assert(pt.includes(esc(access[ID].copy)));
console.log('Baepi lookout: 5 languages, verified steep 400 m approach, distinct summit hike, SEO and planner links, unchanged routing and neighbors.');

require('./audit-jabaquara-editorial.cjs');

require('./audit-toca-editorial.cjs');

require('./audit-curral-editorial.cjs');
