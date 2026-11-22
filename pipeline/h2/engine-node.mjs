// H2 — the engine (rig.js + stage.js) in node with a tiny DOM stub, for checks that need real positions
// (reach-check.mjs, framing.mjs). mountShot(shot, dur) → S; render(S, t) draws frame t of the shot.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { CHANNEL_DIR, readJson } from "../lib/common.mjs";
import { loadPlatesMeta } from "./data.mjs";

export class El {
  constructor(tag) { this.tagName = tag; this.attrs = {}; this.children = []; this.parentNode = null; this.style = {}; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k]; }
  removeAttribute(k) { delete this.attrs[k]; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
  insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); const i = this.children.indexOf(ref); c.parentNode = this; this.children.splice(i < 0 ? this.children.length : i, 0, c); return c; }
  get firstChild() { return this.children[0] || null; }
  set textContent(v) { this._text = v; }
  get textContent() { return this._text; }
  querySelector(sel) { const cls = sel.replace(/^\./, ""); const st = [...this.children]; while (st.length) { const n = st.shift(); if ((n.attrs.class || "").split(/\s+/).includes(cls)) return n; st.push(...n.children); } return null; }
}

// opts.beforeStage(ctx): runs after rig.js, before stage.js (stage.js copies window.H2.draw at load — foley.mjs wraps it there)
export function loadEngine(dir, opts = {}) {
  const ep = readJson(path.join(dir, "episode.json"));
  const ctx = { window: {}, document: { createElementNS: (ns, t) => new El(t), createElement: (t) => new El(t), querySelector: () => null }, console, Math, JSON };
  ctx.window = ctx;
  vm.createContext(ctx);
  ctx.H2_DATA = {
    cast: readJson(path.join(dir, "h2", "cast.json")),
    world: readJson(path.join(CHANNEL_DIR, "h2", "worlds", `${ep.front.world.id}.json`)),
    plates: loadPlatesMeta(dir),
    env: null,
  };
  for (const f of ["rig.js", "stage.js"]) {
    if (f === "stage.js" && opts.beforeStage) opts.beforeStage(ctx);
    vm.runInContext(fs.readFileSync(path.join(CHANNEL_DIR, "h2", f), "utf8"), ctx, { filename: f });
  }
  const { H2Stage } = ctx;
  const mountShot = (shot, dur) => {
    const root = new El("div"), cam = root.appendChild(new El("div")); cam.setAttribute("class", "h2cam");
    const svg = cam.appendChild(new El("svg")); svg.setAttribute("class", "h2svg");
    cam.appendChild(new El("div")).setAttribute("class", "h2tint");
    root.appendChild(new El("div")).setAttribute("class", "h2flash");
    const S = H2Stage.mountShot(root, { id: shot.id, stage: shot.stage }, dur);
    S.dur = dur;
    return S;
  };
  const render = (S, t, gt = t) => H2Stage.renderShot(S, t, gt);
  return { ctx, H2Stage, mountShot, render, plates: ctx.H2_DATA.plates, clock: (S, dur) => stageClock(H2Stage, S, dur) };
}

// H2-E018 v12 E6 (2026-11-22): the mounted shot's STAGE clock (the clock every step is written in). mountShot compiles `stage.slowmo`
// (motion 28) — and keeps a written `stage.time` (cold-open / recap copies) — into S.shot.stage.time; renderShot takes SHOT seconds and
// warps them. → { warped, start, end (stage seconds at the shot's first / last frame), toShot(T) (stage → shot seconds, null outside),
// toStage(t) }. Unwarped: the identity over [0, dur].
export function stageClock(H2Stage, S, dur) {
  const TM = S && S.shot && S.shot.stage && S.shot.stage.time;
  if (!TM || !H2Stage.warp) return { warped: false, start: 0, end: dur, toShot: (T) => T, toStage: (t) => t };
  const W = (u) => H2Stage.warp(TM, u), a = W(0), b = W(dur);
  const toShot = (T) => { if (T < a - 1e-3 || T > b + 1e-3) return null; let lo = 0, hi = dur; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (W(m) < T) lo = m; else hi = m; } return hi; };
  return { warped: true, start: a, end: b, toShot, toStage: W };
}

// the frame the camera shows at the last render: [x0, y0, x1, y1] in stage px + zoom
export function camRect(S) {
  const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)\s*scale\(([-\d.]+)\)/.exec((S.cam && S.cam.style.transform) || "");
  if (!m) return { r: [0, 0, 1920, 1080], z: 1 };
  const tx = +m[1], ty = +m[2], z = +m[3], x = (960 - tx) / z, y = (540 - ty) / z;
  return { r: [x - 960 / z, y - 540 / z, x + 960 / z, y + 540 / z], z, x, y };
}

// a drawn figure's feet + standing height from its group transform (null when hidden)
export function figureBox(F) {
  if (!F || !F.g || F.g.attrs.opacity === "0") return null;
  const m = /translate\(([-\d.]+),([-\d.]+)\)\s*scale\(([-\d.]+),([-\d.]+)\)/.exec(F.g.attrs.transform || "");
  if (!m) return null;
  const x = +m[1], y = +m[2], s = Math.abs(+m[4]);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { x, y, h: 100 * s };
}
