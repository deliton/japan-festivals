import { expect, it } from "vitest";
import { APP_PRIVACY } from "@/components/legal/app-privacy-copy";
import { PRIVACY, type PrivacyCopy } from "@/components/legal/privacy-copy";

const shape = ({ short, parts }: PrivacyCopy) =>
  [short, ...parts].map(({ text, links = [] }) => [text.length, links.map(({ href }) => href)]);

it("says the same number of things in both languages, with the same links", () => {
  expect(shape(PRIVACY.en)).toEqual(shape(PRIVACY.ja));
  expect(shape(APP_PRIVACY.en)).toEqual(shape(APP_PRIVACY.ja));
});
