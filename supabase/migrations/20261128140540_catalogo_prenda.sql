-- FeritApp: esquema inicial del Catalogo de prendas.
-- Esquema de Catálogo: persistencia, asignación/reasignación auditada y borrado seguro.
-- La limpieza binaria de Storage queda a cargo de un worker de confianza.

begin;

create table public.catalog_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  category text not null,
  article text not null,
  price bigint not null default 0,
  brand text null,
  size text null,
  observations text null,
  measurements jsonb not null default '{}'::jsonb,
  publication_status text not null default 'unpublished',
  published_at timestamptz null,
  lifecycle_status text not null default 'active',
  deletion_started_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint catalog_items_id_user_key unique (id, user_id),
  constraint catalog_items_category_not_blank check (length(btrim(category)) > 0),
  constraint catalog_items_article_not_blank check (length(btrim(article)) > 0),
  constraint catalog_items_price_nonnegative check (price >= 0),
  constraint catalog_items_measurements_object
    check (jsonb_typeof(measurements) = 'object'),
  constraint catalog_items_publication_status
    check (publication_status in ('unpublished', 'published')),
  constraint catalog_items_publication_timestamp
    check (
      (publication_status = 'published' and published_at is not null)
      or (publication_status = 'unpublished' and published_at is null)
    ),
  constraint catalog_items_lifecycle_status
    check (lifecycle_status in ('active', 'archived', 'deleting')),
  constraint catalog_items_deletion_timestamp
    check (
      (lifecycle_status = 'deleting' and deletion_started_at is not null)
      or (lifecycle_status in ('active', 'archived') and deletion_started_at is null)
    )
);

create index catalog_items_user_lifecycle_created_idx
  on public.catalog_items (user_id, lifecycle_status, created_at desc);
create index catalog_items_user_publication_idx
  on public.catalog_items (user_id, publication_status);

alter table public.catalog_items enable row level security;

create policy catalog_items_select_own
  on public.catalog_items for select to authenticated
  using ((select auth.uid()) = user_id);

create policy catalog_items_insert_own
  on public.catalog_items for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and lifecycle_status = 'active'
    and deletion_started_at is null
  );

create policy catalog_items_update_own
  on public.catalog_items for update to authenticated
  using (
    (select auth.uid()) = user_id
    and lifecycle_status in ('active', 'archived')
  )
  with check (
    (select auth.uid()) = user_id
    and lifecycle_status in ('active', 'archived')
    and deletion_started_at is null
  );

revoke all on public.catalog_items from public, anon, authenticated;
grant select on public.catalog_items to authenticated;
grant insert (
  id, category, article, price, brand, size, observations, measurements,
  publication_status, published_at
) on public.catalog_items to authenticated;
grant update (
  category, article, price, brand, size, observations, measurements,
  publication_status, published_at, lifecycle_status, updated_at
) on public.catalog_items to authenticated;
grant all on public.catalog_items to service_role;

-- La venta conserva su propio ciclo de vida. Borrar la prenda elimina su venta;
-- borrar la venta no elimina la prenda.
alter table public.sales
  add column catalog_item_id uuid null;

alter table public.sales
  add constraint sales_catalog_item_owner_fkey
  foreign key (catalog_item_id, user_id)
  references public.catalog_items (id, user_id)
  on delete cascade;

create unique index sales_catalog_item_id_unique
  on public.sales (catalog_item_id)
  where catalog_item_id is not null;

create index sales_user_catalog_item_idx
  on public.sales (user_id, catalog_item_id)
  where catalog_item_id is not null;
 
-- Assignment history is retained even if a catalog item or sale is later deleted.
create table public.catalog_item_assignment_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  catalog_item_id uuid not null,
  sale_id uuid not null,
  operation text not null,
  previous_client text null,
  new_client text not null,
  occurred_at timestamptz not null default now(),
  constraint catalog_item_assignment_events_operation
    check (operation in ('assigned', 'reassigned')),
  constraint catalog_item_assignment_events_new_client
    check (length(btrim(new_client)) > 0),
  constraint catalog_item_assignment_events_client_change
    check (
      (operation = 'assigned' and previous_client is null)
      or (operation = 'reassigned' and previous_client is not null
          and previous_client <> new_client)
    )
);

create index catalog_item_assignment_events_owner_item_idx
  on public.catalog_item_assignment_events (user_id, catalog_item_id, occurred_at desc);

alter table public.catalog_item_assignment_events enable row level security;
create policy catalog_item_assignment_events_select_own
  on public.catalog_item_assignment_events for select to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.catalog_item_assignment_events from public, anon, authenticated;
grant select on public.catalog_item_assignment_events to authenticated;
grant all on public.catalog_item_assignment_events to service_role;


create table public.catalog_item_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  catalog_item_id uuid not null,
  storage_path text not null,
  mime_type text not null,
  byte_size bigint not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  deletion_requested_at timestamptz null,

  constraint catalog_item_photos_item_owner_fkey
    foreign key (catalog_item_id, user_id)
    references public.catalog_items (id, user_id)
    on delete cascade,
  constraint catalog_item_photos_storage_path_unique unique (storage_path),
  constraint catalog_item_photos_mime_type
    check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  constraint catalog_item_photos_byte_size
    check (byte_size between 1 and 12582912),
  constraint catalog_item_photos_sort_order
    check (sort_order >= 0),
  constraint catalog_item_photos_storage_path_shape
    check (
      storage_path ~ (
        '^' || user_id::text || '/' || catalog_item_id::text || '/'
        || id::text || '[.](jpg|jpeg|png|webp)$'
      )
    )
);

create index catalog_item_photos_user_item_order_idx
  on public.catalog_item_photos (user_id, catalog_item_id, sort_order);

alter table public.catalog_item_photos enable row level security;

create policy catalog_item_photos_select_own
  on public.catalog_item_photos for select to authenticated
  using (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.catalog_items ci
      where ci.id = catalog_item_id
        and ci.user_id = (select auth.uid())
        and ci.lifecycle_status in ('active', 'archived')
    )
    and deletion_requested_at is null
  );

create policy catalog_item_photos_insert_own
  on public.catalog_item_photos for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.catalog_items ci
      where ci.id = catalog_item_id
        and ci.user_id = (select auth.uid())
        and ci.lifecycle_status = 'active'
    )
  );

create policy catalog_item_photos_update_own
  on public.catalog_item_photos for update to authenticated
  using (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.catalog_items ci
      where ci.id = catalog_item_id
        and ci.user_id = (select auth.uid())
        and ci.lifecycle_status in ('active', 'archived')
    )
    and deletion_requested_at is null
  )
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.catalog_items ci
      where ci.id = catalog_item_id
        and ci.user_id = (select auth.uid())
        and ci.lifecycle_status in ('active', 'archived')
    )
    and deletion_requested_at is null
  );

revoke all on public.catalog_item_photos from public, anon, authenticated;
grant select on public.catalog_item_photos to authenticated;
grant insert (id, catalog_item_id, storage_path, mime_type, byte_size, sort_order)
  on public.catalog_item_photos to authenticated;
grant update (sort_order) on public.catalog_item_photos to authenticated;
grant all on public.catalog_item_photos to service_role;

-- La cola solo sera manipulada por procesos de confianza. No se concede acceso
-- directo a clientes; las tareas se incorporaran en la fase de borrado seguro.
create table public.catalog_item_deletion_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  catalog_item_id uuid not null,
  storage_path text not null,
  attempts integer not null default 0,
  last_error text null,
  completed_at timestamptz null,
  created_at timestamptz not null default now(),

  -- Intentionally no FK to catalog_items: cleanup jobs must survive item deletion.
  constraint catalog_item_deletion_jobs_storage_path_unique unique (storage_path),
  constraint catalog_item_deletion_jobs_attempts_nonnegative check (attempts >= 0),
  constraint catalog_item_deletion_jobs_path_owner
    check (
      storage_path like user_id::text || '/' || catalog_item_id::text || '/%'
    )
);

create index catalog_item_deletion_jobs_pending_idx
  on public.catalog_item_deletion_jobs (created_at)
  where completed_at is null;

alter table public.catalog_item_deletion_jobs enable row level security;
revoke all on public.catalog_item_deletion_jobs from public, anon, authenticated;
grant all on public.catalog_item_deletion_jobs to service_role;

-- Bucket privado dedicado. No se modifica el bucket existente "avatars".
insert into storage.buckets (
  id, name, public, file_size_limit, allowed_mime_types
)
values (
  'catalogo-prendas',
  'catalogo-prendas',
  false,
  12582912,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
);

create policy catalogo_prendas_select_own
  on storage.objects for select to authenticated
  using (
    bucket_id = 'catalogo-prendas'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.catalog_items ci
      where ci.id::text = (storage.foldername(name))[2]
        and ci.user_id = (select auth.uid())
        and ci.lifecycle_status in ('active', 'archived')
        and exists (
          select 1 from public.catalog_item_photos photo
          where photo.user_id = (select auth.uid())
            and photo.catalog_item_id = ci.id
            and photo.storage_path = name
            and photo.deletion_requested_at is null
        )
    )
  );

create policy catalogo_prendas_insert_own
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'catalogo-prendas'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.catalog_items ci
      where ci.id::text = (storage.foldername(name))[2]
        and ci.user_id = (select auth.uid())
        and ci.lifecycle_status = 'active'
        and exists (
          select 1 from public.catalog_item_photos photo
          where photo.user_id = (select auth.uid())
            and photo.catalog_item_id = ci.id
            and photo.storage_path = name
            and photo.deletion_requested_at is null
        )
    )
  );

create policy catalogo_prendas_update_own
  on storage.objects for update to authenticated
  using (
    bucket_id = 'catalogo-prendas'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.catalog_items ci
      where ci.id::text = (storage.foldername(name))[2]
        and ci.user_id = (select auth.uid())
        and ci.lifecycle_status = 'active'
        and exists (
          select 1 from public.catalog_item_photos photo
          where photo.user_id = (select auth.uid())
            and photo.catalog_item_id = ci.id
            and photo.storage_path = name
            and photo.deletion_requested_at is null
        )
    )
  )
  with check (
    bucket_id = 'catalogo-prendas'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.catalog_items ci
      where ci.id::text = (storage.foldername(name))[2]
        and ci.user_id = (select auth.uid())
        and ci.lifecycle_status = 'active'
        and exists (
          select 1 from public.catalog_item_photos photo
          where photo.user_id = (select auth.uid())
            and photo.catalog_item_id = ci.id
            and photo.storage_path = name
            and photo.deletion_requested_at is null
        )
    )
  );

create policy catalogo_prendas_delete_own
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'catalogo-prendas'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.catalog_items ci
      where ci.id::text = (storage.foldername(name))[2]
        and ci.user_id = (select auth.uid())
        and ci.lifecycle_status = 'deleting'
        and exists (
          select 1 from public.catalog_item_photos photo
          where photo.user_id = (select auth.uid())
            and photo.catalog_item_id = ci.id
            and photo.storage_path = name
            and photo.deletion_requested_at is null
        )
    )
  );


-- Privileged catalog operations live outside exposed schemas. The assignment
-- function validates auth.uid() and ownership; cleanup requests are owner-scoped,
-- while only service_role can claim/finalize Storage jobs. Public RPC wrappers below
-- are SECURITY INVOKER and have only role-specific EXECUTE grants.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated, service_role;

create or replace function private.assign_catalog_item(p_item_id uuid, p_client_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_client_name text := btrim(coalesce(p_client_name, ''));
  v_item public.catalog_items%rowtype;
  v_sale public.sales%rowtype;
  v_previous_client text;
  v_operation text;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_item_id is null or v_client_name = '' then
    raise exception 'A catalog item and client name are required' using errcode = '22023';
  end if;

  select * into v_item
  from public.catalog_items
  where id = p_item_id
    and user_id = v_user_id
    and lifecycle_status = 'active'
  for update;

  if not found then
    raise exception 'Catalog item not found or not assignable' using errcode = 'P0002';
  end if;
  if v_item.price <= 0 then
    raise exception 'A catalog item must have a positive price before assignment' using errcode = '23514';
  end if;

  select * into v_sale
  from public.sales
  where catalog_item_id = p_item_id
    and user_id = v_user_id
  for update;

  if found then
    if v_sale.cliente = v_client_name then
      insert into public.clients (user_id, name)
      select v_user_id, v_client_name
      where not exists (
        select 1 from public.clients
        where user_id = v_user_id and lower(name) = lower(v_client_name)
      );
      return to_jsonb(v_sale);
    end if;
    if v_sale.pagado then
      raise exception 'A paid catalog item cannot be reassigned' using errcode = '23514';
    end if;
    if v_sale.entregado then
      raise exception 'A delivered catalog item cannot be reassigned' using errcode = '23514';
    end if;

    v_previous_client := v_sale.cliente;
    update public.sales
    set cliente = v_client_name
    where id = v_sale.id and user_id = v_user_id
    returning * into v_sale;
    v_operation := 'reassigned';
  else
    insert into public.sales (
      user_id, cliente, articulo, precio, categoria, catalog_item_id
    ) values (
      v_user_id, v_client_name, v_item.article, v_item.price, v_item.category, v_item.id
    )
    returning * into v_sale;
    v_operation := 'assigned';
  end if;

  insert into public.clients (user_id, name)
  select v_user_id, v_client_name
  where not exists (
    select 1 from public.clients
    where user_id = v_user_id and lower(name) = lower(v_client_name)
  );

  insert into public.catalog_item_assignment_events (
    user_id, catalog_item_id, sale_id, operation, previous_client, new_client
  ) values (
    v_user_id, v_item.id, v_sale.id, v_operation, v_previous_client, v_client_name
  );

  return to_jsonb(v_sale);
end;
$$;


-- Sales remains the commercial source of truth. When a linked sale changes its
-- shared fields, mirror them into the catalog item in the same PostgreSQL
-- transaction. SECURITY INVOKER keeps the caller's RLS and column grants active.
create or replace function private.sync_catalog_item_from_sale()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.catalog_item_id is null then
    return new;
  end if;

  if new.articulo is null or length(btrim(new.articulo)) = 0 then
    raise exception 'A linked catalog item requires a non-empty article'
      using errcode = '23514';
  end if;
  if new.categoria is null or length(btrim(new.categoria)) = 0 then
    raise exception 'A linked catalog item requires a non-empty category'
      using errcode = '23514';
  end if;
  if new.precio is null or new.precio <= 0 or new.precio <> trunc(new.precio) then
    raise exception 'A linked catalog item requires a positive whole-peso price'
      using errcode = '23514';
  end if;

  update public.catalog_items
  set category = btrim(new.categoria),
      article = btrim(new.articulo),
      price = new.precio::bigint,
      updated_at = now()
  where id = new.catalog_item_id
    and user_id = new.user_id
    and lifecycle_status in ('active', 'archived');

  if not found then
    raise exception 'The linked catalog item is not available to this sale owner'
      using errcode = '23503';
  end if;

  return new;
end;
$$;

create trigger sales_sync_catalog_item_fields
after insert or update of catalog_item_id, articulo, precio, categoria
on public.sales
for each row
execute function private.sync_catalog_item_from_sale();

revoke all on function private.sync_catalog_item_from_sale() from public, anon, authenticated;

alter table public.catalog_item_deletion_jobs
  add column status text not null default 'pending',
  add column claimed_at timestamptz null,
  -- Delay first cleanup so an upload that timed out locally can still finish remotely.
  add column available_at timestamptz not null default (now() + interval '15 minutes');
alter table public.catalog_item_deletion_jobs
  add constraint catalog_item_deletion_jobs_status
  check (status in ('pending', 'processing', 'completed', 'failed'));

create or replace function private.request_catalog_photo_deletion(p_photo_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_photo public.catalog_item_photos%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select * into v_photo
  from public.catalog_item_photos
  where id = p_photo_id and user_id = v_user_id
    and deletion_requested_at is null
  for update;

  if not found then
    raise exception 'Photo not found or cleanup already requested' using errcode = 'P0002';
  end if;

  insert into public.catalog_item_deletion_jobs
    (user_id, catalog_item_id, storage_path)
  values (v_photo.user_id, v_photo.catalog_item_id, v_photo.storage_path)
  on conflict (storage_path) do nothing;

  update public.catalog_item_photos
  set deletion_requested_at = now()
  where id = p_photo_id and user_id = v_user_id;
end;
$$;

create or replace function private.request_catalog_item_deletion(p_item_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  perform 1 from public.catalog_items
  where id = p_item_id and user_id = v_user_id
    and lifecycle_status in ('active', 'archived')
  for update;

  if not found then
    raise exception 'Catalog item not found or already deleting' using errcode = 'P0002';
  end if;

  insert into public.catalog_item_deletion_jobs
    (user_id, catalog_item_id, storage_path)
  select photo.user_id, photo.catalog_item_id, photo.storage_path
  from public.catalog_item_photos photo
  where photo.catalog_item_id = p_item_id and photo.user_id = v_user_id
  on conflict (storage_path) do nothing;

  -- The queue is durable before cascades remove the item, linked sale and metadata.
  delete from public.catalog_items
  where id = p_item_id and user_id = v_user_id;
end;
$$;

create or replace function private.claim_catalog_photo_deletion_jobs(p_limit integer default 20, p_user_id uuid default null)
returns table (
  id uuid, user_id uuid, catalog_item_id uuid, storage_path text, attempts integer
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_limit < 1 or p_limit > 100 then
    raise exception 'Invalid batch size' using errcode = '22023';
  end if;
  if p_user_id is null then
    raise exception 'A cleanup owner is required' using errcode = '22023';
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
$$;

create or replace function private.complete_catalog_photo_deletion_job(p_job_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_path text;
begin
  select job.storage_path into v_path
  from public.catalog_item_deletion_jobs job
  where job.id = p_job_id and job.status = 'processing'
  for update;

  if not found then
    raise exception 'Cleanup job is not claimed' using errcode = 'P0002';
  end if;

  delete from public.catalog_item_photos
  where storage_path = v_path;

  update public.catalog_item_deletion_jobs
  set status = 'completed', completed_at = now(), claimed_at = null,
      last_error = null
  where id = p_job_id;
end;
$$;

create or replace function private.fail_catalog_photo_deletion_job(p_job_id uuid, p_error text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.catalog_item_deletion_jobs
  set status = 'pending',
      claimed_at = null,
      -- Keep retrying indefinitely with bounded exponential backoff (2–256 min).
      -- A failed attempt never strands a user's private photo permanently.
      available_at = now() + make_interval(mins => least(256, (2 ^ least(attempts, 8))::integer)),
      last_error = left(coalesce(p_error, 'Storage cleanup failed'), 1000)
  where id = p_job_id and status = 'processing';

  if not found then
    raise exception 'Cleanup job is not claimed' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function private.assign_catalog_item(uuid, text) from public, anon, authenticated;
grant execute on function private.assign_catalog_item(uuid, text) to authenticated;

revoke all on function private.request_catalog_photo_deletion(uuid) from public, anon, authenticated;
revoke all on function private.request_catalog_item_deletion(uuid) from public, anon, authenticated;
revoke all on function private.claim_catalog_photo_deletion_jobs(integer, uuid) from public, anon, authenticated;
revoke all on function private.complete_catalog_photo_deletion_job(uuid) from public, anon, authenticated;
revoke all on function private.fail_catalog_photo_deletion_job(uuid, text) from public, anon, authenticated;
grant execute on function private.request_catalog_photo_deletion(uuid) to authenticated;
grant execute on function private.request_catalog_item_deletion(uuid) to authenticated;
grant execute on function private.claim_catalog_photo_deletion_jobs(integer, uuid) to service_role;
grant execute on function private.complete_catalog_photo_deletion_job(uuid) to service_role;
grant execute on function private.fail_catalog_photo_deletion_job(uuid, text) to service_role;

create or replace function public.assign_catalog_item(p_item_id uuid, p_client_name text)
returns jsonb
language sql
security invoker
set search_path = ''
as $$ select private.assign_catalog_item(p_item_id, p_client_name); $$;

-- PostgREST entry points: invoker context is preserved; privilege escalation is
-- confined to the private implementations and cannot be reached via an exposed schema.
create or replace function public.request_catalog_photo_deletion(p_photo_id uuid)
returns void language sql security invoker set search_path = ''
as $$ select private.request_catalog_photo_deletion(p_photo_id); $$;

create or replace function public.request_catalog_item_deletion(p_item_id uuid)
returns void language sql security invoker set search_path = ''
as $$ select private.request_catalog_item_deletion(p_item_id); $$;

create or replace function public.claim_catalog_photo_deletion_jobs(
  p_limit integer default 20,
  p_user_id uuid default null
)
returns table (
  id uuid, user_id uuid, catalog_item_id uuid, storage_path text, attempts integer
)
language sql security invoker set search_path = ''
as $$ select * from private.claim_catalog_photo_deletion_jobs(p_limit, p_user_id); $$;

create or replace function public.complete_catalog_photo_deletion_job(p_job_id uuid)
returns void language sql security invoker set search_path = ''
as $$ select private.complete_catalog_photo_deletion_job(p_job_id); $$;

create or replace function public.fail_catalog_photo_deletion_job(p_job_id uuid, p_error text)
returns void language sql security invoker set search_path = ''
as $$ select private.fail_catalog_photo_deletion_job(p_job_id, p_error); $$;

revoke all on function public.assign_catalog_item(uuid, text) from public, anon, authenticated;
grant execute on function public.assign_catalog_item(uuid, text) to authenticated;

revoke all on function public.request_catalog_photo_deletion(uuid) from public, anon, authenticated;
revoke all on function public.request_catalog_item_deletion(uuid) from public, anon, authenticated;
revoke all on function public.claim_catalog_photo_deletion_jobs(integer, uuid) from public, anon, authenticated;
revoke all on function public.complete_catalog_photo_deletion_job(uuid) from public, anon, authenticated;
revoke all on function public.fail_catalog_photo_deletion_job(uuid, text) from public, anon, authenticated;
grant execute on function public.request_catalog_photo_deletion(uuid) to authenticated;
grant execute on function public.request_catalog_item_deletion(uuid) to authenticated;
grant execute on function public.claim_catalog_photo_deletion_jobs(integer, uuid) to service_role;
grant execute on function public.complete_catalog_photo_deletion_job(uuid) to service_role;
grant execute on function public.fail_catalog_photo_deletion_job(uuid, text) to service_role;

commit;
