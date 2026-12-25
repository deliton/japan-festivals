import Link from "next/link";
import { AreaRows } from "@/components/areas/area-rows";
import styles from "@/components/areas/areas.module.css";
import { AREAS, notCoveredText } from "@/components/areas/copy";
import { Section } from "@/components/ui/section";
import type { Lang } from "@/lib/dates";
import { byEvents, coveredCities } from "../../_data/areas";

const SHOWN = 8;

export function NotCovered({ lang, name, prefecture }: { lang: Lang; name: string; prefecture: string }) {
  const words = AREAS[lang];
  const covered = byEvents(coveredCities());
  const near = covered.filter(({ code }) => code.startsWith(prefecture));
  const shown = (near.length > 0 ? near : covered).slice(0, SHOWN);
  return (
    <>
      <p className={styles.lead}>{notCoveredText(name, lang)}</p>
      {shown.length > 0 && (
        <Section title={words.covered}>
          <AreaRows columns={2} lang={lang} items={shown} />
        </Section>
      )}
      <p className={styles.others}>
        <Link href={`/${lang}/areas`}>{words.otherAreas}</Link>
      </p>
    </>
  );
}
