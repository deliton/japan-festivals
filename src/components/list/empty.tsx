import Link from "next/link";
import { countList, type CoveredPrefecture } from "@/app/_data/list";
import type { Lang } from "@/lib/dates";
import { countText } from "../home/area-list";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import { changed, hrefOf, type ListAddress } from "./address";
import { LIST } from "./copy";
import { type Condition, conditionsOf, joined } from "./describe";
import { Message } from "./message";
import { rangeOf } from "./when";

const OFFERS = 3;
const NAMED_CITIES = 8;

interface Props {
  lang: Lang;
  address: ListAddress;
  today: string;
  areas: readonly CoveredPrefecture[];
}

function widerAddresses({ lang, address, today }: Props, conditions: readonly Condition[]) {
  const words = LIST[lang];
  const month = rangeOf("month", today);
  const isShort = address.to !== undefined && address.to >= today && address.to < (month.to ?? today);
  const steps = conditions.map(({ label, without }) => ({
    label: "from" in without ? words.widenDates : words.widenWithout(label),
    address: changed(address, without),
  }));
  return isShort ? [{ label: words.widenMonth, address: changed(address, month) }, ...steps] : steps;
}

function citiesText(lang: Lang, { cities }: CoveredPrefecture): string {
  const smallest = cities.filter(
    (city) => !cities.some((other) => other !== city && other.name_ja.startsWith(city.name_ja)),
  );
  if (smallest.length > NAMED_CITIES) return LIST[lang].cities(smallest.length);
  return lang === "ja"
    ? smallest.map((city) => city.name_ja).join("、")
    : smallest.map((city) => city.name_en).join("; ");
}

function coverText(lang: Lang, areas: readonly CoveredPrefecture[]): string {
  const names = areas.map((area) =>
    lang === "ja" ? `${area.name_ja}（${citiesText(lang, area)}）` : `${area.name_en} (${citiesText(lang, area)})`,
  );
  return LIST[lang].covered(names.join(lang === "ja" ? "、" : ", "));
}

function offersFor(props: Props, conditions: readonly Condition[]) {
  return widerAddresses(props, conditions)
    .map((offer) => ({ ...offer, count: countList(offer.address, props.today) }))
    .filter((offer) => offer.count > 0)
    .slice(0, OFFERS);
}

function Offers({ lang, offers }: { lang: Lang; offers: ReturnType<typeof offersFor> }) {
  if (offers.length === 0) {
    return (
      <Link href={`/${lang}/list`} className={ui.primary} prefetch={false}>
        {LIST[lang].all}
      </Link>
    );
  }
  return offers.map(({ label, address, count }, index) => (
    <Link key={label} href={hrefOf(lang, address)} className={index === 0 ? ui.primary : ui.secondary} prefetch={false}>
      {lang === "ja" ? `${label}（${countText(count, lang)}）` : `${label} (${count.toLocaleString("en")})`}
    </Link>
  ));
}

export function Empty(props: Props) {
  const { lang, address, areas } = props;
  const words = LIST[lang];
  const conditions = conditionsOf(address, lang, areas);
  const labels = conditions.map((condition) => condition.label);
  return (
    <Message
      title={words.none}
      picture={<Icon name="search" size={40} />}
      actions={<Offers lang={lang} offers={offersFor(props, conditions)} />}
    >
      <p>{labels.length > 0 ? words.noneFor(joined(labels, lang)) : words.noneYet}</p>
      {areas.length > 0 && <p>{coverText(lang, areas)}</p>}
    </Message>
  );
}
