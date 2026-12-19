import { EXTRA_STICKERS } from "./extra-stickers";

export const STICKERS = {
  stiq: { label: "Stiq Mascot", short: "Stiq" },
  cat: { label: "Mochi Cat", short: "Cat" },
  shades: { label: "Deal With It", short: "Shades" },
  fine: { label: "Totally Fine", short: "Fine" },
  santa: { label: "Santa Stiq", short: "Santa" },
  reindeer: { label: "Rosy Reindeer", short: "Deer" },
  tree: { label: "Little Tree", short: "Tree" },
  snowman: { label: "Frosty Snowman", short: "Snowman" },
  gift: { label: "Happy Gift", short: "Gift" },
  gingerbread: { label: "Ginger Cookie", short: "Ginger" },
  ...EXTRA_STICKERS,
  none: { label: "Paper Tab", short: "Tab" },
} as const;

export type StickerName = keyof typeof STICKERS;
export type CozyStickerName = Exclude<StickerName, "none">;
export const DEFAULT_STICKER: StickerName = "stiq";

export function resolveSticker(name: string | undefined): StickerName {
  return name && Object.hasOwn(STICKERS, name) ? (name as StickerName) : DEFAULT_STICKER;
}
