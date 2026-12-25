import { database } from "@/lib/db";
import { todayInJapan } from "@/lib/dates";
import { mapEvents } from "@/lib/queries";
import { BadRequest, filters, integer, respond } from "@/lib/request";

export function GET(request: Request): Response {
  return respond(request, (params) => {
    const [west, south, east, north, ...rest] = (params.get("bbox") ?? "").split(",").map(Number);
    const valid = [west, south, east, north].every((value) => value !== undefined && Number.isFinite(value));
    if (!valid || rest.length > 0 || west! >= east! || south! >= north! || south! < -90 || north! > 90) {
      throw new BadRequest("bbox must be west,south,east,north");
    }
    const wanted = filters(params);
    if (!wanted.from && !wanted.to) wanted.from = todayInJapan();
    const bounds = { west: west!, south: south!, east: east!, north: north! };
    return mapEvents(database(), bounds, integer(params, "zoom", 0, 20), wanted);
  });
}
