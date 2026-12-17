<script lang="ts">
  import * as api from "$lib/api/tauri";

  let { text }: { text: string } = $props();
</script>

<button
  type="button"
  class="w-full cursor-pointer rounded-md border-0 bg-transparent px-2 py-1 text-center font-['Segoe_UI',sans-serif] text-[10px] leading-tight text-neutral-600 transition-colors duration-100 hover:bg-black/6 hover:text-neutral-900"
  onclick={() => void api.openProPage().catch(() => {})}
  role="menuitem"
>
  {text} <span aria-hidden="true">→</span>
</button>
