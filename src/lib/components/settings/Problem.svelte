<script lang="ts">
  import Icon from "$lib/components/ui/Icon.svelte";

  let { id, text }: { id?: string; text: string } = $props();
</script>

<p {id} role="alert" class="mt-2 flex items-start gap-1.5 text-xs text-rose-300">
  <span class="mt-px shrink-0"><Icon name="alert" size={13} /></span>
  <span class="min-w-0">{text}</span>
</p>
