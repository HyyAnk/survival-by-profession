// Free hands only. The clip still owns the wrist and the arm swing.
import { MathUtils } from "../vendor/three.module.js";
import { compileActing, actingAt } from "./dialogue-acting.js";
import { closeHand } from "./human-hand.js";
import { maskOf } from "./motion.js";
import { freezeFwd } from "./motion-track.js";
import { propMask } from "./prop-layers.js";
import { segTau } from "./hitstop.js";

// Fraction of the open-to-cup morph. Only clips with unconstrained palms
// belong here. A new clip keeps its authored silhouette until reviewed.
const curl = {
  stand_relaxed: .31, wait_shift: .34, idle_alert: .46, talk: .36,
  walk: .47, walk_tired_mocap: .35, walk_old_mocap: .39,
  walk_scared_mocap: .52, walk_back_mocap: .49,
  jog: .68, run: .81, run_careful_mocap: .75, run_tired_mocap: .66,
};
const tension = { panic: .12, grim: .11, shout: .19, worried: .07, uneasy: .06,
  sad: -.06, exhausted: -.08, relieved: -.1, smile: -.08, surprised: -.14 };
const hand = (value, side) => typeof value === "string" ? value : value?.[side];
const arm = (mask, side) => !mask || mask["sh"+side] || mask["el"+side] || mask["wrist"+side];
const active = (row, t) => t >= row.t0 && t < (row.t1 ?? Infinity);
const start = seg => seg.tPose ?? seg.t0;
const mix = (seg, t) => seg.fade > 0 ? MathUtils.smoothstep(t, start(seg), start(seg)+seg.fade) : 1;

// These additive beats key shoulders or the torso, never wrists or fingers.
const beats = {hesitate:.13, listen_left:.07, listen_right:.07, catch_breath:-.12, sag_forward:-.1};
const thumbLag = .065;

// The talk clip lifts the right hand, then the left, then both. Open a
// fraction before the lift peaks. Use clip time even when retimed or offset.
function talkCurl(seg, side, t) {
  const u = segTau(seg,Math.max(seg.t0,t))/seg.clip.dur;
  const pulse = (at,width) => {
    const d = u-at;
    return 1-MathUtils.smoothstep(Math.abs(d-Math.round(d)),0,width);
  };
  return curl.talk-.23*pulse(side==="R" ? .11 : .46,.17)-.14*pulse(.77,.14);
}

function baseCurl(seg, side, t) {
  if (!seg || seg.prop || hand(seg.hands, side) || seg["wrist"+side]) return;
  if (seg.clip?.name === "talk") return talkCurl(seg,side,t);
  return curl[seg.clip?.name];
}

function freeCurl(track, side, t) {
  if (track.reach.some(r => r.limb === "hand"+side && active(r,t))) return;
  if (track.adds.some(a => active(a,t) && !Object.hasOwn(beats,a.clip.name) && arm(maskOf(a.mask),side))) return;
  const i = track.segs.findLastIndex(s => start(s) <= t);
  const seg = track.segs[i];
  let amount = baseCurl(seg,side,t);
  if (amount == null) return;
  if (i > 0 && mix(seg,t) < 1) {
    const before = baseCurl(track.segs[i-1],side,t);
    if (before == null) return;
    amount = MathUtils.lerp(before,amount,mix(seg,t));
  }
  for (const layer of track.layers) {
    const k = layer.segs.findLastIndex(s => start(s) <= t);
    if (k < 0) continue;
    const current = layer.segs[k], weight = mix(current,t);
    // An outgoing wave, point or prop still owns its arm through the fade.
    for (const j of weight < 1 && k ? [k-1,k] : [k]) {
      const row = layer.segs[j];
      if (!row.clip) continue;
      const mask = typeof row.clip.mask === "object" && row.clip.mask || propMask(row,layer.mask);
      if (!arm(mask,side)) continue;
      if (row.clip.name !== "talk" || row.prop || hand(row.hands,side) || row["wrist"+side]) return;
      amount = MathUtils.lerp(amount,talkCurl(row,side,t),j === k ? weight : 1-weight);
    }
  }
  return amount;
}

// A held thought gathers the fingers slowly, tension adds short squeezes,
// fatigue releases them slowly. Keep both hands out of phase.
function effort(expr, age, phase) {
  const wave = rate => .5+.5*Math.sin(rate*age+phase);
  const base = tension[expr] ?? 0;
  switch (expr) {
    case "focused": case "skeptical": case "curious":
      return .035+.19*wave(2.1)**3;
    case "panic": case "grim": case "worried": case "uneasy": case "shout":
      return base+.15*wave(5.4)**2*(.55+.45*wave(1.7));
    case "exhausted": case "sad":
      return base-.075*wave(1.55);
    default: return base;
  }
}

function expressionCurl(actor, t, phase) {
  const {track,expressions,initial} = actor;
  const i = track.segs.findLastIndex(s => start(s)<=t);
  const seg = track.segs[i];
  const value = s => effort(s.expr ?? s.clip?.expr ?? initial,t-s.t0,phase);
  let amount = value(seg);
  if (i>0 && mix(seg,t)<1) amount = MathUtils.lerp(value(track.segs[i-1]),amount,mix(seg,t));
  const k = expressions.findIndex(e => active(e,t));
  if (k<0) return amount;
  const row = expressions[k], prior = expressions[k-1];
  const at = e => effort(e.expr,t-e.t0,phase)*MathUtils.clamp(e.intensity ?? 1,0,1);
  const from = row.from ? effort(row.from,t-row.t0,phase) : prior?.t1===row.t0 ? at(prior) : amount;
  const fade = row.fade ?? .18;
  const w = fade>0 ? MathUtils.smoothstep(t,row.t0,row.t0+fade) : 1;
  const leave = row.t1==null || expressions[k+1]?.t0===row.t1 ? 0 : MathUtils.smoothstep(t,row.t1-.18,row.t1);
  return MathUtils.lerp(MathUtils.lerp(from,at(row),w),amount,leave);
}

function accentCurl(actor,side,t,cue) {
  const phase = actor.track.seed + (side==="L" ? .7 : 3.1);
  let amount = .029*Math.sin(1.73*t+phase)+expressionCurl(actor,t,phase);
  for (const a of actor.track.adds) {
    if (!active(a,t) || !Object.hasOwn(beats,a.clip.name)) continue;
    if (a.mask && a.mask!=="torso" && !arm(maskOf(a.mask),side)) continue;
    const u = MathUtils.clamp((t-a.t0)*a.rate/a.clip.dur,0,1);
    const release = a.t1==null || !a.fadeOut ? 1 : 1-MathUtils.smoothstep(t,a.t1-a.fadeOut,a.t1);
    amount += a.weight*beats[a.clip.name]*Math.sin(Math.PI*u)**2*release;
  }
  if (cue) {
    const accent = cue.lift * (cue.listening ? 4 : side === "R" ? -32 : -16);
    amount += cue.weight * (effort(cue.pose,t,phase) + accent);
  }
  return amount;
}

function animate(actor,side,t,cue,earlier,delayed) {
  const {fig,track} = actor;
  const amount = freeCurl(track,side,t);
  if (amount==null) return;
  const swing = .08*Math.sin(fig["shoulder"+side].rotation.x);
  const pad = amount+swing+accentCurl(actor,side,t,cue);
  closeHand(fig,side,"cup",MathUtils.clamp(pad,.025,.98));
  // Sample the thumb's lag analytically, never from a previous render.
  const thumb = (freeCurl(track,side,earlier) ?? amount)+swing+accentCurl(actor,side,earlier,delayed);
  fig.handShape(side,"cup").getObjectByName("thumb").morphTargetInfluences[0] =
    1-MathUtils.clamp(thumb,.025,.98);
}

export function gestureHands(scene, figures, motionTracks, busy = () => false, castById) {
  const acting = compileActing(scene.speech);
  const visible = id => figures.get(id)?.root.visible;
  const actors = [];
  for (const [id,fig] of figures) {
    const track = motionTracks?.get(id);
    if (!track || track.zombie || track.weapon || fig.isZombie || !fig.handShape?.("L","rest")) continue;
    if (!track.segs.some(seg => Object.hasOwn(curl,seg.clip?.name))) continue;
    const cfg = castById?.get(id);
    actors.push({id,fig,track,assigned:cfg?.hands,initial:cfg?.expr,expressions:scene.actors?.[id]?.exprTracks ?? []});
  }
  return time => {
    for (const actor of actors) {
      const {id,fig,track,assigned} = actor;
      if (!fig.root.visible) continue;
      const t = freezeFwd(track.freeze,time);
      const cue = actingAt(acting.get(id),t,fig.exprNow,visible);
      const earlier = Math.max(start(track.segs[0]),t-thumbLag);
      const delayed = actingAt(acting.get(id),earlier,fig.exprNow,visible);
      const requested = fig.requestedHands;
      for (const side of ["L","R"]) {
        if (busy(id,side,time) || hand(assigned,side)) continue;
        const shape = hand(requested,side);
        if (shape && shape !== "open") continue;
        animate(actor,side,t,cue,earlier,delayed);
      }
    }
  };
}
