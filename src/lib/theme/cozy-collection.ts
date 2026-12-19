
import type { StickerArt } from "./extra-stickers";

type Shape = Pick<StickerArt, "body" | "detail" | "eyes"> & { title: string };
const shapes = {
  otter: { title: "Otter", body: "M13 23Q5 20 9 13Q14 7 22 13Q32 9 42 13Q50 7 55 13Q59 20 51 23Q58 32 53 45Q47 54 32 56Q17 54 11 45Q6 32 13 23Z", detail: "M14 40Q18 33 26 36L32 39 38 36Q46 33 50 40Q49 50 32 53Q15 50 14 40Z" },
  capybara: { title: "Capybara", body: "M10 27V17Q11 10 18 11Q24 11 25 17H40Q41 10 48 11Q55 12 55 20V28Q60 35 54 46Q50 54 34 54H20Q7 54 7 42Z", detail: "M12 41Q12 35 23 35H44Q51 35 51 43Q50 50 39 50H23Q12 50 12 41Z" },
  seal: { title: "Seal", body: "M9 45Q4 43 8 36L16 33Q15 12 32 9Q49 12 48 33L56 36Q60 43 55 45L48 44Q44 55 32 56Q20 55 16 44Z", detail: "M19 42Q18 34 32 34Q46 34 45 42Q43 51 32 53Q21 51 19 42Z" },
  alpaca: { title: "Alpaca", body: "M14 27Q6 13 11 7Q17 4 23 19Q30 10 34 16Q40 12 42 19Q47 4 53 7Q58 13 50 27Q55 38 49 49Q44 56 32 56Q20 56 15 49Q9 38 14 27Z", detail: "M21 42Q22 35 32 35Q42 35 43 42Q42 50 32 51Q22 50 21 42Z" },
  koala: { title: "Koala", body: "M11 30Q2 26 5 16Q9 5 21 12L25 16Q32 13 39 16L43 12Q55 5 59 16Q62 26 53 30Q56 51 32 55Q8 51 11 30Z", detail: "M7 19Q9 11 17 14L22 19 16 27Q8 27 7 19ZM57 19Q55 11 47 14L42 19 48 27Q56 27 57 19Z M27 31Q27 26 32 26Q37 26 37 31V35Q37 39 32 39Q27 39 27 35Z" },
  raccoon: { title: "Raccoon", body: "M10 25 8 9 22 15Q32 12 42 15L56 9 54 25Q59 35 53 43Q47 50 32 55Q17 50 11 43Q5 35 10 25Z", detail: "M11 27Q25 23 31 34Q24 44 13 39ZM53 27Q39 23 33 34Q40 44 51 39Z" },
  doughnut: { title: "Doughnut", body: "M32 7A25 25 0 1 1 32 57A25 25 0 1 1 32 7Z", detail: "M11 26Q14 11 32 10Q50 11 53 26Q50 32 45 26Q39 32 35 27Q31 32 25 27Q20 33 16 27Q13 30 11 26Z M27 20A5 5 0 1 0 37 20A5 5 0 1 0 27 20Z", eyes: [22,42,36] },
  cupcake: { title: "Cupcake", body: "M13 34Q5 32 8 23Q10 17 20 16Q18 10 28 9Q30 4 35 6Q41 6 42 13Q54 14 56 23Q60 32 51 34L46 55H18Z", detail: "M10 27Q18 31 23 25Q30 32 35 25Q42 32 47 26L54 29 50 35H14Z", eyes: [24,40,40] },
  croissant: { title: "Croissant", body: "M5 46Q7 28 18 19Q24 10 32 12Q40 10 46 19Q57 28 59 46Q56 56 49 50L43 42Q32 48 21 42L15 50Q8 56 5 46Z", detail: "M16 25 21 20 26 31 23 42 19 41 22 32ZM48 25 43 20 38 31 41 42 45 41 42 32Z", eyes: [25,39,30] },
  bao: { title: "Bao", body: "M7 40Q6 28 19 23Q18 15 26 15Q31 8 38 13L40 18Q56 23 58 37Q61 54 33 56Q8 56 7 40Z", detail: "M21 26 28 17 30 18 26 28ZM32 26 34 15 37 16 36 27ZM39 27 42 20 46 22 43 28Z", eyes: [22,42,37] },
  mochi: { title: "Mochi", body: "M8 38Q9 18 22 13Q33 9 45 15Q57 23 57 41Q56 54 32 55Q8 54 8 38Z", detail: "M15 28Q18 16 34 15L32 19Q21 20 18 28Z", eyes: [22,42,35] },
  cocoa: { title: "Cocoa", body: "M10 19Q8 15 14 15H46V20Q58 18 58 29Q58 39 47 42V47Q45 55 32 55H23Q12 55 12 45Z", detail: "M14 20Q30 26 46 20L45 27Q29 32 14 27Z M47 25Q54 23 54 29Q54 35 48 37Z", eyes: [22,37,36] },
  book: { title: "Book", body: "M8 13Q19 8 32 17Q44 8 56 13V51Q43 47 32 55Q20 47 8 51Z", detail: "M29 17H35V52L32 55 29 53Z M12 18Q18 17 25 21V24Q18 21 12 22ZM39 21Q46 17 52 18V22Q46 21 39 24Z" },
  lantern: { title: "Lantern", body: "M21 15Q20 6 32 5Q44 6 43 15L47 19V27L52 33V53H12V33L17 27V19Z", detail: "M22 24H42L47 32V48H17V32Z M24 13H40Q38 8 32 8Q26 8 24 13Z", eyes: [23,41,35] },
  camera: { title: "Camera", body: "M9 17H20L24 11H40L44 17H54Q58 17 58 22V48Q58 53 53 53H11Q6 53 6 48V22Q6 17 9 17Z", detail: "M32 22A13 13 0 1 1 32 48A13 13 0 1 1 32 22Z M11 22H16V26H11Z", eyes: [25,39,32] },
  envelope: { title: "Letter", body: "M7 20Q7 15 12 15H52Q57 15 57 20V48Q57 53 52 53H12Q7 53 7 48Z", detail: "M9 19 32 36 55 19V25L32 42 9 25Z", eyes: [22,42,38] },
  wateringcan: { title: "Watering Can", body: "M21 23V15H40V23L44 25Q56 20 59 30Q61 41 47 46Q43 54 31 54Q16 54 14 45L5 29 10 24 19 35Z", detail: "M44 30Q51 25 55 30Q57 35 47 40Z M24 18H38V22H24Z", eyes: [24,39,37] },
  kettle: { title: "Kettle", body: "M17 29Q15 18 24 15V12Q24 7 32 7Q40 7 40 12V15Q47 17 48 25Q57 24 58 31Q60 42 48 46Q44 54 32 54Q17 54 14 43L5 30 11 24Z", detail: "M46 29Q54 27 55 32Q55 37 49 40Z M20 24Q31 20 44 24L45 27Q32 24 19 28Z", eyes: [24,40,36] },
} as const satisfies Record<string, Shape>;

const looks = {
  sunny: { title: "Sunny", fill: "#f7d280", accent: "#ffefd0", motif: "sun" },
  rosy: { title: "Rosy", fill: "#eeaab9", accent: "#ffe1e8", motif: "heart" },
  minty: { title: "Minty", fill: "#a6cfba", accent: "#e3f4d1", motif: "leaf" },
  twilight: { title: "Twilight", fill: "#a9a7d8", accent: "#e8defb", motif: "moon" },
} as const;

type ShapeName = keyof typeof shapes;
type LookName = keyof typeof looks;
type CollectionName = `${LookName}-${ShapeName}`;
const shapeNames = Object.keys(shapes) as ShapeName[];
const lookNames = Object.keys(looks) as LookName[];

export const COZY_COLLECTION = Object.fromEntries(shapeNames.flatMap((shapeName) => {
  const { title, ...art } = shapes[shapeName];
  return lookNames.map((lookName) => {
    const { title: adjective, ...look } = looks[lookName];
    return [`${lookName}-${shapeName}`, { ...art, ...look, label: `${adjective} ${title}`, short: `${adjective} ${title}` }];
  });
})) as Record<CollectionName, StickerArt>;
