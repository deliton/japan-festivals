from __future__ import annotations

import argparse
import json
from datetime import date
from pathlib import Path
from urllib.parse import unquote

from copy_list import forget
from region import ROOT, TREES, read, write


def images_at(root: Path, tree: str) -> list[Path]:
    return sorted((root / tree / "media" / "images").glob("*/*.json"))


def page_of(number: int, root: Path) -> str:
    rows = [row for tree in TREES for path in images_at(root, tree) for row in read(path)]
    pages = {unquote(row["page_url"]): row["page_url"] for row in rows if row["id"] == number}
    if len(pages) != 1:
        raise SystemExit(f"{len(pages)} pictures have the id {number}, nothing was changed")
    return next(iter(pages.values()))


def take_out(path: Path, page: str) -> list[int]:
    rows = read(path)
    left = [row for row in rows if unquote(row["page_url"]) != unquote(page)]
    if len(left) == len(rows):
        return []
    if left:
        write(path, left)
    else:
        path.unlink()
    return [row["id"] for row in rows if row not in left]


def remember(listed_at: Path, picture: dict) -> None:
    listed = read(listed_at) if listed_at.exists() else []
    if picture["page_url"] not in {row["page_url"] for row in listed}:
        write(listed_at, [*listed, picture])


def take_down(number: int, day: str, root: Path = ROOT) -> dict:
    page = page_of(number, root)
    changed = []
    for tree in TREES:
        found = {path: ids for path in images_at(root, tree) if (ids := take_out(path, page))}
        if found:
            picture = {"id": number, "page_url": page, "taken_down_on": day}
            remember(root / tree / "media" / "taken_down.json", picture)
        changed += [path.relative_to(root).as_posix() for path in found]
        changed += [copy for path, ids in found.items() for id_ in ids for copy in forget(root, path.parent.name, id_)]
    return {"page_url": page, "files": changed}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("id", type=int)
    parser.add_argument("--day", type=date.fromisoformat, default=date.today())
    options = parser.parse_args()
    print(json.dumps(take_down(options.id, options.day.isoformat()), ensure_ascii=False))


if __name__ == "__main__":
    main()
