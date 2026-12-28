import { daysBetween } from "./dates";
import { type EventSummary, RANK_NAMES, type Rank, type RankName, type Tier } from "./types";

export function rankOf(name: RankName): Rank;
export function rankOf(name: RankName | undefined): Rank | undefined;
export function rankOf(name: RankName | undefined): Rank | undefined {
  return name && ((RANK_NAMES.indexOf(name) + 1) as Rank);
}

const HALF_A_MONTH = 15;

type Dated = Pick<EventSummary, "start_date" | "end_date" | "tier">;

export const tierOfItsDays = ({ start_date, end_date, tier }: Dated): Tier =>
  start_date && end_date && daysBetween(start_date, end_date) < HALF_A_MONTH ? tier : 0;
