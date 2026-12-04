import { createCatalogRepository } from './catalog-repository.js?v=4';
import { initCatalogView } from './catalog-view.js?v=15';

let activeClient = null;
let cleanupTimer = null;
let cleanupInFlight = false;

function initializeCatalog(event) {
  const client = event && event.detail && event.detail.client;
  if (!client || client === activeClient) return;
  activeClient = client;
  const repository = createCatalogRepository(client);

  // Reanuda trabajos pendientes al iniciar sesión y vuelve a intentarlo
  // periódicamente. La cola aplica su propio backoff en PostgreSQL.
  const processCleanup = async function() {
    if (cleanupInFlight) return;
    cleanupInFlight = true;
    try {
      const result = await repository.processPendingPhotoCleanup();
      if (result && result.invoked === false) {
        console.warn('[FeritApp] La limpieza de fotografías sigue pendiente:', result.error);
      }
    } catch (error) {
      console.warn('[FeritApp] No se pudo ejecutar la limpieza pendiente de fotografías.', error);
    } finally {
      cleanupInFlight = false;
    }
  };
  void processCleanup();
  if (cleanupTimer !== null) window.clearInterval(cleanupTimer);
  cleanupTimer = window.setInterval(processCleanup, 5 * 60 * 1000);

  // La vista de Catálogo utiliza el repositorio asociado a la sesión activa.
  window.FeritCatalogRepository = repository;
  window.dispatchEvent(new CustomEvent('feritapp:catalog-ready', {
    detail: { repository }
  }));
}

initCatalogView();
window.addEventListener('feritapp:supabase-ready', initializeCatalog);
