import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def load() -> dict:
    return json.loads((ROOT / "quality" / "config.json").read_text(encoding="utf-8"))


def git(*args: str) -> str:
    return subprocess.run(["git", *args], cwd=ROOT, check=True, capture_output=True, text=True).stdout


def tracked_files() -> list[str]:
    return [name for name in git("ls-files", "-z").split("\0") if name and (ROOT / name).is_file()]
