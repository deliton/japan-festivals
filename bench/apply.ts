import { createHash } from "node:crypto";
import { copyFileSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { it } from "vitest";
import { applyDelta, readDelta } from "@/lib/delta";

it("applies", () => {
  for (const count of [8500, 28000]) {
    const path = `bench/out/applied-${count}.sqlite`;
    copyFileSync(`bench/out/synthetic-${count}.sqlite`, path);
    const content = readFileSync(`bench/out/delta-${count}.json.gz`);
    const db = new DatabaseSync(path);
    const start = performance.now();
    applyDelta(db, readDelta(content, createHash("sha256").update(content).digest("hex")));
    console.log(count, "events: delta applied and checked in", Math.round(performance.now() - start), "ms");
  }
});
