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
  assert.ok(html.includes('<span class="sidebar-item-label">Prendas</span>'));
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
  assert.match(publisher, /while \(pendingCatalogPhotoIndex < pendingCatalogPhotos\.length\)/);
  assert.match(publisher, /repository\.uploadPhoto\([\s\S]*?pendingCatalogPhotos\[pendingCatalogPhotoIndex\][\s\S]*?pendingCatalogPhotoIndex\s*\)/);
  assert.match(publisher, /repository\.assignItem\(pendingCatalogItemId, clientName\)/);
  assert.match(publisher, /feritapp:sales-reload-requested/);
  assert.match(publisher, /pendingCatalogCreated/);
  assert.match(publisher, /feritapp:catalog-item-saved/);
});

test('Publisher keeps structured data collapsed and reviews the automatically interpreted post', () => {
  const html = read('index.html');
  const publisher = read('js/features/publisher/garment-publisher.js');
  const cards = [...html.matchAll(/<details class="publisher-collapsible[^"]*"[^>]*>/g)].map(match => match[0]);
  assert.equal(cards.length, 2);
  assert.ok(cards.some(card => card.includes('publisher-data-editor') && /\shidden(?:\s|>)/.test(card)));
  assert.ok(cards.every(card => !/\sopen(?:\s|>)/.test(card)));
  assert.match(html, /id="publisherPostTextPreview"[^>]*contenteditable="true"/);
  assert.match(publisher, /const interpreted = interpretTranscript\(\)/);
  assert.doesNotMatch(publisher, /formDetails\\.scrollIntoView/);
});

test('Notes desktop hero and content share the same centered rail', () => {
  const css = read('css/app-layout-centering.css');
  assert.match(css, /#viewNotes > \.view-hero,[\s\S]*?#viewNotes > \.section-block/);
});

test('catalog view toggles its embedded publisher and Stock panels', () => {
  const view = read('js/features/catalog/catalog-view.js');
  const entry = read('js/features/catalog/entry.js');
  const css = read('css/facebook-garment-publisher.css');
  assert.match(entry, /initCatalogView\(\)/);
  assert.match(view, /publisherPanel\.hidden = !isPublisher/);
  assert.match(view, /newItemButton\.hidden = tab !== 'active'/);
  assert.match(view, /stockPanel\.hidden = isPublisher/);
  assert.match(view, /repository\.listItems\(\{ lifecycleStatus: requestedTab \}\)/);
  assert.match(view, /repository\.archiveItem\(item\.id\)/);
  assert.match(view, /repository\.restoreItem\(item\.id\)/);
  assert.match(view, /repository\.deleteItem\(item\.id\)/);
  assert.match(view, /repository\.assignItem\(item\.id, choice\.value\)/);
  assert.match(view, /sale\.pagado \|\| sale\.entregado/);
  assert.match(view, /const assignmentBlocked = Boolean\(sale && \(sale\.pagado \|\| sale\.entregado\)\)/);
  assert.match(view, /assignmentBlocked \? 'No disponible'/);
  assert.match(view, /assignmentAction\.disabled = true/);
  assert.match(view, /No se puede reasignar una prenda abonada/);
  assert.match(view, /No se puede reasignar una prenda entregada/);
  assert.match(view, /if \(item\.sale\)/);
  assert.match(view, /control\.disabled = true/);
  assert.doesNotMatch(view, /Categoría, artículo y precio se editan desde Ventas/);
  assert.match(view, /feritapp:sales-loaded/);
  assert.match(view, /repository\.updateItem\(item\.id/);
  assert.match(view, /repository\.setPublicationStatus\(item\.id, nextStatus\)/);
  assert.match(view, /async function prepareCatalogShare\(item\)/);
  assert.match(view, /async function completeCatalogShare\(item, prepared\)/);
  assert.match(view, /const sharePromise = navigator\.share\(shareData\)/);
  assert.match(view, /catalog-action-share-quick/);
  assert.match(view, /quickActions\.appendChild\(shareAction\)/);
  assert.match(view, /createAction\('f', 'secondary-btn catalog-action-share-quick'/);
  assert.match(view, /Compartir ' \+ \(item\.article \|\| 'prenda'\) \+ ' en Facebook/);
  assert.match(view, /preparedShare = await prepareCatalogShare\(item\)/);
  assert.match(view, /const facebookWindow = window.open\('https:\/\/www\.facebook\.com\//);
  assert.match(view, /Elegí Facebook para publicar la prenda/);
  assert.match(view, /fetch\(photos\[index\]\.signed_url,/);
  assert.match(view, /Marcar publicada/);

  assert.match(view, /formData\.get\('measurement:' \+ key\)/);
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
  assert.match(view, /catalog-item-measurements-grid/);
  assert.match(view, /measurementEntries\.forEach/);
  assert.match(view, /measurementsPreview\) content\.appendChild/);
  assert.match(css, /#viewCatalog \.catalog-item-measurements-grid\s*\{[\s\S]*?grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(view, /catalog-status-badge/);
  assert.match(view, /editAction\.innerHTML = '<svg[\s\S]*?Editar/);
  assert.match(view, /deleteAction\.innerHTML = '<svg[\s\S]*?Eliminar/);
  assert.doesNotMatch(view, /\.innerHTML\s*=\s*(?:item|data|record)\./);
});

test('asset cache versions are advanced for the unified view', () => {
  const html = read('index.html');
  const entry = read('js/features/catalog/entry.js');
  assert.match(html, /script\.js\?v=12\.164-feri-navigation-safe/);
  assert.match(html, /publisher\/entry\.js\?v=16/);
  assert.match(html, /catalog\/entry\.js\?v=10/);
  assert.match(entry, /catalog-view\.js\?v=18/);
  assert.match(html, /facebook-garment-publisher\.css\?v=47/);
});

test('each Prendas header has one explicit accent and no duplicate pseudo or border accent', () => {
  const html = read('index.html');
  const css = read('css/app-layout-centering.css');
  assert.equal((html.match(/class="catalog-hero-divider"/g) || []).length, 3);
  assert.match(css, /#viewCatalog \.catalog-hero \*::before,[\s\S]*?#viewCatalog \.catalog-hero \*::after/);
  assert.match(css, /#viewCatalog \.catalog-hero \* \{[\s\S]*?border-inline-start: 0 !important/);
  assert.match(css, /#viewCatalog \.catalog-hero > \.catalog-hero-divider \{[\s\S]*?width: 3px !important[\s\S]*?background: linear-gradient/);
  assert.match(html, /app-layout-centering\.css\?v=24/);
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

test('New garment action sits in its own Prendas toolbar, outside Stock and tabs', () => {
  const html = read('index.html');
  const view = read('js/features/catalog/catalog-view.js');
  const css = read('css/facebook-garment-publisher.css');
  const actionIndex = html.indexOf('id="catalogNewItemBtn"');
  const tabsIndex = html.indexOf('class="catalog-tabs"');
  const stockIndex = html.indexOf('class="catalog-stock-panel"');
  assert.ok(actionIndex > html.indexOf('id="viewCatalog"'));
  assert.ok(actionIndex < tabsIndex);
  assert.ok(actionIndex < stockIndex);
  assert.ok(html.includes('<div class="catalog-create-action">'));
  assert.ok(html.includes('<span>Nueva prenda</span>'));
  assert.equal((html.match(/id="catalogNewItemBtn"/g) || []).length, 1);
  assert.doesNotMatch(html, /catalog-stock-actions/);
  assert.match(view, /newItemButton\.hidden = tab !== 'active'/);
  assert.match(css, /#viewCatalog > \.catalog-create-action[\s\S]*?justify-content: flex-end/);
  assert.match(css, /#sidebar \.sidebar-item\[data-nav-key="catalog"\][\s\S]*?align-items: center[\s\S]*?gap: \.28em/);
  assert.match(css, /\.sidebar-garment-icon[\s\S]*?flex: 0 0 1em[\s\S]*?width: 1em/);
  assert.match(read('index.html'), /facebook-garment-publisher\.css\?v=47/);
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


test('Stock summary orders title, thumbnail and badges and exposes quick edit/delete actions', () => {
  const view = read('js/features/catalog/catalog-view.js');
  const css = read('css/facebook-garment-publisher.css');
  assert.match(view, /content\.append\(heading, media, meta, price, publication\)/);
  assert.match(view, /quickActions\.append\(editAction, deleteAction\)/);
  assert.match(view, /editAction\.innerHTML = '<svg[\s\S]*?Editar/);
  assert.match(view, /deleteAction\.innerHTML = '<svg[\s\S]*?Eliminar/);
  assert.doesNotMatch(view, /actions\.appendChild\(createAction\('Editar prenda'/);
  assert.doesNotMatch(view, /actions\.appendChild\(createAction\('Eliminar definitivamente'/);
  assert.match(view, /catalog-item-measurement--long-label/);
  assert.match(view, /requestDeleteItem\(item\)/);
  assert.match(css, /catalog-item-quick-actions/);
  assert.match(css, /grid-template-columns: minmax\(0, 1fr\) 20px !important/);
  assert.match(css, /catalog-item-thumbnail[\s\S]*?height: 116px !important/);
  assert.match(css, /catalog-item-summary-badges[\s\S]*?grid-row: 3 !important/);
  assert.match(css, /catalog-item-quick-actions button[\s\S]*?min-height: 29px !important/);
});

test('Prendas header divider spans its full text block and navigation icon is compact', () => {
  const css = read('css/facebook-garment-publisher.css');
  assert.match(css, /catalog-hero > \.catalog-hero-divider[\s\S]*?align-self: stretch !important[\s\S]*?max-height: none !important/);
  assert.match(css, /sidebar-garment-icon svg[\s\S]*?18px !important/);
  assert.match(css, /bottomNav \.nav-icon svg[\s\S]*?18px !important/);
});

test('Stock and catalog editor display every front-rise key as Tiro', () => {
  const view = read('js/features/catalog/catalog-view.js');
  assert.match(view, /front_rise: 'Tiro'/);
  assert.match(view, /frontRise: 'Tiro'/);
  assert.match(view, /'front rise': 'Tiro'/);
  assert.match(view, /'front-rise': 'Tiro'/);
  assert.doesNotMatch(view, /Tiro Delantero/);
  assert.match(view, /confirmCatalogAction\(/);
  assert.match(view, /requestDeleteItem\(item\)/);
});

test('Client assignment uses a branded dialog and can safely return an unpaid item to Stock', () => {
  const view = read('js/features/catalog/catalog-view.js');
  const repository = read('js/features/catalog/catalog-repository.js');
  const css = read('css/facebook-garment-publisher.css');
  assert.match(view, /requestClientAssignment\(item, Boolean\(sale\)\)/);
  assert.match(view, /catalog-assign-dialog/);
  assert.match(view, /Guardar cliente/);
  assert.match(view, /Quitar cliente/);
  assert.match(view, /repository\.unassignItem\(item\.id\)/);
  assert.match(repository, /\.eq\('pagado', false\)[\s\S]*?\.eq\('entregado', false\)/);
  assert.match(repository, /No se puede quitar el cliente: la venta no existe o está abonada\/entregada/);
  assert.match(css, /\.catalog-assign-backdrop/);
  assert.match(css, /\.catalog-assign-dialog/);
});

test('Grouped Sales editor can save after removing every article, returning linked garments to Stock', () => {
  const script = read('script.js');
  assert.match(script, /if\(rowEls\.length === 0 && !editingClientSalesIds\)/);
  assert.match(script, /const removedIds = existingIds\.filter/);
  assert.match(script, /scheduleUndoableDeletion\([\s\S]*?deleteSalesRowsAndVerify\(removedIds/);
  assert.match(script, /if\(deletedIds\.size\)notifyCatalogSalesChanged\(\)/);
});



test('Expanded Stock preview opens the garment photo in an in-app viewer and closes with X or Escape', () => {
  const view = read('js/features/catalog/catalog-view.js');
  const css = read('css/facebook-garment-publisher.css');
  assert.match(view, /catalog-item-image-open/);
  assert.match(view, /openCatalogImage\(firstPhoto\.signed_url, image\.alt\)/);
  assert.match(view, /catalog-image-viewer-close/);
  assert.match(view, /Cerrar imagen ampliada/);
  assert.match(view, /event\.key === 'Escape'/);
  assert.match(css, /\.catalog-image-viewer\s*\{/);
  assert.match(css, /\.catalog-image-viewer-close\s*\{[\s\S]*?position:\s*absolute[\s\S]*?right:/);
});

test('Expanded Stock measurements use the card width on desktop while preserving two columns on mobile', () => {
  const css = read('css/facebook-garment-publisher.css');
  assert.match(css, /@media \(min-width:\s*900px\)[\s\S]*?catalog-item-measurements-grid\s*\{[\s\S]*?grid-template-columns:\s*repeat\(auto-fit,\s*minmax\(118px,\s*1fr\)\)/);
  assert.match(css, /#viewCatalog \.catalog-item-measurements-grid\s*\{[\s\S]*?grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
});


test('Prendas keeps the three tabs on one compact row and highlights the active tab', () => {
  const css = read('css/facebook-garment-publisher.css');
  assert.match(css, /@media \(max-width: 439px\)[\s\S]*?grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(css, /catalog-section-toolbar \.catalog-tab\.active[\s\S]*?border: 1\.5px solid var\(--primary\)/);
  assert.match(css, /#viewCatalog #viewPublisher > \.catalog-hero,[\s\S]*?display: none !important/);
  assert.match(css, /catalog-stock-panel > \.catalog-toolbar\.catalog-hero/);
  assert.match(css, /publisher-photo-hint[\s\S]*?font-size: 10px/);
});


test('Publicador category dropdown uses the branded searchable picker', () => {
  const publisher = read('js/features/publisher/garment-publisher.js');
  const css = read('css/category-picker.css');
  const html = read('index.html');
  assert.match(publisher, /publisher-category-picker/);
  assert.match(publisher, /publisher-category-menu/);
  assert.match(publisher, /category\.dispatchEvent\(new Event\('change'/);
  assert.match(css, /\.publisher-category-menu\s*\{/);
  assert.match(html, /category-picker\.css\?v=12\.128/);
});

test('native alert, confirm and prompt popups are replaced by FeritApp dialogs', () => {
  const script = read('script.js');
  const catalog = read('js/features/catalog/catalog-view.js');
  const dialogs = read('js/ui/app-dialogs.js');
  const html = read('index.html');
  assert.doesNotMatch(script, /(?:window\.(?:alert|confirm|prompt)|(?<![\w.])(?:alert|confirm|prompt))\s*\(/);
  assert.doesNotMatch(catalog, /window\.confirm\s*\(/);
  assert.match(script, /window\.FeritDialogs\.confirm/);
  assert.match(script, /window\.FeritDialogs\.prompt/);
  assert.match(dialogs, /fa-dialog-backdrop/);
  assert.match(html, /app-dialogs\.js\?v=1/);
  assert.ok(html.indexOf('app-dialogs.js') < html.indexOf('script.js'));
});


test('expanded Stock cards use compact mobile layout and wider desktop layout without losing content', () => {
  const css = read('css/facebook-garment-publisher.css');
  const view = read('js/features/catalog/catalog-view.js');
  assert.match(css, /\.catalog-item-card\s*\{\s*container-type:\s*inline-size/);
  assert.match(css, /grid-template-areas:[\s\S]*?"heading heading"[\s\S]*?"media meta"[\s\S]*?"measurements measurements"/);
  assert.match(css, /@container catalog-item \(min-width:\s*460px\)/);
  assert.match(css, /grid-template-areas:[\s\S]*?"media heading price"/);
  assert.match(css, /grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)!important/);
  assert.match(css, /grid-template-columns:\s*repeat\(auto-fit,\s*minmax\(112px,\s*1fr\)\)!important/);
  assert.match(css, /catalog-item-measurement--long-label/);
  assert.match(css, /catalog-commercial-readonly/);
  assert.match(css, /catalog-item-actions/);
  assert.match(css, /var\(--surface\)/);
  assert.match(css, /var\(--surface-2\)/);
  assert.match(css, /var\(--border\)/);
  assert.match(view, /content\.append\(heading, media, meta, price, publication\)/);
  assert.match(view, /measurementsPreview\) content\.appendChild/);
  assert.match(view, /content\.append\(commercial, actions\)/);
});



test('Stock action buttons stay compact in three columns on mobile and desktop', () => {
  const css = read('css/facebook-garment-publisher.css');
  const index = read('index.html');
  assert.match(css, /#viewCatalog \.catalog-item-quick-actions\s*\{[\s\S]*?display:\s*flex\s*!important/);
  assert.match(css, /#viewCatalog \.catalog-item-quick-actions button\s*\{[\s\S]*?max-width:\s*132px\s*!important/);
  assert.match(css, /\.catalog-item-actions button\s*\{[\s\S]*?min-height:\s*38px\s*!important[\s\S]*?height:\s*auto\s*!important[\s\S]*?padding:\s*7px 5px\s*!important/);
  assert.match(css, /@media\s*\(max-width:\s*380px\)[\s\S]*?min-height:\s*36px\s*!important/);
  assert.match(index, /facebook-garment-publisher\.css\?v=47/);
});


test('Stock editor accepts multiple photos and uploads each one without replacing existing photos', () => {
  const view = read('js/features/catalog/catalog-view.js');
  assert.match(view, /photoInput\.multiple = true/);
  assert.match(view, /Array\.from\(photoInput\.files \|\| \[\]\)/);
  assert.match(view, /for \(let index = 0; index < photos\.length; index \+= 1\)/);
  assert.match(view, /item\.photos\.length : 0\) \+ index/);
});

test('Publisher persists every selected photo when saving a garment to Stock', () => {
  const publisher = read('js/features/publisher/garment-publisher.js');
  assert.match(publisher, /pendingCatalogPhotos = selectedPhotos\.slice\(\)/);
  assert.match(publisher, /while \(pendingCatalogPhotoIndex < pendingCatalogPhotos\.length\)/);
  assert.match(publisher, /pendingCatalogPhotos\[pendingCatalogPhotoIndex\]/);
  assert.match(publisher, /pendingCatalogPhotoIndex \+= 1/);
  assert.doesNotMatch(publisher, /selectedPhotos\.length === 1 \? selectedPhoto : null/);
});

test('Stock action labels and measurement values remain readable in narrow cards', () => {
  const view = read('js/features/catalog/catalog-view.js');
  const css = read('css/facebook-garment-publisher.css');
  assert.match(view, /\? 'Marcar sin publicar' : 'Marcar publicada'/);
  assert.match(view, /assignmentBlocked \? 'No disponible' : \(sale \? 'Cliente' : 'Cliente'\)/);
  assert.match(css, /white-space:nowrap!important/);
  assert.match(css, /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)!important/);
  assert.match(css, /justify-content:space-between/);
});


test('editor de Stock organiza observaciones, acciones y carga de fotografías', () => {
  const source = read('js/features/catalog/catalog-view.js');
  const styles = read('css/facebook-garment-publisher.css');
  assert.match(source, /catalog-editor-observations/);
  assert.match(source, /observationsField, photoField/);
  assert.match(source, /catalog-editor-photo-picker/);
  assert.ok(source.includes("createEditorField('Precio (ARS)', 'price', item.price, 'text')"));
  assert.ok(source.includes("control.inputMode = 'numeric'"));
  assert.match(source, /fotografías seleccionadas/);
  assert.ok(styles.includes('#viewCatalog .catalog-editor .catalog-editor-actions button'));
  assert.ok(styles.includes('min-width:104px!important;'));
  assert.ok(styles.includes('padding:8px 14px!important;'));
  assert.ok(styles.includes('#viewCatalog .catalog-editor .catalog-editor-observations textarea'));
  assert.ok(styles.includes('min-height:104px!important;'));
  assert.ok(styles.includes('#viewCatalog .catalog-editor .catalog-editor-photo-picker'));
  assert.ok(styles.includes('border:1px dashed'));
});


test('Stock photo picker avoids repeating the section title', () => {
  const view = read('js/features/catalog/catalog-view.js');
  const css = read('css/feri-assistant.css');
  assert.match(view, /photoPicker\.setAttribute\('aria-label', 'Agregar fotografías'\)/);
  assert.doesNotMatch(view, /photoPickerText\.textContent = 'Elegir fotografías'/);
  assert.match(css, /catalog-editor-photo-picker-text\{display:none!important/);
});


test('Stock photo picker is minimal and aligned on desktop and mobile', () => {
  const styles = read('css/facebook-garment-publisher.css');
  assert.match(styles, /grid-template-areas:"title picker" "help picker"/);
  assert.match(styles, /grid-template-columns:minmax\(0,1fr\) 40px/);
  assert.match(styles, /catalog-editor-photo-picker-text\{display:none!important/);
  assert.match(styles, /@media\(min-width:700px\)/);
});


test('Stock photo field does not repeat explanatory legend', () => {
  const source = read('js/features/catalog/catalog-view.js');
  assert.doesNotMatch(source, /Se agregan a las fotografías existentes/);
  assert.match(source, /photoField\.append\(photoLabel, photoPicker\)/);
});


test('Stock Facebook quick action follows FeritApp theme and adjacent quick-action height', () => {
  const css = read('css/facebook-garment-publisher.css');
  assert.match(css, /catalog-action-share-quick[\s\S]*?height: 29px !important/);
  assert.match(css, /catalog-action-share-quick[\s\S]*?background: color-mix\(in srgb, var\(--primary-soft\) 10%, var\(--surface\)\)/);
  assert.doesNotMatch(css, /catalog-action-share-quick[\s\S]*?#1877f2/);
});
