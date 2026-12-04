// H2 — the pop scan shared by pop-check.mjs (the gate) and unpop.mjs (the fixer), 2026-12-01 ("unpop" pass).
// popScan(E, shots, opts) looks at every `show` / `hide` step of every (collapsed) stage shot and returns the POPIN / VANISH rows (rules +
// strict exemptions: pop-check.mjs header). checkPlan(dir, opts) = the plan the way h2-merge builds it from the CURRENT part files, in memory:
// part stages over shots.json (hand-authored takes expanded), the Master Take compiler (cast.json `fuse_takes`), then the carry pass.
// (Before 2026-12-01 `pop-check --check` skipped the take compiler: a fused take's boundary entrants were checked as separate shots.)
import fs from "node:fs";
import path from "node:path";
import { camRect } from "./engine-node.mjs";
import { collapseTakes, takeIdAt, expandTakes } from "./takes.mjs";
import { fragmentIds } from "./part-overlay.mjs";

// drop_down (E039 prison kit: hangs from a duct / vent opening, then drops) added 2026-12-01 — E040 sh_s8_014 … were false POPINs
export const SAFE = /^(board|alight|get_out|get_in|emerge|wall_out|surface|climb_out|climb_cab|mount|dismount|rope|fast_rope|abseil|drop_in|drop_down|enter|exit)$/;

export async function checkPlan(dir, opts = {}) {
  const plan = JSON.parse(fs.readFileSync(path.join(dir, "shots.json"), "utf8"));
  const byId = Object.fromEntries(plan.shots.map((t) => [t.id, t])), pdir = opts.partsDir || path.join(dir, "h2", "parts");
  const over = { ...(opts.partFiles || Object.fromEntries(fs.readdirSync(pdir).filter((f) => /^p\d+\.json$/.test(f)).map((f) => [f, JSON.parse(fs.readFileSync(path.join(pdir, f), "utf8"))]))) };
  // opts.frag = { file, doc } (pop-check --with, part-overlay.mjs): a fight / fix fragment laid on last, as join-parts will splice it
  if (opts.frag) over[`~with:${opts.frag.file}`] = opts.frag.doc;
  const strip = (st) => { if (st && st.take) { const s2 = { ...st }; delete s2.take; delete s2.time; return s2; } return st; };
  // a shot fused at the last merge whose part stage is now the source again: drop the old take stamp first
  for (const t of plan.shots) if (t.stage && t.stage.take && t.stage.take.auto) t.stage = strip(t.stage);
  for (const P of Object.values(over)) for (const q of expandTakes(P.shots || [], byId)) {
    const t = byId[q.id]; if (!t) continue;
    if (q.stage !== undefined) t.stage = JSON.parse(JSON.stringify(q.stage)); // a copy: fuse / carry below must never write into the part files
    if (q.cut !== undefined) t.cut = q.cut; else delete t.cut;
  }
  const cast = JSON.parse(fs.readFileSync(path.join(dir, "h2", "cast.json"), "utf8"));
  // opts.scope = shot ids (2026-12-04, preview build view): fuse + carry only the scenes those shots are in. Both passes work inside one
  // scene (fuse-takes canFusePair and carry stop at a scene change; weather carry restarts per scene), so the scoped shots come out exactly
  // as the whole-episode pass makes them — in ~5 s instead of ~60 s on a 50-minute episode. Shots are changed in place: `plan` holds them.
  // opts.scopeParts = [N] → the shots of those parts; opts.scopeFrag → the fragment's shots (take members included)
  let sub = plan, scope = opts.scope || null;
  if (!scope && opts.scopeFrag && opts.frag) scope = [...(fragmentIds(plan, opts.frag) || [])];
  if (!scope && opts.scopeParts) { const P = new Set(opts.scopeParts.map(Number)); scope = plan.shots.filter((t) => P.has(Number(t.story_part))).map((t) => t.id); }
  if (scope) {
    const ids = new Set(scope), sc = new Set(plan.shots.filter((t) => ids.has(t.id)).map((t) => String(t.scene)));
    sub = { ...plan, shots: plan.shots.filter((t) => sc.has(String(t.scene))) };
  }
  if (cast.fuse_takes && opts.fuse !== false) {
    const { applyFuseTakes } = await import("./fuse-takes.mjs");
    applyFuseTakes(dir, sub, { report: false, quiet: true, ...(opts.parts ? { parts: opts.parts } : {}) });
  }
  // opts.carryOnly / opts.onCarry (carry --check): the carry pass's boundary report, its notes printed for the boundaries carryOnly picks
  const { applyCarry } = await import("./carry.mjs");
  const crep = applyCarry(dir, sub, { report: false, quiet: !opts.carryOnly, ...(opts.carryOnly ? { only: opts.carryOnly } : {}) });
  if (opts.onCarry) opts.onCarry(crep);
  return plan;
}

function inPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
export function openAt(open, t) {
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
export function doorBox(D, fh) {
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

// opts: part (story part), only (Set of collapsed shot ids), keys (Set of actor keys), collapsed (shots already collapsed), meta
export function popScan(E, shots, opts = {}) {
  const out = [], exempted = [], META = opts.meta || E.plates || {};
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
  for (const s of opts.collapsed ? shots : collapseTakes(shots)) {
    const st = s.stage; if (!st || !st.plate || (s.layout && s.layout !== "full") || !Array.isArray(st.actors)) continue;
    if (opts.part && s.story_part !== opts.part) continue;
    if (opts.only && !opts.only.has(s.id)) continue;
    const dur = Math.max(0.2, s.end - s.start), ev = [];
    for (const a of st.actors) {
      const k = a.key || a.who, steps = a.do || [];
      if (opts.keys && !opts.keys.has(k)) continue;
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
    const UP = E.H2Stage.UNPOP ? E.H2Stage.UNPOP.summary(S) : { enter: [], exit: [] };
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

      // 0. unpop pass (2026-12-01): a crowd hand-off — the actor takes a crowd member's place (enter) / becomes one (exit)
      if ((e.code === "POPIN" ? UP.enter : UP.exit).some((x) => x.key === e.k && Math.abs(x.t - e.t) < 0.06)) { recEx(e.code === "POPIN" ? "crowd_handoff" : "crowd_rejoin"); continue; }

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

      out.push({ xy: [cx, cy], h: fh, code: e.code, id: sidT, master: s.id, t: s.start + e.t, takeT: e.t, lt, who: e.k, msg: e.code === "POPIN" ? `appears inside the picture at ${lt.toFixed(2)} s (${Math.round(cx)}, ${Math.round(cy)}) — bring him in (walk in, a door, get_out, emerge …)` : `disappears inside the picture at ${lt.toFixed(2)} s — walk him out / through a door, get_in, or fade` });
    }
  }
  // a SWAP (one copy hides as the other shows, at the same moment and the same spot: a jumper becoming a stander) is seamless
  const swapped = new Set();
  for (const a of out) for (const b of out) if (a !== b && a.id === b.id && a.code === "VANISH" && b.code === "POPIN" && Math.abs(a.t - b.t) < 0.06 && a.xy && b.xy && Math.hypot(a.xy[0] - b.xy[0], a.xy[1] - b.xy[1]) < 0.35 * (a.h || 100)) { swapped.add(a); swapped.add(b); }
  for (let i = out.length - 1; i >= 0; i--) if (swapped.has(out[i])) out.splice(i, 1);
  out.sort((a, b) => a.t - b.t);
  return { rows: out, exempted };
}
