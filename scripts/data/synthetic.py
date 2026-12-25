from __future__ import annotations

import argparse
import copy
import csv
import random
from pathlib import Path

import build_db
from editions import ROOT

NOTE = "SYNTHETIC COPIES FOR MEASUREMENT ONLY. NOT REAL FESTIVALS."
FIRST_ID = 990000001
CENTRES = (
    (43.06, 141.35),
    (38.27, 140.87),
    (35.68, 139.77),
    (35.86, 139.65),
    (35.44, 139.64),
    (36.56, 136.65),
    (35.18, 136.91),
    (34.98, 138.38),
    (35.01, 135.77),
    (34.69, 135.50),
    (34.69, 135.19),
    (34.65, 134.99),
    (34.39, 132.46),
    (34.07, 134.55),
    (33.59, 130.40),
    (32.80, 130.71),
    (31.60, 130.56),
    (26.21, 127.68),
)
SPREAD_DEGREES = 0.45


class Writer:
    def __init__(self, seed: int):
        self.random = random.Random(seed)
        with (ROOT / "data/geo/towns.csv").open(encoding="utf-8") as file:
            rows = list(csv.DictReader(file))
        self.words = {
            "ja": sorted({row["town_ja"] for row in rows if row["town_ja"]}),
            "en": sorted({row["town_romaji"].lower() for row in rows if row["town_romaji"]}),
        }

    def text(self, lang: str, size: int) -> str:
        parts, length = [], 0
        while length < size:
            part = self.random.choice(self.words[lang]) + (
                self.random.choice("のはがをにで、。") if lang == "ja" else " "
            )
            parts.append(part)
            length += len(part.encode())
        return "".join(parts)

    def position(self) -> dict:
        lat, lon = self.random.choice(CENTRES)
        return {
            "lat": round(self.random.gauss(lat, SPREAD_DEGREES), 6),
            "lon": round(self.random.gauss(lon, SPREAD_DEGREES), 6),
        }

    def event(self, model: tuple[dict, dict], number: int, bytes_each: int) -> tuple[dict, dict]:
        event, place = copy.deepcopy(model[0]), dict(model[1])
        place |= {"id": number, "registry": None, "wikidata": None, "precision": "town", "position_source": "geolonia"}
        place["story"] = None
        place |= self.position()
        event |= {"id": number, "place": number, "texts": []}
        event["address"] = {
            "ja": f"{event['address']['ja']}-{number}",
            "en": f"{event['address']['en']}-{number}",
            "old": [],
        }
        for lang in ("ja", "en") if bytes_each else ():
            event["texts"].append(
                {
                    "lang": lang,
                    "about": self.text(lang, bytes_each // 4),
                    "history": self.text(lang, bytes_each // 4),
                    "history_subject": "place",
                    "origin": "own",
                    "licence": "synthetic",
                }
            )
        return event, place


def multiply(catalog: dict, count: int, bytes_each: int, writer: Writer) -> dict:
    by_id = {place["id"]: place for place in catalog["places"]}
    models = [(event, by_id[event["place"]]) for event in catalog["events"]]
    made = [writer.event(models[index % len(models)], FIRST_ID + index, bytes_each) for index in range(count)]
    return {"places": [place for _, place in made], "events": [event for event, _ in made], "images": []}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, required=True)
    parser.add_argument("--bytes-each", type=int, default=3000)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--body-search", action="store_true")
    options = parser.parse_args()
    catalog, reference = build_db.load("open")
    larger = multiply(catalog, options.count, options.bytes_each, Writer(20261225))
    build_db.build(larger, reference, options.out, options.body_search, NOTE)


if __name__ == "__main__":
    main()
