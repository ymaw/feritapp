export function initAudioVisualizer() {
  const visualizer = document.getElementById('publisherAudioVisualizer');
  const levelLabel = document.getElementById('publisherAudioLevel');
  if (!visualizer || !levelLabel) return;

  let active = false;
  let speakingTimer = null;

  function stop() {
    active = false;
    if (speakingTimer) window.clearTimeout(speakingTimer);
    speakingTimer = null;
    visualizer.classList.remove('is-active', 'is-listening', 'is-speaking');
    levelLabel.textContent = 'Micrófono inactivo.';
  }

  function start() {
    stop();
    active = true;
    visualizer.classList.add('is-active', 'is-listening');
    levelLabel.textContent = 'Micrófono activo · esperando voz reconocida';
  }

  // SpeechRecognition es el único responsable de acceder al micrófono.
  // No se abre un segundo getUserMedia ni se altera su sesión de captura.
  function onRecognizedSpeech() {
    if (!active) return;
    if (speakingTimer) window.clearTimeout(speakingTimer);
    visualizer.classList.add('is-speaking');
    visualizer.classList.remove('is-listening');
    levelLabel.textContent = 'Voz reconocida · transcribiendo';
    speakingTimer = window.setTimeout(function() {
      speakingTimer = null;
      if (!active) return;
      visualizer.classList.remove('is-speaking');
      visualizer.classList.add('is-listening');
      levelLabel.textContent = 'Micrófono activo · esperando voz reconocida';
    }, 520);
  }

  window.addEventListener('publisher:dictation-start', start);
  window.addEventListener('publisher:dictation-speaking', onRecognizedSpeech);
  window.addEventListener('publisher:dictation-stop', stop);
  document.addEventListener('visibilitychange', function() {
    if (document.visibilityState === 'hidden') stop();
  });
  window.addEventListener('pagehide', stop, { once: true });
}
