/**
 * Shared deterministic Canvas 2D renderer for H3 Motion Graphics (% SHOW) and 3D in-world screens.
 *
 * Pure function of `(ctx, w, h, spec, t, opts)`: zero Math.random(), zero retained state across seeks.
 * Used by:
 *   - `show-overlay.js` (2D HUD cards, split panels, and full-frame map/floorplan cutaways)
 *   - `screens3d.js` (3D CanvasTexture screens on `screen_wall`, `display_screen`, `booking_desk`, and City Kit items)
 */

import { trackerFrame } from "./tracker-frame.js";

export const SHOW_MODES = [
  "route",
  "floorplan",
  "cctv_grid",
  "radar",
  "bars",
  "trend",
  "compare",
  "progress",
  "checklist",
  "terminal",
];

const TONES = {
  bad: "#ff5c4d",
  good: "#56f5a8",
  warn: "#ffcf48",
  info: "#6cc4ff",
  blue: "#4da8ff",
  amber: "#ffcf48",
  red: "#ff5c4d",
  green: "#56f5a8",
  cyan: "#6cc4ff",
};

const MONO = '"IBM Plex Mono", "Consolas", monospace';
const SANS = '"Inter", "Segoe UI", sans-serif';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (u) => {
  const k = clamp(u, 0, 1);
  return k * k * (3 - 2 * k);
};
const tone = (v, d = "#ffcf48") => (v && TONES[v]) || (typeof v === "string" && /^#/.test(v) ? v : d);

function hash32(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function fmtVal(v, unit) {
  const r = Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10) / 10;
  const s = Number.isFinite(r) ? r.toLocaleString("en-US") : "0";
  return unit ? `${s} ${unit}` : s;
}

function fitText(ctx, text, maxW) {
  const s = String(text ?? "");
  if (ctx.measureText(s).width <= maxW) return s;
  let lo = 0;
  let hi = s.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (ctx.measureText(s.slice(0, mid) + "...").width <= maxW) lo = mid;
    else hi = mid - 1;
  }
  return lo > 0 ? s.slice(0, lo) + "..." : "";
}

function getTheme(spec) {
  if (spec.theme === "casefile") {
    return {
      bg: "#f4eedf",
      headerBg: "#e8dfc8",
      panelBg: "#ede5d2",
      grid: "rgba(20,20,20,0.09)",
      border: "#141414",
      text: "#141414",
      muted: "#575247",
      accent: tone(spec.accent, "#c8102e"),
      roadFreeway: "#3c4854",
      roadArterial: "#737a80",
      roadLocal: "rgba(60,70,80,0.28)",
      water: "rgba(92,146,184,0.35)",
      cardRadius: 4,
    };
  }
  if (spec.theme === "blueprint") {
    return {
      bg: "#0b2239",
      headerBg: "#11304f",
      panelBg: "#0e2944",
      grid: "rgba(116,192,255,0.14)",
      border: tone(spec.accent, "#74c4ff"),
      text: "#eaf5ff",
      muted: "#8ab8de",
      accent: tone(spec.accent, "#74c4ff"),
      roadFreeway: "#4fa6e8",
      roadArterial: "#2d6ea3",
      roadLocal: "rgba(116,192,255,0.2)",
      water: "rgba(16,60,104,0.65)",
      cardRadius: 8,
    };
  }
  return {
    bg: "#0e151d",
    headerBg: "#16222e",
    panelBg: "#111b25",
    grid: "#1b2a38",
    border: tone(spec.accent, "#ffcf48"),
    text: "#eef4f8",
    muted: "#95abbe",
    accent: tone(spec.accent, "#ffcf48"),
    roadFreeway: "#44627a",
    roadArterial: "#2b4254",
    roadLocal: "rgba(56,82,104,0.35)",
    water: "rgba(24,58,82,0.72)",
    cardRadius: 9,
  };
}

/** Sample a polyline/keyframe path `[[t, u, v], ...]` or `[[u, v], ...]` smoothly at `t`. */
function sampleNormPath(pts, t, t0, speed = 0.08) {
  if (!Array.isArray(pts) || !pts.length) return [0.5, 0.5];
  if (pts[0].length >= 3) {
    if (t <= pts[0][0]) return [pts[0][1], pts[0][2]];
    const last = pts[pts.length - 1];
    if (t >= last[0]) return [last[1], last[2]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      if (t <= b[0]) {
        const k = clamp((t - a[0]) / Math.max(1e-4, b[0] - a[0]), 0, 1);
        return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
      }
    }
    return [last[1], last[2]];
  }
  if (pts.length === 1) return pts[0];
  let total = 0;
  const segs = [];
  for (let i = 1; i < pts.length; i++) {
    const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    segs.push(len);
    total += len;
  }
  if (total < 1e-5) return pts[0];
  const dist = ((Math.max(0, t - t0) * speed) % (total * 2));
  const target = dist <= total ? dist : total * 2 - dist;
  let acc = 0;
  for (let i = 0; i < segs.length; i++) {
    if (acc + segs[i] >= target || i === segs.length - 1) {
      const k = clamp((target - acc) / Math.max(1e-5, segs[i]), 0, 1);
      return [
        pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k,
        pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k,
      ];
    }
    acc += segs[i];
  }
  return pts[0];
}

// ============================================================================
// Mode Renderers
// ============================================================================

function drawRoute(ctx, box, spec, t, dt, p, th, s) {
  const { x, y, w, h } = box;
  const toPx = ([u, v]) => [x + u * w, y + v * h];

  ctx.save();
  roundRect(ctx, x, y, w, h, 6 * s);
  ctx.fillStyle = spec.theme === "casefile" ? "#ebe3cf" : "#0b141c";
  ctx.fill();
  ctx.strokeStyle = spec.theme === "casefile" ? "#26231d" : "#283d4f";
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.stroke();
  ctx.clip();

  // Map grid
  ctx.strokeStyle = th.grid;
  ctx.lineWidth = Math.max(1, 1 * s);
  for (let i = 1; i < 8; i++) {
    const gx = x + (w * i) / 8;
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
    ctx.stroke();
  }
  for (let i = 1; i < 6; i++) {
    const gy = y + (h * i) / 6;
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.stroke();
  }

  // Optional water polygons
  for (const poly of spec.map?.water || []) {
    if (!Array.isArray(poly) || poly.length < 3) continue;
    ctx.beginPath();
    poly.forEach((pt, idx) => {
      const [px, py] = toPx(pt);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = th.water;
    ctx.fill();
  }

  // City / regional road network
  for (const rd of spec.map?.roads || []) {
    const pts = rd.pts || rd.line || rd;
    if (!Array.isArray(pts) || pts.length < 2) continue;
    const cls = rd.cls || "arterial";
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      const [px, py] = toPx(pt);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = cls === "freeway" ? th.roadFreeway : cls === "local" ? th.roadLocal : th.roadArterial;
    ctx.lineWidth = Math.max(1, (cls === "freeway" ? 3.4 : cls === "local" ? 1.1 : 2.1) * s);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  }

  // Landmarks (with collision avoidance so nearby downtown labels don't overlap)
  const placedBoxes = [];
  for (const lm of spec.map?.landmarks || []) {
    if (!Array.isArray(lm.at)) continue;
    const [lx, ly] = toPx(lm.at);
    ctx.fillStyle = th.panelBg;
    ctx.strokeStyle = th.muted;
    ctx.lineWidth = Math.max(1, 1.4 * s);
    ctx.fillRect(lx - 4 * s, ly - 4 * s, 8 * s, 8 * s);
    ctx.strokeRect(lx - 4 * s, ly - 4 * s, 8 * s, 8 * s);
    if (lm.label) {
      const fontSize = Math.round(12 * s);
      ctx.font = `600 ${fontSize}px ${MONO}`;
      ctx.fillStyle = th.muted;
      const align = lm.at[0] > 0.78 ? "right" : lm.at[0] < 0.22 ? "left" : "center";
      ctx.textAlign = align;
      const tw = ctx.measureText(lm.label).width + 6 * s;
      const thPx = fontSize + 4 * s;
      const bx = align === "right" ? lx - tw : align === "left" ? lx : lx - tw * 0.5;
      let chosenY = null;
      for (const dy of [-8, 17, -20, 29]) {
        const ty = ly + dy * s;
        if (ty < box.y + fontSize || ty > box.y + box.h - 4 * s) continue;
        const by = ty - fontSize;
        const overlaps = placedBoxes.some(
          (b) => bx < b.x + b.w && bx + tw > b.x && by < b.y + b.h && by + thPx > b.y,
        );
        if (!overlaps) {
          chosenY = ty;
          placedBoxes.push({ x: bx, y: by, w: tw, h: thPx });
          break;
        }
      }
      if (chosenY !== null) {
        ctx.fillText(lm.label, lx, chosenY);
      }
    }
  }

  // Route nodes & animated leg-by-leg route
  const N = {};
  for (const n of spec.nodes || []) {
    if (n && n.id != null && Array.isArray(n.at)) N[n.id] = { ...n, p: toPx(n.at) };
  }
  const blocked = new Set((spec.blocked || []).map((b) => `${b[0]}>${b[1]}`));
  const pathIds = (spec.path || []).filter((id) => N[id]);

  // Dashed guide lines
  for (let i = 1; i < pathIds.length; i++) {
    const a = N[pathIds[i - 1]].p;
    const b = N[pathIds[i]].p;
    ctx.save();
    ctx.setLineDash([6 * s, 6 * s]);
    ctx.strokeStyle = "#31495c";
    ctx.lineWidth = Math.max(1.5, 2.8 * s);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
    ctx.restore();
  }

  // Animated route legs
  let head = null;
  if (pathIds.length > 1) {
    const legs = pathIds.length - 1;
    const prog = p * legs;
    for (let i = 0; i < legs; i++) {
      const idA = pathIds[i];
      const idB = pathIds[i + 1];
      const a = N[idA].p;
      const b = N[idB].p;
      const bl = blocked.has(`${idA}>${idB}`) || blocked.has(`${idB}>${idA}`);
      const u = clamp(prog - i, 0, 1);
      if (u <= 0) continue;
      const cx = a[0] + (b[0] - a[0]) * u;
      const cy = a[1] + (b[1] - a[1]) * u;
      head = [cx, cy];
      ctx.strokeStyle = bl ? "#ff5c4d" : th.accent;
      ctx.lineWidth = Math.max(2, 4.5 * s);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      if (bl && u >= 0.99) {
        const mx = (a[0] + b[0]) * 0.5;
        const my = (a[1] + b[1]) * 0.5;
        const r = 10 * s;
        ctx.strokeStyle = "#ff5c4d";
        ctx.lineWidth = Math.max(2, 3.6 * s);
        ctx.beginPath();
        ctx.moveTo(mx - r, my - r);
        ctx.lineTo(mx + r, my + r);
        ctx.moveTo(mx + r, my - r);
        ctx.lineTo(mx - r, my + r);
        ctx.stroke();
      }
    }
  }

  // Optional raw polyline route (from atlas-route.mjs)
  const routePts = spec.routePts || [];
  if (routePts.length > 1) {
    const segCount = routePts.length - 1;
    const prog = p * segCount;
    ctx.strokeStyle = th.accent;
    ctx.lineWidth = Math.max(2, 4.2 * s);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    const [sx, sy] = toPx(routePts[0]);
    ctx.moveTo(sx, sy);
    for (let i = 0; i < segCount; i++) {
      const u = clamp(prog - i, 0, 1);
      if (u <= 0) break;
      const [ax, ay] = toPx(routePts[i]);
      const [bx, by] = toPx(routePts[i + 1]);
      const cx = ax + (bx - ax) * u;
      const cy = ay + (by - ay) * u;
      ctx.lineTo(cx, cy);
      head = [cx, cy];
    }
    ctx.stroke();
  }

  // Highlighted target rings (e.g. circled locks)
  for (let i = 0; i < (spec.rings || []).length; i++) {
    const rg = spec.rings[i];
    if (!Array.isArray(rg.at)) continue;
    const [rx, ry] = toPx(rg.at);
    const appear = smooth((dt - (rg.atT ?? 0.3 + i * 0.45)) / 0.4);
    if (appear <= 0.01) continue;
    const rad = (rg.r ?? 20) * s;
    const col = tone(rg.color, "#ff5c4d");
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(1.8, 3 * s);
    ctx.beginPath();
    ctx.arc(rx, ry, rad, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * appear);
    ctx.stroke();
    if (rg.label && appear > 0.5) {
      ctx.font = `700 ${Math.round(13 * s)}px ${MONO}`;
      ctx.fillStyle = col;
      ctx.textAlign = "center";
      ctx.fillText(rg.label, rx, ry + rad + 15 * s);
    }
    ctx.restore();
  }

  // Animated tracked dots / vehicles (e.g. "little blue dots on the streets")
  for (let i = 0; i < (spec.dots || []).length; i++) {
    const d = spec.dots[i];
    const uv = d.path ? sampleNormPath(d.path, t, spec.t0 ?? 0, d.speed ?? 0.045) : d.at;
    if (!Array.isArray(uv)) continue;
    const [dx, dy] = toPx(uv);
    const lost = d.offAt != null && t >= d.offAt;
    const col = lost ? "#ff5c4d" : tone(d.color, "#4da8ff");
    if (!lost && d.pulse !== false) {
      const pu = (t * 0.9 + i * 0.23) % 1;
      ctx.save();
      ctx.strokeStyle = col;
      ctx.globalAlpha = (1 - pu) * 0.72;
      ctx.lineWidth = Math.max(1, 2 * s);
      ctx.beginPath();
      ctx.arc(dx, dy, (6 + pu * 16) * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (lost) {
      const blink = Math.sin(t * 10) > -0.3;
      const r = 6.5 * s;
      ctx.save();
      ctx.globalAlpha = blink ? 1 : 0.45;
      ctx.strokeStyle = "#ff5c4d";
      ctx.lineWidth = Math.max(2, 3 * s);
      ctx.beginPath();
      ctx.moveTo(dx - r, dy - r);
      ctx.lineTo(dx + r, dy + r);
      ctx.moveTo(dx + r, dy - r);
      ctx.lineTo(dx - r, dy + r);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(dx, dy, (d.r ?? 5.5) * s, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.lineWidth = Math.max(1, 1.8 * s);
      ctx.strokeStyle = "#081018";
      ctx.stroke();
    }
    if (d.label) {
      ctx.font = `700 ${Math.round(13 * s)}px ${MONO}`;
      ctx.fillStyle = lost ? "#ff8a7d" : "#e8f4ff";
      ctx.textAlign = "left";
      ctx.fillText(lost ? `${d.label} [OFF]` : d.label, dx + 10 * s, dy + 4 * s);
    }
  }

  // Hazards
  for (const hz of spec.hazards || []) {
    if (!Array.isArray(hz.at)) continue;
    const [hx, hy] = toPx(hz.at);
    const pulse = Math.sin(t * 6) > -0.4 ? 1 : 0.45;
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = "#ff5c4d";
    ctx.strokeStyle = "#0a0e12";
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(hx, hy - 12 * s);
    ctx.lineTo(hx + 11 * s, hy + 9 * s);
    ctx.lineTo(hx - 11 * s, hy + 9 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (hz.label) {
      ctx.font = `700 ${Math.round(13 * s)}px ${MONO}`;
      ctx.fillStyle = "#ff8a7d";
      ctx.textAlign = "center";
      ctx.fillText(hz.label, hx, hy + 24 * s);
    }
    ctx.restore();
  }

  // Nodes
  for (const id of Object.keys(N)) {
    const n = N[id];
    const [nx, ny] = n.p;
    ctx.beginPath();
    ctx.arc(nx, ny, 7 * s, 0, Math.PI * 2);
    ctx.fillStyle = th.bg;
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, 2.4 * s);
    ctx.strokeStyle = n.color ? tone(n.color) : "#e2ecf4";
    ctx.stroke();
    ctx.font = `700 ${Math.round(14 * s)}px ${MONO}`;
    ctx.fillStyle = th.text;
    ctx.textAlign = n.at[0] > 0.85 ? "right" : n.at[0] < 0.15 ? "left" : "center";
    ctx.fillText(n.label ?? id, nx, ny - 13 * s);
  }

  // Route moving head marker
  if (head) {
    ctx.beginPath();
    ctx.arc(head[0], head[1], 8.5 * s, 0, Math.PI * 2);
    ctx.fillStyle = th.accent;
    ctx.fill();
    ctx.lineWidth = 2 * s;
    ctx.strokeStyle = "#0a0e12";
    ctx.stroke();
  }
  ctx.restore();
}

function drawFloorplan(ctx, box, spec, t, dt, p, th, s) {
  const { x, y, w, h } = box;
  const pad = 18 * s;
  const ix = x + pad;
  const iy = y + pad;
  const iw = Math.max(20, w - pad * 2);
  const ih = Math.max(20, h - pad * 2);
  const toPx = ([u, v]) => [ix + u * iw, iy + v * ih];

  ctx.save();
  roundRect(ctx, x, y, w, h, 6 * s);
  ctx.fillStyle = spec.theme === "casefile" ? "#f2ead7" : "#0b1926";
  ctx.fill();
  ctx.strokeStyle = spec.theme === "casefile" ? "#26231d" : "#274763";
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.stroke();
  ctx.clip();

  // Architectural blueprint grid
  ctx.strokeStyle = th.grid;
  ctx.lineWidth = 1;
  for (let i = 1; i < 10; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (w * i) / 10, y);
    ctx.lineTo(x + (w * i) / 10, y + h);
    ctx.stroke();
  }
  for (let i = 1; i < 7; i++) {
    ctx.beginPath();
    ctx.moveTo(x, y + (h * i) / 7);
    ctx.lineTo(x + w, y + (h * i) / 7);
    ctx.stroke();
  }

  const STATE_FILL = {
    held: "rgba(86, 245, 168, 0.12)",
    contested: "rgba(255, 207, 72, 0.14)",
    lost: "rgba(255, 92, 77, 0.16)",
    sealed: "rgba(108, 196, 255, 0.14)",
  };
  const STATE_EDGE = {
    held: "#56f5a8",
    contested: "#ffcf48",
    lost: "#ff5c4d",
    sealed: "#6cc4ff",
  };

  // Zones
  for (const z of spec.zones || []) {
    if (!Array.isArray(z.rect)) continue;
    const [x0, y0] = toPx([z.rect[0], z.rect[1]]);
    const [x1, y1] = toPx([z.rect[2], z.rect[3]]);
    const rw = x1 - x0;
    const rh = y1 - y0;
    ctx.fillStyle = STATE_FILL[z.state] || "rgba(140,175,205,0.08)";
    ctx.fillRect(x0, y0, rw, rh);
    ctx.strokeStyle = STATE_EDGE[z.state] || "#7ba7cc";
    ctx.lineWidth = Math.max(1.5, 2.4 * s);
    ctx.strokeRect(x0, y0, rw, rh);
    if (z.label) {
      ctx.font = `700 ${Math.round(13 * s)}px ${MONO}`;
      ctx.fillStyle = STATE_EDGE[z.state] || th.text;
      ctx.textAlign = "center";
      ctx.fillText(z.label.toUpperCase(), (x0 + x1) * 0.5, y0 + 18 * s);
    }
  }

  // Internal walls
  ctx.strokeStyle = spec.theme === "casefile" ? "#141414" : "#d9ecff";
  ctx.lineWidth = Math.max(2, 3 * s);
  for (const wl of spec.walls || []) {
    const [ax, ay] = toPx([wl[0], wl[1]]);
    const [bx, by] = toPx([wl[2], wl[3]]);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }

  // Doors
  for (const d of spec.doors || []) {
    if (!Array.isArray(d.at)) continue;
    const [dx, dy] = toPx(d.at);
    const col = d.state === "open" || d.state === "broken" ? "#ff5c4d" : d.state === "barricaded" ? "#ffcf48" : "#56f5a8";
    const len = 14 * s;
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(2, 3.5 * s);
    ctx.beginPath();
    if (d.dir === "v") {
      ctx.moveTo(dx, dy - len);
      ctx.lineTo(dx, dy + len);
    } else {
      ctx.moveTo(dx - len, dy);
      ctx.lineTo(dx + len, dy);
    }
    ctx.stroke();
    if (d.label) {
      ctx.font = `600 ${Math.round(11 * s)}px ${MONO}`;
      ctx.fillStyle = col;
      ctx.textAlign = "center";
      ctx.fillText(d.label, dx, dy - 12 * s);
    }
    ctx.restore();
  }

  // Marks / furniture
  for (const m of spec.marks || []) {
    if (!Array.isArray(m.at)) continue;
    const [mx, my] = toPx(m.at);
    ctx.fillStyle = m.highlight ? th.accent : "#2f5370";
    ctx.strokeStyle = th.text;
    ctx.lineWidth = 1.2 * s;
    ctx.fillRect(mx - 6 * s, my - 4 * s, 12 * s, 8 * s);
    ctx.strokeRect(mx - 6 * s, my - 4 * s, 12 * s, 8 * s);
    if (m.label) {
      ctx.font = `600 ${Math.round(11 * s)}px ${MONO}`;
      ctx.fillStyle = th.muted;
      ctx.textAlign = "center";
      ctx.fillText(m.label, mx, my + 17 * s);
    }
  }

  // Animated tactical arrows
  for (let i = 0; i < (spec.arrows || []).length; i++) {
    const ar = spec.arrows[i];
    if (!Array.isArray(ar.from) || !Array.isArray(ar.to)) continue;
    const k = clamp((dt - (ar.t0 ?? i * 0.45)) / 0.7, 0, 1);
    if (k <= 0) continue;
    const [ax, ay] = toPx(ar.from);
    const [bx0, by0] = toPx(ar.to);
    const bx = ax + (bx0 - ax) * k;
    const by = ay + (by0 - ay) * k;
    const col = tone(ar.color, th.accent);
    ctx.save();
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = Math.max(2, 3 * s);
    ctx.setLineDash([7 * s, 5 * s]);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.setLineDash([]);
    const ang = Math.atan2(by - ay, bx - ax);
    const hs = 9 * s;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - Math.cos(ang - 0.45) * hs, by - Math.sin(ang - 0.45) * hs);
    ctx.lineTo(bx - Math.cos(ang + 0.45) * hs, by - Math.sin(ang + 0.45) * hs);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Actors / threats
  for (const a of spec.actors || []) {
    const uv = a.path ? sampleNormPath(a.path, t, spec.t0 ?? 0, 0.05) : a.at;
    if (!Array.isArray(uv)) continue;
    const [ax, ay] = toPx(uv);
    const col = a.zombie ? "#ff5c4d" : tone(a.color, "#56f5a8");
    ctx.beginPath();
    ctx.arc(ax, ay, 5.5 * s, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = "#081018";
    ctx.lineWidth = 1.5 * s;
    ctx.stroke();
    if (a.label) {
      ctx.font = `700 ${Math.round(11 * s)}px ${MONO}`;
      ctx.fillStyle = col;
      ctx.textAlign = "left";
      ctx.fillText(a.label, ax + 8 * s, ay + 4 * s);
    }
  }
  ctx.restore();
}

function drawCctvGrid(ctx, box, spec, t, dt, p, th, s) {
  const { x, y, w, h } = box;
  const feeds = spec.feeds && spec.feeds.length
    ? spec.feeds
    : [
        { id: "CAM-01", label: "BRIDGE", status: "alert" },
        { id: "CAM-02", label: "STREET E", status: "ok" },
        { id: "CAM-03", label: "VAN DOCK", status: "ok" },
        { id: "CAM-04", label: "GATE N", status: "ok" },
      ];
  const cols = spec.cols ?? (feeds.length <= 1 ? 1 : feeds.length <= 4 ? 2 : 3);
  const rows = Math.ceil(feeds.length / cols);
  const gap = 8 * s;
  const cw = (w - gap * (cols - 1)) / cols;
  const ch = (h - gap * (rows - 1)) / rows;
  const frameIdx = Math.floor(t * 30);

  for (let i = 0; i < feeds.length; i++) {
    const f = feeds[i];
    const colIdx = i % cols;
    const rowIdx = Math.floor(i / cols);
    const fx = x + colIdx * (cw + gap);
    const fy = y + rowIdx * (ch + gap);
    const lost = f.status === "lost" || (f.offAt != null && t >= f.offAt);
    const alert = !lost && (f.status === "alert" || (f.alertAt != null && t >= f.alertAt));

    ctx.save();
    roundRect(ctx, fx, fy, cw, ch, 4 * s);
    ctx.fillStyle = lost ? "#262b2f" : "#0b161d";
    ctx.fill();
    ctx.clip();

    if (lost) {
      // Deterministic static snow
      const rng = mulberry32(hash32(`${f.id || i}:${frameIdx}`));
      const strips = 18;
      for (let k = 0; k < strips; k++) {
        const sy = fy + rng() * ch;
        const sh = (2 + rng() * 6) * s;
        ctx.fillStyle = rng() > 0.5 ? "rgba(210,220,225,0.16)" : "rgba(18,22,26,0.35)";
        ctx.fillRect(fx, sy, cw, sh);
      }
      ctx.font = `700 ${Math.round(14 * s)}px ${MONO}`;
      ctx.fillStyle = "#b0bac0";
      ctx.textAlign = "center";
      ctx.fillText("NO SIGNAL", fx + cw * 0.5, fy + ch * 0.54);
    } else {
      // Stylized architectural corridor / street perspective
      ctx.strokeStyle = alert ? "rgba(255,92,77,0.36)" : "rgba(110,192,220,0.28)";
      ctx.lineWidth = Math.max(1, 1.3 * s);
      const vx = fx + cw * 0.5;
      const vy = fy + ch * 0.44;
      ctx.beginPath();
      ctx.moveTo(fx, fy + ch * 0.15);
      ctx.lineTo(vx, vy);
      ctx.lineTo(fx + cw, fy + ch * 0.15);
      ctx.moveTo(fx, fy + ch * 0.92);
      ctx.lineTo(vx, vy);
      ctx.lineTo(fx + cw, fy + ch * 0.92);
      ctx.stroke();

      // Moving silhouette dots in feed
      const nBlips = f.blips ?? (alert ? 4 : 2);
      const rng = mulberry32(hash32(`blip:${f.id || i}`));
      for (let b = 0; b < nBlips; b++) {
        const bx0 = 0.2 + rng() * 0.6;
        const spd = (0.04 + rng() * 0.05) * (b % 2 ? 1 : -1);
        const bx = fx + cw * clamp((bx0 + t * spd) % 0.8 + 0.1, 0.12, 0.88);
        const by = fy + ch * (0.48 + (b % 3) * 0.12);
        ctx.fillStyle = alert ? "#ff5c4d" : "#7ee6b8";
        ctx.beginPath();
        ctx.arc(bx, by, 4 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      // Scanlines
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      for (let sy = fy; sy < fy + ch; sy += 4 * s) {
        ctx.fillRect(fx, sy, cw, 1.3 * s);
      }
    }

    // Header bar
    ctx.fillStyle = "rgba(8,14,18,0.72)";
    ctx.fillRect(fx, fy, cw, 22 * s);
    ctx.font = `700 ${Math.round(11 * s)}px ${MONO}`;
    ctx.textAlign = "left";
    ctx.fillStyle = lost ? "#ff8a7d" : alert ? "#ffcf48" : "#9bd4e6";
    ctx.fillText(`${f.id || `CAM-${i + 1}`} ${f.label || ""}`.trim(), fx + 6 * s, fy + 15 * s);

    if (!lost) {
      const blink = Math.sin(t * 5) > 0;
      ctx.fillStyle = alert ? "#ff5c4d" : "#56f5a8";
      if (blink) {
        ctx.beginPath();
        ctx.arc(fx + cw - 12 * s, fy + 11 * s, 3.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    roundRect(ctx, fx, fy, cw, ch, 4 * s);
    ctx.strokeStyle = lost ? "#454e54" : alert && Math.sin(t * 7) > -0.3 ? "#ff5c4d" : "#2e485c";
    ctx.lineWidth = Math.max(1.2, (alert ? 2.5 : 1.5) * s);
    ctx.stroke();
  }
}

function drawRadar(ctx, box, spec, t, dt, p, th, s) {
  const { x, y, w, h } = box;
  const hasLeg = (spec.groups || []).length > 0;
  const cx = x + w * 0.5;
  const cy = y + (h - (hasLeg ? 28 * s : 0)) * 0.5;
  const R = Math.min(w * 0.42, (h - (hasLeg ? 32 * s : 12 * s)) * 0.44);

  // Static rings
  ctx.save();
  ctx.setLineDash([5 * s, 5 * s]);
  ctx.strokeStyle = "#31495c";
  ctx.lineWidth = 1.2 * s;
  for (const f of [0.35, 0.68, 1]) {
    ctx.beginPath();
    ctx.arc(cx, cy, R * f, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Sweep line
  const swAng = t * 1.4;
  ctx.save();
  ctx.strokeStyle = th.accent;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(swAng) * R, cy + Math.sin(swAng) * R);
  ctx.stroke();
  ctx.restore();

  // Pulse rings
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.55 + i / 3) % 1;
    ctx.save();
    ctx.strokeStyle = th.accent;
    ctx.globalAlpha = (1 - u) * 0.72;
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.arc(cx, cy, 10 * s + u * R * 0.96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Center
  ctx.fillStyle = th.accent;
  ctx.strokeStyle = "#0a0e12";
  ctx.lineWidth = 2 * s;
  ctx.fillRect(cx - 9 * s, cy - 9 * s, 18 * s, 18 * s);
  ctx.strokeRect(cx - 9 * s, cy - 9 * s, 18 * s, 18 * s);
  if (spec.center) {
    ctx.font = `700 ${Math.round(15 * s)}px ${MONO}`;
    ctx.fillStyle = th.accent;
    ctx.textAlign = "left";
    ctx.fillText(spec.center, cx + 15 * s, cy + 5 * s);
  }

  const cols = ["#ff5c4d", "#56f5a8", "#6cc4ff", "#ffcf48"];
  const gps = (spec.groups || []).slice(0, 4);
  gps.forEach((gp, k) => {
    const col = tone(gp.color, cols[k % 4]);
    const n = Math.min(40, gp.n ?? 12);
    const active = dt >= (gp.at ?? 0);
    if (active) {
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2 + k * 0.7;
        const r0 = 0.7 + ((i * 37) % 29) / 100;
        const sp = 0.12 + (i % 4) * 0.035;
        const u = ((dt - (gp.at ?? 0)) * sp) % 0.8;
        const rr = gp.dir === "out"
          ? R * (0.12 + u)
          : gp.dir === "orbit"
            ? R * r0 * 0.8
            : Math.max(16 * s, R * r0 * (1 - u * 0.75));
        const ang = a0 + (gp.dir === "orbit" ? (dt - (gp.at ?? 0)) * 0.6 : 0);
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * Math.min(R, rr), cy + Math.sin(ang) * Math.min(R, rr), 4.5 * s, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.strokeStyle = "#0a0e12";
        ctx.lineWidth = 1 * s;
        ctx.stroke();
      }
    }
    const lx = x + k * (w / Math.max(1, gps.length));
    const ly = y + h - 8 * s;
    ctx.save();
    ctx.globalAlpha = active ? 1 : 0.3;
    ctx.beginPath();
    ctx.arc(lx + 6 * s, ly - 5 * s, 5 * s, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.font = `700 ${Math.round(13 * s)}px ${MONO}`;
    ctx.fillStyle = col;
    ctx.textAlign = "left";
    ctx.fillText(gp.label || "", lx + 16 * s, ly);
    ctx.restore();
  });
}

function drawBars(ctx, box, spec, t, dt, p, th, s) {
  const { x, y, w, h } = box;
  const B = spec.bars || [];
  const markVal = spec.mark && Number.isFinite(+spec.mark.value) ? +spec.mark.value : null;
  const max = spec.max ?? Math.max(1e-6, ...B.map((b) => +b.value || 0), markVal ?? 0);
  const top = y + (markVal != null ? 20 * s : 6 * s);
  const rowH = Math.min(60 * s, (h - (markVal != null ? 20 * s : 6 * s)) / Math.max(1, B.length));
  const A = spec.anim ?? 2.0;

  B.forEach((b, i) => {
    const ry = top + i * rowH;
    const u = smooth((dt / A) * B.length - i * 0.75);
    const val = +b.value || 0;
    const col = tone(b.color, th.accent);

    ctx.font = `600 ${Math.round(17 * s)}px ${SANS}`;
    ctx.fillStyle = th.text;
    ctx.textAlign = "left";
    ctx.fillText(fitText(ctx, b.label, w * 0.68), x, ry + 16 * s);

    if (u > 0.02) {
      ctx.font = `700 ${Math.round(17 * s)}px ${MONO}`;
      ctx.fillStyle = col;
      ctx.textAlign = "right";
      ctx.fillText(fmtVal(val * u, spec.unit), x + w, ry + 16 * s);
    }

    roundRect(ctx, x, ry + 23 * s, w, 20 * s, 4 * s);
    ctx.fillStyle = th.panelBg;
    ctx.fill();

    const fillW = w * Math.min(1, val / max) * u;
    if (fillW > 1) {
      roundRect(ctx, x, ry + 23 * s, fillW, 20 * s, 4 * s);
      ctx.fillStyle = col;
      ctx.fill();
    }
  });

  if (markVal != null) {
    const mx = x + w * Math.min(1, markVal / max);
    ctx.save();
    ctx.setLineDash([7 * s, 5 * s]);
    ctx.strokeStyle = "#ff5c4d";
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(mx, top - 4 * s);
    ctx.lineTo(mx, top + B.length * rowH - 8 * s);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `700 ${Math.round(14 * s)}px ${MONO}`;
    ctx.fillStyle = "#ff8a7d";
    ctx.textAlign = mx > x + w * 0.75 ? "right" : "center";
    ctx.fillText(spec.mark.label || "", mx, top - 8 * s);
    ctx.restore();
  }
}

function drawTrend(ctx, box, spec, t, dt, p, th, s) {
  const { x, y, w, h } = box;
  const P = (spec.points || [])
    .map((pt, i) => (Array.isArray(pt) ? { label: pt[0], v: +pt[1] } : { label: (spec.labels || [])[i], v: +pt }))
    .filter((pt) => Number.isFinite(pt.v));
  if (!P.length) return;
  const lim = spec.limit && Number.isFinite(+spec.limit.value) ? +spec.limit.value : null;
  const vs = P.map((pt) => pt.v).concat(lim != null ? [lim] : []);
  const lo = Math.min(0, ...vs);
  const hi = Math.max(1e-6, ...vs) * 1.08;
  const gx = x + 8 * s;
  const gy = y + 26 * s;
  const gw = w - 16 * s;
  const gh = h - 56 * s;
  const pts = P.map((pt, i) => [
    gx + (P.length > 1 ? (i / (P.length - 1)) * gw : 0),
    gy + gh * (1 - (pt.v - lo) / (hi - lo || 1)),
    pt.v,
  ]);

  ctx.strokeStyle = "#5a7185";
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(gx, gy + gh);
  ctx.lineTo(gx + gw, gy + gh);
  ctx.stroke();

  let limY = null;
  if (lim != null) {
    limY = gy + gh * (1 - (lim - lo) / (hi - lo || 1));
    ctx.save();
    ctx.setLineDash([8 * s, 6 * s]);
    ctx.strokeStyle = "#ff5c4d";
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(gx, limY);
    ctx.lineTo(gx + gw, limY);
    ctx.stroke();
    ctx.font = `700 ${Math.round(14 * s)}px ${MONO}`;
    ctx.fillStyle = "#ff8a7d";
    ctx.textAlign = "left";
    ctx.fillText(spec.limit.label || "", gx + 4 * s, limY - 7 * s);
    ctx.restore();
  }

  const fromLab = spec.from ?? P[0]?.label;
  const toLab = spec.to ?? P[P.length - 1]?.label;
  ctx.font = `600 ${Math.round(14 * s)}px ${MONO}`;
  ctx.fillStyle = th.muted;
  if (fromLab != null) {
    ctx.textAlign = "left";
    ctx.fillText(String(fromLab), gx, gy + gh + 22 * s);
  }
  if (toLab != null) {
    ctx.textAlign = "right";
    ctx.fillText(String(toLab), gx + gw, gy + gh + 22 * s);
  }

  const k = p * (pts.length - 1);
  const idx = Math.floor(k);
  const frac = k - idx;
  const a = pts[idx];
  const b = pts[Math.min(pts.length - 1, idx + 1)];
  const hx = a[0] + (b[0] - a[0]) * frac;
  const hy = a[1] + (b[1] - a[1]) * frac;
  const hv = a[2] + (b[2] - a[2]) * frac;
  const over = limY != null && hy <= limY + 0.5;
  const col = over ? "#ff5c4d" : th.accent;

  ctx.strokeStyle = col;
  ctx.lineWidth = 3.8 * s;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i <= idx; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.lineTo(hx, hy);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(hx, hy, 6.5 * s, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = th.bg;
  ctx.lineWidth = 2 * s;
  ctx.stroke();

  ctx.font = `700 ${Math.round(22 * s)}px ${MONO}`;
  ctx.fillStyle = col;
  ctx.textAlign = "right";
  ctx.fillText(fmtVal(hv, spec.unit), x + w - 4 * s, y + 18 * s);
}

function drawCompare(ctx, box, spec, t, dt, p, th, s) {
  const { x, y, w, h } = box;
  const hw = (w - 16 * s) * 0.5;
  const ra = spec.rightAt ?? 0.6;
  const sides = [
    { data: spec.left || {}, sx: x, op: smooth(dt / 0.35), isPick: spec.pick === "left", isLose: spec.pick === "right", defCol: "#ff5c4d" },
    { data: spec.right || {}, sx: x + hw + 16 * s, op: smooth((dt - ra) / 0.4), isPick: spec.pick === "right", isLose: spec.pick === "left", defCol: "#ffcf48" },
  ];
  const pickU = spec.pick ? smooth((dt - (spec.pickAt ?? ra + 1.2)) / 0.4) : 0;

  for (const side of sides) {
    const c = tone(side.data.tone, side.defCol);
    ctx.save();
    ctx.globalAlpha = side.op * (side.isLose ? 1 - 0.6 * pickU : 1);
    roundRect(ctx, side.sx, y, hw, h, 7 * s);
    ctx.fillStyle = th.panelBg;
    ctx.fill();
    ctx.strokeStyle = c;
    ctx.lineWidth = (2.2 + (side.isPick ? 3 * pickU : 0)) * s;
    ctx.stroke();

    ctx.font = `700 ${Math.round(19 * s)}px ${MONO}`;
    ctx.fillStyle = c;
    ctx.textAlign = "left";
    ctx.fillText(fitText(ctx, side.data.title || "", hw - 24 * s), side.sx + 12 * s, y + 32 * s);

    (side.data.lines || []).slice(0, 6).forEach((ln, i) => {
      ctx.font = `${i === 0 ? 700 : 500} ${Math.round((i === 0 ? 17 : 16) * s)}px ${SANS}`;
      ctx.fillStyle = i === 0 ? th.text : th.muted;
      ctx.fillText(fitText(ctx, `• ${ln}`, hw - 24 * s), side.sx + 12 * s, y + (68 + i * 34) * s);
    });
    ctx.restore();
  }
}

function drawProgress(ctx, box, spec, t, dt, p, th, s) {
  const { x, y, w } = box;
  ctx.font = `700 ${Math.round(30 * s)}px ${MONO}`;
  ctx.fillStyle = th.accent;
  ctx.textAlign = "left";
  ctx.fillText(fitText(ctx, spec.headline || "", w), x, y + 36 * s);

  if (spec.sub) {
    ctx.font = `600 ${Math.round(18 * s)}px ${MONO}`;
    ctx.fillStyle = th.text;
    ctx.fillText(fitText(ctx, spec.sub, w), x, y + 68 * s);
  }
  const by = y + (spec.sub ? 90 : 62) * s;
  const bh = 32 * s;
  roundRect(ctx, x, by, w, bh, 5 * s);
  ctx.fillStyle = th.panelBg;
  ctx.fill();
  ctx.strokeStyle = "#476075";
  ctx.lineWidth = 1.6 * s;
  ctx.stroke();

  const a = spec.from ?? 0.1;
  const b = spec.value ?? 1;
  const fw = (w - 6 * s) * clamp(a + (b - a) * p, 0, 1);
  if (fw > 1) {
    roundRect(ctx, x + 3 * s, by + 3 * s, fw, bh - 6 * s, 4 * s);
    ctx.fillStyle = th.accent;
    ctx.fill();
  }
  const nt = spec.ticks | 0;
  ctx.strokeStyle = th.bg;
  ctx.lineWidth = 2 * s;
  for (let i = 1; i < nt; i++) {
    const tx = x + (w * i) / nt;
    ctx.beginPath();
    ctx.moveTo(tx, by);
    ctx.lineTo(tx, by + bh);
    ctx.stroke();
  }
  if (spec.labels) {
    ctx.font = `600 ${Math.round(15 * s)}px ${MONO}`;
    ctx.fillStyle = th.muted;
    ctx.textAlign = "left";
    ctx.fillText(spec.labels[0] ?? "", x, by + bh + 24 * s);
    ctx.textAlign = "right";
    ctx.fillText(spec.labels[1] ?? "", x + w, by + bh + 24 * s);
  }
}

function drawChecklist(ctx, box, spec, t, dt, p, th, s) {
  const { x, y, w, h } = box;
  const items = spec.items || [];
  const A = spec.anim ?? 2.2;
  const stepH = Math.min(50 * s, h / Math.max(1, items.length));

  items.forEach((it, i) => {
    const ta = it.at ?? (i * A) / Math.max(1, items.length);
    const u = smooth((dt - ta) / 0.3);
    if (u <= 0.01) return;
    const iy = y + i * stepH;
    const c = it.state === "done" ? "#56f5a8" : it.state === "fail" ? "#ff5c4d" : "#9fb3c4";

    ctx.save();
    ctx.globalAlpha = u;
    roundRect(ctx, x, iy, 28 * s, 28 * s, 5 * s);
    ctx.fillStyle = th.panelBg;
    ctx.fill();
    ctx.strokeStyle = c;
    ctx.lineWidth = 2.2 * s;
    ctx.stroke();

    const mkU = smooth((dt - ta - 0.32) / 0.25);
    if (mkU > 0.01 && (it.state === "done" || it.state === "fail")) {
      ctx.strokeStyle = c;
      ctx.lineWidth = 3.4 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (it.state === "done") {
        ctx.moveTo(x + 7 * s, iy + 14 * s);
        ctx.lineTo(x + 12 * s, iy + 20 * s);
        ctx.lineTo(x + 22 * s, iy + 8 * s);
      } else {
        ctx.moveTo(x + 7 * s, iy + 7 * s);
        ctx.lineTo(x + 21 * s, iy + 21 * s);
        ctx.moveTo(x + 21 * s, iy + 7 * s);
        ctx.lineTo(x + 7 * s, iy + 21 * s);
      }
      ctx.stroke();
    }

    ctx.font = `${it.state === "todo" ? 500 : 700} ${Math.round(18 * s)}px ${SANS}`;
    ctx.fillStyle = it.state === "fail" ? "#ffb3aa" : th.text;
    ctx.textAlign = "left";
    ctx.fillText(fitText(ctx, it.text || "", w - 42 * s), x + 40 * s, iy + 20 * s);
    ctx.restore();
  });
}

function drawTerminal(ctx, box, spec, t, dt, p, th, s) {
  const { x, y, w, h } = box;
  ctx.save();
  roundRect(ctx, x, y, w, h, 6 * s);
  ctx.fillStyle = "#081118";
  ctx.fill();
  ctx.strokeStyle = "#224259";
  ctx.lineWidth = 1.5 * s;
  ctx.stroke();
  ctx.clip();

  const lines = spec.lines || ["DISPATCH NET ONLINE", "TRACKING ACTIVE UNITS..."];
  const lineH = Math.min(28 * s, (h - 46 * s) / Math.max(1, lines.length));
  const A = spec.anim ?? 2.4;
  lines.forEach((ln, i) => {
    const obj = typeof ln === "string" ? { text: ln } : ln;
    const atT = obj.at ?? (i * A) / Math.max(1, lines.length);
    if (dt < atT) return;
    const chars = Math.max(1, Math.floor((dt - atT) * 42));
    const shown = String(obj.text || "").slice(0, chars);
    ctx.font = `700 ${Math.round(15 * s)}px ${MONO}`;
    ctx.fillStyle = tone(obj.tone, obj.alert ? "#ff5c4d" : "#78d8ff");
    ctx.textAlign = "left";
    ctx.fillText(fitText(ctx, `> ${shown}`, w - 24 * s), x + 12 * s, y + 26 * s + i * lineH);
  });

  // Deterministic live signal bar at bottom
  const barY = y + h - 22 * s;
  const nBars = 24;
  const bw = (w - 24 * s) / nBars;
  for (let i = 0; i < nBars; i++) {
    const amp = 0.25 + 0.75 * Math.abs(Math.sin(t * 6.5 + i * 0.72) * Math.cos(t * 2.3 + i * 0.31));
    const bh = 12 * s * amp;
    ctx.fillStyle = th.accent;
    ctx.fillRect(x + 12 * s + i * bw, barY + (12 * s - bh), Math.max(2, bw - 3 * s), bh);
  }
  ctx.restore();
}

const MODE_DRAW = {
  route: drawRoute,
  floorplan: drawFloorplan,
  cctv_grid: drawCctvGrid,
  radar: drawRadar,
  bars: drawBars,
  trend: drawTrend,
  compare: drawCompare,
  progress: drawProgress,
  checklist: drawChecklist,
  terminal: drawTerminal,
};

/**
 * Draw a single % SHOW card / screen onto a Canvas 2D context at coordinates `(0, 0) .. (w, h)`.
 * Deterministic pure function of `(spec, t)`.
 */
export function drawShowPanel(ctx, w, h, spec, t, { frameChrome = true } = {}) {
  spec = trackerFrame(spec, t);
  const mode = spec.mode || "route";
  const th = getTheme(spec);
  const s = Math.max(0.45, Math.min(w / 640, h / 400));
  const t0 = spec.t0 ?? spec.at ?? 0;
  const dt = Math.max(0, t - t0);
  const anim = Math.max(0.25, spec.anim ?? 2.4);
  const p = smooth(dt / anim);

  ctx.save();
  // Card backing
  roundRect(ctx, 0, 0, w, h, frameChrome ? th.cardRadius * s : 0);
  ctx.fillStyle = th.bg;
  ctx.fill();
  if (frameChrome) {
    ctx.strokeStyle = th.border;
    ctx.lineWidth = Math.max(1.5, 2.6 * s);
    ctx.stroke();
  }

  // Header strip
  const hdrH = Math.round(46 * s);
  ctx.save();
  roundRect(ctx, 0, 0, w, hdrH, frameChrome ? th.cardRadius * s : 0);
  ctx.clip();
  ctx.fillStyle = th.headerBg;
  ctx.fillRect(0, 0, w, hdrH);
  ctx.restore();

  ctx.strokeStyle = th.accent;
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.beginPath();
  ctx.moveTo(0, hdrH);
  ctx.lineTo(w, hdrH);
  ctx.stroke();

  // Pulsing status dot
  ctx.save();
  ctx.globalAlpha = Math.sin(t * 7) > -0.2 ? 1 : 0.3;
  ctx.beginPath();
  ctx.arc(22 * s, hdrH * 0.5, 5.5 * s, 0, Math.PI * 2);
  ctx.fillStyle = th.accent;
  ctx.fill();
  ctx.restore();

  ctx.font = `700 ${Math.round(19 * s)}px ${MONO}`;
  ctx.fillStyle = th.text;
  ctx.textAlign = "left";
  const titleStr = String(spec.title || "TACTICAL BRIEF").toUpperCase();
  ctx.fillText(fitText(ctx, titleStr, w - 58 * s), 38 * s, hdrH * 0.64);

  // Content box
  const footH = spec.footer ? Math.round(36 * s) : Math.round(14 * s);
  const padX = Math.round(18 * s);
  const topY = hdrH + Math.round(12 * s);
  const contentBox = {
    x: padX,
    y: topY,
    w: Math.max(20, w - padX * 2),
    h: Math.max(20, h - topY - footH),
  };

  const fn = MODE_DRAW[mode] || drawRoute;
  fn(ctx, contentBox, spec, t, dt, p, th, s);

  if (spec.footer) {
    ctx.font = `700 ${Math.round(16 * s)}px ${MONO}`;
    ctx.fillStyle = th.accent;
    ctx.textAlign = "left";
    ctx.fillText(fitText(ctx, String(spec.footer).toUpperCase(), w - padX * 2), padX, h - 13 * s);
  }
  ctx.restore();
}
