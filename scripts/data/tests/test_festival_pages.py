import unittest
from datetime import date

from update.dates import dates_in
from update.look import beside_ours
from update.names import around_of, is_title, keys_of
from update.read import Reading, read
from update.text import lines_of

TODAY = date(2027, 7, 8)
FAIR = "港の花火大会"


def told(html: str, name: str = FAIR, place: str = "") -> Reading:
    return read(lines_of(html), keys_of(name, place), 2027, TODAY, around_of(name, place))


def reading(html: str, name: str = FAIR, place: str = "") -> tuple[str, str | None, str]:
    result = told(html, name, place)
    return result.status, result.span and result.span.start.isoformat(), result.reason


class SpellingTests(unittest.TestCase):
    def test_more_ways_to_write_a_date(self):
        for line, start, end in (
            ("'27.8.1", "2027-08-01", "2027-08-01"),
            ("2027-08-01", "2027-08-01", "2027-08-01"),
            ("2027. 8. 1", "2027-08-01", "2027-08-01"),
            ("2027年8月1(日)", "2027-08-01", "2027-08-01"),
            ("2027年8月 | 1日(日)", "2027-08-01", "2027-08-01"),
            ("2027年8月1日 日曜日", "2027-08-01", "2027-08-01"),
            ("2027年8月1日(日) 10:00 2027年8月3日(火) 17:00", "2027-08-01", "2027-08-03"),
        ):
            spans = dates_in(line, {2027}, TODAY).spans
            self.assertEqual([(str(span.start), str(span.end)) for span in spans], [(start, end)], line)

    def test_years_of_the_eras(self):
        for line, day in (
            ("平成22年4月4日(日)", "2010-04-04"),
            ("昭和62年8月1日", "1987-08-01"),
            ("平成元年8月1日", "1989-08-01"),
            ("平成22年(2010年)4月4日(日)", "2010-04-04"),
            ("R9.8.1(日)", "2027-08-01"),
            ("H22.4.4", "2010-04-04"),
        ):
            self.assertEqual([str(span.start) for span in dates_in(line, {2027}, TODAY).spans], [day], line)

    def test_a_day_without_a_year_is_sure_only_beside_the_same_day_with_one(self):
        self.assertFalse(dates_in("8月1日 開催 2027年8月1日(日)", set(), TODAY).is_unsure)
        self.assertTrue(dates_in("8月7日 開催 2027年8月1日(日)", set(), TODAY).is_unsure)

    def test_the_page_may_be_of_the_year_before(self):
        self.assertEqual(len(dates_in("8月1日(日)", {2026}, TODAY).spans), 1)
        self.assertEqual(len(dates_in("8月1日(日)", {2021}, TODAY).spans), 0)


class TitleTests(unittest.TestCase):
    def test_titles_that_name_our_festival(self):
        for title, line in (
            ("港の花火大会", "第12回 港の花火大会 | 港町観光協会"),
            ("竹田の子守り祭り", "竹田の子守りまつり大会(8月)"),
            ("北野天満宮 梅花祭", "北野天満宮梅花祭 - 観光案内"),
        ):
            self.assertTrue(is_title(title, line), line)

    def test_titles_of_other_pages(self):
        for title, line in (
            ("夏祭り", "東町の夏祭り"),
            ("港の花火大会", "観光とイベント"),
            ("春季例祭", "秋季例祭"),
        ):
            self.assertFalse(is_title(title, line), line)

    def test_the_page_of_a_festival_that_writes_its_name_in_another_way(self):
        page = "<h1>西宮神社 十日戎</h1><p>開催日：2027年8月1日(日)</p>"
        self.assertEqual(reading(page, "西宮神社の十日戎", "西宮神社"), ("found", "2027-08-01", ""))
        self.assertEqual(reading(page, "例大祭", "西宮神社"), ("not_found", None, "name"))


class ProofTests(unittest.TestCase):
    def only(self, *lines: str) -> tuple[str, bool]:
        result = told(f"<title>{FAIR}</title><h1>{FAIR}</h1>" + "".join(f"<p>{line}</p>" for line in lines))
        return result.status, result.is_only

    def test_the_page_of_an_old_edition_with_a_new_footer(self):
        old = "<h2>日時</h2><h3>平成22年8月1日（日） 正午より</h3>"
        self.assertEqual(
            self.only("更新日2020年5月29日 更新", old, "町の人口（2027年7月1日現在）"), ("not_found", False)
        )

    def test_only_the_year_or_a_fresh_page_confirms(self):
        for lines, only in (
            (("日時：2027年8月1日（日）",), True),
            (("掲載日：2027年6月25日", "日時：8月1日（日）"), True),
            (("掲載日：2026年6月25日", "日時：8月1日（日）"), False),
            (("町の人口（2027年7月1日現在）", "日時：8月1日（日）"), False),
        ):
            self.assertEqual(self.only(*lines), ("found", only), lines)


class LabelTests(unittest.TestCase):
    def test_the_label_of_the_page_wins_over_what_stands_around(self):
        page = f"""<h1>{FAIR}</h1><p>町の夏を飾ります。</p><h2>歴史</h2><p>2020年8月2日(日)に100回を迎えました。</p>
        <h2>開催日</h2><p>2027年8月1日(日)</p><h2>近くのイベント</h2><p>開催日：2027年9月5日(日)</p>"""
        self.assertEqual(reading(page), ("found", "2027-08-01", ""))

    def test_two_labels_that_disagree_prove_nothing(self):
        page = f"<h1>{FAIR}</h1><p>日時：2027年8月1日(日)</p><p>日時：2027年8月8日(日)</p>"
        self.assertEqual(reading(page)[2], "several_dates")

    def test_a_second_part_later_in_the_year(self):
        page = f"<h1>{FAIR}</h1><p>日時：2027年8月1日(日)</p><p>日時：2027年9月12日(日)</p>"
        self.assertNotEqual(reading(page)[0], "found")


class ExpectedTests(unittest.TestCase):
    ours = {"start": "2027-08-01", "end": "2027-08-01"}

    def test_the_day_we_expect_among_others(self):
        page = f"<h1>{FAIR}</h1><p>日時：2027年8月1日(日)</p><p>日時：2027年8月8日(日)</p>"
        self.assertEqual(beside_ours(told(page), self.ours).status, "found")
        others = {"start": "2027-08-15", "end": "2027-08-15"}
        self.assertEqual(beside_ours(told(page), others).reason, "several_dates")

    def test_a_date_above_the_title_only_confirms(self):
        page = f"""<p>2027年8月1日(日)</p><h3>{FAIR}</h3><p>港公園</p>
        <p>2027年8月8日(日)</p><h3>浜の盆踊り</h3><p>浜公園</p>"""
        self.assertEqual(beside_ours(told(page), self.ours).status, "found")
        others = {"start": "2027-08-08", "end": "2027-08-08"}
        self.assertEqual(beside_ours(told(page), others).reason, "several_dates")

    def test_a_notice_is_never_hidden_by_the_day_we_expect(self):
        page = f"<h1>{FAIR}</h1><p>日時：2027年8月1日(日)</p><p>本年は中止となりました。</p>"
        self.assertEqual(beside_ours(told(page), self.ours).reason, "cancelled")


class HeardTests(unittest.TestCase):
    page = f"<h1>{FAIR}</h1><p>日時：2027年8月1日(日)</p>"

    def test_notices_of_another_year_or_festival_do_not_count(self):
        for notice in (
            "<p>2021年は中止となりました。</p>",
            "<p>令和2年度は中止となりました。</p>",
            "<p>昭和20年は戦争のため中止となりました。</p>",
        ):
            self.assertEqual(reading(self.page + notice)[0], "found", notice)

    def test_the_school_year_that_began_before_counts(self):
        self.assertEqual(reading(f"{self.page}<p>令和8年度は中止となりました。</p>")[2], "cancelled")

    def test_a_word_that_does_not_tell_whose_it_is(self):
        for notice in ("<p>浜の盆踊り大会は中止となりました。</p>", "<p>交通規制の変更があります。</p>"):
            self.assertEqual(reading(self.page + notice)[2], "mentioned", notice)

    def test_the_part_of_another_festival(self):
        page = """<h1>夏の行事 2027年</h1><h2>港の花火大会</h2><p>8月1日(日)</p>
        <h2>浜の盆踊り大会</h2><p>8月8日(日)</p><p>中止となりました。</p>"""
        self.assertEqual(reading(page), ("found", "2027-08-01", ""))
        notice = "<h2>お知らせ</h2><p>台風のためすべての行事は中止となりました。</p>"
        self.assertEqual(reading(page + notice)[2], "cancelled")


if __name__ == "__main__":
    unittest.main()
