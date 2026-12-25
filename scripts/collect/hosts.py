from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlsplit

SETTINGS = Path(__file__).with_name("hosts.json")
UNLISTED = "other"


def under(host: str, domain: str) -> bool:
    return f".{host}".endswith(f".{domain}")


@dataclass(frozen=True)
class Hosts:
    sources: dict[str, dict]
    skip: tuple[str, ...]
    front_page_only: tuple[str, ...]

    @classmethod
    def load(cls, sources: dict[str, dict], settings: Path = SETTINGS) -> Hosts:
        rules = json.loads(settings.read_text("utf-8"))
        return cls(sources, tuple(rules["skip"]), tuple(rules["front_page_only"]))

    def owner_of(self, host: str) -> str:
        matching = [name for name, row in self.sources.items() if row["match"] and under(host, row["match"])]
        return max(matching, key=lambda name: len(self.sources[name]["match"]), default=UNLISTED)

    def source_of(self, url: str | None) -> str | None:
        parts = urlsplit(url or "")
        host = (parts.hostname or "").lower()
        if parts.scheme not in ("http", "https") or "." not in host:
            return None
        if any(under(host, domain) for domain in self.skip):
            return None
        name = self.owner_of(host)
        return None if self.sources[name].get("use") == "not_allowed" else name

    def is_official(self, url: str | None) -> bool:
        name = self.source_of(url)
        return name is not None and self.sources[name].get("official") is True

    def link_of(self, url: str) -> str:
        parts = urlsplit(url)
        front = (parts.hostname or "") in self.front_page_only
        return f"{parts.scheme}://{parts.netloc}/" if front else url.strip().replace(" ", "%20")
