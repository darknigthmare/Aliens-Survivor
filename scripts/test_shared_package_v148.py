"""Exercise shared-asset packaging, legacy HTML compatibility and local serving."""
import io
import json
from hashlib import sha256
from pathlib import Path
import re
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import build_standalone
import launch_offline


class Handler(launch_offline.Game):
    def __init__(self, path, headers=None):
        self.path = path
        self.headers = headers or {"Host": "127.0.0.1:8134"}
        self.wfile = io.BytesIO()
        self.status = None
        self.response = {}

    def send_response(self, status):
        self.status = status

    def send_error(self, status):
        self.status = status

    def send_header(self, key, value):
        self.response[key] = value

    def end_headers(self):
        pass


class SharedPackageTests(unittest.TestCase):
    def setUp(self):
        self.tmp = TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.prototype = self.root / "prototype"
        self.prototype.mkdir()
        (self.root / "assets").mkdir()
        self.payload = b"RIFF-test-fixture-WEBP"
        (self.root / "assets/tile.webp").write_bytes(self.payload)
        (self.prototype / "main.css").write_text("body{color:white}")
        (self.prototype / "entry.mjs").write_text(
            'export const url=String(new URL("../assets/tile.webp",import.meta.url));')
        for entry in ("accueil.html", "index.html"):
            (self.prototype / entry).write_text(
                '<link rel="stylesheet" href="./main.css">'
                '<a href="./index.html?contrat=test">Go</a>'
                '<img src="../assets/tile.webp">'
                '<script type="module" src="./entry.mjs"></script>')
        self.patches = patch.multiple(build_standalone, ROOT=self.root, PROTOTYPE=self.prototype)
        self.patches.start()
        self.addCleanup(self.patches.stop)

    def test_shared_files_deduplicate_across_pages_and_preserve_links(self):
        folder = self.root / "Ressources"
        for entry, name in (("accueil.html", "Aliens-Survivor-Accueil.html"), ("index.html", "Aliens-Survivor.html")):
            output = self.root / name
            build_standalone.build(output, entry, folder)
            html = output.read_text()
            self.assertIn('href="./Aliens-Survivor.html?contrat=test"', html)
            self.assertNotIn("data:image/webp", html)
            imports = json.loads(re.search(r'<script type="importmap">(.*?)</script>', html)[1])["imports"]
            import base64
            module = base64.b64decode(imports["survivor/entry.mjs"].split(",", 1)[1]).decode()
            self.assertIn('String(globalThis.survivorAssetURL("assets/tile.webp"))', module)
            asset_map = json.loads(re.search(r"const survivorAssets=(.*?);globalThis", html)[1])
            target = asset_map["assets/tile.webp"]
            self.assertIn('src="' + target + '"', html)
            self.assertEqual((self.root / target).read_bytes(), self.payload)
        self.assertEqual(len(list(folder.iterdir())), 1)
        self.assertEqual(next(folder.iterdir()).name, sha256(self.payload).hexdigest() + ".webp")

    def test_standalone_output_remains_self_contained(self):
        output = self.root / "standalone.html"
        build_standalone.build(output)
        self.assertIn("data:image/webp;base64,", output.read_text())
        self.assertFalse((self.root / "Ressources").exists())

    def test_resources_cannot_escape_assets_during_build(self):
        (self.root / "outside.webp").write_bytes(b"private fixture")
        (self.prototype / "entry.mjs").write_text(
            'export const url=new URL("../assets/../outside.webp",import.meta.url);')
        with self.assertRaises(ValueError):
            build_standalone.build(self.root / "page.html", shared_assets=self.root / "Ressources")

    def test_local_handler_caches_only_hashed_resources_and_blocks_other_paths(self):
        folder = self.root / "Ressources"
        folder.mkdir()
        digest = sha256(self.payload).hexdigest()
        filename = digest + ".webp"
        (folder / filename).write_bytes(self.payload)
        with patch.object(launch_offline, "ROOT", self.root):
            handler = Handler("/Ressources/" + filename)
            handler.serve_page(True)
            self.assertEqual(handler.status, 200)
            self.assertEqual(handler.wfile.getvalue(), self.payload)
            self.assertEqual(handler.response["Content-Type"], "image/webp")
            self.assertIn("immutable", handler.response["Cache-Control"])
            cached = Handler("/Ressources/" + filename, {"Host": "127.0.0.1:8134", "If-None-Match": '"' + digest + '"'})
            cached.serve_page(True)
            self.assertEqual(cached.status, 304)
            self.assertEqual(cached.wfile.getvalue(), b"")
            head = Handler("/Ressources/" + filename)
            head.serve_page(False)
            self.assertEqual(head.status, 200)
            self.assertEqual(head.wfile.getvalue(), b"")
            for route in ("/Jouer.py", "/LIRE-MOI.txt", "/Ressources/../Jouer.py", "/Ressources/%2e%2e/Jouer.py", "/Ressources/" + "0" * 64 + ".webp"):
                handler = Handler(route)
                handler.serve_page(True)
                self.assertEqual(handler.status, 404, route)
            wrong_host = Handler("/Ressources/" + filename, {"Host": "example.test"})
            wrong_host.serve_page(True)
            self.assertEqual(wrong_host.status, 403)


if __name__ == "__main__":
    unittest.main()
