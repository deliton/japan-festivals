from __future__ import annotations

import argparse
import csv
import json
from pathlib import Path

from editions import ROOT
from geocode import distance_m

COLUMNS = {
    "city_code": "市区町村コード",
    "city_ja": "市区町村名",
    "city_romaji": "市区町村名ローマ字",
    "town_ja": "大字町丁目名",
    "town_romaji": "大字町丁目名ローマ字",
    "koaza_ja": "小字・通称名",
    "lat": "緯度",
    "lon": "経度",
}
NEAR_M = 2000
FIELDS = {"label": "l", "en": "en", "kana": "kana"}


def towns_of(national: Path, prefecture: str) -> list[dict]:
    with national.open(encoding="utf-8") as file:
        rows = [row for row in csv.DictReader(file) if row["都道府県コード"] == prefecture and row["緯度"]]
    return [{name: row[column] for name, column in COLUMNS.items()} for row in rows]


def nearest(towns: list[dict], lat: float, lon: float) -> str | None:
    def apart(town: dict) -> float:
        return (float(town["lat"]) - lat) ** 2 + ((float(town["lon"]) - lon) * 0.82) ** 2

    town = min(towns, key=apart)
    return town["city_code"] if distance_m(float(town["lat"]), float(town["lon"]), lat, lon) <= NEAR_M else None


def item_of(row: dict, towns: list[dict]) -> dict:
    lat, lon = float(row["lat"]["value"]), float(row["lon"]["value"])
    named = {name: row.get(key, {}).get("value") for name, key in FIELDS.items()}
    qid = row["i"]["value"].rsplit("/", 1)[-1]
    return {"qid": qid, **named, "lat": lat, "lon": lon, "municipality": nearest(towns, lat, lon)}


def items_of(answers: list[Path], towns: list[dict]) -> list[dict]:
    found: dict[str, dict] = {}
    for answer in answers:
        for row in json.loads(answer.read_text("utf-8")):
            if "lat" in row:
                item = item_of(row, towns)
                if item["municipality"]:
                    found.setdefault(item["qid"], item)
    return sorted(found.values(), key=lambda item: int(item["qid"][1:]))


def write(folder: Path, towns: list[dict], items: list[dict]) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    with (folder / "towns.csv").open("w", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(file, list(COLUMNS), lineterminator="\n")
        writer.writeheader()
        writer.writerows(towns)
    lines = ",\n".join(json.dumps(item, ensure_ascii=False) for item in items)
    (folder / "wikidata.json").write_text(f"[\n{lines}\n]\n", "utf-8")
    venues = folder / "venues.json"
    if not venues.exists():
        venues.write_text("{}\n", "utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description="Town points and Wikidata places of one prefecture")
    parser.add_argument("prefecture")
    parser.add_argument("national", type=Path, help="latest.csv of Geolonia")
    parser.add_argument("answers", type=Path, nargs="+", help="rows of the Wikidata Query Service, as JSON")
    options = parser.parse_args()
    towns = towns_of(options.national, options.prefecture)
    items = items_of(options.answers, towns)
    write(ROOT / "data" / "geo" / options.prefecture, towns, items)
    print(f"{len(towns)} towns, {len(items)} places")


if __name__ == "__main__":
    main()
