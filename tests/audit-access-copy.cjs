// Review all 50 existing fichas in five languages; the only edits are visitor-facing access copy.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),parse5=require('parse5');
const {execFileSync}=require('node:child_process');
const {BASE,approved,prior,normalizeAccessRecord}=require('./access-copy-reference.cjs');
const ROOT=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(ROOT,p),'utf8');
const old=p=>execFileSync('git',['show',BASE+':'+p],{cwd:ROOT,encoding:'utf8',maxBuffer:15e6});
// Official visitor notices are independent of frozen attraction and access records.
const stripVisitorChanges=(file,content)=>{
 if(file==='additional-spots.js')return content.split('\n// Official visitor guidance (not catalog records or opening-hour fields).\n')[0];
 if(file==='scripts/generate-international.cjs')return content
  .replace("const beachEquipment=vm.runInContext('ilhabelaBeachEquipmentNotice',context);\n",'')
  .replace("      const equipment=service.id===beachEquipment.serviceId?beachEquipment.copy[lang]:null;\n",'')
  .replace("      const notice=(fee ? '<p data-ferry-fee><strong>'+esc(fee[0])+':</strong> '+esc(fee[1])+' <a href=\"'+esc(ferryFee.url)+'\">'+esc(fee[2])+'</a></p>' : '')+(equipment?'<p data-beach-equipment-note>'+esc(equipment[0])+' <a href=\"'+esc(beachEquipment.url)+'\">'+esc(equipment[1])+'</a></p>':'');","      const notice=fee ? '<p data-ferry-fee><strong>'+esc(fee[0])+':</strong> '+esc(fee[1])+' <a href=\"'+esc(ferryFee.url)+'\">'+esc(fee[2])+'</a></p>' : '';");
 return content;
};
for(const f of ['data.js','additional-spots.js','attraction-photos.js','planner.js','multimodal.js','scripts/generate-attraction-pages.cjs','scripts/generate-international.cjs'])assert.equal(stripVisitorChanges(f,read(f)),old(f),f+' unchanged except explicit visitor notices');
const pt=JSON.parse(read('scripts/attraction-access-copy.json'));
const intl=JSON.parse(read('scripts/international-reviewed-access.json'));
const originalIntl=JSON.parse(old('scripts/international-reviewed-access.json'));
assert.equal(Object.keys(pt).length,50);
assert.deepEqual(Object.keys(pt),Object.keys(prior));
for(const id of Object.keys(pt)){
 assert.deepEqual(normalizeAccessRecord(pt[id],id),prior[id],id+' existing source/provenance is preserved');
 if(approved[id])assert.equal(pt[id].copy,approved[id],id+' approved copy');
}
assert.equal(Object.keys(approved).length,16);
originalIntl['baia-de-castelhanos'].en=originalIntl['baia-de-castelhanos'].en.replace('road navigation for conventional vehicles ends at the State Park Entrance (-23.8392, -45.3600).','drive only as far as the State Park entrance.');
originalIntl['praia-do-bonete'].en=originalIntl['praia-do-bonete'].en.replace('Public road vehicle navigation ends at Ponta da Sepituba (-23.9362, -45.4273) in southern Ilhabela.','Drive to Ponta da Sepituba in southern Ilhabela.');
assert.deepEqual(intl,originalIntl,'Only two EN coordinate phrases differ');
const ctx=vm.createContext({console});
for(const f of ['data.js','additional-spots.js','attraction-photos.js'])vm.runInContext(read(f),ctx);
const spots=vm.runInContext('touristSpots',ctx);
const all=(n,tag)=>[...(n.tagName===tag?[n]:[]),...(n.childNodes||[]).flatMap(c=>all(c,tag))];
const txt=n=>n.value||n.childNodes?.map(txt).join('')||'';
const headers={pt:'Como chegar',en:'How to get there',es:'Acceso',fr:'Accès',he:'דרכי הגעה'};
const rawGPS=/-\d{1,2}\.\d{3,}\s*,\s*-\d{1,3}\.\d{3,}/;
let count=0;
for(const spot of spots)for(const lang of Object.keys(headers)){
 const prefix=lang==='pt'?'':lang+'/',route=prefix+'lugares/'+spot.id+'/',h=read(route+'index.html');
 const doc=parse5.parse(h),section=all(doc,'section').find(x=>all(x,'h2').some(y=>txt(y)===headers[lang]));
 assert(section,route+' access section missing');
 const access=txt(section);
 assert(!rawGPS.test(access),route+' raw coordinate pair visible in access copy');
 assert(access.includes(lang==='pt'?pt[spot.id].copy:spot.translations[lang].specs.access),route+' access text present');
 if(lang!=='pt'&&spot.id!=='praia-do-curral'&&intl[spot.id]?.[lang])assert(access.includes(intl[spot.id][lang]),route+' supplemental guidance preserved');
 assert(h.includes('spot='+spot.id+'&amp;add=trip'),route+' trip link preserved');
 const schema=all(doc,'script').filter(n=>n.attrs?.some(a=>a.name==='type'&&a.value==='application/ld+json')).map(n=>JSON.parse(txt(n))).find(s=>s['@type']==='TouristAttraction');
 assert.equal(schema.geo.latitude,spot.coords[0]);assert.equal(schema.geo.longitude,spot.coords[1]);count++;
}
assert.equal(count,250);
console.log('ACCESS COPY: all 250 attraction pages reviewed; 16 PT and two EN edits, routing and provenance unchanged.');
