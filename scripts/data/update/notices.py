from __future__ import annotations

import re

MENTION = {"cancelled": re.compile(r"中止|見送|休止|取りやめ|取り止め"), "postponed": re.compile(r"延期|順延")}
DONE = r"(?:と(?:なり|いたし|し|決)|に(?:なり|いたし|決)|し(?:ます|ました)|いたし(?:ます|ました)|です)"
WEATHER = r"(?:小雨|雨|雨天|大雨|荒天|悪天候|天候不良|強風|警報|台風)"
HARMLESS = re.compile(
    rf"{WEATHER}の?(?:時|場合|際|等|など)?(?:は|には|も)?[、,]?\s*(?:中止|順延|延期)(?!{DONE}|のお)"
    rf"|{WEATHER}[^。|※]{{0,12}}(?:場合|時|際)(?:は|には)?[、,]?[^。|※]{{0,12}}?(?:中止|順延|延期)"
    r"|(?:中止|順延|延期)(?:と|に|を)?(?:する|なる|なり|させていただく)(?:場合|こと|可能性)(?:が|も)"
)
HERE = re.compile(
    rf"(?:【|\[|\(|<|《)\s*(?:開催)?中止\s*(?:】|\]|\)|>|》)"
    rf"|^\s*(?:は|を|の|、|,|\s|本年度?|今年度?|\d{{4}}年度?|令和\d+年度?|大会|開催)*中止(?:{DONE}|のお知らせ|について)"
)
WHOLE_CELL = re.compile(rf"(?:開催)?中止{DONE}[^|]{{0,3}}")
OTHER_YEAR = re.compile(r"昨年|前年|過去|一昨年|例年|から|以降|まで")


def without_harmless(text: str) -> str:
    return HARMLESS.sub(" ", text)


def mentioned(texts: list[str]) -> str:
    left = [without_harmless(text) for text in texts]
    return next((kind for kind, pattern in MENTION.items() if any(pattern.search(text) for text in left)), "")


def is_called_off(text: str, blocks: list[tuple[int, int]]) -> bool:
    if OTHER_YEAR.search(text) or not blocks:
        return False
    cells = [cell.strip() for cell in text.split("|")]
    if any(WHOLE_CELL.fullmatch(cell) for cell in cells):
        return True
    return any(HERE.search(text[end:].split("|")[0]) or HERE.match(text[:start][-8:].strip()) for start, end in blocks)
