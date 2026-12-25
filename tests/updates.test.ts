import { describe, expect, it } from "vitest";
import { applyDelta, contentHash, type Delta, readDelta } from "@/lib/delta";
import { must } from "@/lib/must";
import { eventDetail, listEvents, metaValue } from "@/lib/queries";
import { type Manifest, planUpdate } from "@/lib/updates";
import { makeVersions } from "./versions";

const versions = makeVersions();
const { manifest } = versions;
const roomy: Manifest = { ...manifest, max_chain_share: 1 };
const load = (index: number): Delta => {
  const info = must(manifest.deltas[index]);
  return readDelta(versions.file(info.file), info.sha256);
};
const hash = (version: number) => must(metaValue(versions.open(version), "content_sha256"));
const holding = (content_sha256: string, schema_version = manifest.schema_version) => ({
  content_sha256,
  schema_version,
});
const everything = (db: ReturnType<typeof versions.open>) => listEvents(db, {}, 5000).items;
const found = (db: ReturnType<typeof versions.open>, query: string) =>
  listEvents(db, { query }).items.map((row) => row.name_ja);

describe("update plan", () => {
  it("chains the deltas a phone has missed", () => {
    expect(planUpdate(roomy, holding(hash(1)))).toMatchObject({
      action: "delta",
      files: [
        { from: hash(1), to: hash(2) },
        { from: hash(2), to: hash(3) },
      ],
    });
    expect(planUpdate(roomy, holding(hash(2)))).toMatchObject({
      action: "delta",
      files: [{ from: hash(2), to: hash(3) }],
    });
    expect(planUpdate(roomy, holding(hash(3)))).toEqual({ action: "none" });
  });

  it("falls back to the whole file", () => {
    const whole = { action: "full", file: manifest.full };
    expect(planUpdate({ ...roomy, deltas: roomy.deltas.slice(1) }, holding(hash(1)))).toEqual(whole);
    expect(planUpdate(roomy, holding("unknown"))).toEqual(whole);
    expect(planUpdate({ ...roomy, max_chain_share: 0.000001 }, holding(hash(1)))).toEqual(whole);
  });
});

describe("update plan of an unusual app", () => {
  it("downloads nothing for an app that knows another schema", () => {
    expect(planUpdate(roomy, holding(hash(1), 1))).toEqual({ action: "app_update_needed" });
  });

  it("downloads the whole file after a delta that failed", () => {
    expect(planUpdate(roomy, { ...holding(hash(1)), deltaFailed: true })).toEqual({
      action: "full",
      file: manifest.full,
    });
    expect(planUpdate(roomy, { ...holding(hash(3)), deltaFailed: true })).toEqual({ action: "none" });
  });

  it("does not run in circles on a broken chain", () => {
    const [step] = roomy.deltas;
    const circle = {
      ...roomy,
      deltas: [
        { ...must(step), from: "a", to: "b" },
        { ...must(step), from: "b", to: "a" },
      ],
    };
    expect(planUpdate(circle, holding("a")).action).toBe("full");
  });
});

describe("delta", () => {
  it("hashes like the build script", () => {
    for (const version of [1, 2, 3]) {
      const db = versions.open(version);
      expect(contentHash(db)).toBe(metaValue(db, "content_sha256"));
    }
    expect(manifest.content_sha256).toBe(hash(3));
  });

  it("ends in the same content, search and map as a full build", () => {
    const db = versions.copy(1);
    expect(found(db, "試験花火")).toEqual([]);
    applyDelta(db, load(0));
    applyDelta(db, load(1));
    const whole = versions.open(3);
    expect(metaValue(db, "content_sha256")).toBe(hash(3));
    expect(metaValue(db, "updated_on")).toBe(manifest.updated_on);
    expect(everything(db)).toEqual(everything(whole));
    for (const query of ["塩屋 盆踊り", "てすとよみ", "六甲ファミリー", "試験花火", "神社", "Kobe"]) {
      expect(found(db, query), query).toEqual(found(whole, query));
    }
    expect(found(db, "てすとよみ")).toEqual(["塩屋 盆踊り"]);
    expect(found(db, "六甲ファミリー")).toEqual([]);
    expect(
      listEvents(db, { near: { places: [{ lat: 34.5, lon: 134.9 }], radiusKm: 1 } }).items.map((row) => row.name_ja),
    ).toEqual(["塩屋 盆踊り"]);
    db.exec("INSERT INTO event_search (event_search) VALUES ('integrity-check')");
    expect(db.prepare("PRAGMA integrity_check").get()).toEqual({ integrity_check: "ok" });
  });
});

const texts = (db: ReturnType<typeof versions.open>, name: string) => {
  const [event] = listEvents(db, { query: name }).items;
  const { kind, place_texts } = must(eventDetail(db, must(event).id, "2027-01-01"));
  return { kind: kind?.texts[0]?.about, place: place_texts[0]?.about };
};

describe("texts of places and kinds", () => {
  it("change with the update, and change the hash of the festivals that show them", () => {
    const db = versions.copy(1);
    const before = db.prepare("SELECT id, texts_sha256 FROM event WHERE festival_kind = 'bon_dance'").all();
    expect(texts(db, "海神社 盆踊り").place).toBe("見本：海の神をまつる神社です。");
    expect(load(0).tables).toHaveProperty("kind_text");
    applyDelta(db, load(0));
    const after = db.prepare("SELECT id, texts_sha256 FROM event WHERE festival_kind = 'bon_dance'").all();
    expect(texts(db, "海神社 盆踊り").kind).toBe("見本：新しい説明です。");
    expect(after.filter((row, index) => row.texts_sha256 === before[index]?.texts_sha256)).toEqual([]);
    applyDelta(db, load(1));
    expect(texts(db, "海神社 盆踊り")).toEqual({ kind: "見本：新しい説明です。", place: undefined });
    expect(texts(db, "みなとHANABI").kind).toBeUndefined();
  });
});

describe("delta content", () => {
  it("brings the new state and the text", () => {
    const db = versions.copy(1);
    applyDelta(db, load(0));
    const [event] = listEvents(db, { query: "塩屋 盆踊り" }).items;
    expect(event?.state).toBe("confirmed");
    expect(eventDetail(db, must(event).id, "2027-01-01")?.texts[0]?.about).toBe("試験用の文章です。");
    expect(listEvents(db, { query: "真陽盆おどり大会" }).items.map((row) => row.state)).toEqual(["cancelled"]);
  });

  it("refuses damaged, skipped and wrong deltas and leaves the database as it was", () => {
    const info = must(manifest.deltas[0]);
    const damaged = versions.file(info.file);
    damaged[damaged.length - 1] = must(damaged[damaged.length - 1]) ^ 1;
    expect(() => readDelta(damaged, info.sha256)).toThrow("damaged");
    const db = versions.copy(1);
    const before = contentHash(db);
    expect(() => applyDelta(db, load(1))).toThrow("another version");
    expect(() => applyDelta(db, { ...load(0), to: "0" })).toThrow("does not match");
    expect(() =>
      applyDelta(db, { ...load(0), tables: { sqlite_master: { columns: [], upsert: [], delete: [] } } }),
    ).toThrow("Unknown tables");
    expect(contentHash(db)).toBe(before);
    expect(metaValue(db, "content_sha256")).toBe(hash(1));
    applyDelta(db, load(0));
    expect(metaValue(db, "content_sha256")).toBe(hash(2));
  });
});
