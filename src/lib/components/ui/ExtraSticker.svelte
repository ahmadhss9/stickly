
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
