-- FeritApp: completar mínimo privilegio en las tablas de Notas ya existentes.
-- V12.124 endurecía sales/clients/categories/user_settings, pero notes y
-- note_labels también conservaban privilegios SQL innecesarios (incluido TRUNCATE).
-- No modifica filas ni políticas RLS; solo privilegios de tabla.
BEGIN;

REVOKE ALL PRIVILEGES ON TABLE public.notes, public.note_labels
  FROM anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.notes, public.note_labels
  TO authenticated;

COMMIT;
