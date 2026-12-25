import type { Metadata } from "next";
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
import { daysText, nearestText, WEEKEND, weekendText } from "@/components/weekend/copy";
import type { Days } from "@/components/weekend/days";
import { type Lang, monthText } from "@/lib/dates";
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
  const { now, events, later } = weekendIn(code);
  return pageMetadata(
    lang,
    weekendPath(path),
    {
      title: `${WEEKEND[lang].heading(name)}${lang === "ja" ? "｜" : ": "}${daysText(now, lang)}`,
      description: [
        weekendText(name, now, events, lang),
        ...later.slice(0, 1).map((event) => nearestText(event, lang)),
      ].join(lang === "ja" ? "" : " "),
    },
    listed,
  );
}

function listHref(code: string | null, { from, to }: Days, lang: Lang): string {
  const area = code === null ? {} : code.length === 2 ? { prefecture: code } : { city: code };
  return `/${lang}/list?${new URLSearchParams({ ...area, from, to }).toString()}`;
}

function ThisWeekend({ weekend, code, lang }: { weekend: Weekend; code: string | null; lang: Lang }) {
  const words = WEEKEND[lang];
  const { events, cards, later, now, today } = weekend;
  if (events.length === 0)
    return (
      later.length > 0 && (
        <Section title={words.later}>
          <EventGrid events={later} lang={lang} today={today} />
        </Section>
      )
    );
  const everyCard = cards.length === events.length;
  return (
    <>
      {cards.length > 0 && (
        <Section title={words.highlights} more={{ href: listHref(code, now, lang), label: words.list }}>
          <EventGrid events={cards} lang={lang} today={today} />
        </Section>
      )}
      {!everyCard && (
        <Section title={words.all(events.length)}>
          <EventRows events={events} lang={lang} placeOf={code?.length === 5 ? townWith(true) : placeText} />
        </Section>
      )}
    </>
  );
}

function NextWeekend({ weekend, code, lang }: { weekend: Weekend; code: string | null; lang: Lang }) {
  const words = WEEKEND[lang];
  const { next, following, followingTotal } = weekend;
  return (
    <Section title={`${words.next}${lang === "ja" ? "　" : ": "}${daysText(next, lang)}`}>
      {following.length === 0 && <p>{words.noneNext}</p>}
      <EventRows events={following} lang={lang} placeOf={code?.length === 5 ? townWith(true) : placeText} />
      {followingTotal > following.length && (
        <MoreLink href={listHref(code, next, lang)} label={words.all(followingTotal)} />
      )}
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

export function WeekendView({ place, lang }: Props) {
  const words = WEEKEND[lang];
  const { code, name, path, coverage, trail } = place;
  const weekend = weekendIn(code);
  const { now, events, later, undated } = weekend;
  const [nearest] = later;
  const month = monthText(Number(now.from.slice(0, 4)), Number(now.from.slice(5, 7)), lang);
  return (
    <div className={ui.page}>
      <Trail lang={lang} trail={[...trail, { label: words.trail }]} path={weekendPath(path)} />
      <h1>{words.heading(name)}</h1>
      <p className={styles.lead}>
        {weekendText(name, now, events, lang)}
        {nearest && ` ${nearestText(nearest, lang)}`}
        {undated > 0 && ` ${words.undated(undated, month)}`}
      </p>
      <p className={styles.lead}>{coverage}</p>
      <ThisWeekend weekend={weekend} code={code} lang={lang} />
      <NextWeekend weekend={weekend} code={code} lang={lang} />
      <OtherAreas code={code} days={now} lang={lang} />
      <MoreLink href={`/${lang}${path || "/areas"}`} label={words.whole(name)} />
      <AppNote lang={lang} />
    </div>
  );
}
