"""Audit a built H3 stage in headless Chromium. No desktop input or persistent browser state."""
import argparse
import asyncio
from datetime import datetime
import json
import os
from pathlib import Path
import subprocess
import sys
import time

from playwright.async_api import async_playwright
from fast_browser import launch, VIEWPORT
from fast_render import serve

AUDIT = Path(__file__).with_name("impact-audit.mjs")
COLORS = {"INFO":"36", "STEP":"1;34", "OK":"32", "WARN":"33", "ERROR":"1;31"}


def log(level, step, message):
    label = f"[{level}]"
    stamp = datetime.now().strftime("%H:%M:%S")
    if sys.stderr.isatty() and "NO_COLOR" not in os.environ:
        label = f"\033[{COLORS[level]}m{label}\033[0m"
        stamp = f"\033[90m{stamp}\033[0m"
    sys.stderr.write(f"{stamp} {label} [T:review] [STEP:{step}] {message}\n")


async def measure(page, url):
    await page.route(url + "/review", lambda r: r.fulfill(content_type="text/html", body="<canvas width=1920 height=1080></canvas>"))
    await page.route(url + "/audit.mjs", lambda r: r.fulfill(path=AUDIT, content_type="text/javascript"))
    await page.goto(url + "/review")
    await page.expose_function("progress", lambda i,n: log("STEP", "sample", f"{i}/{n}"))
    return await page.evaluate("""async () => {
      const {mountH3Scene} = await import("/assets/h3/index.js");
      const {sampleRelease} = await import("/assets/h3/shot-contact.js");
      const {evalTrack} = await import("/assets/h3/motion-track.js");
      const {warpStageTime} = await import("/assets/h3/looks.js");
      const {readContact,auditContacts,sampleTimes} = await import("/audit.mjs");
      let frame;
      const director = await mountH3Scene(document.querySelector("canvas"), {inspectFrame:f => frame=f});
      try {
        director.renderAt(0);
        if (!frame) throw Error("Rebuild this stage with the current H3 engine");
        const {shotEvents,sceneSpec} = frame;
        const clock = t => Math.max(0,Math.min(sceneSpec.time?.dur ?? director.duration,warpStageTime(sceneSpec.time,t)));
        const rows = [];
        for (const [index, ev] of shotEvents.entries()) {
          const times = sampleTimes(ev.impactT,director.duration,clock);
          if (!times.length) continue;
          const row = {index, at:ev.impactT, actor:ev.on ?? ev.crowdId ?? "set",
            linked:!!(ev.on || ev.crowdId), mark:!!ev.surface && ev.material!=="dirt", samples:[]};
          let prev;
          for (const time of times) {
            director.renderAt(time);
            prev = readContact(frame,index,sampleRelease,prev,evalTrack);
            row.samples.push(prev.sample);
          }
          rows.push(row);
          if (index%5===0 || index+1===shotEvents.length) await window.progress(index+1,shotEvents.length);
        }
        return {...auditContacts(rows.sort((a,b) => a.at-b.at)), skipped:shotEvents.length-rows.length};
      } finally { director.dispose(); }
    }""")


async def run(stage):
    video = stage / "video"
    if not (video/"assets/h3/shot-contact.js").is_file():
        raise ValueError("Build the stage first with node pipeline/h3/build.mjs <stage>")
    with serve(video) as url:
        async with async_playwright() as pw:
            browser = await launch(pw.chromium)
            try:
                page = await browser.new_page(viewport=VIEWPORT)
                return await asyncio.wait_for(measure(page,url), timeout=300)
            finally:
                await browser.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage",type=Path)
    parser.add_argument("--json",type=Path)
    parser.add_argument("--strict",action="store_true",help="Treat review warnings as failures")
    args = parser.parse_args()
    if not os.environ.get("SBP_GPU_HELD"):
        guard = Path(__file__).resolve().parents[1] / "lib" / "gpu-guard.mjs"
        return subprocess.call(["node", str(guard), "run", "--what", "H3 impact review", "--",
                                sys.executable, "-B", str(Path(__file__).resolve()), *sys.argv[1:]])
    start = time.monotonic()
    stage = args.stage.resolve()
    log("INFO","start",f"{stage.name} headless Playwright, workers=1, strict={args.strict}")
    try:
        report = asyncio.run(run(stage))
        out = args.json or stage/"impact-report.json"
        out.parent.mkdir(parents=True,exist_ok=True)
        out.write_text(json.dumps(report,indent=2,ensure_ascii=False,allow_nan=False),encoding="utf-8")
    except Exception as exc:
        log("ERROR","audit",f"{stage.name} {exc!s} — check the build and browser installation")
        log("ERROR","summary",f"total=1 success=0 failed=1 skipped=0 retries=0 elapsed={time.monotonic()-start:.1f}s")
        return 2
    issues = report["issues"]
    for item in issues[:15]:
        log(item["level"].upper(),"review",f"{item['at']:.3f}s {item['actor']} {item['code']}")
    failed = len({i["index"] for i in issues if args.strict or i["level"]=="error"})
    total = report["total"]
    level = "ERROR" if failed else "WARN" if issues or not total else "OK"
    log(level,"summary",f"total={total} success={total-failed} failed={failed} warnings={len(issues)-report['errors']} "
        f"skipped={report['skipped']} retries=0 elapsed={time.monotonic()-start:.1f}s {out}")
    return int(failed > 0)


if __name__ == "__main__":
    sys.exit(main())
