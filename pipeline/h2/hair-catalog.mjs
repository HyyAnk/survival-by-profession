// H2 — women's hair catalog: every style of the v2 set in side / front / back + head close-ups, one page.
//   node pipeline/h2/hair-catalog.mjs   →  channel/h2/hair_catalog.png
// Used to pick a heroine's style for a new story (channel/h2/hair_registry.json shows which stories used which style).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { CHANNEL_DIR, ROOT, readJson, ensureDir, log, HF_SNAP } from "../lib/common.mjs";

export const WOMEN_STYLES = ["pixie", "sleek_bob", "high_ponytail", "top_bun", "long_wavy", "curly_cloud", "twin_braids", "side_plait", "short_curls", "long_straight", "twin_buns", "crop", "long_braid", "swept_crop", "curly_puff", "curly_bun", "soft_crop", "blunt_bob", "tight_curls", "side_shave", "dutch_plait", "fringe_pixie", "fringe_bob", "low_bun", "curly_topknot", "tousled_pixie", "stick_bun"]; // H2-E023: curly_bun (Ines), soft_crop (Agnes); H2-E027: dutch_plait (Nina); H2-E028: fringe_pixie (Lily)
const COLORS = ["#2b2b2b", "#5b3a24", "#8a3b1e", "#d9cfc2", "#c99a52", "#3b2a20", "#6b4a2f", "#1b1b1b"];

const P = ensureDir(path.join(ROOT, "pipeline", "h2", ".hair_catalog"));
ensureDir(path.join(P, "assets"));
fs.copyFileSync(path.join(CHANNEL_DIR, "h2", "rig.js"), path.join(P, "assets", "rig.js"));
const gsapLocal = path.join(CHANNEL_DIR, "vendor", "gsap.min.js");
const GSAP_SRC = fs.existsSync(gsapLocal) ? (fs.copyFileSync(gsapLocal, path.join(P, "assets", "gsap.min.js")), "assets/gsap.min.js") : "https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js";
const reg = readJson(path.join(CHANNEL_DIR, "h2", "hair_registry.json"), { stories: {} });
const used = {};
for (const [story, chars] of Object.entries(reg.stories || {})) for (const c of Object.values(chars)) (used[c.style] ||= []).push(story);
fs.writeFileSync(path.join(P, "hyperframes.json"), JSON.stringify({ paths: { assets: "assets" } }, null, 2));
fs.writeFileSync(path.join(P, "package.json"), JSON.stringify({ name: "h2-hair-catalog", private: true, type: "module" }, null, 2));
fs.writeFileSync(path.join(P, "index.html"), `<!doctype html>
<html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=1920, height=1080" />
<script src="${GSAP_SRC}"></script>
<style>* { margin: 0; padding: 0; } html, body { width: 1920px; height: 1080px; overflow: hidden; background: #ecebe6; } text { font-family: "IBM Plex Mono", monospace; }</style>
</head><body>
<div id="main" data-composition-id="main" data-start="0" data-duration="1" data-width="1920" data-height="1080"><svg id="pg" width="1920" height="1080" viewBox="0 0 1920 1080"></svg></div>
<script src="assets/rig.js"></script>
<script>
  const { el, figure, draw, POSE } = window.H2;
  const svg = document.getElementById("pg");
  const STY = ${JSON.stringify(WOMEN_STYLES)}, COL = ${JSON.stringify(COLORS)}, USED = ${JSON.stringify(used)};
  const T = (x, y, s, size, fill, w, a) => { const t = el("text", { x, y, "font-size": size, "font-weight": w || 400, fill, "text-anchor": a || "middle" }, svg); t.textContent = s; };
  T(60, 64, "H2 · WOMEN'S HAIR SET v2", 34, "#2b2b2b", 700, "start");
  T(60, 100, "one seamless outline per style · thin strand lines · one style per heroine per story (Ep. 1 + Ep. 2, every part)", 19, "#7a776f", 400, "start");
  const HEAD_Y = 85.5;
  STY.forEach((st, k) => {
    const DX = 1800 / STY.length, cx = 60 + DX / 2 + k * DX, BW = Math.min(270, DX - 14), FX = Math.min(88, DX * 0.29), spec = (id) => ({ id: st + id, kind: "human", height: 0.95, hair: { style: st, color: COL[k] }, body: [] });
    T(cx, 150, st, Math.min(24, DX / 6.6), "#2b2b2b", 700);
    // the stories that used a style, two per line (10 columns since H2-E014: long_straight)
    const us = USED[st] ? [...new Set(USED[st])] : [];
    if (!us.length) T(cx, 176, "not used yet", 15, "#5b8a4a");
    else for (let i = 0; i < us.length; i += 2) T(cx, 172 + (i / 2) * 15, (i ? "" : "used: ") + us.slice(i, i + 2).join(", "), 12, "#b0452c");
    [["stand", -FX], ["stand_front", 0], ["stand_back", FX]].forEach(([p, dx]) => {
      const F = figure(svg, spec(p)); draw(F, { x: cx + dx, y: 440, s: 2.1, pose: POSE[p](), expr: "neutral", exprOver: { noBlink: true }, t: 0.3 });
    });
    [["stand", 580, "side"], ["stand_front", 830, "front"]].forEach(([p, cy, lab]) => {
      const id = "c" + k + lab, defs = el("defs", {}, svg), cp = el("clipPath", { id }, defs);
      el("rect", { x: cx - BW / 2, y: cy - 115, width: BW, height: 225, rx: 14 }, cp);
      el("rect", { x: cx - BW / 2, y: cy - 115, width: BW, height: 225, rx: 14, fill: "#f7f6f2", stroke: "#d6d3ca", "stroke-width": 2 }, svg);
      const g = el("g", { "clip-path": "url(#" + id + ")" }, svg);
      const F = figure(g, spec(lab + "h")); draw(F, { x: cx - (lab === "side" ? 10 : 0), y: cy + 10 + HEAD_Y * 6.2, s: 6.2 / 0.95, pose: POSE[p](), expr: "neutral", exprOver: { noBlink: true }, t: 0.3 });
    });
  });
  const tl = gsap.timeline({ paused: true }); window.__timelines["main"] = tl;
</script></body></html>
`);
execFileSync("npx", ["--yes", HF_SNAP, "snapshot", "--at", "0.5"], { cwd: P, stdio: "pipe", shell: process.platform === "win32" });
const snaps = path.join(P, ".hyperframes", "artifacts", "snapshots");
const last = fs.readdirSync(snaps).map((d) => path.join(snaps, d)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
const png = fs.readdirSync(last).find((f) => f.startsWith("frame-") && f.endsWith(".png"));
const out = path.join(CHANNEL_DIR, "h2", "hair_catalog.png");
fs.copyFileSync(path.join(last, png), out);
log(`hair catalog → ${path.relative(ROOT, out)}`);
