from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass, field
from datetime import date

import rules

from update.calendar import as_date, next_edition

FAR = 45
MORE_DAYS = 2
WEAK_BASIS = {"registry", "none", "last_known_date"}


@dataclass
class Outcome:
    changes: list[dict] = field(default_factory=list)
    held: list[dict] = field(default_factory=list)
    quiet: list[int] = field(default_factory=list)


def spans_of(observations: list[dict]) -> set[tuple[str, str]]:
    return {(item["start"], item["end"]) for item in observations if item["status"] == "found"}


def length(start: str, end: str) -> int:
    return (as_date(end) - as_date(start)).days + 1


def is_far(edition: dict, start: str) -> bool:
    if edition["start"]:
        return abs((as_date(start) - as_date(edition["start"])).days) > FAR
    if not edition["month"]:
        return False
    return as_date(start).month != edition["month"] or as_date(start).year != edition["year"]


def date_doubt(event: dict, edition: dict, days: tuple[str, str], today: date) -> str:
    start, end = days
    ours = (edition["start"], edition["end"]) if edition["start"] else None
    usual = length(*ours) if ours else 1
    others = {(other["start"], other["end"]) for other in event["occurrences"] if other is not edition}
    reasons = {
        "already_over": as_date(end) <= today,
        "other_edition": days in others,
        "far_away": is_far(edition, start),
        "fewer_days": length(start, end) < usual,
        "more_days": length(start, end) > usual + MORE_DAYS,
    }
    return "" if days == ours else next((name for name, true in reasons.items() if true), "")


def notice_doubt(seen: list[dict], official: list[dict]) -> str:
    unsure = next((item for item in seen if item["status"] == "unclear"), None)
    if unsure:
        return unsure["reason"]
    if spans_of(seen):
        return "pages_disagree"
    return "" if any(item["status"] == "cancelled" for item in official) else "not_official"


def doubt(event: dict, edition: dict, seen: list[dict], today: date) -> str:
    official = [item for item in seen if item["official"]]
    if any(item["status"] != "found" for item in seen):
        return notice_doubt(seen, official)
    if edition["state"] == "cancelled":
        return "was_cancelled"
    if len(spans_of(seen)) > 1:
        return "pages_disagree"
    [days] = spans_of(seen)
    if not official and days != (edition["start"], edition["end"]):
        return "not_official"
    return date_doubt(event, edition, days, today)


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


def change(event: dict, edition: dict, item: dict) -> str:
    if item["status"] == "cancelled" and edition["state"] != "cancelled":
        edition["state"] = "cancelled"
        return "cancelled"
    if item["status"] == "found" and is_news(edition, item):
        return confirm(event, edition, item["start"], item["end"])
    return ""


def settle(event: dict, edition: dict, seen: list[dict], today: date, outcome: Outcome) -> bool:
    item = next((item for item in seen if item["official"]), seen[0])
    noted = {
        "event": event["id"],
        "url": item["url"],
        "before": dict(edition),
        "seen": [list(span) for span in sorted(spans_of(seen))],
        "pages": {row["url"]: row["digest"] for row in seen},
    }
    reason = doubt(event, edition, seen, today)
    if reason:
        outcome.held.append(noted | {"reason": reason})
        return False
    if kind := change(event, edition, item):
        outcome.changes.append(noted | {"kind": kind, "after": edition})
    return True


def is_news(edition: dict, item: dict) -> bool:
    same = (item["start"], item["end"]) == (edition["start"], edition["end"])
    return item["official"] and not (same and edition["state"] == "confirmed")


def mark(event: dict, edition: dict, urls: set[str], today: date) -> None:
    edition["checked_on"] = today.isoformat()
    for source in event["sources"]:
        if source["url"] in urls:
            source["checked_on"] = today.isoformat()


def is_complete(reached: list[dict]) -> bool:
    failed = [item for item in reached if item["status"] == "failed"]
    return len(failed) < len(reached) and not any(item["official"] for item in failed)


def judge(event: dict, reached: list[dict], today: date, outcome: Outcome) -> None:
    edition = next_edition(event, today)
    seen = [item for item in reached if item["status"] not in {"failed", "not_found"}]
    before = len(outcome.changes)
    if (seen and not settle(event, edition, seen, today, outcome)) or not is_complete(reached):
        return
    mark(event, edition, {item["url"] for item in reached if item["status"] != "failed"}, today)
    if len(outcome.changes) == before:
        outcome.quiet.append(event["id"])


def apply(events: list[dict], observations: list[dict], official: set[str], today: date) -> Outcome:
    outcome, grouped = Outcome(), defaultdict(list)
    for item in observations:
        grouped[item["event"]].append(item | {"official": item["url"] in official})
    for event in events:
        if event["id"] in grouped and next_edition(event, today):
            judge(event, grouped[event["id"]], today, outcome)
    return outcome
