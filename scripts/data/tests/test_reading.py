import unittest
from datetime import date

from update.dates import Span, spans, years_on
from update.read import keys_of, read
from update.text import lines_of

TODAY = date(2027, 7, 8)
LIST = """
<html><head><title>夏祭り</title><script>var a = "2030年1月1日";</script></head><body><h1>夏祭り</h1>
<p>（2027年7月7日現在）</p><table><tr><th>名称</th><th>日時</th><th>場所</th><th>雨天時</th></tr>
<tr><td>東神社　夏祭り</td><td><p>7月14日（水）・15日（木）</p>16時～19時</td>
<td>境内</td><td>小雨決行（荒天時は中止）</td></tr>
<tr><td>ふれあい夏まつり</td><td>7月24日（土）17時</td><td>西小学校</td><td>雨天中止</td></tr>
<tr><td>南盆おどり大会</td><td>8月1日（日曜）</td><td>南小学校</td><td>中止</td></tr>
<tr><td>北の盆祭り<br>【中止】</td><td>8月7日（土）</td><td>北広場</td><td></td></tr>
<tr><td>中央盆おどり</td><td>8月15日（日）、21日（土）</td><td>中央公園</td><td></td></tr></table></body></html>
"""


def found(line: str, on_page: set[int] | None = None) -> list[tuple[str, str]]:
    years = {2027} if on_page is None else on_page
    return [(span.start.isoformat(), span.end.isoformat()) for span in spans(line, years, TODAY)]


def reading(html: str, name: str, year: int = 2027, today: date = TODAY, place: str = ""):
    result = read(lines_of(html), keys_of(name, place), year, today)
    start = result.span.start.isoformat() if result.span else None
    return result.status, start, result.reason


class DateTests(unittest.TestCase):
    def test_ways_to_write_a_date(self):
        for line, start, end in (
            ("2027年10月9日(土曜)~10日(日曜)", "2027-10-09", "2027-10-10"),
            ("令和9年10月9日(土)から11日(月・祝)まで", "2027-10-09", "2027-10-11"),
            ("2027年(令和9年)1月29日(金曜)~2月7日(日曜) 10日間", "2027-01-29", "2027-02-07"),
            ("7月14日(水)・15日(木)", "2027-07-14", "2027-07-15"),
            ("2027/5/30(日) 11:00", "2027-05-30", "2027-05-30"),
            ("5/30(日)", "2027-05-30", "2027-05-30"),
            ("2027年12月31日~1月1日", "2027-12-31", "2028-01-01"),
        ):
            self.assertEqual(found(line), [(start, end)], line)

    def test_dates_that_prove_nothing(self):
        for line in (
            "7月14日",
            "7月14日(火)",
            "2027年7月14日(火)",
            "2027年2月30日",
            "8月15日(日)、21日(土)",
            "2027年7月7日現在",
            "最終更新日:2027年7月7日",
            "申込締切:2027年7月7日(水)",
            "2027年7月9日まで",
            "予備日 2027年7月18日(日)",
        ):
            self.assertEqual(found(line), [], line)

    def test_a_weekday_proves_the_year_only_with_the_year_on_the_page(self):
        self.assertEqual(found("7月14日(水)", set()), [])
        self.assertEqual(found("7月14日(水)", {2021}), [])
        self.assertEqual(found("7月14日(火)", {2026}), [("2026-07-14", "2026-07-14")])
        self.assertEqual(found("1月10日(月)", {2027}), [("2028-01-10", "2028-01-10")])
        self.assertEqual(years_on(["令和9年度", "2026.5.1 更新", "令和8年"]), {2026, 2027})


class ReadingTests(unittest.TestCase):
    def test_a_list_of_many_festivals(self):
        self.assertEqual(reading(LIST, "東神社 夏祭り"), ("found", "2027-07-14", ""))
        self.assertEqual(reading(LIST, "西小学校 ふれあい夏まつり"), ("found", "2027-07-24", ""))
        self.assertEqual(reading(LIST, "南盆おどり大会"), ("unclear", "2027-08-01", "cancelled"))
        self.assertEqual(reading(LIST, "北の盆祭り", place="北広場"), ("cancelled", "2027-08-07", ""))
        self.assertEqual(reading(LIST, "中央盆おどり"), ("not_found", None, "date"))
        self.assertEqual(reading(LIST, "東神社 秋祭り"), ("not_found", None, "name"))

    def test_a_page_for_one_festival(self):
        page = """<title>第33回光の祭典を開催します</title><h1>第33回光の祭典</h1><p>記者資料提供（2027年6月30日）</p>
        <h2>日時</h2><p>2027年12月3日（金曜）～12日（日曜）</p><h2>募集</h2><p>2027年8月1日（日曜）</p>"""
        self.assertEqual(reading(page, "第32回 光の祭典"), ("found", "2027-12-03", ""))
        self.assertEqual(reading(page, "第32回 光の祭典", year=2028), ("not_found", None, "other_year"))

    def test_the_next_heading_ends_the_part_about_a_festival(self):
        page = """<p>2027年度</p><h2>東の祭り大会</h2><p>内容は未定です</p>
        <h2>西の祭り大会</h2><p>2027年8月1日（日）</p><p>中止となりました</p>"""
        self.assertEqual(reading(page, "東の祭り大会")[0], "not_found")
        self.assertEqual(reading(page, "西の祭り大会"), ("cancelled", "2027-08-01", ""))

    def test_notices(self):
        page = "<h1>港の花火大会</h1><p>2027年8月1日（日）</p><p>{}</p>"
        for text, status in (
            ("本年の開催は中止となりました。", "cancelled"),
            ("雨天の場合は中止となります。", "found"),
            ("荒天中止", "found"),
            ("中止または規模を縮小", "unclear"),
            ("開催を延期します。", "postponed"),
        ):
            self.assertEqual(reading(page.format(text), "港の花火大会")[0], status, text)

    def test_a_notice_of_another_year_is_not_ours(self):
        page = "<h1>港の花火大会</h1><p>2020年8月1日（土）</p><p>中止となりました。</p>"
        self.assertEqual(reading(page, "港の花火大会"), ("not_found", None, "other_year"))

    def test_a_short_name_needs_its_place(self):
        self.assertEqual(keys_of("夏祭り", "東神社"), ["夏祭り", "東神社"])
        self.assertEqual(keys_of("納涼盆おどり大会", "東公園"), ["納涼盆おどり大会", "東公園"])
        self.assertEqual(keys_of("第32回 光の祭典", "東公園"), ["光の祭典"])
        self.assertEqual(reading("<p>2027年8月1日（日）</p>", "回"), ("not_found", None, "name"))

    def test_spans_are_ordered(self):
        self.assertLess(Span(date(2027, 1, 1), date(2027, 1, 2)), Span(date(2027, 1, 3), date(2027, 1, 3)))


if __name__ == "__main__":
    unittest.main()
