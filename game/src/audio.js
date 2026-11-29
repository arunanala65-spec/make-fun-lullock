// The soundscape: a soft two-note pad that plays under the whole session
// and a gentle chime each time a ring settles. Both follow the session's
// `dim` value — as the scene darkens, the sound quiets and mellows, with
// every change ramped so nothing ever jumps. Everything is synthesised
// with WebAudio; the game loads no sound files.

import { PAD_GAIN_DUSK, PAD_GAIN_NIGHT, CHIME_GAIN_DUSK, CHIME_GAIN_NIGHT } from './config.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function createSoundscape() {
  let ctx = null;
  let padGain = null;
  let padFilter = null;

  // Browsers only allow sound after a gesture, so the pad starts on the
  // player's first click or key press.
  function ensureStarted() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    ctx = new AudioCtor();
    padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 800;
    padFilter.Q.value = 0.4;
    padGain = ctx.createGain();
    padGain.gain.value = 0;
    padFilter.connect(padGain);
    padGain.connect(ctx.destination);
    // A quiet fifth: G3 with D4 above it, very slightly detuned.
    for (const [freq, detune] of [[196, 0], [293.66, 4], [392, -3]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const voice = ctx.createGain();
      voice.gain.value = freq === 196 ? 0.5 : 0.28;
      osc.connect(voice);
      voice.connect(padFilter);
      osc.start();
    }
    padGain.gain.setTargetAtTime(PAD_GAIN_DUSK, ctx.currentTime, 2.5);
  }

  // Follow the dimming: quieter and darker as the evening deepens.
  function setDim(dim) {
    if (!ctx) return;
    const now = ctx.currentTime;
    padGain.gain.setTargetAtTime(lerp(PAD_GAIN_DUSK, PAD_GAIN_NIGHT, dim), now, 1.2);
    padFilter.frequency.setTargetAtTime(lerp(800, 280, dim), now, 1.2);
  }

  // One soft chime when a ring settles — quieter the later it happens.
  function chime(dim) {
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 880;
    const gain = ctx.createGain();
    const peak = lerp(CHIME_GAIN_DUSK, CHIME_GAIN_NIGHT, dim);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 2.5);
  }

  // During the breathing cue the pad swells very slightly with each
  // breath in, and settles back on the breath out.
  function breatheSwell(scale, dim) {
    if (!ctx) return;
    const base = lerp(PAD_GAIN_DUSK, PAD_GAIN_NIGHT, dim);
    padGain.gain.setTargetAtTime(base * (1 + scale * 0.35), ctx.currentTime, 0.8);
  }

  return { ensureStarted, setDim, chime, breatheSwell };
}
