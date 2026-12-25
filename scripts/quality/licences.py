import json
import re
import sys
from collections.abc import Iterator
from pathlib import Path

from settings import ROOT, load

TERMS_WITHOUT_LICENCE = ("reserved", "unstated")
CLEARANCES = ("licence", "site_terms", "permission", "sender", "own_work")
PROOF = {
    "licence": ("author", "licence", "licence_url", "source_name", "page_url"),
    "site_terms": ("source_name", "page_url", "note"),
    "permission": ("author", "source_name", "note"),
    "sender": ("author", "note"),
    "own_work": ("author",),
    None: ("note",),
}
TEXT_PROOF = ("source_name", "source_url", "licence_url")


def normal(licence: str) -> str:
    return re.sub(r"[\s_]+", "-", licence.strip()).upper()


def is_open(licence: str | None, config: dict) -> bool:
    return normal(licence or "") in config["openLicences"]


def missing(item: dict, fields: tuple[str, ...]) -> list[str]:
    return [field for field in fields if not item.get(field)]


def source_errors(sources: dict[str, dict], config: dict) -> list[str]:
    errors = []
    for name, source in sources.items():
        terms = source.get("terms")
        if not terms:
            errors.append(f"source {name}: no terms")
        elif terms not in TERMS_WITHOUT_LICENCE and not is_open(terms, config):
            errors.append(f"source {name}: '{terms}' is not in openLicences")
        elif (
            is_open(terms, config) and not normal(terms).startswith(("CC0", "PUBLIC")) and not source.get("attribution")
        ):
            errors.append(f"source {name}: {terms} asks for a credit line")
    return errors


def event_errors(events: list[dict], sources: dict[str, dict], config: dict) -> list[str]:
    errors = []
    for event in events:
        used = [item["source"] for item in event.get("sources", [])]
        used += [fact["source"] for fact in event.get("facts", [])]
        if not used:
            errors.append(f"event {event['id']}: no source")
        for name in sorted(set(used)):
            if name not in sources:
                errors.append(f"event {event['id']}: source {name} is not in data/sources.json")
            elif not is_open(sources[name].get("terms"), config):
                errors.append(
                    f"event {event['id']}: source {name} has no open licence, it belongs in the private edition"
                )
    return errors


def image_errors(images: list[dict], config: dict) -> list[str]:
    errors = []
    for image in images:
        clearance = image.get("clearance")
        if clearance is not None and clearance not in CLEARANCES:
            errors.append(f"image {image['id']}: unknown clearance '{clearance}'")
            continue
        errors += [f"image {image['id']}: no {field}" for field in missing(image, PROOF[clearance])]
        if clearance == "licence" and image.get("licence") and not is_open(image["licence"], config):
            errors.append(f"image {image['id']}: '{image['licence']}' is not in openLicences")
    return errors


def text_errors(texts: dict[str, list[dict]], config: dict) -> list[str]:
    errors = []
    for event, versions in texts.items():
        for text in versions:
            where = f"text {event} {text.get('lang')}"
            if text.get("licence") == "own":
                continue
            errors += [f"{where}: no {field}" for field in missing(text, TEXT_PROOF)]
            if not is_open(text.get("licence"), config):
                errors.append(f"{where}: '{text.get('licence')}' is not in openLicences")
    return errors


def documents(folder: Path) -> Iterator[object]:
    for path in sorted(folder.rglob("*.json")):
        yield json.loads(path.read_text(encoding="utf-8"))


def catalogue_events(data: Path) -> list[dict]:
    old = data / "catalog" / "events.json"
    if old.exists():
        return json.loads(old.read_text(encoding="utf-8"))
    return [event for town in documents(data / "catalog") for event in town["events"]]


def catalogue_images(data: Path) -> list[dict]:
    old = data / "catalog" / "images.json"
    if old.exists():
        return json.loads(old.read_text(encoding="utf-8"))
    return [image for town in documents(data / "media" / "images") for image in town]


def data_errors(data: Path, config: dict) -> list[str]:
    sources = json.loads((data / "sources.json").read_text(encoding="utf-8"))
    errors = source_errors(sources, config)
    errors += event_errors(catalogue_events(data), sources, config)
    errors += image_errors(catalogue_images(data), config)
    for town in documents(data / "media" / "texts"):
        errors += text_errors(town, config)
    return errors


def main() -> int:
    errors = data_errors(ROOT / "data", load())
    for error in errors:
        print(f"error: {error}", file=sys.stderr)
    if not errors:
        print("every source, event, photo and text has its licence")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
