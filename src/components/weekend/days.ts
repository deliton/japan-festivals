import { addDays } from "@/lib/dates";
import { holidays } from "../calendar/holidays";

export interface Days {
  from: string;
  to: string;
}

const isHoliday = (day: string): boolean => holidays(Number(day.slice(0, 4))).has(day);

function daysOffAround(saturday: string): Days {
  let from = saturday;
  let to = addDays(saturday, 1);
  while (isHoliday(addDays(from, -1))) from = addDays(from, -1);
  while (isHoliday(addDays(to, 1))) to = addDays(to, 1);
  return { from, to };
}

function comingSaturday(today: string): string {
  return addDays(today, 6 - new Date(`${today}T00:00:00Z`).getUTCDay());
}

export interface Weekends {
  now: Days;
  next: Days;
  since: string;
}

export function weekendsAt(today: string): Weekends {
  const saturday = comingSaturday(today);
  const last = daysOffAround(addDays(saturday, -7));
  const isOn = last.to >= today;
  const first = isOn ? addDays(saturday, -7) : saturday;
  const { from, to } = daysOffAround(first);
  return {
    now: { from: from < today ? today : from, to },
    next: daysOffAround(addDays(first, 7)),
    since: addDays(daysOffAround(addDays(first, -7)).to, 1),
  };
}
