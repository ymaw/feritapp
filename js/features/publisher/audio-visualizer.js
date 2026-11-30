export function initAudioVisualizer() {
  const visualizer = document.getElementById('publisherAudioVisualizer');
  const levelLabel = document.getElementById('publisherAudioLevel');
  if (!visualizer || !levelLabel) return;

  const bars = Array.from(visualizer.querySelectorAll('span'));
  let animationFrame = 0;
  let speakingTimer = null;
  let active = false;
  let speaking = false;
  let phase = 0;

  function setSpeaking(value, label) {
    if (!active) return;
    const nextSpeaking = Boolean(value);
    if (speaking !== nextSpeaking) {
      speaking = nextSpeaking;
      visualizer.classList.toggle('is-speaking', speaking);
      visualizer.classList.toggle('is-listening', !speaking);
    }
    visualizer.style.setProperty('--voice-level', speaking ? '0.65' : '0');
    if (label) levelLabel.textContent = label;
  }

  function render() {
    if (!active) return;
    phase += 0.16;
    bars.forEach((bar, index) => {
      const wave = (Math.sin(phase + index * 0.72) + 1) / 2;
      const height = speaking ? 8 + wave * 28 : 4 + wave * 5;
      bar.style.height = Math.round(height) + 'px';
      bar.style.opacity = String(speaking ? 0.75 + wave * 0.25 : 0.5 + wave * 0.35);
    });
    animationFrame = window.requestAnimationFrame(render);
  }

  function start() {
    stop();
    active = true;
    speaking = false;
    phase = 0;
    visualizer.classList.add('is-active', 'is-listening');
    visualizer.classList.remove('is-speaking');
    levelLabel.textContent = 'Reconocimiento activo · esperando voz';
    render();
  }

  function stop() {
    active = false;
    speaking = false;
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    if (speakingTimer) window.clearTimeout(speakingTimer);
    speakingTimer = null;
    visualizer.classList.remove('is-active', 'is-listening', 'is-speaking');
    visualizer.style.setProperty('--voice-level', '0');
    bars.forEach(bar => { bar.style.height = '4px'; bar.style.opacity = ''; });
    levelLabel.textContent = 'Micrófono inactivo.';
  }

  function onSpeechDetected() {
    if (!active) return;
    setSpeaking(true, 'Voz detectada por el reconocedor · transcribiendo');
    if (speakingTimer) window.clearTimeout(speakingTimer);
    speakingTimer = window.setTimeout(() => {
      speakingTimer = null;
      setSpeaking(false, 'Reconocimiento activo · esperando voz');
    }, 850);
  }

  window.addEventListener('publisher:dictation-start', start);
  window.addEventListener('publisher:dictation-stop', stop);
  window.addEventListener('publisher:dictation-speaking', onSpeechDetected);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') stop();
  });
  window.addEventListener('pagehide', stop, { once: true });
}
