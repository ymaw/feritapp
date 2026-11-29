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

function createUploadClient(options) {
  const calls = [];
  const userId = '11111111-1111-4111-8111-111111111111';
  const itemId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const photo = {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    user_id: userId,
    catalog_item_id: itemId,
    storage_path: userId + '/' + itemId + '/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb.jpg',
    mime_type: 'image/jpeg',
    byte_size: 100,
    sort_order: 0,
    created_at: '2026-11-29T12:00:00Z'
  };
  function builder(table) {
    return {
      select() { return this; },
      eq() { return this; },
      maybeSingle: async () => ({ data: { id: itemId, user_id: userId, lifecycle_status: 'active' }, error: null }),
      insert() { calls.push('metadata-insert'); return this; },
      single: async () => ({ data: photo, error: null }),
      update() { return this; },
      in() { return this; },
      is() { return this; },
      order() { return this; }
    };
  }
  return {
    calls,
    auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
    from: table => builder(table),
    rpc: async (name) => {
      calls.push('rpc:' + name);
      return { data: null, error: null };
    },
    storage: { from: () => ({
      upload: async () => {
        calls.push('storage-upload');
        return options && options.uploadError
          ? { data: null, error: { message: 'storage unavailable' } }
          : { data: { path: photo.storage_path }, error: null };
      },
      createSignedUrl: async () => ({ data: { signedUrl: 'https://signed.invalid/photo' }, error: null })
    }) },
    functions: { invoke: async name => {
      calls.push('worker:' + name);
      return { data: { completed: 1 }, error: null };
    } }
  };
}

test('photo upload registers authorized metadata before uploading the private object', async () => {
  const client = createUploadClient();
  const repository = catalog.createCatalogRepository(client);
  const result = await repository.uploadPhoto('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', {
    type: 'image/jpeg', size: 100
  });
  assert.equal(result.signed_url, 'https://signed.invalid/photo');
  assert.deepEqual(client.calls, ['metadata-insert', 'storage-upload']);
});

test('failed photo upload requests durable cleanup and invokes the worker without direct Storage deletion', async () => {
  const client = createUploadClient({ uploadError: true });
  const repository = catalog.createCatalogRepository(client);
  await assert.rejects(
    repository.uploadPhoto('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', { type: 'image/jpeg', size: 100 }),
    error => error.code === 'PHOTO_UPLOAD_FAILED' && error.cleanupRequested === true
  );
  assert.deepEqual(client.calls, [
    'metadata-insert',
    'storage-upload',
    'rpc:request_catalog_photo_deletion',
    'worker:catalog-photo-cleanup'
  ]);
  assert.equal(client.calls.some(call => call.includes('remove')), false);
});
