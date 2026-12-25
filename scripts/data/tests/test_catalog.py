import copy
import gzip
import hashlib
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
import published
import rules
import tree
from editions import ROOT, SAMPLE, edition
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

    def test_every_event_rests_on_openly_licensed_sources(self):
        terms = {source["id"]: source["terms"] for source in self.reference["sources"]}
        for event in self.catalog["events"]:
            used = {terms[item["source"]] for item in [*event["sources"], *event.get("facts", [])]}
            self.assertEqual(used, {"CC-BY-4.0"}, event["name_ja"])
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
            tree.write_events(Path(folder), self.catalog)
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
        rows = build_db.occurrence_rows(event | {"occurrences": [later, first]})
        self.assertEqual([row["start_date"] for row in rows], ["2027-05-05", "2027-11-20"])
        self.assertLess(rows[0]["id"], rows[1]["id"])


class TreeTests(unittest.TestCase):
    def test_one_changed_date_is_one_changed_line(self):
        catalog = tree.read_tree(edition("open").data)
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
        event = tree.read_tree(edition("open").data)["events"][0]["id"]
        with tempfile.TemporaryDirectory() as folder:
            data = Path(folder)
            tree.write_json(tree.town_file(data, "media/texts", "28106"), {str(event): [{"lang": "ja"}]})
            catalog = tree.read_tree(edition("open").data, data)
        self.assertEqual(catalog["events"][0]["texts"], [{"lang": "ja"}])

    def test_texts_and_ids_must_fit(self):
        with tempfile.TemporaryDirectory() as folder:
            data = Path(folder)
            tree.write_events(data, tree.read_tree(edition("open").data))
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


class DeltaStepTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)

    def step(self, old: str, new: str, schema: int = 2) -> Path:
        change = {"format": delta.FORMAT, "schema_version": schema, "from": old, "to": new}
        path = self.folder / f"delta-{old}-{new}.json.gz"
        path.write_bytes(delta.pack(json.dumps(change).encode()))
        return path

    def found(self, target: str, *steps: tuple) -> set[tuple[str, str]]:
        files = [self.step(*step) for step in steps]
        return {(step["from"], step["to"]) for step in delta.steps_to(files, target, 2)}

    def test_every_state_that_can_reach_the_published_one_has_a_way(self):
        steps = (("c", "d"), ("b", "c"), ("x", "c"), ("a", "b"), ("p", "q"), ("z", "a", 1))
        self.assertEqual(self.found("d", *steps), {("c", "d"), ("b", "c"), ("x", "c"), ("a", "b")})
        self.assertEqual(self.found("unknown", *steps), set())

    def test_a_reverted_change_leaves_one_way_and_no_circle(self):
        self.assertEqual(self.found("a", ("b", "a"), ("a", "b")), {("b", "a")})

    def test_only_the_latest_steps_are_kept(self):
        steps = [(str(number), str(number + 1)) for number in range(40)]
        self.assertEqual(self.found("40", *steps), set(steps[-delta.KEEP_DELTAS :]))


class PublishedTests(unittest.TestCase):
    SITE = "https://festivals.example"

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)
        self.catalog, self.reference = build_db.load("open", SAMPLE)
        self.site: dict[str, bytes] = {}

    def publish(self, state: str) -> dict:
        self.catalog["events"][0]["occurrences"][0]["checked_on"] = state
        work = Path(tempfile.mkdtemp(dir=self.folder))
        fresh = built(self.catalog, self.reference, str(work))
        deltas = published.deltas_since(self.SITE, fresh, build_db.SCHEMA_VERSION, work, self.site.get)
        manifest = delta.manifest_of(fresh, deltas, work / "files") | {"base_url": "/data/"}
        self.site = {f"{self.SITE}/data/{path.name}": path.read_bytes() for path in (work / "files").iterdir()}
        self.site[f"{self.SITE}/data/manifest.json"] = json.dumps(manifest).encode()
        return manifest

    def ways(self, manifest: dict) -> set[tuple[str, str]]:
        return {(step["from"], step["to"]) for step in manifest["deltas"]}

    def test_each_publication_adds_the_step_from_the_one_before(self):
        first, second, third = (self.publish(f"2027-01-0{day}") for day in (1, 2, 3))
        states = [manifest["content_sha256"] for manifest in (first, second, third)]
        self.assertEqual(first["deltas"], [])
        self.assertEqual(self.ways(third), {(states[1], states[2]), (states[0], states[1])})
        self.assertEqual(self.ways(self.publish("2027-01-03")), self.ways(third))
        back = self.publish("2027-01-01")
        self.assertEqual(back["content_sha256"], states[0])
        self.assertEqual(self.ways(back), {(states[2], states[0]), (states[1], states[2])})

    def test_a_damaged_or_missing_file_stops_the_build(self):
        manifest = self.publish("2027-01-01")
        whole = f"{self.SITE}/data/{manifest['full']['file']}"
        self.site[whole] += b"x"
        with self.assertRaisesRegex(ValueError, "missing or damaged"):
            self.publish("2027-01-02")
        del self.site[whole]
        with self.assertRaisesRegex(ValueError, "missing or damaged"):
            self.publish("2027-01-02")

    def test_another_schema_starts_again(self):
        manifest = self.publish("2027-01-01") | {"schema_version": 1}
        self.site[f"{self.SITE}/data/manifest.json"] = json.dumps(manifest).encode()
        self.assertEqual(self.publish("2027-01-02")["deltas"], [])

    def test_changed_tables_under_the_same_schema_need_the_whole_file(self):
        manifest = self.publish("2027-01-01")
        whole = f"{self.SITE}/data/{manifest['full']['file']}"
        old = self.folder / "old.sqlite"
        old.write_bytes(gzip.decompress(self.site[whole]))
        with closing(sqlite3.connect(old)) as connection:
            connection.execute("CREATE INDEX extra ON event (scale)")
            connection.commit()
        self.site[whole] = delta.pack(old.read_bytes())
        manifest["full"]["sha256"] = hashlib.sha256(self.site[whole]).hexdigest()
        self.site[f"{self.SITE}/data/manifest.json"] = json.dumps(manifest).encode()
        self.assertEqual(self.publish("2027-01-02")["deltas"], [])

    def test_only_secure_addresses_are_read(self):
        for address in ("http://festivals.example/x", "file:///etc/hosts"):
            with self.assertRaisesRegex(ValueError, "https"):
                published.fetch(address)


if __name__ == "__main__":
    unittest.main()
