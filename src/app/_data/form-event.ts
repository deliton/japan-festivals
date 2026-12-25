import type { FormEventName } from "@/components/forms/form-page";
import { type Lang, todayInJapan } from "@/lib/dates";
import { database } from "@/lib/db";
import { eventDetail } from "@/lib/queries";
import { eventName } from "@/lib/text";

export function formEvent(id: string | string[] | undefined, lang: Lang): FormEventName | null {
  if (typeof id !== "string" || !/^\d{1,12}$/.test(id)) return null;
  const event = eventDetail(database(), Number(id), todayInJapan())?.event;
  return event ? { id: event.id, name: eventName(event, lang) } : null;
}
