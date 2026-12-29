import type { Lang } from "@/lib/dates";

export const CODE_URL = "https://github.com/deliton/japan-festivals";

export const SHELL: Record<
  Lang,
  {
    skip: string;
    main: string;
    footer: string;
    home: string;
    list: string;
    map: string;
    calendar: string;
    "this-week": string;
    "this-weekend": string;
    areas: string;
    search: string;
    searchHint: string;
    places: string;
    about: string;
    sources: string;
    code: string;
    privacy: string;
    support: string;
    app: string;
  }
> = {
  ja: {
    skip: "本文へ移動",
    main: "メイン",
    footer: "フッター",
    home: "よいび トップ",
    list: "一覧",
    map: "地図",
    calendar: "カレンダー",
    "this-week": "今週の祭り",
    "this-weekend": "今週末の祭り",
    areas: "地域から探す",
    search: "祭り・市区町村を検索",
    searchHint: "祭り・市区町村",
    places: "マイ場所",
    about: "データについて",
    sources: "出典と写真",
    code: "公開コード",
    privacy: "プライバシー",
    support: "サポート",
    app: "iPhoneアプリ",
  },
  en: {
    skip: "Skip to content",
    main: "Main",
    footer: "Footer",
    home: "Yoibi home",
    list: "List",
    map: "Map",
    calendar: "Calendar",
    "this-week": "This week",
    "this-weekend": "This weekend",
    areas: "Areas",
    search: "Search a festival or city",
    searchHint: "Festival or city",
    places: "My places",
    about: "About the data",
    sources: "Sources and photos",
    code: "Public code",
    privacy: "Privacy",
    support: "Support",
    app: "iPhone app",
  },
};
