export interface PhotoFile {
  event: number;
  file: string;
}

interface Shot extends PhotoFile {
  wide: string;
  tall: string;
}

export const commons = (file: string): string =>
  `https://commons.wikimedia.org/wiki/File:${encodeURI(file.replaceAll(" ", "_")).replaceAll("'", "%27")}`;

export const SHOTS = {
  horikawa: {
    event: 271270051,
    file: "Horikawaebisu-jinja Osaka Japan01-r.jpg",
    wide: "50% 12%",
    tall: "47% 30%",
  },
  imamiya: {
    event: 271110001,
    file: "Imamiya Ebisu Festival, Osaka Prefecture; January 2013 (01).jpg",
    wide: "50% 24%",
    tall: "26% 40%",
  },
  nankinmachi: {
    event: 1048,
    file: "140202 Chinese New Year 2014 Kobe Chinatown Japan01s.jpg",
    wide: "50% 34%",
    tall: "50% 30%",
  },
  planting: {
    event: 271200004,
    file: "Japan, Osaka, Ō-taue Matsuri (Rice planting festival) 1.jpg",
    wide: "50% 22%",
    tall: "72% 40%",
  },
  hirano: { event: 271260001, file: "平野郷夏祭り野堂東組宮入り.jpg", wide: "50% 34%", tall: "50% 60%" },
  boats: {
    event: 271270001,
    file: "120725 Osaka Tenjinmatsuri Japan08bs.jpg",
    wide: "50% 78%",
    tall: "60% 70%",
  },
  sumiyoshi: {
    event: 271200001,
    file: "Sumiyoshi Matsuri (01) IMG 3118 20140801.JPG",
    wide: "50% 55%",
    tall: "55% 50%",
  },
  castle: { event: 272020001, file: "岸和田城とだんじり祭り.jpg", wide: "50% 30%", tall: "16% 50%" },
  kishiwada: {
    event: 272020001,
    file: "Kishiwada-Danjiri-Matsuri in the night Osaka Japan.jpg",
    wide: "50% 42%",
    tall: "30% 45%",
  },
  sakai: { event: 271410006, file: "大阪 堺 西湊 ふとん太鼓2.jpg", wide: "50% 40%", tall: "55% 45%" },
  yodogawa: {
    event: 271270064,
    file: "1 Chome Shinkitano, Yodogawa-ku, Ōsaka-shi, Ōsaka-fu 532-0025, Japan - panoramio - jetsun (32).jpg",
    wide: "12% 12%",
    tall: "57% 20%",
  },
  rinku: { event: 272130012, file: "25 2021花火.jpg", wide: "50% 22%", tall: "38% 50%" },
  tsukuno: {
    event: 271440002,
    file: "2022 Miyayama'ｓ Danjiri at Tsukuno Danjiri Festival in Tsukuno Area 002.jpg",
    wide: "50% 30%",
    tall: "42% 40%",
  },
  mozu: { event: 271460001, file: "Nakamozu-cho Futon-Daiko Festival 001.jpg", wide: "50% 40%", tall: "50% 40%" },
  otori: { event: 271440001, file: "2022 Danjiri Festival at Otori Shrine 001.jpg", wide: "50% 40%", tall: "38% 40%" },
} satisfies Record<string, Shot>;

export type ShotName = keyof typeof SHOTS;

export const pageOf = (name: ShotName): string => commons(SHOTS[name].file);
