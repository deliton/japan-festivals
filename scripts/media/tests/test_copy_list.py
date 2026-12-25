import tempfile
import unittest
from pathlib import Path

from copy_list import copy_all, copy_path
from region import read, write
from take_down import take_down

SIZE = {"width": 1280, "height": 853}


def row(number, kind="place", clearance="licence"):
    page = f"https://commons.wikimedia.org/wiki/File:{number}.jpg"
    return {"id": number, "kind": kind, "clearance": clearance, "page_url": page}


class CopyTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.made = []
        self.rows(row(1), row(2, "event"), row(3, clearance="site_terms"), row(4, clearance=None))

    def rows(self, *rows):
        write(self.root / "data" / "media" / "images" / "27" / "27127.json", list(rows))

    def make(self, root, code, image):
        self.made.append(image["id"])
        for width in (640, 1280):
            path = copy_path(root, code, image["id"], width)
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(b"x")
        return SIZE

    def copy(self, most=None):
        return copy_all("27", self.make, self.root, most)

    def files(self):
        return sorted(path.name for path in (self.root / "public" / "photos" / "27").glob("*"))

    def test_only_open_licences_are_copied_and_festivals_come_first(self):
        self.assertEqual(self.copy(most=1)["left"], 1)
        self.assertEqual(self.made, [2])
        self.assertEqual(self.copy(), {"copied": 2, "left": 0, "removed files": 0, "bytes": 4})
        self.assertEqual(self.made, [2, 1])
        self.assertEqual(read(self.root / "data" / "media" / "copies" / "27.json"), {"1": SIZE, "2": SIZE})

    def test_a_photo_that_lost_its_row_loses_its_copies(self):
        self.copy()
        self.rows(row(1))
        self.assertEqual(self.copy()["removed files"], 2)
        self.assertEqual(self.files(), ["1-1280.webp", "1-640.webp"])

    def test_taking_a_picture_down_deletes_its_copies(self):
        self.copy()
        found = take_down(2, "2026-12-25", self.root)
        self.assertEqual(self.files(), ["1-1280.webp", "1-640.webp"])
        self.assertEqual(list(read(self.root / "data" / "media" / "copies" / "27.json")), ["1"])
        self.assertIn("public/photos/27/2-640.webp", found["files"])
