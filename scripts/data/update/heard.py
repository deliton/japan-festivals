from __future__ import annotations

import re
from dataclasses import replace
from itertools import chain, pairwise

from update.dates import FIRST, spelled, years_in
from update.names import SHORT_NAME, is_common
from update.notices import is_decided, mentioned, without_paused
from update.text import Line

Spots = dict[int, list[tuple[int, int]]]

ALONE = {"row", "item", "title"}
NOW = re.compile(r"本年|今年|今回")
NEXT = re.compile(r"次回|来年")
SCHOOL_YEAR = re.compile(r"(?:\d{4}|令和(?:\d{1,2}|元))年(?=度)")
LONG_AGO = re.compile(r"(?:明治|大正|昭和|平成)\s*(?:\d{1,2}|元)\s*年")
ANOTHER = re.compile(
    r"[^\s、。,|「」『』()【】\[\]・:!]{2,24}?(?:まつり|祭り|祭|踊り|おどり|花火大会|神楽|獅子舞|フェスタ|フェスティバル|マラソン|だんじり|夜能)"
)
THIS = re.compile(r"^(?:なお|また|第\d+回|本年度?の?|今年度?の?|この|当|本|\d{4}年度?の?|令和\d+年度?の?)+")
FOR_ALL = re.compile(r"す?べて|全て|全行事|^(?:備考|お知らせ|注意?)")
FOR_THE_PAGE = re.compile(
    r"お知らせ|重要|緊急|注意|備考|中止|延期|休止|変更|開催|概要|日時|日程|情報|その他|台風|について"
)
DATED = re.compile(r"現在|時点|更新|掲載|公開")


def of_year(text: str, year: int) -> bool:
    years = years_in(text) | {found + 1 for found in years_in("".join(SCHOOL_YEAR.findall(text)))}
    if NOW.search(text) or NEXT.search(text) or (DATED.search(text) and years and max(years) >= year - 1):
        return True
    return max(years) >= year if years else not LONG_AGO.search(text)


def says_something(text: str, year: int) -> bool:
    return of_year(text, year) and bool(mentioned([text]))


def without_others_paused(lines: list[Line], keys: list[str], ours: Spots) -> list[Line]:
    heard, paused = [], 0
    for at, line in enumerate(lines):
        text = line.text if at in ours else without_paused(line.text, keys)
        if at in ours or (line.kind == "heading" and (not paused or line.level <= paused)):
            paused = line.level if text != line.text else 0
        heard.append(replace(line, text=text.replace("休止", "") if paused else text))
    return heard


def is_about_another(line: Line, in_list: bool, is_page: bool) -> bool:
    if FOR_ALL.search(line.text):
        return False
    if line.kind == "row":
        return in_list and " | " in line.text
    may_be = in_list if line.kind == "item" else line.kind == "text" and not is_page
    return may_be and bool(FIRST.search(spelled(line.text)))


def is_for_the_list(line: Line, year: int) -> bool:
    years = years_in(line.text)
    return bool(FOR_ALL.search(line.text)) or (is_decided(line.text) and (not years or year in years))


def parts_of(lines: list[Line], lowest: int) -> list[tuple[int, int]]:
    heads = [at for at, line in enumerate(lines) if line.kind == "heading" and line.level <= lowest]
    return list(pairwise([*heads, len(lines)]))


def is_of_another(line: Line, levels: set[int]) -> bool:
    return line.level in levels and not FOR_THE_PAGE.search(line.text)


def under_others(lines: list[Line], ours: Spots) -> set[int]:
    levels = {lines[at].level for at in ours if lines[at].kind == "heading"}
    parts = parts_of(lines, max(levels, default=0))
    others = [range(*part) for part in parts if part[0] not in ours and is_of_another(lines[part[0]], levels)]
    return {at for at in chain.from_iterable(others) if not FOR_ALL.search(lines[at].text)}


def names_another(text: str, keys: tuple[str, ...]) -> bool:
    if any(key in text for key in keys):
        return False
    names = [THIS.sub("", name) for name in ANOTHER.findall(text)]
    return any(len(name) > SHORT_NAME and not is_common(name) for name in names)


def is_strong(line: Line, own: list[Line], is_page: bool) -> bool:
    if line in own and mentioned([line.text]) in {"cancelled", "postponed"}:
        return True
    return is_decided(line.text) and (line in own or is_page or bool(FOR_ALL.search(line.text)))


def strongest(heard: list[Line], own: list[Line], is_page: bool, keys: list[str]) -> str:
    strong = [
        line.text for line in heard if is_strong(line, own, is_page) and not names_another(line.text, tuple(keys))
    ]
    return mentioned(strong) if strong else "mentioned"


def notices(lines: list[Line], ours: Spots, own: list[Line], year: int, is_page: bool) -> list[Line]:
    in_list = all(lines[at].kind in ALONE for at in ours)
    others = under_others(lines, ours)
    heard = [
        line
        for at, line in enumerate(lines)
        if line in own
        or (is_page or is_for_the_list(line, year))
        and at not in others
        and not is_about_another(line, in_list, is_page)
    ]
    return [line for line in heard if says_something(line.text, year)]
