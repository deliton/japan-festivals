import tempfile
import unittest
from pathlib import Path
from unittest import mock

import client
import details
import region
from details import details_of


class DetailsTest(unittest.TestCase):
    def test_every_part_of_the_answer_is_read_and_names_stay_as_asked(self):
        answers = [
            {
                "query": {
                    "normalized": [{"from": "File:a.jpg", "to": "File:A.jpg"}],
                    "pages": [{"title": "File:A.jpg", "imageinfo": [{"width": 1}]}, {"title": "File:Gone.jpg"}],
                }
            },
            {"query": {"pages": [{"title": "File:B.jpg", "imageinfo": [{"width": 2}]}]}},
        ]
        with mock.patch.object(client, "mediawiki", return_value=answers):
            found = details_of(["File:a.jpg", "File:B.jpg", "File:Gone.jpg"])
        self.assertEqual(found, {"File:a.jpg": {"width": 1}, "File:B.jpg": {"width": 2}})

    def test_a_reviewed_picture_is_asked_for_though_no_search_found_it(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            with mock.patch.object(region, "WORK", root), mock.patch.object(details, "MEDIA", root):
                osaka = region.Region("27", "大阪府", "Osaka", "Q1", (), (), ())
                region.write(osaka.work / "files.json", {"File:A.jpg": []})
                region.write(root / "reviews" / "27.json", [{"file": "File:B.jpg"}])
                with mock.patch.object(details, "details_of", side_effect=lambda titles: dict.fromkeys(titles, {})):
                    self.assertEqual(details.collect(osaka), {"details": 2, "no answer": []})


if __name__ == "__main__":
    unittest.main()
