<script lang="ts">
  import { scale } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import { portal } from "$lib/utils/portal";
  import IconButton from "$lib/components/ui/IconButton.svelte";

  const EMOJIS = [
    "✅", "⬜", "📌", "⭐", "🔥", "💡",
    "❗", "⚡", "🎯", "⏰", "📅", "🔔",
    "📝", "📋", "📎", "💻", "📚", "🛒",
    "😊", "😂", "😍", "🤔", "🙌", "👍",
    "❤️", "✨", "🎉", "☕", "🌿", "🎵",
    "👉", "➡️", "✔️", "❌", "💬", "🚀",
  ];

  let {
    onpick,
    animations = true,
  }: { onpick: (emoji: string) => void; animations?: boolean } = $props();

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
      const rawLeft = anchor.left - (stageRect?.left ?? 0) - 48;
      const left = Math.round(Math.max(6, Math.min(rawLeft, stageWidth - 196)));
      const maxHeight = Math.max(96, Math.round(window.innerHeight - anchor.bottom - 12));
      popStyle = `top:${top}px;left:${left}px;max-height:${maxHeight}px;transform-origin:top left`;
    }
    open = true;
  }

  function pick(emoji: string) {
    open = false;
    onpick(emoji);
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
    icon="smile"
    label="Insert emoji"
    title="Insert emoji"
    compact
    ariaHaspopup="true"
    ariaExpanded={open}
    onclick={toggle}
  />

  {#if open}
    <div
      use:portal
      bind:this={menu}
      class="picker-scroll absolute z-30 grid w-max grid-cols-[repeat(6,1.625rem)] gap-1 overflow-y-auto rounded-lg border border-black/10 bg-white/95 p-2 shadow-lg"
      style={popStyle}
      transition:scale={{ duration, start: 0.92, easing: cubicOut }}
      role="menu"
    >
      {#each EMOJIS as emoji (emoji)}
        <button
          type="button"
          class="font-emoji-ui flex size-[1.625rem] cursor-pointer items-center justify-center rounded border-0 bg-transparent p-0 text-base leading-none transition-transform duration-100 hover:scale-115 hover:bg-black/8"
          onmousedown={(e) => e.preventDefault()}
          onclick={() => pick(emoji)}
          role="menuitem"
          aria-label="Insert {emoji}"
        >
          {emoji}
        </button>
      {/each}
    </div>
  {/if}
</div>
