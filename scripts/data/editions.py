from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


@dataclass(frozen=True)
class Edition:
    data: Path
    database: Path
    files: Path

    @property
    def deltas(self) -> Path:
        return self.data / "deltas"


def edition(name: str, root: Path = ROOT) -> Edition:
    base = {"open": root, "full": root / "private"}[name]
    return Edition(base / "data", base / "db" / "yoibi.sqlite", base / "public" / "data")
