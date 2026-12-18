<script module lang="ts">
  export type IconName =
    | "layers"
    | "plus"
    | "trash"
    | "minus"
    | "close"
    | "smile"
    | "paw"
    | "checklist"
    | "undock"
    | "chevron-down"
    | "rotate-ccw"
    | "check"
    | "alert"
    | "loader"
    | "note"
    | "pin"
    | "archive"
    | "tag"
    | "settings"
    | "search"
    | "grid"
    | "list"
    | "sort"
    | "ellipsis"
    | "popout";
</script>

<script lang="ts">
  let { name, size = 14 }: { name: IconName; size?: number } = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.9"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  {#if name === "layers"}
    <path d="M12 3 2 8l10 5 10-5-10-5Z" />
    <path d="m2 12 10 5 10-5" />
    <path d="m2 16 10 5 10-5" />
  {:else if name === "plus"}
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  {:else if name === "trash"}
    <path d="M4 7h16" />
    <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    <path d="M7 7l1 12a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1l1-12" />
    <path d="M10 11v5" />
    <path d="M14 11v5" />
  {:else if name === "minus"}
    <path d="M5 12h14" />
  {:else if name === "close"}
    <path d="M6 6l12 12" />
    <path d="M18 6 6 18" />
  {:else if name === "smile"}
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 14.5s1.2 2 3.5 2 3.5-2 3.5-2" />
    <line x1="9" y1="9.5" x2="9.01" y2="9.5" />
    <line x1="15" y1="9.5" x2="15.01" y2="9.5" />
  {:else if name === "paw"}
    <circle cx="12" cy="14.5" r="3.5" />
    <circle cx="6.5" cy="9.5" r="1.5" />
    <circle cx="10" cy="6.5" r="1.5" />
    <circle cx="14" cy="6.5" r="1.5" />
    <circle cx="17.5" cy="9.5" r="1.5" />
  {:else if name === "checklist"}
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="m8.5 12.2 2.4 2.4 4.8-5.1" />
  {:else if name === "undock"}
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M9 4v16" />
    <path d="m14 9 3 3-3 3" />
  {:else if name === "chevron-down"}
    <path d="m6 9 6 6 6-6" />
  {:else if name === "rotate-ccw"}
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  {:else if name === "check"}
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  {:else if name === "alert"}
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5v5.5" />
    <path d="M12 16.5h.01" />
  {:else if name === "note"}
    <path d="M13 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8l-8 8Z" />
    <path d="M13 21v-6a2 2 0 0 1 2-2h6M7 8h10M7 12h3" />
  {:else if name === "pin"}
    <path d="m15 3 6 6-3 1-3 4v3l-2 2-8-8 2-2h3l4-3 1-3ZM9 15l-5 5" />
  {:else if name === "archive"}
    <rect x="3" y="4" width="18" height="5" rx="1.5" /><path d="M5 9v10h14V9m-9 4h4" />
  {:else if name === "tag"}
    <path d="M3 4h8l10 10-7 7L3 10V4Zm4 4h.01" />
  {:else if name === "settings"}
    <path d="M4 7h16M4 17h16" /><circle cx="9" cy="7" r="2.5" fill="white" /><circle cx="15" cy="17" r="2.5" fill="white" />
  {:else if name === "search"}
    <circle cx="10.5" cy="10.5" r="5.5" /><path d="m15 15 4.5 4.5" />
  {:else if name === "grid"}
    <rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" />
  {:else if name === "list"}
    <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
  {:else if name === "sort"}
    <path d="M3 6h15M3 12h10M3 18h6m8-3 3 3 3-3" />
  {:else if name === "ellipsis"}
    <path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3" />
  {:else if name === "popout"}
    <path d="M14 4h6v6m0-6-9 9m-1-8H5v14h14v-5" />
  {:else if name === "loader"}
    <path d="M21 12a9 9 0 1 1-6.2-8.56" />
  {/if}
</svg>
