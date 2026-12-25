import json
import tempfile
import unittest
from pathlib import Path

from photos import errors_in
from settings import load

CONFIG = load()
PICTURE = b"RIFF\x10\x00\x00\x00WEBPVP8 " + bytes(10) + b"\x00\x05\x55\x03"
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
        self.assertEqual(self.errors(dict.fromkeys(PAIR, PICTURE) | {"README.md": b"# Photos"}), [])

    def test_a_photo_needs_a_row_with_an_open_licence_and_an_author(self):
        files = dict.fromkeys(PAIR, PICTURE)
        for change in ({"id": 5}, {"clearance": "site_terms"}, {"licence": "CC BY-NC 4.0"}, {"author": None}):
            self.assertEqual(len(self.errors(files, ROW | change)), 2, change)

    def test_a_heavy_file_or_another_format_is_refused(self):
        heavy = PICTURE + bytes(CONFIG["images"]["copies"]["maxBytes"])
        self.assertEqual(len(self.errors({PAIR[0]: PICTURE, PAIR[1]: heavy})), 1)
        self.assertEqual(len(self.errors({PAIR[0]: PICTURE, PAIR[1]: b"\xff\xd8\xff\xe0 a photo"})), 2)

    def test_a_name_of_its_own_is_refused(self):
        files = dict.fromkeys(PAIR, PICTURE)
        for name in ("danjiri.webp", "27/danjiri.jpg", "27/271270001-800.webp", "27/a/271270001-640.webp"):
            self.assertEqual(len(self.errors(files | {name: PICTURE})), 1, name)

    def test_a_copy_of_another_picture_than_the_credited_one_is_refused(self):
        files = dict.fromkeys(PAIR, PICTURE)
        self.assertEqual(len(self.errors(files, copy=COPY | {"page_url": "https://y"})), 2)
        self.assertEqual(len(self.errors(files, copy=COPY | {"width": 960})), 1)
        self.assertEqual(len(self.errors(files, copy={})), 3)

    def test_the_folder_and_the_list_agree(self):
        self.assertEqual(len(self.errors({PAIR[0]: PICTURE})), 1)
        self.assertEqual(len(self.errors(dict.fromkeys(PAIR, PICTURE), listed=())), 2)
        self.assertEqual(len(self.errors({})), 2)
