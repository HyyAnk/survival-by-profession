// H3 motion: two-wheeler stunts (wave 6c-2) — a vehicle spec's `stunts` list, laid over its driven path by vehicleAt
// (motion-vehicle.js), so the frame, the seats, the riders' rides and reaches all follow:
//   { kind: "skid",    t0, t1, side: "right" | "left", angle: 35 }  the rear swings out to `side` about the front wheel's
//                                                                     contact (hard on the brake: the path should slow to a
//                                                                     stop by t1); it stays at that angle (`release`: back by then)
//   { kind: "wheelie", t0, t1, angle: 28 }                            the front comes up about the rear wheel's contact
//   { kind: "stoppie", t0, t1, angle: 14 }                            the rear comes up about the front wheel's contact
//   { kind: "jump",    t0, t1, h: 0.9 }                               off the ground at t0, lands at t1 (nose up at the lip,
//                                                                     level in the air, a dip in the forks on landing)
//                      ramp: true | { len: 2.4, h: 0.5, w: 1.3 }      off a kicker ramp (drawn by bike-decor.js): up its slope,
//                                                                     its lip where the rear tyre leaves at t0, an arc to t1
//   { kind: "crash",   t, side: "left" | "right", mu: 0.9, spin: 0.6 }  it goes down onto `side` and slides along the way it
//                                                                     was going until friction stops it (the authored path after
//                                                                     t is not used); every rider on it is thrown (motion-board.js)
// Pure functions of (spec, t): the same spec gives the same picture.
import { vehicleGeo } from "./vehicle-geo.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
const easeOut = (u) => 1 - (1 - clamp(u, 0, 1)) ** 3;
const easeIn = (u) => clamp(u, 0, 1) ** 2;
const DEG = Math.PI / 180, G = 9.81;
// (lying on its side a motorbike rests on its bar end, its peg and its engine — some degrees short of flat)
const LIE = 78 * DEG;

const listOf = (spec) => (Array.isArray(spec && spec.stunts) ? spec.stunts : []);
/** The crash of a vehicle spec (or null). */
export const crashOf = (spec) => listOf(spec).find((s) => s && s.kind === "crash") || null;
/** True once it has gone down (from the crash's t on). */
export const crashedAt = (spec, t) => { const c = crashOf(spec); return !!c && t >= c.t; };

const CACHE = new WeakMap();
function prep(spec, base, sc) {
  let o = CACHE.get(spec);
  if (o) return o;
  const g = vehicleGeo(spec);
  const J = (g && g.joints) || {};
  const zf = (J.wheel_f ? J.wheel_f.pivot[2] : 0.7) * sc, zr = (J.wheel_r ? J.wheel_r.pivot[2] : -0.7) * sc;
  // the points it can lie on (scaled model metres): the tyres' sides, every anchor out to the side (pegs, grips, mirrors)
  const pts = [];
  const R = (g ? g.wheelR : 0.32) * sc;
  for (const z of [zf, zr]) for (const x of [-0.05, 0.05]) pts.push([x * sc, R], [x * sc, 0]);
  for (const a of Object.values((g && g.anchors) || {})) if (Math.abs(a.pos[0]) > 0.1 && a.pos[1] > 0.1) pts.push([a.pos[0] * sc, a.pos[1] * sc]);
  o = { zf, zr, pts, crash: null };
  const c = crashOf(spec);
  if (c) {
    const p0 = base(c.t);
    const v0 = Math.max(0.5, p0.speed), mu = c.mu ?? 0.9, a = mu * G;
    const T = v0 / a, D = (v0 * v0) / (2 * a);
    const side = c.side === "right" ? -1 : 1; // (+1: onto its left, +x)
    o.crash = { t: c.t, p0, v0, a, T, D, side, spin: (c.spin ?? 0.6) * side * (p0.vel < 0 ? -1 : 1), fall: c.fall ?? 0.42 };
  }
  CACHE.set(spec, o);
  return o;
}
/** How far up the frame must be so that nothing goes under the ground at this roll. */
const liftFor = (o, roll) => {
  const c = Math.cos(roll), s = Math.sin(roll);
  let low = 0;
  for (const [x, y] of o.pts) low = Math.min(low, x * s + y * c);
  return -low;
};

/**
 * Lay the stunts over a place `p` from vehicleAt (mutated + returned): x, z, yaw, roll, pitch, speed, vel, dist, and `y`
 * (the frame lifted off the ground). `base(t)` = the plain place at another time (no stunts), `sc` = the model's scale.
 */
// ---- the kicker ramp of a jump (`ramp: true | { len: 2.4, h: 0.5, w: 1.3 }`): its lip is where the rear tyre leaves at t0
const RAMPS = new WeakMap();
/** A jump's ramp: { len, h, w, slope, lipDist, lipX, lipZ, yaw, tEnter, y0, vy0, g, pitch0 } (cached per stunt). */
export function rampOf(spec, s, base, sc = 1) {
  let R = RAMPS.get(s);
  if (R) return R;
  const o = prep(spec, base, sc);
  const r = typeof s.ramp === "object" ? s.ramp : {};
  const len = r.len ?? 2.4, h = r.h ?? 0.5, w = r.w ?? 1.3, slope = h / len;
  const p0 = base(s.t0), lipDist = p0.dist + o.zr;
  const fx = Math.sin(p0.yaw), fz = Math.cos(p0.yaw);
  // (the time its front tyre reaches the foot of the ramp: from there the climb is laid on)
  let lo = s.t0 - 6, hi = s.t0;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (base(m).dist + o.zf < lipDist - len) lo = m; else hi = m; }
  R = { len, h, w, slope, lipDist, lipX: p0.x + fx * o.zr, lipZ: p0.z + fz * o.zr, yaw: p0.yaw, tEnter: hi };
  const at0 = rampSit(o, R, p0.dist);
  const T = Math.max(0.2, s.t1 - s.t0);
  R.y0 = at0.y; R.pitch0 = at0.pitch; R.vy0 = Math.max(0.5, p0.speed) * slope;
  R.g = Math.max(3, (2 * (R.y0 + R.vy0 * T)) / (T * T));
  RAMPS.set(s, R);
  return R;
}
// (on the ramp: each tyre on the slope (the front past the lip still on the slope's line), the frame through the two)
function rampSit(o, R, dist) {
  const foot = R.lipDist - R.len;
  const surf = (x) => (x <= foot ? 0 : R.h * ((x - foot) / R.len));
  const yf = surf(dist + o.zf), yr = surf(dist + o.zr);
  const pitch = -Math.asin(clamp((yf - yr) / (o.zf - o.zr), -0.9, 0.9));
  return { y: yf + o.zf * Math.sin(pitch), pitch };
}

export function applyStunts(spec, t, p, base, sc = 1) {
  const L = listOf(spec);
  if (!L.length) return p;
  const o = prep(spec, base, sc);
  p.y = 0;
  const C = o.crash;
  if (C && t >= C.t) {
    // down and sliding: along the heading it had, slowing evenly; it turns a little about itself as it goes
    const tau = t - C.t, run = Math.min(tau, C.T);
    const s = C.v0 * run - 0.5 * C.a * run * run, h = C.p0.yaw + (C.p0.vel < 0 ? Math.PI : 0);
    const k = easeOut(run / C.T);
    p.x = C.p0.x + Math.sin(h) * s;
    p.z = C.p0.z + Math.cos(h) * s;
    p.yaw = C.p0.yaw + C.spin * k;
    p.speed = Math.max(0, C.v0 - C.a * run);
    p.vel = p.speed * (C.p0.vel < 0 ? -1 : 1);
    p.dist = C.p0.dist + s * (C.p0.vel < 0 ? -1 : 1);
    p.kappa = 0;
    // over onto its side (it falls faster and faster, a small bounce as the bar end hits)
    const u = tau / C.fall;
    const fallK = u < 1 ? easeIn(u) : 1 - 0.06 * Math.sin(Math.min(1, (u - 1) / 0.6) * Math.PI) * (1 - Math.min(1, (u - 1) / 0.6));
    p.roll = C.p0.roll + (-C.side * LIE - C.p0.roll) * fallK;
    p.pitch = 0;
    p.y = liftFor(o, p.roll);
    return p;
  }
  for (const s of L) {
    if (!s || s.kind === "crash") continue;
    if (s.kind === "skid" && t > s.t0) {
      // the rear out to `side`: the nose turns the other way about the front contact (+yaw = the nose to its left)
      const sgn = s.side === "left" ? -1 : 1, ang = (s.angle ?? 35) * DEG * sgn;
      let k = easeOut((t - s.t0) / Math.max(0.05, s.t1 - s.t0));
      if (s.release != null && t > s.release) k *= 1 - smooth((t - s.release) / 0.6);
      const psi = ang * k, y0 = p.yaw;
      p.x += o.zf * (Math.sin(y0) - Math.sin(y0 + psi));
      p.z += o.zf * (Math.cos(y0) - Math.cos(y0 + psi));
      p.yaw = y0 + psi;
      // (it leans over into the slide, toward the side the nose turns to)
      p.roll += -sgn * 0.14 * k * (1 - smooth((t - s.t1) / 0.8));
    }
    if ((s.kind === "wheelie" || s.kind === "stoppie") && t > s.t0 && t < s.t1 + 0.5) {
      // up about one wheel's contact: the front (wheelie) or the rear (stoppie); up fast, held with a little wobble, down
      // (a wheelie comes down a touch harder)
      const up = s.kind === "wheelie" ? 0.45 : 0.3, dn = s.kind === "wheelie" ? 0.35 : 0.3;
      const ang = (s.angle ?? (s.kind === "wheelie" ? 28 : 14)) * DEG;
      let k = t < s.t0 + up ? easeOut((t - s.t0) / up) : t < s.t1 ? 1 + 0.06 * Math.sin((t - s.t0 - up) * 7.3) : 1 - easeIn((t - s.t1) / dn);
      if (t >= s.t1 + dn) k = 0;
      const a = ang * Math.max(0, k);
      const zp = s.kind === "wheelie" ? o.zr : o.zf, th = s.kind === "wheelie" ? -a : a;
      const along = zp * (1 - Math.cos(a));
      p.x += Math.sin(p.yaw) * along;
      p.z += Math.cos(p.yaw) * along;
      p.y += Math.abs(zp) * Math.sin(a);
      p.pitch += th;
    }
    if (s.kind === "jump" && s.ramp) {
      // (off a kicker ramp: up its slope, airborne from its lip, a real arc down to the landing at t1 — 6c-2 pass 2)
      const R = rampOf(spec, s, base, sc);
      if (t > R.tEnter - 0.05 && t < s.t1 + 0.4) {
        const T = Math.max(0.2, s.t1 - s.t0);
        if (t < s.t0) {
          const st = rampSit(o, R, p.dist);
          p.y += st.y;
          p.pitch += st.pitch;
        } else {
          const tau = Math.min(t - s.t0, T), u = tau / T;
          const y = R.y0 + R.vy0 * tau - (R.g * tau * tau) / 2;
          p.y += Math.max(0, y);
          p.pitch += u <= 1 && t <= s.t1 ? R.pitch0 + (0.025 - R.pitch0) * smooth(u) : 0.025 * (1 - smooth((t - s.t1) / 0.15));
        }
        const low = Math.min(-o.zf * Math.sin(p.pitch), -o.zr * Math.sin(p.pitch));
        if (t >= s.t1) p.y = Math.max(p.y, -low);
        else if (t >= s.t0 && p.y + low < 0) p.y = -low;
      }
      continue;
    }
    if (s.kind === "jump" && t > s.t0 - 0.15 && t < s.t1 + 0.4) {
      const T = Math.max(0.2, s.t1 - s.t0), h = s.h ?? (G * T * T) / 8;
      const u = (t - s.t0) / T;
      if (u >= 0 && u <= 1) p.y += 4 * h * u * (1 - u);
      // the nose: up at the lip, level over the top, a touch down for the landing, back level as the forks take it
      const nose = u < 0 ? -0.12 * smooth((t - s.t0 + 0.15) / 0.15) : u <= 1 ? -0.12 + 0.2 * smooth(u) : 0.08 * (1 - smooth((t - s.t1) / 0.25));
      p.pitch += nose;
      // (pitched about its middle the nose-up would put the rear tyre in the ground: up by what the lower wheel needs)
      const low = Math.min(-o.zf * Math.sin(p.pitch), -o.zr * Math.sin(p.pitch));
      if (u <= 0 || u >= 1 || p.y + low < 0) p.y = Math.max(p.y, -low);
    }
  }
  return p;
}
