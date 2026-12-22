(() => {
  'use strict';
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  const box = document.querySelector('.reed-box');
  const notice = document.querySelector('#audio-notice');
  const shortcuts = box.querySelector('input');
  const buttons = [...box.querySelectorAll('[data-key]')];
  const directions = [...box.querySelectorAll('[data-direction]')];
  const names = document.documentElement.lang === 'es'
    ? ['Do','Do♯','Re','Mi♭','Mi','Fa','Fa♯','Sol','La♭','La','Si♭','Si']
    : ['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
  let audio, reeds, output, direction = 0;
  // Each physical contact owns one button. Multiple contacts can share its voice.
  const held = new Map();
  const voices = new Map();
  const pitch = button => Number(button.dataset.pitches.split(',')[direction]);

  function openAudio() {
    if (!audio) {
      audio = new Audio({latencyHint: 'interactive'});
      // Two slightly detuned reeds share this harmonic spectrum.
      const partials = new Float32Array([0,1,.58,.38,.19,.14,.09,.06,.05,.025,.018,.01]);
      reeds = audio.createPeriodicWave(new Float32Array(partials.length), partials);
      output = audio.createDynamicsCompressor();
      output.connect(audio.destination);
    }
    if (audio.state !== 'running') audio.resume().catch(unavailable);
  }

  function start(button) {
    const time = audio.currentTime;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(.145, time + .012);
    gain.gain.setTargetAtTime(.106, time + .015, .055);
    gain.connect(output);
    const sources = [-3, 4].map(cents => {
      const reed = audio.createOscillator();
      reed.setPeriodicWave(reeds);
      reed.frequency.value = 440 * 2 ** ((pitch(button) - 69) / 12);
      reed.detune.value = cents;
      reed.connect(gain);
      reed.start(time);
      return reed;
    });
    voices.set(button, {gain, sources, time});
    button.setAttribute('aria-pressed', 'true');
  }

  function stop(button) {
    const voice = voices.get(button);
    if (!voice) return;
    const {gain, sources, time} = voice;
    const end = Math.max(audio.currentTime, time + .035);
    gain.gain.setTargetAtTime(0, end, .012);
    sources.forEach(source => source.stop(end + .07));
    sources[0].onended = () => gain.disconnect();
    voices.delete(button);
    button.setAttribute('aria-pressed', 'false');
  }

  function press(id, button) {
    if (held.has(id)) return;
    try {
      openAudio();
      if (!voices.has(button)) start(button);
      held.set(id, button);
    } catch {
      unavailable();
    }
  }
  function release(id) {
    const button = held.get(id);
    if (!button) return;
    held.delete(id);
    if (![...held.values()].includes(button)) stop(button);
  }
  function silence() {
    held.clear();
    for (const button of voices.keys()) stop(button);
  }
  function unavailable() {
    silence();
    notice.hidden = false;
    box.hidden = true;
  }

  function setDirection(next) {
    direction = next;
    directions.forEach((control, i) => control.setAttribute('aria-pressed', String(i === direction)));
    for (const button of buttons) {
      const midi = pitch(button);
      const name = names[midi % 12];
      button.querySelector('strong').textContent = name;
      button.setAttribute('aria-label', name + (Math.floor(midi / 12) - 1) + ', ' + button.dataset.key);
      if (voices.has(button)) {
        stop(button);
        start(button);
      }
    }
  }
  directions.forEach((control, i) => control.addEventListener('click', () => {
    if (direction !== i) setDirection(i);
  }));
  for (const button of buttons) {
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      button.setPointerCapture(event.pointerId);
      press(event.pointerId, button);
    });
    for (const type of ['pointerup','pointercancel','lostpointercapture']) {
      button.addEventListener(type, event => release(event.pointerId));
    }
    button.addEventListener('contextmenu', event => event.preventDefault());
    // Keyboard or assistive activation without a pointer plays one short note.
    button.addEventListener('click', event => {
      if (event.detail !== 0) return;
      const id = Symbol();
      press(id, button);
      setTimeout(() => release(id), 300);
    });
  }
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') return silence();
    if (box.hidden || !shortcuts.checked || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    const button = buttons.find(b => b.dataset.key === event.key.toUpperCase());
    if (!button || event.repeat) return;
    event.preventDefault();
    press(event.code || event.key.toUpperCase(), button);
  });
  window.addEventListener('keyup', event => release(event.code || event.key.toUpperCase()));
  window.addEventListener('blur', silence);
  window.addEventListener('pagehide', silence);
  document.addEventListener('visibilitychange', () => { if (document.hidden) silence(); });
  box.querySelector('#silence').addEventListener('click', silence);
  shortcuts.addEventListener('change', silence);
  setDirection(0);
  notice.hidden = true;
  box.hidden = false;
})();
