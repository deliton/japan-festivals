import type { Lang } from "@/lib/dates";

export interface Question {
  id: string;
  question: string;
  answer: readonly string[];
  link?: { path: string; label: string };
}

interface SupportCopy {
  title: string;
  description: string;
  lead: string;
  contact: string;
  contactText: string;
  contactAddress: string;
  report: string;
  organisers: string;
  topics: readonly { title: string; questions: readonly Question[] }[];
}

export const SUPPORT: Record<Lang, SupportCopy> = {
  ja: {
    title: "サポート",
    description:
      "祭りと花火の「よいび」のサポート。「例年の見込み」の意味、載っていない祭り、マイ場所と言語の変え方、圏外での使い方、広告、間違いの報告について。",
    lead: "「よいび」のサイトと、準備中のiPhoneアプリについての、よくある質問です。",
    contact: "お問い合わせ",
    contactText: "ここに答えがないときは、こちらへ。",
    contactAddress: "[連絡先は準備中]",
    report: "写真や間違いを報告",
    organisers: "神社・主催者の方へ",
    topics: [
      {
        title: "日付について",
        questions: [
          {
            id: "expected",
            question: "「例年の見込み」とは？",
            answer: [
              "主催者の発表がまだないので、例年の時期から計算した日付です。たとえば「毎年10月の第2日曜」と分かっている祭りなら、次の年の日付を出せます。",
              "変わることがあります。お出かけの前に、公式の情報を確かめてください。",
            ],
            link: { path: "/about", label: "日付の決め方をくわしく" },
          },
          {
            id: "no-date",
            question: "日にちが出ていない祭りがあるのは？",
            answer: [
              "「日にち未定」は、開かれる月だけが分かっている祭りです。「日程未確認」は、日付の根拠が弱く、確かめられていない祭りです。",
              "分からない日付を、確定のように見せることはしません。",
            ],
          },
          {
            id: "wrong",
            question: "日付や場所が間違っています",
            answer: [
              "ごめんなさい。報告を受け付けるページを準備しています。それまでは、行事ページの出典から公式の情報を確かめてください。",
            ],
            link: { path: "/report", label: "写真や間違いを報告" },
          },
        ],
      },
      {
        title: "載っている祭り",
        questions: [
          {
            id: "missing",
            question: "近所の祭りが見つかりません",
            answer: [
              "掲載する地域は、少しずつ増やしています。まだ調べていない市区町村の祭りは出てきません。",
              "調べた地域でも、小さな祭りは公開された情報が見つからず、載っていないことがあります。載っていないから開かれない、という意味ではありません。",
            ],
            link: { path: "/areas", label: "掲載中の地域を見る" },
          },
        ],
      },
      {
        title: "使い方",
        questions: [
          {
            id: "saved-places",
            question: "近い順の基準になる場所を変えたい",
            answer: [
              "サイトの上にある「マイ場所」で、自宅とあと2つ、合わせて3つまで選べます。「消す」で外せます。",
              "場所はそのブラウザに保存されるので、別の端末やブラウザでは、もう一度選んでください。",
            ],
          },
          {
            id: "language",
            question: "言語を変えたい",
            answer: [
              "サイトの上と下にある「日本語 / English」で切り替えます。アプリも両方の言葉で使えるようにします。",
            ],
          },
          {
            id: "offline",
            question: "圏外でも使えますか？",
            answer: [
              "サイトを見るには通信が必要です。準備中のアプリは、祭りのデータをアプリの中に入れるので、圏外でも日付と場所を見られるようになります。",
            ],
          },
        ],
      },
      {
        title: "アプリと広告",
        questions: [
          {
            id: "app",
            question: "アプリはいつ出ますか？",
            answer: ["iPhoneアプリは準備中です。公開日はまだ決まっていません。"],
            link: { path: "/app", label: "アプリについて" },
          },
          {
            id: "ads",
            question: "広告は出ますか？",
            answer: [
              "いまのサイトに広告はありません。アプリは無料で使えて、広告が少し入ります。広告のない有料版も用意する予定です。",
            ],
          },
        ],
      },
    ],
  },
  en: {
    title: "Support",
    description:
      "Help with Yoibi, the matsuri and fireworks guide: what an expected date is, why a festival is missing, changing places and language, offline use, ads and mistakes.",
    lead: "Common questions about the Yoibi website and the iPhone app that is on its way.",
    contact: "Contact",
    contactText: "For anything this page does not answer.",
    contactAddress: "[contact address to come]",
    report: "Report a photo or a mistake",
    organisers: "Shrines and organisers",
    topics: [
      {
        title: "Dates",
        questions: [
          {
            id: "expected",
            question: "What does “Expected date” mean?",
            answer: [
              "The organiser has not announced the date yet, so we worked it out from when the festival is usually held. If a festival is always on the second Sunday of October, we can tell which day that is next year.",
              "It can change. Check official information before you go.",
            ],
            link: { path: "/about", label: "More about how dates are worked out" },
          },
          {
            id: "no-date",
            question: "Why do some festivals have no day?",
            answer: [
              "“Day not set” means we only know the month. “Date not confirmed” means the evidence for the date is weak and we could not check it.",
              "We never show an unknown date as if it were certain.",
            ],
          },
          {
            id: "wrong",
            question: "A date or place is wrong",
            answer: [
              "Sorry about that. We are preparing a page to report mistakes. Until then, check the official information listed under the sources of the event.",
            ],
            link: { path: "/report", label: "Report a photo or a mistake" },
          },
        ],
      },
      {
        title: "What is listed",
        questions: [
          {
            id: "missing",
            question: "Why can’t I find a festival near me?",
            answer: [
              "We are adding areas little by little. Festivals in cities we have not looked at yet do not appear.",
              "Even in areas we have covered, small festivals can be missing because nothing about them is published. If one is not here, it may still take place.",
            ],
            link: { path: "/areas", label: "See the areas covered" },
          },
        ],
      },
      {
        title: "Using Yoibi",
        questions: [
          {
            id: "saved-places",
            question: "How do I change my places?",
            answer: [
              "Open “My places” at the top of the site and choose up to three: home and two more. “Clear” removes one.",
              "They are saved in that browser, so choose them again on another device or browser.",
            ],
          },
          {
            id: "language",
            question: "How do I change the language?",
            answer: [
              "Use “日本語 / English” at the top or bottom of the site. The app will work in both languages too.",
            ],
          },
          {
            id: "offline",
            question: "Does it work offline?",
            answer: [
              "The website needs a connection. The app will carry the festival data inside it, so you will be able to see dates and places with no signal.",
            ],
          },
        ],
      },
      {
        title: "The app and ads",
        questions: [
          {
            id: "app",
            question: "When will the app be out?",
            answer: ["The iPhone app is on its way. There is no release date yet."],
            link: { path: "/app", label: "About the app" },
          },
          {
            id: "ads",
            question: "Are there ads?",
            answer: [
              "There are no ads on the website today. The app will be free with a few ads, and a paid version without them is planned.",
            ],
          },
        ],
      },
    ],
  },
};
