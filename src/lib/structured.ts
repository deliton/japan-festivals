import type { Lang } from "./dates";
import { editionDays } from "./edition";
import { eventPath, SITE, SITE_URL, X_ACCOUNT } from "./site";
import { eventName, streetText } from "./text";
import type { Dated, EventDetail, EventImage, EventSummary } from "./types";

function placeOf(event: EventSummary, lang: Lang) {
  const { lat, lon, position_precision: precision } = event;
  const isExact = lat !== null && lon !== null && (precision === "point" || precision === "venue");
  const street = streetText(event, lang);
  return {
    "@type": "Place",
    name: lang === "en" && event.place_en ? event.place_en : event.place_ja,
    address: {
      "@type": "PostalAddress",
      addressCountry: "JP",
      addressRegion: lang === "ja" ? event.prefecture_ja : event.prefecture_en,
      addressLocality: lang === "ja" ? event.city_ja : event.city_en,
      ...(street && { streetAddress: street }),
    },
    ...(isExact && { geo: { "@type": "GeoCoordinates", latitude: lat, longitude: lon } }),
  };
}

const showsFestival = ({ kind }: EventImage): boolean => kind === "event" || kind === "organiser" || kind === "visitor";

const isAnnounced = ({ start_date, state }: Dated): boolean =>
  start_date !== null && (state === "confirmed" || state === "cancelled");

export function structuredData(
  detail: Pick<EventDetail, "event" | "images" | "occurrences">,
  lang: Lang,
  description: string,
): object[] {
  const { event, images } = detail;
  const days = editionDays(detail);
  const photos = images.filter(showsFestival).map(({ url }) => url);
  return (days.length > 1 ? days : [event]).filter(isAnnounced).map((day) => ({
    "@context": "https://schema.org",
    "@type": "Event",
    name: eventName(event, lang),
    description,
    startDate: day.start_date,
    endDate: day.end_date,
    eventStatus: `https://schema.org/${day.state === "cancelled" ? "EventCancelled" : "EventScheduled"}`,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    url: `${SITE_URL}${eventPath(event, lang)}`,
    ...(photos.length > 0 && { image: photos }),
    location: placeOf(event, lang),
  }));
}

const latest = (occurrences: EventDetail["occurrences"]): string | undefined =>
  occurrences
    .map(({ checked_on }) => checked_on)
    .toSorted()
    .at(-1);

export function festivalPageData(
  { event, occurrences }: Pick<EventDetail, "event" | "occurrences">,
  lang: Lang,
  description: string,
): object {
  const name = eventName(event, lang);
  const others = [event.name_ja, event.reading, event.name_en].filter((other) => other && other !== name);
  const url = `${SITE_URL}${eventPath(event, lang)}`;
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${url}#page`,
    url,
    name,
    description,
    inLanguage: lang,
    dateModified: latest(occurrences),
    isPartOf: { "@id": `${SITE_URL}/#website` },
    about: { "@type": "Thing", name, ...(others.length > 0 && { alternateName: [...new Set(others)] }) },
    contentLocation: placeOf(event, lang),
  };
}

export function siteData(lang: Lang): object {
  const other = SITE[lang === "ja" ? "en" : "ja"];
  const { name, fullName, summary } = SITE[lang];
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: `${SITE_URL}/`,
    name: fullName,
    alternateName: [name, other.fullName, other.name, new URL(SITE_URL).host],
    description: summary,
    inLanguage: ["ja", "en"],
    publisher: {
      "@type": "Organization",
      "@id": `${SITE_URL}/#publisher`,
      name,
      alternateName: other.name,
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/app-icon/512.png`,
      sameAs: [`https://x.com/${X_ACCOUNT}`],
    },
  };
}

export function listData(name: string, path: string, events: readonly EventSummary[], lang: Lang): object {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    url: `${SITE_URL}${path}`,
    numberOfItems: events.length,
    itemListElement: events.map((event, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: eventName(event, lang),
      url: `${SITE_URL}${eventPath(event, lang)}`,
    })),
  };
}
