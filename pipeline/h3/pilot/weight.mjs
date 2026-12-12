import { beat, replaceWindow } from "../compile/attention.mjs";
import { getClip } from "../../../channel/h3/engine/clips/index.js";

function segment(motion, time, clip) {
  const seg = motion.segs.find(s => s.t0 === time && s.clip === clip);
  if (!seg) throw new Error("Review source blocking for " + clip + " at " + time);
  return seg;
}

function mark(seg, name) {
  const clip = getClip(seg.clip);
  const event = clip.events.find(e => e.name === name);
  if (!event || seg.offset) throw new Error("Review the event clock for " + name);
  return +(seg.t0 + clip.dur * event.u / (seg.rate ?? 1)).toFixed(3);
}

// Face the pair along one axis. Both root curves now travel the same way.
// The second performer arrives by the outside of the pair, leaving the landing clear.
function benchFall({ actors, contacts }) {
  const a = actors.constable.motion, b = actors.dead2.motion, side = actors.dead3.motion;
  const approach = [11.78,-1.45], stop = segment(a,18.3,"back_step");
  const yaw = Math.atan2(approach[0] - stop.to[0], approach[1] - stop.to[1]);
  segment(a,17.75,"startle_back").yaw = -2.05;
  stop.yaw = segment(a,19.15,"hold_off").yaw = segment(a,19.6,"forearm_bar").yaw = yaw;
  Object.assign(segment(b,18.55,"z_chase"), { to:approach, smooth:.28 });
  Object.assign(segment(b,19.45,"z_grab_front"), { to:{actor:"constable",gap:.78}, fade:.19 });
  const drop = segment(a,22.35,"pulled_down");
  drop.fade = .18;
  Object.assign(segment(b,22.25,"z_drag_down"), { t0:drop.t0, fade:.18, rootScale:1.15 });
  const buckle = mark(drop,"buckle"), floor = mark(drop,"hit_ground");
  segment(side,19.3,"z_chase").to = [10.91,-.94];
  Object.assign(segment(side,20.6,"z_shamble"), { to:[11.88,-.15], yaw:1.9 });
  segment(side,23.3,"z_pounce_floor").to = {actor:"constable",gap:1.06,at:24.2};
  const exit = segment(a,28.5,"ground_kick_back");
  delete exit.by;
  Object.assign(exit, {to:[13.08,-1.38],yaw:-.79,smooth:.5});
  const hands = contacts.filter(h => h.kind === "hold" && h.on === "constable" && h.by === "dead2" && h.t0 < 20);
  if (hands.length !== 2) throw new Error("Missing paired shoulder contacts");
  for (const h of hands) {
    const next = contacts.find(k => k.by === h.by && k.limb === h.limb && k.t0 === 23.65);
    if (!next || next.point !== h.point) throw new Error("Shoulder target changed during landing");
    // One continuous constraint, with no release or double blend at the change of pose.
    h.t1 = next.t1;
    h.fadeOut = next.fadeOut;
    contacts.splice(contacts.indexOf(next),1);
  }
  for (const h of contacts.filter(k => k.kind === "hold" && k.by === "constable" && k.t0 < 20)) {
    h.t1 = floor + .024;
    h.fadeOut = .3;
  }
  for (const [start,span,weight] of [[20.03,1.02,.81],[21.34,.88,.66]]) {
    beat(a,"weight_give",start,start + span,weight);
    beat(b,"weight_follow",start + .09,start + span + .12,weight);
  }
  beat(a,"floor_settle",floor,floor + .87,.87);
  beat(a,"floor_recover",floor + .92,floor + 2.16,.62);
  beat(b,"weight_follow",floor + .14,floor + 1.07,.67);
  return {grip:hands[0].t0, buckle, floor, drag:exit.t0};
}

function floorRecovery({ actors, contacts }) {
  const a = actors.constable, b = actors.dead2.motion;
  const approach = segment(b,31.1,"z_pounce_floor");
  approach.to = [12.73,-1.2];
  segment(b,32,"z_crouch_over").yaw = 2.17;
  const grip = contacts.find(h => h.kind === "hold" && h.by === "dead2" && h.t0 === 32.3);
  grip.point = "shoulderR";
  for (const [start,weight] of [[33.5,.47],[36.82,.41],[39.75,.59],[42.31,1],[46.83,.81],[49.59,.72]]) {
    beat(a.motion,"floor_recover",start,start + 1.31,weight);
  }
  beat(a.motion,"floor_settle",43.63,44.19,.69);
  beat(a.motion,"hesitate",44.98,46.27,.82);
  a.exprTracks = replaceWindow(a.exprTracks, {t0:43.53,t1:44.51,expr:"grim"});
  a.exprTracks = replaceWindow(a.exprTracks, {t0:46.35,t1:47.61,expr:"shout"});
}

function desk({actors, contacts}) {
  const first = actors.officer1.motion, second = actors.officer2.motion;
  segment(first,43,"walk").to = [6.34,.64];
  segment(first,44.3,"kneel").yaw = 3.03;
  const kneel = segment(second,38.9,"kneel");
  second.segs.splice(second.segs.indexOf(kneel),0,
    {t0:38.9,clip:"walk",to:[7.04,-.11],arrive:39.54,fade:.2,smooth:.21});
  Object.assign(kneel,{t0:39.54,fade:.64});
  for (const h of contacts.filter(k => k.on === "dead1" && k.kind === "hold" && k.t1 > 55)) {
    if (h.by === "officer1") h.point = "neck";
    if (h.by === "officer2" && h.limb === "handR") h.point = "elbowL";
    h.lean = .87;
  }
  beat(second,"weight_give",7.54,8.78,.75);
  beat(actors.officer3.motion,"weight_follow",16.46,17.69,.63);
  beat(second,"hesitate",59.72,61.37,.91);
  beat(actors.officer3.motion,"weight_give",60.04,61.31,.68);
}

export function stageWeight(scene) {
  const marks = benchFall(scene);
  floorRecovery(scene);
  desk(scene);
  const p = scene.actors.pruitt.motion;
  beat(p,"hesitate",66.68,67.79,.87);
  beat(p,"hesitate",69.73,70.7,.69);
  beat(scene.actors.constable.motion,"hesitate",76.67,78.02,.73);
  return marks;
}
