import type { Lang } from "@/lib/dates";
import type { Period } from "./period";

export const MAP = {
  ja: {
    title: "地図で探す",
    pageTitle: "祭りと花火の地図",
    description:
      "掲載中の祭りと花火を地図と一覧で探せます。今週末、今月、すべての期間から選べて、日程が確定か見込みかも分かります。",
    period: "期間",
    periods: { weekend: "今週末", month: "今月", all: "すべて" } satisfies Record<Period, string>,
    type: "種類",
    results: "結果",
    listOf: { weekend: "今週末の予定", month: "今月の予定", all: "これからの予定" } satisfies Record<Period, string>,
    inView: "この範囲の予定",
    count: (count: number) => `${count.toLocaleString("ja")}件`,
    nothing: {
      weekend: "今週末の予定はまだ掲載していません。",
      month: "今月の予定はまだ掲載していません。",
      all: "これからの予定はまだ掲載していません。",
    } satisfies Record<Period, string>,
    everything: "すべての期間を見る",
    nothingInView: "この範囲にはありません",
    widen: "地図を広げる",
    more: (count: number) => `ほかの${count.toLocaleString("ja")}件を一覧で見る`,
    unmapped: (count: number) => `場所がまだ分からない${count.toLocaleString("ja")}件は、地図に出ません。`,
    approximate: "位置はおおよそ",
    onMap: (name: string) => `${name}を地図で見る`,
    skip: "地図をとばして一覧へ",
    label: "地図。矢印キーで移動、プラスとマイナスで拡大縮小",
    zoomIn: "拡大",
    zoomOut: "縮小",
    here: "現在地",
    locating: "現在地を確認中…",
    denied: "現在地を使えませんでした。",
    chosen: "選んだ予定",
    together: (count: number) => `この場所の予定 ${count.toLocaleString("ja")}件`,
    close: "閉じる",
    loading: "地図を読み込んでいます。一覧は使えます。",
    failed: "地図を表示できませんでした。予定は一覧で見られます。",
    retry: "もう一度読み込む",
    credit: "地図データの出典",
  },
  en: {
    title: "Search the map",
    pageTitle: "Map of matsuri and fireworks",
    description:
      "See the listed matsuri and fireworks on a map and in a list. Choose this weekend, this month or all dates, and check how sure each date is.",
    period: "Dates",
    periods: { weekend: "This weekend", month: "This month", all: "All" } satisfies Record<Period, string>,
    type: "Type",
    results: "Results",
    listOf: { weekend: "This weekend", month: "This month", all: "Coming up" } satisfies Record<Period, string>,
    inView: "In this area",
    count: (count: number) => (count === 1 ? "1 event" : `${count.toLocaleString("en")} events`),
    nothing: {
      weekend: "Nothing is listed for this weekend yet.",
      month: "Nothing is listed for this month yet.",
      all: "No upcoming events are listed yet.",
    } satisfies Record<Period, string>,
    everything: "See all dates",
    nothingInView: "Nothing in this area",
    widen: "Zoom out",
    more: (count: number) => `See ${count.toLocaleString("en")} more in the list`,
    unmapped: (count: number) =>
      count === 1
        ? "1 event is not on the map because we do not know its place yet."
        : `${count.toLocaleString("en")} events are not on the map because we do not know their place yet.`,
    approximate: "Approximate location",
    onMap: (name: string) => `Show ${name} on the map`,
    skip: "Skip the map and go to the list",
    label: "Map. Move with the arrow keys, zoom with plus and minus",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    here: "Current location",
    locating: "Checking your location…",
    denied: "We could not use your location.",
    chosen: "Selected event",
    together: (count: number) => `${count.toLocaleString("en")} events at this place`,
    close: "Close",
    loading: "The map is loading. You can use the list.",
    failed: "The map could not be loaded. The festivals are in the list.",
    retry: "Try again",
    credit: "Map data credits",
  },
} satisfies Record<Lang, unknown>;

export const MARKERS = {
  ja: {
    comma: "、",
    cluster: (total: string, matsuri: string, fireworks: string) =>
      `${total}件のまとまり。祭り${matsuri}、花火${fireworks}`,
    together: (total: string) => `同じ場所の予定${total}件`,
    platinum: "プラチナ",
    unconfirmed: "日程は未確定",
    approximate: "位置はおおよそ",
  },
  en: {
    comma: ", ",
    cluster: (total: string, matsuri: string, fireworks: string) =>
      `Cluster of ${total} events, ${matsuri} matsuri and ${fireworks} fireworks`,
    together: (total: string) => `${total} events at the same place`,
    platinum: "Platinum",
    unconfirmed: "date not confirmed",
    approximate: "approximate location",
  },
} satisfies Record<Lang, unknown>;
