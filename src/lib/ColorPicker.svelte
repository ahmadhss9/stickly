<script lang="ts">
  import { scale } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import { COLORS, type ColorName } from "$lib/colors";

  let { value, onpick }: { value: ColorName; onpick: (name: ColorName) => void } = $props();

  let open = $state(false);
  let root: HTMLDivElement | undefined = $state();

  const reduced =
    typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = reduced ? 0 : 160;

  const chip = (name: ColorName) =>
    `linear-gradient(135deg, ${COLORS[name].body} 50%, ${COLORS[name].bar} 50%)`;

  function pick(name: ColorName) {
    open = false;
    onpick(name);
  }

  function onWindowPointerDown(e: PointerEvent) {
    if (open && root && !root.contains(e.target as Node)) open = false;
  }

  function onWindowKeyDown(e: KeyboardEvent) {
    if (open && e.key === "Escape") open = false;
  }
</script>

<svelte:window onpointerdown={onWindowPointerDown} onkeydown={onWindowKeyDown} />

<div class="relative flex items-center pl-2" bind:this={root}>
  <button
    class="size-4 cursor-pointer rounded-full border-2 border-ink/40 p-0 transition-transform duration-150 hover:scale-110"
    style:background={chip(value)}
    onclick={() => (open = !open)}
    aria-label="Change color"
    aria-haspopup="true"
    aria-expanded={open}
    title={COLORS[value].label}
  ></button>

  {#if open}
    <div
      class="absolute top-[22px] left-1 z-10 grid w-max grid-cols-[repeat(6,1.25rem)] gap-1.5 rounded-lg border border-black/10 bg-white/95 p-2 shadow-lg"
      style:transform-origin="top left"
      transition:scale={{ duration, start: 0.92, easing: cubicOut }}
      role="menu"
    >
      {#each Object.keys(COLORS) as ColorName[] as name (name)}
        <button
          class="size-5 cursor-pointer rounded-full border p-0 transition-transform duration-150 hover:scale-115 {name ===
          value
            ? 'border-black/80 ring-2 ring-black/25'
            : 'border-black/20'}"
          style:background={chip(name)}
          onclick={() => pick(name)}
          role="menuitem"
          aria-label={COLORS[name].label}
          title={COLORS[name].label}
        ></button>
      {/each}
    </div>
  {/if}
</div>
