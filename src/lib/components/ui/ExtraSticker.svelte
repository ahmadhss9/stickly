
<script lang="ts">
  import { stickerArt, type ExtraStickerName } from "$lib/theme/extra-stickers";

  let { name, outline, outlineWidth, outlineTransform }: {
    name: ExtraStickerName;
    outline: string;
    outlineWidth: number;
    outlineTransform?: string;
  } = $props();

  const art = $derived(stickerArt(name));
  const eyes = $derived(art.eyes ?? [22, 42, 34]);
  const faceX = $derived((eyes[0] + eyes[1]) / 2);
  const smileY = $derived(eyes[2] + 6);
</script>

<path d={art.body} transform={outlineTransform}
  fill={outline} stroke={outline} stroke-width={outlineWidth} stroke-linejoin="round" />
<path d={art.body} fill={art.fill} stroke="#604744" stroke-width="2.2" stroke-linejoin="round" />
{#if art.detail}
  <path d={art.detail} fill={art.accent} />
{/if}
<ellipse cx={eyes[0] - 3} cy={eyes[2] + 5} rx="2.75" ry="1.65" fill="#e97f93" opacity=".68" />
<ellipse cx={eyes[1] + 3} cy={eyes[2] + 5} rx="2.75" ry="1.65" fill="#e97f93" opacity=".68" />
{#each [eyes[0], eyes[1]] as x (x)}
  <circle cx={x} cy={eyes[2]} r="2.5" fill="#493330" />
  <circle cx={x + .75} cy={eyes[2] - .95} r=".83" fill="#fffaf1" />
{/each}
<path d={`M${faceX - 3} ${smileY} q3 3.5 6 0`} fill="none"
  stroke="#493330" stroke-width="1.55" stroke-linecap="round" />

{#if art.motif === "sun"}
  <circle cx="49" cy="22" r="3.2" fill="#ffec96" />
  <path d="M49 16v2m0 8v2m-6-6h2m8 0h2" stroke="#94641c" stroke-linecap="round" />
{:else if art.motif === "heart"}
  <path d="M49 26q-7-4-4-7 2-2 4 0 2-2 4 0 3 3-4 7Z" fill="#c65374" />
{:else if art.motif === "leaf"}
  <path d="M45 25q0-8 9-8 0 8-9 8Zm-1 2 6-6" fill="#e2f1a7" stroke="#457b5c" stroke-width="1" />
{:else if art.motif === "moon"}
  <path d="M52 17q-6 1-5 5 1 4 6 3-2 4-6 2-5-2-4-6 1-5 9-4Z" fill="#fff0a7" />
{/if}
