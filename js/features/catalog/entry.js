import { createCatalogRepository } from './catalog-repository.js';

let activeClient = null;
let repository = null;

function initializeCatalog(event) {
  const client = event && event.detail && event.detail.client;
  if (!client || client === activeClient) return;
  activeClient = client;
  repository = createCatalogRepository(client);
  // La vista de Catálogo consumirá esta API en la siguiente fase.
  window.FeritCatalogRepository = repository;
  window.dispatchEvent(new CustomEvent('feritapp:catalog-ready', {
    detail: { repository }
  }));
}

window.addEventListener('feritapp:supabase-ready', initializeCatalog);
window.addEventListener('pagehide', function() {
  activeClient = null;
  repository = null;
  delete window.FeritCatalogRepository;
}, { once: true });
