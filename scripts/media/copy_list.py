from __future__ import annotations

from collections.abc import Callable
from pathlib import Path

from region import ROOT, read, write

FOLDER = Path("public") / "photos"
Maker = Callable[[Path, str, dict], dict[str, int]]


def copy_path(root: Path, code: str, number: int | str, width: int) -> Path:
    return root / FOLDER / code / f"{number}-{width}.webp"


def images_of(root: Path, code: str) -> dict[str, dict]:
    towns = [read(path) for path in sorted((root / "data" / "media" / "images" / code).glob("*.json"))]
    return {str(image["id"]): image for town in towns for image in town if image["clearance"] == "licence"}


def remove_others(root: Path, code: str, kept: set[str]) -> int:
    others = [path for path in (root / FOLDER / code).glob("*.webp") if path.stem.rsplit("-", 1)[0] not in kept]
    for path in others:
        path.unlink()
    return len(others)


def list_path(root: Path, code: str) -> Path:
    return root / "data" / "media" / "copies" / f"{code}.json"


def forget(root: Path, code: str, number: int) -> list[str]:
    path = list_path(root, code)
    listed = read(path) if path.exists() else {}
    if str(number) not in listed:
        return []
    write(path, {other: size for other, size in listed.items() if other != str(number)})
    copies = sorted((root / FOLDER / code).glob(f"{number}-*.webp"))
    for copy in copies:
        copy.unlink()
    return [file.relative_to(root).as_posix() for file in (path, *copies)]


def copy_all(code: str, make: Maker, root: Path = ROOT, most: int | None = None) -> dict[str, int]:
    listed_at = list_path(root, code)
    images = images_of(root, code)
    listed = read(listed_at) if listed_at.exists() else {}
    listed = {number: size for number, size in listed.items() if number in images}
    removed = remove_others(root, code, set(listed))
    waiting = sorted((number for number in images if number not in listed), key=lambda number: images[number]["kind"])
    for number in waiting[:most]:
        listed[number] = make(root, code, images[number])
        write(listed_at, listed)
    write(listed_at, dict(sorted(listed.items(), key=lambda row: int(row[0]))))
    size = sum(path.stat().st_size for path in (root / FOLDER / code).glob("*.webp"))
    return {"copied": len(listed), "left": len(images) - len(listed), "removed files": removed, "bytes": size}
