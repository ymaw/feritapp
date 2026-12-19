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

  function confirmCatalogAction(titleText, messageText, confirmLabel) {
    return new Promise(function(resolve) {
      const backdrop = document.createElement('div');
      backdrop.className = 'fa-dialog-backdrop catalog-confirm-backdrop';
      const dialog = document.createElement('section');
      dialog.className = 'fa-dialog';
      dialog.setAttribute('role', 'alertdialog');
      dialog.setAttribute('aria-modal', 'true');
      const icon = document.createElement('div');
      icon.className = 'fa-dialog-icon';
      icon.textContent = '!';
      const heading = document.createElement('h2');
      heading.textContent = titleText;
      const message = document.createElement('p');
      message.textContent = messageText;
      const actions = document.createElement('div');
      actions.className = 'fa-dialog-actions';
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'fa-dialog-cancel';
      cancel.textContent = 'Cancelar';
      const confirm = document.createElement('button');
      confirm.type = 'button';
      confirm.className = 'fa-dialog-confirm';
      confirm.textContent = confirmLabel || 'Eliminar definitivamente';
      actions.append(cancel, confirm);
      dialog.append(icon, heading, message, actions);
      backdrop.appendChild(dialog);
      document.body.appendChild(backdrop);
      document.body.classList.add('fa-dialog-open');
      function finish(value) {
        document.removeEventListener('keydown', onKeydown);
        backdrop.remove();
        document.body.classList.remove('fa-dialog-open');
        resolve(value);
      }
      function onKeydown(event) {
        if (event.key === 'Escape') {
          event.preventDefault();
          finish(false);
        } else if (event.key === 'Tab') {
          event.preventDefault();
          (document.activeElement === cancel ? confirm : cancel).focus();
        }
      }
      cancel.addEventListener('click', function() { finish(false); });
      confirm.addEventListener('click', function() { finish(true); });
      backdrop.addEventListener('click', function(event) {
        if (event.target === backdrop) finish(false);
      });
      document.addEventListener('keydown', onKeydown);
      cancel.focus();
    });
  }

  function requestClientAssignment(item, canRemove) {
    return new Promise(function(resolve) {
      const backdrop = document.createElement('div');
      backdrop.className = 'catalog-assign-backdrop';
      const dialog = document.createElement('section');
      dialog.className = 'catalog-assign-dialog';
      dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', 'true');
      dialog.setAttribute('aria-labelledby', 'catalogAssignTitle');
      const icon = document.createElement('div');
      icon.className = 'catalog-assign-icon';
      icon.textContent = '♧';
      const heading = document.createElement('h2');
      heading.id = 'catalogAssignTitle';
      heading.textContent = canRemove ? 'Cliente de la prenda' : 'Asignar cliente';
      const help = document.createElement('p');
      help.className = 'catalog-assign-help';
      help.textContent = canRemove
        ? 'Podés cambiar el cliente o quitar la asignación. La prenda volverá a Stock y dejará de figurar en la venta actual.'
        : 'Ingresá el nombre del cliente para vincular esta prenda con Ventas y Entregas.';
      const label = document.createElement('label');
      label.textContent = 'Nombre del cliente';
      label.htmlFor = 'catalogAssignClientInput';
      const input = document.createElement('input');
      input.id = 'catalogAssignClientInput';
      input.type = 'text';
      input.autocomplete = 'off';
      input.maxLength = 120;
      input.placeholder = 'Ej: María González';
      input.value = item.sale ? item.sale.cliente || '' : '';
      const feedback = document.createElement('p');
      feedback.className = 'catalog-assign-feedback';
      feedback.setAttribute('aria-live', 'polite');
      const actions = document.createElement('div');
      actions.className = 'catalog-assign-actions';
      const cancel = createAction('Cancelar', 'catalog-assign-cancel', function() { finish(null); });
      const save = createAction('Guardar cliente', 'catalog-assign-save', function() {
        const value = input.value.trim();
        if (!value) { feedback.textContent = 'Ingresá un nombre válido.'; input.focus(); return; }
        finish({ action: 'assign', value });
      });
      actions.append(cancel, save);
      if (canRemove) {
        const remove = createAction('Quitar cliente', 'catalog-assign-remove', function() { finish({ action: 'remove' }); });
        actions.insertBefore(remove, cancel);
      }
      dialog.append(icon, heading, help, label, input, feedback, actions);
      backdrop.appendChild(dialog);
      document.body.appendChild(backdrop);
      document.body.classList.add('fa-dialog-open');
      function finish(value) {
        document.removeEventListener('keydown', onKeydown);
        backdrop.remove();
        document.body.classList.remove('fa-dialog-open');
        resolve(value);
      }
      function onKeydown(event) {
        if (event.key === 'Escape') { event.preventDefault(); finish(null); }
        else if (event.key === 'Enter' && document.activeElement === input) { event.preventDefault(); save.click(); }
        else if (event.key === 'Tab') {
          const controls = Array.from(dialog.querySelectorAll('button,input'));
          const index = controls.indexOf(document.activeElement);
          const next = event.shiftKey ? (index <= 0 ? controls.length - 1 : index - 1) : (index === controls.length - 1 ? 0 : index + 1);
          event.preventDefault(); controls[next].focus();
        }
      }
      backdrop.addEventListener('click', function(event) { if (event.target === backdrop) finish(null); });
      document.addEventListener('keydown', onKeydown);
      input.focus();
      input.select();
    });
  }

  async function requestDeleteItem(item) {
    const confirmed = await confirmCatalogAction(
      'Eliminar prenda',
      '¿Eliminar definitivamente esta prenda? También se elimina su venta vinculada, incluso si está abonada o entregada; desaparece de Ventas, Entregas, Ranking y los totales del cliente. Se solicita borrar todas sus fotografías. No se puede deshacer.',
      'Eliminar definitivamente'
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
      control.autocomplete = 'off';
      control.required = true;
      control.placeholder = '$ 0';
      control.setAttribute('aria-label', 'Precio en pesos');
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
      createEditorField('Precio (ARS)', 'price', item.price, 'text'),
      createEditorField('Marca', 'brand', item.brand),
      createEditorField('Talle', 'size', item.size)
    );

    const measurementLabels = {
      waist: 'Cintura',
      rise: 'Tiro', front_rise: 'Tiro',
      frontRise: 'Tiro', 'front rise': 'Tiro', 'front-rise': 'Tiro',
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

    const observationsField = createEditorField('Observaciones', 'observations', item.observations, 'textarea');
    observationsField.classList.add('catalog-editor-observations');
    const observationsInput = observationsField.querySelector('textarea');
    observationsInput.rows = 4;
    observationsInput.placeholder = 'Agregá detalles adicionales de la prenda…';

    const photoField = document.createElement('div');
    photoField.className = 'catalog-editor-field catalog-editor-photo-field';
    const photoLabel = document.createElement('span');
    photoLabel.textContent = 'Agregar fotografía';
    const photoInput = document.createElement('input');
    photoInput.type = 'file';
    photoInput.name = 'photo';
    photoInput.accept = 'image/*';
    photoInput.multiple = true;
    photoInput.setAttribute('aria-label', 'Seleccionar varias fotografías de la prenda');
    const photoPicker = document.createElement('label');
    photoPicker.className = 'catalog-editor-photo-picker';
    const photoPickerIcon = document.createElement('span');
    photoPickerIcon.className = 'catalog-editor-photo-icon';
    photoPickerIcon.setAttribute('aria-hidden', 'true');
    photoPickerIcon.textContent = '+';
    photoPicker.setAttribute('aria-label', 'Agregar fotografías');
    photoPicker.title = 'Agregar fotografías';
    photoPicker.append(photoPickerIcon, photoInput);
    photoInput.className = 'catalog-editor-photo-input';
    photoInput.addEventListener('change', function() {
      const count = photoInput.files ? photoInput.files.length : 0;
      photoPicker.setAttribute('aria-label', count
        ? count + (count === 1 ? ' fotografía seleccionada' : ' fotografías seleccionadas')
        : 'Agregar fotografías');
    });
    photoField.append(photoLabel, photoPicker);

    const help = document.createElement('p');
    help.className = 'catalog-editor-help';
    help.textContent = '';
    if (item.sale) {
      ['category', 'article', 'price'].forEach(function(name) {
        const control = fields.querySelector('[name="' + name + '"]');
        if (control) control.disabled = true;
      });
      help.textContent = '';
    }

    const actions = document.createElement('div');
    actions.className = 'catalog-item-actions';
    const save = createAction('Guardar', 'save-btn', null);
    save.type = 'submit';
    const cancel = createAction('Cancelar', 'secondary-btn', function() { form.remove(); });
    actions.append(save, cancel);
    actions.classList.add('catalog-editor-actions');
    form.append(heading, fields, measurementsField, observationsField, photoField, help, actions);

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
      const photos = Array.from(photoInput.files || []);
      if (photos.some(function(photo) { return !photo.type.startsWith('image/'); })) {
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
        for (let index = 0; index < photos.length; index += 1) {
          await repository.uploadPhoto(item.id, photos[index], (Array.isArray(item.photos) ? item.photos.length : 0) + index);
        }
        setFeedback(photos.length ? 'Prenda actualizada y ' + photos.length + ' fotografía(s) agregada(s).' : 'Prenda actualizada. Las fotografías existentes se conservaron.');
        window.dispatchEvent(new CustomEvent('feritapp:catalog-item-updated', { detail: { itemId: item.id } }));
        form.remove();
      } catch (error) {
        setFeedback(error && error.message ? error.message : 'No se pudo actualizar la prenda.', true);
        save.disabled = false;
        save.textContent = 'Guardar';
      }
    });
    card.appendChild(form);
    form.querySelector('input')?.focus();
  }

  function openCatalogImage(src, alt) {
    if (!src) return;
    const backdrop = document.createElement('div');
    backdrop.className = 'catalog-image-viewer';
    backdrop.setAttribute('role', 'presentation');
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'catalog-image-viewer-close';
    close.setAttribute('aria-label', 'Cerrar imagen ampliada');
    close.textContent = '×';
    const dialog = document.createElement('section');
    dialog.className = 'catalog-image-viewer-panel';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', 'Fotografía ampliada de la prenda');
    const image = document.createElement('img');
    image.src = src;
    image.alt = alt || 'Fotografía ampliada de la prenda';
    image.decoding = 'async';
    dialog.appendChild(image);
    backdrop.append(close, dialog);
    document.body.appendChild(backdrop);
    document.body.classList.add('catalog-image-viewer-open');
    function finish() {
      document.removeEventListener('keydown', onKeydown);
      backdrop.remove();
      document.body.classList.remove('catalog-image-viewer-open');
    }
    function onKeydown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        finish();
      }
    }
    close.addEventListener('click', finish);
    backdrop.addEventListener('click', function(event) {
      if (event.target === backdrop) finish();
    });
    document.addEventListener('keydown', onKeydown);
    close.focus();
  }


  function buildCatalogShareText(item) {
    const lines = ['✨ ' + (item.article || item.category || 'Prenda')];
    if (item.brand) lines.push('Marca: ' + item.brand);
    if (item.size) lines.push('Talle: ' + item.size);
    if (item.observations) lines.push(item.observations);
    if (item.price !== null && item.price !== undefined && String(item.price).trim() !== '') {
      lines.push('', '💰 Precio: 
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
        const imageButton = document.createElement('button');
        imageButton.type = 'button';
        imageButton.className = 'catalog-item-image-open';
        imageButton.setAttribute('aria-label', 'Ampliar fotografía de ' + (item.article || 'prenda'));
        const image = document.createElement('img');
        image.src = firstPhoto.signed_url;
        image.alt = 'Fotografía de ' + (item.article || 'prenda');
        image.loading = 'lazy';
        imageButton.appendChild(image);
        imageButton.addEventListener('click', function(event) {
          event.stopPropagation();
          openCatalogImage(firstPhoto.signed_url, image.alt);
        });
        media.appendChild(imageButton);
      } else {
        const placeholder = document.createElement('span');
        placeholder.className = 'catalog-item-no-photo';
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
      publication.classList.toggle('is-unpublished', item.publication_status !== 'published');
      const measurements = item.measurements && typeof item.measurements === 'object'
        ? item.measurements : {};
      const measurementLabels = {
        waist: 'Cintura', rise: 'Tiro', front_rise: 'Tiro',
        frontRise: 'Tiro', 'front rise': 'Tiro', 'front-rise': 'Tiro',
        hip: 'Cadera', length: 'Largo', boot: 'Bota', armhole: 'Sisa',
        height: 'Alto', shoulders: 'Hombros'
      };
      const measurementEntries = Object.entries(measurements).filter(function(entry) {
        return entry[1] !== null && entry[1] !== undefined && String(entry[1]).trim() !== '';
      });
      let measurementsPreview = null;
      if (measurementEntries.length) {
        measurementsPreview = document.createElement('section');
        measurementsPreview.className = 'catalog-item-measurements';
        const measurementsTitle = document.createElement('h4');
        measurementsTitle.textContent = 'Medidas (cm)';
        const measurementsGrid = document.createElement('div');
        measurementsGrid.className = 'catalog-item-measurements-grid';
        measurementEntries.forEach(function(entry) {
          const key = entry[0];
          const value = entry[1];
          const measurement = document.createElement('div');
          measurement.className = 'catalog-item-measurement';
          const label = document.createElement('span');
          label.textContent = measurementLabels[key] || key.replace(/[_-]+/g, ' ').replace(/\\b\\w/g, function(letter) { return letter.toUpperCase(); });
          if (['front_rise', 'frontRise', 'front rise', 'front-rise'].includes(key)) measurement.classList.add('catalog-item-measurement--long-label');
          const amount = document.createElement('strong');
          amount.textContent = String(value) + ' cm';
          measurement.append(label, amount);
          measurementsGrid.appendChild(measurement);
        });
        measurementsPreview.append(measurementsTitle, measurementsGrid);
      }
      const commercial = document.createElement('div');
      commercial.className = 'catalog-commercial-readonly';
      const sale = item.sale;
      const commercialLines = sale
        ? [
            'Cliente: ' + (sale.cliente || 'Sin cliente'),
            'Pago: ' + (sale.pagado ? 'Abonado' : 'Pendiente'),
            'Entrega: ' + (sale.entregado ? 'Entregado' : 'Pendiente')
          ]
        : ['Sin cliente', 'Sin venta'];
      commercialLines.forEach(function(line) {
        const detail = document.createElement('span');
        detail.textContent = line;
        commercial.appendChild(detail);
      });
      const actions = document.createElement('div');
      actions.className = 'catalog-item-actions';

      if (activeTab === 'active') {
        const shareAction = createAction('Compartir en Facebook', 'secondary-btn', async function(event) {
          event.stopPropagation();
          shareAction.disabled = true;
          shareAction.textContent = 'Preparando…';
          try {
            await shareCatalogItem(item);
          } catch (error) {
            if (!error || error.name !== 'AbortError') {
              setFeedback(error && error.message ? error.message : 'No se pudo preparar la publicación. Intentá nuevamente.', true);
            }
          } finally {
            shareAction.disabled = false;
            shareAction.textContent = 'Compartir en Facebook';
          }
        });
        shareAction.classList.add('catalog-action-publish');
        actions.appendChild(shareAction);
      }

      actions.appendChild(createAction(
        item.publication_status === 'published' ? 'Sin publicar' : 'Publicar',
        'secondary-btn',
        async function() {
          const nextStatus = item.publication_status === 'published' ? 'unpublished' : 'published';
          const prompt = nextStatus === 'published'
            ? '¿Confirmás que esta prenda ya fue publicada en Facebook? Compartir desde el Publicador no cambia este estado.'
            : '¿Querés corregir el estado y marcar esta prenda como sin publicar?';
          if (!await confirmCatalogAction('Confirmar publicación', prompt, nextStatus === 'published' ? 'Confirmar publicación' : 'Marcar sin publicar')) return;
          await runItemAction(
            function() { return repository.setPublicationStatus(item.id, nextStatus); },
            nextStatus === 'published' ? 'Publicación confirmada.' : 'Estado actualizado a Sin publicar.'
          );
        }
      ));
      actions.lastElementChild?.classList.add('catalog-action-publish');

      if (activeTab === 'active') {
        const assignmentBlocked = Boolean(sale && (sale.pagado || sale.entregado));
        const assignmentAction = createAction(
          assignmentBlocked ? 'No disponible' : (sale ? 'Cliente' : 'Cliente'),
          'secondary-btn',
          async function() {
            const choice = await requestClientAssignment(item, Boolean(sale));
            if (!choice) return;
            if (choice.action === 'remove') {
              const confirmed = await confirmCatalogAction(
                'Quitar cliente',
                'La venta vinculada se eliminará de Ventas y la prenda volverá a Stock. Esta acción solo está disponible si todavía no está abonada ni entregada.',
                'Quitar cliente'
              );
              if (!confirmed) return;
              await runItemAction(async function() {
                await repository.unassignItem(item.id);
                window.dispatchEvent(new CustomEvent('feritapp:sales-reload-requested'));
              }, 'Cliente quitado. La prenda volvió a Stock.', false);
              return;
            }
            await runItemAction(async function() {
              await repository.assignItem(item.id, choice.value);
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
        assignmentAction.classList.add('catalog-action-client');
        actions.appendChild(assignmentAction);
        const archiveAction = createAction('Archivar', 'secondary-btn', function() {
          runItemAction(function() { return repository.archiveItem(item.id); }, 'Prenda archivada.');
        });
        archiveAction.classList.add('catalog-action-archive');
        actions.appendChild(archiveAction);
      } else {
        actions.appendChild(createAction('Restaurar al Stock', 'secondary-btn', function() {
          runItemAction(function() { return repository.restoreItem(item.id); }, 'Prenda restaurada al Stock.');
        }));
      }
      content.append(heading, media, meta, price, publication);
      if (measurementsPreview) content.appendChild(measurementsPreview);
      content.append(commercial, actions);

      const quickActions = document.createElement('div');
      quickActions.className = 'catalog-item-quick-actions';
      quickActions.append(
        createAction('Editar', 'secondary-btn', function(event) {
          event.stopPropagation();
          openEditor(card, item);
        }),
        createAction('Eliminar', 'catalog-delete-btn', function(event) {
          event.stopPropagation();
          requestDeleteItem(item);
        })
      );
      details.appendChild(content);
      card.append(summary, quickActions, details);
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
  setTab('active');
  root.dataset.catalogViewInitState = 'initialized';
}
 + Number(item.price).toLocaleString('es-AR'));
    }
    return lines.join('\n');
  }

  async function shareCatalogItem(item) {
    const text = buildCatalogShareText(item);
    const photos = (item.photos || []).filter(function(photo) { return photo.signed_url; });
    const files = [];
    for (let index = 0; index < photos.length; index += 1) {
      const response = await fetch(photos[index].signed_url);
      if (!response.ok) throw new Error('No se pudo preparar la fotografía ' + (index + 1) + ' para compartir.');
      const blob = await response.blob();
      const extension = (blob.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
      files.push(new File([blob], 'feritapp-' + (item.article || 'prenda').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + (index + 1) + '.' + extension, {
        type: blob.type || 'image/jpeg'
      }));
    }

    if (navigator.share) {
      const shareData = files.length
        ? { title: item.article || 'Prenda de FeritApp', text: text, files: files }
        : { title: item.article || 'Prenda de FeritApp', text: text };
      if (!navigator.canShare || navigator.canShare(shareData)) {
        await navigator.share(shareData);
        setFeedback('Se abrió el menú para compartir. Elegí Facebook para publicar la prenda.', false);
        return;
      }
    }

    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      const temporary = document.createElement('textarea');
      temporary.value = text;
      temporary.setAttribute('readonly', '');
      temporary.style.position = 'fixed';
      temporary.style.opacity = '0';
      document.body.appendChild(temporary);
      temporary.select();
      document.execCommand('copy');
      temporary.remove();
    }
    files.forEach(function(file, index) {
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name || ('foto-prenda-' + (index + 1) + '.jpg');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(function() { URL.revokeObjectURL(url); }, 2000 + index * 250);
    });
    const facebookWindow = window.open('https://www.facebook.com/', '_blank', 'noopener,noreferrer');
    setFeedback(
      'Texto copiado y ' + files.length + ' fotografía(s) preparada(s). ' +
      (facebookWindow ? 'Facebook se abrió en otra pestaña.' : 'Abrí Facebook para completar la publicación.') +
      ' Adjuntá las fotos y pegá el texto.',
      false
    );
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
        const imageButton = document.createElement('button');
        imageButton.type = 'button';
        imageButton.className = 'catalog-item-image-open';
        imageButton.setAttribute('aria-label', 'Ampliar fotografía de ' + (item.article || 'prenda'));
        const image = document.createElement('img');
        image.src = firstPhoto.signed_url;
        image.alt = 'Fotografía de ' + (item.article || 'prenda');
        image.loading = 'lazy';
        imageButton.appendChild(image);
        imageButton.addEventListener('click', function(event) {
          event.stopPropagation();
          openCatalogImage(firstPhoto.signed_url, image.alt);
        });
        media.appendChild(imageButton);
      } else {
        const placeholder = document.createElement('span');
        placeholder.className = 'catalog-item-no-photo';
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
      publication.classList.toggle('is-unpublished', item.publication_status !== 'published');
      const measurements = item.measurements && typeof item.measurements === 'object'
        ? item.measurements : {};
      const measurementLabels = {
        waist: 'Cintura', rise: 'Tiro', front_rise: 'Tiro',
        frontRise: 'Tiro', 'front rise': 'Tiro', 'front-rise': 'Tiro',
        hip: 'Cadera', length: 'Largo', boot: 'Bota', armhole: 'Sisa',
        height: 'Alto', shoulders: 'Hombros'
      };
      const measurementEntries = Object.entries(measurements).filter(function(entry) {
        return entry[1] !== null && entry[1] !== undefined && String(entry[1]).trim() !== '';
      });
      let measurementsPreview = null;
      if (measurementEntries.length) {
        measurementsPreview = document.createElement('section');
        measurementsPreview.className = 'catalog-item-measurements';
        const measurementsTitle = document.createElement('h4');
        measurementsTitle.textContent = 'Medidas (cm)';
        const measurementsGrid = document.createElement('div');
        measurementsGrid.className = 'catalog-item-measurements-grid';
        measurementEntries.forEach(function(entry) {
          const key = entry[0];
          const value = entry[1];
          const measurement = document.createElement('div');
          measurement.className = 'catalog-item-measurement';
          const label = document.createElement('span');
          label.textContent = measurementLabels[key] || key.replace(/[_-]+/g, ' ').replace(/\\b\\w/g, function(letter) { return letter.toUpperCase(); });
          if (['front_rise', 'frontRise', 'front rise', 'front-rise'].includes(key)) measurement.classList.add('catalog-item-measurement--long-label');
          const amount = document.createElement('strong');
          amount.textContent = String(value) + ' cm';
          measurement.append(label, amount);
          measurementsGrid.appendChild(measurement);
        });
        measurementsPreview.append(measurementsTitle, measurementsGrid);
      }
      const commercial = document.createElement('div');
      commercial.className = 'catalog-commercial-readonly';
      const sale = item.sale;
      const commercialLines = sale
        ? [
            'Cliente: ' + (sale.cliente || 'Sin cliente'),
            'Pago: ' + (sale.pagado ? 'Abonado' : 'Pendiente'),
            'Entrega: ' + (sale.entregado ? 'Entregado' : 'Pendiente')
          ]
        : ['Sin cliente', 'Sin venta'];
      commercialLines.forEach(function(line) {
        const detail = document.createElement('span');
        detail.textContent = line;
        commercial.appendChild(detail);
      });
      const actions = document.createElement('div');
      actions.className = 'catalog-item-actions';

      actions.appendChild(createAction(
        item.publication_status === 'published' ? 'Sin publicar' : 'Publicar',
        'secondary-btn',
        async function() {
          const nextStatus = item.publication_status === 'published' ? 'unpublished' : 'published';
          const prompt = nextStatus === 'published'
            ? '¿Confirmás que esta prenda ya fue publicada en Facebook? Compartir desde el Publicador no cambia este estado.'
            : '¿Querés corregir el estado y marcar esta prenda como sin publicar?';
          if (!await confirmCatalogAction('Confirmar publicación', prompt, nextStatus === 'published' ? 'Confirmar publicación' : 'Marcar sin publicar')) return;
          await runItemAction(
            function() { return repository.setPublicationStatus(item.id, nextStatus); },
            nextStatus === 'published' ? 'Publicación confirmada.' : 'Estado actualizado a Sin publicar.'
          );
        }
      ));
      actions.lastElementChild?.classList.add('catalog-action-publish');

      if (activeTab === 'active') {
        const assignmentBlocked = Boolean(sale && (sale.pagado || sale.entregado));
        const assignmentAction = createAction(
          assignmentBlocked ? 'No disponible' : (sale ? 'Cliente' : 'Cliente'),
          'secondary-btn',
          async function() {
            const choice = await requestClientAssignment(item, Boolean(sale));
            if (!choice) return;
            if (choice.action === 'remove') {
              const confirmed = await confirmCatalogAction(
                'Quitar cliente',
                'La venta vinculada se eliminará de Ventas y la prenda volverá a Stock. Esta acción solo está disponible si todavía no está abonada ni entregada.',
                'Quitar cliente'
              );
              if (!confirmed) return;
              await runItemAction(async function() {
                await repository.unassignItem(item.id);
                window.dispatchEvent(new CustomEvent('feritapp:sales-reload-requested'));
              }, 'Cliente quitado. La prenda volvió a Stock.', false);
              return;
            }
            await runItemAction(async function() {
              await repository.assignItem(item.id, choice.value);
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
        assignmentAction.classList.add('catalog-action-client');
        actions.appendChild(assignmentAction);
        const archiveAction = createAction('Archivar', 'secondary-btn', function() {
          runItemAction(function() { return repository.archiveItem(item.id); }, 'Prenda archivada.');
        });
        archiveAction.classList.add('catalog-action-archive');
        actions.appendChild(archiveAction);
      } else {
        actions.appendChild(createAction('Restaurar al Stock', 'secondary-btn', function() {
          runItemAction(function() { return repository.restoreItem(item.id); }, 'Prenda restaurada al Stock.');
        }));
      }
      content.append(heading, media, meta, price, publication);
      if (measurementsPreview) content.appendChild(measurementsPreview);
      content.append(commercial, actions);

      const quickActions = document.createElement('div');
      quickActions.className = 'catalog-item-quick-actions';
      quickActions.append(
        createAction('Editar', 'secondary-btn', function(event) {
          event.stopPropagation();
          openEditor(card, item);
        }),
        createAction('Eliminar', 'catalog-delete-btn', function(event) {
          event.stopPropagation();
          requestDeleteItem(item);
        })
      );
      details.appendChild(content);
      card.append(summary, quickActions, details);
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
