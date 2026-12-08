'use strict';

const playTossImpact = (() => {
  let noiseBuffer;

  return function playTossImpact(audio, output, prop) {
    const now = audio.currentTime;
    const pitch = 0.94 + Math.random() * 0.12;
    if (!noiseBuffer || noiseBuffer.sampleRate !== audio.sampleRate) {
      noiseBuffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * 0.3), audio.sampleRate);
      const samples = noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }

    function envelope(delay, duration, volume) {
      const start = now + delay;
      const gain = audio.createGain();
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      gain.connect(output);
      return gain;
    }

    function noise(delay, duration, high, low, volume, resonance = 0.8) {
      const source = audio.createBufferSource();
      source.buffer = noiseBuffer;
      const filter = audio.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = resonance;
      filter.frequency.setValueAtTime(high * pitch, now + delay);
      filter.frequency.exponentialRampToValueAtTime(low * pitch, now + delay + duration);
      source.connect(filter).connect(envelope(delay, duration, volume));
      source.start(now + delay, Math.random() * 0.05);
      source.stop(now + delay + duration);
    }

    function tone(delay, duration, high, low, volume, type = 'sine') {
      const source = audio.createOscillator();
      source.type = type;
      source.frequency.setValueAtTime(high * pitch, now + delay);
      source.frequency.exponentialRampToValueAtTime(low * pitch, now + delay + duration);
      source.connect(envelope(delay, duration, volume));
      source.start(now + delay);
      source.stop(now + delay + duration);
    }

    switch (prop) {
      case 'Tomato':
        // A soft body collapsing, followed by small, uneven wet pops.
        noise(0, 0.17, 1900, 280, 0.55);
        tone(0, 0.095, 205, 70, 0.2);
        tone(0.045, 0.045, 510, 180, 0.12);
        tone(0.084, 0.065, 360, 130, 0.1);
        noise(0.108, 0.055, 1100, 380, 0.2);
        break;
      case 'Egg':
        // Short, bright shell fractures with a quieter wet landing underneath.
        noise(0, 0.018, 6300, 3100, 0.83);
        noise(0.012, 0.024, 4600, 2200, 0.6);
        noise(0.036, 0.025, 5200, 2800, 0.42);
        noise(0.067, 0.09, 1400, 420, 0.24);
        break;
      case 'Slipper':
        // The flexible sole makes a second, lighter flap.
        noise(0, 0.065, 2600, 780, 0.58);
        tone(0, 0.07, 410, 145, 0.18, 'triangle');
        noise(0.085, 0.052, 1800, 680, 0.34);
        tone(0.085, 0.055, 315, 180, 0.09, 'triangle');
        break;
      case 'Shoe':
        // Heel click, low body, then a short sole scuff.
        noise(0, 0.033, 1900, 880, 0.48);
        tone(0, 0.19, 145, 58, 0.36);
        tone(0.012, 0.105, 240, 105, 0.13, 'triangle');
        noise(0.025, 0.14, 860, 270, 0.3);
        break;
    }
  };
})();
