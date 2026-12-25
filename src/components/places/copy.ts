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
    visiting: string;
    stop: string;
    saved: string;
    unclear: string;
    uncovered: string;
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
    visiting: "マイ場所のかわりに、現在地を使っています。",
    stop: "現在地をやめる",
    saved:
      "場所はこのブラウザに保存されます。近くの予定を出すため、トップページを開くたびに、約1kmに丸めた位置をサイトに送ります。一覧とカレンダーへのリンクにも、この位置が入ります。",
    unclear: "候補から市区町村を選んでください。",
    uncovered: "この市区町村には、まだ対応していません。「現在地を使う」は使えます。",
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
    visiting: "Using your current location instead of your places.",
    stop: "Stop using it",
    saved:
      "Your places are saved in this browser. To show what is near, the home page sends them to the site on every visit, rounded to about 1 km, and the links to the list and the calendar carry them.",
    unclear: "Choose a city or town from the suggestions.",
    uncovered: "This town is not covered yet. “Use current location” works.",
    denied: "We could not use your location. You can choose a city instead.",
    failed: "The list of cities could not be loaded.",
  },
};
