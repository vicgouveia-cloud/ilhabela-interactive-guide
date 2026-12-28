const {normalizeAccessRecord,normalizeAccessHtml}=require('./access-copy-reference.cjs');
const {beachGps,hasBeachGps,normalizeBeachSpot,normalizeBeachHtml}=require('./beach-gps-reference.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),base='974ed311ecde2364156eabc1c9ed8bb481b4b579',id='cachoeira-da-toca',url='https://www.cachoeiradatoca.com/contato';
const old=f=>execFileSync('git',['show',base+':'+f],{cwd:root,encoding:'utf8',maxBuffer:12e6}),read=f=>fs.readFileSync(path.join(root,f),'utf8');
function load(fn){const c=vm.createContext({console});for(const f of ['data.js','additional-spots.js','attraction-photos.js'])vm.runInContext(fn(f),c);return JSON.parse(vm.runInContext('JSON.stringify(touristSpots)',c));}
const before=load(old),after=load(read);
assert.equal(after.length,50);
assert.deepEqual(after.filter(s=>s.id!==id&&s.id!=='praia-do-curral').map(normalizeBeachSpot),before.filter(s=>s.id!==id&&s.id!=='praia-do-curral').map(normalizeBeachSpot),'All other attractions identical to published baseline');
const a=after.find(s=>s.id===id),b=before.find(s=>s.id===id);
function fixed(s){const x=structuredClone(s);for(const k of ['distance','duration','access','sea','structure'])delete x.specs[k];for(const t of Object.values(x.translations)){for(const k of ['description','highlights','ecoTip','seoTitle','visitLinkLabel'])delete t[k];for(const k of ['duration','access','sea','structure'])delete t.specs[k];}return x;}
assert.deepEqual(fixed(a),fixed(b),'Toca photo, coordinates, routing, filters and title unchanged');
const access=JSON.parse(read('scripts/attraction-access-copy.json')),original=JSON.parse(old('scripts/attraction-access-copy.json'));
for(const k of Object.keys(original))if(k!==id&&k!=='praia-do-curral')assert.deepEqual(normalizeAccessRecord(access[k],k),original[k]);
assert.equal(access[id].copy,a.translations.pt.specs.access);assert.equal(access[id].provenance.reference,url);assert.equal(access[id].provenance.pendingAccess,original[id].provenance.pendingAccess);
const facts={pt:[/Entrada paga/,/9h às 17h/,/Estacionamento/,/correnteza forte/],en:[/Paid admission/,/9 am to 5 pm/,/Parking/,/strong currents/],es:[/Entrada de pago/,/9 a 17 h/,/Aparcamiento/,/corrientes fuertes/],fr:[/Entrée payante/,/9 h à 17 h/,/Parking/,/fort courant/],he:[/הכניסה בתשלום/,/9:00–17:00/,/חניה/,/זרם חזק/]};
for(const [lang,pats] of Object.entries(facts)){
 const tr=a.translations[lang],prefix=lang==='pt'?'':lang+'/',h=read(prefix+'lugares/'+id+'/index.html');
 for(const pat of [/Estrada da Toca, 1000/,...pats]){assert.match(tr.specs.access+' '+tr.specs.structure+' '+tr.ecoTip,pat);assert.match(h,pat,lang);}
 assert(h.includes('<title>'+tr.seoTitle+' | Ilhabela Trip</title>'));assert(h.includes('href="'+url+'"'));assert(h.includes('?spot='+id+'&amp;add=trip'));assert(h.includes('https://ilhabelatrip.com/'+prefix+'lugares/'+id+'/'));assert(!h.includes('(-23.826654676666603, -45.341884430628895)'));assert(!h.includes('R$ 40'));
}
assert(read('app.js').includes('href="'+url+'"'));console.log('Toca: five-language visit information, official link, routing, photos and planner verified');

require('./audit-curral-editorial.cjs');
