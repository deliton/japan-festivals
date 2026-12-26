import unittest

from kinds import kind_of


def event(name: str, category: str = "community", motif: str = "general", title: str | None = None) -> dict:
    return {
        "id": 271000001,
        "name_ja": name,
        "title_ja": title,
        "type": "matsuri",
        "category": category,
        "motif": motif,
        "rule": None,
    }


BY_NAME = (
    ("都島神社 節分祭", "shrine", "setsubun"),
    ("がじまるエイサー祭り", "community", "eisa"),
    ("Oh！淀っ子BONダンス", "community", "bon_dance"),
    ("八尾地蔵盆踊り（常光寺）", "temple", "bon_dance"),
    ("清蓮寺の地蔵盆", "temple", "jizobon"),
    ("子安地蔵祭り", "temple", "ennichi"),
    ("大阪天満宮 鎮花祭", "shrine", "old_rite"),
    ("粥占神事", "shrine", "old_rite"),
    ("吉備社 御針祭", "shrine", "memorial"),
    ("宝恵駕行列", "community", "ebisu"),
    ("終天神", "shrine", "tenjin"),
    ("夏宮祭献湯式", "shrine", "kagura"),
    ("今宮戎神社 十日戎", "shrine", "ebisu"),
    ("都島区民まつり", "city", "city_festival"),
    ("ダリア花まつり", "city", "flowers"),
    ("富田林寺内町燈路", "city", "lights"),
    ("香住松葉がにまつり", "city", "food"),
    ("播磨国総社 輪ぬけ祭", "shrine", "nagoshi"),
    ("英賀神社 恵美須祭", "shrine", "ebisu"),
    ("踊っこまつり", "community", "yosakoi"),
    ("ちゃんちゃこ踊り", "shrine", "folk_dance"),
    ("百手の儀式", "shrine", "archery"),
    ("千日祭（観音院）", "temple", "ennichi"),
    ("廣田神社 観月祭（雅楽の夕べ）", "shrine", "moon"),
    ("魚吹八幡神社 千燈祭", "shrine", "lights"),
    ("鶴林寺 修正会（鬼追い）", "temple", "oni"),
)
TRAPS = (
    ("ともぶちフェスティバル", "community", "town_festival"),
    ("わくわくカーニバル", "community", "town_festival"),
    ("小松連合サマーカーナバル", "community", "town_summer"),
    ("たかにしDEけんぷくふれあいまつり", "community", "town_festival"),
    ("地蔵盆大施餓鬼会", "temple", "obon_service"),
    ("桜台まつり", "community", "town_festival"),
    ("櫻花祭", "shrine", "shrine_festival"),
    ("浜坂みなとほたるいか祭り", "city", "food"),
    ("蓮花寺地区まつり", "community", "town_festival"),
    ("歯神社例祭（歯ブラシ感謝祭）", "shrine", "shrine_main"),
    ("蛭子神社 夏祭り", "shrine", "shrine_summer"),
    ("稲荷神社 秋祭り", "shrine", "shrine_autumn"),
    ("大歳神社", "shrine", "shrine_festival"),
    ("弁天池公園まつり", "community", "town_festival"),
    ("屋台村まつり", "community", "town_festival"),
    ("大正筋縁日", "community", "town_festival"),
    ("書写山新緑まつり", "city", "city_festival"),
    ("瀧谷不動尊 修正会", "temple", "temple_service"),
    ("どやどや", "temple", "old_rite"),
    ("奉納夏越おどり", "shrine", "bon_dance"),
)


class KindTests(unittest.TestCase):
    def test_the_name_says_the_kind(self):
        for name, category, kind in BY_NAME:
            self.assertEqual(kind_of(event(name, category)), kind, name)

    def test_a_name_that_only_looks_like_a_kind_does_not(self):
        for name, category, kind in TRAPS:
            self.assertEqual(kind_of(event(name, category)), kind, name)

    def test_the_birthday_of_the_buddha_is_kept_by_temples(self):
        self.assertEqual(kind_of(event("花まつり", "temple")), "hanamatsuri")
        self.assertEqual(kind_of(event("芦屋神社 花まつり（春季大祭）", "shrine")), "shrine_spring")
        self.assertEqual(kind_of(event("坐摩神社 献花祭（花祭）", "shrine")), "shrine_festival")

    def test_the_drawing_helps_where_the_name_is_silent(self):
        self.assertEqual(kind_of(event("岸和田祭", "shrine", "danjiri")), "danjiri")
        self.assertEqual(kind_of(event("瀧谷不動尊 春季大祭", "temple", "fire")), "goma")
        self.assertEqual(kind_of(event("春季大祭", "shrine", "fire")), "fire")
        self.assertEqual(kind_of(event("みなとの夜") | {"type": "fireworks"}), "fireworks")

    def test_a_float_is_a_danjiri_only_where_floats_have_that_name(self):
        autumn = event("神明社 秋祭り", "shrine", "danjiri")
        self.assertEqual(kind_of(autumn), "danjiri")
        self.assertEqual(kind_of(autumn | {"id": 1127}), "danjiri")
        self.assertEqual(kind_of(autumn | {"id": 232050001}), "floats")
        self.assertEqual(kind_of(event("船だんじり", "shrine", "danjiri") | {"id": 245430002}), "danjiri")
        for name in ("長浜曳山祭", "桑名石取祭", "直方山笠"):
            self.assertEqual(kind_of(event(name, "shrine")), "floats", name)
        self.assertEqual(kind_of(event("亀崎祇園まつり", "shrine", "danjiri") | {"id": 232050001}), "gion")

    def test_the_eve_of_a_shrine_is_a_night_fair_in_aomori(self):
        eve = event("普門院 宵宮", "temple")
        self.assertEqual(kind_of(eve | {"id": 22020010}), "yomiya")
        self.assertEqual(kind_of(eve), "temple_festival")
        self.assertEqual(kind_of(event("身代地蔵尊 宵宮", "temple") | {"id": 22010041}), "yomiya")

    def test_the_name_of_the_place_does_not_count_wherever_it_stands(self):
        autumn = event("池上 春日神社 秋祭り", "shrine")
        self.assertEqual(kind_of(autumn, "春日神社"), "shrine_autumn")
        self.assertEqual(kind_of(event("深日漁港ふれあいフェスタ"), "深日漁港"), "town_festival")

    def test_the_great_purification_of_december_is_not_the_one_of_summer(self):
        purification = event("大阪天満宮 大祓式", "shrine")
        self.assertEqual(kind_of(purification | {"rule": "F:6:30"}), "nagoshi")
        self.assertEqual(kind_of(purification | {"rule": "F:12:31"}), "new_year")

    def test_a_quiet_rite_with_floats_is_a_festival_of_floats(self):
        for name in ("開口神社 八朔祭", "百舌鳥八幡宮 月見祭", "古宮神社 夏越祭"):
            self.assertEqual(kind_of(event(name, "shrine", "futon_daiko")), "taikodai", name)
            self.assertEqual(kind_of(event(name, "shrine", "danjiri")), "danjiri", name)
        self.assertEqual(kind_of(event("由良湊神社 夏越し祭り", "shrine", "mikoshi")), "nagoshi")

    def test_a_silent_name_leaves_it_to_the_day(self):
        silent = event("杉之本神社", "shrine")
        self.assertEqual(kind_of(silent | {"rule": "UMA:2"}), "hatsuuma")
        self.assertEqual(kind_of(silent | {"rule": "SETSU"}), "setsubun")
        self.assertEqual(kind_of(event("鈴占神事", "shrine") | {"rule": "SETSU"}), "old_rite")

    def test_a_summer_night_or_lanterns_help_a_town(self):
        self.assertEqual(kind_of(event("横堤縁日", motif="summer_night")), "town_summer")
        self.assertEqual(kind_of(event("みさきの光宴", "city", "lantern")), "lights")
        self.assertEqual(kind_of(event("藤森神社の秋祭り", "shrine", "lantern")), "shrine_autumn")

    def test_the_title_counts_like_the_name(self):
        self.assertEqual(kind_of(event("大歳神社", "shrine", title="左義長")), "tondo")


if __name__ == "__main__":
    unittest.main()
