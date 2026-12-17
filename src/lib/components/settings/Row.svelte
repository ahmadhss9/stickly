<script lang="ts">
  import type { Snippet } from "svelte";
  import Problem from "./Problem.svelte";

  let {
    title,
    hint,
    error,
    children,
  }: {
    title: string;
    hint?: string | null;
    /** Shown right under the control that caused it. */
    error?: string;
    children?: Snippet;
  } = $props();
</script>

<div class="px-4 py-2.5">
  <div class="flex min-h-7 items-center justify-between gap-4">
    <div class="min-w-0">
      <div class="text-[13px] leading-5 text-zinc-100">{title}</div>
      {#if hint}
        <div class="truncate text-xs text-zinc-400" aria-live="polite">{hint}</div>
      {/if}
    </div>
    {@render children?.()}
  </div>
  {#if error}<Problem text={error} />{/if}
</div>
