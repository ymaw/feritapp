const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');

test('ranking uses centered shared SVG medals for podium and violet rosettes', () => {
  assert.ok(script.includes('function buildRankingMedalSvg(index)'));
  assert.ok(script.includes('function loadRankingMedalImage(index)'));
  assert.ok(script.includes('const medal=buildRankingMedalSvg(index)'));
  assert.ok(script.includes('topThree?30:35'));
  assert.ok(script.includes('dominant-baseline:middle'));
  assert.ok(script.includes('M42 7C47 7 49 11 53 12'));
  assert.ok(script.includes('cx="42" cy="35" r="17"'));
  assert.ok(script.includes("number:'#fff'"));
  assert.ok(script.includes("number:'#000'"));
  assert.ok(css.includes('.rank-medal-rosette-svg .rank-medal-number{fill:#fff!important'));
  assert.ok(css.includes('.rank-medal-podium .rank-medal-number{fill:#000!important'));
});

test('ranking share reuses the exact app medal SVG and highlights compact top-three cards', () => {
  assert.ok(script.includes('const medalImages=await Promise.all(rows.map((_,index)=>loadRankingMedalImage(index)))'));
  assert.ok(script.includes('const rowHeights=rows.map((_,index)=>index<3?82:70)'));
  assert.ok(script.includes('const medalSize=topThree?66:54'));
  assert.ok(script.includes('ctx.drawImage(medalImage,rowX+22,rowY+(rowHgt-medalSize)/2,medalSize,medalSize)'));
  assert.ok(script.includes('const rowX=82,rowY=y,rowW=916,rowHgt=rowHeight,rowRadius=topThree?18:15'));
  assert.ok(script.includes('const podiumFills=['));
  assert.ok(script.includes('const podiumStrokes='));
  assert.ok(script.includes('const podiumGlows='));
  assert.ok(!script.includes('ctx.drawImage(medalImage,cx-46,cy-47,92,92)'));
});

test('shared ranking image only exposes place and customer name', () => {
  const start = script.indexOf('async function shareCustomerRanking()');
  const end = script.indexOf('  const shareRankingBtn=', start);
  const share = script.slice(start, end);
  assert.ok(share.includes('solo revela puesto y nombre'));
  assert.ok(!share.includes('client.count'));
  assert.ok(!share.includes('money(client.total)'));
  assert.ok(share.includes("'8° LUGAR'"));
});
