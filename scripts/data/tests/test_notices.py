import unittest

from tests.test_hard_pages import PORT, reading, row, table


class NoticeTests(unittest.TestCase):
    def test_a_cancellation_because_of_the_weather_is_never_ignored(self):
        for text in (
            "台風7号の接近に伴い、開催中止となりました。",
            "悪天候が予想されるため中止することを決定しました",
            "【台風のため中止】",
            "台風のため8月8日(日)に延期します",
            "当日の大雨により中止を決定しましたのでお知らせします",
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
            "今年の花火大会は開催されません。",
            "今年は行われません",
            "今年の開催予定はありません",
            "開催を見合せます",
            "1985年から続く港の花火大会ですが、本年は台風のため中止となりました。",
            "2020年、2021年に続き、本年も中止となりました。",
            "台風接近時の安全を考え中止とします",
            "荒天の場合を考慮し、中止とさせていただきます",
            "荒天中止を決定しました",
            "警備員不足を背景に、開催日を変更します",
            "特色ある祭りとするため会場を変更します",
        ):
            self.assertEqual(reading(f"{PORT}<p>{text}</p>")[0], "unclear", text)

    def test_a_cell_about_the_weather_is_not_a_cancellation(self):
        for cell in ("中止します", "中止となります", "中止", "【中止】"):
            page = table(row("名称", "日時", "雨天時"), row("港の花火大会", "8月1日(日)", cell))
            self.assertEqual(reading(page)[0], "unclear", cell)
        page = "<h1>2027年</h1><ul><li>港の花火大会 8月1日(日) 荒天(中止)</li></ul>"
        self.assertEqual(reading(page)[0], "unclear")

    def test_words_for_paused_and_called_off(self):
        for text in (
            "花火大会（現在休止中）",
            "本年度の花火大会（現在休止中）",
            "開催はキャンセルされました",
            "出店募集 開催中止のお知らせ",
            "チケット販売・開催は行いません",
            "秋季例大祭（休止中）",
            "キャンセルとなりました",
            "開催をキャンセルしました",
            "港の花火大会は現在休止中です",
            "現在休止中です",
        ):
            self.assertEqual(reading(f"{PORT}<p>{text}</p>")[0], "unclear", text)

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
        for text in (
            "<p>台風7号の接近が予想されるため、中止とします。</p>",
            "<p>花火大会は中止となりました。</p>",
            "<ul><li>2027年7月30日 台風のため夏まつりはすべて中止となりました</li></ul>",
            "<table><tr><td>備考</td><td>台風のため中止となりました</td></tr></table>",
        ):
            self.assertEqual(reading(rows + text)[0], "unclear", text)

    def test_a_row_that_goes_on_below(self):
        page = table(
            row("港の花火大会", "8月1日(日)", "港公園"), row("", "", "中止となりました"), row("浜の盆踊り", "未定")
        )
        self.assertEqual(reading(page)[0], "unclear")
        page = table(row("港の花火大会", "7月31日(土)"), row("", "8月1日(日)"))
        self.assertEqual(reading(page)[0], "unclear")

    def test_a_sheet_that_says_what_happens_in_the_rain(self):
        sheet = "<table><tr><th>日時<td>2027年8月1日(日)<tr><th>雨天時<td>中止</table>"
        self.assertEqual(reading(f"<h1>港の花火大会</h1>{sheet}")[0], "found")

    def test_a_caption_stands_above_its_table(self):
        page = "<table><caption>港の花火大会</caption><tr><td>会場<td>港公園</table><p>2027年8月8日(日) 浜の盆踊り</p>"
        self.assertEqual(reading(page)[0], "not_found")

    def test_another_festival_that_is_paused(self):
        rows = table(row("港の花火大会", "8月1日(日)"), row("浜の盆踊り", "休止中"))
        paused = "<h2>山の秋祭り ー現在休止中ー</h2><p>感染症の影響により休止中です。</p><h2>交通</h2><p>電車で5分</p>"
        self.assertEqual(reading(f"{rows}<p>浜の盆踊り（現在休止中）</p>{paused}")[0], "found")
        self.assertEqual(reading(f"{rows}{paused}<p>本年は中止となりました</p>")[0], "unclear")
        for page in (
            f"{rows}<h2>山の秋祭り【休止中】</h2><p>本年の行事はすべて中止となりました</p>",
            "<h1>【キャンセル】港の花火大会</h1><p>2027年8月1日(日)</p>",
            "<h1>港の花火大会 2027年度【休止中】</h1><p>2027年8月1日(日)</p>",
            table(row("港の花火大会", "8月1日(日)", "港公園（休止中）")),
            f"{PORT}<p>第50回大会（現在休止中）</p>",
            f"{PORT}<h2>開催概要（現在休止中）</h2>",
            f"{PORT}<p>開催キャンセル・払い戻しのお知らせ</p>",
            "<h1>2027年</h1><h2>山の秋祭り【休止中】</h2><ul><li>港の花火大会 8月1日(日) 本年は休止</li></ul>",
            "<h2>山の秋祭り【休止中】</h2><h3>港の花火大会</h3><p>2027年8月1日(日)</p><p>現在休止中です</p>",
        ):
            self.assertEqual(reading(page)[0], "unclear", page)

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
            "文字サイズ・色合い変更",
            "文字色を変更",
            "購入後のキャンセル・払戻しはできません。",
            "当日券の販売を行わない場合があります",
            "背景の色を変更",
            "表示設定の変更",
            "メールアドレスを変更しました",
            "文字サイズ・行間の変更",
            "中止の場合は、当日朝にお知らせします",
            "天候により中止または変更となる場合があります",
            "雨天、荒天などの場合は中止です。",
            "前日もしくは当日早朝に中止を決定し、市のホームページでお知らせします。",
            "掲載内容が変更となっている場合があります",
            "施設情報が変更される場合があります",
            "節分会に伴い、庭の拝観を中止させて頂きます。",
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


if __name__ == "__main__":
    unittest.main()
