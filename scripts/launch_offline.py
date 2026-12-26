"""Démarre les cinq pages du jeu sur une origine locale et stable."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import webbrowser
import re

HOME = "Aliens-Survivor-Accueil.html"
PAGES = {f"Aliens-Survivor{suffix}.html" for suffix in
         ("-Accueil", "", "-Expeditions", "-Marine", "-Creatures")}
ROOT = Path(__file__).resolve().parent
HOST, PORT = "127.0.0.1", 8134


class Game(BaseHTTPRequestHandler):
    def serve_page(self, body):
        if self.headers.get("Host") != f"{HOST}:{PORT}":
            self.send_error(403)
            return
        route = self.path.partition("?")[0]
        if route == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        filename = HOME if route == "/" else route[1:]
        resource = re.fullmatch(r"/Ressources/([0-9a-f]{64})\.(png|webp|wav)", route)
        if not route.startswith("/") or (filename not in PAGES and resource is None):
            self.send_error(404)
            return
        page = ROOT / filename
        if not page.is_file() or page.is_symlink() or not page.resolve().is_relative_to(ROOT.resolve()):
            self.send_error(404)
            return
        content_type = {"png": "image/png", "webp": "image/webp", "wav": "audio/wav"}[resource[2]] if resource else "text/html; charset=utf-8"
        etag = '"' + resource[1] + '"' if resource else None
        if etag and self.headers.get("If-None-Match") == etag:
            self.send_response(304)
            self.send_header("ETag", etag)
            self.end_headers()
            return
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(page.stat().st_size))
        self.send_header("Cache-Control", "public, max-age=31536000, immutable" if resource else "no-cache")
        if etag:
            self.send_header("ETag", etag)
        self.end_headers()
        if body:
            with page.open("rb") as source:
                try:
                    shutil.copyfileobj(source, self.wfile)
                except (BrokenPipeError, ConnectionResetError):
                    pass  # Une autre page a été choisie pendant le chargement.

    def do_GET(self):
        self.serve_page(True)

    def do_HEAD(self):
        self.serve_page(False)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--no-browser", action="store_true", help="Afficher uniquement l’adresse")
    args = parser.parse_args()
    if any(not (ROOT / name).is_file() or (ROOT / name).is_symlink() for name in PAGES):
        raise SystemExit("Décompressez l’archive entière. Le lanceur doit être à côté des cinq pages HTML.")
    try:
        server = ThreadingHTTPServer((HOST, PORT), Game)
    except OSError as error:
        raise SystemExit(f"Impossible d’ouvrir le port {PORT}. Vérifiez si le jeu est déjà lancé. {error}")
    with server:
        url = f"http://{HOST}:{PORT}/"
        print(f"Aliens Survivor · {url}\nCtrl+C pour quitter.", flush=True)
        if not args.no_browser:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
