import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";

const RULES = ["no-comments", "same-languages", "text-in-both-languages", "labelled-fields"];
const CONFIG = {
  jsPlugins: [resolve("quality/oxlint-plugin.mjs")],
  categories: { correctness: "off" },
  rules: Object.fromEntries(RULES.map((rule) => [`yoibi/${rule}`, "error"])),
};

function broken(code: string): string[] {
  const folder = mkdtempSync(join(tmpdir(), "lint-"));
  writeFileSync(join(folder, "config.json"), JSON.stringify(CONFIG));
  writeFileSync(join(folder, "code.tsx"), code);
  const args = ["--config", join(folder, "config.json"), "--format", "unix", join(folder, "code.tsx")];
  const { stdout } = spawnSync("node_modules/.bin/oxlint", args, { encoding: "utf8" });
  rmSync(folder, { recursive: true });
  return RULES.filter((rule) => stdout.includes(`yoibi(${rule})`));
}

it.each([
  ["no-comments", "export const a = 1; // why"],
  ["no-comments", "export const a = <p>{/* why */}</p>;"],
  ["same-languages", 'export const a = { ja: "x" };'],
  ["same-languages", 'export const a = { ja: { b: "x", c: "y" }, en: { b: "x" } };'],
  ["same-languages", 'export const a = { ja: { b: { c: "x" } } as const, en: { b: { d: "x" } } as const };'],
  ["same-languages", 'export const a = { ja: ["x", "y"], en: ["x"] };'],
  ["same-languages", 'export const a = { ja: "x", en: "" };'],
  ["text-in-both-languages", "export const a = <p>Near you</p>;"],
  ["text-in-both-languages", 'export const a = <p>{"Near you"}</p>;'],
  ["text-in-both-languages", "export const a = (n: number) => <p>{`${n} festivals`}</p>;"],
  ["text-in-both-languages", 'export const a = <button aria-label="Close" />;'],
  ["labelled-fields", 'export const a = <input type="text" name="q" />;'],
  ["labelled-fields", "export const a = <div><select /></div>;"],
])("%s refuses %s", (rule, code) => {
  expect(broken(code)).toEqual([rule]);
});

it.each([
  'export const a = "https://example.jp/*";',
  'export const a = { languages: { ja: "/ja", en: "/en", "x-default": "/" } };',
  'export const a = { ja: { day: { other: "x" } }, en: { day: { one: "x", other: "y" } } };',
  "export const a = { ja: 12 };",
  'export const a = (more: object) => ({ ja: { ...more }, en: { b: "x" } });',
  "export const a = (ja: string, en: string) => ({ ja, en });",
  "export const a = (n: number) => <p>{n} km · Yoibi</p>;",
  'export const a = (ja: boolean) => <p className="note">{ja ? "日本語" : "English"}</p>;',
  "export const a = (words: { q: string }) => <label>{words.q}<input name='q' /></label>;",
  'export const a = <input type="hidden" name="q" />;',
  "export const a = (id: string) => <input id={id} />;",
])("accepts %s", (code) => {
  expect(broken(code)).toEqual([]);
});
