import { canHandleBusinessQuestion, answerBusinessQuestion, canHandleCatalogQuestion, answerCatalogQuestion } from './feri-business-queries.js';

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
    {title:'Tu lista de entregas',text:'Acá encontrás los clientes con artículos pendientes. En este ejemplo ves cómo queda una tarjeta cuando todavía no tenés entregas reales.',target:'#deliveriesList',mode:'group'},
    {title:'Revisá el período y el artículo',text:'Cada cliente reúne sus entregas por semana. Al desplegar una semana podés consultar las prendas que tenés que entregar.',target:'.feri-demo-delivery-week',mode:'card'},
    {title:'Verificá el estado',text:'El estado Por Entregar indica que el artículo todavía está pendiente. Al completar la entrega, podés actualizarlo a Entregado.',target:'.feri-demo-delivery-status',mode:'card'}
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
  welcome:{view:'dashboard',title:'Tu primer recorrido por FeritApp',demoScenario:{id:'first-login-tour',when:'temporary-examples-only',persistence:'none'},steps:[
    {view:'dashboard',title:'Este es tu Inicio',text:'Acá vas a encontrar un resumen de la actividad de tu tienda y los temas que necesitan tu atención.',target:'#currentTicket',fallbackTarget:'#viewDashboard',mode:'card'},
    {view:'sales',title:'Tus ventas',text:'En Ventas consultás operaciones, clientes, artículos, cobros y lo que queda pendiente. El ejemplo está marcado como ficticio y solo existe durante este recorrido.',target:'#currentWeekTable',mode:'group'},
    {view:'deliveries',title:'Tus entregas',text:'En Entregas seguís qué artículos debe retirar cada cliente, organizados por semana. Este ejemplo también es temporal y no crea una venta ni una entrega real.',target:'#deliveriesList',mode:'group'},
    {view:'catalog',title:'Tus prendas',text:'En Prendas preparás publicaciones, administrás el Stock y consultás lo que archivaste.',target:'.catalog-tabs',fallbackTarget:'#viewCatalog',mode:'group'},
    {view:'notes',title:'Tus notas',text:'Usá Notas para guardar recordatorios, tareas e información importante de tus clientes.',target:'#notesList',fallbackTarget:'#viewNotes',mode:'group'},
    {view:'settings',title:'Configurá tu espacio',text:'Desde Configuración podés personalizar tu perfil, la apariencia, las notificaciones y las preferencias de tu tienda.',target:'[data-settings="profile"]',fallbackTarget:'#viewSettings',mode:'card'}
  ]},
  catalogCreate:{view:'catalog',title:'Cómo preparar una prenda',demoScenario:{id:'catalog-create-demo',when:'missing-target',persistence:'none'},steps:[
    {title:'Abrí el Publicador',text:'Desde Nueva prenda entrás al espacio donde cargás los datos y preparás la publicación. Feri lo abrirá para mostrarte el formulario.',target:'#catalogNewItemBtn',mode:'card',nextAction:'openPublisher'},
    {title:'Elegí la categoría',text:'Seleccioná la categoría para que FeritApp muestre los campos y medidas que corresponden a esa prenda.',target:'#publisherCategory',fallbackTarget:'#viewPublisher',emptyStateText:'Este selector permite elegir la categoría de la prenda. El formulario ya está abierto; podés continuar para conocer los demás campos.',mode:'card'},
    {title:'Completá los datos',text:'Indicá el artículo, marca, talle y precio. Los datos se usan para armar la ficha y el texto de publicación.',target:'#publisherGarmentName',mode:'card'},
    {title:'Agregá medidas',text:'Abrí Medidas de la prenda y completá únicamente las que correspondan. Podés dejar vacías las que no tengas.',target:'#publisherMeasurementsDisclosure',mode:'card'},
    {title:'Sumá fotografías',text:'Podés elegir varias imágenes o tomar fotos. Revisá la galería y el orden antes de compartir.',target:'#publisherPhoto',mode:'card'},
    {title:'Revisá la publicación',text:'La vista previa y el texto para Facebook te permiten corregir el contenido. Compartir publica o abre las opciones del dispositivo; no lo presiones durante este tutorial.',target:'#publisherPostText',mode:'card'}
  ]},
  salesCreate:{view:'sales',title:'Cómo registrar una venta',demoScenario:{id:'sales-create-demo',when:'isolated-example',persistence:'none'},steps:[
    {title:'Identificá al comprador',text:'Toda venta queda asociada a un cliente. En este ejemplo usamos una persona ficticia para mostrarte cómo aparece ese dato.',target:'.feri-demo-sale-client',mode:'card'},
    {title:'Agregá los artículos',text:'Cada artículo incluye su descripción y talle. Una venta puede reunir más de un artículo.',target:'.feri-demo-sale-item',mode:'card'},
    {title:'Definí el precio',text:'El precio de cada artículo se suma para calcular el total de la operación.',target:'.feri-demo-sale-price',mode:'card'},
    {title:'Indicá el estado del pago',text:'Elegí si la venta está Pagada o Pendiente. El estado permite distinguir lo cobrado de lo que falta cobrar.',target:'.feri-demo-sale-payment',mode:'card'},
    {title:'Definí quién retira',text:'Podés indicar si retira el mismo cliente u otra persona. Ese dato queda asociado a la operación.',target:'.feri-demo-sale-pickup',mode:'card'},
    {title:'Revisá el resultado',text:'Antes de guardar, verificás cliente, artículos, importe, pago y retiro. El total queda resumido al final. Este ejemplo es temporal: no se crea ninguna venta.',target:'.feri-demo-total',mode:'card'}
  ]},
  deliveriesTrack:{view:'deliveries',title:'Cómo hacer seguimiento de entregas',demoScenario:{id:'deliveries-demo',when:'isolated-example',persistence:'none'},steps:[
    {title:'Identificá al cliente',text:'Las entregas se agrupan por cliente para que puedas consultar todos sus artículos pendientes desde una misma tarjeta.',target:'.feri-demo-delivery-title',mode:'card'},
    {title:'Revisá el período',text:'Los artículos se organizan por semana para que puedas ubicar cuándo corresponde realizar cada entrega.',target:'.feri-demo-delivery-week',mode:'card'},
    {title:'Consultá el artículo',text:'Dentro de la tarjeta se muestra qué prenda debe entregarse, junto con sus datos principales.',target:'.feri-demo-delivery-item',mode:'card'},
    {title:'Verificá el estado',text:'El estado Por Entregar indica que el artículo todavía está pendiente. Cuando lo entregás, podés actualizarlo a Entregado.',target:'.feri-demo-delivery-status',mode:'card'},
    {title:'Conocé la acción',text:'Esta acción permite marcar la entrega como realizada. En el ejemplo está deshabilitada para evitar cualquier modificación: no hay una entrega real detrás de esta tarjeta.',target:'.feri-demo-delivery-action',mode:'card'}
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

  const feriMascot = '<svg class="feri-mascot" viewBox="0 0 96 88" role="img" aria-label="Gatito Feri" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="feriFurNew" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#c5cbd2"/><stop offset="1" stop-color="#737d8b"/></linearGradient><linearGradient id="feriCreamNew" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff9ef"/><stop offset="1" stop-color="#eadfce"/></linearGradient><linearGradient id="feriEyeNew" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#72c8d1"/><stop offset="1" stop-color="#17617a"/></linearGradient></defs><path d="M12 39 10 9q0-7 7-3l20 17q11-4 22 0L79 6q7-4 7 4l-2 29q8 10 7 23-2 20-24 23H29Q7 81 5 61q-1-12 7-22Z" fill="url(#feriFurNew)" stroke="#424b5b" stroke-width="3.5" stroke-linejoin="round"/><path d="m17 16 14 13-13 6Zm62 0L65 29l13 6Z" fill="#f4a0a0"/><path d="M35 27q-7 9-7 17m18-20q-4 7-4 13m18-13q4 7 4 13m-4-10q7 5 8 13" fill="none" stroke="#596273" stroke-width="4" stroke-linecap="round"/><path d="M13 54q4-13 18-12 12 2 12 14t-13 15q-14 1-17-10Zm44 2q0-12 13-14 13-1 16 11 1 11-11 18-17 3-18-15Z" fill="url(#feriCreamNew)"/><ellipse cx="31" cy="53" rx="8.5" ry="10.5" fill="#152637"/><ellipse cx="68" cy="53" rx="8.5" ry="10.5" fill="#152637"/><ellipse cx="31" cy="54" rx="5.6" ry="7.5" fill="url(#feriEyeNew)"/><ellipse cx="68" cy="54" rx="5.6" ry="7.5" fill="url(#feriEyeNew)"/><circle cx="33" cy="50" r="2.5" fill="#fff"/><circle cx="70" cy="50" r="2.5" fill="#fff"/><path d="m43 66 5-3 5 3-5 4Z" fill="#e98791" stroke="#985d6a" stroke-width="1.2"/><path d="M48 70v4m0 0q-6 6-12 0m12 0q6 6 12 0" fill="none" stroke="#596273" stroke-width="1.8" stroke-linecap="round"/><path d="m24 65-15-3m16 8-15 2m62-7 15-3m-16 8 15 2" fill="none" stroke="#fff7ed" stroke-width="1.7" stroke-linecap="round"/></svg>';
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
      <article class="feri-message feri-message-assistant">¡Hola! Puedo responder consultas sobre tus ventas, cobros, entregas, clientes y prendas, además de explicarte cómo usar FeritApp. No hace falta que escribas las preguntas exactamente como aparecen en los ejemplos: podés expresarte con tus propias palabras.</article>
    </div>
    <div class="feri-suggestions" id="feriSuggestions">
      <button type="button" data-prompt="¿Cuánto vendí esta semana?">Consultar ventas</button>
      <button type="button" data-prompt="¿Qué entregas tengo pendientes?">Ver entregas pendientes</button>
      <button type="button" data-toggle-question-examples aria-expanded="false" aria-controls="feriQuestionExamples">¿Qué puedo preguntarte?</button>
    </div>
    <div class="feri-question-examples" id="feriQuestionExamples" hidden>
      <section><strong>Ventas y cobros</strong><button type="button" data-prompt="¿Cuánto vendí esta semana?">¿Cuánto vendí esta semana?</button><button type="button" data-prompt="¿Cuánto vendí entre el 10 y el 20 de noviembre?">¿Cuánto vendí entre dos fechas?</button><button type="button" data-prompt="¿Qué pagos tengo pendientes?">¿Qué pagos tengo pendientes?</button></section>
      <section><strong>Entregas</strong><button type="button" data-prompt="¿Qué entregas tengo pendientes?">¿Qué entregas tengo pendientes?</button><button type="button" data-prompt="¿Qué entregas pendientes tenía el mes pasado?">¿Qué entregas tenía pendientes el mes pasado?</button></section>
      <section><strong>Stock y prendas</strong><button type="button" data-prompt="¿Cuántas prendas tengo disponibles?">¿Cuántas prendas tengo disponibles?</button><button type="button" data-prompt="¿Qué prendas están publicadas?">¿Qué prendas están publicadas?</button><button type="button" data-prompt="¿Qué prendas tiene Ana?">¿Qué prendas tiene Ana?</button></section>
      <section><strong>Clientes</strong><button type="button" data-prompt="¿Qué compró Ana?">¿Qué compró Ana?</button><button type="button" data-prompt="¿Cuándo fue la última compra de Ana?">¿Cuándo fue la última compra de Ana?</button></section>
      <p>Son ejemplos, no frases obligatorias. Podés preguntar lo mismo de otra manera o indicar un período y un cliente distintos.</p>
    </div>
    <form class="feri-composer" id="feriForm">
      <label class="feri-sr-only" for="feriInput">Escribile a Feri</label>
      <input id="feriInput" type="text" maxlength="300" placeholder="Preguntale a Feri…" autocomplete="off">
      <button type="submit" aria-label="Enviar mensaje">Enviar</button>
    </form>
    <p class="feri-disclaimer">Puedo ayudarte con las secciones de FeritApp y consultar información real de ventas, cobros, entregas, clientes y prendas.</p>`;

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

  let demoStage = null;

  function restoreDemoStage() {
    if (!demoStage) return;
    const wasSalesList = demoStage.classList.contains('feri-demo-sales-list');
    const wasDeliveriesList = demoStage.classList.contains('feri-demo-deliveries-list');
    demoStage.remove();
    demoStage = null;
    if (wasSalesList || wasDeliveriesList) {
      const list = document.getElementById(wasSalesList ? 'currentWeekTable' : 'deliveriesList');
      const selector = wasSalesList ? '.sales-client-groups' : '.delivery-client-card';
      if (list && !list.querySelector(selector)) {
        const empty = document.createElement('div');
        empty.className = 'empty-inline';
        empty.textContent = wasSalesList
          ? 'No hay ventas registradas en este período.'
          : 'No hay entregas pendientes ni entregas realizadas durante esta semana para este filtro.';
        list.replaceChildren(empty);
      }
    }
  }

  function createDemoStage(view) {
    restoreDemoStage();
    if (view !== 'sales' && view !== 'salesCreate' && view !== 'deliveries' && view !== 'deliveriesTrack') return;
    const salesList = view === 'sales' ? document.getElementById('currentWeekTable') : null;
    const host = salesList || document.getElementById(view === 'salesCreate' ? 'viewSales' : 'viewDeliveries');
    if (!host) return;
    if (view === 'sales' && host.querySelector('.sales-client-groups')) return;
    demoStage = document.createElement('section');
    demoStage.className = 'feri-demo-stage';
    demoStage.setAttribute('aria-label', 'Ejemplo ficticio del tutorial');
    if (view === 'sales') {
      demoStage.classList.add('feri-demo-sales-list');
      demoStage.innerHTML = '<div class="feri-demo-list-label">EJEMPLO FICTICIO · SOLO DURANTE ESTE TUTORIAL</div>' +
        '<div class="sales-client-groups"><section class="sales-client-group feri-demo-sale-example">' +
        '<div class="sales-client-group-header"><div class="sales-client-group-trigger">' +
        '<span class="client-avatar">M</span><span class="sales-client-group-copy"><strong>María González</strong><small>1 artículo · $ 28.500</small><small class="sales-retira-label">Retira: María González (cliente)</small></span></div>' +
        '<div class="sales-group-statuses"><span class="delivery-status pending">Pendiente de Pago</span></div></div>' +
        '<div class="sales-client-group-content management-expanded-layout feri-demo-sale-expanded">' +
        '<div class="management-items-column"><div class="management-last-purchase"><strong>Última compra</strong><span>Hoy</span></div>' +
        '<article class="sales-group-item"><div class="sales-group-item-main"><strong>Campera de jean</strong><small>Indumentaria · Talle M</small></div><div class="sales-group-item-side"><strong>$ 28.500</strong><span class="pay-toggle pending">Pendiente de Pago</span></div></article>' +
        '<div class="sales-group-total"><span>Total</span><strong>$ 28.500</strong></div></div></div></section></div>';
    } else if (view === 'deliveries') {
      demoStage.classList.add('feri-demo-deliveries-list');
      demoStage.innerHTML = '<div class="feri-demo-list-label">EJEMPLO FICTICIO · SOLO DURANTE ESTE TUTORIAL</div>' +
        '<article class="delivery-client-card feri-demo-delivery-example">' +
        '<div class="delivery-client-header"><div class="delivery-client-trigger feri-demo-delivery-title">' +
        '<span class="client-avatar">M</span><span class="delivery-client-heading-copy"><strong>María González</strong><small>1 semana visible · $ 28.500</small></span></div>' +
        '<button type="button" class="delivery-client-status is-pending feri-demo-delivery-status" disabled>Por Entregar</button>' +
        '<span class="delivery-client-chevron-toggle" aria-hidden="true">⌄</span></div>' +
        '<div class="delivery-client-weeks feri-demo-delivery-week">' +
        '<section class="delivery-week-row is-current-week"><div class="delivery-week-summary"><span class="delivery-week-label">Esta semana</span><small>14 al 20 de diciembre · 1 artículo · $ 28.500</small></div>' +
        '<div class="feri-demo-delivery-item"><strong>Campera de jean · Talle M</strong><small>Precio: $ 28.500 · Estado: Por Entregar</small></div></section></div></article>';
    } else if (view === 'salesCreate') {
      demoStage.innerHTML = '<div class="feri-demo-heading"><span>VENTA DE EJEMPLO</span><strong>Así se vería una venta registrada</strong><small>Datos ficticios · No se guarda ni modifica tu negocio</small></div>' +
        '<div class="feri-demo-record">' +
        '<div class="feri-demo-row feri-demo-sale-client"><span>Cliente</span><strong>María González</strong></div>' +
        '<div class="feri-demo-row feri-demo-sale-item"><span>Artículo</span><strong>Campera de jean · Talle M</strong></div>' +
        '<div class="feri-demo-row feri-demo-sale-price"><span>Precio</span><strong>$ 28.500</strong></div>' +
        '<div class="feri-demo-row feri-demo-sale-payment"><span>Estado del pago</span><strong><i class="feri-demo-pill">Pendiente</i></strong></div>' +
        '<div class="feri-demo-row feri-demo-sale-pickup"><span>Retira</span><strong>La misma clienta</strong></div>' +
        '<div class="feri-demo-total"><span>Total de la venta</span><strong>$ 28.500</strong></div>' +
        '</div>';
    } else {
      demoStage.innerHTML = '<div class="feri-demo-heading"><span>ENTREGA DE EJEMPLO</span><strong>Así se organiza el seguimiento</strong><small>Datos ficticios · No se guarda ni modifica tu negocio</small></div>' +
        '<div class="feri-demo-record feri-demo-delivery-client">' +
        '<div class="feri-demo-delivery-title"><strong>María González</strong><span>1 artículo pendiente</span></div>' +
        '<div class="feri-demo-row feri-demo-delivery-week"><span>Semana</span><strong>8 al 14 de diciembre</strong></div>' +
        '<div class="feri-demo-row feri-demo-delivery-item"><span>Artículo</span><strong>Campera de jean · Talle M</strong></div>' +
        '<div class="feri-demo-row feri-demo-delivery-status"><span>Estado</span><strong><i class="feri-demo-pill">Por Entregar</i></strong></div>' +
        '<div class="feri-demo-delivery-action"><button type="button" disabled>Marcar como entregado</button><small>Acción ilustrativa: no modifica ningún registro.</small></div>' +
        '</div>';
    }
    if (view === 'sales' || view === 'deliveries') {
      demoStage.setAttribute('data-feri-demo-only', 'true');
      host.replaceChildren(demoStage);
    } else {
      host.insertBefore(demoStage, host.firstChild);
    }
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
    const stepView = step.view || activeTour.view;
    navigate(stepView);
    createDemoStage(stepView);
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
    restoreDemoStage();
    launcher.focus();
  }

  async function respond(raw) {
    const question = normalize(raw);
    addMessage(raw, 'user');

    // Los saludos se responden como conversación, sin forzar una sección de la app.
    if (/^(hola|holi|buen dia|buenas|buenas tardes|buenas noches|hey|que tal|como estas|como andas)( feri)?[!,. ]*$/.test(question)) {
      addMessage('¡Hola! 😊 Qué lindo leerte. Soy Feri, estoy acá para ayudarte con FeritApp. ¿Qué necesitás resolver hoy?', 'assistant');
      messages.scrollTop = messages.scrollHeight;
      return;
    }

    if (/^(ayuda|ayudame|ayúdame|necesito ayuda|faq|preguntas frecuentes|como funciona feritapp|cómo funciona feritapp)$/.test(question) || /\b(?:ayuda|faq|preguntas frecuentes)\b/.test(question)) {
      addMessage('¡Claro! 😊 Puedo ayudarte a conocer FeritApp, resolver dudas habituales o guiarte paso a paso. ¿Qué necesitás?', 'assistant');
      const choices = document.createElement('div');
      choices.className = 'feri-tour-choices feri-smart-suggestions';
      [
        {label:'📖 Abrir Ayuda y preguntas frecuentes',run:() => { navigate('help'); panel.hidden = true; }},
        {label:'🧭 Ver tutoriales guiados',run:() => {
          addMessage('Elegí qué parte querés recorrer:', 'assistant');
          const tours = document.createElement('div'); tours.className='feri-tour-choices';
          [['Inicio','dashboard'],['Ventas','sales'],['Entregas','deliveries'],['Notas','notes'],['Prendas','catalog'],['Configuración','settings']].forEach(([label,view])=>{
            const button=document.createElement('button');button.type='button';button.textContent=label;button.addEventListener('click',()=>startTour(view));tours.append(button);
          });
          messages.append(tours);messages.scrollTop=messages.scrollHeight;
        }},
        {label:'🛠 Problemas frecuentes',run:() => { navigate('help'); panel.hidden = true; document.getElementById('helpKnownProblems')?.scrollIntoView({behavior:'smooth',block:'start'}); }}
      ].forEach(option => {
        const button=document.createElement('button');button.type='button';button.textContent=option.label;button.addEventListener('click',option.run);choices.append(button);
      });
      messages.append(choices);messages.scrollTop=messages.scrollHeight;
      return;
    }

    if (canHandleCatalogQuestion(raw)) {
      const repository = window.FeritCatalogRepository;
      if (!repository || typeof repository.listItemsForAssistant !== 'function') {
        addMessage('Estoy conectando con el catálogo. Volvé a consultarme en unos segundos.', 'assistant');
        messages.scrollTop = messages.scrollHeight;
        return;
      }
      try {
        const items = await repository.listItemsForAssistant({ lifecycleStatus: 'all' });
        addMessage(answerCatalogQuestion(raw, items), 'assistant');
      } catch (error) {
        addMessage(error && error.message
          ? 'No pude consultar el Stock: ' + error.message
          : 'No pude consultar el Stock en este momento. Revisá la conexión e intentá nuevamente.', 'assistant');
      }
      messages.scrollTop = messages.scrollHeight;
      return;
    }

    if (canHandleBusinessQuestion(raw)) {
      const snapshot = typeof window.FeritFeriBusinessSnapshot === 'function'
        ? window.FeritFeriBusinessSnapshot()
        : null;
      addMessage(answerBusinessQuestion(raw, snapshot), 'assistant');
      messages.scrollTop = messages.scrollHeight;
      return;
    }
    // Evita que una palabra aislada (por ejemplo, «semana») se tome como
    // intención de abrir Inicio. Se requieren términos concretos de la sección.
    const topic = helpTopics.find(item => item.keys.some(key => {
      const normalizedKey = normalize(key);
      return normalizedKey.length >= 4 && (question === normalizedKey || question.includes(normalizedKey));
    }));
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
    const suggestionGroups = [
      { keys:['venta','vendi','ventas','factur','cobro','pago'], prompts:['¿Cuánto vendí esta semana?','¿Cuánto vendí este mes?','¿Qué pagos tengo pendientes?'] },
      { keys:['entrega','retirar','retiro'], prompts:['¿Qué entregas tengo pendientes?','¿Qué tengo que entregar esta semana?'] },
      { keys:['stock','prenda','inventario','catalogo'], prompts:['¿Cuántas prendas tengo disponibles?','¿Qué prendas están publicadas?','¿Qué prendas tengo en Stock?'] },
      { keys:['cliente','compras','historial'], prompts:['¿Cuántos clientes tengo?','Mostrame el historial de compras de un cliente'] },
      { keys:['nota','recordatorio'], prompts:['¿Cómo creo una nota?','¿Dónde veo mis recordatorios?'] }
    ];
    const relevant = suggestionGroups.filter(group => group.keys.some(key => question.includes(normalize(key))));
    const prompts = relevant.length
      ? [...new Set(relevant.flatMap(group => group.prompts))].slice(0, 3)
      : ['Quiero consultar mis ventas','Quiero ver las entregas pendientes','Quiero conocer las secciones de FeritApp'];
    addMessage('No terminé de entender qué necesitás. Por lo que escribiste, quizás te referís a alguna de estas opciones. Elegí una o reformulá tu consulta con un poco más de detalle:', 'assistant');
    const choices = document.createElement('div');
    choices.className = 'feri-tour-choices feri-smart-suggestions';
    prompts.forEach(prompt => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = prompt;
      button.addEventListener('click', () => respond(prompt));
      choices.append(button);
    });
    messages.append(choices);
    messages.scrollTop = messages.scrollHeight;
  }

  document.querySelectorAll('[data-help-tour]').forEach(button => {
    button.addEventListener('click', () => startTour(button.getAttribute('data-help-tour')));
  });

  function offerWelcomePresentation(storeName = '') {
    const key = 'feri-welcome-offered:' + (window.feritappUserId || 'current');
    try { if (localStorage.getItem(key) === '1') return; } catch (error) {}
    try { localStorage.setItem(key, '1'); } catch (error) {}
    panel.hidden = false;
    messages.replaceChildren();
    const shop = String(storeName || '').trim();
    addMessage('¡Hola' + (shop ? ', ' + shop : '') + '! Soy Feri, la asistente de FeritApp. Estoy acá para explicarte cómo funciona la app, mostrarte dónde está cada herramienta y acompañarte paso a paso para que puedas organizar tu tienda.', 'assistant');
    addMessage('¿Querés que hagamos un primer recorrido guiado por Inicio, Ventas, Entregas, Prendas, Notas y Configuración? Va a ser breve. Los ejemplos de ventas y entregas son ficticios y desaparecen al terminar; no modifican tus datos.', 'assistant');
    const actions = document.createElement('div');
    actions.className = 'feri-welcome-actions';
    const start = document.createElement('button');
    start.type = 'button'; start.className = 'feri-inline-action';
    start.textContent = 'Sí, conocer FeritApp';
    start.addEventListener('click', () => { messages.replaceChildren(); startTour('welcome'); });
    const later = document.createElement('button');
    later.type = 'button'; later.className = 'feri-inline-action secondary';
    later.textContent = 'Ahora no';
    later.addEventListener('click', () => { panel.hidden = true; launcher.focus(); });
    actions.append(start, later); messages.append(actions);
    messages.scrollTop = messages.scrollHeight;
  }

  window.addEventListener('feritapp:store-onboarding-complete', event => {
    offerWelcomePresentation(event.detail?.storeName || '');
  });

  launcher.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    // No enfocar automáticamente el campo: en móviles abrir el teclado
    // reduce el espacio disponible y tapa el contenido de FeritApp.
  });
  panel.querySelector('.feri-close').addEventListener('click', () => { panel.hidden = true; launcher.focus(); });
  panel.addEventListener('click', event => {
    const promptButton = event.target.closest('[data-prompt]');
    if (promptButton && panel.contains(promptButton)) {
      respond(promptButton.dataset.prompt);
      return;
    }
    const toggle = event.target.closest('[data-toggle-question-examples]');
    if (toggle) {
      const examples = panel.querySelector('#feriQuestionExamples');
      const expanded = toggle.getAttribute('aria-expanded') !== 'true';
      examples.hidden = !expanded;
      toggle.setAttribute('aria-expanded', String(expanded));
      toggle.textContent = expanded ? 'Ocultar ejemplos' : '¿Qué puedo preguntarte?';
    }
  });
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
