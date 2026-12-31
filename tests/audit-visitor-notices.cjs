const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ROOT=path.resolve(__dirname,'..'), read=p=>fs.readFileSync(path.join(ROOT,p),'utf8');
const ctx=vm.createContext({console});
for(const p of ['data.js','additional-spots.js'])vm.runInContext(read(p),ctx,{filename:p});
const notes=vm.runInContext('ilhabelaVisitorNotices',ctx);
const service=vm.runInContext('ilhabelaBeachEquipmentNotice',ctx);
const routes=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
assert.equal(routes.length,290);assert.equal(new Set(routes).size,290);
let count=0;
for(const route of routes){
  const lang=route.match(/^\/(en|es|fr|he)\//)?.[1]||'pt', pathname=lang==='pt'?route:route.slice(3), spot=pathname.match(/^\/lugares\/([^/]+)\/$/)?.[1];
  const html=read('public'+route+'index.html');
  const expected=notes.filter(n=>n.pages.includes(pathname)||n.spots.includes(spot));
  assert.deepEqual([...html.matchAll(/data-visitor-notice="([^"]+)"/g)].map(m=>m[1]),Array.from(expected,n=>n.id),route);
  for(const n of expected){
    assert(html.includes(n.url),route+' source');assert(html.includes(n.copy[lang][0]),route+' localized heading');
    if(n.expiresAt)assert(html.includes('Date.now()>='+Date.parse(n.expiresAt)),route+' expiry');
    if(n.lineup){assert(html.includes(n.agenda));for(const [place,artists] of n.lineup)assert(html.includes(artists),route+' lineup '+place);}
    count++;
  }
  if(pathname==='/servicos/'&&lang!=='pt')assert(html.includes('data-beach-equipment-note')&&html.includes(service.url),route+' BL3 fixture');
}
const festival=notes.find(n=>n.id==="festival-sol-som");
assert.deepEqual(Array.from(festival.pages),["/o-que-fazer/"]);
assert.deepEqual(Array.from(festival.spots),["praia-do-pereque"]);
assert.equal(festival.expiresAt,"2027-01-17T20:00:00-03:00");
assert.match(festival.url,/18850/);
assert.equal(count,35);
console.log('VISITOR NOTICES PASS: 35 localized public notices; 290 URLs unchanged; sources and expiries intact.');
