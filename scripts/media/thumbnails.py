from __future__ import annotations

import argparse
import hashlib
import json
import urllib.error
import urllib.parse
from pathlib import Path

import client
from region import load_region, read

NARROWEST = 500


def picture_path(folder: Path, title: str) -> Path:
    return folder / f"{hashlib.sha1(title.encode()).hexdigest()[:16]}.jpg"


def thumbnail_address(title: str, width: int) -> str:
    name = title.removeprefix("File:").replace(" ", "_")
    return f"{client.THUMBNAILS}?{urllib.parse.urlencode({'f': name, 'w': width})}"


def download(titles: list[str], details: dict[str, dict], folder: Path) -> list[str]:
    failed = []
    folder.mkdir(parents=True, exist_ok=True)
    for title in titles:
        path = picture_path(folder, title)
        if path.exists():
            continue
        try:
            path.write_bytes(
                client.request_bytes(thumbnail_address(title, min(NARROWEST, details[title]["width"] - 1)))
            )
        except urllib.error.HTTPError:
            failed.append(title)
    return failed


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("region")
    region = load_region(parser.parse_args().region)
    details = read(region.work / "details.json")
    waiting = [row["file"] for row in read(region.work / "candidates.json") if row["look"]]
    failed = download(waiting, details, region.work / "thumbnails")
    print(json.dumps({"asked": len(waiting), "failed": failed}, ensure_ascii=False))


if __name__ == "__main__":
    main()
