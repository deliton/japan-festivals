from __future__ import annotations

import argparse
import html
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request

from compile_study import write
from editions import edition

AGENT = {"User-Agent": "festival-data/0.1 (metadata only)"}
OPEN_LICENCE = re.compile(r"^(CC0|CC BY(-SA)? \d|Public domain)", re.IGNORECASE)
FIELDS = "Artist|Attribution|DateTimeOriginal|LicenseShortName|LicenseUrl"


def fetch(url: str, fields: dict) -> dict:
    request = urllib.request.Request(url, urllib.parse.urlencode(fields).encode(), AGENT)
    for attempt in range(8):
        try:
            with urllib.request.urlopen(request, timeout=90) as answer:
                return json.load(answer)
        except urllib.error.HTTPError as error:
            if error.code != 429 or attempt == 7:
                raise
            time.sleep(max(6, int(error.headers.get("Retry-After") or 0)))
    raise RuntimeError("unreachable")


def files_of(items: list[str]) -> dict[str, str]:
    values = " ".join(f"wd:{item}" for item in items)
    query = f"SELECT ?item ?image WHERE {{ VALUES ?item {{ {values} }} ?item wdt:P18 ?image }} ORDER BY ?item ?image"
    answer = fetch("https://query.wikidata.org/sparql", {"query": query, "format": "json"})
    found: dict[str, str] = {}
    for row in answer["results"]["bindings"]:
        name = urllib.parse.unquote(row["image"]["value"].rsplit("/", 1)[1]).replace("_", " ")
        found.setdefault(row["item"]["value"].rsplit("/", 1)[1], f"File:{name}")
    return found


def details_of(titles: list[str]) -> dict[str, dict]:
    found = {}
    for start in range(0, len(titles), 50):
        answer = fetch("https://commons.wikimedia.org/w/api.php", {
            "action": "query", "format": "json", "formatversion": 2, "prop": "imageinfo", "iiprop": "url|size|extmetadata",
            "iiurlwidth": 1280, "iiextmetadatafilter": FIELDS, "titles": "|".join(titles[start:start + 50]),
        })
        found |= {page["title"]: page["imageinfo"][0] for page in answer["query"]["pages"] if "imageinfo" in page}
        time.sleep(2)
    return found


def plain(value: str | None) -> str | None:
    text = html.unescape(re.sub(r"<[^>]+>", "", value or "")).strip()
    text = re.sub(r"\s+", " ", re.sub(r"^日:", "", text)).removesuffix(" at Japanese Wikipedia")
    return text or None


def year_of(value: str | None) -> int | None:
    era = re.match(r"平成(\d+)年", value or "")
    if era:
        return 1988 + int(era[1])
    found = re.search(r"\b(19|20)\d\d\b", value or "")
    return int(found[0]) if found else None


def described(title: str, info: dict, today: str) -> dict:
    field = lambda name: info["extmetadata"].get(name, {}).get("value")
    author, licence = plain(field("Attribution")) or plain(field("Artist")), field("LicenseShortName") or ""
    clear = bool(author and OPEN_LICENCE.match(licence))
    return {
        "url": info.get("thumburl", info["url"]).split("?")[0], "width": info.get("thumbwidth", info["width"]),
        "height": info.get("thumbheight", info["height"]), "taken_year": year_of(plain(field("DateTimeOriginal"))),
        "is_cropped": False, "author": author, "source_name": "Wikimedia Commons",
        "page_url": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_"), safe=":()_,"),
        "licence": licence, "licence_url": (field("LicenseUrl") or "").replace("http://", "https://") or None,
        "credit_line": None, "clearance": "licence" if clear else None, "cleared_on": today if clear else None,
        "note": None if clear else "The file page names no author" if not author else "The licence is not an open one",
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("today")
    today = parser.parse_args().today
    folder = edition("full").data
    places = json.loads((folder / "catalog" / "places.json").read_text("utf-8"))
    picks = json.loads((folder / "image_picks.json").read_text("utf-8"))
    path = folder / "catalog" / "images.json"
    known = {image["page_url"]: image for image in json.loads(path.read_text("utf-8"))} if path.exists() else {}
    files = files_of(sorted({place["wikidata"] for place in places if place["wikidata"]}))
    wanted: dict[str, dict] = {pick["file"]: {"kind": "event", "events": [pick["event"]], "places": []} for pick in picks}
    for place in places:
        if place["wikidata"] in files:
            entry = wanted.setdefault(files[place["wikidata"]], {"kind": "place", "events": [], "places": []})
            entry["places"].append(place["id"])
    info = details_of(list(wanted))
    held = {pick["file"]: pick["hold"] for pick in picks if pick.get("hold")}
    images, last = [], max((image["id"] for image in known.values()), default=0)
    for title, entry in wanted.items():
        if title not in info:
            continue
        image = described(title, info[title], today)
        if title in held:
            image |= {"clearance": None, "cleared_on": None, "note": held[title]}
        old = known.get(image["page_url"])
        last += 0 if old else 1
        images.append({"id": old["id"] if old else last, **entry, "motif": None, "caption_ja": None, "caption_en": None, **image})
    write({"images": images}, folder / "catalog")
    print("images", len(images), "cleared", sum(bool(image["clearance"]) for image in images))


if __name__ == "__main__":
    main()
