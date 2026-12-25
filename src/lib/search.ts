const CJK = "\\u3005\\u3007\\u3040-\\u309f\\u30fc\\u3400-\\u4dbf\\u4e00-\\u9fff\\uf900-\\ufaff";
const RUNS = new RegExp(`[${CJK}]+|[0-9a-z]+`, "g");

export function fold(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x60))
    .normalize("NFD")
    .replace(/\p{Mn}/gu, (mark) => (mark === "\u3099" || mark === "\u309a" ? mark : ""))
    .normalize("NFC");
}

const isAscii = (run: string) => run.charCodeAt(0) < 128;

function bigrams(run: string): string[] {
  const chars = Array.from(run);
  return chars.map((_, index) => chars.slice(index, index + 2).join(""));
}

export function tokens(text: string | null | undefined): string[] {
  const runs = fold(text ?? "").match(RUNS) ?? [];
  return runs.flatMap((run) => (isAscii(run) ? [run] : bigrams(run)));
}

export function indexed(...texts: (string | null | undefined)[]): string {
  return texts.flatMap(tokens).join(" ");
}

export function matchExpression(query: string): string | null {
  const runs = fold(query).match(RUNS) ?? [];
  if (runs.length === 0) return null;
  return runs
    .slice(0, 8)
    .map((run) => {
      if (isAscii(run)) return `"${run}"*`;
      const pairs = bigrams(run);
      return pairs.length === 1 ? `"${pairs[0]}"*` : `"${pairs.slice(0, -1).join(" ")}"`;
    })
    .join(" AND ");
}
