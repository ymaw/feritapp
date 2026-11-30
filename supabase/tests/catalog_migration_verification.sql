-- Catalog migration integration/security tests.
-- Run after 20261113000000_core_schema.sql and 20261128140540_catalogo_prenda.sql.
\set ON_ERROR_STOP on

INSERT INTO public.catalog_items
  (id,user_id,category,article,price)
VALUES
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','Vestidos','Vestido A',35000),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','22222222-2222-4222-8222-222222222222','Tops','Top B',12000),
 ('99999999-9999-4999-8999-999999999999','11111111-1111-4111-8111-111111111111','Faldas','Falda A2',18000);

INSERT INTO public.sales
  (id,user_id,cliente,articulo,precio,catalog_item_id)
VALUES
 ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','11111111-1111-4111-8111-111111111111','Cliente A','Vestido A',35000,'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');

INSERT INTO public.catalog_item_photos
  (id,user_id,catalog_item_id,storage_path,mime_type,byte_size,sort_order)
VALUES
 ('dddddddd-dddd-4ddd-8ddd-dddddddddddd','11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/dddddddd-dddd-4ddd-8ddd-dddddddddddd.jpg',
  'image/jpeg',1024,0),
 ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee','22222222-2222-4222-8222-222222222222','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  '22222222-2222-4222-8222-222222222222/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee.webp',
  'image/webp',2048,0);

INSERT INTO storage.objects(bucket_id,name)
VALUES
 ('catalogo-prendas','11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/dddddddd-dddd-4ddd-8ddd-dddddddddddd.jpg'),
 ('catalogo-prendas','22222222-2222-4222-8222-222222222222/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee.webp');

-- A linked sale must be unique per catalog item and ownership must match.
DO $$
BEGIN
  BEGIN
    INSERT INTO public.sales(user_id,cliente,articulo,precio,catalog_item_id)
    VALUES ('11111111-1111-4111-8111-111111111111','Otro','Duplicada',35000,'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
    RAISE EXCEPTION 'Expected unique catalog sale constraint to reject duplicate link';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;

  BEGIN
    INSERT INTO public.sales(user_id,cliente,articulo,precio,catalog_item_id)
    VALUES ('22222222-2222-4222-8222-222222222222','Otro','Ownership mismatch',12000,'99999999-9999-4999-8999-999999999999');
    RAISE EXCEPTION 'Expected composite owner FK to reject cross-tenant sale link';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
END $$;

-- Queue rows intentionally outlive the catalog item until Storage cleanup is confirmed.
INSERT INTO public.catalog_item_deletion_jobs(user_id,catalog_item_id,storage_path)
VALUES ('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
 '11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/dddddddd-dddd-4ddd-8ddd-dddddddddddd.jpg');

-- Simulate authenticated user A: only their catalog, photo metadata and object are visible.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
DO $$
DECLARE n integer;
BEGIN
  IF NOT has_column_privilege('authenticated', 'public.catalog_items', 'id', 'INSERT') THEN
    RAISE EXCEPTION 'Authenticated role must be allowed to insert the generated catalog item UUID';
  END IF;
  SELECT count(*) INTO n FROM public.catalog_items;
  IF n <> 2 THEN RAISE EXCEPTION 'Catalog RLS leak/visibility failure for user A: %',n; END IF;
  SELECT count(*) INTO n FROM public.catalog_item_photos;
  IF n <> 1 THEN RAISE EXCEPTION 'Photo metadata RLS failure for user A: %',n; END IF;
  SELECT count(*) INTO n FROM storage.objects WHERE bucket_id='catalogo-prendas';
  IF n <> 1 THEN RAISE EXCEPTION 'Storage object RLS failure for user A: %',n; END IF;

  BEGIN
    INSERT INTO storage.objects(bucket_id,name)
    VALUES ('catalogo-prendas','11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/orphan.jpg');
    RAISE EXCEPTION 'Expected Storage policy to reject object without photo metadata';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  -- Active photos cannot be removed directly by the authenticated client.
  -- Their metadata must remain until a trusted cleanup operation confirms Storage removal.
  BEGIN
    DELETE FROM public.catalog_item_photos
    WHERE id='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
    RAISE EXCEPTION 'Expected direct photo metadata deletion to be denied';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  -- Editing a linked sale mirrors shared fields into the catalog item atomically.
  UPDATE public.sales
  SET articulo='Vestido A actualizado',
      categoria='Vestidos especiales',
      precio=36000
  WHERE id='cccccccc-cccc-4ccc-8ccc-cccccccccccc';

  -- Assign an unassigned item, then reassign an unpaid and undelivered sale in place.
  PERFORM public.assign_catalog_item('99999999-9999-4999-8999-999999999999', 'Cliente nuevo');
  PERFORM public.assign_catalog_item('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Cliente reasignado');
  -- Repeating the same assignment is idempotent and must not add audit noise.
  PERFORM public.assign_catalog_item('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Cliente reasignado');

  UPDATE public.sales
  SET pagado=true
  WHERE catalog_item_id='99999999-9999-4999-8999-999999999999';
  BEGIN
    PERFORM public.assign_catalog_item('99999999-9999-4999-8999-999999999999', 'Cliente no permitido');
    RAISE EXCEPTION 'Expected paid catalog item reassignment to be rejected';
  EXCEPTION WHEN check_violation THEN NULL;
  END;

  UPDATE public.sales
  SET entregado=true
  WHERE catalog_item_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  BEGIN
    PERFORM public.assign_catalog_item('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Cliente no permitido');
    RAISE EXCEPTION 'Expected delivered catalog item reassignment to be rejected';
  EXCEPTION WHEN check_violation THEN NULL;
  END;

  SELECT count(*) INTO n
  FROM public.catalog_item_assignment_events
  WHERE user_id='11111111-1111-4111-8111-111111111111';
  IF n <> 2 THEN
    RAISE EXCEPTION 'Expected exactly two successful assignment audit events, found %',n;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.sales
    WHERE id='cccccccc-cccc-4ccc-8ccc-cccccccccccc'
      AND cliente='Cliente reasignado'
      AND entregado=true
      AND catalog_item_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  ) THEN
    RAISE EXCEPTION 'Reassignment must update the existing sale row without duplication';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.catalog_item_assignment_events
    WHERE catalog_item_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
      AND operation='reassigned'
      AND previous_client='Cliente A'
      AND new_client='Cliente reasignado'
  ) THEN
    RAISE EXCEPTION 'Reassignment audit trail is incomplete';
  END IF;

  -- Catalog prices are whole ARS pesos; an invalid sale edit must roll back.
  BEGIN
    UPDATE public.sales
    SET precio=36000.50
    WHERE id='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
    RAISE EXCEPTION 'Expected linked catalog sale to reject fractional pesos';
  EXCEPTION WHEN check_violation THEN NULL;
  END;

  IF NOT EXISTS (
    SELECT 1 FROM public.sales
    WHERE id='cccccccc-cccc-4ccc-8ccc-cccccccccccc'
      AND precio=36000
  ) THEN
    RAISE EXCEPTION 'Rejected linked sale update changed the sale row';
  END IF;

  -- Authenticated users may request photo cleanup, but cannot remove the object or metadata.
  PERFORM public.request_catalog_photo_deletion('dddddddd-dddd-4ddd-8ddd-dddddddddddd');
  IF EXISTS (
    SELECT 1 FROM public.catalog_item_photos
    WHERE id='dddddddd-dddd-4ddd-8ddd-dddddddddddd'
  ) THEN
    RAISE EXCEPTION 'Deletion-requested photo metadata must be hidden from its owner';
  END IF;
  DELETE FROM storage.objects
  WHERE bucket_id='catalogo-prendas'
    AND name='11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/dddddddd-dddd-4ddd-8ddd-dddddddddddd.jpg';
END $$;
RESET ROLE;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.catalog_items
    WHERE id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
      AND article='Vestido A actualizado'
      AND category='Vestidos especiales'
      AND price=36000
  ) THEN
    RAISE EXCEPTION 'Linked sale fields were not synchronized to the catalog item';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.catalog_item_deletion_jobs
    WHERE storage_path='11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/dddddddd-dddd-4ddd-8ddd-dddddddddddd.jpg'
      AND status='pending'
      AND available_at > now()
  ) THEN
    RAISE EXCEPTION 'Photo cleanup request must create a durable job with a late-upload safety window';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM storage.objects
    WHERE bucket_id='catalogo-prendas'
      AND name='11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/dddddddd-dddd-4ddd-8ddd-dddddddddddd.jpg'
  ) THEN
    RAISE EXCEPTION 'Storage object was removed before trusted cleanup';
  END IF;
END $$;
SET ROLE authenticated;
DO $$
BEGIN
  BEGIN
    PERFORM public.claim_catalog_photo_deletion_jobs(1, '11111111-1111-4111-8111-111111111111');
    RAISE EXCEPTION 'Authenticated users must not claim trusted cleanup jobs';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;

-- Simulate authenticated user B: no access to user A data.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',false);
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM public.catalog_items;
  IF n <> 1 THEN RAISE EXCEPTION 'Catalog tenant isolation failed for user B: %',n; END IF;
  SELECT count(*) INTO n FROM public.catalog_item_photos;
  IF n <> 1 THEN RAISE EXCEPTION 'Photo tenant isolation failed for user B: %',n; END IF;
  SELECT count(*) INTO n FROM storage.objects WHERE bucket_id='catalogo-prendas';
  IF n <> 1 THEN RAISE EXCEPTION 'Storage tenant isolation failed for user B: %',n; END IF;
  SELECT count(*) INTO n FROM public.catalog_item_assignment_events;
  IF n <> 0 THEN RAISE EXCEPTION 'Assignment audit rows leaked across tenants: %',n; END IF;
  BEGIN
    PERFORM public.assign_catalog_item('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Cliente intruso');
    RAISE EXCEPTION 'User B must not assign user A catalog items';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;
  BEGIN
    PERFORM public.request_catalog_item_deletion('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
    RAISE EXCEPTION 'User B must not delete user A catalog item';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;
  BEGIN
    PERFORM public.request_catalog_photo_deletion('dddddddd-dddd-4ddd-8ddd-dddddddddddd');
    RAISE EXCEPTION 'User B must not request deletion of user A photo';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;
END $$;
RESET ROLE;

-- Deleting a catalog item cascades its linked sale and photo metadata, but preserves
-- the independent cleanup job until a trusted worker marks it complete.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
SELECT public.request_catalog_item_deletion('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
RESET ROLE;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.sales WHERE catalog_item_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') THEN
    RAISE EXCEPTION 'Linked sale was not removed with catalog item';
  END IF;
  IF EXISTS (SELECT 1 FROM public.catalog_item_photos WHERE catalog_item_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') THEN
    RAISE EXCEPTION 'Photo metadata was not removed with catalog item';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.catalog_item_deletion_jobs WHERE catalog_item_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' AND completed_at IS NULL) THEN
    RAISE EXCEPTION 'Storage cleanup job did not survive catalog item deletion';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM storage.objects
    WHERE bucket_id='catalogo-prendas'
      AND name='11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/dddddddd-dddd-4ddd-8ddd-dddddddddddd.jpg'
  ) THEN
    RAISE EXCEPTION 'Catalog deletion removed Storage before the worker ran';
  END IF;
END $$;


-- Privileged implementations must remain outside exposed schemas.
DO $$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.prosecdef
    AND p.proname IN (
      'assign_catalog_item',
      'request_catalog_photo_deletion',
      'request_catalog_item_deletion',
      'claim_catalog_photo_deletion_jobs',
      'complete_catalog_photo_deletion_job',
      'fail_catalog_photo_deletion_job'
    );
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'SECURITY DEFINER cleanup functions must not be exposed in public';
  END IF;

  SELECT count(*) INTO v_count
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'private'
    AND p.prosecdef
    AND p.proname IN (
      'assign_catalog_item',
      'request_catalog_photo_deletion',
      'request_catalog_item_deletion',
      'claim_catalog_photo_deletion_jobs',
      'complete_catalog_photo_deletion_job',
      'fail_catalog_photo_deletion_job'
    );
  IF v_count <> 6 THEN
    RAISE EXCEPTION 'Expected six privileged implementations in private, found %', v_count;
  END IF;

  IF has_function_privilege('anon', 'public.assign_catalog_item(uuid,text)', 'EXECUTE')
     OR NOT has_function_privilege('authenticated', 'public.assign_catalog_item(uuid,text)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.request_catalog_photo_deletion(uuid)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.request_catalog_item_deletion(uuid)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.claim_catalog_photo_deletion_jobs(integer,uuid)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.claim_catalog_photo_deletion_jobs(integer,uuid)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.complete_catalog_photo_deletion_job(uuid)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.fail_catalog_photo_deletion_job(uuid,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Cleanup RPC grants expose privileged operations to an unauthorized role';
  END IF;
END $$;

-- The linked-sale synchronization is an invoker trigger, not a callable privileged RPC.
DO $$
DECLARE v_proc oid;
BEGIN
  SELECT p.oid INTO v_proc
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='private' AND p.proname='sync_catalog_item_from_sale'
    AND p.prorettype='pg_catalog.trigger'::regtype
    AND NOT p.prosecdef;
  IF v_proc IS NULL THEN
    RAISE EXCEPTION 'Expected a SECURITY INVOKER catalog synchronization trigger function';
  END IF;
  IF has_function_privilege('authenticated', v_proc, 'EXECUTE') THEN
    RAISE EXCEPTION 'Authenticated users must not invoke the internal trigger function directly';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname='sales_sync_catalog_item_fields'
      AND tgrelid='public.sales'::regclass
      AND NOT tgisinternal
  ) THEN
    RAISE EXCEPTION 'Linked sale synchronization trigger is missing';
  END IF;
END $$;

-- Only the trusted worker role can claim jobs; failures retry and success finalizes.
SET ROLE service_role;
DO $$
DECLARE
  v_job uuid;
  v_path text;
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.claim_catalog_photo_deletion_jobs(10, '22222222-2222-4222-8222-222222222222')
  ) THEN
    RAISE EXCEPTION 'Worker claim crossed the authenticated owner boundary';
  END IF;

  -- The first claim is deliberately delayed to protect uploads whose client timed out.
  UPDATE public.catalog_item_deletion_jobs
  SET available_at=now()
  WHERE completed_at IS NULL
    AND user_id='11111111-1111-4111-8111-111111111111';

  SELECT id, storage_path INTO v_job, v_path
  FROM public.claim_catalog_photo_deletion_jobs(10, '11111111-1111-4111-8111-111111111111')
  LIMIT 1;
  IF v_job IS NULL THEN
    RAISE EXCEPTION 'Trusted worker could not claim a due cleanup job';
  END IF;

  PERFORM public.fail_catalog_photo_deletion_job(v_job, 'simulated Storage failure');
  IF NOT EXISTS (
    SELECT 1 FROM public.catalog_item_deletion_jobs
    WHERE id=v_job AND status='pending' AND completed_at IS NULL
      AND attempts=1 AND last_error='simulated Storage failure'
      AND available_at > now()
  ) THEN
    RAISE EXCEPTION 'Failed cleanup job was not returned with a delayed retry';
  END IF;

  -- Simulate elapsed backoff, then prove a job remains retryable beyond eight attempts.
  UPDATE public.catalog_item_deletion_jobs
  SET attempts=8, available_at=now()
  WHERE id=v_job;
  SELECT id, storage_path INTO v_job, v_path
  FROM public.claim_catalog_photo_deletion_jobs(10, '11111111-1111-4111-8111-111111111111')
  LIMIT 1;
  IF v_job IS NULL THEN
    RAISE EXCEPTION 'Worker could not reclaim a retryable cleanup job';
  END IF;
  PERFORM public.fail_catalog_photo_deletion_job(v_job, 'simulated repeated Storage failure');
  IF NOT EXISTS (
    SELECT 1 FROM public.catalog_item_deletion_jobs
    WHERE id=v_job AND status='pending' AND completed_at IS NULL
      AND attempts=9 AND available_at > now()
  ) THEN
    RAISE EXCEPTION 'Cleanup jobs must remain retryable after eight attempts';
  END IF;

  UPDATE public.catalog_item_deletion_jobs
  SET available_at=now()
  WHERE id=v_job;
  SELECT id, storage_path INTO v_job, v_path
  FROM public.claim_catalog_photo_deletion_jobs(10, '11111111-1111-4111-8111-111111111111')
  LIMIT 1;
  IF v_job IS NULL THEN
    RAISE EXCEPTION 'Worker could not reclaim a repeatedly failed cleanup job';
  END IF;

  DELETE FROM storage.objects
  WHERE bucket_id='catalogo-prendas' AND name=v_path;
  PERFORM public.complete_catalog_photo_deletion_job(v_job);

  IF NOT EXISTS (
    SELECT 1 FROM public.catalog_item_deletion_jobs
    WHERE id=v_job AND status='completed' AND completed_at IS NOT NULL
      AND attempts=10
  ) THEN
    RAISE EXCEPTION 'Successful cleanup did not finalize its durable job';
  END IF;
  IF EXISTS (
    SELECT 1 FROM storage.objects
    WHERE bucket_id='catalogo-prendas' AND name=v_path
  ) THEN
    RAISE EXCEPTION 'Storage object remained after successful cleanup';
  END IF;
END $$;
RESET ROLE;

SELECT 'Catalog migration security tests passed' AS result;
