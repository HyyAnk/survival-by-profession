// Transparent atlas cells, painted once in 512 px design coordinates. The caller
// decides where each trace belongs and how much of it has appeared by story day.
import { hash32, mulberry32 } from "../../atlas/kit/kit.mjs";

const MUD = "#302a20", CHAR = "#191919";

function oval(g, color, alpha, x, y, rx, ry, angle = 0) {
  g.globalAlpha = alpha;
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  g.fill();
}

function haze(g, color, alpha, x, y, rx, ry) {
  g.save();
  g.translate(x, y);
  g.scale(rx, ry);
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  grad.addColorStop(0, color);
  grad.addColorStop(0.52, color + "80");
  grad.addColorStop(1, color + "00");
  g.globalAlpha = alpha;
  g.fillStyle = grad;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}

function drag(g, color, alpha, x, y, dx, dy, width) {
  const grad = g.createLinearGradient(x, y, x + dx, y + dy);
  grad.addColorStop(0, color);
  grad.addColorStop(0.72, color + "68");
  grad.addColorStop(1, color + "00");
  g.globalAlpha = alpha;
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(x - width * 0.5, y);
  g.quadraticCurveTo(x + dx * 0.28 - width * 0.46, y + dy * 0.55, x + dx, y + dy);
  g.quadraticCurveTo(x + dx * 0.28 + width * 0.46, y + dy * 0.55, x + width * 0.5, y);
  g.fill();
}

// Each finger has a distinct distal pad and two lighter pressure marks. The
// thumb touches at an angle, on the same side as the broad heel of the palm.
function hand(g, rnd) {
  g.translate(256, 258);
  if (rnd() < 0.5) g.scale(-1, 1);
  g.rotate((rnd() - 0.5) * 0.34);
  const slip = 12 + rnd() * 23;
  for (let i = 0; i < 22; i++) {
    const x = rnd() * 63 - 33;
    drag(g, MUD, 0.11 + rnd() * 0.2, x, 13 + rnd() * 25, slip, 52 + rnd() * 113, 2 + rnd() * 9);
  }
  const fingers = [
    [-59, -14, -22, 21, 8], [-34, -62, -19, -7, 7], [-9, -76, -4, -10, 7.5],
    [15, -69, 11, -8, 6.8], [35, -48, 24, -2, 6],
  ];
  for (const [x, y, bx, by, w] of fingers) {
    const angle = Math.atan2(x - bx, by - y);
    const length = Math.hypot(bx - x, by - y);
    drag(g, MUD, 0.32, x, y, slip * 0.5, 64 + rnd() * 41, w * 1.9);
    oval(g, MUD, 0.48, (x + bx) / 2, (y + by) / 2, w * 0.79, length * 0.57, angle);
    for (const f of [0, 0.37, 0.72]) {
      const px = x + (bx - x) * f, py = y + (by - y) * f;
      oval(g, MUD, f ? 0.61 : 0.93, px, py, w, length * (f ? 0.17 : 0.19), angle);
      haze(g, CHAR, 0.42, px, py, w * 1.5, w * 2);
      for (let i = 0; i < 12; i++) {
        oval(g, MUD, 0.44, px + (rnd() - 0.5) * w * 2.4, py + (rnd() - 0.5) * w * 2.6, 0.5 + rnd(), 2, angle);
      }
    }
  }
  haze(g, MUD, 0.72, -1, 18, 42, 43);
  for (const [x, y, w, h, a] of [[-2, -2, 32, 13, 0.05], [-18, 22, 14, 27, -0.48], [16, 23, 12, 26, 0.35], [0, 43, 19, 9, -0.1]]) {
    oval(g, MUD, 0.75, x, y, w, h, a);
    for (let i = 0; i < 35; i++) {
      oval(g, CHAR, 0.16 + rnd() * 0.4, x + (rnd() - 0.5) * 2.1 * w, y + (rnd() - 0.5) * 2.1 * h, 0.4 + rnd() * 2, 1 + rnd() * 3);
    }
  }
}

function grime(g, rnd) {
  const tilt = (rnd() - 0.5) * 0.6;
  for (let i = 0; i < 24; i++) {
    const x = (rnd() - 0.5) * 265, y = 211 + tilt * x + (rnd() - 0.5) * 85;
    const r = 24 + rnd() * 78;
    haze(g, i % 3 ? "#4b422d" : MUD, 0.18 + rnd() * 0.38, x + 256, y, r, r * 0.74);
    for (let j = 0; j < 13; j++) {
      const a = rnd() * Math.PI * 2, d = rnd() * r * 0.8;
      const u = x + 256 + Math.cos(a) * d, v = y + Math.sin(a) * d;
      oval(g, MUD, rnd() * 0.32, u, v, 2 + rnd() * 15, 3 + rnd() * 11, a);
    }
    if (i % 2) {
      const h = 33 + rnd() * 135, w = 2 + rnd() * 8;
      drag(g, MUD, 0.61, x + 256, y, 2, h, w);
      haze(g, MUD, 0.42, x + 256, y, w * 1.8, h * 0.48);
      oval(g, MUD, 0.45, x + 257, y + h * 0.84, w * 0.32, w * 0.6);
    }
  }
  for (let i = 0; i < 365; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd());
    const x = Math.cos(a) * d * 220, y = 211 + tilt * x + Math.sin(a) * d * 126;
    const r = 0.6 + rnd() ** 4 * 5.5;
    oval(g, MUD, 0.14 + rnd() * 0.54, x + 256, y, r, r * (0.7 + rnd()), tilt);
  }
}

function scorch(g, rnd) {
  const lean = (rnd() - 0.5) * 128;
  // Dense lintel deposits, merging into several irregular, tapering flues.
  for (let i = 0; i < 7; i++) {
    const x = 256 + (i - 3) * 37, rise = (0.78 + rnd() * 0.22) * (360 - Math.abs(i - 3) * 64);
    for (let j = 0; j < 14; j++) {
      const f = j / 14, r = 25 + rnd() * 37;
      const px = x + lean * f + Math.sin(f * 8 + i) * 14, py = 425 - f * rise;
      haze(g, j < 3 ? "#201e1a" : CHAR, (0.46 + rnd() * 0.34) * (1 - f), px, py, r, r * 1.15);
      const height = Math.min(py - 12, 55 + rnd() * 56);
      drag(g, CHAR, 0.32 * (1 - f), px, py, lean * 0.17, -height, r * rnd());
    }
  }
  for (let i = 0; i < 290; i++) {
    const f = rnd(), x = 256 + lean * f + (rnd() - 0.5) * (378 - f * 193);
    oval(g, CHAR, 0.45 * (1 - f), x, 451 - f * 396 + 16 * rnd(), 0.6 + rnd() * 3, 1 + rnd() * 6);
  }
}

function shards(g, rnd) {
  for (let i = 0; i < 56; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd());
    const x = 256 + Math.cos(a) * d * 188, y = 258 + Math.sin(a) * d * 124;
    const w = i < 14 ? 25 + rnd() * 36 : 5 + rnd() * 19, h = w * (0.17 + rnd() * 0.55);
    haze(g, "#26333b", 0.37, x + 1, y + 2, w * 0.66, h * 0.71);
    g.save();
    g.translate(x, y);
    g.rotate(rnd() * Math.PI * 2);
    g.globalAlpha = 0.92;
    g.beginPath();
    g.moveTo(-w * 0.58, h * 0.46);
    g.lineTo(w * (rnd() - 0.48), -h * 0.54);
    if (i % 3 === 1) g.lineTo(w * 0.36, -h * 0.36);
    g.lineTo(w * 0.42, h * 0.3);
    g.strokeStyle = "#385765";
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = ["#88aeb9", "#bdd6da", "#638794", "#dfecea"][i % 4];
    g.fill();
    g.beginPath();
    g.moveTo(-w * 0.58, h * 0.46);
    g.lineTo(w * 0.42, h * 0.3);
    g.strokeStyle = "#f3ffff";
    g.lineWidth = w > 24 ? 3.5 : 2;
    g.stroke();
    g.restore();
  }
}

const PAINTERS = new Map(Object.entries({ hand, grime, scorch, shards }));

export function drawMarks(ctx, size, mode, seed) {
  const draw = PAINTERS.get(mode);
  if (!draw) throw new RangeError(`Unknown city trace mark: ${mode}`);
  ctx.save();
  try {
    ctx.scale(size / 512, size / 512);
    draw(ctx, mulberry32(hash32(`${mode}:${seed}`)));
  } finally {
    ctx.restore();
  }
}
