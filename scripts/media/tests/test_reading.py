import unittest

from candidates import candidates_of
from discover import article_address, article_title, file_title, pictures_in
from festival_lines import lines_of, plain_text

ARTICLE = """導入。
== 祭神 ==
* 素盞嗚尊
== 年中行事 ==
* 1月
** 10日 - [[十日戎]]<ref>出典</ref>
* 7月
** 11日〜14日 - '''夏祭り'''{{要出典|範囲=x}}
=== 夏祭り ===
[[ファイル:Natsu.jpg|thumb|[[だんじり]]の宮入]]
9基の[[地車|だんじり]]が集まる。
== 交通 ==
* 駅から徒歩5分
"""


class ReadingTest(unittest.TestCase):
    def test_only_the_sections_on_events_are_read(self):
        rows = lines_of(ARTICLE)
        self.assertEqual(
            [(row["section"], row["month"], row["text"]) for row in rows],
            [
                ("年中行事", 1, "10日 - 十日戎"),
                ("年中行事", 7, "11日〜14日 - 夏祭り"),
                ("夏祭り", None, "9基のだんじりが集まる。"),
            ],
        )

    def test_a_line_with_its_own_month_does_not_take_the_one_above(self):
        rows = lines_of("== 行事 ==\n* 7月\n** 14日 - 夏祭\n* 10月10日 - 秋祭\n* 11月第2日曜日 - 例祭\n")
        self.assertEqual(
            [(row["month"], row["text"]) for row in rows],
            [(7, "14日 - 夏祭"), (10, "10月10日 - 秋祭"), (11, "11月第2日曜日 - 例祭")],
        )

    def test_a_reference_with_a_slash_and_a_table_do_not_eat_the_text(self):
        text = 'A<ref name="http://a/b"/>B<ref>x</ref>C\n{| class="x"\n|-\n| y\n|}\nD'
        self.assertEqual(plain_text(text), "ABC\nD")

    def test_readings_stay_and_markup_goes(self):
        self.assertEqual(
            plain_text("{{読み仮名|住吉祭|すみよしまつり}}は[[住吉大社|大社]]の祭り"),
            "住吉祭(すみよしまつり)は大社の祭り",
        )

    def test_pictures_of_an_article(self):
        text = "[[画像:生根神社だいがく.jpg|thumb]] |画像 = sumiyoshi_taisha.jpg | [[ファイル:map.svg]]"
        self.assertEqual(pictures_in(text), {"File:生根神社だいがく.jpg", "File:Sumiyoshi taisha.jpg"})

    def test_titles_and_addresses_go_both_ways(self):
        title = "生根神社 (大阪市西成区)"
        self.assertEqual(article_title(article_address(title)), title)
        self.assertEqual(file_title("tenjin_Matsuri%201.jpg"), "File:Tenjin Matsuri 1.jpg")


class CandidatesTest(unittest.TestCase):
    def rows(self, files, width=2000):
        fields = {"Artist": {"value": "A"}, "LicenseShortName": {"value": "CC0"}, "LicenseUrl": {"value": "https://x"}}
        picture = {"url": "https://x/a.jpg", "width": width, "height": 400, "extmetadata": fields}
        return candidates_of(files, dict.fromkeys(files, picture))

    def test_the_main_picture_of_a_shrine_is_a_place_and_others_are_nothing(self):
        rows = self.rows({"File:Haiden.jpg": ["main:Q1"], "File:Wall.jpg": ["item:Q1"], "File:祭 駅.jpg": ["item:Q1"]})
        self.assertEqual([(row["file"], row["use"]) for row in rows], [("File:Haiden.jpg", "place")])

    def test_a_festival_category_wins_over_a_station_in_the_name(self):
        rows = self.rows({"File:Danjiri at the Station.jpg": ["Category:Danjiri"]})
        self.assertEqual([row["use"] for row in rows], ["event"])

    def test_a_festival_name_or_category_makes_a_candidate(self):
        rows = self.rows({"File:だんじり.jpg": ["item:Q1"], "File:DSC1.jpg": ["Category:Tenjin Matsuri"]})
        self.assertEqual([row["look"] for row in rows], [True, True])

    def test_a_small_picture_is_named_but_not_looked_at(self):
        rows = self.rows({"File:だんじり.jpg": ["item:Q1"]}, width=300)
        self.assertEqual([(row["look"], row["problem"]) for row in rows], [(False, "small")])


if __name__ == "__main__":
    unittest.main()
