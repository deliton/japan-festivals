import json
import sys
from collections.abc import Iterator
from pathlib import Path, PurePosixPath
from urllib.parse import unquote, urlsplit

from ranks import rank_errors, read_ranks
from settings import ROOT, load
from sources import (
    NO_SITE,
    banned_errors,
    event_errors,
    has_closed_source,
    is_open,
    lookup_errors,
    owner_of,
    source_errors,
    unused_place_errors,
    use_of,
)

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


def missing(item: dict, fields: tuple[str, ...]) -> list[str]:
    return [field for field in fields if not item.get(field)]


def in_folder(address: str | None, folder: str) -> bool:
    return bool(address) and address.startswith(folder) and ".." not in unquote(address)


def follows_terms(image: dict, terms: dict | None) -> bool:
    if not terms or image.get("clearance") != "site_terms":
        return False
    return (
        in_folder(image.get("page_url"), terms["pages"])
        and in_folder(image.get("url"), terms["files"])
        and PurePosixPath(urlsplit(image["url"]).path).stem == urlsplit(image["page_url"]).fragment
        and image.get("credit_line") == terms["credit"]
    )


def site_errors(image: dict, sources: dict[str, dict]) -> list[str]:
    owners = {owner_of(image.get(field), sources) for field in ("page_url", "url")}
    return [
        f"it comes from {owner}, where only the name, the date and the place may be used"
        for owner in sorted(owners - {None})
        if use_of(owner, sources) == "facts_only" and not follows_terms(image, sources[owner].get("photos"))
    ]


def image_errors(images: list[dict], sources: dict[str, dict], config: dict) -> list[str]:
    errors = []
    for image in images:
        clearance = image.get("clearance")
        if clearance is not None and clearance not in CLEARANCES:
            errors.append(f"image {image['id']}: unknown clearance '{clearance}'")
            continue
        errors += [f"image {image['id']}: no {field}" for field in missing(image, PROOF[clearance])]
        if clearance == "licence" and image.get("licence") and not is_open(image["licence"], config):
            errors.append(f"image {image['id']}: '{image['licence']}' is not an accepted open licence")
        if clearance != "permission":
            errors += [f"image {image['id']}: {error}" for error in site_errors(image, sources)]
    return errors


def text_errors(texts: dict[str, list[dict]], sources: dict[str, dict], config: dict) -> list[str]:
    errors = []
    for event, versions in texts.items():
        for text in versions:
            where = f"text {event} {text.get('lang')}"
            owner = owner_of(text.get("source_url"), sources)
            if use_of(owner, sources) in ("facts_only", "not_allowed"):
                errors.append(f"{where}: it comes from {owner}, which has no open licence")
            if text.get("licence") == "own":
                if text.get("origin", "own") != "own":
                    errors.append(f"{where}: its licence is own, but its origin is {text['origin']}")
                continue
            errors += [f"{where}: no {field}" for field in missing(text, TEXT_PROOF)]
            if not is_open(text.get("licence"), config):
                errors.append(f"{where}: '{text.get('licence')}' is not an accepted open licence")
    return errors


def gives_facts(url: str | None, sources: dict[str, dict], unlisted: set[str]) -> bool:
    owner = owner_of(url, sources)
    return url in unlisted if owner is None else use_of(owner, sources) in ("open", "facts_only")


def history_errors(
    histories: list[tuple[str, list[dict]]], sources: dict[str, dict], unlisted: set[str] = frozenset()
) -> list[str]:
    return [
        f"history of {name}: {fact.get('key')} does not come from a source that allows facts"
        for name, facts in histories
        for fact in facts
        if not gives_facts(fact.get("source_url"), sources, unlisted)
    ]


def story_errors(name: str, story: dict, sources: dict[str, dict], unlisted: set[str] = frozenset()) -> list[str]:
    ja, en, pages = story.get("ja") or {}, story.get("en") or {}, story.get("sources") or []
    checks = {
        "no about in ja": ja.get("about"),
        "no about in en": en.get("about"),
        "its history is in one language only": bool(ja.get("history")) == bool(en.get("history")),
        "no source": pages,
    }
    return [f"{name}: {error}" for error, is_right in checks.items() if not is_right] + [
        f"{name}: {page.get('url')} is not a page of a source that allows facts"
        for page in pages
        if not page.get("name") or not gives_facts(page.get("url"), sources, unlisted)
    ]


def unfounded_errors(texts: dict[str, list[dict]], events: list[dict], facts: set[str], sources: dict) -> list[str]:
    closed = {str(event["id"]) for event in events if has_closed_source(event, sources)}
    return [
        f"text {event}: its festival has a source without an open licence, so its facts have to be in data/media/facts"
        for event in sorted(texts.keys() & closed - facts)
    ]


def documents(folder: Path) -> Iterator[tuple[str, dict | list]]:
    for path in sorted(folder.rglob("*.json")):
        yield path.name, json.loads(path.read_text(encoding="utf-8"))


def catalogue_rows(data: Path, table: str) -> list[dict]:
    rows = []
    for name, content in documents(data / "catalog"):
        if name == f"{table}.json":
            rows += content
        elif isinstance(content, dict):
            rows += content[table]
    return rows


def catalogue_images(data: Path) -> list[dict]:
    old = [content for name, content in documents(data / "catalog") if name == "images.json"]
    towns = [content for _, content in documents(data / "media" / "images")]
    return [image for town in [*old, *towns] for image in town]


def histories(data: Path) -> list[tuple[str, list[dict]]]:
    ready = [row for _, town in documents(data / "media" / "facts") for row in town.items()]
    stories = [town.items() for _, town in documents(data / "media" / "stories")]
    return ready + [(name, story["facts"]) for town in stories for name, story in town]


def stories(data: Path) -> list[tuple[str, dict]]:
    places = [row for _, town in documents(data / "media" / "place_texts") for row in town.items()]
    kinds = documents(data / "media" / "kinds")
    return [(f"text of place {number}", story) for number, story in places] + [
        (f"text of kind {name.removesuffix('.json')}", story) for name, story in kinds
    ]


def written_errors(data: Path, events: list[dict], sources: dict[str, dict], config: dict) -> tuple[list[str], int]:
    texts = [town for _, town in documents(data / "media" / "texts")]
    unlisted, facts, general = unlisted_pages(events), histories(data), stories(data)
    written_from = {name for name, rows in facts if rows}
    errors = history_errors(facts, sources, unlisted)
    errors += [error for name, story in general for error in story_errors(name, story, sources, unlisted)]
    for town in texts:
        errors += text_errors(town, sources, config) + unfounded_errors(town, events, written_from, sources)
    return errors, sum(map(len, texts)) + len(general)


def unlisted_pages(events: list[dict]) -> set[str]:
    return {item["url"] for event in events for item in event.get("sources") or [] if item["source"] == NO_SITE}


def banned_everywhere(data: Path, sources: dict[str, dict]) -> list[str]:
    return [
        error
        for path in sorted(data.rglob("*.json"))
        if path != data / "sources.json"
        for error in banned_errors(
            path.relative_to(data).as_posix(), json.loads(path.read_text(encoding="utf-8")), sources
        )
    ]


def data_errors(data: Path, config: dict) -> tuple[list[str], str]:
    sources = json.loads((data / "sources.json").read_text(encoding="utf-8"))
    events, images = catalogue_rows(data, "events"), catalogue_images(data)
    places = {place["id"]: place for place in catalogue_rows(data, "places")}
    found, texts = written_errors(data, events, sources, config)
    errors = source_errors(sources, config) + event_errors(events, places, sources)
    errors += unused_place_errors(events, places)
    errors += image_errors(images, sources, config) + found
    errors += [error for _, rows in documents(data / "links") for row in rows for error in lookup_errors(row, sources)]
    errors += rank_errors(read_ranks(data), {event["id"] for event in events}, sources)
    errors += banned_everywhere(data, sources)
    if not events:
        errors.append("no festival found in data/catalog, so nothing was checked")
    return (
        errors,
        f"{len(sources)} sources, {len(events)} festivals, {len(images)} photos, {texts} texts",
    )


def main() -> int:
    errors, seen = data_errors(ROOT / "data", load())
    for error in errors:
        print(f"error: {error}", file=sys.stderr)
    print(f"read {seen}" if errors else f"licences are in order: {seen}")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
