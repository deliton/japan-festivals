import Link from "next/link";
import { AdSlot } from "@/components/ad-slot";
import type { Lang } from "@/lib/dates";
import { FORMS_OPEN } from "../forms/open";
import { EVENT_PAGE } from "./copy";
import { unknownText } from "./facts";
import { FactsList } from "./facts-list";
import styles from "./page.module.css";
import { pastRows } from "./past";
import { showsEvent } from "./photos";
import { SourceList } from "./sources";
import { Part, Texts } from "./texts";
import type { EventDetail } from "@/lib/types";

function PhotoAsk({ detail, lang }: { detail: EventDetail; lang: Lang }) {
  const words = EVENT_PAGE[lang];
  const link = (
    <Link
      href={`/${lang}/photos/send?event=${detail.event.id}`}
      rel="nofollow"
      prefetch={false}
      className={showsEvent(detail) ? styles.textLink : styles.wide}
    >
      {words.sendPhoto}
    </Link>
  );
  if (showsEvent(detail)) return <div>{link}</div>;
  return (
    <aside className={styles.ask}>
      <p>{detail.event.type === "fireworks" ? words.photoAskFireworks : words.photoAsk}</p>
      {link}
    </aside>
  );
}

export function Story({ detail, lang, today }: { detail: EventDetail; lang: Lang; today: string }) {
  const words = EVENT_PAGE[lang];
  const past = pastRows(detail, lang);
  const unknown = unknownText(detail, lang, today);
  return (
    <div className={styles.story}>
      <Texts detail={detail} lang={lang} />
      {FORMS_OPEN && <PhotoAsk detail={detail} lang={lang} />}
      {past.length > 0 && (
        <Part title={words.past}>
          <FactsList facts={past.map(({ year, label, text }) => ({ key: `${year}${text}`, label, value: text }))} />
        </Part>
      )}
      {unknown && (
        <Part title={words.unknown}>
          <p>{unknown}</p>
        </Part>
      )}
      <AdSlot lang={lang} slot="event" shape="box" />
      <Part title={words.sources}>
        <SourceList sources={detail.sources} lang={lang} />
        <Link
          href={`/${lang}/report?event=${detail.event.id}`}
          rel="nofollow"
          prefetch={false}
          className={styles.textLink}
        >
          {words.report}
        </Link>
      </Part>
    </div>
  );
}
