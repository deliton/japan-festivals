import type { Lang } from "@/lib/dates";
import { MAX_MEGABYTES, MAX_PHOTOS } from "./photos";
import type { FormKind } from "./send";

interface Page {
  title: string;
  description: string;
  notice: string;
  noticeText: readonly string[];
}

interface FormCopy {
  pages: Record<FormKind, Page>;
  back: string;
  backToList: string;
  close: string;
  send: string;
  sending: string;
  again: string;
  offline: string;
  unavailable: string;
  photos: string;
  photosOptional: string;
  choose: string;
  photo: (number: number) => string;
  remove: (number: number) => string;
  large: (number: number) => string;
  type: (number: number) => string;
  many: string;
  year: string;
  yearHint: string;
  credit: string;
  creditHint: string;
  own: string;
  faces: string;
  checked: string;
  ready: string;
  sentPhoto: string;
  sentReport: string;
  sentOrganiser: string;
  organisersLink: string;
  photoReasons: readonly (readonly [value: string, label: string])[];
  factReasons: readonly (readonly [value: string, label: string])[];
  aboutPhoto: string;
  aboutFacts: string;
  details: string;
  proof: string;
  proofHint: string;
  noContact: string;
  report: string;
  organisersLead: string;
  festival: string;
  group: string;
  contact: string;
  next: string;
  nextHint: string;
  location: string;
  removal: string;
  removalText: string;
  photoNumber: (id: number) => string;
  removalSubject: (id: number) => string;
}

export const FORMS: Record<Lang, FormCopy> = {
  ja: {
    pages: {
      photo: {
        title: "写真を送る",
        description: "祭りや花火の写真を「よいび」に送るページです。",
        notice: "写真の受け付けは、まだ始まっていません",
        noticeText: [
          `始まったら、自分で撮った祭りの写真を、このページから${MAX_PHOTOS}枚まで送れるようになります。`,
          "送られた写真は、掲載の前に1枚ずつ確認します。",
        ],
      },
      report: {
        title: "写真や間違いを報告",
        description: "「よいび」に載っている写真の問題や、日付・場所の間違いを知らせるページです。",
        notice: "メールで知らせてください",
        noticeText: [
          "日付や場所の間違い、中止のお知らせ、写真の問題を、メールで受け付けています。下のアドレスを押すとメールが開きます。どこが違うかと、あれば確かめられるページを書いてください。",
          "確認してから直します。いただいたメールは、お返事と対応のためだけに使います。",
          "お出かけの前には、行事ページの出典から公式の情報を確かめてください。",
        ],
      },
      organiser: {
        title: "主催者の方へ",
        description: "神社や主催団体の方が、お祭りの写真と次回の日程を「よいび」に知らせるページです。",
        notice: "主催者からの受け付けは、まだ始まっていません",
        noticeText: [
          "始まったら、お祭りの写真と次回の日程を、このページからお送りいただけます。内容を確認してから掲載します。",
        ],
      },
    },
    back: "行事のページへ戻る",
    backToList: "予定の一覧を見る",
    close: "閉じる",
    send: "送る",
    sending: "送信中です…",
    again: "もう一度送る",
    offline: "接続できません。選んだ写真と入力した内容は残っています。",
    unavailable:
      "送信できませんでした。受け付けの準備ができていないため、写真も入力した内容も、どこにも送られていません。このページには残っています。",
    photos: `写真（${MAX_PHOTOS}枚まで）`,
    photosOptional: `写真（任意・${MAX_PHOTOS}枚まで）`,
    choose: "写真を選ぶ",
    photo: (number) => `写真${number}`,
    remove: (number) => `写真${number}を削除`,
    large: (number) => `写真${number}が大きすぎます。${MAX_MEGABYTES}MBまでの写真を選んでください。`,
    type: (number) => `写真${number}は読み込めない形式です。JPEG、PNG、WebP、HEICの写真を選んでください。`,
    many: `写真は${MAX_PHOTOS}枚までです。はじめの${MAX_PHOTOS}枚だけを選びました。`,
    year: "撮った年（分かれば）",
    yearHint: "西暦4桁。例：2026",
    credit: "クレジットに載せる名前（任意）",
    creditHint: "空欄の場合は「匿名」",
    own: "自分で撮った写真で、よいびでの掲載を許可します",
    faces: "人の顔、特に子どもの顔が主な被写体ではありません",
    checked: "すべての写真は、掲載の前に確認します。位置情報は削除します。",
    ready: "写真を選び、2つの項目にチェックすると送れます。",
    sentPhoto: "確認後に掲載します",
    sentReport: "報告を受け取りました",
    sentOrganiser: "内容を確認してから掲載します",
    organisersLink: "神社・主催者の方はこちら",
    photoReasons: [
      ["other_event", "この行事の写真ではありません"],
      ["shows_me", "自分が写っています"],
      ["copyright", "著作権の問題があります"],
    ],
    factReasons: [
      ["date", "日付が違います"],
      ["place", "場所が違います"],
      ["cancelled", "中止になりました"],
      ["other", "そのほか"],
    ],
    aboutPhoto: "写真について",
    aboutFacts: "日付や場所について",
    details: "くわしく（任意）",
    proof: "確かめられるページ（任意）",
    proofHint: "https://",
    noContact: "お名前や連絡先は要りません。",
    report: "報告する",
    organisersLead: "神社や主催団体の方は、お祭りの写真と次回の日程をお送りください。内容を確認してから掲載します。",
    festival: "お祭りの名前",
    group: "団体名",
    contact: "連絡先（メールか電話番号）",
    next: "次回の開催日",
    nextHint: "日付か「未定」",
    location: "位置情報は削除します。",
    photoNumber: (id) => `写真番号：${id}`,
    removalSubject: (id) => `写真番号${id}の取り下げ`,
    removal: "写真や文章を取り下げてほしいとき",
    removalText:
      "権利をお持ちの方、写っている方は、ページのアドレスと、どの写真や文章かをお知らせください。確認して取り下げます。",
  },
  en: {
    pages: {
      photo: {
        title: "Send a photo",
        description: "Send Yoibi your photos of matsuri and fireworks.",
        notice: "Sending photos is not open yet",
        noticeText: [
          `When it opens, you will be able to send up to ${MAX_PHOTOS} festival photos you took yourself from this page.`,
          "Every photo will be checked before it appears.",
        ],
      },
      report: {
        title: "Report a photo or a mistake",
        description: "Report a photo, or a wrong date or place, on Yoibi.",
        notice: "Tell us by email",
        noticeText: [
          "Write to us about a wrong date or place, a cancelled festival or a problem with a photo. The address below opens an email. Say what is wrong and, if you have one, add a page that shows it.",
          "We check it before we change anything. We use your message only to answer it and act on it.",
          "Before you go, check the official information listed under the sources of the event.",
        ],
      },
      organiser: {
        title: "Shrines and organisers",
        description: "For shrines and organisers: send Yoibi photos of your festival and its next date.",
        notice: "This page is not taking messages yet",
        noticeText: [
          "When it opens, you will be able to send photos of your festival and its next date from here. We will check them before they appear.",
        ],
      },
    },
    back: "Back to the event",
    backToList: "See the list of events",
    close: "Close",
    send: "Send",
    sending: "Sending…",
    again: "Try again",
    offline: "No connection. Your photos and what you wrote are still here.",
    unavailable:
      "Not sent. We are not ready to receive this yet, so your photos and what you wrote have not gone anywhere. They are still on this page.",
    photos: `Photos (up to ${MAX_PHOTOS})`,
    photosOptional: `Photos (optional, up to ${MAX_PHOTOS})`,
    choose: "Choose photos",
    photo: (number) => `Photo ${number}`,
    remove: (number) => `Remove photo ${number}`,
    large: (number) => `Photo ${number} is too large. Choose photos of up to ${MAX_MEGABYTES} MB.`,
    type: (number) => `We cannot read photo ${number}. Choose a JPEG, PNG, WebP or HEIC photo.`,
    many: `You can send up to ${MAX_PHOTOS} photos. Only the first ${MAX_PHOTOS} were kept.`,
    year: "Year it was taken (if you know)",
    yearHint: "Four digits, like 2026",
    credit: "Name to show in the credit (optional)",
    creditHint: "Left empty, it shows “Anonymous”",
    own: "I took these photos and allow Yoibi to show them",
    faces: "Faces of people, above all children, are not the focus of the photo",
    checked: "Every photo is checked before it appears. Location data is removed.",
    ready: "Choose a photo and tick both boxes to send.",
    sentPhoto: "It will appear once we have checked it",
    sentReport: "We received your report",
    sentOrganiser: "It will appear once we have checked it",
    organisersLink: "Shrines and organisers: start here",
    photoReasons: [
      ["other_event", "This is not a photo of this event"],
      ["shows_me", "I am in the photo"],
      ["copyright", "There is a copyright problem"],
    ],
    factReasons: [
      ["date", "The date is wrong"],
      ["place", "The place is wrong"],
      ["cancelled", "It was cancelled"],
      ["other", "Something else"],
    ],
    aboutPhoto: "About a photo",
    aboutFacts: "About the date or place",
    details: "Details (optional)",
    proof: "A page that shows it (optional)",
    proofHint: "https://",
    noContact: "No name or contact details needed.",
    report: "Send report",
    organisersLead:
      "If you are a shrine or an organiser, send us photos of your festival and its next date. We check them before they appear.",
    festival: "Name of the festival",
    group: "Name of your group",
    contact: "How to reach you (email or phone)",
    next: "Next date",
    nextHint: "A date, or “not decided”",
    location: "Location data is removed.",
    photoNumber: (id) => `Photo number: ${id}`,
    removalSubject: (id) => `Please take down photo ${id}`,
    removal: "To have a photo or text taken down",
    removalText:
      "If you own it, or you are in the photo, tell us the address of the page and which photo or text it is. We will check and take it down.",
  },
};
