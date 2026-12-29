const fs=require('node:fs');
const path=require('node:path');
const vilaParkingNotice=require('./vila-parking-notice.cjs');
const southParking=require('./south-parking-notice.cjs');
const seasonalVisit=require('./seasonal-visit.cjs');
const visitorNotices=require('./visitor-notices.cjs');
const vilaId='centro-historico-vila';
const parkingNotice=(id,lang)=>vilaParkingNotice(id,lang)||southParking.notice(id,lang);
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
  const attraction=route.match(/^\/(?:([a-z]{2})\/)?lugares\/([^/]+)\/$/);
  const itinerary=route.match(/^\/(?:([a-z]{2})\/)?roteiros\/[23]-dias\/$/);
  if (itinerary) {
    const html=fs.readFileSync(input,'utf8');
    const lang=itinerary[1]||'pt';
    const prefix=itinerary[1] ? '/'+itinerary[1] : '';
    const articles=[...html.matchAll(/<article(?:\s[^>]*)?>[\s\S]*?<\/article>/g)];
    const insertions=[];
    for (const id of [vilaId,...southParking.ids]) {
      const link='href="'+prefix+'/lugares/'+id+'/"';
      const cards=articles.filter(card=>card[0].includes(link));
      if(!cards.length && id!==vilaId) continue;
      const body=cards[0]?.[0].match(/<div class="body">[\s\S]*?<\/p>/);
      if (cards.length!==1 || !body) throw Error('Missing or ambiguous parking itinerary card: '+route+' '+id);
      insertions.push([cards[0].index+body.index+body[0].length,parkingNotice(id,lang)]);
    }
    let enriched=html;
    for (const [index,copy] of insertions.sort((a,b)=>b[0]-a[0])) enriched=enriched.slice(0,index)+copy+enriched.slice(index);
    fs.writeFileSync(target,enriched);
  } else if (attraction && attraction[2]===seasonalVisit.id) {
    const html=fs.readFileSync(input,'utf8');
    const intro=html.match(/<h1>[^<]+<\/h1><p>[^<]+<\/p>/);
    if(!intro) throw Error('Missing seasonal notice anchor: '+route);
    const index=intro.index+intro[0].length;
    fs.writeFileSync(target,html.slice(0,index)+seasonalVisit.notice(attraction[2],attraction[1]||'pt')+html.slice(index));
  } else if (attraction && (attraction[2]===vilaId||southParking.ids.has(attraction[2]))) {
    const html=fs.readFileSync(input,'utf8');
    // Enrich the access section only; the generated attraction source stays unchanged.
    const cards=[...html.matchAll(/<section class="card"><h2>[^<]+<\/h2>[\s\S]*?<\/section>/g)];
    const access=cards[1];
    if (!access || !access[0].endsWith('</p></section>')) throw Error('Missing parking access section: '+route);
    const index=access.index+access[0].length-'</section>'.length;
    fs.writeFileSync(target,html.slice(0,index)+parkingNotice(attraction[2],attraction[1]||'pt')+html.slice(index));
  } else {
    fs.copyFileSync(input,target);
  }
  const notice=visitorNotices.forRoute(route);
  if(notice) {
    const html=fs.readFileSync(target,'utf8');
    const intro=html.match(/<h1[^>]*>[^<]*<\/h1>\s*<p[^>]*>[\s\S]*?<\/p>/);
    if(!intro)throw Error('Missing visitor notice anchor: '+route);
    const index=intro.index+intro[0].length;
    fs.writeFileSync(target,html.slice(0,index)+notice+html.slice(index));
  }
}
for(const file of fs.readdirSync(ROOT).filter(f=>/\.(js|css)$/.test(f)))fs.copyFileSync(path.join(ROOT,file),path.join(OUT,file));
for(const file of ['sitemap.xml','robots.txt'])fs.copyFileSync(path.join(ROOT,file),path.join(OUT,file));
fs.cpSync(path.join(ROOT,'assets'),path.join(OUT,'assets'),{recursive:true});
console.log(`Exported ${routes.length} pages and public assets to public/. Development files excluded.`);
