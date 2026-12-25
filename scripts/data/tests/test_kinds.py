import unittest

from kinds import kind_of


def event(name: str, category: str = "community", motif: str = "general", title: str | None = None) -> dict:
    return {"name_ja": name, "title_ja": title, "type": "matsuri", "category": category, "motif": motif}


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

    def test_the_title_counts_like_the_name(self):
        self.assertEqual(kind_of(event("大歳神社", "shrine", title="左義長")), "tondo")


if __name__ == "__main__":
    unittest.main()
