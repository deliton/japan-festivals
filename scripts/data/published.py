from __future__ import annotations

import gzip
import hashlib
import json
from collections.abc import Callable
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urljoin
from urllib.request import Request, urlopen

import delta
from build_db import content_hash

TIMEOUT = 60
AGENT = "japan-festivals-build"
NOT_FOUND = 404


def fetch(address: str) -> bytes | None:
    if not address.startswith(("https://", "http://127.0.0.1:")):
        raise ValueError(f"{address} is not an https address")
    try:
        with urlopen(Request(address, headers={"User-Agent": AGENT}), timeout=TIMEOUT) as answer:
            return answer.read()
    except HTTPError as error:
        if error.code == NOT_FOUND:
            return None
        raise


def checked(content: bytes | None, info: dict) -> bytes:
    if content is None or hashlib.sha256(content).hexdigest() != info["sha256"]:
        raise ValueError(f"the published file {info['file']} is missing or damaged")
    return content


def earlier_deltas(manifest: dict, files_at: str, folder: Path, read: Callable[[str], bytes | None]) -> list[Path]:
    paths = []
    for info in manifest["deltas"]:
        path = folder / Path(info["file"]).name
        path.write_bytes(checked(read(urljoin(files_at, info["file"])), info))
        paths.append(path)
    return paths


def deltas_since(
    site: str, fresh: Path, schema_version: int, folder: Path, read: Callable[[str], bytes | None] = fetch
) -> list[Path]:
    manifest_at = f"{site.rstrip('/')}/data/manifest.json"
    content = read(manifest_at)
    manifest = json.loads(content) if content else {}
    if (manifest.get("format"), manifest.get("schema_version")) != (delta.FORMAT, schema_version):
        return []
    files_at = urljoin(manifest_at, manifest["base_url"])
    kept = earlier_deltas(manifest, files_at, folder, read)
    before = folder / "published.sqlite"
    before.write_bytes(gzip.decompress(checked(read(urljoin(files_at, manifest["full"]["file"])), manifest["full"])))
    with delta.open_read(before) as old, delta.open_read(fresh) as new:
        if content_hash(old) != manifest["content_sha256"]:
            raise ValueError("the published database does not match its manifest")
        if delta.definition(old) != delta.definition(new):
            return []
    newest = delta.write_delta(before, fresh, folder)
    return [newest, *kept] if newest else kept
