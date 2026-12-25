from __future__ import annotations

from calendar import monthrange
from dataclasses import dataclass
from datetime import date, timedelta

import rules
from evidence import Edition, Evidence, overlap
from ledger import lasting_name

NEXT_YEAR = 2027
RECENT = 2025
OLD = 2024
EDGE = 3
NOWHERE = "会場不明"
SHOWN = {"held": "confirmed", "announced": "confirmed", "cancelled": "cancelled", "not_held": "cancelled"}
NO_ALTERNATIVE = {"alternative_start": None, "alternative_end": None}


@dataclass(frozen=True)
class Forecast:
    rule: str | None
    basis: str
    stability: str
    state: str
    days: tuple[date, date] | None = None
    month: int | None = None
    other_days: tuple[date, date] | None = None


def matches(rule: rules.Rule, edition: Edition) -> bool:
    days = rules.dates_of(rule, edition.year)
    return days is not None and days[0] <= edition.start <= days[1] and edition.end <= days[1]


def split(rule: rules.Rule, editions: list[Edition]) -> tuple[set[int], set[int]]:
    fits = {edition.year for edition in editions if matches(rule, edition)}
    return fits, {edition.year for edition in editions} - fits


def is_near_edge(day: date) -> bool:
    return day.day <= EDGE or day.day > monthrange(day.year, day.month)[1] - EDGE


def month_of(editions: list[Edition]) -> int | None:
    months = {edition.start.month for edition in editions}
    near_edge = any(is_near_edge(edition.start) for edition in editions)
    return None if len(months) != 1 or near_edge else months.pop()


def without_rule(evidence: Evidence, month: int | None) -> Forecast:
    years = {edition.year for edition in evidence.dated}
    known = month or month_of(evidence.dated)
    if evidence.stated_by:
        return Forecast(f"M:{known}" if known else None, voice(evidence), "unchecked", "month_only", month=known)
    stability = "single_year" if len(years) == 1 else "unstable" if years else "unchecked"
    basis = "last_known_date" if years else "independent_list"
    return Forecast(f"M:{known}" if known else None, basis, stability, "month_only", month=known)


def voice(evidence: Evidence) -> str:
    host = (evidence.stated_by or "").split("/")[2]
    return "ward_office" if host.startswith(("www.city.", "www.town.", "www.vill.", "city.")) else "shrine"


def other_anchors(month: int, weekday: int, first: int, last: int) -> list[str]:
    moves = range(-last, -first + 1)
    months = {(month + step - 1) % 12 + 1 for step in (-1, 0, 1)}
    return [
        f"WD:{around}:{nth}:{(weekday - move) % 7}:{first + move}:{last + move}"
        for move in moves
        for around in sorted(months)
        for nth in (1, 2, 3, 4, 5, -1)
    ]


def other_centres(month: int, day: int, weekday: int, first: int, last: int) -> list[str]:
    centre = date(NEXT_YEAR, month, 1) + timedelta(days=day - 1)
    days = (centre + timedelta(days=step) for step in range(-6, 7))
    return [f"NEAR:{day.month}:{day.day}:{weekday}:{first}:{last}" for day in days]


def rivals(code: str) -> list[str]:
    name, *rest = code.split(":")
    if name == "WD":
        month, _, weekday, first, last = map(int, rest)
        return other_anchors(month, weekday, first, last)
    if name == "NEAR":
        return other_centres(*map(int, rest))
    if name == "NS":
        return other_centres(*map(int, rest), 6, 0, 0)
    if name not in ("S", "SAT", "MON", "SATSUN", "W"):
        return []
    month, nth = rest
    swapped = {"4": "-1", "-1": "4"}.get(nth)
    pair = {"SATSUN": "W", "W": "SATSUN"}.get(name)
    return [f"{name}:{month}:{swapped}"] * bool(swapped) + [f"{pair}:{month}:{nth}"] * bool(pair)


def other_reading(code: str, evidence: Evidence, year: int) -> tuple[date, date] | None:
    days = rules.dates_of(rules.parse(code), year)
    for rival in rivals(code):
        rule = rules.parse(rival)
        other = rules.dates_of(rule, year)
        if other and other != days and not split(rule, evidence.dated)[1]:
            return other
    return None


def recent(years: set[int]) -> str:
    return "matched_recent_year" if years and max(years) >= RECENT else "unchecked"


def still_held(evidence: Evidence) -> str:
    return "expected" if (evidence.last_year or OLD) >= OLD else "uncertain"


def agreed(code: str, days: tuple[date, date], evidence: Evidence, fits: set[int]) -> Forecast:
    if evidence.stated_by:
        return Forecast(code, voice(evidence), recent(fits), still_held(evidence), days)
    other = other_reading(code, evidence, days[0].year) if fits else None
    if other:
        return Forecast(code, "past_dates", "unstable", "uncertain", days, other_days=other)
    if len(fits) >= 2:
        return Forecast(code, "past_dates", recent(fits), "expected", days)
    if fits and evidence.listed and max(fits) >= OLD:
        return Forecast(code, "two_sources", recent(fits), "expected", days)
    if fits:
        return Forecast(code, "last_known_date", "single_year", "uncertain", days)
    return Forecast(code, "independent_list", "unchecked", "uncertain", days)


def by_rule(code: str, rule: rules.Rule, evidence: Evidence, year: int) -> Forecast:
    fits, misses = split(rule, evidence.dated)
    days = rules.dates_of(rule, year)
    if days is None:
        return without_rule(evidence, rule.month)
    if misses and max(misses) >= max(fits, default=0):
        return without_rule(evidence, None)
    if misses:
        return Forecast(code, "past_dates", "unstable", "uncertain", days)
    return agreed(code, days, evidence, fits)


def announced(code: str | None, edition: Edition) -> Forecast:
    days = (edition.start, edition.end)
    code = code or f"M:{edition.start.month}"
    if SHOWN[edition.state] == "cancelled":
        return Forecast(code, "announcement", "announced", "cancelled", days)
    if edition.official:
        return Forecast(code, "announcement", "announced", "confirmed", days)
    return Forecast(code, "independent_list", "unchecked", "expected", days)


def interval(event: dict) -> int:
    return int(event.get("every_years") or 1)


def due_year(event: dict, evidence: Evidence) -> int:
    last = max((edition.year for edition in evidence.dated), default=NEXT_YEAR)
    while last < NEXT_YEAR:
        last += interval(event)
    return last


def forecast(event: dict, evidence: Evidence, upcoming: Edition | None) -> Forecast:
    code = event.get("rule") or None
    if upcoming:
        return announced(code, upcoming)
    rule = rules.parse(code or "")
    if rule is None or rule.kind == "month_only":
        return without_rule(evidence, rule.month if rule else None)
    return by_rule(code, rule, evidence, due_year(event, evidence))


def occurrence(start: date, end: date, state: str, checked_on: str) -> dict:
    row = {"year": start.year, "start": start.isoformat(), "end": end.isoformat(), "month": start.month, "state": state}
    return row | NO_ALTERNATIVE | {"checked_on": checked_on}


def next_occurrence(found: Forecast, checked_on: str, year: int = NEXT_YEAR) -> dict:
    if found.days:
        row = occurrence(*found.days, found.state, checked_on)
        other = [day.isoformat() for day in found.other_days or ()]
        return row | dict(zip(NO_ALTERNATIVE, other, strict=False))
    row = {"year": year, "start": None, "end": None, "month": found.month, "state": "month_only"}
    return row | NO_ALTERNATIVE | {"checked_on": checked_on}


def called_off(edition: Edition, editions: list[Edition]) -> bool:
    return any(SHOWN[other.state] == "cancelled" and overlap(edition, other) for other in editions)


def official_this_year(evidence: Evidence) -> list[Edition]:
    found = [item for item in evidence.editions if item.year == NEXT_YEAR - 1 and item.official and item.state in SHOWN]
    return [item for item in found if SHOWN[item.state] == "cancelled" or not called_off(item, found)]


def this_year(evidence: Evidence, checked_on: str) -> list[dict]:
    by_end = sorted(official_this_year(evidence), key=lambda item: (item.start, item.end))
    longest = {item.start: item for item in by_end}
    return [occurrence(item.start, item.end, SHOWN[item.state], checked_on) for item in longest.values()]


def past(evidence: Evidence) -> list[dict]:
    kept = ("held", "cancelled", "not_held")
    rows = {(e.year, e.start): e.state for e in evidence.editions if e.state in kept and e.year < NEXT_YEAR}
    return [{"year": year, "day": day.isoformat(), "state": state} for (year, day), state in sorted(rows.items())]


def reason_to_hold(event: dict, evidence: Evidence, found: Forecast, ended: set[str]) -> str | None:
    last_year = max(evidence.last_year or 0, event.get("last_year_seen") or 0)
    checks = (
        ("ended", lasting_name(event["name_ja"]) in ended),
        ("doubtful", event.get("visit") == "doubtful"),
        ("it happened once", bool(event.get("once"))),
        ("its place is not known", event["place"]["name_ja"] == NOWHERE),
        ("no page that may be used", not evidence.urls),
        ("no date, rule or month", found.days is None and found.month is None and not evidence.dated),
        ("last seen before 2024", 0 < last_year <= OLD - interval(event) and not evidence.stated_by),
    )
    return next((reason for reason, holds in checks if holds), None)
