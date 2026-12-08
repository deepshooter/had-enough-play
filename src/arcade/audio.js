'use strict';

const beepPulseTiming = { intervalMs: 215, durationMs: 160 };

const sound = (() => {
  let muted = false,
    audio;
  function armAudio() {
    if (muted) return;
    try {
      audio ??= new AudioContext();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    } catch {
      /* The game also runs without audio support. */
    }
  }
  let impactNoise;
  function thump(slap, intensity = 1) {
    if (muted || audio?.state !== 'running') return;
    const oscillator = audio.createOscillator(),
      gain = audio.createGain();
    const start = audio.currentTime;
    oscillator.type = slap ? 'triangle' : 'sine';
    oscillator.frequency.setValueAtTime(slap ? 410 : 175, start);
    oscillator.frequency.exponentialRampToValueAtTime(48, start + 0.12);
    gain.gain.setValueAtTime(0.22 * intensity, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(start + 0.15);

    // Blend the short contact sound with the low, resonant body of the hit.
    if (!impactNoise) {
      impactNoise = audio.createBuffer(1, Math.ceil(audio.sampleRate * 0.12), audio.sampleRate);
      const samples = impactNoise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const noise = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const envelope = audio.createGain();
    noise.buffer = impactNoise;
    filter.type = 'bandpass';
    filter.frequency.value = slap ? 1300 + 600 * intensity : 650;
    envelope.gain.setValueAtTime(slap ? 0.36 * intensity : 0.2, start);
    envelope.gain.exponentialRampToValueAtTime(0.001, start + (slap ? 0.095 : 0.055));
    noise.connect(filter).connect(envelope).connect(audio.destination);
    noise.start(start);
  }
  let tossOutput;
  function toss(prop) {
    if (muted || audio?.state !== 'running') return;
    if (!tossOutput) {
      tossOutput = audio.createGain();
      tossOutput.connect(audio.destination);
    }
    playTossImpact(audio, tossOutput, prop);
  }

  let censor;
  function stopBeepBeep() {
    if (!censor) return;
    const now = audio.currentTime;
    if (censor.gain.cancelAndHoldAtTime) censor.gain.cancelAndHoldAtTime(now);
    else censor.gain.cancelScheduledValues(now);
    censor.gain.linearRampToValueAtTime(0, now + 0.006);
    censor.tone.stop(now + 0.006);
    censor = null;
  }
  function beepBeep(pulses) {
    if (muted || audio?.state !== 'running') return;
    stopBeepBeep();
    const tone = audio.createOscillator();
    const envelope = audio.createGain();
    const start = audio.currentTime;
    tone.type = 'sine';
    tone.frequency.value = 1000;
    envelope.gain.value = 0;
    for (let i = 0; i < pulses; i++) {
      const onset = start + i * beepPulseTiming.intervalMs / 1000;
      const end = onset + beepPulseTiming.durationMs / 1000;
      envelope.gain.setValueAtTime(0, onset);
      envelope.gain.linearRampToValueAtTime(0.09, onset + 0.006);
      envelope.gain.setValueAtTime(0.09, end - 0.006);
      envelope.gain.linearRampToValueAtTime(0, end);
    }
    tone.connect(envelope).connect(audio.destination);
    censor = { tone, gain: envelope.gain };
    tone.onended = () => {
      if (censor?.tone === tone) censor = null;
      tone.disconnect();
      envelope.disconnect();
    };
    tone.start(start);
    tone.stop(start + ((pulses - 1) * beepPulseTiming.intervalMs + beepPulseTiming.durationMs) / 1000);
  }
  $('sound').onclick = () => {
    muted = !muted;
    if (muted) stopBeepBeep();
    if (tossOutput) tossOutput.gain.setTargetAtTime(muted ? 0 : 1, audio.currentTime, 0.003);
    $('sound').title = muted ? 'Enable sound' : 'Mute sound';
    $('sound').setAttribute('aria-pressed', String(!muted));
    armAudio();
  };
  return { enable: armAudio, impact: thump, toss, beepBeep, stopBeepBeep };
})();
