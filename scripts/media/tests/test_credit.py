import unittest

from credit import described, page_address


def cell(value):
    return {"value": value}


def info(**fields):
    return {
        "url": "https://upload.wikimedia.org/a.jpg",
        "width": 2000,
        "height": 1500,
        "thumburl": "https://upload.wikimedia.org/thumb/a.jpg/1280px-a.jpg?token=1",
        "thumbwidth": 1280,
        "thumbheight": 960,
        "extmetadata": {name: cell(value) for name, value in fields.items()},
    }


OPEN = {"LicenseShortName": "CC BY-SA 4.0", "LicenseUrl": "http://creativecommons.org/licenses/by-sa/4.0"}


class CreditTest(unittest.TestCase):
    def test_an_open_picture_has_its_whole_credit(self):
        credit = described(
            "File:Danjiri 1.jpg",
            info(Artist='<a href="//x">Some Author</a>', DateTimeOriginal="2019-09-14 10:00:00", **OPEN),
        )
        self.assertEqual(credit["author"], "Some Author")
        self.assertEqual((credit["taken_year"], credit["taken_on"]), (2019, "2019-09-14"))
        self.assertEqual(credit["licence_url"], "https://creativecommons.org/licenses/by-sa/4.0")
        self.assertEqual(credit["url"], "https://upload.wikimedia.org/thumb/a.jpg/1280px-a.jpg")
        self.assertIsNone(credit["note"])

    def test_the_size_is_that_of_the_file_served(self):
        larger = info(Artist="A", **OPEN) | {"thumburl": "https://x/thumb/a.jpg/960px-a.jpg", "thumbwidth": 640}
        whole = info(Artist="A", **OPEN) | {"url": "https://x/800px-a.jpg", "width": 640, "height": 480}
        whole["thumburl"] = whole["url"]
        sizes = [described("File:A.jpg", picture) for picture in (larger, whole)]
        self.assertEqual([(size["width"], size["height"]) for size in sizes], [(960, 720), (640, 480)])

    def test_the_attribution_asked_for_wins_over_the_uploader(self):
        credit = described("File:A.jpg", info(Artist="uploader", Attribution="As Asked", **OPEN))
        self.assertEqual(credit["author"], "As Asked")

    def test_the_author_is_a_name_and_nothing_else(self):
        hidden = '<div>Unknown author<span style="display: none;">Unknown author</span></div>'
        names = {
            "Carlquist, Sherwin / Cc-by-4.0": "Carlquist, Sherwin",
            "Creator:Hasegawa Sadanobu": "Hasegawa Sadanobu",
            "ja:利用者:MASA": "MASA",
            "Hound at ja.wikipedia": "Hound",
            "Mind meal at en.wikipedia": "Mind meal",
            "MASA (<a>talk</a>)（投稿者本人撮影）": "MASA",
            "the poster（<a>鉄虫</a>）. 投稿者。": "鉄虫",
            "Original uploader was Bakkai": "Bakkai",
            "No machine-readable author provided. Teser assumed (based on copyright claims).": "Teser",
            "弥 03:39, 28 December 2008 (UTC)": "弥",
            "弥 2024年4月8日 (月) 13:39 (UTC)": "弥",
            "by Reggaeman": "Reggaeman",
            "At by At": "At by At",
            "The original uploader was Feitclub at English Wikipedia .": "Feitclub",
            "Rsa at the Japanese language Wikipedia": "Rsa",
            "Boonrock at the English-language Wikipedia": "Boonrock",
            "みんと at Japanese Wikipedia on Japanese Wikipedia": "みんと",
            "Jnn 。": "Jnn",
            "User:Kansai explorer": "Kansai explorer",
            "Martin Jr.": "Martin Jr.",
            hidden: "Unknown author",
            "投稿者が撮影": None,
        }
        found = {name: described("File:A.jpg", info(Artist=name, **OPEN))["author"] for name in names}
        self.assertEqual(found, names)

    def test_years_beside_japanese_words(self):
        texts = {"2007年7月": 2007, "平成 20年": 2008, "昭和45年": 1970, "令和5年": 2023, "12007": None}
        found = {
            text: described("File:A.jpg", info(Artist="A", DateTimeOriginal=text, **OPEN))["taken_year"]
            for text in texts
        }
        self.assertEqual(found, texts)

    def test_a_picture_with_no_author_waits(self):
        self.assertIn("author", described("File:A.jpg", info(**OPEN))["note"])

    def test_a_closed_licence_waits(self):
        closed = {"LicenseShortName": "CC BY-NC 4.0", "LicenseUrl": "https://creativecommons.org/licenses/by-nc/4.0"}
        self.assertIn("open", described("File:A.jpg", info(Artist="A", **closed))["note"])

    def test_an_upload_date_is_not_the_day_it_was_taken(self):
        credit = described("File:A.jpg", info(Artist="A", DateTimeOriginal="2008-01-02 (original upload date)", **OPEN))
        self.assertIsNone(credit["taken_year"])

    def test_dates_in_words_and_in_the_japanese_era(self):
        words = described("File:A.jpg", info(Artist="A", DateTimeOriginal="Taken on 8 October 2006", **OPEN))
        era = described("File:A.jpg", info(Artist="A", DateTimeOriginal="平成22年4月22日", **OPEN))
        never = described("File:A.jpg", info(Artist="A", DateTimeOriginal="2010-00-00", **OPEN))
        self.assertEqual((never["taken_year"], never["taken_on"]), (2010, None))
        self.assertEqual(words["taken_on"], "2006-10-08")
        self.assertEqual((era["taken_year"], era["taken_on"]), (2010, None))

    def test_public_domain_gets_an_address(self):
        credit = described("File:A.jpg", info(Artist="A", LicenseShortName="Public domain"))
        self.assertTrue(credit["licence_url"].startswith("https://creativecommons.org/publicdomain/"))

    def test_the_page_address_is_readable(self):
        self.assertEqual(
            page_address("File:Sumiyoshi Matsuri (2018).jpg"),
            "https://commons.wikimedia.org/wiki/File:Sumiyoshi_Matsuri_(2018).jpg",
        )


if __name__ == "__main__":
    unittest.main()
