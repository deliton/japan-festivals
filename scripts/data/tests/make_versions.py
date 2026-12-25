from __future__ import annotations

import copy
import json
import sys
from itertools import pairwise
from pathlib import Path

import build_db
import delta
from editions import SAMPLE


def event_named(catalog: dict, name: str) -> dict:
    return next(event for event in catalog["events"] if event["name_ja"] == name)


def second(catalog: dict) -> dict:
    changed = copy.deepcopy(catalog)
    confirmed = event_named(changed, "塩屋 盆踊り")
    confirmed["occurrences"][0]["state"] = "confirmed"
    confirmed["texts"] = [
        {
            "lang": "ja",
            "about": "試験用の文章です。",
            "history": None,
            "history_subject": None,
            "origin": "own",
            "licence": "own",
        }
    ]
    event_named(changed, "真陽盆おどり大会")["occurrences"][0]["state"] = "cancelled"
    changed["kinds"]["bon_dance"]["ja"]["about"] = "見本：新しい説明です。"
    return changed


def third(catalog: dict) -> dict:
    changed = second(catalog)
    renamed = next(place for place in changed["places"] if place["id"] == event_named(changed, "塩屋 盆踊り")["place"])
    moved = event_named(changed, "塩屋 盆踊り")["address"]
    moved |= {"ja": "塩屋の盆踊り", "old": [moved["ja"]]}
    renamed |= {"name_reading": "てすとよみ", "lat": 34.5, "lon": 134.9, "precision": "point"}
    changed["events"].remove(event_named(changed, "六甲ファミリーまつり"))
    added = copy.deepcopy(event_named(changed, "みなとHANABI"))
    added |= {
        "id": 9001,
        "name_ja": "試験花火大会",
        "address": {"ja": "試験花火大会", "en": "test-fireworks", "old": []},
    }
    changed["events"].append(added)
    changed["kinds"].pop("fireworks")
    for place in changed["places"]:
        place["story"] = None
    return changed


def make(folder: Path) -> None:
    catalog, reference = build_db.load("open", SAMPLE)
    databases = []
    for version, content in enumerate((catalog, second(catalog), third(catalog)), start=1):
        databases.append(folder / f"v{version}.sqlite")
        build_db.build(content, reference, databases[-1])
    steps = [delta.write_delta(old, new, folder / "deltas") for old, new in pairwise(databases)]
    manifest = delta.manifest_of(databases[-1], steps, folder / "data") | {"base_url": "/data/"}
    (folder / "data" / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")


if __name__ == "__main__":
    make(Path(sys.argv[1]))
