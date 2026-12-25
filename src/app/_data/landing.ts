import { pageOf, type ShotName, SHOTS } from "@/components/landing/shots";
import { database } from "@/lib/db";
import { eventDetail } from "@/lib/queries";
import type { EventImage, EventSummary } from "@/lib/types";

export interface Shown {
  name: ShotName;
  image: EventImage;
  event: EventSummary;
}

const plain = (address: string | null) => decodeURIComponent(address ?? "");

export function shown(names: readonly ShotName[], today: string): Shown[] {
  return names.flatMap((name) => {
    const found = eventDetail(database(), SHOTS[name].event, today);
    const image = found?.images.find(({ page_url }) => plain(page_url) === plain(pageOf(name)));
    return found && image ? [{ name, image, event: found.event }] : [];
  });
}

const lastDay = ({ end_date, year, month }: EventSummary): string =>
  end_date ?? (month ? `${year}-${String(month).padStart(2, "0")}-31` : "");

export function ahead(names: readonly ShotName[], today: string): Shown[] {
  return shown(names, today)
    .filter(({ event }) => event.state !== "cancelled" && lastDay(event) >= today)
    .toSorted((a, b) => lastDay(a.event).localeCompare(lastDay(b.event)));
}
