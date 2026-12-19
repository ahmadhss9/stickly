<script lang="ts">
  import Icon, { type IconName } from "$lib/components/ui/Icon.svelte";
  import { tooltip } from "$lib/utils/tooltip";

  let {
    icon,
    label,
    title = label,
    size = 14,
    compact = false,
    variant = "default",
    confirm = false,
    confirmLabel = "Delete?",
    onclick,
    ariaHaspopup,
    ariaExpanded,
  }: {
    icon: IconName;
    label: string;
    title?: string;
    size?: number;
    compact?: boolean;
    variant?: "default" | "danger";
    confirm?: boolean;
    confirmLabel?: string;
    onclick?: (e: MouseEvent) => void;
    ariaHaspopup?: "true" | "menu" | "dialog";
    ariaExpanded?: boolean;
  } = $props();
</script>

<button
  type="button"
  class="flex cursor-pointer items-center justify-center border-0 p-0 font-['Segoe_UI',sans-serif] transition-colors duration-150 {compact
    ? 'size-6 rounded'
    : 'h-7 min-w-6'} {confirm
    ? 'bg-[#e0524a] px-2 text-xs font-medium text-white opacity-100'
    : variant === 'danger'
      ? 'bg-transparent text-ink opacity-75 hover:bg-[#e0524a] hover:text-white hover:opacity-100'
      : 'bg-transparent text-ink opacity-75 hover:bg-ink/15 hover:opacity-100'}"
  {onclick}
  aria-label={label}
  aria-haspopup={ariaHaspopup}
  aria-expanded={ariaExpanded}
  use:tooltip={confirm ? null : title}
>
  {#if confirm}
    {confirmLabel}
  {:else}
    <Icon name={icon} {size} />
  {/if}
</button>
