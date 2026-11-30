export function initAudioVisualizer() {
  const visualizer = document.getElementById('publisherAudioVisualizer');
  const levelLabel = document.getElementById('publisherAudioLevel');
  if (!visualizer || !levelLabel) return;

  const bars = Array.from(visualizer.querySelectorAll('span'));
  let animationFrame = 0;
  let speakingTimer = null;
  let active = false;
  let speaking = false;
  let requestToken = 0;
  let mediaStream = null;
  let audioContext = null;
  let analyser = null;
  let frequencyData = null;
  let timeData = null;
  let smoothedLevel = 0;

  function setSpeaking(value, label) {
    if (!active) return;
    const nextSpeaking = Boolean(value);
    if (speaking !== nextSpeaking) {
      speaking = nextSpeaking;
      visualizer.classList.toggle('is-speaking', speaking);
      visualizer.classList.toggle('is-listening', !speaking);
    }
    if (label) levelLabel.textContent = label;
  }

  function render() {
    if (!active) return;

    if (analyser && frequencyData && timeData) {
      analyser.getByteFrequencyData(frequencyData);
      analyser.getByteTimeDomainData(timeData);

      let sumSquares = 0;
      for (let index = 0; index < timeData.length; index += 1) {
        const sample = (timeData[index] - 128) / 128;
        sumSquares += sample * sample;
      }
      const rms = Math.sqrt(sumSquares / timeData.length);
      smoothedLevel = smoothedLevel * 0.72 + rms * 0.28;
      const voiceDetected = smoothedLevel >= 0.035;
      setSpeaking(voiceDetected, voiceDetected
        ? 'Sonido detectado · nivel de micrófono en tiempo real'
        : 'Micrófono activo · esperando que hables');

      const bucketSize = Math.max(1, Math.floor(frequencyData.length / Math.max(1, bars.length)));
      bars.forEach((bar, index) => {
        const start = index * bucketSize;
        const end = Math.min(frequencyData.length, start + bucketSize);
        let total = 0;
        for (let bin = start; bin < end; bin += 1) total += frequencyData[bin];
        const average = end > start ? total / (end - start) / 255 : 0;
        const height = 4 + Math.min(1, average * 2.8) * 38;
        bar.style.height = Math.round(height) + 'px';
        bar.style.opacity = String(0.45 + Math.min(1, average * 2) * 0.55);
      });
    } else {
      bars.forEach(bar => {
        bar.style.height = '4px';
        bar.style.opacity = '0.55';
      });
    }

    animationFrame = window.requestAnimationFrame(render);
  }

  function releaseAudioResources() {
    const stream = mediaStream;
    const context = audioContext;
    const source = analyser;
    mediaStream = null;
    audioContext = null;
    analyser = null;
    frequencyData = null;
    timeData = null;
    smoothedLevel = 0;

    if (source && source.disconnect) {
      try { source.disconnect(); } catch (error) { /* Ya estaba desconectado. */ }
    }
    if (stream) stream.getTracks().forEach(track => track.stop());
    if (context && context.state !== 'closed') {
      try {
        const closing = context.close();
        if (closing && typeof closing.catch === 'function') closing.catch(() => {});
      } catch (error) { /* El contexto puede haberse cerrado durante el cambio de página. */ }
    }
  }

  async function connectMicrophone(token) {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      levelLabel.textContent = 'Dictado activo · nivel de micrófono no disponible en este navegador.';
      return;
    }

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      if (active && token === requestToken) {
        levelLabel.textContent = 'Dictado activo · no se pudo medir el nivel del micrófono.';
      }
      return;
    }

    if (!active || token !== requestToken) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }

    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      stream.getTracks().forEach(track => track.stop());
      levelLabel.textContent = 'Dictado activo · medición de volumen no compatible.';
      return;
    }

    try {
      const context = new AudioContextConstructor();
      const meter = context.createAnalyser();
      meter.fftSize = 256;
      const input = context.createMediaStreamSource(stream);
      input.connect(meter);

      if (!active || token !== requestToken) {
        input.disconnect();
        stream.getTracks().forEach(track => track.stop());
        if (context.state !== 'closed') context.close().catch(() => {});
        return;
      }

      mediaStream = stream;
      audioContext = context;
      analyser = meter;
      frequencyData = new Uint8Array(meter.frequencyBinCount);
      timeData = new Uint8Array(meter.fftSize);
      levelLabel.textContent = 'Micrófono activo · esperando que hables';
      if (context.state === 'suspended') {
        try { await context.resume(); } catch (error) { /* La medición seguirá si el navegador la permite. */ }
      }
    } catch (error) {
      stream.getTracks().forEach(track => track.stop());
      levelLabel.textContent = 'Dictado activo · no se pudo iniciar la medición de volumen.';
    }
  }

  function start() {
    stop();
    active = true;
    const token = requestToken;
    visualizer.classList.add('is-active', 'is-listening');
    visualizer.classList.remove('is-speaking');
    levelLabel.textContent = 'Activando medición del micrófono…';
    render();
    connectMicrophone(token);
  }

  function stop() {
    requestToken += 1;
    active = false;
    speaking = false;
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    if (speakingTimer) window.clearTimeout(speakingTimer);
    speakingTimer = null;
    releaseAudioResources();
    visualizer.classList.remove('is-active', 'is-listening', 'is-speaking');
    visualizer.style.setProperty('--voice-level', '0');
    bars.forEach(bar => { bar.style.height = '4px'; bar.style.opacity = ''; });
    levelLabel.textContent = 'Micrófono inactivo.';
  }

  function onSpeechDetected() {
    if (!active || analyser) return;
    setSpeaking(true, 'Voz reconocida · medición de volumen no disponible');
    if (speakingTimer) window.clearTimeout(speakingTimer);
    speakingTimer = window.setTimeout(() => {
      speakingTimer = null;
      setSpeaking(false, 'Dictado activo · esperando voz (nivel no disponible)');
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
