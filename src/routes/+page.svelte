<script lang="ts">
  import { onMount } from "svelte";
  import { getCurrentWindow } from "@tauri-apps/api/window";
  import { COLORS, DEFAULT_COLOR, resolveColor, type ColorName } from "$lib/colors";
  import ColorPicker from "$lib/ColorPicker.svelte";
  import * as api from "$lib/api";

  const id = getCurrentWindow().label.replace(/^note-/, "");

  let text = $state("");
  let color = $state<ColorName>(DEFAULT_COLOR);
  let loaded = $state(false);
  let confirming = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let confirmTimer: ReturnType<typeof setTimeout> | undefined;

  const palette = $derived(COLORS[color]);

  onMount(async () => {
    const note = await api.loadNote(id);
    text = note.text;
    color = resolveColor(note.color);
    loaded = true;
  });

  function onInput() {
    clearTimeout(timer);
    timer = setTimeout(save, 400);
  }

  async function save() {
    clearTimeout(timer);
    await api.saveNote(id, { text, color });
  }

  function pickColor(name: ColorName) {
    color = resolveColor(name);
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
  class="note"
  style:--body={palette.body}
  style:--bar={palette.bar}
  style:--ink={palette.ink}
>
  <div class="bar" data-tauri-drag-region>
    <ColorPicker value={color} onpick={pickColor} />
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
    bind:value={text}
    oninput={onInput}
    disabled={!loaded}
    placeholder="Write something…"
    spellcheck="false"
  ></textarea>
</div>

<style>
  :global(html, body) {
    margin: 0;
    height: 100%;
    overflow: hidden;
  }

  .note {
    display: flex;
    flex-direction: column;
    height: 100vh;
    background: var(--body);
    color: var(--ink);
    font-family: "Segoe UI", sans-serif;
    transition: background-color 220ms ease, color 220ms ease;
  }

  .bar {
    flex: none;
    height: 28px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: var(--bar);
    transition: background-color 220ms ease;
  }

  .controls {
    display: flex;
  }

  .ctrl {
    min-width: 28px;
    height: 28px;
    border: none;
    background: transparent;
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

  textarea::placeholder {
    color: var(--ink);
    opacity: 0.45;
  }

  textarea {
    flex: 1;
    box-sizing: border-box;
    width: 100%;
    padding: 10px;
    border: none;
    outline: none;
    resize: none;
    background: transparent;
    color: var(--ink);
    font-family: inherit;
    font-size: 15px;
    line-height: 1.4;
  }
</style>