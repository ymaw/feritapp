const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

let catalog;
test.before(async () => {
  catalog = await import('../js/features/catalog/catalog-repository.js');
});

test('photo validation accepts JPEG, PNG and WebP within the 12 MiB limit', () => {
  assert.equal(catalog.validateCatalogPhotoFile({ type: 'image/jpeg', size: 1 }), 'jpg');
  assert.equal(catalog.validateCatalogPhotoFile({ type: 'image/png', size: 1024 }), 'png');
  assert.equal(catalog.validateCatalogPhotoFile({ type: 'image/webp', size: 12 * 1024 * 1024 }), 'webp');
});

test('photo validation rejects unsupported formats, empty and oversized files', () => {
  assert.throws(() => catalog.validateCatalogPhotoFile({ type: 'image/svg+xml', size: 100 }), /JPG, PNG o WebP/);
  assert.throws(() => catalog.validateCatalogPhotoFile({ type: 'image/jpeg', size: 0 }), /12 MiB/);
  assert.throws(() => catalog.validateCatalogPhotoFile({ type: 'image/png', size: 12 * 1024 * 1024 + 1 }), /12 MiB/);
  assert.throws(() => catalog.validateCatalogPhotoFile(null), /Selecciona una fotografia/);
});

test('repository requires the already authenticated application client', () => {
  assert.throws(() => catalog.createCatalogRepository(null), /instancia autenticada/);
  assert.throws(() => catalog.createCatalogRepository({ from() {}, storage: {} }), /instancia autenticada/);
});

test('repository exposes only explicit catalog operations and the private bucket contract', () => {
  const client = {
    from() {},
    storage: { from() {} },
    functions: { invoke() {} }
  };
  const repository = catalog.createCatalogRepository(client);
  assert.deepEqual(Object.keys(repository).sort(), [
    'createItem', 'deleteItem', 'listItems', 'processPendingPhotoCleanup',
    'removePhoto', 'updateItem', 'uploadPhoto'
  ]);
  assert.equal(catalog.CATALOG_PHOTO_BUCKET, 'catalogo-prendas');
  assert.equal(catalog.CATALOG_PHOTO_MAX_BYTES, 12 * 1024 * 1024);
});

test('catalog repository receives the existing authenticated client without creating another one', () => {
  const script = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');
  const entry = fs.readFileSync(path.join(__dirname, '..', 'js/features/catalog/entry.js'), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(script, /feritapp:supabase-ready/);
  assert.match(script, /detail:\s*\{\s*client:\s*sb\s*\}/);
  assert.match(entry, /createCatalogRepository\(client\)/);
  assert.match(entry, /feritapp:supabase-ready/);
  assert.match(html, /js\/features\/catalog\/entry\.js/);
  assert.doesNotMatch(entry, /createClient\s*\(/);
});
