import { database } from "@/lib/db";
import type { Bounds } from "@/lib/geo";
import { mapEvents, tooWide } from "@/lib/map";
import { answer, FILTER_NAMES, integer, type Params, RequestError, upcoming } from "@/lib/request";

const KNOWN = [...FILTER_NAMES, "bbox", "zoom"];

function bounds(params: Params): Bounds {
  const [west, south, east, north, ...rest] = (params.get("bbox") ?? "").split(",").map((part) => (part.trim() === "" ? Number.NaN : Number(part)));
  const sides = [west, south, east, north];
  const valid = rest.length === 0 && sides.every(Number.isFinite) && west! < east! && south! < north!;
  if (!valid || west! < -180 || east! > 180 || south! < -90 || north! > 90) {
    throw new RequestError("bad_parameter", "bbox must be west,south,east,north", "bbox");
  }
  return { west: west!, south: south!, east: east!, north: north! };
}

export function GET(request: Request): Response {
  return answer(request, KNOWN, (params, today) => {
    const [area, zoom] = [bounds(params), integer(params, "zoom", 0, 20)];
    if (tooWide(area, zoom)) throw new RequestError("bad_parameter", "bbox is too large for this zoom", "bbox");
    return mapEvents(database(), area, zoom, upcoming(params, today));
  });
}
