import json
import sys
from pathlib import Path

from settings import ROOT, tracked_files

LANGUAGES = ("en", "ja")


def units(localization: dict) -> list[dict]:
    if "stringUnit" in localization:
        return [localization["stringUnit"]]
    found = []
    for kinds in localization.get("variations", {}).values():
        for variation in kinds.values():
            found += units(variation)
    return found


def is_translated(localization: dict | None) -> bool:
    found = units(localization or {})
    return bool(found) and all(unit.get("state") == "translated" and unit.get("value") for unit in found)


def catalogue_errors(name: str, catalogue: dict) -> list[str]:
    errors = []
    for key, entry in catalogue["strings"].items():
        if entry.get("shouldTranslate") is False:
            continue
        texts = entry.get("localizations", {})
        for language in LANGUAGES:
            is_key = language == catalogue["sourceLanguage"] and language not in texts
            if not is_key and not is_translated(texts.get(language)):
                errors.append(f"{name}: '{key}' is not translated into {language}")
    return errors


def keys(content: object, path: str = "") -> set[str]:
    if not isinstance(content, dict):
        return {path}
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
