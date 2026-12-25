import hashlib
import os
import platform
import subprocess
import sys
import tarfile
import urllib.request
import zipfile
from pathlib import Path

from settings import ROOT

HOME = ROOT / "build" / "quality"
VENV = HOME / "venv"
BIN = HOME / "bin"
REQUIREMENTS = ROOT / "scripts" / "quality" / "requirements.txt"
GITLEAKS = "8.24.3"
SWIFTLINT = "0.59.1"
PERIPHERY = "3.8.0"
SWIFT_IMAGE = "swift:6.1-noble"
SWIFTLINT_IMAGE = f"ghcr.io/realm/swiftlint:{SWIFTLINT}"
RELEASES = {
    "gitleaks": f"https://github.com/gitleaks/gitleaks/releases/download/v{GITLEAKS}",
    "periphery": f"https://github.com/peripheryapp/periphery/releases/download/{PERIPHERY}",
    "swiftlint": f"https://github.com/realm/SwiftLint/releases/download/{SWIFTLINT}",
}
SHA256 = {
    "periphery-3.8.0.zip": "07d4e286e31dd79164df39097e0b59f533c94badbe18158464a455ea88a166d7",
    "gitleaks_8.24.3_linux_x64.tar.gz": "9991e0b2903da4c8f6122b5c3186448b927a5da4deef1fe45271c3793f4ee29c",
    "gitleaks_8.24.3_linux_arm64.tar.gz": "5f2edbe1f49f7b920f9e06e90759947d3c5dfc16f752fb93aaafc17e9d14cf07",
    "gitleaks_8.24.3_darwin_x64.tar.gz": "41c44ae8ad1d6eef57d4526ad0fd67d8129eee9a856f55c2b3b9395fd3d9ec0f",
    "gitleaks_8.24.3_darwin_arm64.tar.gz": "b90f13bb8c90ab72083d9b0c842e39dafb82c0e5c3f872f407366b7a58909013",
    "portable_swiftlint.zip": "58f9be8a4677900c945e2c618168223f4dd620a0cc65c9ccc5ea0f70433e89c1",
}


def environment() -> dict[str, str]:
    folders = [VENV / "bin", BIN, ROOT / "node_modules" / ".bin"]
    return os.environ | {"PATH": os.pathsep.join([*map(str, folders), os.environ["PATH"]])}


def download(tool: str, archive: str) -> Path:
    target = HOME / archive
    with urllib.request.urlopen(f"{RELEASES[tool]}/{archive}", timeout=120) as answer:
        content = answer.read()
    if hashlib.sha256(content).hexdigest() != SHA256[archive]:
        raise SystemExit(f"error: {archive} does not have the expected SHA-256")
    HOME.mkdir(parents=True, exist_ok=True)
    target.write_bytes(content)
    return target


def install_python() -> None:
    stamp = VENV / "requirements.sha256"
    wanted = hashlib.sha256(REQUIREMENTS.read_bytes()).hexdigest()
    if stamp.exists() and stamp.read_text(encoding="utf-8") == wanted:
        return
    subprocess.run([sys.executable, "-m", "venv", str(VENV)], check=True)
    pip = [str(VENV / "bin" / "python"), "-m", "pip", "install", "--quiet", "--disable-pip-version-check"]
    subprocess.run([*pip, "-r", str(REQUIREMENTS)], check=True)
    stamp.write_text(wanted, encoding="utf-8")


def installed(tool: str, version: str) -> bool:
    stamp = BIN / f"{tool}.version"
    return stamp.exists() and stamp.read_text(encoding="utf-8") == version


def finish(tool: str, version: str) -> None:
    (BIN / tool).chmod(0o755)
    (BIN / f"{tool}.version").write_text(version, encoding="utf-8")


def install_gitleaks() -> None:
    if installed("gitleaks", GITLEAKS):
        return
    machine = "arm64" if platform.machine() in ("arm64", "aarch64") else "x64"
    archive = download("gitleaks", f"gitleaks_{GITLEAKS}_{platform.system().lower()}_{machine}.tar.gz")
    BIN.mkdir(parents=True, exist_ok=True)
    with tarfile.open(archive) as content:
        content.extract("gitleaks", BIN, filter="data")
    finish("gitleaks", GITLEAKS)


def install_swiftlint() -> None:
    if platform.system() != "Darwin" or installed("swiftlint", SWIFTLINT):
        return
    BIN.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(download("swiftlint", "portable_swiftlint.zip")) as content:
        content.extract("swiftlint", BIN)
    finish("swiftlint", SWIFTLINT)


def install_periphery() -> None:
    if installed("periphery", PERIPHERY):
        return
    BIN.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(download("periphery", f"periphery-{PERIPHERY}.zip")) as content:
        for name in ("periphery", "libIndexStore.dylib"):
            content.extract(name, BIN)
    finish("periphery", PERIPHERY)


def install_node() -> None:
    lock = (ROOT / "package-lock.json").read_bytes()
    stamp = ROOT / "node_modules" / ".quality-lock"
    wanted = hashlib.sha256(lock).hexdigest()
    if stamp.exists() and stamp.read_text(encoding="utf-8") == wanted:
        return
    subprocess.run(["npm", "ci", "--no-audit", "--no-fund"], cwd=ROOT, check=True)
    stamp.write_text(wanted, encoding="utf-8")


INSTALLERS = {
    "python": install_python,
    "node": install_node,
    "gitleaks": install_gitleaks,
    "swiftlint": install_swiftlint,
}


def docker_answers() -> bool:
    try:
        return subprocess.run(["docker", "info"], capture_output=True, timeout=20).returncode == 0
    except (OSError, subprocess.TimeoutExpired):
        return False


def swift_command(image: str, command: list[str]) -> list[str]:
    if platform.system() == "Darwin":
        return command
    return ["docker", "run", "--rm", "-v", f"{ROOT}:/work", "-w", "/work", image, *command]


def swift_tools_answer() -> bool:
    return platform.system() == "Darwin" or docker_answers()
