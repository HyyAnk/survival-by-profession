// Bridge standard — the to-scale sketch sheet (docs/bridges.md §10 step 1): one elevation per kind and two
// cross-sections, every panel drawn to its own scale with a scale bar, the water line, the clearance and a 1.83 m
// figure where it can be seen. Owner approves the proportions here before any 3-D model is built.
//   node pipeline/atlas/bridge-sketch.mjs  →  channel/atlas/build/bridges/bridge_sketch.svg
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.join(ROOT, "channel/atlas/build/bridges");
const C = { concrete: "#b9b8b2", metal: "#8c979c", dark: "#4b5357", red: "#b4483a", green: "#2f6b5c", asphalt: "#5a5d60",
  walk: "#c9c6bd", water: "#7fb3d1", bed: "#8f8a7c", ground: "#cfc8bb", stone: "#9c968a", lamp: "#f6e8b0", ink: "#1d2326",
  sky: "#eef3f5", trim: "#3a3f42", rail: "#6b4f3a" };

const panels = [];
function panel(title, note, w, h, scale, draw) { panels.push({ title, note, w, h, scale, draw }); }

// ---------- drawing helpers (metres → px inside a panel; y up, 0 = water level) ----------
function ctx(scale, ox, oy) {
  const out = [], bb = [Infinity, Infinity, -Infinity, -Infinity];   // the drawing's extent in px (to centre it in its panel)
  const X = (x) => { const v = ox + x * scale; bb[0] = Math.min(bb[0], v); bb[2] = Math.max(bb[2], v); return v; };
  const Y = (y) => { const v = oy - y * scale; bb[1] = Math.min(bb[1], v); bb[3] = Math.max(bb[3], v); return v; };
  const rect = (x0, y0, x1, y1, fill, sw = 1.2) => out.push(`<rect x="${X(Math.min(x0, x1)).toFixed(1)}" y="${Y(Math.max(y0, y1)).toFixed(1)}" width="${(Math.abs(x1 - x0) * scale).toFixed(1)}" height="${(Math.abs(y1 - y0) * scale).toFixed(1)}" fill="${fill}" stroke="${C.ink}" stroke-width="${sw}"/>`);
  const poly = (pts, fill, sw = 1.2) => out.push(`<polygon points="${pts.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(" ")}" fill="${fill}" stroke="${C.ink}" stroke-width="${sw}" stroke-linejoin="round"/>`);
  const line = (x0, y0, x1, y1, col = C.ink, sw = 1.2, dash = "") => out.push(`<line x1="${X(x0).toFixed(1)}" y1="${Y(y0).toFixed(1)}" x2="${X(x1).toFixed(1)}" y2="${Y(y1).toFixed(1)}" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`);
  const pl = (pts, col = C.ink, sw = 1.2, fill = "none") => out.push(`<polyline points="${pts.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(" ")}" fill="${fill}" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`);
  const circ = (x, y, r, fill) => out.push(`<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="${(r * scale).toFixed(1)}" fill="${fill}" stroke="${C.ink}" stroke-width="1"/>`);
  const text = (x, y, s, size = 11, anchor = "middle", col = C.ink) => out.push(`<text x="${X(x).toFixed(1)}" y="${Y(y).toFixed(1)}" font-size="${size}" text-anchor="${anchor}" fill="${col}" font-family="Inter,Segoe UI,Arial">${s}</text>`);
  // a 1.83 m stick figure standing at (x, y): head ≈ 1/5 of the height (channel style v4.1)
  const figure = (x, y, col = C.ink) => {
    const h = 1.83, hr = h * 0.11, s = Math.max(0.6, scale * 0.06);
    circ(x, y + h - hr, hr, "#ffffff");
    line(x, y + h - 2 * hr, x, y + h * 0.48, col, s); line(x, y + h * 0.48, x - 0.22, y, col, s); line(x, y + h * 0.48, x + 0.22, y, col, s);
    line(x, y + h * 0.78, x - 0.3, y + h * 0.5, col, s); line(x, y + h * 0.78, x + 0.3, y + h * 0.52, col, s);
  };
  const water = (x0, x1, bed = -6) => { rect(x0, bed, x1, 0, C.water, 0); line(x0, 0, x1, 0, C.ink, 1.4); rect(x0, bed - 2, x1, bed, C.bed, 0); };
  const dim = (x, y0, y1, label) => {   // a vertical dimension line with a label
    line(x, y0, x, y1, "#c0392b", 1, "4 3"); line(x - 2 / scale * 3, y0, x + 2 / scale * 3, y0, "#c0392b", 1); line(x - 2 / scale * 3, y1, x + 2 / scale * 3, y1, "#c0392b", 1);
    text(x + 6 / scale, (y0 + y1) / 2, label, 11, "start", "#c0392b");
  };
  const hdim = (x0, x1, y, label) => {
    line(x0, y, x1, y, "#c0392b", 1, "4 3"); line(x0, y - 3 / scale, x0, y + 3 / scale, "#c0392b", 1); line(x1, y - 3 / scale, x1, y + 3 / scale, "#c0392b", 1);
    text((x0 + x1) / 2, y + 5 / scale, label, 11, "middle", "#c0392b");
  };
  return { out, bb, X, Y, rect, poly, line, pl, circ, text, figure, water, dim, hdim, scale };
}
function scaleBar(g, x, y, m) { g.rect(x, y, x + m, y + 6 / g.scale, "#ffffff", 1); g.rect(x, y, x + m / 2, y + 6 / g.scale, C.ink, 1); g.text(x + m / 2, y + 12 / g.scale, `${m} m`, 10); }
// a pier in water: pile cap + round columns (seen side-on: one column) + cap beam + bearings
function pier(g, x, topY, { col = C.concrete, w = 1.8, cap = 3.2, bed = -6, cutwater = true } = {}) {
  g.rect(x - cap / 2 - 0.8, bed, x + cap / 2 + 0.8, 0.5, C.concrete);           // pile cap, 0.5 m above the water
  if (cutwater) g.poly([[x - w / 2, 0.5], [x + w / 2, 0.5], [x + w / 2, topY - 1.2], [x - w / 2, topY - 1.2]], col);
  else g.rect(x - w / 2, 0.5, x + w / 2, topY - 1.2, col);
  g.rect(x - cap / 2, topY - 1.2, x + cap / 2, topY - 0.3, col);                // cap beam
  for (const dx of [-cap / 4, cap / 4]) g.rect(x + dx - 0.3, topY - 0.3, x + dx + 0.3, topY, C.trim, 0.8);   // bearings
}
function abutment(g, x, dir, deckY, groundY) {   // dir = toward the land: front wall at x, wing wall running back onto the land
  const back = (d) => x + dir * d;
  g.poly([[back(0), groundY - 2], [back(0), deckY], [back(2.4), deckY], [back(2.4), groundY - 2]], C.concrete);          // front wall + seat
  g.poly([[back(2.4), deckY], [back(12), groundY + 0.4], [back(12), groundY], [back(2.4), groundY - 2]], C.concrete);    // splayed wing wall
  g.poly([[back(0), groundY - 2], [back(-Math.min(6, (deckY - groundY) * 0.6)), groundY - 6], [back(0), groundY - 6]], C.stone);   // revetment at the toe
}
function railingLine(g, x0, x1, y0, y1, h = 1.1, step = 2) {   // posts + top rail along the deck edge (elevation)
  const n = Math.max(1, Math.round((x1 - x0) / step));
  if (g.scale >= 3) for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; g.line(x, y, x, y + h, C.dark, 0.8); }
  g.line(x0, y0 + h, x1, y1 + h, C.dark, 1.2);
}
function lampsLine(g, x0, x1, yAt, every = 30) {
  for (let x = x0 + every / 2; x < x1; x += every) { const y = yAt(x); g.line(x, y, x, y + 9, C.dark, 1.1); g.line(x, y + 9, x + 1.6, y + 8.6, C.dark, 1.1); g.circ(x + 1.7, y + 8.5, 0.35, C.lamp); }
}

// ---------- 1. cross-section, arterial (22 m) ----------
panel("Cross-section — arterial road (ROW 22 m) on a girder bridge", "carriageway 13 · barrier 0.5 · sidewalk 3.0 (+0.13 kerb) · railing 1.10 m · fascia; lamps 9 m every 30 m staggered", 860, 400, 21, (g) => {
  const half = 11, cw = 6.5, dy = 0;   // y = 0 is the road surface here
  // deck slab + girders
  g.rect(-half, -0.25, half, 0, C.concrete);
  g.rect(-half, -1.2, -half + 0.5, 0.13, C.concrete);  g.rect(half - 0.5, -1.2, half, 0.13, C.concrete);   // fascia
  for (let i = 0; i < 6; i++) { const x = -8.75 + i * 3.5; g.rect(x - 0.25, -2.2, x + 0.25, -0.25, C.metal); g.rect(x - 0.6, -2.35, x + 0.6, -2.2, C.metal); g.rect(x - 0.6, -0.4, x + 0.6, -0.25, C.metal); }
  g.rect(-cw, 0, cw, 0.03, C.asphalt, 0.8);
  for (const s of [-1, 1]) {
    // safety-shape barrier 0.8 m
    const b = s * cw;
    g.poly([[b, 0], [b + s * 0.5, 0], [b + s * 0.38, 0.25], [b + s * 0.3, 0.8], [b + s * 0.15, 0.8], [b + s * 0.05, 0.25]], C.concrete);
    // sidewalk 3.0 m at +0.13
    g.rect(b + s * 0.5, 0, b + s * 3.5, 0.13, C.walk);
    // railing 1.10 m over the sidewalk: posts, bars, top rail
    const r = b + s * 3.75;
    g.rect(r - 0.05, 0.13, r + 0.05, 1.23, C.dark, 0.8); g.rect(r - 0.12, 1.15, r + 0.12, 1.23, C.dark, 0.8);
    // lamp on the railing zone
    if (s > 0) { g.rect(r - 0.12, 0.13, r + 0.12, 9.1, C.dark, 0.8); g.pl([[r, 9.1], [r - 0.6, 9.6], [r - 2.6, 9.6]], C.dark, 2); g.rect(r - 3.2, 9.35, r - 2.4, 9.6, C.lamp, 0.8); }
    g.figure(b + s * 2.0, 0.13);
  }
  g.dim(half + 1.2, 0.13, 1.23, "railing 1.10 m");
  g.dim(-half - 2.6, 0, 0.13, "kerb 0.13");
  g.hdim(-cw, cw, -3.4, "carriageway 13.0 m (4 × 3.25)");
  g.hdim(cw + 0.5, cw + 3.5, 2.6, "sidewalk 3.0");
  g.hdim(-half, half, -4.6, "ROW 22.0 m");
  scaleBar(g, -half, 10.6, 5);
});

// ---------- 2. stair from the quay + local bridge section ----------
panel("Quay stair onto a city bridge (local road, ROW 13 m)", "stair 2.0 m wide, rise 0.17 × tread 0.30, landing every 12 steps, handrails; quay walk passes under the first span (≥ 2.5 m)", 860, 360, 22, (g) => {
  // quay at +1.8 over the water; deck 7.5 m over the water
  g.water(-4, 6, -3);
  g.rect(-1.5, -3, 0, 1.8, C.concrete);   // quay wall
  g.rect(0, 1.6, 32, 1.8, C.walk);         // quay apron
  const deck = 7.5;
  // bridge deck end (span to the left, over the water) + abutment
  g.rect(-4, deck - 1.4, 14, deck, C.concrete); g.rect(-4, deck, 14, deck + 0.13, C.walk);
  railingLine(g, -4, 14, deck + 0.13, deck + 0.13, 1.1, 1);
  g.rect(14, 1.8, 16.2, deck, C.concrete);   // abutment wall
  // stair along the abutment: from the apron (x = 30) up to the deck end (x = 16.2)
  const n = Math.ceil((deck + 0.13 - 1.8) / 0.17), land = Math.floor((n - 1) / 12);
  let x = 16.2 + n * 0.3 + land * 1.5, y = 1.8; const pts = [[x, y]];   // the flight ends exactly at the deck end
  let k = 0;
  while (y < deck + 0.13 - 1e-6) { y = Math.min(deck + 0.13, y + 0.17); pts.push([x, y]); k++; if (k % 12 === 0 && y < deck) { x -= 1.5; pts.push([x, y]); } else { x -= 0.3; pts.push([x, y]); } }
  g.poly([...pts, [x, 1.8]], C.walk, 1);
  g.pl(pts.map(([px, py]) => [px, py + 0.9]), C.dark, 1.2);
  g.figure(25, 1.8 + 0.17 * 15); g.figure(8, deck + 0.13); g.figure(4, 1.8);
  g.dim(-3, 1.8, deck - 1.4, "clear 4.3 m over the quay walk");
  g.text(23, 0.6, "quay apron +1.8", 11);
  g.text(6, deck + 2.2, "sidewalk on the bridge", 11);
  scaleBar(g, -3, -2.6, 5);
});

// ---------- 3. girder ----------
panel("Girder — 3 spans × 40 m, city river", "plate girders depth ≈ L/20 = 2.0 m; round-column piers on pile caps, cutwaters, cap beams, bearings; abutments with wing walls; railing + lamps; clearance 8 m", 860, 300, 4.7, (g) => {
  const L = 40, deckY = 8 + 2.0 + 0.3, ends = [0, 3 * L];
  g.rect(-30, 1.8, 0, 1.8, C.ground); g.rect(ends[1], 1.8, ends[1] + 30, 1.8, C.ground);
  g.water(-2, ends[1] + 2); g.rect(-30, -8, -2, 1.8, C.ground, 0.8); g.rect(ends[1] + 2, -8, ends[1] + 30, 1.8, C.ground, 0.8);
  for (const p of [L, 2 * L]) pier(g, p, deckY - 2.3);
  abutment(g, 0, -1, deckY - 2.3, 1.8); abutment(g, ends[1], 1, deckY - 2.3, 1.8);   // the deck runs on over the embankment
  g.rect(-12, deckY - 2.3, ends[1] + 12, deckY - 0.3, C.metal); g.rect(-12, deckY - 0.3, ends[1] + 12, deckY, C.concrete);
  railingLine(g, -12, ends[1] + 12, deckY + 0.13, deckY + 0.13); lampsLine(g, -12, ends[1] + 12, () => deckY + 0.13);
  for (const j of [0, ends[1]]) g.rect(j - 0.2, deckY, j + 0.2, deckY + 0.05, C.trim, 0.6);
  g.figure(60, deckY + 0.13); g.figure(-20, 1.8);
  g.dim(L * 0.5, 0, deckY - 2.3, "clear 8 m"); g.dim(L * 1.5, deckY - 2.3, deckY - 0.3, "girder 2.0 m");
  scaleBar(g, -28, -7, 20);
});

// ---------- 4. tied arch ----------
panel("Tied arch — 180 m, city river (Aldercrest style)", "rise ≈ L/5.5 = 33 m; rib ≈ L/70 = 2.6 m; hangers every 6 m; tie girder 1.8 m; portal over the road ≥ 5.5 m; clearance 9 m", 860, 320, 2.6, (g) => {
  const L = 180, deckY = 9 + 1.8, f = L / 5.5;
  g.water(-10, L + 10, -6); g.rect(-60, -6, -10, 2, C.ground, 0.8); g.rect(L + 10, -6, L + 60, 2, C.ground, 0.8);
  pier(g, 0, deckY - 1.8, { w: 5, cap: 7 }); pier(g, L, deckY - 1.8, { w: 5, cap: 7 });
  g.rect(-50, deckY - 1.8, L + 50, deckY, C.red);   // tie girder (painted) + approaches
  const arc = []; for (let i = 0; i <= 60; i++) { const x = (L * i) / 60; arc.push([x, deckY + 4 * f * (x / L) * (1 - x / L)]); }
  const arc2 = arc.map(([x, y]) => [x, y + 2.6 * (1 - 0.5 * Math.sin((Math.PI * x) / L))]);
  g.poly([...arc, ...arc2.slice().reverse()], C.red);
  for (let x = 6; x < L - 3; x += 6) g.line(x, deckY, x, deckY + 4 * f * (x / L) * (1 - x / L), C.dark, 0.9);
  railingLine(g, -50, L + 50, deckY + 0.13, deckY + 0.13); lampsLine(g, -50, L + 50, () => deckY + 0.13);
  g.figure(L / 2 + 10, deckY + 0.13);
  g.dim(L / 2 - 8, deckY, deckY + f, `rise ${f.toFixed(0)} m`); g.dim(30, 0, deckY - 1.8, "clear 9 m");
  scaleBar(g, -55, -5, 50);
});

// ---------- 5. truss (camelback, 3 spans continuous) ----------
panel("Through truss — camelback, 3 × 120 m (Ironvale River Bridge)", "depth ≈ L/8 = 15 m at the ends, ≈ L/7 at mid-span; Pratt panels ≈ 12 m; portal frames, top X-bracing; clearance 10 m", 860, 300, 1.85, (g) => {
  const L = 120, deckY = 10 + 1.5;
  g.water(-10, 3 * L + 10, -7); g.rect(-50, -7, -10, 2, C.ground, 0.8); g.rect(3 * L + 10, -7, 3 * L + 50, 2, C.ground, 0.8);
  for (let s = 0; s <= 3; s++) pier(g, s * L, deckY - 1.5, { w: 5, cap: 8 });
  g.rect(-40, deckY - 1.5, 3 * L + 40, deckY, C.dark);
  for (let s = 0; s < 3; s++) {
    const x0 = s * L, top = (x) => deckY + 15 + 3 * Math.sin((Math.PI * (x - x0)) / L);
    const n = 10, P = (i) => x0 + (L * i) / n;
    g.pl(Array.from({ length: n + 1 }, (_, i) => [P(i), top(P(i))]), C.dark, 2.4);
    for (let i = 0; i <= n; i++) g.line(P(i), deckY, P(i), top(P(i)), C.dark, 1.3);
    for (let i = 0; i < n; i++) { const a = i < n / 2 ? i + 1 : i, b = i < n / 2 ? i : i + 1; g.line(P(a), deckY, P(b), top(P(b)), C.dark, 1.1); }
  }
  railingLine(g, -40, 3 * L + 40, deckY + 0.13, deckY + 0.13);
  g.figure(L * 1.5, deckY + 0.13);
  g.dim(L * 0.05, deckY, deckY + 15, "15 m"); g.dim(L * 1.5 + 4, 0, deckY - 1.5, "clear 10 m");
  scaleBar(g, -45, -6, 50);
});

// ---------- 6. viaduct ----------
panel("Viaduct — 50 m spans (Greywater Viaduct, freeway approaches)", "box girder depth ≈ L/18 = 2.8 m with sloped webs; single tapered oval columns with hammerheads; expansion joint every 4–5 spans", 860, 280, 2.3, (g) => {
  const L = 50, deckY = 22;
  g.rect(-10, -2, 7 * L + 10, 0, C.ground, 0.8);
  for (let i = 1; i < 7; i++) { const x = i * L; g.poly([[x - 1.6, 0], [x + 1.6, 0], [x + 1.1, deckY - 4.6], [x - 1.1, deckY - 4.6]], C.concrete); g.poly([[x - 1.1, deckY - 4.6], [x + 1.1, deckY - 4.6], [x + 3.5, deckY - 3.0], [x - 3.5, deckY - 3.0]], C.concrete); }
  g.rect(0, deckY - 2.8, 7 * L, deckY, C.concrete);
  for (const j of [0, 4 * L, 7 * L]) g.line(j, deckY - 2.8, j, deckY, C.trim, 2);
  railingLine(g, 0, 7 * L, deckY, deckY, 0.9); lampsLine(g, 0, 7 * L, () => deckY, 50);
  g.figure(2.5 * L, 0); g.dim(L * 3.5, 0, deckY - 2.8, "22 m"); g.dim(L * 5.5, deckY - 2.8, deckY, "2.8 m");
  scaleBar(g, 2, 26, 50);
});

// ---------- 7. cable-stayed ----------
panel("Cable-stayed — Bay Bridge main crossing: 260 + 650 + 260 m", "inverted-Y concrete towers ≈ 0.22 M = 145 m over the deck; semi-harp stays 12 m apart on the deck; auxiliary piers in the side spans; clearance 55 m", 860, 330, 0.42, (g) => {
  const M = 650, S = 260, deckY = 55 + 3, H = 145;
  g.water(-60, 2 * S + M + 60, -20);
  const towers = [S, S + M];
  for (const t of towers) { g.poly([[t - 14, -20], [t + 14, -20], [t + 3, deckY + H], [t - 3, deckY + H]], C.concrete); }
  for (const a of [S / 2, S + M + S / 2]) g.rect(a - 4, -20, a + 4, deckY - 3, C.concrete);
  for (const e of [0, 2 * S + M]) g.rect(e - 5, -20, e + 5, deckY - 3, C.concrete);
  g.rect(-60, deckY - 3, 2 * S + M + 60, deckY, C.concrete);
  for (const t of towers) for (let k = 1; k <= 22; k++) {
    const yT = deckY + H - 40 + (k / 22) * 36;
    for (const d of [-1, 1]) { const x = t + d * (k * 12 + 10); if (x < 0 || x > 2 * S + M) continue; g.line(t, yT, x, deckY, "#7d8790", 0.6); }
  }
  g.dim(S + 40, 0, deckY - 3, "55 m"); g.dim(S - 40, deckY, deckY + H, "145 m");
  g.hdim(S, S + M, -12, "main span 650 m");
  scaleBar(g, -50, -30, 100);
});

// ---------- 8. suspension ----------
panel("Suspension — Narrows Bridge: 450 + 1280 + 450 m", "sag ≈ M/10 = 128 m; towers with 4 portal struts; curved main cables; hanger pairs every 18 m; 7.5 m stiffening truss; anchorages on islands; clearance 60 m", 860, 330, 0.3, (g) => {
  const M = 1280, S = 450, deckY = 60 + 7.5, sag = 128, Ht = sag + 4;
  g.water(-80, 2 * S + M + 80, -25);
  const t1 = S, t2 = S + M, top = deckY + Ht;
  for (const t of [t1, t2]) {
    g.rect(t - 9, -25, t + 9, 0.5, C.concrete);
    g.poly([[t - 6, 0.5], [t + 6, 0.5], [t + 4, top], [t - 4, top]], C.red);
    for (const f of [0.25, 0.5, 0.75, 0.98]) g.line(t - 5, deckY + (top - deckY) * f, t + 5, deckY + (top - deckY) * f, C.ink, 1);
  }
  for (const a of [0, 2 * S + M]) g.rect(a - 22, -25, a + 22, deckY + 6, C.concrete);
  g.rect(-80, deckY - 7.5, 2 * S + M + 80, deckY, C.red);
  const cab = [];
  for (let x = 0; x <= 2 * S + M; x += 10) {
    let y;
    if (x >= t1 && x <= t2) { const u = (x - t1) / M; y = top - sag * 4 * u * (1 - u); }
    else { const [xa, xt] = x < t1 ? [0, t1] : [2 * S + M, t2]; const u = (x - xa) / (xt - xa); y = deckY + 6 + (top - deckY - 6) * u - 25 * u * (1 - u); }
    cab.push([x, y]);
  }
  g.pl(cab, C.dark, 2);
  for (let x = t1 + 18; x < t2; x += 36) { const u = (x - t1) / M; g.line(x, deckY, x, top - sag * 4 * u * (1 - u), "#7d8790", 0.5); }
  g.dim(t1 + M / 2, deckY, top - sag, ""); g.dim(t1 + 60, 0, deckY - 7.5, "60 m"); g.dim(t1 - 60, deckY, top, `${Ht} m`);
  g.hdim(t1, t2, -15, "main span 1280 m");
  scaleBar(g, -70, -35, 200);
});

// ---------- 9. lift ----------
panel("Lift bridge — East Channel: 110 m lift span", "dark-green steel towers 52 m over the deck, machinery houses on top, counterweights; span shown down (12 m) and raised (45 m, dashed)", 860, 300, 2.2, (g) => {
  const L = 110, deckY = 12 + 1.6;
  g.water(-70, L + 70, -9);
  for (const t of [0, L]) { pier(g, t, deckY - 1.6, { w: 10, cap: 14 }); g.rect(t - 4, deckY, t + 4, deckY + 52, C.green); g.rect(t - 6, deckY + 52, t + 6, deckY + 58, C.green); g.rect(t - 2.5, deckY + 30, t + 2.5, deckY + 42, C.concrete); }
  const tr = (y0, dash) => { g.rect(4, y0 - 1.6, L - 4, y0, C.green); g.pl([[4, y0], [10, y0 + 12], [L - 10, y0 + 12], [L - 4, y0]], C.ink, dash ? 0.8 : 1.6); for (let x = 10; x < L - 9; x += 10) g.line(x, y0, x + 5, y0 + 12, C.ink, 0.8); };
  tr(deckY, false);
  g.pl([[4, 45 + 1.6], [10, 45 + 13.6], [L - 10, 45 + 13.6], [L - 4, 45 + 1.6], [4, 45 + 1.6]], C.green, 1, "none");
  g.rect(-70, deckY - 1.6, -4, deckY, C.concrete); g.rect(L + 4, deckY - 1.6, L + 70, deckY, C.concrete);
  railingLine(g, -70, -4, deckY + 0.13, deckY + 0.13); railingLine(g, L + 4, L + 70, deckY + 0.13, deckY + 0.13);
  g.figure(-30, deckY + 0.13);
  g.dim(L / 2, 0, deckY - 1.6, "12 m"); g.dim(L / 2 + 12, 0, 45, "45 m raised");
  scaleBar(g, -65, -8, 20);
});

// ---------- 10. causeway ----------
panel("Causeway — Narrows Causeway section (road + rail)", "embankment 2.5 m over the water, slopes 1:2 with rock revetment; 2 lanes + rail bench; guardrails; lamps every 50 m; a flood post", 860, 280, 14, (g) => {
  const top = 2.5;
  g.water(-26, 26, -4);
  g.poly([[-22, -4], [-12, top], [14, top], [24, -4]], C.stone);
  g.poly([[-12, top], [14, top], [14, top + 0.25], [-12, top + 0.25]], C.ground);
  g.rect(-10, top + 0.25, 0, top + 0.3, C.asphalt, 0.8);   // 2 lanes 7 m + shoulders
  g.rect(4, top + 0.25, 12, top + 0.75, C.bed, 0.8);       // ballast
  g.rect(6.5, top + 0.75, 9.5, top + 0.9, C.rail, 0.8); g.rect(6.9, top + 0.9, 7.1, top + 1.05, C.dark, 0.6); g.rect(8.9, top + 0.9, 9.1, top + 1.05, C.dark, 0.6);
  for (const x of [-11, 1.5]) { g.rect(x - 0.08, top + 0.3, x + 0.08, top + 1.0, C.dark, 0.6); g.rect(x - 0.3, top + 0.7, x + 0.3, top + 0.9, C.metal, 0.6); }
  g.rect(-11.6, top + 0.3, -11.45, top + 9.3, C.dark, 0.8);
  g.rect(15, -3, 15.15, top + 2, "#ffffff", 0.8); for (let k = 0; k < 4; k++) g.rect(15, -3 + k * 1.4, 15.15, -2.3 + k * 1.4, "#c0392b", 0);
  g.figure(-6, top + 0.3);
  g.dim(-16, 0, top, "2.5 m"); g.hdim(-10, 0, top + 3.5, "2 lanes 7 m + shoulders"); g.hdim(4, 12, top + 3.5, "rail bench");
  scaleBar(g, -24, -3.5, 5);
});

// ---------- sheet ----------
const COLS = 2, PAD = 26, TITLE = 52;
const rows = Math.ceil(panels.length / COLS);
let svgBody = "", y = 80;
const W = COLS * 860 + (COLS + 1) * PAD;
for (let r = 0; r < rows; r++) {
  const row = panels.slice(r * COLS, r * COLS + COLS), h = Math.max(...row.map((p) => p.h)) + TITLE;
  row.forEach((p, i) => {
    const x0 = PAD + i * (860 + PAD);
    // the drawing origin: water level a little above the panel's bottom, x so the content is centred
    const g = ctx(p.scale, 0, 0);
    p.draw(g);
    // centre the drawing in its panel (its extent in px is known after drawing); warn when it does not fit
    const [bx0, by0, bx1, by1] = g.bb, ph = h - TITLE - 8;
    if (bx1 - bx0 > p.w - 8 || by1 - by0 > ph - 4) console.warn(`! ${p.title}: ${Math.round(bx1 - bx0)}×${Math.round(by1 - by0)} px in ${p.w}×${ph}`);
    const ox = x0 + (p.w - (bx1 - bx0)) / 2 - bx0, oy = y + TITLE + (ph - (by1 - by0)) / 2 - by0;
    svgBody += `<g><rect x="${x0}" y="${y}" width="${p.w}" height="${h - 8}" rx="6" fill="${C.sky}" stroke="#c9d1d6"/>`;
    svgBody += `<text x="${x0 + 14}" y="${y + 22}" font-size="15" font-weight="700" font-family="Inter,Segoe UI,Arial" fill="${C.ink}">${p.title}</text>`;
    svgBody += `<text x="${x0 + 14}" y="${y + 40}" font-size="11.5" font-family="Inter,Segoe UI,Arial" fill="#4b5357">${p.note}</text>`;
    svgBody += `<svg x="${x0}" y="${y + TITLE}" width="${p.w}" height="${h - TITLE - 8}" overflow="hidden"><g transform="translate(${ox - x0},${oy - y - TITLE})">${g.out.join("")}</g></svg></g>`;
  });
  y += h + PAD;
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${y}" viewBox="0 0 ${W} ${y}">
<rect width="100%" height="100%" fill="#ffffff"/>
<text x="${PAD}" y="44" font-size="24" font-weight="800" font-family="Inter,Segoe UI,Arial" fill="${C.ink}">Bridges — proportions to scale (docs/bridges.md, draft for approval)</text>
<text x="${PAD}" y="66" font-size="12.5" font-family="Inter,Segoe UI,Arial" fill="#4b5357">Each panel has its own scale (bar); red = dimensions; stick figure = 1.83 m; water level = blue line. Colours are palette slots.</text>
${svgBody}</svg>`;
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "bridge_sketch.svg"), svg);
console.log(path.join(OUT, "bridge_sketch.svg"));
