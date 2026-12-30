import unittest
from datetime import date

from update.names import keys_of
from update.read import read
from update.text import lines_of

TODAY = date(2027, 7, 8)
PORT = "<h1>港の花火大会</h1><p>2027年8月1日(日)</p>"


def reading(html: str, name: str = "港の花火大会", place: str = "") -> tuple[str, str | None, str | None]:
    result = read(lines_of(html), keys_of(name, place), 2027, TODAY)
    days = (result.span.start.isoformat(), result.span.end.isoformat()) if result.span else (None, None)
    return result.status, *days


def row(*cells: str) -> str:
    return "<tr>" + "".join(f"<td>{cell}</td>" for cell in cells) + "</tr>"


def table(*rows: str) -> str:
    return f"<h1>2027年 祭りの予定</h1><table>{''.join(rows)}</table>"


class NeighbourTests(unittest.TestCase):
    def test_a_row_never_takes_the_date_or_the_notice_of_the_next(self):
        for cell in ("未定", "8月15日(日)、21日(土)", ""):
            page = table(row("東まつり大会", cell), row("西まつり大会", "8月1日(日)", "中止となりました"))
            self.assertIn(reading(page, "東まつり大会")[0], {"not_found", "unclear"}, cell)
            self.assertIsNone(reading(page, "東まつり大会")[1], cell)
        self.assertEqual(reading(page, "西まつり大会"), ("unclear", "2027-08-01", "2027-08-01"))

    def test_a_cell_over_two_rows_belongs_to_both(self):
        page = table(
            '<tr><td>東まつり大会</td><td rowspan="2">8月1日(日)</td><td>東公園</td></tr>',
            row("西まつり大会", "西公園"),
            row("北まつり大会", "8月8日(日)", "北公園"),
        )
        self.assertEqual(reading(page, "東まつり大会")[1], "2027-08-01")
        self.assertEqual(reading(page, "西まつり大会")[1], "2027-08-01")
        self.assertEqual(reading(page, "北まつり大会")[1], "2027-08-08")

    def test_one_name_over_two_dates_is_a_question(self):
        page = table('<tr><td rowspan="2">東まつり大会</td><td>7月24日(土)</td></tr>', row("7月25日(日)"))
        self.assertEqual(reading(page, "東まつり大会")[0], "unclear")

    def test_a_row_that_goes_on_after_a_number(self):
        page = table(
            row("1", "東まつり大会", "7月24日(土)"), row("", "", "7月25日(日)"), row("2", "西まつり大会", "未定")
        )
        self.assertEqual(reading(page, "東まつり大会")[0], "unclear")
        self.assertEqual(reading(page, "西まつり大会")[0], "not_found")

    def test_a_row_with_an_empty_first_cell(self):
        page = table(row("", "港の花火大会", "未定"), row("", "浜の盆踊り", "8月8日(日)"))
        self.assertEqual(reading(page)[0], "not_found")
        sheet = f"<h1>2027年 港の花火大会</h1><table>{row('日時', '8月1日(日)')}{row('', '前夜祭 7月31日(土)')}</table>"
        self.assertEqual(reading(sheet)[1], "2027-08-01")

    def test_a_menu_takes_nothing_from_the_news_below(self):
        page = "<ul><li>東まつり大会</li><li>西まつり大会</li></ul><p>2027年7月31日(土) 休館します</p>"
        self.assertEqual(reading(page, "西まつり大会")[0], "not_found")

    def test_another_festival_under_a_smaller_heading(self):
        page = "<h1>港の花火大会</h1><p>準備中です</p><h2>浜の盆踊り</h2><p>2027年8月1日(日)</p><p>雨天中止</p>"
        self.assertEqual(reading(page)[0], "not_found")


class NameTests(unittest.TestCase):
    def test_a_name_inside_another_name_is_not_ours(self):
        for name, other in (
            ("灘のだんじり祭り", "東灘のだんじり祭り"),
            ("塩屋 盆踊り", "塩屋北町 盆踊り"),
            ("海神社 夏祭り", "本庄海神社 夏祭り"),
            ("東神社 秋祭り", "東神社 秋祭り宵宮"),
        ):
            page = table(row(other, "2027年8月1日(日)"))
            self.assertEqual(reading(page, name), ("not_found", None, None), other)

    def test_ways_to_write_our_name(self):
        for name, written in (
            ("塩屋 盆踊り", "塩屋盆踊り"),
            ("新長田 思い出夏祭り", "神戸・新長田 思い出 夏祭り"),
            ("六甲ファミリーまつり", "第53回六甲ファミリーまつりを開催します"),
            ("大正筋縁日", "大正筋縁日2027"),
            ("蓮池盆おどり大会", "「蓮池盆おどり大会」のお知らせ"),
        ):
            page = table(row(written, "2027年8月1日(日)"))
            self.assertEqual(reading(page, name)[1], "2027-08-01", written)


class OtherDateTests(unittest.TestCase):
    def test_a_labelled_date_wins_over_the_others(self):
        for text in (
            "2027.07.01",
            "チケット発売日 2027年7月10日(土)",
            "7月10日(土)17時までにご連絡ください",
            "ボランティア説明会 2027年7月18日(日)",
            "交通規制のお知らせ 2027年7月31日(土)",
        ):
            labelled = f"<h1>港の花火大会</h1><p>{text}</p><p>開催日 2027年8月1日(日)</p>"
            self.assertEqual(reading(labelled), ("found", "2027-08-01", "2027-08-01"), text)
            plain = f"<h1>港の花火大会</h1><p>{text}</p><p>2027年8月1日(日)</p>"
            self.assertIn(reading(plain), {("unclear", None, None), ("found", "2027-08-01", "2027-08-01")}, text)

    def test_a_heading_that_says_when(self):
        page = "<h1>港の花火大会</h1><p>2027年7月18日(日) 説明会</p><h2>日時</h2><p>2027年8月1日(日)</p><h2>会場</h2>"
        self.assertEqual(reading(page)[1], "2027-08-01")

    def test_a_second_day_is_never_lost(self):
        for text in (
            "2027年7月24日(土)17時~21時、25日(日)10時~20時",
            "2027年7月24日(土)宵宮、25日(日)本宮",
        ):
            self.assertEqual(reading(f"<h1>港の花火大会</h1><p>{text}</p>")[0], "unclear", text)
        both = reading("<h1>2027年 港の花火大会</h1><p>7/24(土)・25(日)</p>")
        self.assertEqual(both, ("found", "2027-07-24", "2027-07-25"))

    def test_last_year_beside_this_year(self):
        page = "<h1>港の花火大会</h1><p>2027年8月1日(日)</p><p>前回 2026年8月2日(日)</p>"
        self.assertEqual(reading(page)[1], "2027-08-01")

    def test_months_and_digits(self):
        page = "<h1>港の花火大会</h1><p>日時：２０２７年１０月３０日（土）～１１月３日（水・祝）</p>"
        self.assertEqual(reading(page), ("found", "2027-10-30", "2027-11-03"))

    def test_the_side_on_which_a_list_writes_its_dates(self):
        first, second = "<p>2027年8月1日(日)</p>", "<p>2027年8月8日(日)</p>"
        ours, other = "<h3>港の花火大会</h3><p>港公園</p>", "<h3>浜の盆踊り</h3><p>浜公園</p>"
        for page, day in (
            (f"{first}{ours}{second}{other}", "2027-08-01"),
            (f"{first}{other}{second}{ours}", "2027-08-08"),
            (f"{ours}{first}{other}{second}", "2027-08-01"),
            (f"{other}{first}{ours}{second}", "2027-08-08"),
        ):
            self.assertEqual(reading(page), ("found", day, day), page)
        self.assertEqual(reading(f"{first}{other}{second}{ours}{first}")[0], "unclear")
        self.assertEqual(reading(f"{first}<h3>港の花火大会</h3>{second}")[0], "unclear")

    def test_a_list_without_closing_marks(self):
        page = "<ul><li>西まつり大会<li>港の花火大会</ul><p>2027年7月31日(土) 休館します</p>"
        self.assertEqual(reading(page)[0], "not_found")

    def test_headings_that_say_when_and_where(self):
        for heading in ("開催日・会場", "日時・場所", "1 開催日時及び場所"):
            page = f"<h1>港の花火大会</h1><p>準備中</p><h2>{heading}</h2><p>2027年8月1日(日)</p>"
            self.assertEqual(reading(page)[1], "2027-08-01", heading)

    def test_a_sheet_with_the_name_in_one_row_and_the_date_in_another(self):
        for page in (
            "<h1>お知らせ</h1><table><tr><th>名称<td>港の花火大会<tr><th>日時<td>2027年8月1日(日)</table>",
            "<dl><dt>名称</dt><dd>港の花火大会</dd><dt>日時</dt><dd>2027年8月1日(日)</dd></dl>",
            "<p>港の花火大会<br>2027年8月1日(日)<br>港公園</p>",
        ):
            self.assertEqual(reading(page), ("found", "2027-08-01", "2027-08-01"), page)

    def test_ranges(self):
        for text, answer in (
            ("2027年7月31日(土)〜8月1日(日)", "found"),
            ("2027年7月31日(土)から8月1日(日)に変更しました", "unclear"),
            ("2027年8月1日(日)、2日(月)予備日", "unclear"),
            ("2027年8月7日(土)から8日間", "unclear"),
            ("2027年7月31日(土)、8月7日(土)", "unclear"),
        ):
            self.assertEqual(reading(f"<h1>港の花火大会</h1><p>{text}</p>")[0], answer, text)

    def test_what_happens_around_the_festival(self):
        for text in ("港の花火大会に向けた清掃活動", "港の花火大会 前夜祭", "港の花火大会ボランティア説明会"):
            page = f"<h1>2027年</h1><ul><li>{text} 7月25日(日)</li></ul>"
            self.assertEqual(reading(page)[0], "not_found", text)

    def test_a_very_long_line_is_quick(self):
        page = "<h1>港の花火大会</h1><p>" + "2027年8月1日(日) " * 9000 + "</p>"
        self.assertIn(reading(page)[0], {"found", "unclear"})


if __name__ == "__main__":
    unittest.main()
