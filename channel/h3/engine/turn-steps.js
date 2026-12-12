import { smooth01, lerp } from "./motion.js";

// A sharp change of heading can rotate an unplanted shoe across the floor
// even when the gait clock hardly advances. Keep existing support intervals.
const upright = /^(?:idle(?:_alert)?|stand_relaxed|walk|aim_walk|strafe_[lr]|back_step|brace|brace_low)$/;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export function planTurns(track, rootAt, freeFoot) {
  const {segs, dims, spec} = track;
  if (!track.lockFeet || track.zombie || spec.ride?.length || spec.board?.length || spec.alight?.length) return [];
  const plans = [];
  for (let i = 1; i < segs.length; i++) {
    const prev = segs[i-1], next = segs[i], t = next.t0;
    if (![prev, next].every(s => upright.test(s.clip?.name) && !s.drop) ||
        t - prev.t0 < .56 || next.t1 - t < .56) continue;
    const a = rootAt(track, t-.26), b = rootAt(track, t+.26);
    const angle = wrap(b.yaw - a.yaw);
    if (Math.abs(angle) < 1.42 || Math.abs(b.y - a.y) > .002 ||
        Math.hypot(b.x-a.x,b.z-a.z) > .21 * dims.scale) continue;
    const pair = ["L","R"].map(foot => freeSwing(track, foot, t, freeFoot)).filter(Boolean);
    if (pair.length === 2) {
      // One shoe must finish its arc before the opposite one takes off.
      const [first, last] = angle > 0 ? pair : pair.reverse();
      const transfer = (first.start + last.end) / 2;
      first.land = Math.min(first.end, transfer);
      last.lift = Math.max(last.start, transfer);
    } else if (pair.length) {
      const p = pair[0], other = track.locks[p.foot === "L" ? "R" : "L"];
      const support = other.map(k => [Math.max(k.ta,p.start),Math.min(k.tb,p.end)])
        .sort(([a,b],[c,d]) => (d-c)-(b-a))[0];
      if (!support) continue;
      [p.lift,p.land] = support;
    }
    if (pair.every(p => p.land - p.lift >= .145)) plans.push(...pair);
  }
  return plans;
}

function freeSwing(track, foot, t, freeFoot) {
  const locks = track.locks[foot];
  const before = locks.findLast(k => k.ta <= t);
  const after = locks.find(k => k.ta > t);
  if (before?.tb >= t || before?.next || track.reach.some(r => r.limb === "foot"+foot &&
      r.t0 < t+.28 && r.t1 > t-.28)) return null;
  const start = Math.max(t-.27,before?.tb ?? 0);
  const end = Math.min(t+.27,after?.ta ?? track.duration);
  if (end-start < .18) return null;
  const anchor = (at, lock) => {
    if (lock) return { x:lock.x, z:lock.z, yaw:lock.yaw };
    const { ankle, yaw } = freeFoot(track, at, foot);
    return { x:ankle.x, z:ankle.z, yaw };
  };
  const a = anchor(start, before?.tb === start && before);
  const b = anchor(end, after?.ta === end && after);
  const distance = Math.hypot(b.x-a.x,b.z-a.z) / track.dims.scale;
  if (distance < .075 || distance > .85) return null;
  // Sweep around the stance foot on large reversals, never straight through it.
  const middle = freeFoot(track,t,foot).ankle;
  return { foot, start, end, lift:start, land:end, a, b, middle, distance, floor:track.dims.ankleH };
}

export function turnStep(plans, foot, t) {
  const p = plans?.find(s => s.foot === foot && t > s.start && t < s.end);
  if (!p) return null;
  const { start, end, a, b, middle, distance, floor } = p;
  const u = smooth01((t-p.lift)/(p.land-p.lift));
  const arc = 4*u*(1-u);
  const sweep = axis => lerp(a[axis],b[axis],u) + arc*(middle[axis]-(a[axis]+b[axis])*.5);
  return { x:sweep("x"), z:sweep("z"), yaw:a.yaw+wrap(b.yaw-a.yaw)*u,
    height:floor+Math.min(.095,.04+distance*.12)*arc ** .72, swing:arc>.005,
    w:smooth01(Math.min(t-start,end-t)/.065) };
}
