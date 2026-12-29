import type { Lang } from "@/lib/dates";
import type { State } from "@/lib/types";
import { countText } from "../home/area-list";

interface Totals {
  events: number;
  confirmed: number;
  year: number;
}

interface Facts {
  exact: number;
  own_photo: number;
  place_photo: number;
}

interface Words {
  title: string;
  description: string;
  lead: string;
  states: Record<State, string>;
  prediction: string;
  predictionText: string[];
  totals: string;
  totalsText: (totals: Totals) => string;
  coverage: string;
  coverageText: string;
  areas: string;
  missing: string;
  missingText: (facts: Facts) => string[];
  checks: string;
  checksText: (from: string, to: string) => string[];
  official: string;
  mistakes: string;
  mistakesText: string;
  report: string;
  contact: string;
  code: string;
  codeText: string;
  codeLink: string;
  codeLicence: string;
  codeLicenceName: string;
  codeTerms: string;
  mapCode: string;
  dataLicence: string;
  dataTerms: string;
  others: string;
  othersText: string;
  sources: string;
}

export const ABOUT: Record<Lang, Words> = {
  ja: {
    title: "データについて",
    description:
      "よいびの日付の調べ方、5つの表示の意味、確認した日、まだ足りないもの、間違いを見つけたとき、ライセンスをまとめています。",
    lead: "日付には、どのくらい確かかを必ず表示します。表示は次の5つです。",
    states: {
      confirmed: "主催者などの発表で日付が分かっています。",
      expected: "例年の決まりや過去の開催日から出した日付です。発表はまだありません。",
      uncertain: "日付を確認できていません。変わることがあります。",
      month_only: "開かれる月だけが分かっています。日は推測しません。",
      cancelled: "中止になった回です。",
    },
    prediction: "見込みの日付の出し方",
    predictionText: [
      "多くの祭りは「10月の第2日曜」のような決まりで開かれます。その決まりと過去の開催日から、次の日付を出します。主催者の発表があるまでは「例年の見込み」と表示します。",
      "それぞれの日付が何をもとにしているかは、行事のページに書いています。",
    ],
    totals: "発表された日付と、そうでない日付",
    totalsText: ({ events, confirmed, year }) =>
      `${year}年に掲載している${countText(events, "ja")}のうち、日付が発表されているのは${countText(confirmed, "ja")}です。`,
    coverage: "掲載している地域",
    coverageText: "いま掲載しているのは次の地域だけです。ほかの地域は準備中です。",
    areas: "地域から探す",
    missing: "まだ足りないもの",
    missingText: ({ exact, own_photo, place_photo }) => [
      "掲載している地域にも、まだ載っていない行事があります。載っていないことは、祭りがないという意味ではありません。",
      `会場や神社の場所そのものが分かっているのは${countText(exact, "ja")}です。ほかは近くの駅や町の中心など、おおよその位置か、位置が未確認です。`,
      `行事や主催者などの写真があるのは${own_photo}件、神社やお寺など会場の写真だけがあるのは${place_photo}件です。残りにはイラストを表示します。`,
    ],
    checks: "確認した日",
    checksText: (from, to) => [
      from === to
        ? `いまのデータは、すべて${to}に確認しました。`
        : `いまのデータは、${from}から${to}の間に確認しました。`,
      "確認した日は、行事ごとのページにも書いています。決まった間隔で自動で確認し直すしくみは、まだありません。",
    ],
    official: "出かける前に、公式の情報を確認してください。",
    mistakes: "間違いを見つけたら",
    mistakesText:
      "日付や場所の間違い、中止のお知らせを、メールで受け付けています。確認してから直します。お出かけの前には、行事ページの出典から公式の情報を確かめてください。",
    report: "間違いを知らせる",
    contact: "そのほかの連絡先：",
    code: "公開コード",
    codeText: "このサイトのコードは公開していて、どなたでも読めます。",
    codeLink: "GitHubで見る",
    codeLicence: "コードのライセンス",
    codeLicenceName: "PolyForm Strict 1.0.0",
    codeTerms: "非営利の目的で動かすことができます。配布、変更、これをもとにした制作には許可が必要です。",
    mapCode: "地図を動かす MapLibre GL JS のライセンス（英語）",
    dataLicence: "データのライセンス",
    dataTerms:
      "ほかの方の資料をもとにした部分は、それぞれの出典の条件のままです。よいびが自分で書いた部分は、コードと同じライセンスです。",
    others: "ほかの方の写真",
    othersText: "それぞれのライセンスのままです。",
    sources: "出典と写真の一覧",
  },
  en: {
    title: "About the data",
    description:
      "How Yoibi finds festival dates, what the five date labels mean, when we checked, what is missing, what to do about a mistake, and the licences.",
    lead: "Every date says how sure it is. There are five labels.",
    states: {
      confirmed: "The organiser or another official source has announced the date.",
      expected: "Worked out from a yearly rule or past dates. Nothing has been announced yet.",
      uncertain: "We could not confirm the date. It may change.",
      month_only: "Only the month is known. We do not guess the day.",
      cancelled: "This edition was cancelled.",
    },
    prediction: "How we work out expected dates",
    predictionText: [
      "Many festivals follow a rule, such as “the second Sunday of October”. We use that rule and past dates to work out the next one. Until the organiser announces it, we label it “Expected date”.",
      "Each event page says what its date is based on.",
    ],
    totals: "Announced dates and the rest",
    totalsText: ({ events, confirmed, year }) =>
      `Of the ${countText(events, "en")} we list in ${year}, ${confirmed.toLocaleString("en")} ${confirmed === 1 ? "has" : "have"} an announced date.`,
    coverage: "Areas covered",
    coverageText: "These are the only areas listed so far. The others are not covered yet.",
    areas: "Browse by area",
    missing: "What is missing",
    missingText: ({ exact, own_photo, place_photo }) => [
      "Some events are missing even in the areas we cover. If something is not listed, it does not mean there is no festival.",
      `We know the exact shrine or venue position for ${countText(exact, "en")}. For the others the position is approximate, such as a nearby station or the middle of the town, or not known.`,
      `${countText(own_photo, "en")} ${own_photo === 1 ? "has" : "have"} a photo of the festival, and ${countText(place_photo, "en")} ${place_photo === 1 ? "has" : "have"} only a photo of the shrine, temple or venue. The rest show an illustration.`,
    ],
    checks: "When we checked",
    checksText: (from, to) => [
      from === to
        ? `All the current data was checked on ${to}.`
        : `The current data was checked between ${from} and ${to}.`,
      "Each event page also shows when it was checked. There is no automatic check at fixed intervals yet.",
    ],
    official: "Check official information before you go.",
    mistakes: "If you find a mistake",
    mistakesText:
      "Tell us by email about a wrong date or place, or a cancelled festival. We check it, then correct the page. Before you go, check the official information listed under the sources of the event.",
    report: "Report a mistake",
    contact: "Other contact: ",
    code: "Public code",
    codeText: "The code of this site is public, and anyone can read it.",
    codeLink: "See it on GitHub",
    codeLicence: "Code licence",
    codeLicenceName: "PolyForm Strict 1.0.0",
    codeTerms:
      "You may run it for noncommercial purposes. Distributing it, changing it or making new works from it needs permission.",
    mapCode: "Licence of MapLibre GL JS, which draws the map",
    dataLicence: "Data licence",
    dataTerms:
      "Parts based on other people's material keep the terms of their source. Parts that Yoibi wrote itself have the same licence as the code.",
    others: "Other people's photos",
    othersText: "Each photo keeps its own licence.",
    sources: "All sources and photos",
  },
};
