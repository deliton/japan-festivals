from __future__ import annotations

import re

from update.names import is_common

DOING = r"(?:され|せ|しており|いたしており|し|いたし|致し|でき|出来|あり|行い|行わ|行え)"
NOT_HELD = rf"(?:開催|実施)(?:の?予定)?(?:は|を|が)?{DOING}?(?:ない|ません|ず(?!れ))"
MENTION = {
    "cancelled": re.compile(
        rf"中止|見送|休止|取り?や?止?め|とりやめ|見合わ?せ|(?<![・、/])キャンセル(?!料|待|ポリシー|規定|・払[^。]*(?:でき|不可|かね)|は?(?:でき|不可))|断念|自粛|お休み(?!処|所)|行いません|行わ(?:ない|ず|れ(?:ない|ません|ず))|(?i:cancel)|{NOT_HELD}"
    ),
    "postponed": re.compile(r"延期|順延"),
    "changed": re.compile(r"変更|振り?替え?(?!休日|輸送)|繰り?(?:上|下)げ"),
}
DONE = r"(?:と(?:なり|いたし|し|決)|に(?:なり|いたし|決)|し(?:ます|ました)|いたし(?:ます|ました)|です)"
WEATHER = r"(?:小雨|雨|雨天|大雨|荒天|悪天候|天候不良|強風|警報|台風)"
IF = r"(?:(?:の?場合|(?<!\d)時|の?際)(?![のを]))"
PART = r"メールアドレス|パスワード|文字|サイズ|大きさ|配色|色合い|背景|行間|言語|表示"
ON_THE_SITE = rf"(?:{PART})(?:{PART}|色|設定|の|を|・|や|と){{0,6}}変更"
STOPS = r"(?:中止|順延|延期|変更)"
DECIDED = r"(?:する)?(?:こと)?(?:と|に|を|が)?(?:いた|致)?(?:なりました|なった|しました|した|決定|決ま|決め)"
HARMLESS = re.compile(
    rf"{WEATHER}{IF}?(?:等|など)?(?:は|には|も)?[、,]?{STOPS}(?!{DONE}|のお|[をが]決)"
    rf"|{WEATHER}{IF}\|{STOPS}(?!{DONE}|のお|[をが]決)"
    rf"|{WEATHER}[^。|※]{{0,12}}?{IF}(?:は|には)?[、,]?[^。|※]{{0,12}}?{STOPS}(?!{DECIDED})"
    rf"|{ON_THE_SITE}|^変更$|開催[/・](?:中止|延期)|変更(?:されて|となって|になって)いる場合|変更される場合"
    rf"|{STOPS}(?!{DECIDED})[^。|]{{0,16}}(?:場合|可能性|こと|恐れ|おそれ)(?:が|も)(?:あ|ござ|御座)"
    r"|(?:販売|受付|募集|拝観|入館|観覧)[はをの]?(?:行わ(?:ない|ず)|行いません|休止|中止)"
    rf"|{STOPS}(?:の|となる|する)場合(?:は|に|、)"
    rf"|(?:前日|当日|早朝|\d+時)[^。|]{{0,20}}{STOPS}(?:を|の)(?:決定|判断)(?:し[、,]|を)[^。|]{{0,50}}(?:お知らせ|案内|掲載)"
    rf"|{STOPS}(?:(?:・|、|や|または|又は|もしくは|及び){STOPS}){{0,3}}(?:と|に|を)?(?:する|なる|なり|される|させていただく)(?:場合|こと|可能性)(?:が|も)(?:あ|ござ)"
)
PAUSED = re.compile(r"(?P<name>[^\s、。|()]{3,40})\s*[ー(【\[-]\s*(?:現在)?\s*休止中\s*[ー)】\]-]")
OURS = re.compile(r"年|今|本|第\d+回")
FESTIVAL = re.compile(r"祭|まつり|踊|おどり|花火|音頭|獅子|太鼓|だんじり|神事|神社|寺|宮")
SETTLED = re.compile(
    rf"変更[前後]|(?:中止|延期|順延|休止|変更)(?:{DONE}|とさせ|[がをに]?決|のお知らせ)|見送(?:り|る|ら)|取り?や?止|とりやめ|見合わ?せ|断念|自粛"
    rf"|(?:本年|今年)度?[^。]{{0,20}}(?:行いません|行われ(?:ない|ません|ず)|{NOT_HELD})"
)
OPEN, CLOSE = r"[【\[(<《]", r"[】\])>》]"
SIGN = rf"{OPEN}\s*(?:開催)?中止\s*{CLOSE}"
SIGN_BEFORE = re.compile(rf"{SIGN}\s*$")
SAID_AFTER = re.compile(
    rf"\s*(?:{SIGN}|(?:は|の|、|,|\s|本年度?|今年度?|\d{{4}}年度?|令和\d+年度?|大会|開催)*中止(?:{DONE}|のお知らせ\s*(?:$|\|)))"
)
OTHER_YEAR = re.compile(r"昨年|前年|過去|一昨年|例年|から|以降|まで")


def is_ours(name: str, keys: list[str]) -> bool:
    if is_common(name) or OURS.search(name) or not FESTIVAL.search(name):
        return True
    return any(key in name or name in key for key in keys)


def without_paused(text: str, keys: list[str]) -> str:
    return PAUSED.sub(lambda found: found[0] if is_ours(found["name"], keys) else found["name"], text)


def without_harmless(text: str) -> str:
    return text if "本日" in text else HARMLESS.sub(" ", text)


def mentioned(texts: list[str]) -> str:
    left = [without_harmless(re.sub(r"\s+", "", text)) for text in texts]
    return next((kind for kind, pattern in MENTION.items() if any(pattern.search(text) for text in left)), "")


def is_decided(text: str) -> bool:
    return bool(SETTLED.search(without_harmless(re.sub(r"\s+", "", text))))


def is_called_off(text: str, blocks: list[tuple[int, int]]) -> bool:
    if OTHER_YEAR.search(text):
        return False
    return any(SAID_AFTER.match(text[end:]) or SIGN_BEFORE.search(text[:start]) for start, end in blocks)
