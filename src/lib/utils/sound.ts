/**
 * The two sounds of the magnetic edge: a soft pull when it grabs, opens or lets go of a note, and a
 * snap as the note turns into its sticker or back. Made on the spot with Web Audio, so there is no file to load or license.
 */

type Side = "left" | "right" | null;

/** Let go of the speakers after this, so headphones and laptops can sleep. */
const IDLE_MS = 8000;

let enabled = false;
let ctx: AudioContext | null = null;
let idleTimer: ReturnType<typeof setTimeout> | undefined;
let lastPull = -Infinity;

export function setSound(on: boolean) {
  enabled = on;
}

/** Wakes the speakers early, so the sounds aren't late when they're needed. */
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

/** The edge grabs a note, opens it or lets it go. */
export async function playPull(side: Side) {
  const now = performance.now();
  if (now - lastPull < 180) return;
  lastPull = now;
  await play(side, 1.25, (c, out, t, pitch) => {
    tone(c, out, t, 290 * pitch, 440 * pitch, 0.18, 0.28, 0.04);
    tone(c, out, t + 0.02, 580 * pitch, 880 * pitch, 0.16, 0.09, 0.04);
  });
}

/** The note becomes its sticker, or a normal note again. */
export async function playSnap(side: Side = null) {
  await play(side, 0.9, (c, out, t, pitch) => {
    click(c, out, t);
    tone(c, out, t, 330 * pitch, 120 * pitch, 0.2, 0.6, 0.002);
    tone(c, out, t + 0.04, 620 * pitch, 540 * pitch, 0.16, 0.26, 0.004);
  });
}

async function play(
  side: Side,
  gain: number,
  voice: (c: AudioContext, out: AudioNode, t: number, pitch: number) => void,
) {
  if (!enabled) return;
  const asked = performance.now();
  const asleep = ctx?.state !== "running";
  await readySound();
  // Late is worse than silent.
  if (!ctx || ctx.state !== "running" || performance.now() - asked > 250) return;

  const master = ctx.createGain();
  const pan = ctx.createStereoPanner();
  master.gain.value = gain;
  // Leans slightly toward the edge it happens on.
  pan.pan.value = side === "left" ? -0.3 : side === "right" ? 0.3 : 0;
  master.connect(pan).connect(ctx.destination);
  // Speakers that were asleep swallow the first moment.
  voice(ctx, master, ctx.currentTime + (asleep ? 0.08 : 0.005), 0.97 + Math.random() * 0.06);
  setTimeout(() => pan.disconnect(), 600);
}

function tone(
  c: AudioContext,
  out: AudioNode,
  t: number,
  from: number,
  to: number,
  length: number,
  gain: number,
  attack: number,
) {
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length * 0.8);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(amp).connect(out);
  osc.start(t);
  osc.stop(t + length + 0.01);
}

/** A tick of filtered noise, for the moment of contact. */
function click(c: AudioContext, out: AudioNode, t: number) {
  const length = 0.022;
  const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * length), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  const band = c.createBiquadFilter();
  const amp = c.createGain();
  src.buffer = buffer;
  band.type = "bandpass";
  band.Q.value = 1.4;
  band.frequency.value = 2600;
  amp.gain.setValueAtTime(1, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  src.connect(band).connect(amp).connect(out);
  src.start(t);
}
