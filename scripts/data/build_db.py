from __future__ import annotations

import hashlib
import sqlite3
from pathlib import Path

import addresses
import rows
import stories
import tiers
import tree
from closed import refuse_closed
from editions import ROOT, edition
from search_text import indexed

SCHEMA_VERSION = 4
CONTENT_TABLES = (
    "municipality",
    "source",
    "place",
    "event",
    "old_address",
    "event_text",
    "event_fact",
    "rule",
    "occurrence",
    "past_date",
    "event_source",
    "image",
    "event_image",
    "tier_reason",
)
DELTA_TABLES = (*CONTENT_TABLES, "place_text", "kind_text")


def insert(connection: sqlite3.Connection, table: str, rows: list[dict]) -> None:
    if not rows:
        return
    columns = list(rows[0])
    marks = ", ".join("?" for _ in columns)
    statement = f"INSERT INTO {table} ({', '.join(columns)}) VALUES ({marks})"
    connection.executemany(statement, [[row[column] for column in columns] for row in rows])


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


def fill_children(connection: sqlite3.Connection, events: list[dict]) -> None:
    children = [rows.child_rows(event) for event in events]
    for table in children[0] if children else ():
        insert(connection, table, [row for child in children for row in child[table]])


def fill_tables(connection: sqlite3.Connection, catalog: dict, reference: dict) -> None:
    insert(connection, "municipality", rows.municipality_rows(reference["municipalities"]))
    named = named_sources(catalog)
    insert(connection, "source", [source for source in reference["sources"] if source["id"] in named])
    insert(connection, "place", [rows.place_row(place) for place in catalog["places"]])
    texts = stories.table_rows(catalog)
    digests = stories.digests(catalog, texts)
    insert(connection, "event", [rows.event_row(event, digests[event["id"]]) for event in catalog["events"]])
    for table, lines in texts.items():
        insert(connection, table, lines)
    insert(connection, "rule", [rows.rule_row(event) for event in catalog["events"]])
    fill_children(connection, catalog["events"])
    images, links = rows.image_rows(catalog)
    insert(connection, "image", images)
    insert(connection, "event_image", links)


def refuse_broken(connection: sqlite3.Connection) -> None:
    problems = connection.execute("PRAGMA foreign_key_check").fetchall()
    if problems or connection.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
        raise ValueError(f"broken database: {problems[:3]}")


def build(catalog: dict, reference: dict, database: Path, with_body: bool = False, note: str = "") -> str:
    database.parent.mkdir(parents=True, exist_ok=True)
    database.unlink(missing_ok=True)
    connection = sqlite3.connect(database)
    connection.executescript("PRAGMA page_size = 8192; PRAGMA journal_mode = OFF; PRAGMA foreign_keys = ON;")
    connection.executescript((Path(__file__).parent / "schema.sql").read_text(encoding="utf-8"))
    fill_tables(connection, catalog, reference)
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
    refuse_broken(connection)
    connection.close()
    return digest


def load(name: str = "open", root: Path = ROOT) -> tuple[dict, dict]:
    data = edition("open", root).data
    folders = tuple(dict.fromkeys((data, edition(name, root).data)))
    catalog = tree.read_named(*folders)
    addresses.attach(catalog, addresses.read(*folders), name)
    stories.attach(catalog, folders)
    known = tree.read_json(data / "sources.json")
    tiers.attach(catalog, folders, known)
    if name == "open":
        refuse_closed(catalog, known)
    sources = [
        {"id": key, **{field: value[field] for field in ("name_ja", "name_en", "terms", "attribution")}}
        for key, value in known.items()
    ]
    return catalog, {"municipalities": tree.read_json(data / "municipalities.json"), "sources": sources}
