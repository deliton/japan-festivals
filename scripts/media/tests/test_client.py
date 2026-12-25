import json
import tempfile
import unittest
import urllib.error
from email.message import Message
from io import BytesIO
from pathlib import Path
from unittest import mock

import client


def refused(code, wait=None):
    headers = Message()
    if wait:
        headers["Retry-After"] = wait
    return urllib.error.HTTPError("https://example.org", code, "no", headers, BytesIO())


class ClientTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.pauses = []
        for target in (
            mock.patch.object(client, "CACHE", Path(folder.name)),
            mock.patch.object(client.time, "sleep", self.pauses.append),
        ):
            target.start()
            self.addCleanup(target.stop)

    def answers(self, *replies):
        patch = mock.patch.object(client.urllib.request, "urlopen", side_effect=replies)
        self.addCleanup(patch.stop)
        return patch.start()

    def test_it_waits_as_long_as_the_server_asks(self):
        self.answers(refused(429, "7"), BytesIO(b"{}"))
        self.assertEqual(client.request_bytes("https://example.org"), b"{}")
        self.assertEqual(self.pauses[0], 8)

    def test_a_missing_page_is_not_asked_for_again(self):
        asked = self.answers(refused(404))
        with self.assertRaises(urllib.error.HTTPError):
            client.request_bytes("https://example.org")
        self.assertEqual(asked.call_count, 1)

    def test_an_answer_is_kept(self):
        asked = self.answers(BytesIO(b'{"a": 1}'))
        fields = {"action": "query"}
        self.assertEqual(client.ask("https://example.org", fields), client.ask("https://example.org", fields))
        self.assertEqual(asked.call_count, 1)

    def test_a_busy_answer_is_asked_for_again_and_never_kept(self):
        busy = json.dumps({"error": {"code": "maxlag", "info": "slow"}}).encode()
        self.answers(BytesIO(busy), BytesIO(b'{"a": 1}'))
        self.assertEqual(client.ask("https://example.org", {}), {"a": 1})
        self.assertIn(client.BUSY_PAUSE, self.pauses)

    def test_a_refusal_stops_the_work(self):
        self.answers(BytesIO(b'{"error": {"code": "badvalue", "info": "wrong"}}'))
        with self.assertRaises(RuntimeError):
            client.ask("https://example.org", {})

    def test_long_answers_are_followed_to_the_end(self):
        self.answers(BytesIO(b'{"continue": {"next": "2"}, "query": 1}'), BytesIO(b'{"query": 2}'))
        self.assertEqual([answer["query"] for answer in client.mediawiki("https://example.org")], [1, 2])


if __name__ == "__main__":
    unittest.main()
