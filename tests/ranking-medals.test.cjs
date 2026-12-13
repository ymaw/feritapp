const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');

test('ranking centers customer name and article caption inside the middle column', () => {
  assert.ok(script.includes('<div class="rank-medal"'));
  assert.ok(script.includes('<div class="rank-info"'));
  assert.ok(script.includes('<div class="rank-metrics"'));
  assert.ok(css.includes('grid-template-columns:76px minmax(0,1fr) minmax(76px,100px)'));
  assert.ok(css.includes('align-items:center!important;gap:3px;text-align:center!important'));
  assert.ok(css.includes('justify-content:center!important;width:100%;min-width:0;box-sizing:border-box;margin:0 auto!important;padding:0!important;line-height:1.25;text-align:center!important'));
});

test('medal has two ribbons and five visible laurel leaves on each side', () => {
  const start = script.indexOf("const medal='<svg");
  const end = script.indexOf("</svg>';", start);
  const svg = script.slice(start, end);
  assert.equal((svg.match(/<path class="rank-medal-ribbon"/g) || []).length, 2);
  assert.equal((svg.match(/<path class="rank-medal-leaf"/g) || []).length, 10);
  assert.ok(svg.includes('viewBox="0 0 84 84"'));
  assert.ok(svg.indexOf('<circle class="rank-medal-disc"') < svg.indexOf('<path class="rank-medal-leaf"'), 'laurel leaves render above the medal disc');
  assert.ok(svg.includes('M27 46C21 44 18 40 17 35'));
  assert.ok(svg.includes('M57 46C63 44 66 40 67 35'));
  assert.ok(svg.includes('M22 30C18 28 17 25 19 22'), 'laurel stops around the medal midline');
});

test('top-three glow is restricted to the card border and names remain readable', () => {
  for (const place of [1,2,3]) assert.ok(css.includes('#viewRanking .rank-top-' + place + ' .rank-name'));
  assert.ok(css.includes('box-shadow:0 0 0 1px rgba(198,154,54'));
  assert.ok(css.includes('box-shadow:0 0 0 1px rgba(145,162,189'));
  assert.ok(css.includes('box-shadow:0 0 0 1px rgba(189,121,86'));
  assert.doesNotMatch(css, /rank-medal-svg\{filter:drop-shadow/);
  assert.ok(css.includes('#8b650f'));
  assert.ok(css.includes('#596b83'));
  assert.ok(css.includes('#895034'));
  assert.ok(css.includes('text-shadow:none!important'));
});

test('shared ranking image uses five visible leaves, border-only glow and centered text', () => {
  assert.ok(script.includes("const borderColors=['#c69a36','#91a2bd','#bd7956']"));
  assert.ok(script.includes('ctx.shadowBlur=8'));
  assert.ok(!script.includes('roundRect(42,y+3,936,88,16)'));
  assert.ok(script.includes('const centerTextX=590'));
  assert.ok(script.includes("ctx.textAlign='center';ctx.textBaseline='alphabetic'"));
});
