import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLang } from "@/lib/dates";
import { everyCity, findArea } from "../../../../_data/areas";
import { AreaView, areaMetadata } from "../../area-view";

export const revalidate = 3600;

export const dynamicParams = false;

export function generateStaticParams() {
  return everyCity().map(({ path }) => {
    const [, , prefecture = "", city = ""] = path.split("/");
    return { prefecture, city };
  });
}

export async function generateMetadata({ params }: PageProps<"/[lang]/areas/[prefecture]/[city]">): Promise<Metadata> {
  const { lang, ...slugs } = await params;
  const found = findArea(slugs);
  return found && isLang(lang) ? areaMetadata(found, lang) : {};
}

export default async function Page({ params }: PageProps<"/[lang]/areas/[prefecture]/[city]">) {
  const { lang, ...slugs } = await params;
  const found = findArea(slugs);
  if (!found || !isLang(lang)) notFound();
  return <AreaView found={found} lang={lang} />;
}
