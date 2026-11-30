import { parseGarmentDictation } from './dictation-parser.js';

const MEASUREMENT_CATEGORIES = new Set(['pantalones', 'capris', 'polleras', 'vestidos']);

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
  const feedback = document.getElementById('publisherFeedback');
  if (!category || !photoInput || !cameraInput || !photoPreview || !postText) return;

  document.getElementById('publisherChoosePhoto').addEventListener('click', function() { photoInput.click(); });
  document.getElementById('publisherTakePhoto').addEventListener('click', function() { cameraInput.click(); });

  let selectedPhoto = null;
  let previewUrl = null;
  const queuedGarments = [];
  const queuedList = document.getElementById('publisherQueuedGarments');
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const dictationStart = document.getElementById('publisherDictationStart');
  const dictationStop = document.getElementById('publisherDictationStop');
  const transcriptField = document.getElementById('publisherTranscript');
  const dictationStatus = document.getElementById('publisherDictationStatus');
  const useTranscript = document.getElementById('publisherUseTranscript');
  let recognition = null;
  let finalTranscriptParts = [];
  let isDictating = false;
  let dictationRequested = false;
  let dictationErrorMessage = '';
  let dictationNoticeMessage = '';
  let startRetryCount = 0;
  let restartTimer = null;
  let audioMeterStarted = false;
  let dictationRequestsMeasurements = false;
  const interpretedFieldValues = new Map();
  let interpretedObservations = null;

  function updateDictationControls() {
    dictationStart.disabled = !SpeechRecognition || isDictating;
    dictationStop.disabled = !isDictating;
    useTranscript.disabled = !transcriptField.value.trim() || isDictating;
    dictationStart.textContent = isDictating ? 'Escuchando…' : 'Iniciar dictado';
  }

  if (!SpeechRecognition) {
    dictationStart.disabled = true;
    dictationStop.disabled = true;
    dictationStart.textContent = 'Dictado no disponible';
    dictationStatus.textContent = 'Este navegador no ofrece dictado por voz compatible. Probá con un navegador compatible o escribí/pegá la transcripción. La disponibilidad depende del navegador y del dispositivo.';
  } else {
    dictationStart.disabled = false;
    dictationStart.textContent = 'Iniciar dictado';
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
    if (!dictationRequested || !SpeechRecognition) return;
    const activeRecognition = new SpeechRecognition();
    recognition = activeRecognition;
    activeRecognition.lang = 'es-AR';
    // Chrome en Android suele cerrar o no vaciar correctamente sesiones continuas de Web Speech.
    // En móviles usamos sesiones cortas y las reabrimos desde onend, conservando los fragmentos finales.
    const isMobileSpeechBrowser = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    activeRecognition.continuous = !isMobileSpeechBrowser;
    activeRecognition.interimResults = true;
    activeRecognition.maxAlternatives = 1;
    activeRecognition.onstart = function() {
      if (recognition !== activeRecognition) return;
      isDictating = true;
      dictationNoticeMessage = '';
      startRetryCount = 0;
      dictationStatus.textContent = 'Escuchando. Podés hablar con naturalidad y hacer pausas; la sesión continuará hasta que pulses «Detener dictado».';
      updateDictationControls();
      if (!audioMeterStarted) {
        audioMeterStarted = true;
        window.dispatchEvent(new Event('publisher:dictation-start'));
      }
    };
    activeRecognition.onspeechstart = function() {
      if (recognition !== activeRecognition) return;
      dictationStatus.textContent = 'Voz detectada. Transcribiendo en español (Argentina)…';
      window.dispatchEvent(new Event('publisher:dictation-speaking'));
    };
    activeRecognition.onspeechend = function() {
      if (recognition !== activeRecognition) return;
      dictationStatus.textContent = 'Procesando lo que dijiste…';
    };
    activeRecognition.onresult = updateTranscript;
    activeRecognition.onerror = function(event) {
      if (recognition !== activeRecognition) return;
      const messages = {
        'not-allowed': 'No se concedió permiso para usar el micrófono.',
        'service-not-allowed': 'Chrome o el servicio de reconocimiento bloqueó el dictado.',
        'audio-capture': 'El reconocimiento no pudo acceder al micrófono.',
        'language-not-supported': 'El servicio de reconocimiento no admite es-AR.',
        'network': 'El servicio de reconocimiento de voz no respondió por un problema de red. Revisá la conexión e intentá nuevamente.',
        'no-speech': 'El navegador recibió la sesión, pero no devolvió palabras. Hablá cerca del micrófono y evitá pausas largas.',
        'aborted': 'El navegador interrumpió momentáneamente el reconocimiento de voz.'
      };
      const errorCode = String(event.error || 'desconocido');
      if (errorCode === 'no-speech' || errorCode === 'aborted') {
        dictationNoticeMessage = messages[errorCode] + ' Se reintentará automáticamente.';
        dictationStatus.textContent = dictationNoticeMessage;
        return;
      }
      dictationErrorMessage = (messages[errorCode] || 'Falló el reconocimiento de voz.') + ' Código: ' + errorCode + '.';
      dictationRequested = false;
      audioMeterStarted = false;
      window.dispatchEvent(new Event('publisher:dictation-stop'));
      dictationStatus.textContent = dictationErrorMessage;
    };
    activeRecognition.onend = function() {
      if (recognition !== activeRecognition) return;
      recognition = null;
      if (dictationRequested && !dictationErrorMessage) {
        dictationStatus.textContent = dictationNoticeMessage || (transcriptField.value.trim()
          ? 'Pausa breve detectada. Retomando la escucha…'
          : 'Esperando voz…');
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
      if (dictationErrorMessage) {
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
      startRetryCount += 1;
      if (dictationRequested && startRetryCount <= 2) {
        dictationStatus.textContent = 'Reintentando iniciar el reconocimiento de voz…';
        restartTimer = window.setTimeout(function() {
          restartTimer = null;
          startRecognitionSession();
        }, 400);
      } else {
        dictationRequested = false;
        isDictating = false;
        audioMeterStarted = false;
        window.dispatchEvent(new Event('publisher:dictation-stop'));
        dictationErrorMessage = 'No se pudo iniciar el reconocimiento de voz. ' + (error && error.name ? 'Error: ' + error.name + '.' : 'Revisá el permiso del micrófono y volvé a intentar.');
        dictationStatus.textContent = dictationErrorMessage;
        updateDictationControls();
      }
    }
  }

  dictationStart.addEventListener('click', function() {
    if (!SpeechRecognition || dictationRequested || isDictating) return;
    finalTranscriptParts = [];
    dictationErrorMessage = '';
    transcriptField.value = '';
    dictationRequested = true;
    isDictating = true;
    updateDictationControls();
    startRecognitionSession();
  });

  dictationStop.addEventListener('click', function() {
    if (!dictationRequested && !isDictating) return;
    dictationRequested = false;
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
        dictationStatus.textContent = transcriptField.value.trim()
          ? 'Transcripción lista. Revisá y corregí el texto; después pulsá «Interpretar y completar campos» para aplicarlo.'
          : 'No se obtuvo una transcripción. Podés volver a intentarlo o completar los datos manualmente.';
      };
      try { activeRecognition.stop(); } catch (error) {
        isDictating = false;
        updateDictationControls();
      }
    } else {
      isDictating = false;
      updateDictationControls();
    }
  });

  function abortDictationForLifecycle() {
    dictationRequested = false;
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

  document.addEventListener('visibilitychange', function() {
    if (document.visibilityState === 'hidden') abortDictationForLifecycle();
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

  function interpretTranscript() {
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
      const categoryCanBeReplaced = !currentCategory || (previousCategory !== undefined && currentCategory === previousCategory);
      const categoryExists = parsed.category && Array.from(categoryElement.options).some(function(option) {
        return option.value === parsed.category || option.textContent.trim() === parsed.category;
      });
      if (categoryCanBeReplaced) {
        if (categoryExists) {
          categoryElement.value = parsed.category;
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
      ['size', 'publisherSize'], ['price', 'publisherPrice'],
      ['waist', 'publisherWaist'], ['rise', 'publisherRise'], ['hip', 'publisherHip'], ['length', 'publisherLength'], ['boot', 'publisherBoot'], ['sisa', 'publisherSisa'], ['height', 'publisherHeight'], ['shoulders', 'publisherShoulders']
    ];
    fields.forEach(function(pair) {
      const value = parsed[pair[0]];
      const element = document.getElementById(pair[1]);
      if (!element) return;
      const previousValue = interpretedFieldValues.get(pair[1]);
      const currentValue = element.value.trim();
      const isUnchangedInterpretation = previousValue !== undefined && currentValue === previousValue;
      const canReplace = !currentValue || isUnchangedInterpretation;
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
      if (!currentObservations || isPreviousInterpretation) {
        observations.value = parsed.observations.slice(0, 1200);
        interpretedObservations = parsed.observations ? observations.value : null;
        observations.classList.toggle('is-interpreted', Boolean(parsed.observations));
        observations.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
    updateCategoryTemplate();
    refreshLivePreview();
    const formDetails = document.querySelector('#viewPublisher [aria-labelledby="publisherFormTitle"] .publisher-collapsible');
    if (formDetails) {
      formDetails.open = true;
      window.requestAnimationFrame(function() {
        formDetails.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      });
    }
    transcriptField.value = transcript;
    updateDictationControls();
    dictationStatus.textContent = applied.length
      ? 'Dictado interpretado: revisá los campos completados.'
      : 'No se identificaron datos estructurados con suficiente certeza. La transcripción sigue disponible para editarla o interpretarla nuevamente.';
    return applied.length > 0;
  }

  useTranscript.addEventListener('click', interpretTranscript);

  updateDictationControls();

  function renderQueuedGarments() {
    if (!queuedList) return;
    queuedList.replaceChildren();
    queuedGarments.forEach(function(item, index) {
      const row = document.createElement('div');
      row.className = 'publisher-queued-item';
      if (item.previewUrl) {
        const thumbnail = document.createElement('img');
        thumbnail.className = 'publisher-queued-photo';
        thumbnail.src = item.previewUrl;
        thumbnail.alt = 'Foto de ' + (item.data.garmentName || item.data.category || 'prenda');
        row.appendChild(thumbnail);
      }
      const description = document.createElement('span');
      description.className = 'publisher-queued-description';
      description.textContent = (index + 1) + '. ' + (item.data.garmentName || item.data.category || 'Prenda') +
        (item.data.brand ? ' · ' + item.data.brand : '') + (item.photo ? ' · Foto adjunta' : ' · Sin foto');
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'secondary-btn';
      remove.textContent = 'Quitar';
      remove.setAttribute('aria-label', 'Quitar ' + (item.data.garmentName || 'prenda ' + (index + 1)));
      remove.addEventListener('click', function() {
        const removed = queuedGarments.splice(index, 1)[0];
        if (removed && removed.previewUrl) URL.revokeObjectURL(removed.previewUrl);
        renderQueuedGarments();
        renderPreviewPhotos();
        refreshLivePreview();
      });
      row.append(description, remove);
      queuedList.appendChild(row);
    });
    queuedList.hidden = queuedGarments.length === 0;
  }

  function hasCurrentGarment(data) {
    return Boolean(data.garmentName || data.category || data.brand || data.size || data.observations ||
      data.price || data.measurements.some(function(item) { return item.value; }) || selectedPhoto);
  }

  function resetCurrentGarment() {
    dictationRequestsMeasurements = false;
    interpretedFieldValues.clear();
    interpretedObservations = null;
    ['publisherCategory','publisherGarmentName','publisherBrand','publisherSize','publisherPrice',
      'publisherObservations','publisherWaist','publisherRise','publisherHip','publisherLength','publisherBoot','publisherSisa','publisherHeight','publisherShoulders',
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

  document.getElementById('publisherAddGarment').addEventListener('click', function() {
    if (isDictating) {
      dictationStop.click();
      feedback.textContent = 'El dictado se está deteniendo. Revisá la transcripción y volvé a agregar la prenda.';
      return;
    }
    const data = collectData();
    if (!hasCurrentGarment(data)) {
      feedback.textContent = 'Completá al menos un dato o seleccioná una fotografía antes de agregar la prenda.';
      return;
    }
    queuedGarments.push({ data: data, photo: selectedPhoto, previewUrl: previewUrl });
    previewUrl = null;
    renderQueuedGarments();
    resetCurrentGarment();
    renderPreviewPhotos();
    refreshLivePreview();
    feedback.textContent = 'Prenda agregada a la publicación. Podés cargar otra o generar el post con todas.';
  });

  function updateCategoryTemplate() {
    const isMeasurement = dictationRequestsMeasurements || MEASUREMENT_CATEGORIES.has(normalizeCategory(category.value));
    const disclosure = document.getElementById('publisherMeasurementsDisclosure');
    const wasHidden = disclosure ? disclosure.hidden : false;
    if (disclosure) {
      disclosure.hidden = !isMeasurement;
      if (isMeasurement && wasHidden) disclosure.open = true;
    }
    document.getElementById('publisherMeasurements').hidden = false;
  }

  function collectData() {
    const isMeasurement = dictationRequestsMeasurements || MEASUREMENT_CATEGORIES.has(normalizeCategory(category.value));
    return {
      category: category.value,
      garmentName: readValue('publisherGarmentName'),
      brand: readValue('publisherBrand'),
      size: readValue('publisherSize'),
      observations: readValue('publisherObservations'),
      price: formatPrice(readValue('publisherPrice')),
      measurements: isMeasurement ? [
        { label: 'Cintura', value: readValue('publisherWaist') },
        { label: 'Tiro delantero', value: readValue('publisherRise') },
        { label: 'Cadera', value: readValue('publisherHip') },
        { label: 'Largo', value: readValue('publisherLength') },
        { label: 'Bota', value: readValue('publisherBoot') },
        { label: 'Sisa', value: readValue('publisherSisa') },
        { label: 'Alto', value: readValue('publisherHeight') },
        { label: 'Hombros', value: readValue('publisherShoulders') }
      ] : []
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
    const photos = queuedGarments
      .filter(function(item) { return item.previewUrl; })
      .map(function(item) {
        return { url: item.previewUrl, alt: 'Fotografía de ' + (item.data.garmentName || item.data.category || 'prenda') };
      });
    if (selectedPhoto && previewUrl) {
      photos.push({ url: previewUrl, alt: 'Vista previa de la fotografía de la prenda actual' });
    }
    photoPreview.replaceChildren();
    photoPreview.classList.toggle('is-gallery', photos.length > 1);
    if (!photos.length) {
      const placeholder = document.createElement('span');
      placeholder.textContent = 'La fotografía seleccionada aparecerá acá';
      photoPreview.appendChild(placeholder);
      return;
    }
    photos.forEach(function(item) {
      const image = document.createElement('img');
      image.src = item.url;
      image.alt = item.alt;
      photoPreview.appendChild(image);
    });
  }

  function refreshLivePreview() {
    const items = queuedGarments.slice();
    const current = collectData();
    if (hasCurrentGarment(current)) items.push({ data: current, photo: selectedPhoto });
    if (items.length && !postText.dataset.userEdited) {
      postText.value = items.map(function(item,index) {
        return (items.length > 1 ? '🛍️ PRENDA ' + (index + 1) + '\n' : '') + buildGarmentPost(item.data);
      }).join(items.length > 1 ? '\n\n────────────\n\n' : '');
    } else if (!items.length && !postText.dataset.userEdited) postText.value = '';
  }
  ['publisherCategory','publisherGarmentName','publisherBrand','publisherSize','publisherPrice','publisherObservations','publisherWaist','publisherRise','publisherHip','publisherLength','publisherBoot','publisherSisa','publisherHeight','publisherShoulders'].forEach(function(id) {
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
  let pendingCatalogPhoto = null;
  let pendingCatalogCreated = false;
  const saveToCatalogButton = document.getElementById('publisherSaveToCatalog');
  if (saveToCatalogButton) {
    saveToCatalogButton.addEventListener('click', async function() {
      const repository = window.FeritCatalogRepository;
      if (!repository) {
        feedback.textContent = 'Iniciá sesión y esperá a que Prendas esté disponible para guardar.';
        return;
      }
      const data = collectData();
      const clientName = readValue('publisherClientName');
      const price = Number(String(data.price || '').replace(/[^0-9]/g, ''));
      if (!pendingCatalogItemId && (!data.category || !data.garmentName.trim() || !Number.isSafeInteger(price) || price < 0)) {
        feedback.textContent = 'Para guardar, completá categoría, artículo y precio en pesos.';
        return;
      }
      const measurements = {};
      data.measurements.forEach(function(measurement) {
        if (!measurement.value) return;
        const keys = {
          'Cintura':'waist', 'Tiro delantero':'front_rise', 'Cadera':'hip',
          'Largo':'length', 'Bota':'boot', 'Sisa':'armhole',
          'Alto':'height', 'Hombros':'shoulders'
        };
        measurements[keys[measurement.label] || measurement.label] = measurement.value;
      });
      saveToCatalogButton.disabled = true;
      saveToCatalogButton.textContent = pendingCatalogItemId ? 'Reintentando…' : 'Guardando…';
      let photoPreviewWarning = false;
      try {
        if (!pendingCatalogItemId) {
          pendingCatalogItemId = crypto.randomUUID();
          pendingCatalogPayload = {
            id: pendingCatalogItemId,
            category: data.category,
            article: data.garmentName,
            price: price,
            brand: data.brand,
            size: data.size,
            observations: data.observations,
            measurements: measurements
          };
          pendingCatalogPhoto = selectedPhoto;
        }
        if (!pendingCatalogCreated) {
          await repository.createItem(pendingCatalogPayload);
          pendingCatalogCreated = true;
        }
        if (pendingCatalogPhoto) {
          const uploadedPhoto = await repository.uploadPhoto(pendingCatalogItemId, pendingCatalogPhoto, 0);
          photoPreviewWarning = Boolean(uploadedPhoto && uploadedPhoto.preview_error);
          pendingCatalogPhoto = null;
        }
        if (clientName) {
          await repository.assignItem(pendingCatalogItemId, clientName);
          window.dispatchEvent(new CustomEvent('feritapp:sales-reload-requested'));
        }
        const savedId = pendingCatalogItemId;
        pendingCatalogItemId = null;
        pendingCatalogPayload = null;
        pendingCatalogPhoto = null;
        pendingCatalogCreated = false;
        resetCurrentGarment();
        const clientField = document.getElementById('publisherClientName');
        if (clientField) clientField.value = '';
        refreshLivePreview();
        window.dispatchEvent(new CustomEvent('feritapp:catalog-item-saved', { detail: { itemId: savedId } }));
        feedback.textContent = photoPreviewWarning
          ? 'Prenda guardada' + (clientName ? ' y asignada a ' + clientName : '') + ', pero la vista previa temporal no pudo generarse. Revisá Stock más tarde.'
          : 'Prenda guardada' + (clientName ? ' y asignada a ' + clientName : ' en Stock') + '. La publicación en Facebook sigue siendo una acción independiente.';
      } catch (error) {
        feedback.textContent = pendingCatalogItemId
          ? 'La ficha ya fue creada o su confirmación quedó pendiente. No vuelvas a crear otra: podés reintentar la fotografía con este mismo formulario. ' +
            (error && error.message ? error.message : '')
          : (error && error.message ? error.message : 'No se pudo guardar la prenda.');
      } finally {
        saveToCatalogButton.disabled = false;
        saveToCatalogButton.textContent = pendingCatalogItemId ? 'Reintentar guardado' : 'Guardar prenda';
      }
    });
  }

  document.getElementById('publisherGenerate').addEventListener('click', function() {
    const currentData = collectData();
    const items = queuedGarments.slice();
    if (hasCurrentGarment(currentData)) {
      items.push({ data: currentData, photo: selectedPhoto });
    }
    if (items.length === 0) {
      feedback.textContent = 'Agregá al menos una prenda antes de generar la publicación.';
      return;
    }
    postText.value = items.map(function(item, index) {
      const heading = items.length > 1 ? '🛍️ PRENDA ' + (index + 1) + '\n' : '';
      return heading + buildGarmentPost(item.data);
    }).join(items.length > 1 ? '\n\n────────────\n\n' : '');
    delete postText.dataset.userEdited;
    feedback.textContent = items.length > 1
      ? 'Plantilla generada con ' + items.length + ' prendas. Revisá el texto y las fotografías antes de compartir.'
      : 'Plantilla generada. Revisá el texto antes de compartir.';
  });

  function clearCurrentPhotoPreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    selectedPhoto = null;
    renderPreviewPhotos();
  }

  function handleSelectedPhoto(file, sourceInput) {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
      sourceInput.value = '';
      clearCurrentPhotoPreview();
      feedback.textContent = 'Formato no compatible. Elegí una imagen JPG, PNG o WebP.';
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      sourceInput.value = '';
      clearCurrentPhotoPreview();
      feedback.textContent = 'La imagen supera el límite de 12 MB.';
      return;
    }
    selectedPhoto = file;
    photoInput.value = '';
    cameraInput.value = '';
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(file);
    renderPreviewPhotos();
    refreshLivePreview();
    feedback.textContent = 'Fotografía lista para adjuntar.';
  }

  photoInput.addEventListener('change', function() {
    handleSelectedPhoto(photoInput.files && photoInput.files[0], photoInput);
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
    const shareData = { title: 'Publicación de prendas', text: text };
    const photos = queuedGarments.map(function(item) { return item.photo; }).filter(Boolean);
    if (selectedPhoto) photos.push(selectedPhoto);
    if (photos.length) shareData.files = photos;
    try {
      if (photos.length && navigator.canShare && navigator.canShare({ files: shareData.files })) {
        await navigator.share(shareData);
        feedback.textContent = 'Se abrió el menú para compartir texto y fotografía.';
        return;
      }
      if (!photos.length && navigator.share) {
        await navigator.share(shareData);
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
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    queuedGarments.forEach(function(item) {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
  });
}
