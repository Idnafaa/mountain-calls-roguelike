// audio.js — procedural beeps through WebAudio, no sound files.
// Created on the first keypress, so browsers allow it.
let ctx = null;

export function beep(kind) {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const tones = {
      step: [220, 0.03], hit: [160, 0.07], hurt: [110, 0.12],
      kill: [330, 0.1], pickup: [520, 0.08], stair: [440, 0.12],
      quest: [660, 0.2], death: [70, 0.5],
    };
    const [freq, dur] = tones[kind] || tones.step;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // Silence is fine; the game never depends on sound.
  }
}
