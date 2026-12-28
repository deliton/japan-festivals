import type { Tier } from "@/lib/types";
import type { CardEvent } from "../event/types";

export interface DayCount {
  date: string;
  total: number;
  fireworks: number;
  confirmed: number;
  uncertain: number;
  tier: Tier;
}

export interface MonthEntry {
  month: string;
  total: number;
  open: boolean;
}

export interface RankedEvents {
  events: CardEvent[];
  total: number;
  cancelled: number;
  rest: number;
}

export interface ChosenDay extends RankedEvents {
  date: string;
  previous: string | null;
  next: string | null;
}

export interface CalendarMonth {
  month: string;
  previous: string | null;
  next: string | null;
  year: MonthEntry[];
  days: ReadonlyMap<string, DayCount>;
  total: number;
  undated: RankedEvents;
  chosen: ChosenDay | null;
  upcoming: DayCount | null;
  empty: boolean;
}
