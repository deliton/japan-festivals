import { readFileSync } from "node:fs";
import { join } from "node:path";
import municipalities from "../../../data/municipalities.json";
import { municipalityPoints } from "../_data/towns";

export const dynamic = "force-static";

export function GET() {
  const towns = readFileSync(join(process.cwd(), "data", "geo", "towns.csv"), "utf8");
  return Response.json(municipalityPoints(towns, municipalities), {
    headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=604800" },
  });
}
