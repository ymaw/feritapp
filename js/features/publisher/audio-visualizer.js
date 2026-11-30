export function initAudioVisualizer() {
  const visualizer = document.getElementById('publisherAudioVisualizer');
  const levelLabel = document.getElementById('publisherAudioLevel');
  if (!visualizer || !levelLabel) return;

  const bars = Array.from(visualizer.querySelectorAll('span'));
  let speakingTimer = null;
  let active = false;

  function setListening() {
    if (!active) return;
    visualizer.classList.remove('is-speaking');
    visualizer.classList.add('is-listening');
    bars.forEach(bar => {
      bar.style.height = '4px';
      bar.style.opacity = '0.55';
    });
    levelLabel.textContent = 'Micrófono activo · esperando que hables';
  }

  function start() {
    stop();
    active = true;
    visualizer.classList.add('is-active', 'is-listening');
    setListening();
  }

  function stop() {
    active = false;
    if (speakingTimer) window.clearTimeout(speakingTimer);
    speakingTimer = null;
    visualizer.classList.remove('is-active', 'is-listening', 'is-speaking');
    visualizer.style.setProperty('--voice-level', '0');
    bars.forEach(bar => {
      bar.style.height = '4px';
      bar.style.opacity = '';
    });
    levelLabel.textContent = 'Micrófono inactivo.';
  }

  // SpeechRecognition no expone el volumen PCM del micrófono. En lugar de
  // simular ondas permanentes, las barras reaccionan únicamente a sus eventos
  // de voz reconocida, sin abrir otro stream ni intervenir en la transcripción.
  function onSpeechDetected() {
    if (!active) return;
    if (speakingTimer) window.clearTimeout(speakingTimer);

    visualizer.classList.remove('is-listening');
    visualizer.classList.add('is-speaking');
    levelLabel.textContent = 'Voz detectada · dictando';

    const levels = [7, 13, 19, 26, 32, 24, 16, 29, 34, 22, 14, 27, 18, 31, 23, 12];
    bars.forEach((bar, index) => {
      const height = levels[index % levels.length];
      bar.style.height = height + 'px';
      bar.style.opacity = String(0.7 + (height / 34) * 0.3);
    });

    speakingTimer = window.setTimeout(() => {
      speakingTimer = null;
      setListening();
    }, 420);
  }

  window.addEventListener('publisher:dictation-start', start);
  window.addEventListener('publisher:dictation-stop', stop);
  window.addEventListener('publisher:dictation-speaking', onSpeechDetected);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') stop();
  });
  window.addEventListener('pagehide', stop, { once: true });
}
