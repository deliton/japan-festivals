import type {
  DataDrivenPropertyValueSpecification,
  ExpressionSpecification,
  LayerSpecification,
  StyleSpecification,
} from "maplibre-gl";
import type { Lang } from "@/lib/dates";
import { CLUSTER_PROPERTIES, leaves } from "./markers";
import type { MapPoint } from "./points";

export const BASE = "base";
export const HERE = "here";
const EVENTS = "events";
export const PLATINUM = "platinum";
export const POINT_SOURCES = [EVENTS, PLATINUM] as const;

export const CLOSEST = 17;
const TILES = "https://tiles.openfreemap.org/planet";
const GLYPHS = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";
const CLUSTER_RADIUS = 44;

const LIGHT = {
  land: "#fafbfd",
  sea: "#cbd9ea",
  line: "#c3cddd",
  rail: "#aeb8cc",
  green: "#edf3ee",
  text: "#4a5369",
  here: "#141b2e",
};

const DARK: typeof LIGHT = {
  land: "#222b44",
  sea: "#0a1430",
  line: "#37425f",
  rail: "#4a5678",
  green: "#22323f",
  text: "#aeb8cc",
  here: "#f2f5f9",
};

type Colours = typeof LIGHT;
type Width = DataDrivenPropertyValueSpecification<number>;

const isClass = (...classes: string[]): ExpressionSpecification => ["match", ["get", "class"], classes, true, false];
const overGround: ExpressionSpecification = ["!=", ["get", "brunnel"], "tunnel"];
const growing = (...stops: number[]): Width => ["interpolate", ["exponential", 1.4], ["zoom"], ...stops] as Width;

function ground({ land, sea, green }: Colours): LayerSpecification[] {
  return [
    { id: "land", type: "background", paint: { "background-color": land } },
    {
      id: "green",
      type: "fill",
      source: BASE,
      "source-layer": "landcover",
      minzoom: 7,
      filter: isClass("wood", "grass"),
      paint: { "fill-color": green },
    },
    {
      id: "water",
      type: "fill",
      source: BASE,
      "source-layer": "water",
      filter: overGround,
      paint: { "fill-color": sea },
    },
    {
      id: "river",
      type: "line",
      source: BASE,
      "source-layer": "waterway",
      minzoom: 9,
      filter: ["all", isClass("river", "canal"), overGround],
      paint: { "line-color": sea, "line-width": growing(9, 0.75, 14, 3) },
    },
  ];
}

function roads({ line, rail }: Colours): LayerSpecification[] {
  const road = (id: string, minzoom: number, classes: string[], width: Width): LayerSpecification => ({
    id,
    type: "line",
    source: BASE,
    "source-layer": "transportation",
    minzoom,
    filter: ["all", isClass(...classes), overGround],
    layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-color": line, "line-width": width },
  });
  return [
    road("lane", 13, ["minor", "tertiary"], growing(13, 0.75, 17, 5)),
    road("street", 9, ["primary", "secondary"], growing(9, 0.75, 14, 4, 17, 9)),
    road("highway", 6, ["motorway", "trunk"], growing(6, 0.75, 10, 2, 14, 6, 17, 11)),
    {
      id: "rail",
      type: "line",
      source: BASE,
      "source-layer": "transportation",
      minzoom: 8,
      filter: ["all", isClass("rail"), overGround, ["!", ["has", "service"]]],
      paint: { "line-color": rail, "line-width": growing(8, 0.75, 14, 2), "line-dasharray": [5, 2] },
    },
  ];
}

function borders({ line }: Colours): LayerSpecification[] {
  const border = (id: string, minzoom: number, levels: number[], width: Width): LayerSpecification => ({
    id,
    type: "line",
    source: BASE,
    "source-layer": "boundary",
    minzoom,
    filter: ["all", ["match", ["get", "admin_level"], levels, true, false], ["!=", ["get", "maritime"], 1]],
    paint: { "line-color": line, "line-width": width },
  });
  return [border("country", 0, [2], 1.5), border("prefecture", 3, [4], growing(3, 0.75, 10, 2))];
}

function nameIn(lang: Lang): ExpressionSpecification {
  const fields = lang === "ja" ? ["name:ja", "name"] : ["name:en", "name_en", "name:latin", "name"];
  return ["coalesce", ...fields.map((field) => ["get", field])] as ExpressionSpecification;
}

interface LabelRule {
  id: string;
  layer: "place" | "poi";
  from: number;
  to: number;
  filter: ExpressionSpecification;
  size: Width;
  strong?: boolean | undefined;
}

const LABELS: readonly LabelRule[] = [
  {
    id: "station-name",
    layer: "poi",
    from: 13,
    to: 24,
    filter: ["all", isClass("railway"), ["match", ["get", "subclass"], ["station", "halt"], true, false]],
    size: 12,
  },
  { id: "town-name", layer: "place", from: 11, to: 24, filter: isClass("village", "suburb", "quarter"), size: 12 },
  {
    id: "city-name",
    layer: "place",
    from: 6,
    to: 15,
    filter: isClass("city", "town", "borough"),
    size: growing(6, 12, 12, 16),
    strong: true,
  },
  {
    id: "prefecture-name",
    layer: "place",
    from: 4.5,
    to: 7,
    filter: isClass("state", "province"),
    size: 13,
    strong: true,
  },
];

function names({ text, land }: Colours, lang: Lang): LayerSpecification[] {
  return LABELS.map(({ id, layer, from, to, filter, size, strong }) => ({
    id,
    type: "symbol",
    source: BASE,
    "source-layer": layer,
    minzoom: from,
    maxzoom: to,
    filter,
    layout: {
      "text-field": nameIn(lang),
      "text-font": [strong ? "Noto Sans Bold" : "Noto Sans Regular"],
      "text-size": size,
      "text-max-width": 8,
      "text-padding": 6,
      "symbol-sort-key": ["coalesce", ["get", "rank"], 99],
    },
    paint: { "text-color": text, "text-halo-color": land, "text-halo-width": 1.5 },
  }));
}

function carriers(): LayerSpecification[] {
  return POINT_SOURCES.map((source) => ({
    id: `${source}-carrier`,
    type: "circle",
    source,
    paint: { "circle-radius": 1, "circle-opacity": 0 },
  }));
}

function around({ here }: Colours): LayerSpecification {
  return {
    id: "around-here",
    type: "circle",
    source: HERE,
    paint: {
      "circle-radius": ["interpolate", ["exponential", 2], ["zoom"], 9.5, 8, 17, 1448],
      "circle-color": here,
      "circle-opacity": 0.16,
      "circle-stroke-color": here,
      "circle-stroke-opacity": 0.6,
      "circle-stroke-width": 1.5,
    },
  };
}

export function layersOf(dark: boolean, lang: Lang): LayerSpecification[] {
  const colours = dark ? DARK : LIGHT;
  return [
    ...ground(colours),
    ...borders(colours),
    ...roads(colours),
    ...names(colours, lang),
    around(colours),
    ...carriers(),
  ];
}

export const dataFor = (source: string, points: readonly MapPoint[]) =>
  leaves(points.filter(({ is_platinum }) => (source === PLATINUM) === (is_platinum === 1)));

export function mapStyle(dark: boolean, lang: Lang, points: readonly MapPoint[], tiles = TILES): StyleSpecification {
  const clustered = (source: string) => ({
    type: "geojson" as const,
    data: dataFor(source, points),
    maxzoom: CLOSEST + 1,
    cluster: true,
    clusterMaxZoom: CLOSEST,
    clusterRadius: CLUSTER_RADIUS,
    clusterProperties: CLUSTER_PROPERTIES,
  });
  return {
    version: 8,
    glyphs: GLYPHS,
    sources: {
      [BASE]: { type: "vector", url: tiles },
      [HERE]: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      [EVENTS]: clustered(EVENTS),
      [PLATINUM]: clustered(PLATINUM),
    },
    layers: layersOf(dark, lang),
  };
}
