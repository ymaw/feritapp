const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const script = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const js = fs.readFileSync(path.join(root, 'js/features/assistant/feri.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/feri-assistant.css'), 'utf8');

assert.ok(html.includes('css/feri-assistant.css?v=17'));
assert.ok(html.includes('js/features/assistant/feri.js?v=13'));
assert.match(js, /Hola, soy Feri/);
assert.match(js, /Gatito Feri/);
assert.match(js, /feri-mascot/);
assert.match(js, /#fff9ef/i);
assert.match(js, /#c5cbd2/i);
assert.match(js, /#e98791/i);
assert.match(js, /viewBox=\"0 0 96 88\"/);
assert.match(css, /Identidad visual de Feri/);
assert.match(css, /feri-avatar/);
assert.match(js, /APRENDÉ A USAR FERITAPP/);
assert.match(js, /feri-tour-back/);
assert.match(js, /aria-label=\"Paso anterior\"/);
assert.match(js, /aria-label=\"Paso siguiente\"/);
assert.match(js, /tourGuides/);
assert.match(js, /workflowGuides/);
assert.match(js, /Cómo registrar una venta/);
assert.match(js, /Cómo crear una nota/);
assert.match(js, /Cómo hacer seguimiento de entregas/);
assert.match(js, /Aprender a hacer seguimiento de entregas/);
assert.match(js, /Recorrer Configuración/);
assert.match(js, /target:'#deliveriesList'/);
assert.match(js, /feri-demo-delivery-example/);
assert.match(js, /feri-demo-delivery-week/);
assert.doesNotMatch(js, /emptyWhenSelector:'.delivery-client-card'/);
assert.ok(js.includes(`target:'[data-settings="profile"]'`));
assert.ok(js.includes(`target:'[data-settings="appearance"]'`));
assert.ok(js.includes(`target:'[data-settings="notifications"]'`));
assert.ok(js.includes(`target:'[data-settings="week"]'`));
assert.ok(js.includes(`target:'[data-settings="backup"]'`));
assert.match(js, /feri-demo-sale-client/);
assert.match(js, /feri-demo-sale-payment/);
assert.match(js, /feri-demo-total/);
assert.match(js, /Datos ficticios · No se guarda ni modifica tu negocio/);
assert.match(js, /createDemoStage\(stepView\)/);
assert.match(js, /function restoreDemoStage\(\)/);
assert.doesNotMatch(js, /nextAction:'openSaleSheet'/);
assert.match(js, /nextAction:'openNoteEditor'/);
assert.match(js, /Aprender a registrar una venta/);
assert.match(js, /Aprender a crear una nota/);
assert.match(js, /feri-demo-delivery-client/);
assert.match(js, /feri-demo-delivery-status/);
assert.match(js, /feri-demo-delivery-action/);
assert.match(js, /target:'.feri-demo-sale-item'/);
assert.match(js, /target:'#noteContent'/);
assert.match(js, /target:'#saveNoteBtn'/);
assert.match(js, /tourIndex > 0/);
assert.ok((js.match(/target:/g) || []).length >= 15, 'Los recorridos por sección deben incluir controles internos');
assert.match(js, /mode:'card'/);
assert.match(js, /mode:'group'/);
assert.match(js, /Elegí una sección para hacer un recorrido breve/);
assert.match(js, /positionTourCard/);
assert.ok(js.includes('rect.top < window.innerHeight * 0.5'));
assert.match(js, /target:'#currentWeekTable'/);
assert.match(js, /target:'#notesList',fallbackTarget:'#viewNotes',emptyWhenSelector:'.note-card'/);
assert.match(js, /target:'#catalogItems',fallbackTarget:'#viewCatalog',emptyWhenSelector:'.catalog-item-card'/);
assert.match(js, /const usingEmptyState = !!\(\(fallbackVisible \|\| emptyByContent\) && step\.emptyStateText\);/);
assert.match(js, /target:'#managementSearch'/);
assert.match(js, /target:'#notesSearch'/);
assert.match(js, /target:'.catalog-tabs'/);
for (const view of ['dashboard', 'sales', 'deliveries', 'notes', 'catalog', 'settings']) {
  assert.match(js, new RegExp(`${view}:\\s*\\{view:'${view}'`), `Feri debe incluir el recorrido de ${view}`);
}
for (const topic of ['venta', 'entrega', 'nota', 'prenda', 'configuracion']) {
  assert.ok(js.includes(`'${topic}'`), `Feri debe reconocer consultas sobre ${topic}`);
}
assert.match(js, /feritapp:navigate/);
assert.match(js, /maxlength="300"/);
assert.match(css, /prefers-reduced-motion/);
assert.match(css, /max-width:600px/);
assert.match(css, /--primary-rgb/);
assert.match(css, /feri-tour-highlight/);
assert.ok(css.includes('max-height:calc(100dvh'));
assert.ok(css.includes('height:min(46dvh,390px)'));
assert.ok(css.includes('max-height:min(34dvh,260px)'));
assert.ok(css.includes('max-height:min(190px,32dvh)'));
assert.ok(css.includes('min-height:164px'));
assert.ok(css.includes('flex:0 0 auto'));
assert.ok(css.includes('white-space:nowrap'));
assert.ok(css.includes('width:42px'));
assert.ok(css.includes('feri-tour-choices'));
assert.ok(css.includes('.feri-message-assistant{background:var(--surface-2'));
assert.ok(css.includes('color:var(--text,#1e1b2e)'));
assert.ok(css.includes('.feri-messages{min-height:0;flex:1 1 auto;overflow-y:auto'));
assert.ok(!js.includes('supabase.from('), 'La primera etapa no debe consultar datos del negocio');
console.log('Feri assistant foundation: OK');

assert.match(js, /catalogCreate:\{view:'catalog'/);
assert.match(js, /nextAction:'openPublisher'/);
assert.match(js, /publisherMeasurementsDisclosure/);
assert.match(js, /Aprender a preparar una prenda/);
assert.match(js, /nextAction === 'openPublisher'/);

assert.match(js, /demoScenario:\{id:'deliveries-demo',when:'isolated-example',persistence:'none'\}/);
for (const scenario of ['dashboard-empty','sales-empty','deliveries-empty-overview','notes-empty','catalog-empty','settings-empty','catalog-create-demo','sales-create-demo','notes-create-demo','deliveries-demo']) {
  assert.ok(js.includes(`id:'${scenario}'`), `Missing demo scenario metadata: ${scenario}`);
}
assert.match(js, /fallbackTarget/);
assert.match(js, /primaryVisible/);
assert.match(js, /emptyWhenSelector/);
assert.match(js, /primaryTarget\.querySelector\(step\.emptyWhenSelector\)/);

assert.match(js, /emptyStateText:/);
assert.match(js, /usingEmptyState \? step\.emptyStateText/);
assert.ok(!js.includes('supabase.from('), 'Los recorridos no deben crear ni consultar datos ficticios en Supabase');

// Los recorridos deben tener un fallback real y un mensaje contextual si falta contenido.
for (const [selector, fallback, message] of [
  ['#currentTicket','#viewDashboard','Todavía no hay actividad semanal'],
  ['#dashboardTasks','#viewDashboard','No hay tareas pendientes'],
  ['.dashboard-history-section','#viewDashboard','El historial se completa'],
  ['.management-stat-grid','#viewSales','Todavía no hay ventas'],
  ['#managementSearch','#viewSales','La búsqueda está disponible'],
  ['#currentWeekTable','#viewSales','Todavía no hay operaciones'],
  ['#newNoteBtn','#viewNotes','Todavía no hay notas'],
  ['#notesSearch','#viewNotes','La búsqueda te permitirá'],
  ['#notesList','#viewNotes','Tu lista todavía está vacía'],
  ['#catalogNewItemBtn','#viewCatalog','Todavía no hay prendas cargadas'],
  ['.catalog-tabs','#viewCatalog','Las pestañas separan'],
  ['#catalogItems','#viewCatalog','El Stock todavía está vacío'],
  ['#publisherCategory','#viewPublisher','Este selector permite elegir']
]) {
  const targetStart = js.indexOf(`target:'${selector}',fallbackTarget:'${fallback}',`);
  assert.notEqual(targetStart, -1, `Falta fallback para ${selector}`);
  const stepEnd = js.indexOf('},', targetStart);
  const step = js.slice(targetStart, stepEnd < 0 ? undefined : stepEnd);
  assert.ok(step.includes(`emptyStateText:'${message}`), `Falta mensaje contextual para ${selector}`);
}


assert.match(css, /cabecera compacta para priorizar el espacio de conversación/);
assert.match(css, /min-height:48px!important/);
assert.match(css, /\.feri-panel \.feri-avatar\{width:34px!important;height:34px!important/);


assert.match(js, /feriFurNew/);
assert.match(js, /feriEyeNew/);


assert.match(css, /mascota sin placa ni fondo/);
assert.match(css, /background:transparent!important;border:0!important;box-shadow:none!important/);


// El recorrido general de Ventas muestra un registro de ejemplo dentro del listado,
// sin persistirlo ni reutilizar acciones reales de edición/cobro.
assert.match(js, /if \(view === 'sales'\) \{/);
assert.match(js, /sales-client-groups/);
assert.match(js, /data-feri-demo-only/);
assert.match(js, /replaceChildren\(demoStage\)/);
assert.match(js, /No hay ventas registradas en este período/);
assert.match(css, /feri-demo-sales-list/);
assert.match(js, /Datos ficticios · No se guarda ni modifica tu negocio/);


// Primer ingreso: Feri se presenta luego de guardar el nombre de la tienda y ofrece el recorrido integral.
assert.match(script, /feritapp:store-onboarding-complete/);
assert.match(script, /feritappUserId/);
assert.match(js, /offerWelcomePresentation/);
assert.match(js, /Soy Feri, la asistente de FeritApp/);
assert.match(js, /Sí, conocer FeritApp/);
assert.match(js, /startTour\('welcome'\)/);
assert.match(js, /welcome:\{view:'dashboard'/);
assert.match(js, /view:'sales',title:'Tus ventas'/);
assert.match(js, /view:'deliveries',title:'Tus entregas'/);
assert.match(js, /data-feri-demo-only/);
assert.match(js, /feri-demo-deliveries-list/);
assert.match(css, /feri-demo-delivery-example/);
assert.match(js, /feri-welcome-offered:/);

// Feri debe responder saludos y ofrecer opciones contextuales si no entiende una consulta.
assert.match(js, /¡Hola! 😊 Qué lindo leerte/);
assert.match(js, /No terminé de entender qué necesitás/);
assert.match(js, /suggestionGroups/);
assert.match(js, /feri-smart-suggestions/);
assert.doesNotMatch(js, /Las consultas sobre datos reales del negocio todavía no están habilitadas/);

assert.match(html, /id="viewHelp"/);
assert.match(html, /Ayuda y preguntas frecuentes/);
assert.match(html, /helpKnownProblems/);
assert.match(html, /data-help-tour="sales"/);
assert.ok(script.includes("help:{label:'Ayuda',icon:'?',view:'help'}"));
assert.match(js, /Abrir Ayuda y preguntas frecuentes/);
assert.match(js, /Problemas frecuentes/);
assert.match(js, /\\b\(\?:ayuda\|faq\|preguntas frecuentes\)\\b/);
assert.match(js, /data-help-tour/);
