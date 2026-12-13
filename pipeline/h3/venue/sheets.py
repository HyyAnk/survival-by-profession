"""Capture four deterministic H3 views per stage, using one isolated headless browser."""
import base64
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
import json
import logging
import sys
import threading

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript", ".js": "text/javascript"}

    def log_message(self, *_):
        return


def capture(browser, url, directory):
    page = browser.new_page(viewport={"width": 960, "height": 540})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(url, wait_until="domcontentloaded", timeout=60000)
        page.wait_for_function("window.__hf?.buildReady?.h3", timeout=90000)
        for index, second in enumerate([1, 3, 5, 7]):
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
    except Exception as exc:
        raise RuntimeError(f"{directory.name} snapshot failed: {errors or exc}") from exc
    finally:
        page.close()


def contact_sheet(root, rooms, index):
    sheet = Image.new("RGB", (1600, len(rooms) * 257), "#141b24")
    draw = ImageDraw.Draw(sheet)
    for row, room in enumerate(rooms):
        draw.text((10, row * 257 + 8), room, fill="#eef4ff")
        for col in range(4):
            with Image.open(root / "stages" / room / f"view-{col+1}.jpg") as image:
                sheet.paste(image.resize((400, 225), Image.Resampling.LANCZOS), (col * 400, row * 257 + 28))
    sheet.save(root / f"sheet-{index:02d}.jpg", quality=92)


def main(root, rooms):
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(root)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as playwright:
            options = {} if Path(playwright.chromium.executable_path).exists() else {"channel": "chrome"}
            browser = playwright.chromium.launch(headless=True, **options)
            try:
                for index, room in enumerate(rooms, 1):
                    logging.info("[STEP:capture] %d/%d %s", index, len(rooms), room)
                    url = f"http://127.0.0.1:{server.server_port}/stages/{room}/video/index.html"
                    capture(browser, url, root / "stages" / room)
                    if index % 4 == 0 or index == len(rooms):
                        start = ((index - 1) // 4) * 4
                        contact_sheet(root, rooms[start:index], start // 4 + 1)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s", datefmt="%H:%M:%S")
    main(Path(sys.argv[1]).resolve(), json.loads(sys.argv[2]))
