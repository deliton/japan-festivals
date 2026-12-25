import tempfile
import unittest
from http.client import IncompleteRead
from importlib.util import find_spec
from pathlib import Path
from unittest import mock

from copy_list import copy_all, copy_path, widen, widths_for
from region import read, write
from take_down import take_down

SIZE = {"width": 1280, "height": 853}


def page(name):
    return f"https://commons.wikimedia.org/wiki/File:{name}.jpg"


def row(number, kind="place", clearance="licence", name=None):
    return {"id": number, "kind": kind, "clearance": clearance, "page_url": page(name or number)}


class CopyTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.made, self.broken = [], []
        self.rows(row(1), row(2, "event"), row(3, clearance="site_terms"), row(4, clearance=None))

    def rows(self, *rows):
        write(self.root / "data" / "media" / "images" / "27" / "27127.json", list(rows))

    def make(self, root, code, image):
        if image["page_url"] in self.broken:
            raise IncompleteRead(b"")
        self.made.append(image["id"])
        for width in (640, 1280):
            path = copy_path(root, code, image["id"], width)
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(b"x")
        return SIZE

    def copy(self, most=None):
        return copy_all("27", self.make, self.root, most)

    def listed(self):
        return read(self.root / "data" / "media" / "copies" / "27.json")

    def files(self):
        return sorted(path.name for path in (self.root / "public" / "photos" / "27").glob("*"))

    def test_only_open_licences_are_copied_and_festivals_come_first(self):
        self.assertEqual(self.copy(most=1)["left"], 1)
        self.assertEqual(self.made, [2])
        self.assertEqual(
            self.copy(), {"copied": 2, "left": 0, "failed": {}, "removed files": 0, "bytes": 4} | {"no longer wide": []}
        )
        self.assertEqual(self.made, [2, 1])
        self.assertEqual(self.listed(), {str(number): {"page_url": page(number), **SIZE} for number in (1, 2)})

    def test_a_photo_that_lost_its_row_loses_its_copies(self):
        self.copy()
        self.rows(row(1))
        self.assertEqual(self.copy()["removed files"], 2)
        self.assertEqual(self.files(), ["1-1280.webp", "1-640.webp"])

    def test_taking_a_picture_down_deletes_its_copies(self):
        self.copy()
        found = take_down(2, "2026-12-25", self.root)
        self.assertEqual(self.files(), ["1-1280.webp", "1-640.webp"])
        self.assertEqual(list(self.listed()), ["1"])
        self.assertIn("public/photos/27/2-640.webp", found["files"])

    def test_a_photo_of_a_place_may_have_only_the_small_size(self):
        def make_small(root, code, image):
            size = self.make(root, code, image)
            copy_path(root, code, image["id"], 1280).unlink()
            return size | {"width": 640, "small": True}

        self.assertEqual((widths_for("place"), widths_for("event")), ((640,), (640, 1280)))
        self.rows(row(1))
        copy_all("27", make_small, self.root)
        self.copy()
        self.assertEqual((self.files(), self.made), (["1-640.webp"], [1]))
        with self.assertRaises(ValueError):
            widen("27", ["1"], make_small, self.root)
        self.rows(row(1, "event"))
        self.copy()
        self.assertEqual(self.files(), ["1-1280.webp", "1-640.webp"])

    def test_two_pictures_that_swap_numbers_are_copied_again(self):
        self.copy()
        self.made.clear()
        self.rows(row(1, name="2"), row(2, name="1"))
        self.assertEqual((self.copy()["left"], sorted(self.made)), (0, [1, 2]))
        self.assertEqual(self.listed()["1"]["page_url"], page(2))

    def test_a_picture_that_fails_does_not_stop_the_others(self):
        self.broken = [page(2)]
        report = self.copy()
        self.assertEqual((report["copied"], report["left"], list(report["failed"])), (1, 1, ["2"]))

    def test_a_wide_copy_stays_until_its_photo_changes(self):
        def make_wide(root, code, image):
            copy_path(root, code, image["id"], 1920).write_bytes(b"x")
            return {"width": 1920, "height": 1280}

        self.copy()
        with self.assertRaises(ValueError):
            widen("27", ["3"], make_wide, self.root)
        widen("27", ["2"], make_wide, self.root)
        self.copy()
        self.assertEqual(self.listed()["2"]["wide"], {"width": 1920, "height": 1280})
        self.assertIn("2-1920.webp", self.files())
        copy_path(self.root, "27", 2, 1920).unlink()
        self.assertEqual(self.copy()["no longer wide"], ["2"])
        self.assertNotIn("wide", self.listed()["2"])

    def test_copies_missing_from_the_list_are_deleted_too(self):
        self.copy()
        write(self.root / "data" / "media" / "copies" / "27.json", {})
        take_down(2, "2026-12-25", self.root)
        self.assertEqual(self.files(), ["1-1280.webp", "1-640.webp"])

    def test_an_entry_with_no_page_or_no_file_is_made_again(self):
        self.copy()
        write(self.root / "data" / "media" / "copies" / "27.json", {"1": SIZE, "2": self.listed()["2"]})
        copy_path(self.root, "27", 2, 640).unlink()
        self.made.clear()
        self.assertEqual((self.copy()["left"], sorted(self.made)), (0, [1, 2]))


@unittest.skipUnless(find_spec("PIL"), "needs Pillow")
class PackedTest(unittest.TestCase):
    def test_a_picture_too_heavy_for_the_limit_becomes_narrower(self):
        import copies
        from PIL import Image

        noise = Image.effect_noise((320, 240), 200).convert("RGB")
        with mock.patch.object(copies, "LARGEST", 12_000):
            content, picture = copies.packed(noise)
        self.assertLessEqual(len(content), 12_000)
        self.assertLess(picture.width, 320)
        self.assertAlmostEqual(picture.width / picture.height, 4 / 3, places=1)
