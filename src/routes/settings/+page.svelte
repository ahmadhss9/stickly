<script lang="ts">
  import { onMount } from "svelte";
  import { listen } from "@tauri-apps/api/event";
  import { COLORS, resolveColor, tone, type ColorName } from "$lib/theme/colors";
  import { THEMES, resolveTheme, type ThemeName } from "$lib/theme/registry";
  import Icon from "$lib/components/ui/Icon.svelte";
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
  let checkUpdates = $state(true);
  let update = $state<api.UpdateStatus | null>(null);
  let updatePhase = $state<"idle" | "checking" | "installing">("idle");
  let updatePercent = $state<number | null>(null);
  let updateMessage = $state("");
  let newNoteShortcut = $state(DEFAULT_SHORTCUT);
  let recording = $state(false);
  let shortcutError = $state("");
  let loaded = $state(false);
  let fontSaveTimer: ReturnType<typeof setTimeout> | undefined;

  const previewPalette = $derived(COLORS[defaultColor]);
  const shortcutKeys = $derived(newNoteShortcut.split("+").filter(Boolean));

  onMount(() => {
    let unlisten: (() => void) | undefined;
    let unlistenUpdate: (() => void) | undefined;
    let unlistenProgress: (() => void) | undefined;

    (async () => {
      const s = await api.getSettings();
      defaultColor = resolveColor(s.default_color);
      defaultTheme = resolveTheme(s.default_theme);
      fontSize = s.font_size;
      alwaysOnTop = s.always_on_top;
      animations = s.animations;
      launchAtLogin = s.launch_at_login;
      checkUpdates = s.check_updates;
      update = await api.updateStatus().catch(() => null);
      newNoteShortcut = s.new_note_shortcut || DEFAULT_SHORTCUT;
      loaded = true;

      unlisten = await listen<api.Settings>("settings-changed", (event) => {
        launchAtLogin = event.payload.launch_at_login;
        if (event.payload.new_note_shortcut) {
          newNoteShortcut = event.payload.new_note_shortcut;
        }
      });
      unlistenUpdate = await listen<api.UpdateStatus>("update-status", (event) => {
        update = event.payload;
        if (updatePhase === "idle") updateMessage = "";
      });
      unlistenProgress = await listen<number | null>("update-progress", (event) => {
        updatePercent = event.payload;
      });
    })();

    return () => {
      clearTimeout(fontSaveTimer);
      unlisten?.();
      unlistenUpdate?.();
      unlistenProgress?.();
    };
  });

  async function checkForUpdate() {
    if (updatePhase !== "idle") return;
    updatePhase = "checking";
    updateMessage = "";
    try {
      update = await api.checkForUpdate();
      if (!update.available) updateMessage = "You have the latest version.";
    } catch {
      updateMessage = "Couldn't check for updates. Are you online?";
    } finally {
      updatePhase = "idle";
    }
  }

  async function installUpdate() {
    if (updatePhase !== "idle") return;
    updatePhase = "installing";
    updatePercent = null;
    updateMessage = "";
    try {
      await api.installUpdate();
    } catch {
      updateMessage = "The update didn't install. Nothing has changed, so you can try again.";
      updatePhase = "idle";
    }
  }

  function scheduleFontSave() {
    clearTimeout(fontSaveTimer);
    fontSaveTimer = setTimeout(() => {
      fontSaveTimer = undefined;
      save();
    }, 150);
  }

  function flushFontSave() {
    if (fontSaveTimer) {
      clearTimeout(fontSaveTimer);
      fontSaveTimer = undefined;
      save();
    }
  }

  async function save(): Promise<boolean> {
    if (!loaded) return false;
    shortcutError = "";
    try {
      await api.setSettings({
        default_color: defaultColor,
        default_theme: defaultTheme,
        font_size: fontSize,
        always_on_top: alwaysOnTop,
        animations,
        launch_at_login: launchAtLogin,
        new_note_shortcut: newNoteShortcut,
        check_updates: checkUpdates,
      });
      return true;
    } catch (err) {
      shortcutError = typeof err === "string" ? err : String(err);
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
      recording = false;
      shortcutError = "";
      return;
    }
    if (["Control", "Alt", "AltGraph", "Shift", "Meta"].includes(e.key)) return;

    if (!e.ctrlKey && !e.altKey && !e.metaKey) {
      shortcutError = "Include Ctrl, Alt, or Win (Shift alone is not allowed)";
      return;
    }

    const mods: string[] = [];
    if (e.ctrlKey) mods.push("Ctrl");
    if (e.altKey) mods.push("Alt");
    if (e.shiftKey) mods.push("Shift");
    if (e.metaKey) mods.push("Super");

    const key = codeToKey(e.code);
    if (!key) {
      shortcutError = "Unsupported key";
      return;
    }

    if (
      e.ctrlKey &&
      !e.altKey &&
      !e.shiftKey &&
      !e.metaKey &&
      ["C", "V", "X", "Z", "A", "S"].includes(key)
    ) {
      shortcutError = "Standard editing shortcuts like Ctrl+C/Ctrl+V cannot be global hotkeys";
      return;
    }

    const prev = newNoteShortcut;
    newNoteShortcut = [...mods, key].join("+");
    recording = false;
    const ok = await save();
    if (!ok) {
      newNoteShortcut = prev;
    }
  }

  async function resetShortcut() {
    const prev = newNoteShortcut;
    recording = false;
    newNoteShortcut = DEFAULT_SHORTCUT;
    const ok = await save();
    if (!ok) {
      newNoteShortcut = prev;
    }
  }
  function onWindowMouseDown(e: MouseEvent) {
    if (!recording) return;
    if ((e.target as HTMLElement | null)?.closest("[data-shortcut-recorder]")) return;
    recording = false;
    shortcutError = "";
  }

  function onWindowBlur() {
    if (!recording) return;
    recording = false;
    shortcutError = "";
  }
</script>

<svelte:window onkeydown={onKeyDown} onmousedown={onWindowMouseDown} onblur={onWindowBlur} />

<div
  class="settings-scroll flex h-screen flex-col gap-3.5 overflow-y-auto bg-zinc-950 p-4 text-zinc-100 select-none"
>
  <header class="flex items-center justify-between gap-3 px-0.5">
    <div>
      <h1 class="text-base font-semibold tracking-tight text-zinc-50">Preferences</h1>
      <p class="mt-0.5 text-xs text-zinc-400">Changes apply live to open notes.</p>
    </div>
    <div
      class="size-13 shrink-0 overflow-hidden rounded-lg shadow-md ring-1 ring-white/15"
      style:--c-body={previewPalette.body}
      style:--c-bar={previewPalette.bar}
      style:--c-ink={previewPalette.ink}
      title="{COLORS[defaultColor].label} · {THEMES[defaultTheme].label}"
    >
      <div
        class="note mini"
        data-theme={defaultTheme}
        data-tone={tone(defaultColor)}
        data-ref="0042"
        style:--font-size={`${fontSize}px`}
      >
        <div class="bar"></div>
        <div class="body">New note{"\n"}– ideas{"\n"}– tasks</div>
      </div>
    </div>
  </header>

  <section class="flex flex-col gap-2">
    <h2 class="px-1 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
      Appearance
    </h2>
    <div class="flex flex-col gap-4 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
      <div class="flex flex-col gap-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-zinc-200">Default color</span>
          <span
            class="rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-300"
          >
            {COLORS[defaultColor].label}
          </span>
        </div>
        <div class="grid grid-cols-8 gap-2">
          {#each Object.entries(COLORS) as [key, pal]}
            <button
              type="button"
              title={pal.label}
              aria-label={pal.label}
              onclick={() => {
                defaultColor = key as ColorName;
                save();
              }}
              class="size-7 cursor-pointer rounded-full transition-transform {defaultColor === key
                ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-zinc-900'
                : 'ring-1 ring-white/10 hover:scale-105'}"
              style:background={`linear-gradient(135deg, ${pal.body} 50%, ${pal.bar} 50%)`}
            ></button>
          {/each}
        </div>
      </div>

      <label class="flex flex-col gap-1.5">
        <span class="text-xs font-medium text-zinc-200">Default theme</span>
        <div class="relative">
          <select
            bind:value={defaultTheme}
            onchange={save}
            class="w-full cursor-pointer appearance-none rounded-lg border border-zinc-700/80 bg-zinc-800/80 py-2 pr-9 pl-3 text-sm text-zinc-100 transition-colors outline-none hover:border-zinc-600 focus:border-amber-300/70"
          >
            {#each Object.entries(THEMES) as [key, spec]}
              <option class="bg-zinc-900 text-zinc-100" value={key}>{spec.label}</option>
            {/each}
          </select>
          <span
            class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-zinc-400"
          >
            <Icon name="chevron-down" size={14} />
          </span>
        </div>
      </label>

      <label class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-zinc-200">Font size</span>
          <span
            class="rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-300 tabular-nums"
          >
            {fontSize}px
          </span>
        </div>
        <input
          type="range"
          min="12"
          max="22"
          step="1"
          bind:value={fontSize}
          oninput={scheduleFontSave}
          onchange={flushFontSave}
          class="cursor-pointer accent-[#F5C84B]"
        />
        <div class="flex justify-between text-[10px] text-zinc-500 tabular-nums">
          <span>12px</span>
          <span>22px</span>
        </div>
      </label>
    </div>
  </section>

  <section class="flex flex-col gap-2">
    <h2 class="px-1 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">Behavior</h2>
    <div
      class="flex flex-col divide-y divide-zinc-800/80 rounded-xl border border-zinc-800 bg-zinc-900/70"
    >
      <div class="flex items-center justify-between gap-4 px-4 py-3">
        <div class="min-w-0">
          <div class="text-sm font-medium text-zinc-100">Always on top</div>
          <div class="text-xs text-zinc-400">Float notes above other windows</div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={alwaysOnTop}
          aria-label="Always on top"
          onclick={() => {
            alwaysOnTop = !alwaysOnTop;
            save();
          }}
          class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors {alwaysOnTop
            ? 'bg-[#F5C84B]'
            : 'bg-zinc-700'}"
        >
          <span
            class="size-4 rounded-full bg-zinc-950 shadow-xs transition-transform {alwaysOnTop
              ? 'translate-x-4'
              : 'translate-x-0'}"
          ></span>
        </button>
      </div>

      <div class="flex items-center justify-between gap-4 px-4 py-3">
        <div class="min-w-0">
          <div class="text-sm font-medium text-zinc-100">Animations</div>
          <div class="text-xs text-zinc-400">Smooth open, roll-up, and edge tabs</div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={animations}
          aria-label="Animations"
          onclick={() => {
            animations = !animations;
            save();
          }}
          class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors {animations
            ? 'bg-[#F5C84B]'
            : 'bg-zinc-700'}"
        >
          <span
            class="size-4 rounded-full bg-zinc-950 shadow-xs transition-transform {animations
              ? 'translate-x-4'
              : 'translate-x-0'}"
          ></span>
        </button>
      </div>

      <div class="flex items-center justify-between gap-4 px-4 py-3">
        <div class="min-w-0">
          <div class="text-sm font-medium text-zinc-100">Launch at login</div>
          <div class="text-xs text-zinc-400">Start quietly in the system tray</div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={launchAtLogin}
          aria-label="Launch at login"
          onclick={() => {
            launchAtLogin = !launchAtLogin;
            save();
          }}
          class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors {launchAtLogin
            ? 'bg-[#F5C84B]'
            : 'bg-zinc-700'}"
        >
          <span
            class="size-4 rounded-full bg-zinc-950 shadow-xs transition-transform {launchAtLogin
              ? 'translate-x-4'
              : 'translate-x-0'}"
          ></span>
        </button>
      </div>
    </div>
  </section>

  {#if update?.supported}
    <section class="flex flex-col gap-2">
      <h2 class="px-1 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">Updates</h2>
      <div
        class="flex flex-col divide-y divide-zinc-800/80 rounded-xl border border-zinc-800 bg-zinc-900/70"
      >
        <div class="flex items-center justify-between gap-4 px-4 py-3">
          <div class="min-w-0">
            <div class="text-sm font-medium text-zinc-100">
              {update.available ? `Stiq ${update.available} is ready` : `Stiq ${update.current}`}
            </div>
            <div class="text-xs whitespace-pre-line text-zinc-400" aria-live="polite">
              {#if updateMessage}
                {updateMessage}
              {:else if updatePhase === "installing"}
                Stiq will close and reopen by itself. Your notes are safe.
              {:else if update.available}
                {update.notes ?? `You have ${update.current}.`}
              {:else}
                Updates install only when you say so
              {/if}
            </div>
          </div>
          <button
            type="button"
            disabled={updatePhase !== "idle"}
            onclick={update.available ? installUpdate : checkForUpdate}
            class="shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors disabled:cursor-default disabled:opacity-70 {update.available
              ? 'bg-[#F5C84B] text-zinc-950 hover:bg-[#ffd766]'
              : 'border border-zinc-700 bg-zinc-800 text-zinc-200 hover:border-zinc-500'}"
          >
            {#if updatePhase === "checking"}
              Checking…
            {:else if updatePhase === "installing"}
              {updatePercent === null ? "Updating…" : `Updating ${updatePercent}%`}
            {:else}
              {update.available ? "Update now" : "Check now"}
            {/if}
          </button>
        </div>

        <div class="flex items-center justify-between gap-4 px-4 py-3">
          <div class="min-w-0">
            <div class="text-sm font-medium text-zinc-100">Check for updates daily</div>
            <div class="text-xs text-zinc-400">Only asks for the latest version number. Your notes never leave your PC.</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={checkUpdates}
            aria-label="Check for updates daily"
            onclick={() => {
              checkUpdates = !checkUpdates;
              save();
            }}
            class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors {checkUpdates
              ? 'bg-[#F5C84B]'
              : 'bg-zinc-700'}"
          >
            <span
              class="size-4 rounded-full bg-zinc-950 shadow-xs transition-transform {checkUpdates
                ? 'translate-x-4'
                : 'translate-x-0'}"
            ></span>
          </button>
        </div>
      </div>
    </section>
  {/if}

  <section class="flex flex-col gap-2">
    <h2 class="px-1 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">Shortcut</h2>
    <div class="flex flex-col gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
      <div class="flex items-center justify-between gap-2">
        <div>
          <div class="text-sm font-medium text-zinc-100">New note</div>
          <div class="text-xs text-zinc-400">Global shortcut from any app</div>
        </div>
        {#if newNoteShortcut !== DEFAULT_SHORTCUT}
          <button
            type="button"
            onclick={resetShortcut}
            class="cursor-pointer rounded-md border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-500 hover:text-zinc-100"
          >
            Reset
          </button>
        {/if}
      </div>

      <button
        type="button"
        data-shortcut-recorder
        onclick={() => {
          shortcutError = "";
          recording = !recording;
        }}
        class="flex min-h-9 w-full cursor-pointer items-center justify-between rounded-lg border px-3 py-1.5 text-sm transition-colors {recording
          ? 'border-amber-300/80 bg-amber-300/10 text-amber-200'
          : 'border-zinc-700/80 bg-zinc-800/80 text-zinc-100 hover:border-zinc-600'}"
      >
        {#if recording}
          <span class="animate-pulse text-xs font-medium">
            Press a key combination… (Esc to cancel)
          </span>
        {:else}
          <span class="flex items-center gap-1">
            {#each shortcutKeys as key, i (i)}
              {#if i > 0}
                <span class="text-xs text-zinc-500">+</span>
              {/if}
              <kbd
                class="rounded border border-zinc-600/80 bg-zinc-700/80 px-1.5 py-0.5 font-sans text-xs font-medium text-zinc-100 shadow-xs"
              >
                {key}
              </kbd>
            {/each}
          </span>
          <span class="text-[11px] text-zinc-400">Click to change</span>
        {/if}
      </button>

      {#if shortcutError}
        <p class="text-xs text-rose-400">{shortcutError}</p>
      {/if}
    </div>
  </section>
</div>
