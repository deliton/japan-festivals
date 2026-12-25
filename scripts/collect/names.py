from __future__ import annotations

import re

from hosts import Hosts
from ledger import lasting_name, plain

COMMON = re.compile(
    r"(春|夏|秋|冬)?(季|の)?(例|大|例大|宮)?(祭|祭り|まつり|祭礼|フェスタ)"
    r"|(ふれあい|お火焚|えびす|戎|節分|とんど|七夕|初午)?(祭|祭り|まつり)"
    r"|だんじり(祭り?|まつり)?|(納涼)?盆(踊り|おどり)(大会)?|(納涼)?夏(祭り|まつり)大会|星祭会?|花祭り?"
)

LINK = re.compile(r"^(の|\s*[（(][^）)]*[）)])")


def is_common(name: str) -> bool:
    return COMMON.fullmatch(plain(name).replace("ダンジリ", "だんじり")) is not None


def name_of(event: dict, twice: set[str]) -> tuple[str, str | None]:
    name, place = lasting_name(event["name_ja"]), event["place"]["name_ja"]
    if plain(name).startswith(plain(place)):
        return name, rest_of(name, place) if name.startswith(place) else None
    if is_common(name) or name in twice:
        return f"{place_name(place)} {name}", name
    return name, None


def rest_of(name: str, place: str) -> str | None:
    rest = LINK.sub("", name[len(place) :]).strip()
    return None if len(rest) < 2 or re.match("と(?!んど|う)", rest) else rest


def place_name(name: str) -> str:
    first, *others = re.split(r"[、,](?![^（(]*[）)])", name)
    return f"{first.removesuffix('ほか').strip()}ほか" if others else name.replace("、", "・")


def readable(event: dict, hosts: Hosts) -> str | None:
    return event.get("name_reading") if hosts.source_of(event.get("reading_source")) else None
