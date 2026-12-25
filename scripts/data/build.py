from __future__ import annotations

import argparse
import json
import os
import tempfile
from pathlib import Path

import build_db
import delta
import published
from editions import ROOT, edition

GENERATED = ("yoibi-*.sqlite.gz", "delta-*.json.gz", "manifest.json")


def replace_file(source: Path, target: Path) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    waiting = target.with_suffix(".new")
    waiting.write_bytes(source.read_bytes())
    waiting.replace(target)


def build(name: str = "open", root: Path = ROOT, base_url: str = "/data/", site: str = "") -> dict:
    target = edition(name, root)
    with tempfile.TemporaryDirectory() as temporary:
        folder = Path(temporary)
        fresh = folder / "yoibi.sqlite"
        build_db.build(*build_db.load(name, root), fresh)
        deltas = published.deltas_since(site, fresh, build_db.SCHEMA_VERSION, folder) if site else []
        for pattern in GENERATED:
            for old in target.files.glob(pattern):
                old.unlink()
        manifest = delta.manifest_of(fresh, deltas, target.files) | {"base_url": base_url}
        replace_file(fresh, target.database)
    (target.files / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return manifest


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--edition", choices=("open", "full"), default="open")
    parser.add_argument("--root", type=Path, default=ROOT)
    options = parser.parse_args()
    manifest = build(
        options.edition,
        options.root,
        base_url=(os.environ.get("YOIBI_FILES_URL") or "/data").rstrip("/") + "/",
        site=os.environ.get("YOIBI_PUBLISHED_URL") or "",
    )
    print(f"{manifest['events']} events, content {manifest['content_sha256'][:12]}, {len(manifest['deltas'])} deltas")


if __name__ == "__main__":
    main()
