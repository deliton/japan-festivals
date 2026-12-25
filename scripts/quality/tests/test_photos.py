import json
import tempfile
import unittest
from pathlib import Path

from photos import errors_in
from settings import load

CONFIG = load()


def picture(width, height, more=b""):
    body = b"WEBPVP8 " + bytes(10) + width.to_bytes(2, "little") + height.to_bytes(2, "little") + more
    return b"RIFF" + len(body).to_bytes(4, "little") + body


SMALL, BIG = picture(640, 427), picture(1280, 853)
COPY = {"page_url": "https://x", "width": 1280, "height": 853}
ROW = {
    "id": 271270001,
    "clearance": "licence",
    "licence": "CC BY-SA 4.0",
    "licence_url": "https://x",
    "author": "A",
    "page_url": "https://x",
}
PAIR = ("27/271270001-640.webp", "27/271270001-1280.webp")


class PhotoTests(unittest.TestCase):
    def errors(self, files, row=ROW, listed=("271270001",), copy=COPY):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            contents = {f"public/photos/{name}": content for name, content in files.items()}
            contents["data/media/images/27/27127.json"] = json.dumps([row]).encode()
            contents["data/media/copies/27.json"] = json.dumps(dict.fromkeys(listed, copy)).encode()
            for name, content in contents.items():
                (root / name).parent.mkdir(parents=True, exist_ok=True)
                (root / name).write_bytes(content)
            return errors_in(root, sorted(contents), CONFIG)

    def test_a_pair_with_its_credit_is_fine(self):
        self.assertEqual(self.errors(dict(zip(PAIR, (SMALL, BIG), strict=True)) | {"README.md": b"# Photos"}), [])

    def test_a_photo_needs_a_row_with_an_open_licence_and_an_author(self):
        files = dict(zip(PAIR, (SMALL, BIG), strict=True))
        for change in ({"id": 5}, {"clearance": "site_terms"}, {"licence": "CC BY-NC 4.0"}, {"author": None}):
            self.assertEqual(len(self.errors(files, ROW | change)), 2, change)

    def test_a_heavy_file_or_another_format_is_refused(self):
        heavy = picture(1280, 853, bytes(CONFIG["images"]["copies"]["maxBytes"]))
        self.assertEqual(len(self.errors({PAIR[0]: SMALL, PAIR[1]: heavy})), 1)
        self.assertEqual(len(self.errors({PAIR[0]: SMALL, PAIR[1]: b"\xff\xd8\xff\xe0 a photo"})), 2)

    def test_a_name_of_its_own_is_refused(self):
        files = dict(zip(PAIR, (SMALL, BIG), strict=True))
        for name in ("danjiri.webp", "27/danjiri.jpg", "27/271270001-800.webp", "27/a/271270001-640.webp"):
            self.assertEqual(len(self.errors(files | {name: BIG})), 1, name)

    def test_a_copy_of_another_picture_than_the_credited_one_is_refused(self):
        files = dict(zip(PAIR, (SMALL, BIG), strict=True))
        self.assertEqual(len(self.errors(files, copy=COPY | {"page_url": "https://y"})), 2)
        self.assertEqual(len(self.errors(files, copy=COPY | {"width": 960})), 2)
        self.assertEqual(len(self.errors(files, copy={})), 3)

    def test_a_damaged_file_or_a_small_one_of_another_picture_is_refused(self):
        self.assertEqual(len(self.errors({PAIR[0]: SMALL, PAIR[1]: BIG + b"xx"})), 1)
        self.assertEqual(len(self.errors({PAIR[0]: BIG, PAIR[1]: BIG})), 1)
        self.assertEqual(len(self.errors({PAIR[0]: picture(480, 640), PAIR[1]: BIG})), 1)

    def test_a_wide_copy_is_in_the_list_with_its_size(self):
        wide, copy = "27/271270001-1920.webp", COPY | {"wide": {"width": 1920, "height": 1279}}
        files = dict(zip(PAIR, (SMALL, BIG), strict=True))
        self.assertEqual(self.errors(files | {wide: picture(1920, 1279)}, copy=copy), [])
        self.assertEqual(len(self.errors(files, copy=copy)), 1)
        self.assertEqual(len(self.errors(files | {wide: picture(1920, 1279)})), 2)
        self.assertEqual(len(self.errors(files | {wide: picture(1279, 1920)}, copy=copy)), 1)

    def test_a_photo_with_only_the_small_size_has_no_big_one(self):
        copy, place = COPY | {"width": 640, "height": 427, "small": True}, ROW | {"kind": "place"}
        self.assertEqual(self.errors({PAIR[0]: SMALL}, place, copy=copy), [])
        self.assertEqual(len(self.errors({PAIR[0]: SMALL}, ROW | {"kind": "event"}, copy=copy)), 1)
        self.assertEqual(len(self.errors({PAIR[0]: picture(640, 400)}, place, copy=copy)), 1)
        self.assertEqual(len(self.errors(dict(zip(PAIR, (SMALL, BIG), strict=True)), place, copy=copy)), 2)

    def test_the_folder_and_the_list_agree(self):
        self.assertEqual(len(self.errors({PAIR[0]: SMALL})), 1)
        self.assertEqual(len(self.errors(dict(zip(PAIR, (SMALL, BIG), strict=True)), listed=())), 2)
        self.assertEqual(len(self.errors({})), 2)
