// Persistencia del Catalogo de prendas. Recibe el cliente Supabase ya autenticado;
// nunca crea clientes ni contiene credenciales.
const BUCKET = 'catalogo-prendas';
const CLEANUP_FUNCTION = 'catalog-photo-cleanup';
const MAX_PHOTO_BYTES = 12 * 1024 * 1024;
const PHOTO_TYPES = Object.freeze({
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
});
const ITEM_FIELDS = Object.freeze([
  'category', 'article', 'price', 'brand', 'size', 'observations',
  'measurements', 'publication_status', 'published_at', 'lifecycle_status'
]);

export class CatalogRepositoryError extends Error {
  constructor(message, options) {
    super(message);
    this.name = 'CatalogRepositoryError';
    this.code = options && options.code ? options.code : 'CATALOG_ERROR';
    this.cause = options && options.cause ? options.cause : undefined;
    this.cleanupRequested = Boolean(options && options.cleanupRequested);
    this.cleanupResult = options && options.cleanupResult ? options.cleanupResult : null;
  }
}

function unwrap(result, action) {
  if (!result || result.error) {
    const cause = result && result.error;
    const rawMessage = cause && cause.message ? cause.message : 'respuesta vacia del servidor';
    const missingCatalogTable = (cause && cause.code === 'PGRST205')
      || /Could not find the table ['"]public\.catalog_items['"] in the schema cache/i.test(rawMessage);
    const message = missingCatalogTable
      ? 'La base de datos conectada todavía no tiene disponible la tabla de prendas. Falta aplicar la migración 20261128140540_catalogo_prenda.sql en el proyecto Supabase de FeritApp y, si la tabla ya existe, actualizar la caché del esquema de la API.'
      : action + ': ' + rawMessage;
    throw new CatalogRepositoryError(message, { cause });
  }
  return result.data;
}

function requireClient(client) {
  if (!client || typeof client.from !== 'function' || !client.storage || !client.functions) {
    throw new TypeError('Se requiere la instancia autenticada de Supabase de FeritApp.');
  }
}

function normalizeItem(input) {
  if (!input || typeof input !== 'object') throw new TypeError('Datos de prenda invalidos.');
  // El precio es el único dato obligatorio. La categoría y el artículo
  // reciben valores neutros para mantener la ficha utilizable en Stock.
  const category = String(input.category || '').trim() || 'Otros';
  const article = String(input.article || '').trim() || 'Prenda';
  const price = Number(input.price);
  if (!Number.isSafeInteger(price) || price < 0) {
    throw new TypeError('El precio debe ser un importe entero no negativo en pesos.');
  }
  const measurements = input.measurements == null ? {} : input.measurements;
  if (!measurements || typeof measurements !== 'object' || Array.isArray(measurements)) {
    throw new TypeError('Las medidas deben tener formato de objeto.');
  }
  return {
    category,
    article,
    price,
    brand: String(input.brand || '').trim() || null,
    size: String(input.size || '').trim() || null,
    observations: String(input.observations || '').trim() || null,
    measurements,
    publication_status: input.publication_status === 'published' ? 'published' : 'unpublished',
    published_at: input.publication_status === 'published'
      ? (input.published_at || new Date().toISOString()) : null
  };
}

export function validateCatalogPhotoFile(file) {
  if (!file || typeof file !== 'object') throw new TypeError('Selecciona una fotografia.');
  if (!Object.prototype.hasOwnProperty.call(PHOTO_TYPES, file.type)) {
    throw new TypeError('Formato no compatible. Usa JPG, PNG o WebP.');
  }
  if (!Number.isSafeInteger(file.size) || file.size < 1 || file.size > MAX_PHOTO_BYTES) {
    throw new TypeError('La fotografia debe pesar entre 1 byte y 12 MiB.');
  }
  return PHOTO_TYPES[file.type];
}

export async function verifyCatalogPhotoSignature(file) {
  const extension = validateCatalogPhotoFile(file);
  if (typeof file.slice !== 'function') {
    throw new TypeError('No se pudo verificar el contenido real de la fotografia.');
  }
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const isJpeg = extension === 'jpg'
    && header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  const isPng = extension === 'png'
    && header.length >= 8
    && header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47
    && header[4] === 0x0d && header[5] === 0x0a && header[6] === 0x1a && header[7] === 0x0a;
  const isWebp = extension === 'webp'
    && header.length >= 12
    && String.fromCharCode(...header.slice(0, 4)) === 'RIFF'
    && String.fromCharCode(...header.slice(8, 12)) === 'WEBP';
  if (!isJpeg && !isPng && !isWebp) {
    throw new TypeError('El contenido de la fotografia no coincide con su formato declarado.');
  }
  return extension;
}

export function createCatalogRepository(client, options) {
  requireClient(client);
  const settings = Object.assign({ signedUrlSeconds: 300 }, options || {});

  async function currentUserId() {
    const result = await client.auth.getUser();
    const user = unwrap(result, 'No se pudo validar la sesion');
    if (!user || !user.user || !user.user.id) {
      throw new CatalogRepositoryError('La sesion no tiene un usuario autenticado.', { code: 'AUTH_REQUIRED' });
    }
    return user.user.id;
  }

  async function ensureOwnedActiveItem(itemId, userId) {
    const result = await client.from('catalog_items')
      .select('id,user_id,lifecycle_status')
      .eq('id', itemId)
      .eq('user_id', userId)
      .eq('lifecycle_status', 'active')
      .maybeSingle();
    const item = unwrap(result, 'No se pudo validar la prenda');
    if (!item) throw new CatalogRepositoryError('La prenda no existe o no esta disponible.', { code: 'ITEM_NOT_FOUND' });
    return item;
  }

  async function runCleanupWorker() {
    const result = await client.functions.invoke(CLEANUP_FUNCTION, { body: {} });
    if (result && result.error) {
      return { invoked: false, error: result.error.message || 'No se pudo ejecutar la limpieza.' };
    }
    return { invoked: true, data: result ? result.data : null };
  }

  async function createItem(input) {
    const userId = await currentUserId();
    const payload = normalizeItem(input);
    const itemId = input.id || crypto.randomUUID();
    payload.id = itemId;
    const result = await client.from('catalog_items')
      .insert(payload)
      .select('*')
      .single();
    if (result && result.error) {
      // Un timeout puede ocurrir después de que PostgreSQL confirmó el INSERT.
      // Consultar el UUID idempotente evita crear una segunda ficha al reintentar.
      const existingResult = await client.from('catalog_items')
        .select('*')
        .eq('id', itemId)
        .eq('user_id', userId)
        .maybeSingle();
      const existing = unwrap(existingResult, 'No se pudo verificar la ficha creada');
      if (existing) return existing;
    }
    const item = unwrap(result, 'No se pudo guardar la prenda');
    if (!item || item.user_id !== userId || item.id !== itemId) {
      throw new CatalogRepositoryError('El servidor no confirmo la propiedad de la prenda.');
    }
    return item;
  }

  async function updateItem(itemId, input) {
    if (!itemId) throw new TypeError('Falta el identificador de la prenda.');
    const userId = await currentUserId();
    const existingResult = await client.from('catalog_items')
      .select('*')
      .eq('id', itemId)
      .eq('user_id', userId)
      .maybeSingle();
    const existing = unwrap(existingResult, 'No se pudo consultar la ficha antes de editarla');
    if (!existing) throw new CatalogRepositoryError('La prenda no existe o no se pudo actualizar.', { code: 'ITEM_NOT_FOUND' });
    const payload = normalizeItem(Object.assign({}, existing, input || {}));
    const result = await client.from('catalog_items')
      .update(payload)
      .eq('id', itemId)
      .eq('user_id', userId)
      .select('*')
      .maybeSingle();
    const item = unwrap(result, 'No se pudo actualizar la prenda');
    if (!item) throw new CatalogRepositoryError('La prenda no existe o no se pudo actualizar.', { code: 'ITEM_NOT_FOUND' });
    return item;
  }

  async function setPublicationStatus(itemId, publicationStatus) {
    if (!itemId) throw new TypeError('Falta el identificador de la prenda.');
    if (publicationStatus !== 'published' && publicationStatus !== 'unpublished') {
      throw new TypeError('El estado de publicación no es válido.');
    }
    const userId = await currentUserId();
    const payload = {
      publication_status: publicationStatus,
      published_at: publicationStatus === 'published' ? new Date().toISOString() : null
    };
    const result = await client.from('catalog_items')
      .update(payload)
      .eq('id', itemId)
      .eq('user_id', userId)
      .select('*')
      .maybeSingle();
    const item = unwrap(result, 'No se pudo actualizar el estado de publicación');
    if (!item) throw new CatalogRepositoryError('La prenda no existe o no se pudo actualizar.', { code: 'ITEM_NOT_FOUND' });
    return item;
  }

  async function listItems(options) {
    const userId = await currentUserId();
    const requestedStatus = options && options.lifecycleStatus;
    const allowedStatuses = ['active', 'archived', 'all'];
    const lifecycleStatus = requestedStatus && allowedStatuses.includes(requestedStatus)
      ? requestedStatus : 'active';
    let query = client.from('catalog_items').select('*').eq('user_id', userId);
    if (lifecycleStatus === 'all') query = query.in('lifecycle_status', ['active', 'archived']);
    else query = query.eq('lifecycle_status', lifecycleStatus);
    const itemResult = await query.order('created_at', { ascending: false });
    const items = unwrap(itemResult, 'No se pudo cargar el Catalogo') || [];
    if (!items.length) return [];

    const ids = items.map(item => item.id);
    const photoResult = await client.from('catalog_item_photos')
      .select('id,user_id,catalog_item_id,storage_path,mime_type,byte_size,sort_order,created_at')
      .eq('user_id', userId)
      .in('catalog_item_id', ids)
      .is('deletion_requested_at', null)
      .order('sort_order', { ascending: true });
    const photos = unwrap(photoResult, 'No se pudieron cargar las fotografias') || [];
    const signedPhotos = await Promise.all(photos.map(async photo => {
      try {
        const signed = await client.storage.from(BUCKET).createSignedUrl(photo.storage_path, settings.signedUrlSeconds);
        const data = unwrap(signed, 'No se pudo generar una vista temporal de la fotografia');
        return Object.assign({}, photo, { signed_url: data.signedUrl });
      } catch (error) {
        // Una URL temporal fallida no debe ocultar el resto del inventario.
        return Object.assign({}, photo, {
          signed_url: null,
          preview_error: error && error.message ? error.message : 'No se pudo generar la vista previa.'
        });
      }
    }));
    const byItem = new Map();
    signedPhotos.forEach(photo => {
      if (!byItem.has(photo.catalog_item_id)) byItem.set(photo.catalog_item_id, []);
      byItem.get(photo.catalog_item_id).push(photo);
    });

    // El estado comercial se consulta desde Ventas y nunca se edita en Catálogo.
    const salesResult = await client.from('sales')
      .select('id,catalog_item_id,cliente,pagado,entregado,retira,tercero,semana_asignada,fecha')
      .eq('user_id', userId)
      .in('catalog_item_id', ids);
    const linkedSales = unwrap(salesResult, 'No se pudo consultar el estado comercial de las prendas') || [];
    const saleByItem = new Map(linkedSales.map(sale => [sale.catalog_item_id, sale]));

    return items.map(item => Object.assign({}, item, {
      photos: byItem.get(item.id) || [],
      sale: saleByItem.get(item.id) || null
    }));
  }

  async function listItemsForAssistant(options) {
    const userId = await currentUserId();
    const requestedStatus = options && options.lifecycleStatus;
    const allowedStatuses = ['active', 'archived', 'all'];
    const lifecycleStatus = requestedStatus && allowedStatuses.includes(requestedStatus)
      ? requestedStatus : 'active';
    let query = client.from('catalog_items')
      .select('id,article,price,lifecycle_status,publication_status')
      .eq('user_id', userId);
    if (lifecycleStatus === 'all') query = query.in('lifecycle_status', ['active', 'archived']);
    else query = query.eq('lifecycle_status', lifecycleStatus);
    const itemResult = await query.order('created_at', { ascending: false });
    const items = unwrap(itemResult, 'No se pudo cargar el Stock para Feri') || [];
    if (!items.length) return [];
    const ids = items.map(item => item.id);
    const salesResult = await client.from('sales')
      .select('catalog_item_id,cliente,pagado,entregado')
      .eq('user_id', userId)
      .in('catalog_item_id', ids);
    const linkedSales = unwrap(salesResult, 'No se pudo consultar el estado comercial del Stock') || [];
    const saleByItem = new Map(linkedSales.map(sale => [sale.catalog_item_id, sale]));
    return items.map(item => Object.assign({}, item, { sale: saleByItem.get(item.id) || null }));
  }

  async function setLifecycleStatus(itemId, lifecycleStatus) {
    if (!itemId) throw new TypeError('Falta el identificador de la prenda.');
    if (lifecycleStatus !== 'active' && lifecycleStatus !== 'archived') {
      throw new TypeError('El estado de la prenda no es valido.');
    }
    const userId = await currentUserId();
    const result = await client.from('catalog_items')
      .update({ lifecycle_status: lifecycleStatus, updated_at: new Date().toISOString() })
      .eq('id', itemId)
      .eq('user_id', userId)
      .select('*')
      .maybeSingle();
    const item = unwrap(result, 'No se pudo actualizar el estado de la prenda');
    if (!item) throw new CatalogRepositoryError('La prenda no existe o no se pudo actualizar.', { code: 'ITEM_NOT_FOUND' });
    return item;
  }

  async function archiveItem(itemId) {
    return setLifecycleStatus(itemId, 'archived');
  }

  async function restoreItem(itemId) {
    return setLifecycleStatus(itemId, 'active');
  }

  async function uploadPhoto(itemId, file, sortOrder) {
    const extension = await verifyCatalogPhotoSignature(file);
    const userId = await currentUserId();
    await ensureOwnedActiveItem(itemId, userId);
    const photoId = crypto.randomUUID();
    const path = userId + '/' + itemId + '/' + photoId + '.' + extension;
    const metadata = {
      id: photoId,
      catalog_item_id: itemId,
      storage_path: path,
      mime_type: file.type,
      byte_size: file.size,
      sort_order: Number.isSafeInteger(sortOrder) && sortOrder >= 0 ? sortOrder : 0
    };

    // Storage INSERT exige que exista primero el metadata autorizado.
    const metadataResult = await client.from('catalog_item_photos')
      .insert(metadata)
      .select('id,user_id,catalog_item_id,storage_path,mime_type,byte_size,sort_order,created_at')
      .single();
    const savedMetadata = unwrap(metadataResult, 'No se pudo registrar la fotografia');

    let upload = null;
    let uploadFailure = null;
    try {
      upload = await client.storage.from(BUCKET).upload(path, file, {
        contentType: file.type,
        cacheControl: '3600',
        upsert: false
      });
      if (upload && upload.error) uploadFailure = upload.error;
    } catch (error) {
      // Los timeouts pueden ocurrir antes o después de que Storage haya recibido el objeto.
      // En ambos casos se solicita limpieza usando la metadata ya registrada.
      uploadFailure = error;
    }
    if (uploadFailure) {
      let cleanupRequested = false;
      let cleanupResult = null;
      try {
        const request = await client.rpc('request_catalog_photo_deletion', { p_photo_id: photoId });
        if (!request || !request.error) {
          cleanupRequested = true;
          cleanupResult = await runCleanupWorker();
        } else {
          cleanupResult = { invoked: false, error: request.error.message || 'No se pudo solicitar la limpieza.' };
        }
      } catch (cleanupError) {
        cleanupResult = { invoked: false, error: cleanupError.message || 'No se pudo solicitar la limpieza.' };
      }
      throw new CatalogRepositoryError(
        'La fotografia no se pudo subir. ' + (cleanupRequested
          ? 'Se solicito su limpieza segura; el estado puede quedar pendiente hasta que el worker este disponible.'
          : 'No se pudo confirmar la limpieza automatica; la metadata se conserva para evitar dejar un objeto sin trazabilidad.'),
        { cause: uploadFailure, cleanupRequested, cleanupResult, code: 'PHOTO_UPLOAD_FAILED' }
      );
    }

    try {
      const signed = await client.storage.from(BUCKET).createSignedUrl(path, settings.signedUrlSeconds);
      const signedData = unwrap(signed, 'La fotografia se subio, pero no se pudo generar su vista previa');
      return Object.assign({}, savedMetadata, { signed_url: signedData.signedUrl });
    } catch (error) {
      // El objeto ya existe en Storage: devolver éxito de persistencia evita
      // que el formulario repita la carga y cree una segunda fotografía.
      return Object.assign({}, savedMetadata, {
        signed_url: null,
        preview_error: error && error.message ? error.message : 'La fotografia se subio, pero no se pudo generar su vista previa.'
      });
    }
  }

  async function removePhoto(photoId) {
    if (!photoId) throw new TypeError('Falta el identificador de la fotografia.');
    const request = await client.rpc('request_catalog_photo_deletion', { p_photo_id: photoId });
    unwrap(request, 'No se pudo solicitar el borrado de la fotografia');
    return runCleanupWorker();
  }

  async function assignItem(itemId, clientName) {
    if (!itemId) throw new TypeError('Falta el identificador de la prenda.');
    const normalizedClient = String(clientName || '').trim();
    if (!normalizedClient) throw new TypeError('Ingresá el nombre del cliente.');
    const userId = await currentUserId();
    const result = await client.rpc('assign_catalog_item', {
      p_item_id: itemId,
      p_client_name: normalizedClient
    });
    const sale = unwrap(result, 'No se pudo asignar la prenda');
    if (!sale || sale.user_id !== userId || sale.catalog_item_id !== itemId || !sale.id) {
      throw new CatalogRepositoryError('El servidor no confirmó el vínculo comercial de esta prenda.');
    }
    return sale;
  }

  async function unassignItem(itemId) {
    if (!itemId) throw new TypeError('Falta el identificador de la prenda.');
    const userId = await currentUserId();
    const result = await client.from('sales')
      .delete()
      .eq('catalog_item_id', itemId)
      .eq('user_id', userId)
      .eq('pagado', false)
      .eq('entregado', false)
      .select('id,catalog_item_id')
      .maybeSingle();
    const sale = unwrap(result, 'No se pudo quitar el cliente de la prenda');
    if (!sale) {
      throw new CatalogRepositoryError('No se puede quitar el cliente: la venta no existe o está abonada/entregada.', { code: 'UNASSIGN_BLOCKED' });
    }
    return sale;
  }

  async function deleteItem(itemId) {
    if (!itemId) throw new TypeError('Falta el identificador de la prenda.');
    const request = await client.rpc('request_catalog_item_deletion', { p_item_id: itemId });
    unwrap(request, 'No se pudo solicitar el borrado de la prenda');
    return runCleanupWorker();
  }

  // El repositorio conserva una API de métodos reemplazables para facilitar
  // pruebas de integración aisladas sin alterar la instancia de Supabase.
  return {
    createItem,
    updateItem,
    setPublicationStatus,
    listItems,
    listItemsForAssistant,
    archiveItem,
    restoreItem,
    uploadPhoto,
    removePhoto,
    assignItem,
    unassignItem,
    deleteItem,
    processPendingPhotoCleanup: runCleanupWorker
  };
}

export const CATALOG_PHOTO_BUCKET = BUCKET;
export const CATALOG_PHOTO_MAX_BYTES = MAX_PHOTO_BYTES;
