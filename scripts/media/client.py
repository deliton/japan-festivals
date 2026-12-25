from __future__ import annotations

import hashlib
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

AGENT = {"User-Agent": "festival-data/0.2 (cached, one request at a time)"}
CACHE = Path(os.environ.get("MEDIA_CACHE", Path.home() / ".cache" / "festival-media"))
WIKIDATA = "https://query.wikidata.org/sparql"
COMMONS = "https://commons.wikimedia.org/w/api.php"
THUMBNAILS = "https://commons.wikimedia.org/w/thumb.php"
WIKIPEDIA_JA = "https://ja.wikipedia.org/w/api.php"
PAUSE = 1.0
ATTEMPTS = 40
SERVER_ATTEMPTS = 4
LIMITED = 429
UNAVAILABLE = {502, 503, 504}
BUSY = {"maxlag", "cirrussearch-too-busy-error", "ratelimited"}
BUSY_PAUSE = 15.0


def stored(key: str) -> Path:
    digest = hashlib.sha256(key.encode()).hexdigest()
    return CACHE / digest[:2] / f"{digest}.json"


def patience(code: int) -> int:
    if code == LIMITED:
        return ATTEMPTS
    return SERVER_ATTEMPTS if code in UNAVAILABLE else 1


def wait_of(header: str | None) -> float:
    return float(header) + 1 if header and header.isdigit() else 30.0


def request_bytes(url: str, body: bytes | None = None) -> bytes:
    for attempt in range(1, ATTEMPTS + 1):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, body, AGENT), timeout=120) as answer:
                content = answer.read()
            time.sleep(PAUSE)
            return content
        except urllib.error.HTTPError as error:
            if attempt >= patience(error.code):
                raise
            time.sleep(wait_of(error.headers.get("Retry-After")))
    raise RuntimeError(url)


def request_json(url: str, body: bytes) -> bytes:
    for _ in range(ATTEMPTS):
        content = request_bytes(url, body)
        error = json.loads(content).get("error")
        if not error:
            return content
        if error.get("code") not in BUSY:
            raise RuntimeError(f"{url}: {error.get('code')}: {error.get('info')}")
        time.sleep(BUSY_PAUSE)
    raise RuntimeError(f"{url}: still busy")


def ask(url: str, fields: dict[str, object]) -> dict:
    body = urllib.parse.urlencode(sorted(fields.items()))
    path = stored(f"{url}?{body}")
    if path.exists():
        return json.loads(path.read_text("utf-8"))
    content = request_json(url, body.encode())
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(content)
    return json.loads(content)


def mediawiki(url: str, **fields: object) -> list[dict]:
    base = {"action": "query", "format": "json", "formatversion": 2, "maxlag": 5} | fields
    answers: list[dict] = []
    going: dict = {}
    while True:
        answer = ask(url, base | going)
        answers.append(answer)
        if "continue" not in answer:
            return answers
        going = answer["continue"]


def sparql(query: str) -> list[dict[str, str]]:
    answer = ask(WIKIDATA, {"query": query, "format": "json"})
    return [{name: cell["value"] for name, cell in row.items()} for row in answer["results"]["bindings"]]


def batches(items: list[str], size: int) -> list[list[str]]:
    return [items[start : start + size] for start in range(0, len(items), size)]
