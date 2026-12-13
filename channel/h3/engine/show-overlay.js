/**
 * H3 2D Motion-Graphics / % SHOW HUD Overlay Manager.
 *
 * Renders `scene.overlays.shows` (and `scene.shows`) onto a 1920x1080 transparent Canvas 2D
 * layered over the WebGL canvas in HyperFrames (`build.mjs` and `episode.mjs`).
 * Purely deterministic function of `t` (seek-safe).
 */
import { drawShowPanel } from "./show-draw.js";

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (u) => {
  const k = clamp01(u);
  return k * k * (3 - 2 * k);
};

function resolvePlacement(sp) {
  const layout = sp.layout || "card";
  const sc = sp.scale ?? 1;
  let x = sp.x;
  let y = sp.y;
  let w = sp.w;
  let h = sp.h;

  if (layout === "full" || layout === "cutaway") {
    w = w ?? 1640;
    h = h ?? 860;
    x = x ?? Math.round((1920 - w * sc) * 0.5);
    y = y ?? 126;
    return { layout, x, y, w, h, sc, backdrop: sp.backdrop ?? 0.82 };
  }
  if (layout === "split" || layout === "split_right") {
    w = w ?? 860;
    h = h ?? 952;
    x = x ?? 1004;
    y = y ?? 64;
    return { layout, x, y, w, h, sc, backdrop: sp.backdrop ?? 0 };
  }
  if (layout === "split_left") {
    w = w ?? 860;
    h = h ?? 880;
    x = x ?? 56;
    y = y ?? 136;
    return { layout, x, y, w, h, sc, backdrop: sp.backdrop ?? 0 };
  }
  if (layout === "pip") {
    w = w ?? 540;
    h = h ?? 390;
    x = x ?? 1324;
    y = y ?? 626;
    return { layout, x, y, w, h, sc, backdrop: 0 };
  }
  // "card" | "left" | "right"
  w = w ?? 740;
  h = h ?? 470;
  if (layout === "left") {
    x = x ?? 56;
    y = y ?? 136; // clear below sitbar
  } else {
    x = x ?? Math.round(1920 - 56 - w * sc);
    y = y ?? 64;
  }
  return { layout, x, y, w, h, sc, backdrop: 0 };
}

/**
 * Update the 1920x1080 HUD overlay canvas at time `t`.
 * @param {HTMLCanvasElement} canvas
 * @param {Array<object>} shows
 * @param {number} t
 */
export function updateShowOverlays(canvas, shows, t) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const list = Array.isArray(shows) ? shows : [];
  const active = [];
  for (const sp of list) {
    if (!sp) continue;
    const t0 = sp.t0 ?? sp.at ?? 0;
    const t1 = sp.t1 ?? sp.until ?? Infinity;
    if (t >= t0 && t <= t1) active.push({ sp, t0, t1 });
  }

  if (!active.length) {
    if (canvas._h3ShowDirty) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas._h3ShowDirty = false;
    }
    return;
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  canvas._h3ShowDirty = true;

  for (const { sp, t0, t1 } of active) {
    const fi = smooth((t - t0) / 0.35);
    const fo = Number.isFinite(t1) ? 1 - smooth((t - (t1 - 0.3)) / 0.3) : 1;
    const op = clamp01(Math.min(fi, fo));
    if (op <= 0.005) continue;

    const pl = resolvePlacement(sp);
    if (pl.backdrop > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(8, 13, 18, ${(pl.backdrop * op).toFixed(3)})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }

    const slideY = (1 - fi) * 22;
    ctx.save();
    ctx.globalAlpha = op;
    ctx.translate(pl.x, pl.y + slideY);
    ctx.scale(pl.sc, pl.sc);

    // Crisp drop shadow behind panel
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
    ctx.fillRect(10, 12, pl.w, pl.h);
    ctx.restore();

    drawShowPanel(ctx, pl.w, pl.h, sp, t, { frameChrome: true });
    ctx.restore();
  }
}
