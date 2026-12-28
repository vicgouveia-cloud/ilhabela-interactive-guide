const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),base='974ed311ecde2364156eabc1c9ed8bb481b4b579',id='praia-do-curral';
const read=f=>fs.readFileSync(path.join(root,f),'utf8'),old=f=>execFileSync('git',['show',base+':'+f],{cwd:root,encoding:'utf8',maxBuffer:12e6});
function load(fn){const c=vm.createContext({console});for(const f of ['data.js','additional-spots.js','attraction-photos.js'])vm.runInContext(fn(f),c);return JSON.parse(vm.runInContext('JSON.stringify(touristSpots)',c));}
const before=load(old),after=load(read),a=after.find(s=>s.id===id),b=before.find(s=>s.id===id);
assert.equal(after.length,50);
function fixed(s){const x=structuredClone(s);delete x.coords;for(const k of ['distance','duration','access','sea','structure'])delete x.specs[k];for(const t of Object.values(x.translations)){for(const k of ['subtitle','description','highlights','seoTitle'])delete t[k];for(const k of ['distance','duration','access','sea','structure'])delete t.specs[k];}return x;}
assert.deepEqual(fixed(a),fixed(b),'Original photo, category, titles, attributes and routing mode unchanged');
assert.deepEqual(a.coords,[-23.866725,-45.43208333333333],'CETESB sampling location at the middle of Curral beach, Appendix C p.3, 23°52’0.21”S 45°25’55.50”W');
const ac=JSON.parse(read('scripts/attraction-access-copy.json'))[id];assert.equal(ac.copy,a.translations.pt.specs.access);assert.match(ac.provenance.reference,/ilhabela\.sp\.gov\.br/);assert.match(ac.provenance.verification,/CETESB Appendix C/);
const esc=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
for(const lang of ['pt','en','es','fr','he']){
 const t=a.translations[lang],prefix=lang==='pt'?'':lang+'/',h=read(prefix+'lugares/'+id+'/index.html');
 const schema=JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
 assert.deepEqual([schema.geo.latitude,schema.geo.longitude],a.coords,lang+' coordinate consistency');
 assert(h.includes('<title>'+esc(t.seoTitle)+' | Ilhabela Trip</title>'),lang+' localized title');
 for(const k of ['access','sea','structure'])assert(h.includes(esc(t.specs[k])),lang+' '+k);
 assert(h.includes('CETESB')&&h.includes('respraia1.asp')&&h.includes('ilhabela.sp.gov.br/portal/noticias/0/3/16549/'));
 assert(h.includes('?spot='+id+'&amp;add=trip')&&h.includes('https://ilhabelatrip.com/'+prefix+'lugares/'+id+'/'));
 assert.equal((h.match(/rel="alternate" hreflang=/g)||[]).length,6);
}
console.log('Curral: five localized pages, municipal access/parking, CETESB middle-beach marker, no changed routing mode or fabricated prices.');
