import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { AdSlot } from "@/components/ad-slot";
import { ImageCredits, Images } from "@/components/images";
import { type Lang, isLang, rangeText, todayInJapan } from "@/lib/dates";
import { database } from "@/lib/db";
import { eventDetail, isIndexable } from "@/lib/queries";
import { alternates } from "@/lib/site";
import { structuredData } from "@/lib/structured";
import { BASIS_TEXT, eventName, placeText, ruleText, STATE_LABEL, TYPE_LABEL, warningText, whenText } from "@/lib/text";
import type { EventDetail } from "@/lib/types";

export const revalidate = 3600;

export const generateStaticParams = () => [];

const load = cache((id: string): EventDetail | null =>
  /^\d{1,9}$/.test(id) ? eventDetail(database(), Number(id), todayInJapan()) : null,
);

const WORDS = {
  ja: { place: "場所", rule: "例年の時期", basis: "日付の根拠", alternative: "別の可能性", past: "これまでの開催日", about: "どんな祭り？", festival: "由来と歴史", shrine: "神社について", sources: "出典", checked: "確認日", cancelled: "中止", not_held: "開催なし", rough: "位置はおおよそです。", unread: "読み方は未確認", missing: "位置は未確認です。" },
  en: { place: "Place", rule: "Usually", basis: "Where this date comes from", alternative: "Could also be", past: "Past dates", about: "About", festival: "Origins and history", shrine: "About the shrine", sources: "Sources", checked: "checked", cancelled: "cancelled", not_held: "not held", rough: "The position is approximate.", unread: "Reading not verified", missing: "The position is not known yet." },
};

function summary({ event }: EventDetail, lang: Lang): string {
  return `${eventName(event, lang)}. ${whenText(event, lang)} (${STATE_LABEL[event.state][lang]}). ${placeText(event, lang)}.`;
}

export async function generateMetadata({ params }: PageProps<"/[lang]/events/[id]">): Promise<Metadata> {
  const { lang, id } = await params;
  const detail = isLang(lang) ? load(id) : null;
  if (!isLang(lang) || !detail) return {};
  const title = `${eventName(detail.event, lang)} ${detail.event.year}`;
  const description = summary(detail, lang);
  return {
    title,
    description,
    alternates: alternates(lang, `/events/${detail.event.id}`),
    openGraph: { title, description, url: `/${lang}/events/${detail.event.id}`, type: "article" },
    robots: isIndexable(detail.event) ? undefined : { index: false, follow: true },
  };
}

function Facts({ detail, lang }: { detail: EventDetail; lang: Lang }) {
  const words = WORDS[lang];
  const { event, rule, occurrences, past } = detail;
  const usual = rule ? ruleText(rule, lang) : null;
  const other = occurrences.find((item) => item.year === event.year && item.alternative_start);
  return (
    <dl>
      <dt>{words.place}</dt>
      <dd>
        {event.place_ja}{event.place_reading ? `（${event.place_reading}）` : ""}<br />{placeText(event, lang)}
        {!event.place_reading && event.place_kind === "shrine" && <><br /><small className="muted">{words.unread}</small></>}
        {["town", "town_group", "nearby"].includes(event.position_precision) && <><br /><small className="muted">{words.rough}</small></>}
        {event.position_precision === "unknown" && <><br /><small className="muted">{words.missing}</small></>}
      </dd>
      {usual && <><dt>{words.rule}</dt><dd>{usual}</dd></>}
      <dt>{words.basis}</dt>
      <dd>{BASIS_TEXT[event.basis]?.[lang]}</dd>
      {other && <><dt>{words.alternative}</dt><dd>{rangeText(other.alternative_start!, other.alternative_end!, lang)}</dd></>}
      {past.length > 0 && (
        <>
          <dt>{words.past}</dt>
          {past.map((item) => (
            <dd key={`${item.year}${item.main_day}`}>
              {item.main_day ? rangeText(item.main_day, item.main_day, lang) : `${item.year} (${item.state === "held" ? "" : words[item.state]})`}
            </dd>
          ))}
        </>
      )}
    </dl>
  );
}

export default async function Page({ params }: PageProps<"/[lang]/events/[id]">) {
  const { lang, id } = await params;
  if (!isLang(lang)) notFound();
  const detail = load(id);
  if (!detail) notFound();
  const { event, images, rule, sources, texts } = detail;
  const words = WORDS[lang];
  const warning = warningText(event, rule, lang);
  const text = texts.find((item) => item.lang === lang);
  return (
    <article>
      {structuredData(detail, lang).map((data, index) => (
        <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
      ))}
      <p className="muted">{TYPE_LABEL[event.type][lang]}</p>
      <h1>{eventName(event, lang)}</h1>
      {lang === "en" && <p lang="ja">{eventName(event, "ja")}</p>}
      <p><strong>{whenText(event, lang)}</strong> <span className="state">{STATE_LABEL[event.state][lang]}</span></p>
      {warning && <p className="warning">{warning}</p>}
      <Images event={event} images={images} lang={lang} />
      <Facts detail={detail} lang={lang} />
      {text?.about && <section><h2>{words.about}</h2><p>{text.about}</p></section>}
      {text?.history && <section><h2>{text.history_subject === "festival" ? words.festival : words.shrine}</h2><p>{text.history}</p></section>}
      <AdSlot lang={lang} slot="event" shape="box" />
      <h2>{words.sources}</h2>
      <ul>
        {sources.map((source) => (
          <li key={source.url}>
            <a href={source.url} rel="nofollow noopener">{lang === "ja" ? source.name_ja : source.name_en}</a>
            {" "}<small className="muted">({words.checked} {source.checked_on}{source.terms === "CC-BY-4.0" ? `; CC BY 4.0; ${source.attribution}` : ""})</small>
          </li>
        ))}
      </ul>
      <ImageCredits images={images} lang={lang} />
    </article>
  );
}
