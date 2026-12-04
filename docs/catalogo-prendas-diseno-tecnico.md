# Catálogo de prendas — diseño técnico

Estado: diseño técnico y seguimiento de implementación en la rama feature/catalogo-prendas. Los cambios descritos no se han aplicado al proyecto Supabase remoto.

## Alcance y reglas funcionales confirmadas

- El Catálogo mantiene un registro persistente de cada prenda, independiente de la semana operativa.
- Stock incluye prendas guardadas con o sin publicación y con o sin cliente asignado.
- Compartir/publicar y asignar a un cliente son operaciones independientes.
- El Catálogo muestra los estados de publicación y asignación. Pago y entrega se consultan desde la venta vinculada; no se editan desde Catálogo.
- La semana operativa y la visibilidad de Entregas siguen usando `week_start_day`, `semana_asignada`, `entregado` y `entregado_en` existentes. No se crea un calendario ni un cierre paralelo.
- Reasignar conserva el mismo ID de prenda y actualiza la venta vinculada, sin crear una segunda venta. Solo se permite si la venta no está abonada ni entregada.
- Eliminar una venta desde Ventas libera la prenda: vuelve a Stock sin cliente, conservando datos, medidas y fotos. Desaparece de Ventas, Entregas, Ranking y totales del cliente anterior.
- Eliminar una prenda desde Catálogo elimina también la venta vinculada, independientemente de pago o entrega, y sus fotografías. Requiere confirmación explícita. No existe papelera ni deshacer.
- Una publicación externa de Facebook nunca se elimina desde FeritApp. Abrir el menú nativo de compartir no confirma una publicación; el estado «Publicada» requiere confirmación explícita del usuario.

## Auditoría del esquema remoto (solo lectura)

Proyecto comprobado: `tzajchnflgvdbmiwfyvj` (FeritApp, región `sa-east-1`).

- `public.sales.id` es UUID y clave primaria.
- `public.sales.user_id` es UUID, no nulo y referencia `auth.users(id)`.
- `public.sales` conserva `cliente` como texto; no tiene FK a `clients` ni relación con Catálogo.
- `sales` ya contiene `pagado`, `entregado`, `entregado_en`, `fecha` y `semana_asignada`.
- `public.clients.id` y `user_id` son UUID; clientes y ventas tienen RLS habilitado.
- El bucket existente `avatars` es público, limitado a JPEG de 1 MiB. No existe bucket de prendas.
- No se encontraron triggers en `sales` o `clients`.
- La aplicación usa actualmente operaciones directas sobre `sales`; las eliminaciones desde Ventas pasan por una ventana de deshacer antes de confirmar el DELETE.
- El publicador conserva fotos en memoria/URL temporal y comparte mediante APIs del navegador; no persiste prendas ni confirma la publicación en Facebook.

No se consultaron datos personales ni se escribieron datos, DDL, políticas, buckets o archivos en el proyecto remoto.

## Modelo relacional propuesto (pendiente de migración y pruebas)

### `public.catalog_items`

- `id uuid primary key default gen_random_uuid()`
- `user_id uuid not null references auth.users(id) default auth.uid()`
- Datos propios de la prenda: categoría, nombre/artículo, precio en ARS (entero), marca, talle, observaciones y medidas estructuradas.
- Estado de publicación explícito y auditable: sin publicar / publicada, con fecha de confirmación nullable.
- `created_at`, `updated_at` y, si corresponde, marca de eliminación lógica temporal para coordinar limpieza de Storage.

El cliente, el pago y la entrega no se duplican como fuente de verdad: se derivan de la única fila de `sales` asociada. La ficha conserva precio, categoría y artículo mientras está en Stock; al asignarla, esos campos compartidos se copian a la venta y las modificaciones posteriores desde Ventas deben sincronizarse de vuelta a la ficha mediante una operación consistente.

### Relación con `public.sales`

Agregar `sales.catalog_item_id uuid null`.

- FK compuesta `(catalog_item_id, user_id) -> catalog_items(id, user_id)`, para impedir relaciones entre propietarios distintos.
- Índice único parcial sobre `sales(catalog_item_id)` cuando no sea NULL: una prenda no puede tener más de una venta activa.
- La FK debe tener `ON DELETE CASCADE` desde Catálogo hacia Ventas. Eliminar una venta no elimina la prenda; eliminar el maestro elimina su venta.
- La migración debe comprobar tipos, grants, RLS y constraints reales antes de aplicar cualquier DDL.

### Fotografías

- Bucket privado dedicado, nunca reutilizar el bucket público `avatars`.
- Rutas con propietario y prenda: `<user_id>/<catalog_item_id>/<photo_id>.<ext>`.
- Metadatos de fotos con orden y ruta de Storage; no guardar URLs públicas permanentes.
- Validar MIME real, extensión y límite por archivo en cliente y servidor. El publicador actual admite JPEG/PNG/WebP hasta 12 MiB por archivo; el límite definitivo del Catálogo debe conservar ese contrato salvo decisión explícita.
- Políticas de Storage deben exigir usuario autenticado y verificar que la prenda de la ruta pertenece a `auth.uid()`.

## Ciclos de operación

### Asignar / reasignar

1. Validar que la prenda existe y pertenece al usuario.
2. Para reasignar, validar que la venta actual no esté abonada ni entregada.
3. Actualizar la misma fila de `sales` con cliente, artículo, precio y categoría correspondientes; no insertar una segunda venta.
4. Mantener el mismo `catalog_items.id`; conservar medidas y fotos.
5. El Ranking, Ventas y Entregas siguen calculándose desde `sales` y sus reglas actuales.

### Eliminar venta desde Ventas

- La eliminación confirmada de la fila `sales` deja `catalog_items` intacta.
- Al desaparecer la relación, la prenda vuelve a Stock sin cliente.
- La actualización de Catálogo debe ocurrir después de confirmar la eliminación definitiva, no durante la ventana de deshacer.

### Eliminar prenda desde Catálogo

Storage no participa de la transacción PostgreSQL. Por eso no se debe borrar primero el maestro y asumir que las fotos también se eliminaron.

Flujo propuesto:
1. RPC transaccional valida propiedad, marca la prenda como pendiente de eliminación y elimina la venta vinculada; crea tareas de limpieza con todas las rutas de fotos.
2. La interfaz oculta la prenda y ejecuta la eliminación de objetos privados de Storage.
3. Solo cuando todas las fotos fueron eliminadas, una segunda operación finaliza el borrado del maestro y metadatos.
4. Si falla una foto, no se informa éxito; el registro pendiente y la cola conservan lo necesario para reintentar sin restaurar la venta ni exponer la prenda.
5. La limpieza debe poder reintentarse al volver a abrir la aplicación. No se afirma que la publicación externa de Facebook haya sido eliminada.

Las implementaciones privilegiadas viven en el esquema no expuesto `private` como SECURITY DEFINER, con `search_path = ''` y objetos calificados por esquema. Las funciones RPC públicas son envoltorios SECURITY INVOKER: solicitudes para authenticated y tareas del worker solo para service_role. Se revocan permisos a PUBLIC/anon y no se exponen las implementaciones internas por PostgREST.

## Compatibilidad con el código existente

- `mapRowToSale` y `loadSales` deberán incorporar la relación sin cambiar la semántica de los campos existentes.
- Mantener `operationalWeekKey`, `isDeliveryItemVisible`, Ranking y sus filtros como fuente de verdad.
- Las funciones `deleteSale` y `deleteSalesGroup` usan actualmente borrado con deshacer; la liberación de Stock solo se considera definitiva después del DELETE confirmado.
- El formulario actual de Ventas puede editar únicamente los campos que ya pertenecen a «Nueva Venta» (por ejemplo, cliente, artículo, categoría y precio) y agregar artículos. Cuando una venta está vinculada a una prenda del Catálogo, los cambios confirmados en los campos compartidos se sincronizan con esa misma ficha de Catálogo; no se crea otra prenda ni otra venta.
- Ventas no debe mostrar ni editar campos exclusivos del Catálogo, como talle, medidas, marca, observaciones o fotografías. Esos datos permanecen únicamente en `catalog_items` y sus metadatos, y se conservan al editar la venta. La sincronización de campos compartidos no debe sobrescribir información exclusiva del Catálogo.
- El Publicador actual no debe convertirse en un inventario paralelo: el Catálogo persistente debe reutilizar su interpretación, formulario, medidas, validaciones y presentación de compartir, separando la persistencia de la lógica del intérprete.

## Seguridad y diagnósticos a tratar por separado

La auditoría automática actual informa protección de contraseñas filtradas deshabilitada (limitación ya aceptada del plan) y avisos de rendimiento RLS/índices. Las políticas remotas actuales de `sales` y `clients` están asignadas a `public`; sus predicados comparan `auth.uid()` con `user_id`. La migración de endurecimiento V12.124 del repositorio no debe darse por aplicada solo por existir como archivo. Cualquier endurecimiento de tablas existentes requiere auditoría y cambio separado, no se incluye silenciosamente en Catálogo.

## Criterios de aceptación principales

- Una prenda solo puede tener una venta activa y nunca vincularse a otro propietario.
- Eliminar una venta devuelve la prenda a Stock conservando sus datos y fotos.
- Reasignar actualiza la misma venta y no altera Ranking/totales del cliente anterior después de confirmarse.
- Eliminar desde Catálogo elimina la venta vinculada y todas las fotos; cualquier fallo de Storage impide mostrar éxito.
- Pago y entrega se muestran desde Ventas y no se editan desde Catálogo.
- La publicación externa no se infiere al abrir el menú de compartir.
- Las pruebas cubren RLS multiusuario, FK compuesta, unicidad, reasignación, deshacer/eliminación, Storage y regresión de Ventas/Entregas/Ranking.


## Auditoría detallada de eliminación en Ventas (código actual)

Se revisaron los flujos de `script.js` en la rama `feature/catalogo-prendas`:

- **Eliminar un artículo individual:** `deleteSale(id)` quita la fila de la vista y programa el DELETE de `sales` después de 10 segundos. Si se deshace, restaura la fila local; si falla el DELETE, también restaura la vista.
- **Eliminar varias ventas de un cliente:** `deleteSalesGroup(ids)` usa la misma ventana de 10 segundos y ejecuta un DELETE por conjunto de IDs.
- **Quitar artículos desde el editor de cliente:** las filas existentes que se quitan se eliminan mediante una operación con deshacer; las filas nuevas se insertan como ventas independientes y las conservadas se actualizan individualmente.
- **Eliminar todo el historial:** el botón de reinicio elimina todas las filas de `sales` tras la misma ventana de deshacer.
- **Editar una venta individual y agregar artículos:** la fila original se actualiza y cada artículo extra se inserta como una nueva fila de `sales`. No debe heredarse automáticamente el vínculo de Catálogo de la fila original.

### Comportamiento requerido al incorporar Catálogo

1. Todos los caminos que borran una venta —individual, grupo, quitar desde editor de cliente y borrar historial— deben liberar únicamente el vínculo de Catálogo al confirmarse el DELETE. La ficha permanece en Stock y conserva fotos y datos exclusivos.
2. Durante los 10 segundos de deshacer, no se debe cambiar definitivamente el estado de la ficha ni borrar sus fotografías.
3. Si se deshace, la venta conserva su vínculo original. Si el DELETE falla, la aplicación debe restaurar o volver a consultar el estado y no dejar la prenda falsamente disponible en Stock.
4. El borrado total del historial también debe dejar todas las fichas de Catálogo sin venta vinculada; nunca debe eliminar las fichas ni sus fotografías.
5. Al quitar una fila desde el editor de cliente, la desvinculación se aplica solo cuando el DELETE correspondiente se confirma. Las demás filas del cliente y sus vínculos no deben alterarse.
6. Al agregar artículos desde los editores de Ventas, cada fila nueva nace sin `catalog_item_id`; solo se vincula mediante la acción explícita de asignar una prenda existente desde Catálogo.
7. Las operaciones de grupo deben comprobar qué IDs fueron realmente eliminados y reconciliar el estado local con la respuesta del servidor. En el código actual, el borrado individual y el grupal verifican resultados, pero el borrado desde editor de cliente y el reinicio del historial no verifican de forma equivalente la cantidad/identidad de filas afectadas. Corregir esto dentro de la integración Catálogo, sin cambiar innecesariamente el comportamiento de Ventas.

**Decisión funcional confirmada:** eliminar desde Ventas nunca elimina la ficha del Catálogo; eliminar desde Catálogo sí elimina la ficha, su venta vinculada y sus fotos mediante el flujo seguro descrito arriba.


## Auditoría de carga, navegación y reutilización del Publicador

- `loadSales()` ejecuta `select('*')` y transforma las filas mediante `mapRowToSale()`. El mapper actual expone los campos comerciales, pero no conserva todavía un futuro `catalog_item_id`; habrá que incorporarlo explícitamente.
- La aplicación mantiene una carga central de ventas y un `render()` que actualiza Ventas, Entregas, resúmenes y otras vistas derivadas. El Catálogo debe tener su propia carga de `catalog_items` y metadatos de fotos, coordinada con la sesión y el usuario autenticado; no debe inferir el inventario recorriendo únicamente las ventas.
- La navegación usa vistas independientes (`viewSales`, `viewDeliveries`, `viewPublisher`) y accesos laterales/personalizables. Catálogo debe incorporarse como una vista propia y respetar el sistema de navegación existente, sin reemplazar ni duplicar el Publicador.
- El Publicador está modularizado en `js/features/publisher/garment-publisher.js` y `entry.js`. Su formulario ya reúne categoría, artículo, marca, talle, precio, observaciones, medidas y fotos; el intérprete de dictado completa esos campos mediante el parser modular.
- Actualmente el Publicador no persiste prendas ni imágenes: `queuedGarments`, los objetos `File` y las URLs de vista previa viven en memoria. Generar, copiar o abrir el menú nativo de compartir no crea una ficha persistente ni confirma publicación externa.
- La implementación debe separar el formulario reutilizable del ciclo de persistencia: guardar en Catálogo crea/actualiza `catalog_items` y sube fotos privadas; generar/compartir sigue siendo una acción independiente. El Catálogo puede reutilizar el intérprete y los controles existentes, pero no debe depender de la cola temporal de publicación para almacenar inventario.
- Las fotos persistidas deben representarse desde metadatos privados y URLs temporales/autorizadas; no se deben guardar ni reutilizar las URLs `blob:` del Publicador como almacenamiento.
- El precio aparece hoy en el formulario del Publicador para redactar el post. Catálogo lo conserva en la ficha mientras está en Stock; al asignar la prenda, ese precio se copia a la venta. Desde ese momento, el precio, el artículo y la categoría son campos compartidos: los cambios confirmados desde Ventas actualizan la ficha vinculada, y los cambios desde Catálogo actualizan la misma venta, sin crear filas duplicadas. Cliente, pago y entrega siguen derivados de Ventas.

## Orden de implementación recomendado

1. Pruebas de contrato y migración aislada para tablas, FK, índices, RLS y Storage privado; primero validar localmente, sin aplicar DDL remoto.
2. Capa de acceso a Catálogo: carga, guardado, actualización, metadatos y subida/lectura/borrado de fotos.
3. Vista Catálogo con apartados Publicador, Stock y Archivadas, reutilizando el diseño visual y el formulario existentes.
4. Relación Catálogo-Ventas: asignación, edición de campos compartidos, reasignación permitida y actualización de vistas derivadas.
5. Integración de los cuatro caminos de eliminación de Ventas y de la eliminación definitiva desde Catálogo, incluyendo deshacer, fallos de red y reintentos de Storage.
6. Pruebas de regresión funcional, seguridad multiusuario, accesibilidad y responsive; recién entonces preparar PR.


## Verificación de Supabase conectado (lectura solamente)

Consulta efectuada sobre el proyecto FeritApp `tzajchnflgvdbmiwfyvj` (PostgreSQL 17.11, estado ACTIVE_HEALTHY). No se ejecutó DDL, DML ni cambios de Storage.

- `sales`, `clients`, `categories`, `user_settings`, `notes` y `note_labels` existen y tienen RLS habilitado.
- `sales` conserva sus columnas actuales y todavía no tiene `catalog_item_id`; tiene 38 filas en la instancia consultada.
- Las políticas actuales de `sales`, `clients` y `categories` filtran por `auth.uid() = user_id`. Las políticas de `sales` actualmente aparecen dirigidas a `public`; una migración de Catálogo no debe aprovecharse para modificar globalmente esas políticas existentes.
- La migración de seguridad V12.124 del repositorio muestra el patrón más estricto esperado para nuevas tablas: políticas `TO authenticated`, comparación con `(select auth.uid())`, validación de `WITH CHECK` y grants explícitos. El nuevo esquema de Catálogo debe seguir ese patrón sin reescribir la seguridad histórica de otras tablas.
- El único bucket existente es `avatars`: público, limitado a JPEG y 1 MiB. Tiene políticas específicas de avatar y no debe reutilizarse para prendas.
- Catálogo necesita un bucket separado, privado, con MIME permitido JPEG/PNG/WebP y límite máximo de 12 MiB por archivo. Toda lectura, escritura, actualización y eliminación deberá comprobar autenticación, propietario y pertenencia de la foto a una prenda del mismo usuario.
- Para fotos privadas, la UI debe usar descarga autenticada o URLs firmadas de corta duración; nunca URL pública persistente.

### Condiciones previas de la primera migración

1. Definir tablas y claves compuestas que impidan asociar una venta de un usuario con una prenda de otro.
2. Crear índice único parcial para impedir más de una venta activa por prenda.
3. Incluir metadatos de fotos y estado/cola de eliminación para soportar Storage no transaccional y reintentos.
4. Crear bucket privado dedicado y políticas de Storage que validen la carpeta del usuario y el ID de prenda en la ruta.
5. Otorgar a `authenticated` únicamente los privilegios CRUD necesarios; revocar acceso de `anon`; activar RLS en todas las tablas expuestas.
6. No usar `SECURITY DEFINER` en funciones expuestas públicamente. Si una operación privilegiada resulta imprescindible, mantenerla en un esquema no expuesto, validar `auth.uid()` internamente y otorgar EXECUTE explícitamente.
7. Probar aislamiento entre dos usuarios, asociación cruzada, carga/lectura/borrado de fotos y fallos parciales antes de integrar la UI.

**Estado:** auditoría remota de esquema y Storage completada en modo lectura. No se modificó el proyecto Supabase conectado.


## Implementación segura de limpieza de fotografías (rama, pendiente de validación)

Se incorporó en la migración aislada y sus pruebas:

- catalog_item_photos.deletion_requested_at marca una foto en proceso de borrado. La metadata deja de ser visible y las políticas de Storage impiden volver a subir, reemplazar o mover ese objeto mientras la solicitud está pendiente.
- private.request_catalog_photo_deletion(uuid), invocada por su wrapper público SECURITY INVOKER, valida auth.uid(), crea la tarea durable y marca la metadata. No permite borrar metadata ni objetos directamente desde el cliente.
- private.request_catalog_item_deletion(uuid), invocada por su wrapper público SECURITY INVOKER, valida propiedad, encola todas las rutas de fotos y elimina en una única transacción la ficha, la venta vinculada y la metadata. La cola no depende de la ficha y sobrevive a los cascades.
- private.claim_catalog_photo_deletion_jobs(integer, uuid) reclama solo tareas del usuario autenticado verificado por el worker con FOR UPDATE SKIP LOCKED; también recupera reclamos abandonados durante más de 15 minutos. Solo service_role puede reclamar, completar o registrar fallos.
- Los fallos vuelven a la cola para reintento y pasan a failed después de ocho intentos. La UI no debe declarar la limpieza completada mientras haya tareas pendientes o fallidas.
- supabase/functions/catalog-photo-cleanup/index.ts implementa el worker con JWT de usuario validado por Auth y service_role exclusivamente en el entorno Edge. No devuelve rutas ni datos de otros usuarios.

**Pendiente antes de integrar Catálogo:** ejecutar la migración y las pruebas en CI/local aislado; configurar y desplegar la Edge Function; conectar la invocación desde la aplicación tras solicitar un borrado y al iniciar sesión; diseñar una señal visible/diagnóstico para tareas que superen los reintentos. No se desplegó ni se ejecutó nada en el Supabase remoto.


## Implementación de la capa de persistencia (rama, no desplegada)

Se incorporó `js/features/catalog/catalog-repository.js` como capa de acceso inyectable. No crea otro cliente Supabase ni contiene credenciales: recibe la instancia `sb` ya autenticada desde `script.js` mediante el evento interno `feritapp:supabase-ready`. La inicialización modular publica la API de repositorio para la futura vista de Catálogo.

Operaciones implementadas:
- Crear y actualizar fichas con validación de categoría, artículo, precio entero ARS y medidas objeto.
- Listar fichas propias y sus metadatos de fotos, generando URLs firmadas temporales del bucket privado.
- Subir fotos JPEG/PNG/WebP de hasta 12 MiB: primero inserta metadata autorizada, después sube el objeto; no usa URLs `blob:` como persistencia.
- Ante un fallo de upload, solicita la limpieza durable mediante `request_catalog_photo_deletion` y trata de ejecutar el worker. Nunca elimina objetos Storage directamente desde el navegador ni declara exitosa una limpieza que no pudo confirmar.
- Solicitar borrado individual o total mediante RPC y luego invocar `catalog-photo-cleanup`.
- Reintentar limpieza pendiente al llamar `processPendingPhotoCleanup`.

Pruebas añadidas en `tests/catalog-repository.test.cjs`: validación de MIME/tamaño, contrato de cliente inyectado, orden metadata→Storage y compensación segura ante fallo de upload.

**Límite de esta fase:** la vista y los formularios de Catálogo todavía no consumen el repositorio; la integración de UI viene después de validar esta capa. La migración y la Edge Function siguen sin desplegarse en Supabase remoto. El worker no estará operativo hasta aplicar la migración y desplegar la función en el entorno correspondiente.

La capa también incorpora transiciones explícitas `archiveItem` / `restoreItem` y filtros de lectura por estado (`active`, `archived`, `all`), sin borrar la ficha ni sus fotografías al archivar. La validación de fotografías comprueba además las firmas binarias JPEG, PNG y WebP antes de insertar metadata o enviar el archivo a Storage; no confía únicamente en el MIME declarado por el navegador.


## Primera integración de interfaz (29/11/2026)

Se incorporó la vista principal de Catálogo y se conectó el formulario existente del Publicador:

- La navegación incluye Catálogo; dentro de la vista se accede a Stock y Archivadas. El acceso Publicador reutiliza la vista existente y no duplica el formulario ni el intérprete.
- «Guardar en Catálogo» crea una ficha persistente con categoría, artículo, precio, marca, talle, observaciones y medidas; si hay fotografía, la sube al bucket privado después de insertar sus metadatos.
- La creación usa un UUID estable durante los reintentos. Si el INSERT se confirma en PostgreSQL pero se pierde su respuesta, la siguiente solicitud consulta ese mismo ID antes de crear otra ficha.
- Una falla al generar la URL firmada de vista previa ya no se interpreta como falla de la carga binaria: la foto no se vuelve a subir y la ficha continúa guardada. El listado tolera fallas individuales de URL temporal sin ocultar el resto del inventario.
- Stock permite archivar; Archivadas permite restaurar. La eliminación definitiva solicita la RPC segura y muestra por separado el resultado de la limpieza de Storage, incluyendo tareas para reintento.
- La UI construye las tarjetas con textContent y nodos DOM, no interpola datos de usuario mediante innerHTML.

**Alcance todavía pendiente:** edición de fichas, confirmación manual de publicación externa, datos comerciales derivados de Ventas (cliente/pago/entrega), asignación y reasignación, y liberación del vínculo en los cuatro caminos de eliminación de Ventas. No se muestra información comercial hasta implementar esa relación. La migración y la Edge Function siguen sin desplegarse en Supabase remoto; las operaciones que dependen de ellas no están disponibles en producción.

Se añadieron pruebas estáticas de integración de la vista y pruebas unitarias de idempotencia y fallo de URL firmada. No se considera que estén aprobadas hasta que se ejecuten en CI.


## Edición de fichas y estado de publicación (29/11/2026)

- Stock y Archivadas permiten abrir un editor de ficha con categoría, artículo, precio entero en ARS, marca, talle, observaciones y medidas estructuradas (JSON).
- La actualización consulta primero la ficha del usuario y combina los campos editados con los existentes. Así una edición parcial no reinicia el estado de publicación ni elimina la fecha de publicación.
- El estado «Publicada en Facebook» solo cambia mediante una confirmación explícita de que la publicación externa ya se realizó. Compartir desde el Publicador no modifica automáticamente el estado.
- El estado puede corregirse de forma explícita a «Sin publicar». La operación actualiza published_at de forma coherente.
- La edición no cambia ciclo de vida, fotografías ni campos comerciales; estos últimos siguen pendientes de integración con Ventas.

Se agregaron pruebas para preservar publication_status y published_at al editar, y para validar las transiciones explícitas del estado de publicación. Estas pruebas todavía deben ejecutarse en CI.


## Integración de estado comercial de solo lectura (29/11/2026)

- El repositorio del Catálogo consulta la venta vinculada por catalog_item_id y devuelve cliente, pago y entrega como metadatos de solo lectura.
- La vista muestra «Cliente», «Pago» y «Entrega» cuando existe una venta vinculada; si no existe, muestra que la prenda no tiene cliente ni venta asignada.
- script.js conserva catalog_item_id en el modelo de venta para preparar la integración de los flujos de edición y eliminación.
- El Catálogo no modifica cliente, pago ni entrega. La asignación, reasignación, sincronización de campos compartidos y liberación del vínculo al borrar desde Ventas siguen pendientes.


## Integración transaccional con Ventas (29/11/2026)

- La asignación desde Stock invoca `public.assign_catalog_item`. La implementación privilegiada vive en `private.assign_catalog_item`, es `SECURITY DEFINER`, fija `search_path = ''`, valida `auth.uid()` y bloquea la ficha durante la operación.
- Si la prenda no tiene venta vinculada, crea una sola fila en `sales` con el `catalog_item_id` de la ficha. Si ya existe una venta, la reasignación modifica esa misma fila: conserva su ID y no duplica ventas ni altera el mecanismo de Ranking.
- La reasignación se rechaza si la venta está abonada o entregada. Repetir la asignación al mismo cliente es idempotente.
- Cada asignación/reasignación exitosa deja un evento con prenda, venta, operación, cliente anterior/nuevo y fecha. El historial no depende de una FK a la ficha o a la venta, por lo que sobrevive a su eliminación.
- El RPC mantiene el nombre del cliente en `clients` para el autocompletado. La UI ofrece Asignar/Cambiar cliente solo en Stock y bloquea visualmente las prendas abonadas o entregadas.
- La edición de los campos compartidos `articulo`, `categoria` y `precio` desde Ventas se sincroniza mediante un trigger `SECURITY INVOKER` dentro de la misma transacción. El trigger respeta RLS y grants del usuario; rechaza artículo/categoría vacíos y precios no enteros o no positivos para ventas vinculadas.
- La app vuelve a cargar Ventas, Entregas, Ranking y Catálogo tras una asignación confirmada para que las vistas comerciales reflejen la fila persistida.

## Eliminación y vínculo de Catálogo (29/11/2026)

- Las eliminaciones individual, grupal, desde el editor de cliente y de historial completo comparten una función que compara todos los IDs solicitados con los realmente devueltos por PostgreSQL.
- La ventana de deshacer de 10 segundos se conserva. Si el servidor confirma un borrado parcial, la restauración local excluye los IDs cuya eliminación sí fue confirmada; no se muestran como ventas existentes.
- Borrar una venta desde Ventas libera el vínculo por la eliminación de la fila `sales`; la ficha y sus fotografías no se eliminan porque la FK tiene cascada desde ficha hacia venta, no al revés.

**Validación y despliegue:** los cambios SQL están incorporados a la migración inicial de Catálogo, que continúa sin aplicarse al proyecto Supabase remoto. No se desplegó la Edge Function ni se ejecutaron operaciones remotas. Las pruebas SQL/estáticas agregadas deben completar el workflow de GitHub Actions antes de considerar esta fase aprobada.
