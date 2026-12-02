// Code-generated WebAudio: engine hum whose pitch follows speed, countdown beeps,
// a lap chime and a finish fanfare. No audio files, no network.

export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;

  function ensureContext() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 55;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, seconds, type, volume, delay) {
    if (!ensureContext() || muted) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds);
  }

  function setEngine(speedRatio, racing) {
    if (!ctx || !engineOsc) return;
    const target = muted || !racing ? 0 : 0.05;
    engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
    engineOsc.frequency.setTargetAtTime(55 + speedRatio * 165, ctx.currentTime, 0.06);
  }

  function countdownBeep(final) {
    tone(final ? 880 : 440, final ? 0.45 : 0.16, 'square', 0.14, 0);
  }

  function lapChime() {
    tone(660, 0.12, 'triangle', 0.14, 0);
    tone(990, 0.2, 'triangle', 0.14, 0.1);
  }

  function finishFanfare() {
    tone(523, 0.16, 'square', 0.13, 0);
    tone(659, 0.16, 'square', 0.13, 0.15);
    tone(784, 0.16, 'square', 0.13, 0.3);
    tone(1046, 0.5, 'square', 0.15, 0.45);
  }

  function toggleMute() {
    muted = !muted;
    if (ctx && engineGain) engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    return muted;
  }

  function unlock() {
    if (ensureContext() && ctx.state === 'suspended') ctx.resume();
  }

  return { setEngine, countdownBeep, lapChime, finishFanfare, toggleMute, unlock };
}
