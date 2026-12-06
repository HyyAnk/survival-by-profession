// H2 — shot sizes and composition (owner 2026-11-01: "the camera sits too close, the people fill the frame and hide the
// places — make it more cinematic").
//   node pipeline/h2/framing.mjs <episode dir> [--file h2/parts/p03.json] [--shots a,b] [--list] [--fix [--dry]]
// Runs the engine (engine-node.mjs) at five moments of every stage shot and measures what the camera shows: the size of the
// main figure (its STANDING height on screen ÷ frame height, so a crouch does not count as a wider shot) → the bands of
// H2_SHOT_GUIDE §3 rule 9 "Framing" (owner 2026-11-01; validate.mjs measures the same per part):
//   wide ≤ 25 % · full 25–45 % · medium 45–60 % · close > 60 % (only on key beats, marked stage.framing "close")
// Prints the share of screen time per size against the channel target, the size per part, and the shots that break the
// composition rules (H2_SHOT_GUIDE "Shot sizes"): head cut by the frame top or < 4 % headroom, feet cut at the ankles,
// a new place not opened wide, two close shots in a row.
// --fix rewrites `stage.cam` in the part files (the old parts are copied to h2/parts/_preframe/ first; then run h2-merge):
//   · zoom out (below zoom 1 on a plate with a painted margin, plate-extend.mjs) toward the target size of the shot's
//     place in the rhythm: a new place ≤ 25 %, a breather ≤ 25 % after 3 medium+ shots, other shots compressed
//     (35 % → 30 %, 60 % → 44 %, never above 45 %);
//   · keeps as they are: shots marked stage.framing "close", accent pushes (to.z ≥ 1.18 × from.z), shots that frame a
//     readable screen / paper / phone, frame / follow cams;
//   · never reveals a figure the old frame kept out (an actor waiting off frame, one that has walked out, an extra) and keeps
//     a moving vehicle's start / end outside when the old frame did;
//   · fixes headroom (≥ 7 %) and ankle cuts by moving the camera up / down.
//   · a shot fused into a Master Take (shots.json `stage.take.auto`, fuse-takes) is measured + fixed from its OWN part-file stage and
//     camera (own clock), never the take camera on the take clock (H2-E045 pass C; framing-take.mjs + its self-test).
// Exit 1 in report mode when close shots take over 12 % of the screen time or a rule is broken (--list prints every shot).
import fs from "node:fs";
import path from "node:path";
import { readJson, parseArgs, compactJson } from "../lib/common.mjs";
import { loadEngine, camRect, figureBox } from "./engine-node.mjs";
import { fixBase, camFits } from "./framing-take.mjs";

const args = parseArgs();
const dir = path.resolve(args._[0]);
const plan = readJson(path.join(dir, "shots.json"));
const E = loadEngine(dir);

const SIZES = [["wide", 0.25], ["full", 0.45], ["medium", 0.6], ["close", Infinity]];
const TARGET = { wide: "≈30–50", full: "≈30–50", medium: "≈15", close: "≤12" }; // wide up to 50 %: owner 2026-11-09 // % (H2_SHOT_GUIDE §3 rule 9)
const sizeOf = (h) => SIZES.find(([, hi]) => h <= hi)[0];
const SAMPLES = [0.03, 0.25, 0.5, 0.75, 0.97];
const READABLE = new Set(["screen", "paper", "phone_ui"]);

// part files hold the source of every shot (h2-merge copies them into shots.json)
const partsDir = path.join(dir, "h2", "parts");
const partFiles = args.file ? [path.resolve(dir, args.file)] : fs.readdirSync(partsDir).filter((f) => /^p\d+\.json$/.test(f)).map((f) => path.join(partsDir, f));
const parts = partFiles.map((f) => ({ f, j: readJson(f) }));
const srcOf = {};
for (const P of parts) for (const s of P.j.shots || []) if (s.stage) srcOf[s.id] = { P, s };
// --fix always starts from the cameras as planned (the copies in h2/parts/_preframe/ once a fix has run), so running it
// again gives the same result instead of squeezing twice
const origCam = {};
if (args.fix) for (const P of parts) {
  const b = path.join(partsDir, "_preframe", path.basename(P.f));
  if (fs.existsSync(b)) for (const s of readJson(b).shots || []) if (s.stage && s.stage.cam) origCam[s.id] = s.stage.cam;
}
let shots = plan.shots.filter((s) => s.stage && srcOf[s.id]);
if (args.shots) { const w = new Set(String(args.shots).split(",")); shots = shots.filter((s) => w.has(s.id)); }

const durOf = (s) => Math.max(0.5, (s.end ?? 0) - (s.start ?? 0)) || 4;
const inside = (r, b, m = 0.22) => b.x + m * b.h > r[0] && b.x - m * b.h < r[2] && b.y > r[1] && b.y - b.h < r[3];
const clone = (o) => JSON.parse(JSON.stringify(o));

// render the shot with this camera at the sample moments: the frame + every figure's feet / height
function measure(shot, cam) {
  const dur = durOf(shot), S = E.mountShot({ id: shot.id, stage: { ...shot.stage, cam } }, dur), out = [];
  for (const u of SAMPLES) {
    const t = u * dur;
    E.render(S, t, (shot.start || 0) + t);
    const figs = {};
    for (const A of S.list) { const b = figureBox(A.F); if (b) figs["a:" + A.key] = { ...b, actor: true, hero: /^you(@|$)/.test(A.who), top: drawnTop(A, b), animal: !!(A.spec && A.spec.kind === "animal") }; }
    S.crowds.forEach((c, ci) => c.m.forEach((m, mi) => { const b = figureBox(m.F); if (b) figs[`c${ci}:${mi}`] = { ...b, crowd: ci }; }));
    out.push({ t, ...camRect(S), figs });
  }
  return out;
}

// E041 gate pass: the composition (headroom / head cut, the subject) reads the DRAWN head top, not the standing height — a seated or
// crouched figure's head sits lower, and an animal's figure scale is no human height (a dog on a sill measured as a 100-unit person).
// A human whose head is near standing height (head centre ≤ −72 local units: a walk, a stoop on a stair) keeps the standing top, so
// standing shots read as before. The drawn top is never above the standing one, so the measure only relaxes; a subject whose STANDING
// head leaves the frame top with its feet in the top 30 % (never judged before) gets no headroom flag from the drawn top either; the
// subject is still the tallest by standing height, an animal by its drawn height.
function drawnTop(A, b) {
  const hc = A.J && A.J.head && A.J.head.c, s = b.h / 100;
  if (!Array.isArray(hc) || !Number.isFinite(hc[1])) return b.y - b.h;
  if (A.spec && A.spec.kind === "animal") return b.y + s * (hc[1] - 10);
  return hc[1] <= -72 ? b.y - b.h : b.y + s * Math.min(0, hc[1] - 13);
}
const topOf = (b) => b.top ?? b.y - b.h;

// the main figure's size on screen (mean over the samples; actors first, a crowd when nobody else is in frame)
function sizeIn(M) {
  const per = M.map((F) => {
    const vis = Object.values(F.figs).filter((b) => inside(F.r, b, 0));
    const act = vis.filter((b) => b.actor), pool = act.length ? act : vis;
    return pool.length ? Math.max(...pool.map((b) => b.h)) * F.z / 1080 : 0;
  }).filter((v) => v > 0);
  return per.length ? per.reduce((a, b) => a + b, 0) / per.length : 0;
}

// the subject composition is judged on: the hero when in frame, else the tallest actor
function subjectAt(F) {
  const act = Object.values(F.figs).filter((b) => b.actor && inside(F.r, b, 0));
  const big = (b) => (b.animal ? b.y - topOf(b) : b.h); // an animal by its drawn height (its figure scale is no human height)
  return act.find((b) => b.hero) || act.sort((a, b) => big(b) - big(a))[0] || null;
}
function compoFlags(M) {
  const f = new Set();
  for (const F of M) {
    const b = subjectAt(F); if (!b) continue;
    const H = F.r[3] - F.r[1], top = topOf(b), room = (top - F.r[1]) / H;
    const out0 = (b.y - b.h - F.r[1]) / H < -0.02 && !(b.y > F.r[1] + 0.3 * H); // the standing head leaves the top with the feet high: never judged (as before the drawn top)
    if (room < -0.02 && b.y > F.r[1] + 0.3 * H) f.add("head cut");
    else if (room < 0.04 && room >= -0.02 && !out0) f.add("headroom");
    const below = b.y - F.r[3];
    if (below > 0 && below < 0.08 * b.h) f.add("ankle cut");
  }
  return [...f];
}

// moving vehicles / props: where they start and end (stage px)
function movers(stage) {
  const out = [];
  for (const o of stage.objects || []) {
    const mv = o.moves || (o.go ? [o.go] : null);
    if (!Array.isArray(mv) || !mv.length || !Number.isFinite(o.x) || !Number.isFinite(o.y)) continue; // cars may carry an empty moves list
    const last = (mv[mv.length - 1] || {}).to;
    out.push({ start: [o.x, o.y], end: Array.isArray(last) ? last : [o.x, o.y] });
  }
  return out;
}
const ptIn = (r, p, m = 160) => p[0] > r[0] - m && p[0] < r[2] + m && p[1] > r[1] - m && p[1] < r[3] + m;

// nothing the old frame kept out may show in the new one
function revealOk(Mold, Mnew, mv) {
  const n = Mold.length;
  const keys = new Set(Mold.flatMap((F) => Object.keys(F.figs)));
  const crowdSeen = new Set();
  for (const F of Mold) for (const [k, b] of Object.entries(F.figs)) if (b.crowd != null && inside(F.r, b)) crowdSeen.add(b.crowd);
  for (const k of keys) {
    const was = Mold.map((F) => F.figs[k] && inside(F.r, F.figs[k]));
    const now = Mnew.map((F) => F.figs[k] && inside(F.r, F.figs[k]));
    const b0 = Mold.find((F) => F.figs[k])?.figs[k];
    if (!was.some(Boolean)) { // never in the old frame: an actor stays out; an extra of a crowd we already see may show
      if (b0 && b0.crowd != null && crowdSeen.has(b0.crowd)) continue;
      if (now.some(Boolean)) return false;
      continue;
    }
    const first = was.indexOf(true), last = was.lastIndexOf(true);
    for (let i = 0; i < first; i++) if (now[i]) return false; // still waiting off frame
    for (let i = last + 1; i < n; i++) if (now[i]) return false; // already gone
  }
  for (const v of mv) {
    if (!ptIn(Mold[0].r, v.start) && ptIn(Mnew[0].r, v.start)) return false;
    if (!ptIn(Mold[n - 1].r, v.end) && ptIn(Mnew[n - 1].r, v.end)) return false;
  }
  return true;
}

// the lowest zoom a shot may use: 1, or below on an extended plate (plates_meta.ext) — not under a full-stage effect drawn
// for the old 1920 × 1080 only (rain / snow without an area, a lights-out twin fade)
function zFloor(stage) {
  const m = (E.plates[stage.plate] || {}).ext, e = Array.isArray(m) ? m : m > 0 ? [m, m, m, m] : null;
  if (!e) return 1;
  if ((stage.objects || []).some((o) => (o.type === "precip" && !o.area) || o.type === "plate_fade")) return 1;
  return Math.max(1 / (1 + e[0] + e[2]), 1 / (1 + e[1] + e[3]));
}
function scaledCam(cam, k, dy, floor = 1) {
  const c = clone(cam), z = (v) => Math.max(floor, +(v * k).toFixed(3));
  if (c.from) { c.from = [c.from[0], c.from[1] + dy, z(c.from[2] || 1)]; c.to = c.to ? [c.to[0], c.to[1] + dy, z(c.to[2] || 1)] : undefined; if (!c.to) delete c.to; }
  if (c.keys) c.keys = c.keys.map(([t, p]) => [t, [p[0], p[1] + dy, z(p[2] || 1)]]);
  return c;
}
const isAccent = (cam) => cam.from && cam.to && (cam.to[2] || 1) / (cam.from[2] || 1) >= 1.18;
function readableIn(stage, M) {
  const R = M[2].r, area = (R[2] - R[0]) * (R[3] - R[1]);
  for (const o of stage.objects || []) {
    if (!READABLE.has(o.type)) continue;
    if (o.type === "screen" && !(o.lines || []).some((l) => String(l).trim())) continue;
    let x0, y0, x1, y1;
    if (o.quad) { const xs = o.quad.map((p) => p[0]), ys = o.quad.map((p) => p[1]); x0 = Math.min(...xs); x1 = Math.max(...xs) + (o.quad.length === 3 ? o.quad[1][0] - o.quad[0][0] : 0); y0 = Math.min(...ys); y1 = Math.max(...ys) + (o.quad.length === 3 ? o.quad[2][1] - o.quad[0][1] : 0); }
    else if (Number.isFinite(o.x)) { const w = o.w || 300, h = o.h || w * 1.6; x0 = o.x - w / 2; x1 = o.x + w / 2; y0 = o.y - h / 2; y1 = o.y + h / 2; }
    else continue;
    const ix = Math.max(0, Math.min(x1, R[2]) - Math.max(x0, R[0])), iy = Math.max(0, Math.min(y1, R[3]) - Math.max(y0, R[1]));
    if ((ix * iy) / area >= 0.05) return true;
  }
  return false;
}
// a shrink of the compressed size curve
const squeeze = (h) => (h <= 0.25 ? h : Math.min(0.45, 0.25 + (h - 0.25) * 0.55));

// camera moves for headroom / ankles at this framing
function compoShift(M) {
  let up = 0, downs = [];
  for (const F of M) {
    const b = subjectAt(F); if (!b) continue;
    const H = F.r[3] - F.r[1], room = (topOf(b) - F.r[1]) / H;
    if (room < 0.07 && b.y > F.r[1] + 0.3 * H) up = Math.max(up, (0.07 - room) * H);
    const below = b.y - F.r[3];
    if (below > 0 && below < 0.08 * b.h) downs.push(below + 0.03 * H);
  }
  if (up) return -up;
  if (downs.length * 2 >= M.length) return Math.max(...downs);
  return 0;
}

const rows = [];
let prevScene = null, run = 0;
const t0 = Date.now();
for (const s of shots) {
  // a shot fused into a Master Take: --fix measures + scales its OWN part-file camera (own clock), never the take camera (framing-take.mjs)
  const fb = args.fix ? fixBase(s, srcOf[s.id].s, origCam[s.id]) : { shot: s, cam: s.stage.cam || { from: [960, 540, 1] } };
  const cam = fb.cam, ms = fb.shot;
  const M = measure(ms, cam), h = sizeIn(M);
  const opener = s.scene != null && s.scene !== prevScene; // a scene (Situation Bar) opens on a new place / time
  prevScene = s.scene;
  const row = { id: s.id, plate: s.stage.plate, dur: durOf(s), h, opener, flags: compoFlags(M), M };
  if (args.fix && !cam.frame && !cam.follow) {
    const keep = ms.stage.look === "recap" ? "recap (re-staged from the previous episode: change its override, re-run recap-import)" : ms.stage.framing === "close" ? "marked close" : isAccent(cam) ? "accent" : readableIn(ms.stage, M) ? "readable" : null;
    let target = h;
    if (!keep && h > 0) target = opener ? Math.min(h, 0.25) : run >= 3 ? Math.min(h, 0.25) : squeeze(h);
    let best = null;
    const mv = movers(ms.stage), zf = zFloor(ms.stage);
    if (!keep && h > 0 && target < h * 0.97) {
      for (let k = target / h; k <= 1.0001; k += 0.04) {
        const c = scaledCam(cam, Math.min(1, k), 0, zf), Mn = measure(ms, c);
        if (revealOk(M, Mn, mv)) { best = { c, Mn, k: Math.min(1, k) }; break; }
      }
    }
    // headroom / ankles at the chosen framing (also for shots whose size stays)
    if (!keep) {
      const base = best || { c: cam, Mn: M, k: 1 }, dy = compoShift(base.Mn);
      if (Math.abs(dy) >= 6) {
        const c = scaledCam(cam, base.k, Math.round(dy), zf), Mn = measure(ms, c);
        if (revealOk(M, Mn, mv) && compoFlags(Mn).length <= compoFlags(base.Mn).length) best = { c, Mn, k: base.k, dy };
      }
    }
    row.keep = keep;
    // why a shot stays bigger than its target: the plate is already at zoom 1 (a closer plate than the shot needs), or a
    // wider frame would show someone the old one kept out
    const zMin = (c) => Math.min(...(c.keys ? c.keys.map((k) => k[1][2] || 1) : [c.from[2] || 1, (c.to || c.from)[2] || 1]));
    const endH = best ? sizeIn(best.Mn) : h;
    if (!keep && h > 0 && endH > target + 0.03) row.limit = zMin(best ? best.c : cam) <= zf + 0.001 ? "plate" : "reveal";
    const onDisk = JSON.stringify(srcOf[s.id].s.stage.cam);
    if (!best && origCam[s.id] && JSON.stringify(cam) !== onDisk) best = { c: cam, Mn: M }; // back to the plan
    if (best) { row.newH = sizeIn(best.Mn); row.newFlags = compoFlags(best.Mn); }
    if (best && JSON.stringify(best.c) !== onDisk) row.newCam = best.c;
    if (row.newCam && fb.take === "auto" && !camFits(row.newCam, durOf(s))) { console.log(`  ! ${s.id}: a camera with keys past the shot (take clock?) — not written`); delete row.newCam; }
  }
  const hh = row.newH ?? row.h;
  run = hh > 0.45 ? run + 1 : 0;
  rows.push(row);
}

function report(label, get) {
  const tot = rows.reduce((a, r) => a + (get(r) > 0 ? r.dur : 0), 0) || 1;
  const share = {};
  for (const [k] of SIZES) share[k] = 0;
  for (const r of rows) if (get(r) > 0) share[sizeOf(get(r))] += r.dur;
  const line = SIZES.map(([k]) => `${k} ${String(Math.round((100 * share[k]) / tot)).padStart(2)}% (target ${TARGET[k]})`).join(" · ");
  console.log(`${label}: ${line}`);
  const byPart = {};
  for (const r of rows) { const p = (r.id.match(/_s(\d+)_/) || [])[1]; if (p && get(r) > 0) (byPart[p] ||= []).push(get(r)); }
  console.log("  median size by part: " + Object.entries(byPart).map(([p, a]) => { a.sort((x, y) => x - y); return `P${p} ${Math.round(100 * a[Math.floor(a.length / 2)])}%`; }).join("  "));
  let r0 = 0, mx = 0, at = null;
  for (const r of rows) { if (get(r) > 0.6) { r0++; if (r0 > mx) { mx = r0; at = r.id; } } else r0 = 0; }
  console.log(`  longest run of close shots: ${mx}${at ? ` (ends ${at})` : ""}`);
  return share.close / tot;
}

console.log(`${rows.length} stage shots measured in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
const closeShare = report(args.fix ? "before" : "sizes", (r) => r.h);
if (args.fix) {
  report("after ", (r) => r.newH ?? r.h);
  const changed = rows.filter((r) => r.newCam);
  console.log(`${changed.length} cameras changed · kept: ${rows.filter((r) => r.keep === "marked close").length} marked close, ${rows.filter((r) => r.keep === "accent").length} accent pushes, ${rows.filter((r) => r.keep === "readable").length} readable screens/papers`);
  const lim = (w) => rows.filter((r) => r.limit === w);
  const byPlate = {};
  for (const r of lim("plate")) byPlate[r.plate] = (byPlate[r.plate] || 0) + r.dur;
  console.log(`still over target: ${lim("plate").length} shots because the plate is too close at zoom 1 (${Object.entries(byPlate).sort((a, b) => b[1] - a[1]).map(([p, d]) => `${p} ${Math.round(d)} s`).join(", ")}) · ${lim("reveal").length} to keep off-frame figures hidden`);
  const left = rows.filter((r) => (r.newFlags ?? r.flags).length);
  if (left.length) console.log(`composition still flagged: ${left.map((r) => `${r.id} (${(r.newFlags ?? r.flags).join(", ")})`).join(" · ")}`);
  if (args.list) for (const r of changed) console.log(`  ${r.id.padEnd(14)} ${sizeOf(r.h)} ${Math.round(r.h * 100)}% → ${sizeOf(r.newH)} ${Math.round(r.newH * 100)}%`);
  if (!args.dry && changed.length) {
    const bak = path.join(partsDir, "_preframe");
    fs.mkdirSync(bak, { recursive: true });
    const touched = new Set(changed.map((r) => srcOf[r.id].P));
    for (const P of touched) {
      const b = path.join(bak, path.basename(P.f));
      if (!fs.existsSync(b)) fs.copyFileSync(P.f, b);
    }
    for (const r of changed) srcOf[r.id].s.stage.cam = r.newCam;
    for (const P of touched) fs.writeFileSync(P.f, compactJson(P.j) + "\n");
    console.log(`wrote ${touched.size} part file(s) (old copies in h2/parts/_preframe/) — now run: node pipeline/run.mjs h2-merge <EP>`);
  }
} else {
  const bad = rows.filter((r) => r.flags.length);
  let r0 = 0, runs = [];
  for (const r of rows) { if (r.h > 0.6) { r0++; if (r0 === 2) runs.push(r.id); } else r0 = 0; }
  const openers = rows.filter((r) => r.opener && r.h > 0.25);
  if (bad.length) console.log(`composition: ${bad.map((r) => `${r.id} (${r.flags.join(", ")})`).join(" · ")}`);
  if (openers.length) console.log(`new place not opened wide (> 25 %): ${openers.map((r) => r.id).join(", ")}`);
  if (runs.length) console.log(`two close shots in a row, reaching: ${runs.join(", ")}`);
  if (args.list) for (const r of rows) console.log(`  ${r.id.padEnd(14)} ${sizeOf(r.h || 0)} ${Math.round((r.h || 0) * 100)}%${r.opener ? " (new place)" : ""}`);
  if (typeof args.json === "string") {
    fs.writeFileSync(path.resolve(args.json), JSON.stringify({
      shots: rows.length,
      closeShare: +closeShare.toFixed(4),
      composition: bad.map((r) => ({ code: "COMPO", id: r.id, msg: r.flags.join(", ") })),
      openers: openers.map((r) => ({ code: "OPENER", id: r.id, h: +r.h.toFixed(3) })),
      closeRuns: runs.map((id) => ({ code: "CLOSERUN", id })),
    }, null, 1));
  }
  process.exit((closeShare > 0.12 || bad.length) && !args.report ? 1 : 0);
}
