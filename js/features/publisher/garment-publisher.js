import { parseGarmentDictation } from './dictation-parser.js';

const MEASUREMENT_CATEGORIES = new Set(['pantalones', 'capris', 'polleras', 'vestidos', 'zapatos', 'zapatillas']);

function normalizeCategory(value) {
  return String(value || '').trim().toLocaleLowerCase('es');
}

function readValue(id) {
  const element = document.getElementById(id);
  return element ? String(element.value || '').trim() : '';
}

function formatPrice(value) {
  const digits = String(value || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  return '$' + Number(digits).toLocaleString('es-AR');
}

function buildGarmentPost(data) {
  const lines = [];
  const title = data.garmentName || data.category || 'Prenda';
  lines.push('✨ ' + title);
  if (data.brand) lines.push('Marca: ' + data.brand);
  if (data.size) lines.push('Talle: ' + data.size);
  if (data.observations) lines.push(data.observations);
  const measurements = (data.measurements || []).filter(function(item) { return item.value; });
  if (measurements.length) {
    lines.push('');
    lines.push('Medidas:');
    measurements.forEach(function(item) { lines.push('• ' + item.label + ': ' + item.value + ' cm'); });
  }
  if (data.price) {
    lines.push('');
    lines.push('💰 Precio: ' + data.price);
  }
  return lines.join('\n');
}

export function initGarmentPublisher({ showToast }) {
  const category = document.getElementById('publisherCategory');
  const photoInput = document.getElementById('publisherPhoto');
  const cameraInput = document.getElementById('publisherCamera');
  const photoPreview = document.getElementById('publisherPhotoPreview');
  const postText = document.getElementById('publisherPostText');
  const postTextPreview = document.getElementById('publisherPostTextPreview');
  const feedback = document.getElementById('publisherFeedback');
  const photoStatus = document.getElementById('publisherPhotoStatus');
  if (!category || !photoInput || !cameraInput || !photoPreview || !postText) return;

  // Selector visual propio: evita el menú nativo del navegador/dispositivo.
  const categoryPicker = document.createElement('div');
  categoryPicker.className = 'publisher-category-picker';
  categoryPicker.setAttribute('data-publisher-category-picker', '');
  category.parentNode.insertBefore(categoryPicker, category);
  categoryPicker.appendChild(category);
  category.classList.add('publisher-category-native');
  category.tabIndex = -1;
  category.setAttribute('aria-hidden', 'true');

  const categoryTrigger = document.createElement('button');
  categoryTrigger.type = 'button';
  categoryTrigger.id = 'publisherCategoryTrigger';
  categoryTrigger.className = 'publisher-category-trigger';
  categoryTrigger.setAttribute('aria-haspopup', 'listbox');
  categoryTrigger.setAttribute('aria-label', 'Categoría: Seleccioná una categoría');
  categoryTrigger.setAttribute('aria-expanded', 'false');
  const categoryValue = document.createElement('span');
  categoryValue.className = 'publisher-category-value';
  const categoryChevron = document.createElement('span');
  categoryChevron.className = 'publisher-category-chevron';
  categoryChevron.setAttribute('aria-hidden', 'true');
  categoryChevron.textContent = '⌄';
  categoryTrigger.append(categoryValue, categoryChevron);

  const categoryMenu = document.createElement('div');
  categoryMenu.className = 'publisher-category-menu';
  categoryMenu.id = 'publisherCategoryMenu';
  categoryTrigger.setAttribute('aria-controls', 'publisherCategoryOptions');
  categoryMenu.hidden = true;
  const categorySearch = document.createElement('input');
  categorySearch.type = 'search';
  categorySearch.id = 'publisherCategorySearch';
  categorySearch.className = 'publisher-category-search';
  categorySearch.placeholder = 'Buscar categoría…';
  categorySearch.setAttribute('aria-label', 'Buscar categoría');
  const categoryOptions = document.createElement('div');
  categoryOptions.className = 'publisher-category-options';
  categoryOptions.id = 'publisherCategoryOptions';
  categoryOptions.setAttribute('role', 'listbox');
  categoryOptions.setAttribute('aria-label', 'Categorías disponibles');
  categoryMenu.append(categorySearch, categoryOptions);
  categoryPicker.append(categoryTrigger, categoryMenu);
  const categoryLabel = document.querySelector('label[for="publisherCategory"]');
  if (categoryLabel) categoryLabel.htmlFor = categoryTrigger.id;

  function syncPublisherCategory() {
    const selected = category.options[category.selectedIndex];
    categoryValue.textContent = selected ? selected.textContent.trim() : 'Seleccioná una categoría';
    categoryTrigger.setAttribute('aria-label', 'Categoría: ' + categoryValue.textContent);
    categoryTrigger.classList.toggle('has-value', Boolean(category.value));
    categoryOptions.querySelectorAll('[role="option"]').forEach(function(option) {
      const active = option.dataset.value === category.value;
      option.setAttribute('aria-selected', String(active));
      option.classList.toggle('is-selected', active);
    });
  }

  function closePublisherCategory() {
    categoryMenu.hidden = true;
    categoryTrigger.setAttribute('aria-expanded', 'false');
    categoryPicker.classList.remove('is-open');
    if (categoryMenu.parentNode !== categoryPicker) categoryPicker.appendChild(categoryMenu);
    categoryMenu.style.removeProperty('top');
    categoryMenu.style.removeProperty('left');
    categoryMenu.style.removeProperty('width');
    categoryMenu.style.removeProperty('height');
    categoryMenu.style.removeProperty('max-height');
  }

  function renderPublisherCategories(filter) {
    const query = String(filter || '').trim().toLocaleLowerCase('es');
    categoryOptions.replaceChildren();
    Array.from(category.options).forEach(function(option) {
      const label = option.textContent.trim();
      if (query && !label.toLocaleLowerCase('es').includes(query)) return;
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'publisher-category-option';
      item.setAttribute('role', 'option');
      item.dataset.value = option.value;
      item.textContent = label;
      item.addEventListener('click', function() {
        category.value = option.value;
        category.dispatchEvent(new Event('input', { bubbles: true }));
        category.dispatchEvent(new Event('change', { bubbles: true }));
        syncPublisherCategory();
        closePublisherCategory();
        categoryTrigger.focus();
      });
      categoryOptions.appendChild(item);
    });
  }

  function positionPublisherCategoryMenu() {
    if (categoryMenu.hidden) return;
    const triggerRect = categoryTrigger.getBoundingClientRect();
    const viewportHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    const desiredHeight = Math.min(320, Math.max(180, categoryMenu.scrollHeight || 320));
    const availableBelow = Math.max(0, viewportHeight - triggerRect.bottom - 14);
    const availableAbove = Math.max(0, triggerRect.top - 14);
    const placeBelow = availableBelow >= Math.min(desiredHeight, 220) || availableBelow >= availableAbove;
    const available = placeBelow ? availableBelow : availableAbove;
    const menuHeight = Math.min(desiredHeight, Math.max(160, available));
    const top = placeBelow
      ? Math.max(8, Math.min(triggerRect.bottom + 6, viewportHeight - menuHeight - 8))
      : Math.max(8, triggerRect.top - menuHeight - 6);
    categoryMenu.style.top = top + 'px';
    categoryMenu.style.left = Math.max(8, Math.min(triggerRect.left, window.innerWidth - triggerRect.width - 8)) + 'px';
    categoryMenu.style.width = Math.min(triggerRect.width, window.innerWidth - 16) + 'px';
    categoryMenu.style.height = menuHeight + 'px';
    categoryMenu.style.maxHeight = menuHeight + 'px';
  }

  let categoryScrollPosition = null;
  categoryTrigger.addEventListener('pointerdown', function() {
    categoryScrollPosition = { left: window.scrollX, top: window.scrollY };
  }, { passive: true });
  categoryTrigger.addEventListener('click', function() {
    const opening = categoryMenu.hidden;
    if (!opening) { closePublisherCategory(); return; }
    renderPublisherCategories('');
    categorySearch.value = '';
    document.body.appendChild(categoryMenu);
    categoryMenu.style.position = 'fixed';
    categoryMenu.hidden = false;
    categoryTrigger.setAttribute('aria-expanded', 'true');
    categoryPicker.classList.add('is-open');
    positionPublisherCategoryMenu();
    // Algunos motores desplazan la página al dar foco al botón antes del click.
    // Restauramos la posición capturada al iniciar el toque, sin abrir el teclado.
    if (!window.matchMedia('(min-width: 900px)').matches && categoryScrollPosition) {
      const position = categoryScrollPosition;
      window.requestAnimationFrame(function() { window.scrollTo(position.left, position.top); });
    }
    categoryScrollPosition = null;
    if (window.matchMedia('(min-width: 900px)').matches) {
      categorySearch.focus({ preventScroll: true });
    }
  });
  categorySearch.addEventListener('input', function() { renderPublisherCategories(categorySearch.value); });
  categorySearch.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') { event.preventDefault(); closePublisherCategory(); categoryTrigger.focus(); }
  });
  category.addEventListener('change', syncPublisherCategory);
  document.addEventListener('click', function(event) {
    if (!categoryPicker.contains(event.target) && !categoryMenu.contains(event.target)) closePublisherCategory();
  });
  document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape' && !categoryMenu.hidden) {
      event.preventDefault();
      closePublisherCategory();
      categoryTrigger.focus();
    }
  });
  // El teclado virtual y el desplazamiento de la página no deben cerrar el selector.
  // Reposicionarlo mantiene el menú anclado al campo mientras se interactúa.
  // La posición se fija al abrir. El scroll del contenido de fondo no debe
  // recalcular la altura ni mover el menú: debe permanecer estable en viewport.
  window.addEventListener('resize', positionPublisherCategoryMenu);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', positionPublisherCategoryMenu);
  }
  syncPublisherCategory();

  document.getElementById('publisherChoosePhoto').addEventListener('click', function() { photoInput.click(); });
  document.getElementById('publisherTakePhoto').addEventListener('click', function() { cameraInput.click(); });

  let selectedPhotos = [];
  let selectedPhoto = null;
  let previewUrls = [];
  let previewUrl = null;
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const dictationStart = document.getElementById('publisherDictationStart');
  const dictationStop = document.getElementById('publisherDictationStop');
  const dictationPause = document.getElementById('publisherDictationPause');
  const transcriptField = document.getElementById('publisherTranscript');
  const dictationStatus = document.getElementById('publisherDictationStatus');
  const useTranscript = document.getElementById('publisherUseTranscript');
  let recognition = null;
  let finalTranscriptParts = [];
  let isDictating = false;
  let dictationRequested = false;
  let dictationPaused = false;
  let dictationErrorMessage = '';
  let dictationNoticeMessage = '';
  let startRetryCount = 0;
  let restartTimer = null;
  let audioMeterStarted = false;
  let screenWakeLock = null;
  let dictationRequestsMeasurements = false;
  const interpretedFieldValues = new Map();
  let interpretedObservations = null;

  async function keepScreenAwake() {
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible' || !dictationRequested || dictationPaused) return;
    try {
      if (screenWakeLock && !screenWakeLock.released) return;
      const requestedLock = await navigator.wakeLock.request('screen');
      if (!dictationRequested || dictationPaused || document.visibilityState !== 'visible') {
        await requestedLock.release();
        return;
      }
      screenWakeLock = requestedLock;
      screenWakeLock.addEventListener('release', function() { screenWakeLock = null; }, { once: true });
    } catch (error) {
      // La API no está disponible o el sistema no permite mantener la pantalla activa.
      screenWakeLock = null;
    }
  }

  function releaseScreenWakeLock() {
    const lock = screenWakeLock;
    screenWakeLock = null;
    if (lock && !lock.released) lock.release().catch(function() {});
  }

  function updateDictationControls() {
    dictationStart.disabled = !SpeechRecognition || dictationRequested;
    dictationStop.disabled = !dictationRequested;
    dictationPause.disabled = !dictationRequested;
    const pauseLabel = dictationPaused ? 'Reanudar dictado' : 'Pausar dictado';
    const startLabel = isDictating ? 'Dictado en curso' : 'Iniciar dictado';
    dictationPause.setAttribute('aria-label', pauseLabel);
    dictationPause.title = pauseLabel;
    dictationPause.querySelector('.publisher-control-label').textContent = dictationPaused ? 'Reanudar' : 'Pausar';
    dictationStart.setAttribute('aria-label', startLabel);
    dictationStart.title = startLabel;
    dictationStart.querySelector('.publisher-control-label').textContent = isDictating ? 'Escuchando…' : 'Iniciar dictado';
    useTranscript.disabled = !transcriptField.value.trim() || isDictating;
  }

  if (!SpeechRecognition) {
    dictationStart.disabled = true;
    dictationStop.disabled = true;
    dictationStart.setAttribute('aria-label', 'Dictado no disponible');
    dictationStart.title = 'Dictado no disponible';
    dictationStart.querySelector('.publisher-control-label').textContent = 'No disponible';
    dictationStatus.textContent = 'Este navegador no ofrece dictado por voz compatible. Probá con un navegador compatible o escribí/pegá la transcripción. La disponibilidad depende del navegador y del dispositivo.';
  } else {
    dictationStart.disabled = false;
    dictationStart.setAttribute('aria-label', 'Iniciar dictado');
    dictationStart.title = 'Iniciar dictado';
    dictationStart.querySelector('.publisher-control-label').textContent = 'Iniciar dictado';
    dictationStatus.textContent = 'Dictá la prenda y revisá los datos sugeridos.';
  }

  function updateTranscript(event) {
    let interimTranscript = '';
    const firstChanged = typeof event.resultIndex === 'number' ? event.resultIndex : 0;
    for (let index = firstChanged; index < event.results.length; index += 1) {
      const result = event.results[index];
      const phrase = result[0] && result[0].transcript ? result[0].transcript.trim() : '';
      if (phrase) window.dispatchEvent(new Event('publisher:dictation-speaking'));
      if (result.isFinal && phrase) finalTranscriptParts.push(phrase);
      else if (phrase) interimTranscript += (interimTranscript ? ' ' : '') + phrase;
    }
    const finalText = finalTranscriptParts.join(' ').trim();
    transcriptField.value = [finalText, interimTranscript].filter(Boolean).join(' ').slice(0, 1200);
    updateDictationControls();
  }

  function startRecognitionSession() {
    if (!dictationRequested || dictationPaused || !SpeechRecognition) return;
    const activeRecognition = new SpeechRecognition();
    recognition = activeRecognition;
    activeRecognition.lang = 'es-AR';
    activeRecognition.continuous = true;
    activeRecognition.interimResults = true;
    activeRecognition.maxAlternatives = 1;
    activeRecognition.onstart = function() {
      if (recognition !== activeRecognition) return;
      isDictating = true;
      dictationStatus.textContent = 'Escuchando. Podés hablar con naturalidad y hacer pausas; la sesión continuará hasta que pulses «Detener dictado».';
      updateDictationControls();
      if (!audioMeterStarted) {
        audioMeterStarted = true;
        window.dispatchEvent(new Event('publisher:dictation-start'));
      }
    };
    activeRecognition.onresult = updateTranscript;
    activeRecognition.onerror = function(event) {
      if (recognition !== activeRecognition) return;
      const messages = {
        'not-allowed': 'No se concedió permiso para usar el micrófono.',
        'service-not-allowed': 'El navegador o dispositivo bloqueó el reconocimiento de voz.',
        'audio-capture': 'No se encontró un micrófono disponible.',
        'language-not-supported': 'El navegador no admite el idioma de reconocimiento configurado.',
        'network': 'No se pudo conectar con el servicio de reconocimiento. Revisá tu conexión e intentá nuevamente.'
      };
      if (messages[event.error]) {
        dictationErrorMessage = messages[event.error];
        dictationRequested = false;
        releaseScreenWakeLock();
        audioMeterStarted = false;
        window.dispatchEvent(new Event('publisher:dictation-stop'));
        dictationStatus.textContent = dictationErrorMessage;
      }
      // "no-speech" y errores transitorios no cierran el flujo: onend reintentará
      // mientras el usuario no haya pulsado Detener.
    };
    activeRecognition.onend = function() {
      if (recognition !== activeRecognition) return;
      recognition = null;
      if (dictationRequested && !dictationPaused && !dictationErrorMessage) {
        dictationStatus.textContent = transcriptField.value.trim()
          ? 'Pausa breve detectada. Retomando la escucha…'
          : 'Esperando voz…';
        restartTimer = window.setTimeout(function() {
          restartTimer = null;
          startRecognitionSession();
        }, 250);
        return;
      }
      isDictating = false;
      audioMeterStarted = false;
      window.dispatchEvent(new Event('publisher:dictation-stop'));
      updateDictationControls();
      if (dictationPaused && dictationRequested) {
        dictationStatus.textContent = 'Interpretación pausada. Tu transcripción está conservada; tocá «Reanudar» para continuar.';
      } else if (dictationErrorMessage) {
        dictationStatus.textContent = dictationErrorMessage;
      } else if (transcriptField.value.trim()) {
        dictationStatus.textContent = 'Transcripción lista. Revisá y corregí el texto; después pulsá «Interpretar y completar campos» para aplicarlo.';
      } else {
        dictationStatus.textContent = 'No se obtuvo una transcripción. Podés volver a intentarlo o completar los datos manualmente.';
      }
    };
    try {
      activeRecognition.start();
    } catch (error) {
      recognition = null;
      if (dictationRequested) {
        restartTimer = window.setTimeout(function() {
          restartTimer = null;
          startRecognitionSession();
        }, 400);
      }
    }
  }

  dictationStart.addEventListener('click', function() {
    if (!SpeechRecognition || dictationRequested || isDictating) return;
    finalTranscriptParts = [];
    dictationErrorMessage = '';
    delete postText.dataset.userEdited;
    transcriptField.value = '';
    dictationRequested = true;
    dictationPaused = false;
    isDictating = true;
    keepScreenAwake();
    updateDictationControls();
    startRecognitionSession();
  });

  dictationPause.addEventListener('click', function() {
    if (!dictationRequested) return;
    if (dictationPaused) {
      dictationPaused = false;
      keepScreenAwake();
      dictationStatus.textContent = 'Reanudando la escucha…';
      isDictating = true;
      updateDictationControls();
      startRecognitionSession();
      return;
    }
    dictationPaused = true;
    releaseScreenWakeLock();
    isDictating = false;
    if (restartTimer) window.clearTimeout(restartTimer);
    restartTimer = null;
    const activeRecognition = recognition;
    recognition = null;
    audioMeterStarted = false;
    window.dispatchEvent(new Event('publisher:dictation-stop'));
    if (activeRecognition) {
      activeRecognition.onend = function() { updateDictationControls(); };
      try { activeRecognition.stop(); } catch (error) { /* La sesión puede haberse detenido ya. */ }
    }
    dictationStatus.textContent = 'Interpretación pausada. Tu transcripción está conservada; tocá «Reanudar» para continuar.';
    updateDictationControls();
  });

  dictationStop.addEventListener('click', function() {
    if (!dictationRequested && !isDictating) return;
    dictationRequested = false;
    dictationPaused = false;
    releaseScreenWakeLock();
    if (restartTimer) window.clearTimeout(restartTimer);
    restartTimer = null;
    const activeRecognition = recognition;
    recognition = null;
    audioMeterStarted = false;
    window.dispatchEvent(new Event('publisher:dictation-stop'));
    if (activeRecognition) {
      activeRecognition.onend = function() {
        isDictating = false;
        updateDictationControls();
        if (transcriptField.value.trim()) {
          const interpreted = interpretTranscript();
          dictationStatus.textContent = interpreted
            ? 'Interpretación lista. Revisá el resultado en la vista previa antes de guardar.'
            : 'No se detectaron datos suficientes. Podés volver a dictar o completar los datos desde la vista previa.';
        } else {
          dictationStatus.textContent = 'No se obtuvo una transcripción. Podés volver a intentarlo.';
        }
      };
      try { activeRecognition.stop(); } catch (error) {
        isDictating = false;
        updateDictationControls();
      }
    } else {
      isDictating = false;
      updateDictationControls();
      if (transcriptField.value.trim()) {
        const interpreted = interpretTranscript();
        dictationStatus.textContent = interpreted
          ? 'Interpretación lista. Revisá el resultado en la vista previa antes de guardar.'
          : 'No se detectaron datos suficientes. Podés volver a dictar o completar los datos desde la vista previa.';
      } else {
        dictationStatus.textContent = 'No se obtuvo una transcripción. Podés volver a intentarlo.';
      }
    }
  });

  function abortDictationForLifecycle() {
    dictationRequested = false;
    dictationPaused = false;
    if (restartTimer) window.clearTimeout(restartTimer);
    restartTimer = null;
    if (!recognition || !isDictating) {
      audioMeterStarted = false;
      window.dispatchEvent(new Event('publisher:dictation-stop'));
      return;
    }
    const activeRecognition = recognition;
    recognition = null;
    isDictating = false;
    audioMeterStarted = false;
    window.dispatchEvent(new Event('publisher:dictation-stop'));
    try { activeRecognition.abort(); } catch (error) { /* El reconocimiento puede haberse detenido ya. */ }
    updateDictationControls();
  }

  // No abortar al pasar a segundo plano: algunos navegadores finalizan una sesión
  // de SpeechRecognition al bloquearse la pantalla y onend debe poder reintentar.
  document.addEventListener('visibilitychange', function() {
    if (document.visibilityState !== 'visible' || !dictationRequested || dictationPaused) return;
    keepScreenAwake();
    if (!recognition && !restartTimer) startRecognitionSession();
  });
  window.addEventListener('pagehide', abortDictationForLifecycle, { once: true });

  const publisherView = document.getElementById('viewPublisher');
  if (publisherView && typeof MutationObserver !== 'undefined') {
    const publisherViewObserver = new MutationObserver(function() {
      if (publisherView.style.display === 'none') abortDictationForLifecycle();
    });
    publisherViewObserver.observe(publisherView, { attributes: true, attributeFilter: ['style'] });
    window.addEventListener('pagehide', function() { publisherViewObserver.disconnect(); }, { once: true });
  }

  transcriptField.addEventListener('input', function() {
    // Si el usuario corrige el texto durante la escucha, ese contenido pasa a ser
    // la nueva base. Los próximos resultados se anexan sin restaurar el texto previo.
    if (dictationRequested) {
      finalTranscriptParts = transcriptField.value.trim() ? [transcriptField.value.trim()] : [];
    }
    updateDictationControls();
  });

  useTranscript.textContent = 'Interpretar y completar campos';

  function interpretTranscript(options) {
    const forceReplace = Boolean(options && options.forceReplace);
    const transcript = transcriptField.value.trim();
    if (!transcript || isDictating) return false;
    const parsed = parseGarmentDictation(transcript);
    dictationRequestsMeasurements = Boolean(parsed.useMeasurementTemplate);
    const applied = [];

    // Resolver primero la categoría y mostrar su plantilla antes de completar medidas.
    // Así los campos ya están visibles cuando se aplican los valores dictados.
    const categoryElement = document.getElementById('publisherCategory');
    if (categoryElement) {
      const previousCategory = interpretedFieldValues.get('publisherCategory');
      const currentCategory = categoryElement.value.trim();
      const categoryCanBeReplaced = forceReplace || !currentCategory || (previousCategory !== undefined && currentCategory === previousCategory);
      const categoryAliases = {
        remera: 'remeras', remerita: 'remeras', remeritas: 'remeras',
        remerito: 'remeras', remeritos: 'remeras'
      };
      const normalizeCategoryKey = function(value) {
        return String(value || '').trim().toLocaleLowerCase('es')
          .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s_-]+/g, '');
      };
      const parsedCategoryKey = normalizeCategoryKey(parsed.category);
      const canonicalCategoryKey = categoryAliases[parsedCategoryKey] || parsedCategoryKey;
      const categoryOption = Array.from(categoryElement.options).find(function(option) {
        const optionKey = normalizeCategoryKey(option.value || option.textContent);
        return optionKey === canonicalCategoryKey;
      });
      const categoryExists = Boolean(parsed.category && categoryOption);
      if (categoryCanBeReplaced) {
        if (categoryExists) {
          categoryElement.value = categoryOption.value;
          interpretedFieldValues.set('publisherCategory', parsed.category);
          categoryElement.classList.add('is-interpreted');
          applied.push('category');
        } else if (previousCategory !== undefined && currentCategory === previousCategory) {
          categoryElement.value = '';
          interpretedFieldValues.delete('publisherCategory');
          categoryElement.classList.remove('is-interpreted');
        }
        categoryElement.dispatchEvent(new Event('input', { bubbles: true }));
        categoryElement.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    updateCategoryTemplate();

    const fields = [
      ['garmentName', 'publisherGarmentName'], ['brand', 'publisherBrand'],
      ['size', 'publisherSize'], ['price', 'publisherPrice'], ['sole', 'publisherSole'],
      ['waist', 'publisherWaist'], ['rise', 'publisherRise'], ['hip', 'publisherHip'], ['length', 'publisherLength'], ['boot', 'publisherBoot'], ['sisa', 'publisherSisa'], ['height', 'publisherHeight'], ['shoulders', 'publisherShoulders']
    ];
    fields.forEach(function(pair) {
      const value = parsed[pair[0]];
      const element = document.getElementById(pair[1]);
      if (!element) return;
      const previousValue = interpretedFieldValues.get(pair[1]);
      const currentValue = element.value.trim();
      const isUnchangedInterpretation = previousValue !== undefined && currentValue === previousValue;
      const canReplace = forceReplace || !currentValue || isUnchangedInterpretation;
      if (!canReplace) return;
      if (value) {
        element.value = value;
        interpretedFieldValues.set(pair[1], value);
        element.classList.add('is-interpreted');
        applied.push(pair[0]);
      } else if (isUnchangedInterpretation) {
        element.value = '';
        interpretedFieldValues.delete(pair[1]);
        element.classList.remove('is-interpreted');
      }
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const observations = document.getElementById('publisherObservations');
    if (observations) {
      const currentObservations = observations.value.trim();
      const previousGenerated = interpretedObservations;
      const isPreviousInterpretation = previousGenerated !== null && currentObservations === previousGenerated;
      if (forceReplace || !currentObservations || isPreviousInterpretation) {
        observations.value = parsed.observations.slice(0, 1200);
        interpretedObservations = parsed.observations ? observations.value : null;
        observations.classList.toggle('is-interpreted', Boolean(parsed.observations));
        observations.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
    updateCategoryTemplate();
    refreshLivePreview();
    transcriptField.value = transcript;
    updateDictationControls();
    dictationStatus.textContent = applied.length
      ? 'Dictado interpretado: revisá los campos completados.'
      : 'No se identificaron datos estructurados con suficiente certeza. La transcripción sigue disponible para editarla o interpretarla nuevamente.';
    return applied.length > 0;
  }

  useTranscript.addEventListener('click', interpretTranscript);

  updateDictationControls();

  function hasCurrentGarment(data) {
    return Boolean(data.garmentName || data.category || data.brand || data.size || data.observations ||
      data.price || data.measurements.some(function(item) { return item.value; }) || selectedPhotos.length > 0);
  }

  function resetCurrentGarment() {
    if (postText) { postText.value = ''; delete postText.dataset.userEdited; }
    if (postTextPreview) postTextPreview.textContent = 'La descripción de la publicación aparecerá acá.';
    dictationRequestsMeasurements = false;
    interpretedFieldValues.clear();
    interpretedObservations = null;
    ['publisherCategory','publisherGarmentName','publisherBrand','publisherSize','publisherPrice',
      'publisherObservations','publisherWaist','publisherRise','publisherHip','publisherLength','publisherBoot','publisherSisa','publisherHeight','publisherShoulders','publisherSole',
      'publisherTranscript'].forEach(function(id) {
      const element = document.getElementById(id);
      if (element) {
        element.value = '';
        element.classList.remove('is-interpreted');
      }
    });
    clearCurrentPhotoPreview();
    photoInput.value = '';
    cameraInput.value = '';
    updateCategoryTemplate();
    updateDictationControls();
  }

  function updateCategoryTemplate() {
    const normalizedCategory = normalizeCategory(category.value);
    const isShoe = normalizedCategory === 'zapatos' || normalizedCategory === 'zapatillas';
    const isMeasurement = dictationRequestsMeasurements || MEASUREMENT_CATEGORIES.has(normalizedCategory);
    const shoeField = document.querySelector('#publisherMeasurements .publisher-shoe-measurement');
    if (shoeField) shoeField.hidden = !isShoe;
    document.querySelectorAll('#publisherMeasurements .field:not(.publisher-shoe-measurement)').forEach(function(field) { field.hidden = isShoe; });
    const disclosure = document.getElementById('publisherMeasurementsDisclosure');
    const wasHidden = disclosure ? disclosure.hidden : false;
    if (disclosure) {
      disclosure.hidden = !isMeasurement;
      if (isMeasurement && wasHidden) disclosure.open = true;
    }
    document.getElementById('publisherMeasurements').hidden = false;
  }

  function collectData() {
    const normalizedCategory = normalizeCategory(category.value);
    const isShoe = normalizedCategory === 'zapatos' || normalizedCategory === 'zapatillas';
    const isMeasurement = dictationRequestsMeasurements || MEASUREMENT_CATEGORIES.has(normalizedCategory);
    return {
      category: category.value,
      garmentName: readValue('publisherGarmentName'),
      brand: readValue('publisherBrand'),
      size: readValue('publisherSize'),
      observations: readValue('publisherObservations'),
      price: formatPrice(readValue('publisherPrice')),
      measurements: isMeasurement ? (isShoe ? [
        { label: 'Suela', value: readValue('publisherSole') }
      ] : [
        { label: 'Cintura', value: readValue('publisherWaist') },
        { label: 'Tiro', value: readValue('publisherRise') },
        { label: 'Cadera', value: readValue('publisherHip') },
        { label: 'Largo', value: readValue('publisherLength') },
        { label: 'Bota', value: readValue('publisherBoot') },
        { label: 'Sisa', value: readValue('publisherSisa') },
        { label: 'Alto', value: readValue('publisherHeight') },
        { label: 'Hombros', value: readValue('publisherShoulders') }
      ]) : []
    };
  }

  category.addEventListener('change', updateCategoryTemplate);
  updateCategoryTemplate();

  const observationsField = document.getElementById('publisherObservations');
  function resizeObservationsField() {
    if (!observationsField) return;
    observationsField.style.height = 'auto';
    observationsField.style.height = Math.min(observationsField.scrollHeight, 220) + 'px';
  }
  if (observationsField) {
    observationsField.addEventListener('input', resizeObservationsField);
    resizeObservationsField();
  }
  const publisherLayout = document.querySelector('#viewPublisher .publisher-layout');
  const previewCard = document.querySelector('#viewPublisher .publisher-preview-card');
  const previewModal = document.getElementById('publisherPreviewModal');
  const previewModalContent = document.getElementById('publisherPreviewModalContent');
  const openPreview = document.getElementById('publisherOpenPreview');
  const closePreview = document.getElementById('publisherClosePreview');
  function renderPreviewPhotos() {
    photoPreview.replaceChildren();
    const groups = [];
    if (selectedPhotos.length) groups.push({
      urls: previewUrls, index: currentPhotoIndex, alt: 'Fotografía de la prenda actual',
      setIndex: function(value) { currentPhotoIndex = value; },
      removeAt: function(value) {
        selectedPhotos.splice(value, 1);
        const removedUrl = previewUrls.splice(value, 1)[0];
        if (removedUrl) URL.revokeObjectURL(removedUrl);
        currentPhotoIndex = Math.min(currentPhotoIndex, Math.max(0, previewUrls.length - 1));
        selectedPhoto = selectedPhotos[0] || null;
        previewUrl = previewUrls[0] || null;
        updatePhotoStatus();
      }
    });
    photoPreview.classList.toggle('is-gallery', groups.some(function(group) { return group.urls.length > 1; }));
    if (!groups.length) {
      const placeholder = document.createElement('span');
      placeholder.textContent = 'Las fotografías seleccionadas aparecerán acá';
      photoPreview.appendChild(placeholder);
      return;
    }
    groups.forEach(function(group, groupIndex) {
      const gallery = document.createElement('div');
      gallery.className = 'publisher-photo-gallery';
      const image = document.createElement('img');
      image.src = group.urls[group.index] || group.urls[0];
      image.alt = group.alt + ' ' + (group.index + 1);
      let touchStartX = null;
      image.addEventListener('touchstart', function(event) {
        touchStartX = event.changedTouches && event.changedTouches[0] ? event.changedTouches[0].clientX : null;
      }, { passive: true });
      image.addEventListener('touchend', function(event) {
        if (touchStartX === null || !event.changedTouches || !event.changedTouches[0]) return;
        const distance = event.changedTouches[0].clientX - touchStartX;
        touchStartX = null;
        if (Math.abs(distance) < 40 || group.urls.length < 2) return;
        group.setIndex((group.index + (distance < 0 ? 1 : -1) + group.urls.length) % group.urls.length);
        renderPreviewPhotos();
      }, { passive: true });
      gallery.appendChild(image);
      if (group.urls.length) {
        const controls = document.createElement('div');
        controls.className = 'publisher-gallery-controls';
        if (group.urls.length > 1) {
          const previous = document.createElement('button');
          previous.type = 'button'; previous.className = 'secondary-btn'; previous.textContent = '‹';
          previous.setAttribute('aria-label', 'Fotografía anterior');
          previous.addEventListener('click', function() { group.setIndex((group.index - 1 + group.urls.length) % group.urls.length); renderPreviewPhotos(); });
          const counter = document.createElement('span');
          counter.textContent = (group.index + 1) + ' / ' + group.urls.length;
          const next = document.createElement('button');
          next.type = 'button'; next.className = 'secondary-btn'; next.textContent = '›';
          next.setAttribute('aria-label', 'Fotografía siguiente');
          next.addEventListener('click', function() { group.setIndex((group.index + 1) % group.urls.length); renderPreviewPhotos(); });
          controls.append(previous, counter, next);
        }
        const removePhoto = document.createElement('button');
        removePhoto.type = 'button'; removePhoto.className = 'secondary-btn publisher-gallery-remove'; removePhoto.textContent = 'Quitar';
        removePhoto.setAttribute('aria-label', 'Quitar esta fotografía');
        removePhoto.addEventListener('click', function() { group.removeAt(group.index); renderPreviewPhotos(); refreshLivePreview(); });
        controls.appendChild(removePhoto); gallery.appendChild(controls);
      }
      if (groups.length > 1) {
        const label = document.createElement('p'); label.className = 'publisher-gallery-label';
        label.textContent = 'Prenda ' + (groupIndex + 1); gallery.appendChild(label);
      }
      photoPreview.appendChild(gallery);
    });
  }

  let currentPhotoIndex = 0;

  function refreshLivePreview() {
    const current = collectData();
    const hasItem = hasCurrentGarment(current);
    if (hasItem && !postText.dataset.userEdited) postText.value = buildGarmentPost(current);
    else if (!hasItem && !postText.dataset.userEdited) postText.value = '';
    if (postTextPreview) {
      const previewText = postText.value.trim() || 'La descripción de la publicación aparecerá acá.';
      if (postTextPreview.textContent !== previewText) postTextPreview.textContent = previewText;
    }
  }
  ['publisherCategory','publisherGarmentName','publisherPrice'].forEach(function(id) {
    const field = document.getElementById(id);
    if (!field) return;
    const clearValidation = function() {
      const validationControl = id === 'publisherCategory' ? document.getElementById('publisherCategoryTrigger') : field;
      const container = validationControl && validationControl.closest('.field');
      if (container) container.classList.remove('has-validation-error');
      field.removeAttribute('aria-invalid');
      const trigger = id === 'publisherCategory' ? document.getElementById('publisherCategoryTrigger') : null;
      if (trigger) trigger.removeAttribute('aria-invalid');
      if (feedback && !document.querySelector('#viewPublisher .publisher-field-required.has-validation-error')) feedback.textContent = '';
    };
    field.addEventListener(id === 'publisherCategory' ? 'change' : 'input', clearValidation);
  });
  ['publisherCategory','publisherGarmentName','publisherBrand','publisherSize','publisherPrice','publisherObservations','publisherWaist','publisherRise','publisherHip','publisherLength','publisherBoot','publisherSisa','publisherHeight','publisherShoulders','publisherSole'].forEach(function(id) {
    const field = document.getElementById(id);
    if (field) {
      const syncInterpretedOutline = function() {
        if (field.classList.contains('is-interpreted') && !String(field.value || '').trim()) {
          field.classList.remove('is-interpreted');
          interpretedFieldValues.delete(id);
          if (id === 'publisherObservations') interpretedObservations = null;
        }
      };
      field.addEventListener('input',syncInterpretedOutline);
      field.addEventListener('change',syncInterpretedOutline);
      field.addEventListener('input',refreshLivePreview);
      field.addEventListener('change',refreshLivePreview);
    }
  });
  postText.addEventListener('input',function(){postText.dataset.userEdited='true';});
  if (postTextPreview) {
    postTextPreview.addEventListener('input', function() {
      const previewText = String(postTextPreview.innerText || postTextPreview.textContent || '').replace(/\r/g, '').trimEnd();
      postText.value = previewText;
      postText.dataset.userEdited = 'true';

      // La vista previa es el texto final de la publicación. Convertimos sus
      // líneas etiquetadas a campos estructurados sin depender del flujo de dictado.
      const lines = previewText.split(/\n+/).map(function(line) { return line.trim(); }).filter(Boolean);
      const cleanLine = function(line) {
        return String(line || '').replace(/^[^\p{L}\p{N}$]+/u, '').trim();
      };
      const title = cleanLine(lines[0] || '');
      const titleData = parseGarmentDictation(title);
      const parsed = parseGarmentDictation(lines.map(cleanLine).join(', '));
      const readLabel = function(label) {
        const expression = new RegExp('^' + label + '\\s*:\\s*(.*)$', 'i');
        const line = lines.map(cleanLine).find(function(value) { return expression.test(value); });
        return line ? line.replace(expression, '$1').trim() : '';
      };
      const brand = readLabel('Marca');
      const size = readLabel('Talle');
      const rawPrice = readLabel('Precio').replace(/[^0-9]/g, '');
      const observations = lines.slice(1).map(cleanLine).filter(function(line) {
        return !/^(?:marca|talle|precio|medidas?)\s*:/i.test(line) &&
          !/^(?:cintura|tiro|tiro delantero|cadera|largo|bota|sisa|alto|altura|hombros?|suela)\s*:/i.test(line);
      }).join(' ').trim();

      const categoryField = document.getElementById('publisherCategory');
      const setField = function(id, value) {
        const field = document.getElementById(id);
        if (!field) return;
        field.value = value || '';
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
      };
      if (categoryField) {
        const categoryValue = titleData.category || '';
        const option = Array.from(categoryField.options).find(function(item) {
          return item.value.toLocaleLowerCase('es') === categoryValue.toLocaleLowerCase('es');
        });
        categoryField.value = option ? option.value : '';
        categoryField.dispatchEvent(new Event('input', { bubbles: true }));
        categoryField.dispatchEvent(new Event('change', { bubbles: true }));
      }
      setField('publisherGarmentName', titleData.garmentName || title);
      setField('publisherBrand', brand);
      setField('publisherSize', size);
      setField('publisherPrice', rawPrice);
      setField('publisherObservations', observations);

      dictationRequestsMeasurements = Boolean(parsed.useMeasurementTemplate);
      const measurementFields = {
        waist: 'publisherWaist', rise: 'publisherRise', hip: 'publisherHip',
        length: 'publisherLength', boot: 'publisherBoot', sisa: 'publisherSisa',
        height: 'publisherHeight', shoulders: 'publisherShoulders', sole: 'publisherSole'
      };
      Object.keys(measurementFields).forEach(function(key) {
        setField(measurementFields[key], parsed[key] || '');
      });
      updateCategoryTemplate();
      refreshLivePreview();
      transcriptField.value = previewText;
      updateDictationControls();
      dictationStatus.textContent = 'Los datos de la vista previa se actualizaron para guardar la prenda.';
    });
  }

  let previewReturnFocus = null;
  function getPreviewFocusableElements() {
    return Array.from(previewModal.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(function(element) {
      return !element.hidden && element.getAttribute('aria-hidden') !== 'true' &&
        element.getClientRects().length > 0;
    });
  }
  function openMobilePreview() {
    if (window.matchMedia('(min-width: 900px)').matches) return;
    // El disparador es el punto de retorno estable, incluso si el navegador no enfocó el botón al abrir.
    previewReturnFocus = openPreview;
    previewModal.hidden = false;
    previewModalContent.appendChild(previewCard);
    closePreview.focus();
  }
  function closeMobilePreview() {
    if (previewModal.hidden) return;
    previewModal.hidden = true;
    publisherLayout.appendChild(previewCard);
    const target = previewReturnFocus && previewReturnFocus.isConnected ? previewReturnFocus : openPreview;
    previewReturnFocus = null;
    if (target.isConnected && !target.disabled) target.focus({ preventScroll: true });
  }
  openPreview.addEventListener('click', openMobilePreview);
  closePreview.addEventListener('click', closeMobilePreview);
  previewModal.querySelector('[data-publisher-preview-close]').addEventListener('click', closeMobilePreview);
  previewModal.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeMobilePreview();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = getPreviewFocusableElements();
    if (!focusable.length) {
      event.preventDefault();
      closePreview.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !previewModal.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !previewModal.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  });
  renderPreviewPhotos();
  refreshLivePreview();


  let pendingCatalogItemId = null;
  let pendingCatalogPayload = null;
  let pendingCatalogPhotos = [];
  let pendingCatalogPhotoIndex = 0;
  let pendingCatalogCreated = false;
  function setPublisherFeedback(message, state) {
    if (!feedback) return;
    feedback.textContent = message || '';
    feedback.classList.remove('is-saving', 'is-success', 'is-error');
    if (state) feedback.classList.add('is-' + state);
    feedback.setAttribute('role', state === 'error' ? 'alert' : 'status');
  }

  const saveToCatalogButton = document.getElementById('publisherSaveToCatalog');
  if (saveToCatalogButton) {
    saveToCatalogButton.addEventListener('click', async function() {
      const data = collectData();
      const clientName = readValue('publisherClientName');
      const rawPrice = String(data.price || '').replace(/[^0-9]/g, '');
      const price = rawPrice ? Number(rawPrice) : NaN;
      if (!pendingCatalogItemId) {
        const invalidPrice = !rawPrice || !Number.isSafeInteger(price) || price < 0;
        document.querySelectorAll('#viewPublisher .publisher-field-required').forEach(function(field) {
          field.classList.remove('has-validation-error');
          const control = field.querySelector('input,select,button');
          if (control) control.removeAttribute('aria-invalid');
        });
        if (invalidPrice) {
          setPublisherFeedback(
            rawPrice
              ? 'El precio ingresado no es válido. Revisá el importe e intentá nuevamente.'
              : 'No se puede guardar la prenda: falta ingresar el precio.',
            'error'
          );
          return;
        }
      }
      const repository = window.FeritCatalogRepository;
      if (!repository) {
        setPublisherFeedback('No se puede guardar todavía. Iniciá sesión y esperá a que Prendas esté disponible.', 'error');
        return;
      }
      const measurements = {};
      data.measurements.forEach(function(measurement) {
        if (!measurement.value) return;
        const keys = {
          'Cintura':'waist', 'Tiro':'front_rise', 'Cadera':'hip',
          'Largo':'length', 'Bota':'boot', 'Sisa':'armhole',
          'Alto':'height', 'Hombros':'shoulders', 'Suela':'sole'
        };
        measurements[keys[measurement.label] || measurement.label] = measurement.value;
      });
      saveToCatalogButton.disabled = true;
      saveToCatalogButton.classList.add('is-saving');
      saveToCatalogButton.setAttribute('aria-busy', 'true');
      saveToCatalogButton.textContent = pendingCatalogItemId ? 'Reintentando…' : 'Guardando prenda…';
      setPublisherFeedback('Estamos guardando la prenda y sus fotografías. Esto puede tardar unos segundos.', 'saving');
      let photoPreviewWarning = false;
      try {
        if (!pendingCatalogItemId) {
          pendingCatalogItemId = crypto.randomUUID();
          pendingCatalogPayload = {
            id: pendingCatalogItemId,
            category: data.category || 'Otros',
            article: data.garmentName || 'Prenda',
            price: price,
            brand: data.brand,
            size: data.size,
            observations: data.observations,
            measurements: measurements
          };
          pendingCatalogPhotos = selectedPhotos.slice();
          pendingCatalogPhotoIndex = 0;
        }
        if (!pendingCatalogCreated) {
          await repository.createItem(pendingCatalogPayload);
          pendingCatalogCreated = true;
        }
        while (pendingCatalogPhotoIndex < pendingCatalogPhotos.length) {
          const uploadedPhoto = await repository.uploadPhoto(
            pendingCatalogItemId,
            pendingCatalogPhotos[pendingCatalogPhotoIndex],
            pendingCatalogPhotoIndex
          );
          photoPreviewWarning = photoPreviewWarning || Boolean(uploadedPhoto && uploadedPhoto.preview_error);
          pendingCatalogPhotoIndex += 1;
        }
        if (clientName) {
          await repository.assignItem(pendingCatalogItemId, clientName);
          window.dispatchEvent(new CustomEvent('feritapp:sales-reload-requested'));
        }
        const savedId = pendingCatalogItemId;
        pendingCatalogItemId = null;
        pendingCatalogPayload = null;
        pendingCatalogPhotos = [];
        pendingCatalogPhotoIndex = 0;
        pendingCatalogCreated = false;
        resetCurrentGarment();
        const clientField = document.getElementById('publisherClientName');
        if (clientField) clientField.value = '';
        refreshLivePreview();
        window.dispatchEvent(new CustomEvent('feritapp:catalog-item-saved', { detail: { itemId: savedId } }));
        setPublisherFeedback(photoPreviewWarning
          ? '¡Prenda guardada! Se guardó' + (clientName ? ' y se asignó a ' + clientName : ' en Stock') + ', pero no pudo generarse la vista previa temporal. Podés revisarla en Stock.'
          : '¡Prenda guardada correctamente!' + (clientName ? ' Asignada a ' + clientName + '.' : ' Ya está disponible en Stock.'), 'success');
      } catch (error) {
        setPublisherFeedback(pendingCatalogCreated
          ? 'La prenda se creó, pero falta completar un paso del guardado. Podés reintentar sin generar duplicados. ' +
            (error && error.message ? error.message : '')
          : 'No se pudo guardar la prenda. Conservamos tus datos y fotografías para que puedas volver a intentarlo. ' +
            (error && error.message ? error.message : ''), 'error');
      } finally {
        saveToCatalogButton.disabled = false;
        saveToCatalogButton.classList.remove('is-saving');
        saveToCatalogButton.removeAttribute('aria-busy');
        saveToCatalogButton.textContent = pendingCatalogItemId ? 'Reintentar guardado' : 'Guardar prenda';
      }
    });
  }

  document.getElementById('publisherGenerate').addEventListener('click', function() {
    const currentData = collectData();
    if (!hasCurrentGarment(currentData)) {
      feedback.textContent = 'Completá los datos de la prenda antes de restaurar el texto sugerido.';
      return;
    }
    postText.value = buildGarmentPost(currentData);
    delete postText.dataset.userEdited;
    if (postTextPreview) postTextPreview.textContent = postText.value;
    feedback.textContent = 'Texto sugerido actualizado. Podés revisarlo y editarlo antes de compartir.';
  });

  function clearCurrentPhotoPreview() {
    previewUrls.forEach(function(url) { URL.revokeObjectURL(url); });
    previewUrl = null;
    selectedPhotos = [];
    previewUrls = [];
    selectedPhoto = null;
    currentPhotoIndex = 0;
    renderPreviewPhotos();
    updatePhotoStatus();
  }

  function updatePhotoStatus(message) {
    if (!photoStatus) return;
    photoStatus.textContent = message || (selectedPhotos.length
      ? selectedPhotos.length + ' foto(s) cargada(s) correctamente para esta prenda.'
      : 'Todavía no cargaste fotos para esta prenda.');
    photoStatus.classList.toggle('has-photos', selectedPhotos.length > 0);
  }

  function handleSelectedPhoto(file, sourceInput) {
    if (!file) return false;
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
      sourceInput.value = '';
      feedback.textContent = 'Se omitió una imagen con formato no compatible. Elegí JPG, PNG o WebP.';
      return false;
    }
    if (file.size > 12 * 1024 * 1024) {
      sourceInput.value = '';
      feedback.textContent = 'Se omitió una imagen que supera el límite de 12 MB.';
      return false;
    }
    selectedPhotos.push(file);
    previewUrls.push(URL.createObjectURL(file));
    selectedPhoto = selectedPhotos[0] || null;
    previewUrl = previewUrls[0] || null;
    currentPhotoIndex = previewUrls.length - 1;
    photoInput.value = '';
    cameraInput.value = '';
    renderPreviewPhotos();
    refreshLivePreview();
    updatePhotoStatus();
    feedback.textContent = selectedPhotos.length + ' fotografía(s) lista(s) para adjuntar a esta prenda.';
    return true;
  }

  photoInput.addEventListener('change', function() {
    const files = Array.from(photoInput.files || []);
    let added = 0;
    files.forEach(function(file) { if (handleSelectedPhoto(file, photoInput)) added += 1; });
    if (files.length && added < files.length) {
      updatePhotoStatus(added + ' de ' + files.length + ' foto(s) cargada(s) correctamente. Se omitieron ' + (files.length - added) + ' archivo(s) no compatible(s) o demasiado grandes.');
    }
  });
  cameraInput.addEventListener('change', function() {
    handleSelectedPhoto(cameraInput.files && cameraInput.files[0], cameraInput);
  });

  document.getElementById('publisherCopy').addEventListener('click', async function() {
    const text = postText.value.trim();
    if (!text) {
      feedback.textContent = 'Primero generá o escribí el texto de la publicación.';
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      feedback.textContent = 'Texto copiado. Ya podés pegarlo en Facebook.';
    } catch (error) {
      postText.focus();
      postText.select();
      const copied = document.execCommand && document.execCommand('copy');
      feedback.textContent = copied ? 'Texto copiado. Ya podés pegarlo en Facebook.' : 'No se pudo copiar automáticamente. Seleccioná el texto y copialo.';
    }
  });

  document.getElementById('publisherShare').addEventListener('click', async function() {
    const text = postText.value.trim();
    if (!text) {
      feedback.textContent = 'Primero generá o escribí el texto de la publicación.';
      return;
    }
    const photos = selectedPhotos.slice();
    try {
      if (photos.length && navigator.share) {
        const combinedShare = { title: 'Publicación de prendas', text: text, files: photos };
        const supportsCombinedShare = navigator.canShare && navigator.canShare(combinedShare);
        const shareData = supportsCombinedShare
          ? combinedShare
          : (navigator.canShare && navigator.canShare({ files: photos })
            ? { title: 'Publicación de prendas', files: photos }
            : null);
        if (shareData) {
          if (!supportsCombinedShare) {
            try { await navigator.clipboard.writeText(text); } catch (error) {
              postText.focus(); postText.select();
              if (document.execCommand) document.execCommand('copy');
            }
          }
          await navigator.share(shareData);
          feedback.textContent = supportsCombinedShare
            ? 'Se abrió el menú para compartir ' + photos.length + ' fotografía(s) junto con el texto de la publicación.'
            : 'Se abrió el menú para compartir ' + photos.length + ' fotografía(s). El texto quedó copiado para pegarlo en Facebook.';
          return;
        }
      }
      if (!photos.length && navigator.share) {
        await navigator.share({ title: 'Publicación de prendas', text: text });
        feedback.textContent = 'Se abrió el menú para compartir el texto.';
        return;
      }
    } catch (error) {
      if (error && error.name === 'AbortError') return;
      feedback.textContent = 'No se pudo abrir el menú para compartir. Usá las opciones de copia y descarga.';
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      postText.focus();
      postText.select();
      if (document.execCommand) document.execCommand('copy');
    }
    if (photos.length) {
      photos.forEach(function(photo, index) {
        const url = URL.createObjectURL(photo);
        const link = document.createElement('a');
        link.href = url;
        link.download = photo.name || ('foto-prenda-' + (index + 1));
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(function() { URL.revokeObjectURL(url); }, 1500 + index * 250);
      });
      feedback.textContent = 'Texto copiado y ' + photos.length + ' fotografía(s) descargada(s). Adjuntalas en Facebook.';
    } else {
      feedback.textContent = 'Texto copiado. Pegalo en Facebook.';
    }
  });

  window.addEventListener('beforeunload', function() {
    previewUrls.forEach(function(url) { URL.revokeObjectURL(url); });
  });
}
, 'i');
        const line = lines.map(cleanLine).find(function(value) { return expression.test(value); });
        return line ? line.replace(expression, '$1').trim() : '';
      };
      const brand = readLabel('Marca');
      const size = readLabel('Talle');
      const rawPrice = readLabel('Precio').replace(/[^0-9]/g, '');
      const observations = lines.slice(1).map(cleanLine).filter(function(line) {
        return !/^(?:marca|talle|precio|medidas?)\\s*:/i.test(line) &&
          !/^(?:cintura|tiro|tiro delantero|cadera|largo|bota|sisa|alto|altura|hombros?|suela)\\s*:/i.test(line);
      }).join(' ').trim();

      const categoryField = document.getElementById('publisherCategory');
      const setField = function(id, value) {
        const field = document.getElementById(id);
        if (!field) return;
        field.value = value || '';
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
      };
      if (categoryField) {
        const categoryValue = titleData.category || '';
        const option = Array.from(categoryField.options).find(function(item) {
          return item.value.toLocaleLowerCase('es') === categoryValue.toLocaleLowerCase('es');
        });
        categoryField.value = option ? option.value : '';
        categoryField.dispatchEvent(new Event('input', { bubbles: true }));
        categoryField.dispatchEvent(new Event('change', { bubbles: true }));
      }
      setField('publisherGarmentName', titleData.garmentName || title);
      setField('publisherBrand', brand);
      setField('publisherSize', size);
      setField('publisherPrice', rawPrice);
      setField('publisherObservations', observations);

      dictationRequestsMeasurements = Boolean(parsed.useMeasurementTemplate);
      const measurementFields = {
        waist: 'publisherWaist', rise: 'publisherRise', hip: 'publisherHip',
        length: 'publisherLength', boot: 'publisherBoot', sisa: 'publisherSisa',
        height: 'publisherHeight', shoulders: 'publisherShoulders', sole: 'publisherSole'
      };
      Object.keys(measurementFields).forEach(function(key) {
        setField(measurementFields[key], parsed[key] || '');
      });
      updateCategoryTemplate();
      refreshLivePreview();
      transcriptField.value = previewText;
      updateDictationControls();
      dictationStatus.textContent = 'Los datos de la vista previa se actualizaron para guardar la prenda.';
    });
  }

  let previewReturnFocus = null;
  function getPreviewFocusableElements() {
    return Array.from(previewModal.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(function(element) {
      return !element.hidden && element.getAttribute('aria-hidden') !== 'true' &&
        element.getClientRects().length > 0;
    });
  }
  function openMobilePreview() {
    if (window.matchMedia('(min-width: 900px)').matches) return;
    // El disparador es el punto de retorno estable, incluso si el navegador no enfocó el botón al abrir.
    previewReturnFocus = openPreview;
    previewModal.hidden = false;
    previewModalContent.appendChild(previewCard);
    closePreview.focus();
  }
  function closeMobilePreview() {
    if (previewModal.hidden) return;
    previewModal.hidden = true;
    publisherLayout.appendChild(previewCard);
    const target = previewReturnFocus && previewReturnFocus.isConnected ? previewReturnFocus : openPreview;
    previewReturnFocus = null;
    if (target.isConnected && !target.disabled) target.focus({ preventScroll: true });
  }
  openPreview.addEventListener('click', openMobilePreview);
  closePreview.addEventListener('click', closeMobilePreview);
  previewModal.querySelector('[data-publisher-preview-close]').addEventListener('click', closeMobilePreview);
  previewModal.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeMobilePreview();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = getPreviewFocusableElements();
    if (!focusable.length) {
      event.preventDefault();
      closePreview.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !previewModal.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !previewModal.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  });
  renderPreviewPhotos();
  refreshLivePreview();


  let pendingCatalogItemId = null;
  let pendingCatalogPayload = null;
  let pendingCatalogPhotos = [];
  let pendingCatalogPhotoIndex = 0;
  let pendingCatalogCreated = false;
  function setPublisherFeedback(message, state) {
    if (!feedback) return;
    feedback.textContent = message || '';
    feedback.classList.remove('is-saving', 'is-success', 'is-error');
    if (state) feedback.classList.add('is-' + state);
    feedback.setAttribute('role', state === 'error' ? 'alert' : 'status');
  }

  const saveToCatalogButton = document.getElementById('publisherSaveToCatalog');
  if (saveToCatalogButton) {
    saveToCatalogButton.addEventListener('click', async function() {
      const data = collectData();
      const clientName = readValue('publisherClientName');
      const rawPrice = String(data.price || '').replace(/[^0-9]/g, '');
      const price = rawPrice ? Number(rawPrice) : NaN;
      if (!pendingCatalogItemId) {
        const invalidPrice = !rawPrice || !Number.isSafeInteger(price) || price < 0;
        document.querySelectorAll('#viewPublisher .publisher-field-required').forEach(function(field) {
          field.classList.remove('has-validation-error');
          const control = field.querySelector('input,select,button');
          if (control) control.removeAttribute('aria-invalid');
        });
        if (invalidPrice) {
          setPublisherFeedback(
            rawPrice
              ? 'El precio ingresado no es válido. Revisá el importe e intentá nuevamente.'
              : 'No se puede guardar la prenda: falta ingresar el precio.',
            'error'
          );
          return;
        }
      }
      const repository = window.FeritCatalogRepository;
      if (!repository) {
        setPublisherFeedback('No se puede guardar todavía. Iniciá sesión y esperá a que Prendas esté disponible.', 'error');
        return;
      }
      const measurements = {};
      data.measurements.forEach(function(measurement) {
        if (!measurement.value) return;
        const keys = {
          'Cintura':'waist', 'Tiro':'front_rise', 'Cadera':'hip',
          'Largo':'length', 'Bota':'boot', 'Sisa':'armhole',
          'Alto':'height', 'Hombros':'shoulders', 'Suela':'sole'
        };
        measurements[keys[measurement.label] || measurement.label] = measurement.value;
      });
      saveToCatalogButton.disabled = true;
      saveToCatalogButton.classList.add('is-saving');
      saveToCatalogButton.setAttribute('aria-busy', 'true');
      saveToCatalogButton.textContent = pendingCatalogItemId ? 'Reintentando…' : 'Guardando prenda…';
      setPublisherFeedback('Estamos guardando la prenda y sus fotografías. Esto puede tardar unos segundos.', 'saving');
      let photoPreviewWarning = false;
      try {
        if (!pendingCatalogItemId) {
          pendingCatalogItemId = crypto.randomUUID();
          pendingCatalogPayload = {
            id: pendingCatalogItemId,
            category: data.category || 'Otros',
            article: data.garmentName || 'Prenda',
            price: price,
            brand: data.brand,
            size: data.size,
            observations: data.observations,
            measurements: measurements
          };
          pendingCatalogPhotos = selectedPhotos.slice();
          pendingCatalogPhotoIndex = 0;
        }
        if (!pendingCatalogCreated) {
          await repository.createItem(pendingCatalogPayload);
          pendingCatalogCreated = true;
        }
        while (pendingCatalogPhotoIndex < pendingCatalogPhotos.length) {
          const uploadedPhoto = await repository.uploadPhoto(
            pendingCatalogItemId,
            pendingCatalogPhotos[pendingCatalogPhotoIndex],
            pendingCatalogPhotoIndex
          );
          photoPreviewWarning = photoPreviewWarning || Boolean(uploadedPhoto && uploadedPhoto.preview_error);
          pendingCatalogPhotoIndex += 1;
        }
        if (clientName) {
          await repository.assignItem(pendingCatalogItemId, clientName);
          window.dispatchEvent(new CustomEvent('feritapp:sales-reload-requested'));
        }
        const savedId = pendingCatalogItemId;
        pendingCatalogItemId = null;
        pendingCatalogPayload = null;
        pendingCatalogPhotos = [];
        pendingCatalogPhotoIndex = 0;
        pendingCatalogCreated = false;
        resetCurrentGarment();
        const clientField = document.getElementById('publisherClientName');
        if (clientField) clientField.value = '';
        refreshLivePreview();
        window.dispatchEvent(new CustomEvent('feritapp:catalog-item-saved', { detail: { itemId: savedId } }));
        setPublisherFeedback(photoPreviewWarning
          ? '¡Prenda guardada! Se guardó' + (clientName ? ' y se asignó a ' + clientName : ' en Stock') + ', pero no pudo generarse la vista previa temporal. Podés revisarla en Stock.'
          : '¡Prenda guardada correctamente!' + (clientName ? ' Asignada a ' + clientName + '.' : ' Ya está disponible en Stock.'), 'success');
      } catch (error) {
        setPublisherFeedback(pendingCatalogCreated
          ? 'La prenda se creó, pero falta completar un paso del guardado. Podés reintentar sin generar duplicados. ' +
            (error && error.message ? error.message : '')
          : 'No se pudo guardar la prenda. Conservamos tus datos y fotografías para que puedas volver a intentarlo. ' +
            (error && error.message ? error.message : ''), 'error');
      } finally {
        saveToCatalogButton.disabled = false;
        saveToCatalogButton.classList.remove('is-saving');
        saveToCatalogButton.removeAttribute('aria-busy');
        saveToCatalogButton.textContent = pendingCatalogItemId ? 'Reintentar guardado' : 'Guardar prenda';
      }
    });
  }

  document.getElementById('publisherGenerate').addEventListener('click', function() {
    const currentData = collectData();
    if (!hasCurrentGarment(currentData)) {
      feedback.textContent = 'Completá los datos de la prenda antes de restaurar el texto sugerido.';
      return;
    }
    postText.value = buildGarmentPost(currentData);
    delete postText.dataset.userEdited;
    if (postTextPreview) postTextPreview.textContent = postText.value;
    feedback.textContent = 'Texto sugerido actualizado. Podés revisarlo y editarlo antes de compartir.';
  });

  function clearCurrentPhotoPreview() {
    previewUrls.forEach(function(url) { URL.revokeObjectURL(url); });
    previewUrl = null;
    selectedPhotos = [];
    previewUrls = [];
    selectedPhoto = null;
    currentPhotoIndex = 0;
    renderPreviewPhotos();
    updatePhotoStatus();
  }

  function updatePhotoStatus(message) {
    if (!photoStatus) return;
    photoStatus.textContent = message || (selectedPhotos.length
      ? selectedPhotos.length + ' foto(s) cargada(s) correctamente para esta prenda.'
      : 'Todavía no cargaste fotos para esta prenda.');
    photoStatus.classList.toggle('has-photos', selectedPhotos.length > 0);
  }

  function handleSelectedPhoto(file, sourceInput) {
    if (!file) return false;
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
      sourceInput.value = '';
      feedback.textContent = 'Se omitió una imagen con formato no compatible. Elegí JPG, PNG o WebP.';
      return false;
    }
    if (file.size > 12 * 1024 * 1024) {
      sourceInput.value = '';
      feedback.textContent = 'Se omitió una imagen que supera el límite de 12 MB.';
      return false;
    }
    selectedPhotos.push(file);
    previewUrls.push(URL.createObjectURL(file));
    selectedPhoto = selectedPhotos[0] || null;
    previewUrl = previewUrls[0] || null;
    currentPhotoIndex = previewUrls.length - 1;
    photoInput.value = '';
    cameraInput.value = '';
    renderPreviewPhotos();
    refreshLivePreview();
    updatePhotoStatus();
    feedback.textContent = selectedPhotos.length + ' fotografía(s) lista(s) para adjuntar a esta prenda.';
    return true;
  }

  photoInput.addEventListener('change', function() {
    const files = Array.from(photoInput.files || []);
    let added = 0;
    files.forEach(function(file) { if (handleSelectedPhoto(file, photoInput)) added += 1; });
    if (files.length && added < files.length) {
      updatePhotoStatus(added + ' de ' + files.length + ' foto(s) cargada(s) correctamente. Se omitieron ' + (files.length - added) + ' archivo(s) no compatible(s) o demasiado grandes.');
    }
  });
  cameraInput.addEventListener('change', function() {
    handleSelectedPhoto(cameraInput.files && cameraInput.files[0], cameraInput);
  });

  document.getElementById('publisherCopy').addEventListener('click', async function() {
    const text = postText.value.trim();
    if (!text) {
      feedback.textContent = 'Primero generá o escribí el texto de la publicación.';
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      feedback.textContent = 'Texto copiado. Ya podés pegarlo en Facebook.';
    } catch (error) {
      postText.focus();
      postText.select();
      const copied = document.execCommand && document.execCommand('copy');
      feedback.textContent = copied ? 'Texto copiado. Ya podés pegarlo en Facebook.' : 'No se pudo copiar automáticamente. Seleccioná el texto y copialo.';
    }
  });

  document.getElementById('publisherShare').addEventListener('click', async function() {
    const text = postText.value.trim();
    if (!text) {
      feedback.textContent = 'Primero generá o escribí el texto de la publicación.';
      return;
    }
    const photos = selectedPhotos.slice();
    try {
      if (photos.length && navigator.share) {
        const combinedShare = { title: 'Publicación de prendas', text: text, files: photos };
        const supportsCombinedShare = navigator.canShare && navigator.canShare(combinedShare);
        const shareData = supportsCombinedShare
          ? combinedShare
          : (navigator.canShare && navigator.canShare({ files: photos })
            ? { title: 'Publicación de prendas', files: photos }
            : null);
        if (shareData) {
          if (!supportsCombinedShare) {
            try { await navigator.clipboard.writeText(text); } catch (error) {
              postText.focus(); postText.select();
              if (document.execCommand) document.execCommand('copy');
            }
          }
          await navigator.share(shareData);
          feedback.textContent = supportsCombinedShare
            ? 'Se abrió el menú para compartir ' + photos.length + ' fotografía(s) junto con el texto de la publicación.'
            : 'Se abrió el menú para compartir ' + photos.length + ' fotografía(s). El texto quedó copiado para pegarlo en Facebook.';
          return;
        }
      }
      if (!photos.length && navigator.share) {
        await navigator.share({ title: 'Publicación de prendas', text: text });
        feedback.textContent = 'Se abrió el menú para compartir el texto.';
        return;
      }
    } catch (error) {
      if (error && error.name === 'AbortError') return;
      feedback.textContent = 'No se pudo abrir el menú para compartir. Usá las opciones de copia y descarga.';
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      postText.focus();
      postText.select();
      if (document.execCommand) document.execCommand('copy');
    }
    if (photos.length) {
      photos.forEach(function(photo, index) {
        const url = URL.createObjectURL(photo);
        const link = document.createElement('a');
        link.href = url;
        link.download = photo.name || ('foto-prenda-' + (index + 1));
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(function() { URL.revokeObjectURL(url); }, 1500 + index * 250);
      });
      feedback.textContent = 'Texto copiado y ' + photos.length + ' fotografía(s) descargada(s). Adjuntalas en Facebook.';
    } else {
      feedback.textContent = 'Texto copiado. Pegalo en Facebook.';
    }
  });

  window.addEventListener('beforeunload', function() {
    previewUrls.forEach(function(url) { URL.revokeObjectURL(url); });
  });
}
