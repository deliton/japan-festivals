from __future__ import annotations


def is_open(source: str, sources: dict[str, dict]) -> bool:
    return sources.get(source, {}).get("use") == "open"


def problems_of(event: dict, place: dict, sources: dict[str, dict]) -> list[str]:
    named, facts = {item["source"] for item in event["sources"]}, event.get("facts", [])
    everywhere = named | {fact["source"] for fact in facts}
    found = {
        "a source that is not in the list": not everywhere <= sources.keys(),
        "a source that forbids it": any(sources.get(name, {}).get("use") == "not_allowed" for name in everywhere),
        "a fact from a source without an open licence": not all(is_open(fact["source"], sources) for fact in facts),
    }
    if not all(is_open(source, sources) for source in named):
        found |= {"words of the page": bool(event["highlight_ja"]), "a registry number": bool(place["registry"])}
    return [problem for problem, true in found.items() if true]


def refuse_closed(catalog: dict, sources: dict[str, dict]) -> None:
    places = {place["id"]: place for place in catalog["places"]}
    wrong = [
        f"event {event['id']}: {problem}"
        for event in catalog["events"]
        for problem in problems_of(event, places[event["place"]], sources)
    ]
    if wrong:
        raise ValueError("not for the open edition: " + "; ".join(wrong[:5]))
