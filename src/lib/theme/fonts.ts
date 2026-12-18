const fallback = 'var(--font-emoji), sans-serif';

export const FONTS = {
  system: { label: "Theme default", family: "" },
  segoe: { label: "Segoe UI", family: `"Segoe UI", ${fallback}` },
  verdana: { label: "Verdana", family: `Verdana, ${fallback}` },
  tahoma: { label: "Tahoma", family: `Tahoma, ${fallback}` },
  trebuchet: { label: "Trebuchet MS", family: `"Trebuchet MS", ${fallback}` },
  georgia: { label: "Georgia", family: "Georgia, var(--font-emoji), serif" },
  cambria: { label: "Cambria", family: "Cambria, var(--font-emoji), serif" },
  consolas: { label: "Consolas", family: "Consolas, var(--font-emoji), monospace" },
  courier: { label: "Courier New", family: '"Courier New", var(--font-emoji), monospace' },
  handwriting: { label: "Segoe Print", family: '"Segoe Print", var(--font-emoji), cursive' },
} as const;

export type NoteFont = keyof typeof FONTS;
export const resolveFont = (font?: string): NoteFont =>
  font && Object.hasOwn(FONTS, font) ? (font as NoteFont) : "system";
