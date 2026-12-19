import { COZY_COLLECTION } from "./cozy-collection";


export type StickerArt = {
  label: string;
  short: string;
  body: string;
  fill: string;
  detail?: string;
  motif?: "sun" | "heart" | "leaf" | "moon";
  accent?: string;
  eyes?: readonly [number, number, number];
};

export const EXTRA_STICKERS = {
  fox: { label: "Pocket Fox", short: "Fox", fill: "#efa368",
    body: "M8 11 24 20Q32 16 40 20L56 11 54 35Q55 47 32 56 9 47 10 35Z",
    detail: "M11 33Q24 32 32 47Q40 32 53 33Q55 46 32 54Q10 46 11 33Z", accent: "#fff0da" },
  bunny: { label: "Marshmallow Bunny", short: "Bunny", fill: "#f4e1ee",
    body: "M13 32Q14 24 19 21Q11 5 20 4Q27 3 31 20L34 20Q37 2 45 4Q53 6 44 22Q53 28 55 39Q58 56 32 57Q7 56 9 41Z",
    detail: "M20 8Q25 10 27 21L23 23Q17 12 20 8ZM45 8Q48 12 42 23L38 21Q42 10 45 8Z", accent: "#f3a9bf" },
  bear: { label: "Honey Bear", short: "Bear", fill: "#dba476",
    body: "M11 24Q3 18 9 11Q15 5 23 14Q32 11 41 14Q49 5 55 11Q61 18 53 24Q60 34 52 47Q45 55 32 55Q19 55 12 47Q4 35 11 24Z",
    detail: "M19 42Q19 35 32 35Q45 35 45 42Q45 51 32 51Q19 51 19 42Z", accent: "#fae1bb" },
  panda: { label: "Mochi Panda", short: "Panda", fill: "#f5efe8",
    body: "M11 25Q2 19 8 11Q16 4 23 14Q32 11 41 14Q49 4 56 11Q62 18 53 25Q61 37 51 48Q43 55 32 55Q20 55 12 48Q3 37 11 25Z",
    detail: "M8 17Q7 9 16 10L22 15 13 23ZM56 17Q57 9 48 10L42 15 51 23ZM15 32Q15 25 21 25Q28 25 28 31Q28 37 20 38Q15 38 15 32ZM49 32Q49 25 43 25Q36 25 36 31Q36 37 44 38Q49 38 49 32Z", accent: "#ba9da3", eyes: [22, 42, 34] },
  frog: { label: "Puddle Frog", short: "Frog", fill: "#b9d887",
    body: "M8 32Q9 25 13 23Q11 11 21 10Q29 10 30 19H34Q35 10 43 10Q53 11 51 23Q56 26 57 34Q61 53 32 55Q3 52 8 32Z",
    detail: "M17 42Q20 36 32 36Q45 36 47 42Q45 51 32 51Q20 51 17 42Z", accent: "#eaf2af", eyes: [21, 43, 23] },
  penguin: { label: "Pebble Penguin", short: "Penguin", fill: "#9daaca",
    body: "M32 7Q49 6 52 31Q60 38 56 44L49 44Q46 56 32 57Q18 56 15 44H8Q4 38 12 31Q15 6 32 7Z",
    detail: "M14 36Q14 20 24 20Q30 20 32 27Q35 20 40 20Q50 20 50 36Q48 51 32 53Q16 51 14 36Z", accent: "#fff4df", eyes: [24, 40, 33] },
  owl: { label: "Sleepy Owl", short: "Owl", fill: "#d3ad92",
    body: "M10 10 22 18Q32 14 42 18L54 10 53 26Q57 37 51 48Q44 56 32 56Q20 56 13 48Q7 36 11 26Z",
    detail: "M13 33Q13 23 22 23Q29 23 32 29Q35 23 42 23Q51 23 51 33Q51 46 32 48Q13 46 13 33Z", accent: "#fff1d4" },
  hedgehog: { label: "Maple Hedgehog", short: "Hedgehog", fill: "#bd8f76",
    body: "M6 36 11 28 9 20 18 20 20 11 28 15 33 7 39 15 48 10 50 22 58 22 55 33 60 39Q55 54 34 56Q10 55 6 36Z",
    detail: "M10 42Q13 26 31 23Q49 25 54 42Q51 53 32 53Q14 53 10 42Z", accent: "#ffe1b6", eyes: [22, 42, 36] },
  chick: { label: "Dandelion Chick", short: "Chick", fill: "#f9d66f",
    body: "M10 31Q11 20 24 16L23 8 31 13 37 5 39 16Q54 20 56 34Q59 55 32 56Q4 54 10 31Z",
    detail: "M25 39Q32 34 39 39L32 45Z", accent: "#ef9f52" },
  bee: { label: "Honeybee", short: "Bee", fill: "#f5ca64",
    body: "M17 23Q7 23 7 14Q9 5 20 12L29 22H35L44 12Q55 5 57 14Q57 23 47 23Q57 30 54 40Q52 49 38 52L32 58 26 52Q12 49 10 40Q7 30 17 23Z",
    detail: "M8 15Q10 7 19 13L27 22 17 23Q9 21 8 15ZM56 15Q54 7 45 13L37 22 47 23Q55 21 56 15ZM14 44Q31 51 50 44L45 50Q32 55 19 50Z", accent: "#ffeac0", eyes: [22,42,34] },
  mushroom: { label: "Button Mushroom", short: "Mushroom", fill: "#ee9995",
    body: "M6 33Q6 10 32 7Q58 10 58 33Q55 42 43 40L44 49Q43 56 32 57Q21 56 20 49L21 40Q9 42 6 33Z",
    detail: "M21 37Q32 41 43 37L44 49Q41 56 32 56Q23 56 20 49ZM16 20A4 4 0 1 0 24 20A4 4 0 1 0 16 20ZM30 14A4 4 0 1 0 38 14A4 4 0 1 0 30 14ZM42 23A4 4 0 1 0 50 23A4 4 0 1 0 42 23Z", accent: "#fff1d6", eyes: [26,38,45] },
  teacup: { label: "Sunday Tea", short: "Tea", fill: "#b8cde4",
    body: "M9 20Q8 15 14 15H47V19Q59 17 59 30Q59 43 46 44Q41 53 29 55Q12 55 9 39Z",
    detail: "M47 24Q54 21 54 30Q55 37 48 39Z M12 20Q28 25 46 20L45 29Q28 33 12 29Z", accent: "#f3e2c9", eyes: [21,37,36] },
  cactus: { label: "Pocket Cactus", short: "Cactus", fill: "#a9c890",
    body: "M18 41 17 33Q6 33 7 22Q8 16 14 17L17 24V15Q17 6 28 6Q39 6 39 15V21L44 17Q51 15 54 22Q56 32 44 34L43 41H50L46 56H16L12 41Z",
    detail: "M13 42H49L45 55H17Z", accent: "#e4aa8e", eyes: [24,35,26] },
  moon: { label: "Sleepy Moon", short: "Moon", fill: "#f4d17d",
    body: "M49 9Q34 17 38 31Q42 44 57 42Q50 58 32 57Q7 55 7 33Q7 10 30 7Q40 5 49 9Z",
    detail: "M11 37Q15 51 34 53Q44 54 51 46Q45 55 32 56Q13 54 11 37Z", accent: "#fff1bc", eyes: [18,30,31] },
  toast: { label: "Buttered Toast", short: "Toast", fill: "#e4a66e",
    body: "M11 26Q4 22 6 15Q8 6 32 6Q56 6 58 15Q60 22 53 26V51Q53 57 46 57H18Q11 57 11 51Z",
    detail: "M15 26Q8 22 10 17Q12 10 32 10Q52 10 54 17Q56 22 49 26V50Q49 53 44 53H20Q15 53 15 50Z", accent: "#ffe4aa" },
  cloud: { label: "Daydream Cloud", short: "Cloud", fill: "#d9d9f3",
    body: "M10 28Q6 16 19 14Q24 5 36 9Q47 10 48 22Q58 22 59 34Q60 44 49 48H16Q5 47 5 37Q5 31 10 28Z",
    detail: "M9 39Q15 44 31 44H48Q54 44 57 38Q56 46 49 47H16Q10 46 9 39Z", accent: "#f6efff" },
  strawberry: { label: "Berry Sweet", short: "Berry", fill: "#ed979c",
    body: "M9 27Q9 16 22 17L19 9 29 12 33 5 38 13 48 10 45 17Q56 18 56 29Q53 48 38 57Q32 60 26 57Q12 48 9 27Z",
    detail: "M22 17 20 10 29 13 33 7 38 14 47 11 44 18 37 23 32 18 26 23Z", accent: "#95b984", eyes: [22,43,33] },
  ...COZY_COLLECTION,
  acorn: { label: "Little Acorn", short: "Acorn", fill: "#e3b084",
    body: "M9 29Q7 16 21 12Q25 7 32 8L38 4 42 9 39 13Q55 15 55 28Q53 35 49 36Q46 49 32 58Q17 49 15 36Q10 35 9 29Z",
    detail: "M10 28Q9 16 23 13Q45 8 53 23Q56 30 50 35Q32 30 14 36Q9 34 10 28Z", accent: "#a97a62", eyes: [24,40,41] },
} as const satisfies Record<string, StickerArt>;

export type ExtraStickerName = keyof typeof EXTRA_STICKERS;

export function isExtraSticker(name: string): name is ExtraStickerName {
  return Object.hasOwn(EXTRA_STICKERS, name);
}

export function stickerArt(name: ExtraStickerName): StickerArt {
  return EXTRA_STICKERS[name];
}
