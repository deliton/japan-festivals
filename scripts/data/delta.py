from __future__ import annotations

import base64
import gzip
import hashlib
import json
import sqlite3
from pathlib import Path

from build_db import CONTENT_TABLES

FORMAT = 2
KEEP_DELTAS = 24
MAX_CHAIN_SHARE = 0.3
SHORT = 12


def open_read(path: Path) -> sqlite3.Connection:
    return sqlite3.connect(f"file:{path}?mode=ro", uri=True)


def meta(connection: sqlite3.Connection) -> dict[str, str]:
    return dict(connection.execute("SELECT key, value FROM meta"))


def rows_of(connection: sqlite3.Connection, table: str) -> tuple[list[str], dict]:
    columns = [row[1] for row in connection.execute(f"PRAGMA table_info({table})")]
    rows = connection.execute(f"SELECT * FROM {table} ORDER BY {columns[0]}")
    return columns, {row[0]: list(row) for row in rows}


def portable(row: list) -> list:
    return [{"base64": base64.b64encode(value).decode()} if isinstance(value, bytes) else value for value in row]


def difference(old: sqlite3.Connection, new: sqlite3.Connection) -> dict:
    before, after = meta(old), meta(new)
    if before["schema_version"] != after["schema_version"]:
        raise ValueError("a schema change needs a full download")
    tables = {}
    for table in CONTENT_TABLES:
        columns, old_rows = rows_of(old, table)
        _, new_rows = rows_of(new, table)
        upsert = [portable(row) for key, row in new_rows.items() if old_rows.get(key) != row]
        delete = [key for key in old_rows if key not in new_rows]
        if upsert or delete:
            tables[table] = {"columns": columns, "upsert": upsert, "delete": delete}
    return {
        "format": FORMAT,
        "schema_version": int(after["schema_version"]),
        "from": before["content_sha256"],
        "to": after["content_sha256"],
        "updated_on": after["updated_on"],
        "tables": tables,
    }


def pack(content: bytes) -> bytes:
    return gzip.compress(content, compresslevel=9, mtime=0)


def unpack(path: Path) -> dict:
    return json.loads(gzip.decompress(path.read_bytes()))


def described(path: Path) -> dict:
    content = path.read_bytes()
    return {"file": path.name, "bytes": len(content), "sha256": hashlib.sha256(content).hexdigest()}


def write_delta(old: Path, new: Path, folder: Path) -> Path | None:
    with open_read(old) as before, open_read(new) as after:
        change = difference(before, after)
    if change["from"] == change["to"]:
        return None
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / f"delta-{change['from'][:SHORT]}-{change['to'][:SHORT]}.json.gz"
    path.write_bytes(pack(json.dumps(change, ensure_ascii=False, separators=(",", ":")).encode()))
    return path


def chain(folder: Path, target: str, schema_version: int) -> list[dict]:
    arriving = {}
    for path in sorted(folder.glob("delta-*.json.gz")):
        change = unpack(path)
        if change["format"] == FORMAT and change["schema_version"] == schema_version:
            arriving.setdefault(change["to"], {"from": change["from"], "to": change["to"], "path": path})
    steps: list[dict] = []
    while target in arriving and len(steps) < KEEP_DELTAS:
        step = arriving.pop(target)
        steps.append(step)
        target = step["from"]
    return steps[::-1]


def manifest_of(database: Path, deltas: Path, files: Path) -> dict:
    with open_read(database) as connection:
        info = meta(connection)
        events = connection.execute("SELECT count(*) FROM event").fetchone()[0]
    files.mkdir(parents=True, exist_ok=True)
    content = pack(database.read_bytes())
    full = files / f"yoibi-{hashlib.sha256(content).hexdigest()[:SHORT]}.sqlite.gz"
    full.write_bytes(content)
    steps = chain(deltas, info["content_sha256"], int(info["schema_version"]))
    for step in steps:
        (files / step["path"].name).write_bytes(step["path"].read_bytes())
    return {
        "format": FORMAT,
        "schema_version": int(info["schema_version"]),
        "content_sha256": info["content_sha256"],
        "updated_on": info["updated_on"],
        "events": events,
        "full": described(full) | {"unpacked_bytes": database.stat().st_size},
        "deltas": [{"from": step["from"], "to": step["to"], **described(step["path"])} for step in steps],
        "max_chain_share": MAX_CHAIN_SHARE,
    }
