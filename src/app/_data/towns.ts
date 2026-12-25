import type { NamedPoint } from "@/components/places/municipalities";
import type { Point } from "@/lib/geo";

interface Municipality {
  code: string;
  parent: string | null;
  name_ja: string;
  name_en: string;
  prefecture_ja: string;
  prefecture_en: string;
}

function pointsByCode(towns: string): Map<string, Point[]> {
  const [head = "", ...lines] = towns.trim().split(/\r?\n/);
  const columns = head.split(",");
  const [code, lat, lon] = ["city_code", "lat", "lon"].map((name) => columns.indexOf(name)) as [number, number, number];
  const found = new Map<string, Point[]>();
  for (const line of lines) {
    const cells = line.split(",");
    const city = cells[code] ?? "";
    const points = found.get(city) ?? [];
    found.set(city, points);
    points.push({ lat: Number(cells[lat]), lon: Number(cells[lon]) });
  }
  return found;
}

const mean = (values: readonly number[]): number =>
  Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 1e4) / 1e4;

function middle(points: readonly Point[]): Point {
  return { lat: mean(points.map(({ lat }) => lat)), lon: mean(points.map(({ lon }) => lon)) };
}

export function municipalityPoints(towns: string, municipalities: readonly Municipality[]): NamedPoint[] {
  const known = pointsByCode(towns);
  return municipalities.flatMap(({ code, name_ja, name_en, prefecture_ja, prefecture_en }) => {
    const parts = municipalities.filter((item) => item.code === code || item.parent === code);
    const points = parts.flatMap((item) => known.get(item.code) ?? []);
    if (points.length === 0) return [];
    return [{ ja: `${prefecture_ja}${name_ja}`, en: `${name_en}, ${prefecture_en}`, ...middle(points) }];
  });
}
