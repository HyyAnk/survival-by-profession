import { performanceFace } from "./face-performance.js";

// Measurements in rig3's 512 px face canvas. The eyes stay registered to the lenses.
// The two brow heights run outer → inner. Arch lifts the centre, tilt lifts one side.
const living = {
  calm:      { brow: [66, 66], mouth: "plain" },
  blink:     { brow: [66, 66], eyes: "closed", mouth: "plain" },
  focused:   { brow: [72, 50], arch: 7, tilt: 3, eyes: "intent", mouth: "pressed" },
  infected:  { brow: [42, 70], arch: 4, tilt: 7, eyes: "narrow", mouth: "frown" },
  grim:      { brow: [64, 40], arch: 5, tilt: -4, eyes: "narrow", mouth: "frown" },
  shout:     { brow: [83, 39], arch: 9, eyes: "intent", mouth: "shout" },
  panic:     { brow: [65, 99], arch: 18, tilt: 6, eyes: "fright", mouth: "gasp" },
  surprised: { brow: [88, 91], arch: 26, eyes: "wide", mouth: "round" },
  sad:       { brow: [49, 84], arch: 9, tilt: -3, eyes: "low", mouth: "frown" },
  happy:     { brow: [69, 73], arch: 18, eyes: "happy", mouth: "smile" },
};

function drawEye({ eyes, brow, arch = 0, tilt = 0 }, { ctx, side, cx, cy, stroke, ell, lidCut, ink }) {
  const outer = cy - brow[0] - side * tilt;
  const inner = cy - brow[1] - side * tilt;
  if (eyes === "closed") {
    stroke(cx - 26, cy + 2, cx + 26, cy + 2, 12, ink, cx, cy + 14);
  } else if (eyes === "happy") {
    stroke(cx - 29, cy + 8, cx + 29, cy + 8, 14, ink, cx, cy - 31);
  } else if (eyes === "fright" || eyes === "wide") {
    const panic = eyes === "fright";
    const x = cx - side * (panic ? 5 : 2);
    ell(ctx, cx, cy - 4, 31, panic ? 39 : 41, "#fbfaf6", 8);
    ell(ctx, x, cy - 2, panic ? 14 : 18, panic ? 17 : 22, ink);
    ell(ctx, x + 5, cy - 10, 5, 5, "#fff");
  } else {
    const y = cy + (eyes === "low" ? 8 : 0);
    const narrow = eyes === "narrow";
    ell(ctx, cx, y, 25, narrow ? 33 : 37, ink);
    ell(ctx, cx + 8, y - (narrow ? 9 : 15), 7, 8, "#fff");
    if (narrow || eyes === "intent") lidCut(ctx, cx, side, outer + 29, inner + 29);
  }
  stroke(cx + side * 44, outer, cx - side * 40, inner, 23, ink,
    arch ? cx : null, (outer + inner) / 2 - arch);
}

// Lip corners retain their expression throughout a syllable. Each speech level
// changes the jaw more than the width, keeping the upper lip anchored.
const shapes = {
  plain:   { width: 1, height: 1, corner: 0 },
  pressed: { width: 1.06, height: 0.86, corner: 2 },
  frown:   { width: 1.1, height: 0.94, corner: 9 },
  shout:   { width: 1.3, height: 1.4, corner: 7, rest: [49, 77] },
  gasp:    { width: 0.9, height: 1.2, corner: 5, rest: [25, 44] },
  round:   { width: 0.76, height: 1.13, corner: 1, rest: [19, 36] },
  smile:   { width: 1.35, height: 0.86, corner: -8, rest: [46, 48] },
};

function drawMouth(shape, level, { ctx, cy, stroke, ink }) {
  const { width, height, corner, rest } = shapes[shape];
  if (!level && !rest) {
    if (shape === "frown") stroke(218, cy + 10, 294, cy + 10, 13, ink, 256, cy - 19);
    else stroke(224, cy, 288, cy + 2, 12, ink);
    return;
  }
  const w = level ? [0, 24, 32, 37][level] * width : rest[0];
  const h = level ? [0, 13, 28, 43][level] * height : rest[1];
  const top = cy - h * 0.3;
  const edge = top + h * 0.24 + corner;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(256 - w, edge);
    ctx.quadraticCurveTo(256, 2 * top - edge, 256 + w, edge);
    ctx.quadraticCurveTo(256 + w * 0.94, top + h, 256, top + h);
    ctx.quadraticCurveTo(256 - w * 0.94, top + h, 256 - w, edge);
    ctx.closePath();
  };
  path();
  ctx.fillStyle = "#361815";
  ctx.fill();
  if (level > 1 || (!level && (shape === "smile" || shape === "shout"))) {
    ctx.save();
    ctx.clip();
    // One slim tooth plane follows the curve. The tongue remains below it.
    ctx.beginPath();
    ctx.moveTo(256 - w, edge);
    ctx.quadraticCurveTo(256, 2 * top - edge, 256 + w, edge);
    ctx.quadraticCurveTo(256, 2 * top - edge + h * 0.56, 256 - w, edge);
    ctx.fillStyle = "#f5eee4";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(256, top + h, w * 0.65, h * 0.3, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#a45149";
    ctx.fill();
    ctx.restore();
    path();
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 8;
  ctx.stroke();
}

// Lookups run on every setExpr, drawing only on a face texture cache miss.
const faces = new Map(Object.entries(living).map(([name, profile]) => {
  const eye = (tools) => drawEye(profile, tools);
  return [name, [0, 1, 2, 3].map((level) => {
    if (!level && profile.mouth === "plain") return null;
    return { drawEye: eye, drawMouth: (tools) => drawMouth(profile.mouth, level, tools) };
  })];
}));
const dead = new Map([
  ["dead_idle", { eyeScale: 0.78, jawWidth: 40, jawHeight: 30, brow: [31, 28], lid: [0.42, 0.32] }],
  ["dead_alert", { eyeScale: 1.25, jawWidth: 43, jawHeight: 13, brow: [61, 47], lid: [1.2, 0.85] }],
  ["dead_chase", { eyeScale: 0.95, jawWidth: 59, jawHeight: 58, brow: [57, 15], lid: [1.3, 0.1] }],
  ["bite_open", { eyeScale: 1.18, jawWidth: 66 }],
  ["bite", { eyeScale: 0.97, jawWidth: 63 }],
  ["bite_snap", { eyeScale: 0.73, jawWidth: 56 }],
]);

/** Null reuses the existing texture, including the dead's closed eyes and dark glow map. */
export function filmExpression(expr, isZombie, level) {
  if (isZombie) return dead.get(expr) ?? null;
  return faces.has(expr) ? faces.get(expr)[level] : performanceFace(expr, level);
}
