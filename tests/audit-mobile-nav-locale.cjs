const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const nav = read('bottom-nav.js');
const app = read('app.js');
const generator = read('scripts/generate-international.cjs');

assert.match(nav, /function pageRoute\(\)/);
assert.match(nav, /function preferredLanguage\(\)/);
assert.match(nav, /linkFor\(lang, items\[index\]\[1\]\)/);
assert.match(nav, /link\.dataset\.navKey === 'trip'/);
assert.match(nav, /link\.dataset\.navKey === 'map'/);
assert.match(app, /header a\[href\$="\?view=trip"\]/);
assert.match(generator, /a\.value==='\/\?view=trip'/);
for (const lang of ['en', 'es', 'fr', 'he']) {
  for (const route of ['', 'servicos/']) {
    const page = read(lang + '/' + route + 'index.html');
    // Only the Home header has a My Trip anchor. Services uses the shared
    // mobile navigation built at runtime, so do not require a nonexistent link.
    if (!route) {
      assert(page.includes('href="/' + lang + '/?view=trip"'), lang + '/: My Trip link did not preserve locale');
    } else {
      assert(page.includes('href="/' + lang + '/"'), lang + '/servicos: brand link did not preserve locale');
      assert(page.includes('/bottom-nav.js'), lang + '/servicos: mobile navigation script missing');
    }
  }
}
console.log('Mobile navigation locale audit PASS: four translated route prefixes, trip and home brand links.');
