// H3 Wave 7 item joint keying (`scene.itemKeys[]`):
//   - Explicit keyframe curves: { target, joint, keys: [[t, v], ...], ease? }
//   - Actor-driven curves:     { target, joint, by: { actor, clip, hand?, t0?, t1?, start?, min?, max?, fps? } }
//     Derives joint keys deterministically from the actor's hand path between `grab` and `release` of that clip.
// Pure function of time t (seek-safe, zero frame-to-frame state, no Math.random).
import * as THREE from "../vendor/three.module.js";
import { evalKeys } from "./items.js";
import { evalTrack, worldJoints, freezeInv } from "./motion-track.js";
import { segTimeAt, clockInv, trackClock } from "./hitstop.js";

const FIST = { R: [0.012, -0.071, 0], L: [-0.012, -0.071, 0] };
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vAxis = new THREE.Vector3();
const _vPivot = new THREE.Vector3();
const _vR0 = new THREE.Vector3();
const _vR1 = new THREE.Vector3();
const _vCross = new THREE.Vector3();
const _qYaw = new THREE.Quaternion();
const _qHand = new THREE.Quaternion();
const _yAxis = new THREE.Vector3(0, 1, 0);
const _matInv = new THREE.Matrix4();

function clamp(x, a, b) {
  return Math.max(a, Math.min(b, x));
}

function toRealTime(track, t) {
  let out = t;
  const W = trackClock(track);
  if (W) out = clockInv(W, out);
  if (track.freeze) {
    const fz = track.freeze;
    const L = fz.t0 + fz.D / 2;
    if (out > L + 1e-6 && fz.thaw == null) return Infinity;
    out = freezeInv(fz, out);
  }
  return out;
}

function tableAt(arr, t) {
  if (!arr || !arr.length) return 0;
  const f = clamp(t * 60, 0, arr.length - 1);
  const i = Math.min(arr.length - 2, Math.floor(f));
  const a = arr[i], b = arr[i + 1] ?? a;
  return a + (b - a) * (f - i);
}

function segUAt(track, s, t) {
  const c = s.clip;
  if (c.kind === "cycle" && track.phase) {
    const ph = tableAt(track.phase, t);
    const raw = s.phaseRef != null ? ph - s.phaseRef + s.phase : ph + (s.phaseAdd ?? 0);
    return raw - Math.floor(raw);
  }
  const tau = (t - s.t0) * (s.rate ?? 1) + (s.offset ?? 0);
  const u = tau / Math.max(1e-6, c.dur || 1);
  return c.cyclic ? u - Math.floor(u) : clamp(u, 0, 1);
}

function extractTagsFromClip(clip, kind) {
  if (!clip) return [];
  const out = [];
  const raw = clip[kind];
  if (raw != null) {
    if (typeof raw === "number") {
      out.push({ u: raw, hand: null });
    } else if (Array.isArray(raw)) {
      for (const entry of raw) {
        if (typeof entry === "number") out.push({ u: entry, hand: null });
        else if (entry && entry.u != null) out.push({ u: Number(entry.u), hand: entry.hand || null });
      }
    } else if (typeof raw === "object" && raw.u != null) {
      out.push({ u: Number(raw.u), hand: raw.hand || null });
    }
  }
  if (!out.length && Array.isArray(clip.events)) {
    const names = kind === "grab" ? new Set(["grab", "take", "handle", "draw"]) : new Set(["release", "set_down", "stow", "put"]);
    for (const ev of clip.events) {
      if (ev && names.has(ev.name) && ev.u != null) out.push({ u: Number(ev.u), hand: ev.hand || null });
    }
  }
  if (!out.length && clip.handover && clip.handover.at != null) {
    const isTake = /take/.test(clip.name || "");
    if ((kind === "grab" && isTake) || (kind === "release" && !isTake)) {
      out.push({ u: Number(clip.handover.at), hand: null });
    }
  }
  if (!out.length && kind === "release" && Array.isArray(clip.hands)) {
    let wasHeld = false;
    for (const [ku, kh] of clip.hands) {
      const s = typeof kh === "string" ? kh : (kh?.R || kh?.L || "");
      if (s === "grip" || s === "grab") wasHeld = true;
      else if (wasHeld && (s === "open" || s === "flat" || s === "spread")) {
        out.push({ u: Number(ku), hand: null });
        break;
      }
    }
  }
  return out;
}

function tagTimeOnSeg(track, s, u) {
  const c = s.clip;
  if (!c) return null;
  if (!c.cyclic) {
    const t = segTimeAt(s, u * (c.dur || 1));
    if (t < s.t0 - 1e-4 || t > s.t1 + 1e-4) return null;
    return toRealTime(track, clamp(t, s.t0, s.t1));
  }
  // Cyclic clip: scan for first crossing of u
  const hz = 60;
  const n0 = Math.ceil(s.t0 * hz) + 1;
  const n1 = Math.floor(s.t1 * hz);
  for (let j = n0; j <= n1; j++) {
    const a = segUAt(track, s, (j - 1) / hz);
    const b = segUAt(track, s, j / hz);
    if (a === b) continue;
    const crossed = b >= a ? u > a && u <= b : u > a || u <= b;
    if (crossed) return toRealTime(track, j / hz);
  }
  return null;
}

/**
 * Resolve a clip's `grab` or `release` tag time on a compiled motion track.
 * Supports `clip.grab = { u, hand }` | `number`, `clip.release = { u, hand }` | `number`,
 * and fallback clip `events` (`grab` / `take` / `handle`, `release` / `set_down`).
 */
export function resolveClipTagTime(track, kind, { clipName = null, hand = null, after = -1e-6, segIndex = null, clipStart = null } = {}) {
  if (!track) return null;
  const allSegs = [...(track.segs || [])];
  for (const l of track.layers || []) allSegs.push(...(l.segs || []));
  allSegs.sort((a, b) => a.t0 - b.t0);

  const candidates = [];
  for (let idx = 0; idx < allSegs.length; idx++) {
    const s = allSegs[idx];
    if (!s?.clip) continue;
    if (clipName && s.clip.name !== clipName) continue;
    if (clipStart != null && Math.abs(s.t0 - clipStart) > 0.001) continue;
    if (segIndex != null && idx !== segIndex) continue;
    const tags = extractTagsFromClip(s.clip, kind);
    for (const tag of tags) {
      const t = tagTimeOnSeg(track, s, tag.u);
      if (t == null || !Number.isFinite(t)) continue;
      if (t < after - 1e-5) continue;
      const handScore = hand && tag.hand ? (tag.hand === hand ? 0 : 1) : 0;
      candidates.push({ t, hand: tag.hand || hand || "R", seg: s, u: tag.u, handScore });
    }
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => a.handScore - b.handScore || a.t - b.t);
  return candidates[0];
}

/**
 * Resolve the `[tGrab, tRelease]` window for a clip segment (`by: { actor, clip }`).
 */
export function resolveClipWindow(track, clipName, { hand = null, after = -1e-6 } = {}) {
  if (!track) return null;
  const allSegs = [...(track.segs || [])];
  for (const l of track.layers || []) allSegs.push(...(l.segs || []));
  allSegs.sort((a, b) => a.t0 - b.t0);

  const seg = allSegs.find((s) => s?.clip && (!clipName || s.clip.name === clipName) && s.t1 > after);
  if (!seg) return null;

  const gTags = extractTagsFromClip(seg.clip, "grab");
  const rTags = extractTagsFromClip(seg.clip, "release");
  const gTag = (hand && gTags.find((x) => x.hand === hand)) || gTags[0] || null;
  const rTag = (hand && rTags.find((x) => x.hand === hand)) || rTags[0] || null;

  const tGrab = gTag ? (tagTimeOnSeg(track, seg, gTag.u) ?? seg.t0) : seg.t0;
  let tRelease = rTag ? (tagTimeOnSeg(track, seg, rTag.u) ?? seg.t1) : Math.min(seg.t1, seg.t0 + (seg.clip.dur || 1));
  if (tRelease <= tGrab) tRelease = Math.min(seg.t1, tGrab + Math.max(0.1, (seg.clip.dur || 1) * 0.5));

  return {
    seg,
    tGrab,
    tRelease,
    hand: hand || gTag?.hand || rTag?.hand || "R",
  };
}

function fistWorldAt(track, hand, t, out = new THREE.Vector3()) {
  const res = evalTrack(track, t);
  const W = worldJoints(track, res);
  const wrist = W[`ha${hand}P`];
  const wristQ = W._F?.[`ha${hand}Q`];
  if (!wrist) return out.set(0, 0, 0);
  out.copy(wrist);
  if (wristQ) {
    _qYaw.setFromAxisAngle(_yAxis, W._yaw || 0);
    _qHand.copy(_qYaw).multiply(wristQ);
    _vB.set(...(FIST[hand] || FIST.R)).multiplyScalar(W._dims?.scale || 1).applyQuaternion(_qHand);
    out.add(_vB);
  }
  return out;
}

function resolveTarget(id, { placesById, prefabsById, itemsById, sceneItems }) {
  if (!id) return null;
  return placesById?.get(id)
    || prefabsById?.get(id)
    || itemsById?.get(id)
    || sceneItems?.byName?.get(id)
    || null;
}

function deriveKeysByHand(entry, targetObj, motionTracks, prevValue) {
  const by = entry.by;
  const track = motionTracks?.get(by.actor);
  const item = targetObj?.item;
  if (!track || !item) return null;

  const win = resolveClipWindow(track, by.clip || null, { hand: by.hand || null, after: by.after ?? -1e-6 });
  const t0 = by.t0 != null ? Number(by.t0) : (win ? win.tGrab : 0);
  const t1 = by.t1 != null ? Number(by.t1) : (win ? win.tRelease : t0 + 1);
  const hand = by.hand || win?.hand || "R";
  if (!(t1 > t0)) return null;

  const jDef = (item.result?.joints || item.result?.r?.joints || []).find((j) => j.name === entry.joint);
  if (!jDef) return null;

  const v0 = by.start != null ? Number(by.start) : (prevValue ?? item.restPose?.[entry.joint] ?? jDef.rest ?? 0);
  const minV = by.min != null ? Number(by.min) : (jDef.min ?? -Infinity);
  const maxV = by.max != null ? Number(by.max) : (jDef.max ?? Infinity);

  // Reference frame = parent joint's innerNode (or item.group) with current/rest joints
  const parentNode = jDef.parent != null ? (item.innerNode?.(jDef.parent) || item.group) : item.group;
  item.group.updateMatrixWorld(true);
  _matInv.copy(parentNode.matrixWorld).invert();

  _vAxis.set(...(jDef.axis || [0, 0, 1])).normalize();
  _vPivot.set(...(jDef.pivot || [0, 0, 0]));

  const fps = Math.max(10, Number(by.fps || 30));
  const steps = Math.max(2, Math.ceil((t1 - t0) * fps));
  const p0 = fistWorldAt(track, hand, t0, new THREE.Vector3()).applyMatrix4(_matInv);
  const keys = [[t0, v0, "linear"]];

  if (jDef.kind === "slide") {
    for (let i = 1; i <= steps; i++) {
      const ti = i === steps ? t1 : t0 + ((t1 - t0) * i) / steps;
      const pi = fistWorldAt(track, hand, ti, _vA).applyMatrix4(_matInv);
      const delta = pi.sub(p0).dot(_vAxis);
      keys.push([ti, clamp(v0 + delta, minV, maxV), "linear"]);
    }
  } else if (jDef.kind === "hinge") {
    _vR0.copy(p0).sub(_vPivot);
    _vR0.addScaledVector(_vAxis, -_vR0.dot(_vAxis));
    const len0 = _vR0.length();
    if (len0 > 1e-4) {
      _vR0.divideScalar(len0);
      for (let i = 1; i <= steps; i++) {
        const ti = i === steps ? t1 : t0 + ((t1 - t0) * i) / steps;
        const pi = fistWorldAt(track, hand, ti, _vA).applyMatrix4(_matInv);
        _vR1.copy(pi).sub(_vPivot);
        _vR1.addScaledVector(_vAxis, -_vR1.dot(_vAxis));
        const len1 = _vR1.length();
        if (len1 > 1e-4) {
          _vR1.divideScalar(len1);
          const sinA = _vCross.crossVectors(_vR0, _vR1).dot(_vAxis);
          const cosA = clamp(_vR0.dot(_vR1), -1, 1);
          const deg = (Math.atan2(sinA, cosA) * 180) / Math.PI;
          keys.push([ti, clamp(v0 + deg, minV, maxV), "linear"]);
        } else {
          keys.push([ti, keys[keys.length - 1][1], "linear"]);
        }
      }
    } else {
      keys.push([t1, clamp(maxV, minV, maxV), "smooth"]);
    }
  } else {
    keys.push([t1, clamp(maxV, minV, maxV), "smooth"]);
  }
  return keys;
}

function normalizeExplicitKeys(rawKeys = [], defaultEase = "smooth") {
  return rawKeys
    .filter((k) => Array.isArray(k) && k.length >= 2)
    .map((k) => [Number(k[0]), Number(k[1]), k[2] || defaultEase])
    .sort((a, b) => a[0] - b[0]);
}

/**
 * Compile `scene.itemKeys[]` into deterministic, seek-safe timeline curves.
 */
export function createItemKeys({ sceneSpec, motionTracks, placesById, prefabsById, itemsById, sceneItems } = {}) {
  const specs = sceneSpec?.itemKeys || [];
  if (!specs.length) {
    return { hasKeys: false, tracks: [], update() {}, getKeys: () => null };
  }

  // Group by (targetId, joint) so sequential entries on the same joint merge cleanly
  const grouped = new Map();
  for (const spec of specs) {
    if (!spec?.target || !spec?.joint) continue;
    const targetObj = resolveTarget(spec.target, { placesById, prefabsById, itemsById, sceneItems });
    if (!targetObj?.item?.setJoint) continue;
    const gKey = `${spec.target}::${spec.joint}`;
    if (!grouped.has(gKey)) grouped.set(gKey, { targetId: spec.target, joint: spec.joint, targetObj, specs: [] });
    grouped.get(gKey).specs.push(spec);
  }

  const tracks = [];
  for (const g of grouped.values()) {
    const mergedKeys = [];
    let lastVal = g.targetObj.item.restPose?.[g.joint] ?? 0;
    for (const sp of g.specs) {
      let curve = null;
      if (Array.isArray(sp.keys) && sp.keys.length) {
        curve = normalizeExplicitKeys(sp.keys, sp.ease || "smooth");
      } else if (sp.by) {
        curve = deriveKeysByHand(sp, g.targetObj, motionTracks, lastVal);
      }
      if (!curve || !curve.length) continue;
      for (const k of curve) {
        if (mergedKeys.length && Math.abs(mergedKeys[mergedKeys.length - 1][0] - k[0]) < 1e-6) {
          mergedKeys[mergedKeys.length - 1] = k;
        } else {
          mergedKeys.push(k);
        }
      }
      lastVal = curve[curve.length - 1][1];
    }
    if (mergedKeys.length) {
      mergedKeys.sort((a, b) => a[0] - b[0]);
      tracks.push({
        targetId: g.targetId,
        joint: g.joint,
        targetObj: g.targetObj,
        keys: mergedKeys,
        rest: g.targetObj.item.restPose?.[g.joint] ?? 0,
      });
    }
  }

  function update(t) {
    const touched = new Set();
    for (const tr of tracks) {
      const val = evalKeys(tr.keys, t, tr.rest);
      tr.targetObj.item.setJoint(tr.joint, val);
      touched.add(tr.targetObj.item);
    }
    for (const item of touched) {
      item.group?.updateMatrixWorld(true);
    }
  }

  function updateTarget(targetId, t) {
    let any = false;
    for (const tr of tracks) {
      if (tr.targetId !== targetId) continue;
      const val = evalKeys(tr.keys, t, tr.rest);
      tr.targetObj.item.setJoint(tr.joint, val);
      any = true;
    }
    if (any) {
      const targetObj = resolveTarget(targetId, { placesById, prefabsById, itemsById, sceneItems });
      targetObj?.item?.group?.updateMatrixWorld(true);
    }
  }

  return {
    hasKeys: tracks.length > 0,
    tracks,
    update,
    updateTarget,
    getKeys(targetId, joint) {
      return tracks.find((tr) => tr.targetId === targetId && tr.joint === joint)?.keys || null;
    },
  };
}
