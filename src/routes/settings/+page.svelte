<script lang="ts">
  import { onMount } from "svelte";
  import { listen } from "@tauri-apps/api/event";
  import { COLORS, resolveColor, tone, type ColorName } from "$lib/theme/colors";
  import { THEMES, resolveTheme, type ThemeName } from "$lib/theme/registry";
  import { playSnap, setSound } from "$lib/utils/sound";
  import { tooltip } from "$lib/utils/tooltip";
  import Button from "$lib/components/ui/Button.svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import Switch from "$lib/components/ui/Switch.svelte";
  import Problem from "$lib/components/settings/Problem.svelte";
  import Row from "$lib/components/settings/Row.svelte";
  import Section from "$lib/components/settings/Section.svelte";
  import * as api from "$lib/api/tauri";

  const DEFAULT_SHORTCUT = "Ctrl+Alt+N";

  const SPECIAL_KEYS: Record<string, string> = {
    Space: "Space",
    Enter: "Enter",
    Tab: "Tab",
    Backspace: "Backspace",
    Insert: "Insert",
    Delete: "Delete",
    Home: "Home",
    End: "End",
    PageUp: "PageUp",
    PageDown: "PageDown",
    ArrowUp: "Up",
    ArrowDown: "Down",
    ArrowLeft: "Left",
    ArrowRight: "Right",
    Minus: "Minus",
    Equal: "Equal",
    BracketLeft: "BracketLeft",
    BracketRight: "BracketRight",
    Backslash: "Backslash",
    Semicolon: "Semicolon",
    Quote: "Quote",
    Comma: "Comma",
    Period: "Period",
    Slash: "Slash",
    Backquote: "Backquote",
  };

  let defaultColor = $state<ColorName>("butter");
  let defaultTheme = $state<ThemeName>("classic");
  let fontSize = $state(15);
  let alwaysOnTop = $state(false);
  let animations = $state(true);
  let launchAtLogin = $state(false);
  let sounds = $state(true);
  let newNoteShortcut = $state(DEFAULT_SHORTCUT);
  let recording = $state(false);
  // One message per control, so each shows up right where it happened.
  let errors = $state<Record<string, string>>({});
  let loaded = $state(false);
  let fontSaveTimer: ReturnType<typeof setTimeout> | undefined;

  const previewPalette = $derived(COLORS[defaultColor]);

  function clearError(where: string) {
    if (errors[where]) errors[where] = "";
  }

  function messageOf(err: unknown, fallback: string): string {
    return typeof err === "string" && err ? err : fallback;
  }

  onMount(() => {
    let unlisten: (() => void) | undefined;

    (async () => {
      const s = await api.getSettings();
      defaultColor = resolveColor(s.default_color);
      defaultTheme = resolveTheme(s.default_theme);
      fontSize = s.font_size;
      alwaysOnTop = s.always_on_top;
      animations = s.animations;
      launchAtLogin = s.launch_at_login;
      sounds = s.sounds;
      setSound(sounds);
      newNoteShortcut = s.new_note_shortcut || DEFAULT_SHORTCUT;
      loaded = true;

      unlisten = await listen<api.Settings>("settings-changed", (event) => {
        launchAtLogin = event.payload.launch_at_login;
        if (event.payload.new_note_shortcut) {
          newNoteShortcut = event.payload.new_note_shortcut;
        }
      });
    })();

    return () => {
      clearTimeout(fontSaveTimer);
      unlisten?.();
    };
  });

  function scheduleFontSave() {
    clearTimeout(fontSaveTimer);
    fontSaveTimer = setTimeout(() => {
      fontSaveTimer = undefined;
      save("font");
    }, 150);
  }

  function flushFontSave() {
    if (fontSaveTimer) {
      clearTimeout(fontSaveTimer);
      fontSaveTimer = undefined;
      save("font");
    }
  }

  function pickColor(name: ColorName) {
    defaultColor = name;
    save("look");
  }

  async function flip(
    which: "alwaysOnTop" | "animations" | "sounds" | "launchAtLogin",
    on: boolean,
  ) {
    const set = (v: boolean) => {
      if (which === "alwaysOnTop") alwaysOnTop = v;
      else if (which === "animations") animations = v;
      else if (which === "sounds") sounds = v;
      else launchAtLogin = v;
    };
    set(on);
    if (!(await save(which))) set(!on);
  }

  async function flipSounds(on: boolean) {
    await flip("sounds", on);
    setSound(sounds);
    void playSnap();
  }

  /** Saves everything; a failure is reported at the control named by `where`. */
  async function save(where: string): Promise<boolean> {
    if (!loaded) return false;
    clearError(where);
    try {
      await api.setSettings({
        default_color: defaultColor,
        default_theme: defaultTheme,
        font_size: fontSize,
        always_on_top: alwaysOnTop,
        animations,
        launch_at_login: launchAtLogin,
        new_note_shortcut: newNoteShortcut,
        sounds,
      });
      return true;
    } catch (err) {
      errors[where] = messageOf(err, "Couldn't save. Try again.");
      return false;
    }
  }

  function codeToKey(code: string): string | null {
    const letter = /^Key([A-Z])$/.exec(code);
    if (letter) return letter[1];
    const digit = /^Digit([0-9])$/.exec(code);
    if (digit) return digit[1];
    const fnKey = /^F([1-9]|1[0-2])$/.exec(code);
    if (fnKey) return `F${fnKey[1]}`;
    return SPECIAL_KEYS[code] ?? null;
  }

  async function onKeyDown(e: KeyboardEvent) {
    if (!recording) return;
    e.preventDefault();
    e.stopPropagation();

    if (e.key === "Escape") {
      stopRecording();
      return;
    }
    if (["Control", "Alt", "AltGraph", "Shift", "Meta"].includes(e.key)) return;

    if (!e.ctrlKey && !e.altKey && !e.metaKey) {
      errors.shortcut = "Add Ctrl, Alt or Win.";
      return;
    }

    const mods: string[] = [];
    if (e.ctrlKey) mods.push("Ctrl");
    if (e.altKey) mods.push("Alt");
    if (e.shiftKey) mods.push("Shift");
    if (e.metaKey) mods.push("Super");

    const key = codeToKey(e.code);
    if (!key) {
      errors.shortcut = "That key can't be used.";
      return;
    }

    if (
      e.ctrlKey &&
      !e.altKey &&
      !e.shiftKey &&
      !e.metaKey &&
      ["C", "V", "X", "Z", "A", "S"].includes(key)
    ) {
      errors.shortcut = `Ctrl+${key} is already used for editing.`;
      return;
    }

    const prev = newNoteShortcut;
    newNoteShortcut = [...mods, key].join("+");
    recording = false;
    const ok = await save("shortcut");
    if (!ok) {
      newNoteShortcut = prev;
    }
  }

  async function resetShortcut() {
    const prev = newNoteShortcut;
    recording = false;
    newNoteShortcut = DEFAULT_SHORTCUT;
    const ok = await save("shortcut");
    if (!ok) {
      newNoteShortcut = prev;
    }
  }

  function toggleRecording() {
    const again = recording;
    stopRecording();
    clearError("shortcut");
    if (!again) recording = true;
  }

  function stopRecording() {
    if (!recording) return;
    clearError("shortcut");
    recording = false;
  }

  function onWindowMouseDown(e: MouseEvent) {
    if ((e.target as HTMLElement | null)?.closest("[data-shortcut-recorder]")) return;
    stopRecording();
  }
</script>

<svelte:window onkeydown={onKeyDown} onmousedown={onWindowMouseDown} onblur={stopRecording} />

<main
  class="settings-scroll flex h-screen flex-col gap-5 overflow-y-auto bg-zinc-950 p-4 pb-6 text-zinc-100 select-none"
>
  <h1 class="sr-only">Stickly Settings</h1>


  <Section title="New notes">
    <div class="flex items-start justify-between gap-4 px-4 py-3">
      <div class="min-w-0">
        <div class="flex items-baseline gap-2 text-[13px] leading-5">
          <span class="text-zinc-100">Color</span>
          <span class="truncate text-xs text-zinc-400">{COLORS[defaultColor].label}</span>
        </div>
        <div class="mt-2 grid w-max grid-cols-8 gap-1.5" role="radiogroup" aria-label="Color">
          {#each Object.entries(COLORS) as [key, pal] (key)}
            <button
              type="button"
              role="radio"
              aria-checked={defaultColor === key}
              aria-label={pal.label}
              use:tooltip={pal.label}
              onclick={() => pickColor(key as ColorName)}
              class="size-5.5 cursor-pointer rounded-full transition-transform outline-none focus-visible:ring-2 focus-visible:ring-[#F5C84B] focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900 active:scale-95 {defaultColor ===
              key
                ? 'ring-2 ring-zinc-50 ring-offset-2 ring-offset-zinc-900'
                : 'ring-1 ring-white/15 hover:scale-110'}"
              style:background={`linear-gradient(135deg, ${pal.body} 50%, ${pal.bar} 50%)`}
            ></button>
          {/each}
        </div>
      </div>
      <div
        class="preview shrink-0"
        aria-hidden="true"
        style:--c-body={previewPalette.body}
        style:--c-bar={previewPalette.bar}
        style:--c-ink={previewPalette.ink}
      >
        <div
          class="note mini"
          data-theme={defaultTheme}
          data-tone={tone(defaultColor)}
          data-ref="0042"
          style:--font-size={`${fontSize}px`}
        >
          <div class="bar"></div>
          <div class="body">Groceries{"\n"}– oat milk{"\n"}– lemons</div>
        </div>
      </div>
    </div>

    <Row title="Theme" error={errors.look}>
      <div class="relative w-44">
        <select
          bind:value={defaultTheme}
          onchange={() => save("look")}
          aria-label="Theme"
          class="h-7 w-full cursor-pointer appearance-none rounded-md border border-zinc-700 bg-zinc-800 pr-7 pl-2.5 text-xs text-zinc-100 transition-colors outline-none hover:border-zinc-600 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-[#F5C84B] focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900"
        >
          {#each Object.entries(THEMES) as [key, spec] (key)}
            <option class="bg-zinc-900 text-zinc-100" value={key}>{spec.label}</option>
          {/each}
        </select>
        <span class="pointer-events-none absolute inset-y-0 right-2 flex items-center text-zinc-400">
          <Icon name="chevron-down" size={14} />
        </span>
      </div>
    </Row>
  </Section>

  <Section title="All notes">
    <Row title="Text size" error={errors.font}>
      <div class="flex items-center gap-3">
        <input
          type="range"
          min="12"
          max="22"
          step="1"
          aria-label="Text size"
          aria-valuetext={`${fontSize} pixels`}
          bind:value={fontSize}
          oninput={scheduleFontSave}
          onchange={flushFontSave}
          class="w-36 cursor-pointer accent-[#F5C84B]"
        />
        <span class="w-8 text-right text-xs text-zinc-300 tabular-nums">{fontSize}px</span>
      </div>
    </Row>
    <Row title="Always on top" error={errors.alwaysOnTop}>
      <Switch label="Always on top" checked={alwaysOnTop} onchange={(v) => flip("alwaysOnTop", v)} />
    </Row>
    <Row title="Animations" error={errors.animations}>
      <Switch label="Animations" checked={animations} onchange={(v) => flip("animations", v)} />
    </Row>
    <Row title="Sound" hint="For docking, opening and pulling notes away" error={errors.sounds}>
      <Switch label="Sound" checked={sounds} onchange={flipSounds} />
    </Row>
  </Section>

  <Section title="Shortcut">
    <Row title="New note" error={errors.shortcut}>
      <div class="flex items-center gap-1" data-shortcut-recorder>
        {#if newNoteShortcut !== DEFAULT_SHORTCUT && !recording}
          <button
            type="button"
            onclick={() => resetShortcut()}
            aria-label="Reset New note shortcut"
            use:tooltip={"Reset"}
            class="flex size-7 cursor-pointer items-center justify-center rounded-md text-zinc-400 transition-colors outline-none hover:bg-zinc-800 hover:text-zinc-100 focus-visible:ring-2 focus-visible:ring-[#F5C84B]"
          >
            <Icon name="rotate-ccw" size={13} />
          </button>
        {/if}
        <button
          type="button"
          aria-label={recording
            ? "Press the new keys, or Escape to cancel"
            : `New note shortcut: ${newNoteShortcut}. Change`}
          onclick={() => toggleRecording()}
          class="flex h-7 min-w-30 cursor-pointer items-center justify-center gap-1 rounded-md border px-2 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#F5C84B] focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900 {recording
            ? 'border-[#F5C84B] bg-[#F5C84B]/10 text-[#ffdf85]'
            : 'border-zinc-700 bg-zinc-800 text-zinc-100 hover:border-zinc-600 hover:bg-zinc-700'}"
        >
          {#if recording}
            Press keys…
          {:else}
            {#each newNoteShortcut.split("+").filter(Boolean) as key, i (i)}
              <kbd class="rounded bg-zinc-950/60 px-1.5 py-0.5 font-sans text-[11px] leading-none">{key}</kbd>
            {/each}
          {/if}
        </button>
      </div>
    </Row>
  </Section>

  <Section title="App">
    <Row title="Launch at login" error={errors.launchAtLogin}>
      <Switch label="Launch at login" checked={launchAtLogin} onchange={(v) => flip("launchAtLogin", v)} />
    </Row>
  </Section>
</main>

<style>
  .preview {
    width: 92px;
    height: 92px;
    margin-right: -4px;
    padding: 5px 4px 4px;
    overflow: hidden;
  }

  .preview :global(.note.mini) {
    transform: scale(0.4);
  }
</style>
