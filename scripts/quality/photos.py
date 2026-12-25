import json
import re
import sys
from pathlib import Path

from settings import ROOT, load, tracked_files
from sources import is_open

WEBP = (b"RIFF", b"WEBP")
WIDEST = 1280


def widths_of(copy: dict, rules: dict) -> list[int]:
    if copy.get("small"):
        return [min(rules["widths"])]
    return [*rules["widths"], rules["wide"]] if "wide" in copy else rules["widths"]


def photo_files(files: list[str], rules: dict) -> list[str]:
    return [name for name in files if name.startswith(rules["folder"]) and name != f"{rules['folder']}README.md"]


def parts_of(name: str, rules: dict) -> tuple[str, str, int] | None:
    found = re.fullmatch(r"(\d\d)/(\d+)-(\d+)\.webp", name.removeprefix(rules["folder"]))
    if not found or int(found[3]) not in (*rules["widths"], rules["wide"]):
        return None
    return found[1], found[2], int(found[3])


def file_errors(name: str, content: bytes, rules: dict) -> list[str]:
    errors = []
    if len(content) > rules["maxBytes"]:
        errors.append(f"{name}: {len(content)} bytes, over the {rules['maxBytes']} of a light copy")
    if (content[:4], content[8:12]) != WEBP:
        errors.append(f"{name}: not a WebP picture")
    elif int.from_bytes(content[4:8], "little") + 8 != len(content):
        errors.append(f"{name}: cut short or damaged")
    return errors


def credit_errors(name: str, image: dict | None, config: dict) -> list[str]:
    if image is None:
        return [f"{name}: no row in data/media/images, so nobody is credited for it"]
    if image.get("clearance") != "licence" or not is_open(image.get("licence"), config):
        return [f"{name}: only a photo with an open licence may have a copy here"]
    return [
        f"{name}: its row has no {field}" for field in ("author", "licence_url", "page_url") if not image.get(field)
    ]


def size_of(content: bytes) -> dict[str, int]:
    width, height = (int.from_bytes(content[start : start + 2], "little") & 0x3FFF for start in (26, 28))
    return {"width": width, "height": height}


def fits(size: dict[str, int], copy: dict, widest: int) -> bool:
    width, height = copy.get("width") or 0, copy.get("height") or 0
    if widest == WIDEST or copy.get("small"):
        return size == {"width": width, "height": height}
    if widest > WIDEST and size != copy.get("wide"):
        return False
    proportions = abs(size["width"] * height - size["height"] * width)
    return size["width"] <= widest and proportions <= max(width, height, *size.values())


def copy_errors(name: str, content: bytes, copy: dict | None, image: dict | None) -> list[str]:
    if copy is None or image is None:
        return []
    errors = []
    if copy.get("page_url") != image.get("page_url"):
        errors.append(f"{name}: made from another page than the one its row credits, make the copy again")
    if copy.get("small") and image.get("kind") != "place":
        errors.append(f"{name}: only a photo of a place may have the small size alone, make the copy again")
    if not fits(size_of(content), copy, int(name.rsplit("-", 1)[1].removesuffix(".webp"))):
        errors.append(f"{name}: data/media/copies gives another size")
    return errors


def list_errors(listed: dict[tuple[str, str], dict], found: set[tuple[str, str, int]], rules: dict) -> list[str]:
    wanted = {(code, number, width) for (code, number), copy in listed.items() for width in widths_of(copy, rules)}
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


def listed_in(data: Path) -> dict[tuple[str, str], dict]:
    paths = sorted((data / "media" / "copies").glob("*.json"))
    return {
        (path.stem, number): copy
        for path in paths
        for number, copy in json.loads(path.read_text(encoding="utf-8")).items()
    }


def errors_in(root: Path, files: list[str], config: dict) -> list[str]:
    rules = config["images"]["copies"]
    rows, listed = rows_of(root / "data"), listed_in(root / "data")
    found, errors = set(), []
    widths = "|".join(map(str, (*rules["widths"], rules["wide"])))
    for name in photo_files(files, rules):
        parts = parts_of(name, rules)
        if parts is None:
            errors.append(f"{name}: a copy is called <prefecture>/<id>-<{widths}>.webp")
            continue
        found.add(parts)
        content, image = (root / name).read_bytes(), rows.get(parts[:2])
        errors += file_errors(name, content, rules) + credit_errors(name, image, config)
        errors += copy_errors(name, content, listed.get(parts[:2]), image)
    return errors + list_errors(listed, found, rules)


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
