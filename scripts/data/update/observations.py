from __future__ import annotations

from datetime import date

STATUSES = {"found", "cancelled", "unclear", "not_found", "failed"}
WORD = 40


def is_day(text: object) -> bool:
    try:
        return isinstance(text, str) and date.fromisoformat(text).isoformat() == text
    except ValueError:
        return False


def is_word(text: object) -> bool:
    return isinstance(text, str) and len(text) <= WORD and text.replace("_", "").isalnum() and text.isascii()


def has_days(item: dict) -> bool:
    start, end = item.get("start"), item.get("end")
    if start is None and end is None:
        return item["status"] != "found"
    return is_day(start) and is_day(end) and start <= end


def is_fine(item: object, known: dict[int, set[str]]) -> bool:
    if not isinstance(item, dict) or item.get("status") not in STATUSES:
        return False
    if item.get("event") not in known or item.get("url") not in known[item["event"]]:
        return False
    if not isinstance(item.get("only", False), bool):
        return False
    return has_days(item) and all(item.get(name) == "" or is_word(item.get(name)) for name in ("reason", "digest"))


def known_only(numbers: list, known: dict[int, set[str]]) -> list[int]:
    return [number for number in numbers if number in known]


def checked(given: dict, known: dict[int, set[str]]) -> dict:
    if not is_day(given.get("today")):
        raise ValueError("the observations have no day")
    wrong = [item for item in given["observations"] if not is_fine(item, known)]
    if wrong:
        raise ValueError(f"{len(wrong)} observations do not fit the catalogue")
    return {
        "today": given["today"],
        "looked": {key: day for key, day in given.get("looked", {}).items() if key.isdigit() and is_day(day)},
        "without_address": known_only(given.get("without_address", []), known),
        "waiting": known_only(given.get("waiting", []), known),
        "missed": known_only(given.get("missed", []), known),
        "answered": known_only(given.get("answered", []), known),
        "observations": given["observations"],
    }
