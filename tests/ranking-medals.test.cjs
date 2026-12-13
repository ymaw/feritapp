const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');

test('ranking centers customer name and article caption inside the middle column', () => {
  assert.match(script, /<div class="rank-medal"/);
  assert.match(script, /<div class="rank-info"/);
  assert.match(script, /<div class="rank-metrics"/);
  assert.match(css, /grid-template-columns:76px minmax\\(0,1fr\\) minmax\\(76px,100px\\)/);
  assert.match(css, /align-items:center;gap:3px;text-align:center!important/);
  assert.match(css, /justify-content:center;width:100%[^}]*text-align:center!important/);
});
 
test('medal has two ribbons and five visible laurel leaves on each side', () => {
  const start = script.indexOf("const medal='<svg");
  const end = script.indexOf("</svg>';", start);
  const svg = script.slice(start, end);
  assert.equal((svg.match(/<path class="rank-medal-ribbon"/g) || []).length, 2);
  assert.equal((svg.match(/<path class="rank-medal-leaf"/g) || []).length, 10);
  assert.match(svg, /viewBox="0 0 84 84"/);
  assert.ok(svg.indexOf('<circle class="rank-medal-disc"') < svg.indexOf('<path class="rank-medal-leaf"'), 'laurel leaves render above the medal disc');
});
 
test('top-three glow is restricted to the card border and names remain readable', () => {
  for (const place of [1,2,3]) assert.match(css, new RegExp('rank-top-' + place + ' \\\\.rank-name'));
  assert.match(css, /box-shadow:0 0 0 1px rgba\\(198,154,54/);
  assert.doesNotMatch(css, /rank-medal-svg\\{filter:drop-shadow/);
  assert.match(css, /#8b650f/);
  assert.match(css, /#596b83/);
  assert.match(css, /#895034/);
  assert.match(css, /text-shadow:none!important/);
});
 
test('shared ranking image uses five visible leaves, border-only glow and centered text', () => {
  assert.match(script, /const borderColors=\\['#c69a36','#91a2bd','#bd7956'\\]/);
  assert.match(script, /ctx\\.shadowBlur=8/);
  assert.doesNotMatch(script, /roundRect\\(42,y\\+3,936,88,16\\)/);
  assert.match(script, /const centerTextX=590/);
  assert.match(script, /ctx\\.textAlign='center';ctx\\.textBaseline='alphabetic'/);
});
