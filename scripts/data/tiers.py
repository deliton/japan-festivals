from __future__ import annotations

from pathlib import Path
from urllib.parse import quote

import tree

GOLD, SILVER, BRONZE, NONE = 3, 2, 1, 0
MANY_LANGUAGES = 4
LONGEST_EDITION = 14
CROWD = 30_000
BIG_CROWD = 100_000
HUGE_CROWD = 300_000
GREATEST_CROWD = 500_000
SMALL_CROWD = 10_000
WIKIPEDIA = {"source_ja": "ウィキペディア", "source_en": "Wikipedia"}


def read(folders: tuple[Path, ...]) -> dict:
    found: dict[str, dict] = {"heritage": {}, "lists": {}, "festivals": {}}
    for data in folders:
        for table, rows in tree.read_json(data / "tiers.json", {}).items():
            found[table] |= rows
    return found


def crowd(evidence: dict) -> int | None:
    visitors = evidence.get("visitors")
    if not visitors:
        return None
    return visitors["people"] * LONGEST_EDITION // max(visitors.get("days", 1), LONGEST_EDITION)


def signs(evidence: dict) -> int:
    languages = evidence.get("article", {}).get("languages", 1)
    return sum(["heritage" in evidence, "lists" in evidence, languages >= MANY_LANGUAGES])


def famous(fame: int, people: int) -> int:
    if (fame >= 2 and people > CROWD) or people >= HUGE_CROWD:
        return GOLD
    return SILVER if fame >= 2 or people >= CROWD else BRONZE


def unsung(evidence: dict, people: int | None) -> int:
    if (people or 0) >= BIG_CROWD:
        return SILVER if people >= GREATEST_CROWD else BRONZE
    is_known = "article" in evidence and (people is None or people >= SMALL_CROWD)
    return BRONZE if is_known else NONE


def chosen(evidence: dict, tier: int) -> int:
    if evidence.get("unmissable") is False:
        return min(tier, SILVER)
    return GOLD if evidence.get("unmissable") and "television" in evidence else tier


def tier_of(evidence: dict) -> int:
    fame, people = signs(evidence), crowd(evidence)
    known = famous(fame, people or 0) if fame else unsung(evidence, people)
    return chosen(evidence, max(known, SILVER if "television" in evidence else NONE))


def counted(people: int) -> str:
    tens, rest = divmod(people, 10_000)
    return f"{tens}万{rest or ''}人" if tens else f"{people}人"


def article(title: str, revision: str | None = None) -> str:
    address = f"https://ja.wikipedia.org/wiki/{quote(title.replace(' ', '_'))}"
    return f"{address}?oldid={revision}" if revision else address


def reason(criterion: str, ja: str, en: str, url: str, **source: str) -> dict:
    told = {"criterion": criterion, "counts": 1, "statement_ja": ja, "statement_en": en}
    return told | (source or WIKIPEDIA) | {"source_url": url}


def publisher(item: dict, sources: dict[str, dict]) -> dict[str, str]:
    by = item.get("by") or {lang: sources[item["source"]][f"name_{lang}"] for lang in ("ja", "en")}
    return {"source_ja": by["ja"], "source_en": by["en"]}


def heritage_reasons(evidence: dict, page: dict) -> list[dict]:
    item = evidence.get("heritage")
    if not item:
        return []
    ja = f"国の重要無形民俗文化財「{item['name']}」（{item['since']}年指定）"
    en = f"Important Intangible Folk Cultural Property of Japan since {item['since']} ({item['name']})"
    if "unesco" in item:
        ja += f"。ユネスコ無形文化遺産（{item['unesco']}年登録）"
        en += f", and on UNESCO's list since {item['unesco']}"
    return [reason("heritage", ja, en, article(page["page"], page["revision"]))]


def list_reasons(evidence: dict, lists: dict[str, dict]) -> list[dict]:
    return [
        reason(
            "list",
            f"「{lists[key]['ja']}」のひとつに数えられています",
            f"Counted among {lists[key]['en']}",
            article(lists[key]["page"], lists[key]["revision"]),
        )
        for key in evidence.get("lists", [])
    ]


def article_reasons(evidence: dict) -> list[dict]:
    item = evidence.get("article")
    if not item:
        return []
    url = article(item["title"])
    if "languages" in item:
        ja = f"{item['languages']}言語のウィキペディアに、この行事の記事があります"
        en = f"Has its own article in {item['languages']} languages of Wikipedia"
        return [reason("article", ja, en, url) | {"counts": int(item["languages"] >= MANY_LANGUAGES)}]
    if tier_of(evidence) != BRONZE or signs(evidence):
        return []
    en = "Has its own article in the Japanese Wikipedia"
    return [reason("article", "日本語版ウィキペディアに、この行事の記事があります", en, url) | {"counts": 0}]


def visitor_words(item: dict) -> tuple[str, str]:
    of = item.get("of", {"ja": "来場者", "en": ""})
    when_ja = f"{item['year']}年の" if "year" in item else "例年の"
    span_ja, span_en = "", "" if "of" not in item else f" on {of['en']}"
    if item.get("counted") == "day":
        span_ja, span_en = "1日で", " in one day" if "of" not in item else f" on {of['en']}"
    if "days" in item:
        span_ja, span_en = f"{item['days']}日間で", f" over {item['days']} days"
    noun = f"{of['ja']}の人出" if "of" in item else of["ja"]
    when_en = f"in {item['year']}" if "year" in item else "in a usual year"
    return (
        f"{when_ja}{noun}は{span_ja}約{counted(item['people'])}",
        f"About {item['people']:,} people{span_en} {when_en}",
    )


def visitor_reasons(evidence: dict, sources: dict[str, dict]) -> list[dict]:
    item = evidence.get("visitors")
    if not item:
        return []
    told = reason("visitors", *visitor_words(item), item["url"], **publisher(item, sources))
    return [told | {"counts": int(item["people"] >= CROWD)}]


def show_words(show: dict) -> tuple[str, str]:
    ja, en = show["network"]["ja"], show["network"]["en"]
    if "programme" not in show:
        return f"{ja}のニュースで紹介（{show['year']}年）", f"On the news of {en} ({show['year']})"
    return (
        f"{ja}「{show['programme']}」で全国に放送（{show['year']}年）",
        f"Shown across Japan on {en}, {show['programme']} ({show['year']})",
    )


def television_reasons(evidence: dict, sources: dict[str, dict]) -> list[dict]:
    item = evidence.get("television")
    if not item:
        return []
    shows = item["shows"]
    found = [reason("television", *show_words(show), show["url"], **publisher(show, sources)) for show in shows]
    if "since" in item:
        ja = f"{item['since']}年から毎年、全国ニュースで大きく取り上げられています"
        en = f"National news every year since {item['since']}"
        found.insert(0, reason("television", ja, en, shows[0]["url"], **publisher(shows[0], sources)))
    return found


def reasons(evidence: dict, known: dict, sources: dict[str, dict]) -> list[dict]:
    return [
        *heritage_reasons(evidence, known["heritage"]),
        *list_reasons(evidence, known["lists"]),
        *article_reasons(evidence),
        *television_reasons(evidence, sources),
        *visitor_reasons(evidence, sources),
    ]


def attach(catalog: dict, folders: tuple[Path, ...], sources: dict[str, dict]) -> None:
    known = read(folders)
    waiting = dict(known["festivals"])
    for event in catalog["events"]:
        evidence = waiting.pop(str(event["id"]), {})
        event["tier"] = tier_of(evidence)
        event["tier_reasons"] = reasons(evidence, known, sources) if event["tier"] else []
    if waiting:
        raise ValueError(f"tiers.json names unknown festivals: {sorted(waiting)[:5]}")
