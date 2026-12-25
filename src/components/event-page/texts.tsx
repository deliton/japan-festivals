import type { ReactNode } from "react";
import type { Lang } from "@/lib/dates";
import type { EventDetail, EventSummary, EventText, SourcedText, TextSource } from "@/lib/types";
import ui from "../ui/ui.module.css";
import { EVENT_PAGE } from "./copy";
import styles from "./page.module.css";

type Link = Pick<TextSource, "name" | "title" | "url">;

const ARTICLE = /^https:\/\/\w+\.wikipedia\.org\/wiki\/([^?#]+)/;

export function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.part}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function Paragraphs({ text }: { text: string | null }) {
  return (text ?? "")
    .split(/\n+/)
    .filter(Boolean)
    .map((paragraph) => <p key={paragraph}>{paragraph}</p>);
}

const articleOf = (url: string): string | null => {
  const path = ARTICLE.exec(url)?.[1];
  return path ? decodeURIComponent(path).replaceAll("_", " ") : null;
};

const sourceLabel = ({ name, title }: Link, lang: Lang): string =>
  title ? EVENT_PAGE[lang].article(name, title) : name;

function BasedOn({ sources, lang }: { sources: readonly Link[]; lang: Lang }) {
  const words = EVENT_PAGE[lang];
  if (sources.length === 0) return null;
  return (
    <p className={styles.basedOn}>
      {words.basedOn}
      {sources.map((source, index) => (
        <span key={source.url}>
          {index > 0 && words.separator}
          <a href={source.url} rel="noopener">
            {sourceLabel(source, lang)}
          </a>
        </span>
      ))}
    </p>
  );
}

function placeTitle({ place_kind }: EventSummary, lang: Lang): string {
  const { shrine, temple, venue } = EVENT_PAGE[lang].shrine;
  if (place_kind === "shrine") return shrine;
  return place_kind === "temple" ? temple : venue;
}

const ownSources = ({ origin, source_name: name, source_url: url }: EventText): Link[] =>
  origin === "own" && name && url ? [{ name, title: articleOf(url), url }] : [];

function OwnText({ event, text, lang }: { event: EventSummary; text: EventText; lang: Lang }) {
  const words = EVENT_PAGE[lang];
  const isPlace = text.history_subject === "place";
  const sources = <BasedOn sources={ownSources(text)} lang={lang} />;
  return (
    <>
      {text.about && (
        <Part title={event.type === "fireworks" ? words.aboutFireworks : words.about}>
          <Paragraphs text={text.about} />
          {!text.history && sources}
        </Part>
      )}
      {text.history && (
        <Part title={isPlace ? placeTitle(event, lang) : words.festival}>
          {isPlace && <p className={ui.muted}>{words.shrineNote}</p>}
          <Paragraphs text={text.history} />
          {sources}
        </Part>
      )}
    </>
  );
}

function OtherText({ title, note, text, lang }: { title: string; note: string; text: SourcedText; lang: Lang }) {
  return (
    <Part title={title}>
      <p className={ui.muted}>{note}</p>
      <Paragraphs text={text.about} />
      <Paragraphs text={text.history} />
      <BasedOn sources={text.sources} lang={lang} />
    </Part>
  );
}

const inLang = <Text extends { lang: Lang }>(texts: readonly Text[] | undefined, lang: Lang): Text | undefined =>
  texts?.find((text) => text.lang === lang);

function ownText({ texts, place_texts }: EventDetail, lang: Lang): EventText | null {
  const text = inLang(texts, lang);
  if (!text) return null;
  const isTold = text.history_subject === "place" && inLang(place_texts, lang);
  const shown = isTold ? { ...text, history: null } : text;
  return shown.about || shown.history ? shown : null;
}

export function Texts({ detail, lang }: { detail: EventDetail; lang: Lang }) {
  const words = EVENT_PAGE[lang];
  const { event, kind } = detail;
  const own = ownText(detail, lang);
  const place = inLang(detail.place_texts, lang);
  const general = inLang(kind?.texts, lang);
  return (
    <>
      {own && <OwnText event={event} text={own} lang={lang} />}
      {!own && <p className={ui.muted}>{event.type === "fireworks" ? words.noTextFireworks : words.noText}</p>}
      {place && <OtherText title={placeTitle(event, lang)} note={words.shrineNote} text={place} lang={lang} />}
      {kind && general && (
        <OtherText
          title={words.kindOf(lang === "ja" ? kind.name_ja : kind.name_en)}
          note={words.kindNote}
          text={general}
          lang={lang}
        />
      )}
    </>
  );
}
