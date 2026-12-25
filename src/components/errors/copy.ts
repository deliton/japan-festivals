import type { Lang } from "@/lib/dates";

interface Message {
  title: string;
  text: string;
}

export const ERRORS: Record<
  Lang,
  { missing: Message; broken: Message; offline: Message; retry: string; list: string; areas: string; home: string; }
> = {
  ja: {
    missing: { title: "ページが見つかりません", text: "アドレスが変わったか、まだないページです。" },
    broken: { title: "うまく表示できませんでした", text: "少し時間をおいて、もう一度お試しください。" },
    offline: { title: "接続がありません", text: "インターネットの接続を確認してください。" },
    retry: "もう一度読み込む",
    list: "一覧を見る",
    areas: "地域から探す",
    home: "トップへ",
  },
  en: {
    missing: { title: "Page not found", text: "The address has changed, or the page does not exist yet." },
    broken: { title: "This page could not be shown", text: "Wait a moment and try again." },
    offline: { title: "You are offline", text: "Check your internet connection." },
    retry: "Try again",
    list: "See the list",
    areas: "Browse by area",
    home: "Go to the home page",
  },
};
