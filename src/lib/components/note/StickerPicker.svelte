<script lang="ts">
  import { scale } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import { portal } from "$lib/utils/portal";
  import { tooltip } from "$lib/utils/tooltip";
  import IconButton from "$lib/components/ui/IconButton.svelte";
  import CozySticker from "$lib/components/ui/CozySticker.svelte";
  import { isFestive } from "$lib/components/ui/FestiveSticker.svelte";
  import { bySeason } from "$lib/theme/registry";
  import { STICKERS, type CozyStickerName, type StickerName } from "$lib/theme/stickers";

  let {
    value,
    animations = true,
    onpick,
  }: {
    value: StickerName;
    animations?: boolean;
    onpick: (name: StickerName) => void;
  } = $props();

  const COZY_NAMES = bySeason(
    (Object.keys(STICKERS) as StickerName[]).filter(
      (name): name is CozyStickerName => name !== "none",
    ),
    isFestive,
  );

  let open = $state(false);
  let query = $state("");
  const matches = $derived(COZY_NAMES.filter((name) =>
    STICKERS[name].label.toLowerCase().includes(query.trim().toLowerCase()),
  ));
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
      const rawLeft = anchor.left - (stageRect?.left ?? 0) - 64;
      const left = Math.round(Math.max(6, Math.min(rawLeft, stageWidth - 208)));
      const maxHeight = Math.max(108, Math.round(window.innerHeight - anchor.bottom - 12));
      popStyle = `top:${top}px;left:${left}px;max-height:${maxHeight}px;transform-origin:top left`;
    }
    query = "";
    open = true;
  }

  function pick(name: StickerName) {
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

<div bind:this={root}>
  <IconButton
    icon="paw"
    label="Choose sticker"
    title="Cozy sticker ({STICKERS[value].label})"
    compact
    ariaHaspopup="dialog"
    ariaExpanded={open}
    onclick={toggle}
  />

  {#if open}
    <div
      use:portal
      bind:this={menu}
      class="picker-scroll absolute z-30 flex w-max flex-col gap-1.5 overflow-x-hidden overflow-y-auto rounded-lg border border-black/10 bg-white/95 p-2 shadow-lg"
      style={popStyle}
      transition:scale={{ duration, start: 0.92, easing: cubicOut }}
      role="dialog"
      aria-label="Sticker picker"
    >
      <div class="sticky -top-2 z-10 bg-white/95 py-1">
        <input type="search" bind:value={query} aria-label="Search stickers" placeholder="Search stickers…" class="w-full rounded-md border border-black/15 px-2 py-1 text-xs text-neutral-800" />
      </div>
      <div class="grid grid-cols-3 gap-1.5">
        {#each matches as name (name)}
          <button
            type="button"
            class="flex w-14 cursor-pointer flex-col items-center gap-1 rounded-md border-0 p-1 transition-colors duration-100 hover:bg-black/6 {value ===
            name
              ? 'bg-black/8 ring-1 ring-black/25'
              : 'bg-transparent'}"
            onclick={() => pick(name)}
            aria-pressed={value === name}
            aria-label={STICKERS[name].label}
            use:tooltip={STICKERS[name].label}
          >
            <CozySticker {name} mode="badge" class="size-8" />
            <span class="w-full truncate text-center text-[10px] leading-tight text-neutral-700">
              {STICKERS[name].short}
            </span>
          </button>
        {:else}
          <p class="col-span-3 py-1 text-center text-xs text-neutral-700">No matching stickers</p>
        {/each}
      </div>
      <button
        type="button"
        class="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border-0 px-2 py-1 transition-colors duration-100 hover:bg-black/6 {value ===
        'none'
          ? 'bg-black/8 ring-1 ring-black/25'
          : 'bg-transparent'}"
        onclick={() => pick("none")}
        aria-pressed={value === "none"}
        aria-label={STICKERS.none.label}
        use:tooltip={STICKERS.none.label}
      >
        <span class="h-3.5 w-1.5 rounded-full border border-black/25 bg-black/15"></span>
        <span class="text-[10px] leading-none text-neutral-700">{STICKERS.none.label}</span>
      </button>
    </div>
  {/if}
</div>
