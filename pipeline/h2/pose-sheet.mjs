// H2 — a pose sheet: any rig poses drawn side by side on one page with the floor, and the guide marks a pose expects (a wall ahead,
// a desk edge, a tool, a wall behind). Quick look while designing poses; no episode needed.
//   node pipeline/h2/pose-sheet.mjs --poses brace_wall,brace_low,lean_tool [--props lean_tool=pitchfork,bent_hold=pistol]
//        [--marks lean_tool=tool] [--cols 6] [--title "…"] [--out <png>]
//   node pipeline/h2/pose-sheet.mjs --tired      (every pose of H2.TIRED23, the motion 23 set, with its marks and props)
// Renders with the local Chrome (headless screenshot) → <out> (default pipeline/h2/.pose_sheet/pose_sheet.png).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { CHANNEL_DIR, ROOT, ensureDir, parseArgs, log } from "../lib/common.mjs";

const args = parseArgs();
const kv = (s) => Object.fromEntries(String(s || "").split(",").filter(Boolean).map((x) => x.split("=")));
let poses = String(args.poses || "").split(",").filter(Boolean);
let props = kv(args.props), marks = kv(args.marks);
let title = args.title || "H2 · pose sheet";
if (args.tired) {
  poses = ["hands_on_knees", "bent_hold", "hips_bent", "head_back", "hands_on_head", "brace_wall", "brace_wall_arm", "brace_low", "lean_tool", "lean_tool_low",
    "kneel_spent", "all_fours", "lean_wall", "slide_wall_mid", "sit_wall", "sit_legs_out", "lie_gasp", "retch", "retch_brace", "clutch_arm", "clutch_side", "clutch_knee"];
  props = { bent_hold: "pistol", lean_tool: "pitchfork", lean_tool_low: "pry_bar", ...props };
  marks = { brace_wall: "wall", brace_wall_arm: "wall", brace_low: "desk", retch_brace: "desk", lean_wall: "wall_back", slide_wall_mid: "wall_back", sit_wall: "wall_back", lean_tool: "tool", lean_tool_low: "tool", ...marks };
  title = args.title || "H2 · motion 23 · tired, winded, hurt — every rest pose (the old one first)";
}
if (!poses.length) { console.error("pose-sheet: --poses a,b,c or --tired"); process.exit(1); }
const cols = +(args.cols || Math.min(6, poses.length));
const rows = Math.ceil(poses.length / cols);
const CW = 300, RH = 300, W = cols * CW + 40, Hh = rows * RH + 110;
const dir = ensureDir(path.join(ROOT, "pipeline", "h2", ".pose_sheet"));
const out = path.resolve(args.out || path.join(dir, "pose_sheet.png"));
const rig = fs.readFileSync(path.join(CHANNEL_DIR, "h2", "rig.js"), "utf8");
const html = `<!doctype html><html><head><meta charset="utf-8"><style>*{margin:0;padding:0} body{width:${W}px;height:${Hh}px;background:#ecebe6} text{font-family:Consolas,monospace}</style></head>
<body><svg id="pg" width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}"></svg>
<script>${rig}</script>
<script>
const { el, figure, draw, POSE } = window.H2;
const svg = document.getElementById("pg");
const T = (x, y, s, size, fill, w, a) => { const t = el("text", { x, y, "font-size": size, "font-weight": w || 400, fill, "text-anchor": a || "middle" }, svg); t.textContent = s; };
T(24, 48, ${JSON.stringify(title)}, 26, "#2b2b2b", 700, "start");
const POSES = ${JSON.stringify(poses)}, PROPS = ${JSON.stringify(props)}, MARKS = ${JSON.stringify(marks)}, COLS = ${cols}, S = 2.15;
POSES.forEach((p, k) => {
  const c = k % COLS, r = Math.floor(k / COLS), x0 = 20 + c * ${CW}, y0 = 80 + r * ${RH};
  el("rect", { x: x0 + 4, y: y0, width: ${CW} - 8, height: ${RH} - 10, rx: 10, fill: "#f7f6f2", stroke: "#d6d3ca", "stroke-width": 1.5 }, svg);
  const fx = x0 + ${CW} / 2 + (/^lie_/.test(p) ? 85 : /^sit_legs/.test(p) ? 0 : -25), fy = y0 + ${RH} - 52;
  el("line", { x1: x0 + 14, y1: fy, x2: x0 + ${CW} - 14, y2: fy, stroke: "#9b968a", "stroke-width": 2 }, svg);
  const m = MARKS[p];
  if (m === "wall") el("rect", { x: fx + 30 * S, y: y0 + 14, width: 16, height: fy - y0 - 14, fill: "#cfc8b8", stroke: "#9b968a" }, svg);
  if (m === "wall_back") el("rect", { x: fx - 16 * S - 16, y: y0 + 14, width: 16, height: fy - y0 - 14, fill: "#cfc8b8", stroke: "#9b968a" }, svg);
  if (m === "desk") el("rect", { x: fx + 21 * S, y: fy - 44 * S, width: 90, height: 44 * S, fill: "#d8cdb5", stroke: "#9b968a" }, svg);
  let pose; try { pose = POSE[p](); } catch (e) { T(x0 + ${CW} / 2, y0 + 140, "ERROR " + p, 16, "#b0452c", 700); return; }
  const F = figure(svg, { id: "f" + k, kind: "human", height: 1, hair: null, body: [] });
  const pr = PROPS[p] ? (m === "tool" ? { type: PROPS[p], hand: 1, upright: true, rot: 0 } : { type: PROPS[p], hand: 1 }) : null;
  draw(F, { x: fx, y: fy, s: S, face: 1, pose, expr: /lie|retch|all_fours|kneel_spent|sit_legs/.test(p) ? "tired" : "worried", exprOver: { noBlink: true }, t: 0.3, prop: pr });
  T(x0 + ${CW} / 2, y0 + ${RH} - 22, p + (PROPS[p] ? "  (" + PROPS[p] + ")" : ""), 17, "#2b2b2b", 700);
});
</script></body></html>`;
const htmlPath = path.join(dir, "pose_sheet.html");
fs.writeFileSync(htmlPath, html);
const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/google-chrome"].find((p) => fs.existsSync(p));
if (!chrome) { console.error("pose-sheet: no Chrome / Edge found"); process.exit(1); }
execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--window-size=${W},${Hh}`, `--screenshot=${out}`, "file:///" + htmlPath.replace(/\\/g, "/")], { stdio: "pipe" });
log(`pose sheet → ${out}`);
