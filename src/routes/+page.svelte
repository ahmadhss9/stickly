<script lang="ts">
  import { onMount } from "svelte";
  import { listen } from "@tauri-apps/api/event";
  import { getCurrentWindow } from "@tauri-apps/api/window";
  import { COLORS, DEFAULT_COLOR, resolveColor, tone, type ColorName } from "$lib/colors";
  import { DEFAULT_THEME, THEMES, resolveTheme, type ThemeName } from "$lib/themes";
  import { morph } from "$lib/morph";
  import ColorPicker from "$lib/ColorPicker.svelte";
  import ThemePicker from "$lib/ThemePicker.svelte";
  import * as api from "$lib/api";

  const id = getCurrentWindow().label.replace(/^note-/, "");
  const ref = id.slice(-4).toUpperCase();

  let text = $state("");
  let color = $state<ColorName>(DEFAULT_COLOR);
  let theme = $state<ThemeName>(DEFAULT_THEME);
  let fontSize = $state(15);
  let animations = $state(true);
  let loaded = $state(false);
  let confirming = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let confirmTimer: ReturnType<typeof setTimeout> | undefined;

  const palette = $derived(COLORS[color]);
  const isTransparent = $derived(THEMES[theme].transparent);

  type ResizeDir =
    | "North"
    | "South"
    | "East"
    | "West"
    | "NorthEast"
    | "NorthWest"
    | "SouthEast"
    | "SouthWest";

  function startResize(dir: ResizeDir) {
    getCurrentWindow().startResizeDragging(dir);
  }

  onMount(() => {
    let unlisten: (() => void) | undefined;

    (async () => {
      const [note, s] = await Promise.all([api.loadNote(id), api.getSettings()]);
      text = note.text;
      color = resolveColor(note.color);
      theme = resolveTheme(note.theme);
      fontSize = s.font_size;
      animations = s.animations;
      loaded = true;

      unlisten = await listen<api.Settings>("settings-changed", (event) => {
        fontSize = event.payload.font_size;
        animations = event.payload.animations;
      });
    })();

    return () => unlisten?.();
  });

  function onInput() {
    clearTimeout(timer);
    timer = setTimeout(save, 400);
  }

  async function save() {
    clearTimeout(timer);
    await api.saveNote(id, { text, color, theme });
  }

  function pickColor(name: ColorName) {
    const apply = () => (color = resolveColor(name));
    if (animations) morph(apply);
    else apply();
    save();
  }

  function pickTheme(name: ThemeName) {
    const apply = () => (theme = resolveTheme(name));
    if (animations) morph(apply);
    else apply();
    save();
  }

  async function newNote() {
    await api.newNote();
  }

  async function minimize() {
    await getCurrentWindow().minimize();
  }

  async function closeNote() {
    await save();
    await getCurrentWindow().close();
  }

  async function deleteNote() {
    if (!confirming) {
      confirming = true;
      confirmTimer = setTimeout(() => (confirming = false), 3000);
      return;
    }
    clearTimeout(timer);
    clearTimeout(confirmTimer);
    await api.deleteNote(id);
    await getCurrentWindow().close();
  }
</script>

<div
  class="stage"
  data-transparent={isTransparent}
  style:--c-body={palette.body}
  style:--c-bar={palette.bar}
  style:--c-ink={palette.ink}
>
  {#if isTransparent}
    <div class="rz rz-n" role="presentation" onmousedown={() => startResize("North")}></div>
    <div class="rz rz-s" role="presentation" onmousedown={() => startResize("South")}></div>
    <div class="rz rz-e" role="presentation" onmousedown={() => startResize("East")}></div>
    <div class="rz rz-w" role="presentation" onmousedown={() => startResize("West")}></div>
    <div class="rz rz-nw" role="presentation" onmousedown={() => startResize("NorthWest")}></div>
    <div class="rz rz-ne" role="presentation" onmousedown={() => startResize("NorthEast")}></div>
    <div class="rz rz-sw" role="presentation" onmousedown={() => startResize("SouthWest")}></div>
    <div class="rz rz-se" role="presentation" onmousedown={() => startResize("SouthEast")}></div>
  {/if}
  <div
    class="note"
    data-theme={theme}
    data-tone={tone(color)}
    data-ref={ref}
    style:--font-size={`${fontSize}px`}
  >
    <div class="bar" data-tauri-drag-region>
      <div class="relative flex items-center gap-1">
        <ColorPicker value={color} onpick={pickColor} />
        <ThemePicker value={theme} {color} onpick={pickTheme} />
      </div>
      <div class="controls">
        <button class="ctrl" onclick={newNote} aria-label="New note">+</button>
        <button
          class="ctrl del"
          class:confirm={confirming}
          onclick={deleteNote}
          aria-label="Delete note"
        >
          {confirming ? "Delete?" : "🗑"}
        </button>
        <button class="ctrl" onclick={minimize} aria-label="Minimize">–</button>
        <button class="ctrl close" onclick={closeNote} aria-label="Close note">×</button>
      </div>
    </div>
    <textarea
      class="body"
      bind:value={text}
      oninput={onInput}
      disabled={!loaded}
      placeholder="Write something…"
      spellcheck="false"
    ></textarea>
  </div>
</div>

<style>
  .stage[data-transparent="true"] {
    position: relative;
    padding: 16px 12px 14px;
    background: transparent;
  }

  .rz {
    position: absolute;
    z-index: 20;
  }
  .rz-n { top: 0; left: 8px; right: 8px; height: 6px; cursor: ns-resize; }
  .rz-s { bottom: 0; left: 8px; right: 8px; height: 6px; cursor: ns-resize; }
  .rz-e { right: 0; top: 8px; bottom: 8px; width: 6px; cursor: ew-resize; }
  .rz-w { left: 0; top: 8px; bottom: 8px; width: 6px; cursor: ew-resize; }
  .rz-nw { top: 0; left: 0; width: 10px; height: 10px; cursor: nwse-resize; }
  .rz-ne { top: 0; right: 0; width: 10px; height: 10px; cursor: nesw-resize; }
  .rz-sw { bottom: 0; left: 0; width: 10px; height: 10px; cursor: nesw-resize; }
  .rz-se { bottom: 0; right: 0; width: 10px; height: 10px; cursor: nwse-resize; }

  .controls {
    display: flex;
  }

  .ctrl {
    min-width: 28px;
    height: 28px;
    border: none;
    background: transparent;
    font-family: "Segoe UI", sans-serif;
    font-size: 18px;
    color: var(--ink);
    opacity: 0.75;
    cursor: pointer;
  }

  .ctrl:hover {
    opacity: 1;
    background: color-mix(in srgb, var(--ink) 14%, transparent);
  }

  .ctrl.del {
    font-size: 13px;
  }

  .ctrl.confirm {
    padding: 0 8px;
    font-size: 12px;
    background: #e0524a;
    color: white;
    opacity: 1;
  }

  .ctrl.close:hover {
    background: #e0524a;
    color: white;
    opacity: 1;
  }
</style>