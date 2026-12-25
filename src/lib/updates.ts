export interface UpdateFile {
  file: string;
  bytes: number;
  sha256: string;
}

export interface Manifest {
  format: number;
  schema_version: number;
  content_sha256: string;
  updated_on: string;
  events: number;
  base_url: string;
  full: UpdateFile & { unpacked_bytes: number };
  deltas: (UpdateFile & { from: string; to: string })[];
  max_chain_share: number;
}

export type UpdatePlan =
  | { action: "none" }
  | { action: "app_update_needed" }
  | { action: "delta"; files: Manifest["deltas"] }
  | { action: "full"; file: Manifest["full"] };

export interface Held {
  content_sha256: string;
  schema_version: number;
  deltaFailed?: boolean;
}

export function planUpdate(manifest: Manifest, held: Held): UpdatePlan {
  const { full, deltas, content_sha256 } = manifest;
  if (held.schema_version !== manifest.schema_version) return { action: "app_update_needed" };
  if (held.content_sha256 === content_sha256) return { action: "none" };
  if (held.deltaFailed) return { action: "full", file: full };
  const files: Manifest["deltas"] = [];
  let at = held.content_sha256;
  while (at !== content_sha256) {
    const step = deltas.find((delta) => delta.from === at);
    if (!step || files.includes(step)) return { action: "full", file: full };
    files.push(step);
    at = step.to;
  }
  const bytes = files.reduce((total, file) => total + file.bytes, 0);
  return bytes > full.bytes * manifest.max_chain_share ? { action: "full", file: full } : { action: "delta", files };
}
