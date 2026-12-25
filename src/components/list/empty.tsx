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

export function Empty(props: Props) {
  const { lang, address, today, areas } = props;
  const words = LIST[lang];
  const conditions = conditionsOf(address, lang, areas);
  const offers = widerAddresses(props, conditions)
    .map((offer) => ({ ...offer, count: countList(offer.address, today) }))
    .filter((offer) => offer.count > 0)
    .slice(0, OFFERS);
  return (
    <Message
      title={words.none}
      picture={<Icon name="search" size={40} />}
      actions={
        offers.length > 0 ? (
          offers.map((offer, index) => (
            <Link
              key={offer.label}
              href={hrefOf(lang, offer.address)}
              className={index === 0 ? ui.primary : ui.secondary}
              prefetch={false}
            >
              {lang === "ja" ? `${offer.label}（${countText(offer.count, lang)}）` : `${offer.label} (${offer.count})`}
            </Link>
          ))
        ) : (
          <Link href={`/${lang}/list`} className={ui.primary} prefetch={false}>
            {words.all}
          </Link>
        )
      }
    >
      <p>
        {conditions.length > 0
          ? words.noneFor(
              joined(
                conditions.map((condition) => condition.label),
                lang,
              ),
            )
          : words.noneYet}
      </p>
      {areas.length > 0 && <p>{coverText(lang, areas)}</p>}
    </Message>
  );
}
