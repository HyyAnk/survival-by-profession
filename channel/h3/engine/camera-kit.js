/**
 * H3 camera kit — film set-ups by NAME instead of hand-placed coordinates (2026-12-09, opt-in: a camera shot without
 * `frame` is the old pos0 / pos1 / look0 / look1 shot and renders as before).
 *
 * Owner rule (2026-12-09): this is a film system, but the cinematic set-ups are for the beats that need emphasis, in
 * moderation — a viewer tired by camera work misses the story. So the kit has two halves: CALM coverage (wide, full,
 * medium, two-shot, over-the-shoulder; locked off or a tripod pan) and ACCENTS (close-up, low / high angle, push-in,
 * arc, crane, travelling with the subject, long tele). `shotKind()` tells them apart and the camera gate keeps the
 * accents rare (pipeline/h3/cam-gate.mjs, [CAM_RHYTHM]).
 *
 *   scene.json camera shot:
 *   { "t0": 30.5, "t1": 34.5,
 *     "frame": { "on": "you" | ["you", "pruitt"],        who is framed (a group = all of them in frame)
 *                "two": ["a", "b"],                       … or a two-shot: square to the line between them
 *                "ots": ["a", "b"],                       … or over a's shoulder onto b
 *                "size": "wide" | "full" | "medium" | "close" | <metres of height the frame shows at the subject>,
 *                "from": 0..360,       where the camera stands, compass round the subject: 0 = on the +z side looking
 *                                      toward −z, 90 = on the +x side (two: picks the side of the line nearer to it)
 *                "angle": "eye" | "low" | "high",   or "height": <camera y in metres>
 *                "shift": [x, y],      where the subject sits in the frame, −1..1 of the half frame (0.33 = a third)
 *                "shoulder": "right" | "left", "back": 2.2     (ots) which shoulder, how far behind it
 *                "axis": ["a", "b"] },                    a single that belongs to a pair (for the 180° check)
 *     "follow": "pan" | "track" | "still",   pan (default) = camera locked where the shot starts, it turns with the
 *                                            subject; track = it travels with the subject; still = nothing moves
 *     "move": { "size": "close", "from": 60, "height": 3, "back": 0.9, "ease": "smoothstep" },   the END state of a
 *                                            push-in / pull-out (size), an arc (from), a crane (height)
 *     "lens": …, "cut": …, "subjects": …,    as before (lens default by size: wide / full 35, medium 50, close 85 mm)
 *     "beat": "the first shot fired" }       an accent names the story beat it is there for
 *
 * Pure arithmetic (no three.js): the director and the node gate compute the same camera from `at(id, t)` — where a
 * body is at t: { x, z, hx, hy, hz } (feet and head). The director bakes that from the posed figures; the gate
 * estimates it from the tracks.
 */
import { lensFov, shotFov, shotCamAt } from "./cutaway.js";

const ASPECT = 16 / 9;
const HEAD_R = 0.27; // head centre -> top of the head
const SIZE = {
  //         span (× figure height)   aim: share of the way from the feet to the head centre, lens
  wide: { span: 4.0, lens: "normal" },
  full: { span: 2.3, lens: "normal" },
  medium: { span: 0.9, lens: "long" },
  close: { span: 0.5, lens: "tele" },
};
const SMOOTH = [-0.35, -0.175, 0, 0.175, 0.35]; // the camera follows a body through this window (seconds)

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, k) => a + (b - a) * k;
function curve(kind, k) {
  k = clamp01(k);
  if (kind === "linear") return k;
  if (kind === "easeOut") return 1 - Math.pow(1 - k, 3);
  return k * k * (3 - 2 * k);
}

export const isKitShot = (shot) => !!shot?.frame;

/** The actors a kit shot is about (its default `subjects` for the gate). */
export function kitSubjects(shot) {
  const f = shot?.frame;
  if (!f) return [];
  if (f.ots) return [f.ots[1], f.ots[0]];
  if (f.two) return [...f.two];
  return Array.isArray(f.on) ? [...f.on] : f.on ? [f.on] : [];
}

/** The pair a shot belongs to (180° line), or null. */
export function kitAxis(shot) {
  const f = shot?.frame;
  return f?.ots || f?.two || f?.axis || null;
}

/** A body at t, followed through a short window so the camera does not copy every twitch. */
function bodyAt(at, id, t, smooth) {
  if (!smooth) return at(id, t);
  let n = 0;
  const s = { x: 0, z: 0, hx: 0, hy: 0, hz: 0 };
  for (const d of SMOOTH) {
    const b = at(id, Math.max(0, t + d));
    if (!b) continue;
    n++;
    for (const k in s) s[k] += b[k];
  }
  if (!n) return null;
  for (const k in s) s[k] /= n;
  return s;
}

const figH = (b) => Math.max(b.hy + HEAD_R, 1.1); // a body on the floor is framed like a low figure, not a tiny one

/** Where the frame is centred on one body for a size, and how many metres of height the frame shows. */
function aimOf(b, size) {
  const H = figH(b);
  if (typeof size === "number") return { p: [(b.x + b.hx) / 2, (b.hy + HEAD_R) * 0.52, (b.z + b.hz) / 2], span: size };
  const sz = SIZE[size] || SIZE.full;
  if (size === "close") return { p: [b.hx, b.hy - 0.04, b.hz], span: sz.span * H };
  if (size === "medium") return { p: [lerp(b.x, b.hx, 0.7), b.hy - 0.11 * H, lerp(b.z, b.hz, 0.7)], span: sz.span * H };
  return { p: [(b.x + b.hx) / 2, (b.hy + HEAD_R) * (size === "wide" ? 0.6 : 0.52), (b.z + b.hz) / 2], span: sz.span * H };
}

function groupAim(bodies, size) {
  const aims = bodies.map((b) => aimOf(b, size));
  const p = [0, 1, 2].map((k) => aims.reduce((s, a) => s + a.p[k], 0) / aims.length);
  let spread = 0;
  for (const a of aims) for (const b of aims) spread = Math.max(spread, Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]));
  // a group must fit side by side: the frame is at least as wide as the group + elbow room
  const span = Math.max(...aims.map((a) => a.span), spread > 0 ? (spread + 1.3) / ASPECT : 0);
  return { p, span, spread };
}

const defaultLens = (f) => (f.ots ? "long" : typeof f.size === "number" ? "normal" : (SIZE[f.size] || SIZE.full).lens);

export function kitFov(shot, defaultFov) {
  if (shot.fov != null || shot.lens != null) return shotFov(shot, defaultFov);
  return lensFov(defaultLens(shot.frame)) ?? defaultFov;
}

/** frame + move at k: the numbers the camera is built from. */
function frameAt(shot, k) {
  const f = shot.frame, m = shot.move;
  const out = { size: f.size ?? "full", from: f.from ?? 0, height: f.height ?? null, angle: f.angle ?? "eye", back: f.back ?? 2.2, shift: f.shift || [0, 0], sizeTo: null, k: 0 };
  if (!m) return out;
  const e = curve(m.ease ?? "smoothstep", k);
  if (m.size != null) { out.sizeTo = m.size; out.k = e; }
  if (m.from != null) out.from = lerp(out.from, m.from, e);
  if (m.height != null) out.heightTo = m.height;
  if (m.back != null) out.back = lerp(out.back, m.back, e);
  if (m.shift) out.shift = [lerp(out.shift[0], m.shift[0], e), lerp(out.shift[1], m.shift[1], e)];
  out.e = e;
  return out;
}

function cameraHeight(fr, aimY, dist) {
  const preset = (angle) => (angle === "low" ? 0.45 : angle === "high" ? aimY + dist * 0.45 : aimY + Math.min(0.25, dist * 0.03));
  const h0 = fr.height ?? preset(fr.angle);
  return fr.heightTo != null ? lerp(h0, fr.heightTo, fr.e ?? 0) : h0;
}

/**
 * The camera of a kit shot at t: { pos, look, fov }, or null when a framed actor is not on stage.
 * `at(id, t)` -> { x, z, hx, hy, hz } | null.
 */
export function resolveKitCamera(shot, t, at, defaultFov = 52) {
  const f = shot.frame;
  const fov = kitFov(shot, defaultFov);
  const tanV = Math.tan((fov * Math.PI) / 360);
  const follow = shot.follow ?? "pan";
  const tAnchor = follow === "track" ? t : shot.t0; // where the camera STANDS
  const tLook = follow === "still" ? shot.t0 : t; // what it LOOKS at
  const k = clamp01((t - shot.t0) / Math.max(0.01, shot.t1 - shot.t0));
  const fr = frameAt(shot, k);
  // where the camera stands is read exactly at the cut (pan / still) or followed (track); what it looks at is always
  // followed through the same window, from the first frame on — or the look would jump on the second frame of the shot
  const body = (id, tt, smooth) => bodyAt(at, id, tt, smooth) || bodyAt(at, id, shot.t0, false) || firstSeen(at, id, shot);
  const sA = follow === "track", sL = follow !== "still";

  if (f.ots) {
    const [a, b] = f.ots;
    const A = body(a, tAnchor, sA), B0 = body(b, tAnchor, sA), B = body(b, tLook, sL);
    if (!A || !B || !B0) return null;
    let fx = B0.hx - A.hx, fz = B0.hz - A.hz;
    const L = Math.hypot(fx, fz) || 1;
    fx /= L; fz /= L;
    const side = f.shoulder === "left" ? -1 : 1;
    const rx = -fz * side, rz = fx * side; // toward the chosen shoulder
    // behind the shoulder and out to its side: the foreground head (45 cm across on this rig) takes about a quarter
    // of the frame width at its edge, the other one's face sits in the open part
    const out = fr.back * 0.41;
    const pos = [A.hx - fx * fr.back + rx * out, (fr.height ?? A.hy + 0.1), A.hz - fz * fr.back + rz * out];
    const look = [lerp(B.hx, A.hx, 0.06), B.hy - 0.08, lerp(B.hz, A.hz, 0.06)];
    return { pos, look, fov };
  }

  const ids = f.two || (Array.isArray(f.on) ? f.on : [f.on]);
  const anchorBodies = ids.map((id) => body(id, tAnchor, sA));
  const lookBodies = ids.map((id) => body(id, tLook, sL));
  if (anchorBodies.some((b) => !b) || lookBodies.some((b) => !b)) return null;

  const aimA0 = groupAim(anchorBodies, fr.size);
  const aimL0 = groupAim(lookBodies, fr.size);
  let spanA = aimA0.span, aimA = aimA0.p, aimL = aimL0.p;
  if (fr.sizeTo != null) { // push-in / pull-out: the distance changes evenly to the eye (log), the aim slides
    const a1 = groupAim(anchorBodies, fr.sizeTo), l1 = groupAim(lookBodies, fr.sizeTo);
    spanA = Math.exp(lerp(Math.log(aimA0.span), Math.log(a1.span), fr.k));
    aimA = aimA.map((v, i) => lerp(v, a1.p[i], fr.k));
    aimL = aimL.map((v, i) => lerp(v, l1.p[i], fr.k));
  }
  const dist = spanA / 2 / tanV;

  let az = (fr.from * Math.PI) / 180;
  if (f.two) { // square to the line between the two, on the side nearer to `from`
    const [A, B] = anchorBodies;
    const perp = Math.atan2(-(B.hz - A.hz), B.hx - A.hx); // direction (sin, cos) perpendicular to A->B
    const d = Math.cos(perp - az);
    az = (d >= 0 ? perp : perp + Math.PI) + ((shot.move?.from != null ? fr.from - (f.from ?? 0) : 0) * Math.PI) / 180;
  }
  const camY = cameraHeight(fr, aimA[1], dist);
  const dy = camY - aimA[1];
  const horiz = Math.sqrt(Math.max(dist * dist - dy * dy, (dist * 0.35) ** 2));
  const pos = [aimA[0] + Math.sin(az) * horiz, camY, aimA[2] + Math.cos(az) * horiz];

  // composition: the subject sits `shift` off the centre -> look the other way by that much
  let look = aimL;
  if (fr.shift[0] || fr.shift[1]) {
    const fx = aimL[0] - pos[0], fz = aimL[2] - pos[2];
    const L = Math.hypot(fx, fz) || 1;
    const halfH = spanA / 2, halfW = halfH * ASPECT;
    look = [aimL[0] - (-fz / L) * fr.shift[0] * halfW, aimL[1] - fr.shift[1] * halfH, aimL[2] - (fx / L) * fr.shift[0] * halfW];
  }
  return { pos, look, fov };
}

/** An actor that enters during the shot: its first position inside the shot. */
function firstSeen(at, id, shot) {
  for (let t = shot.t0; t <= shot.t1; t += 0.1) {
    const b = at(id, t);
    if (b) return b;
  }
  return null;
}

/** The camera of ANY shot at t (kit or pos0 / pos1), without drift or shake. */
export function cameraAt(shot, t, at, defaultFov = 52) {
  if (isKitShot(shot)) return resolveKitCamera(shot, t, at, defaultFov);
  if (!Array.isArray(shot.pos0) || !Array.isArray(shot.look0)) return null;
  return shotCamAt(shot, t, defaultFov);
}

/** Camera positions over a shot — what the cutaway fixes its hidden set over. */
export function cameraSamples(shot, at, defaultFov = 52, n = 5) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const c = cameraAt(shot, lerp(shot.t0, shot.t1 - 0.01, i / (n - 1)), at, defaultFov);
    if (c) out.push(c.pos);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Calm or accent? (owner 2026-12-09: accents only on the beats that need emphasis, in moderation)
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/**
 * { kind: "still" | "pan" | "drift" | "accent", why: [reasons] } — accents are what the viewer FEELS as camera work:
 * a close-up, a low / high angle, a push-in or pull-out, an arc, a crane, a camera travelling with the subject, a
 * long tele lens, a fast hand-placed move. Wide / full / medium, two-shots and over-the-shoulder are plain coverage.
 */
export function shotKind(shot, at, defaultFov = 52) {
  const why = [];
  if (!isKitShot(shot)) {
    if (!Array.isArray(shot.pos0) || !Array.isArray(shot.pos1)) return { kind: "still", why };
    const travel = dist3(shot.pos0, shot.pos1), turn = dist3(shot.look0, shot.look1);
    const dur = Math.max(0.01, shot.t1 - shot.t0);
    if (travel < 0.1 && turn < 0.1) return { kind: "still", why };
    if (travel > 1.5 || travel / dur > 0.25) why.push(`camera move ${travel.toFixed(1)} m`);
    if (shotFov(shot, defaultFov) < 16) why.push("tele lens");
    return { kind: why.length ? "accent" : "drift", why };
  }
  const f = shot.frame, m = shot.move || {};
  const sizeSpan = (s) => (typeof s === "number" ? s / 1.77 : (SIZE[s] || SIZE.full).span);
  if (!f.ots && sizeSpan(f.size ?? "full") <= 0.6) why.push("close-up");
  if (f.angle === "low" || f.angle === "high") why.push(`${f.angle} angle`);
  if (m.size != null && Math.abs(Math.log(sizeSpan(m.size) / sizeSpan(f.size ?? "full"))) > 0.2) why.push(sizeSpan(m.size) < sizeSpan(f.size ?? "full") ? "push-in" : "pull-out");
  if (m.from != null && Math.abs(m.from - (f.from ?? 0)) >= 12) why.push("arc");
  if (m.height != null) why.push("crane");
  if (m.back != null) why.push("push past the shoulder");
  if (shot.follow === "track") why.push("travelling");
  if (kitFov(shot, defaultFov) < 16 && !why.includes("close-up")) why.push("tele lens");
  if (why.length) return { kind: "accent", why };
  if (shot.follow === "still") return { kind: "still", why };
  // a pan that hardly turns is a still
  const a = resolveKitCamera(shot, shot.t0, at, defaultFov), b = resolveKitCamera(shot, shot.t1 - 0.01, at, defaultFov);
  return { kind: a && b && dist3(a.look, b.look) < 0.25 ? "still" : "pan", why };
}

/** Which side of the line a -> b the camera is on at t: +1 / −1 (0 = cannot tell). */
export function axisSide(pair, cam, at, t) {
  const A = at(pair[0], t), B = at(pair[1], t);
  if (!A || !B || !cam) return 0;
  const c = (B.x - A.x) * (cam.pos[2] - A.z) - (B.z - A.z) * (cam.pos[0] - A.x);
  return Math.abs(c) < 0.05 ? 0 : Math.sign(c);
}

// ---------------------------------------------------------------------------------------------------------------
// Where a body is at t from the scene data alone (path / track `pos`) — the gate's estimate, and the director's
// fallback before its bake. Head = 1.5 m above the feet.
export function pathAt(way, t) {
  if (t <= way[0][0]) return { x: way[0][1], z: way[0][2] };
  const n = way.length - 1;
  if (t >= way[n][0]) return { x: way[n][1], z: way[n][2] };
  for (let i = 0; i < n; i++) {
    const [t0, x0, z0] = way[i], [t1, x1, z1] = way[i + 1];
    if (t >= t0 && t <= t1) {
      const u = (t - t0) / Math.max(1e-4, t1 - t0);
      return { x: x0 + (x1 - x0) * u, z: z0 + (z1 - z0) * u };
    }
  }
  return { x: way[0][1], z: way[0][2] };
}

export function trackPosAt(tracks, t) {
  if (!tracks?.length) return null;
  const seg = tracks.find((s) => t >= s.t0 && t < s.t1) || (t < tracks[0].t0 ? tracks[0] : tracks[tracks.length - 1]);
  if (seg.pos) return { x: seg.pos[0], z: seg.pos[1] };
  if (seg.pos0 && seg.pos1) {
    const u = clamp01((t - seg.t0) / Math.max(1e-4, seg.t1 - seg.t0));
    return { x: lerp(seg.pos0[0], seg.pos1[0], u), z: lerp(seg.pos0[1], seg.pos1[1], u) };
  }
  if (seg.pos0) return { x: seg.pos0[0], z: seg.pos0[1] };
  return null;
}

/**
 * A table of baked bodies -> `at(id, t)`. `rows[id][i]` = [x, z, hx, hy, hz] | null at t = i / hz.
 */
export function tableAt(rows, hz) {
  return (id, t) => {
    const r = rows[id];
    if (!r) return null;
    const f = Math.min(r.length - 1, Math.max(0, t * hz));
    const i = Math.floor(f), j = Math.min(r.length - 1, i + 1);
    const a = r[i] || r[j], b = r[j] || r[i];
    if (!a || !b || (!r[i] && !r[j])) return null;
    const u = f - i;
    return { x: lerp(a[0], b[0], u), z: lerp(a[1], b[1], u), hx: lerp(a[2], b[2], u), hy: lerp(a[3], b[3], u), hz: lerp(a[4], b[4], u) };
  };
}
