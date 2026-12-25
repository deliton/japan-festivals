import { database } from "@/lib/db";
import type { Bounds } from "@/lib/geo";
import { mapEvents, tooWide } from "@/lib/map";
import { answer, FILTER_NAMES, integer, RequestError, upcoming } from "@/lib/request";

const KNOWN = [...FILTER_NAMES, "bbox", "zoom"];

function area(text: string): Bounds {
  const values = text.split(",").map((part) => (part.trim() === "" ? Number.NaN : Number(part)));
  const [west, south, east, north] = values as [number, number, number, number];
  const complete = values.length === 4 && values.every(Number.isFinite);
  const onEarth = west >= -180 && east <= 180 && south >= -90 && north <= 90;
  if (!complete || !onEarth || west >= east || south >= north) {
    throw new RequestError("bad_parameter", "bbox must be west,south,east,north", "bbox");
  }
  return { west, south, east, north };
}

export function GET(request: Request): Response {
  return answer(request, KNOWN, (params, today) => {
    const [bounds, zoom] = [area(params.get("bbox") ?? ""), integer(params, "zoom", 0, 20)];
    if (tooWide(bounds, zoom)) throw new RequestError("bad_parameter", "bbox is too large for this zoom", "bbox");
    return mapEvents(database(), bounds, zoom, upcoming(params, today));
  });
}
