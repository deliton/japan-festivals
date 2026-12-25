import type { Lang } from "./dates";
import { eventPath, SITE, SITE_URL } from "./site";
import { eventName, streetText } from "./text";
import type { EventDetail, EventImage, EventSummary } from "./types";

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

export function structuredData(
  { event, images }: Pick<EventDetail, "event" | "images">,
  lang: Lang,
  description: string,
): object | null {
  if (!event.start_date || (event.state !== "confirmed" && event.state !== "cancelled")) return null;
  const photos = images.filter(showsFestival).map(({ url }) => url);
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: eventName(event, lang),
    description,
    startDate: event.start_date,
    endDate: event.end_date,
    eventStatus: `https://schema.org/${event.state === "cancelled" ? "EventCancelled" : "EventScheduled"}`,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    url: `${SITE_URL}${eventPath(event, lang)}`,
    ...(photos.length > 0 && { image: photos }),
    location: placeOf(event, lang),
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
  };
}
