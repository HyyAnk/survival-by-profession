import { Euler, Quaternion } from "../vendor/three.module.js";
import { pivotFoot, reactionAt, reactionCue, reactionDuration, reactionHeading } from "./zombie-reaction.js";
import { searchAt, withSearch } from "./zombie-search.js";

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const rotation = (x, y, z) => new Quaternion().setFromEuler(new Euler(x, y, z));

// Stage the anticipation in available rest time. Never move a timed arrival,
// interrupt an authored look/contact or create a pause in a continuous pursuit.
export function planDepartures(track, hz) {
  const { segs, spec, ryaw } = track;
  const cues = [];
  if (spec.stir === false || spec.ride?.length || spec.board?.length || spec.alight?.length) return cues;
  for (let i = 1; i < segs.length; i++) {
    const prev = segs[i-1], next = segs[i], end = next.t0;
    if (!/^(z_idle|z_wander|z_shamble)$/.test(prev.clip.name) || !next.move ||
        !/^(z_chase|z_run)$/.test(next.clip.name) || next.stir === false || next.impact ||
        prev.drop || next.drop || prev.treadmill || next.treadmill || prev.y0 !== next.y0 ||
        next.t1 - end < .36 || end >= track.duration) continue;
    const rest = Math.max(prev.t0 + prev.fade, prev.move?.t1 ?? prev.t0);
    const angle = wrap(next.yawRaw - prev.yawRaw);
    const start = Math.max(rest, end - reactionDuration(angle));
    if (end - start < .34 + .15 * Math.abs(angle) ||
        Math.hypot(next.move.x1 - next.r0.x, next.move.z1 - next.r0.z) < .35) continue;
    const busy = c => c.t0 < end + .35 && (c.t1 ?? Infinity) > start;
    if ([track.look, track.reach, track.bite, track.adds].some(list => list.some(busy)) ||
        track.layers.some(layer => layer.segs.some(s => s.clip && busy(s))) ||
        track.hits.some(h => h.t < end + .35 && h.t + 1.4 > start)) continue;
    const cue = reactionCue(start, end, prev.yawRaw, next.soundYaw ?? next.yawRaw, next.yawRaw);
    // Keep the unwrapped table on its existing revolution, including turns at +/- pi.
    const first = Math.ceil(cue.pivot * hz);
    const base = ryaw[first] + wrap(cue.from - ryaw[first]);
    for (let j = first; j < ryaw.length && j / hz <= end + .22; j++)
      ryaw[j] = base + reactionHeading(cue, j / hz) - cue.from;
    cues.push({ ...cue, origin: next.r0 });
  }
  return cues;
}

export function departureAt(track, t) {
  return track.departures?.find(c => t >= c.start && t < c.end + .35);
}

export function actAttention(pose, track, t) {
  const cue = departureAt(track, t);
  const gaze = cue && reactionAt(cue, t, reactionHeading(cue, t));
  const attention = withSearch(gaze,searchAt(track.searches,t));
  if (!attention) return;
  const { weight, yaw, chest, tilt, launch, pitch = 0 } = attention;
  pose.q.headRot.multiply(rotation(pitch - .30 * weight, yaw, tilt));
  pose.q.lowSpineRot.multiply(rotation(0, .35 * chest, 0));
  pose.q.upChestRot.multiply(rotation(.16 * launch - .075 * weight, .65 * chest, 0));
  pose.q.shL.multiply(rotation(-.19 * launch, 0, 0));
  pose.q.shR.multiply(rotation(-.12 * launch, 0, 0));
}

// In-place turns use the normal foot IK targets. Hold each shoe in world
// space while the other travels around the stance, then release to gait IK.
export function departureFoot(track, foot, t) {
  const cue = departureAt(track, t);
  if (!cue?.steps || !track.lockFeet || t <= cue.pivot - .09 || t >= cue.end + .25) return null;
  const { lift, offset } = pivotFoot(cue, t, foot);
  const yaw = reactionHeading(cue, t) + offset;
  const u = (yaw - cue.from) / cue.turn;
  const locks = track.locks[foot];
  const before = locks.find(s => s.ta <= cue.pivot && s.tb >= cue.pivot);
  const after = locks.find(s => s.ta <= cue.end + .045 && s.tb >= cue.end + .045);
  // A short turn can finish inside the first stride. Let the shoe travel from
  // its pivot stance to the real landing instead of snapping to a mid-air pose.
  const landing = !after && before?.next;
  const release = landing && landing.ta > cue.end && landing.ta < cue.end + .25
    ? landing.ta - cue.end : .09;
  if (t >= cue.end + release) return null;
  const local = (lock, heading) => {
    if (!lock) return [(track.dims.hipX + .07) * (foot === "L" ? 1 : -1) * track.dims.scale,
      (foot === "L" ? -.04 : -.18) * track.dims.scale, 0];
    const dx = lock.x - cue.origin.x, dz = lock.z - cue.origin.z;
    return [Math.cos(heading)*dx - Math.sin(heading)*dz,
      Math.sin(heading)*dx + Math.cos(heading)*dz, wrap(lock.yaw - heading)];
  };
  const a = local(before, cue.from), b = local(after, cue.from + cue.turn);
  const [x, z, toe] = a.map((v,i) => v + (b[i]-v)*u);
  const k = Math.min(1, (t - cue.pivot + .09) / .09, (cue.end + release - t) / release);
  return { x: cue.origin.x + Math.cos(yaw)*x + Math.sin(yaw)*z,
    z: cue.origin.z - Math.sin(yaw)*x + Math.cos(yaw)*z, yaw: yaw + toe,
    height: track.dims.ankleH + .061 * lift, swing: lift > .005 || (!!landing && t > cue.end), w: k*k*(3-2*k) };
}
