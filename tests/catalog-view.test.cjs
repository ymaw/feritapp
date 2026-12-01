const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('Prendas is one visible area with Publicador, Stock and Archivadas tabs', () => {
  const html = read('index.html');
  const script = read('script.js');
  const start = html.indexOf('<div class="app-view" id="viewCatalog"');
  const publisher = html.indexOf('id="viewPublisher"', start);
  const stock = html.indexOf('class="catalog-stock-panel"', start);
  assert.ok(start >= 0 && publisher > start && stock > publisher);
  assert.match(html, /<h2><span class="catalog-garment-icon"[\s\S]*?<\/h2>/);
  assert.match(html, /data-catalog-tab="publisher"/);
  assert.match(html, /data-catalog-tab="active"/);
  assert.match(html, /data-catalog-tab="archived"/);
  assert.match(html, /id="viewPublisher" class="catalog-publisher-panel"[\s\S]*?<div class="catalog-toolbar view-hero sales-heading-card catalog-hero">/);
  assert.match(html, /<div class="catalog-toolbar view-hero sales-heading-card catalog-hero">[\s\S]*?id="catalogListTitle"/);
  assert.match(html, /data-view="catalog" data-nav-key="catalog"[^>]*><span class="sidebar-garment-icon">/);
  assert.doesNotMatch(html, /data-view="publisher"/);
  assert.doesNotMatch(html, /<h2>Catálogo de prendas<\/h2>/);
  assert.match(script, /catalog:'Prendas'/);
  assert.match(script, /catalog:\{label:'Prendas',icon:'<svg[\s\S]*?view:'catalog'\}/);
  assert.doesNotMatch(script, /publisher:\{label:'Publicador'/);
  assert.match(script, /key === 'publisher' \? 'catalog' : key/);
});

test('Publicador saves the garment, optional photo and optional client link into Stock', () => {
  const html = read('index.html');
  const publisher = read('js/features/publisher/garment-publisher.js');
  assert.match(html, /id="publisherSaveToCatalog"[^>]*>Guardar prenda/);
  assert.match(html, /id="publisherClientName"[^>]*list="clientsDatalist"/);
  assert.match(publisher, /repository\.createItem\(pendingCatalogPayload\)/);
  assert.match(publisher, /repository\.uploadPhoto\(pendingCatalogItemId, pendingCatalogPhoto, 0\)/);
  assert.match(publisher, /repository\.assignItem\(pendingCatalogItemId, clientName\)/);
  assert.match(publisher, /feritapp:sales-reload-requested/);
  assert.match(publisher, /pendingCatalogCreated/);
  assert.match(publisher, /feritapp:catalog-item-saved/);
});

test('Interpretar opens and scrolls to garment data; publisher cards start collapsed', () => {
  const html = read('index.html');
  const publisher = read('js/features/publisher/garment-publisher.js');
  const cards = [...html.matchAll(/<details class="publisher-collapsible"[^>]*>/g)].map(match => match[0]);
  assert.equal(cards.length, 2);
  assert.ok(cards.every(card => !/\sopen(?:\s|>)/.test(card)));
  assert.match(publisher, /formDetails\.open = true/);
  assert.match(publisher, /formDetails\.scrollIntoView/);
});

test('Notes desktop hero and content share the same centered rail', () => {
  const css = read('css/app-layout-centering.css');
  assert.match(css, /#viewNotes > \.view-hero,[\s\S]*?#viewNotes > \.section-block/);
});

test('catalog view toggles its embedded publisher and Stock panels', () => {
  const view = read('js/features/catalog/catalog-view.js');
  const entry = read('js/features/catalog/entry.js');
  assert.match(entry, /initCatalogView\(\)/);
  assert.match(view, /publisherPanel\.hidden = !isPublisher/);
  assert.match(view, /newItemButton\.hidden = tab !== 'active'/);
  assert.match(view, /stockPanel\.hidden = isPublisher/);
  assert.match(view, /repository\.listItems\(\{ lifecycleStatus: requestedTab \}\)/);
  assert.match(view, /repository\.archiveItem\(item\.id\)/);
  assert.match(view, /repository\.restoreItem\(item\.id\)/);
  assert.match(view, /repository\.deleteItem\(item\.id\)/);
  assert.match(view, /repository\.assignItem\(item\.id, clientName\)/);
  assert.match(view, /sale\.pagado \|\| sale\.entregado/);
  assert.match(view, /Reasignación no disponible/);
  assert.match(view, /if \(item\.sale\)/);
  assert.match(view, /control\.disabled = true/);
  assert.match(view, /Categoría, artículo y precio se editan desde Ventas/);
  assert.match(view, /feritapp:sales-loaded/);
  assert.match(view, /repository\.updateItem\(item\.id/);
  assert.match(view, /repository\.setPublicationStatus\(item\.id, nextStatus\)/);
  assert.match(view, /JSON\.parse\(String\(formData\.get\('measurements'\)/);
  assert.match(view, /heading\.textContent = item\.article/);
  assert.match(view, /catalog-item-summary/);
  assert.match(view, /catalog-item-thumbnail/);
  assert.match(view, /catalog-price-badge/);
  assert.match(view, /priceBadge\.textContent = '\$'/);
  assert.match(view, /summaryBadges\.append\(priceBadge, publicationBadge, clientBadge\)/);
  assert.doesNotMatch(view, /catalog-item-summary-price/);
  assert.match(view, /catalog-item-disclosure/);
  assert.match(view, /summary\.append\(summaryCopy, thumbnail, summaryBadges, disclosure\)/);
  assert.match(view, /Actualizar prenda/);
  assert.match(view, /Medidas \(cm\)/);
  assert.match(view, /measurementLabels/);
  assert.match(view, /repository\.uploadPhoto\(item\.id, photo/);
  assert.match(view, /type = 'file'/);
  assert.doesNotMatch(view, /Medidas \(JSON\)/);
  assert.match(view, /aria-expanded/);
  assert.match(view, /catalog-item-details/);
  assert.match(view, /catalog-status-badge/);
  assert.doesNotMatch(view, /\.innerHTML\s*=/);
});

test('asset cache versions are advanced for the unified view', () => {
  const html = read('index.html');
  const entry = read('js/features/catalog/entry.js');
  assert.match(html, /script\.js\?v=12\.141/);
  assert.match(html, /publisher\/entry\.js\?v=11/);
  assert.match(html, /catalog\/entry\.js\?v=8/);
  assert.match(entry, /catalog-view\.js\?v=13/);
  assert.match(html, /facebook-garment-publisher\.css\?v=20/);
});

test('confirmed Sales updates and deletions notify the Stock refresh listener', () => {
  const script = read('script.js');
  const view = read('js/features/catalog/catalog-view.js');
  assert.match(script, /function notifyCatalogSalesChanged\(\)\s*\{\s*window\.dispatchEvent\(new CustomEvent\('feritapp:sales-changed'\)\);\s*\}/);
  assert.match(script, /if\(!upd\.data \|\| upd\.data\.length!==1\)[\s\S]*?notifyCatalogSalesChanged\(\);/);
  assert.match(script, /if\(!updRes\.data \|\| updRes\.data\.length!==1\)[\s\S]*?notifyCatalogSalesChanged\(\);/);
  assert.match(script, /if\(deletedIds\.size\)notifyCatalogSalesChanged\(\);/);
  assert.match(view, /window\.addEventListener\('feritapp:sales-changed', function\(\) \{\s*if \(repository\) loadItems\(\);\s*\}\);/);
});


test('publisher desktop rail and share actions are aligned and visually consistent', () => {
  const html = read('index.html');
  const css = read('css/facebook-garment-publisher.css');
  assert.match(html, /class="save-btn" id="publisherSaveToCatalog"/);
  assert.match(html, /class="save-btn" id="publisherCopy"/);
  assert.match(html, /class="save-btn" id="publisherShare"/);
  assert.match(css, /#viewCatalog #viewPublisher\s*\{[\s\S]*?width:\s*100%[\s\S]*?margin:\s*0/);
  assert.match(css, /grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /#viewCatalog #viewPublisher \.publisher-share-actions > button/);
});

test('New garment action is separated from the Stock heading and hidden in Archivadas', () => {
  const view = read('js/features/catalog/catalog-view.js');
  const css = read('css/facebook-garment-publisher.css');
  assert.match(view, /newItemButton\.hidden = tab !== 'active'/);
  assert.match(css, /#viewCatalog \.catalog-toolbar\s*\{[\s\S]*?flex-direction:\s*column/);
  assert.match(css, /#viewCatalog #catalogNewItemBtn\[hidden\]/);
});


test('Prendas primary actions stay compact on desktop without changing mobile full-width behavior', () => {
  const css = read('css/facebook-garment-publisher.css');
  assert.match(css, /@media \(min-width: 900px\)[\s\S]*?#catalogNewItemBtn[\s\S]*?width: auto[\s\S]*?padding: 9px 15px/);
  assert.match(css, /#publisherUseTranscript[\s\S]*?width: auto[\s\S]*?max-width: 280px[\s\S]*?white-space: nowrap/);
  assert.match(css, /publisher-transcript-footer > span[\s\S]*?flex: 1 1 auto/);
  assert.match(read('index.html'), /facebook-garment-publisher\\.css\\?v=20/);
});


test('Stock previews show publication/client badges and expand on click or keyboard', () => {
  const view = read('js/features/catalog/catalog-view.js');
  const css = read('css/facebook-garment-publisher.css');
  assert.match(view, /summary\.addEventListener\('click'/);
  assert.match(view, /summary\.setAttribute\('aria-expanded', String\(expanded\)\)/);
  assert.match(view, /Publicado/);
  assert.match(view, /Sin publicar/);
  assert.match(view, /catalog-client-badge/);
  assert.match(css, /grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /\.catalog-status-badge\.is-published/);
  assert.match(css, /\.catalog-status-badge\.is-unpublished/);
});
/);
  assert.match(view, /const publicationBadge = document\.createElement\('span'\)/);
  assert.match(view, /summaryBadges\.append\(priceBadge, publicationBadge, clientBadge\)/);
  assert.doesNotMatch(view, /catalog-item-summary-price/);
  assert.match(view, /catalog-item-disclosure/);
  assert.match(view, /summary\.append\(summaryCopy, thumbnail, summaryBadges, disclosure\)/);
  assert.match(view, /Actualizar prenda/);
  assert.match(view, /Medidas \(cm\)/);
  assert.match(view, /measurementLabels/);
  assert.match(view, /repository\.uploadPhoto\(item\.id, photo/);
  assert.match(view, /type = 'file'/);
  assert.doesNotMatch(view, /Medidas \(JSON\)/);
  assert.match(view, /aria-expanded/);
  assert.match(view, /catalog-item-details/);
  assert.match(view, /catalog-status-badge/);
  assert.doesNotMatch(view, /\.innerHTML\s*=/);
});

test('asset cache versions are advanced for the unified view', () => {
  const html = read('index.html');
  const entry = read('js/features/catalog/entry.js');
  assert.match(html, /script\.js\?v=12\.141/);
  assert.match(html, /publisher\/entry\.js\?v=11/);
  assert.match(html, /catalog\/entry\.js\?v=8/);
  assert.match(entry, /catalog-view\\.js\\?v=13/);
});

test('confirmed Sales updates and deletions notify the Stock refresh listener', () => {
  const script = read('script.js');
  const view = read('js/features/catalog/catalog-view.js');
  assert.match(script, /function notifyCatalogSalesChanged\(\)\s*\{\s*window\.dispatchEvent\(new CustomEvent\('feritapp:sales-changed'\)\);\s*\}/);
  assert.match(script, /if\(!upd\.data \|\| upd\.data\.length!==1\)[\s\S]*?notifyCatalogSalesChanged\(\);/);
  assert.match(script, /if\(!updRes\.data \|\| updRes\.data\.length!==1\)[\s\S]*?notifyCatalogSalesChanged\(\);/);
  assert.match(script, /if\(deletedIds\.size\)notifyCatalogSalesChanged\(\);/);
  assert.match(view, /window\.addEventListener\('feritapp:sales-changed', function\(\) \{\s*if \(repository\) loadItems\(\);\s*\}\);/);
});


test('publisher desktop rail and share actions are aligned and visually consistent', () => {
  const html = read('index.html');
  const css = read('css/facebook-garment-publisher.css');
  assert.match(html, /class="save-btn" id="publisherSaveToCatalog"/);
  assert.match(html, /class="save-btn" id="publisherCopy"/);
  assert.match(html, /class="save-btn" id="publisherShare"/);
  assert.match(css, /#viewCatalog #viewPublisher\s*\{[\s\S]*?width:\s*100%[\s\S]*?margin:\s*0/);
  assert.match(css, /grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /#viewCatalog #viewPublisher \.publisher-share-actions > button/);
});

test('New garment action is separated from the Stock heading and hidden in Archivadas', () => {
  const view = read('js/features/catalog/catalog-view.js');
  const css = read('css/facebook-garment-publisher.css');
  assert.match(view, /newItemButton\.hidden = tab !== 'active'/);
  assert.match(css, /#viewCatalog \.catalog-toolbar\s*\{[\s\S]*?flex-direction:\s*column/);
  assert.match(css, /#viewCatalog #catalogNewItemBtn\[hidden\]/);
});


test('Prendas primary actions stay compact on desktop without changing mobile full-width behavior', () => {
  const css = read('css/facebook-garment-publisher.css');
  assert.match(css, /@media \(min-width: 900px\)[\s\S]*?#catalogNewItemBtn[\s\S]*?width: auto[\s\S]*?padding: 9px 15px/);
  assert.match(css, /#publisherUseTranscript[\s\S]*?width: auto[\s\S]*?max-width: 280px[\s\S]*?white-space: nowrap/);
  assert.match(css, /publisher-transcript-footer > span[\s\S]*?flex: 1 1 auto/);
  assert.match(read('index.html'), /facebook-garment-publisher\\.css\\?v=20/);
});


test('Stock previews show publication/client badges and expand on click or keyboard', () => {
  const view = read('js/features/catalog/catalog-view.js');
  const css = read('css/facebook-garment-publisher.css');
  assert.match(view, /summary\.addEventListener\('click'/);
  assert.match(view, /summary\.setAttribute\('aria-expanded', String\(expanded\)\)/);
  assert.match(view, /Publicado/);
  assert.match(view, /Sin publicar/);
  assert.match(view, /catalog-client-badge/);
  assert.match(css, /grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /\.catalog-status-badge\.is-published/);
  assert.match(css, /\.catalog-status-badge\.is-unpublished/);
});
