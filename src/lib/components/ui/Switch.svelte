<script lang="ts">
  let {
    checked,
    label,
    onchange,
  }: {
    checked: boolean;
    label: string;
    onchange: (next: boolean) => void;
  } = $props();
</script>

<button
  type="button"
  role="switch"
  aria-checked={checked}
  aria-label={label}
  onclick={() => onchange(!checked)}
  class="group relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#F5C84B] focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900 {checked
    ? 'bg-[#F5C84B] hover:bg-[#ffd86b]'
    : 'bg-zinc-700 hover:bg-zinc-600'}"
>
  <span
    class="size-4 rounded-full shadow-xs transition-transform group-active:scale-90 {checked
      ? 'translate-x-4 bg-zinc-950'
      : 'translate-x-0 bg-zinc-100'}"
  ></span>
</button>
