import type { Lang } from "@/lib/dates";

interface Part {
  title: string;
  text: readonly string[];
}

interface PrivacyCopy {
  title: string;
  description: string;
  draft: string;
  draftText: string;
  short: Part;
  parts: readonly Part[];
}

export const PRIVACY: Record<Lang, PrivacyCopy> = {
  ja: {
    title: "プライバシー",
    description: "「よいび」のサイトとアプリが、位置情報や保存した場所、通信の記録をどう扱うかの説明（下書き）。",
    draft: "下書き",
    draftText:
      "この文書はまだ効力がありません。いまのサイトの動きと、アプリの予定を書いたものです。印の付いたところは、これから決めます。",
    short: {
      title: "短く言うと",
      text: [
        "アカウントはありません。名前もメールアドレスも聞きません。",
        "選んだ場所は、お使いのブラウザに保存します。近くの予定を出すため、トップページを開くたびに、約1kmに丸めた位置をサイトに送ります。一覧とカレンダーへのリンクにも、この位置が入ります。",
        "いまのサイトには、アクセス解析も広告もありません。",
      ],
    },
    parts: [
      {
        title: "マイ場所と現在地",
        text: [
          "選んだ場所（最大3つ）は、名前とおおよその位置を、お使いのブラウザに保存します（保存名は yoibi.places）。「マイ場所」の「消す」か、ブラウザのサイトデータの削除で消せます。",
          "現在地は、ボタンを押し、ブラウザで許可したときだけ使います。受け取った位置は、保存する前にブラウザの中で小数点以下2桁（約1km）に丸めます。トップページのボタンで使った現在地は、そのタブを閉じるか、「マイ場所」で「現在地をやめる」を押すまで残ります（保存名は yoibi.here）。「マイ場所」で自宅に設定した現在地は、消すまで残ります。",
          "場所を選ぶか現在地を使うと、近くの予定を出すために、トップページを開くたびに丸めた位置をサイトに送ります。一覧とカレンダーへのリンクにも同じ位置が入り、開くとサイトに送られます。日本から離れた場所の位置は送りません。韓国など日本に近い場所の位置は、送られることがあります。位置はアドレスに入るので、ブラウザの履歴や、下に書いた通信の記録に残ることがあります。場所の名前は送りません。",
        ],
      },
      {
        title: "検索と地図",
        text: [
          "検索した言葉と、選んだ絞り込みは、結果を出すためにサイトへ送られます。",
          "地図の絵は OpenFreeMap から直接読み込みます。地図を開くと、IPアドレスと、読み込む地図の範囲が OpenFreeMap のサーバーに伝わります。この範囲には、選んだ場所や現在地のまわりが含まれます。",
        ],
      },
      {
        title: "写真と、ほかのサイト",
        text: [
          "写真の多くは、ウィキメディアのサーバーから直接読み込みます。写真のあるページを開くと、IPアドレスがウィキメディアに伝わります。",
          "「経路を見る」を押すと Google マップが開き、会場の位置が渡されます。押すまでは、Google には何も送りません。",
          "主催者などのサイトへのリンクを開いた先では、そのサイトの決まりが適用されます。",
        ],
      },
      {
        title: "通信の記録",
        text: [
          "サイトは Vercel のサーバーで動かします。ほかのサイトと同じように、開いたページのアドレス、時刻、IPアドレス、ブラウザの種類などが記録されます。",
          "記録を残す期間：[要確認：通信の記録の保存期間]",
        ],
      },
      {
        title: "広告（予定）",
        text: [
          "いまは広告を出していません。始めるときは、広告のための情報を使う前に同意をたずね、このページを書き換えます。",
          "広告の配信会社と、同意の取り方：[要確認：広告の配信会社と同意の画面]",
        ],
      },
      {
        title: "写真と報告の受け付け",
        text: [
          "写真の投稿、報告、主催者からの連絡は、まだ受け付けていません。始める前に、受け取る内容、使い道、消し方をここに書きます。[要確認：受け取る内容と保存期間]",
        ],
      },
      {
        title: "iPhoneアプリ（予定）",
        text: [
          "アプリは準備中です。祭りのデータはアプリの中に入れ、アカウントは作りません。",
          "現在地はボタンを押したときだけ使い、端末の外には出さない予定です。選んだ場所も端末に保存します。",
          "新しいデータがあるかを確かめるときは、サイトに接続します。このとき、上に書いた通信の記録が残ります。",
          "無料版には広告を入れ、広告のない有料版も用意する予定です。[要確認：アプリの広告と支払いで扱う情報]",
        ],
      },
      {
        title: "運営者と連絡先",
        text: [
          "運営者：[要確認：運営者の名前と所在地]",
          "プライバシーについての連絡先：[要確認：連絡先]",
          "情報を扱う法的な根拠と、開示や削除を求める方法：[要確認：法的な根拠と請求の方法]",
          "この文書が有効になる日：[要確認：日付]",
        ],
      },
    ],
  },
  en: {
    title: "Privacy",
    description:
      "How the Yoibi website and app handle your location, your saved places and connection records. A draft.",
    draft: "Draft, not in force yet",
    draftText:
      "This text has no effect yet. It describes what the website does today and what the app is planned to do. The marked parts are still to be decided.",
    short: {
      title: "In short",
      text: [
        "There are no accounts. We do not ask for your name or email address.",
        "The places you choose are saved in your browser. To show what is near, the home page sends them to the site on every visit, rounded to about 1 km, and the links to the list and the calendar carry them.",
        "The website has no analytics and no ads today.",
      ],
    },
    parts: [
      {
        title: "Your places and your location",
        text: [
          "The places you choose, up to three, are saved in your browser with their name and rough position (under the name yoibi.places). Remove them with “Clear” in My places, or by deleting the site’s data in your browser.",
          "Your current location is used only when you tap the button and allow it in your browser. Before it is saved, it is rounded inside your browser to two decimal places, about 1 km. A location used with the button on the home page is kept until you close the tab or press “Stop using it” in My places (under the name yoibi.here). One you set as Home in My places stays until you clear it.",
          "Once you choose a place or use your current location, the home page sends the rounded position to the site on every visit, to show what is near. The links to the list and the calendar carry it too, and it is sent when you open them. A position far from Japan is not sent. One close to Japan, such as in Korea, can be. Positions are part of the address, so they can stay in your browser history and in the connection records described below. The names of your places are not sent.",
        ],
      },
      {
        title: "Search and map",
        text: [
          "The words you search for and the filters you choose are sent to the site to find results.",
          "The map itself is loaded straight from OpenFreeMap. When you open it, OpenFreeMap’s servers see your IP address and which parts of the map you load. Those parts include the area around your places or your current location.",
        ],
      },
      {
        title: "Photos and other sites",
        text: [
          "Most photos are loaded straight from Wikimedia’s servers. When you open a page with one, Wikimedia sees your IP address.",
          "Tapping directions opens Google Maps with the position of the venue. Nothing is sent to Google before you tap.",
          "Links to organisers and other sites take you to pages with their own rules.",
        ],
      },
      {
        title: "Connection records",
        text: [
          "The site runs on Vercel’s servers. Like most sites, it leaves a record of each request: the page address, the time, the IP address and the type of browser.",
          "How long records are kept: [to decide: how long connection records are kept]",
        ],
      },
      {
        title: "Ads (planned)",
        text: [
          "There are no ads today. When they start, we will ask for your consent before any information is used for ads, and we will update this page.",
          "Ad company and consent screen: [to decide: ad company and consent screen]",
        ],
      },
      {
        title: "Sending photos and reports",
        text: [
          "You cannot send photos, reports or organiser messages yet. Before that opens, this page will say what we receive, what it is for and how to have it deleted. [to decide: what we receive and how long we keep it]",
        ],
      },
      {
        title: "The iPhone app (planned)",
        text: [
          "The app is not out yet. The festival data will be inside the app, and there will be no accounts.",
          "Your location will be used only when you tap the button, and is planned to stay on your device. The places you choose are saved on the device too.",
          "To check for new data, the app connects to the site. That leaves the connection records described above.",
          "The free version will have ads, and a paid version without them is planned. [to decide: information used for ads and payment in the app]",
        ],
      },
      {
        title: "Who runs Yoibi",
        text: [
          "Run by: [to decide: name and address of the operator]",
          "Contact about privacy: [to decide: contact address]",
          "Legal basis, and how to ask for access or deletion: [to decide: legal basis and how to make a request]",
          "In force from: [to decide: date]",
        ],
      },
    ],
  },
};
