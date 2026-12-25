from __future__ import annotations

from collections.abc import Callable
from http.client import HTTPException
from pathlib import Path

from region import ROOT, read, write

FOLDER = Path("public") / "photos"
WIDTHS = (640, 1280)
WIDE = 1920
SMALL = min(WIDTHS)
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
    changed = sorted((root / FOLDER / code).glob(f"{number}-*.webp"))
    for copy in changed:
        copy.unlink()
    listed = read(path) if path.exists() else {}
    if str(number) in listed:
        write(path, {other: copy for other, copy in listed.items() if other != str(number)})
        changed.append(path)
    return [file.relative_to(root).as_posix() for file in changed]


def widths_for(kind: str) -> tuple[int, ...]:
    return (SMALL,) if kind == "place" else WIDTHS


def widths_of(copy: dict) -> tuple[int, ...]:
    if copy.get("small"):
        return (SMALL,)
    return (*WIDTHS, WIDE) if "wide" in copy else WIDTHS


def still_right(root: Path, code: str, images: dict[str, dict]) -> dict[str, dict]:
    path = list_path(root, code)
    listed = read(path) if path.exists() else {}
    in_folder = {file.name for file in (root / FOLDER / code).glob("*.webp")}
    return {
        number: copy
        for number, copy in listed.items()
        if number in images
        and copy.get("page_url") == images[number]["page_url"]
        and not (copy.get("small") and images[number]["kind"] != "place")
        and {f"{number}-{width}.webp" for width in widths_of(copy)} <= in_folder
    }


def widen(code: str, numbers: list[str], make_wide: Maker, root: Path = ROOT) -> dict[str, dict[str, int]]:
    listed_at = list_path(root, code)
    images, listed = images_of(root, code), read(listed_at)
    if unknown := sorted(set(numbers) - images.keys() | set(numbers) - listed.keys()):
        raise ValueError(f"no light copy to widen: {unknown}")
    if small := [number for number in numbers if listed[number].get("small")]:
        raise ValueError(f"only the small size is kept: {small}")
    for number in numbers:
        listed[number]["wide"] = make_wide(root, code, images[number])
        write(listed_at, listed)
    return {number: listed[number]["wide"] for number in numbers}


def wide_ones(root: Path, code: str) -> set[str]:
    path = list_path(root, code)
    return {number for number, copy in (read(path) if path.exists() else {}).items() if "wide" in copy}


def copy_all(code: str, make: Maker, root: Path = ROOT, most: int | None = None) -> dict[str, object]:
    listed_at = list_path(root, code)
    images, wide = images_of(root, code), wide_ones(root, code)
    listed = still_right(root, code, images)
    removed = remove_others(root, code, set(listed))
    waiting = sorted((number for number in images if number not in listed), key=lambda number: images[number]["kind"])
    failed = {}
    for number in waiting[:most]:
        try:
            size = make(root, code, images[number])
        except (OSError, HTTPException, ValueError) as error:
            failed[number] = str(error)
            continue
        listed[number] = {"page_url": images[number]["page_url"], **size}
        write(listed_at, listed)
    write(listed_at, dict(sorted(listed.items(), key=lambda row: int(row[0]))))
    size = sum(path.stat().st_size for path in (root / FOLDER / code).glob("*.webp"))
    left = len(images) - len(listed)
    report = {"copied": len(listed), "left": left, "failed": failed, "removed files": removed, "bytes": size}
    return report | {"no longer wide": sorted(wide - wide_ones(root, code))}
