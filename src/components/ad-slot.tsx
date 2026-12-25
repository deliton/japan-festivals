import type { Lang } from "@/lib/dates";

const UNITS = { list: process.env.NEXT_PUBLIC_AD_UNIT_LIST, event: process.env.NEXT_PUBLIC_AD_UNIT_EVENT };

export const hasAd = (slot: keyof typeof UNITS) => Boolean(process.env.NEXT_PUBLIC_AD_CLIENT && UNITS[slot]);

export function AdSlot({ lang, slot }: { lang: Lang; slot: keyof typeof UNITS }) {
  const client = process.env.NEXT_PUBLIC_AD_CLIENT;
  const unit = UNITS[slot];
  if (!client || !unit) return null;
  return (
    <aside aria-label={lang === "ja" ? "広告" : "Ad"}>
      <small className="muted">{lang === "ja" ? "広告" : "Ad"}</small>
      <ins className="adsbygoogle" data-ad-client={client} data-ad-slot={unit} data-ad-format="auto" />
    </aside>
  );
}
