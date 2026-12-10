// Writes the shared H3 brick texture channel/h3/textures/common/brick_wall.jpg (seamless, running bond).
// One tile = 0.9 m x 0.6 m of wall (4 bricks of 0.225 m across, 8 courses of 0.075 m): a wall_box uses
// repeat [length / 0.9, height / 0.6]. Mean brick colour (linear) for debris: about [0.25, 0.075, 0.045].
//   node pipeline/h3/make-brick-texture.mjs
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT } from "../lib/common.mjs";

const W = 768, H = 512, BRICKS = 4, COURSES = 8, MORTAR = 0.045; // mortar = share of a brick's length
const out = path.join(ROOT, "channel", "h3", "textures", "common", "brick_wall.jpg");
const buf = Buffer.alloc(W * H * 3);
const hash = (a, b) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const bw = W / BRICKS, ch = H / COURSES, mx = bw * MORTAR, my = ch * MORTAR * 3;
for (let y = 0; y < H; y++) {
  const row = Math.floor(y / ch), fy = y - row * ch;
  for (let x = 0; x < W; x++) {
    const xs = (x + (row % 2 ? bw / 2 : 0)) % W, col = Math.floor(xs / bw), fx = xs - col * bw;
    const id = [col % BRICKS, row % COURSES];
    const edge = Math.min(fx, bw - fx - 1, fy, ch - fy - 1);
    const inMortar = fx < mx || fy < my;
    const n = hash(x * 0.7 + 3, y * 0.9 + 1) * 0.12 + hash(Math.floor(x / 6), Math.floor(y / 6)) * 0.1;
    let r, g, b;
    if (inMortar) {
      r = 128 + n * 60;
      g = 121 + n * 60;
      b = 110 + n * 60;
    } else {
      const v = 0.78 + hash(id[0] + 0.5, id[1] + 0.25) * 0.4, dark = hash(id[0] + 7.1, id[1] + 3.3) < 0.18 ? 0.72 : 1;
      const k = v * dark * (0.88 + n) * (edge < 3 ? 0.86 : 1);
      r = 150 * k;
      g = 70 * k;
      b = 50 * k;
    }
    const i = (y * W + x) * 3;
    buf[i] = Math.max(0, Math.min(255, r));
    buf[i + 1] = Math.max(0, Math.min(255, g));
    buf[i + 2] = Math.max(0, Math.min(255, b));
  }
}
const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${W}x${H}`, "-i", "-", "-q:v", "3", out], { input: buf });
if (r.status !== 0) {
  console.error(String(r.stderr));
  process.exit(1);
}
console.log(`[H3 TEX] wrote ${out}`);
