import { flushSync } from "svelte";

/** Crossfade the whole note between two states. Falls back to an instant change. */
export function morph(update: () => void) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !document.startViewTransition) {
    update();
    return;
  }
  document.startViewTransition(() => flushSync(update));
}
