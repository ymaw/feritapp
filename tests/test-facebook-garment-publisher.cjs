const fs = require('node:fs');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const script = fs.readFileSync('script.js', 'utf8');
const entry = fs.readFileSync('js/features/publisher/entry.js', 'utf8');
const moduleSource = fs.readFileSync('js/features/publisher/garment-publisher.js', 'utf8');
const parserSource = fs.readFileSync('js/features/publisher/dictation-parser.js', 'utf8');
const audioModule = fs.readFileSync('js/features/publisher/audio-visualizer.js', 'utf8');
const migration = fs.readFileSync('supabase/migrations/20261130170000_fix_catalog_items_insert_id.sql', 'utf8');
const css = fs.readFileSync('css/facebook-garment-publisher.css', 'utf8');
const baseCss = fs.readFileSync('css/style.css', 'utf8');

assert.match(html, /id="viewPublisher"/);
assert.match(html, /id="publisherPhoto"[^>]*accept="image\/jpeg,image\/png,image\/webp"/);
assert.match(html, /id="publisherPostText"/);
assert.match(entry, /import \{ initGarmentPublisher \} from '\.\/garment-publisher\.js(?:\?v=\d+)?'/);
assert.match(entry, /import \{ initAudioVisualizer \} from '\.\/audio-visualizer\.js(?:\?v=\d+)?'/);
assert.match(entry, /initGarmentPublisher\(/);
assert.match(entry, /initAudioVisualizer\(\)/);
assert.match(html, /js\/features\/publisher\/entry\.js/);
assert.match(audioModule, /publisher:dictation-start/);

assert.match(audioModule, /publisher:dictation-start/);
assert.match(moduleSource, /activeRecognition\.lang = 'es-AR'/);
assert.match(moduleSource, /activeRecognition\.continuous = true/);
assert.match(moduleSource, /activeRecognition\.onresult = updateTranscript/);
assert.match(moduleSource, /activeRecognition\.onend = function\(\)[\s\S]*?startRecognitionSession\(\)/);
assert.doesNotMatch(audioModule, /document\\.visibilityState === 'hidden'/);
assert.match(migration, /grant insert \([\s\S]*?id, category, article/);
assert.match(moduleSource, /function abortDictationForLifecycle\(\)/);
assert.match(moduleSource, /activeRecognition\.abort\(\)/);
assert.match(html, /id="viewPublisher" class="catalog-publisher-panel"/);
assert.match(html, /data-view="catalog" data-nav-key="catalog"[^>]*><span class="sidebar-garment-icon"[^>]*><svg/);
assert.doesNotMatch(html, /data-view="publisher"/);
assert.match(script, /catalog:'Prendas'/);
assert.match(script, /catalog:\{label:'Prendas',icon:'<svg[\s\S]*?view:'catalog'\}/);
assert.doesNotMatch(script, /publisher:\{label:'Publicador'/);
assert.match(script, /viewCatalog/);
assert.match(moduleSource, /MEASUREMENT_CATEGORIES = new Set\(\['pantalones', 'capris', 'polleras', 'vestidos', 'zapatos', 'zapatillas'\]\)/);
assert.match(moduleSource, /dictationRequestsMeasurements \|\| MEASUREMENT_CATEGORIES/);
assert.match(moduleSource, /categoryCanBeReplaced/);
assert.match(moduleSource, /remerita: 'remeras'/);
assert.match(moduleSource, /remerito: 'remeras'/);
assert.match(moduleSource, /const categoryOption = Array\.from\(categoryElement\.options\)\.find/);
assert.match(moduleSource, /categorySearch\.focus\(\{ preventScroll: true \}\)/);
assert.match(moduleSource, /window\.addEventListener\('resize', positionPublisherCategoryMenu\)/);
assert.doesNotMatch(moduleSource, /window\.addEventListener\('scroll', positionPublisherCategoryMenu/);
assert.match(moduleSource, /categoryMenu\.style\.height = menuHeight \+ 'px'/);
assert.match(moduleSource, /El scroll del contenido de fondo no debe/);
assert.match(parserSource, /remer\(\?:a\|as\|ita\|itas\|ito\|itos\)/);
assert.match(moduleSource, /updateCategoryTemplate\(\);[\s\S]*?const fields = \[/);
assert.match(moduleSource, /dictationRequestsMeasurements = false/);
assert.match(html, /<option value="">Seleccioná una categoría<\/option>/);
assert.match(parserSource, /useMeasurementTemplate/);
assert.match(moduleSource, /navigator\.canShare/);
assert.match(moduleSource, /navigator\.share/);
assert.match(moduleSource, /navigator\.clipboard\.writeText/);
assert.match(moduleSource, /URL\.createObjectURL/);
assert.match(css, /object-fit:contain/);
assert.match(css, /@media\(max-width:899px\)/);

assert.match(moduleSource, /window\.SpeechRecognition \|\| window\.webkitSpeechRecognition/);
assert.match(moduleSource, /activeRecognition\.lang = 'es-AR'/);
assert.match(moduleSource, /activeRecognition\.continuous = true/);
assert.match(moduleSource, /activeRecognition\.interimResults = true/);
assert.match(moduleSource, /Dictá la prenda y revisá los datos sugeridos/);
assert.match(html, /id="publisherDictationStart"[^>]*aria-label="Iniciar dictado"/);
assert.match(html, /publisher-control-label">Iniciar dictado/);
assert.match(css, /publisher-preview-card\s*\{[^}]*position:\s*sticky/);


assert.match(parserSource, /normalizeNoisyMeasurementLabels/);
assert.match(parserSource, /hermoso, perfecto/);
assert.match(parserSource, /cuenta\\s\+con/);
assert.match(moduleSource, /Precio: ' \+ data\.price/);
assert.match(moduleSource, /lines\.push\('\* ' \+ item\.label/);
assert.ok(moduleSource.indexOf("if (data.observations)") > moduleSource.indexOf("measurements.forEach"));

console.log('Publicador: estructura, categorías, vista previa, privacidad y rutas de compartir verificadas.');

assert.match(html, /id="publisherDictationStart"/);
assert.match(html, /id="publisherDictationStop"/);
assert.match(html, /id="publisherTranscript"/);
assert.match(html, /id="publisherUseTranscript"/);
assert.match(moduleSource, /activeRecognition\.continuous = true/);
assert.match(moduleSource, /activeRecognition\.interimResults = true/);
assert.match(moduleSource, /activeRecognition\.onresult = updateTranscript/);
assert.match(moduleSource, /activeRecognition\.onend = function\(\)[\s\S]*?Interpretación lista/);
assert.match(moduleSource, /parseGarmentDictation\(transcript\)/);
assert.match(moduleSource, /Interpretar y completar campos/);
assert.match(html, /Dictá la prenda y revisá los datos sugeridos/i);
assert.match(css, /publisher-dictation/);

assert.doesNotMatch(html, /id="publisherAddGarment"/);
assert.doesNotMatch(html, /id="publisherQueuedGarments"/);
assert.doesNotMatch(moduleSource, /queuedGarments/);
assert.match(moduleSource, /navigator\.canShare\(\{ files: photos \}\)/);

assert.doesNotMatch(html, /publisherMicTest(Start|Stop)/);
assert.doesNotMatch(html, /Comprobación de dispositivo|Probar micrófono/);
assert.match(audioModule, /publisher:dictation-start/);
assert.match(audioModule, /publisher:dictation-stop/);
assert.match(html, /id="publisherAudioVisualizer"/);
assert.match(moduleSource, /activeRecognition\.continuous = true/);
assert.match(moduleSource, /Pausa breve detectada\. Retomando la escucha/);
assert.match(moduleSource, /function renderPreviewPhotos\(\)/);
assert.match(moduleSource, /removePhoto\.addEventListener\('click',[\s\S]*?group\.removeAt\(group\.index\); renderPreviewPhotos\(\); refreshLivePreview\(\);/);
assert.match(moduleSource, /photos\.forEach/);
assert.match(css, /publisher-photo-preview\.is-gallery/);
assert.match(html, /id="publisherOpenPreview"/);
assert.match(css, /publisher-audio-visualizer/);
assert.ok(!css.includes('height: 4px !important'));
assert.match(css, /color-scheme:dark/);
assert.match(css, /publisher-preview-modal/);
assert.match(moduleSource, /function getPreviewFocusableElements\(\)/);
assert.match(moduleSource, /event\.key !== 'Tab'/);
assert.match(moduleSource, /event\.shiftKey/);
assert.match(moduleSource, /previewReturnFocus/);

assert.ok(moduleSource.includes("import { parseGarmentDictation } from './dictation-parser.js';"));
assert.match(moduleSource, /parseGarmentDictation\(transcript\)/);
assert.match(moduleSource, /activeRecognition\.onend = function\(\)[\s\S]*?Interpretación lista/);
assert.match(html, /id="publisherCategory" class="publisher-category-select"/);
assert.match(html, /Categoría \(opcional\)/);
assert.match(html, /Prenda \/ artículo \(opcional\)/);
assert.doesNotMatch(html, /id="publisherCategory"[^>]*required/);
assert.doesNotMatch(html, /id="publisherGarmentName"[^>]*required/);
assert.match(html, /id="publisherPrice"[^>]*required/);
assert.match(moduleSource, /No se puede guardar la prenda: falta ingresar el precio/);
assert.match(moduleSource, /category: data\.category \|\| 'Otros'/);
assert.match(moduleSource, /article: data\.garmentName \|\| 'Prenda'/);
assert.match(html, /id="publisherPhoto" class="publisher-photo-input" type="file"[^>]*multiple/);
assert.doesNotMatch(html, /id="publisherPhoto"[^>]*required/);
assert.match(moduleSource, /pendingCatalogPhotos = selectedPhotos\.slice\(\)/);
assert.match(moduleSource, /while \(pendingCatalogPhotoIndex < pendingCatalogPhotos\.length\)/);
assert.match(moduleSource, /repository\.uploadPhoto\([\s\S]*?pendingCatalogPhotos\[pendingCatalogPhotoIndex\][\s\S]*?pendingCatalogPhotoIndex \+= 1/);
assert.match(moduleSource, /await repository\.createItem\(pendingCatalogPayload\)/);
assert.match(html, /id="publisherObservations" class="publisher-fixed-textarea"/);
assert.match(css, /publisher-category-select/);
assert.match(css, /publisher-photo-input::file-selector-button/);
assert.match(css, /publisher-fixed-textarea\{resize:none!important/);

assert.match(moduleSource, /interpretedFieldValues = new Map/);
assert.match(moduleSource, /isUnchangedInterpretation/);
assert.match(moduleSource, /interpretedObservations/);
assert.match(html, /publisher-transcript-panel/);
assert.match(html, /Medidas de la prenda/);
assert.ok(html.indexOf('class="publisher-dictation"') < html.indexOf('id="publisherMeasurements"'));
assert.match(css, /publisher-transcript-footer/);
assert.match(css, /publisher-dictation-tools/);

assert.match(html, /id="publisherCamera"[^>]*capture="environment"/);
assert.match(html, /id="publisherChoosePhoto"/);
assert.match(html, /id="publisherTakePhoto"/);
assert.match(moduleSource, /function handleSelectedPhoto\(file, sourceInput\)/);
assert.match(html, /id="publisherPhotoStatus"[^>]*aria-live="polite"/);
assert.match(moduleSource, /foto\(s\) cargada\(s\) correctamente para esta prenda/);
assert.match(moduleSource, /navigator\.canShare\(combinedShare\)/);
assert.match(moduleSource, /text: text, files: photos/);
assert.match(moduleSource, /selectedPhotos\.push\(file\)/);
assert.match(moduleSource, /publisher-photo-gallery/);
assert.match(moduleSource, /Fotografía siguiente/);
assert.match(css, /publisher-gallery-controls/);
assert.match(moduleSource, /cameraInput\.click\(\)/);
assert.match(moduleSource, /photoInput\.click\(\)/);
assert.match(css, /publisher-photo-actions/);
assert.match(css, /publisher-photo-action/);

assert.match(moduleSource, /if \(dictationRequested\)[\s\S]*?finalTranscriptParts = transcriptField\.value\.trim\(\)/);
assert.match(audioModule, /is-listening/);
assert.match(audioModule, /is-speaking/);
assert.match(css, /publisher-audio-visualizer\.is-active\.is-listening/);
assert.match(css, /publisher-audio-visualizer\.is-active\.is-speaking/);
assert.match(css, /@keyframes publisherVoiceIdle/);
assert.match(css, /@keyframes publisherVoiceActive/);
assert.match(css, /is-active\.is-listening span[\s\S]*?publisherVoiceIdle/);
assert.match(css, /publisherVoiceActive[\s\S]*?height: 34px/);
assert.match(audioModule, /}, 700\)/);

assert.match(css, /@media \(max-width: 899px\)[\s\S]*?grid-template-columns: minmax\(0, 1fr\)/);
assert.match(css, /#viewPublisher \.publisher-layout[\s\S]*?box-sizing: border-box/);
assert.match(script, /deliveries:\{label:'Entregas',icon:'<svg[\s\S]*?viewBox="0 0 24 24"/);
assert.match(script, /stroke="currentColor" stroke-width="1\.8"/);

assert.match(parserSource, /sort\(\(a, b\) => a\.index - b\.index\)/);
assert.match(parserSource, /measurementNames\.flatMap/);
assert.match(parserSource, /centimetros/);
assert.match(audioModule, /is-speaking/);
assert.match(script, /function renderCategoryManager\(\)/);
assert.match(script, /function persistNewCategory\(name\)/);
assert.match(script, /categories\.filter\(function\(item\)\{return item!==name;\}\)/);
assert.match(html, /id="categoryManager"/);
assert.match(baseCss, /category-manager-actions/);

assert.match(html, /id="publisherBoot"/);
assert.match(html, /id="publisherSisa"/);
assert.match(moduleSource, /\['boot', 'publisherBoot'\]/);
assert.match(moduleSource, /\['sisa', 'publisherSisa'\]/);
assert.match(moduleSource, /label: 'Bota'/);
assert.match(parserSource, /presos\?/);
assert.match(parserSource, /\['boot', '\(\?:la\\\\s\+\)\?bota'\]/);

assert.match(html, /id="publisherHeight"/);
assert.match(html, /id="publisherShoulders"/);
assert.match(moduleSource, /\['height', 'publisherHeight'\]/);
assert.match(moduleSource, /\['shoulders', 'publisherShoulders'\]/);
assert.match(css, /publisher-measurements \.publisher-fields-grid[\s\S]*?repeat\(2,minmax\(0,1fr\)\)/);
assert.match(parserSource, /medidas\?/);

assert.match(parserSource, /capitalizeFirstWord/);
assert.match(html, /id="publisherMeasurementsDisclosure"/);
assert.match(html, /id="publisherSole"/);
assert.match(html, /<option>Zapatos<\/option>/);
assert.match(parserSource, /vestid\(\?:o\|os\|ito\|itos\|ita\|itas\|it\[oa\]s\?\)/);
assert.match(parserSource, /zapat\(\?:o\|os\|ito\|itos\)/);
assert.match(parserSource, /suela/);
assert.match(moduleSource, /label: 'Tiro'/);
assert.match(css, /max-height:220px/);
assert.match(html, /class="publisher-collapsible publisher-data-editor" hidden/);
assert.match(html, /<summary class="publisher-card-heading[^"]*">[\s\S]*?Vista Previa/);
assert.ok(html.indexOf('id="publisherPhoto"') > html.indexOf('id="publisherPreviewTitle"'));
assert.match(css, /publisher-photo-upload/);
assert.match(css, /#278c72/);
assert.match(moduleSource, /resizeObservationsField/);

assert.match(parserSource, /tale\|calle/);

assert.match(moduleSource, /no-speech/);
assert.match(html, /class="catalog-toolbar view-hero sales-heading-card catalog-hero"/);
assert.equal((html.match(/class="catalog-hero-divider"/g) || []).length, 3);
assert.doesNotMatch(html, /sales-heading-mark[^>]*>✦|sales-heading-mark[^>]*>▦/);
assert.match(css, /catalog-hero-divider/);
assert.match(html, /facebook-garment-publisher\.css\?v=46/);


assert.match(script, /catalog:\{label:'Prendas',icon:'<svg/);
assert.match(html, /catalog-garment-icon/);
assert.match(moduleSource, /activeRecognition\.lang = 'es-AR'/);
assert.match(moduleSource, /activeRecognition\.interimResults = true/);
assert.match(css, /catalog-hero-divider/);
assert.ok(css.includes('background: linear-gradient(180deg, var(--primary), var(--secondary));'));
assert.match(audioModule, /publisher:dictation-speaking/);
assert.doesNotMatch(audioModule, /getUserMedia|AudioContext|getByteTimeDomainData/);
console.log('Indicador de voz sin captura de micrófono adicional; SpeechRecognition preservado.');


assert.match(html, /id="publisherDictationPause"[^>]*aria-label="Pausar dictado"/);
assert.match(html, /publisher-dictation-icon-button/);
assert.match(html, /publisherDictationStart[\s\S]*?<svg[\s\S]*?publisherDictationPause[\s\S]*?<svg[\s\S]*?publisherDictationStop[\s\S]*?<svg/);
assert.match(css, /publisher-dictation-controls[\s\S]*?grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
assert.match(css, /catalog-item-actions button[\s\S]*?padding:7px 6px!important[\s\S]*?text-align:center!important/);
assert.match(moduleSource, /dictationPause\.addEventListener\('click'/);
assert.match(moduleSource, /dictationPaused/);
assert.match(moduleSource, /Interpretación pausada/);
const visibilityHandler = moduleSource.match(/document\.addEventListener\('visibilitychange', function\(\) \{([\s\S]*?)\n  \}\);/);
assert.ok(visibilityHandler, 'Debe existir el manejador de visibilidad del dictado.');
assert.doesNotMatch(visibilityHandler[1], /abortDictationForLifecycle/);
assert.doesNotMatch(audioModule, /visibilitychange', function\(\) \{[\s\S]*?stop\(\)/);

assert.match(moduleSource, /postTextPreview\.addEventListener\('input'/);
assert.match(moduleSource, /parseGarmentDictation\(title\)/);
assert.match(moduleSource, /readLabel\('Marca'\)/);
assert.match(moduleSource, /setField\('publisherPrice', rawPrice\)/);
assert.match(moduleSource, /categoryField\.value = option \? option\.value : ''/);


(async function verifyDictationRegression() {
  const { parseGarmentDictation } = await import('../js/features/publisher/dictation-parser.js');
  const parsed = parseGarmentDictation('Pantalón negro pantalón bota 57 largo 22 cadena 31 es muy hermoso perfecto para Estas fiestas y cuenta con un pequeño detalle en la nalga izquierda');
  assert.equal(parsed.garmentName, 'Pantalón negro');
  assert.equal(parsed.boot, '57');
  assert.equal(parsed.length, '22');
  assert.equal(parsed.hip, '31');
  assert.equal(parsed.observations, 'Es muy hermoso, perfecto para estas fiestas. Cuenta con un pequeño detalle en la nalga izquierda.');
})().catch(function(error) { console.error(error); process.exitCode = 1; });
