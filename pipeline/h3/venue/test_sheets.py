import errno
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from PIL import Image
import sheets


class VenueSheets(unittest.TestCase):
    def test_doors_stay_at_same_coordinates_when_windows_are_present(self):
        room = dict(id="lab", name="Lab", rect=[41, 17, 49, 23], kind="lab")
        plan = dict(size=[8, 6], floors=[dict(level=0, rooms=[room])],
                    doors=[dict(id="entry", between=["lab", "outside"], at=45,
                                kind="hinged", state="closed", wall="back")])
        with TemporaryDirectory() as folder:
            root = Path(folder)
            script = Path(__file__).resolve().parents[1] / "plan-sheet.py"
            for windows in [[], [dict(room="lab", wall="front", x=47, w=1.6)]]:
                data, output = root / "plan.json", root / "plan.png"
                data.write_text(json.dumps(dict(plan, windows=windows)), encoding="utf8")
                subprocess.run([sys.executable, script, data, output], check=True)
                with Image.open(output) as image:
                    # The door is centred horizontally, 1.75 m below the header.
                    self.assertEqual(image.getpixel((image.width//2-16, 144)), (192, 57, 43))

    def test_loopback_bind_retries_only_for_a_busy_or_reserved_port(self):
        with patch.object(sheets, "ThreadingHTTPServer") as server:
            server.side_effect = [OSError(errno.EADDRINUSE, "busy"), "ready"]
            self.assertEqual(sheets.local_server(Path(".")), "ready")
            for call in server.call_args_list:
                host, port = call.args[0]
                self.assertEqual(host, "127.0.0.1")
                self.assertGreaterEqual(port, 20000)
                self.assertLess(port, 60000)
            server.side_effect = OSError(errno.ENOMEM, "memory")
            with self.assertRaises(OSError):
                sheets.local_server(Path("."))

    def test_one_browser_restart_then_propagate_a_repeated_failure(self):
        with patch.object(sheets, "sync_playwright") as pw, patch.object(sheets, "capture") as capture, \
                patch.object(sheets, "contact_sheet") as contact:
            chromium = pw.return_value.__enter__.return_value.chromium
            chromium.executable_path = "chrome"
            capture.side_effect = [sheets.BrowserError("lost context"), None]
            self.assertEqual(sheets.main(Path("."), ["hall"]), 1)
            self.assertEqual(chromium.launch.call_count, 2)
            contact.assert_called_once()
            capture.side_effect = sheets.BrowserError("failed again")
            with self.assertRaises(sheets.BrowserError):
                sheets.main(Path("."), ["hall"])
            self.assertEqual(capture.call_count, 4)
            contact.assert_called_once()


if __name__ == "__main__":
    unittest.main()
