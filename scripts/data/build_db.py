from __future__ import annotations

import hashlib
import json
import sqlite3
import zlib
from pathlib import Path

import rules
from editions import edition
from search_text import indexed

SCHEMA_VERSION = 1
CONTENT_TABLES = (
    "municipality", "source", "place", "event", "event_text", "rule", "occurrence",
    "past_date", "event_source", "image", "event_image", "platinum_criterion",
)
IMAGE_KINDS = ("event", "organiser", "visitor", "place", "illustration")
IMAGE_FIELDS = (
    "id", "kind", "motif", "url", "width", "height", "taken_year", "is_cropped", "caption_ja", "caption_en", "author",
    "source_name", "page_url", "licence", "licence_url", "credit_line", "clearance", "cleared_on",
)


def read(folder: Path, name: str):
    return json.loads((folder / name).read_text(encoding="utf-8"))


def insert(connection: sqlite3.Connection, table: str, rows: list[dict]) -> None:
    if not rows:
        return
    columns = list(rows[0])
    marks = ", ".join("?" for _ in columns)
    statement = f"INSERT INTO {table} ({', '.join(columns)}) VALUES ({marks})"
    connection.executemany(statement, [[row[column] for column in columns] for row in rows])


def rounded(degrees: float | None) -> float | None:
    return None if degrees is None else round(degrees, 6)


def place_row(place: dict) -> dict:
    return {
        "id": place["id"], "registry_id": place["registry"], "name_ja": place["name_ja"],
        "name_reading": place["name_reading"], "name_en": place["name_en"], "kind": place["kind"],
        "municipality_code": place["municipality"], "address_ja": place["address_ja"],
        "town_ja": place["town_ja"], "town_en": place["town_en"], "lat": rounded(place["lat"]), "lon": rounded(place["lon"]),
        "position_precision": place["precision"], "position_source": place["position_source"],
        "wikidata_id": place["wikidata"],
    }


def event_row(event: dict) -> dict:
    return {
        "id": event["id"], "place_id": event["place"], "name_ja": event["name_ja"], "name_en": event["name_en"],
        "title_ja": event["title_ja"], "title_en": event["title_en"], "highlight_ja": event["highlight_ja"],
        "type": event["type"], "has_fireworks": int(event["has_fireworks"]), "category": event["category"],
        "scale": event["scale"], "motif": event["motif"], "is_platinum": int(len(event.get("platinum", [])) >= 2),
    }


def rule_row(event: dict) -> dict:
    rule = rules.parse(event["rule"] or "") or rules.Rule("none")
    return {
        "event_id": event["id"], "kind": rule.kind, "month": rule.month, "day": rule.day, "nth": rule.nth,
        "weekday": rule.weekday, "first_offset": rule.first_offset, "length": rule.length,
        "every_years": event["every_years"], "basis": event["basis"], "stability": event["stability"],
    }


def packed(text: dict) -> bytes:
    content = json.dumps({key: text.get(key) for key in ("about", "history")}, ensure_ascii=False)
    compressor = zlib.compressobj(9, zlib.DEFLATED, -15, 9)
    return compressor.compress(content.encode()) + compressor.flush()


def text_row(event: dict, index: int, text: dict) -> dict:
    return {
        "id": event["id"] * 100 + index, "event_id": event["id"], "lang": text["lang"],
        "history_subject": text["history_subject"], "content": packed(text), "licence": text["licence"],
    }


def child_rows(event: dict) -> dict[str, list[dict]]:
    first = event["id"] * 100
    return {
        "event_text": [text_row(event, index, text) for index, text in enumerate(event.get("texts", []))],
        "occurrence": [
            {
                "id": event["id"] * 1000000 + item["year"] * 10 + index, "event_id": event["id"], "year": item["year"],
                "start_date": item["start"], "end_date": item["end"], "month": item["month"], "state": item["state"],
                "alternative_start": item["alternative_start"], "alternative_end": item["alternative_end"],
                "checked_on": item["checked_on"],
            }
            for index, item in enumerate(event["occurrences"])
        ],
        "past_date": [
            {
                "id": first + index, "event_id": event["id"], "year": item["year"], "main_day": item["day"],
                "state": item["state"],
            }
            for index, item in enumerate(event["past"])
        ],
        "event_source": [
            {
                "id": first + index, "event_id": event["id"], "source_id": item["source"], "url": item["url"],
                "checked_on": item["checked_on"],
            }
            for index, item in enumerate(event["sources"])
        ],
        "platinum_criterion": [
            {"id": first + index, "event_id": event["id"], **item}
            for index, item in enumerate(event.get("platinum", []))
        ],
    }


def image_rows(catalog: dict) -> tuple[list[dict], list[dict]]:
    cleared = sorted(
        (image for image in catalog["images"] if image["clearance"]),
        key=lambda image: (IMAGE_KINDS.index(image["kind"]), image["id"]),
    )
    links = []
    for event in catalog["events"]:
        shown = [image for image in cleared if event["id"] in image["events"] or event["place"] in image["places"]]
        links += [
            {"id": event["id"] * 100 + index, "event_id": event["id"], "image_id": image["id"]}
            for index, image in enumerate(shown)
        ]
    used = {link["image_id"] for link in links}
    images = [
        {field: image[field] for field in IMAGE_FIELDS} | {"is_cropped": int(image["is_cropped"])}
        for image in cleared
        if image["id"] in used or image["kind"] == "illustration"
    ]
    return images, links


def fill_indexes(connection: sqlite3.Connection, bodies: dict[int, str]) -> None:
    connection.execute(
        "INSERT INTO event_position SELECT event.id, lat, lat, lon, lon FROM event "
        "JOIN place ON place.id = place_id WHERE lat IS NOT NULL ORDER BY event.id"
    )
    query = (
        "SELECT event.id, event.name_ja, event.name_en, event.title_ja, event.title_en, event.highlight_ja, "
        "place.name_ja, place.name_reading, place.name_en, place.town_ja, place.town_en, "
        "municipality.name_ja, municipality.name_en FROM event JOIN place ON place.id = place_id "
        "JOIN municipality ON code = municipality_code ORDER BY event.id"
    )
    rows = (
        (row[0], indexed(*row[1:6]), indexed(*row[6:]), bodies.get(row[0], ""))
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


def content_hash(connection: sqlite3.Connection) -> str:
    digest = hashlib.sha256()
    for table in CONTENT_TABLES:
        columns = [row[1] for row in connection.execute(f"PRAGMA table_info({table})")]
        digest.update(f"{table}\n".encode())
        fields = ", ".join(
            f"CASE typeof({name}) WHEN 'real' THEN printf('%.6f', {name}) ELSE quote({name}) END" for name in columns
        )
        for row in connection.execute(f"SELECT {fields} FROM {table} ORDER BY {columns[0]}"):
            digest.update("\x1f".join(row).encode())
            digest.update(b"\n")
    return digest.hexdigest()


def build(catalog: dict, reference: dict, database: Path, version: int, with_body: bool = False, note: str = "") -> str:
    database.parent.mkdir(parents=True, exist_ok=True)
    database.unlink(missing_ok=True)
    connection = sqlite3.connect(database)
    connection.executescript("PRAGMA page_size = 8192; PRAGMA journal_mode = OFF; PRAGMA foreign_keys = ON;")
    connection.executescript((Path(__file__).parent / "schema.sql").read_text(encoding="utf-8"))
    insert(connection, "municipality", reference["municipalities"])
    named = {item["source"] for event in catalog["events"] for item in event["sources"]}
    insert(connection, "source", [source for source in reference["sources"] if source["id"] in named])
    insert(connection, "place", [place_row(place) for place in catalog["places"]])
    insert(connection, "event", [event_row(event) for event in catalog["events"]])
    insert(connection, "rule", [rule_row(event) for event in catalog["events"]])
    children = [child_rows(event) for event in catalog["events"]]
    for table in ("event_text", "occurrence", "past_date", "event_source", "platinum_criterion"):
        insert(connection, table, [row for child in children for row in child[table]])
    images, links = image_rows(catalog)
    insert(connection, "image", images)
    insert(connection, "event_image", links)
    fill_indexes(connection, bodies_of(catalog["events"]) if with_body else {})
    digest = content_hash(connection)
    meta = {
        "schema_version": SCHEMA_VERSION, "data_version": version, "content_sha256": digest, "synthetic": note,
    }
    insert(connection, "meta", [{"key": key, "value": str(value)} for key, value in meta.items()])
    connection.commit()
    connection.executescript("ANALYZE; VACUUM;")
    problems = connection.execute("PRAGMA foreign_key_check").fetchall()
    if problems or connection.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
        raise ValueError(f"broken database: {problems[:3]}")
    connection.close()
    return digest


def load(root: Path, name: str) -> tuple[dict, dict]:
    data = edition("open", root).data
    folder = edition(name, root).data / "catalog"
    catalog = {table: read(folder, f"{table}.json") for table in ("places", "events", "images")}
    sources = [
        {"id": key, **{field: value[field] for field in ("name_ja", "name_en", "terms", "attribution")}}
        for key, value in read(data, "sources.json").items()
    ]
    return catalog, {"municipalities": read(data, "municipalities.json"), "sources": sources}
