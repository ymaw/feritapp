# FeritApp — instrucciones permanentes para agentes

## Contexto del producto
FeritApp es una PWA de gestión comercial. La aplicación actual es principalmente JavaScript sin framework, con `index.html`, `script.js`, `css/`, `js/`, `assets/`, `supabase/`, `tests/` y GitHub Actions. No asumir que existe un `package.json` en la raíz ni introducir un framework o bundler sin una decisión explícita.

## Reglas obligatorias
1. Trabajar siempre en una rama de tarea; nunca escribir directamente en `main`.
2. Antes de editar, inspeccionar el estado, los archivos relevantes, las pruebas existentes y los cambios recientes. No reemplazar archivos completos si un cambio localizado es suficiente.
3. Mantener el alcance solicitado. No refactorizar, actualizar dependencias, cambiar arquitectura, estilos globales, autenticación, datos o Supabase por conveniencia.
4. Preservar funcionalidades existentes y agregar o actualizar pruebas de regresión para cada corrección.
5. No inventar resultados de CI, E2E, pruebas visuales, Vercel o Supabase. Distinguir siempre validación ejecutada de validación pendiente.
6. No ejecutar migraciones remotas, modificar datos de producción, secretos, configuración de cuentas ni desplegar producción sin autorización humana explícita.
7. No exponer claves, tokens, datos personales ni contenido sensible en logs, commits o comentarios.
8. No hacer merge automáticamente. Un PR aprobado por CI queda listo para revisión humana.
9. No eliminar pruebas para conseguir un CI verde. Si una prueba es obsoleta, justificarlo y reemplazar la cobertura antes de retirarla.
10. Si un fallo parece ajeno al cambio (infraestructura, proveedor, rate limit, flaky test), diagnosticarlo y no modificar código de producto para ocultarlo.

## Identidad y experiencia FeritApp
- Respetar la identidad visual existente, logos, imágenes, paleta, tipografía y temas claro/oscuro.
- Usar el nombre de navegación "Inicio", no "Dashboard".
- Mantener coherencia entre escritorio, móvil y PWA instalada.
- Evitar cambios colaterales en módulos no solicitados.
- Consultar documentación y patrones existentes antes de crear nuevos componentes o estilos.

## Validación mínima
El workflow `FeritApp CI` es la fuente de verdad. Incluye regresiones estáticas, E2E con Chromium/Firefox/WebKit y validaciones PostgreSQL/RLS. Ejecutar pruebas relevantes durante el desarrollo y comprobar todos los checks del PR al finalizar. No afirmar que la tarea está terminada si los checks requeridos no están verdes.

## Política de reparación automática
- Máximo 3 ciclos de reparación por tarea.
- Cada ciclo debe identificar el fallo, causa probable, cambio mínimo y prueba que demuestra la corrección.
- Tras cada reparación volver a ejecutar las pruebas afectadas y el CI completo.
- Si el mismo fallo persiste dos veces, si requiere secretos/servicios no disponibles o si implica una decisión funcional, detenerse y pedir intervención.
- Nunca cambiar una prueba, umbral o configuración para convertir artificialmente un fallo en éxito.

## Informe final obligatorio
Resumir: solicitud y alcance; archivos modificados; pruebas realmente ejecutadas y resultado; riesgos o validaciones pendientes; PR/commit y preview si existe.