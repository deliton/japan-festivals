import type { Metadata } from "next";
import { AreaRows } from "@/components/areas/area-rows";
import styles from "@/components/areas/areas.module.css";
import {
  areaDescription,
  AREAS,
  localName,
  notCoveredText,
  pageHeading,
  pageTitle,
  yearText,
} from "@/components/areas/copy";
import { EventRows, yearAndTown } from "@/components/areas/event-rows";
import { MonthList } from "@/components/areas/month-list";
import { MoreLink } from "@/components/areas/more-link";
import { Trail } from "@/components/areas/trail";
import { planYear } from "@/components/areas/year";
import { YearChart } from "@/components/areas/year-chart";
import { EventGrid } from "@/components/event/event-grid";
import { AppNote } from "@/components/home/app-note";
import { Section } from "@/components/ui/section";
import ui from "@/components/ui/ui.module.css";
import { SoonLinks } from "@/components/soon/soon-links";
import { type Lang, todayInJapan } from "@/lib/dates";
import type { EventSummary } from "@/lib/types";
import { dataYear, eventsIn, isAhead, nextCards, onlyInOtherYears } from "../../_data/area-events";
import { byEvents, type FoundArea, nearbyAreas } from "../../_data/areas";
import { pageMetadata } from "../../_data/metadata";
import { areaShare } from "../../_data/share";
import { monthHref } from "./month-href";
import { NotCovered } from "./not-covered";

interface ViewProps {
  found: FoundArea;
  lang: Lang;
}

function load({ city, ward }: FoundArea) {
  const today = todayInJapan();
  const year = dataYear(today);
  const all = eventsIn((ward ?? city).code);
  return { today, year, all, events: all.filter((event) => event.year === year) };
}

function fullName({ city, ward }: FoundArea, lang: Lang): string {
  if (!ward) return localName(city, lang);
  return lang === "ja" ? `${city.name_ja}${ward.name_ja}` : `${ward.name_en}, ${city.name_en}`;
}

export function areaMetadata(found: FoundArea, lang: Lang): Metadata {
  const { events, year } = load(found);
  const name = fullName(found, lang);
  const covered = events.length > 0;
  return pageMetadata(
    lang,
    (found.ward ?? found.city).path,
    {
      title: pageTitle(pageHeading(name, lang, year, events.length), lang, events.length),
      description: covered ? areaDescription(name, events, year, lang) : notCoveredText(name, lang),
      picture: areaShare(found.prefecture, lang),
    },
    covered,
  );
}

interface EventsProps extends ViewProps {
  events: readonly EventSummary[];
  list: string;
}

function Coming({ found, lang, events, list }: EventsProps) {
  const words = AREAS[lang];
  const { all, today } = load(found);
  const ahead = all.filter((event) => isAhead(event, today)).length;
  const only = events.length === 1;
  const cards = only ? events : nextCards(all, today, "date");
  const map = { href: `/${lang}/map?city=${(found.ward ?? found.city).code}`, label: words.map };
  return (
    <Section title={only && ahead === 0 ? words.only : words.coming} more={map}>
      {cards.length === 0 && <p>{words.noneAhead}</p>}
      <div className={cards.length === 1 ? styles.single : undefined}>
        <EventGrid events={cards} lang={lang} today={today} />
      </div>
      {!found.ward && <SoonLinks lang={lang} path={found.city.path} />}
      {ahead > cards.length && <MoreLink href={list} label={words.allEvents(ahead)} />}
    </Section>
  );
}

function WholeYear({ found, lang, events, list }: EventsProps) {
  const words = AREAS[lang];
  const { year } = load(found);
  const plan = planYear(events);
  return (
    <Section
      title={words.year}
      more={{ href: `/${lang}/calendar?city=${(found.ward ?? found.city).code}`, label: words.calendar }}
    >
      <YearChart counts={plan.months.map((month) => month.length)} lang={lang} hrefOf={(month) => `#m${month}`} />
      <MonthList
        plan={plan}
        lang={lang}
        withWard={!found.ward && found.city.wards.length > 0}
        hrefOf={(month) => monthHref(list, year, month)}
      />
    </Section>
  );
}

function OtherYears({ found, lang }: ViewProps) {
  const { all, year } = load(found);
  const others = onlyInOtherYears(all, year);
  if (others.length === 0 || (!found.ward && found.city.wards.length > 0)) return null;
  return (
    <Section title={AREAS[lang].otherYears(year)}>
      <div className={styles.monthList}>
        <EventRows events={others} lang={lang} placeOf={yearAndTown} />
      </div>
    </Section>
  );
}

function Covered({ found, lang }: ViewProps) {
  const words = AREAS[lang];
  const { events, year } = load(found);
  const { city, ward } = found;
  const nearby = nearbyAreas(found);
  const props = { found, lang, events, list: `/${lang}/list?city=${(ward ?? city).code}` };
  return (
    <>
      <p className={styles.lead}>{yearText(events, year, lang)}</p>
      {!ward && city.wards.length > 0 && (
        <Section title={words.wards}>
          <AreaRows columns={3} lang={lang} items={byEvents(city.wards)} />
        </Section>
      )}
      <Coming {...props} />
      {events.length > 1 && <WholeYear {...props} />}
      <OtherYears found={found} lang={lang} />
      {nearby.length > 0 && (
        <Section title={words.nearby}>
          <AreaRows columns={4} lang={lang} items={nearby} />
        </Section>
      )}
    </>
  );
}

function trailOf({ prefecture, city, ward }: FoundArea, lang: Lang) {
  const top = { label: localName(prefecture, lang), href: `/${lang}${prefecture.path}` };
  if (!ward) return [top, { label: localName(city, lang) }];
  return [top, { label: localName(city, lang), href: `/${lang}${city.path}` }, { label: localName(ward, lang) }];
}

export function AreaView({ found, lang }: ViewProps) {
  const { events, year } = load(found);
  const name = fullName(found, lang);
  return (
    <div className={ui.page}>
      <Trail lang={lang} trail={trailOf(found, lang)} path={(found.ward ?? found.city).path} />
      <h1>{pageHeading(name, lang, year, events.length)}</h1>
      {events.length > 0 ? (
        <Covered found={found} lang={lang} />
      ) : (
        <NotCovered lang={lang} name={name} prefecture={found.prefecture.code} />
      )}
      <AppNote lang={lang} />
    </div>
  );
}
