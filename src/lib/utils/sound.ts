/**
 * Stiq's one sound: a soft drop when a dragged note escapes the edge that was pulling on it.
 * Made on the spot with Web Audio, so there is no file to load or license.
 */

const GAIN = 0.08;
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
  await readySound();
  // Late is worse than silent.
  if (!ctx || ctx.state !== "running" || performance.now() - asked > 250) return;

  const t = ctx.currentTime + 0.005;
  const pitch = 0.97 + Math.random() * 0.06;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const pan = ctx.createStereoPanner();
  osc.frequency.setValueAtTime(400 * pitch, t);
  osc.frequency.exponentialRampToValueAtTime(270 * pitch, t + 0.096);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(GAIN, t + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  pan.pan.value = side === "left" ? -0.3 : side === "right" ? 0.3 : 0;
  osc.connect(amp).connect(pan).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.13);
  osc.onended = () => pan.disconnect();
}
