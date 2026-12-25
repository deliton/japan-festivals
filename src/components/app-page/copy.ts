import type { Lang } from "@/lib/dates";
import type { ScreenKey } from "./screens";

interface Stop {
  kanji: string;
  gloss: string | null;
  title: string;
  text: readonly string[];
}

interface Plaque {
  title: string;
  text: string;
}

interface AppCopy {
  title: string;
  description: string;
  product: string;
  headline: readonly [string, string];
  lead: string;
  status: string;
  statusMore: string;
  site: string;
  tour: string;
  plan: string;
  comingScreen: string;
  frameNote: string;
  screens: Record<ScreenKey, string>;
  near: Stop & { places: string; slots: readonly [string, string, string] };
  sure: Stop & { basis: string };
  calendar: Stop & { legend: string; fills: readonly string[]; unsure: string; dot: string };
  map: Stop & { city: string; lights: string; picked: string };
  rack: string;
  plaques: readonly Plaque[];
  now: string;
  nowText: string;
  questions: string;
  organisers: string;
}

export const APP: Record<Lang, AppCopy> = {
  ja: {
    title: "祭り・花火大会アプリ（iPhone・準備中）",
    description:
      "近くの祭りと花火大会を探せるiPhoneアプリ「よいび」を準備しています。圏外でも使え、アカウントは不要。カレンダーと地図で見られ、日程が確定か見込みかも分かります。",
    product: "祭りと花火のiPhoneアプリ「よいび」",
    headline: ["今夜、近くで", "祭りがあるかも"],
    lead: "近所の秋祭りから、全国の花火大会まで。行ける日と場所を、その日付がどのくらい確かかとあわせて見つけるアプリです。",
    status: "iPhoneアプリは準備中です",
    statusMore: "日程が確認できない祭りと同じで、ちょうちんにはまだ灯りを入れていません。",
    site: "いまはサイトで探す",
    tour: "どんなアプリ？",
    plan: "まだ作っている途中です。こういうアプリになります。",
    comingScreen: "画面は準備中",
    frameNote: "サイトの部品と実際のデータで組んだイメージです。アプリの画面写真ではありません。",
    screens: { list: "これからの予定", calendar: "カレンダー", map: "地図" },
    near: {
      kanji: "近",
      gloss: null,
      title: "家と、あと2つの場所から近い順に",
      text: [
        "登録できる場所は3つまで。自宅のほかに、職場や実家など、よく行く場所を2つ選べます。",
        "それぞれの場所からの近さや知名度、日付を合わせて、行きやすい祭りから並べます。",
      ],
      places: "この例で選んだ場所",
      slots: ["自宅", "場所2", "場所3"],
    },
    sure: {
      kanji: "確",
      gloss: null,
      title: "その日付、どのくらい確か？",
      text: [
        "町の祭りは、次の日程が発表されないまま近づくことがよくあります。",
        "だから、発表された日と、例年から見込んだ日を混ぜません。どの日付にも、確かさを表す印が付きます。",
      ],
      basis: "日付の根拠：",
    },
    calendar: {
      kanji: "暦",
      gloss: null,
      title: "祭りの多い日ほど、灯りが高くなる",
      text: ["ひと月が、ちょうちんの並ぶ壁になります。週末の予定を決める前に、にぎやかな日がひと目で分かります。"],
      legend: "ちょうちんの見かた",
      fills: ["予定なし", "1〜2件", "3〜9件", "10〜29件", "30件以上"],
      unsure: "その日はすべて日程未確認",
      dot: "日程確定が1件以上",
    },
    map: {
      kanji: "図",
      gloss: null,
      title: "知らない道の先にも、祭りがある",
      text: ["地図を動かすと、そのあたりの祭りと花火が出てきます。印を押せば、日付と場所が分かります。"],
      city: "神戸市",
      lights: "灯りは、いまデータに入っている神戸市内の会場です。おおよその位置のものもあります。",
      picked: "選んだ灯り",
    },
    rack: "気軽に使えるように",
    plaques: [
      {
        title: "圏外でも使える",
        text: "祭りのデータは、まるごとアプリの中に入ります。人混みや山の中で電波がなくても、日付と場所を確かめられます。",
      },
      { title: "登録はいらない", text: "アカウントは作りません。開いたらすぐに使えます。" },
      { title: "日本語と英語", text: "二つの言葉で使えます。祭りの名前は、英語表示でも日本語を一緒に出します。" },
      {
        title: "プラチナの印",
        text: "全国に知られた祭りと花火には、プラチナの印が付きます。遠くても、旅の目的になる行事です。",
      },
      {
        title: "無料で使える",
        text: "お金はかかりません。そのかわり、広告が少し入ります。広告のない有料版も用意します。",
      },
    ],
    now: "アプリを待つあいだも、祭りは来ます",
    nowText: "同じデータを、このサイトで見られます。掲載する地域は、いま少しずつ増やしています。",
    questions: "よくある質問",
    organisers: "神社・主催者の方へ",
  },
  en: {
    title: "Matsuri and fireworks app for iPhone (in the works)",
    description:
      "Yoibi, an iPhone app for finding matsuri and fireworks in Japan, is on its way. Works offline, needs no account, has a calendar and a map, and says how sure each date is.",
    product: "Yoibi, the matsuri and fireworks app for iPhone",
    headline: ["There may be a festival", "near you tonight"],
    lead: "From the shrine festival down the road to the big summer fireworks: find a day and a place you can get to, and see how sure the date is.",
    status: "The iPhone app is on its way",
    statusMore: "Its lantern is not lit yet, the same way we draw a festival whose date is not confirmed.",
    site: "Use the website now",
    tour: "What will it do?",
    plan: "It is still being made. This is what it will do.",
    comingScreen: "Screens to come",
    frameNote: "Put together from parts of this site and real data. Not a picture of the app.",
    screens: { list: "Coming up", calendar: "Calendar", map: "Map" },
    near: {
      kanji: "近",
      gloss: "near",
      title: "Sorted from home and two more places",
      text: [
        "Save up to three places: home, and two others you often go to, like work or your family’s town.",
        "Festivals are sorted by how close they are to any of them, how well known they are and how soon they come.",
      ],
      places: "Places in this example",
      slots: ["Home", "Place 2", "Place 3"],
    },
    sure: {
      kanji: "確",
      gloss: "certain",
      title: "How sure is that date?",
      text: [
        "Many small festivals come close before anyone announces the day.",
        "So announced dates and dates worked out from past years are never mixed. Every date carries a mark that says how sure it is.",
      ],
      basis: "Where this date comes from: ",
    },
    calendar: {
      kanji: "暦",
      gloss: "calendar",
      title: "The busier the day, the higher the light",
      text: ["A month becomes a wall of paper lanterns, so you can spot the lively days before you plan a weekend."],
      legend: "How to read the lanterns",
      fills: ["Nothing listed", "1 to 2 events", "3 to 9", "10 to 29", "30 or more"],
      unsure: "Every date that day is marked “Date not confirmed”",
      dot: "At least one date confirmed",
    },
    map: {
      kanji: "図",
      gloss: "map",
      title: "There is a festival down a street you don’t know",
      text: ["Move the map and the matsuri and fireworks of that area appear. Tap one for its date and place."],
      city: "Kobe",
      lights: "Each light is a venue in Kobe that is in our data now. Some positions are approximate.",
      picked: "The light you picked",
    },
    rack: "Easy to use",
    plaques: [
      {
        title: "Works offline",
        text: "All the festival data is inside the app. In a crowd or up a mountain with no signal, you can still check the date and the place.",
      },
      { title: "No account", text: "There is nothing to sign up for. Open it and use it." },
      {
        title: "Japanese and English",
        text: "Use it in either language. In English, festival names keep the Japanese beside them, so you can read the signs.",
      },
      {
        title: "Platinum festivals",
        text: "Festivals and fireworks known all over Japan carry a Platinum mark. They are worth a trip even from far away.",
      },
      {
        title: "Free, or without ads",
        text: "Free to use, with a few ads. There will also be a paid version without them.",
      },
    ],
    now: "Festivals won’t wait for the app",
    nowText: "The same data is on this website. We are adding areas little by little.",
    questions: "Common questions",
    organisers: "Shrines and organisers",
  },
};
