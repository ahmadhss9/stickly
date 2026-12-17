<script lang="ts">
  import { scale } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import { THEMES, bySeason, type ThemeName, type ThemeSpec } from "$lib/theme/registry";
  import { tone, type ColorName } from "$lib/theme/colors";
  import { portal } from "$lib/utils/portal";
  import { tooltip } from "$lib/utils/tooltip";
  import IconButton from "$lib/components/ui/IconButton.svelte";
  import ProLink from "./ProLink.svelte";
  import CozySticker from "$lib/components/ui/CozySticker.svelte";

  let {
    value,
    color,
    animations = true,
    onpick,
  }: {
    value: ThemeName;
    color: ColorName;
    animations?: boolean;
    onpick: (name: ThemeName) => void;
  } = $props();

  const ORDERED = bySeason(
    Object.keys(THEMES) as ThemeName[],
    (name) => (THEMES[name] as ThemeSpec).holiday === true,
  );

  let open = $state(false);
  let root: HTMLDivElement | undefined = $state();
  let menu: HTMLDivElement | undefined = $state();
  let popStyle = $state("");

  const reduced =
    typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = $derived(animations && !reduced ? 160 : 0);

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
      const rawLeft = anchor.left - (stageRect?.left ?? 0) - 24;
      const left = Math.round(Math.max(6, Math.min(rawLeft, stageWidth - 196)));
      const maxHeight = Math.max(96, Math.round(window.innerHeight - anchor.bottom - 12));
      popStyle = `top:${top}px;left:${left}px;max-height:${maxHeight}px;transform-origin:top left`;
    }
    open = true;
  }

  function pick(name: ThemeName) {
    open = false;
    if (name !== value) onpick(name);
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

<div bind:this={root}>
  <IconButton
    icon="layers"
    label="Change theme"
    title="Theme: {THEMES[value].label}"
    compact
    ariaHaspopup="true"
    ariaExpanded={open}
    onclick={toggle}
  />

  {#if open}
    <div
      use:portal
      bind:this={menu}
      class="picker-scroll absolute z-30 grid w-max grid-cols-[repeat(3,3.25rem)] gap-x-1.5 gap-y-2 overflow-x-hidden overflow-y-auto rounded-lg border border-black/10 bg-white/95 p-2 font-['Segoe_UI',sans-serif] shadow-lg"
      style={popStyle}
      transition:scale={{ duration, start: 0.92, easing: cubicOut }}
      role="menu"
    >
      {#each ORDERED as name (name)}
        <button
          class="flex cursor-pointer flex-col items-center gap-1 border-0 bg-transparent p-0"
          onclick={() => pick(name)}
          role="menuitem"
          aria-label={THEMES[name].label}
          use:tooltip={THEMES[name].label}
        >
          <span
            class="block size-[3.25rem] overflow-hidden rounded-md transition-transform duration-150 hover:scale-105 {name ===
            value
              ? 'ring-2 ring-black/70 ring-offset-1'
              : 'ring-1 ring-black/15'}"
          >
            <span class="note mini" data-theme={name} data-tone={tone(color)} data-ref="0042">
              <span class="bar"></span>
              <span class="body">Groceries{"\n"}– oat milk{"\n"}– lemons</span>
              {#if name === "stickers"}
                <CozySticker name="stiq" mode="badge" class="pointer-events-none absolute right-1 bottom-1 size-5 -rotate-6" />
              {/if}
            </span>
          </span>
          <span class="w-[3.25rem] truncate text-center text-[10px] leading-tight text-neutral-700">{THEMES[name].label}</span>
        </button>
      {/each}
      <div class="col-span-full border-t border-black/8 pt-1"><ProLink text="15 more in Stiq Pro" /></div>
    </div>
  {/if}
</div>
