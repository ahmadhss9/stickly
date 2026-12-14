<script lang="ts">
  import { scale } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import { portal } from "$lib/utils/portal";
  import { tooltip } from "$lib/utils/tooltip";
  import type { ChecklistItem, MathMatch } from "$lib/editor/scratchpad";

  let {
    checklist,
    mathMatches,
    animations = true,
    ontoggleItem,
    onclearDone,
    oninsertMath,
  }: {
    checklist: ChecklistItem[];
    mathMatches: MathMatch[];
    animations?: boolean;
    ontoggleItem: (lineIndex: number) => void;
    onclearDone: () => void;
    oninsertMath: (match: MathMatch) => void;
  } = $props();

  let open = $state(false);
  let copied = $state(false);
  let root: HTMLDivElement | undefined = $state();
  let menu: HTMLDivElement | undefined = $state();
  let popStyle = $state("");
  let copyTimer: ReturnType<typeof setTimeout> | undefined;

  const reduced =
    typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = $derived(animations && !reduced ? 140 : 0);

  const doneCount = $derived(checklist.filter((item) => item.checked).length);
  const pendingMath = $derived(
    mathMatches.length > 0 ? mathMatches[mathMatches.length - 1] : null,
  );
  const visible = $derived(checklist.length > 0 || pendingMath !== null || copied);

  $effect(() => {
    if (checklist.length === 0 && open) {
      open = false;
    }
  });

  function togglePopover() {
    if (open) {
      open = false;
      return;
    }
    if (root) {
      const stage = root.closest(".stage") as HTMLElement | null;
      const anchor = root.getBoundingClientRect();
      const stageRect = stage?.getBoundingClientRect();
      const stageBottom = stageRect?.bottom ?? window.innerHeight;
      const stageWidth = stageRect?.width ?? window.innerWidth;
      const bottom = Math.round(stageBottom - anchor.top + 4);
      const rawLeft = anchor.left - (stageRect?.left ?? 0) + 6;
      const width = Math.min(220, Math.max(150, stageWidth - 16));
      const left = Math.round(Math.max(6, Math.min(rawLeft, stageWidth - width - 6)));
      const maxHeight = Math.max(88, Math.round(anchor.top - (stageRect?.top ?? 0) - 42));
      popStyle = `bottom:${bottom}px;left:${left}px;width:${width}px;max-height:${maxHeight}px;transform-origin:bottom left`;
    }
    open = true;
  }

  async function handleMathClick() {
    if (!pendingMath) return;
    const match = pendingMath;
    oninsertMath(match);
    try {
      await navigator.clipboard.writeText(match.formatted);
    } catch {
      // Ignore clipboard permission errors after inline insertion.
    }
    copied = true;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copied = false;
    }, 900);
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

{#if visible}
  <div
    bind:this={root}
    class="relative flex h-6 flex-none items-center justify-between gap-2 border-t border-ink/10 bg-ink/[0.035] px-2 text-[11px] leading-none text-ink/75 select-none"
  >
    <div class="flex min-w-0 items-center gap-1.5">
      {#if checklist.length > 0}
        <button
          type="button"
          class="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 font-medium transition-colors duration-100 hover:bg-ink/10 hover:text-ink"
          onclick={togglePopover}
          aria-haspopup="dialog"
          aria-expanded={open}
          use:tooltip={"Open checklist items (Ctrl+Enter toggles line)"}
        >
          <svg
            class="size-3 shrink-0"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="2.25" y="2.25" width="11.5" height="11.5" rx="2.5" />
            <path d="M5.25 8.25L7.1 10.1L10.9 6.1" />
          </svg>
          <span>{doneCount}/{checklist.length}</span>
        </button>
      {/if}
    </div>

    <div class="flex min-w-0 items-center justify-end gap-1">
      {#if copied && !pendingMath}
        <span class="rounded bg-ink/10 px-1.5 py-0.5 font-medium text-ink">Copied</span>
      {:else if pendingMath}
        <button
          type="button"
          class="inline-flex max-w-full cursor-pointer items-center gap-1 truncate rounded bg-ink/10 px-1.5 py-0.5 font-mono font-medium text-ink transition-colors duration-100 hover:bg-ink/15"
          onclick={handleMathClick}
          use:tooltip={`Insert ${pendingMath.formatted} & copy (or press Tab)`}
        >
          <span class="truncate">{copied ? "Copied" : `= ${pendingMath.formatted}`}</span>
        </button>
      {/if}
    </div>

    {#if open}
      <div
        use:portal
        bind:this={menu}
        class="picker-scroll absolute z-30 flex flex-col gap-0.5 overflow-y-auto rounded-lg border border-black/15 bg-white/95 p-1.5 text-[#1f1f1f] shadow-lg backdrop-blur-sm"
        style={popStyle}
        transition:scale={{ duration, start: 0.94, easing: cubicOut }}
        role="dialog"
        aria-label="Checklist items"
      >
        <div class="flex items-center justify-between px-1 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-black/50">
          <span>Checklist ({doneCount}/{checklist.length})</span>
          {#if doneCount > 0}
            <button
              type="button"
              class="cursor-pointer rounded px-1 py-0.5 font-medium normal-case tracking-normal text-black/65 hover:bg-black/10 hover:text-black"
              onclick={onclearDone}
            >
              Clear done
            </button>
          {/if}
        </div>
        {#each checklist as item (item.lineIndex)}
          <button
            type="button"
            class="flex w-full cursor-pointer items-start gap-1.5 rounded px-1.5 py-1 text-left text-[12px] leading-snug transition-colors duration-100 hover:bg-black/6"
            onclick={() => ontoggleItem(item.lineIndex)}
          >
            <span
              class="mt-0.5 flex size-3.5 shrink-0 items-center justify-center rounded-[3px] border {item.checked
                ? 'border-black/75 bg-black/80 text-white'
                : 'border-black/35 bg-white'}"
            >
              {#if item.checked}
                <svg
                  class="size-2.5"
                  viewBox="0 0 12 12"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M2.5 6.3L4.8 8.5L9.5 3.6" />
                </svg>
              {/if}
            </span>
            <span class="min-w-0 flex-1 break-words {item.checked ? 'line-through opacity-50' : ''}">
              {item.text || "(empty item)"}
            </span>
          </button>
        {/each}
      </div>
    {/if}
  </div>
{/if}
