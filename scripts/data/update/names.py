from __future__ import annotations

import re

import tree
from editions import edition

from update.text import plain

EDITION = re.compile(r"第\s*\d+\s*回|\d{4}年?|令和[\d元]+年度?")
SHORT_NAME = 3
GENERIC = {plain(title) for title in tree.read_json(edition("open").data / "titles_en.json")}
COMMON = re.compile(
    r"(?:市民|区民|校区|地区|町内)?(?:春|夏|秋|冬)?(?:季|の)?(?:例|大|例大)?(?:祭|祭り|まつり|祭礼)"
    r"|(?:納涼)?盆(?:踊り|おどり)(?:大会)?|(?:納涼)?花火大会|縁日"
)
LETTER = r"[0-9A-Za-zぁ-んァ-ヶー々〆一-龯]"
BESIDE = re.compile(
    r"[^|]{0,6}?(?:前夜祭|宵宮|後夜祭|関連|説明会|交通規制|清掃|ボランティア|出店|募集|に向け|に伴|にとも|の準備)"
)
MAY_PRECEDE = re.compile(r"(?:回|年|年度|年の|の|は|が|と|本年|今年|恒例)$")
MAY_FOLLOW = re.compile(
    r"を|は|が|に|で|も|の(?!前|宵|後|関)|と(?!同)|について|開催|大会|会場|実施|中止|延期|休止|\d{4}"
)


def is_common(word: str) -> bool:
    return len(word) <= SHORT_NAME or word in GENERIC or bool(COMMON.fullmatch(word))


def keys_of(name: str, place: str = "") -> list[str]:
    words = [word for word in EDITION.sub(" ", plain(name)).split() if len(word) > 1]
    if len(words) == 1 and is_common(words[0]):
        words += [word for word in plain(place).split() if word not in words[0]]
    return words


def pattern_of(key: str) -> re.Pattern:
    return re.compile(r"\s*".join(re.escape(letter) for letter in key))


def joined(spots: list[tuple[int, int]]) -> list[tuple[int, int]]:
    blocks: list[tuple[int, int]] = []
    for start, end in sorted(spots):
        if blocks and start <= blocks[-1][1]:
            blocks[-1] = (blocks[-1][0], max(end, blocks[-1][1]))
        else:
            blocks.append((start, end))
    return blocks


def stands_alone(text: str, start: int, end: int) -> bool:
    before, after = text[max(0, start - 3) : start], text[end : end + 4]
    free_before = not re.search(f"{LETTER}$", before) or bool(MAY_PRECEDE.search(before))
    free_after = not re.match(LETTER, after) or bool(MAY_FOLLOW.match(after))
    return free_before and free_after and not BESIDE.match(text[end : end + 16])


def inside(spot: tuple[int, int], blocks: list[tuple[int, int]]) -> bool:
    return any(start <= spot[0] and spot[1] <= end for start, end in blocks)


def blocks_of(spots: list[list[tuple[int, int]]], text: str) -> list[tuple[int, int]]:
    every = joined([spot for found in spots for spot in found])
    return [block for block in every if stands_alone(text, *block)]


def places_of(keys: list[str], text: str) -> list[tuple[int, int]]:
    spots = [[match.span() for match in pattern_of(key).finditer(text)] for key in keys]
    if not spots or not all(spots):
        return []
    blocks = blocks_of(spots, text)
    return blocks if all(any(inside(spot, blocks) for spot in found) for found in spots) else []
