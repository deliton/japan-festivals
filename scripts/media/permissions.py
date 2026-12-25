from __future__ import annotations

import argparse
import re
from datetime import date

from region import ROOT, read

REGISTER = ROOT / "docs" / "permissions.json"
PAGE = ROOT / "docs" / "permissions.md"
SOURCES = ROOT / "data" / "sources.json"

STATES = {
    "not_contacted": "Not contacted",
    "asked": "Asked",
    "granted": "Granted",
    "refused": "Refused",
    "not_needed": "No request needed",
}
ANSWERS = ("asked", "granted", "refused")
SHOWN = {
    "nothing": "Nothing.",
    "facts": "Only the name, the date and the place of a festival, with a link to the page, as each one enters the catalogue.",
    "text": "Facts from its pages, with the credit its licence asks for. No photo.",
}
KEYS = (
    "name_ja",
    "name_en",
    "group",
    "reason",
    "sources",
    "want",
    "examples",
    "why",
    "rule_url",
    "read_on",
    "ask",
    "ask_url",
    "shown",
    "festivals",
    "state",
    "state_on",
)


def ordered(register: dict) -> list[dict]:
    groups = list(register["groups"])
    return sorted(register["owners"], key=lambda row: groups.index(row["group"]))


def address_errors(owner: dict) -> list[str]:
    links = [owner["rule_url"], owner["ask_url"], *(row["url"] for row in owner["examples"])]
    return [f"{owner['name_en']}: {link} is not a web address" for link in links if link and not is_address(link)]


def is_address(link: str) -> bool:
    return re.fullmatch(r"https?://[^\s()<>|]+", link) is not None


def owner_errors(owner: dict, groups: dict) -> list[str]:
    name = owner.get("name_en", "an owner without a name")
    missing = [f"{name}: {key} is missing" for key in KEYS if key not in owner]
    if missing:
        return missing
    checks = {
        f"{name}: unknown group {owner['group']}": owner["group"] in groups,
        f"{name}: unknown state {owner['state']}": owner["state"] in STATES,
        f"{name}: unknown value of shown {owner['shown']}": owner["shown"] in SHOWN,
        f"{name}: a rule that was read needs its page": owner["read_on"] is None or bool(owner["rule_url"]),
        f"{name}: the state needs its day": owner["state"] not in ANSWERS or bool(owner["state_on"]),
    }
    return [message for message, is_right in checks.items() if not is_right] + address_errors(owner)


def source_errors(register: dict, sources: dict) -> list[str]:
    named = {name for owner in register["owners"] for name in owner["sources"]}
    closed = {name for name, source in sources.items() if source["use"] != "open" and name != "other"}
    unknown = [f"{name} is not in data/sources.json" for name in sorted(named - set(sources))]
    return unknown + [f"{name} of data/sources.json has no owner here" for name in sorted(closed - named)]


def errors(register: dict, sources: dict) -> list[str]:
    found = [error for owner in register["owners"] for error in owner_errors(owner, register["groups"])]
    return found or source_errors(register, sources)


def day(text: str) -> str:
    value = date.fromisoformat(text)
    return f"{value.day} {value:%B %Y}"


def link(words: str, address: str | None) -> str:
    return f"[{words}]({address})" if address else words


def state_of(owner: dict) -> str:
    words = STATES[owner["state"]]
    return f"{words} on {day(owner['state_on'])}" if owner["state_on"] else words


def table(owners: list[dict]) -> list[str]:
    rows = ["| | Owner | Why | Festivals | State |", "| --- | --- | --- | --- | --- |"]
    for number, owner in enumerate(owners, 1):
        count = "not counted" if owner["festivals"] is None else owner["festivals"]
        who = f"{owner['name_ja']} · {owner['name_en']}"
        rows.append(f"| {number} | {who} | {owner['reason']} | {count} | {state_of(owner)} |")
    return rows


def why(owner: dict) -> str:
    if owner["read_on"] is None:
        return owner["why"]
    return f"{owner['why']} ({link('its rule', owner['rule_url'])}, read on {day(owner['read_on'])})"


def entry(number: int, owner: dict) -> list[str]:
    examples = ", ".join(link(row["name"], row["url"]) for row in owner["examples"])
    asking = f"{owner['ask']} ({link('page', owner['ask_url'])})" if owner["ask_url"] else owner["ask"]
    rows = [
        f"#### {number}. {owner['name_ja']} · {owner['name_en']}",
        "",
        f"- **What we would like:** {owner['want']}",
        f"- **Pages:** {examples}" if examples else None,
        f"- **Why not now:** {why(owner)}",
        f"- **Where to ask:** {asking}",
        f"- **Shown from them today:** {SHOWN[owner['shown']]}",
        f"- **State:** {state_of(owner)}",
        "",
    ]
    return [row for row in rows if row is not None]


def page(register: dict) -> str:
    owners = ordered(register)
    lines = ["# Permissions to ask for", "", *register["introduction"], ""]
    for group, words in register["groups"].items():
        rows = [(number, owner) for number, owner in enumerate(owners, 1) if owner["group"] == group]
        lines += [f"### {words['title']}", "", words["note"], ""]
        lines += [line for number, owner in rows for line in entry(number, owner)]
    at_a_glance = ["## At a glance", "", *table(owners), "", "## Owner by owner", ""]
    head = 3 + len(register["introduction"])
    return "\n".join([*lines[:head], *at_a_glance, *lines[head:]]).rstrip() + "\n"


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    options = parser.parse_args()
    register = read(REGISTER)
    found = errors(register, read(SOURCES))
    if not found and options.check and PAGE.read_text("utf-8") != page(register):
        found = [f"{PAGE.name} is not what permissions.json says, run scripts/media/permissions.py"]
    if found:
        raise SystemExit("\n".join(found))
    if not options.check:
        PAGE.write_text(page(register), "utf-8")


if __name__ == "__main__":
    main()
