"""
H2 — Real-Chrome Visual Smoke Test runner (invoked by pipeline/h2/visual-smoke.mjs).
Starts a quiet ephemeral HTTP server on 127.0.0.1, launches headless Chrome via Playwright,
blocks external network calls (enforcing 100% offline local assets), scrubs the GSAP/H2Stage
timeline, and verifies:
  1. Zero console errors, uncaught pageerrors, failed local requests, or external CDN hits
  2. Hook Registry (`H2Stage.hooks.summary()`) & local GSAP active
  3. WebGL PLX28 plate parallax active with non-blank rendered canvas pixels
  4. NO depth fade: the motion-31 atmos tint was removed 2026-11-23, so a motion-31 shot is pixel-identical to motion 30 (no `at31_*`)
  5. Motion 29 rim lights (`rf29_*`) on a night shot, with no `at31_*` depth tint
  6. No handheld drift / roll on a combat shot (removed 2026-11-23, cam.handheld is ignored) with ZERO exposed black borders
  7. Lazy mount + LRU unmount caps live mounted shots <= 2 and backward seek is pixel-identical
"""
import sys
import os
import json
import time
import hashlib
import threading
import functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


def start_server(root_dir):
    handler = functools.partial(QuietHandler, directory=root_dir)
    srv = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, port


def img_stats(path):
    im = Image.open(path).convert("RGB")
    w, h = im.size
    stat = ImageStat.Stat(im)
    mean_lum = sum(stat.mean) / 3.0
    std_lum = sum(stat.stddev) / 3.0
    # Check 4 outer 4px edges for exposed pure-black letterbox/rotation borders
    edges = {
        "top": im.crop((0, 0, w, 4)),
        "bottom": im.crop((0, h - 4, w, h)),
        "left": im.crop((0, 0, 4, h)),
        "right": im.crop((w - 4, 0, w, h)),
    }
    edge_means = {k: round(sum(ImageStat.Stat(v).mean) / 3.0, 2) for k, v in edges.items()}
    # Check 4 corners (12x12) for pure black triangles from unscaled rotation
    corners = {
        "tl": im.crop((0, 0, 12, 12)),
        "tr": im.crop((w - 12, 0, w, 12)),
        "bl": im.crop((0, h - 12, 12, h)),
        "br": im.crop((w - 12, h - 12, w, h)),
    }
    corner_max = {k: max(ImageStat.Stat(v).extrema[0][1], ImageStat.Stat(v).extrema[1][1], ImageStat.Stat(v).extrema[2][1]) for k, v in corners.items()}
    return {
        "w": w, "h": h,
        "mean": round(mean_lum, 2),
        "std": round(std_lum, 2),
        "edges": edge_means,
        "corner_max": corner_max,
    }


def region_diff(path_a, path_b, box=None):
    a = Image.open(path_a).convert("RGB")
    b = Image.open(path_b).convert("RGB")
    if box:
        a = a.crop(box)
        b = b.crop(box)
    diff = ImageChops.difference(a, b)
    st = ImageStat.Stat(diff)
    return round(sum(st.mean) / 3.0, 4), max(e[1] for e in st.extrema)


def file_sha(path):
    with open(path, "rb") as f:
        return hashlib.sha1(f.read()).hexdigest()[:12]


def run_smoke(work_dir, meta_path):
    with open(meta_path, "r", encoding="utf-8") as f:
        meta = json.load(f)
    snaps_dir = os.path.join(work_dir, "snaps")
    os.makedirs(snaps_dir, exist_ok=True)
    srv, port = start_server(work_dir)
    base_url = f"http://127.0.0.1:{port}/index.html"

    results = []
    console_errors = []
    page_errors = []
    external_reqs = []
    failed_reqs = []

    def check(name, ok, detail):
        results.append({"name": name, "ok": bool(ok), "detail": detail})

    t0 = time.time()
    try:
        with sync_playwright() as p:
            browser = None
            last_err = None
            for ch in ("chrome", "msedge", None):
                try:
                    kwargs = {"headless": True, "args": ["--use-gl=angle", "--enable-webgl", "--ignore-gpu-blocklist"]}
                    if ch:
                        kwargs["channel"] = ch
                    browser = p.chromium.launch(**kwargs)
                    break
                except Exception as e:
                    last_err = e
            if browser is None:
                raise RuntimeError(f"Could not launch Chrome/Edge via Playwright: {last_err}")

            ctx = browser.new_context(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
            page = ctx.new_page()

            def route_guard(route):
                url = route.request.url
                if url.startswith(f"http://127.0.0.1:{port}/") or url.startswith("data:") or url.startswith("blob:"):
                    route.continue_()
                else:
                    external_reqs.append(url)
                    route.abort()

            page.route("**/*", route_guard)
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("pageerror", lambda err: page_errors.append(str(err)))
            page.on("requestfailed", lambda req: failed_reqs.append(f"{req.url} ({req.failure})"))

            page.goto(base_url, wait_until="networkidle", timeout=30000)
            # Wait for all plate/kmap images to decode
            page.evaluate("""async () => {
                const imgs = Array.from(document.querySelectorAll('img'));
                await Promise.all(imgs.map(im => im.complete ? Promise.resolve() : new Promise(r => { im.onload = im.onerror = r; })));
            }""")

            # Helper to seek & wait 2 animation frames for WebGL / SVG paint
            def seek(t):
                page.evaluate("""(t) => new Promise(resolve => {
                    window.__seek(t);
                    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
                })""", float(t))

            # 1. Boot, offline GSAP, Hook Registry
            boot = page.evaluate("""() => ({
                gsap: typeof window.gsap !== 'undefined',
                h2: typeof window.H2 !== 'undefined',
                stage: typeof window.H2Stage !== 'undefined',
                hooks: window.H2Stage && window.H2Stage.hooks ? window.H2Stage.hooks.summary() : null
            })""")
            hsum = boot["hooks"] or {}
            hook_ok = (
                boot["gsap"] and boot["h2"] and boot["stage"] and boot["hooks"] is not None
                and len(hsum.get("mountPre", [])) >= 15
                and len(hsum.get("mountPost", [])) >= 20
                and len(hsum.get("joints", [])) >= 6
                and "m31_handheld" not in hsum.get("cam", [])
                # the core frame hooks, in this order (other passes may add their own: H2-E018 v13 `fix18_fgfx`, order 5);
                # `m31_atmos` (the depth tint) was removed 2026-11-23 and must not come back
                and [h for h in hsum.get("frame", []) if h in ("m29_lights", "m31_atmos", "plx28_frame")] == ["m29_lights", "plx28_frame"]
                and "plx28_dispose" in hsum.get("unmount", [])
            )
            check("boot_hooks_offline", hook_ok and not external_reqs,
                  f"gsap={boot['gsap']}, hooks=({len(hsum.get('mountPre',[]))}pre/{len(hsum.get('mountPost',[]))}post/{len(hsum.get('joints',[]))}J/{len(hsum.get('frame',[]))}F), extReqs={len(external_reqs)}")

            # 1b. H2Hand (Segoe Print 400 + 700) local font presence check — fail loudly instead of silently falling back
            font_info = page.evaluate("""async () => {
                const sample = 'The quick brown fox 0123456789 WMmw';
                const l400 = await document.fonts.load('400 24px "H2Hand"', sample).catch(() => []);
                const l700 = await document.fonts.load('700 24px "H2Hand"', sample).catch(() => []);
                await document.fonts.ready;
                const c400 = document.fonts.check('400 24px "H2Hand"', sample);
                const c700 = document.fonts.check('700 24px "H2Hand"', sample);
                const cv = document.createElement('canvas');
                const ctx = cv.getContext('2d');
                ctx.font = '700 32px monospace';
                const wMono = ctx.measureText(sample).width;
                ctx.font = '700 32px sans-serif';
                const wSans = ctx.measureText(sample).width;
                ctx.font = '700 32px "H2Hand", monospace';
                const wHM = ctx.measureText(sample).width;
                ctx.font = '700 32px "H2Hand", sans-serif';
                const wHS = ctx.measureText(sample).width;
                const distinct = Math.abs(wHM - wMono) > 1.0 && Math.abs(wHS - wSans) > 1.0 && Math.abs(wHM - wHS) < 0.5;
                return {
                    c400, c700,
                    l400: l400.some(f => f.status === 'loaded'),
                    l700: l700.some(f => f.status === 'loaded'),
                    wHM: Math.round(wHM * 10) / 10,
                    wMono: Math.round(wMono * 10) / 10,
                    wSans: Math.round(wSans * 10) / 10,
                    distinct,
                };
            }""")
            font_ok = bool(font_info["c400"] and font_info["c700"] and font_info["l400"] and font_info["l700"] and font_info["distinct"])
            check("h2hand_font", font_ok,
                  f"check(400={font_info['c400']}, 700={font_info['c700']}), loaded(400={font_info['l400']}, 700={font_info['l700']}), width={font_info['wHM']}px vs mono={font_info['wMono']}/sans={font_info['wSans']}"
                  + ("" if font_ok else " — MISSING Segoe Print! Notes/boards will fall back and break text-fit"))

            shots = meta["shots"]  # [{ id, sel, t0, dur, role }]
            by_role = {s["role"]: s for s in shots}

            # 2. Shot 0 (day_m30): baseline capture + PLX28 WebGL check
            s_m30 = by_role["day_m30"]
            seek(s_m30["t0"] + s_m30["dur"] * 0.45)
            p_m30 = os.path.join(snaps_dir, "day_m30.png")
            page.screenshot(path=p_m30)
            st_m30 = img_stats(p_m30)
            plx_info = page.evaluate("""(sel) => {
                const root = document.querySelector(sel);
                const cv = root && root.querySelector('.h2plx');
                const at = root ? root.querySelectorAll('filter[id^="at31_"]').length : -1;
                if (!cv) return { hasCv: false, at };
                return { hasCv: true, w: cv.width, h: cv.height, op: cv.style.opacity, at };
            }""", s_m30["sel"])
            check("plx28_webgl",
                  plx_info["hasCv"] and plx_info["w"] > 0 and plx_info["h"] > 0 and plx_info["op"] == "1" and st_m30["std"] > 15,
                  f"canvas={plx_info.get('w',0)}x{plx_info.get('h',0)}, op={plx_info.get('op')}, imgStd={st_m30['std']}")

            # 3. Shot 1 (day_m31): NO depth fade — motion 31 must render exactly like motion 30 (the atmos tint was removed 2026-11-23)
            s_m31 = by_role["day_m31"]
            seek(s_m31["t0"] + s_m31["dur"] * 0.45)
            p_m31 = os.path.join(snaps_dir, "day_m31.png")
            page.screenshot(path=p_m31)
            m31_dom = page.evaluate("""(sel) => {
                const root = document.querySelector(sel);
                const filters = root ? root.querySelectorAll('filter[id^="at31_"]').length : 0;
                const applied = root ? root.querySelectorAll('[filter^="url(#at31_"]').length : 0;
                return { filters, applied };
            }""", s_m31["sel"])
            # far (distant figures on hill / road) must be unchanged vs motion 30; near (foreground actors) may differ only by the
            # living details seeded by the shot id (muzzle flash, tracer, smoke puffs: the two clones have different ids), not a tint
            diff_far_mean, diff_far_max = region_diff(p_m30, p_m31, (550, 0, 1450, 480))
            diff_near_mean, diff_near_max = region_diff(p_m30, p_m31, (100, 680, 1820, 1020))
            check("m31_no_depth_fade",
                  plx_info["at"] == 0 and m31_dom["filters"] == 0 and m31_dom["applied"] == 0 and diff_far_max <= 8 and diff_near_mean < 0.5,
                  f"m30_at={plx_info['at']}, m31_filters={m31_dom['filters']}, applied={m31_dom['applied']}, farDiff(mean={diff_far_mean}, max={diff_far_max}), nearDiff(mean={diff_near_mean}, max={diff_near_max})")

            # 4. Shot 2 (night_m31): M29 rim lights still on, and no depth tint at night either
            s_night = by_role["night_m31"]
            seek(s_night["t0"] + s_night["dur"] * 0.5)
            p_night = os.path.join(snaps_dir, "night_m31.png")
            page.screenshot(path=p_night)
            st_night = img_stats(p_night)
            night_dom = page.evaluate("""(sel) => {
                const root = document.querySelector(sel);
                const rf = root ? root.querySelectorAll('[filter^="url(#rf29_"]').length : 0;
                const at = root ? root.querySelectorAll('filter[id^="at31_"], [filter^="url(#at31_"]').length : 0;
                return { rf, at };
            }""", s_night["sel"])
            check("m29_rim_no_depth_tint",
                  night_dom["rf"] > 0 and night_dom["at"] == 0 and st_night["std"] > 12,
                  f"rf29={night_dom['rf']}, at31={night_dom['at']}, nightMean={st_night['mean']}, nightStd={st_night['std']}")

            # 5. Shot 3 (combat_m31, writes cam.handheld "action"): NO handheld roll (removed 2026-11-23) + zero black edges at 2 timestamps
            s_comb = by_role["combat_m31"]
            seek(s_comb["t0"] + s_comb["dur"] * 0.25)
            cam_a = page.evaluate("(sel) => document.querySelector(sel + ' .h2cam').style.transform", s_comb["sel"])
            p_comb_a = os.path.join(snaps_dir, "combat_a.png")
            page.screenshot(path=p_comb_a)
            st_ca = img_stats(p_comb_a)

            seek(s_comb["t0"] + s_comb["dur"] * 0.65)
            cam_b = page.evaluate("(sel) => document.querySelector(sel + ' .h2cam').style.transform", s_comb["sel"])
            p_comb_b = os.path.join(snaps_dir, "combat_b.png")
            page.screenshot(path=p_comb_b)
            st_cb = img_stats(p_comb_b)

            edges_ok = (
                min(st_ca["edges"].values()) > 15 and min(st_cb["edges"].values()) > 15
                and min(st_ca["corner_max"].values()) > 20 and min(st_cb["corner_max"].values()) > 20
            )
            check("m31_no_handheld_edges",
                  "rotate(" not in cam_a and "rotate(" not in cam_b and edges_ok,
                  f"rotA={'rotate(' in cam_a}, rotB={'rotate(' in cam_b}, minEdge={min(min(st_ca['edges'].values()), min(st_cb['edges'].values()))}, minCorner={min(min(st_ca['corner_max'].values()), min(st_cb['corner_max'].values()))}")

            # 6. Shot 4 (tail_shot) + LRU unmount bound + backward seek pixel-exact determinism
            s_tail = by_role["tail_shot"]
            seek(s_tail["t0"] + s_tail["dur"] * 0.5)
            lru_after_fwd = page.evaluate("""() => {
                const svgs = Array.from(document.querySelectorAll('.h2shot .h2svg'));
                return {
                    total: svgs.length,
                    mounted: svgs.filter(s => s.children.length > 0).length,
                    plxCanvases: document.querySelectorAll('.h2plx').length,
                };
            }""")
            # Seek all the way back to Shot 0 (which was evicted by LRU!) and verify exact pixel re-mount
            seek(s_m30["t0"] + s_m30["dur"] * 0.45)
            p_m30_back = os.path.join(snaps_dir, "day_m30_back.png")
            page.screenshot(path=p_m30_back)
            back_mean, back_max = region_diff(p_m30, p_m30_back)
            lru_after_back = page.evaluate("""() => ({
                mounted: Array.from(document.querySelectorAll('.h2shot .h2svg')).filter(s => s.children.length > 0).length,
            })""")
            check("lru_unmount_seekback",
                  lru_after_fwd["mounted"] <= 2 and lru_after_back["mounted"] <= 2 and back_mean < 0.05,
                  f"mountedFwd={lru_after_fwd['mounted']}/{lru_after_fwd['total']}, plxCv={lru_after_fwd['plxCanvases']}, mountedBack={lru_after_back['mounted']}, seekDiff(mean={back_mean}, max={back_max})")

            # 7. Runtime cleanliness: zero console errors, zero pageerrors, zero failed requests
            check("zero_runtime_errors",
                  not console_errors and not page_errors and not failed_reqs and not external_reqs,
                  f"consoleErr={len(console_errors)}, pageErr={len(page_errors)}, failedReq={len(failed_reqs)}, extReq={len(external_reqs)}")

            browser.close()
    finally:
        srv.shutdown()

    elapsed = round(time.time() - t0, 2)
    out = {
        "elapsed_s": elapsed,
        "results": results,
        "console_errors": console_errors[:10],
        "page_errors": page_errors[:10],
        "external_reqs": external_reqs[:10],
        "failed_reqs": failed_reqs[:10],
    }
    print(json.dumps(out))
    sys.exit(0 if all(r["ok"] for r in results) else 1)


if __name__ == "__main__":
    run_smoke(sys.argv[1], sys.argv[2])
