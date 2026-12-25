from __future__ import annotations

import json
from collections import defaultdict
from pathlib import Path

TOWN_TABLES = ("places", "events")


def read_json(path: Path, default=None):
    if default is not None and not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, content) -> bool:
    text = json.dumps(content, ensure_ascii=False, indent=1) + "\n"
    if path.exists() and path.read_text(encoding="utf-8") == text:
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    return True


def town_file(data: Path, kind: str, code: str) -> Path:
    return data / kind / code[:2] / f"{code}.json"


def town_files(data: Path, kind: str) -> list[Path]:
    return sorted((data / kind).glob("[0-9][0-9]/[0-9]*.json"))


def by_id(rows: list[dict]) -> list[dict]:
    return sorted(rows, key=lambda row: row["id"])


def read_tree(data: Path) -> dict:
    catalog = {"places": [], "events": [], "images": []}
    for path in town_files(data, "catalog"):
        town = read_json(path)
        for table in TOWN_TABLES:
            catalog[table] += town[table]
    for path in town_files(data, "media/images"):
        catalog["images"] += read_json(path)
    texts = {}
    for path in town_files(data, "media/texts"):
        texts |= read_json(path)
    for event in catalog["events"]:
        if str(event["id"]) in texts:
            event["texts"] = texts.pop(str(event["id"]))
    if texts:
        raise ValueError(f"texts for unknown events: {sorted(texts)[:5]}")
    for table, rows in catalog.items():
        numbers = [row["id"] for row in rows]
        if len(numbers) != len(set(numbers)):
            raise ValueError(f"an id is used twice in {table}")
    return {table: by_id(rows) for table, rows in catalog.items()}


def merged(first: dict, second: dict) -> dict:
    return {
        table: by_id(list(({row["id"]: row for row in rows} | {row["id"]: row for row in second[table]}).values()))
        for table, rows in first.items()
    }


def write_events(data: Path, catalog: dict) -> list[Path]:
    town_of = {place["id"]: place["municipality"] for place in catalog["places"]}
    towns: dict[str, dict] = defaultdict(lambda: {table: [] for table in TOWN_TABLES})
    for place in by_id(catalog["places"]):
        towns[place["municipality"]]["places"].append(place)
    for event in by_id(catalog["events"]):
        towns[town_of[event["place"]]]["events"].append({key: value for key, value in event.items() if key != "texts"})
    return [
        path for code, town in sorted(towns.items()) if write_json(path := town_file(data, "catalog", code), town)
    ]
