import { database } from "@/lib/db";
import { rankEvents } from "@/lib/ranked";
import { answer, choice, FILTER_NAMES, integer, rankingDay, upcoming } from "@/lib/request";

const KNOWN = [...FILTER_NAMES, "sort", "fold", "limit", "offset"];

export function GET(request: Request): Response {
  return answer(request, KNOWN, (params, today) => {
    const wanted = upcoming(params, today);
    return rankEvents(database(), wanted, {
      today: rankingDay(wanted, today),
      sort: choice(params, "sort", ["date", "best", "distance"]) ?? (wanted.near ? "best" : "date"),
      fold: choice(params, "fold", ["0", "1"]) === "1",
      limit: integer(params, "limit", 1, 100, 24),
      offset: integer(params, "offset", 0, 100_000, 0),
    });
  });
}
