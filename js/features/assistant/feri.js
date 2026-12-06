const tourSteps = [
  { view:'dashboard', title:'Tu punto de partida: Inicio', text:'Este resumen te ayuda a empezar el día: revisá la actividad y detectá qué necesita atención.', target:'#currentTicket' },
  { view:'dashboard', title:'Lo que requiere tu atención', text:'Acá aparecen accesos a pendientes importantes. Usalos para ir directamente a lo que necesita seguimiento.', target:'#dashboardTasks' },
  { view:'dashboard', title:'Resumen semanal', text:'Abrí esta tarjeta para consultar el resumen de ventas de la semana anterior.', target:'#weeklySummaryToggle' },
  { view:'dashboard', title:'Historial y análisis', text:'Estas tarjetas se despliegan cuando necesitás consultar semanas anteriores, categorías y comparar períodos.', target:'.dashboard-history-section' },
  { view:'sales', title:'Tus ventas', text:'Las tarjetas superiores resumen clientes, ventas de la semana y dinero por cobrar.', target:'.management-stat-grid' },
  { view:'sales', title:'Buscá una operación', text:'Escribí el nombre de un cliente o artículo para encontrarlo rápidamente.', target:'#managementSearch' },
  { view:'sales', title:'Filtrá por estado de pago', text:'Usá Todos, Pendiente de Pago o Abonado para acotar el listado.', target:'#managementFilters' },
  { view:'sales', title:'Consultá el detalle', text:'El listado muestra las ventas y sus artículos. Para crear o editar una operación, usá las acciones de la propia sección.', target:'#currentWeekTable' },
  { view:'deliveries', title:'Seguimiento de entregas', text:'Esta lista reúne los artículos que requieren seguimiento de entrega. Revisá cada tarjeta para consultar su información y estado.', target:'#deliveriesList' },
  { view:'notes', title:'Creá una nota', text:'Usá Nueva nota para guardar información que quieras recordar. Podés asociarla opcionalmente a un cliente.', target:'#newNoteBtn' },
  { view:'notes', title:'Encontrá una nota', text:'Buscá por texto y usá los filtros de tipo e importancia para ordenar lo que guardaste.', target:'#notesSearch' },
  { view:'notes', title:'Tus notas guardadas', text:'En esta lista consultás las notas y podés volver a abrirlas para revisar o editar sus detalles.', target:'#notesList' },
  { view:'catalog', title:'Creá una prenda', text:'Nueva prenda permite incorporar un artículo al inventario y completar sus datos.', target:'#catalogNewItemBtn' },
  { view:'catalog', title:'Organizá tu inventario', text:'Cambiá entre Publicador, Stock y Archivadas según la tarea que quieras realizar.', target:'.catalog-tabs' },
  { view:'catalog', title:'Consultá tus prendas', text:'En Stock encontrás las prendas guardadas. Abrí cada una para consultar sus datos y acciones disponibles.', target:'#catalogItems' },
  { view:'settings', title:'Personalizá FeritApp', text:'Desde Personalización elegís los accesos que aparecen en tu navegación.', target:'[data-settings="personalization"]' },
  { view:'settings', title:'Cuenta y experiencia', text:'Mi Perfil, Apariencia y Notificaciones agrupan tus preferencias personales y avisos.', target:'.settings-menu-list' },
  { view:'settings', title:'Ventas, comprobantes y datos', text:'Configurá tu semana, el mensaje de los comprobantes y la copia de seguridad. La Zona crítica contiene acciones permanentes: revisalas con cuidado.', target:'.settings-group-label:last-of-type' }
];

const helpTopics = [
  { keys:['venta','vender','registrar','cargar'], answer:'En Ventas podés consultar tus operaciones, buscar por cliente o artículo y filtrar por estado de pago. Para registrar una nueva venta, usá el botón + fijo en la navegación; completá comprador, artículos, precio y estado del pago, y después guardá.', view:'sales', action:'Ir a Ventas' },
  { keys:['entrega','retirar','retiro'], answer:'En Entregas revisás los artículos pendientes y su estado. Abrí cada elemento para consultar sus datos y usar las acciones disponibles para actualizar el seguimiento.', view:'deliveries', action:'Ir a Entregas' },
  { keys:['nota','recordatorio','pendiente'], answer:'En Notas tocá Nueva nota. Escribí el contenido y, si querés, vinculala con un cliente, elegí un tipo y una importancia. También podés activar un recordatorio con fecha y hora. Guardá la nota para que aparezca en tu lista.', view:'notes', action:'Ir a Notas' },
  { keys:['prenda','catalogo','catálogo','publicar','stock'], answer:'En Prendas podés trabajar con el Publicador, consultar el Stock y revisar las prendas Archivadas. Nueva prenda incorpora un artículo al inventario. En el Publicador preparás datos, medidas, fotos y una vista previa antes de compartir.', view:'catalog', action:'Ir a Prendas' },
  { keys:['configuracion','configuración','personalizar','apariencia','tema','notificacion','notificación'], answer:'Configuración está organizada por temas: Personalización define tus accesos; Mi Perfil administra los datos de la tienda y la cuenta; Apariencia cambia tema y tamaño de letra; Notificaciones ajusta avisos; también podés configurar la semana, comprobantes y copias de seguridad.', view:'settings', action:'Ir a Configuración' },
  { keys:['cliente','clientes'], answer:'En Ventas podés buscar clientes desde el campo de búsqueda. Para consultar su actividad, también podés abrir la sección Clientes desde el menú Más.', view:'sales', action:'Ir a Ventas' },
  { keys:['inicio','resumen','semana'], answer:'Inicio reúne la actividad actual, las tareas que requieren atención y tarjetas desplegables con el resumen, historial y comparación de ventas.', view:'dashboard', action:'Ir a Inicio' },
  { keys:['recorrido','tour','conocer','por donde','por dónde'], answer:'Te acompaño por las secciones y sus controles principales. En cada paso te indico qué hace el elemento resaltado.', tour:true }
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
      <article class="feri-message feri-message-assistant">¡Hola! Puedo explicarte cómo usar FeritApp y acompañarte paso a paso. ¿Qué necesitás hacer?</article>
    </div>
    <div class="feri-suggestions" id="feriSuggestions">
      <button type="button" data-prompt="Quiero conocer FeritApp">Conocer FeritApp</button>
      <button type="button" data-prompt="¿Cómo registro una venta?">Registrar una venta</button>
      <button type="button" data-prompt="¿Cómo creo una nota?">Crear una nota</button>
    </div>
    <form class="feri-composer" id="feriForm">
      <label class="feri-sr-only" for="feriInput">Escribile a Feri</label>
      <input id="feriInput" type="text" maxlength="300" placeholder="Preguntale a Feri…" autocomplete="off">
      <button type="submit" aria-label="Enviar mensaje">Enviar</button>
    </form>
    <p class="feri-disclaimer">Ayuda guiada. Las consultas sobre datos reales del negocio todavía no están habilitadas.</p>`;

  const tour = document.createElement('div');
  tour.id = 'feriTour';
  tour.className = 'feri-tour';
  tour.hidden = true;
  tour.innerHTML = `
    <div class="feri-tour-backdrop"></div>
    <section class="feri-tour-card" role="dialog" aria-modal="false" aria-labelledby="feriTourTitle">
      <div class="feri-tour-top"><span class="feri-tour-kicker">APRENDÉ A USAR FERITAPP</span><button type="button" class="feri-tour-close" aria-label="Cerrar recorrido">×</button></div>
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
    const reveal = () => {
      const section = document.querySelector(step.target);
      highlighted = section && section.getClientRects().length ? section : document.querySelector('#view' + step.view.charAt(0).toUpperCase() + step.view.slice(1));
      if (highlighted) {
        highlighted.classList.add('feri-tour-highlight');
        highlighted.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
      }
      tour.querySelector('#feriTourTitle').textContent = step.title;
      tour.querySelector('#feriTourText').textContent = step.text;
      tour.querySelector('#feriTourProgress').textContent = `Paso ${tourIndex + 1} de ${tourSteps.length}`;
      tour.querySelector('.feri-tour-back').disabled = tourIndex === 0;
      tour.querySelector('.feri-tour-next').textContent = tourIndex === tourSteps.length - 1 ? 'Finalizar' : 'Siguiente';
      positionTourCard();
    };
    window.setTimeout(reveal, 90);
  }

  function positionTourCard() {
    const card = tour.querySelector('.feri-tour-card');
    if (!card || !highlighted) return;
    if (window.innerWidth > 600) {
      card.classList.remove('feri-tour-card-top');
      card.style.top = '';
      card.style.bottom = '';
      return;
    }
    const rect = highlighted.getBoundingClientRect();
    // Keep the highlighted control unobstructed: targets in the upper half
    // get the compact explanation above; lower targets get it below.
    const placeAbove = rect.top < window.innerHeight * 0.5;
    card.classList.toggle('feri-tour-card-top', placeAbove);
    card.style.top = placeAbove ? '8px' : '';
    card.style.bottom = placeAbove ? 'auto' : 'calc(88px + env(safe-area-inset-bottom))';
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
    const topic = helpTopics.find(item => item.keys.some(key => question.includes(normalize(key))));
    if (topic?.tour) {
      addMessage(topic.answer);
      startTour();
      return;
    }
    if (topic) {
      addMessage(topic.answer, 'assistant', { label: topic.action, view: topic.view });
      return;
    }
    addMessage('Puedo explicarte Inicio, Ventas, Entregas, Notas, Prendas y Configuración, o guiarte por sus controles paso a paso. Las consultas sobre cifras y datos reales del negocio llegarán en una próxima etapa.');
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
  window.addEventListener('resize', positionTourCard);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (tourActive) endTour();
      else if (!panel.hidden) { panel.hidden = true; launcher.focus(); }
    }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initFeri, { once: true });
else initFeri();
