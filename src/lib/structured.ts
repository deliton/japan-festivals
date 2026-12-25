import type { Lang } from "./dates";
import { eventPath, SITE_URL } from "./site";
import { eventName, placeText } from "./text";
import type { EventDetail } from "./types";

export function structuredData({ event, occurrences }: EventDetail, lang: Lang): object[] {
  const location = {
    "@type": "Place",
    name: lang === "en" && event.place_en ? event.place_en : event.place_ja,
    address: {
      "@type": "PostalAddress",
      addressCountry: "JP",
      addressRegion: lang === "ja" ? event.prefecture_ja : event.prefecture_en,
      streetAddress: placeText(event, lang),
    },
  };
  return occurrences
    .filter((item) => item.start_date && (item.state === "confirmed" || item.state === "cancelled"))
    .map((item) => ({
      "@context": "https://schema.org",
      "@type": "Event",
      name: eventName(event, lang),
      startDate: item.start_date,
      endDate: item.end_date,
      eventStatus: `https://schema.org/${item.state === "cancelled" ? "EventCancelled" : "EventScheduled"}`,
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      url: `${SITE_URL}${eventPath(event, lang)}`,
      location,
    }));
}
