from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass, field
from datetime import date, timedelta

import rules

from update.calendar import as_date, first_day, last_day, month_start, next_edition

FAR = 45
BESIDE_THE_MONTH = timedelta(days=15)
MORE_DAYS = 2
RECENT = 7
FOR_GOOD = {"not_a_page", "too_large", "robots", "http_404", "http_410", "not_https", "moved", "unknown_charset"}
WORDS = {"cancelled", "postponed", "changed"}
EARLY = timedelta(days=90)
VAGUE = {"several_dates", "mentioned"}
WEAK_BASIS = {"registry", "none", "last_known_date"}


@dataclass
class Outcome:
    changes: list[dict] = field(default_factory=list)
    held: list[dict] = field(default_factory=list)
    quiet: list[int] = field(default_factory=list)
    unclear: list[int] = field(default_factory=list)
    closed: list[int] = field(default_factory=list)
    early: list[int] = field(default_factory=list)


def spans_of(observations: list[dict]) -> set[tuple[str, str]]:
    return {(item["start"], item["end"]) for item in observations if item["status"] == "found"}


def length(start: str, end: str) -> int:
    return (as_date(end) - as_date(start)).days + 1


def is_far(edition: dict, start: str) -> bool:
    if edition["start"]:
        return abs((as_date(start) - as_date(edition["start"])).days) > FAR
    if not edition["month"]:
        return False
    earliest, latest = month_start(edition) - BESIDE_THE_MONTH, last_day(edition) + BESIDE_THE_MONTH
    return not earliest <= as_date(start) <= latest or as_date(start).year != edition["year"]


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


def is_known_as_off(edition: dict, seen: list[dict]) -> bool:
    return edition["state"] == "cancelled" and all("cancelled" in (item["status"], item["reason"]) for item in seen)


def notice_doubt(seen: list[dict], official: list[dict]) -> str:
    unsure = next((item for item in seen if item["status"] == "unclear"), None)
    if unsure:
        return unsure["reason"]
    if spans_of(seen):
        return "pages_disagree"
    return "" if any(item["status"] == "cancelled" for item in official) else "not_official"


def moved_unofficially(edition: dict, days: tuple[str, str], official: list[dict]) -> str:
    is_moved = edition["start"] and days != (edition["start"], edition["end"])
    return "not_official" if is_moved and not official else ""


def doubt(event: dict, edition: dict, seen: list[dict], today: date) -> str:
    official = [item for item in seen if item["official"]]
    if is_known_as_off(edition, seen):
        return ""
    if any(item["status"] != "found" for item in seen):
        return notice_doubt(seen, official)
    if edition["state"] == "cancelled":
        return "was_cancelled"
    if len(spans_of(seen)) > 1:
        return "pages_disagree"
    [days] = spans_of(seen)
    return moved_unofficially(edition, days, official) or date_doubt(event, edition, days, today)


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


def list_date(event: dict, edition: dict, start: str, end: str) -> str:
    edition |= {"start": start, "end": end, "month": as_date(start).month, "state": "expected"}
    if event["basis"] in WEAK_BASIS:
        event["basis"], event["stability"] = "independent_list", "unchecked"
    return "listed"


def change(event: dict, edition: dict, item: dict) -> str:
    if item["status"] == "cancelled" and edition["state"] != "cancelled":
        edition["state"] = "cancelled"
        return "cancelled"
    if item["status"] == "found" and is_news(edition, item):
        return confirm(event, edition, item["start"], item["end"])
    if item["status"] == "found" and edition["state"] == "month_only":
        return list_date(event, edition, item["start"], item["end"])
    return ""


def by_trust(row: dict) -> tuple[bool, bool]:
    return not row["official"], not row.get("only", False)


def noted(event: dict, edition: dict, seen: list[dict], item: dict) -> dict:
    return {
        "event": event["id"],
        "url": item["url"],
        "before": dict(edition),
        "seen": [list(span) for span in sorted({(row["start"], row["end"]) for row in seen if row["start"]})],
        "pages": {row["url"]: row["digest"] for row in seen},
    }


def settle(event: dict, edition: dict, seen: list[dict], today: date, outcome: Outcome) -> bool:
    item = min(seen, key=by_trust)
    facts, reason = noted(event, edition, seen, item), doubt(event, edition, seen, today)
    if reason in WORDS and first_day(edition) - today > EARLY:
        outcome.early.append(event["id"])
        return False
    if reason:
        outcome.held.append(facts | {"reason": reason})
        return False
    kind = change(event, edition, item)
    if kind == "confirmed" and not item.get("only"):
        kind = "among_others"
    if kind:
        outcome.changes.append(facts | {"kind": kind, "after": edition})
    return True


def is_news(edition: dict, item: dict) -> bool:
    same = (item["start"], item["end"]) == (edition["start"], edition["end"])
    return item["official"] and not (same and edition["state"] == "confirmed")


def mark(event: dict, edition: dict, urls: set[str], today: date) -> None:
    edition["checked_on"] = today.isoformat()
    for source in event["sources"]:
        if source["url"] in urls:
            source["checked_on"] = today.isoformat()


def is_closed(reached: list[dict]) -> bool:
    return any(item["status"] == "failed" for item in reached) and all(
        item["status"] != "failed" or item["reason"] in FOR_GOOD for item in reached
    )


def is_complete(reached: list[dict]) -> bool:
    failed = [item for item in reached if item["status"] == "failed"]
    return len(failed) < len(reached) and not any(item["official"] for item in failed)


def note(event: dict, edition: dict, reached: list[dict], today: date, is_quiet: bool) -> None:
    if not is_quiet or (today - as_date(edition["checked_on"])).days >= RECENT:
        mark(event, edition, {item["url"] for item in reached if item["status"] != "failed"}, today)


def told_and_clear(reached: list[dict]) -> tuple[list[dict], list[dict]]:
    told = [item for item in reached if item["status"] not in {"failed", "not_found"}]
    return told, [item for item in told if item["reason"] not in VAGUE]


def judge(event: dict, reached: list[dict], today: date, outcome: Outcome) -> None:
    edition = next_edition(event, today)
    told, seen = told_and_clear(reached)
    if told and not seen:
        outcome.unclear.append(event["id"])
        return
    if not seen and is_closed(reached):
        outcome.closed.append(event["id"])
    before = len(outcome.changes)
    is_settled = not seen or settle(event, edition, seen, today, outcome)
    if is_settled and is_complete(reached):
        is_quiet = len(outcome.changes) == before
        note(event, edition, reached, today, is_quiet)
        outcome.quiet.extend([event["id"]] * is_quiet)


def apply(events: list[dict], observations: list[dict], official: set[str], today: date) -> Outcome:
    outcome, grouped = Outcome(), defaultdict(list)
    for item in observations:
        grouped[item["event"]].append(item | {"official": item["url"] in official})
    for event in events:
        if event["id"] in grouped and next_edition(event, today):
            judge(event, grouped[event["id"]], today, outcome)
    return outcome
