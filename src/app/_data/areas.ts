import { all, database } from "@/lib/db";

export interface PrefectureCount {
  code: string;
  name_ja: string;
  name_en: string;
  events: number;
}

export function busiestPrefectures(limit: number): PrefectureCount[] {
  return all(
    database(),
    `SELECT substr(code, 1, 2) AS code, prefecture_ja AS name_ja, prefecture_en AS name_en, count(event.id) AS events
     FROM municipality JOIN place ON municipality_code = code JOIN event ON place_id = place.id
     GROUP BY 1, 2, 3 ORDER BY events DESC, 1 LIMIT ?`,
    [limit],
  );
}
