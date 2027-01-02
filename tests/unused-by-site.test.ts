import { globSync, readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { expect, it } from "vitest";

const SCRIPTS = ["src/**/*.ts", "src/**/*.tsx", "next.config.ts"];
const IMPORT = /(?:from|import|import\()\s*"(\.{1,2}\/[^"]+)"/g;
const FOLDER = /process\.cwd\(\)((?:,\s*"[^"]+")+)/g;

const startsOf = (list: string) =>
  list
    .split("\n")
    .filter(Boolean)
    .map((name) => name.replace(/\*.*/, ""));

function readBy(file: string): string[] {
  const text = readFileSync(file, "utf8");
  const imported = Array.from(text.matchAll(IMPORT), ([, path = ""]) => resolve(dirname(file), path));
  const joined = Array.from(text.matchAll(FOLDER), ([, parts = ""]) =>
    resolve(...Array.from(parts.matchAll(/"([^"]+)"/g), ([, part = ""]) => part)),
  );
  return [...imported, ...joined].map((path) => relative(".", path)).filter((path) => !path.startsWith("src/"));
}

it("lists as unused nothing that a page reads, so that no change of the site goes without a build", () => {
  const read = globSync(SCRIPTS).flatMap(readBy);
  const unused = startsOf(readFileSync("scripts/data/unused_by_site.txt", "utf8")).filter(Boolean);
  expect(read).toContain("data/municipalities.json");
  expect(read).toContain("data/geo/towns.csv");
  expect(read.filter((path) => unused.some((start) => path.startsWith(start)))).toEqual([]);
});
