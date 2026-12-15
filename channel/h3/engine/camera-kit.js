import { tripodAim } from "./steady-pan.js";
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
 *                "axis": ["a", "b"],                      a single that belongs to a pair (for the 180° check)
 *                "swing": 0 },          two: degrees off the square to the pair (set by the city avoidance, or by hand)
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
import { isVehicleShot, isInteriorVehicleShot, resolveVehicleCamera, vehicleShotKind } from "./vehicle-cam.js";

export { isVehicleShot, isInteriorVehicleShot, resolveVehicleCamera };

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
  if (f.vehicle) {
    const out = Array.isArray(shot.subjects) ? [...shot.subjects] : [];
    if (typeof f.lookAt === "string" && !["road", "forward", "rear", "back", "driver", "passenger", "vehicle"].includes(f.lookAt) && !out.includes(f.lookAt)) {
      out.push(f.lookAt);
    }
    return out;
  }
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
  const s = { x: 0, z: 0, hx: 0, hy: 0, hz: 0, y: 0 };
  for (const d of SMOOTH) {
    const b = at(id, Math.max(0, t + d));
    if (!b) continue;
    n++;
    for (const k in s) s[k] += b[k] ?? 0;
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
  if (isVehicleShot(shot)) return isInteriorVehicleShot(shot) ? 44 : 42;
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
export function resolveKitCamera(shot, t, at0, defaultFov = 52, vehicles = null) {
  if (isVehicleShot(shot)) return resolveVehicleCamera(shot, t, vehicles, at0, defaultFov);
  // a body standing off the stage floor (ground "follow": a bridge deck, a slope) carries its feet height `y`: the camera
  // is built as if the first subject's feet were at y = 0 (sizes, angles, `height` read from them), then lifted by it
  let yb = null;
  const at = (id, tt) => { const b = at0(id, tt); if (!b) return b; if (yb == null) yb = b.y || 0; return yb ? { ...b, hy: b.hy - yb } : b; };
  const lift = (r) => (yb ? { ...r, pos: [r.pos[0], r.pos[1] + yb, r.pos[2]], look: [r.look[0], r.look[1] + yb, r.look[2]] } : r);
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
    return lift({ pos, look, fov });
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
    az = (d >= 0 ? perp : perp + Math.PI) + (((shot.move?.from != null ? fr.from - (f.from ?? 0) : 0) + (f.swing ?? 0)) * Math.PI) / 180;   // swing: turn off the square (city avoidance)
  }
  const camY = cameraHeight(fr, aimA[1], dist);
  const dy = camY - aimA[1];
  const horiz = Math.sqrt(Math.max(dist * dist - dy * dy, (dist * 0.35) ** 2));
  const pos = [aimA[0] + Math.sin(az) * horiz, camY, aimA[2] + Math.cos(az) * horiz];

  // composition: the subject sits `shift` off the centre -> look the other way by that much
  let look = aimL;
  if (follow==="pan" && shot.cut?.anchors?.length && !shot.move) {
    const last=ids.map(id=>body(id,shot.t1-.001,true));
    const end=last.every(Boolean) ? groupAim(last,fr.size).p : aimA;
    look=tripodAim(pos,aimA,end,shot.t1-shot.t0,k);
  }
  if (fr.shift[0] || fr.shift[1]) {
    const fx = look[0] - pos[0], fz = look[2] - pos[2];
    const L = Math.hypot(fx, fz) || 1;
    const halfH = spanA / 2, halfW = halfH * ASPECT;
    look = [look[0] - (-fz / L) * fr.shift[0] * halfW, look[1] - fr.shift[1] * halfH, look[2] - (fx / L) * fr.shift[0] * halfW];
  }
  return lift({ pos, look, fov });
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
export function cameraAt(shot, t, at, defaultFov = 52, vehicles = null) {
  if (isKitShot(shot)) return resolveKitCamera(shot, t, at, defaultFov, vehicles);
  if (!Array.isArray(shot.pos0) || !Array.isArray(shot.look0)) return null;
  return shotCamAt(shot, t, defaultFov);
}

/** Camera positions over a shot — what the cutaway fixes its hidden set over. */
export function cameraSamples(shot, at, defaultFov = 52, n = 5, vehicles = null) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const c = cameraAt(shot, lerp(shot.t0, shot.t1 - 0.01, i / (n - 1)), at, defaultFov, vehicles);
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
export function shotKind(shot, at, defaultFov = 52, vehicles = null) {
  const why = [];
  if (isVehicleShot(shot)) return vehicleShotKind(shot);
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

// Setup queries (sight lines, trees, cuts) request exact samples on demand.
// Finish all playback reads before the first render: camera evaluation during
// playback must never move a figure or update a door at a different time.
export function cameraBake(ids, duration, sample) {
  const hz = 10, last = Math.ceil(duration * hz);
  const rows = Object.fromEntries([...ids].map(id => [id, new Array(last + 1)]));
  const done = new Uint8Array(last + 1);
  function prepare(i) {
    if (done[i]) return;
    sample(Math.min(duration, i / hz), rows, i);
    done[i] = 1;
  }
  const at = tableAt(rows, hz, prepare);
  function finish(shots, fov, vehicles) {
    for (const shot of shots) {
      if (!isKitShot(shot)) continue;
      if (shot.follow === "still" && !isVehicleShot(shot)) {
        // Includes the first visible sample of an actor who enters late.
        resolveKitCamera(shot, shot.t0, at, fov, vehicles);
        continue;
      }
      const pad = Math.max(...SMOOTH.map(Math.abs));
      const lo = Math.max(0, Math.floor((shot.t0 - pad) * hz));
      const hi = Math.min(last, Math.floor((shot.t1 + pad) * hz) + 1);
      for (let i = lo; i <= hi; i++) prepare(i);
    }
    return tableAt(rows, hz);
  }
  return { at, finish };
}

/**
 * A table of baked bodies -> `at(id, t)`. `rows[id][i]` = [x, z, hx, hy, hz] | null at t = i / hz.
 */
export function tableAt(rows, hz, prepare = null) {
  return (id, t) => {
    const r = rows[id];
    if (!r) return null;
    const f = Math.min(r.length - 1, Math.max(0, t * hz));
    const i = Math.floor(f), j = Math.min(r.length - 1, i + 1);
    if (prepare) { prepare(i); prepare(j); }
    const a = r[i] || r[j], b = r[j] || r[i];
    if (!a || !b || (!r[i] && !r[j])) return null;
    const u = f - i;
    return { x: lerp(a[0], b[0], u), z: lerp(a[1], b[1], u), hx: lerp(a[2], b[2], u), hy: lerp(a[3], b[3], u), hz: lerp(a[4], b[4], u), y: lerp(a[5] ?? 0, b[5] ?? 0, u) };   // y: the feet's floor (ground follow)
  };
}

// ---------------------------------------------------------------------------------------------------------------
// City buildings (W7, docs/world-loader.md): a kit camera must not stand inside a building or film its subject through
// one. Boxes = the city loader's colliders in SCENE metres: { center: [x, z], half: [hx, hz], rot, h } (rot: local =
// world offset turned by rot, the loader's convention). Pure arithmetic: the director and the camera gate share it.

/** A spatial index of oriented boxes: inside(p, pad) and hit(a, b, pad, stopShort) -> the box or null. */
export function cityBlocker(boxes, cell = 32, ground = null) {   // ground(x, z) -> land height (W6), or null = flat at 0
  const grid = new Map();
  const key = (i, j) => i + "," + j;
  boxes.forEach((b, n) => {
    const r = Math.hypot(b.half[0], b.half[1]);
    for (let i = Math.floor((b.center[0] - r) / cell); i <= Math.floor((b.center[0] + r) / cell); i++)
      for (let j = Math.floor((b.center[1] - r) / cell); j <= Math.floor((b.center[1] + r) / cell); j++) {
        const k = key(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(n);
      }
  });
  const near = (x0, z0, x1, z1) => {
    const out = new Set();
    for (let i = Math.floor(Math.min(x0, x1) / cell); i <= Math.floor(Math.max(x0, x1) / cell); i++)
      for (let j = Math.floor(Math.min(z0, z1) / cell); j <= Math.floor(Math.max(z0, z1) / cell); j++) for (const n of grid.get(key(i, j)) || []) out.add(n);
    return out;
  };
  const local = (b, x, z) => { const dx = x - b.center[0], dz = z - b.center[1], c = Math.cos(b.rot), s = Math.sin(b.rot); return [dx * c - dz * s, dx * s + dz * c]; };
  function inside(p, pad = 0.3) {
    for (const n of near(p[0], p[2], p[0], p[2])) {
      const b = boxes[n], [lx, lz] = local(b, p[0], p[2]), y0 = b.y0 || 0;
      if (Math.abs(lx) < b.half[0] + pad && Math.abs(lz) < b.half[1] + pad && p[1] < y0 + b.h + pad && p[1] > y0 - pad) return b;
    }
    if (ground && p[1] < ground(p[0], p[2]) + pad) return { id: "ground" };
    return null;
  }
  function hit(a, bpt, pad = 0.15, stopShort = 0.8) {
    const L = Math.hypot(bpt[0] - a[0], bpt[1] - a[1], bpt[2] - a[2]) || 1, end = Math.max(0, 1 - stopShort / L);
    const e = [a[0] + (bpt[0] - a[0]) * end, a[1] + (bpt[1] - a[1]) * end, a[2] + (bpt[2] - a[2]) * end];
    for (const n of near(a[0], a[2], e[0], e[2])) {
      const b = boxes[n], [ax, az] = local(b, a[0], a[2]), [ex, ez] = local(b, e[0], e[2]);
      let t0 = 0, t1 = 1;
      for (const [p0, p1, h] of [[ax, ex, b.half[0] + pad], [az, ez, b.half[1] + pad]]) {
        const d = p1 - p0;
        if (Math.abs(d) < 1e-9) { if (Math.abs(p0) > h) { t0 = 2; break; } continue; }
        let u0 = (-h - p0) / d, u1 = (h - p0) / d; if (u0 > u1) [u0, u1] = [u1, u0];
        t0 = Math.max(t0, u0); t1 = Math.min(t1, u1); if (t0 > t1) break;
      }
      if (t0 > t1 || t0 > 1) continue;
      const y0 = a[1] + (e[1] - a[1]) * t0, y1 = a[1] + (e[1] - a[1]) * t1, base = b.y0 || 0;
      if (Math.min(y0, y1) < base + b.h && Math.max(y0, y1) > base) return b;
    }
    if (ground) {   // the land between: every ~4 m along the line
      const L = Math.hypot(e[0] - a[0], e[2] - a[2]), n = Math.ceil(L / 4);
      for (let k = 1; k < n; k++) { const u = k / n, x = a[0] + (e[0] - a[0]) * u, z = a[2] + (e[2] - a[2]) * u; if (a[1] + (e[1] - a[1]) * u < ground(x, z) - 0.05) return { id: "ground" }; }
    }
    return null;
  }
  return { inside, hit, boxes };
}

/** How badly the city spoils a kit shot: { inside: samples with the camera in a building, blocked: share of sight lines
 *  (each subject's head + chest, n samples) that pass through a building }. */
export function cityScore(shot, at, defaultFov, blk, n = 6, actors = []) {
  const ids = kitSubjects(shot), others = actors.filter((id) => !ids.includes(id));
  let inside = 0, lines = 0, blocked = 0;
  for (let i = 0; i < n; i++) {
    const t = lerp(shot.t0, shot.t1 - 0.01, n === 1 ? 0 : i / (n - 1));
    const cam = cameraAt(shot, t, at, defaultFov); if (!cam) continue;
    if (blk.inside(cam.pos, 0.4)) inside++;
    for (const id of ids) {
      const b = at(id, t); if (!b) continue;
      const bodies = others.map((o) => at(o, t)).filter(Boolean);   // other people stand in the way too (a body = 0.3 m post)
      for (const y of [b.hy, b.hy - 0.45]) { lines++; const p = [b.hx, y, b.hz]; if (blk.hit(cam.pos, p) || bodies.some((o) => bodyHit(cam.pos, p, o))) blocked++; }
    }
  }
  return { inside, blocked: lines ? blocked / lines : 0 };
}

// does the sight line a -> p pass through a standing body o (feet o.x / o.z, head o.hy), short of p?
function bodyHit(a, p, o, r = 0.3) {
  const dx = p[0] - a[0], dz = p[2] - a[2], L2 = dx * dx + dz * dz || 1;
  const u = ((o.hx - a[0]) * dx + (o.hz - a[2]) * dz) / L2;
  if (u <= 0 || u >= 1 - 0.5 / Math.sqrt(L2)) return false;   // behind the camera, or at / beyond the subject
  if (Math.hypot(a[0] + dx * u - o.hx, a[2] + dz * u - o.hz) > r) return false;
  return a[1] + (p[1] - a[1]) * u < o.hy + 0.27;
}

/**
 * Move a kit shot off the buildings (and off other people standing in front of the subject): try the nearest other set-ups (from ± 15°, 30° … 180°; a two-shot swings off the
 * square and may take the other side of the pair; an over-the-shoulder takes the other shoulder or comes closer; then a
 * higher camera) and keep the first one with the camera outside every building and ≤ 15 % of its sight lines blocked.
 * Returns { shot, moved, clear, score, was } — `shot` is the original when it was already clear (or nothing better).
 */
export function avoidCity(shot, at, defaultFov, blk, actors = []) {
  if (!isKitShot(shot) || isVehicleShot(shot)) return { shot, moved: false, clear: true };
  const ok = (sc) => sc.inside === 0 && sc.blocked <= 0.15;
  const s0 = cityScore(shot, at, defaultFov, blk, 6, actors);
  if (ok(s0)) return { shot, moved: false, clear: true, score: s0 };
  const f = shot.frame, cands = [];
  const withFrame = (patch, move = null) => ({ ...shot, frame: { ...f, ...patch }, ...(move ? { move: { ...shot.move, ...move } } : {}) });
  const steps = [15, -15, 30, -30, 45, -45, 60, -60, 90, -90, 120, -120, 150, -150, 180];
  if (f.ots) {
    cands.push(withFrame({ shoulder: f.shoulder === "left" ? "right" : "left" }));
    for (const back of [1.6, 1.2]) { cands.push(withFrame({ back })); cands.push(withFrame({ back, shoulder: f.shoulder === "left" ? "right" : "left" })); }
  } else if (f.two) {
    for (const side of [0, 180]) for (const sw of [0, 15, -15, 30, -30, 45, -45, 60, -60]) if (side || sw) cands.push(withFrame({ from: (f.from ?? 0) + side, swing: (f.swing ?? 0) + sw }));
  } else {
    for (const d of steps) cands.push(withFrame({ from: (((f.from ?? 0) + d) % 360 + 360) % 360 }, shot.move?.from != null ? { from: shot.move.from + d } : null));
  }
  // a higher camera sees over low buildings and cars (only once the turns failed)
  const base = cands.slice();
  for (const h of [6, 12]) for (const c of [shot, ...base]) if (!c.frame.ots) cands.push({ ...c, frame: { ...c.frame, height: h } });
  // among the clear set-ups: the nearest to what was written, but a single on a WALKING subject prefers its face to its
  // back (a back view costs as much as turning 12 steps further round), and a camera that stands still is not walked
  // into (the subject growing past 1.5× its size during the shot)
  let best = { shot, score: s0 }, pick = null;
  cands.forEach((c, k) => {
    const sc = cityScore(c, at, defaultFov, blk, 6, actors);
    if (ok(sc)) { const cost = k + 12 * backView(c, at, defaultFov) + 8 * walksIn(c, at, defaultFov); if (!pick || cost < pick.cost) pick = { shot: c, score: sc, cost }; }
    else if (sc.inside < best.score.inside || (sc.inside === best.score.inside && sc.blocked < best.score.blocked)) best = { shot: c, score: sc };
  });
  if (pick) return { shot: pick.shot, moved: true, clear: true, score: pick.score, was: s0 };
  return { shot: best.shot, moved: best.shot !== shot, clear: false, score: best.score, was: s0 };
}

// 1 when the subject of a single comes so near a camera that does not travel that it grows over 1.5× (0 otherwise)
function walksIn(shot, at, defaultFov) {
  const f = shot.frame;
  if (f.two || f.ots || Array.isArray(f.on) || (shot.follow ?? "pan") === "track" || shot.move?.size != null) return 0;
  const c0 = cameraAt(shot, shot.t0, at, defaultFov), c1 = cameraAt(shot, shot.t1 - 0.01, at, defaultFov);
  const a = at(f.on, shot.t0), b = at(f.on, shot.t1 - 0.01);
  if (!c0 || !c1 || !a || !b) return 0;
  return Math.hypot(c1.pos[0] - b.hx, c1.pos[2] - b.hz) < Math.hypot(c0.pos[0] - a.hx, c0.pos[2] - a.hz) / 1.5 ? 1 : 0;
}

// share of a single's samples where the framed subject walks AWAY from the camera (0 for groups, two-shots, OTS)
function backView(shot, at, defaultFov, n = 5) {
  const f = shot.frame;
  if (f.two || f.ots || Array.isArray(f.on)) return 0;
  let back = 0, seen = 0;
  for (let i = 0; i < n; i++) {
    const t = lerp(shot.t0, shot.t1 - 0.01, i / (n - 1));
    const a = at(f.on, t), b = at(f.on, t + 0.4), cam = cameraAt(shot, t, at, defaultFov);
    if (!a || !b || !cam) continue;
    const hx = b.x - a.x, hz = b.z - a.z, hl = Math.hypot(hx, hz);
    if (hl < 0.15) continue;   // standing still: no facing to judge from the tracks
    const cx = cam.pos[0] - a.x, cz = cam.pos[2] - a.z, cl = Math.hypot(cx, cz) || 1;
    seen++; if ((hx * cx + hz * cz) / (hl * cl) < -0.3) back++;
  }
  return seen ? back / seen : 0;
}

// ---------------------------------------------------------------------------------------------------------------
// Trees in the way (docs/world-ground.md "Trees out of the camera's way", 2026-12-10; idea after crossps/world-turtle-3js,
// which clears its scatter out of the camera corridor): a street tree whose crown or trunk cuts a sight line from the
// camera to a subject's head / chest, or that stands right in front of the lens (leaves filling the frame), or that the
// camera stands inside, is left out of the city for the WHOLE scene (never popping between shots: one place = one take).
// trees: [{ id, x, z, y, r, ya, yb, rt, foot? }] in scene metres — crown centre (x, z), foot height y (foot [x, z] when the
// crown sits off it), crown radius r between heights y + ya … y + yb (a vertical capsule), trunk radius rt below it. Shots with `trees: "keep"` are left alone. Pure (node or browser).
// Returns { ids: Set, why: Map id → "line" | "lens" | "inside", shots: Map id → [shot indices] }.
export function treesInView(shots, at, defaultFov = 52, trees = [], n = 7, vehicles = null) {
  const ids = new Set(), why = new Map(), byShot = new Map();
  if (!trees.length) return { ids, why, shots: byShot };
  const hit = (tr, kind, i) => { if (!ids.has(tr.id)) { ids.add(tr.id); why.set(tr.id, kind); } (byShot.get(tr.id) || byShot.set(tr.id, []).get(tr.id)).includes(i) || byShot.get(tr.id).push(i); };
  // a vertical capsule vs the segment a → p (stops 0.6 m short of p: the subject's own spot)
  const lineHits = (a, p, tr) => {
    const dx = p[0] - a[0], dz = p[2] - a[2], L2 = dx * dx + dz * dz;
    if (L2 < 1e-6) return false;
    const u = ((tr.x - a[0]) * dx + (tr.z - a[2]) * dz) / L2, stop = 1 - 0.6 / Math.sqrt(L2);
    if (u <= 0 || u >= stop) return false;
    const d = Math.hypot(a[0] + dx * u - tr.x, a[2] + dz * u - tr.z), y = a[1] + (p[1] - a[1]) * u - tr.y;
    if (d < tr.r * 0.9 && y > tr.ya - 0.3 && y < tr.yb) return true;   // the crown (its thin outer leaves forgiven)
    const fx = tr.foot ? tr.foot[0] : tr.x, fz = tr.foot ? tr.foot[1] : tr.z;   // the trunk stands at the foot
    const uf = ((fx - a[0]) * dx + (fz - a[2]) * dz) / L2; if (uf <= 0 || uf >= stop) return false;
    const df = Math.hypot(a[0] + dx * uf - fx, a[2] + dz * uf - fz), yf = a[1] + (p[1] - a[1]) * uf - tr.y;
    return df < tr.rt + 0.05 && yf >= 0 && yf <= tr.ya + 0.3;             // the trunk
  };
  shots.forEach((shot, i) => {
    if (shot.trees === "keep") return;
    const kit = isKitShot(shot), ids0 = kit ? kitSubjects(shot) : [];
    for (let s = 0; s < n; s++) {
      const t = lerp(shot.t0, shot.t1 - 0.01, n === 1 ? 0 : s / (n - 1));
      const cam = cameraAt(shot, t, at, defaultFov, vehicles); if (!cam) continue;
      const C = cam.pos, targets = [];
      for (const id of ids0) { const b = at(id, t); if (b) targets.push([b.hx, b.hy, b.hz], [b.hx, b.hy - 0.45, b.hz]); }
      if (!targets.length && cam.look) targets.push(cam.look);
      const lx = (cam.look?.[0] ?? C[0]) - C[0], lz = (cam.look?.[2] ?? C[2] + 1) - C[2], ll = Math.hypot(lx, lz) || 1;
      const half = ((cam.fov ?? defaultFov) * 0.5 * 16) / 9 * Math.PI / 180 + 0.25;   // horizontal half-angle (16:9) + a margin
      for (const tr of trees) {
        const ex = tr.x - C[0], ez = tr.z - C[2], dh = Math.hypot(ex, ez);
        if (dh > 400) continue;
        const cy = C[1] - tr.y;
        if (dh < tr.r * 0.8 && cy > tr.ya - 0.5 && cy < tr.yb + 0.5) { hit(tr, "inside", i); continue; }
        // right in front of the lens: leaves within ~2 crown widths of the camera, inside the picture's width, at its height
        if (dh < tr.r + 6 && (ex * lx + ez * lz) / ll > 0 && Math.acos(Math.max(-1, Math.min(1, (ex * lx + ez * lz) / (ll * dh || 1)))) < half && cy > tr.ya - 2.5 && cy < tr.yb + 2) { hit(tr, "lens", i); continue; }
        if (targets.some((p) => lineHits(C, p, tr))) hit(tr, "line", i);
      }
    }
  });
  return { ids, why, shots: byShot };
}
