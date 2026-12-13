const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');

test('ranking app renders medal rosettes with hanging ribbons', () => {
  assert.match(script, /rank-medal-ribbon/);
  assert.match(script, /rank-medal-face/);
  assert.match(script, /aria-label="Puesto '\+\(index\+1\)/);
  assert.match(css, /#viewRanking \.rank-medal-ribbon/);
  assert.match(css, /#viewRanking \.rank-medal-face/);
});

test('only the top three medals use gold, silver and bronze; remaining places use FeritApp purple', () => {
  assert.match(css, /\.rank-top-1 \.rank-medal-face[\s\S]*?radial-gradient/);
  assert.match(css, /\.rank-top-2 \.rank-medal-face[\s\S]*?radial-gradient/);
  assert.match(css, /\.rank-top-3 \.rank-medal-face[\s\S]*?radial-gradient/);
  assert.match(css, /#viewRanking \.rank-medal-face[\s\S]*?#[0-9a-f]{6}/i);
  assert.match(script, /const metals=\[[\s\S]*?#fff1a3[\s\S]*?#ffffff[\s\S]*?#ffdfc1/);
  assert.match(script, /dark\?'#c4b5fd':'#8b5cf6'/);
});

test('shared ranking image draws rosette medals and ribbon tails for every position', () => {
  assert.match(script, /Medalla tipo roseta con listones/);
  assert.match(script, /point<32/);
  assert.match(script, /point%2===0\?35:30/);
  assert.match(script, /const colors=metals\[index\]\|\|\[dark\?'#c4b5fd':'#8b5cf6'/);
});
