const {beachGps,hasBeachGps,normalizeBeachSpot,normalizeBeachHtml}=require('./beach-gps-reference.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');
// Approved routing and translated catalog after #25/#26, before this technical fix.
const base = '6c48fd8aef9d0ed8fb85ea40175e3cc497aa5c2f';
const EDITORIAL_WATERFALL_IDS = new Set(['cachoeira-do-gato','cachoeira-da-friagem','cachoeira-dos-tres-tombos','cachoeira-da-laje','cachoeira-da-toca','cachoeira-do-paqueta','poco-do-furado','cachoeira-do-poco-fundo','trilha-da-agua-branca','trilha-do-bonete','pico-do-baepi','pico-de-sao-sebastiao','mirante-do-coracao','mirante-do-baepi','praia-do-jabaquara']);

function load(baseline, baselineSha=base) {
  const context = vm.createContext({console, translations: Object.fromEntries(['pt','en','fr','es','he'].map(l => [l, {}]))});
  for (const file of ['data.js', 'additional-spots.js', 'multimodal.js']) {
    vm.runInContext(baseline ? execFileSync('git', ['show', `${baselineSha}:${file}`], {encoding:'utf8'}) : fs.readFileSync(file, 'utf8'), context, {filename:file});
  }
  return context;
}
const current = load(false), previous = load(true);
// Preserve the user-approved Ilha das Cabras GPS relocation, not its older baseline.
const sanctuaryBaseline = load(true,'67e11246e6fbfb623a7dcfb246540f8b4d8b5d09');
const ids = vm.runInContext('touristSpots.map(s => s.id)', current);
for (const id of ids) {
  for (const mode of ['auto','4x4','bicycle','pedestrian','boat','trail']) {
    const expression = `JSON.stringify(resolvePlannerAccess(touristSpots.find(s => s.id === ${JSON.stringify(id)}), ${JSON.stringify(mode)}))`;
    const actual = vm.runInContext(expression, current);
    if (id === 'trilha-da-agua-branca') {
      if (['auto','4x4','bicycle','pedestrian'].includes(mode)) {
        const access = JSON.parse(actual);
        assert.deepEqual(access.coords, [-23.839249751545807, -45.36002116037754]);
        assert.equal(access.finalMode, 'trail');
        assert.equal(access.accessId, 'road-trail');
        assert.equal(JSON.stringify(access.destination), vm.runInContext(`JSON.stringify(touristSpots.find(s => s.id === 'trilha-da-agua-branca').coords)`,previous));
      } else assert.equal(actual, 'null');
    }
    else if(id==='santuario-ilha-das-cabras')
      assert.equal(actual,vm.runInContext(expression,sanctuaryBaseline),id+'/'+mode+' approved GPS routing changed');
    else if(id==='praia-do-curral') {
      const old=JSON.parse(vm.runInContext(expression,previous)),now=JSON.parse(actual);
      if(old===null)assert.equal(now,null,id+'/'+mode+' unsupported mode unchanged');
      else {
        const coords=[-23.866725,-45.43208333333333];
        assert.deepEqual(now,{...old,coords,destination:coords},id+'/'+mode+' only reference coordinate changed');
      }
    }
    else if(hasBeachGps(id)){
      const old=JSON.parse(vm.runInContext(expression,previous)),now=JSON.parse(actual);
      if(old===null)assert.equal(now,null,id+'/'+mode+' unsupported mode unchanged');
      else{
        const reference=beachGps[id].approved;
        const direct=JSON.stringify(old.coords)===JSON.stringify(old.destination);
        assert.deepEqual(now,{...old,coords:direct?reference:old.coords,destination:reference},id+'/'+mode+' only destination reference changes; gateway stays fixed');
      }
    }
    else assert.equal(actual, vm.runInContext(expression, previous), `${id}/${mode} changed`);
  }
  if (id==='praia-do-curral') require('./audit-curral-editorial.cjs');
  else if(hasBeachGps(id)){
    const expression = `JSON.stringify(touristSpots.find(s=>s.id===${JSON.stringify(id)}))`;
    assert.deepEqual(normalizeBeachSpot(JSON.parse(vm.runInContext(expression,current))),normalizeBeachSpot(JSON.parse(vm.runInContext(expression,previous))),id+' other facts unchanged');
  }
  else if (id !== 'trilha-da-agua-branca') {
    const expression = EDITORIAL_WATERFALL_IDS.has(id)
      ? `JSON.stringify((({id,category,image,images,coords,routing})=>({id,category,image,images,coords,routing}))(touristSpots.find(s=>s.id===${JSON.stringify(id)})))`
      : `JSON.stringify(touristSpots.find(s => s.id === ${JSON.stringify(id)}))`;
    assert.equal(vm.runInContext(expression,current),vm.runInContext(expression,id==='santuario-ilha-das-cabras'?sanctuaryBaseline:previous),`${id} routing/media/coordinates changed`);
  }
}
assert.equal(vm.runInContext("resolvePlannerAccess(touristSpots.find(s => s.id === 'praia-do-bonete'), 'pedestrian')",current),null, 'Never route pedestrians directly to Bonete without a supported access option');
assert.equal(vm.runInContext("touristSpots.find(s => s.id === 'trilha-da-agua-branca').routing.roadRoutable",current),false);
assert.equal(vm.runInContext("touristSpots.find(s => s.id === 'trilha-da-agua-branca').routing.accessOptions[0].gateway.verified",current),true);
const trailContent = "JSON.stringify((({id,category,image,images,coords}) => ({id,category,image,images,coords}))(touristSpots.find(s => s.id === 'trilha-da-agua-branca')))";
assert.equal(vm.runInContext(trailContent,current),vm.runInContext(trailContent,previous),'Agua Branca media/coordinates changed');
assert.equal(vm.runInContext("touristSpots.find(s => s.id === 'cachoeira-dos-tres-tombos').routing.accessOptions[0].gateway.verified",current),vm.runInContext("touristSpots.find(s => s.id === 'cachoeira-dos-tres-tombos').routing.accessOptions[0].gateway.verified",previous), 'Preserve approved gateway verification');
require('./audit-waterfall-safety.cjs');
require('./audit-waterfall-factual-02.cjs');
require('./audit-trails-factual-01.cjs');
require('./audit-peaks-lookouts-factual-01.cjs');
require('./audit-mirante-baepi-editorial.cjs');
require('./audit-jabaquara-editorial.cjs');
console.log(`Fallback regression OK: ${ids.length} attractions, 6 modes, full operational facts preserved; 14 editorial attractions separately audited.`);
const catalog = vm.createContext({console});
for (const file of ['data.js','additional-spots.js']) vm.runInContext(fs.readFileSync(file,'utf8'),catalog);
console.log(vm.runInContext(`JSON.stringify(touristSpots.reduce((a,s)=>{const r=s.routing;const k=r.accessOptions?.length?'explicit':r.gatewayId?'gateway':r.roadRoutable?'direct':'pending';(a[k]??=[]).push(s.id);return a;},{}),null,2)`,catalog));
