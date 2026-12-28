import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { coveredAreas, searchList } from "@/app/_data/list";
import { countText } from "@/components/home/area-list";
import { changed, hrefOf, type ListAddress, type RawAddress, readAddress } from "@/components/list/address";
import { Cards } from "@/components/list/cards";
import { Chips } from "@/components/list/chips";
import { LIST } from "@/components/list/copy";
import { conditionsOf, joined } from "@/components/list/describe";
import { Empty } from "@/components/list/empty";
import { Filters } from "@/components/list/filters";
import styles from "@/components/list/list.module.css";
import { More } from "@/components/list/more";
import { NearCards } from "@/components/list/near-cards";
import { Pending } from "@/components/list/pending";
import { PlacesLine } from "@/components/list/places-line";
import { PlacesPanel } from "@/components/list/places-panel";
import { SortControl } from "@/components/list/sort-control";
import { RankLinks } from "@/components/rank/rank-links";
import { Icon } from "@/components/ui/icon";
import ui from "@/components/ui/ui.module.css";
import { isLang, type Lang, rangeText, todayInJapan } from "@/lib/dates";
import { alternates } from "@/lib/site";

const load = cache((lang: Lang, query: string) => {
  const today = todayInJapan();
  const read = readAddress(JSON.parse(query) as RawAddress, today);
  return { lang, today, areas: coveredAreas(), ...read, ...searchList(read.address, today) };
});

async function open({ params, searchParams }: PageProps<"/[lang]/list">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return load(lang, JSON.stringify(await searchParams));
}

function summaryOf(lang: Lang, address: ListAddress, today: string, areas: ReturnType<typeof coveredAreas>): string {
  const labels = conditionsOf(address, lang, areas).map((condition) => condition.label);
  if (!address.from && !address.to) labels.unshift(LIST[lang].fromDay(rangeText(today, today, lang)));
  return joined(labels, lang);
}

export async function generateMetadata(props: PageProps<"/[lang]/list">): Promise<Metadata> {
  const { lang, today, areas, address, filtered, total } = await open(props);
  const words = LIST[lang];
  if (!filtered)
    return { title: words.title, description: words.description(total), alternates: alternates(lang, "/list") };
  const summary = summaryOf(lang, address, today, areas);
  return {
    title: `${words.title}${lang === "ja" ? "｜" : ": "}${summary}`,
    description: joined([summary, countText(total, lang)], lang),
    robots: { index: false, follow: true },
  };
}

function Results({ lang, address, today, areas, events, folds, total, more }: ReturnType<typeof load>) {
  const isNear = address.near.length > 0;
  const List = isNear ? NearCards : Cards;
  return (
    <div>
      <Chips lang={lang} address={address} today={today} />
      <button type="button" popoverTarget="filters" className={styles.open}>
        <Icon name="filter" size={20} />
        {LIST[lang].filters}
      </button>
      <RankLinks
        lang={lang}
        current={address.tier}
        hrefOf={(tier) => hrefOf(lang, changed(address, { tier }))}
        pending={<Pending />}
        className={styles.ranks}
      />
      <SortControl lang={lang} address={address} />
      {!isNear && <PlacesPanel lang={lang} address={address} />}
      {total > 0 ? (
        <List lang={lang} address={address} today={today} events={events} folds={folds} />
      ) : (
        <Empty lang={lang} address={address} today={today} areas={areas} />
      )}
      <More lang={lang} address={address} more={more} />
    </div>
  );
}

export default async function Page(props: PageProps<"/[lang]/list">) {
  const found = await open(props);
  const { lang, today, areas, address, ignored, total } = found;
  const words = LIST[lang];
  return (
    <div className={ui.page}>
      <h1>{words.title}</h1>
      <p role="status" className={styles.summary}>
        {joined([summaryOf(lang, address, today, areas), countText(total, lang)], lang)}
      </p>
      {address.near.length > 0 && <PlacesLine lang={lang} address={address} />}
      {ignored.length > 0 && (
        <p role="note" className={styles.note}>
          {words.ignored(ignored.map((name) => words.names[name]).join(lang === "ja" ? "、" : ", "))}
        </p>
      )}
      <div className={styles.layout}>
        <Filters lang={lang} address={address} today={today} total={total} areas={areas} />
        <Results {...found} />
      </div>
    </div>
  );
}
