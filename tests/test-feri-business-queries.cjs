const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const feri = fs.readFileSync(path.join(root, 'js/features/assistant/feri.js'), 'utf8');
const queries = fs.readFileSync(path.join(root, 'js/features/assistant/feri-business-queries.js'), 'utf8');
const schema = fs.readFileSync(path.join(root, 'supabase/migrations/20261113000000_core_schema.sql'), 'utf8');
const catalogRepository = fs.readFileSync(path.join(root, 'js/features/catalog/catalog-repository.js'), 'utf8');
const catalogEntry = fs.readFileSync(path.join(root, 'js/features/catalog/entry.js'), 'utf8');

const executableQueries = queries.replace(/^export function /gm, 'function ') +
  '\nthis.api = { canHandleBusinessQuestion, answerBusinessQuestion, canHandleCatalogQuestion, answerCatalogQuestion };';
const queryContext = vm.createContext({ Intl, Date, Map });
vm.runInContext(executableQueries, queryContext);
const api = queryContext.api;

assert.match(html, /js\/features\/assistant\/feri\.js\?v=13/);
assert.match(feri, /import \{ canHandleBusinessQuestion, answerBusinessQuestion, canHandleCatalogQuestion, answerCatalogQuestion \}/);
assert.match(feri, /async function respond\(raw\)/);
assert.match(feri, /window\.FeritFeriBusinessSnapshot\(\)/);
assert.match(feri, /await repository\.listItemsForAssistant\(\{ lifecycleStatus: 'all' \}\)/);
assert.match(catalogEntry, /window\.FeritCatalogRepository = repository/);
assert.match(catalogRepository, /async function listItemsForAssistant\(options\)/);
assert.match(catalogRepository, /catalog_items/);
assert.match(catalogRepository, /select\('id,article,price,lifecycle_status,publication_status'\)/);
assert.match(catalogRepository, /select\('catalog_item_id,cliente,pagado,entregado'\)/);
const assistantReaderStart = catalogRepository.indexOf('async function listItemsForAssistant');
const assistantReaderEnd = catalogRepository.indexOf('async function setLifecycleStatus', assistantReaderStart);
assert.notEqual(assistantReaderStart, -1);
assert.notEqual(assistantReaderEnd, -1);
const assistantReader = catalogRepository.slice(assistantReaderStart, assistantReaderEnd);
assert.doesNotMatch(assistantReader, /catalog_item_photos|createSignedUrl|storage/);
assert.match(app, /window\.FeritFeriBusinessSnapshot = function\(\)/);
assert.match(app, /salesForOperationalWeek\(sales, weekKey\(new Date\(\)\)\)/);
assert.match(app, /isDeliveryItemVisible\(item, deliveryVisibleKeys, deliveryCurrentKey\)/);
assert.match(app, /deliveryItems:deliveryItems\.map\(safeSale\)/);
assert.match(app, /ready:salesLoaded/);
assert.match(app, /error:salesLoadError/);
assert.match(app, /clientsReady:clientsLoaded/);
assert.match(app, /clientsError:clientsLoadError/);
assert.match(app, /precio:item.precio, pagado:!!item.pagado, entregado:!!item.entregado/);
assert.match(app, /if\(res\.error\) throw res\.error/);
assert.match(queries, /export function canHandleBusinessQuestion/);
assert.match(queries, /export function answerBusinessQuestion/);
assert.match(queries, /export function canHandleCatalogQuestion/);
assert.match(queries, /export function answerCatalogQuestion/);
assert.match(queries, /pendingDelivery/);
assert.match(queries, /Pendiente de cobro/);
assert.match(queries, /últimas operaciones/);
assert.match(queries, /clientes registrados/);
assert.match(queries, /No pude acceder a los datos del negocio/);
assert.doesNotMatch(queries, /supabase|supabase\s*\.\s*from\s*\(/i, 'El intérprete no debe consultar Supabase directamente');
assert.doesNotMatch(queries, /\.insert\(|\.update\(|\.delete\(/, 'Las consultas de Feri deben ser de solo lectura');
assert.match(schema, /using \(auth\.uid\(\) = user_id\)/);

const sampleSales = [
  { id: 's1', fecha: '2026-12-10T12:00:00Z', cliente: 'Ana', articulo: 'Remera', precio: 12000, pagado: false, entregado: false },
  { id: 's2', fecha: '2026-12-08T12:00:00Z', cliente: 'Ana', articulo: 'Pantalón', precio: 18000, pagado: true, entregado: true },
  { id: 's3', fecha: '2026-11-15T12:00:00Z', cliente: 'Luz', articulo: 'Vestido', precio: 25000, pagado: true, entregado: true },
  { id: 's4', fecha: '2026-12-03T12:00:00Z', cliente: 'Majo', articulo: 'Campera', precio: 7000, pagado: false, entregado: true },
  { id: 's5', fecha: '2026-10-20T12:00:00Z', cliente: 'Nati', articulo: 'Zapatos', precio: 9000, pagado: true, entregado: true },
  { id: 's6', fecha: '2026-12-02T12:00:00Z', cliente: 'Alma Victoria', articulo: 'Remera', precio: 5000, pagado: true, entregado: true },
  { id: 's7', fecha: '2026-11-15T12:00:00Z', cliente: 'Alma Victoria', articulo: 'Vestido', precio: 12000, pagado: false, entregado: true },
  { id: 's8', fecha: '2026-10-14T12:00:00Z', cliente: 'Alma Victoria', articulo: 'Campera', precio: 22000, pagado: true, entregado: false }
];
const snapshot = {
  ready: true,
  sales: sampleSales,
  deliveryItems: sampleSales.filter(item => item.id === 's1'),
  currentWeekSales: sampleSales.filter(item => item.fecha >= '2026-12-07' && item.fecha < '2026-12-14'),
  previousWeekSales: sampleSales.filter(item => item.fecha >= '2026-11-30' && item.fecha < '2026-12-07'),
  weekStartDay: 1,
  referenceDate: new Date('2026-12-13T12:00:00Z'),
  clients: ['Ana', 'Alma Victoria'],
  clientsReady: true
};
assert.equal(api.canHandleCatalogQuestion('¿Cuántas prendas tengo en Stock?'), true);
assert.equal(api.canHandleCatalogQuestion('¿Cuántas prendas vendí este mes?'), false, 'Las consultas de prendas vendidas deben ir al historial de ventas');
assert.match(api.answerCatalogQuestion('¿Cuántas prendas tengo?', [
  { article: 'Remera', price: 12000, lifecycle_status: 'active', publication_status: 'published', sale: null },
  { article: 'Vestido', price: 20000, lifecycle_status: 'active', publication_status: 'unpublished', sale: { cliente: 'Ana', pagado: false, entregado: false } },
  { article: 'Campera', price: 30000, lifecycle_status: 'archived', publication_status: 'unpublished', sale: null }
]), /1 prenda disponible de 2 activas/);
assert.match(api.answerCatalogQuestion('¿Qué prendas tiene Ana?', [
  { article: 'Vestido', price: 20000, lifecycle_status: 'active', publication_status: 'unpublished', sale: { cliente: 'Ana', pagado: false, entregado: false } }
]), /Prendas de Ana/);
assert.equal(api.canHandleBusinessQuestion('Quiero ver el historial de Ana'), true);
assert.equal(api.canHandleBusinessQuestion('¿Cuánto vendí esta semana?'), true, 'La pregunta de ventas de la semana debe activar la consulta comercial');
assert.match(api.answerBusinessQuestion('¿Cuánto vendí esta semana?', snapshot), /Tus ventas esta semana:.*30\.000/);
const pendingAnswer = api.answerBusinessQuestion('Quiero ver las entregas pendientes', snapshot);
assert.match(pendingAnswer, /Tenés 1 artículo pendiente de entrega para 1 cliente/);
assert.match(pendingAnswer, /Ana: 1 artículo · Remera/);
assert.doesNotMatch(pendingAnswer, /Alma Victoria|Campera/);
assert.match(api.answerBusinessQuestion('Quiero ver las entregas pendientes', { ...snapshot, deliveryItems: [] }), /No hay entregas pendientes registradas/);
assert.match(api.answerBusinessQuestion('¿Cuántos artículos vendí esta semana?', snapshot), /Registraste 2 artículos vendidos esta semana/);
assert.match(api.answerBusinessQuestion('¿Cuánto debe Ana?', snapshot), /Pendiente de cobro/);
assert.match(api.answerBusinessQuestion('¿Cuánto debe Ana?', snapshot), /Historial reciente/);
assert.match(api.answerBusinessQuestion('¿Cuánto vendí este mes?', { ready: true, error: true, sales: [], currentWeekSales: [], clients: [] }), /No pude acceder a los datos/);
assert.match(api.answerBusinessQuestion('¿Cuántos clientes tengo?', {
  ready: true, sales: [], currentWeekSales: [], clients: [], clientsReady: false, clientsError: true
}), /No pude cargar la lista de clientes/);


assert.equal(api.canHandleBusinessQuestion('¿Cuánto vendí en noviembre de 2026?'), true);
assert.match(api.answerBusinessQuestion('¿Cuánto vendí en noviembre de 2026?', snapshot), /Tus ventas noviembre de 2026:.*25\.000/);
assert.match(api.answerBusinessQuestion('¿Cuánto vendí en octubre?', snapshot), /Tus ventas octubre de 2026:.*31\.000/);
assert.match(api.answerBusinessQuestion('¿Cuánto vendí la semana del 1 al 7 de diciembre de 2026?', snapshot), /Tus ventas la semana del 1 al 7 de diciembre:.*7\.000/);
assert.match(api.answerBusinessQuestion('¿Cuánto vendí la semana pasada?', snapshot), /Tus ventas la semana pasada:/);
assert.equal(api.canHandleBusinessQuestion('¿Cuánto vendí esta quincena?'), true);
assert.match(api.answerBusinessQuestion('¿Cuánto vendí esta quincena?', snapshot), /Tus ventas esta quincena:.*42\\.000/);
assert.match(api.answerBusinessQuestion('¿Cuánto vendí del 10 al 20 de noviembre de 2026?', snapshot), /Tus ventas del 10 al 20 de noviembre de 2026:.*37\\.000/);
assert.match(api.answerBusinessQuestion('¿Cuánto vendí desde el 14/10/2026 hasta el 15/10/2026?', snapshot), /Tus ventas del 14\\/10\\/2026 al 15\\/10\\/2026:.*22\\.000/);
const datedDeliveries = api.answerBusinessQuestion('¿Qué entregas pendientes tengo del 10 al 15 de octubre de 2026?', snapshot);
assert.match(datedDeliveries, /Tenés 1 artículo pendiente de entrega para 1 cliente/);
assert.match(datedDeliveries, /Alma Victoria: 1 artículo · Campera/);



assert.equal(api.canHandleBusinessQuestion('¿Cuánto compró Alma Victoria la semana pasada?'), true);
assert.equal(api.canHandleBusinessQuestion('Alma Victoria la semana pasada'), true);
assert.match(api.answerBusinessQuestion('Alma Victoria la semana pasada', snapshot), /Alma Victoria compró 1 artículo la semana pasada por .*5\.000/);
assert.match(api.answerBusinessQuestion('Alma Vicotria la semana pasada', snapshot), /No encontré un cliente con el nombre exacto[\s\S]*Alma Victoria/);
assert.match(api.answerBusinessQuestion('Alma la segunda semana de octubre', snapshot), /Alma Victoria compró 1 artículo la segunda semana de octubre por .*22\.000/);
assert.match(api.answerBusinessQuestion('¿Cuánto compró Alma Vicotria la semana pasada?', snapshot), /No encontré un cliente con el nombre exacto[\s\S]*Alma Victoria/);
assert.match(api.answerBusinessQuestion('¿Cuánto compró Alma la semana pasada?', { ...snapshot, clients: ['Alma Victoria', 'Alma García'] }), /¿A cuál te referís\?[\s\S]*Alma Victoria[\s\S]*Alma García/);
assert.match(api.answerBusinessQuestion('¿Cuánto compró Alma Victoria la semana pasada?', snapshot), /Alma Victoria compró 1 artículo la semana pasada por .*5\.000/);
assert.match(api.answerBusinessQuestion('¿Cuánto compró Alma Victoria el mes pasado?', snapshot), /Alma Victoria compró 1 artículo el mes pasado por .*12\.000/);
assert.match(api.answerBusinessQuestion('¿Cuánto compró Alma la segunda semana de octubre?', snapshot), /Alma Victoria compró 1 artículo la segunda semana de octubre por .*22\.000/);

console.log('Feri business and catalog read queries: OK');
