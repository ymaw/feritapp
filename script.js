document.addEventListener('DOMContentLoaded', function(){
  "use strict";

  /* =========================================================
     ACCESO: correo + contraseña con Supabase Auth
     =========================================================
     Completá estos 2 datos con los de TU proyecto de Supabase
     (Settings → API): Project URL y la clave "anon public".
     Nunca pongas acá la clave "service_role".
  ========================================================= */
  const SUPABASE_URL = "https://tzajchnflgvdbmiwfyvj.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_IZtlTCgLYAJCRuLBaDvlkQ_yhHfOIcE";

  const SUPABASE_READY = SUPABASE_URL.indexOf("PEGAR_") !== 0
                     && SUPABASE_ANON_KEY.indexOf("PEGAR_") !== 0
                     && typeof supabase !== 'undefined';

  const sb = SUPABASE_READY ? supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: window.localStorage
    }
  }) : null;
  let entered = false;
  document.body.classList.add('auth-locked');

  /* =========================================================
     ACCESO: correo + contraseña con Supabase Auth
     =========================================================
     El correo se confirma UNA sola vez, al crear la cuenta.
     Las próximas veces, se valida correo + contraseña directamente
     contra Supabase (signInWithPassword) — sin reenviar nada.
  ========================================================= */

  function isValidEmail(v){
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  }
  // Política alineada con Supabase Auth: mínimo 8 caracteres, minúscula,
  // mayúscula, número y símbolo.
  function isValidPassword(v){
    return /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}$/.test(v);
  }
  function showGateError(msg){
    let err = document.getElementById('gateError');
    err.textContent = msg;
    err.style.display = 'block';
  }

  function checkGateInputs(){
    document.getElementById('gateError').style.display = 'none';
  }

  function updatePwRequirements(){
    let pin = document.getElementById('gatePin').value;
    setReq('reqLength', pin.length >= 8);
    setReq('reqLower', /[a-z]/.test(pin));
    setReq('reqUpper', /[A-Z]/.test(pin));
    setReq('reqNumber', /[0-9]/.test(pin));
    setReq('reqSymbol', /[^A-Za-z0-9]/.test(pin));
  }
  function setReq(id, ok){
    let el = document.getElementById(id);
    if(!el) return;
    el.querySelector('.req-icon').textContent = ok ? '✓' : '✕';
    el.classList.toggle('req-ok', ok);
    el.classList.toggle('req-bad', !ok);
  }

  ['gateEmail','gatePin','gatePinConfirm'].forEach(function(id){
    document.getElementById(id).addEventListener('input', checkGateInputs);
  });
  document.getElementById('gatePin').addEventListener('input', updatePwRequirements);

  const loginBtn = document.getElementById('loginBtn');
  const signupBtn = document.getElementById('signupBtn');
  const rememberSessionCheckbox = document.getElementById('rememberSession');
  const REMEMBER_SESSION_KEY = 'feritapp-remember-session';
  function readRememberSessionPreference(){
    try{ return localStorage.getItem(REMEMBER_SESSION_KEY) === '1'; }catch(error){ return false; }
  }
  function saveRememberSessionPreference(enabled){
    try{ localStorage.setItem(REMEMBER_SESSION_KEY, enabled ? '1' : '0'); }catch(error){
      console.warn('No se pudo guardar la preferencia de sesión en este dispositivo:', error);
    }
  }
  let rememberSessionForLogin = readRememberSessionPreference();
  let rememberSessionEnabled = rememberSessionForLogin;
  rememberSessionCheckbox.checked = rememberSessionForLogin;
  rememberSessionCheckbox.addEventListener('change', function(){
    rememberSessionForLogin = rememberSessionCheckbox.checked;
  });

  loginBtn.addEventListener('click', async function(){
    let email = document.getElementById('gateEmail').value.trim().toLowerCase();
    let pin = document.getElementById('gatePin').value;

    if(!isValidEmail(email)){ showGateError('Ingresá un correo electrónico válido.'); return; }
    if(!pin){ showGateError('Ingresá tu contraseña.'); return; }
    if(!SUPABASE_READY){ showGateError('Todavía no se configuró Supabase (faltan la URL y la clave del proyecto en script.js).'); return; }

    rememberSessionForLogin = rememberSessionCheckbox.checked;
    loginBtn.disabled = true; signupBtn.disabled = true;

    let loginRes;
    try{
      loginRes = await sb.auth.signInWithPassword({ email: email, password: pin });
    }catch(error){
      showGateError('No se pudo conectar con el servicio. Revisá tu conexión e intentá nuevamente.');
      return;
    }finally{
      loginBtn.disabled = false;
      signupBtn.disabled = false;
    }

    if(loginRes.error){
      showGateError('Correo o contraseña incorrectos.');
      return;
    }
    if(loginRes.data && loginRes.data.user){ enterApp(loginRes.data.user, true); }
  });

  signupBtn.addEventListener('click', async function(){
    let confirmField = document.getElementById('pinConfirmField');

    // Primer click en "Crear cuenta": solo revela confirmar contraseña + el checklist.
    // No envía nada todavía — recién en el segundo click se procesa el alta.
    if(confirmField.style.display === 'none'){
      confirmField.style.display = 'block';
      updatePwRequirements();
      document.getElementById('gatePinConfirm').focus();
      return;
    }

    let email = document.getElementById('gateEmail').value.trim().toLowerCase();
    let pin = document.getElementById('gatePin').value;
    let pinConfirm = document.getElementById('gatePinConfirm').value;

    if(!isValidEmail(email)){ showGateError('Ingresá un correo electrónico válido.'); return; }
    if(!isValidPassword(pin)){ showGateError('La contraseña necesita mínimo 8 caracteres, una minúscula, una mayúscula, un número y un símbolo.'); return; }
    if(pin !== pinConfirm){ showGateError('Las contraseñas no coinciden.'); return; }
    if(!SUPABASE_READY){ showGateError('Todavía no se configuró Supabase (faltan la URL y la clave del proyecto en script.js).'); return; }

    loginBtn.disabled = true; signupBtn.disabled = true;

    let redirectTo = window.location.origin + window.location.pathname;
    let signUpRes;
    try{
      signUpRes = await sb.auth.signUp({
        email: email,
        password: pin,
        options: { emailRedirectTo: redirectTo }
      });
    }catch(error){
      showGateError('No se pudo crear la cuenta por un problema de conexión. Intentá nuevamente.');
      return;
    }finally{
      loginBtn.disabled = false;
      signupBtn.disabled = false;
    }

    if(signUpRes.error){
      showGateError(
        /registered|exists/i.test(signUpRes.error.message)
          ? 'Ese correo ya tiene una cuenta creada. Usá "Iniciar sesión".'
          : 'No se pudo crear la cuenta. Verificá los datos e intentá nuevamente.'
      );
      return;
    }

    document.getElementById('gateSentTitle').textContent = '¡Cuenta creada!';
    document.getElementById('gateSentText').innerHTML =
      '📩 Te enviamos un correo de confirmación a <strong>' + escapeHtml(email) + '</strong>. Abrilo una sola vez para activar tu cuenta — de ahí en más, entrás directo con tu correo y contraseña, sin más correos.';
    document.getElementById('gateStep1').style.display = 'none';
    document.getElementById('gateSent').style.display = 'block';
  });

  document.getElementById('forgotPinBtn').addEventListener('click', async function(){
    let email = document.getElementById('gateEmail').value.trim().toLowerCase();
    if(!isValidEmail(email)){
      showGateError('Escribí tu correo arriba y volvé a tocar "Olvidé mi contraseña".');
      return;
    }
    if(!SUPABASE_READY){ showGateError('Falta configurar Supabase.'); return; }

    let redirectTo = window.location.origin + window.location.pathname;
    let forgotBtn = document.getElementById('forgotPinBtn');
    let res;
    forgotBtn.disabled = true;
    try{
      res = await sb.auth.resetPasswordForEmail(email, { redirectTo: redirectTo });
    }catch(error){
      showGateError('No se pudo conectar para enviar el correo. Revisá tu conexión e intentá nuevamente.');
      return;
    }finally{
      forgotBtn.disabled = false;
    }
    if(res.error){
      showGateError('No se pudo enviar el correo de recuperación. Intentá nuevamente más tarde.');
      return;
    }
    document.getElementById('gateSentTitle').textContent = 'Revisá tu correo';
    document.getElementById('gateSentText').innerHTML =
      '📩 Te enviamos un link para elegir una contraseña nueva a <strong>' + escapeHtml(email) + '</strong>. Abrilo desde este dispositivo.';
    document.getElementById('gateStep1').style.display = 'none';
    document.getElementById('gateSent').style.display = 'block';
  });

  document.getElementById('backToEmailBtn').addEventListener('click', function(){
    document.getElementById('gateSent').style.display = 'none';
    document.getElementById('gateStep1').style.display = 'block';
    document.getElementById('pinConfirmField').style.display = 'none';
    document.getElementById('gatePinConfirm').value = '';
  });

  document.getElementById('newPinSubmit').addEventListener('click', async function(){
    let p1 = document.getElementById('newPin').value;
    let p2 = document.getElementById('newPinConfirm').value;
    let err = document.getElementById('newPinError');
    err.style.display = 'none';

    if(!isValidPassword(p1)){ err.textContent = 'Mínimo 8 caracteres, con una minúscula, una mayúscula, un número y un símbolo.'; err.style.display = 'block'; return; }
    if(p1 !== p2){ err.textContent = 'Las contraseñas no coinciden.'; err.style.display = 'block'; return; }

    if(!SUPABASE_READY || !sb){
      err.textContent = 'No se pudo verificar la sesión de recuperación. Volvé a solicitar el enlace.';
      err.style.display = 'block';
      return;
    }

    let submitBtn = document.getElementById('newPinSubmit');
    let res;
    submitBtn.disabled = true;
    try{
      res = await sb.auth.updateUser({ password: p1 });
    }catch(error){
      err.textContent = 'No se pudo conectar para guardar la contraseña. Revisá tu conexión e intentá nuevamente.';
      err.style.display = 'block';
      return;
    }finally{
      submitBtn.disabled = false;
    }
    if(res.error){
      err.textContent = 'No se pudo guardar la contraseña. Volvé a solicitar el enlace e intentá nuevamente.';
      err.style.display = 'block';
      return;
    }
    document.getElementById('gateNewPin').style.display = 'none';
    if(res.data && res.data.user){ enterApp(res.data.user, true); }
  });

  async function signOutAndReload(options){
    if(!sb){
      await window.FeritDialogs.alert('No se pudo cerrar la sesión. Recargá la página e intentá nuevamente.');
      return;
    }
    try{
      const result = await sb.auth.signOut(options);
      if(result && result.error){
        console.error('Supabase no pudo cerrar la sesión:', result.error);
        await window.FeritDialogs.alert('No se pudo cerrar la sesión. Revisá tu conexión e intentá nuevamente.');
        return;
      }
      location.reload();
    }catch(error){
      console.error('Error al cerrar la sesión:', error);
      await window.FeritDialogs.alert('No se pudo cerrar la sesión. Revisá tu conexión e intentá nuevamente.');
    }
  }

  document.getElementById('logoutBtn').addEventListener('click', function(){
    signOutAndReload();
  });
  document.getElementById('sidebarLogoutBtn').addEventListener('click', function(){
    signOutAndReload();
  });

  document.getElementById('logoutAllBtn').addEventListener('click', async function(){
    if(!await window.FeritDialogs.confirm('¿Cerrar la sesión en TODOS los dispositivos donde esté iniciada (celular, compu, etc.)? Vas a tener que volver a ingresar con tu correo y contraseña en todos ellos.')) return;
    signOutAndReload({ scope: 'global' });
  });

  /* ---------------- expiración de sesión por inactividad (30 min) ---------------- */
  const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
  const IDLE_ACTIVITY_KEY_PREFIX = 'feritapp-last-activity:';
  let idleTimer = null;
  let lastActivityAt = Date.now();
  let lastActivityPersistedAt = 0;
  let idleStorageKey = null;

  function scheduleIdleTimeout(){
    if(!entered || rememberSessionEnabled){
      if(idleTimer) clearTimeout(idleTimer);
      idleTimer = null;
      return;
    }
    if(idleTimer) clearTimeout(idleTimer);
    const remaining = Math.max(0, IDLE_TIMEOUT_MS - (Date.now() - lastActivityAt));
    idleTimer = setTimeout(handleIdleTimeout, remaining);
  }

  function resetIdleTimer(){
    if(!entered || rememberSessionEnabled) return;
    const now = Date.now();
    lastActivityAt = now;
    // Persistir con un pequeño intervalo evita escrituras excesivas durante
    // eventos frecuentes como mousemove y permite compartir actividad entre pestañas.
    if(idleStorageKey && now - lastActivityPersistedAt >= 10000){
      try{
        localStorage.setItem(idleStorageKey, String(now));
        lastActivityPersistedAt = now;
      }catch(error){
        console.warn('No se pudo persistir la actividad de sesión:', error);
      }
    }
    scheduleIdleTimeout();
  }

  async function handleIdleTimeout(){
    if(!entered || rememberSessionEnabled) return;
    try{
      if(sb){
        const result = await sb.auth.signOut();
        if(result && result.error){
          console.error('Supabase no pudo cerrar la sesión por inactividad:', result.error);
        }
      }
    }catch(error){
      console.error('No se pudo cerrar la sesión por inactividad:', error);
    }finally{
      // Aunque falle la revocación remota, recargar bloquea la interfaz local;
      // el timestamp vencido impide restaurar esta sesión como válida.
      location.reload();
    }
  }

  // La actividad de otra pestaña del mismo usuario también mantiene vigente
  // la sesión local, sin extenderla por encima de los 30 minutos reales.
  window.addEventListener('storage', function(event){
    if(!entered || rememberSessionEnabled || !idleStorageKey || event.key !== idleStorageKey || !event.newValue) return;
    const sharedActivityAt = Number(event.newValue);
    if(!Number.isFinite(sharedActivityAt) || sharedActivityAt <= lastActivityAt) return;
    lastActivityAt = sharedActivityAt;
    scheduleIdleTimeout();
  });

  ['click','touchstart','keydown','mousemove','scroll'].forEach(function(evt){
    document.addEventListener(evt, resetIdleTimer, { passive: true });
  });

  // Si el celu quedó en segundo plano (pantalla apagada, otra app abierta)
  // el temporizador puede pausarse. Al volver a primer plano, chequeamos
  // el tiempo real transcurrido en vez de confiar ciegamente en el timer.
  document.addEventListener('visibilitychange', function(){
    if(document.visibilityState !== 'visible' || !entered || rememberSessionEnabled) return;
    if(Date.now() - lastActivityAt >= IDLE_TIMEOUT_MS){
      handleIdleTimeout();
    }else{
      // Volver a primer plano no constituye actividad del usuario.
      // Recalcular el tiempo restante desde la última interacción real.
      scheduleIdleTimeout();
    }
  });

  /* ---------------- menú desplegable / vistas ---------------- */
  const headerMoreBtn = document.getElementById('headerMoreBtn');
  const menuDropdown = document.getElementById('menuDropdown');
  const globalBackBtn = document.getElementById('globalBackBtn');
  let currentView = 'dashboard';
  let previousView = 'dashboard';
  let ignoreNextPopstate = false;

  function updateBackButton(){
    if(!globalBackBtn) return;
    globalBackBtn.hidden = currentView === 'dashboard';
    const appHeader = document.querySelector('header');
    if(appHeader) appHeader.classList.toggle('has-back-button', currentView !== 'dashboard');
    globalBackBtn.setAttribute('aria-label', 'Volver a ' + ((previousView === 'clients') ? 'Clientes' : (previousView === 'sales') ? 'Ventas' : (previousView === 'settings') ? 'Más' : 'Inicio'));
  }

  function goBackInApp(){
    if(currentView === 'clients' && activeClientDetailName){
      activeClientDetailName = ''; renderClientDetails(''); return;
    }
    if(currentView === 'settings') {
      const settingsMenu = document.getElementById('settingsMenu');
      if(settingsMenu && settingsMenu.style.display === 'none'){ showSettingsMenu(); return; }
    }
    // Si hay una vista interna en el historial, usar la misma pila que el
    // botón Atrás del teléfono. En Inicio, quedarse dentro de la aplicación.
    if(entered && currentView !== 'dashboard' && window.history.state && window.history.state.feritAppView === currentView){
      window.history.back();
      return;
    }
    const destination = previousView && previousView !== currentView ? previousView : 'dashboard';
    switchView(destination, false);
  }
  if(globalBackBtn) globalBackBtn.addEventListener('click', goBackInApp);
  window.addEventListener('popstate', function(event){
    if(!entered) return;
    const target = event.state && event.state.feritAppView;
    if(target){
      switchView(target, false);
    }else{
      // En Inicio no dejamos que Atrás salga accidentalmente de la app.
      try { window.history.pushState({feritAppView:'dashboard'}, '', window.location.pathname); } catch(e) {}
      switchView('dashboard', false);
    }
  });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && !document.getElementById('sheet').classList.contains('open')) goBackInApp(); });

  // Abre el desplegable anclado al botón "Más" del menú inferior,
  // calculando si conviene abrirlo hacia abajo o hacia arriba según
  // el espacio disponible en pantalla.
  function openMenuFrom(anchorEl){
    menuDropdown.style.visibility = 'hidden';
    menuDropdown.style.display = 'block';
    let ddHeight = menuDropdown.offsetHeight;
    menuDropdown.style.visibility = '';

    let rect = anchorEl.getBoundingClientRect();
    let spaceBelow = window.innerHeight - rect.bottom;
    let top = (spaceBelow >= ddHeight + 12) ? (rect.bottom + 8) : (rect.top - ddHeight - 8);

    menuDropdown.style.top = Math.max(8, top) + 'px';
    menuDropdown.style.right = (window.innerWidth - rect.right) + 'px';
    menuDropdown.style.left = 'auto';
  }

  function toggleMenuFrom(anchorEl){
    if(menuDropdown.style.display === 'block'){
      menuDropdown.style.display = 'none';
      return;
    }
    openMenuFrom(anchorEl);
  }

  function closeMoreMenu(){
    menuDropdown.style.display = 'none';
    if(headerMoreBtn) headerMoreBtn.setAttribute('aria-expanded','false');
  }
  const menuCloseBtn = document.getElementById('menuCloseBtn');
  if(menuCloseBtn) menuCloseBtn.addEventListener('click', function(e){ e.stopPropagation(); closeMoreMenu(); });
  if(headerMoreBtn) headerMoreBtn.addEventListener('click', function(e){
    e.stopPropagation();
    toggleMenuFrom(headerMoreBtn);
    headerMoreBtn.setAttribute('aria-expanded', String(menuDropdown.style.display === 'block'));
  });
  menuDropdown.addEventListener('click', function(e){ e.stopPropagation(); });
  document.addEventListener('click', function(){ closeMoreMenu(); });

  function switchView(view, rememberPrevious){
    if(view === 'clients') view = 'sales'; // Clientes queda integrado en Ventas.
    if(view !== currentView && rememberPrevious !== false){ previousView = currentView; }
    // Mantener el historial dentro de la app para que Atrás del teléfono
    // vuelva a la vista anterior en lugar de abandonar la aplicación.
    if(entered && view !== currentView && rememberPrevious !== false){
      try { window.history.pushState({ feritAppView: view }, '', window.location.pathname); } catch(e) {}
    }
    currentView = view;
    document.querySelector('#appRoot > header')?.classList.toggle('view-dashboard', view === 'dashboard');
    updateBackButton();
    document.getElementById('viewSales').style.display = (view === 'sales') ? 'block' : 'none';
    document.getElementById('viewDashboard').style.display = (view === 'dashboard') ? 'block' : 'none';
    document.getElementById('viewClients').style.display = 'none';
    document.getElementById('viewDeliveries').style.display = (view === 'deliveries') ? 'block' : 'none';
    document.getElementById('viewRanking').style.display = (view === 'ranking') ? 'block' : 'none';
    document.getElementById('viewNotes').style.display = (view === 'notes') ? 'block' : 'none';
    document.getElementById('viewCatalog').style.display = (view === 'catalog') ? 'block' : 'none';
    document.getElementById('viewSettings').style.display = (view === 'settings') ? 'block' : 'none';

    let titles = { dashboard:'Inicio', sales:'Ventas', clients:'Ventas', deliveries:'Entregas', ranking:'Ranking de clientes', notes:'Mis notas', publisher:'Prendas', catalog:'Prendas', settings:'Configuración' };
    document.getElementById('viewHeading').textContent = titles[view] || 'Dashboard';

    document.querySelectorAll('.nav-item[data-view], .sidebar-item[data-view]').forEach(function(btn){
      btn.classList.toggle('active', btn.getAttribute('data-view') === view);
    });

    if(view === 'sales'){ renderManagementList(); }
    if(view === 'deliveries'){ renderDeliveriesView(); }
    if(view === 'ranking'){ rankingVisibleCount = 5; renderTopClients(); }
    if(view === 'notes'){ loadNotes(); }
    if(view === 'catalog'){ window.dispatchEvent(new CustomEvent('feritapp:catalog-view-enter')); }
    if(view === 'settings'){ syncNotifyControls(); showSettingsMenu(); }
  }

  window.addEventListener('feritapp:navigate', function(event){
    const targetView = event && event.detail && event.detail.view;
    if (targetView) switchView(targetView);
  });

  /* V12.56 — swipe horizontal más ágil, con detección temprana de dirección. */
  (function enableMainViewSwipe(){
    const order = ['dashboard','sales','deliveries'];
    const surfaces = [document.getElementById('viewDashboard'), document.getElementById('viewSales'), document.getElementById('viewDeliveries')].filter(Boolean);
    let sx=0, sy=0, started=false, horizontal=false, startAt=0, lastSwipeAt=0;
    const ignored = 'input,textarea,select,button,a,[contenteditable="true"],.item-row,.sales-client-group-trigger,.delivery-client-card,[data-no-swipe]';
    surfaces.forEach(function(surface){
      surface.addEventListener('touchstart', function(e){
        if(!entered || !e.touches || e.touches.length!==1 || document.getElementById('sheet').classList.contains('open') || menuDropdown.style.display==='block') { started=false; return; }
        if(e.target.closest(ignored)) { started=false; return; }
        const t=e.touches[0]; sx=t.clientX; sy=t.clientY; startAt=performance.now(); started=true; horizontal=false;
      }, {passive:true});
      surface.addEventListener('touchmove', function(e){
        if(!started || !e.touches || !e.touches.length) return;
        const t=e.touches[0], dx=t.clientX-sx, dy=t.clientY-sy;
        if(Math.abs(dx)>10 && Math.abs(dx)>Math.abs(dy)*1.25) horizontal=true;
        else if(Math.abs(dy)>12 && Math.abs(dy)>Math.abs(dx)*1.15) started=false;
      }, {passive:true});
      surface.addEventListener('touchend', function(e){
        if(!started || !e.changedTouches || !e.changedTouches.length) return;
        started=false;
        const t=e.changedTouches[0], dx=t.clientX-sx, dy=t.clientY-sy;
        const elapsed=Math.max(1,performance.now()-startAt), velocity=Math.abs(dx)/elapsed;
        if(!horizontal || Math.abs(dx)<48 || Math.abs(dx)<Math.abs(dy)*1.25 || (Math.abs(dx)<75 && velocity<0.42)) return;
        if(performance.now()-lastSwipeAt<320) return;
        const idx=order.indexOf(currentView); if(idx<0) return;
        const next=order[idx+(dx<0?1:-1)]; if(next){ lastSwipeAt=performance.now(); switchView(next); }
      }, {passive:true});
      surface.addEventListener('touchcancel', function(){started=false;horizontal=false;},{passive:true});
    });
  })();

  /* ---------------- Configuración: menú de dos niveles ---------------- */
  const SETTINGS_PANEL_IDS = {
    personalization: 'settingsPanelPersonalization',
    appearance: 'settingsPanelAppearance',
    profile: 'settingsPanelProfile',
    notifications: 'settingsPanelNotifications',
    week: 'settingsPanelWeek',
    receipt: 'settingsPanelReceipt',
    backup: 'settingsPanelBackup',
    danger: 'settingsPanelDanger'
  };

  function showSettingsMenu(){
    document.getElementById('settingsMenu').style.display = 'block';
    Object.keys(SETTINGS_PANEL_IDS).forEach(function(key){
      document.getElementById(SETTINGS_PANEL_IDS[key]).style.display = 'none';
    });
  }

  function showSettingsPanel(key){
    let panelId = SETTINGS_PANEL_IDS[key];
    if(!panelId) return;
    if(key === 'personalization') fillNavigationSelectors();
    document.getElementById('settingsMenu').style.display = 'none';
    Object.keys(SETTINGS_PANEL_IDS).forEach(function(k){
      document.getElementById(SETTINGS_PANEL_IDS[k]).style.display = (k === key) ? 'block' : 'none';
    });
  }

  document.querySelectorAll('.settings-menu-item').forEach(function(btn){
    btn.addEventListener('click', function(){
      showSettingsPanel(btn.getAttribute('data-settings'));
    });
  });
  document.querySelectorAll('[data-settings-back]').forEach(function(btn){
    btn.addEventListener('click', showSettingsMenu);
  });

  document.querySelectorAll('[data-view]').forEach(function(btn){
    btn.addEventListener('click', function(){
      switchView(btn.getAttribute('data-view'));
      const settingsTarget = btn.getAttribute('data-settings-open');
      if(settingsTarget) showSettingsPanel(settingsTarget);
      closeMoreMenu();
    });
  });
  function openProfile(){ switchView('settings'); showSettingsPanel('profile'); }
  const headerHomeBtn = document.getElementById('headerHomeBtn');
  function openHome(){ switchView('dashboard'); closeMoreMenu(); }
  if(headerHomeBtn){
    headerHomeBtn.addEventListener('click',openHome);
    headerHomeBtn.addEventListener('keydown',function(event){
      if(event.key === 'Enter' || event.key === ' '){ event.preventDefault(); openHome(); }
    });
  }
  const menuProfileBtn = document.getElementById('menuProfileBtn');
  if(menuProfileBtn) menuProfileBtn.addEventListener('click',function(){ openProfile(); closeMoreMenu(); });
  const menuSettingsBtn = document.getElementById('menuSettingsBtn');
  if(menuSettingsBtn) menuSettingsBtn.addEventListener('click',function(){ switchView('settings'); closeMoreMenu(); });
  const greetingAvatarBtn = document.getElementById('greetingAvatar');
  if(greetingAvatarBtn){
    greetingAvatarBtn.setAttribute('role','button');
    greetingAvatarBtn.setAttribute('tabindex','0');
    greetingAvatarBtn.setAttribute('aria-label','Abrir mi perfil');
    greetingAvatarBtn.addEventListener('click', openProfile);
    greetingAvatarBtn.addEventListener('keydown', function(e){ if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); openProfile(); } });
  }


  /* ---------------- Navegación móvil personalizable ---------------- */
  const NAVIGATION_OPTIONS = {
    dashboard:{label:'Inicio',icon:'⌂',view:'dashboard'},
    sales:{label:'Ventas',icon:'▤',view:'sales'},
    deliveries:{label:'Entregas',icon:'<svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="m3.5 7 8.5-4 8.5 4v10L12 21l-8.5-4V7Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="m3.8 7.2 8.2 4 8.2-4M12 11.2V21M8 5l8.5 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',view:'deliveries'},
    notes:{label:'Notas',icon:'✎',view:'notes'},
    catalog:{label:'Prendas',icon:'<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m8 4 4 2 4-2 5 3-2 5-3-1v9H8v-9l-3 1-2-5 5-3Z"/><path d="m8 4 4 5 4-5"/></svg>',view:'catalog'},
    ranking:{label:'Ranking',icon:'♕',view:'ranking'}
  };
  const DEFAULT_NAVIGATION_SLOTS = ['dashboard','sales','deliveries','notes'];
  let navigationSlots = DEFAULT_NAVIGATION_SLOTS.slice();

  function applyNavigationSlots(){
    const buttons = Array.from(document.querySelectorAll('#bottomNav .nav-item[data-nav-slot]'));
    buttons.forEach(function(button,index){
      const key = navigationSlots[index] || DEFAULT_NAVIGATION_SLOTS[index];
      const option = NAVIGATION_OPTIONS[key] || NAVIGATION_OPTIONS[DEFAULT_NAVIGATION_SLOTS[index]];
      button.setAttribute('data-nav-key',key);
      button.setAttribute('data-view',option.view);
      if(option.settings) button.setAttribute('data-settings-open',option.settings);
      else button.removeAttribute('data-settings-open');
      button.innerHTML = '<span class="nav-icon">' + option.icon + '</span><span class="nav-label">' + escapeHtml(option.label) + '</span>';
      button.setAttribute('aria-label',option.label);
      button.classList.toggle('active',option.view === currentView);
    });
    document.querySelectorAll('#sidebar .sidebar-item[data-nav-key]').forEach(function(button){
      button.classList.toggle('active',button.getAttribute('data-view') === currentView);
    });
    renderMoreMenu();
  }

  function renderMoreMenu(){
    const root = document.getElementById('moreDynamicItems');
    if(!root) return;
    const pinned = new Set(navigationSlots);
    root.innerHTML = Object.keys(NAVIGATION_OPTIONS).filter(function(key){return !pinned.has(key);}).map(function(key){
      const option = NAVIGATION_OPTIONS[key];
      return '<button class="menu-item" type="button" data-view="' + option.view + '" data-nav-key="' + key + '">'
        + '<span class="menu-item-icon">' + option.icon + '</span><span><strong>' + escapeHtml(option.label) + '</strong></span><span class="menu-item-arrow">›</span></button>';
    }).join('');
    root.querySelectorAll('[data-view]').forEach(function(button){
      button.addEventListener('click',function(){
        switchView(button.getAttribute('data-view'));
        closeMoreMenu();
      });
    });
  }

  function setNavigationSlotValue(index,key){
    const trigger = document.getElementById('navigationSlot'+index+'Trigger');
    const value = document.getElementById('navigationSlot'+index+'Value');
    const options = document.getElementById('navigationSlot'+index+'Options');
    if(!trigger || !value || !options) return;
    const option = NAVIGATION_OPTIONS[key] || NAVIGATION_OPTIONS[DEFAULT_NAVIGATION_SLOTS[index-1]];
    trigger.dataset.value = key;
    value.textContent = option.label;
    options.querySelectorAll('[role="option"]').forEach(function(item){
      const active = item.dataset.value === key;
      item.setAttribute('aria-selected',active ? 'true' : 'false');
      item.classList.toggle('is-selected',active);
    });
  }

  function closeNavigationSelectors(exceptIndex){
    document.querySelectorAll('.navigation-select-wrap.is-open').forEach(function(wrap){
      if(exceptIndex && wrap.getAttribute('data-navigation-select') === String(exceptIndex)) return;
      wrap.classList.remove('is-open');
      const trigger = wrap.querySelector('.navigation-slot-trigger');
      const options = wrap.querySelector('.navigation-slot-options');
      if(trigger) trigger.setAttribute('aria-expanded','false');
      if(options) options.hidden = true;
    });
  }

  function fillNavigationSelectors(){
    for(let i=1;i<=4;i++){
      const trigger = document.getElementById('navigationSlot'+i+'Trigger');
      const options = document.getElementById('navigationSlot'+i+'Options');
      if(!trigger || !options) continue;
      options.innerHTML = Object.keys(NAVIGATION_OPTIONS).map(function(key){
        return '<button class="navigation-slot-option" type="button" role="option" aria-selected="false" data-value="' + key + '">'
          + '<span>' + escapeHtml(NAVIGATION_OPTIONS[key].label) + '</span><span class="navigation-slot-option-check" aria-hidden="true">✓</span></button>';
      }).join('');
      options.querySelectorAll('[role="option"]').forEach(function(option){
        option.addEventListener('click',function(){
          setNavigationSlotValue(i,option.dataset.value);
          closeNavigationSelectors();
          trigger.focus();
        });
      });
      trigger.onclick = function(){
        const opening = trigger.getAttribute('aria-expanded') !== 'true';
        closeNavigationSelectors(i);
        trigger.setAttribute('aria-expanded',opening ? 'true' : 'false');
        options.hidden = !opening;
        trigger.closest('.navigation-select-wrap').classList.toggle('is-open',opening);
      };
      trigger.onkeydown = function(event){
        if(event.key === 'Escape'){ closeNavigationSelectors(); trigger.focus(); }
        if(event.key === 'ArrowDown' && trigger.getAttribute('aria-expanded') !== 'true'){
          event.preventDefault(); trigger.click();
          const first = options.querySelector('[role="option"]'); if(first) first.focus();
        }
      };
      options.onkeydown = function(event){
        const items = Array.from(options.querySelectorAll('[role="option"]'));
        const current = items.indexOf(document.activeElement);
        if(event.key === 'Escape'){ event.preventDefault(); closeNavigationSelectors(); trigger.focus(); }
        if(event.key === 'ArrowDown' || event.key === 'ArrowUp'){
          event.preventDefault();
          const delta = event.key === 'ArrowDown' ? 1 : -1;
          items[(current + delta + items.length) % items.length]?.focus();
        }
        if(event.key === 'Home' || event.key === 'End'){
          event.preventDefault(); items[event.key === 'Home' ? 0 : items.length-1]?.focus();
        }
      };
      setNavigationSlotValue(i,navigationSlots[i-1]);
    }
  }

  document.addEventListener('click',function(event){
    if(!event.target.closest('.navigation-select-wrap')) closeNavigationSelectors();
  });

  async function saveNavigationSlots(){
    const selected = [1,2,3,4].map(function(i){return document.getElementById('navigationSlot'+i+'Trigger').dataset.value;});
    if(new Set(selected).size !== 4){ showToast('Elegí cuatro accesos diferentes.'); return; }
    const button = document.getElementById('saveNavigationBtn');
    button.disabled = true;
    try{
      const result = await sb.from('user_settings').upsert({navigation_slots:selected},{onConflict:'user_id'});
      if(result.error) throw result.error;
      navigationSlots = selected;
      applyNavigationSlots();
      showToast('Navegación personalizada');
      showSettingsMenu();
    }catch(error){
      console.error('No se pudieron guardar los accesos:',error);
      const message = String(error && error.message || '').toLowerCase();
      const missingNavigationColumn = !!(error && (error.code === '42703' || error.code === 'PGRST204'))
        || (message.includes('navigation_slots') && (message.includes('column') || message.includes('schema cache')));
      const outdatedNavigationConstraint = !!(error && error.code === '23514')
        && (message.includes('navigation_slots') || message.includes('user_settings_navigation_slots_valid'));
      showToast(missingNavigationColumn
        ? 'Falta aplicar la migración de preferencias de navegación en Supabase.'
        : outdatedNavigationConstraint
          ? 'La base todavía no admite alguno de los accesos seleccionados. Aplicá la actualización de navegación.'
          : 'No se pudo guardar la personalización. Revisá tu conexión e intentá nuevamente.');
    }finally{ button.disabled = false; }
  }

  document.getElementById('saveNavigationBtn').addEventListener('click',saveNavigationSlots);
  document.getElementById('resetNavigationBtn').addEventListener('click',function(){
    // Restablecer modifica solo el borrador visible; la navegación activa
    // cambia únicamente cuando el usuario confirma con Guardar.
    DEFAULT_NAVIGATION_SLOTS.forEach(function(key,index){
      setNavigationSlotValue(index + 1,key);
    });
  });

  let currentUserEmail = null;
  let currentUserId = null;

  function enterApp(user, freshAuthentication){
    if(entered) return;
    rememberSessionEnabled = freshAuthentication ? rememberSessionForLogin : readRememberSessionPreference();
    if(freshAuthentication) saveRememberSessionPreference(rememberSessionEnabled);
    idleStorageKey = IDLE_ACTIVITY_KEY_PREFIX + (user.id || user.email || 'current');
    let storedActivityAt = 0;
    try{
      storedActivityAt = Number(localStorage.getItem(idleStorageKey)) || 0;
    }catch(error){
      console.warn('No se pudo leer la actividad de sesión:', error);
    }

    if(!rememberSessionEnabled && !freshAuthentication && storedActivityAt > 0 && Date.now() - storedActivityAt >= IDLE_TIMEOUT_MS){
      showGateError('Tu sesión expiró por inactividad. Iniciá sesión nuevamente.');
      if(sb){
        sb.auth.signOut().then(function(result){
          if(result && result.error){
            console.error('Supabase no pudo cerrar la sesión vencida:', result.error);
          }
        }).catch(function(error){
          console.error('No se pudo cerrar la sesión vencida:', error);
        });
      }
      return;
    }

    const now = Date.now();
    lastActivityAt = freshAuthentication || !storedActivityAt ? now : storedActivityAt;
    lastActivityPersistedAt = lastActivityAt;
    if(freshAuthentication || !storedActivityAt){
      try{ localStorage.setItem(idleStorageKey, String(now)); }catch(error){}
    }

    entered = true;
    currentUserEmail = user.email;
    currentUserId = user.id || null;
    window.feritappUserId = currentUserId;
    // Compartir la misma instancia autenticada; Catalogo no crea otro cliente.
    window.dispatchEvent(new CustomEvent('feritapp:supabase-ready', { detail: { client: sb } }));
    document.getElementById('authGate').style.display = 'none';
    document.body.classList.remove('auth-locked');
    document.getElementById('appRoot').style.display = 'block';
    document.getElementById('sessionEmail').textContent = 'Sesión iniciada';
    document.getElementById('profileEmail').textContent = user.email;
    window.history.replaceState({feritAppView:'dashboard'}, document.title, window.location.pathname);
    switchView('dashboard', false);
    // Al restaurar una sesión, conservar su última actividad real; cargar la
    // página no debe reiniciar artificialmente los 30 minutos de inactividad.
    scheduleIdleTimeout();
    loadSales();
  }

  function showSetNewPinPrompt(){
    document.getElementById('authGate').style.display = 'flex';
    document.body.classList.add('auth-locked');
    document.getElementById('appRoot').style.display = 'none';
    document.getElementById('gateStep1').style.display = 'none';
    document.getElementById('gateSent').style.display = 'none';
    document.getElementById('gateNewPin').style.display = 'block';
  }

  async function initGate(){
    if(!SUPABASE_READY){
      document.getElementById('authGate').style.display = 'flex';
      document.body.classList.add('auth-locked');
      showGateError('Falta configurar Supabase (URL y clave del proyecto) para poder ingresar.');
      return;
    }
    document.getElementById('authGate').style.display = 'flex';
    document.body.classList.add('auth-locked');

    // Importante: el listener se registra ANTES de consultar la sesión
    // inicial. Si no lo hiciéramos así, podría darse una condición de
    // carrera donde un link de "olvidé mi contraseña" deja una sesión
    // de recuperación válida, y el usuario entraría directo a la app
    // sin llegar a elegir una contraseña nueva (quedando con la vieja,
    // que es justo la que había olvidado).
    let recoveryDetected = false;

    sb.auth.onAuthStateChange(function(event, newSession){
      if(event === 'PASSWORD_RECOVERY'){
        recoveryDetected = true;
        showSetNewPinPrompt();
        return;
      }
      if(event === 'SIGNED_OUT'){
        // Una sesión revocada en otra pestaña/dispositivo también debe
        // bloquear la interfaz y descartar el estado en memoria.
        if(idleTimer) clearTimeout(idleTimer);
        entered = false;
        currentUserEmail = null;
        if(idleStorageKey){
          try{ localStorage.removeItem(idleStorageKey); }catch(error){}
          idleStorageKey = null;
        }
        window.location.reload();
        return;
      }
      if(event === 'SIGNED_IN' && newSession && newSession.user && !recoveryDetected){
        enterApp(newSession.user, true);
      }
    });

    try{
      let sessionRes = await sb.auth.getSession();
      if(sessionRes && sessionRes.error){
        console.error('Supabase no pudo comprobar la sesión:', sessionRes.error);
        showGateError('No pudimos comprobar tu sesión. Revisá tu conexión e intentá nuevamente.');
        return;
      }
      if(!sessionRes || !sessionRes.data){
        showGateError('No pudimos comprobar tu sesión. Iniciá sesión nuevamente.');
        return;
      }
      if(!recoveryDetected && sessionRes.data.session && sessionRes.data.session.user){
        enterApp(sessionRes.data.session.user);
      }
    }catch(e){
      console.error('Error leyendo la sesión de Supabase:', e);
      showGateError('No pudimos comprobar tu sesión. Iniciá sesión nuevamente.');
    }
  }

  /* =========================================================
     REGISTRO DE VENTAS (datos persistidos en Supabase)
  ========================================================= */

  let sales = [];
  let categories = [];
  let clients = [];
  let activeClientDetailName = '';
  let pendingReceiptItems = [];
  let pendingReceiptClient = '';
  let pendingReceiptTotal = 0;
  let pendingReceiptForceThankYou = false;
  const PAID_RECEIPT_THANK_YOU = 'Muchas Gracias por tu compra!, espero que lo disfrutes! ❤️';
  let weekStartDay = 1; // 0=domingo .. 6=sábado. Por defecto: lunes.
  let workPeriodMode = 'weekly'; // weekly | biweekly | monthly
  let pendingWorkPeriodMode = null;
  let workPeriodModeEffectiveOn = null;
  let notifyEnabled = true;
  let notifyDaysOverdue = 4;
  let receiptMessage = '¡Gracias por tu compra! Te esperamos pronto de nuevo.';
  let storeName = '';
  let avatarUrl = '';

  function updateAvatarDisplay(){
    let greetingAvatar = document.getElementById('greetingAvatar');
    let profileAvatar = document.getElementById('profileAvatarPreview');
    let summaryAvatar = document.getElementById('dashboardSummaryAvatar');
    let targets = [greetingAvatar, profileAvatar, summaryAvatar];
    targets.forEach(function(el){
      if(!el) return;
      let src = avatarUrl || 'assets/images/feritapp-icon.png';
      if(el.tagName === 'IMG'){
        el.src = src;
        el.onerror = function(){ this.onerror=null; this.src='assets/images/feritapp-icon.png'; };
        return;
      }
      el.replaceChildren();
      let img = document.createElement('img');
      img.alt = 'Foto de perfil'; img.loading = 'lazy'; img.decoding = 'async'; img.src = src;
      img.addEventListener('error', function(){ if(img.src.endsWith('assets/images/feritapp-icon.png')) return; img.src='assets/images/feritapp-icon.png'; }, { once:true });
      el.appendChild(img);
    });
  }

  function updateGreeting(){
    let el = document.getElementById('greetingBadge');
    let txt = document.getElementById('greetingText');
    if(!el || !txt) return;
    if(storeName){
      txt.textContent = '¡Hola, ' + storeName + '!';
      el.style.display = 'flex';
    }else{
      el.style.display = 'none';
    }
  }

  async function checkOnboarding(){
    if(storeName && storeName.trim()){
      document.getElementById('onboardingGate').style.display = 'none';
      return;
    }
    document.body.classList.add('auth-locked');
    document.getElementById('appRoot').style.display = 'none';
    document.getElementById('onboardingGate').style.display = 'flex';
  }

  document.getElementById('onboardingSaveBtn').addEventListener('click', async function(){
    let val = document.getElementById('onboardingStoreName').value.trim();
    let err = document.getElementById('onboardingError');
    err.style.display = 'none';
    if(!val){ err.textContent = 'Ingresá un nombre para tu tienda.'; err.style.display = 'block'; return; }
    try{
      await sb.from('user_settings').upsert({ store_name: val }, { onConflict: 'user_id' });
    }catch(e){
      err.textContent = 'No se pudo guardar, probá de nuevo.'; err.style.display = 'block'; return;
    }
    storeName = val;
    let profileInput = document.getElementById('profileStoreName');
    if(profileInput){ profileInput.value = val; }
    document.getElementById('onboardingGate').style.display = 'none';
    document.body.classList.remove('auth-locked');
    document.getElementById('appRoot').style.display = 'block';
    updateGreeting();
    updateAvatarDisplay();
    window.dispatchEvent(new CustomEvent('feritapp:store-onboarding-complete', { detail: { storeName: val } }));
  });

  function resizeImageFile(file, maxSize){
    return new Promise(function(resolve, reject){
      let reader = new FileReader();
      reader.onload = function(e){
        let img = new Image();
        img.onload = function(){
          let scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          let canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(function(blob){
            blob ? resolve(blob) : reject(new Error('No se pudo procesar la imagen.'));
          }, 'image/jpeg', 0.85);
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  document.getElementById('avatarUploadBtn').addEventListener('click', function(){
    document.getElementById('avatarFileInput').click();
  });

  document.getElementById('avatarFileInput').addEventListener('change', async function(e){
    let file = e.target.files[0];
    if(!file) return;
    if(!file.type.startsWith('image/')){ showToast('Elegí un archivo de imagen.'); return; }

    try{
      let blob = await resizeImageFile(file, 300);
      let sessionRes = await sb.auth.getSession();
      let uid = sessionRes.data && sessionRes.data.session ? sessionRes.data.session.user.id : null;
      if(!uid){ showToast('No se pudo identificar tu cuenta.'); return; }

      let path = uid + '/avatar.jpg';
      let upRes = await sb.storage.from('avatars').upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
      if(upRes.error) throw upRes.error;

      let urlRes = sb.storage.from('avatars').getPublicUrl(path);
      if(!urlRes || !urlRes.data || !urlRes.data.publicUrl){
        throw new Error('No se pudo obtener la URL pública del avatar.');
      }
      let publicUrl = urlRes.data.publicUrl + '?t=' + Date.now(); // evita caché vieja

      let settingsRes = await sb.from('user_settings').upsert({ avatar_url: publicUrl }, { onConflict: 'user_id' });
      if(settingsRes.error) throw settingsRes.error;
      avatarUrl = publicUrl;
      updateAvatarDisplay();
      showToast('Foto de perfil actualizada');
    }catch(err){
      showToast('No se pudo subir la foto. Probá de nuevo.');
    }finally{
      e.target.value = '';
    }
  });

  document.getElementById('saveStoreNameBtn').addEventListener('click', async function(){
    let val = document.getElementById('profileStoreName').value.trim();
    if(!val){ showToast('Ingresá un nombre para tu tienda.'); return; }
    try{
      let storeRes = await sb.from('user_settings').upsert({ store_name: val }, { onConflict: 'user_id' });
      if(storeRes.error) throw storeRes.error;
      storeName = val;
      updateGreeting();
    updateAvatarDisplay();
      showToast('Nombre de la tienda actualizado');
    }catch(e){
      showToast('No se pudo guardar.');
    }
  });
  const sheet = document.getElementById('sheet');
  const scrim = document.getElementById('scrim');
  const CATEGORY_COLORS = ['#446DF6','#08A4BD','#17A897','#B23A52','#8C4A9C','#5FA8A0','#6C8EBF','#C9A15F'];

  function categoryColor(name){
    let str = String(name || '');
    let hash = 0;
    for(let i=0;i<str.length;i++){ hash = (hash * 31 + str.charCodeAt(i)) >>> 0; }
    return CATEGORY_COLORS[hash % CATEGORY_COLORS.length];
  }

  function mapRowToSale(row){
    return {
      id: row.id,
      catalog_item_id: row.catalog_item_id || null,
      fecha: row.fecha,
      semana_asignada: row.semana_asignada || null,
      cliente: row.cliente,
      articulo: row.articulo,
      precio: Number(row.precio),
      pagado: row.pagado,
      retira: row.retira,
      tercero: row.tercero || '',
      categoria: row.categoria || 'Sin categoría',
      entregado: !!row.entregado,
      entregado_en: row.entregado_en || null
    };
  }

  function refreshClientsDatalist(){
    let dl = document.getElementById('clientsDatalist');
    if(!dl) return;
    dl.innerHTML = clients.map(function(c){
      return '<option value="' + escapeHtml(c) + '">';
    }).join('');
  }

  async function persistClientIfNew(name){
    let exists = clients.some(function(c){ return c.toLowerCase() === name.toLowerCase(); });
    if(exists) return;
    clients.push(name);
    renderCategoryManager();
    refreshClientsDatalist();
    try{
      await sb.from('clients').insert([{ name: name }]);
    }catch(e){ /* si falla, igual queda disponible en esta sesión */ }
  }

  async function loadSales(){
    if(!sb) return;
    try{
      let res = await sb.from('sales').select('*').order('fecha', { ascending:false });
      sales = (res.data || []).map(mapRowToSale);
    }catch(e){
      sales = [];
      showToast('No se pudieron cargar las ventas.');
    }

    try{
      let catRes = await sb.from('categories').select('*').order('created_at', { ascending:true });
      categories = (catRes.data || []).map(function(c){ return c.name; });
    }catch(e){
      categories = [];
    }

    if(categories.length === 0){
      let defaults = ["Remeras","Pantalones","Vestidos","Accesorios"];
      for(let i=0;i<defaults.length;i++){
        await persistNewCategory(defaults[i]);
      }
      categories = defaults;
    }

    try{
      let clientsRes = await sb.from('clients').select('*').order('name', { ascending:true });
      clients = (clientsRes.data || []).map(function(c){ return c.name; });
    }catch(e){
      clients = [];
    }
    refreshClientsDatalist();

    try{
      let settingsRes = await sb.from('user_settings').select('week_start_day, notify_enabled, notify_days_overdue, receipt_message, store_name, avatar_url').maybeSingle();
      if(settingsRes.data){
        weekStartDay = settingsRes.data.week_start_day;
        notifyEnabled = settingsRes.data.notify_enabled !== false;
        notifyDaysOverdue = settingsRes.data.notify_days_overdue || 4;
        if(settingsRes.data.receipt_message){ receiptMessage = settingsRes.data.receipt_message; }
        storeName = settingsRes.data.store_name || '';
        avatarUrl = settingsRes.data.avatar_url || '';
        // La preferencia nueva se carga aparte para que una migración pendiente
        // nunca impida recuperar el resto de la configuración existente.
        try{
          const periodSettings=await sb.from('user_settings').select('work_period_mode,pending_work_period_mode,work_period_mode_effective_on').maybeSingle();
          if(periodSettings.error) throw periodSettings.error;
          if(periodSettings.data){
            workPeriodMode=['weekly','biweekly','monthly'].includes(periodSettings.data.work_period_mode)?periodSettings.data.work_period_mode:'weekly';
            pendingWorkPeriodMode=['weekly','biweekly','monthly'].includes(periodSettings.data.pending_work_period_mode)?periodSettings.data.pending_work_period_mode:null;
            workPeriodModeEffectiveOn=periodSettings.data.work_period_mode_effective_on||null;
          }
        }catch(periodSettingsError){
          workPeriodMode='weekly';pendingWorkPeriodMode=null;workPeriodModeEffectiveOn=null;
          console.warn('La preferencia de período todavía no está disponible:',periodSettingsError);
        }
      }else{
        await sb.from('user_settings').insert([{}]); // usa los valores por defecto (lunes)
        weekStartDay = 1;
      }
    }catch(e){
      weekStartDay = 1;
      workPeriodMode = 'weekly';
      pendingWorkPeriodMode = null;
      workPeriodModeEffectiveOn = null;
    }
    try{await applyPendingWorkPeriodIfDue();}catch(periodError){console.error('No se pudo aplicar el período programado:',periodError);}
    try{
      const navigationRes = await sb.from('user_settings').select('navigation_slots').maybeSingle();
      const savedSlots = navigationRes.data && navigationRes.data.navigation_slots;
      const normalizedSlots = Array.isArray(savedSlots)
        ? savedSlots.map(function(key){ return key === 'publisher' ? 'catalog' : key; })
        : [];
      if(normalizedSlots.length === 4
        && new Set(normalizedSlots).size === 4
        && normalizedSlots.every(function(key){return Object.prototype.hasOwnProperty.call(NAVIGATION_OPTIONS,key);})){
        navigationSlots = normalizedSlots;
      }else{
        navigationSlots = DEFAULT_NAVIGATION_SLOTS.slice();
      }
    }catch(error){
      navigationSlots = DEFAULT_NAVIGATION_SLOTS.slice();
    }
    applyNavigationSlots();
    fillNavigationSelectors();
    let weekStartSelect = document.getElementById('weekStartSelect');
    if(weekStartSelect){ weekStartSelect.value = String(weekStartDay); }
    const workPeriodSelect = document.getElementById('workPeriodModeSelect');
    if(workPeriodSelect) workPeriodSelect.value = pendingWorkPeriodMode || workPeriodMode;
    syncWorkPeriodSettings();
    let receiptMessageInput = document.getElementById('receiptMessageInput');
    if(receiptMessageInput){ receiptMessageInput.value = receiptMessage; }
    let profileStoreNameInput = document.getElementById('profileStoreName');
    if(profileStoreNameInput){ profileStoreNameInput.value = storeName; }
    updateGreeting();
    updateAvatarDisplay();
    await checkOnboarding();
    syncNotifyControls();

    checkOverdueNotifications();

    render();
    resetForm();
    window.dispatchEvent(new CustomEvent('feritapp:sales-loaded'));
  }


  window.addEventListener('feritapp:sales-reload-requested', function(){
    if(entered) loadSales();
  });

  /* ---------------- Notas personales ---------------- */
  let notesCache = [];
  let notesClients = [];
  let notesLabels = [];
  let editingNoteId = null;
  let noteLabelCreationKind = null;
  const DEFAULT_NOTE_IMPORTANCE = [
    {name:'Baja',color:'#16A34A'},
    {name:'Media',color:'#EAB308'},
    {name:'Alta',color:'#F97316'},
    {name:'Urgente',color:'#DC2626'}
  ];

  function findNoteLabel(id){
    return notesLabels.find(function(label){return label.id === id;}) || null;
  }

  function fillNoteLabelSelects(){
    const typeSelect = document.getElementById('noteType');
    const importanceSelect = document.getElementById('noteImportance');
    const typeFilter = document.getElementById('notesTypeFilter');
    const importanceFilter = document.getElementById('notesImportanceFilter');
    if(typeSelect) typeSelect.innerHTML = '<option value="">Sin tipo</option>' + notesLabels.filter(function(label){return label.kind === 'type';}).map(function(label){return '<option value="' + escapeHtml(label.id) + '">' + escapeHtml(label.name) + '</option>';}).join('');
    const importanceLabels = DEFAULT_NOTE_IMPORTANCE.map(function(item){
      return notesLabels.find(function(label){return label.kind === 'importance' && label.name === item.name;});
    }).filter(Boolean);
    if(importanceSelect) importanceSelect.innerHTML = '<option value="">Sin importancia</option>' + importanceLabels.map(function(label){return '<option value="' + escapeHtml(label.id) + '">' + escapeHtml(label.name) + '</option>';}).join('');
    if(typeFilter) typeFilter.innerHTML = '<option value="">Todos los tipos</option>' + notesLabels.filter(function(label){return label.kind === 'type';}).map(function(label){return '<option value="' + escapeHtml(label.id) + '">' + escapeHtml(label.name) + '</option>';}).join('');
    if(importanceFilter) importanceFilter.innerHTML = '<option value="">Todas las importancias</option>' + importanceLabels.map(function(label){return '<option value="' + escapeHtml(label.id) + '">' + escapeHtml(label.name) + '</option>';}).join('');
  }

  function generateTypeLabelColor(){
    const hue = Math.floor(Math.random() * 360);
    const saturation = 68;
    const lightness = 43;
    const chroma = (1 - Math.abs(2 * lightness / 100 - 1)) * saturation / 100;
    const section = hue / 60;
    const x = chroma * (1 - Math.abs(section % 2 - 1));
    let rgb = [0,0,0];
    if(section < 1) rgb = [chroma,x,0];
    else if(section < 2) rgb = [x,chroma,0];
    else if(section < 3) rgb = [0,chroma,x];
    else if(section < 4) rgb = [0,x,chroma];
    else if(section < 5) rgb = [x,0,chroma];
    else rgb = [chroma,0,x];
    const m = lightness / 100 - chroma / 2;
    return '#' + rgb.map(function(value){return Math.round((value + m) * 255).toString(16).padStart(2,'0');}).join('').toUpperCase();
  }

  function openNoteLabelCreator(kind){
    if(kind !== 'type'){showToast('Las importancias son predeterminadas.');return;}
    noteLabelCreationKind = 'type';
    const panel = document.getElementById('noteLabelCreator');
    document.getElementById('noteLabelCreatorTitle').textContent = 'Crear tipo de nota';
    document.getElementById('noteLabelName').value = '';
    panel.hidden = false;
    document.getElementById('noteLabelName').focus();
  }

  async function saveNoteLabel(){
    const name = document.getElementById('noteLabelName').value.trim();
    const color = generateTypeLabelColor();
    if(!name || noteLabelCreationKind !== 'type'){showToast('Ingresá un nombre para el tipo.');return;}
    if(notesLabels.some(function(label){return label.kind === noteLabelCreationKind && label.name.toLocaleLowerCase('es') === name.toLocaleLowerCase('es');})){
      showToast('Ya existe una etiqueta con ese nombre.');return;
    }
    const button = document.getElementById('saveNoteLabelBtn');
    button.disabled = true;
    try{
      const result = await sb.from('note_labels').insert({kind:noteLabelCreationKind,name:name,color:color}).select('id,kind,name,color').single();
      if(result.error) throw result.error;
      notesLabels.push(result.data);
      fillNoteLabelSelects();
      document.getElementById('noteType').value = result.data.id;
      document.getElementById('noteLabelCreator').hidden = true;
      showToast('Etiqueta creada');
    }catch(error){
      console.error('No se pudo crear la etiqueta:',error);
      showToast('No se pudo crear la etiqueta. Revisá tu conexión e intentá nuevamente.');
    }finally{button.disabled = false;}
  }

  function formatNoteDate(value){
    if(!value) return '';
    const date = new Date(value);
    if(Number.isNaN(date.getTime())) return '';
    return date.toLocaleString('es-AR',{dateStyle:'short',timeStyle:'short'});
  }

  function closeNoteEditor(){
    const editor = document.getElementById('notesEditor');
    if(editor) editor.hidden = true;
    editingNoteId = null;
    const form = document.getElementById('noteForm');
    if(form) form.reset();
    const labelCreator = document.getElementById('noteLabelCreator');
    if(labelCreator) labelCreator.hidden = true;
    noteLabelCreationKind = null;
    const reminderFields = document.getElementById('noteReminderFields');
    if(reminderFields) reminderFields.hidden = true;
    const title = document.getElementById('notesEditorTitle');
    if(title) title.textContent = 'Nueva nota';
  }

  function openNoteEditor(note){
    const editor = document.getElementById('notesEditor');
    const form = document.getElementById('noteForm');
    if(!editor || !form) return;
    form.reset();
    editingNoteId = note ? note.id : null;
    document.getElementById('notesEditorTitle').textContent = note ? 'Editar nota' : 'Nueva nota';
    document.getElementById('noteContent').value = note ? note.content : '';
    document.getElementById('noteClient').value = note && note.client_id ? note.client_id : '';
    document.getElementById('noteType').value = note && note.type_label_id ? note.type_label_id : '';
    document.getElementById('noteImportance').value = note && note.importance_label_id ? note.importance_label_id : '';
    const enabled = !!(note && note.reminder_at);
    document.getElementById('noteReminderEnabled').checked = enabled;
    document.getElementById('noteReminderFields').hidden = !enabled;
    if(enabled){
      const date = new Date(note.reminder_at);
      const local = new Date(date.getTime() - date.getTimezoneOffset()*60000);
      document.getElementById('noteReminderDate').value = local.toISOString().slice(0,10);
      document.getElementById('noteReminderTime').value = local.toISOString().slice(11,16);
    }
    editor.hidden = false;
    document.getElementById('noteContent').focus();
    editor.scrollIntoView({behavior:'smooth',block:'start'});
  }

  function renderNotes(){
    const root = document.getElementById('notesList');
    if(!root) return;
    const term = (document.getElementById('notesSearch').value || '').trim().toLocaleLowerCase('es');
    const typeFilter = document.getElementById('notesTypeFilter').value;
    const importanceFilter = document.getElementById('notesImportanceFilter').value;
    const filtered = notesCache.filter(function(note){
      const client = notesClients.find(function(c){return c.id === note.client_id;});
      const typeLabel = findNoteLabel(note.type_label_id);
      const importanceLabel = findNoteLabel(note.importance_label_id);
      const matchesText = !term || (note.content || '').toLocaleLowerCase('es').includes(term)
        || (client && client.name.toLocaleLowerCase('es').includes(term))
        || (typeLabel && typeLabel.name.toLocaleLowerCase('es').includes(term))
        || (importanceLabel && importanceLabel.name.toLocaleLowerCase('es').includes(term));
      return matchesText && (!typeFilter || note.type_label_id === typeFilter)
        && (!importanceFilter || note.importance_label_id === importanceFilter);
    });
    if(!filtered.length){
      root.innerHTML = '<div class="notes-empty">' + (term ? 'No encontramos notas que coincidan con tu búsqueda.' : 'Todavía no tenés notas guardadas. Creá la primera cuando necesites anotar algo.') + '</div>';
      return;
    }
    root.innerHTML = filtered.map(function(note){
      const client = notesClients.find(function(c){return c.id === note.client_id;});
      const typeLabel = findNoteLabel(note.type_label_id);
      const importanceLabel = findNoteLabel(note.importance_label_id);
      const safeColor = typeLabel && /^#[0-9a-f]{6}$/i.test(typeLabel.color) ? typeLabel.color : 'var(--border)';
      const typeChip = typeLabel ? '<span class="note-type-chip">' + escapeHtml(typeLabel.name) + '</span>' : '';
      const importanceChip = importanceLabel ? '<span class="note-importance-chip" style="color:' + escapeHtml(importanceLabel.color) + ';border-color:' + escapeHtml(importanceLabel.color) + '">⚑ ' + escapeHtml(importanceLabel.name) + '</span>' : '';
      const reminder = note.reminder_at ? '<div class="note-card-reminder">◷ <span>' + escapeHtml(formatNoteDate(note.reminder_at)) + '</span></div>' : '';
      const clientChip = client ? '<span class="note-chip">♙ ' + escapeHtml(client.name) + '</span>' : '';
      return '<article class="note-card" data-note-id="' + escapeHtml(note.id) + '" style="--note-type-color:' + safeColor + '">'
        + '<div class="note-card-heading">' + typeChip + importanceChip + '</div>'
        + '<p class="note-card-content">' + escapeHtml(note.content) + '</p>'
        + (clientChip ? '<div class="note-card-meta">' + clientChip + '</div>' : '')
        + reminder
        + '<div class="note-card-actions"><button type="button" data-note-edit="' + escapeHtml(note.id) + '">Editar</button><button type="button" data-note-delete="' + escapeHtml(note.id) + '">Eliminar</button></div>'
        + '</article>';
    }).join('');
    root.querySelectorAll('[data-note-edit]').forEach(function(btn){
      btn.addEventListener('click',function(){
        const note = notesCache.find(function(item){return item.id === btn.getAttribute('data-note-edit');});
        if(note) openNoteEditor(note);
      });
    });
    root.querySelectorAll('[data-note-delete]').forEach(function(btn){
      btn.addEventListener('click',async function(){
        const id = btn.getAttribute('data-note-delete');
        if(!await window.FeritDialogs.confirm('¿Querés eliminar esta nota? Esta acción no se puede deshacer.')) return;
        btn.disabled = true;
        try{
          const result = await sb.from('notes').delete().eq('id',id);
          if(result.error) throw result.error;
          notesCache = notesCache.filter(function(item){return item.id !== id;});
          renderNotes();
          showToast('Nota eliminada');
        }catch(error){
          console.error('No se pudo eliminar la nota:',error);
          showToast('No se pudo eliminar la nota. Revisá tu conexión e intentá nuevamente.');
        }finally{
          // El botón puede desaparecer si la eliminación fue exitosa; si falla,
          // siempre vuelve a quedar disponible para reintentar.
          if(btn.isConnected) btn.disabled = false;
        }
      });
    });
  }

  async function loadNotes(){
    if(!sb || !entered) return;
    const root = document.getElementById('notesList');
    if(root) root.innerHTML = '<div class="notes-empty">Cargando tus notas…</div>';
    try{
      const [notesResult, clientsResult, labelsResult] = await Promise.all([
        sb.from('notes').select('id,content,client_id,type_label_id,importance_label_id,reminder_at,created_at,updated_at').order('updated_at',{ascending:false}),
        sb.from('clients').select('id,name').order('name',{ascending:true}),
        sb.from('note_labels').select('id,kind,name,color').order('name',{ascending:true})
      ]);
      if(notesResult.error) throw notesResult.error;
      if(clientsResult.error) throw clientsResult.error;
      if(labelsResult.error) throw labelsResult.error;
      notesCache = notesResult.data || [];
      notesClients = clientsResult.data || [];
      notesLabels = labelsResult.data || [];
      const existingImportance = new Set(notesLabels.filter(function(label){return label.kind === 'importance';}).map(function(label){return label.name;}));
      const missingImportance = DEFAULT_NOTE_IMPORTANCE.filter(function(item){return !existingImportance.has(item.name);});
      if(missingImportance.length){
        const seeded = await sb.from('note_labels').insert(missingImportance.map(function(item){return {kind:'importance',name:item.name,color:item.color};})).select('id,kind,name,color');
        if(seeded.error && seeded.error.code !== '23505') throw seeded.error;
      }
      // Los colores de importancia son parte del sistema visual y no dependen
      // de una elección del usuario ni de etiquetas antiguas creadas libremente.
      for(const item of DEFAULT_NOTE_IMPORTANCE){
        const current = notesLabels.find(function(label){return label.kind === 'importance' && label.name === item.name;});
        if(current && current.color !== item.color){
          const normalized = await sb.from('note_labels').update({color:item.color}).eq('id',current.id);
          if(normalized.error) throw normalized.error;
        }
      }
      const refreshed = await sb.from('note_labels').select('id,kind,name,color').order('name',{ascending:true});
      if(refreshed.error) throw refreshed.error;
      notesLabels = refreshed.data || [];
      fillNoteLabelSelects();
      const select = document.getElementById('noteClient');
      const current = select.value;
      select.innerHTML = '<option value="">Sin cliente asociado</option>' + notesClients.map(function(client){
        return '<option value="' + escapeHtml(client.id) + '">' + escapeHtml(client.name) + '</option>';
      }).join('');
      if(notesClients.some(function(client){return client.id === current;})) select.value = current;
      renderNotes();
    }catch(error){
      console.error('No se pudieron cargar las notas:',error);
      if(root) root.innerHTML = '<div class="notes-empty">No se pudieron cargar las notas. Verificá que esté aplicada la migración de Notas en Supabase.</div>';
    }
  }

  document.getElementById('newNoteBtn').addEventListener('click',function(){openNoteEditor(null);});
  document.getElementById('closeNoteEditor').addEventListener('click',closeNoteEditor);
  document.getElementById('cancelNoteBtn').addEventListener('click',closeNoteEditor);
  document.getElementById('noteReminderEnabled').addEventListener('change',function(){
    document.getElementById('noteReminderFields').hidden = !this.checked;
  });
  document.getElementById('notesSearch').addEventListener('input',renderNotes);
  document.getElementById('notesTypeFilter').addEventListener('change',renderNotes);
  document.getElementById('notesImportanceFilter').addEventListener('change',renderNotes);
  document.getElementById('createNoteTypeBtn').addEventListener('click',function(){openNoteLabelCreator('type');});
  document.getElementById('saveNoteLabelBtn').addEventListener('click',saveNoteLabel);
  document.getElementById('cancelNoteLabelBtn').addEventListener('click',function(){document.getElementById('noteLabelCreator').hidden=true;noteLabelCreationKind=null;});
  document.getElementById('noteForm').addEventListener('submit',async function(event){
    event.preventDefault();
    if(!sb || !entered){
      showToast('Tu sesión no está activa. Iniciá sesión nuevamente para guardar la nota.');
      return;
    }
    const content = document.getElementById('noteContent').value.trim();
    if(!content){ showToast('Escribí el contenido de la nota.'); return; }
    const clientId = document.getElementById('noteClient').value || null;
    let reminderAt = null;
    if(document.getElementById('noteReminderEnabled').checked){
      const date = document.getElementById('noteReminderDate').value;
      const time = document.getElementById('noteReminderTime').value;
      if(!date || !time){ showToast('Completá la fecha y la hora del recordatorio.'); return; }
      const parsed = new Date(date + 'T' + time);
      if(Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()){
        showToast('Elegí una fecha y hora futuras para el recordatorio.'); return;
      }
      reminderAt = parsed.toISOString();
    }
    const payload = {content:content,client_id:clientId,type_label_id:document.getElementById('noteType').value || null,importance_label_id:document.getElementById('noteImportance').value || null,reminder_at:reminderAt,updated_at:new Date().toISOString()};
    const save = document.getElementById('saveNoteBtn');
    save.disabled = true;
    try{
      const result = editingNoteId
        ? await sb.from('notes').update(payload).eq('id',editingNoteId).select('id,content,client_id,type_label_id,importance_label_id,reminder_at,created_at,updated_at').single()
        : await sb.from('notes').insert(payload).select('id,content,client_id,type_label_id,importance_label_id,reminder_at,created_at,updated_at').single();
      if(result.error) throw result.error;
      const saved = result.data;
      if(editingNoteId) notesCache = notesCache.map(function(item){return item.id === saved.id ? saved : item;});
      else notesCache.unshift(saved);
      closeNoteEditor();
      renderNotes();
      showToast('Nota guardada');
    }catch(error){
      console.error('No se pudo guardar la nota:',error);
      const errorCode = error && error.code;
      const errorMessage = String(error && error.message || '');
      if(['PGRST204','PGRST205','42703','42P01'].includes(errorCode)){
        showToast('Falta aplicar la migración de etiquetas de Notas en Supabase. La nota no se guardó.');
      }else if(error instanceof TypeError || /failed to fetch|network|fetch failed/i.test(errorMessage)){
        showToast('No se pudo conectar con Supabase. Revisá tu conexión e intentá nuevamente.');
      }else{
        showToast('No se pudo guardar la nota. Revisá los datos e intentá nuevamente.');
      }
    }finally{
      save.disabled = false;
    }
  });

  function csvEscape(val){
    val = String(val === null || val === undefined ? '' : val);
    // Protección contra "inyección de fórmulas": si el valor empieza con
    // un carácter que Excel/Sheets interpreta como inicio de fórmula,
    // le antepongo un apóstrofe para que se trate siempre como texto.
    if(/^[=+\-@\t\r]/.test(val)){
      val = "'" + val;
    }
    if(/[",\n;]/.test(val)){
      val = '"' + val.replace(/"/g, '""') + '"';
    }
    return val;
  }

  function exportSalesToCSV(items, filename){
    if(!items || items.length === 0) return false;

    let headers = ['Fecha','Cliente','Artículo','Categoría','Precio','Pagado','Retira','Tercero'];
    let lines = [headers.map(csvEscape).join(',')];

    items.slice().sort(function(a,b){ return new Date(a.fecha) - new Date(b.fecha); }).forEach(function(s){
      let fechaTxt = new Date(s.fecha).toLocaleDateString('es-AR') + ' ' + new Date(s.fecha).toLocaleTimeString('es-AR', {hour:'2-digit', minute:'2-digit'});
      let retiraTxt = s.retira === 'otro' ? 'Otra persona' : 'El mismo cliente';
      let row = [fechaTxt, s.cliente, s.articulo, s.categoria, s.precio, s.pagado ? 'Sí' : 'No', retiraTxt, s.tercero || ''];
      lines.push(row.map(csvEscape).join(','));
    });

    // \uFEFF (BOM) al principio para que Excel abra los acentos bien.
    let csvContent = '\uFEFF' + lines.join('\r\n');
    let blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    let url = URL.createObjectURL(blob);
    let a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
    return true;
  }

  // ---------------- comprobante compartible (imagen, sin links) ----------------
  function wrapCanvasText(ctx, text, maxWidth){
    let words = text.split(' ');
    let lines = [];
    let current = '';
    words.forEach(function(w){
      let test = current ? current + ' ' + w : w;
      if(ctx.measureText(test).width > maxWidth && current){
        lines.push(current);
        current = w;
      }else{
        current = test;
      }
    });
    if(current) lines.push(current);
    return lines;
  }

  function truncateCanvasText(ctx, text, maxWidth){
    if(ctx.measureText(text).width <= maxWidth) return text;
    let truncated = text;
    while(truncated.length > 1 && ctx.measureText(truncated + '…').width > maxWidth){
      truncated = truncated.slice(0, -1);
    }
    return truncated + '…';
  }

  function drawDashedLine(ctx, x1, y, x2){
    ctx.strokeStyle = '#dddddd';
    ctx.lineWidth = 2;
    ctx.beginPath();
    let x = x1;
    while(x < x2){
      ctx.moveTo(x, y);
      ctx.lineTo(Math.min(x + 6, x2), y);
      x += 12;
    }
    ctx.stroke();
  }

  async function generateReceiptCanvas(compradorNombre, items, mensaje){
    // V12: el archivo compartido no expone nombres ni usuarios de las partes.
    const W = 600, PADDING = 40, LINE_H = 34;
    const NAVY = '#17164A', GRAY = '#727A98', ACCENT = '#6547F5', PALE = '#F1EEFF', LINE = '#E4E0FA';

    // Uso un canvas temporal solo para medir el texto del mensaje y
    // saber cuántas líneas ocupa, antes de fijar la altura final.
    const measureCanvas = document.createElement('canvas');
    const measureCtx = measureCanvas.getContext('2d');
    const messageFontSize = Math.max(10, Math.min(16, Number(document.getElementById('receiptMessageFontSize')?.value) || 12));
    measureCtx.font = 'italic ' + messageFontSize + 'px Arial';
    const messageLines = mensaje ? wrapCanvasText(measureCtx, mensaje, W - PADDING * 2) : [];

    const headerH = 142;
    const itemsH = items.length * LINE_H;
    const footerH = messageLines.length ? (30 + messageLines.length * 19) : 20;
    const H = headerH + 60 + itemsH + 70 + footerH;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    // Cargar el logo real antes de dibujar para que quede incluido en el PNG exportado.
    const receiptLogo = await new Promise(function(resolve){
      const img = new Image();
      img.onload = function(){ resolve(img); };
      img.onerror = function(){ resolve(null); };
      img.src = 'assets/images/feritapp-receipt-logo.png';
    });

    ctx.fillStyle = '#F8F7FF';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(18, 18, W - 36, H - 36);
    ctx.fillStyle = ACCENT;
    ctx.fillRect(18, 18, W - 36, 8);
    ctx.fillStyle = PALE;
    ctx.fillRect(18, 26, W - 36, 92);
    // Logo FeritApp grande en el margen superior derecho, sin nombre de tienda en el pie.
    if(receiptLogo) ctx.drawImage(receiptLogo, W - PADDING - 106, 27, 90, 90);

    let y = 62;
    ctx.textAlign = 'left';
    ctx.fillStyle = ACCENT;
    ctx.font = 'bold 27px Arial';
    const receiptStoreName = (storeName || document.getElementById('profileStoreName')?.value || '').trim() || 'Mi tienda';
    const receiptAvatar = await new Promise(function(resolve){ const img=new Image(); img.crossOrigin='anonymous'; img.onload=function(){resolve(img);}; img.onerror=function(){resolve(null);}; img.src=avatarUrl || 'assets/images/feritapp-icon.png'; });
    if(receiptAvatar){ ctx.save(); ctx.beginPath(); ctx.arc(PADDING+17,55,17,0,Math.PI*2); ctx.clip(); ctx.drawImage(receiptAvatar,PADDING,38,34,34); ctx.restore(); }
    const nameX = PADDING + 44;
    ctx.fillText(truncateCanvasText(ctx, receiptStoreName, W - nameX - PADDING - 122), nameX, y);
    y += 29;
    ctx.font = 'bold 15px Arial';
    ctx.fillStyle = NAVY;
    ctx.fillText('COMPROBANTE DE COMPRA', PADDING, y);
    y += 22;
    ctx.font = '12px Arial';
    ctx.fillStyle = GRAY;
    ctx.fillText(new Date().toLocaleDateString('es-AR', { day:'numeric', month:'long', year:'numeric' }), PADDING, y);

    y = 151;
    ctx.fillStyle = GRAY;
    ctx.font = 'bold 12px Arial';
    ctx.font = 'bold 12px Arial';
    ctx.fillStyle = GRAY;
    ctx.fillText('ARTÍCULO', PADDING, y);
    ctx.textAlign = 'right';
    ctx.fillText('PRECIO', W - PADDING, y);
    y += 22;
    ctx.font = '15px Arial';
    let total = 0;
    items.forEach(function(it){
      ctx.textAlign = 'left';
      ctx.fillStyle = NAVY;
      ctx.fillText(truncateCanvasText(ctx, it.articulo, 330), PADDING, y);
      ctx.textAlign = 'right';
      let priceTxt = money(it.precio);
      ctx.fillText(priceTxt, W - PADDING, y);
      total += Number(it.precio) || 0;
      y += LINE_H;
      ctx.strokeStyle = LINE; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(PADDING, y - 13); ctx.lineTo(W - PADDING, y - 13); ctx.stroke();
    });

    y += 6;
    ctx.fillStyle = PALE; ctx.fillRect(PADDING - 8, y - 15, W - PADDING * 2 + 16, 52);
    y += 18;

    ctx.textAlign = 'left';
    ctx.font = 'bold 19px Arial';
    ctx.fillStyle = NAVY;
    ctx.fillText('Total', PADDING, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = ACCENT;
    ctx.fillText(money(total), W - PADDING, y);

    if(messageLines.length){
      y += 40;
      ctx.textAlign = 'left';
      ctx.font = 'italic ' + messageFontSize + 'px Arial';
      ctx.fillStyle = GRAY;
      messageLines.forEach(function(line){
        ctx.fillText(line, PADDING, y);
        y += 19;
      });
    }

    // Pie limpio: sin repetir el nombre de la tienda ni el logo.
    const footerY = H - 24;
    ctx.strokeStyle = LINE; ctx.beginPath(); ctx.moveTo(PADDING, footerY - 10); ctx.lineTo(W - PADDING, footerY - 10); ctx.stroke();
    return canvas;
  }

  function getReceiptSelectionForClient(clientName){
    // El comprobante usa la fecha real de venta. El estado de pago se evalúa
    // por período completo, igual que el indicador de Ventas.
    const normalizedClientName = String(clientName || '').trim().toLocaleLowerCase('es');
    if(!normalizedClientName) return { items: [], isAbonado: false };

    const clientItems = sales.filter(function(item){
      return !!item && String(item.cliente || '').trim().toLocaleLowerCase('es') === normalizedClientName && !!parseDeliveryDate(item.fecha);
    });
    const currentKey = businessPeriodKey(new Date());
    const previousKey = previousBusinessPeriodKey(new Date());
    const currentPeriodItems = salesForWeek(clientItems, currentKey);
    const previousPeriodItems = salesForWeek(clientItems, previousKey);
    const isPaid = function(item){ return !!item.pagado; };
    const periodIsAbonado = function(items){ return items.length > 0 && items.every(isPaid); };

    // Regla de negocio: si el período anterior figura Abonado, se excluye
    // completo. Si figura Pendiente de Pago, se incluye ese período completo.
    const previousPeriodIsAbonado = periodIsAbonado(previousPeriodItems);
    const eligibleItems = currentPeriodItems.concat(previousPeriodItems.length && !previousPeriodIsAbonado ? previousPeriodItems : []).slice().sort(function(a,b){
      return parseDeliveryDate(a.fecha) - parseDeliveryDate(b.fecha);
    });
    const isAbonado = periodIsAbonado(currentPeriodItems);
    return { items: eligibleItems, isAbonado: isAbonado };
  }

  function shareReceipt(compradorNombre, items){
    if(!items || items.length === 0){ showToast('No hay artículos para compartir.'); return; }
    const clientName = (compradorNombre || '').trim();
    const receiptSelection = getReceiptSelectionForClient(clientName);
    const eligibleItems = receiptSelection.items;
    if(!eligibleItems.length){
      showToast(receiptSelection.isAbonado ? 'No hay artículos de '+currentPeriodPhrase()+' para compartir.' : 'Este cliente no tiene artículos de los últimos dos períodos.');
      return;
    }
    pendingReceiptItems = eligibleItems;
    pendingReceiptClient = clientName;
    pendingReceiptTotal = eligibleItems.reduce(function(sum, item){ return sum + (Number(item.precio)||0); }, 0);
    pendingReceiptForceThankYou = receiptSelection.isAbonado;
    let scrim = document.getElementById('receiptEditScrim');
    let msg = document.getElementById('receiptShareMessage');
    msg.value = pendingReceiptForceThankYou ? PAID_RECEIPT_THANK_YOU : (receiptMessage || '');
    msg.readOnly = pendingReceiptForceThankYou;
    msg.setAttribute('aria-readonly', String(pendingReceiptForceThankYou));
    document.getElementById('receiptPreviewDate').textContent = new Date().toLocaleDateString('es-AR', { day:'numeric', month:'long', year:'numeric' });
    let previewStoreName = document.getElementById('receiptPreviewStoreName');
    if(previewStoreName) previewStoreName.textContent = (storeName || document.getElementById('profileStoreName')?.value || '').trim() || 'Mi tienda';
    const receiptAvatar=document.getElementById('receiptPreviewAvatar'); if(receiptAvatar) receiptAvatar.src=avatarUrl || 'assets/images/feritapp-icon.png';
    document.getElementById('receiptPreviewItems').innerHTML = eligibleItems.map(function(item){
      return '<div class="receipt-preview-item"><span>' + escapeHtml(item.articulo || 'Artículo') + '</span><strong>' + money(item.precio) + '</strong></div>';
    }).join('');
    document.getElementById('receiptPreviewTotal').textContent = money(pendingReceiptTotal);
    const receiptFooterName = document.getElementById('receiptPreviewFooterName');
    if(receiptFooterName) receiptFooterName.textContent = (storeName || document.getElementById('profileStoreName')?.value || '').trim() || 'Mi tienda';
    updateReceiptPreviewMessage();
    scrim.hidden = false;
    document.body.classList.add('receipt-modal-open');
    msg.focus();
  }

  function updateReceiptPreviewMessage(){
    let msg = document.getElementById('receiptShareMessage');
    let preview = document.getElementById('receiptPreviewMessage');
    const slider=document.getElementById('receiptMessageFontSize'); const output=document.getElementById('receiptMessageFontSizeValue');
    const size=Math.max(10,Math.min(16,Number(slider&&slider.value)||12));
    if(preview){ preview.textContent = msg && msg.value.trim() ? msg.value.trim() : ' '; preview.style.fontSize=size+'px'; }
    if(output) output.textContent=size+' px';
  }

  async function performReceiptShare(){
    if(!pendingReceiptItems.length) return;
    let msg = document.getElementById('receiptShareMessage').value.trim();
    const forceThankYou = pendingReceiptForceThankYou;
    // El mensaje de agradecimiento para abonados es puntual y no pisa la preferencia personalizada.
    if(!forceThankYou){
      receiptMessage = msg;
      try{
        let saveRes = await sb.from('user_settings').upsert({ receipt_message: msg }, { onConflict: 'user_id' });
        if(saveRes.error) console.warn('No se pudo guardar la preferencia del mensaje del comprobante.');
      }catch(e){ /* compartir no debe depender de que se guarde la preferencia */ }
    }
    closeReceiptEditor();
    let canvas = await generateReceiptCanvas('', pendingReceiptItems, msg);
    canvas.toBlob(async function(blob){
      if(!blob){ showToast('No se pudo generar el comprobante.'); return; }
      // El nombre del archivo también evita datos personales.
      let file = new File([blob], 'comprobante-de-venta.png', { type: 'image/png' });
      if(navigator.canShare && navigator.canShare({ files: [file] })){
        try{
          await navigator.share({ files: [file], text: msg || undefined });
          return;
        }catch(e){ if(e && e.name === 'AbortError') return; }
      }
      let url = URL.createObjectURL(blob);
      let a = document.createElement('a');
      a.href = url; a.download = file.name;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
      showToast('Comprobante descargado. Podés adjuntarlo desde Messenger.');
    }, 'image/png');
  }

  function closeReceiptEditor(){
    let scrim = document.getElementById('receiptEditScrim');
    if(scrim) scrim.hidden = true;
    document.body.classList.remove('receipt-modal-open');
  }
  document.getElementById('receiptShareMessage').addEventListener('input', updateReceiptPreviewMessage);
  document.getElementById('receiptMessageFontSize').addEventListener('input', updateReceiptPreviewMessage);
  document.getElementById('confirmReceiptShare').addEventListener('click', performReceiptShare);
  document.getElementById('closeReceiptEdit').addEventListener('click', closeReceiptEditor);
  document.getElementById('cancelReceiptShare').addEventListener('click', closeReceiptEditor);
  document.getElementById('receiptEditScrim').addEventListener('click', function(e){ if(e.target === this) closeReceiptEditor(); });

  let saveReceiptMessageBtnEl = document.getElementById('saveReceiptMessageBtn');
  if(saveReceiptMessageBtnEl){
    saveReceiptMessageBtnEl.addEventListener('click', async function(){
      let val = document.getElementById('receiptMessageInput').value.trim();
      receiptMessage = val;
      try{
        await sb.from('user_settings').upsert({ receipt_message: val }, { onConflict: 'user_id' });
        showToast('Mensaje guardado');
      }catch(e){
        showToast('No se pudo guardar el mensaje.');
      }
    });
  }

  /* ---------------- Configuración › Notificaciones ---------------- */
  function syncNotifyControls(){
    document.querySelectorAll('.notify-opt').forEach(function(b){
      b.classList.toggle('active', b.getAttribute('data-notify') === (notifyEnabled ? 'on' : 'off'));
    });
    let daysField = document.getElementById('notifyDaysField');
    if(daysField){ daysField.style.display = notifyEnabled ? 'block' : 'none'; }
    let daysSelect = document.getElementById('notifyDaysSelect');
    if(daysSelect){ daysSelect.value = String(notifyDaysOverdue); }
    updateNotifPermStatus();
  }

  function updateNotifPermStatus(){
    let el = document.getElementById('notifPermStatus');
    if(!el) return;
    if(!('Notification' in window)){
      el.textContent = 'Tu navegador no soporta notificaciones.';
    }else if(Notification.permission === 'granted'){
      el.textContent = '✅ Permiso concedido — vas a recibir avisos al abrir la app.';
    }else if(Notification.permission === 'denied'){
      el.textContent = '🚫 Bloqueaste las notificaciones desde la configuración del navegador. Para reactivarlas, tenés que habilitarlas ahí manualmente.';
    }else{
      el.textContent = 'Tu navegador te va a pedir permiso una sola vez.';
    }
  }

  document.querySelectorAll('.notify-opt').forEach(function(btn){
    btn.addEventListener('click', async function(){
      notifyEnabled = btn.getAttribute('data-notify') === 'on';
      syncNotifyControls();
      try{ await sb.from('user_settings').upsert({ notify_enabled: notifyEnabled }, { onConflict: 'user_id' }); }catch(e){}
      if(notifyEnabled){ checkOverdueNotifications(); }
    });
  });

  let notifyDaysSelectEl = document.getElementById('notifyDaysSelect');
  if(notifyDaysSelectEl){
    notifyDaysSelectEl.addEventListener('change', async function(){
      notifyDaysOverdue = parseInt(this.value, 10);
      try{ await sb.from('user_settings').upsert({ notify_days_overdue: notifyDaysOverdue }, { onConflict: 'user_id' }); }catch(e){}
      checkOverdueNotifications();
    });
  }

  let enableNotifPermBtn = document.getElementById('enableNotifPermBtn');
  if(enableNotifPermBtn){
    enableNotifPermBtn.addEventListener('click', async function(){
      if(!('Notification' in window)){ showToast('Tu navegador no soporta notificaciones.'); return; }
      await Notification.requestPermission();
      updateNotifPermStatus();
      if(Notification.permission === 'granted'){ checkOverdueNotifications(); }
    });
  }

  // Revisa pagos pendientes atrasados según lo configurado y muestra una
  // notificación por cada uno (vía el service worker ya registrado).
  // Importante: esto NO es un push real desde un servidor — solo se
  // dispara mientras la app está abierta, no si está cerrada del todo.
  let notifiedIds = {};
  async function checkOverdueNotifications(){
    if(!notifyEnabled) return;
    if(!('Notification' in window) || Notification.permission !== 'granted') return;
    if(!('serviceWorker' in navigator)) return;

    let thresholdMs = notifyDaysOverdue * 24 * 60 * 60 * 1000;
    let now = Date.now();
    let overdue = sales.filter(function(s){
      return !s.pagado && (now - new Date(s.fecha).getTime()) >= thresholdMs && !notifiedIds[s.id];
    });
    if(overdue.length === 0) return;

    try{
      let reg = await navigator.serviceWorker.ready;
      overdue.slice(0, 8).forEach(function(s){
        reg.showNotification('Pago atrasado', {
          body: s.cliente + ' — ' + s.articulo + ' — ' + money(s.precio),
          icon: 'assets/images/icon-192.png',
          tag: 'overdue-' + s.id
        });
        notifiedIds[s.id] = true;
      });
    }catch(e){ /* no crítico */ }
  }

  function syncWorkPeriodSettings(){
    const field=document.getElementById('weekStartSettingField');
    if(field) field.hidden=workPeriodMode!=='weekly';
    const title=document.querySelector('#settingsPanelWeek .section-title');
    if(title) title.textContent='Período de trabajo';
    const select=document.getElementById('workPeriodModeSelect');
    if(select) select.value=pendingWorkPeriodMode || workPeriodMode;
    const status=document.getElementById('workPeriodModeStatus');
    if(status){
      if(pendingWorkPeriodMode && workPeriodModeEffectiveOn){
        const effective=parseDeliveryDate(workPeriodModeEffectiveOn);
        status.textContent='El cambio a '+(pendingWorkPeriodMode==='weekly'?'semanal':pendingWorkPeriodMode==='biweekly'?'quincenal':'mensual')+' se aplicará el '+(effective?effective.toLocaleDateString('es-AR'):'próximo período')+'. Hasta entonces se mantiene el período actual.';
        status.hidden=false;
      }else{status.textContent='';status.hidden=true;}
    }
    syncWorkPeriodLabels();
  }
  async function applyPendingWorkPeriodIfDue(){
    if(!pendingWorkPeriodMode || !workPeriodModeEffectiveOn) return false;
    if(dateKey(new Date()) < String(workPeriodModeEffectiveOn)) return false;
    const next=pendingWorkPeriodMode;
    const result=await sb.from('user_settings').upsert({work_period_mode:next,pending_work_period_mode:null,work_period_mode_effective_on:null},{onConflict:'user_id'});
    if(result.error) throw result.error;
    workPeriodMode=next;
    pendingWorkPeriodMode=null;
    workPeriodModeEffectiveOn=null;
    syncWorkPeriodSettings();
    return true;
  }
  document.addEventListener('visibilitychange',function(){
    if(document.visibilityState==='visible') applyPendingWorkPeriodIfDue().then(function(changed){if(changed)render();}).catch(function(error){console.error('No se pudo aplicar el período programado:',error);});
  });
  window.addEventListener('focus',function(){
    applyPendingWorkPeriodIfDue().then(function(changed){if(changed)render();}).catch(function(error){console.error('No se pudo aplicar el período programado:',error);});
  });
  const workPeriodModeSelect=document.getElementById('workPeriodModeSelect');
  if(workPeriodModeSelect){
    workPeriodModeSelect.addEventListener('change',async function(){
      const next=this.value;
      if(!['weekly','biweekly','monthly'].includes(next)){this.value=pendingWorkPeriodMode||workPeriodMode;return;}
      this.disabled=true;
      try{
        if(next===workPeriodMode){
          const cleared=await sb.from('user_settings').upsert({pending_work_period_mode:null,work_period_mode_effective_on:null},{onConflict:'user_id'});
          if(cleared.error) throw cleared.error;
          pendingWorkPeriodMode=null;workPeriodModeEffectiveOn=null;
          syncWorkPeriodSettings();
          showToast('Se mantiene el período actual');
        }else{
          const effectiveOn=dateKey(businessPeriodRange(new Date(),next).end);
          const scheduled=await sb.from('user_settings').upsert({pending_work_period_mode:next,work_period_mode_effective_on:effectiveOn},{onConflict:'user_id'});
          if(scheduled.error) throw scheduled.error;
          pendingWorkPeriodMode=next;workPeriodModeEffectiveOn=effectiveOn;
          syncWorkPeriodSettings();
          const effectiveDate=parseDeliveryDate(effectiveOn);
          showToast('El cambio se aplicará el '+(effectiveDate?effectiveDate.toLocaleDateString('es-AR'):effectiveOn));
        }
      }catch(error){
        this.value=pendingWorkPeriodMode||workPeriodMode;
        syncWorkPeriodSettings();
        showToast('No se pudo guardar el cambio de período.');
      }finally{this.disabled=false;}
    });
  }
  document.getElementById('weekStartSelect').addEventListener('change', async function(){
    let val = parseInt(this.value, 10);
    weekStartDay = val;
    try{
      const result=await sb.from('user_settings').upsert({ week_start_day: val }, { onConflict: 'user_id' });
      if(result.error) throw result.error;
      showToast('Configuración guardada');
    }catch(e){
      showToast('No se pudo guardar la configuración.');
    }
    render();
  });

  async function persistNewCategory(name){
    try{
      const result = await sb.from('categories').insert([{ name: name }]);
      if(result && result.error) throw result.error;
      return true;
    }catch(e){
      showToast('No se pudo guardar la categoría.');
      return false;
    }
  }

  function renderCategoryManager(){
    const container=document.getElementById('categoryManager');
    if(!container) return;
    container.innerHTML='';
    if(!categories.length){
      const empty=document.createElement('p');
      empty.className='category-manager-empty';
      empty.textContent='No hay categorías disponibles.';
      container.appendChild(empty);
      return;
    }
    const heading=document.createElement('p');
    heading.className='category-manager-title';
    heading.textContent='Administrar categorías';
    container.appendChild(heading);
    categories.forEach(function(name){
      const row=document.createElement('div');
      row.className='category-manager-row';
      const label=document.createElement('span');
      label.className='category-manager-name';
      label.textContent=name;
      const actions=document.createElement('div');
      actions.className='category-manager-actions';
      const edit=document.createElement('button');
      edit.type='button';edit.className='category-manager-edit';edit.textContent='Editar';
      edit.setAttribute('aria-label','Editar categoría '+name);
      edit.addEventListener('click',async function(){
        const nextName=await window.FeritDialogs.prompt('Nuevo nombre para la categoría:',name);
        if(nextName===null) return;
        const normalized=nextName.trim();
        if(!normalized){showToast('El nombre no puede quedar vacío.');return;}
        if(normalized.toLocaleLowerCase('es')!==name.toLocaleLowerCase('es') && categories.some(function(item){return item.toLocaleLowerCase('es')===normalized.toLocaleLowerCase('es');})){
          showToast('Ya existe una categoría con ese nombre.');return;
        }
        if(normalized===name) return;
        edit.disabled=true;
        try{
          // Actualizar primero las referencias históricas; si falla el catálogo,
          // compensar el cambio para no dejar categorías y ventas desincronizadas.
          const salesUpdate=await sb.from('sales').update({categoria:normalized}).eq('categoria',name);
          if(salesUpdate && salesUpdate.error) throw salesUpdate.error;
          const updated=await sb.from('categories').update({name:normalized}).eq('name',name);
          if(updated && updated.error){
            try{
              const rollback=await sb.from('sales').update({categoria:name}).eq('categoria',normalized);
              if(rollback && rollback.error) throw rollback.error;
            }catch(rollbackError){
              console.error('No se pudieron revertir las categorías de ventas:',rollbackError);
              showToast('No se pudo actualizar el catálogo y hubo un problema al revertir las ventas. Revisá las categorías antes de continuar.');
              edit.disabled=false;
              return;
            }
            throw updated.error;
          }
          categories=categories.map(function(item){return item===name?normalized:item;});
          sales.forEach(function(item){if(item.categoria===name)item.categoria=normalized;});
          refreshAllRowCategorySelects();
          renderCategoryManager();
          render();
          showToast('Categoría actualizada.');
        }catch(error){
          showToast('No se pudo editar la categoría.');
          edit.disabled=false;
        }
      });
      const remove=document.createElement('button');
      remove.type='button';remove.className='category-manager-delete';remove.textContent='Eliminar';
      remove.setAttribute('aria-label','Eliminar categoría '+name);
      remove.disabled=categories.length<=1;
      remove.addEventListener('click',async function(){
        if(categories.length<=1){showToast('Debe quedar al menos una categoría.');return;}
        if(!await window.FeritDialogs.confirm('¿Eliminar la categoría «'+name+'» de las opciones disponibles? Las ventas históricas conservarán su categoría.')) return;
        remove.disabled=true;
        try{
          const deleted=await sb.from('categories').delete().eq('name',name);
          if(deleted && deleted.error) throw deleted.error;
          categories=categories.filter(function(item){return item!==name;});
          refreshAllRowCategorySelects();
          renderCategoryManager();
          showToast('Categoría eliminada de las opciones. Las ventas anteriores se conservaron.');
        }catch(error){
          showToast('No se pudo eliminar la categoría.');
          remove.disabled=false;
        }
      });
      actions.appendChild(edit);actions.appendChild(remove);
      row.appendChild(label);row.appendChild(actions);
      container.appendChild(row);
    });
  }

  async function toggleSalePago(id, currentPagado){
    try{
      await sb.from('sales').update({ pagado: !currentPagado }).eq('id', id);
      let item = sales.find(function(s){ return s.id === id; });
      if(item){ item.pagado = !currentPagado; }
      render();
    }catch(e){
      showToast('No se pudo actualizar el estado de pago.');
    }
  }

  function confirmDeleteClientSales(clientName, count){
    return new Promise(function(resolve){
      let overlay=document.getElementById('saleGroupDeleteDialog');
      if(!overlay){
        overlay=document.createElement('div'); overlay.id='saleGroupDeleteDialog'; overlay.className='fa-dialog-backdrop'; overlay.hidden=true;
        overlay.innerHTML='<section class="fa-dialog" role="dialog" aria-modal="true" aria-labelledby="saleDeleteTitle" aria-describedby="saleDeleteDescription"><div class="fa-dialog-icon" aria-hidden="true">✕</div><h2 id="saleDeleteTitle">Eliminar ventas</h2><p id="saleDeleteDescription"></p><div class="fa-dialog-actions"><button type="button" class="fa-dialog-cancel">Cancelar</button><button type="button" class="fa-dialog-confirm">Eliminar ventas</button></div></section>';
        document.body.appendChild(overlay);
      }
      overlay.querySelector('#saleDeleteTitle').textContent='Eliminar ventas';
      overlay.querySelector('.fa-dialog-confirm').textContent='Eliminar ventas';
      overlay.querySelector('#saleDeleteDescription').textContent='¿Querés eliminar las '+count+' '+(count===1?'venta':'ventas')+' de '+clientName+'? Esta acción no se puede deshacer.';
      const cancel=overlay.querySelector('.fa-dialog-cancel'), confirm=overlay.querySelector('.fa-dialog-confirm');
      const onCancel=function(){finish(false);}, onConfirm=function(){finish(true);}, onBackdrop=function(event){if(event.target===overlay)finish(false);}, onKeydown=function(event){if(event.key==='Escape'){event.preventDefault();finish(false);}};
      let finished=false;
      function finish(value){if(finished)return;finished=true;overlay.hidden=true;document.body.classList.remove('fa-dialog-open');cancel.removeEventListener('click',onCancel);confirm.removeEventListener('click',onConfirm);overlay.removeEventListener('click',onBackdrop);document.removeEventListener('keydown',onKeydown);resolve(value);}
      overlay.hidden=false;document.body.classList.add('fa-dialog-open');cancel.addEventListener('click',onCancel);confirm.addEventListener('click',onConfirm);overlay.addEventListener('click',onBackdrop);document.addEventListener('keydown',onKeydown);window.requestAnimationFrame(function(){cancel.focus();});
    });
  }

  const DELETE_UNDO_WINDOW_MS = 10000;
  let pendingUndoOperations = [];

  function refreshUndoToast(){
    const toast=document.getElementById('toast');
    if(!toast)return;
    const latest=pendingUndoOperations[pendingUndoOperations.length-1];
    if(!latest){toast.classList.remove('has-action');return;}
    toast.replaceChildren(document.createTextNode(latest.message+' '));
    const undo=document.createElement('button');
    undo.type='button'; undo.className='toast-undo'; undo.textContent='Deshacer';
    undo.setAttribute('aria-label','Deshacer eliminación');
    undo.addEventListener('click',function(){undoPendingDeletion(latest.id);});
    toast.appendChild(undo); toast.classList.add('show','has-action');
  }

  function scheduleUndoableDeletion(options){
    const op={id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),message:options.message,undo:options.undo,commit:options.commit,timer:null};
    pendingUndoOperations.push(op);
    op.timer=setTimeout(async function(){
      pendingUndoOperations=pendingUndoOperations.filter(function(item){return item.id!==op.id;});
      try{await op.commit();}
      catch(error){
        try{op.undo();render();}catch(restoreError){}
        showToast('No se pudo completar la eliminación. Se restauró la información en pantalla; verificá la conexión.');
      }
      if(pendingUndoOperations.length)refreshUndoToast();
      else{const toast=document.getElementById('toast');if(toast)toast.classList.remove('has-action','show');}
    },DELETE_UNDO_WINDOW_MS);
    refreshUndoToast();
    return op.id;
  }

  function notifyCatalogSalesChanged(){
    window.dispatchEvent(new CustomEvent('feritapp:sales-changed'));
  }

  async function deleteSalesRowsAndVerify(ids, onDeleted){
    const expectedIds=Array.from(new Set((ids||[]).map(String)));
    if(!expectedIds.length)return [];
    let result;
    try{
      result=await sb.from('sales').delete().in('id',expectedIds).select('id');
    }catch(error){
      result={error:error};
    }

    let deletedIds=new Set((result && result.data || []).map(function(item){return String(item.id);}));
    if(result && result.error){
      // Una desconexion puede ocurrir despues del COMMIT. Consultar las filas
      // restantes evita restaurar en pantalla una venta que ya fue eliminada.
      let verification;
      try{
        verification=await sb.from('sales').select('id').in('id',expectedIds);
      }catch(verificationError){
        throw result.error;
      }
      if(!verification || verification.error)throw result.error;
      const remainingIds=new Set((verification.data||[]).map(function(item){return String(item.id);}));
      deletedIds=new Set(expectedIds.filter(function(id){return !remainingIds.has(id);}));
      if(typeof onDeleted==='function')onDeleted(deletedIds);
      if(deletedIds.size)notifyCatalogSalesChanged();
      if(remainingIds.size)throw result.error;
      return Array.from(deletedIds);
    }

    if(typeof onDeleted==='function')onDeleted(deletedIds);
    if(deletedIds.size)notifyCatalogSalesChanged();
    const missingIds=expectedIds.filter(function(id){return !deletedIds.has(id);});
    if(missingIds.length){
      throw new Error('No se pudieron confirmar todas las ventas eliminadas ('+missingIds.length+' pendientes).');
    }
    return Array.from(deletedIds);
  }

  function undoPendingDeletion(id){
    const index=pendingUndoOperations.findIndex(function(item){return item.id===id;});
    if(index<0)return;
    const op=pendingUndoOperations[index];
    clearTimeout(op.timer);
    pendingUndoOperations.splice(index,1);
    try{op.undo();}catch(error){showToast('No se pudo restaurar la vista. Actualizá la pantalla para verificar.');}
    render();
    if(pendingUndoOperations.length)refreshUndoToast();
    else showToast('Eliminación deshecha');
  }

  async function deleteSalesGroup(ids){
    const uniqueIds=Array.from(new Set(ids.map(String)));
    if(!uniqueIds.length)return;
    const removed=sales.filter(function(item){return uniqueIds.includes(String(item.id));});
    if(!removed.length){showToast('No se encontraron ventas para eliminar.');return;}
    if(removed.length!==uniqueIds.length){showToast('No se pudieron identificar todas las ventas seleccionadas. Actualizá la pantalla e intentá nuevamente.');return;}
    let confirmedDeletedIds=new Set();
    sales=sales.filter(function(item){return !uniqueIds.includes(String(item.id));});
    render();
    scheduleUndoableDeletion({
      message:(removed.length===1?'Venta eliminada.':'Ventas eliminadas: '+removed.length+'.')+' Podés deshacer',
      undo:function(){
        sales=sales.concat(removed.filter(function(item){return !confirmedDeletedIds.has(String(item.id));}));
      },
      commit:async function(){
        await deleteSalesRowsAndVerify(uniqueIds,function(ids){confirmedDeletedIds=ids;});
      }
    });
  }

  function confirmDeleteSale(item){
    return new Promise(function(resolve){
      let overlay = document.getElementById('saleDeleteDialog');
      if(!overlay){
        overlay = document.createElement('div');
        overlay.id = 'saleDeleteDialog';
        overlay.className = 'fa-dialog-backdrop';
        overlay.hidden = true;
        overlay.innerHTML = '<section class="fa-dialog" role="dialog" aria-modal="true" aria-labelledby="saleDeleteTitle" aria-describedby="saleDeleteDescription"><div class="fa-dialog-icon" aria-hidden="true">✕</div><h2 id="saleDeleteTitle">Eliminar venta</h2><p id="saleDeleteDescription"></p><div class="fa-dialog-actions"><button type="button" class="fa-dialog-cancel">Cancelar</button><button type="button" class="fa-dialog-confirm">Eliminar venta</button></div></section>';
        document.body.appendChild(overlay);
      }
      const description = overlay.querySelector('#saleDeleteDescription');
      const cancel = overlay.querySelector('.fa-dialog-cancel');
      const confirm = overlay.querySelector('.fa-dialog-confirm');
      const dialog = overlay.querySelector('.fa-dialog');
      description.textContent = '¿Querés eliminar “' + (item.articulo || 'este artículo') + '” de ' + (item.cliente || 'este cliente') + '? Esta acción no se puede deshacer.';
      overlay.hidden = false;
      document.body.classList.add('fa-dialog-open');
      let finished = false;
      function finish(value){
        if(finished) return;
        finished = true;
        overlay.hidden = true;
        document.body.classList.remove('fa-dialog-open');
        cancel.removeEventListener('click', onCancel);
        confirm.removeEventListener('click', onConfirm);
        overlay.removeEventListener('click', onBackdrop);
        document.removeEventListener('keydown', onKeydown);
        resolve(value);
      }
      function onCancel(){finish(false);}
      function onConfirm(){finish(true);}
      function onBackdrop(event){if(event.target === overlay) finish(false);}
      function onKeydown(event){if(event.key === 'Escape'){event.preventDefault();finish(false);}}
      cancel.addEventListener('click', onCancel);
      confirm.addEventListener('click', onConfirm);
      overlay.addEventListener('click', onBackdrop);
      document.addEventListener('keydown', onKeydown);
      window.requestAnimationFrame(function(){confirm.focus();});
    });
  }

  async function deleteSale(id){
    const removed=sales.filter(function(item){return String(item.id)===String(id);});
    if(!removed.length){showToast('No se encontró la venta para eliminar.');return;}
    let confirmedDeletedIds=new Set();
    sales=sales.filter(function(item){return String(item.id)!==String(id);});
    render();
    scheduleUndoableDeletion({
      message:'Venta eliminada. Podés deshacer',
      undo:function(){
        sales=sales.concat(removed.filter(function(item){return !confirmedDeletedIds.has(String(item.id));}));
      },
      commit:async function(){
        await deleteSalesRowsAndVerify([id],function(ids){confirmedDeletedIds=ids;});
      }
    });
  }

  /* ---------------- date / business-period helpers ---------------- */
  function startOfWeek(d){
    let date = new Date(d);
    let day = date.getDay();
    let diff = (day - weekStartDay + 7) % 7;
    date.setDate(date.getDate() - diff);
    date.setHours(0,0,0,0);
    return date;
  }
  function weekKey(d){
    let start = startOfWeek(d);
    return start.getFullYear() + "-" + String(start.getMonth()+1).padStart(2,'0') + "-" + String(start.getDate()).padStart(2,'0');
  }
  function previousWeekKey(referenceDate){
    const previousStart = startOfWeek(referenceDate || new Date());
    previousStart.setDate(previousStart.getDate() - 7);
    return weekKey(previousStart);
  }
  function dateKey(date){
    return date.getFullYear() + "-" + String(date.getMonth()+1).padStart(2,'0') + "-" + String(date.getDate()).padStart(2,'0');
  }
  function businessPeriodRange(value, mode){
    const date = new Date(value);
    date.setHours(0,0,0,0);
    const selectedMode = mode || workPeriodMode;
    let start, end;
    if(selectedMode === 'weekly'){
      start = startOfWeek(date);
      end = new Date(start); end.setDate(end.getDate()+7);
    }else if(selectedMode === 'biweekly'){
      start = new Date(date.getFullYear(),date.getMonth(),date.getDate() <= 15 ? 1 : 16);
      end = start.getDate() === 1 ? new Date(date.getFullYear(),date.getMonth(),16) : new Date(date.getFullYear(),date.getMonth()+1,1);
    }else{
      start = new Date(date.getFullYear(),date.getMonth(),1);
      end = new Date(date.getFullYear(),date.getMonth()+1,1);
    }
    return {start:start,end:end};
  }
  function businessPeriodKey(value, mode){
    const range = businessPeriodRange(value,mode);
    return dateKey(range.start);
  }
  function businessPeriodRangeFromKey(key, mode){
    const parts=String(key||'').split('-').map(Number);
    if(parts.length!==3 || !parts.every(Number.isFinite)) return null;
    const anchor=new Date(parts[0],parts[1]-1,parts[2]);
    return businessPeriodRange(anchor,mode);
  }
  function previousBusinessPeriodKey(referenceDate, offset){
    const range=businessPeriodRange(referenceDate || new Date());
    const previousEnd=new Date(range.start);
    previousEnd.setDate(previousEnd.getDate()-1);
    const steps=Math.max(1,Number(offset)||1);
    let cursor=previousEnd;
    for(let i=1;i<steps;i++){
      const prior=businessPeriodRange(cursor);
      cursor=new Date(prior.start);cursor.setDate(cursor.getDate()-1);
    }
    return businessPeriodKey(cursor);
  }
  function businessPeriodLabel(key){
    const range=businessPeriodRangeFromKey(key);
    if(!range) return '';
    const start=range.start;
    const last=new Date(range.end);last.setDate(last.getDate()-1);
    if(workPeriodMode==='weekly'){
      return 'Semana del ' + start.getDate() + ' ' + MESES[start.getMonth()] + ' al ' + last.getDate() + ' ' + MESES[last.getMonth()];
    }
    if(workPeriodMode==='biweekly'){
      return start.getDate() + ' al ' + last.getDate() + ' de ' + MESES_LARGO[start.getMonth()] + ' ' + start.getFullYear();
    }
    return MESES_LARGO[start.getMonth()] + ' ' + start.getFullYear();
  }
  function businessPeriodRelativeLabel(key, currentKey, previousKey){
    if(key===currentKey) return workPeriodMode==='weekly'?'Semana actual':workPeriodMode==='biweekly'?'Quincena actual':'Mes actual';
    if(key===previousKey) return workPeriodMode==='weekly'?'Semana anterior':workPeriodMode==='biweekly'?'Quincena anterior':'Mes anterior';
    return workPeriodMode==='weekly'?'Hace 2 semanas':workPeriodMode==='biweekly'?'Hace 2 quincenas':'Hace 2 meses';
  }
  function currentPeriodPhrase(){return workPeriodMode==='weekly'?'esta semana':workPeriodMode==='biweekly'?'esta quincena':'este mes';}
  function previousPeriodPhrase(){return workPeriodMode==='weekly'?'la semana anterior':workPeriodMode==='biweekly'?'la quincena anterior':'el mes anterior';}
  function periodUnit(){return workPeriodMode==='weekly'?'semana':workPeriodMode==='biweekly'?'quincena':'mes';}
  function periodUnitPlural(){return workPeriodMode==='weekly'?'semanas':workPeriodMode==='biweekly'?'quincenas':'meses';}
  function syncWorkPeriodLabels(){
    const summaryTitle=document.getElementById('workPeriodSummaryTitle');
    if(summaryTitle) summaryTitle.textContent=workPeriodMode==='weekly'?'Resumen Semanal':workPeriodMode==='biweekly'?'Resumen Quincenal':'Resumen Mensual';
    const historyTitle=document.getElementById('workPeriodHistoryTitle');
    if(historyTitle) historyTitle.textContent='Historial '+(workPeriodMode==='weekly'?'semanal':workPeriodMode==='biweekly'?'quincenal':'mensual');
    const historyDescription=document.getElementById('workPeriodHistoryDescription');
    if(historyDescription) historyDescription.textContent='Consultá los artículos y totales de los últimos tres '+periodUnitPlural()+'.';
    const managementLabel=document.getElementById('managementPeriodSalesLabel');
    if(managementLabel) managementLabel.textContent='Ventas '+currentPeriodPhrase();
    const clientSearch=document.getElementById('clientSearch');
    if(clientSearch){clientSearch.setAttribute('aria-label','Buscar clientes de '+currentPeriodPhrase());clientSearch.placeholder='Buscar cliente ('+currentPeriodPhrase()+')…';}
  }
  // La fecha real de venta se conserva. Esta fecha opcional solo determina
  // en qué período operativo se muestra el registro.
  function operationalWeekKey(item){
    if(!item) return null;
    if(item.semana_asignada){
      const assignedDate=parseDeliveryDate(item.semana_asignada);
      if(assignedDate) return businessPeriodKey(assignedDate);
    }
    const saleDate=parseDeliveryDate(item.fecha);
    return saleDate ? businessPeriodKey(saleDate) : null;
  }
  function salesForOperationalWeek(items, key){
    return (items || []).filter(function(item){ return operationalWeekKey(item)===key; });
  }
  function salesForWeek(items, key){
    return (items || []).filter(function(item){
      if(!item || !item.fecha) return false;
      const date=parseDeliveryDate(item.fecha);
      return !!date && businessPeriodKey(date)===key;
    });
  }
  function formatRange(key){
    const range=businessPeriodRangeFromKey(key);
    if(!range) return '';
    const last=new Date(range.end);last.setDate(last.getDate()-1);
    if(workPeriodMode==='monthly') return MESES_LARGO[range.start.getMonth()] + ' ' + range.start.getFullYear();
    return range.start.getDate() + ' ' + MESES[range.start.getMonth()] + ' – ' + last.getDate() + ' ' + MESES[last.getMonth()];
  }
  const MESES = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  const MESES_LARGO = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
  function formatRange(weekStartKey){
    let start = new Date(weekStartKey + "T00:00:00");
    let end = new Date(start); end.setDate(end.getDate()+6);
    return start.getDate() + " " + MESES[start.getMonth()] + " – " + end.getDate() + " " + MESES[end.getMonth()];
  }
  function money(n){
    return "$" + Number(n||0).toLocaleString('es-AR');
  }
  function monthKey(d){
    let date = new Date(d);
    return date.getFullYear() + "-" + String(date.getMonth()+1).padStart(2,'0');
  }
  function monthLabel(key){
    let parts = key.split("-");
    let y = parts[0], m = parseInt(parts[1],10) - 1;
    return MESES_LARGO[m] + " " + y;
  }

  /* ---------------- rendering ---------------- */
  function groupByWeek(useOperationalAssignment){
    let groups = {};
    sales.forEach(function(s){
      let k = useOperationalAssignment ? operationalWeekKey(s) : weekKey(parseDeliveryDate(s.fecha));
      if(!k) return;
      if(!groups[k]) groups[k] = [];
      groups[k].push(s);
    });
    return groups;
  }

  function groupByMonth(){
    let groups = {};
    sales.forEach(function(s){
      let k = monthKey(s.fecha);
      if(!groups[k]) groups[k] = [];
      groups[k].push(s);
    });
    return groups;
  }

  let compareMonthA = null, compareMonthB = null;
  let compareWeekA = null, compareWeekB = null;
  let comparePeriodMode = 'week';

  function renderPeriodComparison(){
    if(comparePeriodMode === 'week'){ renderWeekComparison(); }
    else{ renderMonthComparison(); }
  }

  document.querySelectorAll('.period-opt').forEach(function(btn){
    btn.addEventListener('click', function(){
      document.querySelectorAll('.period-opt').forEach(function(b){ b.classList.remove('active'); });
      btn.classList.add('active');
      comparePeriodMode = btn.getAttribute('data-period');
      renderPeriodComparison();
    });
  });

  function deltaHtml(a, b){
    if(!b){
      if(!a) return '<span class="delta flat">—</span>';
      return '<span class="delta up">▲ nuevo</span>';
    }
    let pct = Math.round(((a - b) / b) * 100);
    if(pct === 0) return '<span class="delta flat">0%</span>';
    let cls = pct > 0 ? 'up' : 'down';
    let arrow = pct > 0 ? '▲' : '▼';
    return '<span class="delta ' + cls + '">' + arrow + ' ' + Math.abs(pct) + '%</span>';
  }

  // ---------------- gráficos (Chart.js) ----------------
  const chartInstances = {};

  function cssVar(name){
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function destroyChart(id){
    if(chartInstances[id]){ chartInstances[id].destroy(); delete chartInstances[id]; }
  }

  function drawBarChart(canvasId, labels, values, highlightIndex, formatter, horizontal){
    destroyChart(canvasId);
    let canvas = document.getElementById(canvasId);
    if(!canvas || typeof Chart === 'undefined') return;

    let primary = cssVar('--primary');
    let secondary = cssVar('--secondary');
    let muted = cssVar('--text-muted');
    let border = cssVar('--border');

    let colors = values.map(function(v, i){ return i === highlightIndex ? secondary : primary; });
    let ctx2d = canvas.getContext('2d');
    let fills = colors.map(function(color){
      let gradient = ctx2d.createLinearGradient(0, 0, horizontal ? canvas.clientWidth : 0, horizontal ? 0 : canvas.clientHeight);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, color + 'B8');
      return gradient;
    });

    chartInstances[canvasId] = new Chart(ctx2d, {
      type: 'bar',
      data: { labels: labels, datasets: [{ data: values, backgroundColor: fills, hoverBackgroundColor: colors, borderRadius: 10, borderSkipped: false, maxBarThickness: 34, barPercentage: .72, categoryPercentage: .78 }] },
      options: {
        indexAxis: horizontal ? 'y' : 'x',
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 420, easing: 'easeOutQuart' },
        interaction: { intersect: false, mode: 'index' },
        layout: { padding: { top: 8, right: 8, bottom: 2, left: 2 } },
        plugins: {
          legend: { display: false },
          tooltip: { displayColors: false, padding: 10, cornerRadius: 10, backgroundColor: '#14263D', titleColor: '#FFFFFF', bodyColor: '#EAF2FF', callbacks: { label: function(ctx){ return formatter(ctx.parsed[horizontal ? 'x' : 'y']); } } }
        },
        scales: {
          x: { grid: { display: horizontal, color: border, drawTicks: false }, ticks: { color: muted, font: { size: 11 }, padding: 7, maxRotation: 0 }, border: { display: false } },
          y: { grid: { display: !horizontal, color: border, drawTicks: false }, ticks: { color: muted, font: { size: 11 }, padding: 8 }, border: { display: false }, beginAtZero: true }
        }
      }
    });
  }

  function drawWeeklyPaymentChart(collected, outstanding){
    destroyChart('weeklyPaymentChartCanvas');
    let canvas = document.getElementById('weeklyPaymentChartCanvas');
    if(!canvas || typeof Chart === 'undefined') return;
    let primary = cssVar('--secondary') || cssVar('--primary') || '#2BAE83';
    let warning = cssVar('--warning') || '#E7A23B';
    chartInstances['weeklyPaymentChartCanvas'] = new Chart(canvas.getContext('2d'), {
      type: 'doughnut',
      data: { labels: ['Cobrado', 'Pendiente'], datasets: [{ data: [Math.max(0, Number(collected)||0), Math.max(0, Number(outstanding)||0)], backgroundColor: [primary, warning], borderColor: cssVar('--surface') || '#FFFFFF', borderWidth: 4, hoverOffset: 5, borderRadius: 5 }] },
      options: { responsive: true, maintainAspectRatio: false, cutout: '76%', animation: { duration: 500, easing: 'easeOutQuart' }, plugins: { legend: { display: false }, tooltip: { displayColors: true, padding: 10, cornerRadius: 10, callbacks: { label: function(ctx){ let total = ctx.dataset.data.reduce(function(a,b){return a+b;},0); let value = Number(ctx.parsed)||0; let pct = total ? Math.round(value/total*100) : 0; return ' ' + ctx.label + ': ' + money(value) + ' (' + pct + '%)'; } } } } }
    });
  }

  function renderMonthComparison(){
    let wrap = document.getElementById('periodCompare');
    if(!wrap) return;

    let groups = groupByMonth();
    let keys = Object.keys(groups).sort();

    if(keys.length === 0){
      wrap.innerHTML = '<div class="empty-inline">Todavía no hay ventas suficientes para comparar meses.</div>';
      return;
    }

    let currentMK = monthKey(new Date());
    let monthStats = {};
    keys.forEach(function(k){ monthStats[k] = weekStats(groups[k]); });

    let chartKeys = keys.slice(-6);
    let chartLabels = chartKeys.map(function(k){ return MESES[parseInt(k.split("-")[1], 10) - 1]; });
    let chartValues = chartKeys.map(function(k){ return monthStats[k].total; });
    let chartHighlight = chartKeys.indexOf(currentMK);
    let chartHtml = '<div class="chart-box"><canvas id="periodChartCanvas"></canvas></div>';

    if(!compareMonthA || keys.indexOf(compareMonthA) === -1){ compareMonthA = keys[keys.length - 1]; }
    if(!compareMonthB || keys.indexOf(compareMonthB) === -1){ compareMonthB = keys.length > 1 ? keys[keys.length - 2] : keys[keys.length - 1]; }

    let optionsHtml = keys.slice().reverse().map(function(k){
      return '<option value="' + k + '">' + monthLabel(k) + '</option>';
    }).join('');

    let selectHtml = '<div class="compare-row">' +
      '<select class="compare-select" id="compareSelectA" aria-label="Comparar mes A">' + optionsHtml + '</select>' +
      '<select class="compare-select" id="compareSelectB" aria-label="Comparar mes B">' + optionsHtml + '</select>' +
    '</div>';

    let stA = monthStats[compareMonthA] || {total:0,cobrado:0,pendiente:0,count:0};
    let stB = monthStats[compareMonthB] || {total:0,cobrado:0,pendiente:0,count:0};

    let tableHtml = '<div class="compare-table-card"><table class="compare-table"><tbody>' +
      '<tr><td class="label"></td><td class="head">' + monthLabel(compareMonthA) + '</td><td class="head">' + monthLabel(compareMonthB) + '</td></tr>' +
      '<tr><td class="label">Total vendido</td><td class="num">' + money(stA.total) + '</td><td class="num">' + money(stB.total) + deltaHtml(stA.total, stB.total) + '</td></tr>' +
      '<tr><td class="label">Cobrado</td><td class="num">' + money(stA.cobrado) + '</td><td class="num">' + money(stB.cobrado) + deltaHtml(stA.cobrado, stB.cobrado) + '</td></tr>' +
      '<tr><td class="label">Pendiente</td><td class="num">' + money(stA.pendiente) + '</td><td class="num">' + money(stB.pendiente) + deltaHtml(stA.pendiente, stB.pendiente) + '</td></tr>' +
      '<tr><td class="label">Artículos vendidos</td><td class="num">' + stA.count + '</td><td class="num">' + stB.count + deltaHtml(stA.count, stB.count) + '</td></tr>' +
    '</tbody></table></div>';

    wrap.innerHTML = chartHtml + selectHtml + tableHtml;
    drawBarChart('periodChartCanvas', chartLabels, chartValues, chartHighlight, money, false);

    document.getElementById('compareSelectA').value = compareMonthA;
    document.getElementById('compareSelectB').value = compareMonthB;
    document.getElementById('compareSelectA').addEventListener('change', function(){
      compareMonthA = this.value; renderMonthComparison();
    });
    document.getElementById('compareSelectB').addEventListener('change', function(){
      compareMonthB = this.value; renderMonthComparison();
    });
  }

  function formatRangeShort(weekStartKey){
    let start = new Date(weekStartKey + "T00:00:00");
    return start.getDate() + " " + MESES[start.getMonth()];
  }

  function renderWeekComparison(){
    let wrap = document.getElementById('periodCompare');
    if(!wrap) return;

    let groups = groupByWeek();
    let keys = Object.keys(groups).sort();

    if(keys.length === 0){
      wrap.innerHTML = '<div class="empty-inline">Todavía no hay ventas suficientes para comparar semanas.</div>';
      return;
    }

    let thisWeekKey = businessPeriodKey(new Date());
    let wStats = {};
    keys.forEach(function(k){ wStats[k] = weekStats(groups[k]); });
    // La comparación principal mide importe vendido; el conteo de artículos queda en la tabla.

    let chartKeys = keys.slice(-6);
    let chartLabels = chartKeys.map(formatRangeShort);
    let chartValues = chartKeys.map(function(k){ return wStats[k].total; });
    let chartHighlight = chartKeys.indexOf(thisWeekKey);
    let latestStats = wStats[chartKeys[chartKeys.length - 1]] || {cobrado:0,pendiente:0};
    let chartHtml = '<div class="comparison-chart-heading"><strong>Importe vendido por semana</strong><span>Últimas 6 semanas</span></div><div class="chart-box chart-box-modern"><canvas id="periodChartCanvas"></canvas></div>' +
      '<div class="dashboard-payment-card">' +
      '<button class="dashboard-section-toggle dashboard-payment-toggle" type="button" data-dashboard-toggle aria-controls="weeklyPaymentContent" aria-expanded="false">' +
      '<span class="dashboard-toggle-main"><span class="dashboard-history-icon" aria-hidden="true">◒</span><span class="dashboard-toggle-copy"><span class="section-title">Cobrado vs. pendiente</span><span class="dashboard-history-subtitle">Semana más reciente con ventas</span></span></span>' +
      '<span class="dashboard-toggle-chevron" aria-hidden="true">⌄</span></button>' +
      '<div class="dashboard-collapsible-content" id="weeklyPaymentContent" hidden>' +
      '<div class="payment-chart-layout"><div class="chart-box chart-box-doughnut payment-doughnut"><canvas id="weeklyPaymentChartCanvas"></canvas><div class="payment-chart-center"><small>Total vendido</small><strong id="weeklyPaymentTotal">'+money(latestStats.cobrado+latestStats.pendiente)+'</strong></div></div>' +
      '<div class="payment-chart-legend"><div><span class="payment-legend-dot collected"></span><span>Cobrado</span><strong>'+money(latestStats.cobrado)+'</strong></div><div><span class="payment-legend-dot outstanding"></span><span>Pendiente</span><strong>'+money(latestStats.pendiente)+'</strong></div></div></div></div></div>';

    if(!compareWeekA || keys.indexOf(compareWeekA) === -1){ compareWeekA = keys[keys.length - 1]; }
    if(!compareWeekB || keys.indexOf(compareWeekB) === -1){ compareWeekB = keys.length > 1 ? keys[keys.length - 2] : keys[keys.length - 1]; }

    let optionsHtml = keys.slice().reverse().map(function(k){
      return '<option value="' + k + '">Semana del ' + formatRange(k) + '</option>';
    }).join('');

    let selectHtml = '<div class="compare-row">' +
      '<select class="compare-select" id="compareWeekSelectA" aria-label="Comparar semana A">' + optionsHtml + '</select>' +
      '<select class="compare-select" id="compareWeekSelectB" aria-label="Comparar semana B">' + optionsHtml + '</select>' +
    '</div>';

    let stA = wStats[compareWeekA] || {total:0,cobrado:0,pendiente:0,count:0};
    let stB = wStats[compareWeekB] || {total:0,cobrado:0,pendiente:0,count:0};

    let tableHtml = '<div class="compare-table-card"><table class="compare-table"><tbody>' +
      '<tr><td class="label"></td><td class="head">' + formatRange(compareWeekA) + '</td><td class="head">' + formatRange(compareWeekB) + '</td></tr>' +
      '<tr><td class="label">Artículos vendidos</td><td class="num">' + stA.count + '</td><td class="num">' + stB.count + deltaHtml(stA.count, stB.count) + '</td></tr>' +
      '<tr><td class="label">Total vendido</td><td class="num">' + money(stA.total) + '</td><td class="num">' + money(stB.total) + deltaHtml(stA.total, stB.total) + '</td></tr>' +
      '<tr><td class="label">Cobrado</td><td class="num">' + money(stA.cobrado) + '</td><td class="num">' + money(stB.cobrado) + deltaHtml(stA.cobrado, stB.cobrado) + '</td></tr>' +
      '<tr><td class="label">Pendiente</td><td class="num">' + money(stA.pendiente) + '</td><td class="num">' + money(stB.pendiente) + deltaHtml(stA.pendiente, stB.pendiente) + '</td></tr>' +
    '</tbody></table></div>';

    wrap.innerHTML = chartHtml + selectHtml + tableHtml;
    drawBarChart('periodChartCanvas', chartLabels, chartValues, chartHighlight, money, false);
    drawWeeklyPaymentChart(latestStats.cobrado, latestStats.pendiente);

    document.getElementById('compareWeekSelectA').value = compareWeekA;
    document.getElementById('compareWeekSelectB').value = compareWeekB;
    document.getElementById('compareWeekSelectA').addEventListener('change', function(){
      compareWeekA = this.value; renderWeekComparison();
    });
    document.getElementById('compareWeekSelectB').addEventListener('change', function(){
      compareWeekB = this.value; renderWeekComparison();
    });
  }

  function renderTopCategoryChart(){
    let wrap = document.getElementById('topCategoryChart');
    if(!wrap) return;

    let currentMonthKey = monthKey(new Date());
    let monthItems = sales.filter(function(s){ return monthKey(s.fecha) === currentMonthKey; });

    if(monthItems.length === 0){
      wrap.innerHTML = '<div class="empty-inline">Todavía no hay ventas este mes.</div>';
      return;
    }

    let byCat = {};
    monthItems.forEach(function(s){
      let cat = s.categoria || 'Sin categoría';
      byCat[cat] = (byCat[cat] || 0) + 1;
    });

    let ranked = Object.keys(byCat).map(function(k){ return { name: k, count: byCat[k] }; });
    ranked.sort(function(a, b){ return b.count - a.count; });

    let totalCount = ranked.reduce(function(sum, c){ return sum + c.count; }, 0);

    let html = '<div class="chart-box chart-box-doughnut">' +
      '<canvas id="categoryChartCanvas"></canvas>' +
      '<div class="doughnut-center"><div class="doughnut-total">' + totalCount + '</div><div class="doughnut-label">artículos</div></div>' +
    '</div><div class="cat-legend">';
    ranked.forEach(function(c){
      let pct = Math.round((c.count / totalCount) * 100);
      html += '<div class="cat-legend-row">' +
        '<span class="cat-dot" style="background:' + categoryColor(c.name) + '"></span>' +
        '<span class="cat-legend-name">' + escapeHtml(c.name) + '</span>' +
        '<span class="cat-legend-count">' + c.count + ' · ' + pct + '%</span>' +
      '</div>';
    });
    html += '</div>';
    wrap.innerHTML = html;

    destroyChart('categoryChartCanvas');
    let canvas = document.getElementById('categoryChartCanvas');
    if(canvas && typeof Chart !== 'undefined'){
      chartInstances['categoryChartCanvas'] = new Chart(canvas.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: ranked.map(function(c){ return c.name; }),
          datasets: [{
            data: ranked.map(function(c){ return c.count; }),
            backgroundColor: ranked.map(function(c){ return categoryColor(c.name); }),
            borderColor: cssVar('--surface'),
            borderWidth: 4,
            borderRadius: 5,
            hoverOffset: 8,
            spacing: 2
          }]
        },
        options: {
          cutout: '72%',
          maintainAspectRatio: false,
          animation: { animateRotate: true, animateScale: true, duration: 500, easing: 'easeOutQuart' },
          layout: { padding: 6 },
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: { label: function(ctx){ return ctx.label + ': ' + ctx.parsed + ' art.'; } } }
          }
        }
      });
    }
  }


  let showRankingMoney = false;
  let rankingVisibleCount = 5;
  let rankingSortBy = 'articles';
  let rankingPeriod = 'month';

  function rankingPeriodDescription(){
    const now=new Date(),year=now.getFullYear(),month=now.getMonth();
    const names=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    if(rankingPeriod==='all') return 'Todo el historial · hasta '+year;
    if(rankingPeriod==='month') return names[month].charAt(0).toUpperCase()+names[month].slice(1)+' '+year;
    if(rankingPeriod==='quarter'){
      const first=Math.floor(month/4)*4;
      return names[first].charAt(0).toUpperCase()+names[first].slice(1)+'–'+names[first+3]+' '+year;
    }
    if(rankingPeriod==='semester'){
      const first=Math.floor(month/6)*6;
      return names[first].charAt(0).toUpperCase()+names[first].slice(1)+'–'+names[first+5]+' '+year;
    }
    return 'Año '+year;
  }

  function buildRankingMedalSvg(index){
    const topThree=index<3;
    const colors=[
      {face:'#f5bd32',edge:'#ffe8a0',leaf:'#f0c35b',ribbon:'#ffc52e',ribbonDark:'#d77900',number:'#000'},
      {face:'#cbd6e6',edge:'#f5f8ff',leaf:'#d9e1ed',ribbon:'#d8e5f8',ribbonDark:'#8299bc',number:'#000'},
      {face:'#dc8750',edge:'#ffd0ad',leaf:'#e8a47a',ribbon:'#f09a5b',ribbonDark:'#a94c22',number:'#000'}
    ];
    const palette=topThree?colors[index]:{face:'#8b5cf6',edge:'#c4b5fd',leaf:'#a78bfa',ribbon:'#8b5cf6',ribbonDark:'#5531a8',number:'#fff'};
    const ribbon='<path fill="'+palette.ribbonDark+'" d="M31 48h9v28l-4.5-4-4.5 4z"/><path fill="'+palette.ribbon+'" d="M44 48h9v28l-4.5-4-4.5 4z"/>';
    const podium='<circle class="rank-medal-disc" cx="42" cy="30" r="19"/><circle class="rank-medal-inner" cx="42" cy="30" r="14.5"/><g fill="'+palette.leaf+'" stroke="'+palette.ribbonDark+'" stroke-width=".55"><path d="M27 48C17 43 14 34 19 23M57 48C67 43 70 34 65 23M27 47C31 53 36 55 42 55C48 55 53 53 57 47"/><path d="M24 43c-6-1-9-5-9-10 6 1 9 5 9 10Zm-3-8c-6-2-8-6-7-11 6 2 8 6 7 11Zm-1-8c-5-3-6-7-4-11 5 3 6 7 4 11Zm7 24c-6 0-10-3-11-8 6 0 10 3 11 8Zm-3-17c-5-3-6-7-4-11 5 3 6 7 4 11Zm33 9c6-1 9-5 9-10-6 1-9 5-9 10Zm3-8c6-2 8-6 7-11-6 2-8 6-7 11Zm1-8c5-3 6-7 4-11-5 3-6 7-4 11Zm-7 24c6 0 10-3 11-8-6 0-10 3-11 8Zm3-17c5-3 6-7 4-11-5 3-6 7-4 11Zm-4 21c-1 5-4 7-9 7 1-5 4-7 9-7Zm-8 4c-1 4-4 6-8 5 1-4 4-6 8-5Zm-14-4c1 5 4 7 9 7-1-5-4-7-9-7Zm8 4c1 4 4 6 8 5-1-4-4-6-8-5Z"/></g>';
    const rosette='<path class="rank-medal-rosette" d="M42 7C47 7 49 11 53 12C59 10 64 14 63 20C70 22 71 28 67 33C72 38 70 44 64 46C66 53 61 58 55 56C53 62 47 63 42 59C37 63 31 62 29 56C23 58 18 53 20 46C14 44 12 38 17 33C13 28 14 22 21 20C20 14 25 10 31 12C35 11 37 7 42 7Z"/><circle class="rank-medal-rosette-inner" cx="42" cy="35" r="17"/>';
    return '<svg class="rank-medal-svg '+(topThree?'rank-medal-podium':'rank-medal-rosette-svg')+'" xmlns="http://www.w3.org/2000/svg" width="104" height="104" viewBox="0 0 84 84" role="img" aria-label="Puesto '+(index+1)+'"><style>.rank-medal-disc{fill:'+palette.face+';stroke:'+palette.edge+';stroke-width:3}.rank-medal-inner{fill:none;stroke:rgba(255,255,255,.82);stroke-width:1.5}.rank-medal-rosette{fill:#8b5cf6;stroke:#d6c7ff;stroke-width:2.5}.rank-medal-rosette-inner{fill:#7048d9;stroke:rgba(255,255,255,.65);stroke-width:1.5}.rank-medal-number{fill:'+palette.number+';font:950 22px Arial,sans-serif;text-anchor:middle;dominant-baseline:middle}</style><g transform="translate(-5 -3) scale(1.12)">'+ribbon+(topThree?podium:rosette)+'<text class="rank-medal-number" x="42" y="'+(topThree?30:35)+'">'+(index+1)+'</text></g></svg>';
  }

  function loadRankingMedalImage(index){
    return new Promise(resolve=>{
      const image=new Image();
      image.onload=()=>resolve(image);
      image.onerror=()=>resolve(null);
      image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(buildRankingMedalSvg(index));
    });
  }

  function renderTopClients(){
    const wrap=document.getElementById('topClients');
    if(!wrap) return;
    const ranked=window.FeritRanking.getRankedClients(sales,{sortBy:rankingSortBy,period:rankingPeriod});
    const caption=document.getElementById('rankingPeriodCaption');
    if(caption) caption.textContent=rankingPeriodDescription();
    if(!ranked.length){
      wrap.innerHTML='<div class="empty-inline">No hay ventas registradas para este período.</div>';
      return;
    }
    const visible=ranked.slice(0,rankingVisibleCount);
    let html='<div class="rank-list">';
    visible.forEach(function(client,index){
      const podium=index<3?' rank-top-'+(index+1):'';
      const medalTopThree=index<3;
      const medalColors=[
        {face:'#f5bd32',edge:'#ffe8a0',leaf:'#f0c35b',ribbon:'#ffc52e',ribbonDark:'#d77900'},
        {face:'#cbd6e6',edge:'#f5f8ff',leaf:'#d9e1ed',ribbon:'#d8e5f8',ribbonDark:'#8299bc'},
        {face:'#dc8750',edge:'#ffd0ad',leaf:'#e8a47a',ribbon:'#f09a5b',ribbonDark:'#a94c22'}
      ];
      const medalPalette=medalTopThree?medalColors[index]:{face:'#8b5cf6',edge:'#c4b5fd',leaf:'#a78bfa',ribbon:'#8b5cf6',ribbonDark:'#5531a8'};
      const medalRibbon='<path class="rank-medal-ribbon" fill="'+medalPalette.ribbonDark+'" d="M31 48h9v28l-4.5-4-4.5 4z"/><path class="rank-medal-ribbon" fill="'+medalPalette.ribbon+'" d="M44 48h9v28l-4.5-4-4.5 4z"/>';
      const medalTopArt='<circle class="rank-medal-disc" cx="42" cy="30" r="19"/><circle class="rank-medal-inner" cx="42" cy="30" r="14.5"/><g class="rank-medal-laurels" fill="'+medalPalette.leaf+'" stroke="'+medalPalette.ribbonDark+'" stroke-width=".55"><path d="M27 48C17 43 14 34 19 23M57 48C67 43 70 34 65 23M27 47C31 53 36 55 42 55C48 55 53 53 57 47"/><path d="M24 43c-6-1-9-5-9-10 6 1 9 5 9 10Zm-3-8c-6-2-8-6-7-11 6 2 8 6 7 11Zm-1-8c-5-3-6-7-4-11 5 3 6 7 4 11Zm7 24c-6 0-10-3-11-8 6 0 10 3 11 8Zm-3-17c-5-3-6-7-4-11 5 3 6 7 4 11Zm33 9c6-1 9-5 9-10-6 1-9 5-9 10Zm3-8c6-2 8-6 7-11-6 2-8 6-7 11Zm1-8c5-3 6-7 4-11-5 3-6 7-4 11Zm-7 24c6 0 10-3 11-8-6 0-10 3-11 8Zm3-17c5-3 6-7 4-11-5 3-6 7-4 11Zm-4 21c-1 5-4 7-9 7 1-5 4-7 9-7Zm-8 4c-1 4-4 6-8 5 1-4 4-6 8-5Zm-14-4c1 5 4 7 9 7-1-5-4-7-9-7Zm8 4c1 4 4 6 8 5-1-4-4-6-8-5Z"/></g>';
      const rosetteArt='<path class="rank-medal-rosette" d="M42 7C47 7 49 11 53 12C59 10 64 14 63 20C70 22 71 28 67 33C72 38 70 44 64 46C66 53 61 58 55 56C53 62 47 63 42 59C37 63 31 62 29 56C23 58 18 53 20 46C14 44 12 38 17 33C13 28 14 22 21 20C20 14 25 10 31 12C35 11 37 7 42 7Z"/><circle class="rank-medal-rosette-inner" cx="42" cy="35" r="17"/>';
      const medal=buildRankingMedalSvg(index);
      html+='<div class="rank-item'+podium+(showRankingMoney?' has-money':'')+'">'+
        '<div class="rank-medal" aria-label="Puesto '+(index+1)+'">'+medal+'</div><div class="rank-info">'+
        '<button type="button" class="rank-name client-name-link" data-client-link="'+escapeHtml(client.name)+'">'+escapeHtml(client.name)+'</button>'+
        '<div class="rank-sub">'+client.count+(client.count===1?' artículo comprado':' artículos comprados')+'</div></div>'+
        '<div class="rank-metrics"><div class="rank-count" aria-label="'+client.count+' artículos">'+client.count+'</div>'+
        (showRankingMoney?'<div class="rank-total">'+money(client.total)+'</div>':'')+'</div></div>';
    });
    html+='</div>';
    if(ranked.length>visible.length){
      html+='<button type="button" class="reset-link" id="rankingShowMoreBtn" style="margin-top:12px;">Ver más ('+(ranked.length-visible.length)+' restantes)</button>';
    }
    wrap.innerHTML=html;
    const more=document.getElementById('rankingShowMoreBtn');
    if(more) more.addEventListener('click',function(){rankingVisibleCount+=5;renderTopClients();});
  }

  // Secciones del dashboard: alternancia accesible con delegación para sobrevivir a los re-renderizados.
  const dashboardView = document.getElementById('viewDashboard');
  if(dashboardView && !dashboardView.dataset.collapsibleReady){
    dashboardView.dataset.collapsibleReady = 'true';
    dashboardView.addEventListener('click', function(event){
      const toggle = event.target.closest('[data-dashboard-toggle]');
      if(!toggle || !dashboardView.contains(toggle)) return;
      const contentId = toggle.getAttribute('aria-controls');
      const content = contentId ? document.getElementById(contentId) : null;
      if(!content) return;
      const opening = content.hidden;
      content.hidden = !opening;
      toggle.setAttribute('aria-expanded', String(opening));
      toggle.classList.toggle('expanded', opening);
    });
  }

  const toggleRankingMoneyBtn = document.getElementById('toggleRankingMoney');
  if(toggleRankingMoneyBtn){
    toggleRankingMoneyBtn.textContent = showRankingMoney ? '💰 Ocultar montos' : '💰 Ver montos';
    toggleRankingMoneyBtn.classList.toggle('is-active', showRankingMoney);
    toggleRankingMoneyBtn.setAttribute('aria-pressed', String(showRankingMoney));
    toggleRankingMoneyBtn.addEventListener('click', function(){
      showRankingMoney = !showRankingMoney;
      toggleRankingMoneyBtn.textContent = showRankingMoney ? '💰 Ocultar montos' : '💰 Ver montos';
      toggleRankingMoneyBtn.classList.toggle('is-active', showRankingMoney);
      toggleRankingMoneyBtn.setAttribute('aria-pressed', String(showRankingMoney));
      renderTopClients();
    });
  }
  const mergeSalesClientsBtn = document.getElementById('mergeSalesClientsBtn');
  if(mergeSalesClientsBtn) mergeSalesClientsBtn.addEventListener('click', mergeClientsFromSales);
  const rankingSortControl=document.getElementById('rankingSortBy');
  const rankingPeriodControl=document.getElementById('rankingPeriod');
  if(rankingSortControl) rankingSortControl.addEventListener('change',function(){
    rankingSortBy=rankingSortControl.value;rankingVisibleCount=5;renderTopClients();
  });
  if(rankingPeriodControl) rankingPeriodControl.addEventListener('change',function(){
    rankingPeriod=rankingPeriodControl.value;rankingVisibleCount=5;renderTopClients();
  });

  async function shareCustomerRanking(){
    const ranked=window.FeritRanking.getRankedClients(sales,{sortBy:rankingSortBy,period:rankingPeriod});
    if(!ranked.length){showToast('Todavía no hay ventas para compartir el ranking.');return;}
    const dark=document.documentElement.getAttribute('data-theme')==='dark';
    const palette=dark?{
      bg1:'#171326',bg2:'#30204b',panel:'#211a32',panel2:'#302442',text:'#fffaff',
      muted:'#c8bbdf',purple:'#a98aff',cyan:'#58d7ed',line:'rgba(255,255,255,.13)'
    }:{
      bg1:'#ede8ff',bg2:'#dff6ff',panel:'#ffffff',panel2:'#f7f4ff',text:'#24183d',
      muted:'#756987',purple:'#7048f5',cyan:'#20b9df',line:'rgba(92,67,145,.15)'
    };
    const rows=ranked.slice(0,8),W=1080,top=455;
    const rowHeights=rows.map((_,index)=>index<3?82:70);
    const totalRowsHeight=rowHeights.reduce((sum,height)=>sum+height,0)+Math.max(0,rows.length-1)*10;
    const medalImages=await Promise.all(rows.map((_,index)=>loadRankingMedalImage(index)));
    const H=Math.max(1120,top+totalRowsHeight+235);
    const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
    const ctx=canvas.getContext('2d');
    if(!ctx){showToast('No se pudo preparar la imagen del ranking.');return;}
    const rr=(x,y,w,h,r)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);};
    const grad=(x,y,x2,y2,stops)=>{const g=ctx.createLinearGradient(x,y,x2,y2);stops.forEach(s=>g.addColorStop(s[0],s[1]));return g;};
    const fit=(value,max,font)=>{ctx.font=font;let t=String(value||'Sin nombre');while(ctx.measureText(t).width>max&&t.length>4)t=t.slice(0,-2)+'…';return t;};
    ctx.fillStyle=grad(0,0,W,H,[[0,palette.bg1],[.52,palette.bg2],[1,palette.bg1]]);ctx.fillRect(0,0,W,H);
    ctx.save();ctx.globalAlpha=dark?.24:.34;
    ctx.fillStyle=palette.purple;ctx.beginPath();ctx.arc(1010,85,260,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=dark?.17:.26;ctx.fillStyle=palette.cyan;ctx.beginPath();ctx.arc(40,H-40,300,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.save();ctx.shadowColor='rgba(32,18,65,.22)';ctx.shadowBlur=55;ctx.shadowOffsetY=18;
    ctx.fillStyle=palette.panel;rr(34,34,W-68,H-68,42);ctx.fill();ctx.restore();
    ctx.strokeStyle=palette.line;ctx.lineWidth=2;rr(34,34,W-68,H-68,42);ctx.stroke();

    const logo=await new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src='assets/images/feritapp-icon.png';});
    if(logo){ctx.save();ctx.beginPath();ctx.arc(112,116,42,0,Math.PI*2);ctx.clip();ctx.drawImage(logo,70,74,84,84);ctx.restore();}
    else{ctx.fillStyle=grad(70,74,154,158,[[0,palette.purple],[1,palette.cyan]]);rr(70,74,84,84,26);ctx.fill();}
    ctx.textAlign='left';ctx.fillStyle=palette.text;ctx.font='800 38px Arial';ctx.fillText('FeritApp',178,111);
    ctx.fillStyle=palette.muted;ctx.font='600 21px Arial';ctx.fillText('Vendé. Organizá. Crecé.',180,145);
    ctx.save();ctx.fillStyle=grad(82,190,470,190,[[0,palette.purple],[1,palette.cyan]]);rr(82,184,390,42,21);ctx.fill();
    ctx.fillStyle='#fff';ctx.font='800 17px Arial';ctx.textAlign='center';ctx.fillText('🏆  CLIENTES DESTACADOS',277,212);ctx.restore();
    ctx.textAlign='left';ctx.fillStyle=palette.text;ctx.font='900 58px Arial';ctx.fillText('Ranking de clientes',82,302);
    ctx.fillStyle=palette.muted;ctx.font='600 25px Arial';ctx.fillText(rankingPeriodDescription(),85,350);
    ctx.fillStyle=grad(82,390,998,390,[[0,palette.purple],[1,palette.cyan]]);rr(82,390,916,6,3);ctx.fill();

    rows.forEach((client,index)=>{
      const y=top+rowHeights.slice(0,index).reduce((sum,height)=>sum+height+10,0),topThree=index<3,rowHeight=rowHeights[index];
      const metals=[
        ['#fff1a3','#ffc52e','#d77900'],
        ['#ffffff','#d8e5f8','#8299bc'],
        ['#ffdfc1','#f09a5b','#a94c22']
      ];
      const colors=metals[index]||[dark?'#c4b5fd':'#8b5cf6',dark?'#22d3ee':'#06b6d4',dark?'#5531a8':'#4c2aa8'];
      const rowX=82,rowY=y,rowW=916,rowHgt=rowHeight,rowRadius=topThree?18:15;
      ctx.save();
      const podiumFills=[
        [[0,'#30204b'],[.5,'#211a32'],[1,'#30204b']],
        [[0,'#30204b'],[.5,'#211a32'],[1,'#30204b']],
        [[0,'#30204b'],[.5,'#211a32'],[1,'#30204b']]
      ];
      const podiumStrokes=['#ffd35b','#c7d6eb','#e8a078'];
      const podiumGlows=['rgba(255,190,45,.72)','rgba(177,202,235,.78)','rgba(232,145,91,.72)'];
      ctx.shadowColor=topThree?podiumGlows[index]:'rgba(32,18,65,.08)';
      ctx.shadowBlur=topThree?22:0;ctx.shadowOffsetY=topThree?2:0;
      ctx.fillStyle=topThree?grad(rowX,rowY,rowX+rowW,rowY+rowHgt,podiumFills[index]):palette.panel2;
      rr(rowX,rowY,rowW,rowHgt,rowRadius);ctx.fill();
      ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;
      ctx.strokeStyle=topThree?podiumStrokes[index]:palette.line;
      ctx.lineWidth=topThree?3:1.5;rr(rowX,rowY,rowW,rowHgt,rowRadius);ctx.stroke();
      if(topThree){
        ctx.strokeStyle=index===0?'rgba(255,255,255,.95)':index===1?'rgba(255,255,255,.98)':'rgba(255,246,238,.98)';
        ctx.lineWidth=1;rr(rowX+4,rowY+4,rowW-8,rowHgt-8,Math.max(8,rowRadius-4));ctx.stroke();
      }
      ctx.restore();

      // La imagen usa exactamente el mismo SVG que el ranking de la app.
      const medalImage=medalImages[index];
      if(medalImage){
        ctx.save();
        ctx.shadowColor='rgba(30,18,55,.28)';ctx.shadowBlur=7;ctx.shadowOffsetY=3;
        const medalSize=topThree?66:54;
        ctx.drawImage(medalImage,rowX+22,rowY+(rowHgt-medalSize)/2,medalSize,medalSize);
        ctx.restore();
      }

      const name=fit(client.name,620,'800 29px Arial');
      const centerTextX=W/2;
      ctx.textAlign='center';ctx.textBaseline='alphabetic';
      ctx.fillStyle=topThree?['#f5d77b','#d7e2f5','#f2b58e'][index]:palette.text;
      // La imagen compartida es pública: solo revela puesto y nombre, nunca métricas ni importes.
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=topThree?['#8b650f','#596b83','#895034'][index]:palette.text;ctx.font='800 29px Arial';ctx.fillText(name,centerTextX,y+rowHgt/2);
      const labels=['1° LUGAR','2° LUGAR','3° LUGAR','4° LUGAR','5° LUGAR','6° LUGAR','7° LUGAR','8° LUGAR'];
      ctx.textAlign='right';ctx.textBaseline='middle';ctx.fillStyle=palette.muted;ctx.font='800 14px Arial';ctx.fillText(labels[index],965,y+rowHgt/2);
      ctx.restore();
    });

    const footerY=H-132;ctx.textAlign='center';ctx.fillStyle=palette.text;ctx.font='800 25px Arial';
    ctx.fillText('¡Gracias por ser parte de este crecimiento!',W/2,footerY);
    ctx.fillStyle=palette.muted;ctx.font='600 18px Arial';ctx.fillText('Compartido desde FeritApp',W/2,footerY+36);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob){showToast('No se pudo generar la imagen del ranking.');return;}
    const file=new File([blob],'ranking-feritapp.png',{type:'image/png'});
    const textMsg='🏆 Ranking de clientes de mi tienda en FeritApp';
    if(navigator.canShare&&navigator.canShare({files:[file]})&&navigator.share){
      try{await navigator.share({files:[file],text:textMsg});return;}
      catch(error){if(error&&error.name==='AbortError')return;}
    }
    if(navigator.share){
      try{await navigator.share({title:'Ranking de clientes',text:textMsg});}
      catch(error){if(error&&error.name==='AbortError')return;}
    }
    const url=URL.createObjectURL(blob),anchor=document.createElement('a');
    anchor.href=url;anchor.download=file.name;document.body.appendChild(anchor);anchor.click();anchor.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    showToast('Ranking descargado como imagen para compartir en tus redes.');
  }
  const shareRankingBtn=document.getElementById('shareRankingBtn');
  if(shareRankingBtn) shareRankingBtn.addEventListener('click',function(){
    shareCustomerRanking().catch(function(error){
      console.error('No se pudo compartir el ranking:',error);
      showToast('No se pudo generar la imagen del ranking. Intentá nuevamente.');
    });
  });

  function weekStats(items){
    let total=0, cobrado=0, pendiente=0;
    items.forEach(function(i){
      total += Number(i.precio)||0;
      if(i.pagado) cobrado += Number(i.precio)||0;
      else pendiente += Number(i.precio)||0;
    });
    return {total:total, cobrado:cobrado, pendiente:pendiente, count:items.length};
  }

  async function moveWeeklySummaryClientToCurrentWeek(name){
    const clientName=(name || '').trim();
    const currentKey=businessPeriodKey(new Date());
    const previousKey=previousBusinessPeriodKey();
    const items=salesForOperationalWeek(sales,previousKey).filter(function(item){
      return (item.cliente || 'Sin nombre').trim()===clientName;
    });
    if(!items.length){showToast('No hay ventas de este cliente en '+previousPeriodPhrase()+'.');return;}
    const updates=items.map(function(item){return {item:item,oldAssignment:item.semana_asignada || null};});
    const completed=[];
    try{
      // Solo se actualiza la semana operativa; la fecha real de la venta queda intacta.
      for(const update of updates){
        const result=await sb.from('sales').update({semana_asignada:currentKey}).eq('id',update.item.id).select('id,semana_asignada');
        if(result.error) throw result.error;
        if(!result.data || result.data.length!==1) throw new Error('No se pudo confirmar la reasignación de una venta.');
        completed.push({id:update.item.id,oldAssignment:update.oldAssignment});
        update.newAssignment=result.data[0].semana_asignada || currentKey;
      }
      updates.forEach(function(update){update.item.semana_asignada=update.newAssignment;});
      render();
      if(currentView==='deliveries') renderDeliveriesView();
      showToast('Cliente movido al período actual');
    }catch(error){
      // Revertir únicamente la asignación realizada en esta operación, nunca la fecha real.
      for(let i=completed.length-1;i>=0;i--){
        try{await sb.from('sales').update({semana_asignada:completed[i].oldAssignment}).eq('id',completed[i].id);}catch(rollbackError){}
      }
      console.error('No se pudo mover el cliente al período actual:',error);
      showToast('No se pudo mover. Verificá la migración de Supabase.');
      try{await loadSales();render();}catch(refreshError){}
    }
  }

  function renderDashboardTasks(items){
    let wrap = document.getElementById('dashboardTasks');
    if(!wrap) return;

    let unpaid = items.filter(function(s){ return !s.pagado; }).sort(function(a,b){ return Number(b.precio||0) - Number(a.precio||0); });
    // Agrupar los artículos pendientes por cliente para no repetir al mismo cliente una vez por producto.
    let unpaidByClient = {};
    unpaid.forEach(function(s){
      let name = (s.cliente || '').trim() || 'Sin nombre';
      if(!unpaidByClient[name]) unpaidByClient[name] = {name:name, total:0, items:0};
      unpaidByClient[name].total += Number(s.precio)||0;
      unpaidByClient[name].items += 1;
    });
    let unpaidClients = Object.keys(unpaidByClient).map(function(k){ return unpaidByClient[k]; })
      .sort(function(a,b){ return b.total-a.total; });
    let recipients = {};
    items.forEach(function(s){
      let name = s.retira === 'otro' && s.tercero ? s.tercero : (s.cliente || 'Sin nombre');
      if(!recipients[name]) recipients[name] = {name:name, count:0, items:0, pending:0};
      recipients[name].count += 1;
      recipients[name].items += 1;
      if(!s.pagado) recipients[name].pending += Number(s.precio)||0;
    });
    let deliveryPeople = Object.keys(recipients).map(function(k){ return recipients[k]; });
    let recipientCount = deliveryPeople.length;
    let unpaidTotal = unpaid.reduce(function(sum,s){ return sum + (Number(s.precio)||0); },0);

    if(unpaid.length === 0 && items.length === 0){
      wrap.innerHTML = '<div class="dashboard-task is-clear"><div class="dashboard-task-icon">✨</div><div class="dashboard-task-copy"><div class="dashboard-task-title">Todo listo por ahora</div><div class="dashboard-task-sub">Todavía no hay ventas '+currentPeriodPhrase()+'. Podés empezar registrando una nueva venta.</div><button type="button" class="dashboard-task-action" data-dashboard-action="new-sale">+ Registrar primera venta</button></div></div>';
      bindDashboardTaskActions(wrap);
      return;
    }

    let html = '<div class="dashboard-task-list">';

    if(unpaid.length){
      html += '<article class="dashboard-task dashboard-task-expandable" data-dashboard-expand-card="payments" aria-expanded="false">' +
        '<button type="button" class="dashboard-task-trigger" data-dashboard-expand="payments" aria-expanded="false">' +
          '<span class="dashboard-task-icon">💳</span>' +
          '<span class="dashboard-task-copy"><span class="dashboard-task-title">' + unpaidClients.length + ' ' + (unpaidClients.length === 1 ? 'cliente con cobro pendiente' : 'clientes con cobro pendiente') + '</span>' +
          '<span class="dashboard-task-sub">Tenés ' + money(unpaidTotal) + ' por cobrar.</span></span>' +
          '<span class="dashboard-task-value">' + money(unpaidTotal) + '</span>' +
          '<span class="dashboard-task-chevron" aria-hidden="true">⌄</span>' +
        '</button>' +
        '<div class="dashboard-task-details" data-dashboard-details="payments" hidden>' +
          '<div class="dashboard-detail-heading">Quiénes deben</div>';
      unpaidClients.slice(0,5).forEach(function(client){
        let itemLabel = client.items + ' ' + (client.items === 1 ? 'artículo pendiente' : 'artículos pendientes');
        html += '<div class="dashboard-pending-row"><span class="dashboard-pending-name"><button type="button" class="dashboard-client-link" data-dashboard-client="' + escapeHtml(client.name === 'Sin nombre' ? '' : client.name) + '">' + escapeHtml(client.name) + '</button><span>' + itemLabel + '</span></span><span class="dashboard-pending-money">' + money(client.total) + '</span></div>';
      });
      if(unpaidClients.length > 5){ html += '<div class="dashboard-detail-more">+' + (unpaidClients.length-5) + ' clientes más</div>'; }
      html += '<button type="button" class="dashboard-task-action" data-dashboard-action="payments">Ver todas las ventas pendientes →</button></div></article>';
    }else{
      html += '<article class="dashboard-task is-clear"><div class="dashboard-task-icon">✓</div><div class="dashboard-task-copy"><div class="dashboard-task-title">No hay pagos pendientes</div><div class="dashboard-task-sub">Todas las ventas de '+currentPeriodPhrase()+' figuran como pagadas.</div></div></article>';
    }

    if(deliveryPeople.length){
      html += '<article class="dashboard-task dashboard-task-expandable" data-dashboard-expand-card="delivery" aria-expanded="false">' +
        '<button type="button" class="dashboard-task-trigger" data-dashboard-expand="delivery" aria-expanded="false">' +
          '<span class="dashboard-task-icon">📦</span>' +
          '<span class="dashboard-task-copy"><span class="dashboard-task-title">' + recipientCount + ' ' + (recipientCount === 1 ? 'persona' : 'personas') + ' para gestionar</span>' +
          '<span class="dashboard-task-sub">Abrí el detalle para ver quién retira cada venta.</span></span>' +
          '<span class="dashboard-task-value">' + items.length + ' ' + (items.length === 1 ? 'art.' : 'arts.') + '</span>' +
          '<span class="dashboard-task-chevron" aria-hidden="true">⌄</span>' +
        '</button>' +
        '<div class="dashboard-task-details" data-dashboard-details="delivery" hidden>' +
          '<div class="dashboard-detail-heading">Quiénes tienen entregas</div>';
      deliveryPeople.slice(0,5).forEach(function(person){
        html += '<div class="dashboard-pending-row"><span class="dashboard-pending-name"><button type="button" class="dashboard-client-link" data-dashboard-client="' + escapeHtml(person.name) + '">' + escapeHtml(person.name) + '</button><span>' + person.items + ' ' + (person.items === 1 ? 'artículo' : 'artículos') + '</span></span><span class="dashboard-pending-money">' + (person.pending ? 'Debe ' + money(person.pending) : 'Pagado') + '</span></div>';
      });
      if(deliveryPeople.length > 5){ html += '<div class="dashboard-detail-more">+' + (deliveryPeople.length-5) + ' personas más</div>'; }
      html += '<button type="button" class="dashboard-task-action" data-dashboard-action="delivery">Ver todas las entregas →</button></div></article>';
    }

    html += '</div>';
    wrap.innerHTML = html;
    bindDashboardTaskActions(wrap);
    bindDashboardExpanders(wrap);
    wrap.querySelectorAll('[data-dashboard-client]').forEach(function(btn){
      btn.addEventListener('click', function(e){ e.stopPropagation(); let name = btn.getAttribute('data-dashboard-client'); if(name) openClientDetails(name); });
    });
  }

  function bindDashboardExpanders(root){
    root.querySelectorAll('[data-dashboard-expand]').forEach(function(trigger){
      trigger.addEventListener('click', function(){
        let type = trigger.getAttribute('data-dashboard-expand');
        let card = root.querySelector('[data-dashboard-expand-card="' + type + '"]');
        let details = root.querySelector('[data-dashboard-details="' + type + '"]');
        if(!card || !details) return;
        let expanded = card.getAttribute('aria-expanded') === 'true';
        card.setAttribute('aria-expanded', expanded ? 'false' : 'true');
        trigger.setAttribute('aria-expanded', expanded ? 'false' : 'true');
        details.hidden = expanded;
      });
    });
  }

  function bindDashboardTaskActions(root){
    root.querySelectorAll('[data-dashboard-action]').forEach(function(btn){
      btn.addEventListener('click', function(e){
        e.stopPropagation();
        let action = btn.getAttribute('data-dashboard-action');
        if(action === 'new-sale'){ openSheet(); return; }
        if(action === 'delivery'){ switchView('deliveries'); return; }
        switchView('sales');
        if(action !== 'delivery'){
          let itemsBtn = document.querySelector('[data-salestab="items"]');
          if(itemsBtn) itemsBtn.click();
          setTimeout(function(){
            let firstPending = document.querySelector('#currentWeekTable .pay-toggle.pending');
            if(firstPending){ firstPending.scrollIntoView({behavior:'smooth',block:'center'}); }
          }, 80);
        }
      });
    });
  }

  function renderSalesTable(items, editable){
    if(!items.length){
      return '<div class="empty-inline">Sin artículos registrados.</div>';
    }

    /*
     * Desktop: keep the familiar compact table.
     * Mobile: use one card per sale so the status and actions never fall
     * outside the viewport. No horizontal scrolling is needed on phones.
     */
    let desktop = '<div class="table-card sales-table-desktop"><div class="table-wrap"><table class="sales-table"><thead><tr>' +
      '<th>Artículo</th><th>Cliente</th><th class="num">Precio</th><th>Estado</th><th></th>' +
      '</tr></thead><tbody>';

    let mobile = '<div class="sales-cards-mobile">';

    items.forEach(function(item){
      let fechaTxt = new Date(item.fecha).toLocaleDateString('es-AR', {weekday:'short', day:'numeric', month:'short'});
      let cat = item.categoria || 'Sin categoría';
      let retiraHtml = item.retira === 'otro'
        ? '<div class="retira-info other">↳ Retira: ' + escapeHtml(item.tercero) + '</div>'
        : '<div class="retira-info same">↳ Retira el mismo cliente</div>';
      let statusClass = item.pagado ? 'paid' : 'pending';
      let statusText = item.pagado ? 'Pagado' : 'Pendiente';

      desktop += '<tr>' +
        '<td>' +
          '<div class="item-name">' + escapeHtml(item.articulo) + '</div>' +
          '<span class="cat-badge"><span class="cat-dot" style="background:' + categoryColor(cat) + '"></span>' + escapeHtml(cat) + '</span>' +
          '<div class="item-meta">' + fechaTxt + '</div>' +
        '</td>' +
        '<td><button type="button" class="client-name client-name-link" data-client-link="' + escapeHtml(item.cliente || 'Sin nombre') + '">' + escapeHtml(item.cliente || 'Sin nombre') + '</button>' + retiraHtml + '</td>' +
        '<td class="num price-cell">' + money(item.precio) + '</td>' +
        '<td><button class="pay-toggle ' + statusClass + '" data-toggle-pay="' + item.id + '">' + statusText + '</button></td>' +
        '<td><div class="row-actions">' +
          (editable ? '<button class="edit-btn" data-edit="' + item.id + '" aria-label="Editar">✎</button>' : '') +
          '<button class="del-btn" data-del="' + item.id + '" aria-label="Eliminar">✕</button>' +
        '</div></td>' +
      '</tr>';

      mobile += '<article class="sale-card-mobile">' +
        '<div class="sale-card-main">' +
          '<button type="button" class="sale-card-client client-name-link" data-client-link="' + escapeHtml(item.cliente || 'Sin nombre') + '">' + escapeHtml(item.cliente || 'Sin nombre') + '</button>' +
          '<div class="sale-card-item">' + escapeHtml(item.articulo) + '</div>' +
          '<div class="sale-card-meta">' +
            '<span class="sale-card-category"><span class="cat-dot" style="background:' + categoryColor(cat) + '"></span>' + escapeHtml(cat) + '</span>' +
            '<span>' + fechaTxt + '</span>' +
          '</div>' +
          retiraHtml +
        '</div>' +
        '<div class="sale-card-side">' +
          '<div class="sale-card-total">' + money(item.precio) + '</div>' +
          '<button class="pay-toggle ' + statusClass + ' sale-card-status" data-toggle-pay="' + item.id + '">' + statusText + '</button>' +
          '<div class="sale-card-actions">' +
            (editable ? '<button class="edit-btn" data-edit="' + item.id + '" aria-label="Editar">✎</button>' : '') +
            '<button class="del-btn" data-del="' + item.id + '" aria-label="Eliminar">✕</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    });

    desktop += '</tbody></table></div></div>';
    mobile += '</div>';
    return desktop + mobile;
  }

  function renderSalesGroupedByClient(items, idPrefix){
    idPrefix = idPrefix || "sales-current";
    if(!items.length) return '<div class="empty-inline">No hay ventas registradas en este período.</div>';
    const isManagement = idPrefix === 'management';
    const isDeliveries = idPrefix === 'deliveries';
    const isWeeklySummary = idPrefix === 'weekly-summary';
    const isDashboardHistory = idPrefix.indexOf('dashboard-history-') === 0;
    const readOnly = isWeeklySummary || isDashboardHistory;
    const showClientActions = isManagement && !readOnly;
    const showPaymentControl = isManagement || isWeeklySummary;
    const showItemActions = !readOnly && !isManagement;
    // Se calcula una sola vez por render, no una vez por cliente/artículo.
    const previousKey = isWeeklySummary ? previousBusinessPeriodKey() : null;
    const groups = {};
    items.forEach(function(item){ const key = (item.cliente || 'Sin nombre').trim(); (groups[key] ||= []).push(item); });
    let html = '<div class="sales-client-groups">';
    Object.keys(groups).sort(function(a,b){return a.localeCompare(b,'es');}).forEach(function(name, idx){
      const list = groups[name].slice().sort(function(a,b){return new Date(b.fecha)-new Date(a.fecha);});
      // Una única pasada calcula tanto el total como el pendiente del cliente.
      const totals = list.reduce(function(acc,x){
        const price = Number(x.precio)||0;
        acc.total += price;
        if(!x.pagado) acc.pending += price;
        return acc;
      }, {total:0,pending:0});
      const total = totals.total;
      const pending = totals.pending;
      const id = idPrefix + '-client-group-' + idx;
      const pickup = list.find(function(x){ return x.retira === 'otro' && x.tercero; });
      const pickupLabel = pickup ? ('Retira: ' + pickup.tercero) : ('Retira: ' + name + ' (cliente)');
      const delivered = list.every(function(x){ return !!x.entregado; });
      const managementActions = showClientActions ? '<aside class="management-client-right"><button type="button" class="management-messenger-btn" data-open-messenger="'+escapeHtml(name)+'" aria-label="Abrir Messenger para '+escapeHtml(name)+'"><svg viewBox="0 0 24 24" aria-hidden="true" class="messenger-brand-icon"><path d="M12 2C6.25 2 2 6.13 2 11.45c0 2.98 1.42 5.57 3.65 7.28.19.15.31.4.32.65l.06 2.02c.02.32.35.53.64.41l2.25-.99c.19-.08.39-.1.59-.04.79.22 1.63.34 2.49.34 5.75 0 10-4.13 10-9.45S17.75 2 12 2Zm1.02 12.72-2.55-2.72a.8.8 0 0 0-.96-.15l-3.05 1.63c-.32.17-.66-.2-.44-.49l3.25-4.34a1.2 1.2 0 0 1 1.83-.13l2.55 2.72a.8.8 0 0 0 .96.15l3.05-1.63c.32-.17.66.2.44.49l-3.25 4.34a1.2 1.2 0 0 1-1.83.13Z"/></svg><span>Messenger</span></button><button type="button" data-share-client="'+escapeHtml(name)+'">▣ Comprobante</button><button type="button" data-add-client-sale="'+escapeHtml(name)+'">Editar Venta</button></aside>' : '';
      const expandOnly = isDashboardHistory ? ' dashboard-history-client-group' : (isWeeklySummary ? ' weekly-summary-client-group' : '');
      const summaryIsPreviousWeek = isWeeklySummary;
      const deliveryStatus = isDeliveries
        ? '<button type="button" class="delivery-status '+(delivered?'paid':'pending')+'" data-client="'+escapeHtml(name)+'" data-set-delivery="'+(delivered?'pending':'delivered')+'">'+(delivered?'Entregado':'Por Entregar')+'</button>'
        : (summaryIsPreviousWeek ? '<span class="delivery-status weekly-summary-delivery-status '+(delivered?'paid':'pending')+'" data-weekly-delivery-status="'+(delivered?'delivered':'pending')+'">'+(delivered?'Entregado':'Por Entregar')+'</span>' : '');
      html += '<section class="sales-client-group'+expandOnly+'"><div class="sales-client-group-header"><button type="button" class="sales-client-group-trigger" data-sales-group="'+id+'" aria-expanded="false" aria-label="Ver compras de '+escapeHtml(name)+'"><span class="client-avatar">'+escapeHtml((name.charAt(0)||'C').toUpperCase())+'</span><span class="sales-client-group-copy"><strong>'+escapeHtml(name)+'</strong><small>'+list.length+' '+(list.length===1?'artículo':'artículos')+' · '+money(total)+'</small><small class="sales-retira-label">'+escapeHtml(pickupLabel)+'</small></span></button><div class="sales-group-statuses">'+(showPaymentControl ? '<button type="button" class="delivery-status '+(pending===0?'paid':'pending')+'" data-set-payment="'+escapeHtml(name)+'">'+(pending===0?'Abonado':'Pendiente de Pago')+'</button>' : '<span class="delivery-status '+(pending===0?'paid':'pending')+'">'+(pending===0?'Abonado':'Pendiente de Pago')+'</span>')+deliveryStatus+'<button type="button" class="sales-group-chevron" data-sales-group="'+id+'" aria-label="Expandir o contraer" aria-expanded="false">⌄</button></div></div><div class="sales-client-group-content '+(isManagement?'management-expanded-layout':'')+'" id="'+id+'" hidden>'+(isManagement?'<div class="management-items-column"><div class="management-last-purchase"><strong>Última compra</strong><span>'+ (list[0].fecha ? new Date(list[0].fecha).toLocaleDateString('es-AR',{day:'numeric',month:'short'}) : 'Sin fecha') +'</span></div>':'');
      list.forEach(function(item){ const cat=item.categoria||'Sin categoría'; const date=item.fecha?new Date(item.fecha).toLocaleDateString('es-AR',{day:'numeric',month:'short'}):'';
        html += '<article class="sales-group-item"'+(isManagement?' data-sale-id="'+escapeHtml(item.id)+'" tabindex="0" role="button" aria-label="Venta de '+escapeHtml(item.articulo||'artículo')+'. Mantener presionado o pulsar Enter para habilitar eliminar"':'')+'><div class="sales-group-item-main"><strong>'+escapeHtml(item.articulo||'Artículo')+'</strong><small>'+escapeHtml(cat)+' · '+date+'</small></div><div class="sales-group-item-side"><strong>'+money(item.precio)+'</strong>'+(!showItemActions?'':'<button class="pay-toggle '+(item.pagado?'paid':'pending')+'" data-toggle-pay="'+item.id+'">'+(item.pagado?'Abonado':'Pendiente de Pago')+'</button>')+(showItemActions?'<span class="row-actions"><button class="edit-btn" data-edit="'+item.id+'" aria-label="Editar artículo">✎</button></span>':'')+'</div></article>';
      });
      html += '<div class="sales-group-total"><span>Total</span><strong>'+money(total)+'</strong></div>'+(isManagement?'</div>'+managementActions+'</div>':'')+'</div></section>';
    });
    html += '</div>';
    return html;
  }

  function bindTableEvents(root){
    function resetDeleteSelection(card){
      if(!card) return;
      const toggle=card.querySelector('.sales-group-chevron');
      if(toggle){toggle.removeAttribute('data-delete-target-ids');toggle.removeAttribute('title');toggle.textContent='⌄';toggle.classList.remove('delete-selected');toggle.setAttribute('aria-label','Expandir o contraer');}
    }
    function selectDeleteTarget(card){
      if(!card) return;
      root.querySelectorAll('.sales-client-group').forEach(function(other){if(other!==card) resetDeleteSelection(other);});
      resetDeleteSelection(card);
      const ids=Array.from(card.querySelectorAll('.sales-group-item[data-sale-id]')).map(function(item){return item.getAttribute('data-sale-id');}).filter(Boolean);
      const toggle=card.querySelector('.sales-group-chevron');
      if(toggle && ids.length){
        toggle.setAttribute('data-delete-target-ids',ids.join(','));
        toggle.textContent='✕';
        toggle.classList.add('delete-selected');
        toggle.setAttribute('title','Eliminar ventas de este cliente');
        const title=card.querySelector('.sales-client-group-copy strong');
        toggle.setAttribute('aria-label','Eliminar las ventas de '+(title?title.textContent.trim():'este cliente'));
        card.dataset.deleteSelectionTriggered='true';
        showToast('Tocá la X para eliminar.',2200);
      }
    }
    root.querySelectorAll('button[data-sales-group]').forEach(function(btn){ btn.addEventListener('click', function(event){
      event.preventDefault(); event.stopPropagation();
      const idsValue=btn.getAttribute('data-delete-target-ids');
      if(idsValue){
        const ids=idsValue.split(',').filter(Boolean);
        const card=btn.closest('.sales-client-group');
        const title=card && card.querySelector('.sales-client-group-copy strong');
        const clientName=title?title.textContent.trim():'este cliente';
        const matching=sales.filter(function(item){return ids.includes(String(item.id));});
        resetDeleteSelection(card);
        if(!matching.length) return;
        confirmDeleteClientSales(clientName,matching.length).then(function(confirmed){if(confirmed) deleteSalesGroup(ids);});
        return;
      }
      const groupId=btn.getAttribute('data-sales-group'); const panel=document.getElementById(groupId); if(!panel)return; const opening=panel.hidden; panel.hidden=!opening; root.querySelectorAll('button[data-sales-group="'+groupId+'"]').forEach(function(toggle){toggle.setAttribute('aria-expanded',String(opening));toggle.classList.toggle('expanded',opening);});
    }); });
    // La pulsación se registra en la cabecera principal de la tarjeta del cliente,
    // no sobre los artículos del detalle expandido.
    root.querySelectorAll('.sales-client-group-header').forEach(function(header){
      const card=header.closest('.sales-client-group');
      if(!card || !card.querySelector('.sales-group-item[data-sale-id]')) return;
      let pressTimer=null, startX=0, startY=0, longPressTriggered=false;
      const clearPress=function(){if(pressTimer!==null){window.clearTimeout(pressTimer);pressTimer=null;}};
      header.addEventListener('pointerdown',function(event){
        if(event.target && event.target.closest('.sales-group-chevron,[data-set-payment],[data-open-messenger],[data-share-client],[data-add-client-sale]')) return;
        if(event.isPrimary===false || (event.button!==undefined && event.button!==0)) return;
        clearPress(); startX=event.clientX; startY=event.clientY; longPressTriggered=false;
        pressTimer=window.setTimeout(function(){
          pressTimer=null; longPressTriggered=true;
          selectDeleteTarget(card);
        },650);
      });
      header.addEventListener('pointermove',function(event){if(pressTimer!==null && (Math.abs(event.clientX-startX)>18 || Math.abs(event.clientY-startY)>18)) clearPress();});
      header.addEventListener('pointerup',function(){clearPress();});
      header.addEventListener('pointercancel',function(){clearPress();});
      header.addEventListener('lostpointercapture',function(){clearPress();});
      header.addEventListener('contextmenu',function(event){event.preventDefault();});
      header.addEventListener('click',function(event){
        if(longPressTriggered){longPressTriggered=false;event.preventDefault();event.stopPropagation();}
        if(card.dataset.deleteSelectionTriggered==='true' && event.target.closest('.sales-client-group-trigger')){delete card.dataset.deleteSelectionTriggered;event.preventDefault();event.stopPropagation();}
      },true);
      header.addEventListener('keydown',function(event){if(event.key==='Escape'){resetDeleteSelection(card);}});
    });
    // Resumen Semanal: la pulsación larga puede iniciarse en casi toda la tarjeta.
    // El menú queda al pie, centrado, y se cierra al tocar fuera de él/tarjeta.
    function closeWeeklySummaryMenus(){
      root.querySelectorAll('.weekly-summary-context-menu').forEach(function(menu){menu.remove();});
      root.querySelectorAll('.weekly-summary-client-group.weekly-summary-move-selected').forEach(function(card){card.classList.remove('weekly-summary-move-selected');});
    }
    function showWeeklySummaryMenu(card){
      if(!card || !card.classList.contains('weekly-summary-client-group')) return;
      closeWeeklySummaryMenus();
      const title=card.querySelector('.sales-client-group-copy strong');
      const name=title ? title.textContent.trim() : '';
      if(!name) return;
      const menu=document.createElement('div');
      menu.className='weekly-summary-context-menu';
      const action=document.createElement('button');
      action.type='button';
      action.className='weekly-summary-move-current';
      action.textContent='Mover al período actual';
      action.addEventListener('click',function(event){
        event.preventDefault(); event.stopPropagation();
        closeWeeklySummaryMenus();
        moveWeeklySummaryClientToCurrentWeek(name);
      });
      menu.appendChild(action);
      card.appendChild(menu);
      card.classList.add('weekly-summary-move-selected');
    }
    // Un toque fuera deselecciona. El botón no se cierra antes de recibir el click.
    document.addEventListener('pointerdown',function(event){
      const target=event.target;
      if(target && target.closest('.weekly-summary-context-menu')) return;
      const selectedCard=root.querySelector('.weekly-summary-client-group.weekly-summary-move-selected');
      if(selectedCard && target && selectedCard.contains(target)) return;
      closeWeeklySummaryMenus();
    },true);
    root.querySelectorAll('.weekly-summary-client-group').forEach(function(card){
      let pressTimer=null, startX=0, startY=0, longPressTriggered=false;
      const clearPress=function(){if(pressTimer!==null){window.clearTimeout(pressTimer);pressTimer=null;}};
      card.addEventListener('selectstart',function(event){
        if(!event.target || !event.target.closest('input,textarea,[contenteditable="true"]')) event.preventDefault();
      });
      card.addEventListener('pointerdown',function(event){
        // Ampliamos el área de pulsación a toda la tarjeta, evitando acciones y controles.
        if(event.target && event.target.closest('button,a,input,select,textarea,[role="button"],.weekly-summary-context-menu')) return;
        if(event.isPrimary===false || (event.button!==undefined && event.button!==0)) return;
        closeWeeklySummaryMenus();
        clearPress(); startX=event.clientX; startY=event.clientY; longPressTriggered=false;
        pressTimer=window.setTimeout(function(){
          pressTimer=null; longPressTriggered=true;
          showWeeklySummaryMenu(card);
        },650);
      });
      card.addEventListener('pointermove',function(event){
        if(pressTimer!==null && (Math.abs(event.clientX-startX)>22 || Math.abs(event.clientY-startY)>22)) clearPress();
      });
      card.addEventListener('pointerup',clearPress);
      card.addEventListener('pointercancel',clearPress);
      card.addEventListener('contextmenu',function(event){
        if(event.target && !event.target.closest('button,a,input,select,textarea,[role="button"],.weekly-summary-context-menu')){
          event.preventDefault(); showWeeklySummaryMenu(card); longPressTriggered=true;
        }
      });
      card.addEventListener('click',function(event){
        if(longPressTriggered){longPressTriggered=false;event.preventDefault();event.stopPropagation();}
      },true);
    });
    root.querySelectorAll('[data-toggle-delivery-card]').forEach(function(btn){
      btn.addEventListener('click',function(){
        const panelId=btn.getAttribute('data-toggle-delivery-card');
        const panel=document.getElementById(panelId);
        if(!panel) return;
        const opening=panel.hidden;
        panel.hidden=!opening;
        root.querySelectorAll('[data-toggle-delivery-card="' + panelId + '"]').forEach(function(toggle){
          toggle.setAttribute('aria-expanded',String(opening));
          toggle.classList.toggle('expanded',opening);
        });
      });
    });
    root.querySelectorAll('[data-set-payment]').forEach(function(btn){ btn.addEventListener('click', async function(){
      const name=btn.getAttribute('data-set-payment');
      const expandedNames=Array.from(root.querySelectorAll('.sales-client-group')).filter(function(card){const panel=card.querySelector('.sales-client-group-content');return panel && !panel.hidden;}).map(function(card){const title=card.querySelector('.sales-client-group-copy strong');return title?title.textContent.trim():'';});
      const targetWeekKey = root.id === 'weeklySummaryContent' ? previousBusinessPeriodKey() : businessPeriodKey(new Date());
      const group=salesForWeek(sales,targetWeekKey).filter(function(x){return (x.cliente||'Sin nombre').trim()===name;});
      if(!group.length) { showToast('No se encontraron ventas de este cliente en ese período.'); return; }
      const next=!group.every(function(x){return !!x.pagado;}); const ids=group.map(function(x){return x.id;});
      try {
        const result=await sb.from('sales').update({pagado:next}).in('id',ids); if(result && result.error) throw result.error;
        group.forEach(function(x){x.pagado=next;}); render();
        setTimeout(function(){
          const targetRoot = root.id === 'weeklySummaryContent' ? document.getElementById('weeklySummaryContent') : document.getElementById('currentWeekTable');
          if(!targetRoot) return;
          targetRoot.querySelectorAll('.sales-client-group').forEach(function(card){const title=card.querySelector('.sales-client-group-copy strong');if(title && expandedNames.includes(title.textContent.trim())){const panel=card.querySelector('.sales-client-group-content');const trigger=card.querySelector('button[data-sales-group]');if(panel){panel.hidden=false;if(trigger){trigger.setAttribute('aria-expanded','true');trigger.classList.add('expanded');}}}});
        },0);
      } catch(e){showToast('No se pudo actualizar el estado de pago.');}
    }); });
    root.querySelectorAll('[data-toggle-pay]').forEach(function(btn){
      btn.addEventListener('click', function(){
        let id = btn.getAttribute('data-toggle-pay');
        let item = sales.find(function(s){ return s.id === id; });
        if(item){ toggleSalePago(id, item.pagado); }
      });
    });
    root.querySelectorAll('[data-del]').forEach(function(btn){
      btn.addEventListener('click', function(){
        let id = btn.getAttribute('data-del');
        let item = sales.find(function(s){ return s.id === id; });
        if(!item) return;
        confirmDeleteSale(item).then(function(confirmed){if(confirmed) deleteSale(id);});
      });
    });
    root.querySelectorAll('[data-edit]').forEach(function(btn){
      btn.addEventListener('click', function(){ let id=btn.getAttribute('data-edit'); let item=sales.find(function(s){return s.id===id;}); if(item) openEditSheet(item); });
    });
    root.querySelectorAll('[data-copy-client]').forEach(function(btn){ btn.addEventListener('click', async function(){ const name=btn.getAttribute('data-copy-client'); try{ await navigator.clipboard.writeText(name); showToast('Nombre copiado'); }catch(e){ showToast('No se pudo copiar el nombre en este navegador.'); } }); });
    root.querySelectorAll('[data-open-messenger]').forEach(function(btn){ btn.addEventListener('click', function(){ openMessengerForClientName(btn.getAttribute('data-open-messenger')); }); });
    root.querySelectorAll('[data-share-client]').forEach(function(btn){ btn.addEventListener('click', function(){ const name=btn.getAttribute('data-share-client'); const its=sales.filter(function(x){return x.cliente===name;}).sort(function(a,b){return new Date(b.fecha)-new Date(a.fecha);}); if(its.length) shareReceipt(name,its); else showToast('Este cliente todavía no tiene ventas.'); }); });
    root.querySelectorAll('[data-add-client-sale]').forEach(function(btn){ btn.addEventListener('click', function(){ openClientSalesEditor(btn.getAttribute('data-add-client-sale')); }); });
    root.querySelectorAll('[data-toggle-delivery-client]').forEach(function(btn){ btn.addEventListener('click', function(){ toggleDeliveryForClient(btn.getAttribute('data-toggle-delivery-client'), 'all'); }); });
    root.querySelectorAll('[data-set-delivery-client]').forEach(function(btn){ btn.addEventListener('click', function(event){
      event.preventDefault(); event.stopPropagation();
      const name=btn.getAttribute('data-set-delivery-client');
      const desired=btn.getAttribute('data-next-delivery')==='delivered';
      setDeliveryForVisibleClient(name, desired);
    }); });
    root.querySelectorAll('[data-set-delivery]').forEach(function(btn){ btn.addEventListener('click', function(){ const name=btn.getAttribute('data-client'); const desired=btn.getAttribute('data-set-delivery')==='delivered'; const targetWeekKey=btn.getAttribute('data-week-key'); setDeliveryForClient(name, desired, targetWeekKey); }); });
  }

  let managementFilter = 'all';
  function renderManagementList(){
    const search = (document.getElementById('managementSearch')?.value || '').trim().toLowerCase();
    const thisWeek = businessPeriodKey(new Date());
    const current = salesForOperationalWeek(sales, thisWeek);
    const summary = current.reduce(function(acc, item){
      const price = Number(item.precio) || 0;
      acc.total += price;
      if(!item.pagado) acc.owed += price;
      const client = (item.cliente || '').trim().toLowerCase();
      if(client) acc.clients.add(client);
      return acc;
    }, {total:0, owed:0, clients:new Set()});
    const total = summary.total;
    const owed = summary.owed;
    document.getElementById('managementClientCount').textContent = summary.clients.size;
    document.getElementById('managementWeekTotal').textContent = money(total);
    document.getElementById('managementOwedTotal').textContent = money(owed);
    let filtered = current.filter(function(x){
      const hay = ((x.cliente||'')+' '+(x.articulo||'')+' '+(x.categoria||'')).toLowerCase();
      if(search && !hay.includes(search)) return false;
      if(managementFilter==='unpaid' && x.pagado) return false;
      if(managementFilter==='paid' && !x.pagado) return false;
      return true;
    });
    const wrap = document.getElementById('currentWeekTable');
    wrap.innerHTML = renderSalesGroupedByClient(filtered, 'management');
    bindTableEvents(wrap);
  }
  // Interpreta las columnas tipo DATE como fechas de calendario locales.
  // new Date('YYYY-MM-DD') las interpreta como UTC y puede moverlas al día anterior
  // en zonas horarias como Argentina, afectando el límite de la semana configurada.
  function parseDeliveryDate(value){
    if(!value) return null;
    if(value instanceof Date){
      return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
    }
    const text=String(value);
    const dateOnly=text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if(dateOnly){
      const localDate=new Date(Number(dateOnly[1]),Number(dateOnly[2])-1,Number(dateOnly[3]));
      return Number.isNaN(localDate.getTime()) ? null : localDate;
    }
    const parsed=new Date(text);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  // Entregadas: solo siguen visibles durante el período en que se marcaron.
  // Pendientes: permanecen visibles dentro de una ventana móvil de tres períodos.
  function isDeliveryItemVisible(item, visibleKeys, currentKey){
    if(!item || !item.fecha) return false;
    const itemPeriodKey=operationalWeekKey(item);
    if(!itemPeriodKey || !visibleKeys.has(itemPeriodKey)) return false;
    if(!item.entregado) return true;
    if(itemPeriodKey!==currentKey) return false;
    const deliveredAt=parseDeliveryDate(item.entregado_en);
    return !!deliveredAt && businessPeriodKey(deliveredAt)===currentKey;
  }

  function renderDeliveriesView(){
    const search=(document.getElementById('managementSearch')?.value||'').trim().toLowerCase();
    const currentKey=businessPeriodKey(new Date());
    const previousKey=previousBusinessPeriodKey();
    const twoPeriodsAgoKey=previousBusinessPeriodKey(new Date(),2);
    const visibleKeysArray=[currentKey,previousKey,twoPeriodsAgoKey].filter(Boolean);
    const visibleKeys=new Set(visibleKeysArray);
    const periodLabel=function(key){return businessPeriodRelativeLabel(key,currentKey,previousKey);};
    const items=sales.filter(function(item){
      if(!isDeliveryItemVisible(item,visibleKeys,currentKey)) return false;
      const hay=((item.cliente||'')+' '+(item.articulo||'')+' '+(item.categoria||'')).toLowerCase();
      return hay.includes(search);
    });
    const clients={};
    items.forEach(function(item){
      const name=(item.cliente||'Sin nombre').trim();
      const itemPeriodKey=operationalWeekKey(item);
      if(!clients[name]) clients[name]={name:name,periods:{},total:0};
      const client=clients[name];
      if(!client.periods[itemPeriodKey]) client.periods[itemPeriodKey]={periodKey:itemPeriodKey,items:[],total:0,pendingPayment:0,delivered:true};
      const group=client.periods[itemPeriodKey];
      const price=Number(item.precio)||0;
      group.items.push(item);group.total+=price;client.total+=price;
      if(!item.pagado) group.pendingPayment+=price;
      if(!item.entregado) group.delivered=false;
    });
    const clientGroups=Object.keys(clients).map(function(name){
      const client=clients[name];
      client.periodGroups=Object.keys(client.periods).map(function(key){return client.periods[key];}).sort(function(a,b){return b.periodKey.localeCompare(a.periodKey);});
      return client;
    }).sort(function(a,b){return a.name.localeCompare(b.name,'es');});
    const wrap=document.getElementById('deliveriesList');
    if(!wrap) return;
    wrap.innerHTML=clientGroups.length?clientGroups.map(function(client,clientIndex){
      const periodsPanelId='delivery-client-periods-'+clientIndex;
      const periodRows=client.periodGroups.map(function(group){
        const label=periodLabel(group.periodKey);
        return '<section class="delivery-week-row '+(group.periodKey===currentKey?'is-current-week':'is-previous-week')+'">'+
          '<div class="delivery-week-summary"><span class="delivery-week-label">'+escapeHtml(label)+'</span><small>'+escapeHtml(formatRange(group.periodKey))+' · '+group.items.length+' '+(group.items.length===1?'artículo':'artículos')+' · '+money(group.total)+'</small></div></section>';
      }).join('');
      const clientItems=client.periodGroups.reduce(function(all,group){return all.concat(group.items);},[]);
      const delivered=clientItems.length>0&&clientItems.every(function(item){return !!item.entregado;});
      const statusButton='<button type="button" class="delivery-client-status '+(delivered?'is-delivered':'is-pending')+'" data-set-delivery-client="'+escapeHtml(client.name)+'" data-next-delivery="'+(delivered?'pending':'delivered')+'" aria-label="Cambiar estado de entrega de '+escapeHtml(client.name)+' a '+(delivered?'Por Entregar':'Entregado')+'">'+(delivered?'Entregado':'Por Entregar')+'</button>';
      const periodWord=periodUnit();
      const periodWordPlural=periodUnitPlural();
      return '<article class="delivery-client-card"><div class="delivery-client-header"><button type="button" class="delivery-client-trigger" data-toggle-delivery-card="'+periodsPanelId+'" aria-expanded="false" aria-controls="'+periodsPanelId+'"><span class="client-avatar">'+escapeHtml((client.name.charAt(0)||'C').toUpperCase())+'</span><span class="delivery-client-heading-copy"><strong>'+escapeHtml(client.name)+'</strong><small>'+client.periodGroups.length+' '+(client.periodGroups.length===1?periodWord+' visible':periodWordPlural+' visibles')+' · '+money(client.total)+'</small></span></button>'+statusButton+'<button type="button" class="delivery-client-chevron-toggle" data-toggle-delivery-card="'+periodsPanelId+'" aria-label="Expandir o contraer períodos de '+escapeHtml(client.name)+'" aria-expanded="false" aria-controls="'+periodsPanelId+'">⌄</button></div><div class="delivery-client-weeks" id="'+periodsPanelId+'" hidden>'+periodRows+'</div></article>';
    }).join(''):'<div class="empty-inline">No hay entregas pendientes ni entregas realizadas durante los últimos períodos para este filtro.</div>';
    bindTableEvents(wrap);
  }
  async function setDeliveryForVisibleClient(name, desired){
    const currentKey=businessPeriodKey(new Date());
    const previousKey=previousBusinessPeriodKey();
    const twoWeeksAgoKey=previousBusinessPeriodKey(new Date(),2);
    const visibleKeys=new Set([currentKey,previousKey,twoWeeksAgoKey].filter(Boolean));
    const items=sales.filter(function(item){
      if((item.cliente||'Sin nombre').trim()!==name) return false;
      return isDeliveryItemVisible(item,visibleKeys,currentKey);
    });
    if(!items.length) return;
    const changed=items.filter(function(item){return !!item.entregado!==desired;});
    if(!changed.length) return;
    const deliveredAt=desired ? new Date().toISOString() : null;
    try{
      const ids=changed.map(function(item){return item.id;});
      const result=await sb.from('sales').update({entregado:desired,entregado_en:deliveredAt}).in('id',ids);
      if(result.error) throw result.error;
      changed.forEach(function(item){item.entregado=desired;item.entregado_en=deliveredAt;});
      render();
      showToast(desired?'Entregas marcadas como entregadas':'Entregas marcadas como pendientes');
    }catch(error){
      console.error('No se pudo actualizar el estado de entrega:',error);
      showToast('No se pudo actualizar el estado. Verificá que la migración SQL de entregado_en esté aplicada.');
    }
  }

  async function setDeliveryForClient(name, desired, targetWeekKey){
    const currentKey = businessPeriodKey(new Date());
    const previousKey = previousBusinessPeriodKey();
    const twoWeeksAgoKey = previousBusinessPeriodKey(new Date(),2);
    const visibleKeys = new Set([currentKey, previousKey, twoWeeksAgoKey].filter(Boolean));
    if(!targetWeekKey || !visibleKeys.has(targetWeekKey)) return;
    const items = sales.filter(function(x){
      if(!x || !x.fecha || (x.cliente||'').trim() !== name) return false;
      const date=parseDeliveryDate(x.fecha);
      if(workPeriodMode==='weekly') return !!date && weekKey(date)===targetWeekKey;
      return operationalWeekKey(x)===targetWeekKey;
    });
    if(!items.length) return;
    if(items.every(function(x){return !!x.entregado === desired;})) return;
    try{
      const ids=items.filter(function(x){return !!x.entregado !== desired;}).map(function(x){return x.id;});
      const deliveredAt=desired ? new Date().toISOString() : null;
      const res=await sb.from('sales').update({entregado:desired,entregado_en:deliveredAt}).in('id',ids);
      if(res.error) throw res.error;
      items.filter(function(x){return !!x.entregado!==desired;}).forEach(function(x){x.entregado=desired;x.entregado_en=deliveredAt;});
      render();
      if(currentView==='deliveries') renderDeliveriesView();
      showToast(desired?'Pedido marcado como entregado':'Pedido marcado como pendiente de entrega');
    }catch(e){ showToast('No se pudo guardar el estado. Verificá que la migración de Entregas esté aplicada.'); }
  }
  async function toggleDeliveryForClient(name, scope){
    const currentKey=businessPeriodKey(new Date());
    const items=(scope==='all' ? sales : salesForWeek(sales,currentKey)).filter(function(x){return (x.cliente||'').trim()===name;}); if(!items.length){showToast('No hay artículos de este cliente en el período actual.');return;}
    const next=!items.every(function(x){return !!x.entregado;});
    try{
      const ids=items.map(function(x){return x.id;});
      const deliveredAt=next ? new Date().toISOString() : null;
      const res=await sb.from('sales').update({entregado:next,entregado_en:deliveredAt}).in('id',ids);
      if(res.error) throw res.error;
      items.forEach(function(x){x.entregado=next;x.entregado_en=deliveredAt;}); render();
      if(currentView==='deliveries') renderDeliveriesView();
      showToast(next?'Pedido marcado como entregado':'Pedido marcado como no entregado');
    }catch(e){ showToast('No se pudo guardar el estado de entrega. Aplicá primero la migración SQL incluida en el ZIP.'); }
  }
  function openNewSaleForClient(name){
    editingClientSalesIds = null;
    const openBtn=document.getElementById('openSheet'); if(openBtn) openBtn.click();
    setTimeout(function(){ const field=document.getElementById('fCliente'); if(field){field.value=name;field.dispatchEvent(new Event('input',{bubbles:true}));} },80);
  }
  function openClientSalesEditor(name){
    const clientItems = salesForWeek(sales, businessPeriodKey(new Date())).filter(function(x){return (x.cliente||'Sin nombre').trim()===name;}).sort(function(a,b){return new Date(a.fecha)-new Date(b.fecha);});
    if(!clientItems.length){ openNewSaleForClient(name); return; }
    editingClientSalesIds = clientItems.map(function(x){return x.id;});
    editingSaleId = null;
    formState.pagado = clientItems.every(function(x){return !!x.pagado;});
    formState.retira = clientItems.some(function(x){return x.retira==='otro';}) ? 'otro' : 'cliente';
    document.getElementById('fCliente').value = name;
    document.getElementById('fTercero').value = (clientItems.find(function(x){return x.retira==='otro' && x.tercero;})||{}).tercero || '';
    document.querySelectorAll('.pago-opt').forEach(function(b){b.classList.toggle('active',b.dataset.val===(formState.pagado?'1':'0'));});
    document.querySelectorAll('.retira-opt').forEach(function(b){b.classList.toggle('active',b.dataset.val===formState.retira);});
    document.getElementById('terceroField').style.display = formState.retira==='otro' ? 'block' : 'none';
    document.getElementById('itemRowsContainer').innerHTML=''; itemRowCounter=0;
    clientItems.forEach(function(item){addItemRow({articulo:item.articulo,precio:item.precio,categoria:item.categoria},false,item.id);});
    document.getElementById('addItemRowBtn').style.display='block';
    document.getElementById('sheetTitle').textContent='Editar venta · '+name;
    document.getElementById('saveBtnText').textContent='Guardar cambios';
    openSheet();
  }
  document.getElementById('managementSearch').addEventListener('input', function(){renderManagementList(); if(currentView==='deliveries') renderDeliveriesView();});
  document.querySelectorAll('[data-management-filter]').forEach(function(btn){btn.addEventListener('click',function(){managementFilter=btn.dataset.managementFilter;document.querySelectorAll('[data-management-filter]').forEach(function(b){b.classList.toggle('active',b===btn);});renderManagementList();});});

  // Agrupa las ventas de la semana por quién retira realmente (no por
  // artículo), para saber a qué personas hay que entregarles algo,
  // cuánto en total, y si ya está pago o queda debiendo.
  function renderDeliveryList(items){
    let wrap = document.getElementById('deliveryListWrap');
    if(!wrap) return;

    if(!items.length){
      wrap.innerHTML = '<div class="empty-inline">Sin entregas para los períodos visibles.</div>';
      return;
    }

    let groups = {};
    items.forEach(function(s){
      let key = s.cliente + '|' + s.retira + '|' + (s.tercero || '');
      if(!groups[key]){
        groups[key] = { cliente: s.cliente, retira: s.retira, tercero: s.tercero, total: 0, pendiente: 0 };
      }
      groups[key].total += Number(s.precio) || 0;
      if(!s.pagado){ groups[key].pendiente += Number(s.precio) || 0; }
    });

    let list = Object.keys(groups).map(function(k){ return groups[k]; });
    list.sort(function(a, b){ return a.cliente.localeCompare(b.cliente, 'es'); });

    let html = '<div class="delivery-list">';
    list.forEach(function(g){
      let displayName = g.retira === 'otro'
        ? escapeHtml(g.tercero) + ' <span class="delivery-forwhom">(' + escapeHtml(g.cliente) + ')</span>'
        : escapeHtml(g.cliente);
      let isPaid = g.pendiente === 0;
      html += '<div class="delivery-item">' +
        '<div class="delivery-info"><div class="delivery-name">' + displayName + '</div></div>' +
        '<div class="delivery-total">' + money(g.total) + '</div>' +
        '<div class="delivery-status ' + (isPaid ? 'paid' : 'pending') + '">' + (isPaid ? 'Pagado' : 'Debe ' + money(g.pendiente)) + '</div>' +
      '</div>';
    });
    html += '</div>';
    wrap.innerHTML = html;
  }

  document.querySelectorAll('.salestab-opt').forEach(function(btn){
    btn.addEventListener('click', function(){
      document.querySelectorAll('.salestab-opt').forEach(function(b){ b.classList.remove('active'); });
      btn.classList.add('active');
      let tab = btn.getAttribute('data-salestab');
      document.getElementById('currentWeekTable').style.display = 'block';
      document.getElementById('deliveryListWrap').style.display = 'none';
    });
  });

  function render(){
    let groups = groupByWeek(true);
    let keys = Object.keys(groups).sort().reverse();
    let currentKey = businessPeriodKey(new Date());
    syncWorkPeriodLabels();

    /* current period: table of articles (shown above the summary) — editable */
    let curItems = (groups[currentKey] || []).slice().sort(function(a,b){ return new Date(b.fecha)-new Date(a.fecha); });
    renderManagementList();
    renderDeliveriesView();
    let deliveryWrap = document.getElementById('deliveryListWrap'); if(deliveryWrap) deliveryWrap.style.display = 'none';

    /* current period: summary ticket, below the table */
    let curStats = weekStats(curItems);
    renderDashboardTasks(curItems);
    document.getElementById('currentTicket').innerHTML =
      '<div class="summary-heading"><div><p class="stat-cards-label">Resumen '+(workPeriodMode==='weekly'?'de la semana':workPeriodMode==='biweekly'?'de la quincena':'del mes')+'</p><p class="summary-period">' + formatRange(currentKey) + '</p></div></div>' +
      '<div class="stat-cards">' +
        '<div class="stat-card primary"><span class="stat-card-icon">💰</span><span class="stat-card-label">Total vendido</span><span class="stat-card-value">' + money(curStats.total) + '</span></div>' +
        '<div class="stat-card success"><span class="stat-card-icon">✅</span><span class="stat-card-label">Cobrado</span><span class="stat-card-value">' + money(curStats.cobrado) + '</span></div>' +
        '<div class="stat-card warning"><span class="stat-card-icon">⏳</span><span class="stat-card-label">Pendiente</span><span class="stat-card-value">' + money(curStats.pendiente) + '</span></div>' +
        '<div class="stat-card"><span class="stat-card-icon">🧾</span><span class="stat-card-label">Artículos</span><span class="stat-card-value">' + curStats.count + '</span></div>' +
      '</div>';

    /* Resumen del período anterior, colapsado por defecto. */
    const summaryWeekKey = previousBusinessPeriodKey();
    let pastKeys = keys.filter(function(k){ return k !== currentKey && k !== summaryWeekKey; });
    let summaryContent = document.getElementById('weeklySummaryContent');
    let summaryMeta = document.getElementById('weeklySummaryMeta');
    let summaryToggle = document.getElementById('weeklySummaryToggle');
    if(summaryContent && summaryToggle){
      // Mantener el estado de apertura al volver a renderizar (por ejemplo,
      // después de marcar una entrega desde la pantalla Entregas).
      const summaryWasExpanded = !summaryContent.hidden;
      const lastClosedKey = previousBusinessPeriodKey();
      const lastClosedItems = (groups[lastClosedKey] || []).slice().sort(function(a,b){return new Date(b.fecha)-new Date(a.fecha);});
      if(lastClosedItems.length){
        const lastStats = weekStats(lastClosedItems);
        if(summaryMeta) summaryMeta.textContent = formatRange(lastClosedKey) + ' · ' + lastStats.count + ' artículos · ' + money(lastStats.total);
        summaryContent.innerHTML = renderSalesGroupedByClient(lastClosedItems, 'weekly-summary');
        bindTableEvents(summaryContent);
        summaryContent.hidden = !summaryWasExpanded;
        summaryToggle.setAttribute('aria-expanded',String(summaryWasExpanded));
        summaryToggle.classList.toggle('expanded',summaryWasExpanded);
        summaryToggle.onclick = function(){ const opening=summaryContent.hidden; summaryContent.hidden=!opening; summaryToggle.setAttribute('aria-expanded',String(opening)); summaryToggle.classList.toggle('expanded',opening); };
      }else{
        if(summaryMeta) summaryMeta.textContent = 'No hay ventas registradas en '+previousPeriodPhrase();
        summaryContent.innerHTML = '<div class="empty-inline">El resumen muestra únicamente las ventas de '+previousPeriodPhrase()+'.</div>';
        summaryContent.hidden = !summaryWasExpanded;
        summaryToggle.setAttribute('aria-expanded',String(summaryWasExpanded));
        summaryToggle.classList.toggle('expanded',summaryWasExpanded);
        summaryToggle.onclick = function(){ const opening=summaryContent.hidden; summaryContent.hidden=!opening; summaryToggle.setAttribute('aria-expanded',String(opening)); summaryToggle.classList.toggle('expanded',opening); };
      }
      /* No reutilizar semanas históricas más antiguas para este resumen. */
    }
    let container = document.getElementById('weeksContainer');
    if(pastKeys.length === 0){
      container.innerHTML = '<div class="empty"><b>Sin historial todavía</b>Los períodos anteriores van a aparecer acá.</div>';
      renderPeriodComparison();
      renderTopCategoryChart();
      renderTopClients();
      renderClientSearch();
      renderClientsFullList();
      return;
    }
    let html = '';
    pastKeys.slice(0,3).forEach(function(k, historyIndex){
      let st = weekStats(groups[k]);
      let label = businessPeriodLabel(k);
      html += '<button type="button" class="week-toggle '+(historyIndex===0?'week-latest':'')+'" data-week="' + k + '" aria-controls="wk-' + k + '" aria-expanded="false">' +
                '<span><span class="lbl">' + label + '</span><br><span class="sub">' + st.count + ' art. · ' + money(st.total) + '</span></span>' +
                '<span class="chev">▾</span>' +
              '</button>';
      // El contenido de la tabla NO se genera acá: se arma recién la
      // primera vez que el usuario abre esta semana (ver más abajo).
      // Con historiales largos, esto evita construir de entrada el HTML
      // de todas las semanas pasadas cuando solo se ve una a la vez.
      html += '<div class="week-items" id="wk-' + k + '" data-loaded="0"></div>';
    });
    container.innerHTML = html;

    container.querySelectorAll('.week-toggle').forEach(function(btn){
      btn.addEventListener('click', function(){
        let wk = btn.getAttribute('data-week');
        let itemsEl = document.getElementById('wk-' + wk);

        if(itemsEl.getAttribute('data-loaded') === '0'){
          let items = groups[wk].slice().sort(function(a,b){ return new Date(b.fecha)-new Date(a.fecha); });
          itemsEl.innerHTML = renderSalesGroupedByClient(items, 'dashboard-history-' + wk);
          bindTableEvents(itemsEl);
          itemsEl.setAttribute('data-loaded', '1');
        }

        const opening = !itemsEl.classList.contains('open');
        btn.classList.toggle('open', opening);
        itemsEl.classList.toggle('open', opening);
        btn.setAttribute('aria-expanded', String(opening));
      });
    });

    renderPeriodComparison();
    renderTopCategoryChart();
    renderTopClients();
    renderClientSearch();
    renderClientsFullList();
  }

  function renderClientSearch(){
    let input = document.getElementById('clientSearch');
    let wrap = document.getElementById('clientSearchResults');
    if(!input || !wrap) return;
    let query = input.value.trim().toLowerCase();
    if(!query){ wrap.innerHTML = ''; return; }

    let thisWeekKey = businessPeriodKey(new Date());
    let matches = salesForOperationalWeek(sales, thisWeekKey).filter(function(s){
      return (s.cliente || '').toLowerCase().indexOf(query) !== -1;
    });

    if(matches.length === 0){
      wrap.innerHTML = '<div class="empty-inline">Sin ventas de '+currentPeriodPhrase()+' para ese nombre.</div>';
      return;
    }

    let st = weekStats(matches);
    let owedClass = st.pendiente > 0 ? '' : 'zero';
    let realName = matches[0].cliente; // nombre real tal como se cargó, no lo que se tipeó buscando
    let summaryHtml = '<div class="client-summary">' +
      '<div><div class="name">' + escapeHtml(query) + '</div><div class="owed-label">Debe abonar '+currentPeriodPhrase()+'</div></div>' +
      '<div class="owed-value ' + owedClass + '">' + money(st.pendiente) + '</div>' +
    '</div>';

    let sorted = matches.slice().sort(function(a,b){ return new Date(b.fecha)-new Date(a.fecha); });
    let shareHtml = '<button type="button" class="save-btn" id="shareReceiptBtn" style="margin-bottom:12px;">📤 Compartir comprobante</button>';
    wrap.innerHTML = summaryHtml + shareHtml + renderSalesTable(sorted, false);
    bindTableEvents(wrap);

    let shareBtn = document.getElementById('shareReceiptBtn');
    if(shareBtn){
      shareBtn.addEventListener('click', function(){ shareReceipt(realName, sorted); });
    }
  }

  function renderClientsFullList(){
    let searchInput = document.getElementById('clientSearch');
    let wrap = document.getElementById('clientsFullList');
    if(!searchInput || !wrap) return;

    if(searchInput.value.trim()){ wrap.innerHTML = ''; return; }

    if(clients.length === 0){
      wrap.innerHTML = '<div class="empty-inline">Todavía no guardaste ningún cliente. Se guardan solos la primera vez que cargués una venta con su nombre.</div>';
      return;
    }

    let sorted = clients.slice().sort(function(a,b){ return a.localeCompare(b, 'es'); });
    let detailPanel = document.getElementById('clientDetailPanel');
    if(detailPanel && wrap.contains(detailPanel)) document.getElementById('viewClients').querySelector('.section-block').appendChild(detailPanel);
    let html = '<div class="client-list">';
    sorted.forEach(function(name){
      html += '<div class="client-row">' +
                '<button type="button" class="client-list-item" data-client-name="' + escapeHtml(name) + '"><span class="client-avatar" aria-hidden="true">' + escapeHtml((name.trim().charAt(0) || 'C').toUpperCase()) + '</span><span class="client-list-copy"><strong>' + escapeHtml(name) + '</strong><small>Ver compras y opciones</small></span><span class="client-row-chevron">›</span></button>' +
                '<div class="client-row-actions"><button type="button" class="client-inline-copy" data-open-messenger="' + escapeHtml(name) + '" aria-label="Abrir Messenger para ' + escapeHtml(name) + '" title="Abrir Messenger"><svg viewBox="0 0 24 24" aria-hidden="true" class="messenger-brand-icon"><path d="M12 2C6.25 2 2 6.13 2 11.45c0 2.98 1.42 5.57 3.65 7.28.19.15.31.4.32.65l.06 2.02c.02.32.35.53.64.41l2.25-.99c.19-.08.39-.1.59-.04.79.22 1.63.34 2.49.34 5.75 0 10-4.13 10-9.45S17.75 2 12 2Zm1.02 12.72-2.55-2.72a.8.8 0 0 0-.96-.15l-3.05 1.63c-.32.17-.66-.2-.44-.49l3.25-4.34a1.2 1.2 0 0 1 1.83-.13l2.55 2.72a.8.8 0 0 0 .96.15l3.05-1.63c.32-.17.66.2.44.49l-3.25 4.34a1.2 1.2 0 0 1-1.83.13Z"/></svg></button><button type="button" class="client-inline-share" data-share-client="' + escapeHtml(name) + '" aria-label="Compartir comprobante de ' + escapeHtml(name) + '" title="Compartir comprobante"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg></button><div class="client-more-wrap"><button type="button" class="client-more-btn" data-client-more="' + escapeHtml(name) + '" aria-label="Más opciones para ' + escapeHtml(name) + '" aria-expanded="false">⋯</button><div class="client-action-menu" data-client-menu="' + escapeHtml(name) + '" hidden><button type="button" data-edit-client="' + escapeHtml(name) + '">✎ Editar nombre</button><button type="button" class="danger" data-del-client="' + escapeHtml(name) + '">⌫ Eliminar de la lista</button></div></div></div>' +
              '</div>';
    });
    html += '</div>';
    wrap.innerHTML = html;
    if(activeClientDetailName) renderClientDetails(activeClientDetailName);

    wrap.querySelectorAll('[data-client-name]').forEach(function(btn){
      btn.addEventListener('click', function(){
        openClientDetails(btn.getAttribute('data-client-name'));
      });
    });
    wrap.querySelectorAll('[data-client-more]').forEach(function(btn){
      btn.addEventListener('click', function(e){
        e.stopPropagation();
        let name = btn.getAttribute('data-client-more');
        let menu = wrap.querySelector('[data-client-menu="' + CSS.escape(name) + '"]');
        let wasOpen = menu && !menu.hidden;
        wrap.querySelectorAll('.client-action-menu').forEach(function(m){ m.hidden = true; });
        wrap.querySelectorAll('[data-client-more]').forEach(function(b){ b.setAttribute('aria-expanded','false'); });
        if(menu && !wasOpen){ menu.hidden = false; btn.setAttribute('aria-expanded','true'); }
      });
    });
    wrap.querySelectorAll('[data-open-messenger]').forEach(function(btn){
      btn.addEventListener('click', function(){ openMessengerForClientName(btn.getAttribute('data-open-messenger')); });
    });
    wrap.querySelectorAll('[data-share-client]').forEach(function(btn){
      btn.addEventListener('click', function(){
        let name = btn.getAttribute('data-share-client');
        let items = sales.filter(function(s){ return (s.cliente || '') === name; }).sort(function(a,b){ return new Date(b.fecha)-new Date(a.fecha); });
        if(items.length) shareReceipt(name, items); else showToast('Este cliente todavía no tiene ventas registradas.');
      });
    });
    wrap.querySelectorAll('[data-edit-client]').forEach(function(btn){
      btn.addEventListener('click', async function(){
        let oldName = btn.getAttribute('data-edit-client');
        let newName = await window.FeritDialogs.prompt('Editar nombre del cliente:', oldName);
        if(newName === null) return;
        newName = newName.trim();
        if(!newName || newName === oldName) return;
        renameClientEntry(oldName, newName);
      });
    });
    wrap.querySelectorAll('[data-del-client]').forEach(function(btn){
      btn.addEventListener('click', async function(){
        let name = btn.getAttribute('data-del-client');
        if(await window.FeritDialogs.confirm('¿Eliminar a "' + name + '" de tu lista de clientes?\n\nEsto NO borra sus ventas ya registradas, solo lo saca del autocompletado y de esta lista.')){
          deleteClientEntry(name);
        }
      });
    });
  }

  async function openMessengerForClientName(name){
    // Copia el nombre exacto de FeritApp y usa el enlace universal oficial de Messenger.
    // El nombre por sí solo no identifica una conversación concreta; para eso hace falta el enlace del chat/perfil.
    let copied = false;
    try{
      if(navigator.clipboard && window.isSecureContext){
        await navigator.clipboard.writeText(name || '');
        copied = true;
      }
    }catch(e){}
    if(!copied){
      try{
        const field = document.createElement('textarea');
        field.value = name || '';
        field.setAttribute('readonly', '');
        field.style.position = 'fixed'; field.style.opacity = '0'; field.style.pointerEvents = 'none';
        document.body.appendChild(field); field.select();
        copied = document.execCommand('copy');
        document.body.removeChild(field);
      }catch(e){ copied = false; }
    }
    const ua = navigator.userAgent || '';
    showToast((copied ? 'Nombre copiado. ' : 'Intentá copiar el nombre manualmente. ') + 'Abriendo Messenger…');
    // Android Chrome: el intent incluye URL HTTPS para que el sistema resuelva la app instalada.
    // iOS y navegadores integrados: usar el universal link oficial de Messenger.
    const target = /Android/i.test(ua)
      ? 'intent://m.me/#Intent;scheme=https;package=com.facebook.orca;S.browser_fallback_url=https%3A%2F%2Fm.me%2F;end'
      : 'https://m.me/';
    try{
      window.location.assign(target);
    }catch(e){
      showToast('No se pudo abrir Messenger desde este navegador. El nombre quedó copiado si el permiso lo permitió.');
    }
  }

  function openClientDetails(name){
    switchView('sales');
    const input=document.getElementById('managementSearch'); if(input) input.value=name;
    managementFilter='all'; document.querySelectorAll('[data-management-filter]').forEach(function(b){b.classList.toggle('active',b.dataset.managementFilter==='all');});
    renderManagementList();
    setTimeout(function(){ const btn=Array.from(document.querySelectorAll('#currentWeekTable [data-sales-group]')).find(function(b){return b.textContent.includes(name);}); if(btn && btn.getAttribute('aria-expanded')!=='true') btn.click(); if(btn) btn.scrollIntoView({behavior:'smooth',block:'center'}); },60);
  }

  function renderClientDetails(name){
    let panel = document.getElementById('clientDetailPanel');
    if(!panel) return;
    if(!name){ panel.hidden = true; panel.innerHTML=''; return; }
    // La ficha de cliente muestra únicamente compras de la semana configurada como actual.
    let thisWeekKey = businessPeriodKey(new Date());
    let items = salesForOperationalWeek(sales, thisWeekKey).filter(function(s){
      return (s.cliente || '') === name;
    }).sort(function(a,b){ return new Date(b.fecha)-new Date(a.fecha); });
    let total = items.reduce(function(sum,s){ return sum + (Number(s.precio)||0); },0);
    panel.hidden = false;
    let rows = items.map(function(s){
      let date = s.fecha ? new Date(s.fecha).toLocaleDateString('es-AR',{day:'2-digit',month:'short',year:'numeric'}) : '';
      return '<div class="client-purchase-row"><div class="client-purchase-main"><strong>' + escapeHtml(s.articulo || 'Artículo') + '</strong><small>' + escapeHtml(date) + '</small></div><span class="client-purchase-price">' + money(s.precio) + '</span></div>';
    }).join('');
    panel.innerHTML = '<div class="client-detail-head"><div><p class="view-hero-kicker">DETALLE DEL CLIENTE</p><h3>' + escapeHtml(name) + '</h3><p class="client-detail-sub">' + items.length + ' artículos '+currentPeriodPhrase()+'</p></div><button type="button" class="client-detail-close" data-close-client-detail aria-label="Cerrar detalle">×</button></div>' +
      '<div class="client-detail-total"><span>Total de compras '+currentPeriodPhrase()+'</span><strong>' + money(total) + '</strong></div>' +
      '<div class="client-purchase-list">' + (rows || '<div class="empty-inline">Este cliente no tiene compras registradas en el período actual.</div>') + '</div>' +
      '<div class="client-detail-actions"><button type="button" class="copy-client-name-btn" data-open-messenger="' + escapeHtml(name) + '"><svg viewBox="0 0 24 24" aria-hidden="true" class="messenger-brand-icon"><path d="M12 2C6.25 2 2 6.13 2 11.45c0 2.98 1.42 5.57 3.65 7.28.19.15.31.4.32.65l.06 2.02c.02.32.35.53.64.41l2.25-.99c.19-.08.39-.1.59-.04.79.22 1.63.34 2.49.34 5.75 0 10-4.13 10-9.45S17.75 2 12 2Zm1.02 12.72-2.55-2.72a.8.8 0 0 0-.96-.15l-3.05 1.63c-.32.17-.66-.2-.44-.49l3.25-4.34a1.2 1.2 0 0 1 1.83-.13l2.55 2.72a.8.8 0 0 0 .96.15l3.05-1.63c.32-.17.66.2.44.49l-3.25 4.34a1.2 1.2 0 0 1-1.83.13Z"/></svg> Abrir Messenger</button><button type="button" class="share-client-btn" data-share-client="' + escapeHtml(name) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg> Compartir comprobante</button></div>';
    const clientRow=document.querySelector('#clientsFullList [data-client-name=\"'+CSS.escape(name)+'\"]')?.closest('.client-row');
    if(clientRow && panel.parentElement !== clientRow) clientRow.insertAdjacentElement('afterend', panel);
    panel.querySelector('[data-close-client-detail]').addEventListener('click', function(){ activeClientDetailName=''; renderClientDetails(''); });
    panel.querySelector('[data-open-messenger]').addEventListener('click', function(){ openMessengerForClientName(name); });
    panel.querySelector('[data-share-client]').addEventListener('click', function(){ if(items.length) shareReceipt(name, items); else showToast('Este cliente todavía no tiene ventas registradas.'); });
  }

  document.addEventListener('click', function(e){
    let link = e.target.closest('[data-client-link]');
    if(link){ e.preventDefault(); openClientDetails(link.getAttribute('data-client-link')); }
  });

  async function renameClientEntry(oldName, newName){
    oldName = String(oldName || '').trim();
    newName = String(newName || '').trim();
    if(!oldName || !newName || oldName.toLocaleLowerCase('es') === newName.toLocaleLowerCase('es')) return false;
    const collision = clients.some(function(c){
      return c.toLocaleLowerCase('es') === newName.toLocaleLowerCase('es')
        && c.toLocaleLowerCase('es') !== oldName.toLocaleLowerCase('es');
    });
    try{
      // Primero se reasignan TODAS las ventas históricas, incluidas las entregadas.
      // No dependemos de clients[]: el cliente puede no aparecer en la lista de esta semana.
      const expectedSalesCount = sales.filter(function(s){
        return String(s.cliente || '').toLocaleLowerCase('es') === oldName.toLocaleLowerCase('es');
      }).length;
      if(!expectedSalesCount) throw new Error('No se encontraron ventas históricas para el cliente de origen.');
      const salesResult = await sb.from('sales').update({ cliente: newName }).eq('cliente', oldName).select('id');
      if(salesResult && salesResult.error) throw salesResult.error;
      if(!salesResult || !Array.isArray(salesResult.data) || salesResult.data.length !== expectedSalesCount){
        throw new Error('La cantidad de ventas reasignadas no coincide con el historial cargado.');
      }
      sales.forEach(function(s){
        if(String(s.cliente || '').toLocaleLowerCase('es') === oldName.toLocaleLowerCase('es')) s.cliente = newName;
      });

      // Solo después de confirmar la reasignación se limpia/actualiza el catálogo de clientes.
      if(collision){
        const deleteResult = await sb.from('clients').delete().eq('name', oldName);
        if(deleteResult && deleteResult.error) throw deleteResult.error;
        clients = clients.filter(function(c){ return c.toLocaleLowerCase('es') !== oldName.toLocaleLowerCase('es'); });
      }else{
        const updateResult = await sb.from('clients').update({ name: newName }).eq('name', oldName);
        if(updateResult && updateResult.error) throw updateResult.error;
        clients = clients.map(function(c){ return c.toLocaleLowerCase('es') === oldName.toLocaleLowerCase('es') ? newName : c; });
      }
      refreshClientsDatalist();
      const search = document.getElementById('clientSearch');
      if(search) search.value = '';
      render();
      showToast(collision ? 'Historial unificado con "' + newName + '"' : 'Cliente actualizado');
      return true;
    }catch(error){
      console.error('No se pudo completar la unificación de clientes:', error);
      try{
        const refreshed = await sb.from('sales').select('*').order('fecha', { ascending:false });
        if(!refreshed.error) sales = (refreshed.data || []).map(mapRowToSale);
      }catch(refreshError){}
      render();
      showToast('No se completó la unificación. No se eliminaron ventas; revisá e intentá nuevamente.');
      return false;
    }
  }

  async function mergeClientsFromSales(){
    const oldName = await window.FeritDialogs.prompt('¿Qué nombre querés buscar en todo el historial?', '');
    if(oldName === null || !oldName.trim()) return;
    const newName = await window.FeritDialogs.prompt('¿Con qué nombre definitivo querés unificarlo?', '');
    if(newName === null || !newName.trim()) return;
    const source = oldName.trim(), target = newName.trim();
    if(source.toLocaleLowerCase('es') === target.toLocaleLowerCase('es')){
      showToast('Elegí dos nombres diferentes para unificarlos.');
      return;
    }
    const confirm = await window.FeritDialogs.confirm(
      'Se buscarán todas las ventas de "' + source + '" en el historial, incluidas las entregadas, y se reasignarán a "' + target + '". No se borrará ninguna venta. ¿Continuar?'
    );
    if(!confirm) return;
    const button = document.getElementById('mergeSalesClientsBtn');
    if(button) button.disabled = true;
    try{
      // Buscar directamente en Supabase: el nombre puede no estar en la lista cargada en pantalla.
      const lookup = await sb.from('sales').select('id').ilike('cliente', source);
      if(lookup.error) throw lookup.error;
      const matchedIds = (lookup.data || []).map(function(row){ return row.id; });
      if(!matchedIds.length){
        showToast('No encontramos ventas históricas con el nombre "' + source + '". Revisá cómo está escrito.');
        return;
      }
      const update = await sb.from('sales').update({cliente:target}).ilike('cliente',source).select('id');
      if(update.error) throw update.error;
      if(!Array.isArray(update.data) || update.data.length !== matchedIds.length){
        throw new Error('La cantidad de ventas actualizadas no coincide con la búsqueda histórica.');
      }
      const normalizedSource = source.toLocaleLowerCase('es');
      sales.forEach(function(item){
        if(String(item.cliente || '').toLocaleLowerCase('es') === normalizedSource) item.cliente = target;
      });
      const hasTarget = clients.some(function(name){return name.toLocaleLowerCase('es')===target.toLocaleLowerCase('es');});
      const hasSource = clients.some(function(name){return name.toLocaleLowerCase('es')===normalizedSource;});
      if(hasSource && hasTarget){
        const removed = await sb.from('clients').delete().ilike('name',source);
        if(removed.error) throw removed.error;
        clients = clients.filter(function(name){return name.toLocaleLowerCase('es')!==normalizedSource;});
      }else if(hasSource){
        const renamed = await sb.from('clients').update({name:target}).ilike('name',source);
        if(renamed.error) throw renamed.error;
        clients = clients.map(function(name){return name.toLocaleLowerCase('es')===normalizedSource?target:name;});
      }else if(!hasTarget){
        // Ventas son la fuente del ranking; no creamos un registro de cliente artificial.
      }
      refreshClientsDatalist();
      render();
      renderTopClients();
      showToast('Historial unificado: ' + update.data.length + ' venta(s) reasignada(s) a "' + target + '".');
    }catch(error){
      console.error('Error al unificar el historial de clientes:',error);
      try{
        const refreshed = await sb.from('sales').select('*').order('fecha',{ascending:false});
        if(!refreshed.error) sales = (refreshed.data || []).map(mapRowToSale);
      }catch(refreshError){}
      render();
      renderTopClients();
      showToast('No se pudo completar la unificación. No se eliminaron ventas; verificá el historial e intentá nuevamente.');
    }finally{
      if(button) button.disabled = false;
    }
  }

  async function deleteClientEntry(name){
    const removed=clients.filter(function(c){return c.toLowerCase()===name.toLowerCase();});
    if(!removed.length){showToast('No se encontró el cliente en la lista.');return;}
    clients=clients.filter(function(c){return c.toLowerCase()!==name.toLowerCase();});
    refreshClientsDatalist(); renderClientsFullList();
    scheduleUndoableDeletion({
      message:'Cliente quitado de la lista. Podés deshacer',
      undo:function(){clients=clients.concat(removed);refreshClientsDatalist();renderClientsFullList();},
      commit:async function(){const result=await sb.from('clients').delete().eq('name',name);if(result.error)throw result.error;}
    });
  }

  let clientSearchDebounce = null;
  document.getElementById('clientSearch').addEventListener('input', function(){
    clearTimeout(clientSearchDebounce);
    clientSearchDebounce = setTimeout(function(){
      renderClientSearch();
      renderClientsFullList();
    }, 150);
  });

  function escapeHtml(str){
    let d = document.createElement('div');
    d.textContent = str || '';
    return d.innerHTML.replace(/\"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function showToast(msg, duration){
    let t = document.getElementById('toast');
    t.classList.remove('has-action');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(function(){ if(!t.classList.contains('has-action')) t.classList.remove('show'); }, duration || 2200);
  }

  /* ---------------- sheet open/close ---------------- */
  function openSheet(){
    const title = document.getElementById('sheetTitle');
    const titleText = title ? title.textContent.trim().toLowerCase() : '';
    sheet.classList.toggle('new-sale-mode', titleText === 'nueva venta');
    // V12.61: reutiliza la presentación de formulario en la edición agrupada
    // de una venta del cliente, sin afectar la edición individual de artículos.
    sheet.classList.toggle('edit-sale-mode', titleText.indexOf('editar venta') === 0);
    sheet.classList.add('open'); scrim.classList.add('open');
  }
  function closeSheet(){
    sheet.classList.remove('open'); scrim.classList.remove('open');
    editingClientSalesIds = null;
    resetForm();
  }
  document.getElementById('openSheet').addEventListener('click', openSheet);
  document.getElementById('sidebarOpenSheet').addEventListener('click', openSheet);
  scrim.addEventListener('click', closeSheet);
  // V12.56 — cerrar Nueva/Editar Venta con un gesto vertical corto y controlado.
  (function enableSheetSwipeToClose(){
    let startX=0,startY=0,lastY=0,tracking=false,dragging=false;
    const handle=sheet.querySelector('.sheet-handle');
    function onStart(e){
      if(!sheet.classList.contains('open') || !e.touches || e.touches.length!==1) { tracking=false; return; }
      const t=e.touches[0], rect=sheet.getBoundingClientRect();
      const inGrip=(handle && handle.contains(e.target)) || (t.clientY < rect.top+64 && !e.target.closest('input,textarea,select,button'));
      tracking=!!inGrip && sheet.scrollTop<=2; dragging=false;
      startX=t.clientX; startY=t.clientY; lastY=t.clientY;
    }
    function onMove(e){
      if(!tracking || !e.touches || !e.touches.length) return;
      const t=e.touches[0],dx=t.clientX-startX,dy=t.clientY-startY; lastY=t.clientY;
      if(Math.abs(dx)>Math.abs(dy)*1.1){tracking=false;return;}
      if(dy>12 && sheet.scrollTop<=2) dragging=true;
    }
    function onEnd(e){
      if(!tracking){dragging=false;return;}
      const t=e.changedTouches&&e.changedTouches[0];
      if(t){const dx=t.clientX-startX,dy=t.clientY-startY;
        if(dragging && dy>68 && Math.abs(dx)<70 && sheet.scrollTop<=2) closeSheet();
      }
      tracking=false;dragging=false;
    }
    sheet.addEventListener('touchstart',onStart,{passive:true});
    sheet.addEventListener('touchmove',onMove,{passive:true});
    sheet.addEventListener('touchend',onEnd,{passive:true});
    sheet.addEventListener('touchcancel',function(){tracking=false;dragging=false;},{passive:true});
  })();

  const sheetTitle = document.getElementById('sheetTitle');
  if(sheetTitle && !document.getElementById('closeSaleSheetBtn')){
    const titleRow=document.createElement('div'); titleRow.className='sheet-title-row';
    sheetTitle.parentNode.insertBefore(titleRow,sheetTitle); titleRow.appendChild(sheetTitle);
    const closeBtn=document.createElement('button'); closeBtn.type='button'; closeBtn.id='closeSaleSheetBtn'; closeBtn.className='sheet-close-btn'; closeBtn.setAttribute('aria-label','Cerrar formulario de venta'); closeBtn.textContent='✕';
    closeBtn.addEventListener('click',closeSheet); titleRow.appendChild(closeBtn);
  }

  /* ---------------- form state ---------------- */
  let formState = { pagado: false, retira: 'cliente' };
  let editingSaleId = null;
  let editingClientSalesIds = null;
  let itemRowCounter = 0;

  function categoryOptionsHtml(selected){
    return categories.map(function(c){
      let sel = (c === selected) ? ' selected' : '';
      return '<option value="' + escapeHtml(c) + '"' + sel + '>' + escapeHtml(c) + '</option>';
    }).join('');
  }

  function addItemRow(prefill, isOriginal, existingSaleId){
    itemRowCounter++;
    let rowId = 'row' + itemRowCounter;
    let container = document.getElementById('itemRowsContainer');
    let defaultCat = (prefill && prefill.categoria) || (categories.length ? categories[0] : '');

    let html =
      '<div class="item-row" data-row-id="' + rowId + '"' + (isOriginal ? ' data-original="1"' : '') + (existingSaleId ? ' data-sale-id="' + escapeHtml(existingSaleId) + '"' : '') + '>' +
        '<div class="item-row-header">' +
          '<span class="item-row-label">Artículo</span>' +
          '<button type="button" class="item-row-del" data-del-row="' + rowId + '">✕ Quitar</button>' +
        '</div>' +
        '<label class="item-field item-field-name"><span>Nombre del artículo</span><div class="input-row">' +
          '<input type="text" class="row-articulo" aria-label="Nombre del artículo" placeholder="Ej: remera azul talle M" value="' + (prefill ? escapeHtml(prefill.articulo) : '') + '">' +
          '<button class="mic-btn" type="button" data-row="' + rowId + '" data-field="articulo" data-mode="text" aria-label="Dictar artículo"><svg class="mic-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6"/></svg></button>' +
        '</div></label>' +
        '<label class="item-field item-field-price"><span>Precio</span><div class="input-row">' +
          '<input type="number" class="row-precio" aria-label="Precio del artículo" placeholder="$ 0" inputmode="decimal" value="' + (prefill ? prefill.precio : '') + '">' +
          '<button class="mic-btn" type="button" data-row="' + rowId + '" data-field="precio" data-mode="number" aria-label="Dictar precio"><svg class="mic-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6"/></svg></button>' +
        '</div></label>' +
        '<div class="item-field item-field-category"><span>Categoría</span><div class="category-picker"><select class="row-categoria category-picker-native" aria-label="Categoría del artículo">' + categoryOptionsHtml(defaultCat) + '</select><button type="button" class="category-picker-trigger" aria-haspopup="listbox" aria-expanded="false"><span class="category-picker-value">' + escapeHtml(defaultCat || 'Elegir categoría') + '</span><span class="category-picker-chevron" aria-hidden="true">⌄</span></button><div class="category-picker-menu" role="listbox" hidden></div></div></div>' +
      '</div>';

    container.insertAdjacentHTML('beforeend', html);
    let rowEl = container.querySelector('[data-row-id="' + rowId + '"]');

    rowEl.querySelectorAll('.mic-btn').forEach(function(btn){
      btn.addEventListener('click', function(){ startDictation(btn); });
    });
    initializeCategoryPicker(rowEl);
    if(!voiceSupported){
      rowEl.querySelectorAll('.mic-btn').forEach(function(b){ b.style.display = 'none'; });
    }
    rowEl.querySelector('.row-precio').addEventListener('input', updateItemsTotal);
    rowEl.querySelector('.row-articulo').addEventListener('input', updateItemsTotal);
    rowEl.querySelector('.item-row-del').addEventListener('click', function(){
      rowEl.remove();
      updateItemsTotal();
      updateItemRowLabels();
    });

    updateItemsTotal();
    updateItemRowLabels();
  }

  function updateItemRowLabels(){
    let rows = document.querySelectorAll('#itemRowsContainer .item-row');
    rows.forEach(function(r, idx){
      r.querySelector('.item-row-label').textContent = 'Artículo ' + (idx + 1);
      let del = r.querySelector('.item-row-del');
      // En edición masiva se pueden quitar artículos existentes; al guardar se eliminan.
      del.style.display = (rows.length <= 1 && !editingClientSalesIds) ? 'none' : 'inline-block';
    });
  }

  function updateItemsTotal(){
    let total = 0;
    document.querySelectorAll('#itemRowsContainer .row-precio').forEach(function(inp){
      let v = parseFloat(inp.value);
      if(!isNaN(v)) total += v;
    });
    let totalText = money(total);
    let el = document.getElementById('itemsTotalValue');
    if(el) el.textContent = totalText;
    let footerEl = document.getElementById('sheetFooterTotal');
    if(footerEl) footerEl.textContent = totalText;
    const footerBar = document.querySelector('#sheet .sheet-save-bar');
    if(footerBar){
      const hasCompleteItem = Array.from(document.querySelectorAll('#itemRowsContainer .item-row')).some(function(row){
        const name = (row.querySelector('.row-articulo') || {}).value || '';
        const rawPrice = (row.querySelector('.row-precio') || {}).value;
        const price = parseFloat(rawPrice);
        return name.trim().length > 0 && Number.isFinite(price) && price > 0;
      });
      footerBar.classList.toggle('is-empty', !hasCompleteItem);
      footerBar.setAttribute('aria-hidden', hasCompleteItem ? 'false' : 'true');
    }
  }

  function initializeCategoryPicker(rowEl){
    const picker=rowEl && rowEl.querySelector('.category-picker');
    if(!picker) return;
    const select=picker.querySelector('.row-categoria');
    const trigger=picker.querySelector('.category-picker-trigger');
    const valueLabel=picker.querySelector('.category-picker-value');
    const menu=picker.querySelector('.category-picker-menu');
    if(!select || !trigger || !menu || picker.dataset.initialized==='true') return;
    picker.dataset.initialized='true';
    const menuHome=menu.parentNode;
    const menuAnchor=document.createComment('category-picker-menu-anchor');
    menuHome.insertBefore(menuAnchor,menu);
    let resizeFrame=null;

    function restoreMenu(){
      if(menu.parentNode===document.body) menuAnchor.parentNode.insertBefore(menu,menuAnchor.nextSibling);
      menu.style.position='';menu.style.left='';menu.style.top='';menu.style.width='';menu.style.maxHeight='';menu.style.zIndex='';
    }
    function close(){
      menu.hidden=true;trigger.setAttribute('aria-expanded','false');picker.classList.remove('is-open');
      restoreMenu();
    }
    function positionMenu(){
      if(menu.hidden || menu.parentNode!==document.body) return;
      const rect=trigger.getBoundingClientRect();
      const margin=8;
      const availableBelow=Math.max(0,window.innerHeight-rect.bottom-margin);
      const availableAbove=Math.max(0,rect.top-margin);
      const openAbove=availableBelow<150 && availableAbove>availableBelow;
      const available=openAbove?availableAbove:availableBelow;
      const maxHeight=Math.max(100,Math.min(320,Math.floor(available),Math.floor(window.innerHeight*.48)));
      menu.style.position='fixed';
      menu.style.left=Math.max(8,Math.min(rect.left,window.innerWidth-rect.width-8))+'px';
      menu.style.width=Math.min(rect.width,window.innerWidth-16)+'px';
      menu.style.maxHeight=maxHeight+'px';
      menu.style.top=(openAbove?Math.max(8,rect.top-maxHeight-6):Math.min(window.innerHeight-maxHeight-8,rect.bottom+6))+'px';
      menu.style.zIndex='20000';
    }
    function renderOptions(filterText){
      const previousSearch=menu.querySelector('.category-picker-search');
      const search=document.createElement('input');
      search.type='search';search.className='category-picker-search';search.placeholder='Buscar categoría…';
      search.setAttribute('aria-label','Buscar categoría');search.autocomplete='off';search.value=filterText||'';
      menu.innerHTML='';
      menu.appendChild(search);
      const list=document.createElement('div');list.className='category-picker-options';menu.appendChild(list);
      const query=search.value.trim().toLocaleLowerCase('es');
      const matches=categories.filter(function(category){return category.toLocaleLowerCase('es').includes(query);});
      if(!matches.length){
        const empty=document.createElement('div');empty.className='category-picker-empty';empty.textContent=categories.length?'No se encontraron categorías':'No hay categorías disponibles';list.appendChild(empty);
      }
      matches.forEach(function(category){
        const option=document.createElement('button');
        option.type='button';option.className='category-picker-option';option.setAttribute('role','option');
        option.setAttribute('aria-selected',String(select.value===category));option.textContent=category;
        if(select.value===category) option.classList.add('is-selected');
        option.addEventListener('click',function(event){
          event.preventDefault();event.stopPropagation();
          select.value=category;
          select.dispatchEvent(new Event('change',{bubbles:true}));
          valueLabel.textContent=category;
          close();trigger.focus({preventScroll:true});
        });
        list.appendChild(option);
      });
      search.addEventListener('input',function(){
        const value=search.value;
        renderOptions(value);
        const nextSearch=menu.querySelector('.category-picker-search');
        if(nextSearch){nextSearch.focus();nextSearch.setSelectionRange(value.length,value.length);}
      });
      if(previousSearch && !filterText) search.value='';
    }
    trigger.addEventListener('click',function(event){
      event.preventDefault();event.stopPropagation();
      document.querySelectorAll('.category-picker.is-open').forEach(function(other){
        if(other!==picker){
          other.classList.remove('is-open');
          const otherMenu=other._categoryPickerMenu;
          const otherTrigger=other.querySelector('.category-picker-trigger');
          if(otherMenu){otherMenu.hidden=true;if(otherMenu.parentNode===document.body){const anchor=other._categoryPickerAnchor;if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(otherMenu,anchor.nextSibling);}}
          if(otherTrigger)otherTrigger.setAttribute('aria-expanded','false');
        }
      });
      const opening=menu.hidden;
      if(!opening){close();return;}
      renderOptions('');
      document.body.appendChild(menu);
      menu.hidden=false;trigger.setAttribute('aria-expanded','true');picker.classList.add('is-open');
      positionMenu();
      const search=menu.querySelector('.category-picker-search');if(search)search.blur();
    });
    picker._categoryPickerMenu=menu;picker._categoryPickerAnchor=menuAnchor;
    menu.addEventListener('click',function(event){event.stopPropagation();});
    document.addEventListener('pointerdown',function(event){if(!picker.contains(event.target)&&!menu.contains(event.target)) close();},true);
    document.addEventListener('keydown',function(event){if(event.key==='Escape'&&!menu.hidden){close();trigger.focus({preventScroll:true});}});
    window.addEventListener('resize',positionMenu,{passive:true});
    window.addEventListener('scroll',positionMenu,{passive:true,capture:true});
    select.addEventListener('change',function(){valueLabel.textContent=select.value || 'Elegir categoría';if(!menu.hidden)renderOptions('');});
    renderOptions('');
    valueLabel.textContent=select.value || 'Elegir categoría';
  }

  function refreshAllRowCategorySelects(){
    document.querySelectorAll('#itemRowsContainer .row-categoria').forEach(function(sel){
      let current = sel.value;
      sel.innerHTML = categoryOptionsHtml(current || (categories.length ? categories[0] : ''));
      const picker=sel.closest('.category-picker');
      if(picker){
        const label=picker.querySelector('.category-picker-value');
        if(label) label.textContent=sel.value || 'Elegir categoría';
        const menu=picker.querySelector('.category-picker-menu');
        if(menu) menu.innerHTML='';
      }
    });
  }

  document.getElementById('addItemRowBtn').addEventListener('click', function(){ addItemRow(); });

  function resetForm(){
    document.getElementById('fCliente').value = '';
    document.getElementById('fTercero').value = '';
    formState.pagado = false; formState.retira = 'cliente';
    document.querySelectorAll('.pago-opt').forEach(function(b){ b.classList.toggle('active', b.dataset.val === '0'); });
    document.querySelectorAll('.retira-opt').forEach(function(b){ b.classList.toggle('active', b.dataset.val === 'cliente'); });
    document.getElementById('terceroField').style.display = 'none';
    document.getElementById('newCatRow').style.display = 'none';
    document.getElementById('fNuevaCategoria').value = '';

    document.getElementById('itemRowsContainer').innerHTML = '';
    itemRowCounter = 0;
    addItemRow();
    document.getElementById('addItemRowBtn').style.display = 'block';

    editingSaleId = null;
    document.getElementById('sheetTitle').textContent = 'Nueva venta';
    sheet.classList.add('new-sale-mode');
    sheet.classList.remove('edit-sale-mode');
    document.getElementById('saveBtnText').textContent = 'Guardar venta';
  }

  function openEditSheet(item){
    editingClientSalesIds = null;
    editingSaleId = item.id;
    document.getElementById('fCliente').value = item.cliente;
    document.getElementById('fTercero').value = item.tercero || '';

    formState.pagado = !!item.pagado;
    formState.retira = item.retira === 'otro' ? 'otro' : 'cliente';

    document.querySelectorAll('.pago-opt').forEach(function(b){ b.classList.toggle('active', b.dataset.val === (formState.pagado ? '1' : '0')); });
    document.querySelectorAll('.retira-opt').forEach(function(b){ b.classList.toggle('active', b.dataset.val === formState.retira); });
    document.getElementById('terceroField').style.display = (formState.retira === 'otro') ? 'block' : 'none';

    // El artículo que se está editando queda marcado como fila "original"
    // (no se puede quitar desde acá). Pero SÍ se pueden agregar más
    // artículos nuevos para el mismo cliente en la misma edición.
    document.getElementById('itemRowsContainer').innerHTML = '';
    itemRowCounter = 0;
    addItemRow({ articulo: item.articulo, precio: item.precio, categoria: item.categoria }, true);
    document.getElementById('addItemRowBtn').style.display = 'block';

    document.getElementById('sheetTitle').textContent = 'Editar artículo';
    sheet.classList.remove('new-sale-mode');
    document.getElementById('saveBtnText').textContent = 'Guardar cambios';

    openSheet();
  }

  document.getElementById('openNewCatBtn').addEventListener('click', function(){
    let row = document.getElementById('newCatRow');
    row.style.display = (row.style.display === 'none') ? 'flex' : 'none';
    if(row.style.display === 'flex'){ document.getElementById('fNuevaCategoria').focus(); }
  });

  document.getElementById('confirmNewCat').addEventListener('click', async function(){
    let input = document.getElementById('fNuevaCategoria');
    let name = input.value.trim();
    if(!name){ showToast('Escribí un nombre para la categoría'); return; }
    let exists = categories.some(function(c){ return c.toLowerCase() === name.toLowerCase(); });
    if(!exists){
      const saved=await persistNewCategory(name);
      if(!saved) return;
      categories.push(name);
    }
    input.value = '';
    document.getElementById('newCatRow').style.display = 'none';
    refreshAllRowCategorySelects();
    renderCategoryManager();
    showToast(exists?'La categoría ya estaba disponible.':'Categoría creada');
  });

  document.querySelectorAll('.pago-opt').forEach(function(btn){
    btn.addEventListener('click', function(){
      document.querySelectorAll('.pago-opt').forEach(function(b){ b.classList.remove('active'); });
      btn.classList.add('active');
      formState.pagado = btn.dataset.val === '1';
    });
  });
  document.querySelectorAll('.retira-opt').forEach(function(btn){
    btn.addEventListener('click', function(){
      document.querySelectorAll('.retira-opt').forEach(function(b){ b.classList.remove('active'); });
      btn.classList.add('active');
      formState.retira = btn.dataset.val;
      document.getElementById('terceroField').style.display = (formState.retira === 'otro') ? 'block' : 'none';
    });
  });

  document.getElementById('saveBtn').addEventListener('click', async function(){
    let cliente = document.getElementById('fCliente').value.trim();
    let tercero = document.getElementById('fTercero').value.trim();

    if(!cliente){ showToast('Falta el nombre del cliente'); return; }
    if(formState.retira === 'otro' && !tercero){ showToast('Falta el nombre de quien retira'); return; }

    let rowEls = document.querySelectorAll('#itemRowsContainer .item-row');
    if(rowEls.length === 0 && !editingClientSalesIds){ showToast('Agregá al menos un artículo'); return; }

    let items = [];
    for(let i = 0; i < rowEls.length; i++){
      let articulo = rowEls[i].querySelector('.row-articulo').value.trim();
      let precio = parseFloat(rowEls[i].querySelector('.row-precio').value);
      let categoria = rowEls[i].querySelector('.row-categoria').value || 'Sin categoría';
      if(!articulo){ showToast('Falta el nombre del artículo ' + (i + 1)); return; }
      if(isNaN(precio) || precio <= 0){ showToast('Precio inválido en el artículo ' + (i + 1)); return; }
      items.push({ articulo: articulo, precio: precio, categoria: categoria });
    }

    let saveBtn = document.getElementById('saveBtn');
    saveBtn.disabled = true;

    try{
      if(editingClientSalesIds){
        const rows = Array.from(rowEls);
        const existingIds = editingClientSalesIds.slice();
        const keptIds = rows.map(function(row){return row.getAttribute('data-sale-id');}).filter(Boolean);
        const removedIds = existingIds.filter(function(id){return !keptIds.includes(id);});
        for(let i=0;i<rows.length;i++){
          const rowId = rows[i].getAttribute('data-sale-id');
          const it = items[i];
          const saleData = {cliente:cliente, articulo:it.articulo, precio:it.precio, pagado:formState.pagado, retira:formState.retira, tercero:formState.retira==='otro'?tercero:'', categoria:it.categoria};
          if(rowId){
            const upd = await sb.from('sales').update(saleData).eq('id',rowId).select();
            if(upd.error) throw upd.error;
            if(!upd.data || upd.data.length!==1) throw new Error('No se pudo confirmar la actualización de uno de los artículos.');
            const idx = sales.findIndex(function(x){return x.id===rowId;});
            if(idx!==-1) sales[idx]=mapRowToSale(upd.data[0]);
            notifyCatalogSalesChanged();
          }else{
            const ins = await sb.from('sales').insert(saleData).select();
            if(ins.error) throw ins.error;
            ins.data.forEach(function(row){sales.unshift(mapRowToSale(row));});
          }
        }
        if(removedIds.length){
          const removedSales=sales.filter(function(x){return removedIds.includes(x.id);});
          if(removedSales.length!==removedIds.length)throw new Error('No se pudieron identificar todos los artículos quitados.');
          let confirmedDeletedIds=new Set();
          sales=sales.filter(function(x){return !removedIds.includes(x.id);});
          scheduleUndoableDeletion({
            message:(removedSales.length===1?'Artículo quitado.':'Artículos quitados: '+removedSales.length+'.')+' Podés deshacer',
            undo:function(){
              sales=sales.concat(removedSales.filter(function(item){return !confirmedDeletedIds.has(String(item.id));}));
            },
            commit:async function(){
              await deleteSalesRowsAndVerify(removedIds,function(ids){confirmedDeletedIds=ids;});
            }
          });
        }
        editingClientSalesIds = null;
        await persistClientIfNew(cliente);
        render(); closeSheet(); showToast('Venta actualizada');
      }else if(editingSaleId){
        let saleData = {
          cliente: cliente,
          articulo: items[0].articulo,
          precio: items[0].precio,
          pagado: formState.pagado,
          retira: formState.retira,
          tercero: formState.retira === 'otro' ? tercero : '',
          categoria: items[0].categoria
        };
        let updRes = await sb.from('sales').update(saleData).eq('id', editingSaleId).select();
        if(updRes.error) throw updRes.error;
        if(!updRes.data || updRes.data.length!==1) throw new Error('No se pudo confirmar la actualización de la venta.');
        let idx = sales.findIndex(function(s){ return s.id === editingSaleId; });
        if(idx !== -1){ sales[idx] = mapRowToSale(updRes.data[0]); }
        notifyCatalogSalesChanged();

        // Artículos extra agregados durante esta edición (además del que
        // se estaba corrigiendo) se guardan como ventas nuevas del mismo cliente.
        let extraCount = 0;
        if(items.length > 1){
          let extraBatch = items.slice(1).map(function(it){
            return {
              cliente: cliente,
              articulo: it.articulo,
              precio: it.precio,
              pagado: formState.pagado,
              retira: formState.retira,
              tercero: formState.retira === 'otro' ? tercero : '',
              categoria: it.categoria
            };
          });
          let extraRes = await sb.from('sales').insert(extraBatch).select();
          if(extraRes.error) throw extraRes.error;
          extraRes.data.forEach(function(row){ sales.unshift(mapRowToSale(row)); });
          extraCount = extraRes.data.length;
        }

        await persistClientIfNew(cliente);
        render();
        closeSheet();
        showToast(extraCount > 0 ? 'Actualizado, y ' + extraCount + ' artículo(s) nuevo(s) agregado(s)' : 'Artículo actualizado');
      }else{
        let batch = items.map(function(it){
          return {
            cliente: cliente,
            articulo: it.articulo,
            precio: it.precio,
            pagado: formState.pagado,
            retira: formState.retira,
            tercero: formState.retira === 'otro' ? tercero : '',
            categoria: it.categoria
          };
        });
        let res = await sb.from('sales').insert(batch).select();
        if(res.error) throw res.error;
        res.data.forEach(function(row){ sales.unshift(mapRowToSale(row)); });
        await persistClientIfNew(cliente);
        render();
        closeSheet();
        showToast(items.length > 1 ? items.length + ' artículos guardados' : 'Venta guardada');
      }
    }catch(e){
      showToast('No se pudo guardar. Probá de nuevo.');
    }finally{
      saveBtn.disabled = false;
    }
  });

  /* ---------------- reset all ---------------- */
  function handleManualExport(){
    if(sales.length === 0){ showToast('No hay ventas para exportar.'); return; }
    let today = new Date().toISOString().slice(0,10);
    exportSalesToCSV(sales, 'feritapp-historial-completo-' + today + '.csv');
    showToast('CSV descargado');
  }
  document.getElementById('exportCsvBtn').addEventListener('click', handleManualExport);

  document.getElementById('changePasswordBtn').addEventListener('click', async function(){
    let current = document.getElementById('profileCurrentPin').value;
    let newPin = document.getElementById('profileNewPin').value;
    let newPinConfirm = document.getElementById('profileNewPinConfirm').value;
    let err = document.getElementById('profilePwError');
    err.style.display = 'none';

    if(!current){ err.textContent = 'Ingresá tu contraseña actual.'; err.style.display = 'block'; return; }
    if(!isValidPassword(newPin)){ err.textContent = 'La nueva contraseña necesita mínimo 8 caracteres, una minúscula, una mayúscula, un número y un símbolo.'; err.style.display = 'block'; return; }
    if(newPin !== newPinConfirm){ err.textContent = 'Las contraseñas nuevas no coinciden.'; err.style.display = 'block'; return; }
    if(!currentUserEmail){ err.textContent = 'No se pudo identificar tu cuenta, volvé a iniciar sesión.'; err.style.display = 'block'; return; }

    let btn = document.getElementById('changePasswordBtn');
    btn.disabled = true;

    // Antes de cambiarla, reverifico que la contraseña actual sea correcta
    // (por si alguien deja el celu desbloqueado con la sesión abierta).
    let verifyRes = await sb.auth.signInWithPassword({ email: currentUserEmail, password: current });
    if(verifyRes.error){
      err.textContent = 'La contraseña actual no es correcta.';
      err.style.display = 'block';
      btn.disabled = false;
      return;
    }

    let updRes = await sb.auth.updateUser({ password: newPin });
    btn.disabled = false;

    if(updRes.error){
      err.textContent = 'No se pudo actualizar la contraseña: ' + updRes.error.message;
      err.style.display = 'block';
      return;
    }

    document.getElementById('profileCurrentPin').value = '';
    document.getElementById('profileNewPin').value = '';
    document.getElementById('profileNewPinConfirm').value = '';
    showToast('Contraseña actualizada');
  });

  document.getElementById('resetBtn').addEventListener('click', async function(){
    if(!await window.FeritDialogs.confirm('¿Quitar todo el historial de ventas? Vas a tener 10 segundos para deshacerlo.')) return;
    const previousSales=sales.slice();
    if(!previousSales.length){showToast('No hay ventas para eliminar.');return;}
    const historyIds=previousSales.map(function(item){return String(item.id);});
    if(new Set(historyIds).size!==historyIds.length){showToast('No se pudo verificar el historial. Actualizá la pantalla antes de eliminarlo.');return;}
    let confirmedDeletedIds=new Set();
    sales=[];
    render();
    scheduleUndoableDeletion({
      message:'Historial quitado. Podés deshacer',
      undo:function(){
        sales=sales.concat(previousSales.filter(function(item){return !confirmedDeletedIds.has(String(item.id));}));
      },
      commit:async function(){
        await deleteSalesRowsAndVerify(historyIds,function(ids){confirmedDeletedIds=ids;});
      }
    });
  });

  /* ---------------- voice dictation ---------------- */
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const voiceSupported = !!SpeechRec;
  if(!voiceSupported){
    document.getElementById('voiceWarning').innerHTML =
      '<div class="voice-warning">El dictado por voz no está disponible en este navegador. Probá abrir la app con Chrome en Android para usar el micrófono, o cargá los datos escribiendo directamente.</div>';
    document.querySelectorAll('.mic-btn').forEach(function(b){ b.style.display = 'none'; });
  }

  const NUM_WORDS = {
    'cero':0,'un':1,'uno':1,'una':1,'dos':2,'tres':3,'cuatro':4,'cinco':5,'seis':6,'siete':7,'ocho':8,'nueve':9,
    'diez':10,'once':11,'doce':12,'trece':13,'catorce':14,'quince':15,'dieciseis':16,'diecisiete':17,'dieciocho':18,'diecinueve':19,
    'veinte':20,'veintiun':21,'veintiuno':21,'veintidos':22,'veintitres':23,'veinticuatro':24,'veinticinco':25,'veintiseis':26,'veintisiete':27,'veintiocho':28,'veintinueve':29,
    'treinta':30,'cuarenta':40,'cincuenta':50,'sesenta':60,'setenta':70,'ochenta':80,'noventa':90,
    'cien':100,'ciento':100,'doscientos':200,'doscientas':200,'trescientos':300,'trescientas':300,
    'cuatrocientos':400,'cuatrocientas':400,'quinientos':500,'quinientas':500,'seiscientos':600,'seiscientas':600,
    'setecientos':700,'setecientas':700,'ochocientos':800,'ochocientas':800,'novecientos':900,'novecientas':900
  };
  function stripAccents(s){
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  }
  function wordsToNumber(text){
    let clean = stripAccents(text.toLowerCase())
      .replace(/pesos|peso|con\s*\d+\s*centavos?/g, ' ')
      .replace(/[^a-z0-9\s]/g,' ');
    let words = clean.split(/\s+/).filter(Boolean);
    let total = 0, current = 0, found = false;
    words.forEach(function(w){
      if(/^\d+$/.test(w)){ current += parseInt(w,10); found = true; return; }
      if(w in NUM_WORDS){ current += NUM_WORDS[w]; found = true; return; }
      if(w === 'mil'){ current = (current === 0 ? 1 : current) * 1000; total += current; current = 0; found = true; return; }
      if(w === 'millon' || w === 'millones'){ current = (current === 0 ? 1 : current) * 1000000; total += current; current = 0; found = true; return; }
      // ignore filler words like "y", "de"
    });
    total += current;
    return found ? total : null;
  }
  function extractPrice(transcript){
    let digitMatch = transcript.replace(/[.,](?=\d{3}\b)/g,'').match(/\d+/g);
    if(digitMatch){
      // Tomamos solo el primer grupo de dígitos (no los concatenamos todos).
      // Si se concatenaran, un decimal accidental (ej: "1500.50" -> ["1500","50"])
      // o un doble dictado por ruido terminarían formando un precio absurdo
      // como 150050 en vez de 1500.
      return parseInt(digitMatch[0], 10);
    }
    return wordsToNumber(transcript);
  }

  function resolveDictationInput(btn){
    let targetId = btn.getAttribute('data-target');
    if(targetId){ return document.getElementById(targetId); }
    let rowId = btn.getAttribute('data-row');
    let field = btn.getAttribute('data-field');
    if(rowId && field){
      let rowEl = document.querySelector('[data-row-id="' + rowId + '"]');
      if(rowEl){ return rowEl.querySelector('.row-' + field); }
    }
    return null;
  }

  function startDictation(btn){
    if(!voiceSupported) return;
    let mode = btn.getAttribute('data-mode');
    let input = resolveDictationInput(btn);
    if(!input) return;

    let recognition = new SpeechRec();
    recognition.lang = 'es-AR';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    btn.classList.add('listening');

    recognition.onresult = function(event){
      let transcript = event.results[0][0].transcript;
      if(mode === 'number'){
        let parsed = extractPrice(transcript);
        if(parsed !== null){
          input.value = parsed;
        }else{
          showToast('No entendí el número, escribilo manualmente');
        }
      }else{
        let cap = transcript.charAt(0).toUpperCase() + transcript.slice(1);
        input.value = cap;
      }
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    recognition.onerror = function(event){
      if(event.error === 'not-allowed' || event.error === 'permission-denied'){
        showToast('Permiso de micrófono denegado');
      }else if(event.error === 'no-speech'){
        showToast('No se detectó voz, intentá de nuevo');
      }
    };
    recognition.onend = function(){
      btn.classList.remove('listening');
    };
    try{ recognition.start(); }catch(e){ btn.classList.remove('listening'); }
  }

  document.querySelectorAll('.mic-btn').forEach(function(btn){
    btn.addEventListener('click', function(){ startDictation(btn); });
  });

  /* ---------------- init ---------------- */
  /* ---------------- tema: claro / oscuro / sistema ---------------- */
  const THEME_KEY = 'feritapp-theme';

  function resolveIsDark(choice){
    if(choice === 'dark') return true;
    if(choice === 'light') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function applyTheme(choice){
    let isDark = resolveIsDark(choice);
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    document.querySelectorAll('.theme-opt').forEach(function(btn){
      btn.classList.toggle('active', btn.getAttribute('data-theme-choice') === choice);
    });
    let themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if(themeColorMeta){ themeColorMeta.setAttribute('content', isDark ? '#14101f' : '#7c3aed'); }
  }

  function setTheme(choice){
    try{ localStorage.setItem(THEME_KEY, choice); }catch(e){}
    applyTheme(choice);
  }

  document.querySelectorAll('.theme-opt').forEach(function(btn){
    btn.addEventListener('click', function(){ setTheme(btn.getAttribute('data-theme-choice')); });
  });

  if(window.matchMedia){
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function(){
      let current = 'system';
      try{ current = localStorage.getItem(THEME_KEY) || 'system'; }catch(e){}
      if(current === 'system'){ applyTheme('system'); }
    });
  }

  (function initTheme(){
    let saved = 'system';
    try{ saved = localStorage.getItem(THEME_KEY) || 'system'; }catch(e){}
    applyTheme(saved);
  })();

  /* ---------------- accesibilidad: tamaño global de letra ---------------- */
  const FONT_SCALE_KEY = 'feritapp-font-scale';
  const FONT_SCALE_PRESETS = ['0.9','1','1.15','1.3','1.5'];

  function applyFontScale(value){
    const scale = FONT_SCALE_PRESETS.includes(String(value)) ? String(value) : '1';
    document.documentElement.style.setProperty('--font-scale', scale);
    document.querySelectorAll('[data-font-scale]').forEach(function(btn){
      const selected = btn.getAttribute('data-font-scale') === scale;
      btn.classList.toggle('active', selected);
      btn.setAttribute('aria-pressed', String(selected));
    });
    const label = document.getElementById('fontScaleLabel');
    if(label) label.textContent = 'Tamaño actual: ' + Math.round(Number(scale) * 100) + '%';
  }

  function setFontScale(value){
    const scale = FONT_SCALE_PRESETS.includes(String(value)) ? String(value) : '1';
    try{ localStorage.setItem(FONT_SCALE_KEY, scale); }catch(e){}
    applyFontScale(scale);
  }

  document.querySelectorAll('.font-scale-option').forEach(function(btn){
    btn.addEventListener('click', function(){ setFontScale(btn.getAttribute('data-font-scale')); });
  });
  const resetFontScaleBtn = document.getElementById('resetFontScale');
  if(resetFontScaleBtn) resetFontScaleBtn.addEventListener('click', function(){ setFontScale('1'); });
  (function initFontScale(){
    let saved = '1';
    try{ saved = localStorage.getItem(FONT_SCALE_KEY) || '1'; }catch(e){}
    applyFontScale(saved);
  })();

  initGate();

  /* ---------------- PWA: registrar service worker ---------------- */
  if('serviceWorker' in navigator){
    window.addEventListener('load', function(){
      navigator.serviceWorker.register('sw.js').catch(function(){ /* si falla, la app sigue funcionando igual */ });
    });
  }

  /* ---------------- PWA: banner propio de instalación ---------------- */
  const installBanner = document.getElementById('installBanner');
  const menuInstallBtn = document.getElementById('menuInstallBtn');
  let deferredInstallPrompt = null;

  function showInstallBanner(){
    if(localStorage.getItem('installBannerDismissed') === '1') return;
    installBanner.style.display = 'flex';
    document.body.style.paddingTop = installBanner.offsetHeight + 'px';
  }
  // A diferencia de showInstallBanner(), esta versión ignora el "no
  // volver a mostrar": se usa cuando el usuario pide instalar a
  // propósito desde el menú, así que sí o sí hay que mostrárselo.
  function forceShowInstallBanner(){
    installBanner.style.display = 'flex';
    document.body.style.paddingTop = installBanner.offsetHeight + 'px';
  }
  function hideInstallBanner(){
    installBanner.style.display = 'none';
    document.body.style.paddingTop = '';
  }

  function isIos(){
    return /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  }
  function isStandalone(){
    return (window.navigator.standalone === true) ||
           (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  }

  // Android/Chrome/Edge: Chrome nos avisa cuando la app cumple los
  // requisitos de instalación disparando este evento. Lo interceptamos
  // para mostrar NUESTRO banner en vez de esperar a que el usuario
  // busque la opción en el menú de 3 puntitos.
  window.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault();
    deferredInstallPrompt = e;
    document.getElementById('installBannerText').textContent = '📲 Instalá la app para acceso rápido';
    document.getElementById('installBannerBtn').style.display = 'inline-block';
    showInstallBanner();
    menuInstallBtn.style.display = 'block';
  });

  document.getElementById('installBannerBtn').addEventListener('click', async function(){
    if(!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    hideInstallBanner();
    menuInstallBtn.style.display = 'none';
  });

  document.getElementById('installBannerClose').addEventListener('click', function(){
    hideInstallBanner();
    localStorage.setItem('installBannerDismissed', '1');
    // Ojo: NO ocultamos menuInstallBtn acá — cerrar el banner no debe
    // dejarte sin ninguna forma de instalar salvo por los 3 puntitos.
  });

  window.addEventListener('appinstalled', function(){
    hideInstallBanner();
    localStorage.setItem('installBannerDismissed', '1');
    menuInstallBtn.style.display = 'none';
    deferredInstallPrompt = null;
  });

  // Ítem del menú: siempre disponible una vez que Chrome ofreció instalar
  // (Android) o directamente en iPhone (donde no hay evento programático).
  menuInstallBtn.addEventListener('click', function(){
    menuDropdown.style.display = 'none';
    if(deferredInstallPrompt){
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then(function(){
        deferredInstallPrompt = null;
        menuInstallBtn.style.display = 'none';
      });
    }else if(isIos() && !isStandalone()){
      document.getElementById('installBannerText').textContent = '📲 Instalá FeritApp: tocá Compartir → Agregar a inicio';
      document.getElementById('installBannerBtn').style.display = 'none';
      forceShowInstallBanner();
    }
  });

  // iOS/Safari: no existe beforeinstallprompt, así que mostramos
  // instrucciones manuales. El ítem del menú queda siempre visible acá
  // (no depende de si el banner se cerró antes), porque es la única
  // forma de volver a ver el instructivo sin depender del banner.
  if(isIos() && !isStandalone()){
    menuInstallBtn.style.display = 'block';
    document.getElementById('installBannerText').textContent = '📲 Instalá FeritApp: tocá Compartir → Agregar a inicio';
    document.getElementById('installBannerBtn').style.display = 'none';
    showInstallBanner();
  }
});

