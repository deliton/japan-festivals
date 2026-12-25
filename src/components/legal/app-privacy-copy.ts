import type { Lang } from "@/lib/dates";
import { PRIVACY, type PrivacyCopy } from "./privacy-copy";

const APPLE_MAPS = "https://www.apple.com/legal/privacy/data/en/apple-maps/";
const APPLE_ANALYTICS = "https://www.apple.com/legal/privacy/data/en/app-analytics/";
const GITHUB_PRIVACY = "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement";

export const APP_PRIVACY: Record<Lang, PrivacyCopy> = {
  ja: {
    ...PRIVACY.ja,
    title: "アプリのプライバシー",
    description: "iPhoneアプリ「よいび」が、位置情報や保存した場所、写真の読み込みをどう扱うかの説明。",
    draftText: "この文書はまだ効力がありません。有効になる日を、アプリの公開までにここへ書きます。",
    short: {
      title: "短く言うと",
      text: [
        "アカウントはありません。名前もメールアドレスも聞きません。",
        "現在地も、選んだ場所も、探した言葉も、私たちには届きません。場所の名前を調べるときと地図を出すときは、Appleに届きます。",
        "広告も、アクセス解析も、行動の追跡も、アプリに入れていません。",
      ],
    },
    parts: [
      {
        title: "場所と現在地",
        text: [
          "選んだ場所（最大3つ）は、名前、付けた呼び名、位置を、このiPhoneの中に保存します。絞り込みチップ、並び順、カレンダーの範囲、言語の設定も同じです。近い順の並べ替えは、iPhoneの中で行います。",
          "現在地は、ボタンを押し、iOSで許可したときだけ使います。アプリを使っていないときには使いません。場所として保存するときは、小数点以下3桁（約100m）に丸めます。検索で選んだ場所は、Appleから届いた位置を丸めずに保存します。地図の現在地ボタンで使った位置は、地図を閉じるまで表示するだけで、保存しません。",
          "場所は、設定の「場所」で一つずつ消せます。アプリを削除すると、保存したものはすべてiPhoneから消えます。iPhoneのバックアップを取っている場合は、バックアップにも入ることがあります。",
        ],
      },
      {
        title: "Appleに届くもの",
        text: [
          "駅、市区町村、郵便番号を探すと、入力の途中の文字も含めて、Appleに届きます。現在地を場所として使うと、町の名前を調べるために、丸める前の位置がAppleに届きます。",
          "地図はAppleのものです。地図を開くと、IPアドレスと、読み込む地図の範囲がAppleに伝わります。場所を保存していると、地図は最初の場所（ふつうは自宅）のまわりから開きます。現在地ボタンを押すと、現在地のまわりに移ります。",
          "「経路」を押すとAppleのマップが開き、会場の位置、または会場の名前と所在地が渡されます。",
        ],
        links: [{ label: "Appleのマップとプライバシー（英語）", href: APPLE_MAPS }],
      },
      {
        title: "祭りのデータと写真",
        text: [
          "祭りのデータは、アプリの中に入っています。祭りの検索、絞り込み、カレンダーはiPhoneの中だけで動きます。",
          "写真の多くは、アメリカの会社 GitHub のサーバーから読み込み、iPhoneの中に一時的に保存します。岸和田市が提供する写真は、市のサイトから直接読み込み、保存しません。",
          "写真を読み込むと、IPアドレス、時刻、どの写真か、アプリの名前と版などがそのサーバーに伝わり、記録されることがあります。私たちはこの記録を見られません。情報はアメリカなど日本の外で扱われることがあります。",
          "写真は、祭りを開いたときだけでなく、一覧に出たときにも読み込みます。そのため、読み込む写真から、見た祭りや、選んだ場所のおおよその地域が推測されることもあります。",
          "公式サイトや出典へのリンクを開いた先では、そのサイトの決まりが適用されます。",
        ],
        links: [{ label: "GitHub のプライバシーの説明（英語）", href: GITHUB_PRIVACY }],
      },
      {
        title: "App Storeと、アプリの不具合の情報",
        text: [
          "この版のアプリに広告はなく、売っているものもありません。アプリを開くと、まだ販売していない「広告なし」の商品情報と、購入の記録があるかを、App Storeに問い合わせます。答えはiPhoneの中だけで使います。「購入を復元」を押すと、もう一度問い合わせます。このとき、Appleからサインインを求められることがあります。",
          "アプリの不具合や使われ方について、Appleが、個人が分からない形の情報を私たちに見せることがあります。iPhoneの「設定」の「プライバシーとセキュリティ」、「解析と改善」で「アプリデベロッパと共有」をオフにすると、止められます。ダウンロード数などの合計も、Appleから届きます。",
        ],
        links: [{ label: "Appleのアプリ解析とプライバシー（英語）", href: APPLE_ANALYTICS }],
      },
    ],
    operator: {
      ...PRIVACY.ja.operator,
      requests:
        "アプリが自動で私たちに送る情報はありません。私たちが持つのは、あなたから届いた連絡だけです。アプリの「メールで依頼する」を押すと、メールの下書きが開きます。送信すると、メールアドレスと内容が私たちに届きます。保存した場所は、上に書いた方法でご自分で消せます。質問、開示や削除の求め、苦情は、この連絡先で受け付けます。いただいた連絡は、お返事と対応のためだけに使います。",
    },
  },
  en: {
    ...PRIVACY.en,
    title: "Privacy in the app",
    description: "How the Yoibi iPhone app handles your location, your saved places and the photos it loads.",
    draftText: "This text has no effect yet. The date it takes effect will be here before the app is released.",
    short: {
      title: "In short",
      text: [
        "There are no accounts. We do not ask for your name or email address.",
        "Your location, the places you choose and the words you search for never reach us. Apple receives some of them, to look up place names and show the map.",
        "We have put no ads, no analytics and no tracking in the app.",
      ],
    },
    parts: [
      {
        title: "Your places and your location",
        text: [
          "The places you choose, up to three, are saved on this iPhone with their name, the label you give them and their position. So are your filter chips, sort order, calendar range and language. Sorting by distance happens on the iPhone.",
          "Your current location is used only when you tap the button and allow it in iOS, and never while you are not using the app. Saved as a place, it is rounded to three decimal places, about 100 m. A place you choose from the search is saved with the position Apple gives, without rounding. A location used with the button on the map is shown until you leave the map, and is not saved.",
          "You can delete each place under Places in the settings. Deleting the app removes everything it saved on the iPhone. If you back up your iPhone, the backup may hold it too.",
        ],
      },
      {
        title: "What Apple receives",
        text: [
          "When you look for a station, city or postcode, what you type goes to Apple as you type. When you use your current location as a place, your position goes to Apple before it is rounded, to look up the name of the town.",
          "The map is Apple’s. When you open it, Apple sees your IP address and which parts of the map you load. If you have saved a place, the map opens around the first one, usually your home. The location button moves it to where you are.",
          "“Directions” opens Apple Maps with the position of the venue, or its name and address.",
        ],
        links: [{ label: "Apple Maps and privacy", href: APPLE_MAPS }],
      },
      {
        title: "Festival data and photos",
        text: [
          "The festival data is inside the app. Searching for festivals, filters and the calendar work on the iPhone alone.",
          "Most photos load from the servers of GitHub, a company in the United States, and are kept on the iPhone for a while. Photos provided by the city of Kishiwada load straight from the city’s website and are not kept.",
          "When a photo loads, that server sees your IP address, the time, which photo it is and the name and version of the app, and may record them. We cannot see these records. This information may be handled in the United States and other countries outside Japan.",
          "Photos load when a festival appears in the list, not only when you open it. So the photos can hint at the festivals you looked at and the rough area of your places.",
          "Links to official sites and sources take you to pages with their own rules.",
        ],
        links: [{ label: "GitHub’s privacy statement", href: GITHUB_PRIVACY }],
      },
      {
        title: "The App Store and reports about faults",
        text: [
          "This version of the app has no ads and sells nothing. When you open it, it asks the App Store for the details of an ad-free option that is not on sale yet, and whether you have bought it. The answer stays on the iPhone. “Restore purchase” asks again, and Apple may ask you to sign in.",
          "Apple may show us information about faults in the app and how it is used, in a form that does not identify you. To stop this, open Settings on your iPhone, then Privacy & Security, then Analytics & Improvements, and turn off Share With App Developers. Apple also gives us totals, such as the number of downloads.",
        ],
        links: [{ label: "Apple’s app analytics and privacy", href: APPLE_ANALYTICS }],
      },
    ],
    operator: {
      ...PRIVACY.en.operator,
      requests:
        "The app sends us nothing by itself. All we hold is what you write to us. “Ask by email” in the app opens a draft in your mail app. If you send it, we receive your email address and message. You can remove your places yourself, as described above. Send questions, requests to see or delete your information, and complaints to this contact. We use your message only to answer it and act on it.",
    },
  },
};
