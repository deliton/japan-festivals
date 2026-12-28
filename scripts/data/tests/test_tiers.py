import unittest

import tiers
from editions import SAMPLE, edition

HERITAGE = {"name": "祭", "since": 1978}
KNOWN = {
    "heritage": {"page": "重要無形民俗文化財", "revision": "1"},
    "lists": {"fire": {"ja": "日本三大火祭り", "en": "the three", "page": "日本三大一覧", "revision": "2"}},
}
SOURCES = {"city": {"name_ja": "市", "name_en": "City"}}


def crowd(people: int, **rest: object) -> dict:
    return {"visitors": {"people": people, "year": 2025, "source": "city", "url": "https://city.jp/a"} | rest}


def article(languages: int | None = None) -> dict:
    return {"article": {"title": "祭"} | ({"languages": languages} if languages else {})}


class TierTests(unittest.TestCase):
    def test_the_rule(self):
        heritage, show = {"heritage": HERITAGE}, {"shows": [{}]}
        for tier, evidence in (
            (3, heritage | {"lists": ["fire"]} | crowd(30_001)),
            (3, heritage | article(4) | crowd(200_000)),
            (3, heritage | crowd(300_000)),
            (3, {"television": show, "unmissable": True}),
            (2, heritage | {"lists": ["fire"]} | crowd(30_000)),
            (2, heritage | article(4)),
            (2, heritage | crowd(30_000)),
            (2, crowd(500_000)),
            (2, {"television": show}),
            (2, heritage | crowd(300_000) | {"unmissable": False}),
            (2, {"television": show, "unmissable": False}),
            (1, crowd(100_000) | {"unmissable": True}),
            (1, article() | {"unmissable": False}),
            (1, heritage | crowd(29_999)),
            (1, heritage | article(3)),
            (1, crowd(100_000)),
            (1, article()),
            (1, article() | crowd(10_000)),
            (0, article() | crowd(9_999)),
            (0, crowd(99_999)),
            (0, {}),
        ):
            self.assertEqual(tiers.tier_of(evidence), tier, evidence)

    def test_television_never_lowers_a_rank(self):
        evidence = {"heritage": HERITAGE, "television": {"shows": [{}]}} | crowd(300_000)
        self.assertEqual(tiers.tier_of(evidence), 3)

    def test_the_crowd_of_a_long_event_counts_two_weeks(self):
        self.assertEqual(tiers.crowd(crowd(1_000_000, days=28)), 500_000)
        self.assertEqual(tiers.crowd(crowd(1_000_000, days=3)), 1_000_000)
        self.assertIsNone(tiers.crowd({}))


class ReasonTests(unittest.TestCase):
    def reasons(self, evidence: dict) -> list[dict]:
        return tiers.reasons(evidence, KNOWN, SOURCES)

    def test_every_reason_is_in_both_languages_and_names_its_page(self):
        show = {"network": {"ja": "NHK", "en": "NHK"}, "year": 2025, "source": "city", "url": "https://city.jp/tv"}
        evidence = {"heritage": HERITAGE | {"unesco": 2016}, "lists": ["fire"], **article(5), **crowd(400_000)}
        evidence["television"] = {"since": 2004, "shows": [show, show | {"programme": "新日本風土記"}]}
        found = self.reasons(evidence)
        self.assertEqual(
            [row["criterion"] for row in found],
            ["heritage", "list", "article", "television", "television", "television", "visitors"],
        )
        for row in found:
            self.assertTrue(row["counts"] and all(row.values()), row)
            self.assertTrue(row["source_url"].startswith("https://"), row)

    def test_a_crowd_says_when_and_how_it_was_counted(self):
        def words(**rest: object) -> tuple[str, str]:
            [row] = self.reasons(crowd(123_000, **rest))
            return row["statement_ja"], row["statement_en"]

        self.assertEqual(words(), ("2025年の来場者は約12万3000人", "About 123,000 people in 2025"))
        self.assertEqual(
            words(days=3), ("2025年の来場者は3日間で約12万3000人", "About 123,000 people over 3 days in 2025")
        )
        eve = {"ja": "宵山", "en": "the eve"}
        self.assertEqual(words(of=eve), ("2025年の宵山の人出は約12万3000人", "About 123,000 people on the eve in 2025"))

    def test_a_small_crowd_is_shown_and_does_not_count(self):
        [row] = self.reasons(crowd(8_000))
        self.assertEqual((row["counts"], row["statement_ja"]), (0, "2025年の来場者は約8000人"))

    def test_an_article_in_fewer_than_four_languages_is_shown_and_does_not_count(self):
        for languages, counts in ((2, 0), (3, 0), (4, 1)):
            [row] = self.reasons(article(languages))
            told = f"{languages}言語のウィキペディアに、この行事の記事があります"
            self.assertEqual((row["counts"], row["statement_ja"]), (counts, told))


class CatalogueTests(unittest.TestCase):
    def test_every_festival_with_evidence_reaches_a_rank(self):
        ranks = tiers.read((edition("open").data,))["festivals"]
        self.assertEqual([number for number, evidence in ranks.items() if not tiers.tier_of(evidence)], [])

    def test_a_rank_of_a_festival_that_is_not_here_stops_the_build(self):
        with self.assertRaisesRegex(ValueError, "1045"):
            tiers.attach({"events": []}, (SAMPLE / "data",), {})
