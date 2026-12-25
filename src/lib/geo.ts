export interface Point {
  lat: number;
  lon: number;
}

export interface Bounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

const RAD = Math.PI / 180;

export function distanceKm(from: Point, to: Point): number {
  const a =
    Math.sin(((to.lat - from.lat) * RAD) / 2) ** 2 +
    Math.cos(from.lat * RAD) * Math.cos(to.lat * RAD) * Math.sin(((to.lon - from.lon) * RAD) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}

export function boxAround({ lat, lon }: Point, radiusKm: number): Bounds {
  const latSpan = radiusKm / 110.5;
  const lonSpan = radiusKm / (111.3 * Math.cos((Math.abs(lat) + latSpan) * RAD));
  return { west: lon - lonSpan, south: lat - latSpan, east: lon + lonSpan, north: lat + latSpan };
}
