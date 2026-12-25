from __future__ import annotations

import hashlib
import json
import sqlite3
import zlib
from collections import Counter, defaultdict
from pathlib import Path

import rules
import tree
from editions import ROOT, edition
from search_text import indexed

SCHEMA_VERSION = 2
CONTENT_TABLES = (
    "municipality",
    "source",
    "place",
    "event",
    "event_text",
    "event_fact",
    "rule",
    "occurrence",
    "past_date",
    "event_source",
    "image",
    "event_image",
    "platinum_criterion",
)
IMAGE_KINDS = ("event", "organiser", "visitor", "place", "illustration")
NEEDED_TO_SHOW = ("clearance", "cleared_on", "looked_on")
IMAGE_FIELDS = (
    "id",
    "kind",
    "motif",
    "url",
    "width",
    "height",
    "taken_year",
    "taken_on",
    "changes",
    "caption_ja",
    "caption_en",
    "author",
    "source_name",
    "page_url",
    "licence",
    "licence_url",
    "credit_line",
    "clearance",
    "cleared_on",
    "looked_on",
)


def insert(connection: sqlite3.Connection, table: str, rows: list[dict]) -> None:
    if not rows:
        return
    columns = list(rows[0])
    marks = ", ".join("?" for _ in columns)
    statement = f"INSERT INTO {table} ({', '.join(columns)}) VALUES ({marks})"
    connection.executemany(statement, [[row[column] for column in columns] for row in rows])


def rounded(degrees: float | None) -> float | None:
    return None if degrees is None else round(degrees, 6)


def municipality_rows(municipalities: list[dict]) -> list[dict]:
    parents_first = sorted(municipalities, key=lambda item: (item["parent"] is not None, item["code"]))
    return [
        {
            "code": item["code"],
            "parent_code": item["parent"],
            "prefecture_ja": item["prefecture_ja"],
            "prefecture_en": item["prefecture_en"],
            "name_ja": item["name_ja"],
            "name_en": item["name_en"],
            "surveyed_on": item["surveyed_on"],
        }
        for item in parents_first
    ]


def place_row(place: dict) -> dict:
    return {
        "id": place["id"],
        "registry_id": place["registry"],
        "name_ja": place["name_ja"],
        "name_reading": place["name_reading"],
        "name_en": place["name_en"],
        "kind": place["kind"],
        "municipality_code": place["municipality"],
        "address_ja": place["address_ja"],
        "town_ja": place["town_ja"],
        "town_en": place["town_en"],
        "lat": rounded(place["lat"]),
        "lon": rounded(place["lon"]),
        "position_precision": place["precision"],
        "position_source": place["position_source"],
        "wikidata_id": place["wikidata"],
    }


def event_row(event: dict) -> dict:
    return {
        "id": event["id"],
        "place_id": event["place"],
        "name_ja": event["name_ja"],
        "name_reading": event.get("name_reading"),
        "name_en": event["name_en"],
        "title_ja": event["title_ja"],
        "title_en": event["title_en"],
        "highlight_ja": event["highlight_ja"],
        "type": event["type"],
        "has_fireworks": int(event["has_fireworks"]),
        "category": event["category"],
        "scale": event["scale"],
        "motif": event["motif"],
        "is_platinum": int(len(event.get("platinum", [])) >= 2),
        "official_url": event.get("official_url"),
        "wikidata_id": event.get("wikidata"),
    }


def rule_row(event: dict) -> dict:
    rule = rules.parse(event["rule"] or "") or rules.Rule("none")
    return {
        "event_id": event["id"],
        "kind": rule.kind,
        "month": rule.month,
        "day": rule.day,
        "nth": rule.nth,
        "weekday": rule.weekday,
        "first_offset": rule.first_offset,
        "length": rule.length,
        "every_years": event["every_years"],
        "basis": event["basis"],
        "stability": event["stability"],
    }


def written(text: dict) -> bytes:
    return json.dumps({key: text.get(key) for key in ("about", "history")}, ensure_ascii=False).encode()


def packed(content: bytes) -> bytes:
    compressor = zlib.compressobj(9, zlib.DEFLATED, -15, 9)
    return compressor.compress(content) + compressor.flush()


def text_row(event: dict, index: int, text: dict) -> dict:
    content = written(text)
    return {
        "id": event["id"] * 100 + index,
        "event_id": event["id"],
        "lang": text["lang"],
        "history_subject": text["history_subject"],
        "content": packed(content),
        "content_sha256": hashlib.sha256(content).hexdigest(),
        "origin": text["origin"],
        "source_name": text.get("source_name"),
        "source_url": text.get("source_url"),
        "source_revision": text.get("source_revision"),
        "licence": text["licence"],
        "licence_url": text.get("licence_url"),
    }


def by_date(item: dict) -> tuple[int, str]:
    return item["year"], item["start"] or f"{item['year']}-{item['month'] or 99:02}-99"


def occurrence_rows(event: dict) -> list[dict]:
    rows, seen = [], Counter()
    for item in sorted(event["occurrences"], key=by_date):
        rows.append(
            {
                "id": event["id"] * 1000000 + item["year"] * 10 + seen[item["year"]],
                "event_id": event["id"],
                "year": item["year"],
                "start_date": item["start"],
                "end_date": item["end"],
                "month": item["month"],
                "state": item["state"],
                "alternative_start": item["alternative_start"],
                "alternative_end": item["alternative_end"],
                "checked_on": item["checked_on"],
            }
        )
        seen[item["year"]] += 1
    return rows


def child_rows(event: dict) -> dict[str, list[dict]]:
    first = event["id"] * 100
    return {
        "event_text": [text_row(event, index, text) for index, text in enumerate(event.get("texts", []))],
        "event_fact": [
            {
                "id": first + index,
                "event_id": event["id"],
                "key": item["key"],
                "value_ja": item["ja"],
                "value_en": item["en"],
                "source_id": item["source"],
            }
            for index, item in enumerate(event.get("facts", []))
        ],
        "occurrence": occurrence_rows(event),
        "past_date": [
            {
                "id": first + index,
                "event_id": event["id"],
                "year": item["year"],
                "main_day": item["day"],
                "state": item["state"],
            }
            for index, item in enumerate(event["past"])
        ],
        "event_source": [
            {
                "id": first + index,
                "event_id": event["id"],
                "source_id": item["source"],
                "url": item["url"],
                "checked_on": item["checked_on"],
            }
            for index, item in enumerate(event["sources"])
        ],
        "platinum_criterion": [
            {"id": first + index, "event_id": event["id"], **item}
            for index, item in enumerate(event.get("platinum", []))
        ],
    }


def image_row(image: dict) -> dict:
    x, y = image.get("focus") or (None, None)
    row = {field: image.get(field) for field in IMAGE_FIELDS}
    return row | {"is_cropped": int(image["is_cropped"]), "focus_x": x, "focus_y": y}


def image_rows(catalog: dict) -> tuple[list[dict], list[dict]]:
    cleared = sorted(
        (image for image in catalog["images"] if all(image.get(field) for field in NEEDED_TO_SHOW)),
        key=lambda image: (IMAGE_KINDS.index(image["kind"]), image["id"]),
    )
    of_event, of_place = defaultdict(set), defaultdict(set)
    for position, image in enumerate(cleared):
        for number in image["events"]:
            of_event[number].add(position)
        for number in image["places"]:
            of_place[number].add(position)
    links = []
    for event in catalog["events"]:
        shown = [cleared[position] for position in sorted(of_event[event["id"]] | of_place[event["place"]])]
        links += [
            {"id": event["id"] * 100 + index, "event_id": event["id"], "image_id": image["id"]}
            for index, image in enumerate(shown)
        ]
    used = {link["image_id"] for link in links}
    images = [image_row(image) for image in cleared if image["id"] in used or image["kind"] == "illustration"]
    return images, links


def fill_indexes(connection: sqlite3.Connection, bodies: dict[int, str]) -> None:
    connection.execute(
        "INSERT INTO event_position SELECT event.id, lat, lat, lon, lon FROM event "
        "JOIN place ON place.id = place_id WHERE lat IS NOT NULL ORDER BY event.id"
    )
    query = (
        "SELECT event.id, event.name_ja, event.name_reading, event.name_en, event.title_ja, event.title_en, "
        "event.highlight_ja, "
        "place.name_ja, place.name_reading, place.name_en, place.town_ja, place.town_en, "
        "municipality.name_ja, municipality.name_en FROM event JOIN place ON place.id = place_id "
        "JOIN municipality ON code = municipality_code ORDER BY event.id"
    )
    rows = (
        (row[0], indexed(*row[1:7]), indexed(*row[7:]), bodies.get(row[0], ""))
        for row in connection.execute(query).fetchall()
    )
    connection.executemany("INSERT INTO event_search (rowid, name, place, body) VALUES (?, ?, ?, ?)", rows)
    connection.execute("INSERT INTO event_search (event_search) VALUES ('optimize')")


def bodies_of(events: list[dict]) -> dict[int, str]:
    return {
        event["id"]: indexed(*(text.get(key) for text in event["texts"] for key in ("about", "history")))
        for event in events
        if event.get("texts")
    }


def hashed_columns(connection: sqlite3.Connection, table: str) -> list[str]:
    return [row[1] for row in connection.execute(f"PRAGMA table_info({table})") if row[2] != "BLOB"]


def content_hash(connection: sqlite3.Connection) -> str:
    digest = hashlib.sha256()
    for table in CONTENT_TABLES:
        columns = hashed_columns(connection, table)
        digest.update(f"{table}\n".encode())
        fields = ", ".join(
            f"CASE typeof({name}) WHEN 'real' THEN printf('%.6f', {name}) ELSE quote({name}) END" for name in columns
        )
        for row in connection.execute(f"SELECT {fields} FROM {table} ORDER BY {columns[0]}"):
            digest.update("\x1f".join(row).encode())
            digest.update(b"\n")
    return digest.hexdigest()


def updated_on(catalog: dict) -> str:
    return max((item["checked_on"] for event in catalog["events"] for item in event["occurrences"]), default="")


def named_sources(catalog: dict) -> set[str]:
    return {item["source"] for event in catalog["events"] for item in [*event["sources"], *event.get("facts", [])]}


def build(catalog: dict, reference: dict, database: Path, with_body: bool = False, note: str = "") -> str:
    database.parent.mkdir(parents=True, exist_ok=True)
    database.unlink(missing_ok=True)
    connection = sqlite3.connect(database)
    connection.executescript("PRAGMA page_size = 8192; PRAGMA journal_mode = OFF; PRAGMA foreign_keys = ON;")
    connection.executescript((Path(__file__).parent / "schema.sql").read_text(encoding="utf-8"))
    insert(connection, "municipality", municipality_rows(reference["municipalities"]))
    named = named_sources(catalog)
    insert(connection, "source", [source for source in reference["sources"] if source["id"] in named])
    insert(connection, "place", [place_row(place) for place in catalog["places"]])
    insert(connection, "event", [event_row(event) for event in catalog["events"]])
    insert(connection, "rule", [rule_row(event) for event in catalog["events"]])
    children = [child_rows(event) for event in catalog["events"]]
    for table in ("event_text", "event_fact", "occurrence", "past_date", "event_source", "platinum_criterion"):
        insert(connection, table, [row for child in children for row in child[table]])
    images, links = image_rows(catalog)
    insert(connection, "image", images)
    insert(connection, "event_image", links)
    fill_indexes(connection, bodies_of(catalog["events"]) if with_body else {})
    digest = content_hash(connection)
    meta = {
        "schema_version": SCHEMA_VERSION,
        "content_sha256": digest,
        "updated_on": updated_on(catalog),
        "synthetic": note,
    }
    insert(connection, "meta", [{"key": key, "value": str(value)} for key, value in meta.items()])
    connection.commit()
    connection.executescript("ANALYZE; VACUUM;")
    problems = connection.execute("PRAGMA foreign_key_check").fetchall()
    if problems or connection.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
        raise ValueError(f"broken database: {problems[:3]}")
    connection.close()
    return digest


def load(name: str = "open", root: Path = ROOT) -> tuple[dict, dict]:
    data = edition("open", root).data
    catalog = tree.read_tree(*dict.fromkeys((data, edition(name, root).data)))
    sources = [
        {"id": key, **{field: value[field] for field in ("name_ja", "name_en", "terms", "attribution")}}
        for key, value in tree.read_json(data / "sources.json").items()
    ]
    return catalog, {"municipalities": tree.read_json(data / "municipalities.json"), "sources": sources}
