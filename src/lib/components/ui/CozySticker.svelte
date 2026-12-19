<script lang="ts">
  import ExtraSticker from "./ExtraSticker.svelte";
  import { isExtraSticker } from "$lib/theme/extra-stickers";
  import type { CozyStickerName } from "$lib/theme/stickers";
  import MemeSticker, { isMeme } from "./MemeSticker.svelte";
  import FestiveSticker, { isFestive } from "./FestiveSticker.svelte";

  let {
    name,
    side = "right",
    mode = "badge",
    outlineColor = "#fffdf9",
    class: className = "size-10",
  }: {
    name: CozyStickerName;
    side?: "left" | "right";
    mode?: "badge" | "peek";
    outlineColor?: string;
    class?: string;
  } = $props();

  const isPeek = $derived(mode === "peek");
  const outlineWidth = $derived(isPeek ? 5.5 : 6.5);
  const outlineTransform = $derived(
    isPeek ? (side === "left" ? "translate(-3.5 0)" : "translate(3.5 0)") : undefined,
  );
</script>

<svg
  viewBox="0 0 64 64"
  class="shrink-0 overflow-visible select-none {className}"
  aria-hidden="true"
>
  {#if isPeek}
    <rect
      x={side === "left" ? -18 : 44}
      y="24"
      width="38"
      height="24"
      rx="8"
      fill={outlineColor}
    />
  {/if}
  {#if name === "stiq"}
    <!-- Vinyl die-cut border -->
    <g transform={outlineTransform} fill={outlineColor} stroke={outlineColor} stroke-width={outlineWidth} stroke-linejoin="round" stroke-linecap="round">
      <path d="M17 8 H47 Q56 8 56 17 V42 L42 56 H17 Q8 56 8 47 V17 Q8 8 17 8 Z" />
    </g>
    <!-- Top header band, main body & folded corner -->
    <path
      d="M17 8 H47 Q56 8 56 17 V42 L42 56 H17 Q8 56 8 47 V17 Q8 8 17 8 Z"
      fill="#fce17b"
      stroke="#9c6d14"
      stroke-width="2.4"
      stroke-linejoin="round"
    />
    <path d="M17 9.2 H47 Q54.8 9.2 54.8 17 V18 H9.2 V17 Q9.2 9.2 17 9.2 Z" fill="#ebae2f" />
    <line x1="9.2" y1="18" x2="54.8" y2="18" stroke="#d89c24" stroke-width="1" />
    <polygon points="39.5,54.8 42,42 42,54.8" fill="#e0b446" opacity="0.65" />
    <polygon
      points="42,56 42,42 56,42"
      fill="#fff4c7"
      stroke="#9c6d14"
      stroke-width="2.2"
      stroke-linejoin="round"
    />
    <!-- Rosy blush -->
    <ellipse cx="18.5" cy="39.2" rx="3.4" ry="1.9" fill="#f3968d" opacity="0.85" />
    <ellipse cx="45.5" cy="39.2" rx="3.4" ry="1.9" fill="#f3968d" opacity="0.85" />
    <!-- Glossy eyes -->
    <circle cx="24" cy="34" r="3.2" fill="#3e2a12" />
    <circle cx="40" cy="34" r="3.2" fill="#3e2a12" />
    <circle cx="25.1" cy="32.7" r="1.15" fill="#ffffff" />
    <circle cx="41.1" cy="32.7" r="1.15" fill="#ffffff" />
    <circle cx="23" cy="35.1" r="0.55" fill="#ffffff" />
    <circle cx="39" cy="35.1" r="0.55" fill="#ffffff" />
    <!-- Cheerful smile -->
    <path d="M27.5 39.5 Q32 43.8 36.5 39.5" fill="none" stroke="#3e2a12" stroke-width="2.1" stroke-linecap="round" />
  {:else if isMeme(name)}
    <MemeSticker {name} outline={outlineColor} {outlineWidth} {outlineTransform} />
  {:else if isFestive(name)}
    <FestiveSticker {name} outline={outlineColor} {outlineWidth} {outlineTransform} />
  {:else if isExtraSticker(name)}
    <ExtraSticker {name} outline={outlineColor} {outlineWidth} {outlineTransform} />
  {:else}
    <!-- Vinyl die-cut border -->
    <g transform={outlineTransform} fill={outlineColor} stroke={outlineColor} stroke-width={outlineWidth} stroke-linejoin="round" stroke-linecap="round">
      <path d="M13 24 L10 6 L26 16 Q32 14.5 38 16 L54 6 L51 24 C57 30 57.5 43 50.5 50.5 C45 56 19 56 13.5 50.5 C6.5 43 7 30 13 24 Z" />
      <ellipse cx="20.5" cy="53" rx="6" ry="4.2" />
      <ellipse cx="43.5" cy="53" rx="6" ry="4.2" />
    </g>
    <!-- Head & ears -->
    <path
      d="M13 24 L10 6 L26 16 Q32 14.5 38 16 L54 6 L51 24 C57 30 57.5 43 50.5 50.5 C45 56 19 56 13.5 50.5 C6.5 43 7 30 13 24 Z"
      fill="#ffe8c2"
      stroke="#563a2e"
      stroke-width="2.4"
      stroke-linejoin="round"
    />
    <!-- Warm cream belly/chin highlight -->
    <ellipse cx="32" cy="43" rx="16.5" ry="9.5" fill="#fff5e2" />
    <!-- Inner ears -->
    <polygon points="15.5,21 14,10.5 23,16.5" fill="#f7aebc" />
    <polygon points="48.5,21 50,10.5 41,16.5" fill="#f7aebc" />
    <!-- Forehead tabby stripes -->
    <path d="M32 15.5 V21.5 M27 16.5 L28.2 21 M37 16.5 L35.8 21" stroke="#e49450" stroke-width="2.2" stroke-linecap="round" />
    <!-- Glossy eyes -->
    <circle cx="22.5" cy="33.5" r="3.1" fill="#412b22" />
    <circle cx="41.5" cy="33.5" r="3.1" fill="#412b22" />
    <circle cx="23.6" cy="32.2" r="1.15" fill="#ffffff" />
    <circle cx="42.6" cy="32.2" r="1.15" fill="#ffffff" />
    <circle cx="21.5" cy="34.6" r="0.55" fill="#ffffff" />
    <circle cx="40.5" cy="34.6" r="0.55" fill="#ffffff" />
    <!-- Rosy cheeks -->
    <ellipse cx="16.5" cy="39" rx="3.8" ry="2.2" fill="#f7a0b4" opacity="0.82" />
    <ellipse cx="47.5" cy="39" rx="3.8" ry="2.2" fill="#f7a0b4" opacity="0.82" />
    <!-- Nose & mouth -->
    <polygon points="30.2,36.2 33.8,36.2 32,38.8" fill="#f17d94" />
    <path d="M27.8 40.5 Q30 43 32 39.6 Q34 43 36.2 40.5" fill="none" stroke="#563a2e" stroke-width="1.9" stroke-linecap="round" />
    <!-- Whiskers -->
    <path d="M9.5 34.5 L15.5 35.8 M9 39.5 L15.5 39 M54.5 34.5 L48.5 35.8 M55 39.5 L48.5 39" stroke="#8b6552" stroke-width="1.6" stroke-linecap="round" />
    <!-- Cozy sparkle accent -->
    <path d="M51.5 14 L52.5 17 L55.5 18 L52.5 19 L51.5 22 L50.5 19 L47.5 18 L50.5 17 Z" fill="#ffd25d" />
    <!-- Paws & toe beans -->
    <ellipse cx="20.5" cy="53" rx="5.6" ry="3.9" fill="#fff4e0" stroke="#563a2e" stroke-width="2" />
    <ellipse cx="43.5" cy="53" rx="5.6" ry="3.9" fill="#fff4e0" stroke="#563a2e" stroke-width="2" />
    <circle cx="19" cy="53.2" r="0.9" fill="#f5a7b8" />
    <circle cx="22" cy="53.2" r="0.9" fill="#f5a7b8" />
    <circle cx="42" cy="53.2" r="0.9" fill="#f5a7b8" />
    <circle cx="45" cy="53.2" r="0.9" fill="#f5a7b8" />
  {/if}
</svg>
