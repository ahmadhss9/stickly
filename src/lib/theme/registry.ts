export type ThemeSpec = {
  label: string;
  /** Uses a transparent padded stage for outer decorations. */
  transparent: boolean;
};

export const THEMES = {
  classic: { label: "Classic", transparent: false },
  index: { label: "Index Card", transparent: false },
  blueprint: { label: "Blueprint", transparent: false },
  legal: { label: "Legal Pad", transparent: false },
  terminal: { label: "Terminal", transparent: false },
  watercolor: { label: "Watercolor", transparent: false },
  washi: { label: "Washi Tape", transparent: true },
  pin: { label: "Corkboard Pin", transparent: true },
  torn: { label: "Torn Paper", transparent: true },
  stickers: { label: "Stickers", transparent: true },
} as const satisfies Record<string, ThemeSpec>;

export type ThemeName = keyof typeof THEMES;
export const DEFAULT_THEME: ThemeName = "classic";

export function resolveTheme(name: string | undefined): ThemeName {
  return name && Object.hasOwn(THEMES, name) ? (name as ThemeName) : DEFAULT_THEME;
}
