"""H3 WebGL2/WebCodecs capture. One-shot CLI or a sequential JSON-lines block session."""
from __future__ import annotations

import argparse
import asyncio
import functools
import json
import math
import os
import subprocess
import sys
import tempfile
import threading
import time
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote

from playwright.async_api import async_playwright

from fast_browser import BrowserWorker
from fast_mux import mux_parts
from fast_ranges import MAX_WORKERS, split_frames_weighted, worker_count


def log(level: str, step: str, message: str) -> None:
    color = {"INFO": "36", "STEP": "1;34", "OK": "32", "ERROR": "1;31"}[level]
    line = f"[{time.strftime('%H:%M:%S')}] [{level}] [H3 FAST] [{step}] {message}"
    if sys.stderr.isatty() and "NO_COLOR" not in os.environ:
        line = f"\033[{color}m{line}\033[0m"
    sys.stderr.write(line + "\n")


class AssetHandler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        pass

    def do_GET(self):
        # Browser routing disables HTTP caching. Stub picture-only preloads here instead.
        if self.path.startswith("/assets/audio/"):
            self.send_response(204)
            self.end_headers()
            return
        super().do_GET()

    def end_headers(self):
        if self.path.startswith(("/assets/", "/atlas/")):
            self.send_header("Cache-Control", "private, max-age=3600, immutable")
        else:
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def handle(self):
        try:
            super().handle()
        except (ConnectionResetError, ConnectionAbortedError, BrokenPipeError):
            pass


class AssetServer(ThreadingHTTPServer):
    request_queue_size = 256


@contextmanager
def serve(directory: Path):
    handler = functools.partial(AssetHandler, directory=str(directory))
    with AssetServer(("127.0.0.1", 0), handler) as server:
        thread = threading.Thread(target=server.serve_forever, args=(0.05,), daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}"
        finally:
            server.shutdown()
            thread.join()


async def render_block(pool, root, origin, composition, outMp4, frames, workers, fps=30,
                       bitrate=25_000_000, offset=0):
    start = time.perf_counter()
    path = (root / composition).resolve()
    if not path.is_relative_to(root) or not path.is_file():
        raise ValueError(f"Missing composition: {composition}")
    if not all(type(n) is int and n > 0 for n in (frames, fps, bitrate)) or type(offset) is not int or offset < 0:
        raise ValueError("Invalid frame range, frame rate or bitrate")
    count = min(len(pool), worker_count(workers, frames))
    ranges = split_frames_weighted(path, frames, fps, count, offset)
    url = f"{origin}/{quote(path.relative_to(root).as_posix())}"
    # Idle lanes keep the browser cache, never an unused scene or its GPU allocations.
    await asyncio.gather(*(lane.release_scene() for lane in pool[len(ranges):]))
    with tempfile.TemporaryDirectory(prefix="_h3fast_") as tmp:
        parts = [(a + offset, b + offset, os.path.join(tmp, f"w{i}.h264"))
                 for i, (a, b) in enumerate(ranges)]
        jobs = [asyncio.create_task(pool[i].capture(url, part, fps, bitrate)) for i, part in enumerate(parts)]
        try:
            results = await asyncio.wait_for(asyncio.gather(*jobs), timeout=3600)
        finally:
            for job in jobs:
                job.cancel()
            await asyncio.gather(*jobs, return_exceptions=True)
        mux_parts(parts, tmp, os.path.abspath(outMp4), fps, frames)
    elapsed = time.perf_counter() - start
    for r in results:
        log("INFO", f"T:{r['worker']}", f"{r['frames']} frames, mount={r['mount_s']}s "
            f"reuse={r['reused']} gpu={r['gpu_s']}s barFrames={r['bar']} domFrames={r['dom']} "
            f"domShot={r['dom_shot_s']}s domEnc={r['dom_enc_s']}s")
    log("OK", "block", f"{frames} frames, {len(parts)} worker(s) in {elapsed:.2f}s ({frames/elapsed:.2f} fps)")
    return {"workers": results, "elapsed": elapsed, "frames": frames}


async def run(args):
    root = Path(args.videoDir).resolve()
    if not root.is_dir():
        raise ValueError(f"Missing video directory: {root}")
    config = root / "hyperframes.json"
    hf = json.loads(config.read_text(encoding="utf-8")) if config.exists() else {}
    if (hf.get("width", 1920), hf.get("height", 1080)) != (1920, 1080):
        raise ValueError("Fast I420 capture requires 1920x1080")
    start = time.perf_counter()
    args.workers = min(MAX_WORKERS, max(1, args.workers))
    log("STEP", "start", f"headless WebCodecs, limit={args.workers}, mode={'blocks' if args.session else 'single'}")
    with serve(root) as origin:
        async with async_playwright() as p:
            await run_jobs(args, root, origin, hf, p, start)


async def run_jobs(args, root, origin, hf, p, start):
    done = 0
    pool = [BrowserWorker(p.chromium, i) for i in range(args.workers)]
    try:
        if args.session:
            while line := await asyncio.to_thread(sys.stdin.buffer.readline):
                result = await render_block(pool, root, origin, **json.loads(line))
                done += 1
                sys.stdout.write(json.dumps(result) + "\n")
                sys.stdout.flush()
        else:
            fps = args.fps or int(hf.get("fps", 30))
            frames = args.frames
            if frames is None:
                raw = float(hf["duration"]) * fps
                frames = round(raw) if abs(raw - round(raw)) <= 1e-6 else math.ceil(raw)
            await render_block(pool, root, origin, args.composition, args.outMp4, frames, args.workers, fps, args.bitrate)
            done = 1
    finally:
        await asyncio.gather(*(lane.close() for lane in pool))
        failed = int(sys.exc_info()[0] is not None)
        log("ERROR" if failed else "OK", "summary", f"total={done+failed} success={done} failed={failed} "
            f"skipped=0 retries=0 elapsed={time.perf_counter()-start:.2f}s")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("videoDir")
    parser.add_argument("outMp4", nargs="?")
    parser.add_argument("--session", action="store_true")
    parser.add_argument("--composition", default="index.html")
    parser.add_argument("--frames", type=int)
    parser.add_argument("--fps", type=int)
    parser.add_argument("--workers", type=int, default=MAX_WORKERS)
    parser.add_argument("--bitrate", type=int, default=25_000_000)
    args = parser.parse_args()
    if not args.session and not args.outMp4:
        parser.error("outMp4 is required")
    if not os.environ.get("SBP_GPU_HELD"):
        guard = Path(__file__).resolve().parents[1] / "lib" / "gpu-guard.mjs"
        return subprocess.call(["node", str(guard), "run", "--what", "H3 WebCodecs", "--",
                                sys.executable, str(Path(__file__).resolve()), *sys.argv[1:]])
    try:
        asyncio.run(run(args))
    except Exception as exc:
        log("ERROR", "render", str(exc) or type(exc).__name__)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
