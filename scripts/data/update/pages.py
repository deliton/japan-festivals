from __future__ import annotations

import hashlib
import json
import re
import time
from collections.abc import Callable
from dataclasses import dataclass, field
from email.message import Message
from http.client import HTTPException
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from urllib.robotparser import RobotFileParser

AGENT = "japan-festivals-dates"
TIMEOUT = 20
ADDRESS = "%/:=&?~#+!$,;'@()*[]"
PAUSE = 1.0
LONGEST_PAUSE = 10.0
MOST_BYTES = 3_000_000
NOT_MODIFIED = 304
GONE = {404, 410}
OTHER_FILES = (".pdf", ".jpg", ".jpeg", ".png", ".doc", ".docx", ".xls", ".xlsx")
HTML = {"text/html", "application/xhtml+xml"}
ALIASES = {"x-sjis": "cp932", "shift_jis": "cp932", "windows-31j": "cp932", "x-euc-jp": "euc_jp"}
CHARSET = re.compile(rb"<meta[^>]+charset=[\"']?([\w-]+)", re.IGNORECASE)


class PageError(Exception):
    pass


class SameHost(HTTPRedirectHandler):
    def redirect_request(self, req, *answer):
        old, new = urlsplit(req.full_url), urlsplit(answer[-1])
        if (new.scheme, new.netloc) != (old.scheme, old.netloc):
            raise PageError("moved")
        return super().redirect_request(req, *answer)


def html_of(content: bytes, headers: Message) -> str:
    if headers.get_content_type() not in HTML:
        raise PageError("not_a_page")
    named = CHARSET.search(content[:2048])
    charset = headers.get_content_charset() or (named[1].decode("ascii", "replace") if named else "utf-8")
    try:
        return content.decode(ALIASES.get(charset.lower(), charset), errors="replace")
    except (LookupError, UnicodeError):
        raise PageError("unknown_charset") from None


@dataclass
class Pages:
    cache: Path
    schemes: tuple[str, ...] = ("https",)
    pause: float = PAUSE
    clock: Callable[[], float] = time.monotonic
    sleep: Callable[[float], None] = time.sleep
    robots: dict[str, RobotFileParser | None] = field(default_factory=dict)
    last: dict[str, float] = field(default_factory=dict)
    pauses: dict[str, float] = field(default_factory=dict)

    def __post_init__(self):
        self.opener = build_opener(SameHost())
        self.cache.mkdir(parents=True, exist_ok=True)

    def ask(self, url: str, extra: dict[str, str] | None = None) -> tuple[bytes, Message]:
        host = urlsplit(url).netloc
        pause = self.pauses.get(host, self.pause)
        wait = self.last.get(host, -pause) + pause - self.clock()
        if wait > 0:
            self.sleep(wait)
        self.last[host] = self.clock()
        request = Request(
            quote(url, safe=ADDRESS), headers={"User-Agent": AGENT, "Accept-Language": "ja"} | (extra or {})
        )
        with self.opener.open(request, timeout=TIMEOUT) as answer:
            content = answer.read(MOST_BYTES + 1)
            if len(content) > MOST_BYTES:
                raise PageError("too_large")
            return content, answer.headers

    def ask_again(self, url: str) -> tuple[bytes, Message]:
        try:
            return self.ask(url)
        except (URLError, OSError, HTTPException) as error:
            if isinstance(error, HTTPError) and error.code in GONE:
                raise
            return self.ask(url)

    def rules_of(self, url: str) -> RobotFileParser | None:
        site = "{0.scheme}://{0.netloc}".format(urlsplit(url))
        if site not in self.robots:
            parser = RobotFileParser()
            try:
                content, _ = self.ask_again(f"{site}/robots.txt")
                parser.parse(content.decode("utf-8", errors="replace").splitlines())
                asked = float(parser.crawl_delay(AGENT) or 0)
                self.pauses[urlsplit(url).netloc] = max(self.pause, min(asked, LONGEST_PAUSE))
            except HTTPError as error:
                parser = self.robots_after(error, parser)
            except (URLError, OSError, HTTPException, UnicodeError, PageError):
                parser = None
            self.robots[site] = parser
        return self.robots[site]

    def robots_after(self, error: HTTPError, parser: RobotFileParser) -> RobotFileParser | None:
        if error.code not in GONE:
            return None
        parser.parse([])
        return parser

    def kept(self, url: str) -> Path:
        return self.cache / f"{hashlib.sha256(url.encode()).hexdigest()[:32]}.json"

    def fetch(self, url: str, may_keep: bool) -> str:
        path = self.kept(url)
        if not may_keep:
            path.unlink(missing_ok=True)
        known = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
        validators = {"If-None-Match": known.get("etag"), "If-Modified-Since": known.get("modified")}
        try:
            content, headers = self.ask(url, {name: value for name, value in validators.items() if value})
        except HTTPError as error:
            if error.code == NOT_MODIFIED and "html" in known:
                return known["html"]
            raise PageError(f"http_{error.code}") from None
        html = html_of(content, headers)
        if not may_keep:
            return html
        kept = {"url": url, "etag": headers.get("ETag"), "modified": headers.get("Last-Modified"), "html": html}
        path.write_text(json.dumps(kept, ensure_ascii=False), encoding="utf-8")
        return html

    def read(self, url: str, may_keep: bool = False) -> str:
        if urlsplit(url).scheme not in self.schemes:
            raise PageError("not_https")
        if urlsplit(url).path.lower().endswith(OTHER_FILES):
            raise PageError("not_a_page")
        rules = self.rules_of(url)
        if rules is None:
            raise PageError("robots_unreadable")
        if not rules.can_fetch(AGENT, url):
            raise PageError("robots")
        try:
            return self.fetch(url, may_keep)
        except UnicodeError:
            raise PageError("odd_address") from None
        except (URLError, OSError, HTTPException):
            raise PageError("unreachable") from None
