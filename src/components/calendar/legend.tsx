import type { ReactNode } from "react";
import type { Lang } from "@/lib/dates";
import { TypeIcon } from "../event/type-icon";
import { PLACES } from "../places/copy";
import { Icon } from "../ui/icon";
import sheet from "../ui/sheet.module.css";
import ui from "../ui/ui.module.css";
import styles from "./calendar.module.css";
import { CALENDAR } from "./copy";
import { Lantern } from "./lantern";

export type LegendScope = { kind: "all" | "near" } | { kind: "area"; name: string };

const ENTRIES: readonly { ja: string; en: string; sign: ReactNode }[] = [
  { ja: "消灯：予定なし", en: "Not lit: no events", sign: <Lantern total={0} uncertain={0} tier={0} /> },
  { ja: "1〜2件", en: "1 or 2 events", sign: <Lantern total={1} uncertain={0} tier={0} /> },
  { ja: "3〜9件", en: "3 to 9 events", sign: <Lantern total={3} uncertain={0} tier={0} /> },
  { ja: "10〜29件", en: "10 to 29 events", sign: <Lantern total={10} uncertain={0} tier={0} /> },
  { ja: "30件以上", en: "30 events or more", sign: <Lantern total={30} uncertain={0} tier={0} /> },
  {
    ja: "輪郭だけ：その日はすべて日程未確認",
    en: "Outline only: every date that day is marked “Date not confirmed”",
    sign: <Lantern total={1} uncertain={1} tier={0} />,
  },
  {
    ja: "数字の下の点：日程確定が1件以上",
    en: "Dot under the number: at least one confirmed date",
    sign: <span className={styles.confirmed} />,
  },
  { ja: "開いた花：花火あり", en: "Open burst: fireworks", sign: <TypeIcon type="fireworks" size={20} /> },
  {
    ja: "金の額と冠：ゴールドの行事あり",
    en: "Gold frame and crown: a gold event",
    sign: <Lantern total={10} uncertain={0} tier={3} />,
  },
  {
    ja: "銀の輪とひし形2つ：シルバーあり",
    en: "Silver ring and two diamonds: a silver event",
    sign: <Lantern total={10} uncertain={0} tier={2} />,
  },
  {
    ja: "銅の金具とひし形1つ：ブロンズあり",
    en: "Bronze caps and one diamond: a bronze event",
    sign: <Lantern total={10} uncertain={0} tier={1} />,
  },
  { ja: "祝日。日曜は左端の列", en: "Public holiday. Sundays are the first column", sign: null },
];

function heights(scope: LegendScope, lang: Lang): string {
  if (scope.kind === "near") {
    return lang === "ja"
      ? "灯りの高さは、設定した場所の近くの件数です。ゴールドの行事は、遠くにあっても数えます。"
      : "The height of the light is the number of events near your places. Gold events count wherever they are.";
  }
  const area = scope.kind === "area" ? scope.name : lang === "ja" ? "全国" : "all Japan";
  return lang === "ja"
    ? `灯りの高さは、${area}の件数です。`
    : `The height of the light is the number of events in ${area}.`;
}

const ORNAMENTS: Record<Lang, string> = {
  ja: "飾りは、その日のいちばん高いランクを示します。半月より長く続く行事は、飾りに数えません。",
  en: "The ornament shows the highest rank of the day. Events that go on for more than half a month do not count for it.",
};

function Entries({ lang }: { lang: Lang }) {
  return (
    <ul>
      {ENTRIES.map((entry) => (
        <li key={entry.en}>
          <span className={styles.sign}>{entry.sign ?? <b>{lang === "ja" ? "祝" : "H"}</b>}</span>
          {entry[lang]}
        </li>
      ))}
    </ul>
  );
}

export function Legend({ lang, scope }: { lang: Lang; scope: LegendScope }) {
  const words = CALENDAR[lang];
  return (
    <>
      <button type="button" popoverTarget="calendar-legend" className={styles.step} aria-label={words.legend}>
        <Icon name="info" />
      </button>
      <div
        id="calendar-legend"
        popover="auto"
        role="dialog"
        aria-labelledby="calendar-legend-title"
        className={`${sheet.sheet} ${styles.legend}`}
      >
        <div className={sheet.head}>
          <h2 id="calendar-legend-title">{words.legend}</h2>
          <button
            type="button"
            popoverTarget="calendar-legend"
            popoverTargetAction="hide"
            className={ui.round}
            aria-label={PLACES[lang].close}
          >
            <Icon name="close" />
          </button>
        </div>
        <Entries lang={lang} />
        <p className={ui.muted}>
          {heights(scope, lang)} {ORNAMENTS[lang]}
        </p>
      </div>
    </>
  );
}
