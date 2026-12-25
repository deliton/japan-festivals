import { type Areas, areas } from "@/lib/areas";
import { todayInJapan } from "@/lib/dates";
import { database } from "@/lib/db";
import { dataYear } from "./area-events";

export function perYear<Value>(make: (year: number) => Value): () => Value {
  let known: { year: number; value: Value } | undefined;
  return () => {
    const year = dataYear(todayInJapan());
    if (known?.year !== year) known = { year, value: make(year) };
    return known.value;
  };
}

export const areaCounts = perYear((year): Areas => areas(database(), year));
