<script lang="ts">
  import type { Snippet } from "svelte";

  let { title, children }: { title: string; children: Snippet } = $props();
</script>

<section class="flex flex-col gap-1.5">
  <h2 class="px-1 text-xs font-medium text-zinc-400">{title}</h2>
  <div class="divide-y divide-zinc-800 rounded-xl border border-zinc-800 bg-zinc-900">
    {@render children()}
  </div>
</section>
