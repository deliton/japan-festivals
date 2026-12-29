import list from "../../../data/prefectures.json";

export interface Prefecture {
  code: string;
  name_ja: string;
  name_en: string;
}

export interface Region {
  code: string;
  name_ja: string;
  name_en: string;
  path: string;
  prefectures: readonly Prefecture[];
}

const NAMES = [
  { code: "hokkaido", name_ja: "北海道", name_en: "Hokkaido" },
  { code: "tohoku", name_ja: "東北", name_en: "Tohoku" },
  { code: "kanto", name_ja: "関東", name_en: "Kanto" },
  { code: "chubu", name_ja: "中部", name_en: "Chubu" },
  { code: "kansai", name_ja: "関西", name_en: "Kansai" },
  { code: "chugoku", name_ja: "中国地方", name_en: "Chugoku" },
  { code: "shikoku", name_ja: "四国", name_en: "Shikoku" },
  { code: "kyushu", name_ja: "九州・沖縄", name_en: "Kyushu and Okinawa" },
];

export const PREFECTURES: readonly Prefecture[] = list;

export const REGIONS: readonly Region[] = NAMES.map((names) => ({
  ...names,
  path: `/areas/${names.code}`,
  prefectures: list.filter(({ region }) => region === names.code),
}));
