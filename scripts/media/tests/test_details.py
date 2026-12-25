import unittest
from unittest import mock

import client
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


if __name__ == "__main__":
    unittest.main()
