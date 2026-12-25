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


class NoticeTests(unittest.TestCase):
    def test_a_cancellation_because_of_the_weather_is_never_ignored(self):
        for text in (
            "台風7号の接近に伴い、開催中止となりました。",
            "悪天候が予想されるため中止することを決定しました",
            "【台風のため中止】",
            "台風のため8月8日(日)に延期します",
        ):
            self.assertEqual(reading(f"{PORT}<p>{text}</p>")[0], "unclear", text)

    def test_a_notice_about_something_else_is_a_question(self):
        for text in (
            "昨年は中止となりましたが、今年は開催します。",
            "露店の出店は中止となりました。",
            "なお、浜の盆踊りは中止となりました。",
            "中止のお知らせは市ホームページで行います。",
            "開催中止の判断は当日朝8時に行います。",
        ):
            self.assertEqual(reading(f"{PORT}<p>{text}</p>")[0], "unclear", text)

    def test_a_notice_anywhere_on_the_page_is_never_ignored(self):
        notice = "<h2>開催中止のお知らせ</h2><p>台風のため中止となりました</p>"
        for page in (
            f"{PORT}{notice}",
            f"<p>【重要】台風7号のため本年は中止します</p>{PORT}",
            f"{PORT}{'<p>港公園</p>' * 20}<p>本年は中止となりました</p>",
            table(row("港の花火大会", "8月1日(日)")) + "<p>上記の行事はすべて中止となりました</p>",
        ):
            self.assertEqual(reading(page)[0], "unclear", page)

    def test_other_words_for_not_held(self):
        for text in (
            "今年度は開催いたしません。",
            "開催しないこととなりました。",
            "開催を見合わせます。",
            "中止することが決定しました。",
            "台風接近のため、15時に中止を決定しました。",
            "本日は雨天中止",
            "開催日を変更します。",
            "中　止",
            "中　止となりました",
            "本年の開催はとりやめます",
            "開催を取止めます",
            "開催は致しません",
            "今年の開催はありません",
            "開催できません",
            "開催を断念しました",
            "本年はお休みします",
            "台風接近時の安全を考え中止となりました",
            "8月8日(日)に振り替えて開催します",
        ):
            self.assertEqual(reading(f"{PORT}<p>{text}</p>")[0], "unclear", text)

    def test_a_cell_about_the_weather_is_not_a_cancellation(self):
        for cell in ("中止します", "中止となります", "中止", "【中止】"):
            page = table(row("名称", "日時", "雨天時"), row("港の花火大会", "8月1日(日)", cell))
            self.assertEqual(reading(page)[0], "unclear", cell)
        page = "<h1>2027年</h1><ul><li>港の花火大会 8月1日(日) 荒天(中止)</li></ul>"
        self.assertEqual(reading(page)[0], "unclear")

    def test_a_notice_in_a_table_or_a_list_about_the_festival(self):
        when = "<tr><th>日時</th><td>2027年8月1日(日)</td></tr>"
        notice = "<tr><th>備考</th><td>台風のため中止となりました</td></tr>"
        for page in (
            f"<h1>港の花火大会</h1><table>{when}{notice}</table>",
            f"<h1>お知らせ</h1><table><tr><th>名称</th><td>港の花火大会</td></tr>{when}{notice}</table>",
            f"{PORT}<ul><li>本年は中止となりました</li></ul>",
            table(row("港の花火大会", "8月1日(日)"), '<tr><td colspan="2">台風のため中止となりました</td></tr>'),
        ):
            self.assertEqual(reading(page)[0], "unclear", page)

    def test_a_notice_beside_a_list_counts_for_every_row(self):
        rows = table(row("港の花火大会", "8月1日(日)"), row("浜の盆踊り", "8月8日(日)", "中止となりました"))
        self.assertEqual(reading(rows)[0], "found")
        for text in ("台風7号の接近が予想されるため、中止とします。", "花火大会は中止となりました。"):
            self.assertEqual(reading(f"{rows}<p>{text}</p>")[0], "unclear", text)

    def test_last_year_does_not_hide_this_year(self):
        page = "<h1>港の花火大会</h1><p>2026年8月2日(日)に開催しました。</p><p>2027年は中止となりました。</p>"
        self.assertEqual(reading(page)[0], "unclear")

    def test_years_long_gone_say_nothing(self):
        page = f"{PORT}<p>2020年から2022年は新型コロナウイルスのため中止となりました。</p>"
        self.assertEqual(reading(page)[0], "found")
        page = f"{PORT}<p>2026年12月20日、次回の中止を決定しました。</p>"
        self.assertEqual(reading(page)[0], "unclear")

    def test_a_notice_of_an_old_year_with_a_new_footer(self):
        page = "<h1>港の花火大会</h1><p>令和2年度は中止となりました</p><footer>最終更新日 2027年4月1日</footer>"
        self.assertEqual(reading(page), ("not_found", None, None))

    def test_what_is_only_a_condition(self):
        for text in (
            "雨天中止",
            "小雨決行、荒天中止",
            "雨天の場合は中止となります。",
            "荒天時は順延",
            "雨天順延(予備日8月2日)",
        ):
            self.assertEqual(reading(f"{PORT}<p>{text}</p>"), ("found", "2027-08-01", "2027-08-01"), text)

    def test_what_is_decided_beside_the_name(self):
        for heading in (
            "【中止】港の花火大会",
            "港の花火大会(中止)",
            "港の花火大会は中止となりました",
            "港の花火大会中止のお知らせ",
        ):
            page = f"<h1>{heading}</h1><p>2027年8月1日(日)</p>"
            self.assertEqual(reading(page), ("cancelled", "2027-08-01", "2027-08-01"), heading)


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
        self.assertEqual(both[0], "unclear")

    def test_last_year_beside_this_year(self):
        page = "<h1>港の花火大会</h1><p>2027年8月1日(日)</p><p>前回 2026年8月2日(日)</p>"
        self.assertEqual(reading(page)[1], "2027-08-01")

    def test_months_and_digits(self):
        page = "<h1>港の花火大会</h1><p>日時：２０２７年１０月３０日（土）～１１月３日（水・祝）</p>"
        self.assertEqual(reading(page), ("found", "2027-10-30", "2027-11-03"))

    def test_a_date_above_the_title_is_a_question(self):
        page = """<p>2027年8月1日(日)</p><h3>港の花火大会</h3><p>港公園</p>
        <p>2027年8月8日(日)</p><h3>浜の盆踊り</h3>"""
        self.assertEqual(reading(page)[0], "unclear")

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
