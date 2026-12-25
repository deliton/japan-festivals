import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

test("the site serves the licence of the MapLibre version it uses", () => {
  const served = readFileSync("public/licences/maplibre-gl.txt", "utf8");
  expect(served).toBe(readFileSync("node_modules/maplibre-gl/LICENSE.txt", "utf8"));
});
