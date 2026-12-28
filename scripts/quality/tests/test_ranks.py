import unittest

from ranks import rank_errors

SOURCES = {
    "city": {"match": "city.jp", "terms": "CC-BY-4.0", "use": "open"},
    "guide": {"match": "guide.com", "terms": "reserved", "use": "not_allowed"},
    "other": {"match": "", "terms": "unstated", "use": "facts_only"},
}
BY = {"ja": "新聞", "en": "Newspaper"}
CROWD = {"people": 400000, "year": 2025, "source": "city", "url": "https://www.city.jp/a"}
SHOW = {"network": BY, "year": 2025, "source": "other", "by": BY, "url": "https://tv.example.jp/a"}


def errors_of(evidence: dict, number: str = "1") -> list[str]:
    ranks = {"lists": {"japan_fire": {}}, "festivals": {number: evidence}}
    return rank_errors(ranks, {1}, SOURCES)


class RankTests(unittest.TestCase):
    def test_a_rank_with_its_evidence_and_its_page_is_fine(self):
        for evidence in (
            {"visitors": CROWD},
            {"lists": ["japan_fire"]},
            {"heritage": {"name": "祭", "since": 1978}},
            {"article": {"title": "祭"}},
            {"television": {"shows": [SHOW]}},
            {"television": {"shows": [SHOW]}, "unmissable": True},
            {"visitors": CROWD, "unmissable": False},
        ):
            self.assertEqual(errors_of(evidence), [], evidence)

    def test_what_nobody_can_check_is_refused(self):
        for evidence in (
            {},
            {"visitors": CROWD | {"source": "unknown"}},
            {"visitors": CROWD | {"url": "https://elsewhere.jp/a"}},
            {"visitors": CROWD | {"source": "guide", "url": "https://guide.com/a"}},
            {"lists": ["world_fire"]},
            {"television": {"shows": []}},
            {"visitors": CROWD, "unmissable": True},
            {"television": {"shows": [SHOW | {"by": None}]}},
            {"television": {"shows": [SHOW | {"url": "on television"}]}},
        ):
            self.assertEqual(len(errors_of(evidence)), 1, evidence)
        self.assertEqual(len(errors_of({"visitors": CROWD}, "2")), 1)
