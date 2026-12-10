const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(ROOT, relative), 'utf8');
const ctx = vm.createContext({ console });
for (const file of ['data.js', 'additional-spots.js']) vm.runInContext(read(file), ctx, {filename:file});
const spots = vm.runInContext('touristSpots', ctx);
const locales = ['pt','en','es','fr','he'];
const base = ['/o-que-fazer/','/praias/','/cachoeiras/','/trilhas/','/roteiros/2-dias/','/roteiros/3-dias/'];
const editorial = [...base];
const link = '<link rel="stylesheet" href="/editorial-ui.css?v=1">';
let count = 0;
for (const locale of locales) {
  const prefix = locale === 'pt' ? '' : '/' + locale;
  for (const route of editorial) {
    const html = read(prefix + route + 'index.html');
    assert(html.includes('<body class="editorial-shell">'), locale + route + ': missing editorial body');
    assert(html.includes(link), locale + route + ': missing editorial stylesheet');
    assert.equal(html.split(link).length - 1, 1, locale + route + ': duplicate stylesheet');
    ++count;
  }
  for(const route of ['/','/servicos/',...spots.map(s=>'/lugares/'+s.id+'/')]) {
    const html=read(prefix + route + 'index.html');
    assert(!html.includes('<body class="editorial-shell">'), locale + route + ': no historic page markup changes');
    assert(!html.includes('<link rel="stylesheet" href="/editorial-ui.css?v=1">'), locale + route + ': no extra generated stylesheet');
  }
  for(const spot of spots) {
    const html=read(prefix+'/lugares/'+spot.id+'/index.html');
    assert(html.includes('/contact.css'), spot.id+': approved existing attraction stylesheet missing');
  }
}
const labels = {
  en:['What are you looking for?', 'Refine your search', 'Near me', 'Distance:'],
  es:['¿Qué estás buscando?', 'Refina tu búsqueda', 'Cerca de mí', 'Distancia:'],
  fr:['Que recherchez-vous ?', 'Affinez votre recherche', 'Près de moi', 'Distance :'],
  he:['מה אתם מחפשים?', 'סינון נוסף', 'קרוב אליי', 'מרחק:']
};
for(const [locale, texts] of Object.entries(labels)) {
  const html = read('/' + locale + '/servicos/index.html');
  for(const value of texts) assert(html.includes(value), locale + '/servicos: missing localized initial label ' + value);
  assert(!html.includes('O que você procura?'), locale + '/servicos: stale Portuguese prompt');
  assert(!html.includes('Refine sua busca apenas quando'), locale + '/servicos: stale Portuguese hint');
  assert(!html.includes('Perto de mim'), locale + '/servicos: stale Portuguese location action');
}
const css=read('editorial-ui.css');
assert(css.includes('.editorial-shell > header'), 'scoped editorial header missing');
assert(css.includes(':focus-visible'), 'keyboard focus missing');
assert(css.includes('prefers-reduced-motion'), 'reduced motion missing');
console.log('EDITORIAL-UX PASS: '+count+' category/itinerary pages share scoped design; historical attractions unchanged; four Services shells localized.');
