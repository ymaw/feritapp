export function initAudioVisualizer() {
  const visualizer = document.getElementById('publisherAudioVisualizer');
  const levelLabel = document.getElementById('publisherAudioLevel');
  if (!visualizer || !levelLabel) return;

  const bars = Array.from(visualizer.querySelectorAll('span'));
  let active = false;
  let meterStarting = false;
  let mediaStream = null;
  let audioContext = null;
  let analyser = null;
  let animationFrame = 0;
  let sampleBuffer = null;
  let smoothedLevel = 0;

  function setIdleBars() {
    bars.forEach(function(bar) {
      bar.style.height = '4px';
      bar.style.opacity = '0.45';
    });
  }

  function stopMeter() {
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    if (mediaStream) {
      mediaStream.getTracks().forEach(function(track) { track.stop(); });
    }
    mediaStream = null;
    if (audioContext) {
      const context = audioContext;
      audioContext = null;
      analyser = null;
      context.close().catch(function() {});
    }
    sampleBuffer = null;
    smoothedLevel = 0;
  }

  function stop() {
    active = false;
    meterStarting = false;
    stopMeter();
    visualizer.classList.remove('is-active', 'is-listening', 'is-speaking');
    visualizer.style.setProperty('--voice-level', '0');
    setIdleBars();
    levelLabel.textContent = 'Micrófono inactivo.';
  }

  function renderLevel() {
    if (!active || !analyser || !sampleBuffer) return;
    analyser.getByteTimeDomainData(sampleBuffer);

    let sumSquares = 0;
    for (let index = 0; index < sampleBuffer.length; index += 1) {
      const sample = (sampleBuffer[index] - 128) / 128;
      sumSquares += sample * sample;
    }
    const rms = Math.sqrt(sumSquares / sampleBuffer.length);
    // El piso atenúa ruido ambiente; la amplitud restante proviene del micrófono.
    const normalized = Math.max(0, Math.min(1, (rms - 0.012) * 5.5));
    smoothedLevel = smoothedLevel * 0.62 + normalized * 0.38;
    const speaking = smoothedLevel > 0.035;

    visualizer.classList.toggle('is-speaking', speaking);
    visualizer.classList.toggle('is-listening', !speaking);
    visualizer.style.setProperty('--voice-level', smoothedLevel.toFixed(3));
    bars.forEach(function(bar, index) {
      const start = Math.floor(index * sampleBuffer.length / bars.length);
      const end = Math.max(start + 1, Math.floor((index + 1) * sampleBuffer.length / bars.length));
      let localPeak = 0;
      for (let sampleIndex = start; sampleIndex < end; sampleIndex += 1) {
        localPeak = Math.max(localPeak, Math.abs(sampleBuffer[sampleIndex] - 128) / 128);
      }
      const amplitude = Math.max(smoothedLevel * 0.55, localPeak * 0.72);
      const height = 4 + Math.min(30, amplitude * 34);
      bar.style.height = height.toFixed(1) + 'px';
      bar.style.opacity = String(0.48 + Math.min(0.52, amplitude));
    });
    levelLabel.textContent = speaking
      ? 'Nivel de voz detectado por el micrófono'
      : 'Micrófono activo · esperando que hables';
    animationFrame = window.requestAnimationFrame(renderLevel);
  }

  async function startMeter() {
    if (!active || meterStarting || mediaStream) return;
    meterStarting = true;
    try {
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        throw new Error('El navegador no permite medir el nivel del micrófono.');
      }
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error('El navegador no ofrece medición de audio.');
      // Este stream se usa exclusivamente para medir amplitud. No se conecta
      // ni modifica el stream interno que utiliza SpeechRecognition.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      if (!active) {
        stream.getTracks().forEach(function(track) { track.stop(); });
        return;
      }
      mediaStream = stream;
      audioContext = new AudioContextClass();
      if (audioContext.state === 'suspended') await audioContext.resume();
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.35;
      const source = audioContext.createMediaStreamSource(mediaStream);
      source.connect(analyser);
      sampleBuffer = new Uint8Array(analyser.fftSize);
      renderLevel();
    } catch (error) {
      if (active) {
        setIdleBars();
        visualizer.classList.remove('is-speaking');
        visualizer.classList.add('is-listening');
        levelLabel.textContent = 'No se pudo medir el volumen; el dictado sigue activo.';
        console.warn('[FeritApp] Medidor de volumen no disponible:', error);
      }
      stopMeter();
    } finally {
      meterStarting = false;
    }
  }

  function start() {
    stop();
    active = true;
    visualizer.classList.add('is-active', 'is-listening');
    setIdleBars();
    levelLabel.textContent = 'Micrófono activo · esperando que hables';
    void startMeter();
  }

  window.addEventListener('publisher:dictation-start', start);
  window.addEventListener('publisher:dictation-stop', stop);
  document.addEventListener('visibilitychange', function() {
    if (document.visibilityState === 'hidden') stop();
  });
  window.addEventListener('pagehide', stop, { once: true });
}
