/**
 * Test rápido de regex del CMS
 */
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'style.css'), 'utf8');

let ok = 0, fail = 0;

function test(name, regex, str, expected) {
  const match = str.match(regex);
  const found = match !== null;
  if (found === expected) {
    ok++;
    console.log(`  ✅ ${name}`);
  } else {
    fail++;
    console.log(`  ❌ ${name} (expected ${expected}, found ${found})`);
    if (match) console.log(`     Match: ${match[0].substring(0, 100)}`);
  }
}

console.log('=== TESTING REGEX ===\n');

// 1. Price list - must match exactly once
test('price-list opening', /<div class="price-list"[^>]*>/, html, true);
test('price-list section close', /<\/div>\s*<\/section>/, html, true);
test('price-list full regex', /(<div class="price-list"[^>]*>)[\s\S]*?(<\/div>\s*<\/section>)/, html, true);

// Check the match content
const priceMatch = html.match(/(<div class="price-list"[^>]*>)[\s\S]*?(<\/div>\s*<\/section>)/);
if (priceMatch) {
  console.log(`\n  Price section length: ${priceMatch[0].length}`);
  console.log(`  Has ACERO: ${priceMatch[0].includes('ACERO')}`);
  console.log(`  Has CALEFON: ${priceMatch[0].includes('CALEFON')}`);
  console.log(`  Row count: ${(priceMatch[0].match(/price-row/g) || []).length}`);
  console.log(`  Last 100 chars: ${JSON.stringify(priceMatch[0].slice(-100))}`);
}

// 2. Hero
test('hero-title', /<h1[^>]*class="[^"]*hero-title[^"]*"[^>]*>[\s\S]*?<\/h1>/, html, true);
const heroMatch = html.match(/<h1[^>]*class="[^"]*hero-title[^"]*"[^>]*>[\s\S]*?<\/h1>/);
if (heroMatch) {
  console.log(`\n  Hero title content: ${heroMatch[0]}`);
}

test('hero-subtitle', /<p[^>]*class="[^"]*hero-subtitle[^"]*"[^>]*>[\s\S]*?<\/p>/, html, true);

// 3. WA links (multiple)
const waLinks = html.match(/(https:\/\/wa\.me\/)\d+/g);
console.log(`\n  WA link count: ${waLinks ? waLinks.length : 0}`);

// 4. DEFAULT_PHONE
test('DEFAULT_PHONE', /const DEFAULT_PHONE = '\d+'/, js, true);
const dpMatch = js.match(/const DEFAULT_PHONE = '(\d+)'/);
if (dpMatch) console.log(`  Phone: ${dpMatch[1]}`);

test('DEFAULT_MESSAGE', /const DEFAULT_MESSAGE = '[^']*'/, js, true);

// 5. defaultCatalog
test('defaultCatalog opening', /const defaultCatalog = \[/, js, true);
// Find the closing ];
const catStart = js.indexOf('const defaultCatalog');
const catBracket = js.indexOf('[', catStart);
let depth = 0;
let catEnd = -1;
for (let i = catBracket; i < js.length; i++) {
  if (js[i] === '[') depth++;
  else if (js[i] === ']') { depth--; if (depth === 0) { catEnd = i; break; } }
}
console.log(`  defaultCatalog bracket depth OK: ${catEnd > catBracket}`);
if (catEnd > catBracket) {
  const afterBracket = js.substring(catEnd, catEnd + 3);
  console.log(`  After closing bracket: "${afterBracket}" (should be "];")`);
}

// 6. CSS :root block
test(':root block', /:root\s*\{[\s\S]*?\}/, css, true);

// 7. footer-brand
test('footer-brand', /<span[^>]*class="[^"]*footer-brand[^"]*"[^>]*>[\s\S]*?<\/span>/, html, true);

// 8. location-address
test('location-address', /<p[^>]*class="[^"]*location-address[^"]*"[^>]*>[\s\S]*?<\/p>/, html, true);

// 9. footer-cta-line
test('footer-cta-line', /<p[^>]*class="[^"]*footer-cta-line[^"]*"[^>]*>[\s\S]*?<\/p>/, html, true);

// 10. footer-wa-number
test('footer-wa-number', /<span[^>]*class="[^"]*footer-wa-number[^"]*"[^>]*>[\s\S]*?<\/span>/, html, true);

// 11. whatsapp-float href
test('whatsapp-float href', /whatsapp-float["'][^>]*?href="[^"]*/, html, true);
const waFloat = html.match(/whatsapp-float["'][^>]*?href="([^"]*)/);
if (waFloat) console.log(`  Floating WA href: ${waFloat[1]}`);

console.log(`\n=== RESULTADO: ${ok} OK, ${fail} FAIL ===`);
