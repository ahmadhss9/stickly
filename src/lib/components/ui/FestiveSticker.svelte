<svelte:options namespace="svg" />

<script module lang="ts">
  const NAMES = ["santa", "reindeer", "tree", "snowman", "gift", "gingerbread"] as const;
  export type FestiveName = (typeof NAMES)[number];

  export function isFestive(name: string): name is FestiveName {
    return (NAMES as readonly string[]).includes(name);
  }
</script>

<script lang="ts">
  let {
    name,
    outline,
    outlineWidth,
    outlineTransform,
  }: {
    name: FestiveName;
    outline: string;
    outlineWidth: number;
    outlineTransform?: string;
  } = $props();
</script>

{#snippet eyes(left: number, right: number, y: number, r: number, ink: string)}
  {#each [left, right] as x (x)}
    <circle cx={x} cy={y} {r} fill={ink} />
    <circle cx={x + 1.1} cy={y - 1.2} r={r * 0.36} fill="#ffffff" />
    <circle cx={x - 1} cy={y + 1.1} r={r * 0.17} fill="#ffffff" />
  {/each}
{/snippet}

{#snippet cheeks(left: number, right: number, y: number)}
  <ellipse cx={left} cy={y} rx="3.6" ry="2" fill="#f3968d" opacity="0.8" />
  <ellipse cx={right} cy={y} rx="3.6" ry="2" fill="#f3968d" opacity="0.8" />
{/snippet}

{#if name === "santa"}
  <g transform={outlineTransform} fill={outline} stroke={outline} stroke-width={outlineWidth} stroke-linejoin="round" stroke-linecap="round">
    <path d="M18 20 H46 Q55 20 55 29 V45 L42 58 H18 Q9 58 9 49 V29 Q9 20 18 20 Z" />
    <path d="M11 22 C14 8 30 1 43 7 C50 10 54 16 55 22 Z" />
    <circle cx="55" cy="24" r="4.6" />
    <rect x="7" y="18" width="46" height="9" rx="4.5" />
  </g>
  <!-- The Stiq note -->
  <path d="M18 20 H46 Q55 20 55 29 V45 L42 58 H18 Q9 58 9 49 V29 Q9 20 18 20 Z" fill="#fce17b" stroke="#9c6d14" stroke-width="2.4" stroke-linejoin="round" />
  <polygon points="42,58 42,45 55,45" fill="#fff4c7" stroke="#9c6d14" stroke-width="2.2" stroke-linejoin="round" />
  {@render cheeks(18.5, 44, 43)}
  {@render eyes(24, 39, 37.5, 3.1, "#3e2a12")}
  <path d="M27.5 43 Q31.5 47 35.5 43" fill="none" stroke="#3e2a12" stroke-width="2.1" stroke-linecap="round" />
  <!-- Hat -->
  <path d="M11.5 22 C14 8 30 1.5 43 7 C50 10 54.5 16 55 23 C51 17 47 16 45 22 Z" fill="#e2483f" stroke="#7c1f1b" stroke-width="2.3" stroke-linejoin="round" />
  <path d="M22 12 C27 8 33 7 38 8.5" fill="none" stroke="#f58f86" stroke-width="2" stroke-linecap="round" />
  <rect x="8" y="18.5" width="43" height="8" rx="4" fill="#fffaf2" stroke="#7c1f1b" stroke-width="2.1" />
  <circle cx="55" cy="24.5" r="4.2" fill="#fffaf2" stroke="#7c1f1b" stroke-width="2.1" />
{:else if name === "reindeer"}
  <g transform={outlineTransform} fill={outline} stroke={outline} stroke-width={outlineWidth} stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="32" cy="39.5" rx="18.5" ry="17.5" />
    <ellipse cx="10.5" cy="31" rx="6.5" ry="4" transform="rotate(24 10.5 31)" />
    <ellipse cx="53.5" cy="31" rx="6.5" ry="4" transform="rotate(-24 53.5 31)" />
    <path d="M23 24 C20 17 17 13 14 7 M19 16 L11 15 M41 24 C44 17 47 13 50 7 M45 16 L53 15" fill="none" stroke-width={outlineWidth + 4} />
  </g>
  <!-- Antlers -->
  <path d="M23 25 C20 17 17 13 14 7 M19 16 L11 15 M41 25 C44 17 47 13 50 7 M45 16 L53 15" fill="none" stroke="#543622" stroke-width="5.4" stroke-linecap="round" />
  <path d="M23 25 C20 17 17 13 14 7 M19 16 L11 15 M41 25 C44 17 47 13 50 7 M45 16 L53 15" fill="none" stroke="#b98a5c" stroke-width="2" stroke-linecap="round" />
  <!-- Ears and head -->
  <ellipse cx="10.5" cy="31" rx="6.2" ry="3.7" transform="rotate(24 10.5 31)" fill="#c98b5b" stroke="#543622" stroke-width="2.2" />
  <ellipse cx="53.5" cy="31" rx="6.2" ry="3.7" transform="rotate(-24 53.5 31)" fill="#c98b5b" stroke="#543622" stroke-width="2.2" />
  <ellipse cx="32" cy="39.5" rx="18" ry="17" fill="#c98b5b" stroke="#543622" stroke-width="2.3" />
  <ellipse cx="32" cy="47" rx="12.5" ry="8.5" fill="#f6dfc6" />
  {@render cheeks(18.8, 45.2, 43)}
  {@render eyes(24, 40, 35, 3.1, "#3b2519")}
  <!-- Shiny nose -->
  <circle cx="32" cy="43.5" r="4.6" fill="#e2483f" stroke="#7c1f1b" stroke-width="1.8" />
  <ellipse cx="30.5" cy="41.8" rx="1.5" ry="1" fill="#ffc7c1" />
  <path d="M28.5 50.5 Q32 53.2 35.5 50.5" fill="none" stroke="#543622" stroke-width="1.9" stroke-linecap="round" />
{:else if name === "tree"}
  <g transform={outlineTransform} fill={outline} stroke={outline} stroke-width={outlineWidth} stroke-linejoin="round" stroke-linecap="round">
    <path d="M32 9 L44 24 H40 L50 37 H45 L55 51 H9 L19 37 H14 L24 24 H20 Z" />
    <rect x="27" y="50" width="10" height="8" rx="2" />
    <path d="M32 2.5 L34.3 7.4 L39.6 8 L35.6 11.6 L36.7 16.8 L32 14.1 L27.3 16.8 L28.4 11.6 L24.4 8 L29.7 7.4 Z" />
  </g>
  <rect x="27.5" y="50" width="9" height="8" rx="1.8" fill="#a56a3c" stroke="#4a2f1a" stroke-width="2.1" />
  <path d="M32 9 L44 24 H40 L50 37 H45 L55 51 H9 L19 37 H14 L24 24 H20 Z" fill="#5fae6b" stroke="#25522f" stroke-width="2.3" stroke-linejoin="round" />
  <path d="M22.5 26.5 Q32 31 41.5 26.5 M17.5 39.5 Q32 46 46.5 39.5" fill="none" stroke="#ffe08a" stroke-width="2" stroke-linecap="round" />
  <circle cx="26.5" cy="23" r="2" fill="#e2483f" />
  <circle cx="22" cy="35" r="2" fill="#6fb7e8" />
  <circle cx="43" cy="35.2" r="2" fill="#e2483f" />
  <circle cx="17.5" cy="47.4" r="2" fill="#e2483f" />
  <circle cx="46.5" cy="47.4" r="2" fill="#6fb7e8" />
  {@render eyes(27.5, 36.5, 35.2, 2.3, "#17331d")}
  <path d="M30 38 Q32 40 34 38" fill="none" stroke="#17331d" stroke-width="1.7" stroke-linecap="round" />
  <path d="M32 2.5 L34.3 7.4 L39.6 8 L35.6 11.6 L36.7 16.8 L32 14.1 L27.3 16.8 L28.4 11.6 L24.4 8 L29.7 7.4 Z" fill="#ffd25d" stroke="#8a5d12" stroke-width="1.8" stroke-linejoin="round" />
{:else if name === "snowman"}
  <g transform={outlineTransform} fill={outline} stroke={outline} stroke-width={outlineWidth} stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="32" cy="47" rx="16.5" ry="11.5" />
    <circle cx="32" cy="28" r="13.5" />
    <rect x="22.5" y="4" width="19" height="12" rx="2" />
    <rect x="17" y="13" width="30" height="5" rx="2.5" />
    <path d="M17 44 L7 36 M47 44 L57 36" fill="none" />
  </g>
  <path d="M17 44 L7 36 M10.5 39 L9.5 33.5 M47 44 L57 36 M53.5 39 L54.5 33.5" fill="none" stroke="#6b4527" stroke-width="2.4" stroke-linecap="round" />
  <ellipse cx="32" cy="47" rx="16" ry="11" fill="#f7fbff" stroke="#4b6077" stroke-width="2.3" />
  <path d="M20 53 Q32 59 44 53" fill="none" stroke="#cfe0ee" stroke-width="2.4" stroke-linecap="round" />
  <circle cx="32" cy="28" r="13" fill="#f7fbff" stroke="#4b6077" stroke-width="2.3" />
  <!-- Scarf -->
  <path d="M20.5 37 Q32 44 43.5 37 L43 42 Q32 48 21 42 Z" fill="#e2483f" stroke="#7c1f1b" stroke-width="1.9" stroke-linejoin="round" />
  <path d="M38 43.5 L44 42 L45.5 52 L39.5 53 Z" fill="#e2483f" stroke="#7c1f1b" stroke-width="1.9" stroke-linejoin="round" />
  <circle cx="30" cy="50" r="1.6" fill="#33445a" />
  {@render cheeks(23.6, 40.4, 31.5)}
  {@render eyes(26.5, 37.5, 26.5, 2.6, "#26323f")}
  <path d="M31 29.2 L40 31.6 L31 32.8 Z" fill="#f39a3d" stroke="#8a4d12" stroke-width="1.4" stroke-linejoin="round" />
  <!-- Hat -->
  <rect x="23" y="4.5" width="18" height="11" rx="1.8" fill="#37475c" stroke="#1c2733" stroke-width="2.1" />
  <rect x="23.5" y="10.5" width="17" height="3" fill="#e2483f" />
  <rect x="17.5" y="13.5" width="29" height="4.4" rx="2.2" fill="#37475c" stroke="#1c2733" stroke-width="2.1" />
{:else if name === "gift"}
  <g transform={outlineTransform} fill={outline} stroke={outline} stroke-width={outlineWidth} stroke-linejoin="round" stroke-linecap="round">
    <rect x="11" y="27" width="42" height="30" rx="4" />
    <rect x="8" y="19" width="48" height="11" rx="3.5" />
    <path d="M32 19 C26 5 12 5 15 13 C17 18 26 19 32 19 C38 19 47 18 49 13 C52 5 38 5 32 19 Z" />
  </g>
  <rect x="11.5" y="27" width="41" height="29.5" rx="3.6" fill="#e2564d" stroke="#7c1f1b" stroke-width="2.3" />
  <rect x="27.5" y="28" width="9" height="27.5" fill="#ffe08a" />
  <rect x="8.5" y="19.5" width="47" height="10" rx="3" fill="#f0736a" stroke="#7c1f1b" stroke-width="2.3" />
  <rect x="27.5" y="20.6" width="9" height="7.8" fill="#ffe9ab" />
  <path d="M32 19 C26 5 12 5 15 13 C17 18 26 19 32 19 Z" fill="#ffd766" stroke="#8a5d12" stroke-width="2.1" stroke-linejoin="round" />
  <path d="M32 19 C38 5 52 5 49 13 C47 18 38 19 32 19 Z" fill="#ffd766" stroke="#8a5d12" stroke-width="2.1" stroke-linejoin="round" />
  <path d="M20 12 Q23.5 12.5 27 16 M44 12 Q40.5 12.5 37 16" fill="none" stroke="#b98219" stroke-width="1.7" stroke-linecap="round" />
  <circle cx="32" cy="18.5" r="3.4" fill="#ffe9ab" stroke="#8a5d12" stroke-width="1.9" />
  {@render cheeks(17.8, 46.2, 46)}
  {@render eyes(22.2, 41.8, 41, 2.9, "#4a1512")}
  <path d="M28.5 46.5 Q32 50 35.5 46.5" fill="none" stroke="#4a1512" stroke-width="2" stroke-linecap="round" />
{:else}
  <g transform={outlineTransform} fill={outline} stroke={outline} stroke-width={outlineWidth} stroke-linejoin="round" stroke-linecap="round">
    <path d="M32 33 L12.5 31 M32 33 L51.5 31 M32 42 L22 54 M32 42 L42 54" fill="none" stroke-width={outlineWidth + 10} />
    <circle cx="32" cy="20" r="14.5" />
  </g>
  <path d="M32 34 L12.5 31 M32 34 L51.5 31 M32 41 L22 54 M32 41 L42 54" fill="none" stroke="#5c3317" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M32 34 L12.5 31 M32 34 L51.5 31 M32 41 L22 54 M32 41 L42 54 M32 33 V43" fill="none" stroke="#c98547" stroke-width="8.6" stroke-linecap="round" stroke-linejoin="round" />
  <circle cx="32" cy="20" r="14" fill="#c98547" stroke="#5c3317" stroke-width="2.3" />
  <!-- Icing -->
  <path d="M21 11.5 Q24 8.5 26.5 11 T32 10.5 T37.5 11 T43 11.5" fill="none" stroke="#fff8ee" stroke-width="2.2" stroke-linecap="round" />
  <path d="M11.5 28.5 L13 34 M52.5 28.5 L51 34 M18.5 51 L24 54.5 M45.5 51 L40 54.5" stroke="#fff8ee" stroke-width="2" stroke-linecap="round" />
  {@render cheeks(22.8, 41.2, 24)}
  {@render eyes(26.5, 37.5, 19.5, 2.7, "#3b1f0d")}
  <path d="M28.5 25 Q32 28.4 35.5 25" fill="none" stroke="#3b1f0d" stroke-width="2" stroke-linecap="round" />
  <path d="M26.5 34.5 L32 37 L37.5 34.5 V39.5 L32 37 L26.5 39.5 Z" fill="#e2483f" stroke="#7c1f1b" stroke-width="1.5" stroke-linejoin="round" />
  <circle cx="32" cy="43" r="1.6" fill="#7fc98a" />
{/if}
