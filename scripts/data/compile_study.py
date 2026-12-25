from __future__ import annotations

import argparse
import json
import re
from collections import Counter
from datetime import date
from pathlib import Path

import rules
from editions import ROOT, edition
from geocode import Geocoder
from motifs import motif_of

CHECKED_ON = "2026-12-25"
YEAR = 2027
STATES = {
    "confirmado": "confirmed",
    "regra": "expected",
    "previsto": "expected",
    "incerto": "uncertain",
    "cadastro": "uncertain",
    "semdata": "month_only",
}
MONTHS = {"agosto": 8, "outubro": 10}
CATEGORIES = {
    "santuário": "shrine", "templo": "temple", "comunidade": "community", "grande": "city", "fogos": "fireworks",
}
SHRINE_NAME = re.compile(r"(神社|宮|寺|社)(（.*?）)?$")
DATE = re.compile(r"\b(\d{1,2})/(\d{1,2})/(\d{4})\b")


def registry_key(entry: dict) -> str | None:
    for _, url in entry["x"]:
        found = re.search(r"hyogo-jinjacho\.com/data/(\d+)\.html", url)
        if found:
            return f"hyogo:{found[1]}"
    return None


def lookup(table: dict, entry: dict):
    return table.get(f"{entry['n']}|{entry['w']}", table.get(entry["n"]))


def derived_code(entry: dict) -> str:
    kind = entry["r"]
    if kind == "só o mês":
        return f"M:{entry['m']}" if entry["m"] else ""
    if kind == "sem regra":
        return ""
    start, end = date.fromisoformat(entry["s"]), date.fromisoformat(entry["e"])
    length = (end - start).days + 1
    nth = (start.day - 1) // 7 + 1
    if kind == "mesmo dia todo ano":
        return f"F:{start.month}:{start.day}:{length}"
    if kind == "enésimo domingo":
        return f"S:{start.month}:{nth}"
    if kind == "enésimo sábado":
        return f"SAT:{start.month}:{nth}"
    if kind == "enésima segunda":
        return f"MON:{start.month}:{nth}"
    if kind == "enésimo fim de semana":
        return f"W:{end.month}:{(end.day - 1) // 7 + 1}"
    if kind == "fim de semana do Dia do Esporte":
        holiday = rules.sports_day(start.year)
        return f"SD:{(start - holiday).days}:{(end - holiday).days}"
    if kind.startswith("calendário antigo"):
        return f"UMA:{start.month}"
    if kind.startswith("véspera"):
        return "SETSU"
    raise ValueError(f"{entry['n']}: {kind} needs an override")


def rule_code(entry: dict, overrides: dict) -> str:
    return lookup(overrides["rules"], entry) or derived_code(entry)


def basis_of(entry: dict, overrides: dict) -> str:
    urls = " ".join(url for _, url in entry["x"])
    if entry["t"] == "confirmado":
        return "announcement"
    if entry["t"] == "semdata":
        return "last_known_date" if entry["l"] else "none"
    if entry["t"] == "cadastro":
        return "registry"
    if entry["t"] in ("previsto", "incerto"):
        return "past_dates"
    given = lookup(overrides["basis"], entry)
    if given:
        return given
    if "iwanee" in urls:
        return "independent_list"
    if "nagatajinja.jp" in urls:
        return "shrine"
    if "city.kobe.lg.jp" in urls:
        return "ward_office"
    raise ValueError(f"{entry['n']}: no basis")


def stability_of(entry: dict) -> str:
    note = entry["o"]
    if entry["t"] == "confirmado":
        return "announced"
    if entry["t"] in ("incerto", "semdata"):
        return "unstable"
    if note.startswith("Um ano só"):
        return "single_year"
    if entry["t"] == "previsto" and "Sem notícia" not in note:
        return "matched_recent_year"
    if "ateu" in note or entry["n"].startswith("舞子六神社"):
        return "matched_recent_year"
    return "unchecked"


def past_days(entry: dict, rule: rules.Rule | None, overrides: dict) -> list[str]:
    found = set(overrides["past_days"].get(entry["n"], []))
    if entry["l"]:
        found.add(entry["l"])
    if "atualizada em" not in entry["o"]:
        found |= {f"{y}-{int(m):02}-{int(d):02}" for d, m, y in DATE.findall(entry["o"])}
    return sorted(found)


def alternative(entry: dict) -> tuple[str, str] | None:
    text = entry.get("a")
    if not text:
        return None
    month = next(number for name, number in MONTHS.items() if name in text)
    days = [int(day) for day in re.findall(r"\d+", text)]
    return f"{YEAR}-{month:02}-{days[0]:02}", f"{YEAR}-{month:02}-{days[-1]:02}"


def split_name(name: str) -> tuple[str, str | None, str | None]:
    note = re.search(r"\s*\(([^)]*)\)$", name)
    highlight = note[1] if note else None
    clean = name[: note.start()] if note else name
    head, _, tail = clean.partition(" ")
    if tail and SHRINE_NAME.search(head):
        return clean, tail, highlight
    return clean, None, highlight


def place_key(entry: dict, clean: str, overrides: dict) -> tuple[str, str, str]:
    given = overrides["place_of"].get(entry["n"])
    registry = given or registry_key(entry)
    head = clean.partition(" ")[0]
    if registry:
        return registry, overrides["place_names"].get(registry, head), "shrine"
    if SHRINE_NAME.search(head):
        kind = "temple" if head.endswith("寺") else "shrine"
        return f"{entry['c']}{entry['w']}:{head}:{entry['p']}", head, kind
    return f"{entry['c']}{entry['w']}:{entry['p']}", entry["p"], "venue"


class Ledger:
    def __init__(self, path: Path):
        self.path = path
        self.ids = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {"place": {}, "event": {}}

    def number(self, table: str, key: str) -> int:
        known = self.ids[table]
        return known.setdefault(key, max(known.values(), default=1000) + 1)

    def save(self) -> None:
        self.path.write_text(json.dumps(self.ids, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def source_of(url: str, sources: dict) -> str:
    return next(key for key, value in sources.items() if value["match"] in url)


def city_name(entry: dict) -> str:
    return "明石市" if entry["c"] == "Akashi" else f"神戸市{entry['w']}"


def compile_study(root: Path) -> dict:
    shared, private = edition("open", root).data, edition("full", root).data
    read = lambda path: json.loads(path.read_text(encoding="utf-8"))
    entries, overrides = read(private / "study" / "calendar-2027.json"), read(private / "overrides.json")
    sources, titles = read(shared / "sources.json"), read(shared / "titles_en.json")
    geocoder, ledger = Geocoder(shared / "geo"), Ledger(private / "ids.json")
    places: dict[int, dict] = {}
    events: dict[int, dict] = {}
    for entry in entries:
        clean, title, highlight = split_name(entry["n"])
        key, place_name, kind = place_key(entry, clean, overrides)
        place_id = ledger.number("place", key)
        if place_id not in places:
            places[place_id] = make_place(place_id, key, place_name, kind, entry, geocoder)
        code = rule_code(entry, overrides)
        rule = rules.parse(code)
        title = overrides["titles"].get(f"{entry['n']}|{entry['m']}", title)
        event_key = f"{key}|{clean}|{'' if title else code}"
        event_id = ledger.number("event", event_key if title is None else f"{key}|{clean}|{title}")
        event = events.get(event_id)
        if event is None:
            event = make_event(event_id, place_id, entry, clean, title, highlight, code, overrides, titles, sources)
            events[event_id] = event
        event["occurrences"].append(make_occurrence(entry, rule))
        add_past(event, past_days(entry, rule, overrides), overrides, entry)
    refine(places, geocoder)
    for event in events.values():
        event["motif"] = motif_of(event)
    ledger.save()
    return {"places": list(places.values()), "events": list(events.values())}


def make_place(place_id, key, name, kind, entry, geocoder) -> dict:
    city = city_name(entry)
    found = geocoder.locate(city, entry["p"])
    return {
        "id": place_id,
        "registry": key.split(":", 1)[1] if key.startswith("hyogo:") else None,
        "name_ja": name,
        "name_reading": None,
        "name_en": None,
        "kind": kind,
        "municipality": geocoder.cities[city]["city_code"],
        "address_ja": entry["p"],
        "town_ja": found.town_ja if found else None,
        "town_en": found.town_romaji.title() if found and found.town_romaji else None,
        "lat": found.lat if found else None,
        "lon": found.lon if found else None,
        "precision": found.precision if found else "unknown",
        "position_source": found.source if found else None,
        "wikidata": None,
    }


def refine(places: dict[int, dict], geocoder: Geocoder) -> None:
    for place_id, item in geocoder.shrines_for(list(places.values())).items():
        places[place_id] |= {
            "name_reading": item["kana"], "name_en": re.sub(r"\s*\(.*\)$", "", item["en"]) if item["en"] else None, "lat": item["lat"], "lon": item["lon"],
            "precision": "point", "position_source": "wikidata", "wikidata": item["qid"],
        }


def make_event(event_id, place_id, entry, clean, title, highlight, code, overrides, titles, sources) -> dict:
    rule = rules.parse(code)
    fireworks = entry["k"] == "fogos"
    return {
        "id": event_id,
        "place": place_id,
        "name_ja": clean if not title or title in clean else f"{clean} {title}",
        "title_ja": title,
        "title_en": titles.get(title) if title else None,
        "name_en": overrides["names_en"].get(entry["n"]),
        "highlight_ja": highlight,
        "type": "fireworks" if fireworks else "matsuri",
        "has_fireworks": fireworks or highlight == "花火",
        "category": CATEGORIES[entry["k"]],
        "scale": "regional" if entry["n"] in overrides["regional"] else "neighbourhood",
        "rule": code or None,
        "every_years": lookup(overrides["every_years"], entry) or 1,
        "basis": basis_of(entry, overrides),
        "stability": stability_of(entry),
        "occurrences": [],
        "past": [],
        "sources": [
            {"source": source_of(url, sources), "url": url, "checked_on": CHECKED_ON} for _, url in entry["x"]
        ],
    }


def make_occurrence(entry: dict, rule: rules.Rule | None) -> dict:
    dated = bool(entry["s"])
    if dated and rule and rule.kind != "month_only":
        computed = rules.dates_of(rule, YEAR)
        expected = (date.fromisoformat(entry["s"]), date.fromisoformat(entry["e"]))
        if computed != expected:
            raise ValueError(f"{entry['n']}: rule gives {computed}, the study has {expected}")
    other = alternative(entry)
    return {
        "year": YEAR,
        "start": entry["s"] or None,
        "end": entry["e"] or None,
        "month": entry["m"] or (rule.month if rule else None),
        "state": STATES[entry["t"]] if dated else "month_only",
        "alternative_start": other[0] if other else None,
        "alternative_end": other[1] if other else None,
        "checked_on": CHECKED_ON,
    }


def add_past(event: dict, days: list[str], overrides: dict, entry: dict) -> None:
    known = {(item["year"], item["day"]) for item in event["past"]}
    for day in days:
        if (int(day[:4]), day) not in known:
            event["past"].append({"year": int(day[:4]), "day": day, "state": "held"})
    for name, state in (("cancelled_years", "cancelled"), ("not_held_years", "not_held")):
        for year in overrides[name].get(entry["n"], []):
            event["past"].append({"year": year, "day": None, "state": state})
    event["past"].sort(key=lambda item: (item["year"], item["day"] or ""))


def write(catalog: dict, folder: Path) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    for name, rows in catalog.items():
        lines = ",\n".join(json.dumps(row, ensure_ascii=False) for row in sorted(rows, key=lambda row: row["id"]))
        (folder / f"{name}.json").write_text(f"[\n{lines}\n]\n", encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, default=ROOT)
    root = parser.parse_args().root
    catalog = compile_study(root)
    write(catalog, edition("full", root).data / "catalog")
    occurrences = [item for event in catalog["events"] for item in event["occurrences"]]
    print("places", len(catalog["places"]), Counter(place["precision"] for place in catalog["places"]))
    print("events", len(catalog["events"]), "occurrences", len(occurrences))
    print("states", Counter(item["state"] for item in occurrences))


if __name__ == "__main__":
    main()
