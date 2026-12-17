<svelte:options namespace="svg" />

<script module lang="ts">
  const NAMES = ["shades", "fine"] as const;
  export type MemeName = (typeof NAMES)[number];

  export function isMeme(name: string): name is MemeName {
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
    name: MemeName;
    outline: string;
    outlineWidth: number;
    outlineTransform?: string;
  } = $props();
</script>

<!-- Original art: Stiq acting out well-known jokes. No meme images or characters are copied. -->
{#snippet note()}
  <path d="M17 13 H47 Q55 13 55 21 V44 L42 57 H17 Q9 57 9 49 V21 Q9 13 17 13 Z" fill="#fce17b" stroke="#9c6d14" stroke-width="2.4" stroke-linejoin="round" />
  <polygon points="42,57 42,44 55,44" fill="#fff4c7" stroke="#9c6d14" stroke-width="2.2" stroke-linejoin="round" />
{/snippet}

{#snippet eyes(left: number, right: number, y: number, r: number, ink: string)}
  {#each [left, right] as x (x)}
    <circle cx={x} cy={y} {r} fill={ink} />
    <circle cx={x + 1.1} cy={y - 1.2} r={r * 0.36} fill="#ffffff" />
    <circle cx={x - 1} cy={y + 1.1} r={r * 0.17} fill="#ffffff" />
  {/each}
{/snippet}

{#if name === "shades"}
  <g transform={outlineTransform} fill={outline} stroke={outline} stroke-width={outlineWidth} stroke-linejoin="round" stroke-linecap="round">
    <path d="M17 13 H47 Q55 13 55 21 V44 L42 57 H17 Q9 57 9 49 V21 Q9 13 17 13 Z" />
    <rect x="6" y="24" width="52" height="6" />
  </g>
  {@render note()}
  <path d="M27 45.5 Q33 48.5 38 43.5" fill="none" stroke="#3e2a12" stroke-width="2.4" stroke-linecap="round" />
  <!-- Pixel shades -->
  <path d="M6 24 H58 V28 H53 V32 H50 V36 H47 V39 H38 V36 H35 V28 H30 V32 H27 V36 H24 V39 H15 V36 H12 V28 H6 Z" fill="#15171d" />
  <path d="M15 28 h3 v3 h-3 z M18 31 h3 v3 h-3 z M21 28 h3 v3 h-3 z M38 28 h3 v3 h-3 z M41 31 h3 v3 h-3 z M44 28 h3 v3 h-3 z" fill="#ffffff" />
{:else}
  <g transform={outlineTransform} fill={outline} stroke={outline} stroke-width={outlineWidth} stroke-linejoin="round" stroke-linecap="round">
    <path d="M9 59 C1 50 3 41 7 36 C8 40 10 41 12 41 C8 30 13 22 18 17 C18 23 20 25 23 26 C22 16 28 8 34 4 C33 11 36 15 39 19 C41 17 42 15 42 12 C49 18 52 25 51 33 C53 32 54 30 55 28 C61 37 62 50 55 59 Z" />
  </g>
  <path d="M9 59 C1 50 3 41 7 36 C8 40 10 41 12 41 C8 30 13 22 18 17 C18 23 20 25 23 26 C22 16 28 8 34 4 C33 11 36 15 39 19 C41 17 42 15 42 12 C49 18 52 25 51 33 C53 32 54 30 55 28 C61 37 62 50 55 59 Z" fill="#f4742c" stroke="#8f2f12" stroke-width="2.3" stroke-linejoin="round" />
  <path d="M13 58 C7 50 9 45 12 43 C14 45 16 45 17 43 C15 34 19 30 22 27 C23 31 26 32 28 30 C28 23 31 18 34 14 C34 20 38 24 41 26 C43 25 43 24 44 22 C47 28 47 33 46 38 C49 39 51 38 52 37 C56 44 55 52 51 58 Z" fill="#ffc24a" />
  <path d="M21 29 H43 Q48 29 48 34 V50 L39.5 59 H21 Q16 59 16 54 V34 Q16 29 21 29 Z" fill="#fce17b" stroke="#9c6d14" stroke-width="2.3" stroke-linejoin="round" />
  <polygon points="39.5,59 39.5,50 48,50" fill="#fff4c7" stroke="#9c6d14" stroke-width="2" stroke-linejoin="round" />
  {@render eyes(25, 39, 39, 2.7, "#3e2a12")}
  <path d="M28.5 44 Q32 47 35.5 44" fill="none" stroke="#3e2a12" stroke-width="2" stroke-linecap="round" />
  <!-- Coffee -->
  <path d="M12.5 49 H8.5 Q5.5 49 5.5 52 Q5.5 55 8.5 55 H12.5" fill="none" stroke="#33445a" stroke-width="2" />
  <path d="M11 47 H22 V55 Q22 59 18 59 H15 Q11 59 11 55 Z" fill="#f7fbff" stroke="#33445a" stroke-width="2" stroke-linejoin="round" />
  <path d="M14.5 44 q-1.5 -2 0 -4 M18.5 44 q-1.5 -2 0 -4" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" />
{/if}
