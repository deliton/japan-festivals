export interface Venue {
  lat: number;
  lon: number;
  events: number;
}

export interface Light {
  x: number;
  y: number;
  events: number;
}

interface Size {
  width: number;
  height: number;
  margin: number;
}

const middle = (values: readonly number[]) => (Math.min(...values) + Math.max(...values)) / 2;

const span = (values: readonly number[]) => Math.max(Math.max(...values) - Math.min(...values), 0.01);

export function placeLights(venues: readonly Venue[], { width, height, margin }: Size): Light[] {
  if (venues.length === 0) return [];
  const lats = venues.map(({ lat }) => lat);
  const lons = venues.map(({ lon }) => lon);
  const squeeze = Math.cos((middle(lats) * Math.PI) / 180);
  const scale = Math.min((width - 2 * margin) / (span(lons) * squeeze), (height - 2 * margin) / span(lats));
  return venues.map(({ lat, lon, events }) => ({
    x: Math.round((width / 2 + (lon - middle(lons)) * squeeze * scale) * 10) / 10,
    y: Math.round((height / 2 - (lat - middle(lats)) * scale) * 10) / 10,
    events,
  }));
}
