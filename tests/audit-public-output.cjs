const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(ROOT,'public');
const seasonalVisit=require('../scripts/seasonal-visit.cjs');
const visitorNotices=require('../scripts/visitor-notices.cjs');
const urls=[...fs.readFileSync(path.join(ROOT,'sitemap.xml'),'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
assert.equal(urls.length,290);
let checked=0;
function compare(relative){assert(fs.readFileSync(path.join(ROOT,relative)).equals(fs.readFileSync(path.join(OUT,relative))),relative+' published bytes differ');checked++;}
for(const route of urls){
  const parkingPage=/^\/(?:[a-z]{2}\/)?(?:lugares\/(?:centro-historico-vila|mirante-do-piuva|santuario-ilha-das-cabras|praia-da-feiticeira|praia-grande)|roteiros\/[23]-dias)\/$/.test(route);
  // Both parking audits verify the deliberately enriched pages against their untouched source.
  const relative=path.join(route.slice(1),'index.html');
  const seasonal=route.match(/^\/(?:([a-z]{2})\/)?lugares\/fazenda-engenho-dagua\/$/);
  const visitor=visitorNotices.forRoute(route);
  if(visitor){
    const published=fs.readFileSync(path.join(OUT,relative),'utf8');
    assert.equal(published.split(visitor).length,2,'Expected one exact visitor notice: '+route);
  }
  if(seasonal){
    const original=fs.readFileSync(path.join(ROOT,relative),'utf8');
    const published=fs.readFileSync(path.join(OUT,relative),'utf8');
    const notice=seasonalVisit.notice(seasonalVisit.id,seasonal[1]||'pt');
    assert.equal(published.split(notice).length,2,'Expected exactly one seasonal block: '+route);
    assert.equal(published.replace(notice,'').replace(visitor,''),original,'Unrelated content changed: '+route);
  } else if(!parkingPage&&visitor){
    assert.equal(fs.readFileSync(path.join(OUT,relative),'utf8').replace(visitor,''),fs.readFileSync(path.join(ROOT,relative),'utf8'),'Unrelated content changed: '+route);
  } else if(!parkingPage)compare(relative);
}
for(const file of fs.readdirSync(ROOT).filter(f=>/\.(js|css)$/.test(f)))compare(file);
for(const file of ['robots.txt','sitemap.xml'])compare(file);
function assets(dir){for(const entry of fs.readdirSync(path.join(ROOT,dir),{withFileTypes:true})){const relative=path.join(dir,entry.name);if(entry.isDirectory())assets(relative);else compare(relative);}}
assets('assets');
for(const forbidden of ['node_modules','tests','scripts','docs','.git','.env','package.json','package-lock.json'])assert(!fs.existsSync(path.join(OUT,forbidden)),'Development input published: '+forbidden);
assert.equal(JSON.parse(fs.readFileSync(path.join(ROOT,'vercel.json'))).outputDirectory,'public');
console.log(`Static export PASS: ${urls.length} pages, ${checked} byte-identical public files; development inputs excluded.`);
