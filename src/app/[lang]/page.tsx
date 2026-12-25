import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { AdSlot, hasAd } from "@/components/ad-slot";
import { type Lang, isLang, todayInJapan } from "@/lib/dates";
import { database } from "@/lib/db";
import { cities, countEvents, type Filters, listEvents } from "@/lib/queries";
import { filters, integer, RequestError } from "@/lib/request";
import { alternates, SITE } from "@/lib/site";
import { eventName, placeText, STATE_LABEL, TYPE_LABEL, whenText } from "@/lib/text";
import type { EventSummary } from "@/lib/types";

const PAGE_SIZE = 30;

const WORDS = {
  ja: {
    heading: "近くの祭りと花火",
    from: "開始日",
    to: "終了日",
    city: "市区町村",
    all: "すべて",
    type: "種類",
    search: "キーワード",
    go: "探す",
    none: "条件に合う催しはありません。",
    next: "次へ",
    count: (n: number) => `${n}件`,
  },
  en: {
    heading: "Matsuri and fireworks",
    from: "From",
    to: "To",
    city: "City",
    all: "All",
    type: "Type",
    search: "Keyword",
    go: "Search",
    none: "No events match.",
    next: "Next",
    count: (n: number) => `${n} events`,
  },
};

function plain(values: Record<string, string | string[] | undefined>): URLSearchParams {
  const entries = Object.entries(values).flatMap(([key, value]) => (typeof value === "string" ? [[key, value]] : []));
  return new URLSearchParams(entries);
}

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const filtered = Object.keys(await searchParams).length > 0;
  return {
    title: { absolute: SITE[lang].title },
    description: SITE[lang].description,
    alternates: alternates(lang, ""),
    openGraph: { title: SITE[lang].title, description: SITE[lang].description, url: `/${lang}` },
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

function wantedFrom(query: URLSearchParams): { wanted: Filters; offset: number; valid: boolean } {
  try {
    const wanted = filters(query);
    return {
      wanted: { ...wanted, from: wanted.from ?? todayInJapan() },
      offset: integer(query, "offset", 0, 1_000_000, 0),
      valid: true,
    };
  } catch (error) {
    if (!(error instanceof RequestError)) throw error;
    return { wanted: { from: todayInJapan() }, offset: 0, valid: false };
  }
}

function SearchForm({ lang, query, from }: { lang: Lang; query: URLSearchParams; from: string | undefined }) {
  const words = WORDS[lang];
  return (
    <form action={`/${lang}`}>
      <label>
        {words.from}
        <input type="date" name="from" defaultValue={from} />
      </label>
      <label>
        {words.to}
        <input type="date" name="to" defaultValue={query.get("to") ?? ""} />
      </label>
      <label>
        {words.city}
        <select name="city" defaultValue={query.get("city") ?? ""}>
          <option value="">{words.all}</option>
          {cities(database()).map((city) => (
            <option key={city.code} value={city.code}>
              {lang === "ja" ? city.name_ja : city.name_en}
            </option>
          ))}
        </select>
      </label>
      <label>
        {words.type}
        <select name="type" defaultValue={query.get("type") ?? ""}>
          <option value="">{words.all}</option>
          <option value="matsuri">{TYPE_LABEL.matsuri[lang]}</option>
          <option value="fireworks">{TYPE_LABEL.fireworks[lang]}</option>
        </select>
      </label>
      <label>
        {words.search}
        <input type="search" name="q" defaultValue={query.get("q") ?? ""} />
      </label>
      <button type="submit">{words.go}</button>
    </form>
  );
}

function EventItem({ event, lang }: { event: EventSummary; lang: Lang }) {
  return (
    <li>
      <a href={`/${lang}/events/${event.id}`}>{eventName(event, lang)}</a>
      <div>
        {whenText(event, lang)} <span className="state">{STATE_LABEL[event.state][lang]}</span>
      </div>
      <div className="muted">
        {TYPE_LABEL[event.type][lang]} · {placeText(event, lang)}
      </div>
    </li>
  );
}

export default async function Page({ params, searchParams }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const query = plain(await searchParams);
  const { wanted, offset } = wantedFrom(query);
  const words = WORDS[lang];
  const page = listEvents(database(), wanted, PAGE_SIZE, offset);
  const following = new URLSearchParams(query);
  if (page.next !== null) following.set("offset", String(page.next));
  return (
    <>
      <h1>{words.heading}</h1>
      <SearchForm lang={lang} query={query} from={wanted.from} />
      <p className="muted">{words.count(countEvents(database(), wanted))}</p>
      {page.items.length === 0 && <p>{words.none}</p>}
      <ul className="events">
        {page.items.map((event, index) => (
          <Fragment key={event.occurrence_id}>
            <EventItem event={event} lang={lang} />
            {index === 5 && hasAd("list") && (
              <li>
                <AdSlot lang={lang} slot="list" />
              </li>
            )}
          </Fragment>
        ))}
      </ul>
      {page.next !== null && (
        <a href={`/${lang}?${following}`} rel="next">
          {words.next}
        </a>
      )}
    </>
  );
}
