-- Permite insertar el UUID idempotente generado por el cliente al crear una prenda.
-- RLS sigue limitando la fila a auth.uid(); no se habilita acceso anonimo.
begin;

grant insert (
  id, category, article, price, brand, size, observations, measurements,
  publication_status, published_at
) on public.catalog_items to authenticated;

commit;
