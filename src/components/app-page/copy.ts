import type { Lang } from "@/lib/dates";

interface Titled {
  title: string;
  text: string;
}

interface AppCopy {
  title: string;
  description: string;
  product: string;
  headline: readonly [string, string];
  lead: string;
  status: Record<"iphone" | "android", string>;
  site: string;
  near: Titled;
  map: Titled;
  sure: Titled;
  screens: string;
  easy: string;
  facts: readonly Titled[];
  now: string;
  nowText: string;
  privacy: string;
  questions: string;
  organisers: string;
}

export const APP: Record<Lang, AppCopy> = {
  ja: {
    title: "祭り・花火大会アプリ（iPhone・Android 近日公開）",
    description:
      "近くの祭りと花火大会を探せるアプリ「よいび」を準備しています。iPhone版もAndroid版も近日公開。圏外でも使え、アカウントは不要。カレンダーと地図で見られ、日程が確定か見込みかも分かります。",
    product: "祭りと花火のアプリ「よいび」",
    headline: ["祭りを、", "ポケットに。"],
    lead: "祭りの多い日ほど、ちょうちんの灯りが高くなるカレンダー。週末を決める前に、近くのにぎやかな日がひと目で分かります。",
    status: { iphone: "iPhone版　近日公開", android: "Android版　近日公開" },
    site: "いまはサイトで探す",
    near: {
      title: "家と、あと2つの場所から近い順に。",
      text: "自宅のほかに、職場や実家など、よく行く場所を2つまで登録できます。登録した場所のどれかに近い順に、祭りを並べられます。",
    },
    map: {
      title: "知らない道の先にも、祭りがある。",
      text: "地図を動かすと、そのあたりの祭りと花火が出てきます。印を押せば、日付と場所が分かります。",
    },
    sure: {
      title: "その日付が確かか、いつも分かる。",
      text: "発表された日と、例年から見込んだ日を混ぜません。どの日付にも、確かさを表す印が付きます。",
    },
    screens: "画面は、開発中のiPhone版です。Android版は、これから作ります。",
    easy: "気軽に使えるように",
    facts: [
      {
        title: "見どころに印が付く",
        text: "名の知れた祭りには、ゴールド、シルバー、ブロンズの印が付きます。近所の祭りに埋もれず、すぐ見つかります。",
      },
      {
        title: "圏外でも使える",
        text: "祭りのデータは、まるごとアプリの中に入ります。人混みや山の中でも、日付と場所を確かめられます。",
      },
      { title: "登録はいらない", text: "アカウントは作りません。開いたらすぐに使えます。" },
      { title: "日本語と英語", text: "祭りの名前は、英語表示でも日本語を一緒に出します。" },
      { title: "無料で使える", text: "そのかわり、広告が少し入ります。広告のない有料版も用意します。" },
    ],
    now: "アプリを待つあいだも、祭りは来ます",
    nowText: "47都道府県の祭りと花火を、このサイトで探せます。スマートフォンのブラウザでも使えます。",
    privacy: "プライバシー",
    questions: "サポート・よくある質問",
    organisers: "神社・主催者の方へ",
  },
  en: {
    title: "Matsuri and fireworks app for iPhone and Android (coming soon)",
    description:
      "Yoibi, an app for finding matsuri and fireworks in Japan, is coming soon to iPhone and Android. Works offline, needs no account, has a calendar and a map, and says how sure each date is.",
    product: "Yoibi, the matsuri and fireworks app",
    headline: ["Festivals", "in your pocket."],
    lead: "A calendar of paper lanterns: the busier the day, the higher the light. Spot the lively days near you before you plan the weekend.",
    status: { iphone: "iPhone: coming soon", android: "Android: coming soon" },
    site: "Use the website now",
    near: {
      title: "Sorted from home and two more places.",
      text: "Besides home, save up to two places you often go to, like work or your family’s town. Sort festivals by how close they are to any of them.",
    },
    map: {
      title: "There is a festival down a street you don’t know.",
      text: "Move the map and the matsuri and fireworks of that area appear. Tap one for its date and place.",
    },
    sure: {
      title: "You always know how sure a date is.",
      text: "Announced dates and dates worked out from past years are never mixed. Every date carries a mark that says how sure it is.",
    },
    screens: "The screens are from the iPhone app, which is still being made. The Android app comes after it.",
    easy: "Easy to use",
    facts: [
      {
        title: "Famous festivals stand out",
        text: "Well-known festivals carry a gold, silver or bronze mark, so they don’t get lost among the small ones nearby.",
      },
      {
        title: "Works offline",
        text: "All the festival data is inside the app. In a crowd or up a mountain, you can still check the date and the place.",
      },
      { title: "No account", text: "There is nothing to sign up for. Open it and use it." },
      {
        title: "Japanese and English",
        text: "In English, festival names keep the Japanese beside them, so you can read the signs.",
      },
      { title: "Free to use", text: "With a few ads. There will also be a paid version without them." },
    ],
    now: "Festivals won’t wait for the app",
    nowText:
      "Find festivals and fireworks in all 47 prefectures on this website. It works in the browser of your phone too.",
    privacy: "Privacy",
    questions: "Support and common questions",
    organisers: "Shrines and organisers",
  },
};
