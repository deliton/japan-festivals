import { describe, expect, it } from "vitest";
import { applyDelta, contentHash, type Delta, readDelta } from "@/lib/delta";
import { must } from "@/lib/must";
import { eventDetail, listEvents, metaValue, nearEvents } from "@/lib/queries";
import { type Manifest, planUpdate } from "@/lib/updates";
import { makeVersions } from "./versions";

const versions = makeVersions();
const { manifest } = versions;
const load = (index: number): Delta => {
  const info = must(manifest.deltas[index]);
  return readDelta(versions.file(info.file), info.sha256);
};
const everything = (db: ReturnType<typeof versions.open>) => listEvents(db, {}, 5000).items;
const found = (db: ReturnType<typeof versions.open>, query: string) =>
  listEvents(db, { query }).items.map((row) => row.name_ja);

describe("update plan", () => {
  it("chains the deltas a phone has missed", () => {
    const roomy: Manifest = { ...manifest, max_chain_share: 1 };
    expect(planUpdate(roomy, 1, 1)).toMatchObject({
      action: "delta",
      files: [
        { from: 1, to: 2 },
        { from: 2, to: 3 },
      ],
    });
    expect(planUpdate(roomy, 2, 1)).toMatchObject({ action: "delta", files: [{ from: 2, to: 3 }] });
    expect(planUpdate(roomy, 3, 1)).toMatchObject({ action: "none" });
  });

  it("falls back to the whole file", () => {
    expect(planUpdate({ ...manifest, deltas: manifest.deltas.slice(1) }, 1, 1)).toMatchObject({
      action: "full",
      reason: "too_old",
    });
    expect(planUpdate(manifest, 2, 2)).toMatchObject({ action: "full", reason: "schema" });
    expect(planUpdate(manifest, 9, 1)).toMatchObject({ action: "full", reason: "newer_than_server" });
    expect(planUpdate({ ...manifest, max_chain_share: 0.000001 }, 1, 1)).toMatchObject({
      action: "full",
      reason: "smaller",
    });
  });
});

describe("delta", () => {
  it("hashes like the build script", () => {
    for (const version of [1, 2, 3]) {
      const db = versions.open(version);
      expect(contentHash(db)).toBe(metaValue(db, "content_sha256"));
    }
  });

  it("ends in the same content, search and map as a full build", () => {
    const db = versions.copy(1);
    expect(found(db, "試験花火")).toEqual([]);
    applyDelta(db, load(0));
    applyDelta(db, load(1));
    const whole = versions.open(3);
    expect(metaValue(db, "data_version")).toBe("3");
    expect(everything(db)).toEqual(everything(whole));
    for (const query of ["塩屋 盆踊り", "てすとよみ", "六甲ファミリー", "試験花火", "神社", "Kobe"]) {
      expect(found(db, query), query).toEqual(found(whole, query));
    }
    expect(found(db, "てすとよみ")).toEqual(["塩屋 盆踊り"]);
    expect(found(db, "六甲ファミリー")).toEqual([]);
    const moved = { lat: 34.5, lon: 134.9, radiusKm: 1, today: "2027-10-01", sort: "distance", limit: 5 } as const;
    expect(nearEvents(db, moved).map((row) => row.name_ja)).toEqual(["塩屋 盆踊り"]);
    db.exec("INSERT INTO event_search (event_search) VALUES ('integrity-check')");
    expect(db.prepare("PRAGMA integrity_check").get()).toEqual({ integrity_check: "ok" });
  });

  it("brings the new state and the text", () => {
    const db = versions.copy(1);
    applyDelta(db, load(0));
    const [event] = listEvents(db, { query: "塩屋 盆踊り" }).items;
    expect(event?.state).toBe("confirmed");
    expect(eventDetail(db, must(event).id, "2027-01-01")?.texts[0]?.about).toBe("試験用の文章です。");
    expect(listEvents(db, { query: "真陽盆おどり大会" }).items.map((row) => row.state)).toEqual(["cancelled"]);
  });
});

describe("a wrong delta", () => {
  it("refuses damaged, skipped and wrong deltas and leaves the database as it was", () => {
    const info = must(manifest.deltas[0]);
    const damaged = versions.file(info.file);
    damaged.writeUInt8(damaged.readUInt8(damaged.length - 1) ^ 1, damaged.length - 1);
    expect(() => readDelta(damaged, info.sha256)).toThrow("damaged");
    const db = versions.copy(1);
    const before = contentHash(db);
    expect(() => applyDelta(db, load(1))).toThrow("another version");
    expect(() => applyDelta(db, { ...load(0), to_content_sha256: "0" })).toThrow("does not match");
    expect(() =>
      applyDelta(db, { ...load(0), tables: { sqlite_master: { columns: [], upsert: [], delete: [] } } }),
    ).toThrow("Unknown tables");
    expect(contentHash(db)).toBe(before);
    expect(metaValue(db, "data_version")).toBe("1");
    applyDelta(db, load(0));
    expect(metaValue(db, "data_version")).toBe("2");
  });
});
