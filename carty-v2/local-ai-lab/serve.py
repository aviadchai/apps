"""Loopback-only offline demo. Only application assets are served."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import mimetypes
import shutil
from urllib.parse import urlsplit
import webbrowser
import sys

LAB = Path(__file__).resolve().parent
APP = LAB.parent
FILES = {"/carty-v2/" + name: APP / name for name in
         ("index.html", "sw-v2.js", "manifest.webmanifest")}
for name in ("icon-shopping.svg", "icon-shopping-180.png"):
    FILES["/" + name] = APP.parent / name
for name in ("index.html", "engine.mjs", "worker.mjs", "semantic.mjs", "hybrid.mjs",
             "catalog.json", "wikidata.json", "examples.json"):
    FILES["/carty-v2/local-ai-lab/" + name] = LAB / name
for name in json.loads((LAB / "hashes.json").read_text()):
    FILES["/carty-v2/local-ai-lab/runtime/" + name] = LAB / "runtime" / name

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get("Host") != "127.0.0.1:" + str(self.server.server_port):
            return self.send_error(403)
        file = FILES.get(urlsplit(self.path).path)
        if not file or not file.is_file():
            return self.send_error(404)
        self.send_response(200)
        content = {".js": "text/javascript", ".mjs": "text/javascript",
                   ".wasm": "application/wasm", ".html": "text/html; charset=utf-8"}.get(file.suffix)
        self.send_header("Content-Type", content or mimetypes.guess_type(file)[0] or "application/octet-stream")
        self.send_header("Content-Length", str(file.stat().st_size))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Content-Security-Policy", "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' blob:; object-src 'none'; frame-ancestors 'none'")
        self.end_headers()
        with file.open("rb") as stream:
            shutil.copyfileobj(stream, self.wfile, 1024 * 1024)

    def log_message(self, *args):
        pass

if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 8739), Handler) as server:
        url = "http://127.0.0.1:8739/carty-v2/index.html?localAI=" + ("e5" if "--lite" in sys.argv else "qwen")
        print(url, flush=True)
        if "--no-browser" not in sys.argv:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
