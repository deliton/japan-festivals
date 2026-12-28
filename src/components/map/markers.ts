import type { Lang } from "@/lib/dates";
import type { EventType, Tier } from "@/lib/types";
import { rankName } from "../rank/copy";
import { MARKERS } from "./copy";
import { isApproximate, isUnconfirmed, type MapPoint, type PointCollection } from "./points";
import type { Box } from "./view";

interface LeafProperties {
  id: number;
  matsuri: number;
  fireworks: number;
  unsure: number;
  rough: number;
  tier: number;
  x: number;
  y: number;
}

const sum = (name: keyof LeafProperties) => ["+", ["get", name]];
const reach = (operator: "min" | "max", name: "x" | "y" | "tier") => [operator, ["get", name]];

export const CLUSTER_PROPERTIES = {
  matsuri: sum("matsuri"),
  fireworks: sum("fireworks"),
  unsure: sum("unsure"),
  rough: sum("rough"),
  tier: reach("max", "tier"),
  lowest: reach("min", "tier"),
  west: reach("min", "x"),
  south: reach("min", "y"),
  east: reach("max", "x"),
  north: reach("max", "y"),
};

export function leaves(points: readonly MapPoint[]): PointCollection<LeafProperties> {
  return {
    type: "FeatureCollection",
    features: points.map((point) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [point.lon, point.lat] },
      properties: {
        id: point.id,
        matsuri: Number(point.type === "matsuri"),
        fireworks: Number(point.type === "fireworks"),
        unsure: Number(isUnconfirmed(point)),
        rough: Number(isApproximate(point)),
        tier: point.tier,
        x: point.lon,
        y: point.lat,
      },
    })),
  };
}

export interface MarkerData {
  key: string;
  kind: "cluster" | "pin";
  id: number | null;
  lon: number;
  lat: number;
  count: number;
  matsuri: number;
  type: EventType;
  tier: Tier;
  unconfirmed: boolean;
  approximate: boolean;
  box: Box;
}

const reader = (values: Record<string, unknown>) => (name: string) => Number(values[name] ?? 0);

function identityOf(values: Record<string, unknown>, source: string) {
  const read = reader(values);
  return values.cluster === true
    ? {
        key: `${source}-cluster-${read("cluster_id")}`,
        id: null,
        count: read("point_count"),
        box: [read("west"), read("south"), read("east"), read("north")] as const,
      }
    : {
        key: `${source}-event-${read("id")}`,
        id: read("id"),
        count: 1,
        box: [read("x"), read("y"), read("x"), read("y")] as const,
      };
}

export function markerOf(
  values: Record<string, unknown>,
  [lon = 0, lat = 0]: readonly number[],
  source: string,
): MarkerData {
  const read = reader(values);
  const identity = identityOf(values, source);
  const { box } = identity;
  const together = box[0] === box[2] && box[1] === box[3];
  return {
    ...identity,
    kind: together ? "pin" : "cluster",
    lon: together ? box[0] : lon,
    lat: together ? box[1] : lat,
    matsuri: read("matsuri"),
    type: read("matsuri") > 0 ? "matsuri" : "fireworks",
    tier: (together || read("lowest") > 0 ? read("tier") : 0) as Tier,
    unconfirmed: read("unsure") > 0,
    approximate: read("rough") > 0,
  };
}

export function chosenMarker(chosen: readonly MapPoint[]): MarkerData | null {
  const [first] = chosen;
  if (!first) return null;
  const matsuri = chosen.filter(({ type }) => type === "matsuri").length;
  return {
    key: "chosen",
    kind: "pin",
    id: chosen.length === 1 ? first.id : null,
    lon: first.lon,
    lat: first.lat,
    count: chosen.length,
    matsuri,
    type: matsuri > 0 ? "matsuri" : "fireworks",
    tier: chosen.reduce<Tier>((highest, { tier }) => (tier > highest ? tier : highest), 0),
    unconfirmed: chosen.some(isUnconfirmed),
    approximate: chosen.some(isApproximate),
    box: [first.lon, first.lat, first.lon, first.lat],
  };
}

export const covers = (marker: MarkerData, point: MapPoint | undefined): boolean =>
  marker.kind === "pin" && marker.box[0] === point?.lon && marker.box[1] === point?.lat;

export function sizeOf(count: number): 36 | 44 | 56 {
  if (count < 10) return 36;
  return count < 100 ? 44 : 56;
}

export function countLabel(count: number, lang: Lang): string {
  if (lang === "ja" || count < 1000) return count.toLocaleString(lang);
  return `${(Math.floor(count / 100) / 10).toLocaleString("en")}k`;
}

const GAP = 3;

interface RingShares {
  radius: number;
  whole: number;
  matsuri: number;
  fireworks: number;
  turn: number;
}

export function ringOf(size: number, share: number): RingShares {
  const radius = size / 2 - 3;
  const whole = 2 * Math.PI * radius;
  if (share === 0 || share === 1)
    return { radius, whole, matsuri: whole * share, fireworks: whole * (1 - share), turn: 0 };
  const matsuri = Math.min(Math.max(share * whole, 3 * GAP), whole - 3 * GAP);
  return { radius, whole, matsuri: matsuri - GAP, fireworks: whole - matsuri - GAP, turn: matsuri };
}

export function labelOf(marker: MarkerData, points: ReadonlyMap<number, MapPoint>, lang: Lang): string {
  const words = MARKERS[lang];
  const count = marker.count.toLocaleString(lang);
  const point = marker.id === null ? undefined : points.get(marker.id);
  if (marker.kind === "cluster") {
    const cluster = words.cluster(
      count,
      marker.matsuri.toLocaleString(lang),
      (marker.count - marker.matsuri).toLocaleString(lang),
    );
    return [cluster, rankName(marker.tier, lang)].filter(Boolean).join(words.comma);
  }
  const parts = [
    point ? `${point.name}${words.comma}${point.when}` : words.together(count),
    rankName(marker.tier, lang),
    marker.unconfirmed && words.unconfirmed,
    marker.approximate && words.approximate,
  ];
  return parts.filter(Boolean).join(words.comma);
}
