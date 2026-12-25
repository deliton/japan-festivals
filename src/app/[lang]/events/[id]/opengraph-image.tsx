import { notFound } from "next/navigation";
import { pageTitle } from "@/components/event-page/meta";
import { SHARE_SIZE, SHARE_TYPE } from "@/components/share/card";
import { eventShare } from "@/components/share/event-share";
import { isLang } from "@/lib/dates";
import { loadEvent } from "../../../_data/event-page";

export const revalidate = 3600;

interface Address {
  lang: string;
  id: string;
}

export function generateImageMetadata({ params: { lang, id } }: { params: Address }) {
  const detail = isLang(lang) ? loadEvent(id) : null;
  if (!isLang(lang) || !detail) return [];
  const { event } = detail;
  const version = [event.state, event.start_date ?? event.month ?? event.year, event.end_date]
    .filter(Boolean)
    .join("-");
  return [{ id: version, alt: pageTitle(event, lang), size: SHARE_SIZE, contentType: SHARE_TYPE }];
}

export default async function Image({ params }: { params: Promise<Address> }) {
  const { lang, id } = await params;
  const detail = isLang(lang) ? loadEvent(id) : null;
  if (!isLang(lang) || !detail) notFound();
  return eventShare(detail.event, lang);
}
