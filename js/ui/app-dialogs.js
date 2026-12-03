(function() {
  'use strict';
  function openDialog(config) {
    return new Promise(function(resolve) {
      const backdrop = document.createElement('div');
      backdrop.className = 'fa-dialog-backdrop fa-app-dialog-backdrop';
      const dialog = document.createElement('section');
      dialog.className = 'fa-dialog fa-app-dialog';
      dialog.setAttribute('role', config.kind === 'alert' ? 'alertdialog' : 'dialog');
      dialog.setAttribute('aria-modal', 'true');
      const icon = document.createElement('div');
      icon.className = 'fa-dialog-icon';
      icon.textContent = config.kind === 'alert' ? 'i' : (config.kind === 'prompt' ? '✎' : '?');
      icon.setAttribute('aria-hidden', 'true');
      const heading = document.createElement('h2');
      heading.textContent = config.title || (config.kind === 'alert' ? 'Aviso' : config.kind === 'prompt' ? 'Editar' : 'Confirmar acción');
      const message = document.createElement('p');
      message.textContent = config.message || '';
      const actions = document.createElement('div');
      actions.className = 'fa-dialog-actions';
      let field = null;
      if (config.kind === 'prompt') {
        field = document.createElement('input');
        field.type = 'text';
        field.className = 'fa-dialog-input';
        field.value = config.value || '';
        field.maxLength = 100;
        field.setAttribute('aria-label', config.inputLabel || 'Nuevo nombre');
      }
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'fa-dialog-cancel';
      cancel.textContent = config.kind === 'alert' ? 'Cerrar' : 'Cancelar';
      const accept = document.createElement('button');
      accept.type = 'button';
      accept.className = 'fa-dialog-confirm';
      accept.textContent = config.acceptLabel || (config.kind === 'alert' ? 'Entendido' : config.kind === 'prompt' ? 'Guardar' : 'Confirmar');
      if (config.kind === 'alert') actions.append(accept);
      else actions.append(cancel, accept);
      dialog.append(icon, heading, message);
      if (field) dialog.appendChild(field);
      dialog.appendChild(actions);
      backdrop.appendChild(dialog);
      document.body.appendChild(backdrop);
      document.body.classList.add('fa-dialog-open');
      const previousFocus = document.activeElement;
      let finished = false;
      function finish(value) {
        if (finished) return;
        finished = true;
        document.removeEventListener('keydown', onKeydown);
        backdrop.remove();
        if (!document.querySelector('.fa-app-dialog-backdrop')) document.body.classList.remove('fa-dialog-open');
        if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
        resolve(value);
      }
      function onKeydown(event) {
        if (event.key === 'Escape') { event.preventDefault(); finish(config.kind === 'prompt' ? null : false); }
        if (event.key === 'Enter' && field && document.activeElement === field) { event.preventDefault(); finish(field.value); }
        if (event.key === 'Tab') {
          const focusable = field ? [cancel, accept, field] : [cancel, accept].filter(function(button) { return button.isConnected; });
          if (focusable.length) {
            const current = focusable.indexOf(document.activeElement);
            const next = event.shiftKey ? (current <= 0 ? focusable.length - 1 : current - 1) : (current + 1) % focusable.length;
            event.preventDefault(); focusable[next].focus();
          }
        }
      }
      cancel.addEventListener('click', function() { finish(config.kind === 'prompt' ? null : false); });
      accept.addEventListener('click', function() { finish(field ? field.value : true); });
      backdrop.addEventListener('click', function(event) { if (event.target === backdrop && config.kind !== 'alert') finish(config.kind === 'prompt' ? null : false); });
      document.addEventListener('keydown', onKeydown);
      (field || (config.kind === 'confirm' ? cancel : accept)).focus();
      if (field) field.select();
    });
  }
  window.FeritDialogs = {
    alert: function(message, title) { return openDialog({ kind: 'alert', message: message, title: title }); },
    confirm: function(message, title, acceptLabel) { return openDialog({ kind: 'confirm', message: message, title: title, acceptLabel: acceptLabel }); },
    prompt: function(message, value, title) { return openDialog({ kind: 'prompt', message: message, value: value, title: title }); }
  };
}());
