from __future__ import annotations

import threading
from collections import Counter
from collections.abc import Callable
from dataclasses import dataclass, field
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


@dataclass
class Site:
    pages: dict[str, str | int] = field(default_factory=dict)
    sent: Counter = field(default_factory=Counter)
    unchanged: Counter = field(default_factory=Counter)
    before: Callable[[str], object] = lambda _: None

    def __enter__(self) -> Site:
        site = self

        class Answers(BaseHTTPRequestHandler):
            def do_GET(self):
                site.answer(self)

            def log_message(self, *_):
                return

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Answers)
        threading.Thread(target=self.server.serve_forever, args=(0.01,), daemon=True).start()
        self.address = f"http://127.0.0.1:{self.server.server_port}"
        return self

    def __exit__(self, *_) -> None:
        self.server.shutdown()
        self.server.server_close()

    def url(self, path: str) -> str:
        return f"{self.address}{path}"

    def answer(self, request: BaseHTTPRequestHandler) -> None:
        self.before(request.path)
        page = self.pages.get(request.path, 404)
        tag = f'"{hash(page)}"'
        if isinstance(page, str) and request.headers.get("If-None-Match") == tag:
            self.unchanged[request.path] += 1
            page = 304
        self.sent[request.path] += 1
        request.send_response(page if isinstance(page, int) else 200)
        if page in (301, 302):
            request.send_header("Location", "https://elsewhere.example/")
        request.send_header("Content-Type", "text/plain" if request.path == "/robots.txt" else "text/html")
        request.send_header("ETag", tag)
        request.end_headers()
        if isinstance(page, str):
            request.wfile.write(page.encode())
