<script lang="ts">
  import { scale } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import { COLORS, type ColorName } from "$lib/theme/colors";
  import { portal } from "$lib/utils/portal";
  import { tooltip } from "$lib/utils/tooltip";

  let {
    value,
    animations = true,
    onpick,
  }: { value: ColorName; animations?: boolean; onpick: (name: ColorName) => void } = $props();

  let open = $state(false);
  let root: HTMLDivElement | undefined = $state();
  let menu: HTMLDivElement | undefined = $state();
  let popStyle = $state("");

  const reduced =
    typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = $derived(animations && !reduced ? 160 : 0);

  const chip = (name: ColorName) =>
    `linear-gradient(135deg, ${COLORS[name].body} 50%, ${COLORS[name].bar} 50%)`;

  function toggle() {
    if (open) {
      open = false;
      return;
    }
    if (root) {
      const stage = root.closest(".stage") as HTMLElement | null;
      const anchor = root.getBoundingClientRect();
      const stageRect = stage?.getBoundingClientRect();
      const top = Math.round(anchor.bottom - (stageRect?.top ?? 0) + 4);
      const stageWidth = stageRect?.width ?? window.innerWidth;
      const rawLeft = anchor.left - (stageRect?.left ?? 0);
      const left = Math.round(Math.max(6, Math.min(rawLeft, stageWidth - 178)));
      const maxHeight = Math.max(84, Math.round(window.innerHeight - anchor.bottom - 12));
      popStyle = `top:${top}px;left:${left}px;max-height:${maxHeight}px;transform-origin:top left`;
    }
    open = true;
  }

  function pick(name: ColorName) {
    open = false;
    onpick(name);
  }

  function onWindowPointerDown(e: PointerEvent) {
    const target = e.target as Node;
    if (open && !root?.contains(target) && !menu?.contains(target)) open = false;
  }

  function onWindowKeyDown(e: KeyboardEvent) {
    if (open && e.key === "Escape") open = false;
  }
</script>

<svelte:window
  onpointerdown={onWindowPointerDown}
  onkeydown={onWindowKeyDown}
  onresize={() => (open = false)}
/>

<div class="relative flex items-center pl-2" bind:this={root}>
  <button
    class="size-4 cursor-pointer rounded-full border-2 border-ink/40 p-0 transition-transform duration-150 hover:scale-110"
    style:background={chip(value)}
    onclick={toggle}
    aria-label="Change color"
    aria-haspopup="true"
    aria-expanded={open}
    use:tooltip={COLORS[value].label}
  ></button>

  {#if open}
    <div
      use:portal
      bind:this={menu}
      class="picker-scroll absolute z-30 grid w-max grid-cols-[repeat(6,1.25rem)] gap-1.5 overflow-y-auto rounded-lg border border-black/10 bg-white/95 p-2 shadow-lg"
      style={popStyle}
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
          use:tooltip={COLORS[name].label}
        ></button>
      {/each}
    </div>
  {/if}
</div>
