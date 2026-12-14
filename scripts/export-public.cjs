const fs=require('node:fs');
const path=require('node:path');
const vilaParkingNotice=require('./vila-parking-notice.cjs');
const ROOT=path.resolve(__dirname,'..');
const OUT=path.resolve(ROOT,'public');
// This is a generated directory owned by this build, never an input checkout.
if(path.dirname(OUT)!==ROOT||path.basename(OUT)!=='public'||(fs.existsSync(OUT)&&fs.lstatSync(OUT).isSymbolicLink()))throw Error('Unsafe output directory');
fs.rmSync(OUT,{recursive:true,force:true});
fs.mkdirSync(OUT,{recursive:true});
const sitemap=fs.readFileSync(path.join(ROOT,'sitemap.xml'),'utf8');
const routes=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
for(const route of routes){
  const relative=path.join(route.slice(1),'index.html'),target=path.join(OUT,relative);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  const input=path.join(ROOT,relative);
  const vila=route.match(/^\/(?:([a-z]{2})\/)?lugares\/centro-historico-vila\/$/);
  const itinerary=route.match(/^\/(?:([a-z]{2})\/)?roteiros\/[23]-dias\/$/);
  if (itinerary) {
    const html=fs.readFileSync(input,'utf8');
    const prefix=itinerary[1] ? '/'+itinerary[1] : '';
    const vilaLink='href="'+prefix+'/lugares/centro-historico-vila/"';
    const cards=[...html.matchAll(/<article(?:\s[^>]*)?>[\s\S]*?<\/article>/g)].filter(card=>card[0].includes(vilaLink));
    const body=cards[0]?.[0].match(/<div class="body">[\s\S]*?<\/p>/);
    if (cards.length!==1 || !body) throw Error('Missing or ambiguous Vila itinerary card: '+route);
    const index=cards[0].index+body.index+body[0].length;
    fs.writeFileSync(target,html.slice(0,index)+vilaParkingNotice('centro-historico-vila',itinerary[1]||'pt')+html.slice(index));
  } else if (vila) {
    const html=fs.readFileSync(input,'utf8');
    // Keep the reviewed attraction sources intact; enrich only the public output.
    const cards=[...html.matchAll(/<section class="card"><h2>[^<]+<\/h2>[\s\S]*?<\/section>/g)];
    const access=cards[1];
    if (!access || !access[0].endsWith('</p></section>')) throw Error('Missing Vila access section: '+route);
    const index=access.index+access[0].length-'</section>'.length;
    fs.writeFileSync(target,html.slice(0,index)+vilaParkingNotice('centro-historico-vila',vila[1]||'pt')+html.slice(index));
  } else {
    fs.copyFileSync(input,target);
  }
}
for(const file of fs.readdirSync(ROOT).filter(f=>/\.(js|css)$/.test(f)))fs.copyFileSync(path.join(ROOT,file),path.join(OUT,file));
for(const file of ['sitemap.xml','robots.txt'])fs.copyFileSync(path.join(ROOT,file),path.join(OUT,file));
fs.cpSync(path.join(ROOT,'assets'),path.join(OUT,'assets'),{recursive:true});
console.log(`Exported ${routes.length} pages and public assets to public/. Development files excluded.`);
