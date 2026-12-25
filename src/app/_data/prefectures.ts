import list from "../../../data/prefectures.json";

export interface Prefecture {
  code: string;
  name_ja: string;
  name_en: string;
}

interface Region {
  name_ja: string;
  name_en: string;
  prefectures: readonly Prefecture[];
}

const NAMES = [
  { keys: ["hokkaido", "tohoku"], name_ja: "北海道・東北", name_en: "Hokkaido and Tohoku" },
  { keys: ["kanto"], name_ja: "関東", name_en: "Kanto" },
  { keys: ["chubu"], name_ja: "中部", name_en: "Chubu" },
  { keys: ["kansai"], name_ja: "近畿", name_en: "Kinki (Kansai)" },
  { keys: ["chugoku"], name_ja: "中国", name_en: "Chugoku" },
  { keys: ["shikoku"], name_ja: "四国", name_en: "Shikoku" },
  { keys: ["kyushu"], name_ja: "九州・沖縄", name_en: "Kyushu and Okinawa" },
];

export const PREFECTURES: readonly Prefecture[] = list;

export const REGIONS: readonly Region[] = NAMES.map(({ keys, ...names }) => ({
  ...names,
  prefectures: list.filter(({ region }) => keys.includes(region)),
}));
