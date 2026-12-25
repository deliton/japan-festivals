import gzip
import hashlib
import json
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

import build_db
import delta
import published
from editions import SAMPLE


class DeltaStepTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)

    def step(self, old: str, new: str, schema: int = build_db.SCHEMA_VERSION) -> Path:
        change = {"format": delta.FORMAT, "schema_version": schema, "from": old, "to": new}
        path = self.folder / f"delta-{old}-{new}.json.gz"
        path.write_bytes(delta.pack(json.dumps(change).encode()))
        return path

    def found(self, target: str, *steps: tuple) -> set[tuple[str, str]]:
        files = [self.step(*step) for step in steps]
        return {(step["from"], step["to"]) for step in delta.steps_to(files, target, build_db.SCHEMA_VERSION)}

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
        fresh = work / "fresh.sqlite"
        build_db.build(self.catalog, self.reference, fresh)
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
