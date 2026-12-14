const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');

test('ranking renders metallic podium medals and violet rosettes for places 4–8', () => {
  assert.ok(script.includes('const medalTopThree=index<3'));
  assert.ok(script.includes('rank-medal-podium'));
  assert.ok(script.includes('rank-medal-rosette-svg'));
  assert.ok(script.includes('text-anchor="middle" dominant-baseline="middle" x="42" y="\'+(medalTopThree?30:34)+\'"'));
  assert.ok(script.includes('M42 7C47 7 49 11 53 12C59 10 64 14 63 20'));
  assert.ok(script.includes('C37 63 31 62 29 56C23 58 18 53 20 46'));
  assert.ok(script.includes('cx="42" cy="35" r="17"'));
  assert.ok(script.includes('function buildRankingMedalSvg(index)'));
  assert.ok(script.includes('function loadRankingMedalImage(index)'));
  assert.ok(script.includes('const medal=buildRankingMedalSvg(index)'));
  assert.ok(script.includes('ctx.drawImage(medalImage,cx-46,cy-47,92,92)'));
  assert.ok(!script.includes('for(let point=0;point<32;point++)'));
  assert.ok(script.includes('M27 47C31 53 36 55 42 55C48 55 53 53 57 47'));
  assert.ok(script.includes('Zm-4 21c-1 5-4 7-9 7 1-5 4-7 9-7'));
  assert.ok(script.includes('[-7,21,-10,25,-15,25,-18,21,-13,19,-9,20]'));
  assert.ok(script.includes("ribbon:'#ffc52e'"));
  assert.ok(script.includes("ribbon:'#d8e5f8'"));
  assert.ok(script.includes("ribbon:'#f09a5b'"));
  assert.ok(script.includes("face:'#8b5cf6'"));
  assert.ok(script.includes("number:'#fff'"));
  assert.ok(css.includes('.rank-medal-rosette-svg .rank-medal-rosette{fill:#8b5cf6'));
  assert.ok(css.includes('.rank-medal-rosette-svg .rank-medal-number{fill:#fff!important'));
  assert.ok(css.includes('#viewRanking .rank-medal-svg{display:block!important;width:104px!important;height:104px!important'));
  assert.ok(css.includes('grid-template-columns:104px minmax(0,1fr) 142px!important'));
  assert.ok(!css.includes('/* Ranking: tres columnas estables, medalla con hojas laterales y podio luminoso. */'));
  assert.ok(css.includes('.rank-medal-podium .rank-medal-number{fill:#000!important'));
});

test('shared ranking image draws matching metallic medals and violet rosettes', () => {
  assert.ok(script.includes('Medallas del ranking: podio metálico con laureles; puestos 4–8 en roseta violeta.'));
  assert.ok(script.includes("number:'#000'"));
  assert.ok(script.includes("number:'#fff'"));
  assert.ok(script.includes("ctx.arc(cx,cy-1,20,0,Math.PI*2)"));
  assert.ok(script.includes('ctx.bezierCurveTo(47,7,49,11,53,12)'));
  assert.ok(script.includes('ctx.bezierCurveTo(37,63,31,62,29,56)'));
  assert.ok(!script.includes('for(let point=0;point<32;point++)'));
  assert.ok(script.includes("ctx.fillText(String(index+1),cx,cy-1)"));
});

test('podium borders retain metallic glow and customer labels stay centered', () => {
  for (const place of [1,2,3]) assert.ok(css.includes('#viewRanking .rank-top-' + place + ' .rank-name'));
  assert.ok(css.includes('0 0 10px 2px rgba(255,195,55,.48)'));
  assert.ok(css.includes('0 0 26px 5px rgba(255,184,35,.28)'));
  assert.ok(css.includes('0 0 10px 2px rgba(195,215,244,.48)'));
  assert.ok(css.includes('0 0 10px 2px rgba(235,147,96,.48)'));
  assert.ok(css.includes('inset 0 1px 0 rgba(255,248,210,.95)'));
  assert.ok(css.includes('inset 0 1px 0 rgba(255,255,255,.98)'));
  assert.ok(css.includes('inset 0 1px 0 rgba(255,238,220,.98)'));
  assert.ok(css.includes('box-shadow:0 0 0 1px rgba(255,211,91,.62)'));
  assert.ok(css.includes('box-shadow:0 0 0 1px rgba(232,150,104,.68)'));
  assert.ok(css.includes('text-align:center!important'));
  assert.ok(css.includes('justify-content:center!important'));
});


test('shared ranking image contains only place and customer name, never purchase metrics', () => {
  const shareStart = script.indexOf('async function shareCustomerRanking()');
  const shareEnd = script.indexOf('\n  }', shareStart);
  const share = script.slice(shareStart, shareEnd);
  assert.ok(share.includes('solo revela puesto y nombre'));
  assert.ok(!share.includes('includeTotals'));
  assert.ok(!share.includes('includeArticleCount'));
  assert.ok(!share.includes('client.count'));
  assert.ok(!share.includes('money(client.total)'));
  assert.ok(share.includes("'8° LUGAR'"));
});


test('ranking v2 defines a single responsive visual system for the app ranking', () => {
  assert.ok(css.includes('RANKING V2 — reconstrucción visual canónica'));
  assert.ok(css.includes('grid-template-columns:104px minmax(0,1fr) 142px!important'));
  assert.ok(css.includes('width:104px!important;height:104px!important'));
  assert.ok(css.includes('grid-template-columns:76px minmax(0,1fr) 66px!important'));
  assert.ok(css.includes('#viewRanking .rank-info{display:flex!important;flex-direction:column;align-items:center!important'));
  assert.ok(css.includes('#viewRanking .rank-metrics{display:flex!important;flex-direction:column;align-items:flex-end'));
});
