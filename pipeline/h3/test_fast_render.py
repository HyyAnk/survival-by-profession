import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fast_ranges import split_frames_weighted, worker_count


class WorkerTests(unittest.TestCase):
    def test_canvas_bar_weight_and_overlapping_card(self):
        with tempfile.TemporaryDirectory() as directory:
            html = Path(directory) / "block.html"
            bar = '{"id":"h3-bar-2","start":12,"end":17,"opaque":false}'
            card = '{"id":"h3-end","start":13,"end":14,"opaque":true}'
            def split():
                return split_frames_weighted(html, 300, 30, 2, offset=300)
            html.write_text(f'const __T0 = 2;\nconst OVERLAY_WINDOWS = [{bar}];\n')
            with patch.dict("os.environ", SBP_H3_CANVAS_BAR="0"):
                self.assertLess(split()[0][1], 150)
            with patch.dict("os.environ", SBP_H3_CANVAS_BAR="1"):
                self.assertEqual(split(), [(0, 150), (150, 300)])
                html.write_text(f'const __T0 = 2;\nconst OVERLAY_WINDOWS = [{bar},{card}];\n')
                self.assertLess(split()[0][1], 150)

    def test_hard_limit_and_short_jobs(self):
        for value, expected in [(8, 4), (999, 4), (0, 1), (-2, 1), (2, 2)]:
            self.assertEqual(worker_count(value, 12000), expected)
        self.assertEqual(worker_count(42, 45), 1)
        self.assertEqual(worker_count(42, 480), 2)

    def test_shared_page_weights_use_the_requested_time_window(self):
        with tempfile.TemporaryDirectory() as directory:
            html = Path(directory) / "block.html"
            html.write_text('const __T0 = 2;\nconst OVERLAY_WINDOWS = [{"start":12,"end":17}];\n')
            self.assertEqual(split_frames_weighted(html, 300, 30, 2), [(0, 150), (150, 300)])
            ranges = split_frames_weighted(html, 300, 30, 2, offset=300)
            self.assertLess(ranges[0][1], 150)
            self.assertEqual([i for a, b in ranges for i in range(a, b)], list(range(300)))


if __name__ == "__main__":
    unittest.main()
