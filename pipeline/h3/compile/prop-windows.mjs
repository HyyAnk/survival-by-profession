export function collectHardStowWindows(p, tActor, vehCompiled, D) {
  const wins = [];
  for (const r of vehCompiled?.riders?.get(p.id) || []) {
    if (r.seat === "seat_driver" || r.seat === "seat_rider") {
      wins.push({ a: r.t0, b: r.t1 ?? D, kind: "both", reason: "drive" });
    }
  }
  for (const s of tActor?.segs || []) {
    if (
      /^(ladder_|climb_ladder|climb_fence|rope_|climb_rope|wall_climb|mantle|swim|push_heavy|pick_floor)/.test(s.clip || "")
    ) {
      wins.push({ a: s.t0, b: s.arrive ?? Math.min(D, s.t0 + 2.5), kind: "both", reason: s.clip });
    }
  }
  const ups = [...(tActor?.upper || [])].sort((a, b) => a.t0 - b.t0);
  for (let i = 0; i < ups.length; i++) {
    const u = ups[i];
    if (!/^(carry_box|hand_over|reach_forward|phone_to_ear)$/.test(u.clip || "")) continue;
    const end = ups[i + 1]?.t0 ?? Math.min(D, u.t0 + 2.5);
    wins.push({ a: u.t0, b: end, kind: u.clip === "carry_box" ? "both" : "R", reason: u.clip });
  }
  return wins.sort((x, y) => x.a - y.a);
}

// Resolve ownership before merging. A left-hand item can remain in place
// through a right-only gesture, even if a later interval reserves both arms.
export function propWindows(windows, hand, item, fights) {
  const result = [];
  for (const win of windows) {
    if (win.kind !== "both" && win.kind !== hand) continue;
    if (win.reason === "carry_box" && item === "crate") continue;
    if (fights.some((f) => win.a < f.t1 && win.b > f.t0)) continue;
    const keep = win.reason === "phone_to_ear" && ["phone", "radio"].includes(item);
    const prev = result.at(-1);
    // A full round trip needs two 0.72 s clips plus both fade margins.
    if (prev && win.a <= prev.b + (keep && prev.keep ? 0.15 : 1.74)) {
      prev.b = Math.max(prev.b, win.b);
      prev.keep &&= keep;
    } else result.push({ a: win.a, b: win.b, keep });
  }
  return result;
}
