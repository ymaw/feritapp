import { createCatalogRepository } from './catalog-repository.js?v=4';
import { initCatalogView } from './catalog-view.js?v=5';

let activeClient = null;

function initializeCatalog(event) {
  const client = event && event.detail && event.detail.client;
  if (!client || client === activeClient) return;
  activeClient = client;
  const repository = createCatalogRepository(client);
  // La vista de Catálogo utiliza el repositorio asociado a la sesión activa.
  window.FeritCatalogRepository = repository;
  window.dispatchEvent(new CustomEvent('feritapp:catalog-ready', {
    detail: { repository }
  }));
}

initCatalogView();
window.addEventListener('feritapp:supabase-ready', initializeCatalog);
