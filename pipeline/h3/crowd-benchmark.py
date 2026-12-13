"""Headless WebGL crowd regression. Run under pipeline/lib/gpu-guard.mjs."""
import argparse
import asyncio
import base64
import functools
import http.server
import json
import logging
import os
import subprocess
import threading
import time
from io import BytesIO
from pathlib import Path
from urllib.parse import urlparse

from PIL import Image, ImageChops
from playwright.async_api import async_playwright
from fast_browser import launch, VIEWPORT

ROOT = Path(__file__).resolve().parents[2]
DRIVER = Path(__file__).with_suffix(".js").read_text(encoding="utf8")
logging.basicConfig(format="%(asctime)s [T:1] %(message)s", datefmt="%H:%M:%S", level=logging.INFO)


def log(level, msg, *args):
    color = {"OK": "32", "STEP": "1;34", "ERROR": "1;31"}.get(level,"36")
    logging.info(f"\033[{color}m[{level}]\033[0m " + msg, *args)


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


async def movie(page, path):
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", "30",
           "-c:v", "mjpeg", "-i", "-", "-vf", "format=yuv420p", "-c:v", "libx264",
           "-threads", "4", "-crf", "16", "-preset", "fast", "-an", str(path)]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
        for i in range(60):
            proc.stdin.write(base64.b64decode(await page.evaluate("i=>window.movie(i)", i)))
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError(f"Failed to encode {path}")


async def run_case(browser, port, output, size, tag, snapshot, max_near):
    page = await browser.new_page(viewport=VIEWPORT)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda e: errors.append(e.text) if e.type == "error" else None)
    await page.route("**/favicon.ico", lambda r: r.fulfill(status=204))
    if snapshot:
        async def previous(route):
            path = snapshot / urlparse(route.request.url).path.split("/engine/")[1]
            await route.fulfill(path=path, content_type="text/javascript")
        await page.route("**/engine/**", previous)
    await page.goto(f"http://127.0.0.1:{port}/engine/rig3.js")
    count = int(size.rstrip("h"))
    await page.evaluate(DRIVER, dict(count=count, maxNear=max_near, wardrobe="hospital" if size.endswith("h") else None))
    results = []
    extra = ["tele", "tiny", "edge", "rear"] if size in ("384", "96h") else []
    for k in ["day", "wide", *extra, "day"]:
        result = await page.evaluate("k=>window.measure(k)", k)
        data = base64.b64decode(result.pop("png"))
        (output / f"{tag}-{size}-{k}.png").write_bytes(data)
        if not results:
            first = Image.open(BytesIO(data)).convert("RGB")
        elif k == "day":
            last = Image.open(BytesIO(data)).convert("RGB")
            result["rewind"] = max(c[1] for c in ImageChops.difference(first,last).getextrema())
            if result["rewind"] > 2:
                raise RuntimeError(f"Rewind mismatch {result}")
        if sum(result.get(x,0) for x in ("near","mid","far","tiny","culled")) != count:
            raise RuntimeError(f"Membership mismatch {result}")
        results.append(result)
    if size == "384":
        await movie(page, output / f"{tag}.mp4")
    await page.close()
    if errors:
        raise RuntimeError(errors[:2])
    (output / f"{tag}-{size}.json").write_text(json.dumps(results,indent=2), encoding="utf8")
    log("STEP", "%s %s | %.2f ms median, %.2f ms p95, %d calls, rewind=%s",
        tag,size,results[0]["median"],results[0]["p95"],results[0]["calls"],results[-1]["rewind"])


async def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--before", type=Path, help="prior engine directory for paired comparisons")
    parser.add_argument("--out", type=Path, default=ROOT / "scratchpad/h3-z7-opt")
    parser.add_argument("--max-near", type=int, choices=range(17), default=16)
    args = parser.parse_args()
    if not os.getenv("SBP_GPU_HELD"):
        parser.error("Run with node pipeline/lib/gpu-guard.mjs run --what crowd -- python pipeline/h3/crowd-benchmark.py")
    args.out.mkdir(parents=True, exist_ok=True)
    stages = ([("before",args.before)] if args.before else []) + [("Z12",None)]
    sizes = ["384","96h","12","96","768","1024"]
    total = len(stages)*len(sizes)
    start = time.monotonic()
    log("INFO", "720p WebGL | 35 samples | 1 lane 0 profiles | headless Playwright | %d cases | maxNear=%d", total,args.max_near)
    server = http.server.ThreadingHTTPServer(("127.0.0.1",0),
        functools.partial(Handler,directory=str(ROOT/"channel/h3")))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    tag, size = 'startup', 'browser'
    passed = 0
    try:
        async with async_playwright() as pw:
            browser = await launch(pw.chromium)
            for size in sizes:
                for tag, snapshot in stages:
                    await run_case(browser,server.server_port,args.out,size,tag,snapshot,args.max_near)
                    passed += 1
            await browser.close()
    except Exception:
        log("ERROR", "%s %s | inspect WebGL and seek errors above",tag,size)
        raise
    finally:
        server.shutdown()
        failed = int(passed != total)
        log("ERROR" if failed else "OK","total=%d passed=%d failed=%d skipped=%d retries=0 elapsed=%.1fs",
            total,passed,failed,total-passed-failed,time.monotonic()-start)


if __name__ == "__main__":
    asyncio.run(main())
