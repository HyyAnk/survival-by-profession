"""Capture bound takes and a separate platform inspection in isolated Chromium."""
from pathlib import Path
import json
import logging
import sys
import threading

from PIL import Image, ImageDraw, ImageFont, ImageStat
from playwright.sync_api import sync_playwright

from sheets import capture, local_server


def contact(root, stages):
    sheet = Image.new("RGB", (1600, 1512), "#111b25")
    draw = ImageDraw.Draw(sheet)
    title = ImageFont.load_default(size=23)
    note = ImageFont.load_default(size=18)
    for i, (stage, index) in enumerate([(0, 1), (1, 1), (2, 1), (3, 1), (5, 1), (4, 3)]):
        spec = stages[stage]
        x, y = i % 2 * 800, i // 2 * 504
        with Image.open(root / "stages" / spec["id"] / f"view-{index}.jpg") as frame:
            sheet.paste(frame.resize((800, 450), Image.Resampling.LANCZOS), (x, y))
        draw.text((x+18, y+463), spec["label"], fill="#e7f1fb", font=title)
        kind = "Inspection" if spec["inspection"] else "Measured"
        draw.text((x+780, y+467), kind, fill="#8cd9d3", font=note, anchor="ra")
    sheet.save(root / "contact.jpg", quality=94)


def record(browser, base, root, spec):
    name, times = spec["id"], spec["seconds"]
    directory = root / "stages" / name
    capture(browser, f"{base}/stages/{name}/video/index.html", directory, times)
    samples = set()
    for index, time in enumerate(times, 1):
        with Image.open(directory / f"view-{index}.jpg") as image:
            thumbnail = image.resize((160, 90)).convert("L")
            if ImageStat.Stat(thumbnail).stddev[0] < 3:
                raise ValueError(f"{name} at {time}s has no visible detail")
            samples.add(thumbnail.tobytes())
    if len(times) > 1 and len(samples) < 2:
        raise ValueError(f"{name} has no visible camera movement")
    return len(times)


def run(root):
    stages = json.loads((root / "stages.json").read_text(encoding="utf8"))
    server = local_server(root)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}"
    count = 0
    try:
        with sync_playwright() as playwright:
            options = {} if Path(playwright.chromium.executable_path).exists() else {"channel": "chrome"}
            browser = playwright.chromium.launch(headless=True, **options)
            try:
                for i, spec in enumerate(stages, 1):
                    logging.info("[STEP:capture] %d/%d %s", i, len(stages), spec["id"])
                    count += record(browser, base, root, spec)
            finally:
                browser.close()
        contact(root, stages)
        return count
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] [T:1] %(message)s", datefmt="%H:%M:%S")
    sys.stdout.write(json.dumps(run(Path(sys.argv[1]).resolve())))
