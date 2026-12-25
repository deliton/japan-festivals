import type { Lang } from "@/lib/dates";

export const PLACES: Record<
  Lang,
  {
    title: string;
    close: string;
    slots: readonly [string, string, string];
    hint: string;
    locate: string;
    locating: string;
    here: string;
    clear: string;
    saved: string;
    unknown: string;
    denied: string;
    failed: string;
  }
> = {
  ja: {
    title: "マイ場所",
    close: "閉じる",
    slots: ["自宅", "場所2", "場所3"],
    hint: "市区町村",
    locate: "現在地を使う",
    locating: "確認中…",
    here: "現在地",
    clear: "消す",
    saved: "場所はこのブラウザに保存されます。近い順に並べるときだけ、約1kmに丸めた位置をサイトに送ります。",
    unknown: "候補から市区町村を選んでください。",
    denied: "現在地を使えませんでした。市区町村で選べます。",
    failed: "市区町村の一覧を読み込めませんでした。",
  },
  en: {
    title: "My places",
    close: "Close",
    slots: ["Home", "Place 2", "Place 3"],
    hint: "City or town",
    locate: "Use current location",
    locating: "Checking…",
    here: "Current location",
    clear: "Clear",
    saved:
      "Your places are saved in this browser. Only to sort by distance, the site receives them rounded to about 1 km.",
    unknown: "Choose a city or town from the suggestions.",
    denied: "We could not use your location. You can choose a city instead.",
    failed: "The list of cities could not be loaded.",
  },
};
