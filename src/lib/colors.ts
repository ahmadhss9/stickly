export type Palette = { label: string; body: string; bar: string; ink: string };

export const COLORS = {
  butter: { label: "Butter", body: "#FBEFB0", bar: "#F1DE86", ink: "#4A4220" },
  blush: { label: "Blush", body: "#F9D9DD", bar: "#EFB9C2", ink: "#5A3038" },
  peach: { label: "Peach", body: "#FBDCC4", bar: "#F2BE98", ink: "#5C3A22" },
  terracotta: { label: "Terracotta", body: "#E8B9A5", bar: "#D89A82", ink: "#4E2A1C" },
  oat: { label: "Oat", body: "#EBE3D5", bar: "#D6CAB2", ink: "#4A4130" },
  sage: { label: "Sage", body: "#D9E4D0", bar: "#B8CDAA", ink: "#2F4030" },
  mint: { label: "Mint", body: "#D2EEE5", bar: "#A8DCCB", ink: "#1F4A40" },
  mist: { label: "Mist", body: "#D8E4EE", bar: "#B5CBDD", ink: "#2B3F52" },
  lavender: { label: "Lavender", body: "#E3DCF0", bar: "#C9BCE2", ink: "#3E3358" },
  dusk: { label: "Dusk", body: "#2A2D3A", bar: "#1E2029", ink: "#E6E8F2" },
  moss: { label: "Moss", body: "#2B3A2F", bar: "#202C24", ink: "#DCE8DC" },
  ember: { label: "Ember", body: "#3A2B2B", bar: "#2B1F1F", ink: "#F2E2DC" },
} as const satisfies Record<string, Palette>;

export type ColorName = keyof typeof COLORS;
export const DEFAULT_COLOR: ColorName = "butter";


const LEGACY: Record<string, ColorName> = {
  yellow: "butter",
  pink: "blush",
  blue: "mist",
  green: "sage",
};


export function resolveColor(name: string): ColorName {
  const mapped = LEGACY[name] ?? name;
  return mapped in COLORS ? (mapped as ColorName) : DEFAULT_COLOR;
}