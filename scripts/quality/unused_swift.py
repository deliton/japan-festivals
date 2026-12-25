import subprocess
import sys
import time
from pathlib import Path

import tools
from settings import ROOT

INDEX = ROOT / "ios" / "build" / "simulator" / "Index.noindex" / "DataStore"
SAMPLES = ("YoibiApp", "EventDatabase")


def missing(index: Path) -> list[str]:
    return [name for name in SAMPLES if not any(index.glob(f"v*/units/{name}.o-*"))]


def main() -> int:
    absent = missing(INDEX)
    if absent:
        print(f"error: no index of {', '.join(absent)}, build the app with INDEX_STORE=YES first", file=sys.stderr)
        return 1
    tools.install_periphery()
    started = time.monotonic()
    command = ["periphery", "scan", "--skip-build", "--index-store-path", str(INDEX)]
    code = subprocess.run(command, cwd=ROOT, env=tools.environment()).returncode
    print(f"scanned in {time.monotonic() - started:.1f} s")
    return code


if __name__ == "__main__":
    sys.exit(main())
