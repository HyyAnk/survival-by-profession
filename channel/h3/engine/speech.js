// Dialogue on screen (owner 2026-12-10, gaps 17 / 19 of docs/h3-slice-e046-p1.md): who speaks when, the mouth from the
// voice, the speaker turns to the one it talks to and that one looks back. Doc: docs/h3-architecture.md "Dialogue".
//
// Scene spec (opt-in; none = nothing changes):
//   speech: [{ actor, t0, t1, to?, env?, turn?, listen? }]
//     actor   the speaker (an actor id of the scene)
//     t0, t1  when its voice speaks, scene seconds (pipeline/h3/speech.mjs fills them from the voice timeline)
//     to      the listener (an actor id): the speaker's chest and head turn to it, the listener looks back
//     env     the mouth per frame at 30 fps from t0: a string of digits 0–3 (speech.mjs reads them from the voice);
//             none = a made-up syllable beat (≈ 4.5 a second, shut at the word gaps)
//     turn    false = the speaker does not turn (busy aiming, fighting, driving)
//     listen  false = the listener does not look back
//
// The mouth is a layer of the drawn face (rig3 setTalk): brows, lids and eyes stay the expression's, so talking never
// flips the whole face (the old 0.1 s expression flicker). The turn adds only what is still missing between where the face
// points now (a clip's own look, a gesture) and the listener's head, about the world up axis (chest 35 % ≤ 26°, head the
// rest ≤ 49°, pitch ≤ 17°, faded in 0.3 s / out 0.35 s); an explicit `lookAt` of the scene or a motion-track `look` window
// wins over it.
import { sampleViseme } from "./visemes.js";
import * as THREE from "../vendor/three.module.js";

export const SPEECH_FPS = 30;
const FADE_IN = 0.3, FADE_OUT = 0.35, JOIN_GAP = 1.0;
const CHEST_MAX = 0.45, HEAD_MAX = 0.85, PITCH_MAX = 0.3;
const LISTEN_W = 1;   // the drawn face slides toward the camera (rig3 makeFace): a weaker look back does not read

const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** The made-up beat when a line has no `env`: syllables of 0.16–0.27 s, open 1–3, shut for a word gap now and then. */
function beatLevel(w, t) {
  const u = t - w.t0, seed = (w.seedBase ?? 0) + 1;
  let s = 0, k = 0;
  while (k < 400) {
    const len = 0.16 + 0.11 * hash(seed * 31 + k * 1.37);
    if (u < s + len) {
      const gap = hash(seed * 7 + k * 2.11) < 0.14;   // a word gap: the mouth shuts for one syllable
      if (gap) return 0;
      const ph = (u - s) / len;                       // open in the middle of the syllable, closed at its edges
      const peak = 1 + Math.floor(hash(seed * 13 + k * 0.73) * 2.999);
      return ph < 0.18 || ph > 0.86 ? Math.max(0, peak - 2) : ph < 0.32 || ph > 0.72 ? Math.max(1, peak - 1) : peak;
    }
    s += len;
    k++;
  }
  return 0;
}

/** Mouth opening 0–3 of one speech window at time t (0 outside it; shut for the first and last frames). */
export function mouthLevel(w, t) {
  if (t < w.t0 || t >= w.t1) return 0;
  if (t < w.t0 + 0.03 || t > w.t1 - 0.06) return 0;
  if (typeof w.env === "string" && w.env.length) {
    const i = Math.floor((t - w.t0) * SPEECH_FPS);
    const c = w.env.charCodeAt(Math.min(w.env.length - 1, Math.max(0, i))) - 48;
    return c >= 0 && c <= 3 ? c : 0;
  }
  return beatLevel(w, t);
}

/** Read scene.speech → { mouths: Map id → windows, turns: Map id → [{ t0, t1, target, weight }] } (joined when one turn
 *  follows another to the same target within 1 s, so a back-and-forth does not swing away between the lines). */
export function compileSpeech(sceneSpec, actorIds = null) {
  const list = (Array.isArray(sceneSpec?.speech) ? sceneSpec.speech : []).filter((w) => w && w.actor && w.t1 > w.t0);
  const mouths = new Map(), raw = new Map();
  // Directed turns use their own lead and reaction delay. Keep the original lip and voice tracks.
  const directed = sceneSpec?.filmActing?.cues ?? [];
  const has = (id) => !actorIds || actorIds.has(id);
  list.forEach((w, i) => {
    if (!has(w.actor)) return;
    const win = { ...w, seedBase: w.seed ?? i * 3.7 };
    (mouths.get(w.actor) || mouths.set(w.actor, []).get(w.actor)).push(win);
    if (w.to && w.to !== w.actor && has(w.to)) {
      if (w.turn !== false && !directed.some(c=>c.role==="speak" && c.line===w.line)) (raw.get(w.actor) || raw.set(w.actor, []).get(w.actor)).push({ t0: w.t0, t1: w.t1, target: w.to, weight: 1, chest: true });
      // the listener only turns its head: its chest carries the gun / shield it may be holding
      if (w.listen !== false && !directed.some(c=>c.role==="hear" && c.line===w.line)) (raw.get(w.to) || raw.set(w.to, []).get(w.to)).push({ t0: w.t0, t1: w.t1, target: w.actor, weight: LISTEN_W, chest: false });
    }
  });
  for (const ws of mouths.values()) ws.sort((a, b) => a.t0 - b.t0);
  const turns = new Map();
  for (const [id, ws] of raw) {
    ws.sort((a, b) => a.t0 - b.t0);
    const out = [];
    for (const w of ws) {
      const last = out[out.length - 1];
      if (last && last.target === w.target && w.t0 - last.t1 <= JOIN_GAP) { last.t1 = Math.max(last.t1, w.t1); last.weight = Math.max(last.weight, w.weight); last.chest = last.chest && w.chest; }
      else if (last && w.t0 < last.t1) { last.t1 = w.t0; out.push({ ...w }); }   // a new target: the old turn hands over
      else out.push({ ...w });
    }
    turns.set(id, out);
  }
  return { mouths, turns, any: mouths.size > 0 || turns.size > 0 };
}

/** Staggered turn weights (head leads attention ~0.1s ahead of chest, chest relaxes slightly before head). */
function turnWeights(w, t) {
  if (t < w.t0 - FADE_IN || t >= w.t1 + FADE_OUT + 0.06) return { head: 0, chest: 0 };
  const h = w.weight * (t < w.t0 - 0.08 ? smooth(w.t0 - FADE_IN, w.t0 - 0.08, t) : t > w.t1 + 0.08 ? 1 - smooth(w.t1 + 0.08, w.t1 + FADE_OUT + 0.06, t) : 1);
  const c = w.weight * (t < w.t0 + 0.04 ? smooth(w.t0 - FADE_IN + 0.1, w.t0 + 0.04, t) : t > w.t1 ? 1 - smooth(w.t1, w.t1 + FADE_OUT - 0.04, t) : 1);
  return { head: h, chest: c };
}

const _v = new THREE.Vector3(), _h = new THREE.Vector3(), _f = new THREE.Vector3();
const _qy = new THREE.Quaternion(), _qx = new THREE.Quaternion(), _qw = new THREE.Quaternion(), _qp = new THREE.Quaternion();
const _Y = new THREE.Vector3(0, 1, 0), _X = new THREE.Vector3(1, 0, 0);

/** Turn a joint about the WORLD up axis (its parent may lean): local' = P⁻¹ · Ry · P · local. */
function turnWorldY(joint, a) {
  if (!a) return;
  joint.parent.getWorldQuaternion(_qp);
  _qy.setFromAxisAngle(_Y, a);
  joint.quaternion.premultiply(_qp.clone().invert().multiply(_qy).multiply(_qp));
}

/** Restore a joint we turned last frame if nothing posed it since (a figure without a track keeps its rotation). */
function restore(joint, key, fig) {
  const m = fig._speechTurn?.[key];
  if (m && joint.quaternion.angleTo(m.out) < 1e-5) joint.quaternion.copy(m.base);
}
function remember(joint, key, fig, base) {
  (fig._speechTurn ||= {})[key] = { base: base.clone(), out: joint.quaternion.clone() };
}

/**
 * One frame of dialogue for every figure: mouths (setTalk) and turns. Call after the poses, the expressions and the
 * scene's explicit lookAt pass.
 *   figures  Map id → figure;  busy(id, t) → true when an explicit look owns that head now
 */
export function applySpeech(compiled, figures, t, busy = () => false) {
  if (!compiled?.any) return;
  for (const [id, ws] of compiled.mouths) {
    const fig = figures.get(id);
    if (!fig?.setTalk) continue;
    let lv = 0, active;
    for (const w of ws) { if (t < w.t0) break; if (t < w.t1) { lv = mouthLevel(w, t); active = w; break; } }
    fig.setTalk(fig.root.visible ? lv : 0, fig.root.visible ? sampleViseme(active,t) : null);
  }
  for (const [id, ws] of compiled.turns) {
    const fig = figures.get(id);
    if (!fig?.head || !fig.upperChest) continue;
    restore(fig.upperChest, "chest", fig);
    restore(fig.head, "head", fig);
    if (!fig.root.visible || busy(id, t)) continue;
    let w = null, wt = { head: 0, chest: 0 };
    for (const x of ws) { const k = turnWeights(x, t); if (k.head > wt.head) { wt = k; w = x; } }
    if (!w || wt.head < 0.01) continue;
    const tf = figures.get(w.target);
    if (!tf?.head || !tf.root.visible) continue;
    // only what is still missing: where the face points NOW (a clip's look, a gesture) → where the listener's head is
    fig.root.updateMatrixWorld(true);
    tf.head.getWorldPosition(_v);
    fig.head.getWorldPosition(_h);
    fig.head.getWorldQuaternion(_qw);
    _f.set(0, 0, 1).applyQuaternion(_qw);
    const dx = _v.x - _h.x, dy = _v.y - _h.y, dz = _v.z - _h.z;
    let d = Math.atan2(dx, dz) - Math.atan2(_f.x, _f.z);
    d = THREE.MathUtils.clamp(Math.atan2(Math.sin(d), Math.cos(d)), -1.3, 1.3);
    // the chest turns only for a speaker with empty hands: a held gun, shield or weapon stays where its clip aims it
    const inHand = (g) => !!(g && g.visible && (g.parent === fig.handR || g.parent === fig.handL));
    const armed = !!(fig.melee || fig.longGun?.visible || inHand(fig.shieldGroup) || inHand(fig.pistolGroup));
    const chest = w.chest && !armed ? THREE.MathUtils.clamp(d * 0.35, -CHEST_MAX, CHEST_MAX) : 0;
    const head = THREE.MathUtils.clamp(d - chest, -HEAD_MAX, HEAD_MAX);
    // pitch: toward the listener's eye line from where the face points now (a head tipped back comes down a little)
    const elev = Math.atan2(dy, Math.max(0.3, Math.hypot(dx, dz))) - Math.asin(THREE.MathUtils.clamp(_f.y, -1, 1));
    const pitch = THREE.MathUtils.clamp(-elev, -PITCH_MAX, PITCH_MAX);
    const baseC = fig.upperChest.quaternion.clone(), baseH = fig.head.quaternion.clone();
    turnWorldY(fig.upperChest, chest * wt.chest);
    fig.upperChest.updateMatrixWorld(true);
    turnWorldY(fig.head, head * wt.head);
    fig.head.quaternion.multiply(_qx.setFromAxisAngle(_X, pitch * wt.head));
    remember(fig.upperChest, "chest", fig, baseC);
    remember(fig.head, "head", fig, baseH);
  }
}
