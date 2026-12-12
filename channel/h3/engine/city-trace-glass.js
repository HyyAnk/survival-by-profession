// A transparent pane overlay. All fracture stages use the same fan of glass facets.
import { hash32, mulberry32 } from "../../atlas/kit/kit.mjs";

const W = 512;
const between = ([x, y], [u, v], t) => [x + (u - x) * t, y + (v - y) * t];

function path(ctx, points, close = false) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
  if (close) ctx.closePath();
}

function sediment(ctx, rnd) {
  const film = ctx.createLinearGradient(0, 0, 0, W);
  film.addColorStop(0, "rgba(40,50,50,0.33)");
  film.addColorStop(0.19, "rgba(56,65,60,0)");
  film.addColorStop(0.68, "rgba(80,69,49,0)");
  film.addColorStop(1, "rgba(102,88,64,0.42)");
  ctx.fillStyle = film;
  ctx.fillRect(0, 0, W, W);
  for (let i = 0; i < 19; i++) {
    const x = W * rnd(), y = 24 + 250 * rnd() ** 2, w = 2 + 12 * rnd() ** 2;
    const run = ctx.createLinearGradient(x, 0, x, y);
    run.addColorStop(0, "rgba(41,45,36,0.19)");
    run.addColorStop(0.43, "rgba(66,65,47,0.08)");
    run.addColorStop(1, "rgba(93,94,71,0)");
    ctx.fillStyle = run;
    path(ctx, [[x, 0], [x + w, 0], [x + w * 0.4, y], [x - 2, y * 0.8]], true);
    ctx.fill();
  }
  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = rnd() < 0.36 ? "rgba(246,233,192,0.31)" : "rgba(51,49,35,0.28)";
    ctx.fillRect(W * rnd(), W - 128 * rnd() ** 3, 1 + 4 * rnd(), 1 + 2 * rnd());
  }
}

// A ray through every frame corner plus irregular edge points. Successive rings
// bend toward neighbouring rays without crossing, even when the centre is offset.
function fractures(rnd) {
  const centre = [138 + rnd() * 236, 153 + rnd() * 194];
  const corners = [[0, 0], [W, 0], [W, W], [0, W]];
  const rim = [];
  for (let i = 0; i < 4; i++) {
    const count = 4 + Math.floor(rnd() * 3);
    for (let j = 0; j < count; j++) {
      const t = j === 0 ? 0 : (j + (rnd() - 0.5) * 0.62) / count;
      rim.push(between(corners[i], corners[(i + 1) % 4], t));
    }
  }
  return rim.map((edge, i) => {
    const ray = [centre];
    for (const radius of [0.07, 0.19, 0.39, 0.61, 0.83, 1.02]) {
      const neighbour = rim[(i + (rnd() < 0.5 ? 1 : rim.length - 1)) % rim.length];
      const aim = between(edge, neighbour, rnd() * 0.34);
      ray.push(between(centre, aim, radius * (0.88 + rnd() * 0.21)));
    }
    return ray;
  });
}

function fissure(ctx, points, width) {
  path(ctx, points);
  ctx.strokeStyle = "rgba(19,36,42,0.85)";
  ctx.lineWidth = width * 2.1;
  ctx.stroke();
  path(ctx, points.map(([x, y]) => [x + 0.6 * width, y - 0.51 * width]));
  ctx.strokeStyle = "rgba(229,251,251,0.96)";
  ctx.lineWidth = width;
  ctx.stroke();
}

function cracks(ctx, rays, rnd) {
  rays.forEach((ray, i) => {
    const next = rays[(i + 1) % rays.length];
    const through = rnd() < 0.48;
    const end = through ? 7 : 2 + Math.floor(rnd() * 3);
    fissure(ctx, ray.slice(0, end), through ? 1.8 + rnd() * 1.6 : 1.3);
    if (end >= 4) {
      const j = 1 + Math.floor(rnd() * (end - 2));
      fissure(ctx, [ray[j], between(ray[j + 1], next[j], 0.44), next[j + 1]], 1.4);
    }
    for (let j = 1; j < end - 1 && j < 4; j++) {
      if (rnd() < 0.78 / j) fissure(ctx, [ray[j], next[j]], 1.1 + rnd());
    }
  });
}

function opening(ctx, rays, mode, rnd) {
  const hole = rays.map(ray => {
    const loss = rnd(), tip = rnd();
    const partial = loss < 0.26 ? 2 : loss < 0.69 ? 3 : loss < 0.94 ? 4 : 5;
    const shattered = tip < 0.16 ? 4 : tip < 0.43 ? 5 : 6;
    return ray[mode === "partial" ? partial : Math.max(partial, shattered)];
  });
  // Thin facets catch the sky at different angles along the remaining glass.
  hole.forEach((p, i) => {
    const q = hole[(i + 1) % hole.length];
    const outer = between(p, rays[i].at(-1), 0.12 + rnd() * 0.61);
    path(ctx, [p, q, outer], true);
    ctx.fillStyle = rnd() < 0.68 ? "rgba(222,249,249,0.34)" : "rgba(29,52,61,0.29)";
    ctx.fill();
  });
  // Opaque recess on the original pane. Keep the structure behind it concealed.
  const recess = ctx.createLinearGradient(0, 0, 96, W);
  recess.addColorStop(0, "#0d171f");
  recess.addColorStop(0.7, "#1b272c");
  recess.addColorStop(1, "#354247");
  path(ctx, hole, true);
  ctx.fillStyle = recess;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#172c34";
  ctx.stroke();
  hole.forEach((p, i) => {
    const q = hole[(i + 1) % hole.length];
    path(ctx, [p, q]);
    ctx.strokeStyle = rnd() < 0.65 ? "#d1edf0" : "#7297a4";
    ctx.lineWidth = 1.5 + rnd() * 3.3;
    ctx.stroke();
  });
}

function fragments(ctx, rnd) {
  for (let i = 0; i < 36; i++) {
    const x = W * rnd(), y = W - rnd() ** 2 * 18;
    const w = 3 + rnd() ** 2 * 24;
    path(ctx, [[x - w, y], [x + w * 0.6, y - w * rnd()], [x + w, y + 2]], true);
    ctx.fillStyle = rnd() < 0.5 ? "rgba(148,191,201,0.86)" : "rgba(60,96,111,0.82)";
    ctx.fill();
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = "#dcf6f5";
    ctx.stroke();
  }
}

/** Draw in a caller-clipped square, with (0, 0) at the upper left. */
export function drawGlass(ctx, size, mode, seed) {
  const stream = name => mulberry32(hash32(`glass:${seed}:${name}`));
  ctx.save();
  ctx.scale(size / W, size / W);
  ctx.lineJoin = "round";
  sediment(ctx, stream("dust"));
  const broken = mode === "partial" || mode === "shattered";
  if (mode === "cracked" || broken) {
    const rays = fractures(stream("fan"));
    cracks(ctx, rays, stream("branches"));
    if (broken) {
      opening(ctx, rays, mode, stream("hole"));
      fragments(ctx, stream("sill"));
    }
  }
  ctx.restore();
}
