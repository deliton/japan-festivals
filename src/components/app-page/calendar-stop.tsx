import { type Lang, monthText } from "@/lib/dates";
import { Lantern } from "../calendar/lantern";
import { MonthGrid } from "../calendar/month-grid";
import type { DayCount } from "../calendar/types";
import styles from "./app-page.module.css";
import { APP } from "./copy";
import { Frame } from "./frame";
import { Stop } from "./stop";

const LEVELS = [0, 1, 3, 10, 30];

function Legend({ lang }: { lang: Lang }) {
  const words = APP[lang].calendar;
  return (
    <ul className={styles.legend}>
      {words.fills.map((fill, index) => (
        <li key={fill}>
          <span>
            <Lantern total={LEVELS[index] ?? 0} uncertain={0} />
          </span>
          {fill}
        </li>
      ))}
      <li>
        <span>
          <Lantern total={1} uncertain={1} />
        </span>
        {words.unsure}
      </li>
      <li>
        <span>
          <i className={styles.dot} />
        </span>
        {words.dot}
      </li>
    </ul>
  );
}

interface Props {
  lang: Lang;
  month: string;
  days: ReadonlyMap<string, DayCount>;
}

export function CalendarStop({ lang, month, days }: Props) {
  const words = APP[lang].calendar;
  const [year = 0, number = 1] = month.split("-").map(Number);
  const visual = (
    <Frame screen="calendar" lang={lang}>
      <p className={styles.month}>{monthText(year, number, lang)}</p>
      <MonthGrid lang={lang} month={month} days={days} hrefOf={(day) => `/${lang}/calendar/${month}?day=${day}`} />
    </Frame>
  );
  return (
    <Stop words={words} side="left" visual={visual}>
      <h3>{words.legend}</h3>
      <Legend lang={lang} />
    </Stop>
  );
}
