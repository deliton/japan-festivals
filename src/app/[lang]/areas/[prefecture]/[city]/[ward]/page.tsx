import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLang } from "@/lib/dates";
import { everyCity, findArea } from "../../../../../_data/areas";
import { AreaView, areaMetadata } from "../../../area-view";

export const revalidate = 3600;

export const dynamicParams = false;

export function generateStaticParams() {
  const wards = everyCity().flatMap((city) => city.wards);
  return wards.map(({ path }) => {
    const [, , prefecture = "", city = "", ward = ""] = path.split("/");
    return { prefecture, city, ward };
  });
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/areas/[prefecture]/[city]/[ward]">): Promise<Metadata> {
  const { lang, ...slugs } = await params;
  const found = findArea(slugs);
  return found && isLang(lang) ? areaMetadata(found, lang) : {};
}

export default async function Page({ params }: PageProps<"/[lang]/areas/[prefecture]/[city]/[ward]">) {
  const { lang, ...slugs } = await params;
  const found = findArea(slugs);
  if (!found || !isLang(lang)) notFound();
  return <AreaView found={found} lang={lang} />;
}
