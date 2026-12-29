# Programación segura de limpieza de fotos del Catálogo

La migración `20261229130000_schedule_catalog_photo_cleanup.sql` habilita
`pg_cron` y `pg_net`, genera una clave aleatoria de 256 bits en Supabase
Vault y registra una tarea cada minuto. Cada ejecución solicita hasta 20
trabajos; los pendientes restantes se procesan en ejecuciones posteriores.

## Activación por proyecto

La migración no contiene la URL de ningún proyecto. Después de desplegar la
migración y la Edge Function actualizada:

1. En Supabase Dashboard, abrir SQL Editor del proyecto FeritApp.
2. Guardar la URL del proyecto en Vault, una sola vez:

   ```sql
   select vault.create_secret(
     'https://tzajchnflgvdbmiwfyvj.supabase.co',
     'catalog_photo_cleanup_project_url',
     'URL del proyecto para el scheduler de limpieza del Catálogo'
   );
   ```

3. Desplegar `catalog-photo-cleanup` con `verify_jwt=false`. La función
   valida por sí misma los dos caminos: JWT de usuario contra Supabase Auth,
   o firma HMAC temporal para el scheduler.
4. Comprobar la tarea en `cron.job` y sus ejecuciones en
   `cron.job_run_details`. Comprobar también las respuestas de `pg_net`
   en `net._http_response`.

La clave HMAC nunca se guarda en el repositorio, en el comando de Cron ni en
las cabeceras encoladas por `pg_net`. La base de datos firma cada petición con
una marca temporal y el cuerpo fijo `{}`; la Edge Function solicita la
verificación a una RPC restringida a `service_role`. Las firmas caducan a los
cinco minutos.

## Seguridad y operación

- No habilitar acceso de `anon` ni `authenticated` a las RPC de verificación
  o reclamación global.
- El modo de usuario conserva el filtro `user_id`; el modo programado usa
  `p_user_id = NULL` y solo puede alcanzarse después de validar la firma.
- La reclamación usa `FOR UPDATE SKIP LOCKED` y recupera trabajos
  `processing` abandonados durante más de 15 minutos.
- Los fallos conservan la política de reintentos con backoff existente.
- Si se crea una rama de Supabase con datos o se restaura un backup, rotar el
  secreto `catalog_photo_cleanup_cron_secret` en Vault antes de permitir que
  sus tareas programadas se ejecuten. Supabase advierte que las ramas/restores
  pueden copiar tanto los jobs como los secretos de Vault.
- Para detener la tarea: `select cron.unschedule('catalog-photo-cleanup');`.

## Límites de verificación

CI verifica las restricciones del worker y la migración mediante regresiones
estáticas. La ejecución real de Cron, la llamada HTTP y la eliminación física
de objetos deben comprobarse en el proyecto después de activar el scheduler.
