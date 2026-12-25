import re
from collections.abc import Iterator
from urllib.parse import unquote, urlsplit

TERMS_WITHOUT_LICENCE = ("reserved", "unstated")
USES = ("open", "facts_only", "not_allowed")
PHOTO_TERMS = ("pages", "files", "credit", "accepted_on")
LINK = re.compile(r"https?://[^\s/]+\.[^\s]+")
CODE = re.compile(r"[A-Za-z0-9_:+-]*")
DAY = re.compile(r"\d{4}-\d{2}-\d{2}")
DAYS = ("start", "end", "alternative_start", "alternative_end", "day", "checked_on")
LINKS = ("official_url", "url", "index")
LONGEST_NAME = {"ja": 40, "reading": 80, "en": 80}
ROWS = ("occurrences", "past", "sources", "facts", "platinum")
MORE_THAN_A_NAME = re.compile(r"[。、\n]|\d時|\d[:：]\d\d")
NO_SITE = "other"
NAMES = ("name_ja", "name_reading", "name_en", "title_ja", "title_en", "address_ja", "town_ja", "town_en")
FACT_FIELDS = {
    "event": {
        *("id", "place", "name_ja", "name_reading", "name_en", "title_ja", "title_en", "official_url", "wikidata"),
        *("type", "has_fireworks", "category", "scale", "motif", "rule", "every_years", "basis", "stability"),
        *("occurrences", "past", "sources", "facts", "platinum"),
    },
    "occurrences": {
        *("year", "start", "end", "month", "state", "alternative_start", "alternative_end", "checked_on"),
    },
    "past": {"year", "day", "state"},
    "sources": {"source", "url", "checked_on"},
    "place": {
        *("id", "name_ja", "name_reading", "name_en", "kind", "municipality", "address_ja", "town_ja", "town_en"),
        *("lat", "lon", "precision", "position_source", "wikidata"),
    },
}


def normal(licence: str) -> str:
    return re.sub(r"[\s_]+", "-", licence.strip()).upper()


def is_open(licence: str | None, config: dict) -> bool:
    return any(re.fullmatch(pattern, normal(licence or "")) for pattern in config["openLicences"])


def terms_errors(name: str, source: dict, config: dict) -> list[str]:
    terms = source.get("terms")
    if not terms:
        return [f"source {name}: no terms"]
    if terms in TERMS_WITHOUT_LICENCE:
        return []
    if not is_open(terms, config):
        return [f"source {name}: '{terms}' is not an accepted open licence"]
    if not normal(terms).startswith(("CC0", "PUBLIC")) and not source.get("attribution"):
        return [f"source {name}: {terms} asks for a credit line"]
    return []


def use_errors(name: str, source: dict, config: dict) -> list[str]:
    use = source.get("use")
    if use not in USES:
        return [f"source {name}: use is '{use}', it must be one of {', '.join(USES)}"]
    errors = []
    if use == "open" and not is_open(source.get("terms"), config):
        errors.append(f"source {name}: use is open, but its terms are no open licence")
    if name == NO_SITE:
        if use != "facts_only" or source.get("match"):
            errors.append(f"source {name}: it stands for sites not listed, so it is facts_only and has no match")
    elif not re.fullmatch(r"([a-z0-9-]+\.)+[a-z0-9-]+", source.get("match") or ""):
        errors.append(f"source {name}: match must be its domain, in small letters")
    return errors


def photo_terms_errors(name: str, source: dict) -> list[str]:
    terms = source.get("photos")
    if terms is None:
        return []
    empty = [field for field in PHOTO_TERMS if not terms.get(field)]
    if empty:
        return [f"source {name}: the terms of its photos have no {field}" for field in empty]
    return [
        f"source {name}: {field} of its photos is not a folder of its own site"
        for field in ("pages", "files")
        if not terms[field].endswith("/") or owner_of(terms[field], {name: source}) != name
    ]


def source_errors(sources: dict[str, dict], config: dict) -> list[str]:
    return [
        error
        for name, source in sources.items()
        for error in [
            *terms_errors(name, source, config),
            *use_errors(name, source, config),
            *photo_terms_errors(name, source),
        ]
    ]


def domain(source: dict) -> str:
    return (source.get("match") or "").removeprefix("www.")


def owner_of(url: str | None, sources: dict[str, dict]) -> str | None:
    host = (urlsplit(url or "").hostname or "").lower()
    owners = [name for name, source in sources.items() if domain(source) and f".{host}".endswith(f".{domain(source)}")]
    return max(owners, key=lambda name: len(domain(sources[name])), default=None)


def use_of(name: str | None, sources: dict[str, dict]) -> str | None:
    return sources.get(name or "", {}).get("use")


def strings(content: dict | list | str | float | None) -> Iterator[str]:
    if isinstance(content, str):
        yield content
    elif isinstance(content, dict):
        for key, value in content.items():
            yield key
            yield from strings(value)
    elif isinstance(content, list):
        for value in content:
            yield from strings(value)


def banned_errors(where: str, content: dict | list, sources: dict[str, dict]) -> list[str]:
    text = "\n".join(unquote(value).lower() for value in strings(content))
    errors = []
    for name, source in sources.items():
        if source.get("use") != "not_allowed":
            continue
        marks = {mark.lower() for mark in (name, domain(source), source.get("name_ja"), source.get("name_en")) if mark}
        found = [mark for mark in sorted(marks) if re.search(rf"(?<![a-z0-9-]){re.escape(mark)}(?![a-z0-9-])", text)]
        if found:
            errors.append(f"{where}: names {found[-1]}, and nothing from source {name} may be here, not even a fact")
    return errors


def link_errors(item: dict, sources: dict[str, dict]) -> list[str]:
    name, url = item["source"], item.get("url") or ""
    if name not in sources:
        return [f"source {name} is not in data/sources.json"]
    if use_of(name, sources) == "not_allowed":
        return [f"nothing from source {name} may be here, not even a fact"]
    if not LINK.fullmatch(url):
        return [f"source {name} has no link to its page"]
    owner = owner_of(url, sources)
    if owner != (name if sources[name].get("match") else None):
        return [f"source {name} links to a page of {owner or 'a site that is not its own'}"]
    return []


def words_errors(event: dict, sources: dict[str, dict]) -> list[str]:
    errors = [
        f"fact {fact.get('key')} comes from {fact['source']}, which has no open licence"
        for fact in event.get("facts") or []
        if use_of(fact["source"], sources) != "open"
    ]
    errors += [
        f"the {item.get('criterion')} statement does not come from a source with an open licence"
        for item in event.get("platinum") or []
        if use_of(owner_of(item.get("source_url"), sources), sources) != "open"
    ]
    return errors


def filled(row: dict, kind: str) -> list[str]:
    return sorted(key for key, value in row.items() if value not in (None, "", [], {}) and key not in FACT_FIELDS[kind])


def is_sentence(key: str, value: str) -> bool:
    if key in NAMES:
        return len(value) > LONGEST_NAME[key.rsplit("_", 1)[1]] or MORE_THAN_A_NAME.search(value) is not None
    shape = LINK if key in LINKS else DAY if key in DAYS else CODE
    return value != "" and not shape.fullmatch(value)


def sentences(row: dict, kind: str) -> list[str]:
    return [
        key
        for key, value in row.items()
        if key in FACT_FIELDS[kind] and key not in ROWS and any(is_sentence(key, text) for text in strings(value))
    ]


def only_facts_errors(event: dict, place: dict) -> list[str]:
    inside = [(kind, row) for kind in ("occurrences", "past", "sources") for row in event.get(kind) or []]
    errors = []
    for kind, row in [("event", event), ("place", place), *inside]:
        errors += [f"{kind}.{key} is more than the name, the date and the place" for key in filled(row, kind)]
        errors += [f"{kind}.{key} holds more than its field is for" for key in sentences(row, kind)]
    return errors


def lookup_errors(row: dict, sources: dict[str, dict]) -> list[str]:
    names = {row.get("source"), owner_of(row.get("url"), sources)} - {None}
    if all(use_of(name, sources) == "open" for name in names) and names:
        return []
    return [
        f"link {row.get('id')}: {key} holds words, and its source has no open licence"
        for key, value in row.items()
        if any(is_sentence(key, text) for text in strings(value))
    ]


def unused_place_errors(events: list[dict], places: dict[int, dict]) -> list[str]:
    used = {event.get("place") for event in events}
    return [
        f"place {number}: {key} is more than its name and position, and no festival says where it comes from"
        for number, place in places.items()
        if number not in used
        for key in dict.fromkeys([*filled(place, "place"), *sentences(place, "place")])
    ]


def has_closed_source(event: dict, sources: dict[str, dict]) -> bool:
    return any(use_of(item["source"], sources) != "open" for item in event.get("sources") or [])


def event_errors(events: list[dict], places: dict[int, dict], sources: dict[str, dict]) -> list[str]:
    errors = []
    for event in events:
        used = event.get("sources") or []
        found = [error for item in used for error in link_errors(item, sources)] if used else ["no source"]
        found += words_errors(event, sources)
        if has_closed_source(event, sources):
            found += [
                f"{error}, and one of its sources has no open licence"
                for error in only_facts_errors(event, places.get(event.get("place"), {}))
            ]
        errors += [f"event {event['id']}: {error}" for error in dict.fromkeys(found)]
    return errors
