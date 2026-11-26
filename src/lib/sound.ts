/**
 * Tiny synthesized sound effects (Web Audio): no audio files, works offline.
 * Off by default; enabled from Settings. Short and soft by design.
 */
let enabled = false;
let ctx: AudioContext | null = null;

export function setSoundEnabled(on: boolean) {
  enabled = on;
}

export type SoundName = 'add' | 'discover' | 'fanfare';

const NOTES: Record<SoundName, [number, number][]> = {
  // [frequency Hz, start offset s]
  add: [[660, 0], [880, 0.07]],
  discover: [[523, 0], [659, 0.09], [784, 0.18], [1047, 0.27]],
  fanfare: [[392, 0], [523, 0.1], [659, 0.2], [784, 0.3], [1047, 0.45]],
};

export function playSound(name: SoundName) {
  if (!enabled) return;
  try {
    ctx ??= new AudioContext();
    const now = ctx.currentTime;
    for (const [freq, at] of NOTES[name]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, now + at);
      gain.gain.linearRampToValueAtTime(0.08, now + at + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + at + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + at);
      osc.stop(now + at + 0.25);
    }
  } catch {
    /* audio unavailable */
  }
}
