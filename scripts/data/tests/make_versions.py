from __future__ import annotations

import copy
import json
import sys
from pathlib import Path

import context
import build_db
import delta


def event_named(catalog: dict, name: str) -> dict:
    return next(event for event in catalog["events"] if event["name_ja"] == name)


def second(catalog: dict) -> dict:
    changed = copy.deepcopy(catalog)
    confirmed = event_named(changed, "塩屋 盆踊り")
    confirmed["occurrences"][0]["state"] = "confirmed"
    confirmed["texts"] = [{
        "lang": "ja", "about": "試験用の文章です。", "history": None, "history_subject": None, "licence": "test",
    }]
    event_named(changed, "真陽盆おどり大会")["occurrences"][0]["state"] = "cancelled"
    return changed


def third(catalog: dict) -> dict:
    changed = second(catalog)
    renamed = next(place for place in changed["places"] if place["id"] == event_named(changed, "塩屋 盆踊り")["place"])
    renamed |= {"name_reading": "てすとよみ", "lat": 34.5, "lon": 134.9, "precision": "point"}
    changed["events"].remove(event_named(changed, "六甲ファミリーまつり"))
    added = copy.deepcopy(event_named(changed, "みなとHANABI"))
    added |= {"id": 9001, "name_ja": "試験花火大会"}
    changed["events"].append(added)
    return changed


def make(folder: Path) -> None:
    catalog, reference = build_db.load(context.ROOT, "open")
    databases = []
    for version, content in enumerate((catalog, second(catalog), third(catalog)), start=1):
        databases.append(folder / f"v{version}.sqlite")
        build_db.build(content, reference, databases[-1], version)
    for index, database in enumerate(databases):
        manifest = delta.publish(database, folder / "data", databases[index - 1] if index else None)
    print(json.dumps(manifest))


if __name__ == "__main__":
    make(Path(sys.argv[1]))
