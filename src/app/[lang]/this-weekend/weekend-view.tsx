import type { Metadata } from "next";
import { Fragment } from "react";
import styles from "@/components/areas/areas.module.css";
import { EventRows, townWith } from "@/components/areas/event-rows";
import { MoreLink } from "@/components/areas/more-link";
import { Trail } from "@/components/areas/trail";
import { EventGrid } from "@/components/event/event-grid";
import { AppNote } from "@/components/home/app-note";
import { AreaList } from "@/components/home/area-list";
import type { Crumb } from "@/components/ui/breadcrumb";
import { Section } from "@/components/ui/section";
import ui from "@/components/ui/ui.module.css";
import { daysText, monthsText, nearestSentences, nearestText, WEEKEND, weekendText } from "@/components/weekend/copy";
import type { Days } from "@/components/weekend/days";
import { addDays, type Lang } from "@/lib/dates";
import { placeText } from "@/lib/text";
import { pageMetadata } from "../../_data/metadata";
import { type Weekend, weekendAreas, weekendIn, weekendPath } from "../../_data/weekend";

export interface Place {
  code: string | null;
  name: string;
  path: string;
  coverage: string;
  trail: Crumb[];
  listed: boolean;
}

interface Props {
  place: Place;
  lang: Lang;
}

export function weekendMetadata({ code, name, path, listed }: Place, lang: Lang): Metadata {
  const { now, events, nearest } = weekendIn(code);
  return pageMetadata(
    lang,
    weekendPath(path),
    {
      title: `${WEEKEND[lang].heading(name)}${lang === "ja" ? "｜" : ": "}${daysText(now, lang)}`,
      description: [weekendText(name, now, events, lang), nearestText(nearest, lang)].join(" ").trim(),
    },
    listed,
  );
}

function listHref(code: string | null, { from, to }: Days, lang: Lang): string {
  const area = code === null ? {} : code.length === 2 ? { prefecture: code } : { city: code };
  return `/${lang}/list?${new URLSearchParams({ ...area, from, to }).toString()}`;
}

interface PartProps {
  weekend: Weekend;
  code: string | null;
  lang: Lang;
}

const placeIn = (code: string | null) => (code?.length === 5 ? townWith(true) : placeText);

const withDays = (title: string, days: Days, lang: Lang): string =>
  `${title}${lang === "ja" ? "　" : ": "}${daysText(days, lang)}`;

function Before({ weekend: { before, today, now }, code, lang }: PartProps) {
  if (before.length === 0) return null;
  return (
    <Section title={withDays(WEEKEND[lang].before, { from: today, to: addDays(now.from, -1) }, lang)}>
      <EventRows events={before} lang={lang} placeOf={placeIn(code)} />
    </Section>
  );
}

function ThisWeekend({ weekend: { events, cards, now, today }, code, lang }: PartProps) {
  const words = WEEKEND[lang];
  return (
    <>
      {cards.length > 0 && (
        <Section title={words.highlights} more={{ href: listHref(code, now, lang), label: words.list }}>
          <EventGrid events={cards} lang={lang} today={today} />
        </Section>
      )}
      {events.length > cards.length && (
        <Section title={words.all(events.length)}>
          <EventRows events={events} lang={lang} placeOf={placeIn(code)} />
        </Section>
      )}
    </>
  );
}

function NextWeekend({ weekend: { next, following, followingTotal }, code, lang }: PartProps) {
  const words = WEEKEND[lang];
  return (
    <Section title={withDays(words.next, next, lang)}>
      {following.length === 0 && <p>{words.noneNext}</p>}
      {following.length > 0 && <EventRows events={following} lang={lang} placeOf={placeIn(code)} />}
      {followingTotal > following.length && (
        <MoreLink href={listHref(code, next, lang)} label={words.all(followingTotal)} />
      )}
    </Section>
  );
}

function Later({ weekend: { later, today }, lang }: PartProps) {
  if (later.length === 0) return null;
  return (
    <Section title={WEEKEND[lang].later}>
      <EventGrid events={later} lang={lang} today={today} />
    </Section>
  );
}

function OtherAreas({ code, days, lang }: { code: string | null; days: Days; lang: Lang }) {
  const words = WEEKEND[lang];
  const areas = code?.length === 5 ? [] : weekendAreas(code, days);
  if (areas.length === 0) return null;
  return (
    <Section title={code ? words.cities : words.prefectures}>
      <AreaList areas={areas} lang={lang} />
    </Section>
  );
}

function Answer({ place: { name, coverage }, weekend, lang }: { place: Place; weekend: Weekend; lang: Lang }) {
  const { now, events, nearest, undated } = weekend;
  return (
    <>
      <p className={styles.lead}>
        {weekendText(name, now, events, lang)}{" "}
        {nearestSentences(nearest, lang).map(({ id, before, name: festival, isJapanese, after }) => (
          <Fragment key={id}>
            {before}
            <span lang={isJapanese ? "ja" : undefined}>{festival}</span>
            {after}{" "}
          </Fragment>
        ))}
        {undated > 0 && WEEKEND[lang].undated(undated, monthsText(now, lang))}
      </p>
      <p className={styles.lead}>{coverage}</p>
    </>
  );
}

export function WeekendView({ place, lang }: Props) {
  const words = WEEKEND[lang];
  const { code, name, path, trail } = place;
  const weekend = weekendIn(code);
  const parts = { weekend, code, lang };
  return (
    <div className={ui.page}>
      <Trail lang={lang} trail={[...trail, { label: words.trail }]} path={weekendPath(path)} />
      <h1>{words.heading(name)}</h1>
      <Answer place={place} weekend={weekend} lang={lang} />
      <ThisWeekend {...parts} />
      <Before {...parts} />
      <NextWeekend {...parts} />
      <Later {...parts} />
      <OtherAreas code={code} days={weekend.now} lang={lang} />
      <MoreLink href={`/${lang}${path || "/areas"}`} label={words.whole(name)} />
      <AppNote lang={lang} />
    </div>
  );
}
