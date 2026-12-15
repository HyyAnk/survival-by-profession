"""One headless browser per lane, scoped to one immutable built video directory."""
from __future__ import annotations

import asyncio
import base64
import time
from pathlib import Path
from typing import BinaryIO

from playwright.async_api import Browser, BrowserContext, BrowserType, Error, Page
from fast_ranges import canvas_bars_enabled

ENCODER = Path(__file__).with_name("fast-encoder.js").read_text(encoding="utf-8").strip().rstrip(";")
SITBAR = Path(__file__).with_name("fast-sitbar.js").read_text(encoding="utf-8").strip().rstrip(";")
VIEWPORT = {"width": 1920, "height": 1080}
GPU_ARGS = ["--sbp-h3-render-worker", "--use-gl=angle", "--enable-webgl", "--ignore-gpu-blocklist",
            "--enable-accelerated-video-encode", "--disable-gpu-vsync"]


async def launch(chromium: BrowserType) -> Browser:
    for channel in ("chrome", "msedge", None):
        try:
            return await chromium.launch(channel=channel, headless=True, args=GPU_ARGS)
        except Error:
            if channel is None:
                raise


class BrowserWorker:
    def __init__(self, chromium: BrowserType, worker_id: int):
        self.chromium = chromium
        self.worker_id = worker_id
        self.browser: Browser | None = None
        self.context: BrowserContext | None = None
        self.page: Page | None = None
        self.output: BinaryIO | None = None
        self.errors: list[str] = []

    def write_chunk(self, encoded: str) -> None:
        if self.output is None:
            raise RuntimeError("Unexpected encoded data outside a block")
        self.output.write(base64.b64decode(encoded))

    async def release_scene(self) -> None:
        if self.page:
            await self.page.close()
            self.page = None

    async def close(self) -> None:
        if self.browser:
            await self.browser.close()
            self.browser = self.context = self.page = None

    async def mount(self, url: str) -> Page:
        if self.context is None:
            self.browser = await launch(self.chromium)
            self.context = await self.browser.new_context(viewport=VIEWPORT, device_scale_factor=1)
        await self.release_scene()
        self.errors.clear()
        page = self.page = await self.context.new_page()
        page.on("pageerror", lambda error: self.errors.append(str(error)))
        page.on("crash", lambda _: self.errors.append("Browser page crashed"))
        await page.expose_function("__h3WriteChunk", self.write_chunk)
        await page.goto(url, wait_until="domcontentloaded", timeout=120_000)
        try:
            # E047's long crowd shot takes over four minutes even on a single
            # lane. A host-side deadline also covers a busy browser main thread.
            await asyncio.wait_for(
                page.wait_for_function("() => window.__hf?.buildReady?.h3 === true", timeout=900_000),
                timeout=910,
            )
        except (Error, asyncio.TimeoutError) as exc:
            raise RuntimeError(f"Worker {self.worker_id} mount failed: {self.errors[:3] or str(exc) or 'timeout'}") from exc
        draw_bar = await page.evaluate_handle(SITBAR, VIEWPORT) if canvas_bars_enabled() else None
        try:
            await page.evaluate(ENCODER, {**VIEWPORT, "drawBar": draw_bar})
        finally:
            if draw_bar is not None:
                await draw_bar.dispose()
        return page

    async def capture(self, url: str, part: tuple[int, int, str], fps: int, bitrate: int):
        start = time.perf_counter()
        f0, f1, output = part
        reused = self.page is not None and self.page.url == url
        page = self.page if reused else await self.mount(url)
        mounted = time.perf_counter() - start
        with open(output, "wb") as stream:
            self.output = stream
            try:
                await page.evaluate("o => window.__h3FastInit(o)", {"f0": f0, "fps": fps, "bitrate": bitrate})
                shots = await capture_frames(page, f0, f1)
                stats = await page.evaluate("() => window.__h3FastFinish()")
            finally:
                self.output = None
        if self.errors:
            raise RuntimeError(f"Worker {self.worker_id}: {self.errors[0]}")
        return dict(worker=self.worker_id, frames=f1-f0, gpu=stats["gpuFrames"], dom=stats["domFrames"],
                    bar=stats["barFrames"], reused=reused, mount_s=round(mounted, 3), gpu_s=stats["gpuMs"] / 1000,
                    dom_shot_s=round(shots, 3), dom_enc_s=stats["domEncMs"] / 1000,
                    sec=round(time.perf_counter() - start, 3))


async def capture_frames(page: Page, current: int, end: int) -> float:
    cdp = None
    shots = 0.0
    try:
        while current < end:
            # Bounded batches allow a cancelled job or a hung GPU to unwind.
            stop = min(end, current + 120)
            result = await asyncio.wait_for(
                page.evaluate("([a,b]) => window.__h3RunBatch(a,b)", [current, stop]), timeout=300)
            if result["done"]:
                current = stop
                continue
            frame = result["domFrame"]
            if cdp is None:
                cdp = await page.context.new_cdp_session(page)
            args = {"format": "png", "optimizeForSpeed": True}
            if result.get("clip"):
                args["clip"] = result["clip"]
            started = time.perf_counter()
            shot = await cdp.send("Page.captureScreenshot", args)
            shots += time.perf_counter() - started
            await page.evaluate("a => window.__h3SubmitDomPng(...a)", [shot["data"], frame, result.get("clip")])
            current = frame + 1
    finally:
        if cdp:
            await cdp.detach()
    return shots
