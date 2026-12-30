from __future__ import annotations

import json
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from urllib.parse import urlsplit

from update.pages import PageError, Pages
from update.text import Line, lines_of

SITES_AT_ONCE = 32
MOST_SECONDS = 3000


@dataclass
class Gathered:
    pages: dict[str, list[Line] | str] = field(default_factory=dict)
    sites: int = 0
    seconds: int = 0

    def has(self, urls: list[str]) -> bool:
        return all(url in self.pages for url in urls)


def by_site(urls: list[str]) -> list[list[str]]:
    sites: dict[str, list[str]] = {}
    for url in dict.fromkeys(urls):
        sites.setdefault(urlsplit(url).netloc, []).append(url)
    return list(sites.values())


def lines_or_reason(pages: Pages, url: str, may_keep: bool) -> list[Line] | str:
    try:
        path = pages.cache / "raw" / (pages.kept(url).name)
        path.parent.mkdir(parents=True, exist_ok=True)
        if path.exists():
            kept = json.loads(path.read_text())
            if "error" in kept:
                return kept["error"]
            return lines_of(kept["html"])
        try:
            html = pages.read(url, may_keep)
        except PageError as error:
            path.write_text(json.dumps({"error": str(error)}))
            raise
        path.write_text(json.dumps({"html": html}, ensure_ascii=False))
        return lines_of(html)
    except PageError as error:
        return str(error)
    except (ValueError, ArithmeticError, RecursionError):
        return "odd_page"


def read_site(pages: Pages, urls: list[str], may_keep: set[str], end: float) -> dict[str, list[Line] | str]:
    found = {}
    for url in urls:
        if pages.clock() >= end:
            break
        found[url] = lines_or_reason(pages, url, url in may_keep)
    return found


def gather(pages: Pages, urls: list[str], may_keep: set[str], seconds: int = MOST_SECONDS) -> Gathered:
    start, sites = pages.clock(), by_site(urls)
    end, result = start + seconds, Gathered(sites=len(sites))
    with ThreadPoolExecutor(SITES_AT_ONCE) as workers:
        for found in workers.map(lambda site: read_site(pages, site, may_keep, end), sites):
            result.pages |= found
    result.seconds = round(pages.clock() - start)
    return result
