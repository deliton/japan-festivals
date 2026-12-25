from __future__ import annotations

import argparse
import io
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path

import build_db
import delta
from editions import ROOT, edition

import build


def checked_out(reference: str, folder: Path) -> Path:
    archive = subprocess.run(
        ["git", "-C", str(ROOT), "archive", reference, "data"],
        check=True,
        capture_output=True,
    ).stdout
    with tarfile.open(fileobj=io.BytesIO(archive)) as packed:
        packed.extractall(folder, filter="data")
    return folder


def release(base: Path, root: Path = ROOT) -> Path | None:
    target = edition("open", root)
    with tempfile.TemporaryDirectory() as folder:
        old, new = Path(folder) / "old.sqlite", Path(folder) / "new.sqlite"
        build_db.build(*build_db.load("open", base), old)
        build_db.build(*build_db.load("open", root), new)
        path = delta.write_delta(old, new, target.deltas)
        with delta.open_read(new) as connection:
            info = delta.meta(connection)
    kept = {step["path"] for step in delta.chain(target.deltas, info["content_sha256"], int(info["schema_version"]))}
    for stale in set(target.deltas.glob("delta-*.json.gz")) - kept:
        stale.unlink()
    return path


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default="origin/main")
    options = parser.parse_args()
    with tempfile.TemporaryDirectory() as folder:
        path = release(checked_out(options.base, Path(folder)))
    build.build()
    sys.stdout.write(f"{path.name}, {path.stat().st_size} bytes\n" if path else "nothing changed\n")


if __name__ == "__main__":
    main()
