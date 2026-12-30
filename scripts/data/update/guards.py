from __future__ import annotations

from collections import Counter

FEWEST_FAILURES = 5
FAILED_SHARE = 0.3
MOST_MOVED = 5
MOVED_SHARE = 0.1
MOST_CANCELLED = 3
CANCELLED_SHARE = 0.1
SAME_DATE = 4


def failed_urls(observations: list[dict]) -> dict[str, str]:
    return {item["url"]: item["reason"] for item in observations if item["status"] == "failed"}


def same_date_moves(changes: list[dict]) -> int:
    moved = [change for change in changes if change["kind"] in {"moved", "dated"}]
    return max(Counter((change["url"], change["after"]["start"]) for change in moved).values(), default=0)


def reasons_to_stop(observations: list[dict], changes: list[dict]) -> list[str]:
    asked, failed = {item["url"] for item in observations}, failed_urls(observations)
    answered = len({item["event"] for item in observations if item["status"] not in {"failed", "not_found"}})
    kinds = Counter(change["kind"] for change in changes)
    limits = {
        "many_failures": len(failed) >= FEWEST_FAILURES and len(failed) > FAILED_SHARE * len(asked),
        "many_moved": kinds["moved"] + kinds["dated"] > max(MOST_MOVED, MOVED_SHARE * answered),
        "many_cancelled": kinds["cancelled"] > max(MOST_CANCELLED, CANCELLED_SHARE * answered),
        "same_date": same_date_moves(changes) >= SAME_DATE,
    }
    return [name for name, reached in limits.items() if reached]


def losses(before: list[dict], after: list[dict]) -> list[str]:
    kept = {event["id"]: event for event in after}
    missing = [event["id"] for event in before if event["id"] not in kept]
    fewer = [
        event["id"]
        for event in before
        if event["id"] in kept and len(kept[event["id"]]["occurrences"]) < len(event["occurrences"])
    ]
    return ["vanished"] if missing or fewer or len(after) != len(before) else []
