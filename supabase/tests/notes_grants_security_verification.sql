-- Verificación de privilegios de las tablas existentes de Notas.
-- Solo lectura; se ejecuta después de la migración de endurecimiento.
DO $$
DECLARE
  t text;
  p text;
  expected boolean;
BEGIN
  FOREACH t IN ARRAY ARRAY['notes','note_labels'] LOOP
    IF (SELECT c.relrowsecurity
        FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
        WHERE n.nspname='public' AND c.relname=t) IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'RLS no está habilitado en public.%', t;
    END IF;

    FOREACH p IN ARRAY ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] LOOP
      IF has_table_privilege('anon', 'public.' || t, p) THEN
        RAISE EXCEPTION 'anon conserva % sobre public.%', p, t;
      END IF;
      expected := p IN ('SELECT','INSERT','UPDATE','DELETE');
      IF has_table_privilege('authenticated', 'public.' || t, p) IS DISTINCT FROM expected THEN
        RAISE EXCEPTION 'Permiso incorrecto de authenticated: % sobre public.%', p, t;
      END IF;
    END LOOP;
  END LOOP;

  IF (SELECT count(*) FROM pg_policies
      WHERE schemaname='public'
        AND tablename IN ('notes','note_labels')
        AND roles = ARRAY['authenticated']::name[]) <> 8 THEN
    RAISE EXCEPTION 'Se esperaban 8 políticas de Notas asignadas exclusivamente a authenticated.';
  END IF;
END
$$;
