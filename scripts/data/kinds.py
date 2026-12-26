from __future__ import annotations

import re

PLACE_NAME = re.compile(
    r"^\S*?(?:神社|神宮|天満宮|天神宮|八幡宮|護国宮|大社|総社|宮|社|寺|院|庵|不動尊|観音|八幡|(?<![初終い])天神)(?:（[^）]*）)?(?=[\s（]|$)"
)
RULES = (
    ("sea_procession", r"海上渡御|舟神事|船渡御|船祭り|舟まつり|船まつり"),
    ("boat_race", r"ペーロン|ボート|競漕|レガッタ|櫂伝馬"),
    ("sumo", r"相撲|すもう"),
    ("archery", r"流鏑馬|弓(?!削|ヶ|ケ|浜)|歩射|射初|奉射|的神事|的射|百手|御結鎮|騎射|武射"),
    ("nerikuyo", r"おねり|お練り|練供養|練り供養|来迎会|二十五菩薩"),
    (
        "folk_dance",
        r"念仏|念佛|田楽|ザンザ[カコ]|ざんざ[かこ]|こおどり|小踊|雨乞|雨散散|蛙踊|鼓踊|百石踊|太鼓踊|傘踊|風流|鷺舞|葛城踊|はねそ|チャンココ|ちゃんちゃこ|デンデンホー",
    ),
    ("eisa", r"エイサー"),
    ("lion_dance", r"獅子(?!頭)"),
    ("oni", r"鬼追|(?<!餓)鬼会|鬼踊|鬼祭|鬼まつり|追儺|まいそう祭"),
    ("setsubun", r"節分|豆まき|星祭|星まつり|星供"),
    ("tondo", r"左義長|とんど|どんど|どんと|トンド|かくしほちょじ|焚上祭|古札焼"),
    ("hinamatsuri", r"ひなまつり|雛|ひな祭|おひな|ひなめぐり"),
    ("hatsuuma", r"初午|二ノ午|二の午|稲荷祭|稲荷大祭"),
    ("tenjin", r"初天神|終い?天神|天神祭|天神まつり|鷽替|うそ替|うそかえ|菜種御供|菅公祭|天神大祭"),
    ("yakuyoke", r"厄除|厄神|厄ばらい|厄祓|厄払|厄落"),
    ("ebisu", r"^(?!.*夏).*(?:えびす|エビス|ゑびす|戎|恵[比美][寿須]|蛭子|宝恵駕)"),
    ("nagoshi", r"夏越(?!おどり)|茅の輪|茅ノ輪|輪くぐり|輪[抜ぬ]|輪越|大祓|水無月"),
    ("shichigosan", r"七五三"),
    ("otaue", r"田植|御田|おんだ|田遊|お田"),
    ("goma", r"採[燈灯]|柴[燈灯]|護摩|火渡"),
    ("ohitaki", r"火焚|ひたき|お火たき"),
    (
        "fire",
        r"火祭|火まつり|松明|たいまつ|まんどろ|マンドロ|火揚|柱松|愛宕(?:祭|の火)|火伏|秋葉(?:祭|の火)|鎮火|大文字|がんがら",
    ),
    ("inoko", r"亥の子|亥子"),
    ("tanabata", r"七夕|たなばた"),
    (
        "hanamatsuri",
        r"(?<![櫻菜鎮梅桜献])花祭り?(?=[\s（・]|$)|(?:^|\s|お|大佛|誕生|（)花まつり|（花祭|灌仏|降誕|仏生会|甘茶",
    ),
    (
        "obon_service",
        r"盂蘭盆|施餓鬼|精霊|灯籠流|灯篭流|とうろう流|万灯会|万[燈灯]供養|送り火|千日(?:参|まいり|詣)|四万六千日",
    ),
    ("memorial", r"供養|慰霊|追悼|みたま|英霊|人形奉焼|筆まつり|筆祭|針祭|(?<!御)忌(?=\s|（|$)"),
    (
        "bon_dance",
        r"提灯踊|BONダンス|盆ダンス|盆踊|盆おどり|盆オドリ|踊り大会|おどり大会|踊りの夕|総おどり|総踊|"
        r"音頭|盆祭|盆まつり|ぼん踊|スタぼん|VON DANCE|浴衣おどり|越おどり",
    ),
    ("jizobon", r"地蔵盆"),
    ("fireworks", r"花火(?!祭)|HANABI"),
    ("danjiri", r"だんじり|地車|ダンジリ|壇尻|檀尻"),
    ("taikodai", r"布団太鼓|ふとん太鼓|太鼓台|太鼓まつり|太鼓祭|屋台(?!村|まつり)|台場|一気差し"),
    ("mikoshi", r"神輿|みこし|神幸|渡御|御輿|おわたり|お渡り|お走り"),
    ("gion", r"祇園|祗園|ぎおん"),
    ("floats", r"山鉾|曳山|山車|引山|山笠|石取"),
    (
        "kagura",
        r"神楽|湯立|献湯|巫女|探湯|深湯|湯の花",
    ),
    ("moon", r"月見|観月|明月|中秋"),
    (
        "stage_arts",
        r"翁|(?<!可)能「|薪能|狂言|舞楽|雅楽|三番叟|浄瑠璃|浄るり|淨るり|歌舞伎|農村舞台|人形芝居|奉納舞|神事舞|伝統芸能|郷土芸能",
    ),
    (
        "costume_parade",
        r"行列|時代祭|時代まつり|義士|武者|甲冑|楠公|城まつり|お城まつり|大名|戦国|合戦|赤松歴史|清和源氏|"
        r"ワッソ",
    ),
    (
        "lights",
        r"灯籠|燈籠|灯篭|提灯|灯ろう|千[燈灯]|献燈|[燈灯]明|宵詣|とうろう|キャンドル|灯り|あかり(?!る)|ライトアップ|イルミ|ろうそく|百灯|ランタン|ルミナリエ|献灯|燈路|灯路|燈会|灯会|灯火|"
        r"竹灯|行灯|行燈|ともしび|光の|ひかりの|ルネサンス光|万[燈灯]|ウィンターランド|Winter Land",
    ),
    ("fireflies", r"ホタル(?!イカ)|ほたる(?!いか)|蛍"),
    ("blossom", r"桜(?:まつり|祭)|さくら(?:まつり|祭)|サクラ|花見|観桜|さくらふれあい祭"),
    (
        "flowers",
        r"梅まつり|うめまつり|梅祭|梅花祭|梅フェス|献梅|菊(?:まつり|フェス|花展|人形)|(?:ふじ|フジ|藤)(?:まつり|祭)|菖蒲|しょうぶ|あやめ祭|"
        r"バラ|ばら|ローズ|あじさい|紫陽花|つつじ|ツツジ|ぼたん祭|牡丹|水仙|コスモス|ひまわり|ハス(?:まつり|祭)|蓮(?:まつり|祭|見)|椿(?:まつり|祭)|彼岸花|ダリア|サザンカ|チューリップ|菜の花|"
        r"シャクナゲ|石楠花|萩(?:まつり|祭)|桃まつり|芝桜|ポピー|花水木|植木まつり|(?<!新)緑まつり|花と緑",
    ),
    ("autumn_leaves", r"もみじ|紅葉"),
    ("tea", r"献茶|茶会|茶まつり|茶祭"),
    (
        "food",
        r"酒(?:まつり|祭|蔵|ぐら)|お酒|日本酒|地酒|牡蠣|かき(?:祭|まつり)|カニ|かに(?:まつり|祭|豊漁|鍋)|[がガ][にニ]まつり|ほたるいか|ホタルイカ|そばまつり|"
        r"そば祭|ワイン|グルメ|たこ焼|食フェ|くいだおれ|味まつり|味覚|鮎(?:まつり|祭)|うどん|フード|しらす|鯛(?:まつり|祭)|ハモ|鱧(?!切)|ビール|はもまつり|"
        r"鍋(?:まつり|祭|めぐり)|栗(?:まつり|祭)|枝豆|黒豆|ぶどう|いちじく|玉ねぎ|みかん|いちご|柿(?:まつり|祭)|猪(?:まつり|祭)|餅つき|もちつき|餅まつり|"
        r"うまいもん|ゆず|但馬牛|(?<![ィニナー])バル",
    ),
    (
        "trade_fair",
        r"農業|産業|物産|商工|農林|収穫|ＪＡ|JA|農協|漁港|水産|刃物|金物|陶器|瓦|織物|そろばん|かばん|ものづくり|クラフト|林業|農まつり",
    ),
    (
        "market",
        r"蚤の市|手づくり市|手作り市|にぎわい市|門前市|植木市|骨董|マルシェ|フリーマ|夜店|夜市|バザール|バザー|古代市|盆の市|恵比須市|"
        r"墓店|あきんど|歳の市",
    ),
    (
        "ennichi",
        r"縁日|千日祭|(?<!豆)会式|だいっさん|地蔵|天供|弘法|御影供|観音祭|観世音|不動(?!産)|毘沙門|弁天(?!池)|弁財天|辯天|聖天|庚申|薬師|妙見|虚空蔵|閻魔|えんま|鬼子母|大黒(?:祭|天)|"
        r"荒神(?!社|谷|川)|帝釈|行者|大日祭|のざき",
    ),
    (
        "temple_service",
        r"法要|法会|大般若|開帳|御忌|報恩講|開山|聖霊会|開扉|彼岸(?!花)|除夜の鐘|涅槃|虫干|経(?:法要|会|供養)|御当会|聖徳太子|青葉[祭ま]|虫払|戸開|戸閉|修正会|修二会|結縁|勝軍会|"
        r"万部",
    ),
    ("new_year", r"歳旦|元旦|初詣|年越|大晦日|元始祭|新年|正月|除夜祭"),
    ("thanksgiving", r"新嘗|神嘗|収穫感謝|宝之市|抜穂|八朔|風祭|風鎮"),
    ("spring_prayer", r"祈年|春祈祷|紀元"),
    ("medicine", r"神農|薬祖|くすり"),
    (
        "old_rite",
        r"粥占|鈴占|神事|蹴鞠|庖丁|包丁|蟇目|大蛇|御頭渡|御針|放生|釋奠|鎮花祭|まくら祭|水かけ|樽かき|鱧切|リョンリョン|どやどや|ヤホー|[賽塞道][のノ]神",
    ),
    ("yosakoi", r"よさこい|YOSAKOI|良さ恋|踊っこ|ダンス|サンバ"),
)
SHRINE_SEASONS = (
    ("shrine_spring", r"春"),
    ("shrine_summer", r"夏|ゆかた|浴衣"),
    ("shrine_autumn", r"秋"),
    ("shrine_main", r"例祭|例大祭|禮大祭|例祭礼"),
)
MOTIF_KINDS = {
    "danjiri": "danjiri",
    "futon_daiko": "taikodai",
    "mikoshi": "mikoshi",
    "lion_dance": "lion_dance",
    "bon_dance": "bon_dance",
    "sea_procession": "sea_procession",
    "fire": "fire",
    "tanabata": "tanabata",
    "kagura": "kagura",
    "setsubun": "setsubun",
    "fireworks": "fireworks",
    "ebisu": "ebisu",
}
FLOATS = ("danjiri", "futon_daiko")
DANJIRI_LAND = (0, 27, 28, 29, 30, 33, 36)
TSUGARU_FAIRS = re.compile(r"宵宮")
AOMORI = 2
QUIET_RITES = ("nagoshi", "thanksgiving", "moon")
FLOATING_DAYS = {"UMA": "hatsuuma", "SETSU": "setsubun"}
TOWN_SUMMER = re.compile(r"夏|なつ|サマー|納涼|夕涼|ゆかた|浴衣")
BY_CATEGORY = {"shrine": "shrine_festival", "temple": "temple_festival", "city": "city_festival"}
CITY_NAMES = re.compile(r"[市区町村]民(?:さくら)?まつり|[市区町]民祭|神戸まつり")
TEMPLE_ONLY = ("hanamatsuri",)
HOLY_DAYS = ("ennichi",)
LAST_MONTH = re.compile(r"[A-Z]+:12:")
GENERAL = ("shrine_festival", "temple_festival", "city_festival", "town_festival", "town_summer", "yomiya")
KINDS = (*(name for name, _ in (*RULES, *SHRINE_SEASONS)), *GENERAL)


def prefecture_of(event: dict) -> int:
    return int(event["id"]) // 10_000_000


def first_match(rules: tuple[tuple[str, str], ...], text: str) -> str | None:
    return next((name for name, pattern in rules if re.search(pattern, text)), None)


def own_name(event: dict, place: str) -> str:
    whole = f"{PLACE_NAME.sub('', event['name_ja'])} {event['title_ja'] or ''}"
    return (whole.replace(place, " ") if place else whole).strip()


def named_kind(event: dict, name: str) -> str | None:
    left_out = {"temple": (), "shrine": TEMPLE_ONLY}.get(event["category"], (*TEMPLE_ONLY, *HOLY_DAYS))
    kind = first_match(tuple(rule for rule in RULES if rule[0] not in left_out), name)
    if kind == "nagoshi" and LAST_MONTH.match(event.get("rule") or ""):
        return "new_year"
    return None if kind in QUIET_RITES and event["motif"] in FLOATS else kind


def kind_by_day(event: dict) -> str | None:
    return FLOATING_DAYS.get((event.get("rule") or "").partition(":")[0])


def kind_by_motif(event: dict) -> str | None:
    if (event["category"], event["motif"]) == ("temple", "fire"):
        return "goma"
    if event["motif"] == "lantern" and event["category"] != "shrine":
        return "lights"
    if event["motif"] == "danjiri" and prefecture_of(event) not in DANJIRI_LAND:
        return "floats"
    return MOTIF_KINDS.get(event["motif"])


def general_kind(event: dict, name: str) -> str:
    category = event["category"]
    if category == "shrine":
        return first_match(SHRINE_SEASONS, name) or BY_CATEGORY[category]
    if category == "temple":
        return BY_CATEGORY[category]
    if TOWN_SUMMER.search(name) or (category == "community" and event["motif"] == "summer_night"):
        return "town_summer"
    return BY_CATEGORY.get(category, "town_festival")


def kind_of(event: dict, place: str = "") -> str:
    if event["type"] == "fireworks":
        return "fireworks"
    name = own_name(event, place)
    if CITY_NAMES.search(name):
        return "city_festival"
    if prefecture_of(event) == AOMORI and TSUGARU_FAIRS.search(name):
        return "yomiya"
    return named_kind(event, name) or kind_by_day(event) or kind_by_motif(event) or general_kind(event, name)
