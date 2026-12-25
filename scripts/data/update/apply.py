from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass, field
from datetime import date

import rules

from update.calendar import as_date, next_edition

FAR = 45
WEAK_BASIS = {"registry", "none", "last_known_date"}


@dataclass
class Outcome:
    changes: list[dict] = field(default_factory=list)
    held: list[dict] = field(default_factory=list)
    quiet: list[int] = field(default_factory=list)


def spans_of(observations: list[dict]) -> set[tuple[str, str]]:
    return {(item["start"], item["end"]) for item in observations if item["status"] == "found"}


def shorter(edition: dict, start: str, end: str) -> bool:
    if not edition["start"] or (start, end) == (edition["start"], edition["end"]):
        return False
    return edition["start"] <= start and end <= edition["end"]


def date_doubt(edition: dict, start: str, end: str, trusted: bool) -> str:
    same = (start, end) == (edition["start"], edition["end"])
    distance = abs((as_date(start) - as_date(edition["start"])).days) if edition["start"] else 0
    reasons = {
        "not_official": not same and not trusted,
        "fewer_days": shorter(edition, start, end),
        "far_away": distance > FAR,
    }
    return next((name for name, true in reasons.items() if true), "")


def notice_doubt(seen: list[dict], official: list[dict]) -> str:
    unsure = next((item for item in seen if item["status"] in {"postponed", "unclear"}), None)
    if unsure:
        return unsure["reason"] or unsure["status"]
    if spans_of(seen):
        return "pages_disagree"
    return "" if any(item["status"] == "cancelled" for item in official) else "not_official"


def doubt(edition: dict, seen: list[dict], official: list[dict]) -> str:
    if any(item["status"] != "found" for item in seen):
        return notice_doubt(seen, official)
    if edition["state"] == "cancelled":
        return "was_cancelled"
    if len(spans_of(seen)) > 1:
        return "pages_disagree"
    [(start, end)] = spans_of(seen)
    return date_doubt(edition, start, end, trusted=bool(official))


def learn(event: dict, edition: dict) -> None:
    rule = rules.parse(event["rule"] or "")
    days = rules.dates_of(rule, edition["year"]) if rule else None
    if days:
        event["stability"] = "matched_recent_year" if days[0].isoformat() == edition["start"] else "unstable"
    if not days or (event["stability"] == "unstable" and event["basis"] in WEAK_BASIS):
        event["basis"] = "announcement"
        event["stability"] = "unstable" if days else "announced"


def confirm(event: dict, edition: dict, start: str, end: str) -> str:
    kind = "confirmed"
    if (start, end) != (edition["start"], edition["end"]):
        kind = "moved" if edition["start"] else "dated"
    edition |= {
        "start": start,
        "end": end,
        "month": as_date(start).month,
        "state": "confirmed",
        "alternative_start": None,
        "alternative_end": None,
    }
    learn(event, edition)
    return kind


def settle(event: dict, edition: dict, seen: list[dict], official: list[dict], outcome: Outcome) -> bool:
    item = next((row for row in official if row["status"] in {"found", "cancelled"}), seen[0])
    noted = {"event": event["id"], "url": item["url"], "before": dict(edition)}
    reason = doubt(edition, seen, official)
    if reason:
        outcome.held.append(noted | {"reason": reason, "seen": [list(span) for span in sorted(spans_of(seen))]})
        return False
    kind = ""
    if item["status"] == "cancelled" and edition["state"] != "cancelled":
        kind = "cancelled"
        edition["state"] = "cancelled"
    elif item["status"] == "found" and is_news(edition, item, official):
        kind = confirm(event, edition, item["start"], item["end"])
    if kind:
        outcome.changes.append(noted | {"kind": kind, "after": edition})
    return True


def is_news(edition: dict, item: dict, official: list[dict]) -> bool:
    same = (item["start"], item["end"]) == (edition["start"], edition["end"])
    return item in official and not (same and edition["state"] == "confirmed")


def mark(event: dict, edition: dict, urls: set[str], today: date) -> None:
    edition["checked_on"] = today.isoformat()
    for source in event["sources"]:
        if source["url"] in urls:
            source["checked_on"] = today.isoformat()


def by_event(observations: list[dict]) -> dict[int, list[dict]]:
    grouped = defaultdict(list)
    for item in observations:
        if item["status"] != "failed":
            grouped[item["event"]].append(item)
    return grouped


def judge(event: dict, reached: list[dict], official: set[str], today: date, outcome: Outcome) -> None:
    edition = next_edition(event, today)
    seen = [item for item in reached if item["status"] != "not_found"]
    trusted = [item for item in seen if item["url"] in official]
    before = len(outcome.changes)
    if seen and not settle(event, edition, seen, trusted, outcome):
        return
    mark(event, edition, {item["url"] for item in reached}, today)
    if len(outcome.changes) == before:
        outcome.quiet.append(event["id"])


def apply(events: list[dict], observations: list[dict], official: set[str], today: date) -> Outcome:
    outcome, grouped = Outcome(), by_event(observations)
    for event in events:
        if event["id"] in grouped and next_edition(event, today):
            judge(event, grouped[event["id"]], official, today, outcome)
    return outcome
