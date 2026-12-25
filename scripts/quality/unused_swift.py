import subprocess
import sys
import time

import tools
from settings import ROOT

INDEX = ROOT / "ios" / "build" / "simulator" / "Index.noindex" / "DataStore"


def main() -> int:
    if not INDEX.is_dir():
        print("error: no index, build the app with INDEX_STORE=YES first", file=sys.stderr)
        return 1
    tools.install_periphery()
    started = time.monotonic()
    command = ["periphery", "scan", "--skip-build", "--index-store-path", str(INDEX)]
    code = subprocess.run(command, cwd=ROOT, env=tools.environment()).returncode
    print(f"scanned in {time.monotonic() - started:.1f} s")
    return code


if __name__ == "__main__":
    sys.exit(main())
