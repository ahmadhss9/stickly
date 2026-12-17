/**
 * Stiq's one sound: a soft drop when a dragged note leaves the edge it was held by.
 * Made on the spot with Web Audio, so there is no file to load or license.
 */

/** Loud enough for laptop speakers with the PC at a third of its volume. */
const GAIN = 0.34;
const LENGTH = 0.2;
/** Let go of the speakers after this, so headphones and laptops can sleep. */
const IDLE_MS = 8000;

let enabled = false;
let ctx: AudioContext | null = null;
let idleTimer: ReturnType<typeof setTimeout> | undefined;
let lastPlayed = -Infinity;

export function setSound(on: boolean) {
  enabled = on;
}

/** Wakes the speakers early, so the sound isn't late when it's needed. */
export async function readySound(): Promise<void> {
  if (!enabled) return;
  try {
    ctx ??= new AudioContext({ latencyHint: "interactive" });
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => ctx?.suspend().catch(() => {}), IDLE_MS);
    if (ctx.state !== "running") await ctx.resume();
  } catch {
    // No speakers is fine.
  }
}

/** Leans slightly toward the edge the note left. Never throws. */
export async function playRelease(side: "left" | "right" | null = null): Promise<void> {
  const asked = performance.now();
  if (!enabled || asked - lastPlayed < 180) return;
  lastPlayed = asked;
  const asleep = ctx?.state !== "running";
  await readySound();
  // Late is worse than silent.
  if (!ctx || ctx.state !== "running" || performance.now() - asked > 250) return;

  // Speakers that were asleep swallow the first moment.
  const t = ctx.currentTime + (asleep ? 0.08 : 0.005);
  const pitch = 0.97 + Math.random() * 0.06;
  const pan = ctx.createStereoPanner();
  pan.pan.value = side === "left" ? -0.3 : side === "right" ? 0.3 : 0;
  pan.connect(ctx.destination);
  // The quiet octave on top is what small speakers can actually reproduce.
  for (const [octave, gain] of [
    [1, GAIN],
    [2, GAIN * 0.28],
  ]) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.frequency.setValueAtTime(400 * octave * pitch, t);
    osc.frequency.exponentialRampToValueAtTime(270 * octave * pitch, t + LENGTH * 0.7);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    amp.gain.setTargetAtTime(0, t + 0.04, LENGTH / 5);
    osc.connect(amp).connect(pan);
    osc.start(t);
    osc.stop(t + LENGTH + 0.1);
    if (octave === 1) osc.onended = () => pan.disconnect();
  }
}
