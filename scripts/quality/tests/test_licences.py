import json
import tempfile
import unittest
from pathlib import Path

from licences import data_errors, history_errors, image_errors, story_errors, text_errors, unfounded_errors
from settings import load
from sources import banned_errors, event_errors, lookup_errors, owner_of, source_errors, unused_place_errors

CONFIG = load()
CITY = {"match": "city.jp", "terms": "CC-BY-4.0", "use": "open", "attribution": "City"}
SHRINE = {"match": "www.shrine.jp", "terms": "reserved", "use": "facts_only", "attribution": None}
GUIDE = {"match": "guide.com", "name_ja": "祭りガイド", "terms": "reserved", "use": "not_allowed", "attribution": None}
OTHER = {"match": "", "terms": "unstated", "use": "facts_only", "attribution": None}
SOURCES = {"city": CITY, "shrine": SHRINE, "guide": GUIDE, "other": OTHER}
PHOTO = {
    "id": 1,
    "clearance": "licence",
    "author": "A",
    "licence": "CC BY-SA 4.0",
    "licence_url": "https://x",
    "source_name": "Commons",
    "page_url": "https://y",
}
TEXT = {
    "lang": "ja",
    "licence": "CC BY-SA 4.0",
    "source_name": "W",
    "source_url": "https://w.org/a",
    "licence_url": "v",
}
PLACE = {"id": 9, "name_ja": "長田神社", "registry": None, "town_ja": "長田町", "precision": "point", "lat": 34.6}


def link(source: str, url: str) -> dict:
    return {"source": source, "url": url, "checked_on": "2026-12-25"}


BY_CITY = {"id": 1, "place": 9, "name_ja": "祭", "sources": [link("city", "https://www.city.jp/a")]}
BY_SHRINE = {
    **{"id": 2, "place": 9, "name_ja": "秋祭り", "rule": "S:10:2", "basis": "shrine", "highlight_ja": None},
    "occurrences": [{"year": 2027, "start": "2027-10-10", "state": "expected"}],
    "sources": [link("shrine", "https://shrine.jp/a")],
}


def errors_of(event: dict, place: dict = PLACE) -> list[str]:
    return event_errors([event], {9: place}, SOURCES)


class SourceTests(unittest.TestCase):
    def test_each_source_says_its_terms_and_its_use(self):
        self.assertEqual(source_errors(SOURCES, CONFIG), [])
        broken = {
            "no terms": SHRINE | {"terms": None},
            "closed licence": SHRINE | {"terms": "CC-BY-NC-4.0"},
            "no credit": CITY | {"attribution": None},
            "no use": {key: value for key, value in SHRINE.items() if key != "use"},
            "unknown use": SHRINE | {"use": "maybe"},
            "open without a licence": SHRINE | {"use": "open"},
            "open without a domain": CITY | {"match": ""},
            "facts only without a domain": SHRINE | {"match": ""},
            "banned without a domain": GUIDE | {"match": ""},
            "banned with an address": GUIDE | {"match": "https://guide.com/a"},
        }
        for name, source in broken.items():
            self.assertEqual(len(source_errors({name: source}, CONFIG)), 1, name)
        for change in ({"use": "not_allowed"}, {"match": "a.jp"}):
            self.assertEqual(len(source_errors({"other": OTHER | change}, CONFIG)), 1, change)

    def test_the_owner_of_a_page_is_the_closest_domain(self):
        sources = SOURCES | {"ward": CITY | {"match": "ward.city.jp"}}
        self.assertEqual(owner_of("https://www.ward.city.jp/a", sources), "ward")
        self.assertEqual(owner_of("https://www.city.jp/a", sources), "city")
        for url in ("https://notcity.jp/a", "https://city.jp.example.com/", "city.jp", None):
            self.assertIsNone(owner_of(url, sources), url)


class FestivalTests(unittest.TestCase):
    def test_name_date_and_place_may_rest_on_any_source_that_allows_facts(self):
        elsewhere = BY_SHRINE | {"sources": [link("other", "http://blog.example.com/a")]}
        shouted = BY_SHRINE | {"name_ja": "踊れ！第13回みんなで盆踊り大会", "official_url": "https://shrine.jp/祭"}
        for event in (BY_CITY, BY_CITY | {"highlight_ja": "花火"}, BY_SHRINE, elsewhere, shouted):
            self.assertEqual(errors_of(event), [])

    def test_a_source_without_a_licence_gives_nothing_more(self):
        fact = {"key": "hours", "ja": "10時から", "source": "shrine"}
        statement = {"criterion": "attendance", "statement_ja": "百万人", "source_url": "https://shrine.jp/b"}
        for extra in (
            {"highlight_ja": "獅子舞"},
            {"note": "parade at 10"},
            {"facts": [fact]},
            {"platinum": [statement]},
            {"platinum": [statement | {"source_url": "https://unknown.jp"}]},
            {"name_ja": "秋祭りです。獅子舞が出ます"},
            {"name_ja": "秋祭り（獅子舞、餅まき）"},
            {"name_ja": "秋祭り 10時から"},
            {"name_ja": "秋祭り 10:30"},
            {"name_ja": ["秋祭り。神輿が出る"]},
            {"official_url": "獅子舞は10時から"},
            {"occurrences": [{"year": 2027, "start": "2027-10-10T10:00"}]},
            {"title_en": "The procession leaves the shrine and goes around the whole town until late at night"},
            {"basis": "the priest said so"},
            {"occurrences": [{"year": 2027, "note": "10:00"}]},
            {"past": [{"year": 2026, "state": "held in the rain"}]},
        ):
            self.assertEqual(len(errors_of(BY_SHRINE | extra)), 1, extra)
        self.assertEqual(len(errors_of(BY_SHRINE, PLACE | {"registry": "6312"})), 1)

    def test_an_open_source_beside_it_does_not_open_the_words(self):
        both = BY_CITY | {"sources": [*BY_CITY["sources"], *BY_SHRINE["sources"]]}
        fact = {"key": "hours", "ja": "10時から", "source": "city"}
        self.assertEqual(errors_of(both | {"facts": [fact]}), [])
        self.assertEqual(len(errors_of(both | {"highlight_ja": "花火"})), 1)

    def test_facts_and_statements_of_an_open_source_are_fine(self):
        statement = {"criterion": "attendance", "statement_ja": "百万人", "source_url": "https://www.city.jp/b"}
        self.assertEqual(errors_of(BY_SHRINE | {"platinum": [statement]}), [])

    def test_every_source_links_to_its_own_page(self):
        for sources in (
            [],
            [link("unknown", "https://city.jp")],
            [link("shrine", "")],
            [link("shrine", "shrine.jp/a")],
            [link("city", "https://shrine.jp/a")],
            [link("other", "https://shrine.jp/a")],
            [link("guide", "https://guide.com/a")],
            [link("other", "https://summer.guide.com/a")],
        ):
            self.assertNotEqual(errors_of(BY_CITY | {"sources": sources}), [], sources)

    def test_a_banned_site_is_refused_wherever_it_is_named(self):
        for text in (
            "https://guide.com/a",
            "http://summer.guide.com",
            "https://web.archive.org/web/2026/https%3A%2F%2FGuide.com%2Fa",
            "seen on guide.com",
            "出典はguide.comより",
            "祭りガイド",
            "guide",
        ):
            self.assertEqual(len(banned_errors("a file", [{"official_url": text}], SOURCES)), 1, text)
        self.assertEqual(banned_errors("a file", ["https://myguide.com", "https://shrine.jp"], SOURCES), [])

    def test_a_place_that_no_festival_uses_has_only_its_name_and_position(self):
        self.assertEqual(unused_place_errors([BY_SHRINE], {9: PLACE | {"registry": "6312"}}), [])
        self.assertEqual(unused_place_errors([], {9: PLACE}), [])
        self.assertEqual(len(unused_place_errors([], {9: PLACE | {"registry": "6312", "note": "宮司の話"}})), 2)

    def test_a_link_to_a_closed_source_holds_no_words(self):
        row = {"id": "a", "url": "https://shrine.jp/a", "source": "shrine", "events": [2]}
        self.assertEqual(lookup_errors(row, SOURCES), [])
        for note in ("10時から", ["10時から"], {"text": "10時から"}):
            self.assertEqual(len(lookup_errors(row | {"note": note}, SOURCES)), 1, note)
        self.assertEqual(lookup_errors(row | {"source": "city", "url": "https://city.jp", "note": "10時"}, SOURCES), [])


class PhotoAndTextTests(unittest.TestCase):
    def test_a_photo_bank_opens_only_for_its_own_photos_with_its_credit(self):
        terms = {"pages": "https://shrine.jp/bank/", "files": "https://shrine.jp/image/", "credit": "写真提供：神社"}
        sources = SOURCES | {"shrine": SHRINE | {"photos": terms | {"accepted_on": "2026-12-25"}}}
        photo = PHOTO | {"clearance": "site_terms", "note": "seen", "credit_line": terms["credit"]}
        photo |= {"page_url": "https://shrine.jp/bank/a.html#1", "url": "https://shrine.jp/image/1.jpg"}
        self.assertEqual(source_errors(sources, CONFIG), [])
        self.assertEqual(image_errors([photo], sources, CONFIG), [])
        self.assertEqual(len(image_errors([photo], SOURCES, CONFIG)), 1)
        for change in (
            {"credit_line": None},
            {"page_url": "https://shrine.jp/news/a.html"},
            {"url": "https://shrine.jp/news/1.jpg"},
            {"url": "https://shrine.jp/image/2.jpg"},
            {"url": "https://shrine.jp/image/2.jpg?/1.jpg"},
            {"page_url": "https://shrine.jp/bank/../news/a.html#1"},
            {"page_url": "https://shrine.jp/bank/%2e%2e/news/a.html#1"},
            {"clearance": "licence"},
        ):
            self.assertEqual(len(image_errors([photo | change], sources, CONFIG)), 1, change)
        self.assertEqual(len(image_errors([photo | {"page_url": None}], sources, CONFIG)), 2)
        for change in ({"credit": ""}, {"pages": "https://city.jp/bank/"}, {"files": "https://shrine.jp/image"}):
            broken = {"shrine": SHRINE | {"photos": sources["shrine"]["photos"] | change}}
            self.assertEqual(len(source_errors(broken, CONFIG)), 1, change)

    def test_photos(self):
        waiting = {"id": 2, "clearance": None, "note": "no author"}
        self.assertEqual(image_errors([PHOTO, waiting], SOURCES, CONFIG), [])
        broken = [
            PHOTO | {"licence": "CC BY-NC 4.0"},
            PHOTO | {"author": None},
            PHOTO | {"clearance": "found it"},
            {"id": 3, "clearance": None},
            {"id": 4, "clearance": "permission", "author": "A", "source_name": "B"},
            PHOTO | {"page_url": "https://shrine.jp/a"},
            PHOTO | {"url": "https://shrine.jp/a.jpg"},
            PHOTO | {"clearance": "site_terms", "page_url": "https://shrine.jp/a", "note": "seen"},
            PHOTO | {"clearance": "sender", "page_url": "https://shrine.jp/a", "note": "seen"},
            PHOTO | {"clearance": None, "page_url": "https://shrine.jp/a", "note": "seen"},
        ]
        allowed = PHOTO | {"clearance": "permission", "page_url": "https://shrine.jp/a", "note": "letter of 1 December"}
        self.assertEqual(image_errors([allowed], SOURCES, CONFIG), [])
        for image in broken:
            self.assertEqual(len(image_errors([image], SOURCES, CONFIG)), 1, image)

    def test_regional_licences_count_and_restricted_ones_do_not(self):
        for licence in ("CC BY-SA 3.0 de", "CC BY 2.1 jp", "CC0", "Public domain"):
            self.assertEqual(image_errors([PHOTO | {"licence": licence}], SOURCES, CONFIG), [], licence)
        for licence in ("CC BY-NC-SA 4.0", "CC BY-ND 4.0", "CC BY 9.0", "All rights reserved"):
            self.assertEqual(len(image_errors([PHOTO | {"licence": licence}], SOURCES, CONFIG)), 1, licence)

    def test_texts(self):
        self.assertEqual(text_errors({"1": [TEXT, {"lang": "en", "licence": "own"}]}, SOURCES, CONFIG), [])
        for broken in (
            {"licence": None},
            {"source_url": ""},
            {"source_url": "https://shrine.jp/a"},
            {"licence": "own", "source_url": "https://shrine.jp/a"},
            {"licence": "own", "origin": "copied"},
        ):
            self.assertEqual(len(text_errors({"1": [TEXT | broken]}, SOURCES, CONFIG)), 1, broken)

    def test_a_text_on_a_festival_of_a_closed_source_says_what_it_is_written_from(self):
        texts = {"1": [{"licence": "own"}], "2": [{"licence": "own"}]}
        self.assertEqual(unfounded_errors(texts, [BY_CITY, BY_SHRINE], {"2"}, SOURCES), [])
        found = unfounded_errors(texts, [BY_CITY, BY_SHRINE], {"1"}, SOURCES)
        self.assertEqual([error.split(":")[0] for error in found], ["text 2"])

    def test_our_own_texts_are_written_from_sources_that_allow_facts(self):
        def errors(url: str | None) -> list[str]:
            fact = {"key": "origin", "ja": "古い", "source_url": url}
            return history_errors([("1", [fact])], SOURCES, {"https://blog.jp/a"})

        for url in ("https://www.city.jp/a", "https://shrine.jp/a", "https://blog.jp/a"):
            self.assertEqual(errors(url), [], url)
        for url in ("https://guide.com/a", "https://unknown.jp/a", "https://blog.jp/b", None):
            self.assertEqual(len(errors(url)), 1, url)

    def test_a_text_of_a_place_or_a_kind_is_in_both_languages_and_names_its_sources(self):
        words = {"about": "a", "history": None}
        page = {"name": "City", "url": "https://www.city.jp/a"}
        story = {"sources": [page, {"name": "Shrine", "url": "https://shrine.jp/a"}], "ja": words, "en": words}
        self.assertEqual(story_errors("a", story, SOURCES), [])
        for change in (
            {"en": None},
            {"ja": words | {"about": ""}},
            {"ja": words | {"history": "b"}},
            {"sources": []},
            {"sources": [page | {"name": None}]},
            {"sources": [page, {"name": "Guide", "url": "https://guide.com/a"}]},
            {"sources": [{"name": "Unknown", "url": "https://unknown.jp/a"}]},
        ):
            self.assertEqual(len(story_errors("a", story | change, SOURCES)), 1, change)


class FolderTests(unittest.TestCase):
    def test_every_kind_of_file_is_read(self):
        with tempfile.TemporaryDirectory() as folder:
            data = Path(folder)

            def write(name: str, content: object) -> None:
                (data / name).parent.mkdir(parents=True, exist_ok=True)
                (data / name).write_text(json.dumps(content), encoding="utf-8")

            write("sources.json", SOURCES)
            self.assertEqual(len(data_errors(data, CONFIG)[0]), 1)
            write("catalog/events.json", [{"id": 1, "sources": []}])
            write("catalog/27/27123.json", {"places": [PLACE], "events": [BY_SHRINE | {"highlight_ja": "x"}]})
            write("media/images/27/27123.json", [PHOTO | {"id": 3, "author": None}])
            write("media/facts/27/27123.json", {"4": [{"key": "origin"}]})
            write("media/stories/27/27123.json", {"five": {"facts": [{"key": "origin"}]}})
            write("media/texts/27/27123.json", {"6": [TEXT | {"licence": None}]})
            write("media/place_texts/27/27123.json", {"7": {"ja": {"about": "a"}, "en": {"about": "a"}}})
            write("media/kinds/fire.json", {"sources": [{"name": "W", "url": "https://city.jp/a"}]})
            write("links/27/27123.json", [{"url": "https://guide.com/a"}])
            self.assertEqual(
                [" ".join(error.split()[:3]).rstrip(":") for error in data_errors(data, CONFIG)[0]],
                ["event 2: event.highlight_ja", "event 1: no", "image 3: no", "history of 4", "history of five"]
                + ["text of place", "text of kind", "text of kind", "text 6 ja"]
                + ["links/27/27123.json: names guide.com,"],
            )


if __name__ == "__main__":
    unittest.main()
