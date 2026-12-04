const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const script = fs.readFileSync('script.js', 'utf8');

test('deferred sales deletion confirms every requested row before completion', () => {
  assert.match(script, /async function deleteSalesRowsAndVerify\(ids, onDeleted\)/);
  assert.match(script, /from\('sales'\)\.delete\(\)\.in\('id',expectedIds\)\.select\('id'\)/);
  assert.match(script, /const missingIds=expectedIds\.filter\(function\(id\)\{return !deletedIds\.has\(id\);\}\)/);
  assert.match(script, /if\(missingIds\.length\)\{/);
});

test('individual, grouped, client-editor and history deletions share the verified path', () => {
  assert.match(script, /deleteSalesRowsAndVerify\(\[id\]/);
  assert.match(script, /deleteSalesRowsAndVerify\(uniqueIds/);
  assert.match(script, /deleteSalesRowsAndVerify\(removedIds/);
  assert.match(script, /deleteSalesRowsAndVerify\(historyIds/);
  assert.doesNotMatch(script, /from\('sales'\)\.delete\(\)\.neq\('id'/);
});

test('undo restores only sales whose deletion was not confirmed', () => {
  const undoRestoresOnlyUncommitted = /sales=sales\.concat\(removed\.filter\(function\(item\)\{return !confirmedDeletedIds\.has\(String\(item\.id\)\);\}\)\)/;
  const historyRestoresOnlyUncommitted = /sales=sales\.concat\(previousSales\.filter\(function\(item\)\{return !confirmedDeletedIds\.has\(String\(item\.id\)\);\}\)\)/;
  assert.match(script, undoRestoresOnlyUncommitted);
  assert.match(script, historyRestoresOnlyUncommitted);
  assert.match(script, /removedSales\.length!==removedIds\.length/);
  assert.match(script, /removed\.length!==uniqueIds\.length/);
});


test('confirmed sale deletions refresh Catalog and recover ambiguous network outcomes', () => {
  assert.match(script, /function notifyCatalogSalesChanged\(\)/);
  assert.match(script, /window\.dispatchEvent\(new CustomEvent\('feritapp:sales-changed'\)\)/);
  assert.match(script, /\.select\('id'\)\.in\('id',expectedIds\)/);
  assert.match(script, /if\(deletedIds\.size\)notifyCatalogSalesChanged\(\)/);
  assert.match(script, /Una desconexion puede ocurrir despues del COMMIT/);
});

test('Sales edits confirm returned rows and refresh linked Catalog fields', () => {
  assert.match(script, /upd\.data\.length!==1/);
  assert.match(script, /updRes\.data\.length!==1/);
  assert.match(script, /notifyCatalogSalesChanged\(\)/);
  assert.match(script, /catalog_item_id: row\.catalog_item_id \|\| null/);
});
