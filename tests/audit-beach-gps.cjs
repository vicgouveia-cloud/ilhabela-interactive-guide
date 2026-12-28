const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {beachGps,normalizeBeachSpot,normalizeBeachHtml}=require('./beach-gps-reference.cjs');
const root=path.resolve(__dirname,'..'),base='097ab52f0e2694e8af03d94b74e7a6383b3d7e36';
const old=f=>execFileSync('git',['show',base+':'+f],{cwd:root,encoding:'utf8',maxBuffer:12e6}),read=f=>fs.readFileSync(path.join(root,f),'utf8');
function load(fn){const c=vm.createContext({console});for(const f of ['data.js','additional-spots.js','attraction-photos.js'])vm.runInContext(fn(f),c);return JSON.parse(vm.runInContext('JSON.stringify({touristSpots,routingGateways,servicesData})',c));}
const before=load(old),after=load(read);
assert.equal(after.touristSpots.length,50);
assert.equal(after.touristSpots.filter(s=>s.category==='praias').length,23);
assert.deepEqual(after.touristSpots.map(normalizeBeachSpot),before.touristSpots,'Only the four audited coordinate fields may differ');
assert.deepEqual(after.routingGateways,before.routingGateways,'No gateway coordinate or route access modified');
assert.deepEqual(after.servicesData,before.servicesData,'Services and links unchanged');
for(const [id,ref] of Object.entries(beachGps)){
 const a=after.touristSpots.find(s=>s.id===id),b=before.touristSpots.find(s=>s.id===id);
 assert.deepEqual(a.coords,ref.approved,id+' exact converted CETESB location');
 assert.deepEqual(b.coords,ref.old,id+' published baseline');
 for(const lang of ['pt','en','es','fr','he']){
  const prefix=lang==='pt'?'':lang+'/',route=prefix+'lugares/'+id+'/',h=read(route+'index.html');
  const schema=JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual([schema.geo.latitude,schema.geo.longitude],a.coords,id+'/'+lang+' structured-data GPS');
  assert.notEqual(normalizeBeachHtml(h,id),h,id+'/'+lang+' exact JSON normalization');
  assert(h.includes('https://ilhabelatrip.com/'+route),id+'/'+lang+' canonical');
  assert(h.includes('?spot='+id+'&amp;add=trip'),id+'/'+lang+' planning link');
 }
}
console.log('CETESB beach GPS: 4 official references, 20 language pages, all 50 records and separate routing gateways preserved.');
