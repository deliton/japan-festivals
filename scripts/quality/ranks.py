import json
from pathlib import Path

from sources import NO_SITE, link_errors

EVIDENCE = ("heritage", "lists", "article", "visitors", "television")


def page_errors(page: dict, sources: dict[str, dict]) -> list[str]:
    nameless = page.get("source") == NO_SITE and not page.get("by")
    found = ["a page of a site not listed in data/sources.json has no name"] if nameless else []
    return found + link_errors(page, sources)


def evidence_errors(evidence: dict, lists: dict, sources: dict[str, dict]) -> list[str]:
    shows = evidence.get("television", {}).get("shows", [])
    pages = [*shows, *filter(None, [evidence.get("visitors")])]
    checks = {
        "nothing says why it has a rank": any(evidence.get(key) for key in EVIDENCE),
        "a list that is not described": set(evidence.get("lists", [])) <= set(lists),
        "unmissable without national television": evidence.get("unmissable") is not True or shows,
        "television without a programme or a news report": "television" not in evidence or shows,
    }
    found = [error for error, is_right in checks.items() if not is_right]
    return found + [error for page in pages for error in page_errors(page, sources)]


def rank_errors(ranks: dict, known: set[int], sources: dict[str, dict]) -> list[str]:
    errors = []
    for number, evidence in ranks.get("festivals", {}).items():
        found = evidence_errors(evidence, ranks.get("lists", {}), sources)
        found += [] if int(number) in known else ["no such festival"]
        errors += [f"rank of {number}: {error}" for error in dict.fromkeys(found)]
    return errors


def read_ranks(data: Path) -> dict:
    path = data / "tiers.json"
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
