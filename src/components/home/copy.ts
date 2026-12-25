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
    nationwide: "掲載中の地域の予定です。「現在地」を押すと、近くの予定に変わります。",
    nearby: (places) => `${places}の近くの予定`,
    noneNearby: "設定した場所の近くには、まだ掲載中の予定がありません。掲載中の地域の予定を表示しています。",
    failed: "近くの予定を読み込めませんでした。掲載中の地域の予定を表示しています。",
    year: "写真でたどる、一年の祭り",
    wholeCalendar: "カレンダーで見る",
    calendar: (month) => `${month}月は、この日がにぎやか`,
    largeCalendar: "大きく見る",
    areas: "地域から探す",
    allAreas: "47都道府県を見る",
    growing: "大阪府と神戸・明石から始めて、地域を少しずつ増やしています。",
    sure: "その日付、どのくらい確か？",
    about: "日付の調べ方",
    app: "iPhoneアプリは準備中です",
    appMore: "アプリについて",
    appTitle: "祭りを、ポケットに。",
    appText:
      "家のまわりの祭りを、カレンダーと地図で見わたせるiPhoneアプリを準備しています。日付と場所は、圏外でも確かめられます。",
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
    nationwide: "In the areas covered so far. Press “Near me” to see what is close to you.",
    nearby: (places) => `Near ${places}`,
    noneNearby: "Nothing is listed near your places yet. These are from the areas covered so far.",
    failed: "Events near you could not be loaded. These are from the areas covered so far.",
    year: "A year of festivals in photos",
    wholeCalendar: "Open the calendar",
    calendar: (month) => `The busy days of ${MONTHS_EN[month - 1]}`,
    largeCalendar: "Full calendar",
    areas: "Browse by area",
    allAreas: "All 47 prefectures",
    growing: "We started with Osaka Prefecture, Kobe and Akashi, and are adding areas little by little.",
    sure: "How sure is that date?",
    about: "How we check dates",
    app: "The iPhone app is on its way",
    appMore: "About the app",
    appTitle: "Festivals in your pocket.",
    appText:
      "We are making an iPhone app that shows the festivals around your home on a calendar and a map. Dates and places are there even with no signal.",
    empty: "No upcoming events are listed yet.",
  },
};
