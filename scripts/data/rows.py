from __future__ import annotations

import hashlib
import json
import zlib
from collections import Counter, defaultdict
from collections.abc import Callable

import rules

ONE_DIGIT = 10
IMAGE_KINDS = ("event", "organiser", "visitor", "place", "illustration")
NEEDED_TO_SHOW = ("clearance", "cleared_on", "looked_on")
IMAGE_FIELDS = (
    "id",
    "kind",
    "motif",
    "url",
    "width",
    "height",
    "taken_year",
    "taken_on",
    "changes",
    "caption_ja",
    "caption_en",
    "author",
    "source_name",
    "page_url",
    "licence",
    "licence_url",
    "credit_line",
    "clearance",
    "cleared_on",
    "looked_on",
)


def rounded(degrees: float | None) -> float | None:
    return None if degrees is None else round(degrees, 6)


def municipality_rows(municipalities: list[dict]) -> list[dict]:
    parents_first = sorted(municipalities, key=lambda item: (item["parent"] is not None, item["code"]))
    return [
        {
            "code": item["code"],
            "parent_code": item["parent"],
            "prefecture_ja": item["prefecture_ja"],
            "prefecture_en": item["prefecture_en"],
            "name_ja": item["name_ja"],
            "name_en": item["name_en"],
            "surveyed_on": item["surveyed_on"],
        }
        for item in parents_first
    ]


def place_row(place: dict) -> dict:
    return {
        "id": place["id"],
        "registry_id": place["registry"],
        "name_ja": place["name_ja"],
        "name_reading": place["name_reading"],
        "name_en": place["name_en"],
        "kind": place["kind"],
        "municipality_code": place["municipality"],
        "address_ja": place["address_ja"],
        "town_ja": place["town_ja"],
        "town_en": place["town_en"],
        "lat": rounded(place["lat"]),
        "lon": rounded(place["lon"]),
        "position_precision": place["precision"],
        "position_source": place["position_source"],
        "wikidata_id": place["wikidata"],
    }


def event_row(event: dict, texts_sha256: str | None) -> dict:
    return {
        "id": event["id"],
        "place_id": event["place"],
        "name_ja": event["name_ja"],
        "name_reading": event.get("name_reading"),
        "name_en": event["name_en"],
        "title_ja": event["title_ja"],
        "title_en": event["title_en"],
        "highlight_ja": event["highlight_ja"],
        "type": event["type"],
        "has_fireworks": int(event["has_fireworks"]),
        "category": event["category"],
        "scale": event["scale"],
        "motif": event["motif"],
        "tier": event["tier"],
        "official_url": event.get("official_url"),
        "wikidata_id": event.get("wikidata"),
        "slug_ja": event["address"]["ja"],
        "slug_en": event["address"]["en"],
        "festival_kind": event["festival_kind"],
        "texts_sha256": texts_sha256,
    }


def rule_row(event: dict) -> dict:
    rule = rules.parse(event["rule"] or "") or rules.Rule("none")
    return {
        "event_id": event["id"],
        "kind": rule.kind,
        "month": rule.month,
        "day": rule.day,
        "nth": rule.nth,
        "weekday": rule.weekday,
        "first_offset": rule.first_offset,
        "length": rule.length,
        "every_years": event["every_years"],
        "basis": event["basis"],
        "stability": event["stability"],
    }


def written(text: dict) -> bytes:
    told = {key: text.get(key) for key in ("about", "history")}
    return json.dumps(told | {key: text[key] for key in ("sources",) if key in text}, ensure_ascii=False).encode()


def packed(content: bytes) -> bytes:
    compressor = zlib.compressobj(9, zlib.DEFLATED, -15, 9)
    return compressor.compress(content) + compressor.flush()


def text_row(event: dict, index: int, text: dict) -> dict:
    content = written(text)
    return {
        "id": event["id"] * 100 + index,
        "event_id": event["id"],
        "lang": text["lang"],
        "history_subject": text["history_subject"],
        "content": packed(content),
        "content_sha256": hashlib.sha256(content).hexdigest(),
        "origin": text["origin"],
        "source_name": text.get("source_name"),
        "source_url": text.get("source_url"),
        "source_revision": text.get("source_revision"),
        "licence": text["licence"],
        "licence_url": text.get("licence_url"),
    }


def by_date(item: dict) -> tuple[int, str]:
    return item["year"], item["start"] or f"{item['year']}-{item['month'] or 99:02}-99"


def occurrence_id(event: int, year: int, index: int) -> int:
    within = year * 10 + index if index < ONE_DIGIT else year * 100 + index
    return event * 1000000 + within


def occurrence_rows(event: dict) -> list[dict]:
    rows, seen = [], Counter()
    for item in sorted(event["occurrences"], key=by_date):
        rows.append(
            {
                "id": occurrence_id(event["id"], item["year"], seen[item["year"]]),
                "event_id": event["id"],
                "year": item["year"],
                "start_date": item["start"],
                "end_date": item["end"],
                "month": item["month"],
                "state": item["state"],
                "alternative_start": item["alternative_start"],
                "alternative_end": item["alternative_end"],
                "checked_on": item["checked_on"],
            }
        )
        seen[item["year"]] += 1
    return rows


def numbered_rows(event: dict, items: list[dict], row_of: Callable[[dict], dict]) -> list[dict]:
    return [
        {"id": event["id"] * 100 + index, "event_id": event["id"], **row_of(item)} for index, item in enumerate(items)
    ]


def fact_row(item: dict) -> dict:
    return {"key": item["key"], "value_ja": item["ja"], "value_en": item["en"], "source_id": item["source"]}


def past_row(item: dict) -> dict:
    return {"year": item["year"], "main_day": item["day"], "state": item["state"]}


def source_row(item: dict) -> dict:
    return {"source_id": item["source"], "url": item["url"], "checked_on": item["checked_on"]}


def child_rows(event: dict) -> dict[str, list[dict]]:
    return {
        "old_address": numbered_rows(event, event["address"]["old"], lambda slug: {"slug": slug}),
        "event_text": [text_row(event, index, text) for index, text in enumerate(event.get("texts", []))],
        "event_fact": numbered_rows(event, event.get("facts", []), fact_row),
        "occurrence": occurrence_rows(event),
        "past_date": numbered_rows(event, event["past"], past_row),
        "event_source": numbered_rows(event, event["sources"], source_row),
        "tier_reason": numbered_rows(event, event["tier_reasons"], dict),
    }


def image_row(image: dict) -> dict:
    x, y = image.get("focus") or (None, None)
    row = {field: image.get(field) for field in IMAGE_FIELDS}
    return row | {"is_cropped": int(image["is_cropped"]), "focus_x": x, "focus_y": y}


def cleared_images(images: list[dict]) -> list[dict]:
    return sorted(
        (image for image in images if all(image.get(field) for field in NEEDED_TO_SHOW)),
        key=lambda image: (IMAGE_KINDS.index(image["kind"]), image["id"]),
    )


def positions_by(images: list[dict], field: str) -> dict[int, set[int]]:
    found = defaultdict(set)
    for position, image in enumerate(images):
        for number in image[field]:
            found[number].add(position)
    return found


def image_rows(catalog: dict) -> tuple[list[dict], list[dict]]:
    cleared = cleared_images(catalog["images"])
    of_event, of_place = positions_by(cleared, "events"), positions_by(cleared, "places")
    links = []
    for event in catalog["events"]:
        shown = [cleared[position] for position in sorted(of_event[event["id"]] | of_place[event["place"]])]
        links += numbered_rows(event, shown, lambda image: {"image_id": image["id"]})
    used = {link["image_id"] for link in links}
    images = [image_row(image) for image in cleared if image["id"] in used or image["kind"] == "illustration"]
    return images, links
