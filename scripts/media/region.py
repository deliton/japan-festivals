from __future__ import annotations

import json
import os
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MEDIA = ROOT / "data" / "media"
TREES = ("data", "private/data")
WORK = Path(os.environ.get("MEDIA_WORK", Path.home() / ".cache" / "festival-media-work"))


@dataclass(frozen=True)
class Region:
    code: str
    name_ja: str
    name_en: str
    wikidata: str
    commons_categories: tuple[str, ...]
    wikipedia_categories: tuple[str, ...]
    searches: tuple[str, ...]

    @property
    def work(self) -> Path:
        folder = WORK / self.code
        folder.mkdir(parents=True, exist_ok=True)
        return folder


def load_region(code: str, path: Path = MEDIA / "regions.json") -> Region:
    row = json.loads(path.read_text("utf-8"))[code]
    return Region(
        code=code,
        name_ja=row["name_ja"],
        name_en=row["name_en"],
        wikidata=row["wikidata"],
        commons_categories=tuple(row["commons_categories"]),
        wikipedia_categories=tuple(row["wikipedia_categories"]),
        searches=tuple(row["searches"]),
    )


def catalogue(region: Region, tree: Path) -> dict[str, list[dict]]:
    towns = [read(path) for path in sorted((tree / "catalog" / region.code).glob("*.json"))]
    return {table: [row for town in towns for row in town[table]] for table in ("events", "places")}


def items_of_places(region: Region, places: list[dict], media: Path = MEDIA) -> dict[int, str]:
    path = media / "places" / f"{region.code}.json"
    by_hand = {int(place): item for place, item in read(path).items()} if path.exists() else {}
    known = {place["id"]: place["wikidata"] or by_hand.get(place["id"]) for place in places}
    return {place: item for place, item in known.items() if item}


def names_of_place(place: int, items: dict[int, str]) -> list[str]:
    return [name for name in (items.get(place), f"place:{place}") if name]


def read(path: Path) -> object:
    return json.loads(path.read_text("utf-8"))


def write(path: Path, value: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=1) + "\n", "utf-8")
