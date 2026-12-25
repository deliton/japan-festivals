const CSS = "https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New";
const SOURCE = /src: url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\) format\('(?:truetype|opentype|woff)'\)/;
const MONTH = 2_592_000;
const PATIENCE = 6000;

type Weight = 700 | 900;

export interface ShareFont {
  name: string;
  data: ArrayBuffer;
  weight: Weight;
  style: "normal";
}

async function ask(url: string): Promise<Response> {
  const answer = await fetch(url, { signal: AbortSignal.timeout(PATIENCE), next: { revalidate: MONTH } });
  if (!answer.ok) throw new Error(`${answer.status} from ${new URL(url).hostname}`);
  return answer;
}

async function subset(letters: string, weight: Weight): Promise<ShareFont> {
  const css = await (await ask(`${CSS}:wght@${weight}&text=${encodeURIComponent(letters)}`)).text();
  const source = SOURCE.exec(css)?.[1];
  if (!source) throw new Error("No usable font file");
  return { name: "Zen", data: await (await ask(source)).arrayBuffer(), weight, style: "normal" };
}

const lettersOf = (texts: readonly string[]): string => [...new Set(texts.join(""))].toSorted().join("");

export async function shareFonts(texts: readonly string[]): Promise<{ fonts: ShareFont[] } | { missing: string }> {
  const letters = lettersOf(texts);
  try {
    return { fonts: await Promise.all([subset(letters, 700), subset(letters, 900)]) };
  } catch (error) {
    return { missing: String(error) };
  }
}
