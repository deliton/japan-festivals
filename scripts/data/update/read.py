from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import date

import tree
from editions import edition

from update.dates import Span, spans, years_on
from update.text import plain

EDITION = re.compile(r"第\s*\d+\s*回|\d{4}年?|令和[\d元]+年度?")
BELOW = 8
SHORT_NAME = 3
GENERIC = {plain(title) for title in tree.read_json(edition("open").data / "titles_en.json")}
COMMON = re.compile(
    r"(?:市民|区民|校区|地区|町内)?(?:春|夏|秋|冬)?(?:季|の)?(?:例|大|例大)?(?:祭|祭り|まつり|祭礼)"
    r"|(?:納涼)?盆(?:踊り|おどり)(?:大会)?|(?:納涼)?花火大会|縁日"
)
HEADING = re.compile(r"(#+) ")
CLAUSE = re.compile(r"[。|※]")
MENTION = {"cancelled": re.compile(r"中止|見送|休止|取りやめ|取り止め"), "postponed": re.compile(r"延期|順延")}
DECIDED = {
    "cancelled": re.compile(
        r"(?:中止|休止|見送り?|取りやめ|取り止め)(?:と(?:なり|いたし|し|決)|に(?:なりました|いたし|決)|の(?:お知らせ|ご案内)|を決定"
        r"|し(?:ます|ました)|いたし(?:ます|ました)|る?ことと|です)|(?:開催|実施)中止|[\[【(](?:開催)?中止[\]】)]"
    ),
    "postponed": re.compile(
        r"延期(?:と(?:なり|いたし|し)|に(?:なりました|決)|の(?:お知らせ|ご案内)|し(?:ます|ました)|いたし(?:ます|ました)|です)"
        r"|(?:開催|実施)延期|[\[【(](?:開催)?延期[\]】)]"
    ),
}
ONLY_IF = re.compile(r"雨|荒天|悪天候|天候|台風|警報|暴風|決行|場合|可能性|ことがあ|こともあ|変更または|予備日")


@dataclass(frozen=True)
class Reading:
    status: str
    span: Span | None = None
    reason: str = ""


def is_common(word: str) -> bool:
    return len(word) <= SHORT_NAME or word in GENERIC or bool(COMMON.fullmatch(word))


def keys_of(name: str, place: str = "") -> list[str]:
    words = [word for word in EDITION.sub(" ", plain(name)).split() if len(word) > 1]
    if len(words) == 1 and is_common(words[0]):
        words += [word for word in plain(place).split() if word not in words[0]]
    return words


def joined(text: str) -> str:
    return re.sub(r"\s+", "", text)


def level(line: str) -> int | None:
    heading = HEADING.match(line)
    return len(heading[1]) if heading else None


def passage(lines: list[str], at: int, on_page: set[int], today: date) -> list[str]:
    if any(spans(lines[at], on_page, today)):
        return [lines[at]]
    own = level(lines[at])
    part = [lines[at]]
    for line in lines[at + 1 : at + 1 + BELOW]:
        other = level(line)
        if other and (own is None or other <= own):
            break
        part.append(line)
    return part


def first_dates(part: list[str], on_page: set[int], today: date) -> set[Span]:
    return next((found for line in part if (found := set(spans(line, on_page, today)))), set())


def notice(parts: list[list[str]], kind: str) -> str:
    said = [
        clause
        for part in parts
        for line in part
        for clause in CLAUSE.split(line)
        if MENTION[kind].search(clause) and not ONLY_IF.search(clause)
    ]
    if any(DECIDED[kind].search(clause) for clause in said):
        return "decided"
    return "mentioned" if said else ""


def named_lines(lines: list[str], keys: list[str]) -> list[int]:
    return [at for at, line in enumerate(lines) if keys and all(key in joined(line) for key in keys)]


def noticed(parts: list[list[str]], span: Span | None) -> Reading | None:
    for kind in MENTION:
        strength = notice(parts, kind)
        if strength:
            return Reading(kind, span) if strength == "decided" else Reading("unclear", span, kind)
    return None


def dated_reading(fitting: list[Span], dated: set[Span]) -> Reading:
    if len(fitting) == 1:
        return Reading("found", fitting[0])
    if fitting:
        return Reading("unclear", reason="several_dates")
    return Reading("not_found", reason="other_year" if dated else "date")


def all_dates(parts: list[list[str]], on_page: set[int], today: date) -> set[Span]:
    return {span for part in parts for span in first_dates(part, on_page, today)}


def read(lines: list[str], keys: list[str], year: int, today: date) -> Reading:
    on_page = years_on(lines)
    parts = [passage(lines, at, on_page, today) for at in named_lines(lines, keys)]
    if not parts:
        return Reading("not_found", reason="name")
    dated = all_dates(parts, on_page, today)
    fitting = sorted(span for span in dated if span.start.year == year)
    only = fitting[0] if len(fitting) == 1 else None
    speaks_of_year = fitting or (not dated and max(on_page, default=0) == year)
    told = noticed(parts, only) if speaks_of_year else None
    return told or dated_reading(fitting, dated)
