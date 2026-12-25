import json
import re
import sys
from pathlib import Path

from settings import ROOT, tracked_files

LANGUAGES = ("en", "ja")
FORMAT = re.compile(r"%(?:#@\w+@|(?:\d+\$)?[-+ 0#]*[\d.]*(?:ll|l|h|z)?[@a-zA-Z])")


def units(localization: dict) -> list[dict]:
    found = [localization["stringUnit"]] if "stringUnit" in localization else []
    if "stringSet" in localization:
        words = localization["stringSet"]
        found += [{"state": words.get("state"), "value": value} for value in words.get("values", [])]
    for kinds in localization.get("variations", {}).values():
        for variation in kinds.values():
            found += units(variation)
    for part in localization.get("substitutions", {}).values():
        found += units(part)
    return found


def is_translated(localization: dict | None, states: tuple[str, ...]) -> bool:
    found = units(localization or {})
    return bool(found) and all(unit.get("state") in states and unit.get("value", "").strip() for unit in found)


def needs_words(key: str, entry: dict) -> bool:
    has_words = any(letter.isalpha() for letter in FORMAT.sub("", key))
    return has_words and entry.get("shouldTranslate") is not False


def missing_languages(entry: dict, source: str) -> list[str]:
    texts = entry.get("localizations", {})
    key_is_text = source not in texts and entry.get("extractionState") != "manual"
    missing = []
    for language in LANGUAGES:
        states = ("translated", "new") if language == source else ("translated",)
        if not (language == source and key_is_text) and not is_translated(texts.get(language), states):
            missing.append(language)
    return missing


def catalogue_errors(name: str, catalogue: dict) -> list[str]:
    errors = []
    for key, entry in catalogue["strings"].items():
        if not needs_words(key, entry):
            continue
        if entry.get("extractionState") == "stale":
            errors.append(f"{name}: '{key}' is no longer used, remove it")
            continue
        missing = missing_languages(entry, catalogue["sourceLanguage"])
        errors += [f"{name}: '{key}' is not translated into {language}" for language in missing]
    return errors


def keys(content: object, path: str = "") -> set[str]:
    if not isinstance(content, dict):
        return {path} if content else set()
    return {found for key, value in content.items() for found in keys(value, f"{path}.{key}" if path else key)}


def pair_errors(folder: str, texts: dict[str, dict]) -> list[str]:
    found = {language: keys(content) for language, content in texts.items()}
    everything = set().union(*found.values())
    return [
        f"{folder}/{language}.json: no '{key}'"
        for language in LANGUAGES
        for key in sorted(everything - found.get(language, set()))
    ]


def main() -> int:
    errors, catalogues, pairs = [], [], {}
    for name in tracked_files():
        path = Path(name)
        if path.suffix == ".xcstrings":
            catalogues.append(name)
        elif path.name in ("en.json", "ja.json"):
            pairs.setdefault(str(path.parent), {})[path.stem] = json.loads((ROOT / name).read_text(encoding="utf-8"))
    for name in catalogues:
        errors += catalogue_errors(name, json.loads((ROOT / name).read_text(encoding="utf-8")))
    for folder, texts in pairs.items():
        errors += pair_errors(folder, texts)
    for error in errors:
        print(f"error: {error}", file=sys.stderr)
    if not errors:
        print(f"both languages in {len(catalogues)} app catalogues and {len(pairs)} website folders")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
