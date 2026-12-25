import type { Lang } from "@/lib/dates";

export const HOME: Record<
  Lang,
  {
    title: string;
    lead: string;
    search: string;
    searchHint: string;
    go: string;
    here: string;
    locating: string;
    denied: string;
    coming: string;
    all: string;
    nationwide: string;
    nearby: (places: string) => string;
    noneNearby: string;
    failed: string;
    calendar: (month: number) => string;
    wholeCalendar: string;
    areas: string;
    allAreas: string;
    states: string;
    about: string;
    app: string;
    appMore: string;
    empty: string;
  }
> = {
  ja: {
    title: "近くの祭りと花火が見つかる",
    lead: "近所の秋祭りから全国の花火大会まで。その日付がどのくらい確かかも、あわせて分かります。",
    search: "祭りや市区町村で探す",
    searchHint: "市区町村・祭り",
    go: "探す",
    here: "現在地",
    locating: "確認中",
    denied: "現在地を使えませんでした。市区町村の名前で探せます。",
    coming: "これからの予定",
    all: "一覧を見る",
    nationwide: "掲載中の地域の予定",
    nearby: (places) => `おすすめ順・${places}`,
    noneNearby: "設定した場所の近くには、まだ掲載中の予定がありません。掲載中の地域の予定を表示しています。",
    failed: "近くの予定を読み込めませんでした。掲載中の地域の予定を表示しています。",
    calendar: (month) => `${month}月のカレンダー`,
    wholeCalendar: "大きく見る",
    areas: "地域から探す",
    allAreas: "47都道府県を見る",
    states: "日付には、どのくらい確かかを必ず表示します。",
    about: "データについて",
    app: "iPhoneアプリは準備中です",
    appMore: "アプリについて",
    empty: "これからの予定はまだ掲載していません。",
  },
  en: {
    title: "Find matsuri and fireworks near you",
    lead: "From the shrine festival down the road to the big summer fireworks, with how sure each date is.",
    search: "Search a festival or city",
    searchHint: "City or festival",
    go: "Search",
    here: "Near me",
    locating: "Checking",
    denied: "We could not use your location. You can search by city instead.",
    coming: "Coming up",
    all: "See the list",
    nationwide: "In the areas covered so far",
    nearby: (places) => `Best matches · ${places}`,
    noneNearby: "Nothing is listed near your places yet. These are from the areas covered so far.",
    failed: "Events near you could not be loaded. These are from the areas covered so far.",
    calendar: (month) =>
      `${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][month - 1]} calendar`,
    wholeCalendar: "Full calendar",
    areas: "Browse by area",
    allAreas: "All 47 prefectures",
    states: "Every date says how sure it is.",
    about: "About the data",
    app: "The iPhone app is on its way",
    appMore: "About the app",
    empty: "No upcoming events are listed yet.",
  },
};
