from __future__ import annotations

import argparse
import copy
import json
import os
from collections.abc import Set as AbstractSet
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import tree
from editions import ROOT, edition
from update import guards, health, observations
from update.apply import FOR_GOOD, RECENT, apply
from update.calendar import Calendar, as_date, next_edition
from update.due import days_ahead, is_overdue
from update.following import add_following
from update.look import LOOKED, addresses, links_of, look, readable_sources
from update.pages import Pages
from update.parts import PARTS, changes_of, keep_only
from update.report import pull_request, questions

JAPAN = timezone(timedelta(hours=9))
DOUBTS = "doubts.json"
OLDEST = timedelta(days=2)
NONE_MORE = -1000


def official_urls(calendar: Calendar, sources: dict[str, dict]) -> set[str]:
    trusted = {name for name, source in sources.items() if source.get("official")}
    own = {(item["url"], item["source"]) for event in calendar.events for item in event["sources"]}
    linked = {link for links in links_of(calendar.data).values() for link in links}
    return {url for url, source in own | linked if source in trusted}


def remember(calendar: Calendar, looked: dict[str, str], today: date) -> None:
    for event in calendar.events:
        edition_now, day = next_edition(event, today), as_date(looked.get(str(event["id"]), "0001-01-01"))
        if edition_now and day <= today and (day - as_date(edition_now["checked_on"])).days >= RECENT:
            edition_now["checked_on"] = day.isoformat()


def told(report: dict) -> list[dict]:
    return [*report["held"], *(change for change in report["changes"] if change["kind"] != "next_year")]


def checked_days(calendar: Calendar, today: date) -> dict[int, str]:
    editions = {event["id"]: next_edition(event, today) for event in calendar.events}
    return {number: edition_now["checked_on"] for number, edition_now in editions.items() if edition_now}


def is_known(doubt: dict, item: dict) -> bool:
    same_year = doubt.get("year") == item["before"]["year"]
    return same_year and item["pages"].items() <= doubt["pages"].items()


def is_answered(doubt: dict, event: int, checked: dict[int, str]) -> bool:
    return bool(doubt) and checked.get(event, "") >= doubt["since"] and checked[event] > doubt["checked"]


def answered_doubts(doubts: dict[str, dict], items: list[dict], checked: dict[int, str]) -> list[int]:
    known = [(item["event"], doubts.get(str(item["event"]), {}), item) for item in items]
    return [number for number, doubt, item in known if is_known(doubt, item) and is_answered(doubt, number, checked)]


def renewed(doubt: dict, item: dict, checked: dict[int, str], today: str) -> dict:
    answered = is_answered(doubt, item["event"], checked)
    if is_known(doubt, item) and (answered or doubt["pages"] == item["pages"]):
        return doubt
    year = item["before"]["year"]
    earlier = doubt["pages"] if answered and doubt["year"] == year else {}
    pages = earlier | item["pages"]
    return {"year": year, "pages": pages, "since": today, "checked": checked.get(item["event"], "")}


def kept_doubts(doubts: dict[str, dict], items: list[dict], checked: dict[int, str], today: str) -> dict[str, dict]:
    asked = {}
    for item in items:
        number = str(item["event"])
        asked[number] = renewed(doubts.get(number, {}), item, checked, today)
    return doubts | asked


def failed_events(given: dict, but: AbstractSet[str] = frozenset()) -> set[int]:
    return {item["event"] for item in given["observations"] if item["status"] == "failed" and item["reason"] not in but}


def still_open(doubts: dict[str, dict], report: dict, given: dict, checked: dict[int, str]) -> dict[str, dict]:
    broken, to_read_again = failed_events(given), failed_events(given, FOR_GOOD)
    answered = {int(number) for number, doubt in doubts.items() if is_answered(doubt, int(number), checked)}
    kept = to_read_again | (broken & answered)
    settled = {str(number) for number in report["quiet"] if number not in kept}
    return {number: doubt for number, doubt in doubts.items() if number not in settled}


def without_date(given: list[dict]) -> list[int]:
    told = {item["event"] for item in given if item["status"] != "not_found" or item["reason"] == "unproven"}
    return sorted({item["event"] for item in given} - told)


def settle(calendar: Calendar, given: dict, sources: dict[str, dict]) -> dict:
    today = as_date(given["today"])
    before = copy.deepcopy(calendar.events)
    added = add_following(calendar.events, today)
    remember(calendar, given["looked"], today)
    open_ones = [item for item in given["observations"] if item["event"] not in given["answered"]]
    outcome = apply(calendar.events, open_ones, official_urls(calendar, sources), today)
    stops = guards.reasons_to_stop(given["observations"], outcome.changes) + guards.losses(before, calendar.events)
    return {
        "today": given["today"],
        "checked": len({item["event"] for item in given["observations"]}),
        "changes": [*outcome.changes, *added],
        "held": outcome.held,
        "quiet": outcome.quiet,
        "unclear": outcome.unclear,
        "closed": outcome.closed,
        "early": outcome.early,
        "failed": guards.failed_urls(given["observations"]),
        "nothing": without_date(open_ones),
        "unproven": sorted({item["event"] for item in open_ones if item["reason"] == "unproven"}),
        "without_address": given["without_address"],
        "waiting": given["waiting"],
        "missed": given.get("missed", []),
        "overdue": [event["id"] for event in calendar.events if is_overdue(event, given["looked"], today)],
        "stops": stops,
    }


def pages_of(calendar: Calendar, sources: dict[str, dict]) -> dict[int, list[str]]:
    links, readable = links_of(calendar.data), readable_sources(sources)
    return {event["id"]: addresses(event, links, readable) for event in calendar.events}


def within(events: list[dict], today: date, days: int) -> set[int]:
    coming = ((event["id"], next_edition(event, today)) for event in events)
    return {number for number, edition_now in coming if edition_now and days_ahead(edition_now, today) < days}


def today_of(options: argparse.Namespace) -> date:
    return as_date(options.today) if options.today else datetime.now(JAPAN).date()


def look_command(
    options: argparse.Namespace, calendar: Calendar, sources: dict[str, dict], pages: Pages | None = None
) -> None:
    today = today_of(options)
    pages = pages or Pages(options.cache)
    add_following(calendar.events, today)
    checked, before = checked_days(Calendar(calendar.data), today), tree.read_json(options.cache / DOUBTS, {})
    waiting = {int(number) for number, doubt in before.items() if not is_answered(doubt, int(number), checked)}
    also = waiting | within(calendar.events, today, options.within)
    given = look(calendar, sources, pages, today, also) | {"answered": []}
    report = settle(Calendar(calendar.data), given, sources)
    items = told(report)
    doubts = still_open(before, report, given, checked)
    answered = answered_doubts(doubts, items, checked)
    done = [*report["quiet"], *report["unclear"], *report["closed"], *report["early"], *answered]
    looked = given["looked"] | {str(number): given["today"] for number in done}
    tree.write_json(options.cache / LOOKED, looked)
    tree.write_json(options.cache / DOUBTS, kept_doubts(doubts, items, checked, given["today"]))
    kept = {"looked": looked, "answered": answered, "missed": missed(given, waiting)}
    tree.write_json(options.observations, given | kept)
    readable = pages_of(calendar, sources)
    fresh = health.freshness(calendar.events, given | {"looked": looked}, readable, today)
    options.report.mkdir(parents=True, exist_ok=True)
    (options.report / "reading.md").write_text(health.told(given, fresh), encoding="utf-8")
    write_outputs({"alarms": " ".join(health.ALARMS[name] for name in health.alarms(given, fresh))})
    print(f"{report['checked']} festivals checked, {len(report['failed'])} pages not read")


def write_outputs(outputs: dict[str, str]) -> None:
    if path := os.environ.get("GITHUB_OUTPUT"):
        with Path(path).open("a", encoding="utf-8") as file:
            file.writelines(f"{name}={text}\n" for name, text in outputs.items())


def missed(given: dict, waiting: set[int]) -> list[int]:
    return sorted(waiting & (failed_events(given, FOR_GOOD) | set(given["waiting"])))


def flags_of(report: dict, changes: list[dict]) -> dict[str, bool]:
    return {
        "news": bool(changes),
        "stop": bool(report["stops"]),
        "questions": bool(report["held"]),
        "partial": bool(report["missed"]),
    }


def undo_command(options: argparse.Namespace, calendar: Calendar) -> None:
    today = today_of(options)
    events = {event["id"]: event for event in calendar.events}
    for number in options.events:
        edition_now = next_edition(events[number], today)
        if edition_now["state"] != "confirmed":
            raise ValueError(f"{number} is not confirmed")
        edition_now |= {"state": "expected", "checked_on": today.isoformat()}
    print(f"{len(calendar.save())} files changed. The update asks again only when the page changes.")


def apply_command(options: argparse.Namespace, calendar: Calendar, sources: dict[str, dict]) -> None:
    links, readable = links_of(calendar.data), readable_sources(sources)
    known = {event["id"]: set(addresses(event, links, readable)) for event in calendar.events}
    given = observations.checked(tree.read_json(options.observations), known)
    if not timedelta(0) <= today_of(options) - as_date(given["today"]) <= OLDEST:
        raise ValueError(f"the observations are of {given['today']}")
    before = {event["id"]: copy.deepcopy(event) for event in calendar.events}
    report = settle(calendar, given, sources)
    changes = changes_of(report["changes"], options.part) if options.part else report["changes"]
    if options.part:
        keep_only(calendar.events, before, report["changes"], options.part)
    calendar.save()
    names = {event["id"]: event["name_ja"] for event in calendar.events}
    options.report.mkdir(parents=True, exist_ok=True)
    tree.write_json(options.report / "report.json", report)
    (options.report / "pull-request.md").write_text(pull_request(report, changes, names), encoding="utf-8")
    (options.report / "questions.md").write_text(questions(report, names), encoding="utf-8")
    print(json.dumps({key: len(report[key]) for key in ("changes", "held", "failed", "stops")}))
    write_outputs({name: str(flag).lower() for name, flag in flags_of(report, changes).items()})


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=("look", "apply", "undo"))
    parser.add_argument("events", nargs="*", type=int)
    parser.add_argument("--edition", choices=("open", "full"), default="open")
    parser.add_argument("--part", choices=PARTS)
    parser.add_argument("--today")
    parser.add_argument("--within", type=int, default=NONE_MORE)
    parser.add_argument("--observations", type=Path, default=ROOT / "build/refresh/observations.json")
    parser.add_argument("--cache", type=Path, default=ROOT / "build/refresh/cache")
    parser.add_argument("--report", type=Path, default=ROOT / "build/refresh")
    options = parser.parse_args()
    calendar = Calendar(edition(options.edition).data)
    sources = tree.read_json(edition("open").data / "sources.json")
    if options.command == "undo":
        return undo_command(options, calendar)
    {"look": look_command, "apply": apply_command}[options.command](options, calendar, sources)


if __name__ == "__main__":
    main()
