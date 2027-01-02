import type { MetadataRoute } from "next";
import robots from "@/app/robots";

const group = (name: string) => {
  const { rules } = robots() as { rules: Extract<MetadataRoute.Robots["rules"], unknown[]> };
  return (
    rules.find(({ userAgent }) => [userAgent].flat().includes(name)) ?? rules.find((rule) => rule.userAgent === "*")
  );
};

const patternOf = (rule: string) =>
  new RegExp(`^${rule.replaceAll(/[.+?^${}()|[\]\\]/g, String.raw`\$&`).replaceAll("*", ".*")}`);

export function closedTo(name: string): (address: string) => boolean {
  const patterns = [group(name)?.disallow ?? []].flat().map(patternOf);
  return (address) => patterns.some((pattern) => pattern.test(address));
}

export const delayOf = (name: string) => group(name)?.crawlDelay;
