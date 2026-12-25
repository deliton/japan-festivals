import type { Lang } from "@/lib/dates";
import { SITE_URL } from "@/lib/site";
import { Breadcrumb, type Crumb } from "../ui/breadcrumb";

const HOME = { ja: "トップ", en: "Home" };

export function Trail({ lang, trail, path }: { lang: Lang; trail: Crumb[]; path: string }) {
  const here = `/${lang}${path}`;
  const items = [{ label: HOME[lang], href: `/${lang}` }, ...trail];
  const data = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(({ label, href }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: label,
      item: `${SITE_URL}${href ?? here}`,
    })),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
      />
      <Breadcrumb lang={lang} trail={trail} />
    </>
  );
}
