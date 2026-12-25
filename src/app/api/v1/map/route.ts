import { database } from "@/lib/db";
import { todayInJapan } from "@/lib/dates";
import { type Bounds, mapEvents } from "@/lib/queries";
import { BadRequest, filters, integer, respond } from "@/lib/request";

function area(text: string): Bounds {
  const values = text.split(",").map(Number);
  const [west, south, east, north] = values as [number, number, number, number];
  const complete = values.length === 4 && values.every(Number.isFinite);
  if (!complete || west >= east || south >= north || south < -90 || north > 90) {
    throw new BadRequest("bbox must be west,south,east,north");
  }
  return { west, south, east, north };
}

export function GET(request: Request): Response {
  return respond(request, (params) => {
    const bounds = area(params.get("bbox") ?? "");
    const wanted = filters(params);
    if (!wanted.from && !wanted.to) wanted.from = todayInJapan();
    return mapEvents(database(), bounds, integer(params, "zoom", 0, 20), wanted);
  });
}
