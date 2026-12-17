<script lang="ts">
  import { onMount, tick } from "svelte";
  import { listen } from "@tauri-apps/api/event";
  import { currentTabTip, tabTipFaded, type TabTip } from "$lib/api/tauri";

  const FADE_MS = 120;
  // Covers a sticker that vanishes under the pointer and never reports it leaving.
  const MAX_SHOWN_MS = 6000;

  let tip = $state<TabTip | null>(null);
  let visible = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  function close(expired = false) {
    clearTimeout(timer);
    visible = false;
    timer = setTimeout(() => tabTipFaded(expired).catch(() => {}), FADE_MS);
  }

  async function apply(next: TabTip | null) {
    if (!next) {
      close();
      return;
    }
    clearTimeout(timer);
    visible = false;
    tip = next;
    timer = setTimeout(() => close(true), MAX_SHOWN_MS);
    await tick();
    requestAnimationFrame(() => (visible = true));
  }

  onMount(() => {
    const unlisten = listen<TabTip | null>("tab-tip", (e) => apply(e.payload), { target: "tip" });
    unlisten.then(currentTabTip).then(apply).catch(() => {});
    return () => {
      clearTimeout(timer);
      unlisten.then((stop) => stop());
    };
  });
</script>

<div class="tab-tip-stage" data-side={tip?.side}>
  <div class="stiq-tooltip tab-tip" data-visible={visible} role="tooltip">{tip?.text ?? ""}</div>
</div>

<style>
  :global(html),
  :global(body) {
    margin: 0;
    overflow: hidden;
    background: transparent;
  }
</style>
