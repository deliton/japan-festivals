import type { Lang } from "@/lib/dates";
import type { Criterion, Rank } from "@/lib/types";
import { rankName } from "../rank/copy";

export const RANK_NOTE_ID = "about-rank";

interface Words {
  title: string;
  rules: Record<Rank, string>;
  crowds: string;
  this: (rank: Rank) => string;
}

export const RANK_NOTE: Record<Lang, Words> = {
  ja: {
    title: "ランクとは",
    rules: {
      3: "1〜3のうち2つ以上で人出が3万人を超える、1つで人出が30万人以上、または4に当てはまり、それだけを見に遠くから出かける価値があると編集者が見たもの",
      2: "1〜3のうち2つ以上、1つで人出が3万人以上、人出が50万人以上、または4に当てはまる。ゴールドの条件に当てはまっても、それだけを見に遠くから出かけるほどではないと編集者が見たものは、シルバーです",
      1: "1〜3のうち1つ、人出が10万人以上、または日本語版ウィキペディアに記事がある。記事だけの行事は、人出が1万人未満と分かっていればランクが付きません",
    },
    crowds: "人出は、2010年以降でいちばん新しい数字です。14日より長い行事は、14日分にして比べます。",
    this: (rank) => `この行事は${rankName(rank, "ja")}です。`,
  },
  en: {
    title: "What the ranks mean",
    rules: {
      3: "Two or more of points 1 to 3 and more than 30,000 people, one of them and at least 300,000 people, or point 4 and a sight that our editor finds worth a long trip by itself",
      2: "Two or more of points 1 to 3, one of them and at least 30,000 people, at least 500,000 people, or point 4. An event that meets the terms of gold is silver when our editor does not find it worth a long trip by itself",
      1: "One of points 1 to 3, at least 100,000 people, or an article of its own in the Japanese Wikipedia. With only that article, an event known to draw fewer than 10,000 people has no rank",
    },
    crowds: "Crowds are the newest figure since 2010. Events longer than 14 days are counted as 14 days of theirs.",
    this: (rank) => `This event is ${rankName(rank, "en")}.`,
  },
};

export const CRITERIA: readonly { key: Criterion; ja: string; en: string }[] = [
  {
    key: "heritage",
    ja: "国の重要無形民俗文化財、またはユネスコ無形文化遺産",
    en: "An Important Intangible Folk Cultural Property of Japan, or on UNESCO's list",
  },
  {
    key: "list",
    ja: "「三大祭り」のような、よく知られた一覧に名前がある",
    en: "Named in a well-known list, such as the three great festivals",
  },
  {
    key: "article",
    ja: "4つ以上の言語のウィキペディアに、この行事の記事がある",
    en: "Has its own article in four or more languages of Wikipedia",
  },
  {
    key: "television",
    ja: "全国のテレビで取り上げられている",
    en: "Shown on national television",
  },
  { key: "visitors", ja: "人出が3万人以上", en: "At least 30,000 people come" },
];
