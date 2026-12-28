import re
import unicodedata
from collections import defaultdict
from datetime import date
from itertools import combinations
from urllib.parse import unquote

ONE_PAGE_EACH = (
    "yamagata-shrine-search",
    "iwate-shrine-search",
    "miyagi-shrine-agency",
    "hokkaido-shrine-agency",
    "hyogo-jinjacho",
    "wikipedia",
)
CHOME = re.compile(r"[一二三四五六七八九十]+丁目?$")
FESTIVAL = re.compile(r"例大祭|例祭|大祭|祭り|まつり|祭礼")
SPELLINGS = (("おどり", "踊"), ("踊り", "踊"), ("季", ""), ("大会", ""))
GROUNDS = re.compile(r"(?<=学校)(グラウンド|運動場|校庭|体育館)$")


def plain(name: str) -> str:
    return "".join(unicodedata.normalize("NFKC", name).split())


def same_town(one: str | None, other: str | None) -> bool:
    if one is None or other is None or one == other:
        return True
    return CHOME.sub("", one) == other or CHOME.sub("", other) == one


def bare(event: dict, place: dict) -> str:
    name = FESTIVAL.sub("祭", plain(event["name_ja"]).replace(plain(place["name_ja"]), ""))
    for written, usual in SPELLINGS:
        name = name.replace(written, usual)
    return name


def spot(place: dict) -> str:
    return GROUNDS.sub("", plain(place["name_ja"]))


def pages_of(event: dict, source: str) -> set[str]:
    return {unquote(item["url"]) for item in event["sources"] if item["source"] == source}


def told_apart(one: dict, other: dict) -> bool:
    pairs = [(pages_of(one, source), pages_of(other, source)) for source in ONE_PAGE_EACH]
    return any(ours and theirs and not ours & theirs for ours, theirs in pairs)


def days_of(event: dict) -> dict[int, date]:
    days = [item["day"] for item in event["past"]] + [item["start"] for item in event["occurrences"]]
    return {day.year: day for day in map(date.fromisoformat, filter(None, days))}


def together(one: dict, other: dict) -> bool:
    ours, theirs = days_of(one), days_of(other)
    years = ours.keys() & theirs.keys()
    return bool(years) and all(abs((ours[year] - theirs[year]).days) <= 1 for year in years)


def is_twin(one: dict, other: dict, places: dict[int, dict]) -> bool:
    here, there = places[one["place"]], places[other["place"]]
    if not together(one, other):
        return False
    if here["id"] == there["id"]:
        return bare(one, here) == bare(other, there)
    return same_town(here["town_ja"], there["town_ja"]) and not told_apart(one, other)


def twins(catalog: dict) -> list[tuple[int, int]]:
    places = {place["id"]: place for place in catalog["places"]}
    groups = defaultdict(list)
    for event in catalog["events"]:
        place = places[event["place"]]
        groups[place["municipality"], spot(place)].append(event)
    pairs = (pair for group in groups.values() for pair in combinations(group, 2))
    return [(one["id"], other["id"]) for one, other in pairs if is_twin(one, other, places)]


def undated(event: dict) -> bool:
    return not days_of(event)


def fireworks_twice(catalog: dict) -> list[tuple[int, int]]:
    groups = defaultdict(list)
    for event in catalog["events"]:
        if event["type"] == "fireworks":
            groups[plain(event["name_ja"])].append(event)
    pairs = (pair for group in groups.values() for pair in combinations(group, 2))
    return [(a["id"], b["id"]) for a, b in pairs if undated(a) or undated(b) or together(a, b)]
