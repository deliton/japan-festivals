from hosts import Hosts

SOURCES = {
    "example-city": {"match": "city.example.jp", "use": "facts_only", "official": True},
    "wikipedia": {"match": "wikipedia.org", "use": "open"},
    "banned": {"match": "banned.example", "use": "not_allowed"},
    "other": {"match": "", "use": "facts_only"},
}
CITY = "https://www.city.example.jp/festivals.html"
ARTICLE = "https://ja.wikipedia.org/wiki/例神社"
BLOG = "https://blog.example.com/1"
HOSTS = Hosts(SOURCES, ("listing.example",), ("front.example",))


def held(day, end=None, url=CITY, state="held", quote=""):
    return {"year": int(day[:4]), "start": day, "end": end or day, "state": state, "quote": quote, "url": url}


def festival(**more):
    row = {
        "name_ja": "例神社 秋祭り",
        "place": {"name_ja": "例神社", "kind": "shrine", "qid": None, "address_ja": None, "town_ja": None},
        "type": "matsuri",
        "category": "shrine",
        "scale": "neighbourhood",
        "motif": "danjiri",
        "rule": None,
        "dates": [],
        "sources": [{"url": CITY, "from": "city", "gives": ["name"]}],
        "happens_ja": "だんじりが町内を回る。",
        "doubt": "読みは未確認",
        "visit": "festival",
    }
    return row | more
