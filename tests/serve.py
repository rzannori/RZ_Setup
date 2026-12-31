"""Serve la cartella del repository sotto /RZ_Setup/ (come GitHub Pages) e RZ Angle sotto /RZ_Angle/ (cartella accanto, o RZ_ANGLE)."""
import functools, http.server, os, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PREFIX = "/RZ_Setup"
VICINE = [ROOT.parent / "RZ_Angle", ROOT.parent / "rzannori" / "RZ_Angle"]
ANGLE = Path(os.environ.get("RZ_ANGLE") or next((p for p in VICINE if p.is_dir()), VICINE[0]))


class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        if path.startswith("/RZ_Angle/"):
            old, self.directory = self.directory, str(ANGLE)
            try:
                return super().translate_path(path[len("/RZ_Angle"):])
            finally:
                self.directory = old
        if not path.startswith(PREFIX + "/"):
            return str(ROOT / "__non_esiste__")  # fuori dalla sottocartella: 404
        return super().translate_path(path[len(PREFIX):])

    def log_message(self, *args):
        pass


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8173
http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Handler, directory=str(ROOT))).serve_forever()
