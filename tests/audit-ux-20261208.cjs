// UX-20261208: cross-page accessibility, locale coverage, and low-risk loading checks.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const home = read('index.html');
const services = read('servicos/index.html');
const styles = read('styles.css');
const ctx = vm.createContext({});
vm.runInContext(read('translations.js') + '\nthis.__translations = translations;', ctx);
const translations = ctx.__translations;
for (const [name, page] of [['home', home], ['services', services]]) {
  assert.match(page, /<a class="skip-to-main" href="#main-content" data-i18n="skipToMain">/);
  assert.match(page, /<main id="main-content" tabindex="-1"/);
  assert.match(page, /<meta name="theme-color" content="#003345"/);
  assert.match(page, /fonts\.googleapis\.com\/css2\?family=/);
}
assert.match(services, /family=Heebo:wght@400;500;700;800/);
assert.match(styles, /\.skip-to-main:focus/);
assert.match(styles, /:focus-visible/);
assert.match(styles, /prefers-reduced-motion: reduce/);
assert.doesNotMatch(styles, /@import\s+url\(['"]https:\/\/fonts\.googleapis\.com/);
for (const lang of ['pt', 'en', 'es', 'fr', 'he']) {
  assert(translations[lang]?.skipToMain?.length > 6, lang + ': missing skip link locale');
}
assert(home.includes(translations.pt.heroDescription), 'initial hero copy must match Portuguese translation');
const mapCtx = vm.createContext({});
for (const file of ['data.js', 'additional-spots.js']) vm.runInContext(read(file), mapCtx, {filename:file});
const count = vm.runInContext('touristSpots.length', mapCtx);
assert(home.includes('<span id="results-count-num">' + count + '</span>'), 'static results count must match catalog');
assert.match(home, /id="results-text" role="status" aria-live="polite" aria-atomic="true"/);
console.log('UX-20261208 PASS: navigation, keyboard, reduced motion, typography, 5 locales, and live catalog fallback count ' + count);
