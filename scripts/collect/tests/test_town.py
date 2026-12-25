import csv
import json
import tempfile
import unittest
from pathlib import Path

from festival import Setting
from geography import COLUMNS
from ledger import Ledger
from positions import Positions, Town
from town import compile_town

from tests.samples import BLOG, CITY, HOSTS, festival, held

TOWN = Town("27126", "例市", "大阪府")
SEED = {"places": [{"name": "例神社", "qid": "Q1"}]}
SETTING = Setting(HOSTS, {"秋祭り": "Autumn Festival"}, "2026-12-25")
ITEMS = [
    {"qid": "Q1", "label": "例神社", "kana": "れいじんじゃ", "en": "Rei Shrine", "lat": 34.6, "lon": 135.5},
    {"qid": "Q2", "label": "例市立東小学校", "kana": None, "en": None, "lat": 34.7, "lon": 135.6},
]


def geography(folder):
    with (folder / "towns.csv").open("w", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(file, list(COLUMNS))
        writer.writeheader()
        writer.writerow(
            {"city_code": "27126", "city_ja": "例市", "town_ja": "本町三丁目", "town_romaji": "HOMMACHI 3"}
            | {"lat": "34.61", "lon": "135.51"}
        )
    items = [item | {"municipality": "27126"} for item in ITEMS]
    (folder / "wikidata.json").write_text(json.dumps(items), "utf-8")
    (folder / "venues.json").write_text("{}", "utf-8")


class TownTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        geography(Path(folder.name))
        self.tools = (Ledger(Path(folder.name) / "ledger.json"), Positions(Path(folder.name)), SETTING)

    def compiled(self, events, links=()):
        found = {"municipality": "27126", "checked_on": "2026-12-25", "events": events, "links": list(links)}
        return compile_town(found, SEED, TOWN, self.tools)

    def test_words_of_a_page_stay_in_the_private_notes(self):
        done = self.compiled([festival(dates=[held("2026-10-11", quote="10月11日（日）")])])
        public = json.dumps([done.events, done.places, done.links], ensure_ascii=False)
        self.assertNotIn("だんじりが町内", public)
        self.assertNotIn("10月11日", public)
        self.assertEqual(done.notes["271260001"]["happens_ja"], "だんじりが町内を回る。")

    def test_a_common_name_gets_the_name_of_its_place(self):
        event = self.compiled([festival(name_ja="秋祭り", dates=[held("2026-10-11")])]).events[0]
        self.assertEqual((event["name_ja"], event["title_en"]), ("例神社 秋祭り", "Autumn Festival"))

    def test_the_title_is_what_follows_the_place_and_reads_alone(self):
        for name, title in (
            ("例神社 秋祭り", "秋祭り"),
            ("例神社の秋祭り", "秋祭り"),
            ("例神社（東町） 秋祭り", "秋祭り"),
            ("例神社 とんど祭", "とんど祭"),
            ("例神社 のぼり祭", "のぼり祭"),
            ("例神社と茶まつり", None),
            ("例神社祭", None),
        ):
            event = self.compiled([festival(name_ja=name, dates=[held("2026-10-11")])]).events[0]
            self.assertEqual((event["name_ja"], event["title_ja"]), (name, title))

    def test_a_guessed_reading_and_its_english_name_stay_private(self):
        for source, reading, english in (
            ("mine", None, None),
            ("https://listing.example/1", None, None),
            (CITY, "れいまつり", "Rei Festival"),
        ):
            names = {"name_reading": "れいまつり", "name_en": "Rei Festival", "reading_source": source}
            event = self.compiled([festival(dates=[held("2026-10-11")], **names)]).events[0]
            self.assertEqual((event["name_reading"], event["name_en"]), (reading, english))

    def test_a_place_is_put_on_the_map_by_what_is_known_of_it(self):
        cases = {
            "例神社": ("shrine", None, "point", 34.6),
            "東小学校": ("venue", None, "venue", 34.7),
            "広場": ("venue", "大阪府例市本町3-4-5", "town", 34.61),
            "どこか": ("venue", None, "unknown", None),
        }
        for name, (kind, address, precision, lat) in cases.items():
            place = {"name_ja": name, "kind": kind, "address_ja": address, "town_ja": None}
            done = self.compiled([festival(name_ja=f"{name}まつり", place=place, dates=[held("2026-10-11")])])
            row = next(iter(done.places.values()))
            self.assertEqual((row["precision"], row["lat"]), (precision, lat), name)

    def test_shrines_of_one_name_in_different_towns_do_not_share_an_item(self):
        def at(town):
            place = {"name_ja": "例神社", "kind": "shrine", "address_ja": None, "town_ja": town}
            return festival(name_ja=f"{town}の祭", place=place, dates=[held("2026-10-11")])

        seed = {"places": [{"name": "例神社", "qid": "Q1", "town": "本町三丁目"}]}
        found = {"municipality": "27126", "checked_on": "2026-12-25", "events": [at("北町"), at("本町")], "links": []}
        done = compile_town(found, seed, TOWN, self.tools)
        self.assertEqual([row["wikidata"] for row in done.places.values()], [None, "Q1"])

    def test_a_namesake_far_from_the_address_is_not_the_place(self):
        place = {"name_ja": "例神社", "kind": "shrine", "address_ja": "本町3-4", "town_ja": None, "qid": "Q1"}
        far = self.compiled([festival(place=place, dates=[held("2026-10-11")])])
        self.assertEqual([row["precision"] for row in far.places.values()], ["point"])
        self.tools[1].geocoder.items["Q1"]["lat"] = 34.9
        moved = self.compiled([festival(place=place, dates=[held("2026-10-11")])])
        self.assertEqual([(row["precision"], row["lat"]) for row in moved.places.values()], [("town", 34.61)])

    def test_a_shrine_with_a_district_does_not_take_its_namesake(self):
        place = {"name_ja": "例神社（天見）", "kind": "shrine", "address_ja": None, "town_ja": None}
        done = self.compiled([festival(place=place, dates=[held("2026-10-11")])])
        self.assertEqual([row["precision"] for row in done.places.values()], ["unknown"])

    def test_a_list_of_places_is_named_by_the_first(self):
        for name, shown in (("本町通り、駅前広場", "本町通りほか"), ("駅前（東口、西口）", "駅前（東口・西口）")):
            place = {"name_ja": name, "kind": "venue", "address_ja": None, "town_ja": None}
            done = self.compiled([festival(name_ja=f"{shown}まつり", place=place, dates=[held("2026-10-11")])])
            self.assertEqual([row["name_ja"] for row in done.places.values()], [shown])

    def test_the_list_of_next_years_page_serves_its_festivals(self):
        back_numbers = "https://www.city.example.jp/newsletter/"
        page = {"kind": "city_events", "status": "ok", "dates": "year", "newest_year": 2026}
        links = [page | {"url": CITY, "index": back_numbers}, page | {"url": back_numbers, "index": back_numbers}]
        done = self.compiled([festival(dates=[held("2026-10-11")])], links)
        self.assertEqual(
            [(link["url"], link["index"], link["events"]) for link in done.links],
            [(CITY, back_numbers, [271260001]), (back_numbers, back_numbers, [271260001])],
        )
        closed = self.compiled([festival()], [page | {"url": CITY, "index": "https://listing.example/list"}])
        self.assertIsNone(closed.links[0]["index"])

    def test_a_link_knows_its_festivals_and_a_listing_is_no_link(self):
        page = {"kind": "city_events", "status": "ok", "dates": "year", "newest_year": 2026}
        links = [page | {"url": url} for url in (CITY, "https://listing.example/1", "https://front.example/deep/page")]
        done = self.compiled([festival(dates=[held("2026-10-11")])], [*links, page | {"url": BLOG, "status": "unread"}])
        self.assertEqual(
            [(link["url"], link["source"], link["events"]) for link in done.links],
            [("https://front.example/", "other", []), (CITY, "example-city", [271260001])],
        )


if __name__ == "__main__":
    unittest.main()
