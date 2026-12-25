import { daysBetween } from "@/lib/dates";
import { countDays } from "@/lib/days";
import { database } from "@/lib/db";
import { answer, FILTER_NAMES, filters, RequestError } from "@/lib/request";

const MOST_DAYS = 400;

export function GET(request: Request): Response {
  return answer(request, FILTER_NAMES, (params) => {
    const wanted = filters(params);
    const { from, to } = wanted;
    if (!from || !to) throw new RequestError("bad_parameter", "from and to are required", from ? "to" : "from");
    if (daysBetween(from, to) >= MOST_DAYS)
      throw new RequestError("bad_parameter", `to must be within ${MOST_DAYS} days of from`, "to");
    return countDays(database(), { ...wanted, from, to });
  });
}
