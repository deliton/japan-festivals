import Link from "next/link";
import type { ReactNode } from "react";
import { AdSlot } from "@/components/ad-slot";
import type { Lang } from "@/lib/dates";
import { FORMS_OPEN } from "../forms/open";
import ui from "../ui/ui.module.css";
import { EVENT_PAGE } from "./copy";
import { unknownText } from "./facts";
import { FactsList } from "./facts-list";
import styles from "./page.module.css";
import { pastRows } from "./past";
import { showsEvent } from "./photos";
import { SourceList } from "./sources";
import type { EventDetail, EventSummary } from "@/lib/types";

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.part}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function Paragraphs({ text }: { text: string }) {
  return text
    .split(/\n+/)
    .filter(Boolean)
    .map((paragraph) => <p key={paragraph}>{paragraph}</p>);
}

function placeTitle({ place_kind }: EventSummary, lang: Lang): string {
  const { shrine, temple, venue } = EVENT_PAGE[lang].shrine;
  if (place_kind === "shrine") return shrine;
  return place_kind === "temple" ? temple : venue;
}

function Texts({ detail: { event, texts }, lang }: { detail: EventDetail; lang: Lang }) {
  const words = EVENT_PAGE[lang];
  const text = texts.find((item) => item.lang === lang);
  if (!text) return null;
  const isPlace = text.history_subject === "place";
  return (
    <>
      {text.about && (
        <Part title={event.type === "fireworks" ? words.aboutFireworks : words.about}>
          <Paragraphs text={text.about} />
        </Part>
      )}
      {text.history && (
        <Part title={isPlace ? placeTitle(event, lang) : words.festival}>
          {isPlace && <p className={ui.muted}>{words.shrineNote}</p>}
          <Paragraphs text={text.history} />
        </Part>
      )}
    </>
  );
}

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
