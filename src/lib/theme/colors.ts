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
  saffron: { label: "Saffron", body: "#F6D58E", bar: "#EBBE5E", ink: "#4D3812" },
  clay: { label: "Clay", body: "#E2C3AE", bar: "#CDA488", ink: "#4A2C1E" },
  heather: { label: "Heather", body: "#E6D3DE", bar: "#D0B3C5", ink: "#4E3044" },
  wisteria: { label: "Wisteria", body: "#D9CDEB", bar: "#BBA7DB", ink: "#3A2C55" },
  pistachio: { label: "Pistachio", body: "#E1EBC4", bar: "#C6D79A", ink: "#3A4520" },
  lagoon: { label: "Lagoon", body: "#C8E6E8", bar: "#9DD0D4", ink: "#1E4447" },
  fog: { label: "Fog", body: "#E4E6E3", bar: "#C9CDC8", ink: "#353A36" },
  denim: { label: "Denim", body: "#B9C8DC", bar: "#93A9C6", ink: "#1F2F45" },
  bordeaux: { label: "Bordeaux", body: "#4A2430", bar: "#381A23", ink: "#F3DDE2" },
  cocoa: { label: "Cocoa", body: "#3E3029", bar: "#2E231E", ink: "#EDE0D4" },
  pine: { label: "Pine", body: "#23342F", bar: "#192622", ink: "#D6E8E0" },
  midnight: { label: "Midnight", body: "#1C2233", bar: "#131826", ink: "#DCE3F5" },
  porcelain: { label: "Porcelain", body: "#F8F6F2", bar: "#E9E4DB", ink: "#3D3730" },
  sandstone: { label: "Sandstone", body: "#EAD9BC", bar: "#D6BC94", ink: "#40301D" },
  marigold: { label: "Marigold", body: "#FFDC88", bar: "#F3BE57", ink: "#412A11" },
  apricot: { label: "Apricot", body: "#F9CDB5", bar: "#EDAA84", ink: "#4C2D23" },
  guava: { label: "Guava", body: "#F4BCBB", bar: "#E79096", ink: "#4C2633" },
  rosewater: { label: "Rosewater", body: "#F5DFE8", bar: "#E6B8CB", ink: "#503145" },
  candy: { label: "Candy Pink", body: "#F1B8D7", bar: "#DE8BBA", ink: "#482441" },
  lilac: { label: "Lilac", body: "#EAD5F0", bar: "#D4ADE3", ink: "#432950" },
  periwinkle: { label: "Periwinkle", body: "#D3D8F6", bar: "#AEB8E8", ink: "#303863" },
  glacier: { label: "Glacier", body: "#CAE7F6", bar: "#A6CBDE", ink: "#223D55" },
  powder: { label: "Powder Blue", body: "#D8EAFB", bar: "#B5D2ED", ink: "#263D59" },
  daybreak: { label: "Daybreak", body: "#E9EAF9", bar: "#C6C8E7", ink: "#353451" },
  seafoam: { label: "Seafoam", body: "#C3EDE2", bar: "#9BCFBF", ink: "#24443B" },
  aloe: { label: "Aloe", body: "#D1EBD7", bar: "#A9D0AF", ink: "#284631" },
  matcha: { label: "Matcha", body: "#DBE5AF", bar: "#B9CA79", ink: "#39431F" },
  pear: { label: "Pear", body: "#EAF1B4", bar: "#D1DF83", ink: "#444A1B" },
  raincloud: { label: "Raincloud", body: "#DFE6EA", bar: "#BFCBD0", ink: "#35404B" },
  mauve: { label: "Mauve", body: "#E8CDD7", bar: "#CEACBF", ink: "#4A2F40" },
  mulberry: { label: "Mulberry", body: "#472B49", bar: "#361C3B", ink: "#F6E2F4" },
  ink: { label: "Indigo Ink", body: "#293553", bar: "#1F2941", ink: "#E2EAFF" },
  slate: { label: "Slate", body: "#344651", bar: "#293943", ink: "#E4EFF4" },
  pinecone: { label: "Pinecone", body: "#463729", bar: "#34281F", ink: "#F9EADA" },
  espresso: { label: "Espresso", body: "#34252A", bar: "#271C23", ink: "#F6E4E9" },
  deepsea: { label: "Deep Sea", body: "#20444A", bar: "#18343A", ink: "#DCF4F3" },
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
  return Object.hasOwn(COLORS, mapped) ? (mapped as ColorName) : DEFAULT_COLOR;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function tone(name: ColorName): "dark" | "light" {
  return luminance(COLORS[name].body) < 0.2 ? "dark" : "light";
}
