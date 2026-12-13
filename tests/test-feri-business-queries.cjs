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

assert.match(html, /js\/features\/assistant\/feri\.js\?v=11/);
assert.match(feri, /import \{ canHandleBusinessQuestion, answerBusinessQuestion, canHandleCatalogQuestion, answerCatalogQuestion \}/);
assert.match(feri, /async function respond\(raw\)/);
assert.match(feri, /window\.FeritFeriBusinessSnapshot\(\)/);
assert.match(feri, /await repository\.listItems\(\{ lifecycleStatus: 'all' \}\)/);
assert.match(catalogEntry, /window\.FeritCatalogRepository = repository/);
assert.match(catalogRepository, /async function listItems\(options\)/);
assert.match(catalogRepository, /catalog_items/);
assert.match(app, /window\.FeritFeriBusinessSnapshot = function\(\)/);
assert.match(app, /salesForOperationalWeek\(sales, weekKey\(new Date\(\)\)\)/);
assert.match(app, /ready:salesLoaded/);
assert.match(app, /error:salesLoadError/);
assert.match(app, /clientsReady:clientsLoaded/);
assert.match(app, /clientsError:clientsLoadError/);
assert.match(app, /entregado_en:item.entregado_en/);
assert.match(app, /if\(res\.error\) throw res\.error/);
assert.match(queries, /export function canHandleBusinessQuestion/);
assert.match(queries, /export function answerBusinessQuestion/);
assert.match(queries, /export function canHandleCatalogQuestion/);
assert.match(queries, /export function answerCatalogQuestion/);
assert.match(queries, /pendingDelivery/);
assert.match(queries, /Pendiente de cobro/);
assert.match(queries, /Última operación/);
assert.match(queries, /clientes registrados/);
assert.match(queries, /No pude acceder a los datos del negocio/);
assert.doesNotMatch(queries, /supabase|\.from\(/i, 'El intérprete no debe consultar Supabase directamente');
assert.doesNotMatch(queries, /\.insert\(|\.update\(|\.delete\(/, 'Las consultas de Feri deben ser de solo lectura');
assert.match(schema, /using \(auth\.uid\(\) = user_id\)/);

const sampleSales = [
  { id: 's1', fecha: '2026-12-10T12:00:00Z', cliente: 'Ana', articulo: 'Remera', precio: 12000, pagado: false, entregado: false },
  { id: 's2', fecha: '2026-12-08T12:00:00Z', cliente: 'Ana', articulo: 'Pantalón', precio: 18000, pagado: true, entregado: true }
];
const snapshot = { ready: true, sales: sampleSales, currentWeekSales: sampleSales, clients: ['Ana'], clientsReady: true };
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
assert.match(api.answerBusinessQuestion('¿Cuánto debe Ana?', snapshot), /Pendiente de cobro/);
assert.match(api.answerBusinessQuestion('¿Cuánto debe Ana?', snapshot), /Historial reciente/);
assert.match(api.answerBusinessQuestion('¿Cuánto vendí este mes?', { ready: true, error: true, sales: [], currentWeekSales: [], clients: [] }), /No pude acceder a los datos/);
assert.match(api.answerBusinessQuestion('¿Cuántos clientes tengo?', {
  ready: true, sales: [], currentWeekSales: [], clients: [], clientsReady: false, clientsError: true
}), /No pude cargar la lista de clientes/);

console.log('Feri business and catalog read queries: OK');
