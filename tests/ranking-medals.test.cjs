const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');

test('ranking layout keeps medal left, customer and article caption centered in middle, metrics right', () => {
  assert.match(script, /<div class="rank-medal"/);
  assert.match(script, /<div class="rank-info"/);
  assert.match(script, /<div class="rank-metrics"/);
  assert.match(css, /display:grid!important/);
  assert.match(css, /grid-template-columns:76px minmax\(0,1fr\) minmax\(76px,100px\)/);
  assert.match(css, /\.rank-info\{min-width:0;text-align:left!important/);
  assert.match(css, /\.rank-metrics\{display:flex;flex-direction:column;align-items:flex-end/);
});

test('medal has exactly two ribbons and leaves only around the lower half of the medallion', () => {
  const svg = script.slice(script.indexOf('const medal=\'<svg'), script.indexOf('const medal=\'<svg') + 1900);
  assert.equal((svg.match(/<path class="rank-medal-ribbon"/g) || []).length, 2);
  assert.match(svg, /M30 49C18 45 11 38 12 29/);
  assert.match(svg, /M38 49C50 45 57 38 56 29/);
  assert.doesNotMatch(svg, /27 4|15 7/);
  assert.match(css, /background:none!important/);
});

test('top three have luminous medals and matching client-name colors', () => {
  for (const place of [1,2,3]) {
    assert.match(css, new RegExp('rank-top-' + place + ' \\.rank-medal-svg'));
    assert.match(css, new RegExp('rank-top-' + place + ' \\.rank-name'));
  }
  assert.match(css, /#b17a08/);
  assert.match(css, /#7186a7/);
  assert.match(css, /#b66539/);
  assert.match(css, /--medal-face,#8b5cf6/);
});

test('shared ranking image repeats the half-wreath and podium glow', () => {
  assert.match(script, /quadraticCurveTo\(cx-25,cy\+15,cx-23,cy-1\)/);
  assert.match(script, /shadowBlur=topThree\?17:9/);
  assert.match(script, /shadowBlur=9;\}ctx\.fillText\(name,215,y\+43\)/);
});
