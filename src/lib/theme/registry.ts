export type ThemeSpec = {
  label: string;
  /** Uses a transparent padded stage for outer decorations. */
  transparent: boolean;
  holiday?: boolean;
};

export const THEMES = {
  eve: { label: "Christmas Eve", transparent: false, holiday: true },
  lights: { label: "String Lights", transparent: true, holiday: true },
  wrap: { label: "Gift Wrap", transparent: true, holiday: true },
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
  dotmatrix: { label: "Dot Journal", transparent: false },
  linen: { label: "Linen", transparent: false },
  gingham: { label: "Gingham", transparent: false },
  postcard: { label: "Postcard", transparent: false },
  kraft: { label: "Kraft Paper", transparent: false },
  terrazzo: { label: "Terrazzo", transparent: false },
  aurora: { label: "Aurora", transparent: false },
  folio: { label: "Folio", transparent: false },
  "confetti": { label: "Confetti", transparent: false },
  "seersucker": { label: "Seersucker", transparent: false },
  "ledger": { label: "Ledger", transparent: false },
  "notebook-ring": { label: "Ring Notebook", transparent: false },
  "bamboo": { label: "Bamboo", transparent: false },
  "isometric": { label: "Isometric", transparent: false },
  "glaze": { label: "Ceramic Glaze", transparent: false },
  "lace": { label: "Lace", transparent: false },
  "woven": { label: "Woven Paper", transparent: false },
  "marble": { label: "Marble", transparent: false },
  "inset-card": { label: "Inset Card", transparent: false },
  "ticket": { label: "Ticket Stub", transparent: false },
} as const satisfies Record<string, ThemeSpec>;

export type ThemeName = keyof typeof THEMES;
export const DEFAULT_THEME: ThemeName = "classic";

/** Christmas designs lead the pickers in December and wait at the end otherwise. */
export function isHolidaySeason(): boolean {
  return new Date().getMonth() === 11;
}

/** Keeps the given order, apart from moving holiday items to the front or the back. */
export function bySeason<T>(items: T[], isHoliday: (item: T) => boolean): T[] {
  const rest = items.filter((item) => !isHoliday(item));
  const holiday = items.filter(isHoliday);
  return isHolidaySeason() ? [...holiday, ...rest] : [...rest, ...holiday];
}

export function resolveTheme(name: string | undefined): ThemeName {
  return name && Object.hasOwn(THEMES, name) ? (name as ThemeName) : DEFAULT_THEME;
}
