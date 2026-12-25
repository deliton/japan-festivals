from __future__ import annotations

import json
import shutil
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts" / "data"))

import build_db
import delta

OUT = ROOT / "bench" / "out"
CHANGED = 500


def main() -> None:
    sizes = {}
    for count in (8500, 28000):
        source, target = OUT / f"synthetic-{count}.sqlite", OUT / f"synthetic-{count}-next.sqlite"
        shutil.copyfile(source, target)
        connection = sqlite3.connect(target)
        connection.execute(
            "UPDATE occurrence SET state = 'confirmed', checked_on = '2027-09-20' WHERE id IN "
            "(SELECT id FROM occurrence WHERE state = 'expected' ORDER BY id LIMIT ?)", (CHANGED,)
        )
        digest = build_db.content_hash(connection)
        connection.execute("UPDATE meta SET value = '2' WHERE key = 'data_version'")
        connection.execute("UPDATE meta SET value = ? WHERE key = 'content_sha256'", (digest,))
        connection.commit()
        connection.close()
        old, new = (sqlite3.connect(path) for path in (source, target))
        content = delta.pack(json.dumps(delta.difference(old, new), ensure_ascii=False, separators=(",", ":")).encode())
        (OUT / f"delta-{count}.json.gz").write_bytes(content)
        sizes[count] = {
            "changed_dates": CHANGED, "delta_bytes": len(content), "full_bytes": source.stat().st_size,
            "full_gz_bytes": len(delta.pack(source.read_bytes())),
        }
    (ROOT / "bench" / "delta-results.json").write_text(json.dumps(sizes, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(sizes, indent=2))


if __name__ == "__main__":
    main()
