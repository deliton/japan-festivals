import type { Lang } from "@/lib/dates";

export const SHARE: Record<Lang, { photo: string; site: string; area: string }> = {
  ja: {
    photo: "写真：",
    site: "いつ、どこであるかを、日付の確かさといっしょに探せます。",
    area: "1年の予定を、日付の確かさとあわせて見られます。",
  },
  en: {
    photo: "Photo: ",
    site: "Find the day and the place, and see how certain each date is.",
    area: "The whole year, with how certain each date is.",
  },
};
