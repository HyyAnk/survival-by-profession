"""Exercise the actual channel markup and GSAP timeline without starting a GPU job."""
import json
import subprocess
import unittest
from pathlib import Path

from playwright.sync_api import Error, sync_playwright

from fast_browser import SITBAR, VIEWPORT

ROOT = Path(__file__).resolve().parents[2]


class SituationBarTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        fixture = subprocess.check_output([
            "node", "--input-type=module", "-e",
            """import { sitbar, SEGMENT_CSS } from './pipeline/lib/overlays.mjs';
            process.stdout.write(JSON.stringify({css: SEGMENT_CSS,
              ...sitbar('h3-bar-0', 'Day 0 · 22:40 · Lobby', 0.4, 5.4)}));""",
        ], cwd=ROOT)
        data = json.loads(fixture)
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        for channel in ("chrome", "msedge", None):
            try:
                browser = pw.chromium.launch(channel=channel, args=["--disable-gpu"], headless=True)
                break
            except Error:
                if channel is None:
                    raise
        cls.addClassCleanup(browser.close)
        cls.page = browser.new_page(viewport=VIEWPORT)
        cls.page.set_content(f"<style>{data['css']}</style>{data['html']}")
        cls.page.add_script_tag(path=ROOT / "channel/h3/vendor/gsap.min.js")
        cls.page.evaluate("() => {const tl = window.tl = gsap.timeline({paused:true});" + data["js"] + "}")
        cls.draw = cls.page.evaluate_handle(SITBAR, VIEWPORT)

    def sample(self, time):
        return self.page.evaluate("""([draw,t]) => {
            window.tl.seek(t, false);
            const layer = draw(document.querySelector('.sitbar-wrap'));
            const ctx = layer.getContext('2d');
            const box = document.querySelector('.sitbar').getBoundingClientRect();
            const pixels = ctx.getImageData(box.x,box.y,box.width,box.height).data;
            const alpha = (x,y) => ctx.getImageData(x,y,1,1).data[3];
            return [alpha(box.x+24,box.y+24), alpha(box.right-16,box.y+24),
                    pixels.reduce((sum,v) => sum + v,0)];
        }""", [self.draw, time])

    def test_wipe_typing_fade_and_backward_seek(self):
        self.assertEqual(self.sample(0.45)[:2], [255, 0])
        partial = self.sample(0.8)
        self.assertEqual(partial[:2], [255, 255])
        self.assertLess(self.sample(3)[2], partial[2])
        self.assertTrue(0 < self.sample(5.65)[0] < 255)
        self.assertEqual(self.sample(0.8), partial)

    def test_unsupported_markup_uses_dom(self):
        self.assertTrue(self.page.evaluate("""draw => {
            const el = document.createElement('div');
            el.className = 'clip sitbar-wrap';
            el.id = 'h3-bar-7';
            return draw(el) === null && draw(document.querySelector('.txt')) === null;
        }""", self.draw))
