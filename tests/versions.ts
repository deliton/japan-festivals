import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Manifest } from "@/lib/updates";

export function makeVersions() {
  const folder = mkdtempSync(join(tmpdir(), "yoibi-"));
  execFileSync("python3", ["scripts/data/tests/make_versions.py", folder], {
    stdio: ["ignore", "ignore", "inherit"],
    env: { ...process.env, PYTHONPATH: "scripts/data" },
  });
  const manifest = JSON.parse(readFileSync(join(folder, "data", "manifest.json"), "utf8")) as Manifest;
  let copies = 0;
  return {
    manifest,
    file: (name: string) => readFileSync(join(folder, "data", name)),
    open: (version: number) => new DatabaseSync(join(folder, `v${version}.sqlite`), { readOnly: true }),
    copy: (version: number) => {
      const path = join(folder, `copy-${++copies}.sqlite`);
      copyFileSync(join(folder, `v${version}.sqlite`), path);
      return new DatabaseSync(path);
    },
  };
}

export function severalYears() {
  const copy = makeVersions().copy(1);
  copy.exec(`INSERT INTO occurrence SELECT id + 10, event_id, year + 1, replace(start_date, '2027', '2028'), replace(end_date, '2027', '2028'), month,
    state, NULL, NULL, checked_on FROM occurrence WHERE year = 2027`);
  return copy;
}
