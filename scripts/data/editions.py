from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SAMPLE = ROOT / "tests" / "sample"


@dataclass(frozen=True)
class Edition:
    data: Path
    database: Path
    files: Path


def edition(name: str, root: Path = ROOT) -> Edition:
    base = {"open": root, "full": root / "private"}[name]
    return Edition(base / "data", base / "db" / "yoibi.sqlite", base / "public" / "data")
