from __future__ import annotations

import argparse
import json
import shutil
import sqlite3
import subprocess
import tempfile
import time
from pathlib import Path

import build_db
import delta
import synthetic
import tree
from editions import ROOT, SAMPLE

CHANGED = 500
ADDED = 200
TOWNS = 1741


def git(folder: Path, *words: str) -> None:
    subprocess.run(["git", "-C", str(folder), *words], check=True, capture_output=True)


def repository(folder: Path) -> Path:
    folder.mkdir()
    git(folder, "init", "-q")
    git(folder, "config", "user.name", "bench")
    git(folder, "config", "user.email", "bench@example.com")
    return folder


def committed_bytes(folder: Path, message: str) -> int:
    git(folder, "add", "-A")
    git(folder, "commit", "-qm", message)
    git(folder, "gc", "-q", "--prune=now")
    return sum(path.stat().st_size for path in (folder / ".git").rglob("*") if path.is_file())


def town_of(event: dict) -> str:
    town = event["id"] % TOWNS
    return f"{town % 47 + 1:02}{town // 47:03}"


def write_sources(folder: Path, catalog: dict, towns: set[str]) -> None:
    grouped = {code: {"places": [], "events": [], "texts": {}} for code in towns}
    places = {place["id"]: place for place in catalog["places"]}
    for event in catalog["events"]:
        town = grouped.get(town_of(event))
        if town:
            town["places"].append(places[event["place"]])
            town["events"].append({key: value for key, value in event.items() if key != "texts"})
            town["texts"][str(event["id"])] = event["texts"]
    for code, town in grouped.items():
        texts = town.pop("texts")
        tree.write_json(tree.town_file(folder, "catalog", code), town)
        tree.write_json(tree.town_file(folder, "media/texts", code), texts)


def change_dates(catalog: dict, writer: synthetic.Writer, release: int) -> set[str]:
    picked = writer.random.sample(catalog["events"], CHANGED)
    for event in picked:
        item = event["occurrences"][0]
        item["checked_on"] = f"2027-{release:02}-15"
        if item["start"]:
            item["state"] = "confirmed"
            if writer.random.random() < 0.1:
                item["start"] = item["end"] = f"2027-10-{writer.random.randint(1, 28):02}"
    return {town_of(event) for event in picked}


def add_events(catalog: dict, original: dict, writer: synthetic.Writer) -> set[str]:
    places = {place["id"]: place for place in original["places"]}
    towns = set()
    for number in range(ADDED):
        model = writer.random.choice(original["events"])
        event, place = writer.event((model, places[model["place"]]), synthetic.FIRST_ID - 1 - number, 3000)
        catalog["events"].insert(0, event)
        catalog["places"].insert(0, place)
        towns.add(town_of(event))
    return towns


class History:
    def __init__(self, work: Path, reference: dict):
        self.work, self.reference = work, reference
        self.binary, self.readable = repository(work / "binary"), repository(work / "readable")
        self.previous: Path | None = None

    def commit(self, what: str, catalog: dict, towns: set[str]) -> dict:
        database = self.work / f"{time.time_ns()}.sqlite"
        start = time.perf_counter()
        build_db.build(catalog, self.reference, database, note=synthetic.NOTE)
        seconds = time.perf_counter() - start
        shutil.copyfile(database, self.binary / "yoibi.sqlite")
        packed = self.binary / "yoibi.sqlite.gz"
        packed.write_bytes(delta.pack(database.read_bytes()))
        write_sources(self.readable, catalog, towns)
        change = delta.write_delta(self.previous, database, self.work / "deltas") if self.previous else None
        self.previous = database
        return {
            "change": what,
            "database_bytes": database.stat().st_size,
            "download_bytes": packed.stat().st_size,
            "delta_bytes": change.stat().st_size if change else None,
            "build_seconds": round(seconds, 1),
            "git_with_database_bytes": committed_bytes(self.binary, what),
            "git_with_readable_files_bytes": committed_bytes(self.readable, what),
        }

    def keep_for_apply(self, count: int, first: Path) -> None:
        folder = ROOT / "bench" / "out"
        folder.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(first, folder / f"synthetic-{count}.sqlite")
        change = next((self.work / "deltas").glob("*.gz"))
        shutil.copyfile(change, folder / f"delta-{count}.json.gz")


def measure(count: int, work: Path) -> dict:
    original, reference = build_db.load("open", SAMPLE)
    writer = synthetic.Writer(20261225)
    catalog = synthetic.multiply(original, count, 3000, writer)
    history = History(work, reference)
    steps = [history.commit("first", catalog, {town_of(event) for event in catalog["events"]})]
    first = history.previous
    steps.append(history.commit("dates", catalog, change_dates(catalog, writer, 1)))
    history.keep_for_apply(count, first)
    for release in (2, 3):
        steps.append(history.commit("dates", catalog, change_dates(catalog, writer, release)))
    steps.append(history.commit("new festivals", catalog, add_events(catalog, original, writer)))
    files = [path for path in history.readable.rglob("*.json") if ".git" not in path.parts]
    return {
        "events": count,
        "changed_dates": CHANGED,
        "added_events": ADDED,
        "readable_files": len(files),
        "largest_readable_file_bytes": max(path.stat().st_size for path in files),
        "steps": steps,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("counts", type=int, nargs="*", default=[8500, 28000])
    options = parser.parse_args()
    results = []
    for count in options.counts:
        with tempfile.TemporaryDirectory() as folder:
            results.append(measure(count, Path(folder)))
    content = {"sqlite": sqlite3.sqlite_version, "results": results}
    (ROOT / "bench" / "history-results.json").write_text(json.dumps(content, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
