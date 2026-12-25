from __future__ import annotations

import argparse
import re
from collections import Counter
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
RULES = {"granted": "The rule before the permission", "not_needed": "What its rule allows"}
SHOWN = {
    "nothing": "Nothing.",
    "facts": "The name, the date and the place of a festival, with a link to the page.",
    "text": "Facts from its pages, with the credit its licence asks for. No photo.",
    "photos": "Photos, with the credit the owner asks for.",
}
ALLOWED = {"open": tuple(SHOWN), "facts_only": ("nothing", "facts"), "not_allowed": ("nothing",)}
TEXTS = ("name_ja", "name_en", "reason", "want", "why", "ask")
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
    return [f"{link} is not a web address" for link in links if link and not is_address(link)]


def is_address(link: str) -> bool:
    return re.fullmatch(r"https?://[^\s()<>|]+", link) is not None


def is_day(text: str) -> bool:
    try:
        return date.fromisoformat(text).isoformat() == text
    except ValueError:
        return False


def text_errors(owner: dict) -> list[str]:
    names = [f"the example {row['name']}" for row in owner["examples"] if not is_clean(row["name"])]
    return [f"{key} is empty or holds | or @" for key in TEXTS if not is_clean(owner[key])] + names


def is_clean(text: str) -> bool:
    return bool(text.strip()) and not re.search(r"[|@\n]", text)


def value_errors(owner: dict, groups: dict) -> list[str]:
    count = owner["festivals"]
    checks = {
        f"unknown group {owner['group']}": owner["group"] in groups,
        f"unknown state {owner['state']}": owner["state"] in STATES,
        f"unknown value of shown {owner['shown']}": owner["shown"] in SHOWN,
        f"{count} is not a count of festivals": count is None or (type(count) is int and count >= 0),
        "a rule that was read needs its page": owner["read_on"] is None or bool(owner["rule_url"]),
    }
    return [message for message, is_right in checks.items() if not is_right]


def day_errors(owner: dict) -> list[str]:
    wrong = [f"{key} is not a day" for key in ("read_on", "state_on") if owner[key] and not is_day(owner[key])]
    if (owner["state"] in ANSWERS) != bool(owner["state_on"]):
        wrong.append("asked, granted and refused need their day, and the other states have none")
    return wrong


def owner_errors(owner: dict, groups: dict) -> list[str]:
    found = [f"{key} is missing" for key in KEYS if key not in owner]
    if not found:
        found = [*text_errors(owner), *value_errors(owner, groups), *day_errors(owner), *address_errors(owner)]
    return [f"{owner.get('name_en', 'an owner without a name')}: {error}" for error in found]


def repeated(values: list[str]) -> list[str]:
    return sorted(value for value, times in Counter(values).items() if times > 1)


def source_errors(register: dict, sources: dict) -> list[str]:
    named = [name for owner in register["owners"] for name in owner["sources"]]
    closed = {name for name, source in sources.items() if source["use"] != "open" and name != "other"}
    names = [owner["name_ja"] for owner in register["owners"]]
    return [
        *(f"{name} is not in data/sources.json" for name in sorted(set(named) - set(sources))),
        *(f"{name} of data/sources.json has no owner here" for name in sorted(closed - set(named))),
        *(f"{name} is here more than once" for name in [*repeated(named), *repeated(names)]),
    ]


def allowed(source: dict) -> tuple[str, ...]:
    return (*ALLOWED[source["use"]], "photos") if source.get("photos") else ALLOWED[source["use"]]


def use_errors(register: dict, sources: dict) -> list[str]:
    return [
        f"{owner['name_en']}: {name} is {sources[name]['use']}, so shown cannot be {owner['shown']}"
        for owner in register["owners"]
        for name in owner["sources"]
        if name in sources and owner["state"] != "granted" and owner["shown"] not in allowed(sources[name])
    ]


def errors(register: dict, sources: dict) -> list[str]:
    found = [error for owner in register["owners"] for error in owner_errors(owner, register["groups"])]
    return found or [*source_errors(register, sources), *use_errors(register, sources)]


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
    return f"{owner['why']} ({link('page read', owner['rule_url'])} on {day(owner['read_on'])})"


def entry(number: int, owner: dict) -> list[str]:
    examples = ", ".join(link(row["name"], row["url"]) for row in owner["examples"])
    asking = f"{owner['ask']} ({link('page', owner['ask_url'])})" if owner["ask_url"] else owner["ask"]
    rows = [
        f"#### {number}. {owner['name_ja']} · {owner['name_en']}",
        "",
        f"- **What we would like:** {owner['want']}",
        f"- **Pages:** {examples}" if examples else None,
        f"- **{RULES.get(owner['state'], 'Why not now')}:** {why(owner)}",
        f"- **Where to ask:** {asking}",
        f"- **What we show:** {SHOWN[owner['shown']]}",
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
