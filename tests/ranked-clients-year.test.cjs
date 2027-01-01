const assert = require('node:assert/strict');
const ranking = require('../js/features/dashboard/ranked-clients.js');

const sales = [
  { fecha: '2024-12-31', cliente: 'Ana', precio: 100 },
  { fecha: '2025-01-01', cliente: 'Ana', precio: 200 },
  { fecha: '2025-06-15', cliente: 'Brenda', precio: 300 },
  { fecha: '2025-12-31', cliente: 'Ana', precio: 400 },
  { fecha: '2026-01-01', cliente: 'Brenda', precio: 500 }
];

const range = ranking.getRankingPeriodRange('year', new Date(2026, 4, 10), 2025);
assert.equal(range.start.getFullYear(), 2025);
assert.equal(range.start.getMonth(), 0);
assert.equal(range.end.getFullYear(), 2026);
assert.equal(range.end.getMonth(), 0);

const byArticles = ranking.getRankedClients(sales, {
  period: 'year',
  year: 2025,
  sortBy: 'articles',
  now: new Date(2026, 4, 10)
});
assert.deepEqual(byArticles.map(client => [client.name, client.count, client.total]), [
  ['Ana', 2, 600],
  ['Brenda', 1, 300]
]);

const byTotal = ranking.getRankedClients(sales, {
  period: 'year',
  year: 2025,
  sortBy: 'total',
  now: new Date(2026, 4, 10)
});
assert.deepEqual(byTotal.map(client => [client.name, client.count, client.total]), [
  ['Ana', 2, 600],
  ['Brenda', 1, 300]
]);

const currentYear = ranking.getRankedClients(sales, {
  period: 'year',
  sortBy: 'articles',
  now: new Date(2026, 4, 10)
});
assert.deepEqual(currentYear.map(client => [client.name, client.count, client.total]), [
  ['Brenda', 1, 500]
]);

console.log('Ranking by selected year: OK');
