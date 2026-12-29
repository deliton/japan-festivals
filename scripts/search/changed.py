from __future__ import annotations

import hashlib
import sqlite3
from collections import defaultdict
from pathlib import Path
from urllib.parse import quote

UNSEEN = {"id", "event_id", "place_id", "checked_on", "content", "registry_id"}
TABLES = ("event", "rule", "occurrence", "event_text", "event_fact", "event_image", "past_date", "event_source")
AS_IN_A_LINK = "!'()*~-_."


def columns(database: sqlite3.Connection, table: str) -> list[str]:
    return [name for _, name, *_ in database.execute(f"PRAGMA table_info({table})") if name not in UNSEEN]


def rows_of_events(database: sqlite3.Connection):
    for table in TABLES:
        key = "id" if table == "event" else "event_id"
        wanted = ", ".join(columns(database, table))
        yield from database.execute(f"SELECT {key}, '{table}', {wanted} FROM {table} ORDER BY {key}, {wanted}")
    wanted = ", ".join(f"place.{name}" for name in columns(database, "place"))
    yield from database.execute(
        f"SELECT event.id, 'place', {wanted}, place_text.content_sha256 FROM event"
        " JOIN place ON place.id = event.place_id"
        " LEFT JOIN place_text ON place_text.place_id = place.id ORDER BY event.id, lang"
    )


def fingerprints(database: sqlite3.Connection) -> dict[int, str]:
    marks = defaultdict(hashlib.sha256)
    for number, *row in rows_of_events(database):
        marks[number].update(repr(row).encode())
    return {number: mark.hexdigest() for number, mark in marks.items()}


def paths(database: sqlite3.Connection) -> dict[int, set[str]]:
    rows = database.execute("SELECT id, slug_ja, slug_en FROM event")
    return {
        number: {f"/ja/events/{quote(ja, safe=AS_IN_A_LINK)}", f"/en/events/{quote(en, safe=AS_IN_A_LINK)}"}
        for number, ja, en in rows
    }


def read(path: Path) -> tuple[dict[int, str], dict[int, set[str]]]:
    database = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
    try:
        return fingerprints(database), paths(database)
    finally:
        database.close()


def changed_paths(before: Path, after: Path) -> list[str]:
    (old_marks, old_paths), (new_marks, new_paths) = read(before), read(after)
    changed = {
        number for number in old_marks.keys() | new_marks.keys() if old_marks.get(number) != new_marks.get(number)
    }
    return sorted(set().union(*(found.get(number, set()) for number in changed for found in (old_paths, new_paths))))
