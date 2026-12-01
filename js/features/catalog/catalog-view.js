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
    if (tab !== 'publisher' && !TAB_LABELS[tab]) return;
    const publisherPanel = document.getElementById('viewPublisher');
    const stockPanel = root.querySelector('.catalog-stock-panel');
    const isPublisher = tab === 'publisher';
    if (publisherPanel) { publisherPanel.hidden = !isPublisher; publisherPanel.style.display = isPublisher ? 'block' : 'none'; }
    if (stockPanel) { stockPanel.hidden = isPublisher; stockPanel.style.display = isPublisher ? 'none' : 'block'; }
    root.querySelectorAll('[data-catalog-tab]').forEach(function(button) {
      const selected = button.getAttribute('data-catalog-tab') === tab;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    if (newItemButton) newItemButton.hidden = tab !== 'active';
    if (isPublisher) return;
    activeTab = tab;
    title.textContent = TAB_LABELS[tab].title;
    description.textContent = TAB_LABELS[tab].description;
    loadItems();
  }

  function createAction(label, className, handler) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className || 'secondary-btn';
    button.textContent = label;
    if (typeof handler === 'function') button.addEventListener('click', handler);
    return button;
  }

  function createEditorField(labelText, name, value, type) {
    const wrapper = document.createElement('label');
    wrapper.className = 'catalog-editor-field';
    const label = document.createElement('span');
    label.textContent = labelText;
    const control = type === 'textarea' ? document.createElement('textarea') : document.createElement('input');
    control.name = name;
    if (type !== 'textarea') control.type = type || 'text';
    control.value = value == null ? '' : String(value);
    if (name === 'price') {
      control.inputMode = 'numeric';
      control.min = '0';
      control.step = '1';
      control.required = true;
    }
    if (name === 'category' || name === 'article') control.required = true;
    wrapper.append(label, control);
    return wrapper;
  }

  function openEditor(card, item) {
    const existing = card.querySelector('.catalog-editor');
    if (existing) {
      existing.remove();
      return;
    }
    const form = document.createElement('form');
    form.className = 'catalog-editor';
    const heading = document.createElement('h4');
    heading.textContent = 'Actualizar prenda';

    const fields = document.createElement('div');
    fields.className = 'catalog-editor-grid';
    fields.append(
      createEditorField('Categoría', 'category', item.category),
      createEditorField('Artículo', 'article', item.article),
      createEditorField('Precio (ARS)', 'price', item.price, 'number'),
      createEditorField('Marca', 'brand', item.brand),
      createEditorField('Talle', 'size', item.size),
      createEditorField('Observaciones', 'observations', item.observations, 'textarea')
    );

    const measurementLabels = {
      waist: 'Cintura',
      rise: 'Tiro',
      hip: 'Cadera',
      length: 'Largo',
      boot: 'Bota',
      armhole: 'Sisa',
      height: 'Alto',
      shoulders: 'Hombros'
    };
    const measurements = item.measurements && typeof item.measurements === 'object'
      ? item.measurements : {};
    const measurementsField = document.createElement('fieldset');
    measurementsField.className = 'catalog-editor-measurements';
    const measurementsLegend = document.createElement('legend');
    measurementsLegend.textContent = 'Medidas (cm)';
    const measurementsGrid = document.createElement('div');
    measurementsGrid.className = 'catalog-editor-grid';
    const measurementKeys = Array.from(new Set([
      'waist', 'rise', 'hip', 'length', 'boot', 'armhole', 'height', 'shoulders',
      ...Object.keys(measurements)
    ]));
    measurementKeys.forEach(function(key) {
      const label = measurementLabels[key] || key.replace(/[_-]+/g, ' ').replace(/\b\w/g, function(letter) { return letter.toUpperCase(); });
      const field = createEditorField(label, 'measurement:' + key, measurements[key] == null ? '' : measurements[key]);
      const input = field.querySelector('input');
      input.inputMode = 'decimal';
      input.placeholder = '—';
      measurementsGrid.appendChild(field);
    });
    measurementsField.append(measurementsLegend, measurementsGrid);

    const photoField = document.createElement('label');
    photoField.className = 'catalog-editor-field catalog-editor-photo-field';
    const photoLabel = document.createElement('span');
    photoLabel.textContent = 'Agregar fotografía';
    const photoInput = document.createElement('input');
    photoInput.type = 'file';
    photoInput.name = 'photo';
    photoInput.accept = 'image/*';
    photoInput.setAttribute('aria-label', 'Seleccionar una fotografía de la prenda');
    const photoHelp = document.createElement('small');
    photoHelp.textContent = 'Podés tomar una foto o elegir una imagen. La fotografía actual se conserva.';
    photoField.append(photoLabel, photoInput, photoHelp);

    const help = document.createElement('p');
    help.className = 'catalog-editor-help';
    help.textContent = 'Las medidas se editan en campos individuales y se guardan junto con la prenda.';
    if (item.sale) {
      ['category', 'article', 'price'].forEach(function(name) {
        const control = fields.querySelector('[name="' + name + '"]');
        if (control) control.disabled = true;
      });
      help.textContent += ' Categoría, artículo y precio se editan desde Ventas para mantener sincronizada la ficha vinculada.';
    }

    const actions = document.createElement('div');
    actions.className = 'catalog-item-actions';
    const save = createAction('Guardar cambios', 'save-btn', null);
    save.type = 'submit';
    const cancel = createAction('Cancelar', 'secondary-btn', function() { form.remove(); });
    actions.append(save, cancel);
    form.append(heading, fields, measurementsField, photoField, help, actions);

    form.addEventListener('submit', async function(event) {
      event.preventDefault();
      const formData = new FormData(form);
      const nextMeasurements = {};
      measurementKeys.forEach(function(key) {
        const value = String(formData.get('measurement:' + key) || '').trim();
        if (value) nextMeasurements[key] = value;
      });
      const price = item.sale ? Number(item.price) : Number(formData.get('price'));
      if (!Number.isSafeInteger(price) || price < 0) {
        setFeedback('El precio debe ser un importe entero no negativo en pesos.', true);
        return;
      }
      const photo = photoInput.files && photoInput.files[0];
      if (photo && !photo.type.startsWith('image/')) {
        setFeedback('Seleccioná un archivo de imagen válido.', true);
        return;
      }

      save.disabled = true;
      save.textContent = 'Guardando…';
      try {
        await repository.updateItem(item.id, {
          category: item.sale ? item.category : formData.get('category'),
          article: item.sale ? item.article : formData.get('article'),
          price,
          brand: formData.get('brand'),
          size: formData.get('size'),
          observations: formData.get('observations'),
          measurements: nextMeasurements
        });
        if (photo) {
          await repository.uploadPhoto(item.id, photo, Array.isArray(item.photos) ? item.photos.length : 0);
        }
        setFeedback(photo ? 'Prenda actualizada y fotografía agregada.' : 'Prenda actualizada. Las fotografías existentes se conservaron.');
        window.dispatchEvent(new CustomEvent('feritapp:catalog-item-updated', { detail: { itemId: item.id } }));
        form.remove();
      } catch (error) {
        setFeedback(error && error.message ? error.message : 'No se pudo actualizar la prenda.', true);
        save.disabled = false;
        save.textContent = 'Guardar cambios';
      }
    });
    card.appendChild(form);
    form.querySelector('input')?.focus();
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

      const summary = document.createElement('button');
      summary.type = 'button';
      summary.className = 'catalog-item-summary';
      summary.setAttribute('aria-expanded', 'false');
      summary.setAttribute('aria-label', 'Ver detalles de ' + (item.article || 'prenda'));

      const summaryCopy = document.createElement('span');
      summaryCopy.className = 'catalog-item-summary-copy';
      const summaryTitle = document.createElement('strong');
      summaryTitle.className = 'catalog-item-summary-title';
      summaryTitle.textContent = item.article || 'Prenda';
      summaryCopy.appendChild(summaryTitle);

      const thumbnail = document.createElement('span');
      thumbnail.className = 'catalog-item-thumbnail';
      if (firstPhoto && firstPhoto.signed_url) {
        const thumbnailImage = document.createElement('img');
        thumbnailImage.src = firstPhoto.signed_url;
        thumbnailImage.alt = '';
        thumbnailImage.loading = 'lazy';
        thumbnailImage.decoding = 'async';
        thumbnail.appendChild(thumbnailImage);
      } else {
        thumbnail.textContent = '👕';
        thumbnail.setAttribute('aria-hidden', 'true');
      }

      const summaryBadges = document.createElement('span');
      summaryBadges.className = 'catalog-item-summary-badges';
      const priceBadge = document.createElement('span');
      priceBadge.className = 'catalog-status-badge catalog-price-badge';
      priceBadge.textContent = '$' + Number(item.price || 0).toLocaleString('es-AR');
      const publicationBadge = document.createElement('span');
      publicationBadge.className = 'catalog-status-badge ' +
        (item.publication_status === 'published' ? 'is-published' : 'is-unpublished');
      publicationBadge.textContent = item.publication_status === 'published' ? 'Publicado' : 'Sin publicar';
      const clientBadge = document.createElement('span');
      clientBadge.className = 'catalog-status-badge catalog-client-badge';
      clientBadge.textContent = item.sale && item.sale.cliente ? item.sale.cliente : 'Sin cliente';
      summaryBadges.append(priceBadge, publicationBadge, clientBadge);

      const disclosure = document.createElement('span');
      disclosure.className = 'catalog-item-disclosure';
      disclosure.setAttribute('aria-hidden', 'true');
      disclosure.textContent = '⌄';
      summary.append(summaryCopy, thumbnail, summaryBadges, disclosure);

      const details = document.createElement('div');
      details.className = 'catalog-item-details';
      details.hidden = true;
      summary.addEventListener('click', function() {
        const expanded = !card.classList.contains('is-expanded');
        card.classList.toggle('is-expanded', expanded);
        details.hidden = !expanded;
        summary.setAttribute('aria-expanded', String(expanded));
      });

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
      const commercial = document.createElement('div');
      commercial.className = 'catalog-commercial-readonly';
      const sale = item.sale;
      const commercialLines = sale
        ? [
            'Cliente: ' + (sale.cliente || 'Sin cliente'),
            'Pago: ' + (sale.pagado ? 'Abonado' : 'Pendiente'),
            'Entrega: ' + (sale.entregado ? 'Entregado' : 'Pendiente')
          ]
        : ['Sin cliente asignado', 'Sin venta vinculada'];
      commercialLines.forEach(function(line) {
        const detail = document.createElement('span');
        detail.textContent = line;
        commercial.appendChild(detail);
      });
      const actions = document.createElement('div');
      actions.className = 'catalog-item-actions';

      actions.appendChild(createAction('Editar prenda', 'secondary-btn', function() {
        openEditor(card, item);
      }));
      actions.appendChild(createAction(
        item.publication_status === 'published' ? 'Marcar como sin publicar' : 'Confirmar publicación',
        'secondary-btn',
        async function() {
          const nextStatus = item.publication_status === 'published' ? 'unpublished' : 'published';
          const prompt = nextStatus === 'published'
            ? '¿Confirmás que esta prenda ya fue publicada en Facebook? Compartir desde el Publicador no cambia este estado.'
            : '¿Querés corregir el estado y marcar esta prenda como sin publicar?';
          if (!window.confirm(prompt)) return;
          await runItemAction(
            function() { return repository.setPublicationStatus(item.id, nextStatus); },
            nextStatus === 'published' ? 'Publicación confirmada.' : 'Estado actualizado a Sin publicar.'
          );
        }
      ));

      if (activeTab === 'active') {
        const assignmentBlocked = Boolean(sale && (sale.pagado || sale.entregado));
        const assignmentAction = createAction(
          assignmentBlocked ? 'Reasignación no disponible' : (sale ? 'Cambiar cliente' : 'Asignar cliente'),
          'secondary-btn',
          async function() {
            const clientName = window.prompt(
              sale ? 'Ingresá el nuevo cliente para esta prenda:' : 'Ingresá el cliente al que querés asignar esta prenda:',
              sale ? (sale.cliente || '') : ''
            );
            if (clientName === null) return;
            if (!clientName.trim()) {
              setFeedback('Ingresá un nombre de cliente válido.', true);
              return;
            }
            await runItemAction(async function() {
              await repository.assignItem(item.id, clientName);
              window.dispatchEvent(new CustomEvent('feritapp:sales-reload-requested'));
            }, sale ? 'Prenda reasignada. La venta existente se conservó.' : 'Prenda asignada y venta creada.', false);
          }
        );
        if (assignmentBlocked) {
          assignmentAction.disabled = true;
          assignmentAction.title = sale.pagado
            ? 'No se puede reasignar una prenda abonada.'
            : 'No se puede reasignar una prenda entregada.';
        }
        actions.appendChild(assignmentAction);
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

      content.append(heading, meta, price, publication, commercial, actions);
      details.append(media, content);
      card.append(summary, details);
      itemsRoot.appendChild(card);
    });
  }

  async function runItemAction(action, successMessage, reloadAfterAction) {
    try {
      await action();
      if (successMessage) setFeedback(successMessage);
      if (reloadAfterAction !== false) await loadItems();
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
      message.textContent = error && error.message ? error.message : 'No se pudieron cargar las prendas.';
      itemsRoot.appendChild(message);
    }
  }

  root.addEventListener('click', function(event) {
    const target = event.target instanceof Element ? event.target : event.target && event.target.parentElement;
    const button = target && target.closest('[data-catalog-tab]');
    if (!button || !root.contains(button)) return;
    event.preventDefault(); event.stopPropagation();
    setTab(button.getAttribute('data-catalog-tab'));
  }, true);
  if (newItemButton) {
    newItemButton.addEventListener('click', function() {
      setTab('publisher');
      const panel = document.getElementById('viewPublisher');
      if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
  window.addEventListener('feritapp:sales-loaded', function() {
    if (repository) loadItems();
  });
  window.addEventListener('feritapp:sales-changed', function() {
    if (repository) loadItems();
  });
  setTab('publisher');
}
 + Number(item.price || 0).toLocaleString('es-AR');
      summaryCopy.append(summaryTitle, summaryPrice);

      const summaryBadges = document.createElement('span');
      summaryBadges.className = 'catalog-item-summary-badges';
      const publicationBadge = document.createElement('span');
      publicationBadge.className = 'catalog-status-badge ' +
        (item.publication_status === 'published' ? 'is-published' : 'is-unpublished');
      publicationBadge.textContent = item.publication_status === 'published' ? 'Publicado' : 'Sin publicar';
      const clientBadge = document.createElement('span');
      clientBadge.className = 'catalog-status-badge catalog-client-badge';
      clientBadge.textContent = item.sale && item.sale.cliente ? item.sale.cliente : 'Sin cliente';
      summaryBadges.append(publicationBadge, clientBadge);

      const disclosure = document.createElement('span');
      disclosure.className = 'catalog-item-disclosure';
      disclosure.setAttribute('aria-hidden', 'true');
      disclosure.textContent = '⌄';
      summary.append(thumbnail, summaryCopy, summaryBadges, disclosure);
      const details = document.createElement('div');
      details.className = 'catalog-item-details';
      details.hidden = true;
      summary.addEventListener('click', function() {
        const expanded = !card.classList.contains('is-expanded');
        card.classList.toggle('is-expanded', expanded);
        details.hidden = !expanded;
        summary.setAttribute('aria-expanded', String(expanded));
      });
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
      const commercial = document.createElement('div');
      commercial.className = 'catalog-commercial-readonly';
      const sale = item.sale;
      const commercialLines = sale
        ? [
            'Cliente: ' + (sale.cliente || 'Sin cliente'),
            'Pago: ' + (sale.pagado ? 'Abonado' : 'Pendiente'),
            'Entrega: ' + (sale.entregado ? 'Entregado' : 'Pendiente')
          ]
        : ['Sin cliente asignado', 'Sin venta vinculada'];
      commercialLines.forEach(function(line) {
        const detail = document.createElement('span');
        detail.textContent = line;
        commercial.appendChild(detail);
      });
      const actions = document.createElement('div');
      actions.className = 'catalog-item-actions';

      actions.appendChild(createAction('Editar ficha', 'secondary-btn', function() {
        openEditor(card, item);
      }));
      actions.appendChild(createAction(
        item.publication_status === 'published' ? 'Marcar como sin publicar' : 'Confirmar publicación',
        'secondary-btn',
        async function() {
          const nextStatus = item.publication_status === 'published' ? 'unpublished' : 'published';
          const prompt = nextStatus === 'published'
            ? '¿Confirmás que esta prenda ya fue publicada en Facebook? Compartir desde el Publicador no cambia este estado.'
            : '¿Querés corregir el estado y marcar esta prenda como sin publicar?';
          if (!window.confirm(prompt)) return;
          await runItemAction(
            function() { return repository.setPublicationStatus(item.id, nextStatus); },
            nextStatus === 'published' ? 'Publicación confirmada.' : 'Estado actualizado a Sin publicar.'
          );
        }
      ));

      if (activeTab === 'active') {
        const assignmentBlocked = Boolean(sale && (sale.pagado || sale.entregado));
        const assignmentAction = createAction(
          assignmentBlocked ? 'Reasignación no disponible' : (sale ? 'Cambiar cliente' : 'Asignar cliente'),
          'secondary-btn',
          async function() {
            const clientName = window.prompt(
              sale ? 'Ingresá el nuevo cliente para esta prenda:' : 'Ingresá el cliente al que querés asignar esta prenda:',
              sale ? (sale.cliente || '') : ''
            );
            if (clientName === null) return;
            if (!clientName.trim()) {
              setFeedback('Ingresá un nombre de cliente válido.', true);
              return;
            }
            await runItemAction(async function() {
              await repository.assignItem(item.id, clientName);
              window.dispatchEvent(new CustomEvent('feritapp:sales-reload-requested'));
            }, sale ? 'Prenda reasignada. La venta existente se conservó.' : 'Prenda asignada y venta creada.', false);
          }
        );
        if (assignmentBlocked) {
          assignmentAction.disabled = true;
          assignmentAction.title = sale.pagado
            ? 'No se puede reasignar una prenda abonada.'
            : 'No se puede reasignar una prenda entregada.';
        }
        actions.appendChild(assignmentAction);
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

      content.append(heading, meta, price, publication, commercial, actions);
      details.append(media, content);
      card.append(summary, details);
      itemsRoot.appendChild(card);
    });
  }

  async function runItemAction(action, successMessage, reloadAfterAction) {
    try {
      await action();
      if (successMessage) setFeedback(successMessage);
      if (reloadAfterAction !== false) await loadItems();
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
      message.textContent = error && error.message ? error.message : 'No se pudieron cargar las prendas.';
      itemsRoot.appendChild(message);
    }
  }

  root.addEventListener('click', function(event) {
    const target = event.target instanceof Element ? event.target : event.target && event.target.parentElement;
    const button = target && target.closest('[data-catalog-tab]');
    if (!button || !root.contains(button)) return;
    event.preventDefault(); event.stopPropagation();
    setTab(button.getAttribute('data-catalog-tab'));
  }, true);
  if (newItemButton) {
    newItemButton.addEventListener('click', function() {
      setTab('publisher');
      const panel = document.getElementById('viewPublisher');
      if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
  window.addEventListener('feritapp:sales-loaded', function() {
    if (repository) loadItems();
  });
  window.addEventListener('feritapp:sales-changed', function() {
    if (repository) loadItems();
  });
  setTab('publisher');
}
 + Number(item.price || 0).toLocaleString('es-AR');
      const publicationBadge = document.createElement('span');
      publicationBadge.className = 'catalog-status-badge ' +
        (item.publication_status === 'published' ? 'is-published' : 'is-unpublished');
      publicationBadge.textContent = item.publication_status === 'published' ? 'Publicado' : 'Sin publicar';
      const clientBadge = document.createElement('span');
      clientBadge.className = 'catalog-status-badge catalog-client-badge';
      clientBadge.textContent = item.sale && item.sale.cliente ? item.sale.cliente : 'Sin cliente';
      summaryBadges.append(publicationBadge, clientBadge);

      const disclosure = document.createElement('span');
      disclosure.className = 'catalog-item-disclosure';
      disclosure.setAttribute('aria-hidden', 'true');
      disclosure.textContent = '⌄';
      summary.append(summaryCopy, thumbnail, summaryBadges, disclosure);

      const details = document.createElement('div');
      details.className = 'catalog-item-details';
      details.hidden = true;
      summary.addEventListener('click', function() {
        const expanded = !card.classList.contains('is-expanded');
        card.classList.toggle('is-expanded', expanded);
        details.hidden = !expanded;
        summary.setAttribute('aria-expanded', String(expanded));
      });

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
      const commercial = document.createElement('div');
      commercial.className = 'catalog-commercial-readonly';
      const sale = item.sale;
      const commercialLines = sale
        ? [
            'Cliente: ' + (sale.cliente || 'Sin cliente'),
            'Pago: ' + (sale.pagado ? 'Abonado' : 'Pendiente'),
            'Entrega: ' + (sale.entregado ? 'Entregado' : 'Pendiente')
          ]
        : ['Sin cliente asignado', 'Sin venta vinculada'];
      commercialLines.forEach(function(line) {
        const detail = document.createElement('span');
        detail.textContent = line;
        commercial.appendChild(detail);
      });
      const actions = document.createElement('div');
      actions.className = 'catalog-item-actions';

      actions.appendChild(createAction('Editar prenda', 'secondary-btn', function() {
        openEditor(card, item);
      }));
      actions.appendChild(createAction(
        item.publication_status === 'published' ? 'Marcar como sin publicar' : 'Confirmar publicación',
        'secondary-btn',
        async function() {
          const nextStatus = item.publication_status === 'published' ? 'unpublished' : 'published';
          const prompt = nextStatus === 'published'
            ? '¿Confirmás que esta prenda ya fue publicada en Facebook? Compartir desde el Publicador no cambia este estado.'
            : '¿Querés corregir el estado y marcar esta prenda como sin publicar?';
          if (!window.confirm(prompt)) return;
          await runItemAction(
            function() { return repository.setPublicationStatus(item.id, nextStatus); },
            nextStatus === 'published' ? 'Publicación confirmada.' : 'Estado actualizado a Sin publicar.'
          );
        }
      ));

      if (activeTab === 'active') {
        const assignmentBlocked = Boolean(sale && (sale.pagado || sale.entregado));
        const assignmentAction = createAction(
          assignmentBlocked ? 'Reasignación no disponible' : (sale ? 'Cambiar cliente' : 'Asignar cliente'),
          'secondary-btn',
          async function() {
            const clientName = window.prompt(
              sale ? 'Ingresá el nuevo cliente para esta prenda:' : 'Ingresá el cliente al que querés asignar esta prenda:',
              sale ? (sale.cliente || '') : ''
            );
            if (clientName === null) return;
            if (!clientName.trim()) {
              setFeedback('Ingresá un nombre de cliente válido.', true);
              return;
            }
            await runItemAction(async function() {
              await repository.assignItem(item.id, clientName);
              window.dispatchEvent(new CustomEvent('feritapp:sales-reload-requested'));
            }, sale ? 'Prenda reasignada. La venta existente se conservó.' : 'Prenda asignada y venta creada.', false);
          }
        );
        if (assignmentBlocked) {
          assignmentAction.disabled = true;
          assignmentAction.title = sale.pagado
            ? 'No se puede reasignar una prenda abonada.'
            : 'No se puede reasignar una prenda entregada.';
        }
        actions.appendChild(assignmentAction);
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

      content.append(heading, meta, price, publication, commercial, actions);
      details.append(media, content);
      card.append(summary, details);
      itemsRoot.appendChild(card);
    });
  }

  async function runItemAction(action, successMessage, reloadAfterAction) {
    try {
      await action();
      if (successMessage) setFeedback(successMessage);
      if (reloadAfterAction !== false) await loadItems();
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
      message.textContent = error && error.message ? error.message : 'No se pudieron cargar las prendas.';
      itemsRoot.appendChild(message);
    }
  }

  root.addEventListener('click', function(event) {
    const target = event.target instanceof Element ? event.target : event.target && event.target.parentElement;
    const button = target && target.closest('[data-catalog-tab]');
    if (!button || !root.contains(button)) return;
    event.preventDefault(); event.stopPropagation();
    setTab(button.getAttribute('data-catalog-tab'));
  }, true);
  if (newItemButton) {
    newItemButton.addEventListener('click', function() {
      setTab('publisher');
      const panel = document.getElementById('viewPublisher');
      if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
  window.addEventListener('feritapp:sales-loaded', function() {
    if (repository) loadItems();
  });
  window.addEventListener('feritapp:sales-changed', function() {
    if (repository) loadItems();
  });
  setTab('publisher');
}
 + Number(item.price || 0).toLocaleString('es-AR');
      summaryCopy.append(summaryTitle, summaryPrice);

      const summaryBadges = document.createElement('span');
      summaryBadges.className = 'catalog-item-summary-badges';
      const publicationBadge = document.createElement('span');
      publicationBadge.className = 'catalog-status-badge ' +
        (item.publication_status === 'published' ? 'is-published' : 'is-unpublished');
      publicationBadge.textContent = item.publication_status === 'published' ? 'Publicado' : 'Sin publicar';
      const clientBadge = document.createElement('span');
      clientBadge.className = 'catalog-status-badge catalog-client-badge';
      clientBadge.textContent = item.sale && item.sale.cliente ? item.sale.cliente : 'Sin cliente';
      summaryBadges.append(publicationBadge, clientBadge);

      const disclosure = document.createElement('span');
      disclosure.className = 'catalog-item-disclosure';
      disclosure.setAttribute('aria-hidden', 'true');
      disclosure.textContent = '⌄';
      summary.append(thumbnail, summaryCopy, summaryBadges, disclosure);
      const details = document.createElement('div');
      details.className = 'catalog-item-details';
      details.hidden = true;
      summary.addEventListener('click', function() {
        const expanded = !card.classList.contains('is-expanded');
        card.classList.toggle('is-expanded', expanded);
        details.hidden = !expanded;
        summary.setAttribute('aria-expanded', String(expanded));
      });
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
      const commercial = document.createElement('div');
      commercial.className = 'catalog-commercial-readonly';
      const sale = item.sale;
      const commercialLines = sale
        ? [
            'Cliente: ' + (sale.cliente || 'Sin cliente'),
            'Pago: ' + (sale.pagado ? 'Abonado' : 'Pendiente'),
            'Entrega: ' + (sale.entregado ? 'Entregado' : 'Pendiente')
          ]
        : ['Sin cliente asignado', 'Sin venta vinculada'];
      commercialLines.forEach(function(line) {
        const detail = document.createElement('span');
        detail.textContent = line;
        commercial.appendChild(detail);
      });
      const actions = document.createElement('div');
      actions.className = 'catalog-item-actions';

      actions.appendChild(createAction('Editar ficha', 'secondary-btn', function() {
        openEditor(card, item);
      }));
      actions.appendChild(createAction(
        item.publication_status === 'published' ? 'Marcar como sin publicar' : 'Confirmar publicación',
        'secondary-btn',
        async function() {
          const nextStatus = item.publication_status === 'published' ? 'unpublished' : 'published';
          const prompt = nextStatus === 'published'
            ? '¿Confirmás que esta prenda ya fue publicada en Facebook? Compartir desde el Publicador no cambia este estado.'
            : '¿Querés corregir el estado y marcar esta prenda como sin publicar?';
          if (!window.confirm(prompt)) return;
          await runItemAction(
            function() { return repository.setPublicationStatus(item.id, nextStatus); },
            nextStatus === 'published' ? 'Publicación confirmada.' : 'Estado actualizado a Sin publicar.'
          );
        }
      ));

      if (activeTab === 'active') {
        const assignmentBlocked = Boolean(sale && (sale.pagado || sale.entregado));
        const assignmentAction = createAction(
          assignmentBlocked ? 'Reasignación no disponible' : (sale ? 'Cambiar cliente' : 'Asignar cliente'),
          'secondary-btn',
          async function() {
            const clientName = window.prompt(
              sale ? 'Ingresá el nuevo cliente para esta prenda:' : 'Ingresá el cliente al que querés asignar esta prenda:',
              sale ? (sale.cliente || '') : ''
            );
            if (clientName === null) return;
            if (!clientName.trim()) {
              setFeedback('Ingresá un nombre de cliente válido.', true);
              return;
            }
            await runItemAction(async function() {
              await repository.assignItem(item.id, clientName);
              window.dispatchEvent(new CustomEvent('feritapp:sales-reload-requested'));
            }, sale ? 'Prenda reasignada. La venta existente se conservó.' : 'Prenda asignada y venta creada.', false);
          }
        );
        if (assignmentBlocked) {
          assignmentAction.disabled = true;
          assignmentAction.title = sale.pagado
            ? 'No se puede reasignar una prenda abonada.'
            : 'No se puede reasignar una prenda entregada.';
        }
        actions.appendChild(assignmentAction);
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

      content.append(heading, meta, price, publication, commercial, actions);
      details.append(media, content);
      card.append(summary, details);
      itemsRoot.appendChild(card);
    });
  }

  async function runItemAction(action, successMessage, reloadAfterAction) {
    try {
      await action();
      if (successMessage) setFeedback(successMessage);
      if (reloadAfterAction !== false) await loadItems();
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
      message.textContent = error && error.message ? error.message : 'No se pudieron cargar las prendas.';
      itemsRoot.appendChild(message);
    }
  }

  root.addEventListener('click', function(event) {
    const target = event.target instanceof Element ? event.target : event.target && event.target.parentElement;
    const button = target && target.closest('[data-catalog-tab]');
    if (!button || !root.contains(button)) return;
    event.preventDefault(); event.stopPropagation();
    setTab(button.getAttribute('data-catalog-tab'));
  }, true);
  if (newItemButton) {
    newItemButton.addEventListener('click', function() {
      setTab('publisher');
      const panel = document.getElementById('viewPublisher');
      if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
  window.addEventListener('feritapp:sales-loaded', function() {
    if (repository) loadItems();
  });
  window.addEventListener('feritapp:sales-changed', function() {
    if (repository) loadItems();
  });
  setTab('publisher');
}
 + Number(item.price || 0).toLocaleString('es-AR');
      const publicationBadge = document.createElement('span');
      publicationBadge.className = 'catalog-status-badge ' +
        (item.publication_status === 'published' ? 'is-published' : 'is-unpublished');
      publicationBadge.textContent = item.publication_status === 'published' ? 'Publicado' : 'Sin publicar';
      const clientBadge = document.createElement('span');
      clientBadge.className = 'catalog-status-badge catalog-client-badge';
      clientBadge.textContent = item.sale && item.sale.cliente ? item.sale.cliente : 'Sin cliente';
      summaryBadges.append(priceBadge, publicationBadge, clientBadge);

      const disclosure = document.createElement('span');
      disclosure.className = 'catalog-item-disclosure';
      disclosure.setAttribute('aria-hidden', 'true');
      disclosure.textContent = '⌄';
      summary.append(summaryCopy, thumbnail, summaryBadges, disclosure);

      const details = document.createElement('div');
      details.className = 'catalog-item-details';
      details.hidden = true;
      summary.addEventListener('click', function() {
        const expanded = !card.classList.contains('is-expanded');
        card.classList.toggle('is-expanded', expanded);
        details.hidden = !expanded;
        summary.setAttribute('aria-expanded', String(expanded));
      });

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
      const commercial = document.createElement('div');
      commercial.className = 'catalog-commercial-readonly';
      const sale = item.sale;
      const commercialLines = sale
        ? [
            'Cliente: ' + (sale.cliente || 'Sin cliente'),
            'Pago: ' + (sale.pagado ? 'Abonado' : 'Pendiente'),
            'Entrega: ' + (sale.entregado ? 'Entregado' : 'Pendiente')
          ]
        : ['Sin cliente asignado', 'Sin venta vinculada'];
      commercialLines.forEach(function(line) {
        const detail = document.createElement('span');
        detail.textContent = line;
        commercial.appendChild(detail);
      });
      const actions = document.createElement('div');
      actions.className = 'catalog-item-actions';

      actions.appendChild(createAction('Editar prenda', 'secondary-btn', function() {
        openEditor(card, item);
      }));
      actions.appendChild(createAction(
        item.publication_status === 'published' ? 'Marcar como sin publicar' : 'Confirmar publicación',
        'secondary-btn',
        async function() {
          const nextStatus = item.publication_status === 'published' ? 'unpublished' : 'published';
          const prompt = nextStatus === 'published'
            ? '¿Confirmás que esta prenda ya fue publicada en Facebook? Compartir desde el Publicador no cambia este estado.'
            : '¿Querés corregir el estado y marcar esta prenda como sin publicar?';
          if (!window.confirm(prompt)) return;
          await runItemAction(
            function() { return repository.setPublicationStatus(item.id, nextStatus); },
            nextStatus === 'published' ? 'Publicación confirmada.' : 'Estado actualizado a Sin publicar.'
          );
        }
      ));

      if (activeTab === 'active') {
        const assignmentBlocked = Boolean(sale && (sale.pagado || sale.entregado));
        const assignmentAction = createAction(
          assignmentBlocked ? 'Reasignación no disponible' : (sale ? 'Cambiar cliente' : 'Asignar cliente'),
          'secondary-btn',
          async function() {
            const clientName = window.prompt(
              sale ? 'Ingresá el nuevo cliente para esta prenda:' : 'Ingresá el cliente al que querés asignar esta prenda:',
              sale ? (sale.cliente || '') : ''
            );
            if (clientName === null) return;
            if (!clientName.trim()) {
              setFeedback('Ingresá un nombre de cliente válido.', true);
              return;
            }
            await runItemAction(async function() {
              await repository.assignItem(item.id, clientName);
              window.dispatchEvent(new CustomEvent('feritapp:sales-reload-requested'));
            }, sale ? 'Prenda reasignada. La venta existente se conservó.' : 'Prenda asignada y venta creada.', false);
          }
        );
        if (assignmentBlocked) {
          assignmentAction.disabled = true;
          assignmentAction.title = sale.pagado
            ? 'No se puede reasignar una prenda abonada.'
            : 'No se puede reasignar una prenda entregada.';
        }
        actions.appendChild(assignmentAction);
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

      content.append(heading, meta, price, publication, commercial, actions);
      details.append(media, content);
      card.append(summary, details);
      itemsRoot.appendChild(card);
    });
  }

  async function runItemAction(action, successMessage, reloadAfterAction) {
    try {
      await action();
      if (successMessage) setFeedback(successMessage);
      if (reloadAfterAction !== false) await loadItems();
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
      message.textContent = error && error.message ? error.message : 'No se pudieron cargar las prendas.';
      itemsRoot.appendChild(message);
    }
  }

  root.addEventListener('click', function(event) {
    const target = event.target instanceof Element ? event.target : event.target && event.target.parentElement;
    const button = target && target.closest('[data-catalog-tab]');
    if (!button || !root.contains(button)) return;
    event.preventDefault(); event.stopPropagation();
    setTab(button.getAttribute('data-catalog-tab'));
  }, true);
  if (newItemButton) {
    newItemButton.addEventListener('click', function() {
      setTab('publisher');
      const panel = document.getElementById('viewPublisher');
      if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
  window.addEventListener('feritapp:sales-loaded', function() {
    if (repository) loadItems();
  });
  window.addEventListener('feritapp:sales-changed', function() {
    if (repository) loadItems();
  });
  setTab('publisher');
}
 + Number(item.price || 0).toLocaleString('es-AR');
      summaryCopy.append(summaryTitle, summaryPrice);

      const summaryBadges = document.createElement('span');
      summaryBadges.className = 'catalog-item-summary-badges';
      const publicationBadge = document.createElement('span');
      publicationBadge.className = 'catalog-status-badge ' +
        (item.publication_status === 'published' ? 'is-published' : 'is-unpublished');
      publicationBadge.textContent = item.publication_status === 'published' ? 'Publicado' : 'Sin publicar';
      const clientBadge = document.createElement('span');
      clientBadge.className = 'catalog-status-badge catalog-client-badge';
      clientBadge.textContent = item.sale && item.sale.cliente ? item.sale.cliente : 'Sin cliente';
      summaryBadges.append(publicationBadge, clientBadge);

      const disclosure = document.createElement('span');
      disclosure.className = 'catalog-item-disclosure';
      disclosure.setAttribute('aria-hidden', 'true');
      disclosure.textContent = '⌄';
      summary.append(thumbnail, summaryCopy, summaryBadges, disclosure);
      const details = document.createElement('div');
      details.className = 'catalog-item-details';
      details.hidden = true;
      summary.addEventListener('click', function() {
        const expanded = !card.classList.contains('is-expanded');
        card.classList.toggle('is-expanded', expanded);
        details.hidden = !expanded;
        summary.setAttribute('aria-expanded', String(expanded));
      });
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
      const commercial = document.createElement('div');
      commercial.className = 'catalog-commercial-readonly';
      const sale = item.sale;
      const commercialLines = sale
        ? [
            'Cliente: ' + (sale.cliente || 'Sin cliente'),
            'Pago: ' + (sale.pagado ? 'Abonado' : 'Pendiente'),
            'Entrega: ' + (sale.entregado ? 'Entregado' : 'Pendiente')
          ]
        : ['Sin cliente asignado', 'Sin venta vinculada'];
      commercialLines.forEach(function(line) {
        const detail = document.createElement('span');
        detail.textContent = line;
        commercial.appendChild(detail);
      });
      const actions = document.createElement('div');
      actions.className = 'catalog-item-actions';

      actions.appendChild(createAction('Editar ficha', 'secondary-btn', function() {
        openEditor(card, item);
      }));
      actions.appendChild(createAction(
        item.publication_status === 'published' ? 'Marcar como sin publicar' : 'Confirmar publicación',
        'secondary-btn',
        async function() {
          const nextStatus = item.publication_status === 'published' ? 'unpublished' : 'published';
          const prompt = nextStatus === 'published'
            ? '¿Confirmás que esta prenda ya fue publicada en Facebook? Compartir desde el Publicador no cambia este estado.'
            : '¿Querés corregir el estado y marcar esta prenda como sin publicar?';
          if (!window.confirm(prompt)) return;
          await runItemAction(
            function() { return repository.setPublicationStatus(item.id, nextStatus); },
            nextStatus === 'published' ? 'Publicación confirmada.' : 'Estado actualizado a Sin publicar.'
          );
        }
      ));

      if (activeTab === 'active') {
        const assignmentBlocked = Boolean(sale && (sale.pagado || sale.entregado));
        const assignmentAction = createAction(
          assignmentBlocked ? 'Reasignación no disponible' : (sale ? 'Cambiar cliente' : 'Asignar cliente'),
          'secondary-btn',
          async function() {
            const clientName = window.prompt(
              sale ? 'Ingresá el nuevo cliente para esta prenda:' : 'Ingresá el cliente al que querés asignar esta prenda:',
              sale ? (sale.cliente || '') : ''
            );
            if (clientName === null) return;
            if (!clientName.trim()) {
              setFeedback('Ingresá un nombre de cliente válido.', true);
              return;
            }
            await runItemAction(async function() {
              await repository.assignItem(item.id, clientName);
              window.dispatchEvent(new CustomEvent('feritapp:sales-reload-requested'));
            }, sale ? 'Prenda reasignada. La venta existente se conservó.' : 'Prenda asignada y venta creada.', false);
          }
        );
        if (assignmentBlocked) {
          assignmentAction.disabled = true;
          assignmentAction.title = sale.pagado
            ? 'No se puede reasignar una prenda abonada.'
            : 'No se puede reasignar una prenda entregada.';
        }
        actions.appendChild(assignmentAction);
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

      content.append(heading, meta, price, publication, commercial, actions);
      details.append(media, content);
      card.append(summary, details);
      itemsRoot.appendChild(card);
    });
  }

  async function runItemAction(action, successMessage, reloadAfterAction) {
    try {
      await action();
      if (successMessage) setFeedback(successMessage);
      if (reloadAfterAction !== false) await loadItems();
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
      message.textContent = error && error.message ? error.message : 'No se pudieron cargar las prendas.';
      itemsRoot.appendChild(message);
    }
  }

  root.addEventListener('click', function(event) {
    const target = event.target instanceof Element ? event.target : event.target && event.target.parentElement;
    const button = target && target.closest('[data-catalog-tab]');
    if (!button || !root.contains(button)) return;
    event.preventDefault(); event.stopPropagation();
    setTab(button.getAttribute('data-catalog-tab'));
  }, true);
  if (newItemButton) {
    newItemButton.addEventListener('click', function() {
      setTab('publisher');
      const panel = document.getElementById('viewPublisher');
      if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
  window.addEventListener('feritapp:sales-loaded', function() {
    if (repository) loadItems();
  });
  window.addEventListener('feritapp:sales-changed', function() {
    if (repository) loadItems();
  });
  setTab('publisher');
}
 + Number(item.price || 0).toLocaleString('es-AR');
      const publicationBadge = document.createElement('span');
      publicationBadge.className = 'catalog-status-badge ' +
        (item.publication_status === 'published' ? 'is-published' : 'is-unpublished');
      publicationBadge.textContent = item.publication_status === 'published' ? 'Publicado' : 'Sin publicar';
      const clientBadge = document.createElement('span');
      clientBadge.className = 'catalog-status-badge catalog-client-badge';
      clientBadge.textContent = item.sale && item.sale.cliente ? item.sale.cliente : 'Sin cliente';
      summaryBadges.append(publicationBadge, clientBadge);

      const disclosure = document.createElement('span');
      disclosure.className = 'catalog-item-disclosure';
      disclosure.setAttribute('aria-hidden', 'true');
      disclosure.textContent = '⌄';
      summary.append(summaryCopy, thumbnail, summaryBadges, disclosure);

      const details = document.createElement('div');
      details.className = 'catalog-item-details';
      details.hidden = true;
      summary.addEventListener('click', function() {
        const expanded = !card.classList.contains('is-expanded');
        card.classList.toggle('is-expanded', expanded);
        details.hidden = !expanded;
        summary.setAttribute('aria-expanded', String(expanded));
      });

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
      const commercial = document.createElement('div');
      commercial.className = 'catalog-commercial-readonly';
      const sale = item.sale;
      const commercialLines = sale
        ? [
            'Cliente: ' + (sale.cliente || 'Sin cliente'),
            'Pago: ' + (sale.pagado ? 'Abonado' : 'Pendiente'),
            'Entrega: ' + (sale.entregado ? 'Entregado' : 'Pendiente')
          ]
        : ['Sin cliente asignado', 'Sin venta vinculada'];
      commercialLines.forEach(function(line) {
        const detail = document.createElement('span');
        detail.textContent = line;
        commercial.appendChild(detail);
      });
      const actions = document.createElement('div');
      actions.className = 'catalog-item-actions';

      actions.appendChild(createAction('Editar prenda', 'secondary-btn', function() {
        openEditor(card, item);
      }));
      actions.appendChild(createAction(
        item.publication_status === 'published' ? 'Marcar como sin publicar' : 'Confirmar publicación',
        'secondary-btn',
        async function() {
          const nextStatus = item.publication_status === 'published' ? 'unpublished' : 'published';
          const prompt = nextStatus === 'published'
            ? '¿Confirmás que esta prenda ya fue publicada en Facebook? Compartir desde el Publicador no cambia este estado.'
            : '¿Querés corregir el estado y marcar esta prenda como sin publicar?';
          if (!window.confirm(prompt)) return;
          await runItemAction(
            function() { return repository.setPublicationStatus(item.id, nextStatus); },
            nextStatus === 'published' ? 'Publicación confirmada.' : 'Estado actualizado a Sin publicar.'
          );
        }
      ));

      if (activeTab === 'active') {
        const assignmentBlocked = Boolean(sale && (sale.pagado || sale.entregado));
        const assignmentAction = createAction(
          assignmentBlocked ? 'Reasignación no disponible' : (sale ? 'Cambiar cliente' : 'Asignar cliente'),
          'secondary-btn',
          async function() {
            const clientName = window.prompt(
              sale ? 'Ingresá el nuevo cliente para esta prenda:' : 'Ingresá el cliente al que querés asignar esta prenda:',
              sale ? (sale.cliente || '') : ''
            );
            if (clientName === null) return;
            if (!clientName.trim()) {
              setFeedback('Ingresá un nombre de cliente válido.', true);
              return;
            }
            await runItemAction(async function() {
              await repository.assignItem(item.id, clientName);
              window.dispatchEvent(new CustomEvent('feritapp:sales-reload-requested'));
            }, sale ? 'Prenda reasignada. La venta existente se conservó.' : 'Prenda asignada y venta creada.', false);
          }
        );
        if (assignmentBlocked) {
          assignmentAction.disabled = true;
          assignmentAction.title = sale.pagado
            ? 'No se puede reasignar una prenda abonada.'
            : 'No se puede reasignar una prenda entregada.';
        }
        actions.appendChild(assignmentAction);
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

      content.append(heading, meta, price, publication, commercial, actions);
      details.append(media, content);
      card.append(summary, details);
      itemsRoot.appendChild(card);
    });
  }

  async function runItemAction(action, successMessage, reloadAfterAction) {
    try {
      await action();
      if (successMessage) setFeedback(successMessage);
      if (reloadAfterAction !== false) await loadItems();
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
      message.textContent = error && error.message ? error.message : 'No se pudieron cargar las prendas.';
      itemsRoot.appendChild(message);
    }
  }

  root.addEventListener('click', function(event) {
    const target = event.target instanceof Element ? event.target : event.target && event.target.parentElement;
    const button = target && target.closest('[data-catalog-tab]');
    if (!button || !root.contains(button)) return;
    event.preventDefault(); event.stopPropagation();
    setTab(button.getAttribute('data-catalog-tab'));
  }, true);
  if (newItemButton) {
    newItemButton.addEventListener('click', function() {
      setTab('publisher');
      const panel = document.getElementById('viewPublisher');
      if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
  window.addEventListener('feritapp:sales-loaded', function() {
    if (repository) loadItems();
  });
  window.addEventListener('feritapp:sales-changed', function() {
    if (repository) loadItems();
  });
  setTab('publisher');
}
 + Number(item.price || 0).toLocaleString('es-AR');
      summaryCopy.append(summaryTitle, summaryPrice);

      const summaryBadges = document.createElement('span');
      summaryBadges.className = 'catalog-item-summary-badges';
      const publicationBadge = document.createElement('span');
      publicationBadge.className = 'catalog-status-badge ' +
        (item.publication_status === 'published' ? 'is-published' : 'is-unpublished');
      publicationBadge.textContent = item.publication_status === 'published' ? 'Publicado' : 'Sin publicar';
      const clientBadge = document.createElement('span');
      clientBadge.className = 'catalog-status-badge catalog-client-badge';
      clientBadge.textContent = item.sale && item.sale.cliente ? item.sale.cliente : 'Sin cliente';
      summaryBadges.append(publicationBadge, clientBadge);

      const disclosure = document.createElement('span');
      disclosure.className = 'catalog-item-disclosure';
      disclosure.setAttribute('aria-hidden', 'true');
      disclosure.textContent = '⌄';
      summary.append(thumbnail, summaryCopy, summaryBadges, disclosure);
      const details = document.createElement('div');
      details.className = 'catalog-item-details';
      details.hidden = true;
      summary.addEventListener('click', function() {
        const expanded = !card.classList.contains('is-expanded');
        card.classList.toggle('is-expanded', expanded);
        details.hidden = !expanded;
        summary.setAttribute('aria-expanded', String(expanded));
      });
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
      const commercial = document.createElement('div');
      commercial.className = 'catalog-commercial-readonly';
      const sale = item.sale;
      const commercialLines = sale
        ? [
            'Cliente: ' + (sale.cliente || 'Sin cliente'),
            'Pago: ' + (sale.pagado ? 'Abonado' : 'Pendiente'),
            'Entrega: ' + (sale.entregado ? 'Entregado' : 'Pendiente')
          ]
        : ['Sin cliente asignado', 'Sin venta vinculada'];
      commercialLines.forEach(function(line) {
        const detail = document.createElement('span');
        detail.textContent = line;
        commercial.appendChild(detail);
      });
      const actions = document.createElement('div');
      actions.className = 'catalog-item-actions';

      actions.appendChild(createAction('Editar ficha', 'secondary-btn', function() {
        openEditor(card, item);
      }));
      actions.appendChild(createAction(
        item.publication_status === 'published' ? 'Marcar como sin publicar' : 'Confirmar publicación',
        'secondary-btn',
        async function() {
          const nextStatus = item.publication_status === 'published' ? 'unpublished' : 'published';
          const prompt = nextStatus === 'published'
            ? '¿Confirmás que esta prenda ya fue publicada en Facebook? Compartir desde el Publicador no cambia este estado.'
            : '¿Querés corregir el estado y marcar esta prenda como sin publicar?';
          if (!window.confirm(prompt)) return;
          await runItemAction(
            function() { return repository.setPublicationStatus(item.id, nextStatus); },
            nextStatus === 'published' ? 'Publicación confirmada.' : 'Estado actualizado a Sin publicar.'
          );
        }
      ));

      if (activeTab === 'active') {
        const assignmentBlocked = Boolean(sale && (sale.pagado || sale.entregado));
        const assignmentAction = createAction(
          assignmentBlocked ? 'Reasignación no disponible' : (sale ? 'Cambiar cliente' : 'Asignar cliente'),
          'secondary-btn',
          async function() {
            const clientName = window.prompt(
              sale ? 'Ingresá el nuevo cliente para esta prenda:' : 'Ingresá el cliente al que querés asignar esta prenda:',
              sale ? (sale.cliente || '') : ''
            );
            if (clientName === null) return;
            if (!clientName.trim()) {
              setFeedback('Ingresá un nombre de cliente válido.', true);
              return;
            }
            await runItemAction(async function() {
              await repository.assignItem(item.id, clientName);
              window.dispatchEvent(new CustomEvent('feritapp:sales-reload-requested'));
            }, sale ? 'Prenda reasignada. La venta existente se conservó.' : 'Prenda asignada y venta creada.', false);
          }
        );
        if (assignmentBlocked) {
          assignmentAction.disabled = true;
          assignmentAction.title = sale.pagado
            ? 'No se puede reasignar una prenda abonada.'
            : 'No se puede reasignar una prenda entregada.';
        }
        actions.appendChild(assignmentAction);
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

      content.append(heading, meta, price, publication, commercial, actions);
      details.append(media, content);
      card.append(summary, details);
      itemsRoot.appendChild(card);
    });
  }

  async function runItemAction(action, successMessage, reloadAfterAction) {
    try {
      await action();
      if (successMessage) setFeedback(successMessage);
      if (reloadAfterAction !== false) await loadItems();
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
      message.textContent = error && error.message ? error.message : 'No se pudieron cargar las prendas.';
      itemsRoot.appendChild(message);
    }
  }

  root.addEventListener('click', function(event) {
    const target = event.target instanceof Element ? event.target : event.target && event.target.parentElement;
    const button = target && target.closest('[data-catalog-tab]');
    if (!button || !root.contains(button)) return;
    event.preventDefault(); event.stopPropagation();
    setTab(button.getAttribute('data-catalog-tab'));
  }, true);
  if (newItemButton) {
    newItemButton.addEventListener('click', function() {
      setTab('publisher');
      const panel = document.getElementById('viewPublisher');
      if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
  window.addEventListener('feritapp:sales-loaded', function() {
    if (repository) loadItems();
  });
  window.addEventListener('feritapp:sales-changed', function() {
    if (repository) loadItems();
  });
  setTab('publisher');
}
