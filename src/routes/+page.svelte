<script lang="ts">
  import { onMount } from "svelte";
  import { getCurrentWindow } from "@tauri-apps/api/window";
  import { COLORS, DEFAULT_COLOR, resolveColor, tone, type ColorName } from "$lib/colors";
  import { DEFAULT_THEME, resolveTheme, type ThemeName } from "$lib/themes";
  import { morph } from "$lib/morph";
  import ColorPicker from "$lib/ColorPicker.svelte";
  import ThemePicker from "$lib/ThemePicker.svelte";
  import * as api from "$lib/api";

  const id = getCurrentWindow().label.replace(/^note-/, "");
  const ref = id.slice(-4).toUpperCase();

  let text = $state("");
  let color = $state<ColorName>(DEFAULT_COLOR);
  let theme = $state<ThemeName>(DEFAULT_THEME);
  let loaded = $state(false);
  let confirming = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let confirmTimer: ReturnType<typeof setTimeout> | undefined;

  const palette = $derived(COLORS[color]);

  onMount(async () => {
    const note = await api.loadNote(id);
    text = note.text;
    color = resolveColor(note.color);
    theme = resolveTheme(note.theme);
    loaded = true;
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
    morph(() => (color = resolveColor(name)));
    save();
  }

  function pickTheme(name: ThemeName) {
    morph(() => (theme = resolveTheme(name)));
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
  style:--c-body={palette.body}
  style:--c-bar={palette.bar}
  style:--c-ink={palette.ink}
>
  <div class="note" data-theme={theme} data-tone={tone(color)} data-ref={ref}>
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
