const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),parse5=require('parse5');
const ROOT=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(ROOT,file),'utf8');
const ctx=vm.createContext({console});
for(const f of ['data.js','additional-spots.js','attraction-photos.js'])vm.runInContext(read(f),ctx);
const spots=vm.runInContext('touristSpots',ctx);
const ids=['praias','cachoeiras','trilhas','picos','mirantes','mergulho','baleias','cultura'];
const get=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
const all=(n,tag)=>[...(n.tagName===tag?[n]:[]),...(n.childNodes||[]).flatMap(c=>all(c,tag))];
const nodeText=n=>n.value||n.childNodes?.map(nodeText).join('')||'';
for(const lang of ['en','es','fr','he']){
  const route='/'+lang+'/o-que-fazer/';
  const doc=parse5.parse(read('public'+route+'index.html'));
  const jump=all(doc,'nav').find(n=>get(n,'class')==='jump');
  assert(jump,lang+' missing category navigation');
  assert.deepEqual(all(jump,'a').map(n=>get(n,'href')),ids.map(id=>'#'+id));
  const sections=all(doc,'section');
  assert.deepEqual(sections.map(n=>get(n,'id')),ids);
  const expected=ids.flatMap(id=>spots.filter(s=>s.category===id).map(s=>s.id));
  const cards=all(doc,'article');
  assert.equal(cards.length,spots.length);assert.equal(new Set(expected).size,spots.length);
  assert.deepEqual(cards.map(n=>get(n,'data-spot')),expected);
  assert(all(doc,'a').some(a=>get(a,'href')==='/'+lang+'/roteiros/2-dias/'));
  assert(fs.existsSync(path.join(ROOT,'public',lang,'roteiros/2-dias/index.html')));
  for(const section of sections){
    const id=get(section,'id'),members=spots.filter(s=>s.category===id);
    const groupCards=all(section,'article');
    assert.equal(groupCards.length,members.length);
    assert(nodeText(all(section,'h2')[0]).includes(String(members.length)));
    assert(nodeText(all(jump,'a').find(a=>get(a,'href')==='#'+id)).includes(String(members.length)));
    for(const [i,card] of groupCards.entries()){
      const s=members[i],detail='/'+lang+'/lugares/'+s.id+'/',trip='/'+lang+'/?spot='+s.id+'&add=trip';
      assert.equal(nodeText(all(card,'h3')[0]),s.translations[lang].title);
      assert(all(card,'a').some(a=>get(a,'data-analytics')==='view_attraction'&&get(a,'href')===detail));
      assert(all(card,'a').some(a=>get(a,'data-analytics')==='add_trip'&&get(a,'href')===trip));
      assert(fs.existsSync(path.join(ROOT,'public'+detail+'index.html')));
      assert.equal(get(all(card,'img')[0],'src'),'/'+s.image);
      assert(nodeText(card).includes(s.translations[lang].subtitle));
    }
  }
  const schema=JSON.parse(nodeText(all(doc,'script').find(n=>get(n,'type')==='application/ld+json')));
  assert.equal(schema.numberOfItems,spots.length);
  assert.deepEqual(schema.itemListElement.map(x=>x.url.split('/').at(-2)),expected);
  assert.equal(get(all(doc,'link').find(n=>get(n,'rel')==='canonical'),'href'),'https://ilhabelatrip.com'+route);
  assert.equal(all(doc,'link').filter(n=>get(n,'rel')==='alternate').length,6);
  assert.equal(all(doc,'h1').length,1);
  console.log(lang+': '+spots.length+' unique cards, 8 categories, itinerary and all planner/detail links verified');
}
