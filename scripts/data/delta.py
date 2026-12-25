from __future__ import annotations

import base64
import gzip
import hashlib
import json
import sqlite3
from pathlib import Path

from build_db import CONTENT_TABLES

FORMAT = 1
KEEP_DELTAS = 24
MAX_CHAIN_SHARE = 0.3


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
        "from": int(before["data_version"]),
        "to": int(after["data_version"]),
        "from_content_sha256": before["content_sha256"],
        "to_content_sha256": after["content_sha256"],
        "tables": tables,
    }


def pack(content: bytes) -> bytes:
    return gzip.compress(content, compresslevel=9, mtime=0)


def described(path: Path, content: bytes) -> dict:
    return {"file": path.name, "bytes": len(content), "sha256": hashlib.sha256(content).hexdigest()}


def write_file(path: Path, content: bytes) -> dict:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(content)
    return described(path, content)


def publish(database: Path, folder: Path, previous: Path | None) -> dict:
    manifest_path = folder / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8")) if previous else {"deltas": []}
    new = sqlite3.connect(f"file:{database}?mode=ro", uri=True)
    info = meta(new)
    version = int(info["data_version"])
    full = write_file(folder / f"yoibi-{version}.sqlite.gz", pack(database.read_bytes()))
    if previous:
        old = sqlite3.connect(f"file:{previous}?mode=ro", uri=True)
        delta = difference(old, new)
        if delta["from"] >= version:
            raise ValueError("the data version has to grow")
        name = folder / f"delta-{delta['from']}-{version}.json.gz"
        content = pack(json.dumps(delta, ensure_ascii=False, separators=(",", ":")).encode())
        manifest["deltas"].append({"from": delta["from"], "to": version, **write_file(name, content)})
        old.close()
    manifest |= {
        "format": FORMAT,
        "schema_version": int(info["schema_version"]),
        "data_version": version,
        "content_sha256": info["content_sha256"],
        "full": full | {"unpacked_bytes": database.stat().st_size},
        "deltas": manifest["deltas"][-KEEP_DELTAS:],
        "max_chain_share": MAX_CHAIN_SHARE,
    }
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    new.close()
    return manifest
