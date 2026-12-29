from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from changed import changed_paths

ROOT = Path(__file__).resolve().parents[2]
SITE = "https://yoibi.jp"
ENDPOINT = "https://api.indexnow.org/indexnow"
MOST = 10_000
TAKEN = {200, 202}
SECONDS = 60
REASON = 500
ADDRESS = re.compile(r"<loc>([^<]+)</loc>")


def key_of(root: Path = ROOT) -> str:
    [found] = [path for path in (root / "public").glob("*.txt") if re.fullmatch(r"[0-9a-f]{32}", path.stem)]
    if found.read_text(encoding="utf-8") != found.stem:
        raise ValueError(f"{found.name} does not hold its own name")
    return found.stem


def get(address: str) -> tuple[str, str]:
    with urlopen(address, timeout=SECONDS) as answer:
        return answer.read().decode(), answer.headers.get("X-Robots-Tag") or ""


def why_closed(site: str, key: str) -> str | None:
    try:
        held, _ = get(f"{site}/{key}.txt")
        _, robots = get(f"{site}/ja")
    except (HTTPError, URLError, TimeoutError) as error:
        return f"{site} does not answer: {error}"
    if held.strip() != key:
        return f"{site} does not show the key"
    return f"{site} asks to stay out of search engines" if "noindex" in robots else None


def every_address(site: str) -> list[str]:
    parts = ADDRESS.findall(get(f"{site}/sitemap-index.xml")[0])
    return [address for part in parts for address in ADDRESS.findall(get(part)[0])]


def git(*words: str) -> str:
    return subprocess.run(["git", *words], cwd=ROOT, check=True, capture_output=True, text=True).stdout.strip()


def addresses_since(moment: str, site: str) -> list[str]:
    before = git("rev-list", "-1", "--first-parent", f"--before={moment}", "HEAD")
    if not before:
        raise ValueError(f"this copy of the repository has no commit before {moment}")
    if not git("diff", "--name-only", before, "HEAD", "--", "data", "scripts/data"):
        return []
    with tempfile.TemporaryDirectory() as folder:
        old = Path(folder) / "old"
        git("worktree", "add", "--detach", str(old), before)
        try:
            for root in (old, ROOT):
                subprocess.run([sys.executable, str(root / "scripts/data/build.py")], cwd=root, check=True)
            found = changed_paths(old / "db/yoibi.sqlite", ROOT / "db/yoibi.sqlite")
        finally:
            git("worktree", "remove", "--force", str(old))
    return [f"{site}{path}" for path in found]


def send(site: str, key: str, addresses: list[str]) -> tuple[int, str]:
    body = {
        "host": urlsplit(site).netloc,
        "key": key,
        "keyLocation": f"{site}/{key}.txt",
        "urlList": addresses,
    }
    headers = {"Content-Type": "application/json; charset=utf-8"}
    try:
        with urlopen(Request(ENDPOINT, json.dumps(body).encode(), headers), timeout=SECONDS) as answer:
            return answer.status, ""
    except HTTPError as error:
        return error.code, error.read(REASON).decode(errors="replace")


def deliver(site: str, key: str, addresses: list[str]) -> bool:
    for start in range(0, len(addresses), MOST):
        some = addresses[start : start + MOST]
        status, reason = send(site, key, some)
        print(f"{len(some)} addresses sent, answer {status} {reason}".rstrip())
        if status not in TAKEN:
            return False
    return True


def main() -> int:
    parser = argparse.ArgumentParser()
    wanted = parser.add_mutually_exclusive_group(required=True)
    wanted.add_argument("--everything", action="store_true", help="every address of the sitemap")
    wanted.add_argument("--since", metavar="MOMENT", help="only the festivals changed since then, such as '1 day ago'")
    parser.add_argument("--dry-run", action="store_true", help="count the addresses and send nothing")
    options = parser.parse_args()
    key = key_of()
    if not options.dry_run and (reason := why_closed(SITE, key)):
        print(f"Nothing sent: {reason}")
        return 0
    addresses = addresses_since(options.since, SITE) if options.since else every_address(SITE)
    print(f"{len(addresses)} addresses to send")
    return 0 if options.dry_run or deliver(SITE, key, addresses) else 1


if __name__ == "__main__":
    sys.exit(main())
