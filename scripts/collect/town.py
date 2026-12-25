from __future__ import annotations

from collections import Counter
from dataclasses import dataclass, field

from festival import Setting, Verdict, judge, one_of
from hosts import Hosts
from ledger import Ledger, lasting_name
from names import place_name
from positions import Positions, Town

NO_POSITION = {"address_ja": None, "town_ja": None, "town_en": None, "lat": None, "lon": None}
READ = ("ok", "stored_copy")
GIVES = ("year", "rule", "both", "none")
KINDS = tuple(
    [
        "city_events",
        "city_tourism",
        "city_culture",
        "city_policy",
        "open_data",
        "tourism_association",
        "shrine",
        "temple",
        "danjiri",
        "preservation",
        "fireworks",
        "organiser",
        "shopping_street",
        "local_news",
        "listing",
        "wikipedia",
        "other",
    ]
)
PRIVATE = tuple(
    [
        "happens_ja",
        "happens_en",
        "facts",
        "doubt",
        "visit",
        "rule",
        "rule_text",
        "rule_url",
        "dates",
        "date_2027",
        "name_reading",
        "name_en",
        "reading_source",
        "title_ja",
        "last_year_seen",
    ]
)


@dataclass
class Compiled:
    places: dict[int, dict] = field(default_factory=dict)
    events: list[dict] = field(default_factory=list)
    links: list[dict] = field(default_factory=list)
    notes: dict[str, dict] = field(default_factory=dict)
    held: Counter = field(default_factory=Counter)
    unlisted: Counter = field(default_factory=Counter)


def place_row(number: int, place: dict, town: Town, positions: Positions) -> dict:
    row = {
        "id": number,
        "registry": None,
        "name_ja": place_name(place["name_ja"]),
        "name_reading": None,
        "name_en": None,
    }
    row |= {"kind": place["kind"], "municipality": town.code, **NO_POSITION}
    row |= {"precision": "unknown", "position_source": None, "wikidata": None}
    found = positions.locate(town, place)
    return row | {key: value for key, value in found.items() if value is not None}


def repeated(events: list[dict]) -> set[str]:
    names = Counter(lasting_name(event["name_ja"]) for event in events)
    return {name for name, count in names.items() if count > 1}


def private_note(event: dict, verdict: Verdict) -> dict:
    return {
        "name_ja": event["name_ja"],
        "held_because": verdict.held_because,
        **{key: event.get(key) for key in PRIVATE},
    }


def add_event(done: Compiled, number: int, place: dict, verdict: Verdict) -> None:
    if verdict.held_because:
        done.held[verdict.held_because] += 1
        return
    known = done.places.get(place["id"])
    done.places[place["id"]] = place if known is None or known["precision"] == "unknown" else known
    done.events.append({"id": number, "place": place["id"], **verdict.row})


def served(rows: dict[str, dict]) -> dict[str, dict]:
    events: dict[str, set[int]] = {}
    for row in rows.values():
        events.setdefault(row["index"] or row["url"], set()).update(row["events"])
    return {url: row | {"events": sorted({*row["events"], *events.get(url, ())})} for url, row in rows.items()}


def links_of(found: dict, numbers: dict[str, list[int]], hosts: Hosts) -> list[dict]:
    rows: dict[str, dict] = {}
    for link in found["links"]:
        source = hosts.source_of(link["url"])
        if source is None or link["status"] not in READ:
            continue
        url, kind = hosts.link_of(link["url"]), one_of(link["kind"], KINDS, "other")
        row = rows.setdefault(url, {"id": "", "url": url, "source": source, "events": [], "kind": kind})
        row["events"] = sorted({*row["events"], *numbers.get(link["url"], [])})
        row |= {
            "dates": one_of(link.get("dates"), GIVES, "none"),
            "newest_year": link.get("newest_year"),
            "index": hosts.link_of(link["index"]) if hosts.source_of(link.get("index")) else None,
            "checked_on": found["checked_on"],
        }
    ordered = sorted(served(rows).values(), key=lambda row: row["url"])
    return [row | {"id": f"{found['municipality']}-{index:03}"} for index, row in enumerate(ordered, start=1)]


def seed_items(seed: dict, events: list[dict]) -> dict[str, dict]:
    names = Counter(place["name"] for place in seed["places"])
    towns: dict[str, set[str]] = {}
    for event in events:
        towns.setdefault(event["place"]["name_ja"], set()).add(event["place"].get("town_ja") or "")
    return {
        place["name"]: place | {"shared": len(towns.get(place["name"], ())) > 1}
        for place in seed["places"]
        if names[place["name"]] == 1
    }


def is_same(item: dict, spot: dict) -> bool:
    known, written = ((text or "").removeprefix("大字") for text in (item.get("town"), spot.get("town_ja")))
    return not item["shared"] or bool(written and known.startswith(written))


def spot_of(event: dict, items: dict[str, dict], code: str, ledger: Ledger) -> dict:
    spot = event["place"]
    item = items.get(spot["name_ja"])
    if not spot.get("qid"):
        spot["qid"] = item["qid"] if item and is_same(item, spot) else None
        spot["namesake"] = bool(item) and spot["qid"] is None
    spot["id"] = ledger.place_id(code, spot)
    return spot


def compile_town(found: dict, seed: dict, town: Town, tools: tuple[Ledger, Positions, Setting]) -> Compiled:
    ledger, positions, setting = tools
    done, pages = Compiled(), {}
    items = seed_items(seed, found["events"])
    ended = {lasting_name(row["name_ja"]) for row in found.get("ended") or []}
    twice = repeated(found["events"])
    for number, event in zip(ledger.event_ids(town.code, found["events"]), found["events"], strict=True):
        verdict = judge(event, ended, twice, setting)
        event["id"], spot = number, spot_of(event, items, town.code, ledger)
        place = place_row(spot["id"], spot, town, positions)
        add_event(done, number, place, verdict)
        done.notes[str(number)] = private_note(event, verdict)
        for url in [] if verdict.held_because else verdict.evidence.urls:
            pages.setdefault(url, []).append(number)
            done.unlisted.update([url.split("/")[2]] if setting.hosts.source_of(url) == "other" else [])
    done.links = links_of(found, pages, setting.hosts)
    return done
