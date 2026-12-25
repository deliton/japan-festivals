from __future__ import annotations

import argparse
import json
import shutil
import tempfile
from pathlib import Path

import build_db
import delta
from editions import ROOT, edition


def release(root: Path, name: str, version: int, first: bool) -> dict:
    target = edition(name, root)
    catalog, reference = build_db.load(root, name)
    target.database.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as folder:
        fresh = Path(folder) / "yoibi.sqlite"
        build_db.build(catalog, reference, fresh, version)
        manifest = delta.publish(fresh, target.files, None if first else target.database)
        shutil.copyfile(fresh, target.database)
    return manifest


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("version", type=int)
    parser.add_argument("--edition", choices=("open", "full"), default="open")
    parser.add_argument("--first", action="store_true")
    options = parser.parse_args()
    print(json.dumps(release(ROOT, options.edition, options.version, options.first), indent=2))


if __name__ == "__main__":
    main()
