import type { Lang } from "./dates";
import { eventPath, SITE_URL } from "./site";
import { eventName, placeText } from "./text";
import type { EventDetail, EventImage, EventSummary } from "./types";

function placeOf(event: EventSummary, lang: Lang) {
  const { lat, lon, position_precision: precision } = event;
  const isExact = lat !== null && lon !== null && (precision === "point" || precision === "venue");
  return {
    "@type": "Place",
    name: lang === "en" && event.place_en ? event.place_en : event.place_ja,
    address: {
      "@type": "PostalAddress",
      addressCountry: "JP",
      addressRegion: lang === "ja" ? event.prefecture_ja : event.prefecture_en,
      addressLocality: lang === "ja" ? event.city_ja : event.city_en,
      streetAddress: placeText(event, lang),
    },
    ...(isExact && { geo: { "@type": "GeoCoordinates", latitude: lat, longitude: lon } }),
  };
}

const showsFestival = ({ kind }: EventImage): boolean => kind === "event" || kind === "organiser" || kind === "visitor";

export function structuredData({ event, occurrences, images }: EventDetail, lang: Lang, description: string): object[] {
  const photos = images.filter(showsFestival).map(({ url }) => url);
  return occurrences
    .filter((item) => item.start_date && (item.state === "confirmed" || item.state === "cancelled"))
    .map((item) => ({
      "@context": "https://schema.org",
      "@type": "Event",
      name: eventName(event, lang),
      ...(item.year === event.year && { description }),
      startDate: item.start_date,
      endDate: item.end_date,
      eventStatus: `https://schema.org/${item.state === "cancelled" ? "EventCancelled" : "EventScheduled"}`,
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      url: `${SITE_URL}${eventPath(event, lang)}`,
      ...(photos.length > 0 && { image: photos }),
      location: placeOf(event, lang),
    }));
}
