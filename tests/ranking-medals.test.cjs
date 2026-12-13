const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');

test('ranking app renders one circular medal with ascending laurels and exactly two ribbons', () => {
  assert.match(script, /rank-medal-svg/);
  assert.match(script, /rank-medal-wreath/);
  assert.match(script, /rank-medal-ribbon/);
  const ribbonPaths = script.match(/<path class="rank-medal-ribbon"/g) || [];
  assert.equal(ribbonPaths.length, 2);
  assert.match(script, /M31 58C16 52 9 38 12 23/);
  assert.match(script, /aria-label="Puesto '\+\(index\+1\)/);
  assert.match(css, /#viewRanking \.rank-medal-svg/);
  assert.match(css, /#viewRanking \.rank-medal-wreath/);
  assert.match(css, /#viewRanking \.rank-medal-ribbon/);
  assert.doesNotMatch(css, /rank-medal-rosette|rank-medal-face/);
});

test('medal does not add a plaque or hide ranking information', () => {
  assert.match(css, /#viewRanking \.rank-item\{[^}]*overflow:visible!important/);
  assert.match(css, /grid-template-columns:76px minmax\(0,1fr\) 88px/);
  assert.match(css, /#viewRanking \.rank-medal\{[^}]*background:none!important/);
  assert.doesNotMatch(css, /#viewRanking \.rank-item\{[^}]*overflow:hidden/);
});

test('only the top three medals use gold, silver and bronze; remaining places use FeritApp colors', () => {
  assert.match(css, /\.rank-top-1 \.rank-medal\{[^}]*--medal-face:#f5bd32/);
  assert.match(css, /\.rank-top-2 \.rank-medal\{[^}]*--medal-face:#cbd6e6/);
  assert.match(css, /\.rank-top-3 \.rank-medal\{[^}]*--medal-face:#dc8750/);
  assert.match(css, /--medal-face,#8b5cf6/);
  assert.match(script, /dark\?'#c4b5fd':'#8b5cf6'/);
});

test('shared ranking image draws the same circular medal, ascending laurels and two ribbons', () => {
  assert.match(script, /Medalla circular sin placa/);
  assert.match(script, /for\(const dx of \[-8,8\]\)/);
  assert.match(script, /for\(const side of \[-1,1\]\)/);
  assert.match(script, /ctx\.fillText\(String\(index\+1\),cx,cy\)/);
});
