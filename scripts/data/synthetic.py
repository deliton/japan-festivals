from __future__ import annotations

import argparse
import copy
import csv
import json
import random
from pathlib import Path

import build_db
from editions import ROOT

NOTE = "SYNTHETIC COPIES FOR MEASUREMENT ONLY. NOT REAL FESTIVALS."


def sentences(folder: Path, limit: int, rng: random.Random) -> dict[str, list[str]]:
    found: dict[str, set[str]] = {"ja": set(), "en": set()}

    def visit(value) -> None:
        if isinstance(value, dict):
            for key, item in value.items():
                if key in found and isinstance(item, str) and 20 <= len(item) <= 400:
                    found[key].add(item.strip())
                elif key in ("ja", "en") and isinstance(item, list):
                    found[key].update(text for text in item if isinstance(text, str) and len(text) >= 20)
                else:
                    visit(item)
        elif isinstance(value, list):
            for item in value:
                visit(item)

    files = sorted(folder.rglob("*.json"))
    rng.shuffle(files)
    for path in files[:limit]:
        visit(json.loads(path.read_text(encoding="utf-8")))
    return {lang: sorted(texts) for lang, texts in found.items()}


def text_of(pool: list[str], target: int, rng: random.Random) -> str:
    parts, size = [], 0
    while size < target:
        sentence = rng.choice(pool)
        parts.append(sentence)
        size += len(sentence.encode()) + 1
    return " ".join(parts).encode()[:target].decode(errors="ignore")


def positions(path: Path) -> list[tuple[float, float]]:
    with path.open(encoding="utf-8") as file:
        return [(float(row["緯度"]), float(row["経度"])) for row in csv.DictReader(file) if row["緯度"]]


def multiply(catalog: dict, count: int, points: list, pool: dict, bytes_each: int, rng: random.Random) -> dict:
    places, events = [], []
    by_id = {place["id"]: place for place in catalog["places"]}
    for index in range(count):
        event = copy.deepcopy(catalog["events"][index % len(catalog["events"])])
        place = dict(by_id[event["place"]])
        number = 100000 + index
        lat, lon = rng.choice(points)
        place |= {"id": number, "registry": None, "wikidata": None, "lat": round(lat + rng.uniform(-0.005, 0.005), 6)}
        place |= {"lon": round(lon + rng.uniform(-0.005, 0.005), 6), "precision": "town", "position_source": "geolonia"}
        event |= {"id": number, "place": number, "texts": []}
        for lang in ("ja", "en") if bytes_each else ():
            half = bytes_each // 4
            event["texts"].append({
                "lang": lang, "about": text_of(pool[lang], half, rng), "history": text_of(pool[lang], half, rng),
                "history_subject": "place", "licence": "synthetic",
            })
        places.append(place)
        events.append(event)
    return {"places": places, "events": events, "images": []}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, required=True)
    parser.add_argument("--bytes-each", type=int, default=3000)
    parser.add_argument("--corpus", type=Path, required=True)
    parser.add_argument("--positions", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--body-search", action="store_true")
    options = parser.parse_args()
    rng = random.Random(20261225)
    catalog, reference = build_db.load(ROOT, "full")
    pool = sentences(options.corpus, 4000, rng)
    larger = multiply(catalog, options.count, positions(options.positions), pool, options.bytes_each, rng)
    build_db.build(larger, reference, options.out, 1, options.body_search, NOTE)
    print(options.out.name, options.count, "events", options.out.stat().st_size, "bytes",
          "pool", {lang: len(texts) for lang, texts in pool.items()})


if __name__ == "__main__":
    main()
