import tempfile
import unittest
from pathlib import Path

from comments import (
    comment_errors,
    css_comments,
    hash_comments,
    python_comments,
    sql_comments,
    switches,
    yaml_comments,
)
from repository import ignored_errors, path_errors, private_errors, swift_errors, switch_errors
from repository import image_errors as image_file_errors
from settings import load

CONFIG = load()


class CommentTests(unittest.TestCase):
    def test_python(self):
        self.assertEqual(python_comments("#!/usr/bin/env python3\na = '# no'\nb = 1  # yes\n"), [3])

    def test_shell_and_yaml(self):
        text = '#!/usr/bin/env bash\necho "# no" $# ${#a[@]}\n# yes\nx=1 #yes\nurl: a#b\n'
        self.assertEqual(hash_comments(text), [3, 4])
        self.assertEqual(hash_comments("cat <<'EOF' >> out\n## Results\nEOF\n# yes\n"), [4])

    def test_yaml(self):
        text = "body: |\n  ## Results\n\n  # more\nrun: |\n  # yes\n  ls\nname: x # yes\n"
        self.assertEqual(yaml_comments(text), [6, 8])

    def test_sql_and_css(self):
        self.assertEqual(sql_comments("SELECT '--no';\n-- yes\n/* yes */"), [2, 3])
        self.assertEqual(css_comments('a { content: "/*"; }\n/* yes */'), [2])

    def test_rules_cannot_be_switched_off(self):
        for mark in (
            "swiftlint:disable all",
            "oxlint-disable",
            "eslint-disable-next-line",
            "@ts-ignore",
            "prettier-ignore",
        ):
            self.assertEqual(switches(f"let a = 1\n// {mark}\n"), [2], mark)

    def test_names_the_file_and_the_line(self):
        with tempfile.TemporaryDirectory() as folder:
            Path(folder, "a.py").write_text("a = 1\n# b\n", encoding="utf-8")
            self.assertEqual(
                comment_errors(["a.py"], Path(folder)), ["a.py:2: code comment, or a mark that switches a check off"]
            )


class RepositoryTests(unittest.TestCase):
    def test_private_files(self):
        wrong = ["private/data/a.json", "ios/private/x.json", ".env.local", "ios/AuthKey.p8"]
        right = [".env.example", "src/lib/private-mode.ts", "data/a.json"]
        self.assertEqual(len(private_errors([*wrong, *right])), len(wrong))

    def test_photo_files(self):
        wrong = ["public/kobe.JPG", "ios/App/Assets.xcassets/Photo.imageset/a.png", "src/app/x.webp"]
        right = ["src/fox.svg", "ios/App/Assets.xcassets/AppIcon.appiconset/icon.png", "src/app/icon.png"]
        self.assertEqual(len(image_file_errors([*wrong, *right], CONFIG)), len(wrong))

    def test_checks_cannot_be_switched_off_by_a_file(self):
        wrong = [
            ".gitleaks.toml",
            ".gitleaksignore",
            "ios/App/.swiftlint.yml",
            "scripts/data/ruff.toml",
            "ios/.swift-format",
        ]
        self.assertEqual(len(switch_errors([*wrong, ".swiftlint.yml", "ruff.toml"])), len(wrong))

    def test_a_tracked_file_is_not_ignored(self):
        self.assertEqual(ignored_errors(""), [])
        self.assertEqual(len(ignored_errors("scripts/data/x.py\0src/a.ts\0")), 2)

    def test_swift_lives_where_the_checks_look(self):
        self.assertEqual(len(swift_errors(["ios/A.swift", "tools/B.swift"])), 1)

    def test_web_addresses_are_not_local_paths(self):
        urls = ["https://city.jp" + "/home/matsuri/a", "@/app" + "/home/hero/a", "/api" + "/Users/12/x"]
        with tempfile.TemporaryDirectory() as folder:
            Path(folder, "a.json").write_text("\n".join(urls), encoding="utf-8")
            Path(folder, "b.json").write_text('"file://' + '/Users/someone/x"', encoding="utf-8")
            self.assertEqual(len(path_errors(["a.json"], Path(folder))), 0)
            self.assertEqual(len(path_errors(["b.json"], Path(folder))), 1)

    def test_local_paths(self):
        with tempfile.TemporaryDirectory() as folder:
            Path(folder, "a.md").write_text("ok\n" + "/Users" + "/someone/x\n", encoding="utf-8")
            Path(folder, "b.bin").write_bytes(b"\0/Users" + b"/someone/x")
            self.assertEqual(path_errors(["a.md", "b.bin"], Path(folder)), ["a.md:2: path of someone's own computer"])


if __name__ == "__main__":
    unittest.main()
