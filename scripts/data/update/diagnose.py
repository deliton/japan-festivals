from __future__ import annotations

import re
from datetime import date
from difflib import SequenceMatcher

from update.calendar import next_edition, first_day
from update.names import around_of, keys_of
from update.notices import MENTION
from update.read import WHEN, named, named_around, passage, read
from update.years import years_of
from update.heard import says_something

KEEP = re.compile(
    r"\d{1,4}(?=\s*[年月日時分/~:(])|(?<=[/~:])\d{1,2}|[年月日時分]|\([月火水木金土日祝・]+\)|[~/:.|・]|令和|毎年|例年|第|曜日?|中旬|上旬|下旬|頃|予定|未定|開催|日時|期間|本年|今年|昨年|"
    + "|".join(pattern.pattern for pattern in MENTION.values())
)


def masked(text: str, keys: list[str]) -> str:
    out, at = [], 0
    names = "|".join(re.escape(key) for key in keys)
    pattern = re.compile(f"(?P<name>{names})|{KEEP.pattern}") if names else KEEP
    for found in pattern.finditer(text):
        if found.start() > at:
            out.append("_")
        out.append("<N>" if names and found.groupdict().get("name") else found[0])
        at = found.end()
    if at < len(text):
        out.append("_")
    return "".join(out)[:220]


def common(name: str, lines) -> str:
    best = ""
    for line in lines:
        if len(line.text) > 400:
            continue
        m = SequenceMatcher(None, name, line.text, autojunk=False).find_longest_match()
        if m.size > len(best):
            best = name[m.a : m.a + m.size]
    return best


def told(event: dict, place: str, url: str, lines, today: date, official: bool) -> dict:
    edition = next_edition(event, today)
    keys = keys_of(event["name_ja"], place)
    around = around_of(event["name_ja"], place)
    from update.look import beside_ours
    reading = beside_ours(read(lines, keys, edition["year"], today, around), edition)
    blocks = named(lines, keys) or named_around(lines, around)
    row = {"e": event["id"], "u": url, "o": int(official), "s": reading.status, "r": reading.reason,
           "d": str(reading.span and reading.span.start), "have": edition["start"] or edition["month"], "st": edition["state"],
           "yrs": sorted(years_of(lines))[-3:], "n": len(blocks), "lines": len(lines), "end": str(reading.span and reading.span.end), "he": edition["end"], "t": masked(lines[0].text, keys) if lines else ""}
    if not blocks:
        row["part"] = common(event["name_ja"], lines[:1500])
        return row
    row["p"] = [[f"{line.kind[0]}{masked(line.text, keys)}" for line in passage(lines, at, spots)[:12]] for at, spots in list(blocks.items())[:3]]
    row['w'] = [masked(line.text, keys) for at, line in enumerate(lines) if WHEN.match(line.text) or (at and WHEN.match(lines[at - 1].text))][:8]
    if reading.status == "unclear":
        row["h"] = [f"{line.kind[0]}{masked(line.text, keys)}" for line in lines if says_something(line.text, edition["year"])][:4]
    return row


def diagnose(wanted, gathered, names, today, official, path) -> None:
    import json
    with open(path, "w") as file:
        for event, urls in wanted:
            if (first_day(next_edition(event, today)) - today).days > 500:
                continue
            for url in urls:
                lines = gathered.pages.get(url)
                if isinstance(lines, list) and "wikipedia" not in url:
                    file.write(json.dumps(told(event, names.get(event["place"], ""), url, lines, today, url in official), ensure_ascii=False) + "\n")
