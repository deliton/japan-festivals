from __future__ import annotations

import json
from collections import defaultdict
from pathlib import Path

TOWN_TABLES = ("places", "events")
ATTACHED = ("texts", "address", "festival_kind", "story", "tier", "tier_reasons")
COPY = "/photos/{code}/{number}-{width}.webp"
RESIZED = "縮小 / Resized"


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


def resized(changes: str | None) -> str:
    return f"{changes}, {RESIZED}" if changes else RESIZED


def with_copy(image: dict, code: str, size: dict | None) -> dict:
    if size is None:
        return image
    url = COPY.format(code=code, number=image["id"], width=640 if size.get("small") else 1280)
    return image | size | {"url": url, "changes": resized(image.get("changes"))}


def with_copies(data: Path, path: Path) -> list[dict]:
    code = path.parent.name
    sizes = read_json(data / "media" / "copies" / f"{code}.json", {})
    return [with_copy(image, code, sizes.get(str(image["id"]))) for image in read_json(path)]


def read_rows(data: Path) -> dict[str, list[dict]]:
    towns = [read_json(path) for path in town_files(data, "catalog")]
    tables = {table: [row for town in towns for row in town[table]] for table in TOWN_TABLES}
    tables["images"] = [image for path in town_files(data, "media/images") for image in with_copies(data, path)]
    for table, rows in tables.items():
        if len(rows) != len({row["id"] for row in rows}):
            raise ValueError(f"an id is used twice in {table}")
    return tables


def read_numbered(data: Path, folder: str) -> dict:
    found = {}
    for path in town_files(data, folder):
        town = read_json(path)
        if twice := sorted(found.keys() & town.keys()):
            raise ValueError(f"an id is in two files of {folder}: {twice[:5]}")
        found |= town
    return found


def read_tree(*folders: Path) -> dict:
    found: dict[str, dict[int, dict]] = {table: {} for table in (*TOWN_TABLES, "images")}
    texts: dict[str, list[dict]] = {}
    for data in folders:
        for table, rows in read_rows(data).items():
            found[table] |= {row["id"]: row for row in rows}
        texts |= read_numbered(data, "media/texts")
    catalog = {table: by_id(list(rows.values())) for table, rows in found.items()}
    for event in catalog["events"]:
        if str(event["id"]) in texts:
            event["texts"] = texts.pop(str(event["id"]))
    if texts:
        raise ValueError(f"texts for unknown events: {sorted(texts)[:5]}")
    return catalog


def with_names(data: Path, events: list[dict]) -> list[dict]:
    names = read_json(data / "names_en.json", {})
    return [
        event | {field: event.get(field) or value for field, value in names.get(str(event["id"]), {}).items()}
        for event in events
    ]


def read_named(*folders: Path) -> dict:
    catalog = read_tree(*folders)
    for data in folders:
        catalog["events"] = with_names(data, catalog["events"])
    return catalog


def own_fields(row: dict) -> dict:
    return {key: value for key, value in row.items() if key not in ATTACHED}


def write_events(data: Path, catalog: dict) -> list[Path]:
    town_of = {place["id"]: place["municipality"] for place in catalog["places"]}
    towns: dict[str, dict] = defaultdict(lambda: {table: [] for table in TOWN_TABLES})
    for place in by_id(catalog["places"]):
        towns[place["municipality"]]["places"].append(own_fields(place))
    for event in by_id(catalog["events"]):
        towns[town_of[event["place"]]]["events"].append(own_fields(event))
    return [path for code, town in sorted(towns.items()) if write_json(path := town_file(data, "catalog", code), town)]
