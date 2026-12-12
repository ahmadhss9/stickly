<script lang="ts">
  import { scale } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import { THEMES, type ThemeName } from "$lib/themes";
  import { tone, type ColorName } from "$lib/colors";

  let {
    value,
    color,
    onpick,
  }: { value: ThemeName; color: ColorName; onpick: (name: ThemeName) => void } = $props();

  let open = $state(false);
  let root: HTMLDivElement | undefined = $state();

  const reduced =
    typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = reduced ? 0 : 160;

  function pick(name: ThemeName) {
    open = false;
    if (name !== value) onpick(name);
  }

  function onWindowPointerDown(e: PointerEvent) {
    if (open && root && !root.contains(e.target as Node)) open = false;
  }

  function onWindowKeyDown(e: KeyboardEvent) {
    if (open && e.key === "Escape") open = false;
  }
</script>

<svelte:window onpointerdown={onWindowPointerDown} onkeydown={onWindowKeyDown} />

<!-- No `relative` here: the popover anchors to the title bar's tool group so it has room. -->
<div bind:this={root}>
  <button
    class="flex size-6 cursor-pointer items-center justify-center rounded border-0 bg-transparent p-0 text-ink opacity-75 hover:bg-ink/15 hover:opacity-100"
    onclick={() => (open = !open)}
    aria-label="Change theme"
    aria-haspopup="true"
    aria-expanded={open}
    title="Theme: {THEMES[value].label}"
  >
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3 2 8l10 5 10-5-10-5Z" />
      <path d="m2 12 10 5 10-5" />
      <path d="m2 16 10 5 10-5" />
    </svg>
  </button>

  {#if open}
    <div
      class="absolute top-[24px] left-0 z-10 grid max-h-[calc(100vh-34px)] w-max grid-cols-[repeat(3,3.25rem)] gap-x-1.5 gap-y-2 overflow-y-auto rounded-lg border border-black/10 bg-white/95 p-2 font-['Segoe_UI',sans-serif] shadow-lg"
      style:transform-origin="top left"
      transition:scale={{ duration, start: 0.92, easing: cubicOut }}
      role="menu"
    >
      {#each Object.keys(THEMES) as ThemeName[] as name (name)}
        <button
          class="flex cursor-pointer flex-col items-center gap-1 border-0 bg-transparent p-0"
          onclick={() => pick(name)}
          role="menuitem"
          aria-label={THEMES[name].label}
          title={THEMES[name].label}
        >
          <span
            class="block size-[3.25rem] overflow-hidden rounded-md transition-transform duration-150 hover:scale-105 {name ===
            value
              ? 'ring-2 ring-black/70 ring-offset-1'
              : 'ring-1 ring-black/15'}"
          >
            <!-- A real .note, scaled down, so previews always match the theme CSS. -->
            <span class="note mini" data-theme={name} data-tone={tone(color)} data-ref="0042">
              <span class="bar"></span>
              <span class="body">Groceries{"\n"}– oat milk{"\n"}– lemons</span>
            </span>
          </span>
          <span class="text-[10px] leading-none text-neutral-700">{THEMES[name].label}</span>
        </button>
      {/each}
    </div>
  {/if}
</div>
