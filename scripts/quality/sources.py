import re
from collections.abc import Iterator
from urllib.parse import unquote, urlsplit

TERMS_WITHOUT_LICENCE = ("reserved", "unstated")
USES = ("open", "facts_only", "not_allowed")
LINK = re.compile(r"https?://[^\s/]+\.[^\s]+")
CODE = re.compile(r"[A-Za-z0-9_:+-]*")
LONGEST_NAME = 60
LINKS = ("official_url", "url")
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
    if use != "facts_only" and not re.fullmatch(r"([a-z0-9-]+\.)+[a-z0-9-]+", source.get("match") or ""):
        errors.append(f"source {name}: use is {use}, so match must be its domain, in small letters")
    return errors


def source_errors(sources: dict[str, dict], config: dict) -> list[str]:
    return [
        error
        for name, source in sources.items()
        for error in [*terms_errors(name, source, config), *use_errors(name, source, config)]
    ]


def owner_of(url: str | None, sources: dict[str, dict]) -> str | None:
    host = (urlsplit(url or "").hostname or "").lower()
    owners = [
        name for name, source in sources.items() if source.get("match") and f".{host}".endswith(f".{source['match']}")
    ]
    return max(owners, key=lambda name: len(sources[name]["match"]), default=None)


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
    banned = {name: source["match"] for name, source in sources.items() if source.get("use") == "not_allowed"}
    text = "\n".join(unquote(value).lower() for value in strings(content))
    return [
        f"{where}: names {domain}, and nothing from source {name} may be here, not even a fact"
        for name, domain in banned.items()
        if domain and re.search(rf"(?<![\w-]){re.escape(domain)}(?![\w-])", text)
    ]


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


def is_sentence(key: str, value: object) -> bool:
    if not isinstance(value, str) or key in LINKS:
        return False
    if key in NAMES:
        return len(value) > LONGEST_NAME or re.search(r"[。！？\n]", value) is not None
    return not CODE.fullmatch(value)


def only_facts_errors(event: dict, place: dict) -> list[str]:
    inside = [(kind, row) for kind in ("occurrences", "past", "sources") for row in event.get(kind) or []]
    rows = [("event", event), ("place", place), *inside]
    extra = [f"{kind}.{key}" for kind, row in rows for key in filled(row, kind)]
    sentences = [
        f"{kind}.{key}"
        for kind, row in rows
        for key, value in row.items()
        if key in FACT_FIELDS[kind] and is_sentence(key, value)
    ]
    return [
        *(f"{field} is more than the name, the date and the place" for field in dict.fromkeys(extra)),
        *(f"{field} is a sentence" for field in dict.fromkeys(sentences)),
    ]


def event_errors(events: list[dict], places: dict[int, dict], sources: dict[str, dict]) -> list[str]:
    errors = []
    for event in events:
        used = event.get("sources") or []
        found = [error for item in used for error in link_errors(item, sources)] if used else ["no source"]
        found += words_errors(event, sources)
        if any(use_of(item["source"], sources) != "open" for item in used):
            found += [
                f"{error}, and one of its sources has no open licence"
                for error in only_facts_errors(event, places.get(event.get("place"), {}))
            ]
        errors += [f"event {event['id']}: {error}" for error in dict.fromkeys(found)]
    return errors
