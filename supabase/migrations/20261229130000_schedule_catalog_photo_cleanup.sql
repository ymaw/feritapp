-- Scheduled, authenticated cleanup for private Catalog photos.
-- The shared secret is generated in Vault at migration time and is never
-- written to a migration, cron command, HTTP header, or application bundle.
-- Configure the project URL in Vault after deployment (see docs/catalog-photo-cleanup-scheduler.md).

begin;

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- User-triggered cleanup remains scoped to p_user_id. NULL is reserved for the
-- service_role-only worker path (the existing function ACL is preserved).
create or replace function private.claim_catalog_photo_deletion_jobs(
  p_limit integer default 20,
  p_user_id uuid default null
)
returns table (
  id uuid,
  user_id uuid,
  catalog_item_id uuid,
  storage_path text,
  attempts integer
)
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if p_limit is null or p_limit < 1 or p_limit > 100 then
    raise exception 'Invalid batch size' using errcode = '22023';
  end if;

  return query
  with candidates as (
    select job.id
    from public.catalog_item_deletion_jobs job
    where (
        (job.status = 'pending' and job.available_at <= now())
        or (job.status = 'processing' and job.claimed_at < now() - interval '15 minutes')
      )
      and job.completed_at is null
      and (p_user_id is null or job.user_id = p_user_id)
    order by job.created_at, job.id
    for update skip locked
    limit p_limit
  )
  update public.catalog_item_deletion_jobs job
  set status = 'processing',
      claimed_at = now(),
      attempts = job.attempts + 1
  from candidates
  where job.id = candidates.id
  returning job.id, job.user_id, job.catalog_item_id, job.storage_path, job.attempts;
end;
$function$;

-- The verifier compares the request signature inside Postgres. The secret is
-- only read from Vault and never returned to the Edge Function.
create or replace function private.verify_catalog_cleanup_cron_signature(
  p_timestamp text,
  p_signature text,
  p_body text
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  v_secret text;
  v_epoch bigint;
  v_expected bytea;
  v_received bytea;
begin
  if p_timestamp is null
     or p_timestamp !~ '^[0-9]{10,12}$'
     or p_signature is null
     or p_signature !~ '^[0-9a-fA-F]{64}$'
     or p_body is distinct from '{}' then
    return false;
  end if;

  v_epoch := p_timestamp::bigint;
  if abs(extract(epoch from clock_timestamp())::bigint - v_epoch) > 300 then
    return false;
  end if;

  select secret.decrypted_secret
    into v_secret
  from vault.decrypted_secrets secret
  where secret.name = 'catalog_photo_cleanup_cron_secret';

  if v_secret is null then
    return false;
  end if;

  v_expected := extensions.hmac(
    convert_to(p_timestamp || '.' || p_body, 'UTF8'),
    convert_to(v_secret, 'UTF8'),
    'sha256'
  );
  v_received := decode(p_signature, 'hex');

  return v_expected = v_received;
exception
  when others then
    return false;
end;
$function$;

revoke all on function private.verify_catalog_cleanup_cron_signature(text, text, text)
  from public, anon, authenticated;
grant execute on function private.verify_catalog_cleanup_cron_signature(text, text, text)
  to service_role;

create or replace function public.verify_catalog_cleanup_cron_signature(
  p_timestamp text,
  p_signature text,
  p_body text
)
returns boolean
language sql
security invoker
set search_path = ''
as $function$
  select private.verify_catalog_cleanup_cron_signature(p_timestamp, p_signature, p_body);
$function$;

revoke all on function public.verify_catalog_cleanup_cron_signature(text, text, text)
  from public, anon, authenticated;
grant execute on function public.verify_catalog_cleanup_cron_signature(text, text, text)
  to service_role;

-- Create one random secret per database. Do not put its value in source control.
do $block$
begin
  if not exists (
    select 1 from vault.secrets
    where name = 'catalog_photo_cleanup_cron_secret'
  ) then
    perform vault.create_secret(
      encode(extensions.gen_random_bytes(32), 'hex'),
      'catalog_photo_cleanup_cron_secret',
      'HMAC secret for the scheduled Catalog photo cleanup worker'
    );
  end if;
end;
$block$;

-- This function intentionally does nothing until the project URL is added to
-- Vault outside source control. Its cron command contains no URL or secret.
create or replace function private.run_catalog_photo_cleanup_schedule()
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_project_url text;
  v_secret text;
  v_timestamp text;
  v_body jsonb := '{}'::jsonb;
  v_signature text;
  v_request_id bigint;
begin
  select secret.decrypted_secret into v_project_url
  from vault.decrypted_secrets secret
  where secret.name = 'catalog_photo_cleanup_project_url';

  if v_project_url is null then
    return null;
  end if;

  select secret.decrypted_secret into v_secret
  from vault.decrypted_secrets secret
  where secret.name = 'catalog_photo_cleanup_cron_secret';

  if v_secret is null then
    return null;
  end if;

  v_timestamp := floor(extract(epoch from clock_timestamp()))::bigint::text;
  v_signature := encode(
    extensions.hmac(
      convert_to(v_timestamp || '.' || v_body::text, 'UTF8'),
      convert_to(v_secret, 'UTF8'),
      'sha256'
    ),
    'hex'
  );

  v_request_id := net.http_post(
    url := rtrim(v_project_url, '/') || '/functions/v1/catalog-photo-cleanup',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-timestamp', v_timestamp,
      'x-signature', v_signature
    ),
    body := v_body,
    timeout_milliseconds := 10000
  );

  return v_request_id;
end;
$function$;

revoke all on function private.run_catalog_photo_cleanup_schedule()
  from public, anon, authenticated, service_role;

-- One invocation per minute; the worker claims at most 20 jobs per run.
select cron.schedule(
  'catalog-photo-cleanup',
  '* * * * *',
  'select private.run_catalog_photo_cleanup_schedule();'
);

commit;
