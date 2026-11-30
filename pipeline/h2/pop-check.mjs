#!/usr/bin/env node
// H2 — nobody pops in or vanishes in the middle of the picture (owner 2026-11-24, H2-E018 27:58: "the schoolboy and a dead one suddenly
// appear — why does the engine so often forget people or make them pop in?"). The engine draws what the plan says; a plan that SHOWS an
// actor (`show: true`, or an actor that starts `hidden`) or HIDES one (`hide: true`) mid-shot makes him appear / disappear on the spot.
// For every such step this mounts the shot and looks at the frame just after it:
//   POPIN   he shows up inside the picture (more than 6 % in from every edge) — bring him in: walk / run in from off-frame, out of a door
//           (a hinge / rolldoor), out of a vehicle (`alight` / `get_out`), up through the floor (`emerge`), out of a wall (`wall_out`), out of the
//           water (`surface`), down a rope … or start him in the shot from t 0
//   VANISH  he disappears inside the picture without leaving it — walk him out of frame / through a door, `get_in` a vehicle, or `fade`
// A show / hide at the same moment on two copies of one person (a rider ↔ his twin on foot) is the vehicle case: use `get_out` / `get_in`.
// Strict false-positive exemptions (2026-11-30 P0):
//   - Painted-open door (`plates_meta.doors[k].painted === "open"`) or already-open door object: ONLY exempted when the actor also MOVES
//     out of the doorway after POPIN (or moved into the doorway before VANISH); appearing stationary in the doorway still flags POPIN.
//   - Opaque foreground plate cut-out (`fg`, alpha >= 0.85, z > feet y): ONLY exempted when the actor's ENTIRE body (head rim, shoulders,
//     hip, hands, feet) is covered at the show/hide instant.
//   node pipeline/h2/pop-check.mjs <ep dir> [--check] [--part N] [--report] [--json out.json] [--dump-exempt out.json]
import fs from "node:fs";
import path from "node:path";
import { loadEngine, camRect } from "./engine-node.mjs";
import { collapseTakes, takeIdAt } from "./takes.mjs"; // Master Take (round 3): a take is checked once, on its own clock

const args = process.argv.slice(2), dir = path.resolve(args.find((a) => !a.startsWith("--")) || ".");
const opt = (k) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : undefined; };
const plan = JSON.parse(fs.readFileSync(path.join(dir, "shots.json"), "utf8")), part = opt("part") ? +opt("part") : null;
// --check: the part files' CURRENT stages over shots.json in memory (+ the carry pass) — writes nothing, for agents fixing parts in parallel
if (args.includes("--check")) {
  const byId = Object.fromEntries(plan.shots.map((t) => [t.id, t])), pdir = path.join(dir, "h2", "parts");
  for (const f of fs.readdirSync(pdir).filter((f) => /^p\d+\.json$/.test(f))) for (const q of JSON.parse(fs.readFileSync(path.join(pdir, f), "utf8")).shots || []) {
    const t = byId[q.id]; if (!t) continue; if (q.stage !== undefined) t.stage = q.stage; if (q.cut !== undefined) t.cut = q.cut; else delete t.cut;
  }
  const { applyCarry } = await import("./carry.mjs"); applyCarry(dir, plan, { report: false, quiet: true });
}
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const SAFE = /^(board|alight|get_out|get_in|emerge|wall_out|surface|climb_out|climb_cab|mount|dismount|rope|fast_rope|abseil|drop_in|enter|exit)$/;
const E = loadEngine(dir), out = [], exempted = [];
const META = E.plates || {}; // loadPlatesMeta already merges h2/fg/<plate>.json + plates_meta.json

function inPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
function openAt(open, t) {
  if (typeof open === "number") return open;
  if (!Array.isArray(open) || !open.length) return null;
  const K = open.filter((k) => Array.isArray(k) && typeof k[0] === "number" && typeof k[1] === "number").sort((a, b) => a[0] - b[0]);
  if (!K.length) return null;
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) {
    if (t <= K[i][0]) {
      const u = (t - K[i - 1][0]) / Math.max(1e-6, K[i][0] - K[i - 1][0]);
      return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * u;
    }
  }
  return K[K.length - 1][1];
}
function doorBox(D, fh) {
  const q = Array.isArray(D?.quad) && D.quad.length >= 3 ? D.quad : Array.isArray(D?.open) && D.open.length >= 3 ? D.open : null;
  if (!q) return null;
  const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const pad = Math.max(0.6 * (x1 - x0), 0.5 * fh);
  return { x0, x1, y0, y1, pad };
}
function inDoorBox(box, x, y, fh) {
  return !!box && x > box.x0 - box.pad && x < box.x1 + box.pad && y >= box.y0 - 0.35 * fh && y <= box.y1 + 0.85 * fh;
}
// Every visible body point of actor A at its current rendered state (stage px)
function bodyPoints(A, c, fh) {
  const hs = A.hsNow || c.sNow || 1, f = c.face || 1;
  const map = (pt) => [c.x + f * pt[0] * hs, c.y + pt[1] * hs];
  const J = A.J;
  if (J && J.head && Array.isArray(J.head.c)) {
    const pts = [];
    const hc = J.head.c, hr = J.head.r || 10;
    pts.push(map(hc), map([hc[0], hc[1] - hr]), map([hc[0] - hr, hc[1]]), map([hc[0] + hr, hc[1]]));
    if (Array.isArray(J.hip)) pts.push(map(J.hip));
    if (Array.isArray(J.neck)) pts.push(map(J.neck));
    for (const arr of [J.sh, J.hand, J.foot]) if (Array.isArray(arr)) for (const p of arr) if (Array.isArray(p)) pts.push(map(p));
    return pts;
  }
  const hw = 0.22 * fh;
  return [
    [c.x - hw, c.y - 0.1 * fh], [c.x + hw, c.y - 0.1 * fh],
    [c.x - hw, c.y - 0.5 * fh], [c.x + hw, c.y - 0.5 * fh],
    [c.x - hw, c.y - 0.95 * fh], [c.x + hw, c.y - 0.95 * fh],
  ];
}
// Check whether the actor genuinely walks/moves out of (POPIN) or into (VANISH) a static doorway
function movesThroughDoorway(S, sStart, dur, key, code, tEvent, x0, y0, fh, box) {
  const probes = code === "POPIN"
    ? [Math.min(dur - 0.01, tEvent + 0.55), Math.min(dur - 0.01, tEvent + 1.15)]
    : [Math.max(0.01, tEvent - 0.55), Math.max(0.01, tEvent - 1.15)];
  const minMove = Math.max(25, 0.28 * fh);
  for (const tp of probes) {
    if (Math.abs(tp - tEvent) < 0.12) continue;
    try { E.render(S, tp, sStart + tp); } catch { continue; }
    const A2 = S.actors[key], c2 = A2 && A2.cur;
    if (!c2 || c2.hidden || !Number.isFinite(c2.x)) continue;
    const dist = Math.hypot(c2.x - x0, c2.y - y0);
    const leftBox = box ? !inDoorBox(box, c2.x, c2.y, fh) : false;
    if (dist >= minMove || (leftBox && dist >= 14)) return true;
  }
  return false;
}

for (const s of collapseTakes(plan.shots)) {
  const st = s.stage; if (!st || !st.plate || (s.layout && s.layout !== "full") || !Array.isArray(st.actors)) continue;
  if (part && s.story_part !== part) continue;
  const dur = Math.max(0.2, s.end - s.start), ev = [];
  for (const a of st.actors) {
    const k = a.key || a.who, steps = a.do || [];
    const safe = (t) => steps.some((q) => Math.abs((q.t ?? 0) - t) < 0.6 && Object.keys(q).some((x) => SAFE.test(x)));
    const seen = new Set();
    for (const q of steps) {
      if (typeof q.t !== "number" || q.t < 0.05 || q.t > dur - 0.05) continue;
      if (q.show && !safe(q.t)) {
        const dk = `P:${Math.round(q.t * 20)}`;
        if (!seen.has(dk)) { seen.add(dk); ev.push({ k, t: q.t, code: "POPIN" }); }
      }
      if (q.hide && !q.fade && !safe(q.t)) {
        const dk = `V:${Math.round(q.t * 20)}`;
        if (!seen.has(dk)) { seen.add(dk); ev.push({ k, t: q.t, code: "VANISH" }); }
      }
    }
  }
  if (!ev.length) continue;
  let S; try { S = E.mountShot(s, dur); } catch { continue; }
  const pm = META[st.plate] || {};
  const fgOff = new Set(st.fgOff || []);
  const fgs = ((pm.fg || []).filter((f) => !fgOff.has(f.id))).concat(st.fg || []).filter((f) => (f.alpha ?? 1) >= 0.85 && Array.isArray(f.poly) && f.poly.length >= 3);
  const portals = Array.isArray(pm.portals || pm.entries) ? (pm.portals || pm.entries) : Object.values(pm.portals || pm.entries || {});
  for (const e of ev) {
    if (e.code === "POPIN") {
      // If the actor was already visible immediately before `show: true`, the step is a no-op (nothing popped in)
      const tBef = Math.max(0, e.t - 0.03);
      try {
        E.render(S, tBef, s.start + tBef);
        const Ab = S.actors[e.k], cb = Ab && Ab.cur;
        if (cb && !cb.hidden) continue;
      } catch {}
    }
    const tt = e.code === "POPIN" ? e.t + 0.03 : Math.max(0, e.t - 0.03);
    try { E.render(S, tt, s.start + tt); } catch { continue; }
    const A = S.actors[e.k], c = A && A.cur; if (!c || c.hidden || !Number.isFinite(c.x)) continue;
    const cx = c.x, cy = c.y;
    const r = camRect(S).r, w = r[2] - r[0], h = r[3] - r[1], m = 0.06;
    const inside = cx > r[0] + m * w && cx < r[2] - m * w && cy > r[1] + m * h && cy < r[3] + 0.25 * h; // feet may be below the frame
    if (!inside) continue;
    const fh = 100 * (A.hsNow || c.sNow || 1) * ((A.spec && A.spec.height) || 1); if (fh < 0.04 * h) continue;
    const sidT = takeIdAt(s, e.t), lt = e.t - ((s.takeShots || []).find((x) => x.id === sidT) || { off: 0 }).off;
    const recEx = (reason) => exempted.push({ code: e.code, id: sidT, master: s.id, t: +(s.start + e.t).toFixed(3), lt: +lt.toFixed(3), takeT: +e.t.toFixed(3), who: e.k, plate: st.plate, xy: [Math.round(cx), Math.round(cy)], reason });

    // 1. Completely hidden behind opaque foreground plate cut-outs (EVERY body point covered by an fg polygon in front of feet)
    if (fgs.length) {
      const pts = bodyPoints(A, c, fh);
      if (pts.length && pts.every(([px, py]) => fgs.some((f) => f.z > cy && inPoly(px, py, f.poly)))) { recEx("fg_full_cover"); continue; }
    }

    // 2. Explicit static portals / openings declared in plates_meta (must also move through it)
    const portalHit = portals.find((p) => {
      const px = Array.isArray(p) ? p[0] : p?.x, py = Array.isArray(p) ? p[1] : p?.y;
      const pr = (Array.isArray(p) ? p[2] : p?.r) ?? Math.max(85, 0.75 * fh);
      return Number.isFinite(px) && Number.isFinite(py) && Math.hypot(cx - px, cy - py) <= pr;
    });
    if (portalHit && movesThroughDoorway(S, s.start, dur, e.k, e.code, e.t, cx, cy, fh, null)) { recEx("portal_move"); continue; }

    // 3. Door objects on the shot: moving within ±0.8 s (original rule) OR already open + actor moves through the doorway
    const doorObjs = (st.objects || []).filter((o) => /^(hinge|rolldoor|slidedoor|doors|shutter|door_hands|oak_doors|fire_door|lift_car)$/.test(o.type));
    let doorOk = false, doorWhy = null;
    for (const o of doorObjs) {
      const movedNear = (Array.isArray(o.open) ? o.open : []).some((kk) => Array.isArray(kk) && Math.abs(kk[0] - e.t) < 0.8);
      const ov = openAt(o.open, e.t);
      const isOpenNow = ov != null && ov > 0.15;
      if (!movedNear && !isOpenNow) continue;
      let x0 = null, x1 = null, box = null;
      const D = typeof o.door === "string" && pm.doors && pm.doors[o.door];
      if (D && Array.isArray(D.quad)) { const xs = D.quad.map((q) => q[0]); x0 = Math.min(...xs); x1 = Math.max(...xs); box = doorBox(D, fh); }
      else if (Number.isFinite(o.x)) { x0 = o.x; x1 = o.x + (Number.isFinite(o.w) ? o.w : 0); }
      const nearX = x0 == null || (cx > x0 - Math.max(0.6 * (x1 - x0), 0.5 * fh) && cx < x1 + Math.max(0.6 * (x1 - x0), 0.5 * fh));
      const near = box ? inDoorBox(box, cx, cy, fh) : nearX;
      if (!near) continue;
      if (movedNear) { doorOk = true; break; }
      if (isOpenNow && movesThroughDoorway(S, s.start, dur, e.k, e.code, e.t, cx, cy, fh, box)) { doorOk = true; doorWhy = `open_door_obj:${o.door || o.type}`; break; }
    }
    if (doorOk) { if (doorWhy) recEx(doorWhy); continue; }

    // 4. Plate door explicitly marked painted: "open" (unless held shut by a door object) — ONLY if actor moves out of / into the doorway
    let paintedHit = null;
    for (const [dn, D] of Object.entries(pm.doors || {})) {
      if (!D || D.painted !== "open") continue;
      const heldShut = doorObjs.some((o) => o.door === dn && openAt(o.open, e.t) != null && openAt(o.open, e.t) <= 0.08);
      if (heldShut) continue;
      const box = doorBox(D, fh);
      if (inDoorBox(box, cx, cy, fh) && movesThroughDoorway(S, s.start, dur, e.k, e.code, e.t, cx, cy, fh, box)) {
        paintedHit = dn;
        break;
      }
    }
    if (paintedHit) { recEx(`painted_open_door:${paintedHit}`); continue; }

    out.push({ xy: [cx, cy], h: fh, code: e.code, id: sidT, t: s.start + e.t, who: e.k, msg: e.code === "POPIN" ? `appears inside the picture at ${lt.toFixed(2)} s (${Math.round(cx)}, ${Math.round(cy)}) — bring him in (walk in, a door, get_out, emerge …)` : `disappears inside the picture at ${lt.toFixed(2)} s — walk him out / through a door, get_in, or fade` });
  }
}
// a SWAP (one copy hides as the other shows, at the same moment and the same spot: a jumper becoming a stander) is seamless
const swapped = new Set();
for (const a of out) for (const b of out) if (a !== b && a.id === b.id && a.code === "VANISH" && b.code === "POPIN" && Math.abs(a.t - b.t) < 0.06 && a.xy && b.xy && Math.hypot(a.xy[0] - b.xy[0], a.xy[1] - b.xy[1]) < 0.35 * (a.h || 100)) { swapped.add(a); swapped.add(b); }
for (let i = out.length - 1; i >= 0; i--) if (swapped.has(out[i])) out.splice(i, 1);
out.sort((a, b) => a.t - b.t);
for (const o of out) console.log(`${o.code.padEnd(7)} ${o.id.padEnd(14)} ${mmss(o.t)}  ${String(o.who).padEnd(10)} ${o.msg}`);
const by = {}; for (const o of out) by[o.code] = (by[o.code] || 0) + 1;
console.log(`pop-check: ${out.length ? Object.entries(by).map(([k, v]) => `${k} ${v}`).join(" · ") : "clean"}`);
if (opt("json")) fs.writeFileSync(opt("json"), JSON.stringify(out.map(({ xy, h, ...o }) => o), null, 1));
if (opt("dump-exempt")) fs.writeFileSync(opt("dump-exempt"), JSON.stringify(exempted, null, 1));
process.exit(out.length && !args.includes("--report") ? 1 : 0);
