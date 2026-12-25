from __future__ import annotations

import re

MENTION = {
    "cancelled": re.compile(
        r"中止|見送|休止|取りやめ|取り止め|見合わせ|(?:開催|実施)(?:し|いたし|致し)?(?:ない|ません)|行いません|行わない"
    ),
    "postponed": re.compile(r"延期|順延"),
    "changed": re.compile(r"変更"),
}
DONE = r"(?:と(?:なり|いたし|し|決)|に(?:なり|いたし|決)|し(?:ます|ました)|いたし(?:ます|ました)|です)"
WEATHER = r"(?:小雨|雨|雨天|大雨|荒天|悪天候|天候不良|強風|警報|台風)"
IF = r"(?:の?場合|(?<!\d)時|の?際)"
STOPS = r"(?:中止|順延|延期|変更)"
HARMLESS = re.compile(
    rf"{WEATHER}{IF}?(?:等|など)?(?:は|には|も)?[、,]?\s*{STOPS}(?!{DONE}|のお)"
    rf"|{WEATHER}[^。|※]{{0,12}}?{IF}(?:は|には)?[、,]?[^。|※]{{0,12}}?{STOPS}(?:{DONE})?"
    rf"|{STOPS}(?:と|に|を)?(?:する|なる|なり|させていただく)(?:場合|こと|可能性)(?:が|も)(?:あ|ござ)"
)
OPEN, CLOSE = r"[【\[(<《]", r"[】\])>》]"
SIGN = rf"{OPEN}\s*(?:開催)?中止\s*{CLOSE}"
SIGN_BEFORE = re.compile(rf"{SIGN}\s*$")
SAID_AFTER = re.compile(
    rf"\s*(?:{SIGN}|(?:は|の|、|,|\s|本年度?|今年度?|\d{{4}}年度?|令和\d+年度?|大会|開催)*中止(?:{DONE}|のお知らせ\s*(?:$|\|)))"
)
OTHER_YEAR = re.compile(r"昨年|前年|過去|一昨年|例年|から|以降|まで")
ABOUT_ANOTHER = re.compile(r"[^。、]{2,24}?(?:は|が)")
ABOUT_ALL = re.compile(r"本年|今年|今回|開催|すべて|全て|全行事|下記|以下|行事|イベント|本ページ|\d{4}年|令和")


def without_harmless(text: str) -> str:
    return text if "本日" in text else HARMLESS.sub(" ", text)


def mentioned(texts: list[str]) -> str:
    left = [without_harmless(text) for text in texts]
    return next((kind for kind, pattern in MENTION.items() if any(pattern.search(text) for text in left)), "")


def names_another(text: str) -> bool:
    subject = ABOUT_ANOTHER.match(text)
    return bool(subject) and not ABOUT_ALL.search(subject[0])


def is_called_off(text: str, blocks: list[tuple[int, int]]) -> bool:
    if OTHER_YEAR.search(text):
        return False
    return any(SAID_AFTER.match(text[end:]) or SIGN_BEFORE.search(text[:start]) for start, end in blocks)
