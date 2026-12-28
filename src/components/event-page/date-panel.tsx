import type { Lang } from "@/lib/dates";
import { editionDays, isOver, lastDay } from "@/lib/edition";
import { STATE_LABEL, warningText, whenText } from "@/lib/text";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import { EVENT_PAGE } from "./copy";
import { BASIS_ID } from "./date-basis";
import { posterParts, posterYear } from "./dates";
import styles from "./date-panel.module.css";
import { DaysList } from "./days-list";
import { Warning } from "./warning";
import type { EventDetail, EventSummary } from "@/lib/types";

const AROUND: Record<Lang, { text: string; isFirst: boolean }> = {
  ja: { text: "ごろ", isFirst: false },
  en: { text: "around", isFirst: true },
};

function Poster({ event, lang }: { event: EventSummary; lang: Lang }) {
  const parts = posterParts(event, lang);
  if (parts.length === 0) return <p className={styles.unknown}>{whenText(event, lang)}</p>;
  const around = event.state === "uncertain" ? AROUND[lang] : null;
  const Tag = event.state === "cancelled" ? "s" : "span";
  return (
    <p className={styles.date}>
      <span className={ui.visuallyHidden}>{whenText(event, lang)}</span>
      <Tag aria-hidden="true">
        <small className={styles.year}>{posterYear(event, lang)}</small>
        {around?.isFirst && <small>{around.text}</small>}
        {parts.map(({ big, small }) => (
          <span key={big}>
            {big}
            {small && <small> {small}</small>}
          </span>
        ))}
        {around && !around.isFirst && <small>{around.text}</small>}
      </Tag>
    </p>
  );
}

function BasisLink({ lang }: { lang: Lang }) {
  return (
    <span className={styles.more}>
      {EVENT_PAGE[lang].basis}
      <Icon name="next" size={16} weight={2} />
    </span>
  );
}

function StateTitle({ event, lang }: { event: EventSummary; lang: Lang }) {
  return (
    <span className={styles.title}>
      <Icon name={event.state} size={20} weight={2} />
      {STATE_LABEL[event.state][lang]}
    </span>
  );
}

interface Props {
  detail: EventDetail;
  lang: Lang;
  today: string;
}

function StateBox({ detail, lang, today }: Props) {
  const { event, rule } = detail;
  const days = editionDays(detail);
  const words = EVENT_PAGE[lang];
  if (event.state === "cancelled") {
    return (
      <div className={`${styles.box} ${styles.cancelled}`}>
        <StateTitle event={event} lang={lang} />
        <span>{words.wasCancelled(whenText(event, lang))}</span>
      </div>
    );
  }
  const passed = isOver(event, today);
  const text = passed ? words.over : warningText(event, days.length > 1 ? null : rule, lang);
  return (
    <button type="button" popoverTarget={BASIS_ID} className={`${styles.box} ${styles[event.state]}`}>
      <StateTitle event={event} lang={lang} />
      {text && <Warning text={text} over={words.over} until={passed ? null : lastDay(days.at(-1) ?? event)} />}
      <BasisLink lang={lang} />
    </button>
  );
}

export function DatePanel(props: Props) {
  const { detail, lang, today } = props;
  const days = editionDays(detail);
  return (
    <div className={styles.panel}>
      <Poster event={detail.event} lang={lang} />
      {days.length > 1 && <DaysList days={days} lang={lang} built={today} />}
      <StateBox {...props} />
    </div>
  );
}
