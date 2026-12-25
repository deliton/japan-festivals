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


def read(path: Path) -> object:
    return json.loads(path.read_text("utf-8"))


def write(path: Path, value: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=1) + "\n", "utf-8")
