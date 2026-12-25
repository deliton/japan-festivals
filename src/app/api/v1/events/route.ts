import { database } from "@/lib/db";
import { todayInJapan } from "@/lib/dates";
import { listEvents } from "@/lib/queries";
import { filters, integer, respond } from "@/lib/request";

export function GET(request: Request): Response {
  return respond(request, (params) => {
    const wanted = filters(params);
    if (!wanted.from && !wanted.to) wanted.from = todayInJapan();
    return listEvents(
      database(),
      wanted,
      integer(params, "limit", 1, 200, 50),
      integer(params, "offset", 0, 1_000_000, 0),
    );
  });
}
