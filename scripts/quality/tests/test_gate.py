import re
import unittest

from gate import EXTRA_JOBS, gate_errors
from run import CHECKS
from settings import ROOT


def needs(outputs=None, **results):
    areas = {"swift": "true", "web": "true", "data": "true"} | (outputs or {})
    jobs = {job: {"result": "success"} for job in [*CHECKS, *EXTRA_JOBS]}
    jobs |= {job.replace("_", "-"): {"result": result} for job, result in results.items()}
    return jobs | {"changes": {"result": "success", "outputs": areas}}


class GateTests(unittest.TestCase):
    def test_all_success_passes(self):
        self.assertEqual(gate_errors(needs()), [])

    def test_failure_and_cancellation_fail(self):
        self.assertEqual(gate_errors(needs(swift_lint="failure")), ["swift-lint: failure"])
        self.assertEqual(gate_errors(needs(secrets="cancelled")), ["secrets: cancelled"])

    def test_a_skip_is_right_only_when_the_area_is_untouched(self):
        self.assertEqual(gate_errors(needs({"swift": "false"}, swift_lint="skipped")), [])
        self.assertEqual(gate_errors(needs(swift_lint="skipped")), ["swift-lint: skipped"])

    def test_website_tests_also_need_the_data_untouched(self):
        self.assertEqual(gate_errors(needs({"web": "false"}, website_tests="skipped")), ["website-tests: skipped"])
        self.assertEqual(gate_errors(needs({"web": "false", "data": "false"}, website_tests="skipped")), [])

    def test_checks_for_every_change_are_never_skipped(self):
        outputs = {"swift": "false", "web": "false", "data": "false"}
        self.assertEqual(gate_errors(needs(outputs, secrets="skipped")), ["secrets: skipped"])

    def test_a_failed_changes_job_fails(self):
        data = needs()
        data["changes"] = {"result": "failure", "outputs": {}}
        self.assertEqual(gate_errors(data), ["changes: failure"])

    def test_the_gate_needs_every_job_of_the_workflow(self):
        text = (ROOT / ".github" / "workflows" / "checks.yml").read_text(encoding="utf-8")
        jobs = set(re.findall(r"^  ([\w-]+):$", text.split("\njobs:\n")[1], flags=re.M))
        needed = set(re.findall(r"^      - ([\w-]+)$", text.split("\n  gate:\n")[1], flags=re.M))
        self.assertEqual(jobs - {"gate"}, needed)

    def test_a_forgotten_job_fails(self):
        data = needs()
        del data["duplication"]
        self.assertEqual(gate_errors(data), ["duplication: missing"])


if __name__ == "__main__":
    unittest.main()
