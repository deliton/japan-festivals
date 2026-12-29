import type { Lang } from "@/lib/dates";

export const SHARE: Record<Lang, { photo: string; site: string; area: string; app: string }> = {
  ja: {
    photo: "写真：",
    site: "いつ、どこであるかを、日付の確かさといっしょに探せます。",
    area: "1年の予定を、日付の確かさとあわせて見られます。",
    app: "祭りと花火のアプリ。iPhone版もAndroid版も近日公開。",
  },
  en: {
    photo: "Photo: ",
    site: "Find the day and the place, and see how certain each date is.",
    area: "The whole year, with how certain each date is.",
    app: "The matsuri and fireworks app. Coming soon to iPhone and Android.",
  },
};
