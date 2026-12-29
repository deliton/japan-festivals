import type { Lang } from "@/lib/dates";

export interface Part {
  title: string;
  text: readonly string[];
  links?: readonly { label: string; href: string }[];
}

export interface PrivacyCopy {
  title: string;
  description: string;
  draft: string;
  draftText: string;
  short: Part;
  parts: readonly Part[];
  operator: {
    title: string;
    runBy: string;
    contact: string;
    requests: string;
    changes: string;
    since: string;
  };
}

const VERCEL_LOGS = "https://vercel.com/docs/logs/runtime#limits";
const VERCEL_COUNTING = "https://vercel.com/docs/analytics/privacy-policy";
const VERCEL_COUNTING_LIMITS = "https://vercel.com/docs/analytics/limits-and-pricing";
const VERCEL_PRIVACY = "https://vercel.com/legal/privacy-notice";
const OPENFREEMAP_PRIVACY = "https://openfreemap.org/privacy/";
const WIKIMEDIA_PRIVACY = "https://foundation.wikimedia.org/wiki/Policy:Privacy_policy";

export const PRIVACY: Record<Lang, PrivacyCopy> = {
  ja: {
    title: "プライバシー",
    description: "「よいび」のサイトが、位置情報や保存した場所、通信の記録をどう扱うかの説明。",
    draft: "下書き",
    draftText:
      "この文書はまだ効力がありません。運営者の名前、連絡先、有効になる日を、サイトの公開までにここへ書きます。",
    short: {
      title: "短く言うと",
      text: [
        "アカウントはありません。名前もメールアドレスも聞きません。",
        "選んだ場所は、お使いのブラウザに保存します。近くの予定を出すため、トップページを開くたびに、約1kmに丸めた位置をサイトに送ります。一覧とカレンダーへのリンクにも、この位置が入ります。",
        "どのページが開かれたかを、Vercel のアクセス解析で数えます。選んだ場所と検索した言葉は含めません。",
        "広告とクッキーは使っていません。情報を送っていただくフォームもありません。",
      ],
    },
    parts: [
      {
        title: "マイ場所と現在地",
        text: [
          "選んだ場所（最大3つ）は、名前とおおよその位置を、お使いのブラウザに保存します（保存名は yoibi.places）。「マイ場所」の「消す」か、ブラウザのサイトデータの削除で消せます。",
          "現在地は、ボタンを押し、ブラウザで許可したときだけ使います。受け取った位置は、保存する前にブラウザの中で小数点以下2桁（約1km）に丸めます。トップページのボタンで使った現在地は、そのタブを閉じるか、「マイ場所」で「現在地をやめる」を押すか、場所を変えるまで残ります（保存名は yoibi.here）。「マイ場所」で自宅に設定した現在地は、消すまで残ります。",
          "場所を選ぶか現在地を使うと、近くの予定を出すために、トップページを開くたびに丸めた位置をサイトに送ります。一覧とカレンダーへのリンクにも同じ位置が入り、開くとサイトに送られます。日本から離れた場所の位置は送りません。韓国など日本に近い場所の位置は、送られることがあります。位置はアドレスに入るので、ブラウザの履歴や、下に書いた通信の記録に残ることがあります。場所の名前は送りません。",
        ],
      },
      {
        title: "検索と地図",
        text: [
          "検索した言葉と、選んだ絞り込みは、結果を出すためにサイトへ送られます。どちらもアドレスに入るので、ブラウザの履歴や、下に書いた通信の記録に残ることがあります。",
          "地図の絵は OpenFreeMap から直接読み込みます。地図を開くと、IPアドレスと、読み込む地図の範囲が OpenFreeMap のサーバーに伝わります。この範囲に、選んだ場所や現在地のまわりが含まれることがあります。地図の上の現在地ボタンで使った位置は、保存せず、サイトにも送りません。",
          "OpenFreeMap の説明では、通常の記録にIPアドレスは残さず、エラーの記録には残ることがあり、どちらも7日で消します。攻撃などを調べる間だけ残す記録は、長くて30日です。",
        ],
        links: [{ label: "OpenFreeMap のプライバシーの説明（英語）", href: OPENFREEMAP_PRIVACY }],
      },
      {
        title: "写真と、ほかのサイト",
        text: [
          "写真の多くは、このサイト自身から読み込みます。一部は、ウィキメディアなど、写真の出典元のサーバーから直接読み込みます。そのページを開くと、IPアドレスがそのサーバーに伝わります。",
          "「経路」か「地図で探す」を押すと Google マップが開き、会場の位置、または会場の名前と所在地が渡されます。押すまで、お使いのブラウザから Google には何も送りません。",
          "主催者などのサイトへのリンクを開いた先では、そのサイトの決まりが適用されます。",
        ],
        links: [{ label: "ウィキメディア財団のプライバシーポリシー（英語）", href: WIKIMEDIA_PRIVACY }],
      },
      {
        title: "ページが開かれた数",
        text: [
          "どのページがどれだけ見られ、どこから来ていただいたかを知るために、Vercel のアクセス解析（Web Analytics）を使います。ページを開くと、そのアドレス、時刻、直前に見ていたサイト、おおよその国・地域・都市、端末の種類とOS、ブラウザの種類が Vercel に記録されます。",
          "アドレスのうち「?」から後ろは、送る前にブラウザの中で取り除きます。選んだ場所や現在地の位置、検索した言葉、絞り込みはそこに入っているので、この記録には残りません。",
          "クッキーは使いません。Vercel の説明では、同じ人の訪問は通信の内容から作った符号（ハッシュ）で見分け、24時間で捨てます。記録を個人やIPアドレスと結びつけることはなく、ほかのサイトでの行動も追いません。",
          "私たちが見るのは合計の数だけで、見られるのは過去12か月分です。Vercel は、それより長く残すことがあるとしています。",
        ],
        links: [
          { label: "Vercel のアクセス解析が集める情報（英語）", href: VERCEL_COUNTING },
          { label: "見られる期間（英語）", href: VERCEL_COUNTING_LIMITS },
        ],
      },
      {
        title: "通信の記録",
        text: [
          "サイトは、アメリカの会社 Vercel のサーバーで動かしています。開いたページのアドレス、時刻、ブラウザの種類、IPアドレスなどが、Vercel に記録されます。IPアドレスからは、おおよその国と都市が分かります。情報はアメリカなど日本の外で扱われることがあります。",
          "この記録は、サイトを動かし、不具合や攻撃を調べるためだけに見ます。ほかの情報と組み合わせて、だれが見たかを調べることはしません。",
          "Vercel の説明では、私たちが見られる記録は長くて30日で消えます。Vercel が自社で残す情報は、必要な最短の期間とされていて、日数は書かれていません。",
        ],
        links: [
          { label: "Vercel の記録の保存期間（英語）", href: VERCEL_LOGS },
          { label: "Vercel のプライバシーの説明（英語）", href: VERCEL_PRIVACY },
        ],
      },
    ],
    operator: {
      title: "運営者と連絡先",
      runBy: "運営者：",
      contact: "連絡先：",
      requests:
        "アカウントがないので、通信の記録のどれがあなたのものか、私たちには分かりません。選んだ場所は、上に書いた方法でご自分で消せます。ご自分の情報についての質問、開示や削除の求め、苦情は、この連絡先で受け付けます。いただいた連絡は、お返事と対応のためだけに使います。",
      changes: "扱い方を変えるときは、変える前にこのページを書き換え、日付を新しくします。",
      since: "この文書が有効になる日：",
    },
  },
  en: {
    title: "Privacy",
    description: "How the Yoibi website handles your location, your saved places and connection records.",
    draft: "Draft, not in force yet",
    draftText:
      "This text has no effect yet. The name of the operator, the contact address and the date it takes effect will be here before the site opens.",
    short: {
      title: "In short",
      text: [
        "There are no accounts. We do not ask for your name or email address.",
        "The places you choose are saved in your browser. To show what is near, the home page sends them to the site on every visit, rounded to about 1 km, and the links to the list and the calendar carry them.",
        "We count which pages are opened, with Vercel Web Analytics. The places you choose and the words you search for are left out.",
        "The website has no ads and no cookies, and no form that asks you for information.",
      ],
    },
    parts: [
      {
        title: "Your places and your location",
        text: [
          "The places you choose, up to three, are saved in your browser with their name and rough position (under the name yoibi.places). Remove them with “Clear” in My places, or by deleting the site’s data in your browser.",
          "Your current location is used only when you tap the button and allow it in your browser. Before it is saved, it is rounded inside your browser to two decimal places, about 1 km. A location used with the button on the home page is kept until you close the tab or press “Stop using it” or change a place in My places (under the name yoibi.here). One you set as Home in My places stays until you clear it.",
          "Once you choose a place or use your current location, the home page sends the rounded position to the site on every visit, to show what is near. The links to the list and the calendar carry it too, and it is sent when you open them. A position far from Japan is not sent. One close to Japan, such as in Korea, can be. Positions are part of the address, so they can stay in your browser history and in the connection records described below. The names of your places are not sent.",
        ],
      },
      {
        title: "Search and map",
        text: [
          "The words you search for and the filters you choose are sent to the site to find results. They are part of the address, so they can stay in your browser history and in the connection records described below.",
          "The map itself is loaded straight from OpenFreeMap. When you open it, OpenFreeMap’s servers see your IP address and which parts of the map you load. Those parts can include the area around your places or your current location. A location used with the button on the map is not saved and not sent to the site.",
          "OpenFreeMap says that its normal logs hold no IP addresses, that its error logs may, and that it deletes both after 7 days. Logs kept while it looks into an attack last 30 days at most.",
        ],
        links: [{ label: "OpenFreeMap’s privacy policy", href: OPENFREEMAP_PRIVACY }],
      },
      {
        title: "Photos and other sites",
        text: [
          "Most photos come from this website itself. Some are loaded straight from the server of their source, such as Wikimedia. When you open a page with one of those, that server sees your IP address.",
          "“Directions” and “Find it on a map” open Google Maps with the position of the venue, or its name and address. Your browser sends nothing to Google before you tap.",
          "Links to organisers and other sites take you to pages with their own rules.",
        ],
        links: [{ label: "Wikimedia Foundation privacy policy", href: WIKIMEDIA_PRIVACY }],
      },
      {
        title: "Counting page views",
        text: [
          "We use Vercel Web Analytics to learn which pages are read and where visitors come from. When you open a page, Vercel records its address, the time, the site you came from, your rough country, region and city, the type of device and its system, and the browser.",
          "Everything after the “?” of the address is removed inside your browser before anything is sent. That is where the positions of your places and your current location, the words you search for and the filters are, so this count does not hold them.",
          "It uses no cookies. Vercel’s documents say that it tells visitors apart by a code (a hash) made from the request and discards it after 24 hours, that the records are not tied to any person or IP address, and that it does not follow you to other sites.",
          "We see only totals, for the last 12 months. Vercel says that it may keep the data for longer.",
        ],
        links: [
          { label: "What Vercel Web Analytics collects", href: VERCEL_COUNTING },
          { label: "How far back we can see", href: VERCEL_COUNTING_LIMITS },
        ],
      },
      {
        title: "Connection records",
        text: [
          "The site runs on the servers of Vercel, a company in the United States. Vercel records the address of each page you open, the time, the type of browser, your IP address and similar details. An IP address points to a rough country and city. This information may be handled in the United States and other countries outside Japan.",
          "We look at these records only to run the site and to look into faults and attacks. We do not combine them with anything else to find out who visited.",
          "Vercel’s documents say that the records we can see are gone after 30 days at the longest. For information it keeps itself, Vercel promises the minimum necessary period and gives no number of days.",
        ],
        links: [
          { label: "How long Vercel keeps these records", href: VERCEL_LOGS },
          { label: "Vercel’s privacy notice", href: VERCEL_PRIVACY },
        ],
      },
    ],
    operator: {
      title: "Who runs Yoibi",
      runBy: "Run by: ",
      contact: "Contact: ",
      requests:
        "There are no accounts, so we cannot tell which connection records are yours. You can remove your places yourself, as described above. Send questions, requests to see or delete your information, and complaints to this contact. We use your message only to answer it and act on it.",
      changes: "If any of this changes, we will update this page and its date first.",
      since: "In force from: ",
    },
  },
};
