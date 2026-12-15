# Sistema de agentes de ingeniería — FeritApp

## Objetivo
Establecer una operación asistida por agentes integrada con ChatGPT y GitHub, con autonomía alta para implementar y reparar, pero con revisión humana antes del merge y de cualquier acción de producción.

## Estado de esta primera entrega
Esta entrega establece el contrato operativo y los perfiles de agentes de GitHub Copilot:
- Arquitecto
- Desarrollador
- QA
- Reparador de CI
- Seguridad
- UI/UX

Los perfiles son instrucciones especializadas; por sí solos no son procesos autónomos persistentes ni ejecutan tareas en segundo plano. La coordinación desde ChatGPT ocurre cuando se inicia una tarea en una conversación conectada al repositorio. La ejecución automática de reparación requiere una integración ejecutora adicional y credenciales explícitas.

## Flujo objetivo
1. Usuario solicita una tarea desde ChatGPT.
2. Coordinador convierte la solicitud en criterios de aceptación y define alcance.
3. Arquitecto revisa impacto y plan.
4. Desarrollador implementa en una rama aislada.
5. GitHub Actions ejecuta CI.
6. QA evalúa los criterios y los checks.
7. Si CI falla por una causa corregible, Reparador analiza logs y realiza hasta tres ciclos de reparación.
8. Seguridad y UI/UX intervienen según los archivos y riesgos afectados.
9. Se entrega un PR con informe verificable.
10. El usuario revisa y autoriza el merge.

## Política de ramas y cambios
- Rama base: `main`.
- No trabajar sobre `main` directamente.
- No modificar ni reutilizar PRs ajenos a la tarea.
- Un PR por unidad funcional coherente.
- No merge automático.
- No despliegue de producción por agentes.
- Evitar cambios de dependencias sin justificación.

## CI actual
El workflow `.github/workflows/ci.yml` es la fuente de verdad y ya contiene:
- Regresiones estáticas Node.
- E2E de Playwright en Chromium, Firefox y WebKit.
- Validaciones PostgreSQL de migraciones, RLS y aislamiento de datos.

Los agentes deben ampliar la cobertura de forma incremental y no reemplazar esta matriz sin evidencia.

## Ciclos de reparación
Máximo 3 por tarea. Cada ciclo requiere:
- Log del job y step fallido.
- Clasificación de causa raíz.
- Cambio mínimo.
- Prueba de regresión.
- Reejecución de pruebas afectadas y del CI completo.

Se detiene si el fallo persiste dos veces, es externo, requiere secreto/permiso no disponible o necesita una decisión de producto.

## Especialistas futuros
Incorporar según necesidad: especialista Supabase/PostgreSQL, DevOps, rendimiento, accesibilidad/compatibilidad y monitoreo. Evitar activar todos los perfiles para cada cambio.

## Requisitos pendientes para reparación desatendida
La reparación automática completa requiere decidir y configurar un ejecutor con permisos mínimos. Opciones:
- GitHub Copilot Coding Agent, sujeto a disponibilidad y permisos del plan.
- Un runner de GitHub Actions que invoque OpenAI API con una clave almacenada como GitHub Actions secret y un token GitHub limitado.

No se debe asumir que esos permisos, planes o secretos ya están configurados. Nunca almacenar claves en el repositorio.