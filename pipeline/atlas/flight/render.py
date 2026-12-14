"""Export the Bellhaven flyover from a local H3 viewer. Requires Playwright, Chrome and FFmpeg."""
from __future__ import annotations

import argparse
import base64
import logging
import os
from pathlib import Path
import subprocess
import sys
import time
import uuid

from playwright.sync_api import sync_playwright


class FlightLog(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        line = super().format(record)
        if not sys.stderr.isatty() or "NO_COLOR" in os.environ:
            return line
        tone = {"STEP": "1;34", "OK": "32", "ERROR": "1;31"}.get(record.step, "36")
        return f"\033[{tone}m{line}\033[0m"


def report(step: str, message: str, *args: object) -> None:
    level = logging.ERROR if step == "ERROR" else logging.INFO
    logging.log(level, message, *args, extra={"step": step})


PREPARE = """async () => {
  const w = window.__world;
  const {flightPose,flightSamples} = await import('../engine/city-flight.js');
  const samples = flightSamples(w.camera,w.city,48);
  await w.city.preload(samples);
  window.drawFlight = index => {
    const seconds = index/48;
    flightPose(w.camera, seconds, w.fly.target);
    w.renderFrame(seconds * 1000);
    return w.renderer.domElement.toDataURL('image/jpeg',0.97).split(',')[1];
  };
}"""


def capture(port: int, target: Path, hour: float) -> None:
    url = (f"http://127.0.0.1:{port}/channel/h3/viewer/world.html?layout=BEL_downtown_w21"
           f"&exact=1&cam=1050,490,15,252,35,-315&mode=fly&hour={hour}&live=0&capture=1")
    filters = r"tmix=frames=2:weights=1 1,select=mod(n\,2),setpts=N/(24*TB),format=yuv420p"
    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-n", "-f", "image2pipe",
           "-framerate", "48", "-vcodec", "mjpeg", "-i", "pipe:0", "-vf", filters,
           "-r", "24", "-c:v", "libx264", "-preset", "veryfast", "-crf", "16",
           "-movflags", "+faststart", str(target)]
    with sync_playwright() as engine:
        chrome = engine.chromium.launch(channel="chrome", headless=True,
                                        args=["--enable-gpu", "--use-angle=d3d11"])
        try:
            page = chrome.new_page()
            errors: list[str] = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("console", lambda msg: errors.append(msg.text[:500])
                    if "Shader Error" in msg.text else None)
            page.goto(url, wait_until="domcontentloaded", timeout=120000)
            page.wait_for_function("!!window.__world", timeout=120000)
            page.evaluate(PREPARE)
            with subprocess.Popen(cmd, stdin=subprocess.PIPE) as encoder:
                assert encoder.stdin
                for i in range(576):
                    if errors:
                        raise RuntimeError(errors[0])
                    if i % 48 == 0:
                        report("STEP", "Bellhaven | %d/576 samples", i)
                    encoder.stdin.write(base64.b64decode(page.evaluate("i=>drawFlight(i)", i)))
                encoder.stdin.close()
                if encoder.wait(timeout=120) or errors:
                    raise RuntimeError(errors[0] if errors else "FFmpeg failed")
        finally:
            chrome.close()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4324)
    parser.add_argument("--hour", type=float, default=18.5)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if args.output.suffix.lower() != ".mp4" or not 0 <= args.hour <= 23.5:
        parser.error("Expected .mp4 and hour between 0 and 23.5")
    handler = logging.StreamHandler()
    handler.setFormatter(FlightLog("%(asctime)s [%(step)s] [T:1] [Bellhaven] %(message)s", "%H:%M:%S"))
    logging.basicConfig(level=logging.INFO, handlers=[handler])
    start = time.monotonic()
    report("INFO", "port=%s | 1 headless Chrome | 1080p24 | 2 samples/frame | hour=%s", args.port, args.hour)
    temp = args.output.with_name(f".flight-{uuid.uuid4().hex}.mp4")
    try:
        if args.output.exists():
            raise FileExistsError("Choose a new output path")
        capture(args.port, temp, args.hour)
        temp.rename(args.output)
    except Exception as error:
        report("ERROR", "1 failed, 0 completed | %.1fs | Check viewer and output path | %s",
               time.monotonic() - start, error)
        return 1
    finally:
        temp.unlink(missing_ok=True)
    report("OK", "1/1 completed, 0 failed, skipped or retried | %.1fs | %s",
           time.monotonic() - start, args.output)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
