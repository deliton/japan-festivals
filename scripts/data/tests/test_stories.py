import copy
import json
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

import build_db
import delta
import rows
import stories
import tree
from editions import SAMPLE, edition
from kinds import KINDS

WORDS = {"about": "見本", "history": None}
STORY = {"sources": [{"name": "見本", "url": "https://example.jp/a"}], "ja": WORDS, "en": WORDS}


class KindFileTests(unittest.TestCase):
    def test_every_kind_has_its_text_and_every_text_its_kind(self):
        folder = edition("open").data / "media/kinds"
        self.assertEqual({path.stem for path in folder.glob("*")}, set(KINDS))
        self.assertEqual(len(KINDS), len(set(KINDS)))

    def test_a_kind_set_by_hand_is_not_what_the_rules_say_anyway(self):
        data = edition("open").data
        catalog = tree.read_named(data)
        events = {str(event["id"]): event for event in catalog["events"]}
        names = {place["id"]: place["name_ja"] for place in catalog["places"]}
        for number, kind in tree.read_json(data / "kind_fixes.json").items():
            event = events[number]
            self.assertNotEqual(stories.kind_of(event, names[event["place"]]), kind, event["name_ja"])


class PrivateTextTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.private = Path(folder.name)
        self.folders = (edition("open", SAMPLE).data, self.private)

    def attached(self) -> dict:
        catalog = tree.read_named(*self.folders)
        stories.attach(catalog, self.folders)
        return catalog

    def test_a_private_text_may_belong_to_a_public_place(self):
        tree.write_json(tree.town_file(self.private, "media/place_texts", "28106"), {"1187": STORY})
        told = {place["id"] for place in self.attached()["places"] if place["story"]}
        self.assertEqual(told, {1187, 1199})

    def test_a_text_needs_a_known_place_and_a_known_kind(self):
        path = tree.town_file(self.private, "media/place_texts", "28106")
        tree.write_json(path, {"5": STORY})
        with self.assertRaisesRegex(ValueError, "unknown places"):
            self.attached()
        path.unlink()
        tree.write_json(self.private / "media/kinds/unheard_of.json", STORY)
        with self.assertRaisesRegex(ValueError, "unknown kinds"):
            self.attached()

    def test_a_kind_can_be_set_by_hand_for_a_known_festival(self):
        tree.write_json(self.private / "kind_fixes.json", {"1205": "danjiri"})
        self.assertEqual({event["id"]: event["festival_kind"] for event in self.attached()["events"]}[1205], "danjiri")
        for wrong in ({"5": "danjiri"}, {"1205": "unheard_of"}):
            tree.write_json(self.private / "kind_fixes.json", wrong)
            with self.assertRaisesRegex(ValueError, "kind_fixes"):
                self.attached()

    def test_our_own_text_names_all_its_pages_and_the_most_cited_first(self):
        article = "https://ja.wikipedia.org/wiki/%E8%A6%8B%E6%9C%AC_(%E7%A5%AD)"
        facts = [
            {"source_name": name, "source_url": address, "source_revision": revision}
            for name, address, revision in (
                ("町のサイト", "https://example.jp/a", None),
                *[("Wikipedia", article, "1")] * 2,
            )
        ]
        own = {"lang": "ja", "about": "見本", "origin": "own", "source_name": None, "source_url": None}
        told = stories.with_sources(own, facts)
        self.assertEqual(
            told["sources"],
            [
                {"name": "Wikipedia", "title": "見本 (祭)", "url": article, "revision": "1"},
                {"name": "町のサイト", "title": None, "url": "https://example.jp/a", "revision": None},
            ],
        )
        self.assertIsNone(told["source_url"])
        self.assertNotEqual(rows.written(told), rows.written(stories.with_sources(own, facts[1:])))
        borrowed = own | {"origin": "adapted", "source_url": "https://example.jp/c"}
        self.assertEqual(stories.with_sources(borrowed, facts), borrowed)
        self.assertNotIn(b"sources", rows.written(borrowed))


class DatabaseTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)
        self.catalog, self.reference = build_db.load("open", SAMPLE)

    def built(self, name: str, catalog: dict) -> Path:
        build_db.build(catalog, self.reference, self.folder / name)
        return self.folder / name

    def test_only_kinds_that_a_festival_has_are_kept(self):
        fireworks = [event for event in self.catalog["events"] if event["festival_kind"] == "fireworks"]
        with closing(sqlite3.connect(self.built("a", self.catalog | {"events": fireworks}))) as connection:
            kinds = connection.execute("SELECT kind, lang, name FROM kind_text ORDER BY id").fetchall()
            text, name = connection.execute("SELECT content_sha256, source_name FROM place_text").fetchone()
        self.assertEqual(kinds, [("fireworks", "ja", "花火大会"), ("fireworks", "en", "Fireworks display")])
        self.assertEqual((len(text), name), (64, "Wikipedia"))

    def test_a_changed_kind_text_changes_the_hash_of_the_first_tables_alone(self):
        changed = copy.deepcopy(self.catalog)
        changed["kinds"]["bon_dance"]["en"]["about"] = "Sample: another text."
        old, new = self.built("a", self.catalog), self.built("b", changed)
        with delta.open_read(old) as before, delta.open_read(new) as after:
            self.assertNotEqual(build_db.content_hash(before), build_db.content_hash(after))
            self.assertEqual(build_db.content_hash(after), delta.meta(after)["content_sha256"])
            tables = delta.difference(before, after)["tables"]
            dances = after.execute("SELECT count(*) FROM event WHERE festival_kind = 'bon_dance'").fetchone()[0]
        self.assertEqual(set(tables), {"event", "kind_text"})
        self.assertEqual((len(tables["event"]["upsert"]), len(tables["kind_text"]["upsert"])), (dances, 1))
        self.assertNotIn("kind_text", build_db.CONTENT_TABLES)

    def test_a_festival_without_any_text_has_no_digest(self):
        for event in self.catalog["events"]:
            event["festival_kind"] = "danjiri"
        with closing(sqlite3.connect(self.built("a", self.catalog))) as connection:
            told = connection.execute("SELECT place_id FROM event WHERE texts_sha256 IS NOT NULL").fetchall()
        self.assertEqual(set(told), {(1199,)})

    def test_the_catalogue_files_do_not_keep_what_was_attached(self):
        written = tree.write_events(self.folder, self.catalog)
        towns = [json.loads(path.read_text(encoding="utf-8")) for path in written]
        self.assertFalse([event for town in towns for event in town["events"] if "festival_kind" in event])
        self.assertFalse([place for town in towns for place in town["places"] if "story" in place])


if __name__ == "__main__":
    unittest.main()
