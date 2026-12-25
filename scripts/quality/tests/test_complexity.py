import unittest
from unittest import mock

import complexity


class ComplexityTests(unittest.TestCase):
    def test_a_long_file_fails(self):
        with mock.patch.object(complexity, "tracked_files", return_value=["scripts/quality/run.py", "ios/A.swift"]):
            self.assertEqual(complexity.long_files("python", ["scripts"], 5000), [])
            self.assertEqual(len(complexity.long_files("python", ["scripts"], 20)), 1)

    def test_a_missing_folder_fails(self):
        self.assertEqual(complexity.main(["python", "nothing-here"]), 1)
        self.assertEqual(complexity.main(["python"]), 1)


if __name__ == "__main__":
    unittest.main()
