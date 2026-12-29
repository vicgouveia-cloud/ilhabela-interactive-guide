const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {esc}=require('./seo-common.cjs');
const ctx=vm.createContext({console});
for(const file of ['data.js','additional-spots.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),ctx,{filename:file});
const notes=vm.runInContext('ilhabelaVisitorNotices',ctx);
function forRoute(route){
  const language=route.match(/^\/(en|es|fr|he)\//)?.[1]||'pt';
  const pathname=language==='pt'?route:route.slice(3);
  const spot=pathname.match(/^\/lugares\/([^/]+)\/$/)?.[1];
  return notes.filter(n=>n.pages.includes(pathname)||n.spots.includes(spot)).map(n=>{
    const c=n.copy[language];
    const expiry=n.expiresAt?Date.parse(n.expiresAt):null;
    if(n.expiresAt&&!Number.isFinite(expiry))throw Error('Invalid visitor notice expiry '+n.id);
    const list=n.lineup?'<ul>'+n.lineup.map(([place,acts])=>'<li><strong>'+esc(place)+':</strong> '+esc(acts)+'</li>').join('')+'</ul>':'';
    const agenda=n.agenda?' · <a href="'+esc(n.agenda)+'">'+esc(c[3])+'</a>':'';
    return '<aside data-visitor-notice="'+esc(n.id)+'" style="border:1px solid #ddd8ce;border-radius:12px;padding:16px;margin:16px 0;overflow-wrap:anywhere"><h2>'+esc(c[0])+'</h2><p>'+esc(c[1])+'</p>'+list+'<p><a href="'+esc(n.url)+'">'+esc(c[2])+'</a>'+agenda+'</p></aside>'+
      (expiry===null?'':'<script>if(Date.now()>='+expiry+')document.currentScript.previousElementSibling.hidden=true;</script>');
  }).join('');
}
module.exports={forRoute};
