import type { Lang } from "@/lib/dates";
import type { Rank, RankName, Tier } from "@/lib/types";

interface Words {
  rank: string;
  shown: string;
  names: Record<Rank, string>;
  all: string;
  atLeast: Record<RankName, string>;
}

export const RANK: Record<Lang, Words> = {
  ja: {
    rank: "ランク",
    shown: "表示するランク",
    names: { 1: "ブロンズ", 2: "シルバー", 3: "ゴールド" },
    all: "すべて",
    atLeast: { bronze: "ブロンズ以上", silver: "シルバー以上", gold: "ゴールドのみ" },
  },
  en: {
    rank: "Rank",
    shown: "Ranks shown",
    names: { 1: "Bronze", 2: "Silver", 3: "Gold" },
    all: "All",
    atLeast: { bronze: "Bronze & up", silver: "Silver & up", gold: "Gold only" },
  },
};

export const rankName = (tier: Tier, lang: Lang): string => (tier ? RANK[lang].names[tier] : "");
