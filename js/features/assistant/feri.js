const tourSteps = [
  { view: 'dashboard', title: 'Tu punto de partida: Inicio', text: 'Acá encontrás el resumen de tu semana, las tareas que requieren atención y los accesos principales.', target: '#viewDashboard' },
  { view: 'sales', title: 'Registrá y consultá Ventas', text: 'Cargá ventas, consultá artículos y revisá el estado de pago de cada operación.', target: '#viewSales' },
  { view: 'deliveries', title: 'Organizá las Entregas', text: 'Seguí qué artículos están por entregar y cuáles ya fueron retirados.', target: '#viewDeliveries' },
  { view: 'notes', title: 'No pierdas nada de vista', text: 'Usá Notas para guardar recordatorios, pendientes e información importante.', target: '#viewNotes' },
  { view: 'catalog', title: 'Tu catálogo de Prendas', text: 'Consultá y administrá las prendas vinculadas a tu actividad.', target: '#viewCatalog' },
  { view: 'settings', title: 'Adaptá FeritApp a tu forma de trabajar', text: 'Desde Configuración podés ajustar tu perfil, apariencia, notificaciones y accesos.', target: '#viewSettings' }
];

const helpTopics = [
  { keys: ['venta', 'vender', 'registrar', 'cargar'], answer: 'Para registrar una operación, entrá en Ventas y tocá el botón +. Completá el cliente, los artículos y el estado del pago; después guardá la venta.', view: 'sales', action: 'Ir a Ventas' },
  { keys: ['entrega', 'retirar', 'retiro'], answer: 'En Entregas podés revisar los artículos pendientes de retiro y marcar cuándo se entregaron.', view: 'deliveries', action: 'Ir a Entregas' },
  { keys: ['nota', 'recordatorio', 'pendiente'], answer: 'En Notas podés crear recordatorios y organizar información importante. También podés asignar etiquetas y fechas cuando corresponda.', view: 'notes', action: 'Ir a Notas' },
  { keys: ['prenda', 'catalogo', 'catálogo', 'publicar'], answer: 'En Prendas encontrás el catálogo y las herramientas relacionadas con la publicación y administración de artículos.', view: 'catalog', action: 'Ir a Prendas' },
  { keys: ['configuracion', 'configuración', 'personalizar', 'apariencia', 'tema'], answer: 'En Configuración podés personalizar los accesos, tu perfil, la apariencia y otras preferencias de FeritApp.', view: 'settings', action: 'Ir a Configuración' },
  { keys: ['cliente', 'clientes'], answer: 'Podés consultar la información de clientes desde Ventas y abrir el detalle de cada uno para revisar su actividad.', view: 'sales', action: 'Ir a Ventas' },
  { keys: ['inicio', 'resumen', 'semana'], answer: 'Inicio reúne el resumen semanal y las acciones que requieren tu atención.', view: 'dashboard', action: 'Ir a Inicio' }
];

function normalize(value) {
  return String(value || '').toLocaleLowerCase('es-AR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function initFeri() {
  const root = document.getElementById('appRoot');
  if (!root || document.getElementById('feriLauncher')) return;

  const launcher = document.createElement('button');
  launcher.id = 'feriLauncher';
  launcher.className = 'feri-launcher';
  launcher.type = 'button';
  launcher.setAttribute('aria-label', 'Abrir Feri, tu asistente');
  launcher.innerHTML = '<span class="feri-launcher-mark" aria-hidden="true">f</span><span>Feri</span>';

  const panel = document.createElement('section');
  panel.id = 'feriPanel';
  panel.className = 'feri-panel';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Asistente Feri');
  panel.innerHTML = `
    <header class="feri-panel-header">
      <div class="feri-avatar" aria-hidden="true">f</div>
      <div class="feri-heading"><strong>Hola, soy Feri</strong><small>Tu asistente de FeritApp</small></div>
      <button class="feri-close" type="button" aria-label="Cerrar Feri">×</button>
    </header>
    <div class="feri-messages" id="feriMessages" aria-live="polite">
      <article class="feri-message feri-message-assistant">¡Hola! Puedo ayudarte a conocer FeritApp y encontrar lo que necesitás. ¿Por dónde empezamos?</article>
    </div>
    <div class="feri-suggestions" id="feriSuggestions">
      <button type="button" data-prompt="Quiero conocer FeritApp">Conocer FeritApp</button>
      <button type="button" data-prompt="¿Cómo registro una venta?">Registrar una venta</button>
      <button type="button" data-prompt="¿Dónde veo las entregas?">Ver entregas</button>
    </div>
    <form class="feri-composer" id="feriForm">
      <label class="feri-sr-only" for="feriInput">Escribile a Feri</label>
      <input id="feriInput" type="text" maxlength="300" placeholder="Preguntale a Feri…" autocomplete="off">
      <button type="submit" aria-label="Enviar mensaje">Enviar</button>
    </form>
    <p class="feri-disclaimer">Ayuda inicial de FeritApp. Las consultas sobre datos del negocio todavía no están habilitadas.</p>`;

  const tour = document.createElement('div');
  tour.id = 'feriTour';
  tour.className = 'feri-tour';
  tour.hidden = true;
  tour.innerHTML = `
    <div class="feri-tour-backdrop"></div>
    <section class="feri-tour-card" role="dialog" aria-modal="true" aria-labelledby="feriTourTitle">
      <div class="feri-tour-top"><span class="feri-tour-kicker">RECORRIDO GUIADO</span><button type="button" class="feri-tour-close" aria-label="Cerrar recorrido">×</button></div>
      <div class="feri-tour-progress" id="feriTourProgress"></div>
      <h2 id="feriTourTitle"></h2><p id="feriTourText"></p>
      <div class="feri-tour-actions"><button type="button" class="feri-tour-skip">Salir</button><div><button type="button" class="feri-tour-back" disabled>Atrás</button><button type="button" class="feri-tour-next">Siguiente</button></div></div>
    </section>`;

  root.append(launcher, panel, tour);

  const messages = panel.querySelector('#feriMessages');
  const input = panel.querySelector('#feriInput');
  let tourIndex = 0;
  let tourActive = false;
  let highlighted = null;

  function navigate(view) {
    window.dispatchEvent(new CustomEvent('feritapp:navigate', { detail: { view } }));
  }

  function addMessage(text, kind = 'assistant', action = null) {
    const article = document.createElement('article');
    article.className = 'feri-message feri-message-' + kind;
    article.textContent = text;
    if (action) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'feri-inline-action';
      button.textContent = action.label;
      button.addEventListener('click', () => { navigate(action.view); panel.hidden = true; launcher.focus(); });
      article.append(button);
    }
    messages.append(article);
    messages.scrollTop = messages.scrollHeight;
  }

  function startTour() {
    panel.hidden = true;
    tourIndex = 0;
    tourActive = true;
    tour.hidden = false;
    renderTourStep();
  }

  function renderTourStep() {
    const step = tourSteps[tourIndex];
    if (!step) return endTour();
    navigate(step.view);
    if (highlighted) highlighted.classList.remove('feri-tour-highlight');
    highlighted = document.querySelector(step.target);
    if (highlighted) {
      highlighted.classList.add('feri-tour-highlight');
      highlighted.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    tour.querySelector('#feriTourTitle').textContent = step.title;
    tour.querySelector('#feriTourText').textContent = step.text;
    tour.querySelector('#feriTourProgress').textContent = `Paso ${tourIndex + 1} de ${tourSteps.length}`;
    tour.querySelector('.feri-tour-back').disabled = tourIndex === 0;
    tour.querySelector('.feri-tour-next').textContent = tourIndex === tourSteps.length - 1 ? 'Finalizar' : 'Siguiente';
  }

  function endTour() {
    tour.hidden = true;
    tourActive = false;
    if (highlighted) highlighted.classList.remove('feri-tour-highlight');
    highlighted = null;
    launcher.focus();
  }

  function respond(raw) {
    const question = normalize(raw);
    addMessage(raw, 'user');
    if (question.includes('recorrido') || question.includes('tour') || question.includes('conocer') || question.includes('por donde') || question.includes('por dónde')) {
      addMessage('¡Vamos! Te acompaño por las secciones principales y te cuento para qué sirve cada una.');
      startTour();
      return;
    }
    const topic = helpTopics.find(item => item.keys.some(key => question.includes(normalize(key))));
    if (topic) {
      addMessage(topic.answer, 'assistant', { label: topic.action, view: topic.view });
      return;
    }
    addMessage('Todavía estoy aprendiendo. Por ahora puedo guiarte por Inicio, Ventas, Entregas, Notas, Prendas y Configuración. También puedo iniciar un recorrido completo. Las consultas sobre cifras y datos reales del negocio llegarán en una próxima etapa.');
  }

  launcher.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden) input.focus();
  });
  panel.querySelector('.feri-close').addEventListener('click', () => { panel.hidden = true; launcher.focus(); });
  panel.querySelectorAll('[data-prompt]').forEach(button => button.addEventListener('click', () => respond(button.dataset.prompt)));
  panel.querySelector('#feriForm').addEventListener('submit', event => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value) return;
    input.value = '';
    respond(value);
  });
  tour.querySelector('.feri-tour-back').addEventListener('click', () => {
    if (tourIndex > 0) { tourIndex -= 1; renderTourStep(); }
  });
  tour.querySelector('.feri-tour-next').addEventListener('click', () => {
    if (tourIndex >= tourSteps.length - 1) endTour();
    else { tourIndex += 1; renderTourStep(); }
  });
  tour.querySelectorAll('.feri-tour-close, .feri-tour-skip, .feri-tour-backdrop').forEach(el => el.addEventListener('click', endTour));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (tourActive) endTour();
      else if (!panel.hidden) { panel.hidden = true; launcher.focus(); }
    }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initFeri, { once: true });
else initFeri();
