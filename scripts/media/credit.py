from __future__ import annotations

import calendar
import html
import re
import urllib.parse
from datetime import date

OPEN_LICENCE = re.compile(r"^(CC0|CC BY(-SA)? \d|Public domain)", re.IGNORECASE)
ERA = re.compile(r"(昭和|平成|令和)\s*(\d+)\s*年")
ERA_STARTS = {"昭和": 1925, "平成": 1988, "令和": 2018}
YEAR = re.compile(r"(?<!\d)(1[5-9]|20)\d\d(?!\d)")
DAY = re.compile(r"\b((?:19|20)\d\d)[-:](\d\d)[-:](\d\d)\b")
DAY_IN_WORDS = re.compile(r"\b(\d{1,2}) ([A-Z][a-z]+) ((?:19|20)\d\d)\b")
MONTHS = list(calendar.month_name)
PUBLIC_DOMAIN = "https://creativecommons.org/publicdomain/mark/1.0/"
STEP = re.compile(r"/thumb/.+/(?:[a-z]+[^/]*-)?(\d+)px-[^/]*$")
NOT_A_NAME = (
    re.compile(r"\s*(?:\(\s*(?:talk|トーク)\s*\)|（投稿者本人撮影）)"),
    re.compile(r"\s+on [A-Z]\w+ Wikipedia\s*\.?$"),
    re.compile(r"\s+at (?:the )?(?:[a-z]{2}\.wikipedia|[A-Z]\w+(?:[- ]language)? Wikipedia)\s*\.?$"),
    re.compile(r"\s*/\s*cc-by[-\w.]*$", re.IGNORECASE),
    re.compile(r"^No machine-readable author provided\.\s*"),
    re.compile(r"\s*assumed\s*\(based on copyright claims\)\.?$"),
    re.compile(r"\s+\d\d:\d\d, \d{1,2} \w+ \d{4} \(\w+\)$"),
    re.compile(r"\s+\d{4}年\d{1,2}月\d{1,2}日 \(.\) \d\d:\d\d \(\w+\)$"),
    re.compile(r"\s+。$"),
    re.compile(r"^(?:by |日:\s*|I, |Photo by |Creator:|ja:利用者:|ja:|[Uu]ser:|(?:The o|O)riginal uploader was )"),
)
NOBODY = re.compile(r"(?:the poster|投稿者.*|own work|自ら撮影|不明)[.。]?", re.IGNORECASE)
ORIGINAL_UPLOAD = "original upload date"


def plain(value: str | None) -> str | None:
    text = re.sub(r"<span[^>]*display:\s*none[^>]*>.*?</span>", "", value or "", flags=re.DOTALL)
    text = html.unescape(re.sub(r"<[^>]+>", " ", text))
    return re.sub(r"\s+", " ", text).strip() or None


def author_of(value: str | None) -> str | None:
    text = plain(value) or ""
    for pattern in NOT_A_NAME:
        text = pattern.sub("", text).strip()
    named = re.fullmatch(r"the poster（(.+?)）.*", text)
    text = named[1].strip() if named else text
    return None if not text or NOBODY.fullmatch(text) else text


def year_of(value: str | None) -> int | None:
    era = ERA.search(value or "")
    if era:
        return ERA_STARTS[era[1]] + int(era[2])
    found = YEAR.search(value or "")
    return int(found[0]) if found else None


def real_day(day: str) -> str | None:
    try:
        return date.fromisoformat(day).isoformat()
    except ValueError:
        return None


def day_of(value: str | None) -> str | None:
    text = value or ""
    found = DAY.search(text)
    if found:
        return real_day("-".join(found.groups()))
    words = DAY_IN_WORDS.search(text)
    if words and words[2] in MONTHS:
        return real_day(f"{words[3]}-{MONTHS.index(words[2]):02d}-{int(words[1]):02d}")
    return None


def page_address(title: str) -> str:
    return "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_"), safe=":()_,")


def licence_address(short_name: str, address: str | None) -> str | None:
    if address:
        return re.sub(r"^http://", "https://", address)
    return PUBLIC_DOMAIN if short_name.lower().startswith("public domain") else None


def problem_of(author: str | None, licence: str, address: str | None) -> str | None:
    if not OPEN_LICENCE.match(licence):
        return "The licence is not an open one"
    if not author:
        return "The file page names no author"
    return None if address else "The licence has no address"


def served(info: dict) -> dict:
    address = info.get("thumburl", info["url"]).split("?")[0]
    step = STEP.search(address)
    if not step:
        return {"url": info["url"].split("?")[0], "width": info["width"], "height": info["height"]}
    width = int(step[1])
    return {"url": address, "width": width, "height": round(info["height"] * width / info["width"])}


def described(title: str, info: dict, author_on_page: str | None = None) -> dict:
    fields = {name: cell.get("value") for name, cell in info["extmetadata"].items()}
    author = author_on_page or author_of(fields.get("Attribution")) or author_of(fields.get("Artist"))
    licence = fields.get("LicenseShortName") or ""
    address = licence_address(licence, fields.get("LicenseUrl"))
    taken = plain(fields.get("DateTimeOriginal"))
    if taken and ORIGINAL_UPLOAD in taken:
        taken = None
    return {
        **served(info),
        "taken_year": year_of(taken),
        "taken_on": day_of(taken),
        "author": author,
        "source_name": "Wikimedia Commons",
        "page_url": page_address(title),
        "licence": licence,
        "licence_url": address,
        "note": problem_of(author, licence, address),
    }
