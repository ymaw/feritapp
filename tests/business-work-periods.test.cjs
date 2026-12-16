const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const migration = fs.readFileSync(path.join(root, 'supabase/migrations/20261216090000_add_business_work_period.sql'), 'utf8');

const helperStart = script.indexOf('  function startOfWeek(d){');
const helperEnd = script.indexOf('  function money(n){', helperStart);
assert.notEqual(helperStart, -1, 'business period helpers must exist');
assert.notEqual(helperEnd, -1, 'business period helper boundary must exist');
const deliveryStart = script.indexOf('  function isDeliveryItemVisible(item, visibleKeys, currentKey){');
const deliveryEnd = script.indexOf('  function renderDeliveriesView(){', deliveryStart);
assert.notEqual(deliveryStart, -1, 'delivery visibility rule must exist');
assert.notEqual(deliveryEnd, -1, 'delivery visibility boundary must exist');

const parseDate = `
function parseDeliveryDate(value){
  if(!value) return null;
  if(value instanceof Date) return new Date(value.getTime());
  const match=String(value).match(/^(\\d{4})-(\\d{2})-(\\d{2})$/);
  if(match) return new Date(Number(match[1]),Number(match[2])-1,Number(match[3]));
  const parsed=new Date(value);
  return Number.isNaN(parsed.getTime())?null:parsed;
}
`;
const context = vm.createContext({Date, Intl, Set, Number, String, Math});
vm.runInContext('let weekStartDay=1; let workPeriodMode="weekly";'+parseDate+
  script.slice(helperStart,helperEnd)+
  script.slice(deliveryStart,deliveryEnd)+
  '\nthis.api={businessPeriodRange,businessPeriodKey,previousBusinessPeriodKey,formatRange,operationalWeekKey,salesForOperationalWeek,isDeliveryItemVisible};', context);
const api = context.api;
const localDate = (year,month,day)=>new Date(year,month-1,day);

assert.equal(api.businessPeriodKey(localDate(2026,12,15)), '2026-12-14', 'weekly mode retains Monday week start');
vm.runInContext('workPeriodMode="weekly"; weekStartDay=0;', context);
assert.equal(api.businessPeriodKey(localDate(2026,12,15)), '2026-12-13', 'weekly mode retains configurable week start');

vm.runInContext('workPeriodMode="biweekly";', context);
assert.equal(api.businessPeriodKey(localDate(2026,12,15)), '2026-12-01', 'day 15 belongs to first half');
assert.equal(api.businessPeriodKey(localDate(2026,12,16)), '2026-12-16', 'day 16 begins second half');
assert.equal(api.businessPeriodKey(localDate(2026,12,31)), '2026-12-16', 'second half ends on calendar month end');
assert.equal(api.previousBusinessPeriodKey(localDate(2026,12,20)), '2026-12-01', 'previous biweekly period');
assert.equal(api.previousBusinessPeriodKey(localDate(2026,12,20),2), '2026-11-16', 'two periods back across month boundary');

vm.runInContext('workPeriodMode="monthly";', context);
assert.equal(api.businessPeriodKey(localDate(2026,12,15)), '2026-12-01', 'monthly mode starts on first day');
assert.equal(api.previousBusinessPeriodKey(localDate(2026,12,15)), '2026-11-01', 'previous month');
assert.equal(api.previousBusinessPeriodKey(localDate(2026,1,15)), '2025-12-01', 'previous month crosses year boundary');
assert.equal(api.businessPeriodRange(localDate(2026,12,15),'monthly').end.getTime(),localDate(2027,1,1).getTime(),'monthly selection activates at next month boundary');
assert.equal(api.businessPeriodRange(localDate(2026,12,15),'biweekly').end.getTime(),localDate(2026,12,16).getTime(),'biweekly selection activates at next half-month boundary');
vm.runInContext('weekStartDay=1;',context);
assert.equal(api.businessPeriodRange(localDate(2026,12,15),'weekly').end.getTime(),localDate(2026,12,21).getTime(),'weekly selection activates at configured next week boundary');

const assigned = {fecha:'2026-10-28T12:00:00',semana_asignada:'2026-12-01'};
assert.equal(api.operationalWeekKey(assigned), '2026-12-01', 'manual operational assignment is preserved in selected mode');
assert.equal(api.salesForOperationalWeek([assigned], '2026-12-01').length, 1);

const current='2026-12-01';
const visible=new Set([current,'2026-11-01','2026-10-01']);
const pendingOld={fecha:'2026-10-10T12:00:00',entregado:false};
const deliveredCurrent={fecha:'2026-12-05T12:00:00',entregado:true,entregado_en:'2026-12-12T12:00:00'};
const deliveredPrevious={fecha:'2026-11-05T12:00:00',entregado:true,entregado_en:'2026-11-20T12:00:00'};
const wrongDeliveryDate={fecha:'2026-12-05T12:00:00',entregado:true,entregado_en:'2027-01-01T00:00:00'};
assert.equal(api.isDeliveryItemVisible(pendingOld,visible,current),true,'pending delivery remains visible for three periods');
assert.equal(api.isDeliveryItemVisible(deliveredCurrent,visible,current),true,'delivery completed in current period remains visible');
assert.equal(api.isDeliveryItemVisible(deliveredPrevious,visible,current),false,'completed previous-period delivery is hidden');
assert.equal(api.isDeliveryItemVisible(wrongDeliveryDate,visible,current),false,'delivered timestamp must belong to current period');

vm.runInContext('workPeriodMode="weekly"; weekStartDay=1;',context);
const weeklyCurrent='2026-12-14';
const weeklyVisible=new Set([weeklyCurrent,'2026-12-07','2026-11-30']);
assert.equal(api.isDeliveryItemVisible({fecha:'2026-11-30T12:00:00',entregado:false},weeklyVisible,weeklyCurrent),true,'weekly pending visibility remains three weeks');
assert.equal(api.isDeliveryItemVisible({fecha:'2026-12-14T12:00:00',entregado:true,entregado_en:'2026-12-16T12:00:00'},weeklyVisible,weeklyCurrent),true,'weekly completed delivery remains visible in its week');
assert.equal(api.isDeliveryItemVisible({fecha:'2026-12-07T12:00:00',entregado:true,entregado_en:'2026-12-09T12:00:00'},weeklyVisible,weeklyCurrent),false,'weekly completed previous-period delivery remains hidden');

assert.match(html,/id="workPeriodModeSelect"/);
assert.match(html,/value="weekly">Semana/);
assert.match(html,/value="biweekly">Quincena/);
assert.match(html,/value="monthly">Mes/);
assert.match(script,/workPeriodMode = 'weekly'/);
assert.match(script,/pending_work_period_mode/);
assert.match(script,/El cambio se aplicará el/);
assert.match(migration,/default 'weekly'/);
assert.match(migration,/work_period_mode_effective_on/);
assert.ok(migration.includes("pending_work_period_mode in ('weekly','biweekly','monthly')"));
assert.match(migration,/semana_asignada/);

console.log('Business work periods: weekly compatibility, biweekly/monthly boundaries, deferred activation and delivery visibility OK');
