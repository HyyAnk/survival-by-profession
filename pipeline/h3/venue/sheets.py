"""Capture four deterministic H3 views per stage, using one isolated headless browser."""
import base64
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
import json
import logging
import errno
import secrets
import sys
import threading

from PIL import Image, ImageDraw
from playwright.sync_api import Error as BrowserError, sync_playwright


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript", ".js": "text/javascript"}

    def log_message(self, *_):
        return


def capture(browser, url, directory, seconds=(1, 3, 5, 7)):
    page = browser.new_page(viewport={"width": 960, "height": 540})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(url, wait_until="domcontentloaded", timeout=60000)
        page.wait_for_function("window.__hf?.buildReady?.h3 === true", timeout=90000)
        for index, second in enumerate(seconds):
            data = page.evaluate("""t => {
                window.dispatchEvent(new CustomEvent("hf-seek", {detail:{time:t}}));
                const dest = document.createElement("canvas");
                dest.width = 960;
                dest.height = 540;
                dest.getContext("2d").drawImage(document.getElementById("h3-canvas"),0,0,960,540);
                return dest.toDataURL("image/jpeg", 0.92).split(",")[1];
            }""", second)
            image = Image.open(BytesIO(base64.b64decode(data))).convert("RGB")
            if max(hi-lo for lo,hi in image.getextrema()) < 5:
                raise ValueError("Empty frame at " + str(second))
            image.save(directory / f"view-{index + 1}.jpg", quality=92)
        if errors:
            raise RuntimeError(errors[0])
    except BrowserError as exc:
        if errors:
            raise RuntimeError(f"{directory.name} snapshot failed: {errors}") from exc
        raise
    finally:
        page.close()


def contact_sheet(root, rooms, index, counts=None):
    columns = max(counts[r] for r in rooms) if counts else 4
    sheet = Image.new("RGB", (columns * 400, len(rooms) * 257), "#141b24")
    draw = ImageDraw.Draw(sheet)
    for row, room in enumerate(rooms):
        draw.text((10, row * 257 + 8), room, fill="#eef4ff")
        for col in range(counts[room] if counts else 4):
            with Image.open(root / "stages" / room / f"view-{col+1}.jpg") as image:
                sheet.paste(image.resize((400, 225), Image.Resampling.LANCZOS), (col * 400, row * 257 + 28))
    sheet.save(root / f"sheet-{index:02d}.jpg", quality=92)


def local_server(root):
    # Some Windows ephemeral ranges contain ports blocked by Chrome (e.g. 2049).
    handler = partial(Handler, directory=str(root))
    for attempt in range(12):
        try:
            return ThreadingHTTPServer(("127.0.0.1", 20000 + secrets.randbelow(40000)), handler)
        except OSError as exc:
            if attempt == 11 or exc.errno not in (errno.EADDRINUSE, errno.EACCES):
                raise


def main(root, rooms):
    counts = rooms if isinstance(rooms, dict) else None
    rooms = list(rooms)
    server = local_server(root)
    retries = 0
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as playwright:
            options = {} if Path(playwright.chromium.executable_path).exists() else {"channel": "chrome"}
            browser = playwright.chromium.launch(headless=True, **options)
            try:
                for index, room in enumerate(rooms, 1):
                    logging.info("[STEP:capture] %d/%d %s", index, len(rooms), room)
                    url = f"http://127.0.0.1:{server.server_port}/stages/{room}/video/index.html"
                    seconds = range(1, 2 * (counts[room] if counts else 4), 2)
                    # Large city scenes can exhaust a long-lived browser's WebGL contexts.
                    if index > 1 and (index - 1) % 12 == 0:
                        browser.close()
                        browser = playwright.chromium.launch(headless=True, **options)
                    try:
                        capture(browser, url, root / "stages" / room, seconds)
                    except BrowserError as exc:
                        retries += 1
                        logging.warning("[STEP:retry] %s restarting browser once after %s", room, exc)
                        browser.close()
                        browser = playwright.chromium.launch(headless=True, **options)
                        capture(browser, url, root / "stages" / room, seconds)
                    if index % 4 == 0 or index == len(rooms):
                        start = ((index - 1) // 4) * 4
                        contact_sheet(root, rooms[start:index], start // 4 + 1, counts)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
    return retries


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s", datefmt="%H:%M:%S")
    retries = main(Path(sys.argv[1]).resolve(), json.loads(sys.argv[2]))
    sys.stdout.write(json.dumps({"retries": retries}))
