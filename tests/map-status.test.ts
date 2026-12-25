import { describe, expect, test } from "vitest";
import { type MapStatus, nextStatus, type Signal, signalOf, START } from "@/components/map/status";

const after = (signals: Signal[], from: MapStatus = START) =>
  signals.reduce((status, signal) => nextStatus(status, { signal, attempt: status.attempt }), from);

describe("the map gives way to the panel", () => {
  test("when the tile server does not answer", () => {
    expect(after(["serverDown"])).toMatchObject({ phase: "failed", trouble: "tiles" });
  });

  test("when every tile fails, but not after the first failure alone", () => {
    expect(after(["tileError", "tileError"]).phase).toBe("loading");
    expect(after(["tileError", "tileError", "settled"])).toMatchObject({ phase: "failed", trouble: "tiles" });
  });

  test("when nothing usable has arrived in time", () => {
    expect(after(["settled", "timeout"])).toMatchObject({ phase: "failed", trouble: "slow" });
  });

  test("when the browser has no WebGL", () => {
    expect(after(["noWebgl"])).toMatchObject({ phase: "failed", trouble: "webgl" });
  });

  test("when the script does not load", () => {
    expect(after(["scriptError"])).toMatchObject({ phase: "failed", trouble: "script" });
  });

  test("when the festivals cannot be read, even with the map already up", () => {
    expect(after(["pointsError"])).toMatchObject({ phase: "failed", trouble: "points" });
    expect(after(["tile", "pointsError"])).toMatchObject({ phase: "failed", trouble: "points" });
  });
});

test("one good tile is enough, and later trouble does not take the map away", () => {
  const up = after(["tileError", "tile"]);
  expect(up.phase).toBe("ready");
  expect(after(["tileError", "settled", "serverDown", "timeout", "scriptError"], up)).toEqual(up);
});

test("a tile that arrives after giving up on a slow connection brings the map back", () => {
  expect(after(["timeout", "tile"])).toMatchObject({ phase: "ready", trouble: null });
  expect(after(["serverDown", "tile"]).phase).toBe("failed");
});

test("trying again starts over and ignores what the old attempt still sends", () => {
  const again = after(["timeout", "retry"]);
  expect(again).toEqual({ phase: "loading", trouble: null, attempt: 2, tileErrors: 0 });
  expect(nextStatus(again, { signal: "tile", attempt: 1 })).toBe(again);
  expect(nextStatus(again, { signal: "timeout", attempt: 1 })).toBe(again);
  expect(nextStatus(again, { signal: "tile", attempt: 2 }).phase).toBe("ready");
});

test("an error of the map is read by where it comes from", () => {
  expect(signalOf({ sourceId: "base" }, "base")).toBe("serverDown");
  expect(signalOf({ sourceId: "base", tile: {} }, "base")).toBe("tileError");
  expect(signalOf({ message: "Worker failed to load. Check that the worker URL is correct." }, "base")).toBe(
    "scriptError",
  );
  expect(signalOf({ sourceId: "events" }, "base")).toBeNull();
  expect(signalOf({ message: "a glyph is missing" }, "base")).toBeNull();
});
