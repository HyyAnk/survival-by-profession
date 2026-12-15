"""Inspect built H3 shots without changing the camera or playback assets."""
from pathlib import Path
import base64
import hashlib
import json
import logging
import sys
import threading
import time

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "venue"))
import sheets

PROBE = (HERE / "probe.js").read_text(encoding="utf8")
MOTION = (HERE / "hand-motion.js").read_text(encoding="utf8")


def observe(route):
    response = route.fetch()
    marker = "await mountH3Scene(canvas, {"
    html = response.text()
    if html.count(marker) != 1:
        raise ValueError("Expected one H3 canvas")
    route.fulfill(response=response, body=html.replace(
        marker, marker + "inspectFrame: f => {window.rehearsalFrame=f},"))


def inspect_hold(page, spec, out, source):
    probe = (HERE / "hold-probe.js").read_text(encoding="utf8")
    h = spec["filmActing"]["hold"]
    rows = []
    times = [h["t0"]-1.6, h["press"], h["press"]+.25, h["release"], h["t1"]-.25]
    if h.get("fingers"):
        times.extend([h["t0"]-.22, h["t1"]+.4])
        times.extend([h["press"]-.3, h["fingers"]["lift"], h["fingers"]["hook"], h["release"]+.7])
        times.extend(h["fingers"]["hook"]-k/24 for k in range(1, 10))
        times.extend(h["release"]+k/24 for k in range(1, 10))
    for cue in spec["filmActing"]["cues"]:
        if cue["role"] == "hear" and h["t0"] < cue["t0"] < h["t1"]:
            times.extend([cue["t0"], cue["t0"]+.62])
    for i, t in enumerate(sorted(times)):
        row, data = page.evaluate(probe, t)
        row["image"] = f"s{spec['compiled']['scene']:02}-hold-{i:02}.jpg"
        (out / row["image"]).write_bytes(base64.b64decode(data))
        rows.append(row)
    again, _ = page.evaluate(probe, h["press"])
    if not any(dict(again, image=r["image"]) == r for r in rows):
        raise RuntimeError("Unstable seated performance after reverse seek")
    result = {"source": source, "samples": rows, "reverseSeek": True}
    (out / f"s{spec['compiled']['scene']:02}-hold.json").write_text(json.dumps(result, indent=2, allow_nan=False), encoding="utf8")
    if not h.get("fingers") and (max(map(abs, again["wrist"])) > 1 or not 0.015 <= again["gap"] <= .1):
        raise RuntimeError("Check watch position and hand contact")


def built_scene(stage):
    for name in ("scene.json", "cast.json", "world.json"):
        source_data = json.loads((stage / name).read_text(encoding="utf8"))
        built = json.loads((stage / "video/assets" / name).read_text(encoding="utf8"))
        if name == "world.json" and "bakedGi" not in source_data:
            built.pop("bakedGi", None)
        if source_data != built:
            raise ValueError("Stale build for " + stage.name + " / " + name)
    data = (stage / "scene.json").read_bytes()
    return json.loads(data), hashlib.sha256(data).hexdigest()


def inspect_stage(browser, url, stage, out):
    spec, source = built_scene(stage)
    events = spec.get("rehearsal", [])
    page = browser.new_page(viewport={"width": 960, "height": 540})
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.route("**/video/index.html", observe)
    rows = []
    try:
        page.goto(url, wait_until="domcontentloaded", timeout=60000)
        page.wait_for_function("window.__hf?.buildReady?.h3 === true", timeout=150000)
        if spec.get("filmActing", {}).get("hands") == "grouped":
            page.evaluate("() => window.rehearsalFrame.resetHandReport?.()")
            motion = page.evaluate(MOTION, {"events": events, "hold": spec["filmActing"].get("hold"),
                                            "duration": spec["duration"]})
            if errors:
                raise RuntimeError(errors[0])
        if spec.get("filmActing", {}).get("hold"):
            inspect_hold(page, spec, out, source)
        for e in events:
            sample = {"event": e, "time": e["t"]}
            row, data = page.evaluate(PROBE, sample)
            if row.get("hands") and (e["kind"] == "pull" or e.get("mount") == "wrist_l"):
                times = [e["t1"]-.25, e["t1"]-.12]
                if e["kind"] == "pull":
                    times.extend([e["t0"]+.14, e["t0"]+.32])
                row["mountErrors"] = [page.evaluate(PROBE, {"event": e, "time": t})[0]["mountError"] for t in times]
            if row.get("hands") and e.get("mount") == "wrist_l":
                timer = next(x for x in spec["items"] if x.get("name") == e["prop"])
                start, press = page.evaluate(PROBE, {"event": e, "time": timer["screen"]["start"]})
                row["press"] = start["hands"][0]
                if e.get("pressFinger", "index") == "index":
                    donor = next((s for s in reversed(timer["attach"]) if s["t"] < e["t"]), None)
                    if donor and donor.get("actor") == e["from"] and donor["t"] + .05 < e["t0"]:
                        row["leadIn"] = []
                        for t in (e["t0"]-.04, e["t0"], e["t0"]+.04):
                            sample, _ = page.evaluate(PROBE, {"event": e, "time": t})
                            row["leadIn"].append(dict(sample["hands"][0], time=t))
                row["carry"] = [page.evaluate(PROBE, {"event": e, "time": e["t"]+dt})[0]["hands"][0]
                                for dt in (-.55, -.37, -.24, -.09, .14, .23)]
                row["buttonPath"] = [page.evaluate(PROBE, {"event": e, "time": timer["screen"]["start"]+dt})[0]["hands"][0]
                                     for dt in (-.35, -.12, .05, .30)]
                again, _ = page.evaluate(PROBE, {"event": e, "time": timer["screen"]["start"]})
                if again["hands"][0] != row["press"]:
                    raise RuntimeError("Unstable button press after seek")
                (out / f"s{row['scene']:02}-start.jpg").write_bytes(base64.b64decode(press))
            if errors:
                raise RuntimeError(errors[0])
            row["image"] = f"s{row['scene']:02}-{e['kind']}-{e['prop']}.jpg"
            row["source"] = source
            (out / row["image"]).write_bytes(base64.b64decode(data))
            rows.append(row)
        # A seek back to the first beat must reproduce the same placement.
        if len(events) > 1:
            again, _ = page.evaluate(PROBE, {"event": events[0], "time": events[0]["t"]})
            if again["position"] != rows[0]["position"]:
                raise RuntimeError("Non-deterministic seek in " + stage.name)
        if errors:
            raise RuntimeError(errors[0])
        if spec.get("filmActing", {}).get("hands") == "grouped":
            audit = page.evaluate("() => window.rehearsalFrame.handReport?.()")
            if not audit:
                raise RuntimeError("Missing hand report, rebuild " + stage.name)
            (out / (stage.name + "-motion.json")).write_text(
                json.dumps(dict(motion, source=source, audit=audit), allow_nan=False), encoding="utf8")
        return rows
    finally:
        page.close()


def inspect(root, selected):
    stages = []
    for file in sorted(root.glob("part-*/stages/*/scene.json")):
        scene = json.loads(file.read_text(encoding="utf8"))
        if (scene.get("rehearsal") or scene.get("filmActing", {}).get("hold")) and (not selected or scene["compiled"]["scene"] in selected):
            stages.append(file.parent)
    if not stages or (selected and len(stages) != len(selected)):
        raise ValueError("Missing selected rehearsal stages")
    server = sheets.local_server(root)
    # Chromium cancels outstanding media requests when the stage closes.
    original = server.handle_error
    def on_error(request, address):
        if not isinstance(sys.exc_info()[1], (ConnectionResetError, BrokenPipeError)):
            original(request, address)
    server.handle_error = on_error
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    out = root / "frames"
    out.mkdir(exist_ok=True)
    try:
        with sheets.sync_playwright() as pw:
            options = {} if Path(pw.chromium.executable_path).exists() else {"channel": "chrome"}
            browser = pw.chromium.launch(headless=True, **options)
            try:
                for i, stage in enumerate(stages, 1):
                    logging.info("[STEP] %d/%d %s", i, len(stages), stage.name)
                    url = f"http://127.0.0.1:{server.server_port}/{stage.relative_to(root).as_posix()}/video/index.html"
                    rows = inspect_stage(browser, url, stage, out)
                    (out / (stage.name + ".json")).write_text(json.dumps(rows, indent=2, allow_nan=False), encoding="utf8")
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
    return len(stages)


if __name__ == "__main__":
    logging.basicConfig(format="%(asctime)s [%(levelname)s] [T:main] [STEP:rehearsal] %(message)s", level=logging.INFO)
    start = time.monotonic()
    try:
        logging.info("local review | headless Chromium | workers=1 | profiles=0")
        count = inspect(Path(sys.argv[1]).resolve(), {int(n) for n in sys.argv[2:]})
        logging.info("[OK] total=%d success=%d failed=0 skipped=0 retries=0 elapsed=%.1fs", count, count, time.monotonic()-start)
    except Exception:
        logging.exception("Check the stage build and camera. elapsed=%.1fs", time.monotonic()-start)
        sys.exit(1)
