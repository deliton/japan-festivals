import io
import subprocess
import sys
import tarfile
import tempfile

import tools
from settings import ROOT


def main(command: list[str]) -> int:
    archive = subprocess.run(["git", "archive", "HEAD"], cwd=ROOT, check=True, capture_output=True).stdout
    with tempfile.TemporaryDirectory() as folder:
        with tarfile.open(fileobj=io.BytesIO(archive)) as content:
            content.extractall(folder, filter="data")
        return subprocess.run([*command, folder], env=tools.environment()).returncode


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
