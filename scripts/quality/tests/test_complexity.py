import contextlib
import io
import unittest
from unittest import mock

import complexity

CONFIG = {"complexity": {"maxCyclomaticComplexity": 10, "maxFunctionLines": 40, "maxParameters": 5, "maxFileLines": 20}}


class ComplexityTests(unittest.TestCase):
    def run_with(self, files, lizard=0):
        done = mock.Mock(returncode=lizard)
        with (
            mock.patch.object(complexity, "tracked_files", return_value=files),
            mock.patch.object(complexity, "load", return_value=CONFIG),
            mock.patch.object(complexity.subprocess, "run", return_value=done) as run,
            contextlib.redirect_stderr(io.StringIO()),
            contextlib.redirect_stdout(io.StringIO()),
        ):
            return complexity.main(["python"]), run

    def test_reads_every_tracked_file_of_the_language(self):
        code, run = self.run_with(["scripts/quality/tests/__init__.py", "ios/A.swift"])
        self.assertEqual(code, 0)
        self.assertEqual(run.call_args.args[0][-1], "scripts/quality/tests/__init__.py")

    def test_a_long_file_fails_even_when_its_functions_are_short(self):
        self.assertEqual(self.run_with(["scripts/quality/run.py"])[0], 1)

    def test_a_function_over_the_limits_fails(self):
        self.assertEqual(self.run_with(["scripts/quality/tests/__init__.py"], lizard=1)[0], 1)

    def test_nothing_to_read_fails(self):
        self.assertEqual(self.run_with(["ios/A.swift"])[0], 1)


if __name__ == "__main__":
    unittest.main()
