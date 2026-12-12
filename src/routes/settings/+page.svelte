<script lang="ts">
  import { onMount } from "svelte";
  import { COLORS, resolveColor, type ColorName } from "$lib/colors";
  import { THEMES, resolveTheme, type ThemeName } from "$lib/themes";
  import * as api from "$lib/api";

  let defaultColor = $state<ColorName>("butter");
  let defaultTheme = $state<ThemeName>("classic");
  let fontSize = $state(15);
  let alwaysOnTop = $state(false);
  let animations = $state(true);
  let loaded = $state(false);

  onMount(async () => {
    const s = await api.getSettings();
    defaultColor = resolveColor(s.default_color);
    defaultTheme = resolveTheme(s.default_theme);
    fontSize = s.font_size;
    alwaysOnTop = s.always_on_top;
    animations = s.animations;
    loaded = true;
  });

  async function save() {
    if (!loaded) return;
    await api.setSettings({
      default_color: defaultColor,
      default_theme: defaultTheme,
      font_size: fontSize,
      always_on_top: alwaysOnTop,
      animations,
    });
  }
</script>

<div class="h-screen bg-zinc-900 text-zinc-100 p-5 flex flex-col gap-5 select-none overflow-y-auto">
  <div>
    <h1 class="text-base font-semibold tracking-tight">Stiq Settings</h1>
    <p class="text-xs text-zinc-400">Changes apply live to all open notes.</p>
  </div>

  <div class="flex flex-col gap-2">
    <span class="text-xs font-medium text-zinc-300">Default Color</span>
    <div class="grid grid-cols-8 gap-1.5">
      {#each Object.entries(COLORS) as [key, pal]}
        <button
          type="button"
          title={pal.label}
          aria-label={pal.label}
          onclick={() => {
            defaultColor = key as ColorName;
            save();
          }}
          class="w-7 h-7 rounded-full border-2 transition-transform cursor-pointer {defaultColor === key
            ? 'border-white scale-110'
            : 'border-transparent hover:scale-105'}"
          style:background={`linear-gradient(135deg, ${pal.body} 50%, ${pal.bar} 50%)`}
        ></button>
      {/each}
    </div>
  </div>

  <label class="flex flex-col gap-1.5">
    <span class="text-xs font-medium text-zinc-300">Default Theme</span>
    <select
      bind:value={defaultTheme}
      onchange={save}
      class="bg-zinc-800 border border-zinc-700 rounded-md px-2.5 py-1.5 text-sm text-zinc-100 outline-none focus:border-zinc-500"
    >
      {#each Object.entries(THEMES) as [key, spec]}
        <option value={key}>{spec.label}</option>
      {/each}
    </select>
  </label>

  <label class="flex flex-col gap-1.5">
    <div class="flex justify-between text-xs font-medium text-zinc-300">
      <span>Font Size</span>
      <span class="text-zinc-400">{fontSize}px</span>
    </div>
    <input
      type="range"
      min="12"
      max="22"
      step="1"
      bind:value={fontSize}
      oninput={save}
      class="accent-amber-300 cursor-pointer"
    />
  </label>

  <div class="flex flex-col gap-3 pt-1 border-t border-zinc-800">
    <label class="flex items-center justify-between text-sm cursor-pointer">
      <span>Always on top</span>
      <input
        type="checkbox"
        bind:checked={alwaysOnTop}
        onchange={save}
        class="w-4 h-4 accent-amber-300 cursor-pointer"
      />
    </label>

    <label class="flex items-center justify-between text-sm cursor-pointer">
      <span>Animations</span>
      <input
        type="checkbox"
        bind:checked={animations}
        onchange={save}
        class="w-4 h-4 accent-amber-300 cursor-pointer"
      />
    </label>
  </div>
</div>