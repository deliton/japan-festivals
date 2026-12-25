import {
  addProtocol,
  type AllPaintProperties,
  type GeoJSONSource,
  Map as MapLibre,
  type MapSourceDataEvent,
  Marker,
  setWorkerUrl,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Lang } from "@/lib/dates";
import { type MarkerData, markerOf } from "./markers";
import type { MapPoint } from "./points";
import { type MapTrouble, type Signal, signalOf } from "./status";
import { BASE, CLOSEST, dataFor, layersOf, mapStyle, PLATINUM, POINT_SOURCES } from "./style";
import { type Box, boxOf } from "./view";

setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
if (process.env.NEXT_PUBLIC_PREVIEW === "1") addProtocol("never", () => new Promise(() => undefined));

const CLOSE_ENOUGH = 14;
const EDGE = 60;
const AROUND = { top: EDGE, right: 84, bottom: EDGE, left: EDGE };
const CARD_HEIGHT = 200;
const BY_PERSON = { byPerson: true };
const DEPTH = { cluster: "1", pin: "2", platinum: "3", chosen: "4" };

export interface PlacedMarker {
  key: string;
  element: HTMLElement;
  data: MarkerData | null;
}

export interface EngineOptions {
  container: HTMLElement;
  lang: Lang;
  label: string;
  dark: boolean;
  points: readonly MapPoint[];
  start: Box;
  tiles?: string | undefined;
  onStart: (engine: MapEngine) => void;
  onSignal: (signal: Signal) => void;
  onMarkers: (markers: PlacedMarker[]) => void;
  onArea: (area: Box) => void;
}

function depthOf(data: MarkerData | null): string {
  if (!data || data.key === "chosen") return DEPTH.chosen;
  return data.platinum ? DEPTH.platinum : DEPTH[data.kind];
}

function sameMarker(old: MarkerData | null, now: MarkerData | null | undefined): boolean {
  if (!old || !now) return old === now;
  return old.count === now.count && old.lon === now.lon && old.lat === now.lat;
}

export class MapEngine {
  #map: MapLibre;
  #options: EngineOptions;
  #placed = new Map<string, { marker: Marker; data: MarkerData | null }>();
  #fixed = new Map<string, { lon: number; lat: number; data: MarkerData | null }>();
  #points: readonly MapPoint[];
  #start: Box;
  #dark: boolean;

  constructor(options: EngineOptions) {
    const { container, lang, label, dark, points, start, tiles } = options;
    this.#options = options;
    this.#points = points;
    this.#start = start;
    this.#dark = dark;
    this.#map = new MapLibre({
      container,
      style: mapStyle(dark, lang, points, tiles && new URL(tiles, window.location.href).href),
      bounds: [...start] as [number, number, number, number],
      fitBoundsOptions: { padding: AROUND, maxZoom: CLOSE_ENOUGH },
      maxZoom: CLOSEST,
      minZoom: 3,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      renderWorldCopies: false,
      locale: { "Map.Title": label },
    });
    this.#map.touchZoomRotate.disableRotation();
    this.#map.keyboard.disableRotation();
    this.#listen();
  }

  #listen() {
    const { onStart, onSignal, onArea } = this.#options;
    this.#map.once("style.load", () => onStart(this));
    this.#map.on("error", (event) => {
      const { sourceId, tile } = event as MapTrouble;
      const signal = signalOf({ sourceId, tile, message: event.error.message }, BASE);
      if (signal) onSignal(signal);
    });
    this.#map.on("sourcedata", ({ sourceId, tile }: MapSourceDataEvent) => {
      if (sourceId === BASE && tile) onSignal(tile.latestFeatureIndex ? "tile" : "tileError");
    });
    this.#map.on("idle", () => onSignal("settled"));
    this.#map.on("render", () => this.#refresh());
    this.#map.on("moveend", (event) => {
      if (!event.originalEvent && !("byPerson" in event)) return;
      const bounds = this.#map.getBounds();
      onArea([bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()]);
    });
  }

  #visible(): Map<string, { lon: number; lat: number; data: MarkerData | null }> | null {
    const found = new Map(this.#fixed);
    const bounds = this.#map.getBounds();
    for (const source of POINT_SOURCES) {
      if (!this.#map.getSource(source) || !this.#map.isSourceLoaded(source)) return null;
      for (const { properties, geometry } of this.#map.querySourceFeatures(source)) {
        if (geometry.type !== "Point") continue;
        const data = markerOf(properties, geometry.coordinates, source, source === PLATINUM);
        if (bounds.contains([data.lon, data.lat])) found.set(data.key, { lon: data.lon, lat: data.lat, data });
      }
    }
    return found;
  }

  #refresh() {
    const found = this.#visible();
    if (!found) return;
    let changed = false;
    for (const [key, { marker, data }] of this.#placed) {
      if (sameMarker(data, found.get(key)?.data)) continue;
      marker.remove();
      this.#placed.delete(key);
      changed = true;
    }
    for (const [key, { lon, lat, data }] of found) {
      if (this.#placed.has(key)) continue;
      const element = document.createElement("div");
      element.style.zIndex = depthOf(data);
      this.#placed.set(key, { marker: new Marker({ element }).setLngLat([lon, lat]).addTo(this.#map), data });
      changed = true;
    }
    if (changed) this.#publish();
  }

  #publish() {
    const markers = [...this.#placed].map(([key, { marker, data }]) => ({ key, element: marker.getElement(), data }));
    this.#options.onMarkers(markers);
  }

  #clear() {
    for (const { marker } of this.#placed.values()) marker.remove();
    this.#placed.clear();
  }

  #fit(box: Box, closest: number, by?: object) {
    this.#map.fitBounds([...box] as [number, number, number, number], { padding: AROUND, maxZoom: closest }, by);
  }

  #whenStyled(apply: () => void) {
    if (this.#map.getSource(BASE)) apply();
    else this.#map.once("style.load", apply);
  }

  update(points: readonly MapPoint[], start: Box) {
    if (points !== this.#points) {
      this.#points = points;
      this.#whenStyled(() => {
        for (const source of POINT_SOURCES)
          void this.#map.getSource<GeoJSONSource>(source)?.setData(dataFor(source, points));
      });
      this.#clear();
      this.#publish();
    }
    if (start !== this.#start) {
      this.#start = start;
      this.#fit(start, CLOSE_ENOUGH);
    }
  }

  setDark(dark: boolean) {
    if (dark === this.#dark) return;
    this.#dark = dark;
    this.#whenStyled(() => this.#paint());
  }

  #paint() {
    for (const { id, paint } of layersOf(this.#dark, this.#options.lang)) {
      const names = Object.keys(paint ?? {}) as (keyof AllPaintProperties)[];
      for (const name of names) this.#map.setPaintProperty(id, name, (paint as AllPaintProperties)[name]);
    }
  }

  fix(key: string, spot: { lon: number; lat: number; data: MarkerData | null } | null) {
    this.#placed.get(key)?.marker.remove();
    this.#placed.delete(key);
    if (spot) this.#fixed.set(key, spot);
    else this.#fixed.delete(key);
    this.#publish();
    this.#map.triggerRepaint();
  }

  zoomBy(steps: number) {
    this.#map.zoomTo(this.#map.getZoom() + steps, undefined, BY_PERSON);
  }

  open({ box }: MarkerData): boolean {
    if (this.#map.getZoom() > CLOSEST - 0.5) return false;
    this.#fit(box, CLOSEST, BY_PERSON);
    return true;
  }

  showAll() {
    this.#fit(boxOf(this.#points), CLOSE_ENOUGH);
  }

  goTo({ lon, lat }: { lon: number; lat: number }) {
    this.#map.easeTo({ center: [lon, lat], zoom: Math.max(this.#map.getZoom(), CLOSE_ENOUGH - 1), offset: [0, -EDGE] });
  }

  uncover({ lon, lat }: { lon: number; lat: number }) {
    const { y } = this.#map.project([lon, lat]);
    const hidden = y - (this.#map.getContainer().clientHeight - CARD_HEIGHT);
    if (hidden > 0) this.#map.panBy([0, hidden]);
  }

  remove() {
    this.#clear();
    this.#map.remove();
  }
}
