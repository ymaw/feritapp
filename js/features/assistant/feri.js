const tourGuides = {
  dashboard:{view:'dashboard',title:'Conocé Inicio',demoScenario:{id:'dashboard-empty',when:'no-live-records',persistence:'none'},steps:[
    {title:'Tu resumen semanal',text:'Esta tarjeta reúne los números principales de la semana: ventas, cobros, pendientes y artículos.',target:'#currentTicket',fallbackTarget:'#viewDashboard',emptyStateText:'Todavía no hay actividad semanal para resumir. Cuando registres ventas, este espacio mostrará los importes y pendientes de la semana.',mode:'card'},
    {title:'Lo que requiere atención',text:'Acá aparecen avisos y accesos a tareas pendientes para ir directamente a lo que necesita seguimiento.',target:'#dashboardTasks',fallbackTarget:'#viewDashboard',emptyStateText:'No hay tareas pendientes para mostrar en este momento. Cuando haya algo que requiera atención, aparecerá en esta sección.',mode:'card'},
    {title:'Más información',text:'Las tarjetas desplegables permiten consultar el historial y comparar períodos.',target:'.dashboard-history-section',fallbackTarget:'#viewDashboard',emptyStateText:'El historial se completa a medida que registrás actividad. Por ahora podés continuar con el recorrido de Inicio.',mode:'card'}
  ]},
  sales:{view:'sales',title:'Aprendé a usar Ventas',demoScenario:{id:'sales-empty',when:'no-live-records',persistence:'none'},steps:[
    {title:'Resumen de ventas',text:'Las tarjetas superiores resumen la actividad y los importes.',target:'.management-stat-grid',fallbackTarget:'#viewSales',emptyStateText:'Todavía no hay ventas para resumir. Cuando registres operaciones, acá vas a ver las tarjetas con sus importes y estados.',mode:'group'},
    {title:'Buscá y filtrá',text:'Buscá por cliente o artículo y combiná los filtros para encontrar una operación.',target:'#managementSearch',fallbackTarget:'#viewSales',emptyStateText:'La búsqueda está disponible en Ventas. Cuando tengas operaciones registradas, vas a poder encontrarlas por cliente o artículo.',mode:'card'},
    {title:'Revisá una operación',text:'En el listado consultás los artículos y las acciones disponibles para gestionar la venta.',target:'#currentWeekTable',fallbackTarget:'#viewSales',emptyWhenSelector:'.sales-client-groups',emptyStateText:'Todavía no hay operaciones en el listado de esta semana. Las ventas que registres aparecerán acá para que puedas revisarlas.',mode:'group'}
  ]},
  deliveries:{view:'deliveries',title:'Aprendé a usar Entregas',demoScenario:{id:'deliveries-empty-overview',when:'no-live-records',persistence:'none'},steps:[
    {title:'Tu lista de entregas',text:'Acá encontrás los artículos que necesitan seguimiento. Revisá los datos de cada tarjeta.',target:'#deliveriesList',emptyWhenSelector:'.delivery-client-card',emptyStateText:'Todavía no hay entregas para mostrar. Cuando registres ventas con artículos pendientes, los clientes y sus entregas aparecerán en esta lista.',mode:'group'},
    {title:'Abrí una entrega',text:'Entrá en una tarjeta para consultar la información de la prenda y las acciones disponibles.',target:'#deliveriesList',emptyWhenSelector:'.delivery-client-card',emptyStateText:'Cuando haya entregas pendientes, cada cliente aparecerá en una tarjeta. Desde allí vas a poder consultar sus artículos y el seguimiento.',mode:'group'}
  ]},
  notes:{view:'notes',title:'Aprendé a usar Notas',demoScenario:{id:'notes-empty',when:'no-live-records',persistence:'none'},steps:[
    {title:'Creá una nota',text:'Usá Nueva nota. Podés agregar un cliente, tipo, importancia y recordatorio.',target:'#newNoteBtn',fallbackTarget:'#viewNotes',emptyStateText:'Todavía no hay notas. Podés crear la primera con el botón Nueva nota cuando termines este recorrido.',mode:'card'},
    {title:'Buscá y organizá',text:'Buscá por texto y aplicá filtros para encontrar una nota rápidamente.',target:'#notesSearch',fallbackTarget:'#viewNotes',emptyStateText:'La búsqueda te permitirá encontrar notas por su contenido cuando ya tengas notas guardadas.',mode:'card'},
    {title:'Consultá tus notas',text:'En esta lista podés abrir las notas guardadas para revisar o editar sus detalles.',target:'#notesList',fallbackTarget:'#viewNotes',emptyWhenSelector:'.note-card',emptyStateText:'Tu lista todavía está vacía. Las notas que guardes aparecerán acá para que puedas consultarlas y editarlas.',mode:'group'}
  ]},
  catalog:{view:'catalog',title:'Aprendé a usar Prendas',demoScenario:{id:'catalog-empty',when:'no-live-records',persistence:'none'},steps:[
    {title:'Incorporá una prenda',text:'Desde Nueva prenda podés cargar un artículo y completar sus datos.',target:'#catalogNewItemBtn',fallbackTarget:'#viewCatalog',emptyStateText:'Todavía no hay prendas cargadas. Desde Nueva prenda vas a poder incorporar la primera al inventario.',mode:'card'},
    {title:'Elegí dónde trabajar',text:'Publicador, Stock y Archivadas separan las distintas etapas del trabajo con prendas.',target:'.catalog-tabs',fallbackTarget:'#viewCatalog',emptyStateText:'Las pestañas separan Publicador, Stock y Archivadas. Podés recorrerlas aunque todavía no tengas prendas cargadas.',mode:'group'},
    {title:'Revisá el inventario',text:'En Stock encontrás tus prendas. Abrí una tarjeta para consultar detalles y acciones.',target:'#catalogItems',fallbackTarget:'#viewCatalog',emptyWhenSelector:'.catalog-item-card',emptyStateText:'El Stock todavía está vacío. Las prendas que guardes aparecerán acá para consultar sus fotos, medidas y acciones.',mode:'group'}
  ]},
  settings:{view:'settings',title:'Aprendé a usar Configuración',demoScenario:{id:'settings-empty',when:'no-live-records',persistence:'none'},steps:[
    {title:'Personalizá tus accesos',text:'Elegí qué secciones querés tener a mano en la navegación. Podés adaptar los accesos a tu forma de trabajar.',target:'[data-settings="personalization"]',mode:'card'},
    {title:'Revisá tu perfil',text:'Mi Perfil reúne los datos de tu cuenta y de tu tienda. Revisalos para mantener actualizada la información del negocio.',target:'[data-settings="profile"]',mode:'card'},
    {title:'Elegí cómo ver FeritApp',text:'En Apariencia podés cambiar el tema visual y ajustar el tamaño de letra para leer con comodidad.',target:'[data-settings="appearance"]',mode:'card'},
    {title:'Configurá tus avisos',text:'En Notificaciones administrás los avisos disponibles para estar al tanto de la actividad.',target:'[data-settings="notifications"]',mode:'card'},
    {title:'Definí tu semana y comprobantes',text:'Ventas y Comprobantes permite configurar el inicio de semana y las preferencias de los comprobantes.',target:'[data-settings="week"]',mode:'card'},
    {title:'Protegé tus datos',text:'En Datos y Seguridad encontrás las copias de seguridad. La Zona crítica contiene acciones permanentes: revisalas con especial cuidado.',target:'[data-settings="backup"]',mode:'card'}
  ]}
}

const workflowGuides = {
  catalogCreate:{view:'catalog',title:'Cómo preparar una prenda',demoScenario:{id:'catalog-create-demo',when:'missing-target',persistence:'none'},steps:[
    {title:'Abrí el Publicador',text:'Desde Nueva prenda entrás al espacio donde cargás los datos y preparás la publicación. Feri lo abrirá para mostrarte el formulario.',target:'#catalogNewItemBtn',mode:'card',nextAction:'openPublisher'},
    {title:'Elegí la categoría',text:'Seleccioná la categoría para que FeritApp muestre los campos y medidas que corresponden a esa prenda.',target:'#publisherCategory',fallbackTarget:'#viewPublisher',emptyStateText:'Este selector permite elegir la categoría de la prenda. El formulario ya está abierto; podés continuar para conocer los demás campos.',mode:'card'},
    {title:'Completá los datos',text:'Indicá el artículo, marca, talle y precio. Los datos se usan para armar la ficha y el texto de publicación.',target:'#publisherGarmentName',mode:'card'},
    {title:'Agregá medidas',text:'Abrí Medidas de la prenda y completá únicamente las que correspondan. Podés dejar vacías las que no tengas.',target:'#publisherMeasurementsDisclosure',mode:'card'},
    {title:'Sumá fotografías',text:'Podés elegir varias imágenes o tomar fotos. Revisá la galería y el orden antes de compartir.',target:'#publisherPhoto',mode:'card'},
    {title:'Revisá la publicación',text:'La vista previa y el texto para Facebook te permiten corregir el contenido. Compartir publica o abre las opciones del dispositivo; no lo presiones durante este tutorial.',target:'#publisherPostText',mode:'card'}
  ]},
  salesCreate:{view:'sales',title:'Cómo registrar una venta',demoScenario:{id:'sales-create-demo',when:'missing-target',persistence:'none'},steps:[
    {title:'Abrí Nueva venta',text:'Usá el botón + de la navegación para abrir el formulario. Feri lo abrirá para mostrarte sus partes.',target:'#openSheet',mode:'card',nextAction:'openSaleSheet'},
    {title:'Identificá al comprador',text:'Escribí el nombre del cliente. Si ya existe, FeritApp puede ayudarte a reconocerlo mientras escribís.',target:'#fCliente',mode:'card'},
    {title:'Cargá los artículos',text:'En esta zona agregás cada artículo y su precio. El total se actualiza automáticamente; podés sumar más de un artículo.',target:'#itemRowsContainer',mode:'group'},
    {title:'Definí el estado del pago',text:'Elegí si la venta está Pagada o Pendiente. Esta opción se aplica a todos los artículos de la venta.',target:'.sheet .field:has(.pago-opt)',mode:'card'},
    {title:'Indicá quién retira',text:'Elegí si retira el mismo cliente u otra persona. Si seleccionás otra persona, aparece un campo para indicar su nombre.',target:'.sheet .field:has(.retira-opt)',mode:'card'},
    {title:'Revisá antes de guardar',text:'Comprobá el total y los datos. Guardar venta registra la operación; no lo presiones durante este tutorial.',target:'#saveBtn',mode:'card'}
  ]},
  deliveriesTrack:{view:'deliveries',title:'Cómo hacer seguimiento de entregas',demoScenario:{id:'deliveries-empty',when:'no-live-records',persistence:'none'},steps:[
    {title:'Revisá las entregas visibles',text:'Esta lista reúne los clientes con artículos pendientes o entregas que todavía están dentro del período visible. Si está vacía, significa que no hay entregas para mostrar en este momento.',target:'#deliveriesList',emptyWhenSelector:'.delivery-client-card',emptyStateText:'No hay entregas reales para mostrar ahora. Cuando registres ventas con artículos pendientes, vas a ver aquí los clientes que requieren seguimiento.',mode:'group'},
    {title:'Consultá el detalle de un cliente',text:'Cada tarjeta agrupa sus artículos y los organiza por semana. Abrí una tarjeta para revisar qué artículos corresponden a cada período.',target:'.delivery-client-card',fallbackTarget:'#deliveriesList',emptyStateText:'Todavía no hay entregas reales para mostrar. En este recorrido te explicamos cómo se organiza cada cliente y sus semanas. En una próxima etapa aparecerá aquí un ejemplo ficticio, temporal y claramente identificado.',mode:'card'},
    {title:'Identificá el estado de entrega',text:'El indicador muestra si los artículos están Por Entregar o Entregados. La acción para cambiar el estado actualiza el seguimiento; durante este tutorial no la presiones.',target:'[data-set-delivery-client]',fallbackTarget:'#deliveriesList',emptyStateText:'Sin entregas registradas todavía no hay un estado real que mostrar. Más adelante este paso usará un ejemplo temporal de estado, sin modificar tus ventas.',mode:'card'}
  ]},
  notesCreate:{view:'notes',title:'Cómo crear una nota',demoScenario:{id:'notes-create-demo',when:'missing-target',persistence:'none'},steps:[
    {title:'Abrí el editor',text:'Tocá Nueva nota para desplegar el formulario. Feri lo abrirá para mostrarte los campos.',target:'#newNoteBtn',mode:'card',nextAction:'openNoteEditor'},
    {title:'Escribí lo que necesitás recordar',text:'Este es el contenido principal de la nota. Podés anotar una tarea, un dato o algo que no quieras olvidar.',target:'#noteContent',mode:'card'},
    {title:'Vinculá y clasificá',text:'Opcionalmente asociá un cliente y elegí un tipo y una importancia para organizar tus notas.',target:'.notes-label-grid',mode:'group'},
    {title:'Agregá un recordatorio',text:'Si necesitás fecha y hora, activá esta opción y completá los campos que aparecen.',target:'.notes-reminder-row',mode:'card'},
    {title:'Guardá cuando esté lista',text:'Revisá el contenido y los datos. Guardar nota crea el registro; no lo presiones durante este tutorial.',target:'#saveNoteBtn',mode:'card'}
  ]}
}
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

  const feriMascot = '<svg class="feri-mascot" viewBox="0 0 64 54" role="img" aria-label="Gatito Feri" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="feriFur" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#AAB5BC"/><stop offset="1" stop-color="#687985"/></linearGradient><linearGradient id="feriCream" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#FFF9F0"/><stop offset="1" stop-color="#EADFD2"/></linearGradient></defs><path d="M7 31c0-5 4-9 10-11l-1-14c0-2 2-3 3-1l9 10c4-1 8-1 12 1L51 6c2-2 4-1 3 2l-2 14c6 4 8 11 5 17-3 6-10 9-19 8l-6 5c-2 2-5 1-6-1l-3-5C14 46 7 41 7 31Z" fill="url(#feriCream)" stroke="#FFF" stroke-width="3" stroke-linejoin="round"/><path d="M9 29c-1-8 3-14 10-17L17 5l10 11c5-2 10-1 14 1L52 7l-2 16c5 4 7 10 4 16-3 6-10 8-17 6l-7-3-8 3c-7-1-12-6-13-13Z" fill="url(#feriFur)" stroke="#344653" stroke-width="1.3" stroke-linejoin="round"/><path d="m19 8 7 9-7 3-1-12Zm31 1-8 9 7 3 1-12Z" fill="#D99A91"/><path d="M23 20c2 3 3 5 3 8m4-12c1 3 1 5 1 7m5-6c-1 3-1 5-1 7" fill="none" stroke="#435461" stroke-width="2.2" stroke-linecap="round"/><path d="M13 31c3-4 8-5 12-2 2 2 2 5 0 8-4 4-10 3-13-1m24-7c4-3 9-2 12 2 2 4-1 8-5 9-5 1-9-2-9-6 0-1 1-3 2-4Z" fill="url(#feriCream)"/><ellipse cx="22" cy="29" rx="3.4" ry="4.1" fill="#253847"/><ellipse cx="40" cy="29" rx="3.4" ry="4.1" fill="#253847"/><circle cx="23" cy="28" r="1.1" fill="#FFF"/><circle cx="41" cy="28" r="1.1" fill="#FFF"/><path d="m29 34 3-1 3 1-3 2-3-2Z" fill="#D98282" stroke="#8E5B61" stroke-width=".7"/><path d="M32 36v2m-2 0-5 1m9-1 5 1" fill="none" stroke="#56636C" stroke-width=".8" stroke-linecap="round"/><path d="M9 35c-2 1-3 3-2 5 1 2 4 3 7 3h18c4 0 6-2 6-4 0-2-2-3-4-3H17c-3 0-5-1-8-1Z" fill="#FFF8EF" stroke="#D8CBBE" stroke-width=".8"/><path d="M39 43c4 1 9 0 13-2 2-1 4 0 4 2 0 2-3 4-7 4H38" fill="none" stroke="#D8CBBE" stroke-width="1.1" stroke-linecap="round"/><path d="M16 34 5 32m12 6L5 39m40-5 12-3m-12 7 12 1" fill="none" stroke="#FFF9F0" stroke-width=".9" stroke-linecap="round"/></svg>';
  const launcher = document.createElement('button');
  launcher.id = 'feriLauncher';
  launcher.className = 'feri-launcher';
  launcher.type = 'button';
  launcher.setAttribute('aria-label', 'Abrir Feri, tu asistente');
  launcher.innerHTML = '<span class="feri-launcher-mark" aria-hidden="true">' + feriMascot + '</span><span>Feri</span>';

  const panel = document.createElement('section');
  panel.id = 'feriPanel';
  panel.className = 'feri-panel';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Asistente Feri');
  panel.innerHTML = `
    <header class="feri-panel-header">
      <div class="feri-avatar" aria-hidden="true">${feriMascot}</div>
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
      <div class="feri-tour-actions"><button type="button" class="feri-tour-skip">Salir</button><div><button type="button" class="feri-tour-back" disabled aria-label="Paso anterior" title="Paso anterior">←</button><button type="button" class="feri-tour-next" aria-label="Paso siguiente" title="Paso siguiente">→</button></div></div>
    </section>`;

  root.append(launcher, panel, tour);

  const messages = panel.querySelector('#feriMessages');
  const input = panel.querySelector('#feriInput');
  let tourIndex = 0;
  let activeTour = tourGuides.dashboard;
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

  function startTour(view = "dashboard") {
    activeTour = tourGuides[view] || workflowGuides[view] || tourGuides.dashboard;
    panel.hidden = true;
    tourIndex = 0;
    tourActive = true;
    tour.hidden = false;
    renderTourStep();
  }

  function renderTourStep() {
    const step = activeTour.steps[tourIndex];
    if (!step) return endTour();
    navigate(activeTour.view);
    if (highlighted) highlighted.classList.remove('feri-tour-highlight');
    const reveal = () => {
      const primaryTarget = document.querySelector(step.target);
      const primaryVisible = primaryTarget && primaryTarget.getClientRects().length;
      const fallbackTarget = !primaryVisible && step.fallbackTarget ? document.querySelector(step.fallbackTarget) : null;
      const fallbackVisible = fallbackTarget && fallbackTarget.getClientRects().length;
      const emptyByContent = !!(primaryVisible && step.emptyWhenSelector && step.emptyStateText && !primaryTarget.querySelector(step.emptyWhenSelector));
      const usingEmptyState = !!((fallbackVisible || emptyByContent) && step.emptyStateText);
      const section = primaryVisible ? primaryTarget : (fallbackVisible ? fallbackTarget : null);
      highlighted = section || null;
      if (highlighted && step.mode === 'card' && !usingEmptyState) {
        const card = highlighted.closest('.card,.dashboard-card,.summary-card,.stat-card,.management-stat-card,.note-card,.catalog-item-card,.delivery-card,article');
        if (card && card.getClientRects().length) highlighted = card;
      }
      if (highlighted) {
        highlighted.classList.add('feri-tour-highlight');
        highlighted.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
      }
      tour.querySelector('#feriTourTitle').textContent = step.title;
      tour.querySelector('#feriTourText').textContent = usingEmptyState ? step.emptyStateText : (highlighted ? step.text : step.text + ' (No se encontró este elemento en esta vista; podés continuar.)');
      tour.querySelector('#feriTourProgress').textContent = `${activeTour.title} · ${tourIndex + 1}/${activeTour.steps.length}`;
      tour.querySelector('.feri-tour-back').disabled = tourIndex === 0;
      tour.querySelector('.feri-tour-next').textContent = tourIndex === activeTour.steps.length - 1 ? '✓' : '→';
      tour.querySelector('.feri-tour-next').setAttribute('aria-label', tourIndex === activeTour.steps.length - 1 ? 'Finalizar recorrido' : 'Paso siguiente');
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
      addMessage('Elegí una sección para hacer un recorrido breve:');
      const choices = document.createElement('div');
      choices.className = 'feri-tour-choices';
      const labels = {dashboard:'Inicio',sales:'Ventas',deliveries:'Entregas',notes:'Notas',catalog:'Prendas',settings:'Configuración'};
      ['dashboard','sales','deliveries','notes','catalog','settings'].forEach((view) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = labels[view];
        button.addEventListener('click', () => startTour(view));
        choices.append(button);
      });
      messages.append(choices);
      messages.scrollTop = messages.scrollHeight;
      return;
    }
    if (topic) {
      addMessage(topic.answer, 'assistant', { label: topic.action, view: topic.view });
      if (topic.view === 'sales' && /venta|registr|vender/.test(question)) {
        const action = document.createElement('button'); action.type = 'button'; action.className = 'feri-inline-action';
        action.textContent = 'Aprender a registrar una venta';
        action.addEventListener('click', () => startTour('salesCreate')); messages.append(action);
      } else if (topic.view === 'deliveries') {
        const action = document.createElement('button'); action.type = 'button'; action.className = 'feri-inline-action';
        action.textContent = 'Aprender a hacer seguimiento de entregas';
        action.addEventListener('click', () => startTour('deliveriesTrack')); messages.append(action);
      } else if (topic.view === 'notes') {
        const action = document.createElement('button'); action.type = 'button'; action.className = 'feri-inline-action';
        action.textContent = 'Aprender a crear una nota';
        action.addEventListener('click', () => startTour('notesCreate')); messages.append(action);
      } else if (topic.view === 'catalog') {
        const action = document.createElement('button'); action.type = 'button'; action.className = 'feri-inline-action';
        action.textContent = 'Aprender a preparar una prenda';
        action.addEventListener('click', () => startTour('catalogCreate')); messages.append(action);
      } else if (topic.view === 'settings') {
        const action = document.createElement('button'); action.type = 'button'; action.className = 'feri-inline-action';
        action.textContent = 'Recorrer Configuración';
        action.addEventListener('click', () => startTour('settings')); messages.append(action);
      }
      messages.scrollTop = messages.scrollHeight;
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
    const currentStep = activeTour.steps[tourIndex];
    if (currentStep?.nextAction === 'openSaleSheet') {
      const sheet = document.getElementById('sheet');
      if (!sheet?.classList.contains('open')) document.getElementById('openSheet')?.click();
    }
    if (currentStep?.nextAction === 'openNoteEditor') {
      const editor = document.getElementById('notesEditor');
      if (editor?.hidden) document.getElementById('newNoteBtn')?.click();
    }
    if (currentStep?.nextAction === 'openPublisher') {
      const publisher = document.getElementById('viewPublisher');
      if (publisher?.style.display === 'none' || publisher?.hidden) document.getElementById('catalogNewItemBtn')?.click();
    }
    if (tourIndex >= activeTour.steps.length - 1) endTour();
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
