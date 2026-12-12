<script lang="ts">
  import { onMount } from "svelte";
  import { invoke } from "@tauri-apps/api/core";
  import { getCurrentWindow } from "@tauri-apps/api/window";

  const COLORS = {
    yellow: { body: "#fff3a3", bar: "#f5e27a" },
    pink: { body: "#ffd1e0", bar: "#f5adc6" },
    blue: { body: "#cfe8ff", bar: "#a6cdf2" },
    green: { body: "#d4f5cf", bar: "#a9de9f" },
  } as const;
  type ColorName = keyof typeof COLORS;

  const id = getCurrentWindow().label.replace(/^note-/, "");

  let text = $state("");
  let color = $state<ColorName>("yellow");
  let loaded = $state(false);
  let confirming = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let confirmTimer: ReturnType<typeof setTimeout> | undefined;

  onMount(async () => {
    const note = await invoke<{ text: string; color: string }>("load_note", { id });
    text = note.text;
    color = note.color in COLORS ? (note.color as ColorName) : "yellow";
    loaded = true;
  });

  function onInput() {
    clearTimeout(timer);
    timer = setTimeout(save, 400);
  }

  async function save() {
    clearTimeout(timer);
    await invoke("save_note", { id, note: { text, color } });
  }

  function pickColor(name: ColorName) {
    color = name;
    save();
  }

  async function newNote() {
    await invoke("new_note");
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
    await invoke("delete_note", { id });
    await getCurrentWindow().close();
  }
</script>

<div
  class="note"
  style:--body={COLORS[color].body}
  style:--bar={COLORS[color].bar}
>
  <div class="bar" data-tauri-drag-region>
    <div class="swatches">
      {#each Object.entries(COLORS) as [name, c]}
        <button
          class="swatch"
          class:active={name === color}
          style:background={c.bar}
          onclick={() => pickColor(name as ColorName)}
          aria-label="Color {name}"
        ></button>
      {/each}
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
    font-family: "Segoe UI", sans-serif;
  }

  .bar {
    flex: none;
    height: 28px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: var(--bar);
  }

  .swatches {
    display: flex;
    gap: 6px;
    padding-left: 8px;
  }

  .swatch {
    width: 14px;
    height: 14px;
    padding: 0;
    border-radius: 50%;
    border: 2px solid rgba(0, 0, 0, 0.25);
    cursor: pointer;
  }

  .swatch.active {
    border-color: rgba(0, 0, 0, 0.7);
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
    color: rgba(0, 0, 0, 0.6);
    cursor: pointer;
  }

  .ctrl:hover {
    background: rgba(0, 0, 0, 0.12);
  }

  .ctrl.del {
    font-size: 13px;
  }

  .ctrl.confirm {
    padding: 0 8px;
    font-size: 12px;
    background: #e0524a;
    color: white;
  }

  .ctrl.close:hover {
    background: #e0524a;
    color: white;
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
    color: #333;
    font-family: inherit;
    font-size: 15px;
    line-height: 1.4;
  }
</style>