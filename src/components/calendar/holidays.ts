import { addDays } from "@/lib/dates";

const FIXED: readonly [number, number][] = [
  [1, 1],
  [2, 11],
  [2, 23],
  [4, 29],
  [5, 3],
  [5, 4],
  [5, 5],
  [8, 11],
  [11, 3],
  [11, 23],
];

const MONDAYS: readonly [month: number, nth: number][] = [
  [1, 2],
  [7, 3],
  [9, 3],
  [10, 2],
];

const iso = (year: number, month: number, day: number) =>
  `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();

function nthMonday(year: number, month: number, nth: number): string {
  const first = iso(year, month, 1);
  return addDays(first, ((8 - weekday(first)) % 7) + 7 * (nth - 1));
}

function equinoxes(year: number): [string, string] {
  const drift = 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4);
  return [iso(year, 3, Math.floor(20.8431 + drift)), iso(year, 9, Math.floor(23.2488 + drift))];
}

function substitutes(named: ReadonlySet<string>): string[] {
  return [...named]
    .filter((day) => weekday(day) === 0)
    .map((sunday) => {
      let day = addDays(sunday, 1);
      while (named.has(day)) day = addDays(day, 1);
      return day;
    });
}

function sandwiched(named: ReadonlySet<string>): string[] {
  return [...named]
    .map((day) => addDays(day, 1))
    .filter((day) => !named.has(day) && weekday(day) !== 0 && named.has(addDays(day, 1)));
}

const known = new Map<number, ReadonlySet<string>>();

export function holidays(year: number): ReadonlySet<string> {
  const saved = known.get(year);
  if (saved) return saved;
  const named = new Set([
    ...FIXED.map(([month, day]) => iso(year, month, day)),
    ...MONDAYS.map(([month, nth]) => nthMonday(year, month, nth)),
    ...equinoxes(year),
  ]);
  const every = new Set([...named, ...substitutes(named), ...sandwiched(named)]);
  known.set(year, every);
  return every;
}
