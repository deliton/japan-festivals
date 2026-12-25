import { database } from "@/lib/db";
import { todayInJapan } from "@/lib/dates";
import { nearEvents } from "@/lib/queries";
import { choice, filters, integer, number, respond } from "@/lib/request";

export function GET(request: Request): Response {
  return respond(request, (params) => {
    const today = todayInJapan();
    const wanted = filters(params);
    if (!wanted.from) wanted.from = today;
    return {
      items: nearEvents(database(), {
        ...wanted,
        today: wanted.from > today ? wanted.from : today,
        lat: number(params, "lat", 20, 46.5),
        lon: number(params, "lon", 122, 154),
        radiusKm: number(params, "radius_km", 0.1, 300, 20),
        sort: choice(params, "sort", ["best", "distance", "date"] as const) ?? "best",
        limit: integer(params, "limit", 1, 200, 50),
      }),
    };
  });
}
