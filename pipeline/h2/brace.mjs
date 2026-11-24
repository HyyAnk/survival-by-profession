// H2 — BRACE: a steady ready stance while the dead are still coming (owner 2026-11-24, H2-E018 13:40: "while they wait for the dead to
// charge, the figures twitch non-stop; getting into position to fight they must be steady — even scared, a ready stance holds, it does
// not jerk and flail, the schoolboy above all").
// The plan writes one step on the figure: { t, brace: <seconds> | true | { dur, breath: "light"|"hard"|"spent", pose } } — the figure
// takes the pose (if given) and holds it, feet planted, breathing (hard by default), the engine's idle life / gaze / fear on top. It is
// NOT idle for the gates (fight-tempo GAP / WAIT, action-detail IDLE) while it lasts and no dead one is at arm's reach yet.
// Never fake "activity" with short gos back and forth or a pose rocking between two values: fight-read flags that as JITTER and
// `node pipeline/h2/unjig.mjs <ep dir>` turns it into a brace.
export const BRACE_MAX = 4; // s — a brace longer than this is a wait, not a brace
export const BRACE_NEAR = 1.5; // m — a dead one closer than this is ON the figure: no more bracing, it acts (action-detail IDLE)
const num = (v, dur) => (typeof v === "string" && /%$/.test(v) ? (parseFloat(v) / 100) * (dur || 0) : +v);
export function braceSpan(q, dur) {
  if (!q || q.brace === undefined || q.brace === false || q.brace === null) return null;
  const t = num(q.t, dur); if (!Number.isFinite(t)) return null;
  const b = q.brace, d = typeof b === "number" ? b : b && typeof b === "object" && Number.isFinite(+b.dur) ? +b.dur : BRACE_MAX;
  return [t, t + Math.max(0.2, Math.min(BRACE_MAX, d))];
}
export const braceOn = (A, t, dur) => (A && A.do || []).some((q) => { const s = braceSpan(q, dur); return s && t >= s[0] - 1e-6 && t <= s[1] + 1e-6; });
export const braceSpans = (A, dur) => (A && A.do || []).map((q) => braceSpan(q, dur)).filter(Boolean);

// JITTER: short gos that reverse direction 3+ times within 3.2 s (or twice within 2.4 s) with no blow / round / grab between them,
// gos to the spot the figure already stands on (walking in place), or ONE pose rocking its aim / lean A-B-A-B
const ACT = /^(strike|combo|fend|pin|trip|takedown|clinch|slam|shoot|gunfire|grip|kick|stab|shove|attack|bite|muzzle_shove|throw|throw_grenade|reload|pump|spray|swing|hit|dodge|duck|dry_fire|struggle|span|draw|swap|pick_up|drop|toss)$/;
export function jitterChains(A, h, opts = {}) {
  const L = (A.do || []).filter((q) => typeof q.t === "number").slice().sort((p, q) => p.t - q.t);
  const acts = L.filter((q) => Object.keys(q).some((k) => ACT.test(k))).map((q) => q.t);
  const actBetween = (a, b) => acts.some((t) => t > a + 1e-6 && t < b + 0.3);
  // the gos ARE the struggle (a foot wrenched out of a grate, a grip torn free): not a fidget
  const struggling = (a, b) => L.some((q) => q.struggle && q.t <= b && q.t + ((q.struggle && q.struggle.dur) || 1) + 0.5 >= a);
  const steps = []; let px = Number.isFinite(A.x) ? A.x : null, py = Number.isFinite(A.y) ? A.y : null;
  for (const q of L) {
    const g = q.go; if (!g || !Array.isArray(g.to)) continue;
    const fx = px ?? g.to[0], fy = py ?? g.to[1], dx = g.to[0] - fx, dy = g.to[1] - fy, dist = Math.hypot(dx, dy); px = g.to[0]; py = g.to[1];
    const short = dist > 1 && dist < 0.35 * h && !/^(jump|climb|crawl|low_crawl|z_crawl|slide|fly|swim|rope|fast_rope)/.test(g.gait || "walk");
    steps.push({ q, t: q.t, end: q.t + (g.dur || 0.5), sx: short ? Math.sign(Math.abs(dx) >= Math.abs(dy) ? dx : dy) : 0, from: [fx, fy] });
  }
  const out = [];
  // a go to the spot it already stands on, twice or more = walking in place
  const inPlace = steps.filter((s) => s.q.go && Math.hypot(s.q.go.to[0] - s.from[0], s.q.go.to[1] - s.from[1]) <= 1 && !s.q.go.face && !s.q.go.pose);
  if (inPlace.length >= 2) out.push({ kind: "steps", from: inPlace[0].from, t0: inPlace[0].t, t1: inPlace[inPlace.length - 1].end, steps: inPlace.map((s) => s.q), inPlace: true });
  for (let i = 0; i < steps.length; i++) {
    if (!steps[i].sx) continue;
    let j = i;
    while (j + 1 < steps.length && steps[j + 1].sx && steps[j + 1].sx === -steps[j].sx && steps[j + 1].t - steps[j].end < 0.9 && !actBetween(steps[j].t, steps[j + 1].t)) j++;
    // three steps (in / back / in) that end in a blow are the approach to it (a feint, a step in to swing): not a fidget
    const approach = j - i === 2 && acts.some((t) => t >= steps[j].t && t <= steps[j].end + 0.6);
    if (((j - i >= 3 && steps[j].t - steps[i].t <= 3.2 + (j - i - 3) * 0.8) || (j - i === 2 && steps[j].end - steps[i].t <= 2.4 && !approach)) && !struggling(steps[i].t, steps[j].end)) { out.push({ kind: "steps", from: steps[i].from, t0: steps[i].t, t1: steps[j].end, steps: steps.slice(i, j + 1).map((s) => s.q) }); i = j; }
  }
  // the pose rock = ONE pose whose aim / lean / numbers swing back and forth (aim_kneel aim 6 → -8 → 6 …). Two different poses
  // repeated (kick_wedge_wind / kick_wedge, pull / reach_forward, chop wind / chop) are work done twice — never a jitter.
  const baseOf = (p) => (typeof p === "string" ? p : p && typeof p === "object" ? `${p.base || ""}|${p.legs || ""}|${p.arms || ""}` : String(p));
  const ps = L.filter((q) => q.pose !== undefined && !Object.keys(q).some((k) => ACT.test(k))).map((q) => ({ q, t: q.t, v: JSON.stringify(q.pose), b: baseOf(q.pose) }));
  for (let i = 0; i + 3 < ps.length; i++) {
    if (!(ps[i].v === ps[i + 2].v && ps[i + 1].v === ps[i + 3].v && ps[i].v !== ps[i + 1].v && ps[i].b === ps[i + 1].b && ps[i + 3].t - ps[i].t <= 3.2) || actBetween(ps[i].t, ps[i + 3].t)) continue;
    let j = i + 3; while (j + 1 < ps.length && ps[j + 1].v === ps[j - 1].v && ps[j + 1].t - ps[j].t <= 1.0 && !actBetween(ps[j].t, ps[j + 1].t)) j++;
    out.push({ kind: "pose", t0: ps[i].t, t1: ps[j].t + 0.4, keep: ps[i].q.pose, steps: ps.slice(i + 1, j + 1).map((s) => s.q) }); i = j;
  }
  // the head snapping left / right / left (look steps whose side flips 3+ times within 3 s, nothing happening): a nervous tic, not a look
  const lk = L.filter((q) => Array.isArray(q.look) && Math.abs(q.look[0]) >= 0.3).map((q) => ({ q, t: q.t, sx: Math.sign(q.look[0]) }));
  for (let i = 0; i < lk.length; i++) {
    let flips = 0, j = i, last = lk[i].sx; const keep = [];
    while (j + 1 < lk.length && lk[j + 1].t - lk[i].t <= 3.0 && !actBetween(lk[j].t, lk[j + 1].t)) { j++; if (lk[j].sx !== last) { flips++; last = lk[j].sx; } }
    if (flips >= 3) { out.push({ kind: "look", t0: lk[i].t, t1: lk[j].t + 0.3, steps: lk.slice(i + 1, j + 1).map((x) => x.q) }); i = j; }
  }
  return out;
}
