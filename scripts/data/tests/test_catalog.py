import json
import sqlite3
import tempfile
import unittest
from collections import Counter
from datetime import date
from pathlib import Path

import context
import build_db
import compile_study
import open_edition
import rules
from editions import edition
from search_text import tokens


@unittest.skipUnless(edition("full").database.exists(), "the full edition is not in this repository")
class FullEditionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog, cls.reference = build_db.load(context.ROOT, "full")
        cls.study = json.loads((edition("full").data / "study/calendar-2027.json").read_text(encoding="utf-8"))
        cls.occurrences = [(event, item) for event in cls.catalog["events"] for item in event["occurrences"]]

    def test_committed_catalog_matches_the_study(self):
        fresh = compile_study.compile_study(context.ROOT)
        for name, rows in fresh.items():
            self.assertEqual(sorted(rows, key=lambda row: row["id"]), self.catalog[name])

    def test_every_entry_is_kept_with_its_dates(self):
        ours = Counter((item["start"], item["end"]) for _, item in self.occurrences)
        self.assertEqual(ours, Counter((entry["s"] or None, entry["e"] or None) for entry in self.study))
        self.assertEqual(len(self.occurrences), 437)

    def test_states(self):
        states = Counter(item["state"] for _, item in self.occurrences)
        self.assertEqual(states, {"confirmed": 6, "expected": 184, "uncertain": 234, "month_only": 13})
        confirmed = {event["name_ja"] for event, item in self.occurrences if item["state"] == "confirmed"}
        self.assertEqual(len(confirmed), 5)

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

    def test_unknown_fields_stay_empty(self):
        for event in self.catalog["events"]:
            self.assertNotIn("texts", event)
            self.assertNotIn("platinum", event)
        for place in self.catalog["places"]:
            self.assertEqual(place["lat"] is None, place["precision"] == "unknown")
            self.assertFalse(place["name_reading"] and not place["wikidata"])

    def test_positions_are_in_kobe_or_akashi(self):
        for place in self.catalog["places"]:
            if place["lat"] is not None:
                self.assertTrue(34.6 < place["lat"] < 34.95 and 134.85 < place["lon"] < 135.33, place)

    def test_one_wikidata_item_per_place(self):
        items = [place["wikidata"] for place in self.catalog["places"] if place["wikidata"]]
        self.assertEqual(len(items), len(set(items)))

    def test_photos_stay_with_their_place(self):
        kinds = Counter(image["kind"] for image in self.catalog["images"])
        self.assertEqual(kinds, {"place": 55, "event": 3})
        held = [image for image in self.catalog["images"] if not image["clearance"]]
        self.assertEqual(len(held), 2)
        self.assertTrue(all(image["note"] for image in held))

    def test_open_edition_is_cut_from_this_one(self):
        ours, _ = build_db.load(context.ROOT, "open")
        self.assertEqual(open_edition.load(context.ROOT), ours)


class OpenEditionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog, cls.reference = build_db.load(context.ROOT, "open")

    def test_every_event_rests_on_openly_licensed_sources(self):
        terms = {source["id"]: source["terms"] for source in self.reference["sources"]}
        self.assertEqual(len(self.catalog["events"]), 26)
        for event in self.catalog["events"]:
            self.assertEqual({terms[item["source"]] for item in event["sources"]}, {"CC-BY-4.0"}, event["name_ja"])
        self.assertTrue(all(place["registry"] is None for place in self.catalog["places"]))

    def test_every_photo_is_cleared_and_credited(self):
        self.assertEqual(len(self.catalog["images"]), 4)
        for image in self.catalog["images"]:
            self.assertEqual(image["clearance"], "licence")
            for field in ("author", "licence", "licence_url", "page_url"):
                self.assertTrue(image[field], (image["id"], field))

    def test_a_photo_that_is_not_cleared_never_reaches_the_database(self):
        images = [dict(image) for image in self.catalog["images"]]
        images[0] |= {"clearance": None, "cleared_on": None}
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder, "a.sqlite")
            build_db.build(self.catalog | {"images": images}, self.reference, path, 1)
            shown = {row[0] for row in sqlite3.connect(path).execute("SELECT id FROM image")}
        self.assertEqual(shown, {image["id"] for image in images[1:]})

    def test_build_is_repeatable_and_matches_the_shipped_file(self):
        with tempfile.TemporaryDirectory() as folder:
            first, again = Path(folder, "a.sqlite"), Path(folder, "b.sqlite")
            shipped = edition("open").database
            version = int(sqlite3.connect(shipped).execute("SELECT value FROM meta WHERE key = 'data_version'").fetchone()[0])
            digest = build_db.build(self.catalog, self.reference, first, version)
            build_db.build(self.catalog, self.reference, again, version)
            self.assertEqual(first.read_bytes(), again.read_bytes())
            stored = sqlite3.connect(shipped).execute("SELECT value FROM meta WHERE key = 'content_sha256'").fetchone()[0]
            self.assertEqual(digest, stored)

    def test_search_tokens(self):
        for case in json.loads((context.ROOT / "data/search-cases.json").read_text(encoding="utf-8")):
            self.assertEqual(tokens(case["text"]), case["tokens"])


if __name__ == "__main__":
    unittest.main()
