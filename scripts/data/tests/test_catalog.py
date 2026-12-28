import copy
import json
import shutil
import sqlite3
import tempfile
import unittest
from contextlib import closing
from datetime import date
from pathlib import Path

import build_db
import delta
import rules
import tree
from editions import ROOT, SAMPLE, edition
from rows import occurrence_rows
from search_text import tokens

PRIVATE = (edition("full").data / "catalog").exists()
TODAY = "2027-01-01"


def built(catalog: dict, reference: dict, folder: str, name: str = "a.sqlite") -> Path:
    path = Path(folder, name)
    build_db.build(catalog, reference, path)
    return path


@unittest.skipUnless(PRIVATE, "the full edition is not in this repository")
class FullEditionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog, cls.reference = build_db.load("full")
        cls.occurrences = [(event, item) for event in cls.catalog["events"] for item in event["occurrences"]]

    def test_rules_explain_the_past_dates_of_expected_events(self):
        misses = []
        for event, item in self.occurrences:
            rule = rules.parse(event["rule"] or "")
            if item["state"] != "expected" or not rule:
                continue
            for past in event["past"]:
                found = rules.dates_of(rule, past["year"]) if past["day"] else None
                if found and not found[0] <= date.fromisoformat(past["day"]) <= found[1]:
                    misses.append((event["name_ja"], past["day"]))
        self.assertEqual(misses, [("八坂神社", "2026-05-03")])

    def test_the_private_part_repeats_no_event_of_the_open_one(self):
        ours = {event["id"] for event in tree.read_tree(edition("open").data)["events"]}
        theirs = {event["id"] for event in tree.read_tree(edition("full").data)["events"]}
        self.assertEqual(ours & theirs, set())
        self.assertEqual(len(self.catalog["events"]), len(ours) + len(theirs))


class OpenEditionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog, cls.reference = build_db.load("open")

    def test_every_fact_has_an_open_licence_and_no_place_its_registry_number(self):
        terms = {source["id"]: source["terms"] for source in self.reference["sources"]}
        for event in self.catalog["events"]:
            self.assertTrue({item["source"] for item in event["sources"]} <= terms.keys(), event["name_ja"])
            closed = {item["source"] for item in event.get("facts", []) if not terms[item["source"]].startswith("CC")}
            self.assertEqual(closed, set(), event["name_ja"])
        self.assertTrue(all(place["registry"] is None for place in self.catalog["places"]))

    def test_positions_are_known_or_said_to_be_unknown(self):
        for place in self.catalog["places"]:
            self.assertEqual(place["lat"] is None, place["precision"] == "unknown", place["name_ja"])
            if place["lat"] is not None:
                self.assertTrue(20 < place["lat"] < 46.5 and 122 < place["lon"] < 154, place["name_ja"])

    def test_every_town_is_in_its_own_file(self):
        for path in tree.town_files(edition("open").data, "catalog"):
            town = tree.read_json(path)
            self.assertEqual({place["municipality"] for place in town["places"]}, {path.stem})
            held = {place["id"] for place in self.catalog["places"]}
            self.assertTrue(all(event["place"] in held for event in town["events"]))

    def test_the_files_are_written_the_way_the_scripts_write_them(self):
        with tempfile.TemporaryDirectory() as folder:
            tree.write_events(Path(folder), tree.read_tree(edition("open").data))
            for path in tree.town_files(edition("open").data, "catalog"):
                self.assertEqual(
                    path.read_text("utf-8"), tree.town_file(Path(folder), "catalog", path.stem).read_text("utf-8")
                )

    def test_every_shown_photo_is_cleared_credited_and_looked_at(self):
        for image in self.catalog["images"]:
            if image["clearance"]:
                for field in ("author", "licence", "licence_url", "page_url"):
                    self.assertTrue(image[field], (image["id"], field))
        with tempfile.TemporaryDirectory() as folder:
            shown = {
                row[0]
                for row in sqlite3.connect(built(self.catalog, self.reference, folder)).execute("SELECT id FROM image")
            }
        ready = {image["id"] for image in self.catalog["images"] if image["clearance"] and image["looked_on"]}
        self.assertEqual(shown, ready)

    def test_build_is_repeatable(self):
        with tempfile.TemporaryDirectory() as folder:
            first = built(self.catalog, self.reference, folder)
            again = built(self.catalog, self.reference, folder, "b.sqlite")
            self.assertEqual(first.read_bytes(), again.read_bytes())

    def test_search_tokens(self):
        for case in json.loads((ROOT / "data/search-cases.json").read_text(encoding="utf-8")):
            self.assertEqual(tokens(case["text"]), case["tokens"])


class SampleTests(unittest.TestCase):
    def setUp(self):
        self.catalog, self.reference = build_db.load("open", SAMPLE)

    def test_a_photo_nobody_looked_at_or_cleared_never_reaches_the_database(self):
        images = copy.deepcopy(self.catalog["images"])
        for number, image in enumerate(images):
            image |= {"looked_on": TODAY, "kind": ("place", "event")[number % 2]}
        images[0]["looked_on"] = None
        images[1] |= {"clearance": None}
        images[2]["cleared_on"] = None
        with tempfile.TemporaryDirectory() as folder:
            path = built(self.catalog | {"images": images}, self.reference, folder)
            shown = {row[0] for row in sqlite3.connect(path).execute("SELECT id FROM image")}
        self.assertEqual(shown, {image["id"] for image in images[3:]})

    def test_photos_of_the_event_come_before_photos_of_the_place(self):
        event = self.catalog["events"][0]
        first = self.catalog["images"][0] | {"looked_on": TODAY, "events": [event["id"]], "places": []}
        images = [
            first | {"id": 1, "kind": "place"},
            first | {"id": 2, "kind": "visitor"},
            first | {"id": 3, "kind": "event"},
        ]
        with tempfile.TemporaryDirectory() as folder:
            path = built(self.catalog | {"images": images}, self.reference, folder)
            order = [row[0] for row in sqlite3.connect(path).execute("SELECT image_id FROM event_image ORDER BY id")]
        self.assertEqual(order, [3, 2, 1])

    def test_the_content_hash_does_not_depend_on_how_texts_are_packed(self):
        text = {"lang": "ja", "about": "祭り" * 50, "history": None, "history_subject": None, "origin": "own"}
        self.catalog["events"][0]["texts"] = [text | {"licence": "own"}]
        with tempfile.TemporaryDirectory() as folder:
            path = built(self.catalog, self.reference, folder)
            again = Path(folder, "again.sqlite")
            shutil.copyfile(path, again)
            with closing(sqlite3.connect(again)) as connection:
                connection.execute("UPDATE event_text SET content = x'00'")
                connection.commit()
            with delta.open_read(path) as old, delta.open_read(again) as new:
                self.assertEqual(build_db.content_hash(old), build_db.content_hash(new))
                self.assertEqual(delta.difference(old, new)["tables"], {})

    def test_editions_of_a_year_are_numbered_by_date(self):
        event = copy.deepcopy(self.catalog["events"][0])
        first = event["occurrences"][0] | {"start": "2027-05-05", "end": "2027-05-05", "month": 5}
        later = first | {"start": "2027-11-20", "end": "2027-11-20", "month": 11}
        rows = occurrence_rows(event | {"occurrences": [later, first]})
        self.assertEqual([row["start_date"] for row in rows], ["2027-05-05", "2027-11-20"])
        self.assertLess(rows[0]["id"], rows[1]["id"])

    def test_a_year_with_many_days_shares_no_number_with_another_year(self):
        event = copy.deepcopy(self.catalog["events"][0])
        day = event["occurrences"][0]
        many = [
            day | {"year": year, "start": f"{year}-07-{number:02}", "end": f"{year}-07-{number:02}", "month": 7}
            for year in (2026, 2027, 2028)
            for number in range(1, 32)
        ]
        numbers = [row["id"] for row in occurrence_rows(event | {"occurrences": many})]
        self.assertEqual(len(set(numbers)), len(many))
        self.assertEqual({number // 1000000 for number in numbers}, {event["id"]})
        self.assertEqual(numbers[:10], [event["id"] * 1000000 + 20260 + index for index in range(10)])


class TreeTests(unittest.TestCase):
    def test_a_picture_with_a_copy_is_served_from_our_own_folder(self):
        picture = {"id": 271270001, "url": "https://x/a.jpg", "width": 9, "height": 9}
        size = {"width": 1280, "height": 853}
        copied = tree.with_copy(picture, "27", size)
        self.assertEqual(
            copied, picture | size | {"url": "/photos/27/271270001-1280.webp", "changes": "縮小 / Resized"}
        )
        self.assertEqual(
            tree.with_copy(picture | {"changes": "明るく"}, "27", size)["changes"], "明るく, 縮小 / Resized"
        )
        self.assertEqual(tree.with_copy(picture, "27", None), picture)
        small = tree.with_copy(picture, "27", size | {"small": True})
        self.assertEqual(small["url"], "/photos/27/271270001-640.webp")

    def test_an_english_name_fills_only_what_is_empty(self):
        with tempfile.TemporaryDirectory() as folder:
            names = {"1": {"name_en": "Tenjin Matsuri", "wikidata": "Q5"}}
            tree.write_json(Path(folder) / "names_en.json", names)
            events = [{"id": 1, "name_en": None}, {"id": 1, "name_en": "Of the page"}, {"id": 2, "name_en": None}]
            named = tree.with_names(Path(folder), events)
        self.assertEqual([event["name_en"] for event in named], ["Tenjin Matsuri", "Of the page", None])
        self.assertEqual([event.get("wikidata") for event in named], ["Q5", "Q5", None])

    def test_every_english_name_belongs_to_a_festival_of_the_catalogue(self):
        data = edition("open").data
        names = tree.read_json(data / "names_en.json")
        self.assertLessEqual(set(names), {str(event["id"]) for event in tree.read_rows(data)["events"]})

    def test_one_changed_date_is_one_changed_line(self):
        catalog = tree.read_tree(edition("open", SAMPLE).data)
        with tempfile.TemporaryDirectory() as folder:
            data = Path(folder)
            tree.write_events(data, catalog)
            before = {path: path.read_text("utf-8").splitlines() for path in tree.town_files(data, "catalog")}
            catalog["events"][0]["occurrences"][0]["state"] = "confirmed"
            changed = tree.write_events(data, catalog)
            self.assertEqual(len(changed), 1)
            after = changed[0].read_text("utf-8").splitlines()
            self.assertEqual(sum(old != new for old, new in zip(before[changed[0]], after, strict=True)), 1)

    def test_a_private_text_may_belong_to_a_public_event(self):
        event = tree.read_tree(edition("open", SAMPLE).data)["events"][0]["id"]
        with tempfile.TemporaryDirectory() as folder:
            data = Path(folder)
            tree.write_json(tree.town_file(data, "media/texts", "28106"), {str(event): [{"lang": "ja"}]})
            catalog = tree.read_tree(edition("open", SAMPLE).data, data)
        self.assertEqual(catalog["events"][0]["texts"], [{"lang": "ja"}])

    def test_texts_and_ids_must_fit(self):
        with tempfile.TemporaryDirectory() as folder:
            data = Path(folder)
            tree.write_events(data, tree.read_tree(edition("open", SAMPLE).data))
            tree.write_json(tree.town_file(data, "media/texts", "28106"), {"5": []})
            with self.assertRaisesRegex(ValueError, "unknown events"):
                tree.read_tree(data)
            tree.write_json(tree.town_file(data, "media/texts", "28107"), {"5": []})
            with self.assertRaisesRegex(ValueError, "two files"):
                tree.read_tree(data)
            for town in ("28106", "28107"):
                tree.write_json(tree.town_file(data, "media/texts", town), {})
            town = tree.town_files(data, "catalog")[0]
            tree.town_file(data, "catalog", "28111").write_text(town.read_text("utf-8"), "utf-8")
            with self.assertRaisesRegex(ValueError, "used twice"):
                tree.read_tree(data)


if __name__ == "__main__":
    unittest.main()
