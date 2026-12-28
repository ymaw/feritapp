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
    'archiveItem', 'assignItem', 'createItem', 'deleteItem', 'listItems', 'listItemsForAssistant', 'processPendingPhotoCleanup',
    'removePhoto', 'restoreItem', 'setPublicationStatus', 'unassignItem', 'updateItem', 'uploadPhoto'
  ]);
  assert.equal(catalog.CATALOG_PHOTO_BUCKET, 'catalogo-prendas');
  assert.equal(catalog.CATALOG_PHOTO_MAX_BYTES, 12 * 1024 * 1024);
});

test('Feri stock reader loads only garment and linked-sale fields without requesting photos', async () => {
  const calls = [];
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: 'user-1' } }, error: null }) },
    from(table) {
      const builder = {
        select(fields) { calls.push({ table, select: fields }); return this; },
        eq(field, value) { calls.push({ table, eq: [field, value] }); return this; },
        in(field, values) { calls.push({ table, in: [field, values] }); return this; },
        then(resolve, reject) {
          return Promise.resolve({
            data: table === 'catalog_items'
              ? [{ id: 'item-1', article: 'Remera', price: 12000, lifecycle_status: 'active', publication_status: 'published' }]
              : [{ catalog_item_id: 'item-1', cliente: 'Ana', pagado: true, entregado: false }],
            error: null
          }).then(resolve, reject);
        },
        order: async () => ({
          data: [{ id: 'item-1', article: 'Remera', price: 12000, lifecycle_status: 'active', publication_status: 'published' }],
          error: null
        })
      };
      return builder;
    },
    storage: { from() {} },
    functions: { invoke() {} }
  };
  const repository = catalog.createCatalogRepository(client);
  const items = await repository.listItemsForAssistant({ lifecycleStatus: 'all' });
  assert.deepEqual(items, [{
    id: 'item-1', article: 'Remera', price: 12000, lifecycle_status: 'active',
    publication_status: 'published',
    sale: { catalog_item_id: 'item-1', cliente: 'Ana', pagado: true, entregado: false }
  }]);
  assert.deepEqual(calls.filter(call => call.select).map(call => [call.table, call.select]), [
    ['catalog_items', 'id,article,price,lifecycle_status,publication_status'],
    ['sales', 'catalog_item_id,cliente,pagado,entregado']
  ]);
  assert.equal(calls.some(call => call.table === 'catalog_item_photos'), false);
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

function createJpegFile() {
  const bytes = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
  return { type: 'image/jpeg', size: 100, slice: () => ({ arrayBuffer: async () => bytes.buffer }) };
}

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
      return options && options.cleanupRpcError
        ? { data: null, error: { message: 'cleanup request unavailable' } }
        : { data: null, error: null };
    },
    storage: { from: () => ({
      upload: async () => {
        calls.push('storage-upload');
        if (options && options.uploadThrows) throw new Error('network timeout during upload');
        return options && options.uploadError
          ? { data: null, error: { message: 'storage unavailable' } }
          : { data: { path: photo.storage_path }, error: null };
      },
      createSignedUrl: async () => options && options.signedUrlError
        ? { data: null, error: { message: 'signed URL unavailable' } }
        : { data: { signedUrl: 'https://signed.invalid/photo' }, error: null }
    }) },
    functions: { invoke: async name => {
      calls.push('worker:' + name);
      return options && options.workerError
        ? { data: null, error: { message: 'cleanup worker unavailable' } }
        : { data: { completed: 1 }, error: null };
    } }
  };
}

test('photo upload registers authorized metadata before uploading the private object', async () => {
  const client = createUploadClient();
  const repository = catalog.createCatalogRepository(client);
  const result = await repository.uploadPhoto('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', createJpegFile());
  assert.equal(result.signed_url, 'https://signed.invalid/photo');
  assert.deepEqual(client.calls, ['metadata-insert', 'storage-upload']);
});

test('failed photo upload requests durable cleanup and invokes the worker without direct Storage deletion', async () => {
  const client = createUploadClient({ uploadError: true });
  const repository = catalog.createCatalogRepository(client);
  await assert.rejects(
    repository.uploadPhoto('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', createJpegFile()),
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

test('photo upload keeps metadata traceable when the durable cleanup request fails', async () => {
  const client = createUploadClient({ uploadError: true, cleanupRpcError: true });
  const repository = catalog.createCatalogRepository(client);
  await assert.rejects(
    repository.uploadPhoto('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', createJpegFile()),
    error => error.code === 'PHOTO_UPLOAD_FAILED'
      && error.cleanupRequested === false
      && error.cleanupResult.error === 'cleanup request unavailable'
  );
  assert.deepEqual(client.calls, [
    'metadata-insert',
    'storage-upload',
    'rpc:request_catalog_photo_deletion'
  ]);
});

test('photo upload reports a queued cleanup when the worker cannot be reached', async () => {
  const client = createUploadClient({ uploadError: true, workerError: true });
  const repository = catalog.createCatalogRepository(client);
  await assert.rejects(
    repository.uploadPhoto('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', createJpegFile()),
    error => error.code === 'PHOTO_UPLOAD_FAILED'
      && error.cleanupRequested === true
      && error.cleanupResult.invoked === false
      && error.cleanupResult.error === 'cleanup worker unavailable'
  );
  assert.deepEqual(client.calls, [
    'metadata-insert',
    'storage-upload',
    'rpc:request_catalog_photo_deletion',
    'worker:catalog-photo-cleanup'
  ]);
});

test('photo signature verification rejects a declared MIME that does not match its bytes', async () => {
  const fakePng = {
    type: 'image/png',
    size: 100,
    slice: () => ({ arrayBuffer: async () => Uint8Array.from([0xff, 0xd8, 0xff, 0, 0, 0, 0, 0, 0, 0, 0, 0]).buffer })
  };
  await assert.rejects(catalog.verifyCatalogPhotoSignature(fakePng), /no coincide con su formato/);
});

test('photo signature verification accepts real JPEG, PNG and WebP headers', async () => {
  const fixtures = [
    ['image/jpeg', [0xff, 0xd8, 0xff, 0, 0, 0, 0, 0, 0, 0, 0, 0], 'jpg'],
    ['image/png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0], 'png'],
    ['image/webp', [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50], 'webp']
  ];
  for (const [type, header, expected] of fixtures) {
    const bytes = Uint8Array.from(header);
    assert.equal(await catalog.verifyCatalogPhotoSignature({
      type, size: 100, slice: () => ({ arrayBuffer: async () => bytes.buffer })
    }), expected);
  }
});


test('item creation reuses a stable UUID when the INSERT response is lost after commit', async () => {
  const userId = '11111111-1111-4111-8111-111111111111';
  const itemId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  let stored = null;
  let insertAttempts = 0;
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
    from: () => {
      const filters = {};
      let insertMode = false;
      let payload = null;
      const builder = {
        insert(value) { insertMode = true; payload = value; insertAttempts += 1; return this; },
        select() { return this; },
        eq(key, value) { filters[key] = value; return this; },
        single: async () => {
          stored = { ...payload, user_id: userId };
          return { data: null, error: { message: 'connection timeout after commit' } };
        },
        maybeSingle: async () => ({
          data: !insertMode && stored && stored.id === filters.id && stored.user_id === filters.user_id ? stored : null,
          error: null
        })
      };
      return builder;
    },
    storage: { from() {} },
    functions: { invoke() {} }
  };
  const repository = catalog.createCatalogRepository(client);
  const item = await repository.createItem({
    id: itemId,
    category: 'Pantalones',
    article: 'Jean recto',
    price: 35000,
    measurements: {}
  });
  assert.equal(item.id, itemId);
  assert.equal(item.user_id, userId);
  assert.equal(insertAttempts, 1);
});


test('successful photo upload is not retried when only temporary preview signing fails', async () => {
  const client = createUploadClient({ signedUrlError: true });
  const repository = catalog.createCatalogRepository(client);
  const result = await repository.uploadPhoto('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', createJpegFile());
  assert.equal(result.signed_url, null);
  assert.match(result.preview_error, /signed URL unavailable/);
  assert.deepEqual(client.calls, ['metadata-insert', 'storage-upload']);
});


test('editing an item preserves its publication status and timestamp', async () => {
  const userId = '11111111-1111-4111-8111-111111111111';
  const itemId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  const original = {
    id: itemId, user_id: userId, category: 'Camisas', article: 'Camisa lino',
    price: 24000, brand: 'Marca', size: 'M', observations: 'Original',
    measurements: { chest: '52' }, publication_status: 'published',
    published_at: '2026-11-20T12:00:00.000Z'
  };
  let updatePayload = null;
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
    from: () => {
      let mode = 'select';
      const filters = {};
      const builder = {
        select() { return this; },
        update(payload) { mode = 'update'; updatePayload = payload; return this; },
        eq(key, value) { filters[key] = value; return this; },
        maybeSingle: async () => ({
          data: mode === 'update'
            ? { ...original, ...updatePayload }
            : (filters.id === itemId && filters.user_id === userId ? original : null),
          error: null
        })
      };
      return builder;
    },
    storage: { from() {} },
    functions: { invoke() {} }
  };
  const repository = catalog.createCatalogRepository(client);
  const updated = await repository.updateItem(itemId, { article: 'Camisa lino premium', price: 26000 });
  assert.equal(updated.article, 'Camisa lino premium');
  assert.equal(updatePayload.publication_status, 'published');
  assert.equal(updatePayload.published_at, original.published_at);
  assert.equal(updatePayload.brand, 'Marca');
  assert.deepEqual(updatePayload.measurements, { chest: '52' });
});

test('publication status changes only after an explicit repository request', async () => {
  const userId = '11111111-1111-4111-8111-111111111111';
  const itemId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  let updatePayload = null;
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
    from: () => {
      const builder = {
        update(payload) { updatePayload = payload; return this; },
        eq() { return this; },
        select() { return this; },
        maybeSingle: async () => ({ data: { id: itemId, user_id: userId, ...updatePayload }, error: null })
      };
      return builder;
    },
    storage: { from() {} },
    functions: { invoke() {} }
  };
  const repository = catalog.createCatalogRepository(client);
  const result = await repository.setPublicationStatus(itemId, 'published');
  assert.equal(result.publication_status, 'published');
  assert.ok(updatePayload.published_at);
  await assert.rejects(repository.setPublicationStatus(itemId, 'shared'), /estado de publicación no es válido/);
});


test('catalog repository loads linked sales as read-only metadata', () => {
  const source = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js/features/catalog/catalog-repository.js'), 'utf8');
  assert.match(source, /from\('sales'\)/);
  assert.match(source, /select\('id,catalog_item_id,cliente,pagado,entregado/);
  assert.match(source, /sale: saleByItem\.get\(item\.id\) \|\| null/);
});


test('assignItem calls the authenticated atomic assignment RPC and verifies its owner', async () => {
  const itemId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const userId = '11111111-1111-4111-8111-111111111111';
  let rpcCall = null;
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
    from() {},
    storage: { from() {} },
    functions: { invoke() {} },
    rpc: async (name, args) => {
      rpcCall = { name, args };
      return {
        data: { id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', user_id: userId, catalog_item_id: itemId },
        error: null
      };
    }
  };
  const repository = catalog.createCatalogRepository(client);
  const sale = await repository.assignItem(itemId, '  Cliente Nuevo  ');
  assert.equal(rpcCall.name, 'assign_catalog_item');
  assert.deepEqual(rpcCall.args, { p_item_id: itemId, p_client_name: 'Cliente Nuevo' });
  assert.equal(sale.catalog_item_id, itemId);
  await assert.rejects(() => repository.assignItem(itemId, '  '), /nombre del cliente/);
});


test('photo upload timeout requests durable cleanup just like a Storage error response', async () => {
  const client = createUploadClient({ uploadThrows: true });
  const repository = catalog.createCatalogRepository(client);
  await assert.rejects(
    repository.uploadPhoto('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', createJpegFile()),
    error => error.code === 'PHOTO_UPLOAD_FAILED'
      && error.cleanupRequested === true
      && /network timeout during upload/.test(error.cause && error.cause.message)
  );
  assert.deepEqual(client.calls, [
    'metadata-insert',
    'storage-upload',
    'rpc:request_catalog_photo_deletion',
    'worker:catalog-photo-cleanup'
  ]);
});

test('catalog entry resumes durable photo cleanup on session start and periodically', () => {
  const entry = fs.readFileSync(path.join(__dirname, '..', 'js/features/catalog/entry.js'), 'utf8');
  assert.match(entry, /repository\.processPendingPhotoCleanup\(\)/);
  assert.match(entry, /window\.setInterval\(processCleanup, 5 \* 60 \* 1000\)/);
  assert.match(entry, /cleanupInFlight/);
});


test('missing catalog table reports the exact migration required by the connected project', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'js/features/catalog/catalog-repository.js'), 'utf8');
  assert.match(source, /cause\.code === 'PGRST205'/);
  assert.match(source, /catalog_items/);
  assert.match(source, /20261128140540_catalogo_prenda\.sql/);
  assert.match(source, /actualizar la caché del esquema de la API/);
});
