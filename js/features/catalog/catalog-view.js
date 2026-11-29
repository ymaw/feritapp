const TAB_LABELS = Object.freeze({
  active: { title: 'Stock', description: 'Prendas guardadas, publicadas o sin publicar.' },
  archived: { title: 'Archivadas', description: 'Prendas archivadas que podés volver a incorporar al Stock.' }
});

export function initCatalogView() {
  const root = document.getElementById('viewCatalog');
  const itemsRoot = document.getElementById('catalogItems');
  const feedback = document.getElementById('catalogFeedback');
  const title = document.getElementById('catalogListTitle');
  const description = document.getElementById('catalogListDescription');
  const newItemButton = document.getElementById('catalogNewItemBtn');
  if (!root || !itemsRoot || !feedback || !title || !description) return;

  let repository = null;
  let activeTab = 'active';
  let loadVersion = 0;

  function setFeedback(message, isError) {
    feedback.textContent = message || '';
    feedback.classList.toggle('is-error', Boolean(isError));
  }

  function setTab(tab) {
    if (tab === 'publisher') {
      window.dispatchEvent(new CustomEvent('feritapp:navigate', { detail: { view: 'publisher' } }));
      return;
    }
    if (!TAB_LABELS[tab]) return;
    activeTab = tab;
    title.textContent = TAB_LABELS[tab].title;
    description.textContent = TAB_LABELS[tab].description;
    root.querySelectorAll('[data-catalog-tab]').forEach(function(button) {
      const selected = button.getAttribute('data-catalog-tab') === tab;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    loadItems();
  }

  function createAction(label, className, handler) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className || 'secondary-btn';
    button.textContent = label;
    button.addEventListener('click', handler);
    return button;
  }

  function renderItems(items) {
    itemsRoot.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'catalog-empty';
      empty.textContent = activeTab === 'active'
        ? 'Todavía no guardaste prendas. Podés crear una desde el Publicador.'
        : 'No hay prendas archivadas.';
      itemsRoot.appendChild(empty);
      return;
    }

    items.forEach(function(item) {
      const card = document.createElement('article');
      card.className = 'catalog-item-card';
      const media = document.createElement('div');
      media.className = 'catalog-item-media';
      const firstPhoto = item.photos && item.photos[0];
      if (firstPhoto && firstPhoto.signed_url) {
        const image = document.createElement('img');
        image.src = firstPhoto.signed_url;
        image.alt = 'Fotografía de ' + (item.article || 'prenda');
        image.loading = 'lazy';
        media.appendChild(image);
      } else {
        const placeholder = document.createElement('span');
        placeholder.textContent = firstPhoto && firstPhoto.preview_error
          ? 'Fotografía guardada · vista previa no disponible'
          : 'Sin fotografía';
        media.appendChild(placeholder);
      }

      const content = document.createElement('div');
      content.className = 'catalog-item-content';
      const heading = document.createElement('h3');
      heading.textContent = item.article || 'Prenda';
      const meta = document.createElement('p');
      meta.className = 'catalog-item-meta';
      meta.textContent = [item.category, item.brand, item.size ? 'Talle ' + item.size : ''].filter(Boolean).join(' · ');
      const price = document.createElement('strong');
      price.className = 'catalog-item-price';
      price.textContent = '$' + Number(item.price || 0).toLocaleString('es-AR');
      const publication = document.createElement('span');
      publication.className = 'catalog-publication-state';
      publication.textContent = item.publication_status === 'published' ? 'Publicada en Facebook' : 'Sin publicar';
      const actions = document.createElement('div');
      actions.className = 'catalog-item-actions';

      if (activeTab === 'active') {
        actions.appendChild(createAction('Archivar', 'secondary-btn', function() {
          runItemAction(function() { return repository.archiveItem(item.id); }, 'Prenda archivada.');
        }));
      } else {
        actions.appendChild(createAction('Restaurar al Stock', 'secondary-btn', function() {
          runItemAction(function() { return repository.restoreItem(item.id); }, 'Prenda restaurada al Stock.');
        }));
      }
      actions.appendChild(createAction('Eliminar definitivamente', 'catalog-delete-btn', async function() {
        const confirmed = window.confirm(
          '¿Eliminar definitivamente esta prenda? También se elimina su venta vinculada, incluso si está abonada o entregada; desaparece de Ventas, Entregas, Ranking y los totales del cliente. Se solicita borrar todas sus fotografías. No se puede deshacer.'
        );
        if (!confirmed) return;
        await runItemAction(async function() {
          const result = await repository.deleteItem(item.id);
          if (result && result.invoked === false) {
            setFeedback('La prenda se eliminó de la base de datos, pero la limpieza de fotografías quedó pendiente: ' +
              (result.error || 'el worker no está disponible') + '. No se informó la limpieza como completada.', true);
          } else {
            const worker = result && result.data ? result.data : {};
            const completed = Number(worker.completed || 0);
            const retryable = Number(worker.retryable || 0);
            const claimed = Number(worker.claimed || 0);
            if (retryable > 0) {
              setFeedback('La ficha se eliminó. El worker completó ' + completed +
                ' limpieza(s) y dejó ' + retryable + ' para reintento.', true);
            } else if (claimed > 0) {
              setFeedback('La ficha se eliminó. El worker completó ' + completed +
                ' tarea(s) de limpieza en este lote; puede haber más tareas para las próximas ejecuciones.');
            } else {
              setFeedback('La ficha se eliminó y la solicitud quedó registrada. El worker no encontró tareas pendientes en este intento.');
            }
          }
        }, '');
      }));

      content.append(heading, meta, price, publication, actions);
      card.append(media, content);
      itemsRoot.appendChild(card);
    });
  }

  async function runItemAction(action, successMessage) {
    try {
      await action();
      if (successMessage) setFeedback(successMessage);
      await loadItems();
    } catch (error) {
      setFeedback(error && error.message ? error.message : 'No se pudo completar la operación.', true);
    }
  }

  async function loadItems() {
    if (!repository) return;
    const requestVersion = ++loadVersion;
    const requestedTab = activeTab;
    itemsRoot.textContent = 'Cargando prendas…';
    try {
      const items = await repository.listItems({ lifecycleStatus: requestedTab });
      if (requestVersion !== loadVersion || requestedTab !== activeTab) return;
      renderItems(items);
    } catch (error) {
      if (requestVersion !== loadVersion || requestedTab !== activeTab) return;
      itemsRoot.replaceChildren();
      const message = document.createElement('p');
      message.className = 'catalog-empty is-error';
      message.textContent = error && error.message ? error.message : 'No se pudo cargar el Catálogo.';
      itemsRoot.appendChild(message);
    }
  }

  root.querySelectorAll('[data-catalog-tab]').forEach(function(button) {
    button.addEventListener('click', function() {
      setTab(button.getAttribute('data-catalog-tab'));
    });
  });
  if (newItemButton) {
    newItemButton.addEventListener('click', function() {
      window.dispatchEvent(new CustomEvent('feritapp:navigate', { detail: { view: 'publisher' } }));
    });
  }

  window.addEventListener('feritapp:catalog-ready', function(event) {
    repository = event && event.detail && event.detail.repository;
    if (repository) loadItems();
  });
  window.addEventListener('feritapp:catalog-view-enter', loadItems);
  window.addEventListener('feritapp:catalog-item-saved', function() {
    if (activeTab === 'active') loadItems();
  });
  window.addEventListener('feritapp:catalog-item-updated', loadItems);
  setTab('active');
}
