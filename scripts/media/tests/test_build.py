import tempfile
import unittest
from pathlib import Path
from unittest import mock

import region
from region import Region, read, write
from take_down import take_down

from build import MOST_PER_FESTIVAL, build, chosen, links_of, texts_of

SUBJECTS = {
    "tenjin": {"municipality": "27127", "events": [271270001, 271270002]},
    "waiting": {"municipality": "27127", "events": []},
}
KNOWN = {
    "events": [{"id": 271270001}],
    "places": [{"id": 5, "wikidata": "Q1", "municipality": "27120"}, {"id": 6, "wikidata": None, "municipality": "1"}],
}
OSAKA = Region("27", "大阪府", "Osaka", "Q1", (), (), ())
TODAY = "2026-12-25"


def review(name, use="event", of="tenjin", rank=0, **more):
    row = {"file": name, "of": of, "use": use, "reason": None, "rank": rank, "focus": None}
    return row | {"caption_ja": "祭り", "caption_en": "Festival", "looked_on": TODAY} | more


def details(**fields):
    named = {"Artist": "A", "LicenseShortName": "CC0", "LicenseUrl": "https://x"} | fields
    return {
        "url": "https://x/a.jpg",
        "width": 9,
        "height": 9,
        "extmetadata": {name: {"value": value} for name, value in named.items()},
    }


def story(about="祭り"):
    words = {"about": about, "history": None, "history_subject": None}
    return {"facts": [{"key": "origin"}], "ja": words, "en": words}


class ChoiceTest(unittest.TestCase):
    def setUp(self):
        self.links = links_of(SUBJECTS, KNOWN, {5: "Q1"})

    def test_a_festival_picture_and_a_place_picture_go_to_their_own_towns(self):
        towns = chosen([review("File:A.jpg"), review("File:B.jpg", "place", "Q1")], self.links)
        linked = {town: [row["linked"] for row in rows] for town, rows in towns.items()}
        self.assertEqual(linked, {"27127": [[271270001]], "27120": [[5]]})

    def test_a_place_named_by_its_id_keeps_its_picture_when_it_gets_an_item(self):
        towns = chosen([review("File:A.jpg", "place", "place:6"), review("File:B.jpg", "place", "place:5")], self.links)
        self.assertEqual(
            {town: [row["linked"] for row in rows] for town, rows in towns.items()}, {"1": [[6]], "27120": [[5]]}
        )

    def test_an_event_the_catalogue_lacks_is_left_out(self):
        self.assertEqual(self.links.events, {"tenjin": [271270001], "waiting": []})

    def test_a_dropped_or_spare_or_unlinked_picture_stays_out(self):
        rows = [review("File:A.jpg", "dropped"), review("File:B.jpg", "spare"), review("File:C.jpg", of="waiting")]
        self.assertEqual(chosen(rows, self.links), {})

    def test_the_best_pictures_come_first_and_the_rest_is_cut(self):
        rows = [review(f"File:{rank}.jpg", rank=rank) for rank in range(MOST_PER_FESTIVAL + 3, 0, -1)]
        kept = chosen(rows, self.links)["27127"]
        self.assertEqual([row["rank"] for row in kept], list(range(1, MOST_PER_FESTIVAL + 1)))

    def test_a_story_without_text_gives_no_row(self):
        half = {"ja": {"about": "祭り", "history": None, "history_subject": None}, "en": {"about": None}}
        rows = texts_of(half)
        self.assertEqual([(row["lang"], row["origin"], row["licence"]) for row in rows], [("ja", "own", "own")])


class FilesTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.media = self.root / "data" / "media"
        patch = mock.patch.object(region, "WORK", self.root / "work")
        patch.start()
        self.addCleanup(patch.stop)
        write(self.root / "data" / "catalog" / "27" / "27127.json", KNOWN)
        write(self.media / "subjects" / "27.json", SUBJECTS)
        write(self.media / "stories" / "27" / "27127.json", {"tenjin": story(), "waiting": story()})

    def build(self, *rows, today=TODAY, picture=None):
        write(OSAKA.work / "details.json", {row["file"]: picture or details() for row in rows})
        write(self.media / "reviews" / "27.json", list(rows))
        return build(OSAKA, today, self.root, self.media)

    def images(self, town="27127", tree="data"):
        path = self.root / tree / "media" / "images" / "27" / f"{town}.json"
        return {image["page_url"].rsplit(":", 1)[1]: image for image in read(path)} if path.exists() else {}

    def test_a_place_is_never_linked_to_a_festival(self):
        self.build(review("File:B.jpg", "place", "Q1"))
        image = self.images("27120")["B.jpg"]
        self.assertEqual((image["kind"], image["events"], image["places"]), ("place", [], [5]))

    def test_a_picture_with_no_author_is_not_cleared(self):
        self.build(review("File:A.jpg"), picture=details(Artist=""))
        image = self.images()["A.jpg"]
        self.assertEqual((image["clearance"], image["cleared_on"]), (None, None))
        self.assertIn("author", image["note"])

    def test_an_author_read_on_the_page_clears_the_picture(self):
        self.build(review("File:A.jpg", author="B"), picture=details(Artist=""))
        image = self.images()["A.jpg"]
        self.assertEqual((image["author"], image["clearance"]), ("B", "licence"))

    def test_a_number_is_never_used_again(self):
        self.build(review("File:A.jpg"), review("File:B.jpg", rank=1))
        self.build(review("File:A.jpg"))
        self.build(review("File:A.jpg"), review("File:C.jpg", rank=1))
        self.assertEqual(
            {name: image["id"] for name, image in self.images().items()}, {"A.jpg": 271270001, "C.jpg": 271270003}
        )

    def test_rows_written_by_hand_stay_with_their_numbers(self):
        hand = [{"id": 9, "page_url": "https://x/9", "cleared_on": None, "clearance": None}]
        same = {"id": 17, "page_url": "https://commons.wikimedia.org/wiki/File:A.jpg", "clearance": "licence"}
        path = self.media / "images" / "27" / "27127.json"
        write(path, [*hand, same | {"cleared_on": "2026-01-01"}])
        write(self.media / "texts" / "27" / "27127.json", {"5": ["by hand"]})
        self.build()
        self.assertEqual([image["id"] for image in read(path)], [9, 17])
        self.build(review("File:A.jpg"), review("File:B.jpg", rank=1))
        self.assertEqual([image["id"] for image in read(path)], [9, 17, 271270001])
        self.assertEqual(read(path)[1]["cleared_on"], "2026-01-01")
        self.assertEqual(sorted(read(self.media / "texts" / "27" / "27127.json")), ["271270001", "5"])

    def test_a_text_of_a_festival_without_a_story_stays(self):
        write(self.media / "stories" / "27" / "27127.json", {})
        for folder in ("texts", "facts"):
            write(self.media / folder / "27" / "27127.json", {"271270001": ["by hand"]})
        self.build(review("File:A.jpg"))
        for folder in ("texts", "facts"):
            self.assertEqual(read(self.media / folder / "27" / "27127.json"), {"271270001": ["by hand"]})

    def test_a_picture_taken_down_never_comes_back(self):
        rows = [review("File:祭 A.jpg"), review("File:B.jpg", rank=1)]
        self.build(*rows)
        gone = self.images()["%E7%A5%AD_A.jpg"]
        found = take_down(gone["id"], TODAY, self.root)
        self.assertEqual(found["files"], ["data/media/images/27/27127.json"])
        self.assertEqual(list(self.images()), ["B.jpg"])
        self.build(*rows)
        self.assertEqual(list(self.images()), ["B.jpg"])
        listed = read(self.media / "taken_down.json")
        self.assertEqual(listed, [{"id": gone["id"], "page_url": gone["page_url"], "taken_down_on": TODAY}])

    def test_a_private_picture_is_never_named_in_the_public_list(self):
        private = self.root / "private" / "data" / "media"
        page = "https://commons.wikimedia.org/wiki/File:Secret_(a).jpg"
        other = {"id": 8, "page_url": "https://commons.wikimedia.org/wiki/File:Secret_%28a%29.jpg"}
        write(
            private / "images" / "28" / "28101.json",
            [{"id": 7, "page_url": page}, {"id": 9, "page_url": "https://x/9"}],
        )
        write(private / "images" / "28" / "28102.json", [other])
        found = take_down(7, TODAY, self.root)
        self.assertEqual(len(found["files"]), 2)
        self.assertFalse((self.media / "taken_down.json").exists())
        self.assertEqual([row["page_url"] for row in read(private / "taken_down.json")], [page])

    def test_a_row_written_by_hand_does_not_come_back_either(self):
        path = self.media / "images" / "27" / "27127.json"
        row = {"id": 9, "page_url": "https://x/%28a%29", "cleared_on": None, "clearance": None}
        write(path, [row])
        take_down(9, TODAY, self.root)
        write(path, [row | {"page_url": "https://x/(a)"}])
        self.build()
        self.assertFalse(path.exists())

    def test_the_last_picture_of_a_town_takes_its_file_along(self):
        self.build(review("File:A.jpg"))
        take_down(271270001, TODAY, self.root)
        self.assertFalse((self.media / "images" / "27" / "27127.json").exists())

    def test_an_unknown_picture_changes_nothing(self):
        self.build(review("File:A.jpg"))
        with self.assertRaises(SystemExit):
            take_down(5, TODAY, self.root)
        self.assertFalse((self.media / "taken_down.json").exists())

    def test_the_first_day_of_clearance_stays(self):
        self.build(review("File:A.jpg"))
        self.build(review("File:A.jpg"), today="2027-01-01")
        self.assertEqual(self.images()["A.jpg"]["cleared_on"], TODAY)

    def test_a_date_corrected_in_the_review_wins(self):
        self.build(review("File:A.jpg", taken_year=2017, taken_on=None))
        self.assertEqual(self.images()["A.jpg"]["taken_year"], 2017)

    def test_a_picture_of_two_subjects_is_one_row(self):
        two = SUBJECTS | {"waiting": {"municipality": "27127", "events": [271270002]}}
        write(self.media / "subjects" / "27.json", two)
        write(
            self.root / "data" / "catalog" / "27" / "27127.json",
            KNOWN | {"events": [{"id": 271270001}, {"id": 271270002}]},
        )
        self.build(review("File:A.jpg"), review("File:A.jpg", of="waiting"))
        self.assertEqual([image["events"] for image in self.images().values()], [[271270001, 271270002]])

    def test_a_town_with_nothing_left_loses_its_files(self):
        self.build(review("File:A.jpg"))
        write(self.root / "data" / "catalog" / "27" / "27127.json", {"events": [], "places": []})
        self.build(review("File:A.jpg"))
        left = [path for name in ("images", "texts", "facts") for path in (self.media / name).rglob("*.json")]
        self.assertEqual(left, [])

    def test_what_belongs_to_a_private_festival_stays_private(self):
        write(self.root / "data" / "catalog" / "27" / "27127.json", {"events": [], "places": []})
        write(self.root / "private" / "data" / "catalog" / "27" / "27127.json", KNOWN)
        self.assertEqual(self.build(review("File:A.jpg")), {"images": 1, "stories": 1})
        self.assertEqual((len(self.images()), len(self.images(tree="private/data"))), (0, 1))
        self.assertFalse((self.media / "texts").exists())

    def test_texts_and_facts_carry_the_event_id(self):
        self.build()
        texts = read(self.media / "texts" / "27" / "27127.json")
        facts = read(self.media / "facts" / "27" / "27127.json")
        self.assertEqual((list(texts), facts), (["271270001"], {"271270001": [{"key": "origin"}]}))


if __name__ == "__main__":
    unittest.main()
