import { integer, respond } from "@/lib/request";
import { FILES_URL, planUpdate, readManifest } from "@/lib/updates";

export function GET(request: Request): Response {
  const manifest = readManifest();
  if (!manifest) return Response.json({ error: "No published data" }, { status: 503 });
  return respond(
    request,
    (params) => ({
      base_path: FILES_URL,
      ...planUpdate(manifest, integer(params, "version", 0, 9_999_999_999), integer(params, "schema", 1, 1000)),
    }),
    "public, max-age=60, s-maxage=300",
  );
}
