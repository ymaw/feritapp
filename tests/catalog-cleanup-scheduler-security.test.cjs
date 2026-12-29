const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const migration = fs.readFileSync(
  path.join(root, 'supabase/migrations/20261229130000_schedule_catalog_photo_cleanup.sql'),
  'utf8',
);
const worker = fs.readFileSync(
  path.join(root, 'supabase/functions/catalog-photo-cleanup/index.ts'),
  'utf8',
);

assert.match(migration, /create extension if not exists pg_cron/i);
assert.match(migration, /create extension if not exists pg_net/i);
assert.match(migration, /vault\.create_secret\s*\(/i);
assert.match(migration, /extensions\.gen_random_bytes\(32\)/i);
assert.match(migration, /extensions\.hmac\s*\(/i);
assert.match(migration, /catalog_photo_cleanup_cron_secret/);
assert.match(migration, /catalog_photo_cleanup_project_url/);
assert.match(migration, /grant execute on function private\.verify_catalog_cleanup_cron_signature\(text, text, text\)\s+to service_role/i);
assert.match(migration, /grant execute on function public\.verify_catalog_cleanup_cron_signature\(text, text, text\)\s+to service_role/i);
assert.match(migration, /p_user_id is null or job\.user_id = p_user_id/i);
assert.doesNotMatch(migration, /raise exception 'A cleanup owner is required'/i);
assert.match(migration, /cron\.schedule\s*\(/i);
assert.match(migration, /select private\.run_catalog_photo_cleanup_schedule\(\);/i);
assert.doesNotMatch(migration, /https:\/\/[^'\s]+\.supabase\.co/i);
assert.doesNotMatch(migration, /service_role\s*[:=]\s*['"][^'"]+['"]/i);

assert.match(worker, /x-timestamp/);
assert.match(worker, /x-signature/);
assert.match(worker, /MAX_SCHEDULED_REQUEST_AGE_SECONDS\s*=\s*300/);
assert.match(worker, /verify_catalog_cleanup_cron_signature/);
assert.match(worker, /rawBody !== "\{\}"/);
assert.match(worker, /\/auth\/v1\/user/);
assert.match(worker, /p_user_id: userId/);
assert.match(worker, /mode: isScheduled \? "scheduled" : "user"/);
assert.doesNotMatch(worker, /Deno\.env\.get\(["']CRON_SECRET["']\)/);

console.log('Catalog cleanup scheduler security checks passed.');
