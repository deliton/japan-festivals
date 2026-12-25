import unittest
from unittest import mock

import client
from discover import articles_of, tree


def member(title, space=0):
    return {"title": title, "ns": space}


class DiscoverTest(unittest.TestCase):
    def test_a_category_tree_is_walked_once_and_to_its_depth(self):
        pages = {
            "Category:Top": [member("File:A.jpg", 6), member("Category:Below", 14)],
            "Category:Below": [member("File:B.jpg", 6), member("Category:Top", 14), member("Category:Deep", 14)],
            "Category:Deep": [member("File:C.jpg", 6)],
        }

        def answer(url, **asked):
            return [{"query": {"categorymembers": pages[asked["cmtitle"]]}}]

        with mock.patch.object(client, "mediawiki", side_effect=answer) as asked:
            found = tree("https://example.org", ["Category:Top"], 1)
        self.assertEqual(found, {"File:A.jpg": {"Category:Top"}, "File:B.jpg": {"Category:Below"}})
        self.assertEqual(asked.call_count, 2)

    def test_an_article_keeps_its_revision(self):
        revision = {"revid": 7, "timestamp": "2026-12-25", "slots": {"main": {"content": "text"}}}
        answers = [{"query": {"pages": [{"title": "祭", "revisions": [revision]}, {"title": "無", "missing": True}]}}]
        with mock.patch.object(client, "mediawiki", return_value=answers):
            self.assertEqual(
                articles_of(["祭", "無"]), {"祭": {"revision": 7, "read_at": "2026-12-25", "text": "text"}}
            )


if __name__ == "__main__":
    unittest.main()
