// H2 — SFX that the merge adds by itself (motion 28 slow-motion whoosh in / release, motion 29 notice sting), kept idempotent.
// 2026-11-30 (H2-E040 32:09: one suspense sting played 27× at once, +16 dBFS in its segment stem, clipped in the render):
// a part file shot without its own `sfx` kept the shots.json list from the previous merge, and every h2-merge pushed the auto cues
// again — E037 / E039 / E040 carried 15–27 copies. Now every merge strips the old auto cues (`_m28` / `_m29`) and adds them once.
//   stripAutoSfx(t)  remove every cue the merge made (planner cues stay)
//   addAutoSfx(t)    add this shot's auto cues from its stage (call after stripAutoSfx)
//   stackedSfx(t)    planner + auto cues that sit on top of each other (same name, same time ± 10 ms) → [{ name, at, n }]
import { slowPlan, stageToShot } from "./slowmo.mjs";

export const isAutoSfx = (c) => !!c && typeof c === "object" && !!(c._m28 || c._m29);

export function stripAutoSfx(t) {
  if (Array.isArray(t.sfx)) t.sfx = t.sfx.filter((c) => !isAutoSfx(c));
  return t;
}

export function addAutoSfx(t) {
  const st = t.stage;
  if (!st) return t;
  // motion 28 slow motion: each window gets a whoosh in + a release out (`sfx: false` on the window = none)
  if (st.slowmo && !st.time) {
    const { W } = slowPlan(st.slowmo);
    for (const w of W) if (w.sfx) {
      if (w.burst > 1.25) (t.sfx ||= []).push({ name: "whoosh-short", at: +Math.max(0, w.tb0).toFixed(3), vol: 0.44, desc: "fast rush-in burst whoosh before slow-motion brake", _m28: true });
      (t.sfx ||= []).push(
        { name: "slowmo-whoosh-in", at: +Math.max(0, w.t0 - 0.2).toFixed(3), vol: 0.5, desc: "cinematic slow motion transition: a deep soft whoosh that sinks in pitch and muffles, airy low boom tail, no music", _m28: true },
        { name: "slowmo-release", at: +Math.max(0, w.t2 - 0.12).toFixed(3), vol: 0.42, desc: "cinematic slow motion ending: a short reversed air swell rushing back up to normal speed, clean, no music", _m28: true });
    }
  }
  // motion 29 suspense: a `notice` step (the moment someone sees the threat) gets a sting (`sting: false` on the step = none)
  // one sting per moment: several people noticing together (H2-E041 sh_s8_041: 6 actors → 6 stacked stings, a clipped stem) = ONE sting
  const stings = [];
  if (Array.isArray(st.actors)) for (const A of st.actors) for (const q of A.do || []) {
    if (q.notice === undefined || !q.notice || (typeof q.notice === "object" && q.notice.sting === false) || typeof q.t !== "number") continue;
    const at = st.slowmo && !st.time ? stageToShot(st.slowmo, q.t) : q.t;
    if (stings.some((s) => Math.abs(s - at) < 1.5)) continue;
    stings.push(at);
    (t.sfx ||= []).push({ name: "suspense-sting", at: +Math.max(0, at - 0.05).toFixed(3), vol: 0.5, desc: "horror film suspense sting: a sudden low string stab with a sharp metallic scrape on top, dying away in two seconds, no music bed", _m29: true });
  }
  return t;
}

export function stackedSfx(t) {
  const seen = new Map();
  for (const c of t.sfx || []) {
    if (!c || typeof c !== "object" || typeof c.at !== "number") continue;
    const k = `${c.name}@${Math.round(c.at * 100)}`;
    const e = seen.get(k) || { name: c.name, at: c.at, n: 0 };
    e.n++;
    seen.set(k, e);
  }
  return [...seen.values()].filter((e) => e.n > 1);
}
