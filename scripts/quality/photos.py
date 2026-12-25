import json
import re
import sys
from pathlib import Path

from settings import ROOT, load, tracked_files
from sources import is_open

WEBP = (b"RIFF", b"WEBP")


def photo_files(files: list[str], rules: dict) -> list[str]:
    return [name for name in files if name.startswith(rules["folder"]) and name != f"{rules['folder']}README.md"]


def parts_of(name: str, rules: dict) -> tuple[str, str, int] | None:
    found = re.fullmatch(r"(\d\d)/(\d+)-(\d+)\.webp", name.removeprefix(rules["folder"]))
    if not found or int(found[3]) not in rules["widths"]:
        return None
    return found[1], found[2], int(found[3])


def file_errors(name: str, content: bytes, rules: dict) -> list[str]:
    errors = []
    if len(content) > rules["maxBytes"]:
        errors.append(f"{name}: {len(content)} bytes, over the {rules['maxBytes']} of a light copy")
    if (content[:4], content[8:12]) != WEBP:
        errors.append(f"{name}: not a WebP picture")
    return errors


def credit_errors(name: str, image: dict | None, config: dict) -> list[str]:
    if image is None:
        return [f"{name}: no row in data/media/images, so nobody is credited for it"]
    if image.get("clearance") != "licence" or not is_open(image.get("licence"), config):
        return [f"{name}: only a photo with an open licence may have a copy here"]
    return [
        f"{name}: its row has no {field}" for field in ("author", "licence_url", "page_url") if not image.get(field)
    ]


def list_errors(listed: set[tuple[str, str]], found: set[tuple[str, str, int]], rules: dict) -> list[str]:
    wanted = {(code, number, width) for code, number in listed for width in rules["widths"]}
    missing = [
        f"{code}/{number}-{width}.webp: in data/media/copies, but not in the folder"
        for code, number, width in sorted(wanted - found)
    ]
    extra = [
        f"{code}/{number}-{width}.webp: in the folder, but not in data/media/copies"
        for code, number, width in sorted(found - wanted)
    ]
    return missing + extra


def rows_of(data: Path) -> dict[tuple[str, str], dict]:
    paths = sorted((data / "media" / "images").glob("*/*.json"))
    return {
        (path.parent.name, str(image["id"])): image
        for path in paths
        for image in json.loads(path.read_text(encoding="utf-8"))
    }


def listed_in(data: Path) -> set[tuple[str, str]]:
    paths = sorted((data / "media" / "copies").glob("*.json"))
    return {(path.stem, number) for path in paths for number in json.loads(path.read_text(encoding="utf-8"))}


def errors_in(root: Path, files: list[str], config: dict) -> list[str]:
    rules = config["images"]["copies"]
    rows, found, errors = rows_of(root / "data"), set(), []
    for name in photo_files(files, rules):
        parts = parts_of(name, rules)
        if parts is None:
            errors.append(f"{name}: a copy is called <prefecture>/<id>-<{'|'.join(map(str, rules['widths']))}>.webp")
            continue
        found.add(parts)
        errors += file_errors(name, (root / name).read_bytes(), rules)
        errors += credit_errors(name, rows.get(parts[:2]), config)
    return errors + list_errors(listed_in(root / "data"), found, rules)


def main() -> int:
    files, config = tracked_files(), load()
    errors = errors_in(ROOT, files, config)
    for error in errors:
        print(f"error: {error}", file=sys.stderr)
    if not errors:
        print(f"photos are in order: {len(photo_files(files, config['images']['copies']))} light copies")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
