<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon, { type IconName } from "$lib/components/ui/Icon.svelte";

  let {
    variant = "secondary",
    type = "button",
    icon,
    label,
    busy = false,
    done = false,
    disabled = false,
    onclick,
    children,
  }: {
    variant?: "primary" | "secondary" | "danger";
    type?: "button" | "submit";
    icon?: IconName;
    /** Spoken name, when the visible text needs more context. */
    label?: string;
    /** Working: shows a spinner and ignores clicks, without changing width. */
    busy?: boolean;
    /** Just finished: shows a check, without changing width. */
    done?: boolean;
    disabled?: boolean;
    onclick?: (e: MouseEvent) => void;
    children: Snippet;
  } = $props();

  const VARIANTS = {
    primary:
      "border-transparent bg-[#F5C84B] text-zinc-950 hover:bg-[#ffd86b] active:bg-[#e3b63a] disabled:bg-zinc-800 disabled:text-zinc-400",
    secondary:
      "border-zinc-700 bg-zinc-800 text-zinc-100 hover:border-zinc-600 hover:bg-zinc-700 active:bg-zinc-800 disabled:border-zinc-800 disabled:bg-zinc-900 disabled:text-zinc-500",
    danger:
      "border-rose-500/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 active:bg-rose-500/15 disabled:opacity-60",
  } as const;
</script>

<button
  {type}
  {onclick}
  aria-label={label}
  aria-busy={busy}
  disabled={disabled || busy}
  class="relative inline-flex h-7 min-w-18 shrink-0 cursor-pointer items-center justify-center rounded-md border px-3 text-xs font-medium whitespace-nowrap tabular-nums transition-[background-color,border-color,color,transform] duration-100 outline-none focus-visible:ring-2 focus-visible:ring-[#F5C84B] focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900 active:scale-[0.97] disabled:scale-100 {busy
    ? 'disabled:cursor-progress'
    : 'disabled:cursor-not-allowed'} {VARIANTS[variant]}"
>
  <span class="inline-flex items-center gap-1.5 {busy || done ? 'opacity-0' : ''}">
    {#if icon}<Icon name={icon} size={13} />{/if}
    {@render children()}
  </span>
  {#if busy}
    <span class="absolute inset-0 flex items-center justify-center text-current">
      <span class="animate-spin"><Icon name="loader" size={14} /></span>
    </span>
  {:else if done}
    <span class="absolute inset-0 flex items-center justify-center text-emerald-300">
      <Icon name="check" size={14} />
    </span>
  {/if}
</button>
