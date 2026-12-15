"""Collect the built player's hand diagnostics on a frame grid for any H3 stage."""
import argparse
import json
import logging
import math
import sys
import threading
import time
from pathlib import Path

from inspect_frames import built_scene, observe, sheets

SAMPLE = """({first,last,fps})=>{
    const before=window.rehearsalFrame.handReport?.();
    if(!before) throw Error("Expected a grouped stage with hand diagnostics");
    for(let i=first;i<last;i++) {
      const time=i/fps;
      window.dispatchEvent(new CustomEvent("hf-seek",{detail:{time}}));
      if(Math.abs(window.rehearsalFrame.t-time)>.001)
        throw Error("Stale seek at "+time);
    }
    return window.rehearsalFrame.handReport();
}"""


def inspect(browser, url, first, last, fps):
    page = browser.new_page(viewport={"width": 960, "height": 540})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/video/index.html", observe)
    try:
        page.goto(url, wait_until="domcontentloaded", timeout=60000)
        page.wait_for_function("window.__hf?.buildReady?.h3 === true", timeout=150000)
        page.evaluate("""first => {
          if(!window.rehearsalFrame?.resetHandReport) throw Error("Rebuild with grouped hand diagnostics");
          // The player skips a repeated seek to the initial frame.
          if(first===0) window.dispatchEvent(new CustomEvent("hf-seek",{detail:{time:.001}}));
          window.rehearsalFrame.resetHandReport();
        }""", first)
        for start in range(first, last, 120):
            stop = min(last, start + 120)
            result = page.evaluate(SAMPLE, {"first": start, "last": stop, "fps": fps})
            if errors:
                raise RuntimeError(errors[0])
            if result["frames"] != stop-first:
                raise RuntimeError("Expected one draw per sampled frame")
            logging.info("[STEP] %d/%d frames", stop-first, last-first)
        return result
    finally:
        page.close()


def run(args):
    stage = args.stage.resolve()
    output = args.out.resolve()
    if output.exists() or output.suffix.lower() != ".json":
        raise ValueError("Pass a new .json report path")
    spec, source = built_scene(stage)
    duration = spec["duration"]
    end = duration if args.end is None else args.end
    if not (0 <= args.start < end <= duration and 1 <= args.fps <= 120):
        raise ValueError("Select an interval inside the stage and a rate from 1 to 120 fps")
    first, last = (math.ceil(t * args.fps) for t in (args.start, end))
    if first >= last:
        raise ValueError("No frame in the requested interval")
    logging.info("local Chromium headless | profiles=0 workers=1 | %s frames=%d fps=%d",
                 stage.name, last-first, args.fps)
    server = sheets.local_server(stage)
    original = server.handle_error

    def handle_error(request, address):
        if not isinstance(sys.exc_info()[1], (ConnectionResetError, BrokenPipeError)):
            original(request, address)

    server.handle_error = handle_error
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sheets.sync_playwright() as pw:
            options = {} if Path(pw.chromium.executable_path).exists() else {"channel": "chrome"}
            browser = pw.chromium.launch(headless=True, **options)
            try:
                report = inspect(browser, f"http://127.0.0.1:{server.server_port}/video/index.html",
                                 first, last, args.fps)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
    result = dict(source=source, stage=stage.name,
                  first=first, endExclusive=last, fps=args.fps, audit=report)
    encoded = json.dumps(result, indent=2, allow_nan=False)
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("x", encoding="utf8") as file:
        file.write(encoded + "\n")
    return last-first, report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", type=Path)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--start", type=float, default=0)
    parser.add_argument("--end", type=float)
    parser.add_argument("--fps", type=int, default=24)
    args = parser.parse_args()
    color = "\033[36m" if sys.stderr.isatty() else ""
    reset = "\033[0m" if color else ""
    logging.basicConfig(level=logging.INFO, format="%(asctime)s " + color +
                        "[%(levelname)s] [T:main] [STEP:hands] " + reset + "%(message)s")
    started = time.monotonic()
    try:
        count, audit = run(args)
        review = bool(audit["findings"] or audit["overflow"] or not audit["hands"])
        write = logging.warning if review else logging.info
        write("[%s] total=%d success=%d failed=0 skipped=0 retries=0 findings=%d hands=%d elapsed=%.1fs",
              "WARN" if review else "OK", count, count, len(audit["findings"]), audit["hands"],
              time.monotonic()-started)
        sys.exit(1 if review else 0)
    except Exception:
        logging.exception("Check stage, build and output path %s. elapsed=%.1fs",
                          args.stage, time.monotonic()-started)
        sys.exit(2)
