const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('catalog navigation exposes Stock, Archivadas and the existing Publicador', () => {
  const html = read('index.html');
  const script = read('script.js');
  assert.match(html, /id="viewCatalog"/);
  assert.match(html, /data-catalog-tab="active"/);
  assert.match(html, /data-catalog-tab="archived"/);
  assert.match(html, /data-catalog-tab="publisher"/);
  assert.match(html, /data-view="catalog" data-nav-key="catalog"/);
  assert.match(script, /catalog:\s*\{label:'Catálogo'.*view:'catalog'\}/);
  assert.match(script, /getElementById\('viewCatalog'\)/);
});

test('existing publisher saves the current garment and optional photo to the catalog repository', () => {
  const html = read('index.html');
  const publisher = read('js/features/publisher/garment-publisher.js');
  assert.match(html, /id="publisherSaveToCatalog"/);
  assert.match(publisher, /repository\.createItem\(/);
  assert.match(publisher, /repository\.uploadPhoto\(pendingCatalogItemId, pendingCatalogPhoto, 0\)/);
  assert.match(publisher, /feritapp:catalog-item-saved/);
});

test('catalog view uses repository lifecycle operations and safe text rendering', () => {
  const view = read('js/features/catalog/catalog-view.js');
  const entry = read('js/features/catalog/entry.js');
  assert.match(entry, /initCatalogView\(\)/);
  assert.match(view, /repository\.listItems\(\{ lifecycleStatus: requestedTab \}\)/);
  assert.match(view, /repository\.archiveItem\(item\.id\)/);
  assert.match(view, /repository\.restoreItem\(item\.id\)/);
  assert.match(view, /repository\.deleteItem\(item\.id\)/);
  assert.match(view, /repository\.assignItem\(item\.id, clientName\)/);
  assert.match(view, /sale\.pagado \|\| sale\.entregado/);
  assert.match(view, /Reasignación no disponible/);
  assert.match(view, /feritapp:sales-reload-requested/);
  assert.match(view, /if \(item\.sale\)/);
  assert.match(view, /control\.disabled = true/);
  assert.match(view, /Categoría, artículo y precio se editan desde Ventas/);
  assert.match(view, /feritapp:sales-loaded/);
  assert.match(view, /window\.addEventListener\('feritapp:sales-changed', function\(\) \{\s*if \(repository\) loadItems\(\);\s*\}\);/);


  assert.match(view, /repository\.updateItem\(item\.id/);
  assert.match(view, /repository\.setPublicationStatus\(item\.id, nextStatus\)/);
  assert.match(view, /Cliente: ' \+ \(sale\.cliente/);
  assert.match(view, /Pago: ' \+ \(sale\.pagado/);
  assert.match(view, /Entrega: ' \+ \(sale\.entregado/);
  assert.match(view, /JSON\.parse\(String\(formData\.get\('measurements'\)/);
  assert.match(view, /heading\.textContent = item\.article/);
  assert.doesNotMatch(view, /\.innerHTML\s*=/);
});


test('Sales and Catalog integration assets use fresh cache versions', () => {
  const html = read('index.html');
  const entry = read('js/features/catalog/entry.js');
  assert.match(html, /script\.js\?v=12\.138/);
  assert.match(html, /catalog\\/entry\\.js\\?v=6/);
  assert.match(entry, /catalog-view\.js\?v=6/);
});

test('confirmed Sales updates and deletions notify the Catalog refresh listener', () => {
  const script = read('script.js');
  const view = read('js/features/catalog/catalog-view.js');
  assert.match(script, /function notifyCatalogSalesChanged\(\)\s*\{\s*window\.dispatchEvent\(new CustomEvent\('feritapp:sales-changed'\)\);\s*\}/);
  assert.match(script, /if\(!upd\.data \|\| upd\.data\.length!==1\)[\s\S]*?notifyCatalogSalesChanged\(\);/);
  assert.match(script, /if\(!updRes\.data \|\| updRes\.data\.length!==1\)[\s\S]*?notifyCatalogSalesChanged\(\);/);
  assert.match(script, /if\(deletedIds\.size\)notifyCatalogSalesChanged\(\);/);
  assert.match(view, /window\.addEventListener\('feritapp:sales-changed', function\(\) \{\s*if \(repository\) loadItems\(\);\s*\}\);/);
});
