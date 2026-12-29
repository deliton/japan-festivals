import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { daysText, plainText, SOON } from "@/components/soon/copy";
import type { Period } from "@/components/soon/days";
import { isLang, todayInJapan } from "@/lib/dates";
import { pageMetadata } from "../../_data/metadata";
import { isForSearch, soonIn, soonPath } from "../../_data/soon";
import { answerOf } from "./answer";
import { placeAt, type Slugs } from "./places";
import { SoonView } from "./view";

interface Props {
  params: Promise<Slugs & { lang: string }>;
}

async function read({ params }: Props) {
  const { lang, ...slugs } = await params;
  const place = isLang(lang) ? placeAt(slugs, lang) : null;
  return isLang(lang) && place ? { lang, place } : null;
}

async function metadataOf(period: Period, props: Props): Promise<Metadata> {
  const asked = await read(props);
  if (!asked) return {};
  const { lang, place } = asked;
  const { code, name, path } = place;
  const soon = soonIn(period, code);
  const { count, named } = answerOf(place, soon, lang);
  return pageMetadata(
    lang,
    soonPath(path, period),
    {
      title: `${SOON[period][lang].heading(name)}${lang === "ja" ? "｜" : ": "}${daysText(soon.now, lang)}`,
      picture: place.picture,
      description: `${count}${lang === "ja" ? "" : " "}${plainText(named, lang)}`.trim(),
    },
    isForSearch(code, period, todayInJapan()),
  );
}

async function SoonPage({ period, ...props }: Props & { period: Period }) {
  const asked = await read(props);
  if (!asked) notFound();
  return <SoonView period={period} {...asked} />;
}

export const soonPages = (period: Period) => ({
  generateMetadata: (props: Props) => metadataOf(period, props),
  Page: (props: Props) => <SoonPage period={period} {...props} />,
});
