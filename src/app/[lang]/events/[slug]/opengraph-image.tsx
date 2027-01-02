import { notFound } from "next/navigation";
import { pageTitle } from "@/components/event-page/meta";
import { SHARE_SIZE, SHARE_TYPE } from "@/components/share/card";
import { eventShare } from "@/components/share/event-share";
import { isLang, todayInJapan } from "@/lib/dates";
import { daysAhead } from "@/lib/edition";
import { loadEvent } from "../../../_data/event-page";

export const dynamic = "force-dynamic";

interface Address {
  lang: string;
  slug: string;
}

export function generateImageMetadata({ params: { lang, slug } }: { params: Address }) {
  const detail = isLang(lang) ? loadEvent(slug) : null;
  if (!isLang(lang) || !detail) return [];
  const { event } = detail;
  const ahead = daysAhead(detail, todayInJapan());
  const more = ahead.length > 1 ? ahead.length : null;
  const version = [event.state, event.start_date ?? event.month ?? event.year, event.end_date, more]
    .filter(Boolean)
    .join("-");
  return [{ id: version, alt: pageTitle(event, lang, ahead), size: SHARE_SIZE, contentType: SHARE_TYPE }];
}

export default async function Image({ params }: { params: Promise<Address> }) {
  const { lang, slug } = await params;
  const detail = isLang(lang) ? loadEvent(slug) : null;
  if (!isLang(lang) || !detail) notFound();
  return eventShare(detail, lang, daysAhead(detail, todayInJapan()).length > 1);
}
