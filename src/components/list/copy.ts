import type { Lang } from "@/lib/dates";
import type { Scale } from "@/lib/types";
import type { Name, Sort } from "./address";
import type { When } from "./when";

interface Words {
  title: string;
  description: (count: number) => string;
  search: string;
  searchHint: string;
  go: string;
  filters: string;
  close: string;
  edit: string;
  editLabel: string;
  quick: string;
  weekend: string;
  nearby: string;
  platinum: string;
  type: string;
  when: string;
  whens: Record<When, string>;
  from: string;
  to: string;
  where: string;
  setPlace: (slot: string) => string;
  place: (number: number) => string;
  radius: string;
  anyDistance: string;
  within: (km: number) => string;
  area: string;
  everywhere: string;
  whole: (prefecture: string) => string;
  uncovered: string;
  scale: string;
  scales: Record<Scale, string>;
  platinumOnly: string;
  state: string;
  uncertain: string;
  show: (count: number) => string;
  showAny: string;
  loading: string;
  sort: string;
  sorts: Record<Sort, string>;
  fromDay: (day: string) => string;
  toDay: (day: string) => string;
  quoted: (query: string) => string;
  noPlaces: string;
  addPlaces: string;
  origins: (names: string) => string;
  preferPlaces: string;
  changePlaces: string;
  updatePlaces: string;
  ignored: (names: string) => string;
  names: Record<Name, string>;
  folded: (day: string, count: number) => string;
  more: string;
  next: string;
  start: string;
  none: string;
  noneFor: (conditions: string) => string;
  noneYet: string;
  covered: (areas: string) => string;
  cities: (count: number) => string;
  widenMonth: string;
  widenDates: string;
  widenWithout: (condition: string) => string;
  all: string;
  failed: string;
  failedHint: string;
  retry: string;
}

export const LIST: Record<Lang, Words> = {
  ja: {
    title: "祭りと花火の一覧",
    description: (count) =>
      `これからの祭りと花火${count.toLocaleString("ja")}件の一覧。日付・地域・種類・近さで絞り込めて、日程がどのくらい確かかも一件ごとに分かります。`,
    search: "祭り・市区町村を検索",
    searchHint: "祭り・市区町村",
    go: "探す",
    filters: "絞り込み",
    close: "閉じる",
    edit: "編集",
    editLabel: "絞り込みを編集",
    quick: "よく使う条件",
    weekend: "今週末",
    nearby: "近く",
    platinum: "プラチナ",
    type: "種類",
    when: "いつ",
    whens: { any: "これからすべて", today: "今日", weekend: "今週末", month: "今月", dates: "日付を選ぶ" },
    from: "開始日",
    to: "終了日",
    where: "どこ",
    setPlace: (slot) => `${slot}を設定`,
    place: (number) => `場所${number}`,
    radius: "各場所からの距離",
    anyDistance: "制限なし",
    within: (km) => `${km}km以内`,
    area: "地域",
    everywhere: "全国",
    whole: (prefecture) => `${prefecture}すべて`,
    uncovered: "まだ掲載のない地域",
    scale: "規模",
    scales: { neighbourhood: "地域の小さな祭り", regional: "地域の行事", national: "全国的な行事" },
    platinumOnly: "プラチナだけ",
    state: "日程の状態",
    uncertain: "日程が未確認のものも表示",
    show: (count) => `${count.toLocaleString("ja")}件を表示`,
    showAny: "この条件で表示",
    loading: "読み込み中",
    sort: "並べ替え",
    sorts: { best: "おすすめ順", date: "日付順", distance: "近い順" },
    fromDay: (day) => `${day}から`,
    toDay: (day) => `${day}まで`,
    quoted: (query) => `「${query}」`,
    noPlaces: "場所が未設定なので、掲載中の地域全体の予定を表示しています。",
    addPlaces: "場所を設定する",
    origins: (names) => `探すときの基準：${names}`,
    preferPlaces: "この場所の近くを優先",
    changePlaces: "場所を変更",
    updatePlaces: "マイ場所に切り替え",
    ignored: (names) => `読み取れない値があったため、次の条件は使っていません：${names}`,
    names: {
      q: "検索語",
      when: "いつ",
      from: "開始日",
      to: "終了日",
      type: "種類",
      scale: "規模",
      platinum: "プラチナ",
      state: "日程の状態",
      undated: "日にち未定",
      prefecture: "都道府県",
      city: "市区町村",
      near: "場所",
      radius_km: "距離",
      sort: "並べ替え",
      offset: "表示位置",
      page: "ページ",
    },
    folded: (day, count) => `${day} ほか${count}件`,
    more: "もっと見る",
    next: "続きを見る",
    start: "最初から見る",
    none: "この条件の予定はありません",
    noneFor: (conditions) => `${conditions}の条件では、掲載中の地域に予定が見つかりませんでした。`,
    noneYet: "これからの予定はまだ掲載していません。",
    covered: (areas) => `いま掲載しているのは${areas}です。ほかの地域はまだ掲載していません。`,
    cities: (count) => `${count}市区町村`,
    widenMonth: "期間を「今月」に広げる",
    widenDates: "日付を決めずに探す",
    widenWithout: (condition) => `${condition}を外す`,
    all: "すべての予定を見る",
    failed: "一覧を読み込めませんでした",
    failedHint: "接続を確認して、もう一度お試しください。",
    retry: "もう一度読み込む",
  },
  en: {
    title: "Matsuri and fireworks",
    description: (count) =>
      `${count.toLocaleString("en")} upcoming matsuri and fireworks in Japan. Filter by date, area, type and distance, and see how sure each date is.`,
    search: "Search a festival or city",
    searchHint: "Festival or city",
    go: "Search",
    filters: "Filters",
    close: "Close",
    edit: "Edit",
    editLabel: "Edit the filters",
    quick: "Quick filters",
    weekend: "This weekend",
    nearby: "Near me",
    platinum: "Platinum",
    type: "Type",
    when: "When",
    whens: {
      any: "Any time from today",
      today: "Today",
      weekend: "This weekend",
      month: "This month",
      dates: "Choose dates",
    },
    from: "First day",
    to: "Last day",
    where: "Where",
    setPlace: (slot) => `Set ${slot.toLowerCase()}`,
    place: (number) => `Place ${number}`,
    radius: "Distance from each place",
    anyDistance: "Any distance",
    within: (km) => `Within ${km} km`,
    area: "Area",
    everywhere: "All Japan",
    whole: (prefecture) => `All of ${prefecture}`,
    uncovered: "An area not covered yet",
    scale: "Scale",
    scales: { neighbourhood: "Neighbourhood", regional: "Regional", national: "National" },
    platinumOnly: "Platinum only",
    state: "Date status",
    uncertain: "Include unconfirmed dates",
    show: (count) => (count === 1 ? "Show 1 event" : `Show ${count.toLocaleString("en")} events`),
    showAny: "Show results",
    loading: "Loading",
    sort: "Sort",
    sorts: { best: "Best match", date: "By date", distance: "By distance" },
    fromDay: (day) => `From ${day}`,
    toDay: (day) => `Until ${day}`,
    quoted: (query) => `“${query}”`,
    noPlaces: "No places are set, so this shows every area covered so far.",
    addPlaces: "Set a place",
    origins: (names) => `Searching from: ${names}`,
    preferPlaces: "Put these places first",
    changePlaces: "Change places",
    updatePlaces: "Use my places",
    ignored: (names) => `Some values could not be read, so these filters are not used: ${names}`,
    names: {
      q: "search words",
      when: "when",
      from: "first day",
      to: "last day",
      type: "type",
      scale: "scale",
      platinum: "Platinum",
      state: "date status",
      undated: "day not set",
      prefecture: "prefecture",
      city: "city",
      near: "places",
      radius_km: "distance",
      sort: "sort",
      offset: "position",
      page: "page",
    },
    folded: (day, count) => `${day}: ${count} more`,
    more: "Show more",
    next: "Keep going",
    start: "Back to the start",
    none: "Nothing matches these filters",
    noneFor: (conditions) => `Nothing was found in the areas covered so far for: ${conditions}.`,
    noneYet: "No upcoming events are listed yet.",
    covered: (areas) => `Covered so far: ${areas}. Other areas are not listed yet.`,
    cities: (count) => `${count} cities and towns`,
    widenMonth: "Look at the whole month",
    widenDates: "Look at any date",
    widenWithout: (condition) => `Remove ${condition}`,
    all: "See all events",
    failed: "The list could not be loaded",
    failedHint: "Check your connection and try again.",
    retry: "Try again",
  },
};
