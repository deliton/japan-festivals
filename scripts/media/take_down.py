from __future__ import annotations

import argparse
import json
from datetime import date
from pathlib import Path

from region import ROOT, TREES, read, write


def rows_of(root: Path) -> list[tuple[Path, dict]]:
    paths = [path for tree in TREES for path in sorted((root / tree / "media" / "images").glob("*/*.json"))]
    return [(path, row) for path in paths for row in read(path)]


def take_out(path: Path, page: str) -> None:
    left = [row for row in read(path) if row["page_url"] != page]
    if left:
        write(path, left)
    else:
        path.unlink()


def remember(listed_at: Path, picture: dict) -> None:
    listed = read(listed_at) if listed_at.exists() else []
    if picture["page_url"] not in {row["page_url"] for row in listed}:
        write(listed_at, [*listed, picture])


def take_down(number: int, day: str, root: Path = ROOT) -> dict:
    rows = rows_of(root)
    page = next((row["page_url"] for _, row in rows if row["id"] == number), None)
    if page is None:
        raise SystemExit(f"no picture has the id {number}")
    remember(root / "data" / "media" / "taken_down.json", {"id": number, "page_url": page, "taken_down_on": day})
    changed = sorted({path for path, row in rows if row["page_url"] == page})
    for path in changed:
        take_out(path, page)
    return {"page_url": page, "files": [path.relative_to(root).as_posix() for path in changed]}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("id", type=int)
    parser.add_argument("--day", type=date.fromisoformat, default=date.today())
    options = parser.parse_args()
    print(json.dumps(take_down(options.id, options.day.isoformat()), ensure_ascii=False))


if __name__ == "__main__":
    main()
