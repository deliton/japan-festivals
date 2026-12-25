import { commons, type PhotoFile, type ShotName, SHOTS } from "@/components/landing/shots";
import { database } from "@/lib/db";
import { eventDetail } from "@/lib/queries";
import type { EventImage, EventSummary } from "@/lib/types";

interface Credited {
  image: EventImage;
  event: EventSummary;
}

export interface Shown extends Credited {
  name: ShotName;
}

const plain = (address: string | null) => decodeURIComponent(address ?? "");

function photoOf({ event, file }: PhotoFile, today: string): Credited[] {
  const found = eventDetail(database(), event, today);
  const image = found?.images.find(({ page_url }) => plain(page_url) === plain(commons(file)));
  return found && image ? [{ image, event: found.event }] : [];
}

export const credited = (files: readonly PhotoFile[], today: string): Credited[] =>
  files.flatMap((file) => photoOf(file, today));

export const shown = (names: readonly ShotName[], today: string): Shown[] =>
  names.flatMap((name) => photoOf(SHOTS[name], today).map((photo) => ({ name, ...photo })));

const lastDay = ({ end_date, year, month }: EventSummary): string =>
  end_date ?? (month ? `${year}-${String(month).padStart(2, "0")}-31` : "");

export function ahead(names: readonly ShotName[], today: string): Shown[] {
  return shown(names, today)
    .filter(({ event }) => event.state !== "cancelled" && lastDay(event) >= today)
    .toSorted((a, b) => lastDay(a.event).localeCompare(lastDay(b.event)));
}
