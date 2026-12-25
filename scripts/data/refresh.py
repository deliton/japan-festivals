from __future__ import annotations

import argparse
import copy
import json
import os
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import tree
from editions import ROOT, edition
from update import guards, observations
from update.apply import apply
from update.calendar import Calendar, as_date, next_edition
from update.due import is_overdue
from update.following import add_following
from update.look import LOOKED, addresses, links_of, look, readable_sources
from update.pages import Pages
from update.report import pull_request

JAPAN = timezone(timedelta(hours=9))


def official_urls(calendar: Calendar, sources: dict[str, dict]) -> set[str]:
    trusted = {name for name, source in sources.items() if source.get("official")}
    own = {(item["url"], item["source"]) for event in calendar.events for item in event["sources"]}
    linked = {link for links in links_of(calendar.data).values() for link in links}
    return {url for url, source in own | linked if source in trusted}


def remember(calendar: Calendar, looked: dict[str, str], today: date) -> None:
    for event in calendar.events:
        edition_now, day = next_edition(event, today), looked.get(str(event["id"]), "")
        if edition_now and edition_now["checked_on"] < day <= today.isoformat():
            edition_now["checked_on"] = day


def settle(calendar: Calendar, given: dict, sources: dict[str, dict]) -> dict:
    today = as_date(given["today"])
    before = copy.deepcopy(calendar.events)
    added = add_following(calendar.events, today)
    remember(calendar, given["looked"], today)
    outcome = apply(calendar.events, given["observations"], official_urls(calendar, sources), today)
    stops = guards.reasons_to_stop(given["observations"], outcome.changes) + guards.losses(before, calendar.events)
    return {
        "today": given["today"],
        "checked": len({item["event"] for item in given["observations"]}),
        "changes": [*outcome.changes, *added],
        "held": outcome.held,
        "quiet": outcome.quiet,
        "failed": guards.failed_urls(given["observations"]),
        "without_address": given["without_address"],
        "waiting": given["waiting"],
        "overdue": [event["id"] for event in calendar.events if is_overdue(event, given["looked"], today)],
        "stops": stops,
    }


def look_command(
    options: argparse.Namespace, calendar: Calendar, sources: dict[str, dict], pages: Pages | None = None
) -> None:
    today = as_date(options.today) if options.today else datetime.now(JAPAN).date()
    pages = pages or Pages(options.cache)
    add_following(calendar.events, today)
    given = look(calendar, sources, pages, today, everything=options.edition == "full")
    report = settle(Calendar(calendar.data), given, sources)
    looked = given["looked"] | {str(number): given["today"] for number in report["quiet"]}
    tree.write_json(options.cache / LOOKED, looked)
    tree.write_json(options.observations, given | {"looked": looked})
    print(f"{report['checked']} festivals checked, {len(report['failed'])} pages not read")


def apply_command(options: argparse.Namespace, calendar: Calendar, sources: dict[str, dict]) -> None:
    links, readable = links_of(calendar.data), readable_sources(sources, options.edition == "full")
    known = {event["id"]: set(addresses(event, links, readable)) for event in calendar.events}
    given = observations.checked(tree.read_json(options.observations), known)
    report = settle(calendar, given, sources)
    calendar.save()
    names = {event["id"]: event["name_ja"] for event in calendar.events}
    options.report.mkdir(parents=True, exist_ok=True)
    tree.write_json(options.report / "report.json", report)
    (options.report / "pull-request.md").write_text(pull_request(report, names), encoding="utf-8")
    news = bool(report["changes"] or report["held"] or report["stops"])
    outputs = f"news={str(news).lower()}\nstop={str(bool(report['stops'])).lower()}\n"
    print(json.dumps({key: len(report[key]) for key in ("changes", "held", "failed", "stops")}))
    if path := os.environ.get("GITHUB_OUTPUT"):
        with Path(path).open("a", encoding="utf-8") as file:
            file.write(outputs)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=("look", "apply"))
    parser.add_argument("--edition", choices=("open", "full"), default="open")
    parser.add_argument("--today")
    parser.add_argument("--observations", type=Path, default=ROOT / "build/refresh/observations.json")
    parser.add_argument("--cache", type=Path, default=ROOT / "build/refresh/cache")
    parser.add_argument("--report", type=Path, default=ROOT / "build/refresh")
    options = parser.parse_args()
    calendar = Calendar(edition(options.edition).data)
    sources = tree.read_json(edition("open").data / "sources.json")
    {"look": look_command, "apply": apply_command}[options.command](options, calendar, sources)


if __name__ == "__main__":
    main()
