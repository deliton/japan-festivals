import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

interface FileInfo {
  file: string;
  bytes: number;
  sha256: string;
}

export interface Manifest {
  format: number;
  schema_version: number;
  data_version: number;
  content_sha256: string;
  full: FileInfo & { unpacked_bytes: number };
  deltas: (FileInfo & { from: number; to: number })[];
  max_chain_share: number;
}

export type Plan = { data_version: number; schema_version: number; content_sha256: string } & (
  | { action: "none" }
  | { action: "delta"; files: Manifest["deltas"]; bytes: number }
  | { action: "full"; file: Manifest["full"]; reason: "schema" | "too_old" | "smaller" | "newer_than_server" }
);

export function planUpdate(manifest: Manifest, version: number, schema: number): Plan {
  const { data_version, schema_version, content_sha256, full, deltas } = manifest;
  const base = { data_version, schema_version, content_sha256 };
  const whole = (reason: "schema" | "too_old" | "smaller" | "newer_than_server"): Plan => ({
    ...base,
    action: "full",
    file: full,
    reason,
  });
  if (schema !== schema_version) return whole("schema");
  if (version === data_version) return { ...base, action: "none" };
  if (version > data_version) return whole("newer_than_server");
  const files: Manifest["deltas"] = [];
  let at = version;
  while (at !== data_version) {
    const step = deltas.find((delta) => delta.from === at);
    if (!step) return whole("too_old");
    files.push(step);
    at = step.to;
  }
  const bytes = files.reduce((total, file) => total + file.bytes, 0);
  if (bytes > full.bytes * manifest.max_chain_share) return whole("smaller");
  return { ...base, action: "delta", files, bytes };
}

export const FILES_URL = process.env.YOIBI_FILES_URL ?? "/data/";

export function readManifest(
  folder = process.env.YOIBI_FILES ?? join(process.cwd(), "public", "data"),
): Manifest | null {
  const path = join(folder, "manifest.json");
  return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as Manifest) : null;
}
