import { type Lang, MONTHS_EN } from "@/lib/dates";

interface HomeCopy {
  title: string;
  headline: readonly [string, string];
  lead: string;
  matsuri: string;
  fireworks: string;
  photo: string;
  pause: string;
  play: string;
  choose: string;
  search: string;
  searchHint: string;
  here: string;
  locating: string;
  denied: string;
  coming: string;
  all: string;
  nationwide: string;
  nearby: (places: string) => string;
  noneNearby: string;
  failed: string;
  year: string;
  wholeCalendar: string;
  calendar: (month: number) => string;
  largeCalendar: string;
  areas: string;
  allAreas: string;
  growing: string;
  sure: string;
  about: string;
  app: string;
  appMore: string;
  appTitle: string;
  appText: string;
  empty: string;
}

export const HOME: Record<Lang, HomeCopy> = {
  ja: {
    title: "近くの祭りと花火が見つかる",
    headline: ["近くの祭りと花火を、", "見のがさない。"],
    lead: "近所の秋祭りから、町じゅうが見上げる花火まで。いつ、どこであるかを、日付の確かさといっしょに探せます。",
    matsuri: "祭り",
    fireworks: "花火",
    photo: "写真：",
    pause: "写真の切り替えを止める",
    play: "写真を順に切り替える",
    choose: "祭りを選ぶ",
    search: "祭りや市区町村で探す",
    searchHint: "市区町村・祭り",
    here: "現在地",
    locating: "確認中",
    denied: "現在地を使えませんでした。市区町村の名前で探せます。",
    coming: "これから行ける祭り",
    all: "一覧を見る",
    nationwide: "全国の予定です。「現在地」を押すと、近くの予定に変わります。",
    nearby: (places) => `${places}の近くの予定`,
    noneNearby: "設定した場所の近くには、まだ掲載中の予定がありません。全国の予定を表示しています。",
    failed: "近くの予定を読み込めませんでした。全国の予定を表示しています。",
    year: "写真でたどる、一年の祭り",
    wholeCalendar: "カレンダーで見る",
    calendar: (month) => `${month}月は、この日がにぎやか`,
    largeCalendar: "大きく見る",
    areas: "地域から探す",
    allAreas: "47都道府県を見る",
    growing: "47都道府県の祭りと花火を載せています。小さな祭りは、まだ載っていないことがあります。",
    sure: "その日付、どのくらい確か？",
    about: "日付の調べ方",
    app: "アプリは近日公開です",
    appMore: "アプリについて",
    appTitle: "祭りを、ポケットに。",
    appText:
      "家のまわりの祭りを、カレンダーと地図で見わたせるアプリを準備しています。iPhone版もAndroid版も近日公開。日付と場所は、圏外でも確かめられます。",
    empty: "これからの予定はまだ掲載していません。",
  },
  en: {
    title: "Find matsuri and fireworks near you",
    headline: ["Don’t miss the matsuri", "and fireworks near you."],
    lead: "From the shrine festival down the road to the fireworks a whole town looks up at: find the day and the place, and see how sure the date is.",
    matsuri: "Matsuri",
    fireworks: "Fireworks",
    photo: "Photo: ",
    pause: "Pause the slideshow",
    play: "Play the slideshow",
    choose: "Choose a festival",
    search: "Search a festival or city",
    searchHint: "City or festival",
    here: "Near me",
    locating: "Checking",
    denied: "We could not use your location. You can search by city instead.",
    coming: "Festivals coming up",
    all: "See the list",
    nationwide: "From all over Japan. Press “Near me” to see what is close to you.",
    nearby: (places) => `Near ${places}`,
    noneNearby: "Nothing is listed near your places yet. These are from all over Japan.",
    failed: "Events near you could not be loaded. These are from all over Japan.",
    year: "A year of festivals in photos",
    wholeCalendar: "Open the calendar",
    calendar: (month) => `The busy days of ${MONTHS_EN[month - 1]}`,
    largeCalendar: "Full calendar",
    areas: "Browse by area",
    allAreas: "All 47 prefectures",
    growing: "All 47 prefectures are here. Some small festivals may still be missing.",
    sure: "How sure is that date?",
    about: "How we check dates",
    app: "The app is coming soon",
    appMore: "About the app",
    appTitle: "Festivals in your pocket.",
    appText:
      "An app that shows the festivals around your home on a calendar and a map is coming soon to iPhone and Android. Dates and places are there even with no signal.",
    empty: "No upcoming events are listed yet.",
  },
};
