import { EventRows } from "@/components/areas/event-rows";
import { MoreLink } from "@/components/areas/more-link";
import { Trail } from "@/components/areas/trail";
import { EventGrid } from "@/components/event/event-grid";
import { AppNote } from "@/components/home/app-note";
import { AreaList } from "@/components/home/area-list";
import { daysText, SOON, SOON_PAGE, venueText } from "@/components/soon/copy";
import type { Days, Period } from "@/components/soon/days";
import { SoonLinks } from "@/components/soon/soon-links";
import { JsonLd } from "@/components/ui/json-ld";
import { Section } from "@/components/ui/section";
import ui from "@/components/ui/ui.module.css";
import { addDays, type Lang } from "@/lib/dates";
import { listData } from "@/lib/structured";
import { areaFilters, kindOf } from "../../_data/area-filters";
import { type Soon, soonAreas, soonIn, soonPath, soonRegions } from "../../_data/soon";
import { Answer, NAMED } from "./answer";
import type { Place } from "./places";

interface PartProps {
  soon: Soon;
  period: Period;
  code: string | null;
  lang: Lang;
}

const INSIDE = "areas";

function wholeList(code: string | null, { from, to }: Days, lang: Lang, total?: number) {
  const words = SOON_PAGE[lang];
  if (kindOf(code) === "region") return { href: `#${INSIDE}`, label: words.eachPrefecture };
  const { prefecture, city } = areaFilters(code);
  const area = { ...(prefecture && { prefecture }), ...(city && { city }) };
  const href = `/${lang}/list?${new URLSearchParams({ ...area, from, to }).toString()}`;
  return { href, label: total === undefined ? words.list : words.rest(total) };
}

const withDays = (title: string, days: Days, lang: Lang): string =>
  `${title}${lang === "ja" ? "　" : ": "}${daysText(days, lang)}`;

function Before({ soon: { before, today, now }, lang }: PartProps) {
  if (before.length === 0) return null;
  return (
    <Section title={withDays(SOON_PAGE[lang].before, { from: today, to: addDays(now.from, -1) }, lang)}>
      <EventRows events={before} lang={lang} placeOf={venueText} />
    </Section>
  );
}

function Now({ soon: { events, total, cards, now, today }, period, code, lang }: PartProps) {
  const words = SOON_PAGE[lang];
  const isWhole = events.length === total;
  return (
    <>
      {cards.length > 0 && (
        <Section title={SOON[period][lang].highlights} more={wholeList(code, now, lang)}>
          <EventGrid events={cards} lang={lang} today={today} />
        </Section>
      )}
      {events.length > Math.min(cards.length, NAMED) && (
        <Section title={isWhole ? words.all(total) : words.main(events.length)}>
          <EventRows events={events} lang={lang} placeOf={venueText} />
          {!isWhole && <MoreLink {...wholeList(code, now, lang, total)} />}
        </Section>
      )}
    </>
  );
}

function Next({ soon: { next, following, followingTotal }, period, code, lang }: PartProps) {
  const words = SOON[period][lang];
  return (
    <Section title={withDays(words.next, next, lang)}>
      {following.length === 0 && <p>{words.noneNext}</p>}
      {following.length > 0 && <EventRows events={following} lang={lang} placeOf={venueText} />}
      {followingTotal > following.length && <MoreLink {...wholeList(code, next, lang, followingTotal)} />}
    </Section>
  );
}

function Later({ soon: { later, today }, lang }: PartProps) {
  if (later.length === 0) return null;
  return (
    <Section title={SOON_PAGE[lang].later}>
      <EventGrid events={later} lang={lang} today={today} />
    </Section>
  );
}

function OtherAreas({ code, soon, period, lang }: PartProps) {
  const words = SOON[period][lang];
  const kind = kindOf(code);
  if (kind === "city") return null;
  return (
    <div id={INSIDE}>
      {kind === "japan" && (
        <Section title={words.regions}>
          <AreaList areas={soonRegions(soon.now, period)} lang={lang} />
        </Section>
      )}
      <Section title={kind === "prefecture" ? words.cities : words.prefectures}>
        <AreaList areas={soonAreas(code, soon.now, period)} lang={lang} />
      </Section>
    </div>
  );
}

export function SoonView({ place, period, lang }: { place: Place; period: Period; lang: Lang }) {
  const words = SOON[period][lang];
  const { code, name, path, trail } = place;
  const soon = soonIn(period, code);
  const parts = { soon, period, code, lang };
  const here = soonPath(path, period);
  return (
    <div className={ui.page}>
      {soon.events.length > 0 && <JsonLd data={listData(words.heading(name), `/${lang}${here}`, soon.events, lang)} />}
      <Trail lang={lang} trail={[...trail, { label: words.trail }]} path={here} />
      <h1>{words.heading(name)}</h1>
      <Answer place={place} soon={soon} lang={lang} />
      <Now {...parts} />
      <Before {...parts} />
      <Next {...parts} />
      <Later {...parts} />
      <OtherAreas {...parts} />
      <SoonLinks lang={lang} path={path} except={period} />
      <MoreLink href={`/${lang}${path || "/areas"}`} label={SOON_PAGE[lang].whole(name)} />
      <AppNote lang={lang} />
    </div>
  );
}
