import { shortWhen } from "@/components/event/when";
import type { CardEvent } from "@/components/event/types";
import type { Lang } from "@/lib/dates";
import { eventName, placeText } from "@/lib/text";

export const ROWS = 60;

type Kept = Pick<CardEvent, "id" | "type" | "state" | "motif" | "is_platinum" | "position_precision"> &
  Partial<Pick<CardEvent, "image_url" | "image_kind" | "image_credit">>;

export interface MapEvent extends Kept {
  name: string;
  slug: string;
  original?: string | undefined;
  when: string;
  place: string;
  lat: number | null;
  lon: number | null;
}

export interface MapPoint extends MapEvent {
  lat: number;
  lon: number;
}

interface PointFeature<Properties> {
  type: "Feature";
  geometry: { type: "Point"; coordinates: number[] };
  properties: Properties;
}

export interface PointCollection<Properties> {
  type: "FeatureCollection";
  features: PointFeature<Properties>[];
}

export type PointFile = PointCollection<Omit<MapEvent, "lat" | "lon">>;

export const isPlaced = (event: MapEvent): event is MapPoint => event.lat !== null && event.lon !== null;

export const isApproximate = ({ position_precision: precision }: Pick<MapEvent, "position_precision">): boolean =>
  precision !== "point" && precision !== "venue";

export const isUnconfirmed = ({ state }: Pick<MapEvent, "state">): boolean => state !== "confirmed";

export function mapEvent(event: CardEvent, lang: Lang, today: string): MapEvent {
  const name = eventName(event, lang);
  const original = eventName(event, "ja");
  return {
    id: event.id,
    name,
    slug: event[`slug_${lang}`],
    ...(name !== original && { original }),
    when: shortWhen(event, lang, today),
    place: placeText(event, lang),
    type: event.type,
    state: event.state,
    motif: event.motif,
    is_platinum: event.is_platinum,
    position_precision: event.position_precision,
    ...(event.image_url && { image_url: event.image_url, image_kind: event.image_kind }),
    ...(event.image_credit && { image_credit: event.image_credit }),
    lat: event.lat,
    lon: event.lon,
  };
}

export function toFile(events: readonly MapEvent[]): PointFile {
  const features = events.filter(isPlaced).map(({ lat, lon, ...properties }): PointFeature<typeof properties> => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: [lon, lat] },
    properties,
  }));
  return { type: "FeatureCollection", features };
}

export function fromFile(file: PointFile): MapPoint[] {
  return file.features.flatMap(({ geometry, properties }) => {
    const [lon, lat] = geometry.coordinates;
    return lon === undefined || lat === undefined ? [] : [{ ...properties, lat, lon }];
  });
}
