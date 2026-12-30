from __future__ import annotations

from update.report import TO_COMPARE

CONFIRMED, REVIEW, FOLLOWING = PARTS = ("confirmed", "review", "following")


def parts_of(changes: list[dict]) -> dict[int, str]:
    kinds: dict[int, set[str]] = {}
    for change in changes:
        kinds.setdefault(change["event"], set()).add(change["kind"])
    return {number: part_of(found) for number, found in kinds.items()}


def part_of(kinds: set[str]) -> str:
    if kinds & TO_COMPARE:
        return REVIEW
    return CONFIRMED if kinds == {"confirmed"} else FOLLOWING


def changes_of(changes: list[dict], part: str) -> list[dict]:
    parts = parts_of(changes)
    return [change for change in changes if parts[change["event"]] == part]


def keep_only(events: list[dict], before: dict[int, dict], changes: list[dict], part: str) -> None:
    parts = parts_of(changes)
    for event in events:
        number = event["id"]
        if parts.get(number, FOLLOWING) != part:
            event.clear()
            event.update(before[number])
